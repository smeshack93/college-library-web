import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

// Live password checklist rules
const PASSWORD_REQUIREMENTS = [
  { label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
  { label: 'An uppercase letter (A-Z)', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'A lowercase letter (a-z)', test: (v: string) => /[a-z]/.test(v) },
  { label: 'A number (0-9)', test: (v: string) => /\d/.test(v) },
  { label: 'A special character (! @ # $ %)', test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

// Helper to mimic Android's PasswordUtils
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
  return pass.length >= 8 && /[A-Z]/.test(pass) && /[a-z]/.test(pass) && /[0-9]/.test(pass) && /[^A-Za-z0-9]/.test(pass);
};

// Standard email regex matching Android's Patterns.EMAIL_ADDRESS pattern approach
const isValidEmail = (email: string) => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

// Mirrors Android's isValidFullName() helper (uses Unicode letter class \p{L}).
const isValidFullName = (fullName: string) => {
  if (!fullName || fullName.trim().length === 0) {
    return false;
  }
  return /^\p{L}+(?:[\s'\-]\p{L}+)*$/u.test(fullName);
};

const toAllCaps = (input: string) => {
  return input.toUpperCase();
};

const isAllCaps = (text: string) => {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return trimmed === toAllCaps(trimmed);
};

// Mirrors Android's isValidPhone() helper
const isValidPhone = (phone: string) => {
  if (!phone || phone.length === 0) {
    return false;
  }

  if (phone.charAt(0) !== '+' && phone.charAt(0) !== '0') {
    return false;
  }

  const digitsPart = phone.startsWith('+') ? phone.substring(1) : phone;

  if (!/^\d+$/.test(digitsPart)) {
    return false;
  }

  if (digitsPart.length < 10) {
    return false;
  }

  if (/^0+$/.test(digitsPart)) {
    return false;
  }

  return true;
};

export default function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    phone: '',
    college: '',
    level: 'NTA Level 4',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const levels = ["NTA Level 4", "NTA Level 5", "NTA Level 6", "Degree", "Masters", "PhD", "NVA", "Secretarial", "Others"];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const nextValue = name === 'fullName' || name === 'college' ? toAllCaps(value) : value;
    setFormData({ ...formData, [name]: nextValue });
  };

  const passStrength = calculatePasswordStrength(formData.password);
  const doPasswordsMatch = formData.password === formData.confirmPassword && formData.confirmPassword !== '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    setSuccessMsg(null);

    const upperFullName = toAllCaps(formData.fullName.trim());
    const upperCollege = toAllCaps(formData.college.trim());

    if (!formData.username || !formData.email || !upperFullName || !formData.phone || !upperCollege) {
      setApiError('Please fill in all required fields.');
      return;
    }

    if (!isValidFullName(upperFullName)) {
      setApiError('Full name can only contain letters, spaces, hyphens and apostrophes');
      return;
    }

    if (!isAllCaps(upperFullName)) {
      setApiError('Please fill your full name in CAPITAL LETTERS (e.g. JOHN DOE)');
      return;
    }

    if (!isValidPhone(formData.phone)) {
      setApiError('Phone must start with + or 0, contain at least 10 digits, and not be all zeros');
      return;
    }

    if (!isValidEmail(formData.email)) {
      setApiError('Please enter a valid email address (e.g. name@example.com)');
      return;
    }

    if (!isAllCaps(upperCollege)) {
      setApiError('Please fill your College / University in CAPITAL LETTERS (e.g. UNIVERSITY OF DAR ES SALAAM)');
      return;
    }

    if (!isValidPassword(formData.password)) {
      setApiError('Password must be at least 8 characters with upper & lower case letters, a number, and a special character.');
      return;
    }
    if (!doPasswordsMatch) {
      setApiError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data } = await api.post('/api/auth/register', {
        username: formData.username,
        email: formData.email,
        fullName: upperFullName,
        password: formData.password,
        ntaLevel: formData.level,
        phone: formData.phone,
        college: upperCollege,
      });

      if (data.success || data.message) {
        setSuccessMsg('Registration Successful! Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setApiError(error.response?.data?.message || 'Registration failed. Please try again.');
      } else {
        setApiError('An unexpected error occurred.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 py-12">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-lg p-8 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-text-black mb-2">Create an Account</h1>
          <p className="text-text-secondary text-sm">Join the College Library System</p>
        </div>

        {apiError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{apiError}</p>
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            <p className="text-sm text-green-800">{successMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-black mb-1">Username *</label>
              <input name="username" value={formData.username} onChange={handleChange} type="text" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-black mb-1">Full Name *</label>
              <input name="fullName" value={formData.fullName} onChange={handleChange} type="text" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Email *</label>
            <input name="email" value={formData.email} onChange={handleChange} type="email" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-black mb-1">Phone *</label>
              <input name="phone" value={formData.phone} onChange={handleChange} type="tel" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-black mb-1">College *</label>
              <input name="college" value={formData.college} onChange={handleChange} type="text" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Education Level</label>
            <select name="level" value={formData.level} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none bg-white">
              {levels.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Password *</label>
            <div className="relative">
              <input
                name="password"
                value={formData.password}
                onChange={handleChange}
                type={showPassword ? "text" : "password"}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none pr-10"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {formData.password && (
              <>
                <p className={`text-xs mt-1 font-medium ${passStrength.color}`}>Strength: {passStrength.label}</p>

                {/* Live checklist of password requirements (hidden until typing) */}
                <ul className="rules mt-2 space-y-1 text-xs">
                  {PASSWORD_REQUIREMENTS.map(({ label, test }) => {
                    const met = test(formData.password);
                    return (
                      <li
                        key={label}
                        className={`flex items-center gap-1.5 transition-colors ${
                          met ? 'ok text-green-600 font-medium' : 'text-gray-500'
                        }`}
                      >
                        <span aria-hidden="true">{met ? '✓' : '•'}</span>
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-black mb-1">Confirm Password *</label>
            <input
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              type={showPassword ? "text" : "password"}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
            />
            {formData.confirmPassword && (
              <p className={`text-xs mt-1 font-medium ${doPasswordsMatch ? 'text-green-500' : 'text-red-500'}`}>
                {doPasswordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-70 mt-4"
          >
            {isSubmitting ? 'Registering...' : 'REGISTER'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button onClick={() => navigate('/login')} className="text-brand-navy font-semibold text-sm hover:underline">
            Already have an account? Login
          </button>
        </div>
      </div>
    </div>
  );
}
