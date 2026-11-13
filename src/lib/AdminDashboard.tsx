import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { Users, Book, LogOut, UserCheck } from 'lucide-react';
import { useAuth } from './auth';

interface AdminStats {
  students: number;
  librarians: number;
  admins: number;
  books: number;
  pendingRequests: number;
  pendingInstitutionRequests?: number;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/api/admin/stats');
        if (data.success && data.data) {
          setStats(data.data);
        }
      } catch (error) {
        console.error('Failed to load stats', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <Layout hideTopLogout>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 text-center sm:text-left">System Administrator</h2>
      </div>

      {/* Stats Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8 font-mono text-sm text-text-black">
        {loading ? (
          <p>Loading statistics...</p>
        ) : stats ? (
          <div className="space-y-1">
            <p>Students: {stats.students}</p>
            <p>Librarians: {stats.librarians}</p>
            <p>Admins: {stats.admins}</p>
            <p>Books: {stats.books}</p>
            <p>Pending Requests: {stats.pendingRequests}</p>
            <div className="pt-1">
              <button 
                onClick={() => navigate('/admin/institution-requests')}
                className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-1 text-left"
              >
                Pending Institution Transfers: {stats.pendingInstitutionRequests ?? 0} ➡️ (Click to Review)
              </button>
            </div>
          </div>
        ) : (
          <p className="text-red-500">Failed to load statistics.</p>
        )}
      </div>

      {/* 2x2 Grid Navigation */}
      <div className="grid grid-cols-2 gap-4">
        <button onClick={() => navigate('/admin/librarians')} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 group">
          <UserCheck size={40} className="text-brand-navy group-hover:scale-110 transition-transform" />
          <span className="text-sm font-bold text-text-black text-center">Manage Librarians</span>
        </button>

        <button onClick={() => navigate('/admin/users')} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 group">
          <Users size={40} className="text-brand-navy group-hover:scale-110 transition-transform" />
          <span className="text-sm font-bold text-text-black text-center">Manage Users</span>
        </button>

        <button onClick={() => navigate('/admin/books')} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 group">
          <Book size={40} className="text-brand-navy group-hover:scale-110 transition-transform" />
          <span className="text-sm font-bold text-text-black text-center">Manage Books</span>
        </button>

        <button onClick={logout} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 group">
          <LogOut size={40} className="text-red-600 group-hover:scale-110 transition-transform" />
          <span className="text-sm font-bold text-text-black text-center">Logout</span>
        </button>
      </div>
    </Layout>
  );
}