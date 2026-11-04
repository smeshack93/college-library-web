import { useState } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { useAuth } from './auth';
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// Replicating Android's PasswordUtils
const calculateStrength = (pass: string) => {
  let score = 0;
  if (pass.length >= 8) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[a-z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  if (score <= 2) return { label: 'Weak', color: 'text-red-500', bg: 'bg-red-50' };
  if (score <= 4) return { label: 'Medium', color: 'text-orange-500', bg: 'bg-orange-50' };
  return { label: 'Strong', color: 'text-green-500', bg: 'bg-green-50' };
};

export default function LibrarianChangePassword() {
  const navigate = useNavigate();
  const { user } = useAuth(); // Assuming user context has the ID

  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const passStrength = calculateStrength(formData.newPassword);
  const doPasswordsMatch = formData.newPassword === formData.confirmPassword && formData.confirmPassword !== '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation matching Android logic
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      setError('Please fill all fields.');
      return;
    }

    if (!doPasswordsMatch) {
      setError('New passwords do not match.');
      return;
    }

    if (passStrength.label === 'Weak') {
      setError('Password is too weak. It must be at least 8 characters with upper & lower case letters, a number, and a special character.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Assuming the backend expects the standard ChangePasswordRequest
      await api.post('/api/auth/change-password', {
        userId: user?.id, // From AuthContext
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
        role: 'LIBRARIAN'
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/librarian/profile');
      }, 2000);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to change password. Check your current password.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <button 
        onClick={() => navigate('/librarian/profile')} 
        className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium transition-colors"
      >
        <ArrowLeft size={18} /> Back to Profile
      </button>

      <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-50 text-brand-navy rounded-full mx-auto mb-4 flex items-center justify-center">
            <ShieldCheck size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Change Password</h2>
          <p className="text-gray-500 text-sm mt-1">Ensure your account stays secure</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">
            Password changed successfully! Redirecting...
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Current Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <div className="relative">
              <input
                name="currentPassword"
                type={showCurrent ? "text" : "password"}
                value={formData.currentPassword}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none pr-10"
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <div className="relative">
              <input
                name="newPassword"
                type={showNew ? "text" : "password"}
                value={formData.newPassword}
                onChange={handleChange}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none pr-10"
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {formData.newPassword && (
              <div className={`mt-2 p-2 rounded text-xs font-medium ${passStrength.bg} ${passStrength.color}`}>
                Password Strength: {passStrength.label}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
            <input
              name="confirmPassword"
              type={showNew ? "text" : "password"}
              value={formData.confirmPassword}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
            />
            {formData.confirmPassword && (
              <p className={`text-xs mt-1 font-medium ${doPasswordsMatch ? 'text-green-500' : 'text-red-500'}`}>
                {doPasswordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>

          <div className="text-xs text-gray-500 mt-2">
            Must be at least 8 characters with uppercase, lowercase, number, and special character.
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-70 mt-4"
          >
            {isSubmitting ? 'Changing Password...' : 'CHANGE PASSWORD'}
          </button>
        </form>
      </div>
    </Layout>
  );
}