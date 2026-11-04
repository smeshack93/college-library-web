import { useState, useEffect } from 'react';
import { api } from '../api';
import { Layout } from '../components/Layout';
import { useAuth } from './auth';
import type { UserBorrow } from './types';
import { AlertCircle, BookOpen, Clock, CheckCircle2, XCircle, Phone, Mail, User } from 'lucide-react';

// Helper to format the date similar to Android's SimpleDateFormat
const formatDate = (dateString?: string) => {
  if (!dateString) return 'N/A';
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return dateString;
  }
};

// Helper to get status icon and color
const getStatusConfig = (status: string) => {
  switch (status.toUpperCase()) {
    case 'APPROVED': return { icon: CheckCircle2, color: 'text-green-600', label: '✅ Approved' };
    case 'REJECTED': return { icon: XCircle, color: 'text-red-600', label: '❌ Rejected' };
    case 'COMPLETED':
    case 'RETURNED': return { icon: CheckCircle2, color: 'text-blue-600', label: '📚 Returned' };
    case 'RETURN_PENDING': return { icon: Clock, color: 'text-orange-600', label: '⏳ Return Pending' };
    default: return { icon: Clock, color: 'text-orange-600', label: '⏳ Pending Approval' };
  }
};

export default function MyRequests() {
  const { user } = useAuth();
  const [borrows, setBorrows] = useState<UserBorrow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReturning, setIsReturning] = useState<number | null>(null);

  const fetchBorrows = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/api/books/users/${user.id}/borrows`);
      if (data.success) {
        setBorrows(data.data || []);
      } else {
        setError(data.message || 'No borrow requests found');
      }
    } catch (err) {
      setError('Failed to load borrow requests. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBorrows();
  }, [user]);

  const handleReturnRequest = async (borrow: UserBorrow) => {
    // Pre-check logic from Android MyRequestsViewModel
    if (!borrow.remark || borrow.remark.trim() === '') {
      alert('This record has no librarian remark yet. Please contact the librarian to add a remark before returning the book.');
      return;
    }

    if (!window.confirm(`Are you sure you want to return "${borrow.bookTitle}"?`)) return;

    setIsReturning(borrow.requestId);
    try {
      const { data } = await api.post('/api/books/return', {
        bookId: borrow.bookId,
        requestId: borrow.requestId
      });

      if (data.success) {
        alert('Return request submitted successfully');
        fetchBorrows(); // Refresh list
      } else {
        alert(data.message || 'Failed to submit return request');
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Network error occurred');
    } finally {
      setIsReturning(null);
    }
  };

  const canReturn = (borrow: UserBorrow) => {
    const status = borrow.status.toUpperCase();
    return borrow.requestType !== 'RETURN' && 
           status === 'APPROVED' && 
           !borrow.hasApprovedReturn && 
           !borrow.hasPendingReturn;
  };

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Borrow Requests</h2>
        <p className="text-gray-500">Track your borrowed books and pending returns</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : error ? (
        <div className="text-center py-20 text-red-500 flex flex-col items-center gap-3">
          <AlertCircle size={48} />
          <p>{error}</p>
        </div>
      ) : borrows.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
          <p>No borrow requests found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {borrows.map((borrow) => {
            const statusConfig = getStatusConfig(borrow.status);
            const StatusIcon = statusConfig.icon;

            return (
              <div key={borrow.requestId} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900 leading-tight">{borrow.bookTitle}</h3>
                    <p className="text-sm text-gray-500">By {borrow.bookAuthor}</p>
                  </div>
                  <div className={`flex items-center gap-1 font-bold text-sm ${statusConfig.color}`}>
                    <StatusIcon size={16} />
                    {statusConfig.label}
                  </div>
                </div>

                <div className="flex justify-between text-xs text-gray-500 mt-2 mb-4">
                  <span>Borrowed: {formatDate(borrow.borrowDate || borrow.requestDate)}</span>
                  <span>Due: {formatDate(borrow.dueDate)}</span>
                </div>

                {/* Librarian Remark */}
                {borrow.remark && (
                  <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-700 mb-4 border border-gray-100">
                    <p className="font-semibold mb-1">💬 Remark ({borrow.remarkByName || 'Librarian'}):</p>
                    <p>{borrow.remark}</p>
                  </div>
                )}

                {/* Librarian Contact Info (if approved) */}
                {borrow.status === 'APPROVED' && (borrow.librarianName || borrow.librarianPhone) && (
                  <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-800 mb-4 border border-blue-100">
                    <p className="font-semibold mb-2 flex items-center gap-2"><User size={14} /> Approved by: {borrow.librarianName || 'Librarian'}</p>
                    {borrow.librarianPhone && <p className="flex items-center gap-2"><Phone size={14} /> {borrow.librarianPhone}</p>}
                    {borrow.librarianEmail && <p className="flex items-center gap-2"><Mail size={14} /> {borrow.librarianEmail}</p>}
                  </div>
                )}

                {/* Return Button */}
                {canReturn(borrow) && (
                  <button
                    onClick={() => handleReturnRequest(borrow)}
                    disabled={isReturning === borrow.requestId}
                    className="mt-auto w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {isReturning === borrow.requestId ? 'Processing...' : 'Return Book'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}