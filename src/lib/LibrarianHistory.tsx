import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { Search, MessageSquare, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HistoryItem {
  id: number;
  userName: string;
  userNtaLevel: string;
  bookTitle: string;
  bookAuthor: string;
  requestDate: string;
  requestType: string;
  status: string;
  approvalDate?: string;
  returnDate?: string;
  notes?: string;
  remark?: string;
  remarkByName?: string;
  remarkDate?: string;
}

export default function LibrarianHistory() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [type, setType] = useState('ALL');

  // Modal state for adding a remark
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [remarkText, setRemarkText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/api/librarian/requests/history', {
        params: { status, requestType: type, search, limit: 200 }
      });
      if (data.success) {
        setHistory(data.data || []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory();
    }, 400); // Debounce search
    return () => clearTimeout(timer);
  }, [search, status, type]);

  const submitRemark = async () => {
    if (!selectedItem || !remarkText.trim()) return;
    setIsSubmitting(true);
    try {
      await api.post(`/api/librarian/requests/${selectedItem.id}/remark`, { remark: remarkText });
      setSelectedItem(null);
      setRemarkText('');
      fetchHistory();
    } catch (error) {
      alert("Failed to add remark.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (s: string) => {
    switch(s.toUpperCase()) {
      case 'APPROVED': case 'RETURNED': return 'text-green-600 bg-green-50';
      case 'REJECTED': return 'text-red-600 bg-red-50';
      case 'COMPLETED': return 'text-blue-600 bg-blue-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <Layout>
      <button onClick={() => navigate('/librarian')} className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Request History</h2>
        <p className="text-gray-500">Review all past borrow and return requests.</p>
      </div>

      {/* FILTERS */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by student name or book title..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none"
          />
        </div>
        <div className="flex gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none">
            <option value="ALL">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
            <option value="RETURNED">Returned</option>
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none">
            <option value="ALL">All Types</option>
            <option value="BORROW">Borrow</option>
            <option value="RETURN">Return</option>
          </select>
        </div>
      </div>

      {/* LIST */}
      {isLoading ? (
        <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div></div>
      ) : history.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-100 text-gray-500">No history records found.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {history.map((item) => (
            <div key={item.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="font-bold text-gray-800">{item.userName} ({item.userNtaLevel})</span>
                  <span className="text-gray-500 mx-2">•</span>
                  <span className="text-sm font-medium text-gray-700">{item.bookTitle}</span>
                </div>
                <div className="flex gap-2">
                  <span className={`text-xs font-bold px-2 py-1 rounded-md ${item.requestType === 'RETURN' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{item.requestType}</span>
                  <span className={`text-xs font-bold px-2 py-1 rounded-md ${getStatusColor(item.status)}`}>{item.status}</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mb-4">By {item.bookAuthor}</p>
              
              <div className="text-sm text-gray-600 space-y-1 bg-gray-50 p-3 rounded-lg">
                <p>Requested: {new Date(item.requestDate).toLocaleString()}</p>
                {item.approvalDate && <p>Approved: {new Date(item.approvalDate).toLocaleString()}</p>}
                {item.returnDate && <p>Returned: {new Date(item.returnDate).toLocaleString()}</p>}
                {item.notes && <p className="text-orange-600">Notes: {item.notes}</p>}
              </div>

              {item.remark ? (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-900">
                  <span className="font-bold">💬 Remark ({item.remarkByName} - {new Date(item.remarkDate!).toLocaleDateString()}):</span>
                  <p>{item.remark}</p>
                </div>
              ) : (
                <button onClick={() => setSelectedItem(item)} className="mt-4 flex items-center gap-2 text-brand-navy font-medium text-sm hover:underline">
                  <MessageSquare size={16} /> Add Remark
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* REMARK MODAL */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold mb-2">Add Remark</h3>
            <p className="text-sm text-gray-600 mb-4">{selectedItem.bookTitle} - {selectedItem.userName}</p>
            <textarea 
              value={remarkText}
              onChange={(e) => setRemarkText(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none resize-none mb-4"
              rows={4}
              placeholder="Enter your remark (once saved, it cannot be modified)..."
            />
            <div className="flex gap-3">
              <button onClick={() => setSelectedItem(null)} className="flex-1 py-2 border rounded-lg text-gray-600 font-medium">Cancel</button>
              <button onClick={submitRemark} disabled={isSubmitting || !remarkText.trim()} className="flex-1 py-2 bg-brand-navy text-white rounded-lg font-medium disabled:opacity-50">Save Remark</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}