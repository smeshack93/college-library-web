import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

const isValidPassword = (pass: string) => {
  return pass.length >= 8 && /[A-Z]/.test(pass) && /[a-z]/.test(pass) && /[0-9]/.test(pass) && /[^A-Za-z0-9]/.test(pass);
};

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'error' | 'success' | null, msg: string }>({ type: null, msg: '' });

  useEffect(() => {
    if (!token) {
      setStatus({ type: 'error', msg: 'Invalid or missing reset token link.' });
    }
  }, [token]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, msg: '' });

    if (!token) return;

    if (!isValidPassword(formData.newPassword)) {
      setStatus({ type: 'error', msg: 'Password must contain at least 8 characters, with uppercase, lowercase, number, and special character.' });
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      setStatus({ type: 'error', msg: 'Passwords do not match.' });
      return;
    }

    setIsSubmitting(true);
    try {
      // Matches Android ResetPasswordRequest.forToken(token, newPassword)
      const { data } = await api.post('/api/auth/reset-password', {
        token: token,
        newPassword: formData.newPassword,
      });

      if (data.success) {
        setStatus({ type: 'success', msg: 'Password reset successfully. Redirecting to login...' });
        setTimeout(() => navigate('/login'), 2500);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setStatus({ type: 'error', msg: error.response?.data?.message || 'Failed to reset password.' });
      } else {
        setStatus({ type: 'error', msg: 'Network error.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Invalid Link</h2>
          <p className="text-gray-500 mb-6">This password reset link is invalid or has expired.</p>
          <button onClick={() => navigate('/login')} className="bg-brand-navy text-white px-6 py-2 rounded-lg font-medium">Back to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-text-black mb-2">Set New Password</h1>
          <p className="text-text-secondary text-sm">Please enter and confirm your new password below.</p>
        </div>

        {status.type === 'error' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{status.msg}</p>
          </div>
        )}

        {status.type === 'success' && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            <p className="text-sm text-green-800">{status.msg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-text-black mb-1">New Password</label>
            <input
              name="newPassword"
              onChange={handleChange}
              type="password"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
              placeholder="Min 8 chars (A-Z, a-z, 0-9, symbol)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Confirm Password</label>
            <input
              name="confirmPassword"
              onChange={handleChange}
              type="password"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-70 mt-2"
          >
            {isSubmitting ? 'Resetting...' : 'RESET PASSWORD'}
          </button>
        </form>
      </div>
    </div>
  );
}