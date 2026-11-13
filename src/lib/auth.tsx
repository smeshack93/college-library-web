import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../api';
import { useNavigate, useLocation } from 'react-router-dom';
import { touch, isExpired, clearTimestamp, attachActivityListeners } from '../SessionManager';

export type Role = 'STUDENT' | 'LIBRARIAN' | 'ADMIN';

export interface User {
  id: number;
  role: Role;
  type: string;
  username: string;
  email: string;
  institution: string;
  fullName?: string;
  level?: string;
  phone?: string;
  avatarUrl?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userData: User) => void;
  updateUser: (updatedData: Partial<User>) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setPendingLogoutMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let isMounted = true;
    
    // Only check session if we are NOT on public auth pages
    const isPublicPage = ['/login', '/register', '/forgot-password', '/reset-password'].includes(location.pathname);

    const bootstrapSession = async () => {
      if (isPublicPage) {
        setIsLoading(false);
        return;
      }

      // ---- NEW: enforce idle timeout on cold start / resume (mirrors Android) ----
      if (isExpired()) {
        clearTimestamp();
        setPendingLogoutMessage('INACTIVITY');
        setUser(null);
        navigate('/login', { replace: true, state: { sessionExpired: true } });
        setIsLoading(false);
        return;
      }
      // ---- end new ----

      try {
        const { data } = await api.get('/api/auth/me', { timeout: 5000 });
        if (isMounted && data.success) {
          setUser(data.user);
        }
      } catch (error) {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    bootstrapSession();

    const handleUnauthorized = () => {
      setUser(null);
      // replace: true ensures they can't hit the "Back" button to bypass the login
      navigate('/login', { replace: true, state: { sessionExpired: true } });
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [navigate, location.pathname]);

  // Idle-timer + forced-logout listener (ports Android SessionManager).
  useEffect(() => {
    // Don't track activity on public pages – mirrors Android where LoginActivity
    // doesn't call touch().
    const publicPages = ['/login', '/register', '/forgot-password', '/reset-password'];
    if (publicPages.includes(location.pathname)) return;
    touch();                                // baseline timestamp on entry
    const detach = attachActivityListeners();
    const handleForceLogout = () => {
      setUser(null);
      clearTimestamp();
      // Replace so the back button can't return to a protected page.
      navigate('/login', { replace: true });
    };
    window.addEventListener('auth:force-logout', handleForceLogout);
    return () => {
      detach();
      window.removeEventListener('auth:force-logout', handleForceLogout);
    };
  }, [location.pathname, navigate]);

  const login = (userData: User) => {
    setUser(userData);
  };

  // Allows instant UI updates after profile edits
  const updateUser = (updatedData: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...updatedData } : null);
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      setUser(null);
      clearTimestamp();                       // <-- NEW
      // replace: true ensures they can't hit the "Back" button to return to a protected page
      navigate('/login', { replace: true });
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}