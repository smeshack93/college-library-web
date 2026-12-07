import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { Layout } from '../components/Layout';
import { useAuth } from './auth';
import { useOverdue } from './OverdueContext';
import type { UserBorrow } from './types';
import { AlertCircle, BookOpen, Clock, CheckCircle2, XCircle, Phone, Mail, User, AlertTriangle } from 'lucide-react';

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
const getStatusConfig = (status?: string) => {
  switch ((status || '').toUpperCase()) {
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
  const { overdue, isOverdue, refresh: refreshOverdue } = useOverdue();

  const [borrows, setBorrows] = useState<UserBorrow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isReturning, setIsReturning] = useState<number | null>(null);

  const fetchBorrows = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/api/books/users/${user.id}/borrows`);
      if (data.success) {
        setBorrows(data.data || []);
      } else {
        setError(data.message || 'No borrow requests found');
      }
    } catch {
      setError('Failed to load borrow requests. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Fetch borrows + overdue info together so the banner and the list
  // are always in sync.
  useEffect(() => {
    fetchBorrows();
    refreshOverdue();
  }, [fetchBorrows, refreshOverdue]);

  const handleReturnRequest = async (borrow: UserBorrow) => {
    setFeedback(null);

    // Pre-check logic from Android MyRequestsViewModel
    if (!borrow.remark || borrow.remark.trim() === '') {
      setFeedback({
        type: 'error',
        message: 'This record has no librarian remark yet. Please contact the librarian to add a remark before returning the book.',
      });
      return;
    }

    if (!window.confirm(`Are you sure you want to return "${borrow.bookTitle}"?`)) return;

    setIsReturning(borrow.requestId);
    try {
      const { data } = await api.post('/api/books/return', {
        bookId: borrow.bookId,
        requestId: borrow.requestId,
      });

      if (data.success) {
        setFeedback({
          type: 'success',
          message: 'Return request submitted successfully',
        });
        await fetchBorrows();
        refreshOverdue(); // Banner clears once the return is pending
      } else {
        setFeedback({
          type: 'error',
          message: data.message || 'Failed to submit return request',
        });
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setFeedback({
        type: 'error',
        message: apiErr.response?.data?.message || 'Network error occurred',
      });
    } finally {
      setIsReturning(null);
    }
  };

  const canReturn = (borrow: UserBorrow) => {
    const status = (borrow.status || '').toUpperCase();
    return borrow.requestType !== 'RETURN' &&
           status === 'APPROVED' &&
           !borrow.hasApprovedReturn &&
           !borrow.hasPendingReturn;
  };

  // Helper that marks a row as overdue in the list.
  const isRowOverdue = (borrow: UserBorrow) => {
    if (!borrow.dueDate) return false;
    if (borrow.requestType === 'RETURN') return false;
    if ((borrow.status || '').toUpperCase() !== 'APPROVED') return false;
    if (borrow.hasPendingReturn || borrow.hasApprovedReturn) return false;
    return new Date(borrow.dueDate).getTime() < Date.now();
  };

  return (
    <Layout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">My Borrow Requests</h2>
        <p className="text-gray-500">Track your borrowed books and pending returns</p>
      </div>

      {/* Persistent overdue banner */}
      {isOverdue && (
        <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-3">
          <AlertTriangle className="text-orange-600 shrink-0" />
          <div>
            <p className="text-orange-800 font-semibold">
              You have {overdue.overdueCount} overdue book
              {overdue.overdueCount === 1 ? '' : 's'}.
            </p>
            <p className="text-orange-700 text-sm">
              Please submit a return request for
              {overdue.overdueCount === 1 ? ' it' : ' each of them'} below.
              You won't be able to borrow new books until that is done.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-lg border flex items-center gap-3 ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="text-green-600 shrink-0" />
          ) : (
            <AlertCircle className="text-red-600 shrink-0" />
          )}
          <p className="font-medium">{feedback.message}</p>
        </div>
      )}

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
            const rowOverdue = isRowOverdue(borrow);

            return (
              <div
                key={borrow.requestId}
                className={`bg-white rounded-xl shadow-sm border p-5 flex flex-col ${
                  rowOverdue ? 'border-orange-300 ring-1 ring-orange-200' : 'border-gray-100'
                }`}
              >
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
                  <span className={rowOverdue ? 'text-orange-600 font-semibold' : ''}>
                    Due: {formatDate(borrow.dueDate)}
                    {rowOverdue && ' (overdue)'}
                  </span>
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
                    className={`mt-auto w-full font-bold py-2 px-4 rounded-lg transition-colors disabled:opacity-50 text-white ${
                      rowOverdue
                        ? 'bg-orange-600 hover:bg-orange-700'
                        : 'bg-brand-navy hover:bg-brand-navy-dark'
                    }`}
                  >
                    {isReturning === borrow.requestId
                      ? 'Processing...'
                      : rowOverdue
                        ? 'Return Overdue Book'
                        : 'Return Book'}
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
