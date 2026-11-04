import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import axios from 'axios';

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Student');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'error' | 'success' | null, msg: string }>({ type: null, msg: '' });

  const roles = ["Student", "Librarian", "Administrator"];

  const sendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, msg: '' });

    // 1. Android logic: Route Librarians to a different screen/flow
    if (role === 'Librarian') {
      // In your Android app this went to LibrarianForgotPasswordActivity.
      // For web, you can route them to a separate page or show a message.
      navigate('/librarian-forgot-password'); // Assuming you will create this route later
      return;
    }

    // 2. Validate Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      setStatus({ type: 'error', msg: 'Please enter a valid email address.' });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: 'success', msg: 'Sending reset link...' });

    try {
      const { data } = await api.post('/api/auth/forgot-password', { email });

      if (data.success || data.message) {
        setStatus({ type: 'success', msg: '✓ ' + (data.message || 'Check your email for the reset link') });
        
        // Auto redirect after 3 seconds like Android
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setStatus({ type: 'error', msg: error.response?.data?.message || 'Failed to send reset link.' });
      } else {
        setStatus({ type: 'error', msg: 'Network error. Please try again.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        
        <button 
          onClick={() => navigate('/login')} 
          className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 text-sm font-medium transition-colors"
        >
          <ArrowLeft size={16} /> Back to Login
        </button>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-text-black mb-2">Reset Password</h1>
          <p className="text-text-secondary text-sm">Select your role and enter your email to receive a reset link.</p>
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

        <form onSubmit={sendResetLink} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-text-black mb-1">I am a...</label>
            <select 
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none bg-white transition-all"
            >
              {roles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none transition-all"
              placeholder="Enter your email"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-70 flex justify-center mt-2"
          >
            {isSubmitting ? 'Sending...' : 'SEND RESET LINK'}
          </button>
        </form>

      </div>
    </div>
  );
}