import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, X } from 'lucide-react';
import axios from 'axios';

const calculatePasswordStrength = (pass: string) => {
  let score = 0;
  if (pass.length >= 8) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[a-z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  if (score <= 2) return { label: 'Weak', color: 'text-red-500' };
  if (score <= 4) return { label: 'Medium', color: 'text-orange-500' };
  return { label: 'Strong', color: 'text-green-500' };
};

const isValidPassword = (pass: string) => {
  return (
    pass.length >= 8 &&
    /[A-Z]/.test(pass) &&
    /[a-z]/.test(pass) &&
    /[0-9]/.test(pass) &&
    /[^A-Za-z0-9]/.test(pass)
  );
};

export default function LibrarianForgotPassword() {
  const navigate = useNavigate();

  const [employeeId, setEmployeeId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');

  const [isVerified, setIsVerified] = useState(false);
  const [verifiedEmployeeId, setVerifiedEmployeeId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'error' | 'success' | null; msg: string }>({
    type: null,
    msg: '',
  });

  // Reset password modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const passStrength = calculatePasswordStrength(newPassword);
  const doPasswordsMatch = newPassword === confirmPassword && confirmPassword !== '';

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: null, msg: '' });

    const trimmedId = employeeId.trim();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedId || !trimmedName || !trimmedEmail) {
      setStatus({ type: 'error', msg: 'Please fill all fields' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'success', msg: 'Verifying...' });

    try {
      const { data } = await api.post('/api/librarian/verify-identity', {
        employeeId: trimmedId,
        fullName: trimmedName,
        email: trimmedEmail,
      });

      if (data?.success) {
        setIsVerified(true);
        setVerifiedEmployeeId(trimmedId);
        setStatus({
          type: 'success',
          msg: '✓ Identity verified! You can now reset your password.',
        });
      } else {
        setStatus({
          type: 'error',
          msg: `✗ Verification failed: ${data?.message || 'Please check your details.'}`,
        });
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setStatus({
          type: 'error',
          msg: `✗ Verification failed: ${error.response?.data?.message || 'Please try again.'}`,
        });
      } else {
        setStatus({ type: 'error', msg: '✗ Network error. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openResetModal = () => {
    if (!isVerified) {
      setStatus({ type: 'error', msg: 'Please verify your identity first' });
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleModalReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!isValidPassword(newPassword)) {
      setModalError(
        'Password must contain at least 8 characters, with uppercase, lowercase, number, and special character.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setModalError('Passwords do not match');
      return;
    }

    if (!verifiedEmployeeId) {
      setModalError('Error: Employee ID not verified');
      return;
    }

    setIsModalOpen(false);
    setIsLoading(true);
    setStatus({ type: 'success', msg: 'Resetting password...' });

    try {
      const { data } = await api.post('/api/librarian/reset-password', {
        employeeId: verifiedEmployeeId,
        newPassword,
      });

      if (data?.success) {
        setStatus({ type: 'success', msg: '✓ Password reset successfully!' });
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setStatus({
          type: 'error',
          msg: `✗ Password reset failed: ${data?.message || 'Please try again.'}`,
        });
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setStatus({
          type: 'error',
          msg: `✗ Password reset failed: ${error.response?.data?.message || 'Please try again.'}`,
        });
      } else {
        setStatus({ type: 'error', msg: '✗ Network error. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        <button
          type="button"
          onClick={() => navigate('/login')}
          disabled={isLoading}
          className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 text-sm font-medium transition-colors disabled:opacity-50"
        >
          <ArrowLeft size={16} /> Back to Login
        </button>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-text-black mb-2">Librarian Password Recovery</h1>
          <p className="text-text-secondary text-sm">
            Verify your staff details to unlock password reset.
          </p>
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

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Employee ID *</label>
            <input
              type="text"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              disabled={isLoading || isVerified}
              placeholder="Employee ID"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Full Name *</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isLoading || isVerified}
              placeholder="Full Name"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Email Address *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || isVerified}
              placeholder="Email Address"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none disabled:bg-gray-100"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || isVerified}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
          >
            {isLoading && !isVerified ? 'Verifying...' : 'VERIFY IDENTITY'}
          </button>

          <button
            type="button"
            onClick={openResetModal}
            disabled={isLoading || !isVerified}
            className={`w-full border border-brand-navy text-brand-navy hover:bg-gray-50 font-bold py-3 px-4 rounded-lg transition-colors ${
              !isVerified ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            RESET PASSWORD
          </button>
        </form>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-text-black">Reset Password</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {modalError}
              </div>
            )}

            <form onSubmit={handleModalReset} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-black mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars (A-Z, a-z, 0-9, symbol)"
                    className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {newPassword && (
                  <p className={`text-xs mt-1 font-medium ${passStrength.color}`}>
                    Strength: {passStrength.label}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-text-black mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
                />
                {confirmPassword && (
                  <p
                    className={`text-xs mt-1 font-medium ${
                      doPasswordsMatch ? 'text-green-500' : 'text-red-500'
                    }`}
                  >
                    {doPasswordsMatch ? 'Passwords match' : 'Passwords do not match'}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-brand-navy hover:bg-brand-navy-dark text-sm font-bold text-white"
                >
                  Reset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}