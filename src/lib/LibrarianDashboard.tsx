import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { Book, CheckCircle, XCircle, RefreshCw, BarChart2, History, PlusCircle, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth';
import axios from 'axios';

interface Stats {
  activeUsers: number;
  totalBooks: number;
  availableBooks: number;
  pendingRequests: number;
  activeLibrarians: number;
}

interface BorrowRequest {
  id: number;
  bookTitle: string;
  bookAuthor: string;
  userName: string;
  userNtaLevel: string;
  requestDate: string;
  requestType: string; // 'BORROW' | 'RETURN'
  status: string;
  notes?: string;
}

export default function LibrarianDashboard() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [pendingRequests, setPendingRequests] = useState<BorrowRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // State for the Action Modal
  const [selectedRequest, setSelectedRequest] = useState<BorrowRequest | null>(null);
  const [actionType, setActionType] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsRes, requestsRes, brandingRes] = await Promise.all([
        api.get('/api/librarian/statistics'),
        api.get('/api/librarian/requests/pending'),
        api.get('/api/librarian/institution-branding').catch(() => null)
      ]);

      // Parse Statistics
      if (statsRes.data.success && statsRes.data.data) {
        const d = statsRes.data.data;
        setStats({
          activeUsers: d.activeUsers ?? d.active_users ?? 0,
          totalBooks: d.totalBooks ?? d.total_books ?? 0,
          availableBooks: d.availableBooks ?? d.available_books ?? 0,
          pendingRequests: d.pendingRequests ?? d.pending_requests ?? 0,
          activeLibrarians: d.activeLibrarians ?? d.active_librarians ?? 0,
        });
      }

      // Parse Pending Requests
      if (requestsRes.data.success) {
        const reqData = requestsRes.data.data || requestsRes.data.requests || [];
        setPendingRequests(reqData);
      }

      // Parse Institution Branding Logo
      if (brandingRes?.data?.success && brandingRes?.data?.data?.logo_image_url) {
        setLogoUrl(brandingRes.data.data.logo_image_url);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleActionClick = (request: BorrowRequest, type: 'APPROVE' | 'REJECT') => {
    setSelectedRequest(request);
    setActionType(type);
    setRejectNotes('');
  };

  const submitAction = async () => {
    if (!selectedRequest || !actionType) return;
    setIsSubmitting(true);
    setError(null);

    try {
      if (actionType === 'APPROVE') {
        await api.post(`/api/librarian/requests/${selectedRequest.id}/approve`);
      } else {
        if (!rejectNotes.trim()) {
          setError('Please provide a reason for rejection.');
          setIsSubmitting(false);
          return;
        }
        await api.post(`/api/librarian/requests/${selectedRequest.id}/reject`, { notes: rejectNotes });
      }

      // Refresh data on success
      setSelectedRequest(null);
      setActionType(null);
      fetchDashboardData();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Action failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout hideTopLogout>
      <div className="mb-8 flex justify-between items-end">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-brand-navy rounded-full flex items-center justify-center shadow-md overflow-hidden border-2 border-gray-100 shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt="Institution Logo" className="w-full h-full object-cover" />
            ) : (
              <span className="text-white font-bold text-xl">CL</span>
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Librarian Dashboard</h2>
            <p className="text-gray-500">Manage library resources for {user?.institution || 'your institution'}.</p>
          </div>
        </div>
        <button onClick={fetchDashboardData} className="flex items-center gap-2 text-brand-navy font-semibold text-sm hover:underline bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-100">
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> Refresh Data
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {error}
        </div>
      )}

      {/* QUICK ACTIONS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <button onClick={() => navigate('/librarian/books')} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center"><Book size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">My Books</span><span className="text-xs text-gray-500">Manage institution</span></div>
        </button>
        <button onClick={() => navigate('/librarian/add-book')} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-50 text-green-600 flex items-center justify-center"><PlusCircle size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">Add Book</span><span className="text-xs text-gray-500">Upload new resource</span></div>
        </button>
        <button onClick={() => navigate('/librarian/history')} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center"><History size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">History</span><span className="text-xs text-gray-500">All processed requests</span></div>
        </button>
        <button onClick={() => navigate('/librarian/analytics')} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center"><BarChart2 size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">Analytics</span><span className="text-xs text-gray-500">View trends</span></div>
        </button>
        <button onClick={() => navigate('/librarian/profile')} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center"><User size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">My Profile</span><span className="text-xs text-gray-500">Account settings</span></div>
        </button>
        <button onClick={logout} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center"><LogOut size={24} /></div>
          <div className="text-left"><span className="block font-semibold text-gray-700">Logout</span><span className="text-xs text-gray-500">End session</span></div>
        </button>
      </div>

      {/* STATISTICS CARD */}
      {stats && (
        <div className="bg-brand-navy text-white rounded-xl shadow-md p-6 mb-8">
          <h3 className="font-bold text-lg mb-4">LIBRARY STATISTICS</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div><p className="text-sm text-blue-200">Active Students</p><p className="text-2xl font-bold">{stats.activeUsers}</p></div>
            <div><p className="text-sm text-blue-200">Active Librarians</p><p className="text-2xl font-bold">{stats.activeLibrarians}</p></div>
            <div><p className="text-sm text-blue-200">Total Books</p><p className="text-2xl font-bold">{stats.totalBooks}</p></div>
            <div><p className="text-sm text-blue-200">Available Books</p><p className="text-2xl font-bold">{stats.availableBooks}</p></div>
            <div className="bg-white/10 p-2 rounded-lg"><p className="text-sm text-white">Pending Requests</p><p className="text-2xl font-bold">{stats.pendingRequests}</p></div>
          </div>
        </div>
      )}

      {/* PENDING REQUESTS LIST */}
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          📋 Pending Requests <span className="bg-orange-100 text-orange-800 text-sm py-1 px-3 rounded-full">{pendingRequests.length}</span>
        </h3>
        
        {isLoading ? (
          <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div></div>
        ) : pendingRequests.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-xl border border-gray-100 text-gray-500 shadow-sm">
            No pending requests at this time.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pendingRequests.map((req) => (
              <div key={req.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-gray-800">{req.userName} ({req.userNtaLevel})</span>
                    <span className={`text-xs font-bold px-2 py-1 rounded-md ${req.requestType === 'RETURN' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {req.requestType}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-700 mb-1">{req.bookTitle}</p>
                  <p className="text-xs text-gray-500 mb-4">Requested: {new Date(req.requestDate).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2 mt-2">
                  <button 
                    onClick={() => handleActionClick(req, 'APPROVE')}
                    className="flex-1 bg-green-50 hover:bg-green-100 text-green-700 font-semibold py-2 px-3 rounded-lg text-sm transition-colors flex items-center justify-center gap-1"
                  >
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button 
                    onClick={() => handleActionClick(req, 'REJECT')}
                    className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 font-semibold py-2 px-3 rounded-lg text-sm transition-colors flex items-center justify-center gap-1"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ACTION MODAL */}
      {selectedRequest && actionType && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold mb-2">
              {actionType === 'APPROVE' ? 'Approve Request' : 'Reject Request'}
            </h3>
            <p className="text-gray-600 mb-4 text-sm">
              {actionType === 'APPROVE' 
                ? `Are you sure you want to approve the ${selectedRequest.requestType.toLowerCase()} request for "${selectedRequest.bookTitle}"?` 
                : `You are rejecting the ${selectedRequest.requestType.toLowerCase()} request for "${selectedRequest.bookTitle}".`}
            </p>
            
            {actionType === 'REJECT' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Rejection *</label>
                <textarea 
                  value={rejectNotes}
                  onChange={(e) => setRejectNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none resize-none"
                  rows={3}
                  placeholder="Enter reason for rejection..."
                />
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button 
                onClick={() => { setSelectedRequest(null); setActionType(null); }} 
                disabled={isSubmitting}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={submitAction} 
                disabled={isSubmitting}
                className={`flex-1 py-2 px-4 rounded-lg font-medium text-white disabled:opacity-50 ${actionType === 'APPROVE' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
              >
                {isSubmitting ? 'Processing...' : (actionType === 'APPROVE' ? 'Confirm Approve' : 'Confirm Reject')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}