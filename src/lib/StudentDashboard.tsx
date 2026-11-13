import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Book, ClipboardList, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth';
import { api } from '../api';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const { data } = await api.get('/api/user/institution-branding');
        if (data.success && data.data && data.data.logo_image_url) {
          setLogoUrl(data.data.logo_image_url);
        }
      } catch (err) {
        console.error('Failed to load institution logo', err);
      }
    };
    fetchBranding();
  }, []);

  const menuItems = [
    { title: 'Library Books', icon: Book, path: '/student/books', color: 'bg-blue-50 text-blue-600' },
    { title: 'My Requests', icon: ClipboardList, path: '/student/requests', color: 'bg-orange-50 text-orange-600' },
    { title: 'My Profile', icon: User, path: '/student/profile', color: 'bg-green-50 text-green-600' },
    { title: 'Logout', icon: LogOut, onClick: logout, color: 'bg-red-50 text-red-600' },
  ];

  return (
    <Layout hideTopLogout>
      <div className="mb-8 text-center mt-6">
        <div className="w-24 h-24 bg-brand-navy rounded-full mx-auto mb-4 flex items-center justify-center shadow-md overflow-hidden border-2 border-gray-100">
          {logoUrl ? (
            <img src={logoUrl} alt="Institution Logo" className="w-full h-full object-cover" />
          ) : (
            <span className="text-white font-bold text-3xl">CL</span>
          )}
        </div>
        <h2 className="text-2xl font-bold text-gray-800">
          Welcome, {user?.username || 'Student'}
        </h2>
        <p className="text-gray-500">College Library {user?.institution ? `• ${user.institution}` : ''}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
        {menuItems.map((item) => (
          <button
            key={item.title}
            onClick={() => item.onClick ? item.onClick() : navigate(item.path!)}
            className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex flex-col items-center justify-center gap-3 group h-40"
          >
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${item.color} group-hover:scale-110 transition-transform`}>
              <item.icon size={32} />
            </div>
            <span className="text-sm md:text-base font-semibold text-gray-700 text-center">{item.title}</span>
          </button>
        ))}
      </div>
    </Layout>
  );
}