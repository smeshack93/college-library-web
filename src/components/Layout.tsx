import type { ReactNode } from 'react';
import { useAuth } from '../lib/auth';
import { LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

// Define the props, making hideTopLogout optional
interface LayoutProps {
  children: ReactNode;
  hideTopLogout?: boolean;
}

export function Layout({ children, hideTopLogout = false }: LayoutProps) {
  const { user, logout } = useAuth();

  if (!user) return null;

  // Determine dashboard path dynamically based on the user's role
  const getDashboardPath = () => {
    switch (user.role) {
      case 'ADMIN':
        return '/admin';
      case 'LIBRARIAN':
        return '/librarian';
      case 'STUDENT':
      default:
        return '/student';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-brand-navy text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Clickable Brand Link Redirecting to Dashboard */}
          <Link 
            to={getDashboardPath()} 
            className="flex items-center gap-3 hover:opacity-90 transition-opacity group cursor-pointer"
          >
            <img 
              src="/logo.png" 
              alt="Logo" 
              className="w-8 h-8 object-contain rounded-full bg-white group-hover:scale-105 transition-transform" 
            />
            <h1 className="text-xl font-bold tracking-wide group-hover:underline">
              College Library
            </h1>
          </Link>
          
          <div className="flex items-center gap-6">
            <span className="text-sm font-medium hidden sm:block">
              {user.username} ({user.role})
            </span>
            
            {/* Only show this button if hideTopLogout is false */}
            {!hideTopLogout && (
              <button 
                onClick={logout}
                className="flex items-center gap-2 text-sm bg-brand-navy-dark hover:bg-red-600 px-4 py-2 rounded-lg transition-colors"
              >
                <LogOut size={16} />
                Logout
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}