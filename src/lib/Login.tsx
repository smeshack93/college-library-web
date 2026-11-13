import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { loginSchema } from '../schemas';
import type { LoginFormValues } from '../schemas';
import { api } from '../api';
import { useAuth } from './auth';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';
import { consumePendingLogoutMessage } from '../SessionManager';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoading, login } = useAuth();
  
  const [apiError, setApiError] = useState<string | null>(null);
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);
  const [isDeactivated, setIsDeactivated] = useState(false);
  
  const [showPassword, setShowPassword] = useState(false); 
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);

  const sessionExpired = location.state?.sessionExpired;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    const msg = consumePendingLogoutMessage();
    if (msg) setExpiredMessage(msg);
  }, []);

  useEffect(() => {
    if (user) {
      navigate(`/${user.role.toLowerCase()}`, { replace: true });
    }
  }, [user, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (user) {
    return null;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    setShowRegisterPrompt(false);
    setIsDeactivated(false);

    try {
      const { data } = await api.post('/api/auth/login', {
        ...values,
        platform: 'WEB',
      });

      if (data.success) {
        const role = data.role || data.user?.role; 
        const userData = data.user;
        
        if (role && userData) {
          login(userData);
          navigate(`/${role.toLowerCase()}`, { replace: true });
        }
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const response = error.response?.data;
        if (response?.code === 'ACCOUNT_NOT_FOUND') {
          setShowRegisterPrompt(true);
        } else if (response?.code === 'ACCOUNT_DEACTIVATED') {
          setIsDeactivated(true);
        } else {
          setApiError(response?.message || 'Invalid credentials. Please try again.');
        }
      } else {
        setApiError('An unexpected error occurred.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        <div className="text-center mb-8">
          <img 
            src="/logo.png" 
            alt="College Library Logo" 
            className="w-28 h-28 mx-auto mb-4 object-contain" 
          />
          <h1 className="text-3xl font-black text-text-black mb-2">College Library</h1>
          <p className="text-text-secondary">Sign in to continue</p>
        </div>

        {(sessionExpired || expiredMessage) && (
          <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
            <p className="text-sm text-orange-800">
              {expiredMessage || 'Your session expired. Please sign in again.'}
            </p>
          </div>
        )}

        {apiError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Email, Username, or Employee ID</label>
            <input
              {...register('identifier')}
              type="text"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy focus:border-brand-navy outline-none transition-all"
              placeholder="Enter your ID"
            />
            {errors.identifier && <p className="mt-1 text-sm text-red-600">{errors.identifier.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Password</label>
            <div className="relative">
              <input
                {...register('password')}
                type={showPassword ? 'text' : 'password'}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy focus:border-brand-navy outline-none transition-all pr-12"
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-70 flex justify-center"
          >
            {isSubmitting ? 'Signing in...' : 'LOGIN'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => navigate('/forgot-password', { state: { sessionExpired: false } })} 
            className="text-brand-navy font-semibold text-sm hover:underline"
          >
            Forgot Password?
          </button>
        </div>
        
        <div className="mt-2 text-center">
          <button 
            onClick={() => navigate('/register', { state: { sessionExpired: false } })} 
            className="text-brand-navy font-semibold text-sm hover:underline"
          >
            Don't have an account? Register
          </button>
        </div>
      </div>

      {showRegisterPrompt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="text-xl font-bold mb-2">Account Not Found</h3>
            <p className="text-text-secondary mb-6">
              No account exists with those details. Would you like to create a new account?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowRegisterPrompt(false)} className="flex-1 py-2 px-4 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button 
                onClick={() => navigate('/register', { state: { sessionExpired: false } })} 
                className="flex-1 py-2 px-4 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark"
              >
                Register Now
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeactivated && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="text-xl font-bold mb-2">Account Deactivated</h3>
            <p className="text-text-secondary mb-6">
              Your account has been deactivated. Please contact the system administrator for assistance.
            </p>
            <button onClick={() => setIsDeactivated(false)} className="w-full py-2 px-4 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark">
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}