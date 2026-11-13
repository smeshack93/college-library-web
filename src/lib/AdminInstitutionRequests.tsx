import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import {
  ArrowLeft, CheckCircle, XCircle, Building2, User, Clock, History,
} from 'lucide-react';

interface InstitutionRequest {
  id: number;
  user_id?: number;
  librarian_id?: number;
  user_type: 'STUDENT' | 'LIBRARIAN';
  current_institution: string;
  requested_institution: string;
  reason?: string;
  status: string;
  admin_notes?: string;
  account_name?: string;
  account_email?: string;
  created_at: string;
  updated_at?: string;
}

type Tab = 'PENDING' | 'HISTORY';

export default function AdminInstitutionRequests() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('PENDING');
  const [allRequests, setAllRequests] = useState<InstitutionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // Fetch ALL once (pending + history) — same request the Android app makes.
  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/api/admin/institution-requests', {
        params: { status: 'ALL' },
      });
      if (data.success) {
        setAllRequests(data.data || []);
      } else {
        setError(data.message || 'Failed to load institution requests.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load institution requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Client-side filter — matches the Android filter logic exactly.
  const displayedRequests = allRequests.filter((r) => {
    const s = (r.status || 'PENDING').trim().toUpperCase();
    if (tab === 'HISTORY') {
      return (
        s === 'APPROVED' ||
        s === 'REJECTED' ||
        s === 'DENIED' ||
        s === 'CANCELLED' ||
        s === 'COMPLETED'
      );
    }
    return s === 'PENDING';
  });

  const handleAction = async (requestId: number, action: 'APPROVE' | 'REJECT') => {
    setProcessingId(requestId);
    setError(null);
    try {
      const { data } = await api.post(
        `/api/admin/institution-requests/${requestId}/process`,
        { action }
      );
      if (data.success) {
        // Re-fetch everything so both tabs stay accurate.
        await fetchRequests();
      } else {
        setError(data.message || 'Failed to process request.');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Network error processing request.');
    } finally {
      setProcessingId(null);
    }
  };

  const emptyMessage =
    tab === 'HISTORY'
      ? 'No processed institution transfer requests found.'
      : 'No pending institution transfer requests found.';

  return (
    <Layout hideTopLogout>
      <button
        onClick={() => navigate('/admin')}
        className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium transition-colors"
      >
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          Institution Transfer Management
        </h2>
        <p className="text-gray-500 text-sm">
          Review pending transfers, and browse the full approval history.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200">
        <button
          onClick={() => setTab('PENDING')}
          className={`flex items-center gap-2 px-4 py-2 -mb-px text-sm font-semibold border-b-2 transition-colors ${
            tab === 'PENDING'
              ? 'border-brand-navy text-brand-navy'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Clock size={16} /> Pending Requests
          {allRequests.filter(
            (r) => (r.status || 'PENDING').trim().toUpperCase() === 'PENDING'
          ).length > 0 && (
            <span className="ml-1 bg-blue-100 text-blue-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
              {
                allRequests.filter(
                  (r) => (r.status || 'PENDING').trim().toUpperCase() === 'PENDING'
                ).length
              }
            </span>
          )}
        </button>
        <button
          onClick={() => setTab('HISTORY')}
          className={`flex items-center gap-2 px-4 py-2 -mb-px text-sm font-semibold border-b-2 transition-colors ${
            tab === 'HISTORY'
              ? 'border-brand-navy text-brand-navy'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <History size={16} /> Request History
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : displayedRequests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <Building2 size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600 font-medium">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedRequests.map((req) => {
            const statusUpper = (req.status || 'PENDING').trim().toUpperCase();
            const isTerminal =
              statusUpper === 'APPROVED' ||
              statusUpper === 'REJECTED' ||
              statusUpper === 'DENIED' ||
              statusUpper === 'CANCELLED' ||
              statusUpper === 'COMPLETED';

            const statusStyles =
              statusUpper === 'APPROVED'
                ? 'bg-green-50 text-green-700 border-green-200'
                : statusUpper === 'REJECTED'
                ? 'bg-red-50 text-red-700 border-red-200'
                : 'bg-yellow-50 text-yellow-700 border-yellow-200';

            return (
              <div
                key={req.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                      {req.user_type}
                    </span>
                    <h3 className="font-bold text-gray-800 flex items-center gap-1">
                      <User size={16} /> {req.account_name || 'Unknown User'}
                    </h3>
                    <span className="text-gray-400 text-xs">
                      ({req.account_email})
                    </span>
                    {tab === 'HISTORY' && (
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full border ${statusStyles}`}
                      >
                        {statusUpper}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 pt-1">
                    Moving from{' '}
                    <span className="font-semibold text-gray-800">
                      {req.current_institution}
                    </span>{' '}
                    ➡️{' '}
                    <span className="font-semibold text-brand-navy">
                      {req.requested_institution}
                    </span>
                  </p>

                  {req.reason && (
                    <p className="text-xs text-gray-500 italic bg-gray-50 p-2 rounded-lg mt-2">
                      Reason: "{req.reason}"
                    </p>
                  )}

                  {req.admin_notes && tab === 'HISTORY' && (
                    <p className="text-xs text-gray-500 italic bg-blue-50 p-2 rounded-lg mt-2">
                      Admin notes: "{req.admin_notes}"
                    </p>
                  )}

                  <p className="text-xs text-gray-400">
                    Requested on: {new Date(req.created_at).toLocaleString()}
                    {req.updated_at && tab === 'HISTORY' && (
                      <> · Processed: {new Date(req.updated_at).toLocaleString()}</>
                    )}
                  </p>
                </div>

                {/* Action buttons only for pending, non-terminal rows */}
                {tab === 'PENDING' && !isTerminal && (
                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <button
                      disabled={processingId === req.id}
                      onClick={() => handleAction(req.id, 'APPROVE')}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                      <CheckCircle size={16} /> Approve
                    </button>
                    <button
                      disabled={processingId === req.id}
                      onClick={() => handleAction(req.id, 'REJECT')}
                      className="flex-1 md:flex-none flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                      <XCircle size={16} /> Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
