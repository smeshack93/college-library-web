import { useState, useRef, useEffect } from 'react';
import { useAuth } from './auth';
import { Layout } from '../components/Layout';
import { User, Mail, School, BookOpen, Key, LogOut, Edit, Save, X, Camera, Image as ImageIcon } from 'lucide-react';
import { api } from '../api';

const LEVELS = ["NTA Level 4", "NTA Level 5", "NTA Level 6", "Degree", "Masters", "PhD", "NVA", "Secretarial", "Others"];

export default function MyProfile() {
  const { user, logout, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Institution Transfer Modal state
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [requestedInstitution, setRequestedInstitution] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState(false);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);

  // Photo upload & Camera state
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Camera State
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    fullName: user?.fullName || user?.username || '', 
    phone: user?.phone || '', 
    level: user?.level || ''  
  });

  useEffect(() => {
    if (user) {
      setFormData({
        username: user.username || '',
        email: user.email || '',
        fullName: user.fullName || user.username || '',
        phone: user.phone || '',
        level: user.level || ''
      });
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [mediaStream]);

  if (!user) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const uploadPhoto = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);

    const uploadData = new FormData();
    uploadData.append('avatar', file);
    uploadData.append('userId', user.id.toString());

    setIsUploadingPhoto(true);
    setError(null);

    try {
      const { data } = await api.post('/api/auth/profile/photo', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (!data.success) {
        setError(data.message || 'Failed to upload photo');
        setAvatarPreview(null);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Network error while uploading photo');
      setAvatarPreview(null);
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
      if (videoRef.current) videoRef.current.srcObject = stream;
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

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const { data } = await api.put('/api/auth/profile', {
        username: formData.username,
        email: formData.email,
        fullName: formData.fullName,
        phone: formData.phone,
        level: formData.level
      });

      if (data.success) {
        updateUser({
          username: formData.username,
          email: formData.email,
          fullName: formData.fullName,
          phone: formData.phone,
          level: formData.level
        });
        
        setIsEditing(false);
        alert('Profile updated successfully!');
      } else {
        setError(data.message || 'Failed to update profile');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Network error occurred');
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
      const { data } = await api.post('/api/user/institution-request', {
        requestedInstitution: requestedInstitution.trim(),
        reason: transferReason.trim()
      });
      if (data.success) {
        setTransferSuccess('Institution transfer request submitted successfully to the administrator.');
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

  const displayAvatar = avatarPreview || user.avatarUrl; 

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        
        {/* Header Card */}
        <div className="bg-brand-navy rounded-2xl p-8 text-center text-white shadow-md relative mb-6">
          <div className="relative w-24 h-24 mx-auto mb-4 group cursor-pointer" onClick={() => setShowPhotoOptions(true)}>
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center text-brand-navy overflow-hidden border-4 border-white/20 shadow-lg">
              {displayAvatar ? (
                <img src={displayAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold">{user.username.charAt(0).toUpperCase()}</span>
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

          <h2 className="text-2xl font-bold">{user.fullName || user.username}</h2>
          <p className="text-blue-200 mt-1">@{user.username}</p>
          <p className="text-blue-200 mt-1">Student • {user.institution || 'College Library'}</p>
        </div>

        {/* CHOICE MODAL */}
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

        {/* LIVE CAMERA MODAL */}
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

        {transferSuccess && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800">
            {transferSuccess}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h3 className="text-lg font-bold text-gray-800">Account Information</h3>
            <button onClick={() => setIsEditing(!isEditing)} className="flex items-center gap-1 text-sm text-brand-navy font-semibold hover:underline">
              {isEditing ? <><X size={16} /> Cancel</> : <><Edit size={16} /> Edit Profile</>}
            </button>
          </div>

          <div className="space-y-4">
            {!isEditing ? (
              <>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><User size={16} /> Full Name</span>
                  <span className="font-medium text-gray-900">{user.fullName || user.username}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><User size={16} /> Username</span>
                  <span className="font-medium text-gray-900">@{user.username}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><Mail size={16} /> Email</span>
                  <span className="font-medium text-gray-900">{user.email || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2"><School size={16} /> Institution</span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-gray-900">{user.institution || 'N/A'}</span>
                    <button 
                      onClick={() => setShowTransferModal(true)} 
                      className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-md font-semibold hover:bg-blue-100 transition-colors"
                    >
                      Request Transfer
                    </button>
                  </div>
                </div>
                <div className="flex justify-between py-2 border-b border-gray-50">
                  <span className="text-gray-500 flex items-center gap-2">Phone</span>
                  <span className="font-medium text-gray-900">{user.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-gray-500 flex items-center gap-2"><BookOpen size={16} /> Level</span>
                  <span className="font-medium text-gray-900">{user.level || 'N/A'}</span>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                  <input name="fullName" value={formData.fullName} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                  <input name="username" value={formData.username} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input name="email" value={formData.email} onChange={handleChange} type="email" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input name="phone" value={formData.phone} onChange={handleChange} type="tel" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
                  <select name="level" value={formData.level} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none bg-white">
                    <option value="">Select Level</option>
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <button onClick={handleSave} disabled={isSaving} className="w-full flex items-center justify-center gap-2 bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-2 px-4 rounded-lg transition-colors mt-2">
                  <Save size={18} /> {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* INSTITUTION TRANSFER MODAL */}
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
                  <input disabled value={user.institution || 'Unassigned'} className="w-full px-3 py-2 border rounded-lg bg-gray-50 text-gray-600 text-sm" />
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button onClick={() => alert('Change password feature coming soon')} className="flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 rounded-xl transition-colors">
            <Key size={20} /> Change Password
          </button>
          <button onClick={logout} className="flex items-center justify-center gap-2 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-xl transition-colors">
            <LogOut size={20} /> Logout
          </button>
        </div>
      </div>
    </Layout>
  );
}