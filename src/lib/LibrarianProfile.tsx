import { useState, useRef, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { useAuth } from './auth';
import { ArrowLeft, User, Shield, Edit, Key, LogOut, Save, X, Camera, Image as ImageIcon, Mail, Phone, BadgeCheck, School } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface LibrarianData {
  id: number;
  username: string;
  fullName: string;
  employeeId: string;
  email: string;
  phone?: string;
  institution?: string;
  isActive: boolean;
  avatarUrl?: string;
}

export default function LibrarianProfile() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const [profile, setProfile] = useState<LibrarianData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Edit Modal state
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editForm, setEditForm] = useState({ fullName: '', phone: '' });

  // Transfer Modal state
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [requestedInstitution, setRequestedInstitution] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);

  // Photo upload & Camera state
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  
  // Live Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const { data } = await api.get('/api/librarian/profile');
        if (data.success && data.librarian) {
          setProfile(data.librarian);
          setEditForm({
            fullName: data.librarian.fullName || '',
            phone: data.librarian.phone || ''
          });
          if (data.librarian.avatarUrl) {
            setAvatarPreview(data.librarian.avatarUrl);
          }
        }
      } catch (err) {
        setError('Failed to load profile details.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();

    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mediaStream]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const uploadPhoto = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);

    const uploadData = new FormData();
    uploadData.append('avatar', file);
    uploadData.append('librarianId', profile?.id.toString() || '');

    setIsUploadingPhoto(true);
    setError(null);

    try {
      const { data } = await api.post('/api/librarian/profile/photo', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (!data.success) {
        setError(data.message || 'Failed to upload photo');
        setAvatarPreview(profile?.avatarUrl || null);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Network error while uploading photo');
      setAvatarPreview(profile?.avatarUrl || null);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadPhoto(file);
    setShowPhotoOptions(false);
  };

  const openCamera = async () => {
    setShowPhotoOptions(false);
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setMediaStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Unable to access camera. Please check permissions.');
      setIsCameraOpen(false);
    }
  };

  const closeCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      setMediaStream(null);
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `camera-capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
          uploadPhoto(file);
          closeCamera();
        }
      }, 'image/jpeg', 0.85);
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await api.put('/api/librarian/profile', {
        fullName: editForm.fullName,
        phone: editForm.phone,
        username: profile?.username, 
        email: profile?.email
      });
      
      if (profile) {
        setProfile({ ...profile, fullName: editForm.fullName, phone: editForm.phone });
      }
      setIsEditing(false);
      setSuccessMsg('Profile updated successfully.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestedInstitution.trim()) return;
    setIsSubmittingTransfer(true);
    setError(null);
    try {
      const { data } = await api.post('/api/librarian/institution-request', {
        requestedInstitution: requestedInstitution.trim(),
        reason: transferReason.trim()
      });
      if (data.success) {
        setSuccessMsg('Institution transfer request submitted successfully to the administrator.');
        setShowTransferModal(false);
        setRequestedInstitution('');
        setTransferReason('');
      } else {
        setError(data.message || 'Failed to submit transfer request.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit transfer request.');
    } finally {
      setIsSubmittingTransfer(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Layout>
    );
  }

  if (error && !profile) {
    return (
      <Layout>
        <div className="text-center p-12 bg-white rounded-xl shadow-sm border border-gray-100">
          <p className="text-red-500 font-medium">{error}</p>
          <button onClick={() => navigate('/librarian')} className="mt-4 text-brand-navy hover:underline">
            Return to Dashboard
          </button>
        </div>
      </Layout>
    );
  }

  const displayAvatar = avatarPreview || profile?.avatarUrl;

  return (
    <Layout>
      <button 
        onClick={() => navigate('/librarian')} 
        className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium transition-colors"
      >
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      <div className="max-w-3xl mx-auto space-y-6">
        
        <div className="bg-brand-navy rounded-2xl p-8 text-center shadow-md relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-white opacity-5 rounded-full"></div>
          
          <div className="relative w-24 h-24 mx-auto mb-4 group cursor-pointer" onClick={() => setShowPhotoOptions(true)}>
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-brand-navy overflow-hidden border-4 border-white/20 shadow-lg">
              {displayAvatar ? (
                <img src={displayAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold">
                  {profile?.fullName ? profile.fullName.charAt(0).toUpperCase() : <User size={40} />}
                </span>
              )}
            </div>
            
            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="text-white" size={24} />
            </div>

            {isUploadingPhoto && (
              <div className="absolute inset-0 bg-white/80 rounded-full flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

          <h2 className="text-2xl font-bold text-white mb-1">{profile?.fullName || 'Librarian Name'}</h2>
          <p className="text-blue-200 text-sm mb-3">@{profile?.username}</p>
          
          <span className="inline-flex items-center gap-1 bg-green-500/20 text-green-300 text-xs font-bold px-3 py-1 rounded-full border border-green-500/30">
            <Shield size={12} /> ACTIVE
          </span>
        </div>

        {showPhotoOptions && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 max-w-sm w-full">
              <h3 className="text-lg font-bold mb-4 text-center">Update Profile Picture</h3>
              <div className="space-y-3">
                <button onClick={openCamera} className="w-full flex items-center justify-center gap-2 bg-brand-navy hover:bg-brand-navy-dark text-white py-3 rounded-lg font-medium">
                  <Camera size={20} /> Take Photo
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-800 py-3 rounded-lg font-medium">
                  <ImageIcon size={20} /> Choose from Gallery
                </button>
                <button onClick={() => setShowPhotoOptions(false)} className="w-full py-2 text-gray-500 text-sm font-medium hover:underline">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {isCameraOpen && (
          <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
            <div className="relative w-full max-w-lg">
              <video ref={videoRef} autoPlay playsInline className="w-full h-auto rounded-lg shadow-2xl bg-black" />
              <canvas ref={canvasRef} className="hidden" />
              
              <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-6">
                <button onClick={closeCamera} className="bg-white/20 hover:bg-white/30 text-white p-4 rounded-full backdrop-blur-sm transition-all">
                  <X size={24} />
                </button>
                <button onClick={capturePhoto} className="bg-white text-black p-4 rounded-full shadow-lg transform hover:scale-105 transition-all">
                  <Camera size={28} />
                </button>
              </div>
            </div>
            <p className="text-white/70 mt-6 text-sm">Align your face and tap the camera button</p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
            {successMsg}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <BadgeCheck size={20} className="text-brand-navy" /> Account Information
            </h3>
            <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-1 text-sm text-brand-navy font-semibold hover:underline">
              {isEditing ? <><X size={16} /> Cancel</> : <><Edit size={16} /> Edit Profile</>}
            </button>
          </div>

          <div className="space-y-4">
            {!isEditing ? (
              <>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><BadgeCheck size={16} /> Employee ID</span>
                  <span className="font-medium text-gray-900">{profile?.employeeId || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><School size={16} /> Institution</span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-900">{profile?.institution || 'N/A'}</span>
                    <button 
                      onClick={() => setShowTransferModal(true)} 
                      className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-md font-semibold hover:bg-blue-100 transition-colors"
                    >
                      Request Transfer
                    </button>
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><Mail size={16} /> Email</span>
                  <span className="font-medium text-gray-900">{profile?.email || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><Phone size={16} /> Phone</span>
                  <span className="font-medium text-gray-900">{profile?.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-gray-500 flex items-center gap-2"><Shield size={16} /> Role</span>
                  <span className="font-medium text-gray-900">Librarian</span>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input name="fullName" value={editForm.fullName} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                  <input name="phone" value={editForm.phone} onChange={handleChange} type="tel" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <button onClick={handleSaveProfile} disabled={isSaving} className="w-full flex items-center justify-center gap-2 bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-2 px-4 rounded-lg transition-colors mt-2">
                  <Save size={18} /> {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>
        </div>

        {showTransferModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleTransferSubmit} className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
              <div className="flex justify-between items-center mb-4 border-b pb-3">
                <h3 className="text-lg font-bold text-gray-800">Request Institution Transfer</h3>
                <button type="button" onClick={() => setShowTransferModal(false)}><X size={20} /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Current Institution</label>
                  <input disabled value={profile?.institution || 'Unassigned'} className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-600 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Requested New Institution *</label>
                  <input 
                    required 
                    value={requestedInstitution} 
                    onChange={e => setRequestedInstitution(e.target.value)} 
                    placeholder="e.g. Mbeya University of Science and Technology" 
                    className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy text-sm" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Reason for Transfer</label>
                  <textarea 
                    value={transferReason} 
                    onChange={e => setTransferReason(e.target.value)} 
                    placeholder="Provide reason for institutional change..." 
                    rows={3}
                    className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy resize-none text-sm" 
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setShowTransferModal(false)} className="flex-1 py-2 border rounded-lg text-gray-600 font-medium text-sm">Cancel</button>
                <button type="submit" disabled={isSubmittingTransfer} className="flex-1 py-2 bg-brand-navy text-white rounded-lg font-bold text-sm hover:bg-brand-navy-dark disabled:opacity-50">
                  {isSubmittingTransfer ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-4 border-b border-gray-50 bg-gray-50/50">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              🔐 Session Information
            </h3>
          </div>
          <div className="p-4">
            <p className="text-sm text-gray-600 space-y-1">
              <span className="block">Librarian ID: <span className="font-medium text-gray-800">{profile?.id}</span></span>
              <span className="block">Role: <span className="font-medium text-gray-800">Librarian</span></span>
              <span className="block">Access Level: <span className="font-medium text-gray-800">Full Dashboard Access</span></span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={() => navigate('/librarian/change-password')}
            className="flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 rounded-xl transition-colors"
          >
            <Key size={20} /> Change Password
          </button>
          
          <button 
            onClick={logout}
            className="flex items-center justify-center gap-2 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-xl transition-colors"
          >
            <LogOut size={20} /> Logout
          </button>
        </div>

      </div>
    </Layout>
  );
}