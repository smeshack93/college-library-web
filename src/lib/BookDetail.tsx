import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Layout } from '../components/Layout';
import { useAuth } from './auth';
import { useOverdue } from './OverdueContext';
import type { Book } from './types';
import { ArrowLeft, BookOpen, AlertTriangle, CheckCircle } from 'lucide-react';

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOverdue, overdue, refresh: refreshOverdue } = useOverdue();

  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRequesting, setIsRequesting] = useState(false);

  // Modal & status state
  const [showConfirm, setShowConfirm] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const fetchBook = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const { data } = await api.get(`/api/books/${id}`);
        if (active && data.success) {
          setBook(data.data);
        }
      } catch {
        if (active) {
          setErrorMsg('Failed to load book details.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    if (id) {
      fetchBook();
    } else {
      setIsLoading(false);
      setErrorMsg('Book not found.');
    }

    return () => {
      active = false;
    };
  }, [id]);

  const available = book ? (book.available_quantity ?? book.availableQuantity ?? 0) : 0;

  const handleRequestClick = () => {
    if (!book || available <= 0 || isOverdue || requestSuccess) return;
    setShowConfirm(true);
  };

  const handleOverdueRejection = (message?: string) => {
    setErrorMsg(
      message ||
        'You have an overdue book. Please submit a return request before borrowing anything else.',
    );
    refreshOverdue();
  };

  const executeRequest = async () => {
    if (!user || !book || isOverdue) return;
    setShowConfirm(false);
    setIsRequesting(true);
    setErrorMsg(null);

    try {
      const { data } = await api.post('/api/books/request', {
        userId: user.id,
        bookId: book.id,
      });

      if (data.success) {
        setRequestSuccess(true);
        const updatedAvailable = Math.max(0, available - 1);
        setBook({
          ...book,
          available_quantity: updatedAvailable,
          availableQuantity: updatedAvailable,
        });
      } else if (data.code === 'OVERDUE_RETURN_REQUIRED') {
        handleOverdueRejection(data.message);
      } else {
        setErrorMsg(data.message || 'Failed to request book.');
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { code?: string; message?: string } } };
      if (err.response?.data?.code === 'OVERDUE_RETURN_REQUIRED') {
        handleOverdueRejection(err.response.data.message);
      } else {
        setErrorMsg(err.response?.data?.message || 'Network error occurred.');
      }
    } finally {
      setIsRequesting(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="text-center py-20">Loading...</div>
      </Layout>
    );
  }

  if (!book) {
    return (
      <Layout>
        <div className="text-center py-20 text-red-500">{errorMsg || 'Book not found'}</div>
      </Layout>
    );
  }

  const levelMismatch =
    user?.institution && book.nta_level && user.institution !== book.nta_level;

  return (
    <Layout>
      <div className="mb-6 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 border border-gray-200"
        >
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        <h2 className="text-xl font-bold text-gray-800">Book Details</h2>
      </div>

      {isOverdue && (
        <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-3">
          <AlertTriangle className="text-orange-600 shrink-0" />
          <p className="text-orange-800 font-medium">
            You have {overdue.overdueCount} overdue book
            {overdue.overdueCount === 1 ? '' : 's'}. Please submit a return
            request from "My Requests" before borrowing anything else.
          </p>
        </div>
      )}

      {requestSuccess && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <CheckCircle className="text-green-600 shrink-0" />
          <p className="text-green-800 font-medium">
            Book requested successfully! Check "My Requests" for status.
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <AlertTriangle className="text-red-600 shrink-0" />
          <p className="text-red-800 font-medium">{errorMsg}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8 max-w-3xl mx-auto">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-1/3 h-64 bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden">
            {book.cover_image_url || book.coverImageUrl ? (
              <img
                src={book.cover_image_url || book.coverImageUrl}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <BookOpen size={64} className="text-gray-300" />
            )}
          </div>

          <div className="w-full md:w-2/3 flex flex-col">
            <h1 className="text-3xl font-black text-gray-900 mb-2">{book.title}</h1>
            <p className="text-lg text-gray-600 mb-6">By {book.author}</p>

            <div className="grid grid-cols-2 gap-y-4 gap-x-2 text-sm mb-8">
              <div>
                <span className="text-gray-500 block">ISBN</span>
                <span className="font-medium text-gray-900">{book.isbn || 'N/A'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Category</span>
                <span className="font-medium text-gray-900">{book.category || 'N/A'}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Level</span>
                <span className="font-medium text-gray-900">
                  {book.nta_level || book.level || 'General'}
                </span>
              </div>
              <div>
                <span className="text-gray-500 block">Total Copies</span>
                <span className="font-medium text-gray-900">{book.quantity}</span>
              </div>
            </div>

            <div className="mt-auto">
              <div className="flex items-center justify-between mb-4">
                <span className="text-gray-600 font-medium">Availability:</span>
                <span
                  className={`text-lg font-bold ${
                    available > 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {available > 0 ? `${available} Available` : 'Out of Stock'}
                </span>
              </div>
              <button
                onClick={handleRequestClick}
                disabled={available === 0 || isRequesting || requestSuccess || isOverdue}
                className="w-full bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                {isRequesting
                  ? 'Requesting...'
                  : requestSuccess
                    ? 'Requested'
                    : isOverdue
                      ? 'Return overdue book first'
                      : 'Request This Book'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-2">
              {levelMismatch ? 'Level Mismatch' : 'Confirm Borrow'}
            </h3>
            <p className="text-gray-600 mb-4">
              {levelMismatch
                ? `This book is for ${book.nta_level}, but you are ${user?.institution}. Do you still want to request it?`
                : 'Are you sure you want to request this book?'}
            </p>
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg mb-6 text-sm text-orange-800">
              ⚠️ Remember to tell the Librarian to add a remark on this record when it is being collected or returned. It is your responsibility to ensure that the remark is added.
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={executeRequest}
                className="flex-1 py-2 px-4 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark"
              >
                Yes, Request
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
