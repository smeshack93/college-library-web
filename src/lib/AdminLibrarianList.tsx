import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft, Plus, X, Edit2 } from 'lucide-react';

interface LibrarianRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  employee_id: string;
  phone: string;
  institution: string;
  is_active: number;
}

export default function AdminLibrarianList() {
  const navigate = useNavigate();
  const [librarians, setLibrarians] = useState<LibrarianRow[]>([]);
  const [selectedLib, setSelectedLib] = useState<LibrarianRow | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Edit Institution State
  const [isEditingInstitution, setIsEditingInstitution] = useState(false);
  const [newInstitution, setNewInstitution] = useState('');

  // Create Form State
  const [form, setForm] = useState({ username: '', password: '', fullName: '', email: '', phone: '', employeeId: '', institution: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/api/admin/librarians');
      if (data.data) setLibrarians(data.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (lib: LibrarianRow) => {
    try {
      await api.patch(`/api/admin/librarians/${lib.id}/active`, { active: lib.is_active !== 1 });
      load();
      setSelectedLib(null);
    } catch (error) { console.error(error); }
  };

  const deleteLib = async (lib: LibrarianRow) => {
    if (!window.confirm(`Delete ${lib.full_name || lib.username}?`)) return;
    try {
      await api.delete(`/api/admin/librarians/${lib.id}`);
      load();
      setSelectedLib(null);
    } catch (error) { console.error(error); }
  };

  const updateInstitution = async () => {
    if (!selectedLib) return;
    try {
      await api.put(`/api/admin/librarians/${selectedLib.id}`, {
        username: selectedLib.username,
        email: selectedLib.email,
        fullName: selectedLib.full_name,
        phone: selectedLib.phone,
        employeeId: selectedLib.employee_id,
        institution: newInstitution.trim()
      });
      setIsEditingInstitution(false);
      load();
      // Update selectedLib view instantly
      setSelectedLib({ ...selectedLib, institution: newInstitution.trim() });
    } catch (error) {
      alert('Failed to update institution');
    }
  };

  const createLibrarian = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/librarians', {
        username: form.username,
        password: form.password,
        email: form.email,
        phone: form.phone,
        fullName: form.fullName,
        employeeId: form.employeeId,
        institution: form.institution
      });
      setIsCreating(false);
      setForm({ username: '', password: '', fullName: '', email: '', phone: '', employeeId: '', institution: '' });
      load();
    } catch (error) {
      alert('Failed to create librarian');
    }
  };

  const getInitials = (name: string) => {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
  };

  return (
    <Layout>
      <button onClick={() => navigate('/admin')} className="flex items-center gap-2 text-gray-500 mb-6 hover:text-brand-navy">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>
      
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Manage Librarians</h1>
        <button onClick={() => setIsCreating(true)} className="bg-brand-navy text-white p-2 rounded-full hover:bg-brand-navy-dark shadow-md">
          <Plus size={24} />
        </button>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {librarians.map(lib => (
            <div 
              key={lib.id} 
              onClick={() => { setSelectedLib(lib); setIsEditingInstitution(false); }}
              className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-lg shrink-0">
                {getInitials(lib.full_name || lib.username)}
              </div>
              
              <div className="flex-1">
                <p className="font-bold text-gray-800">{lib.full_name || lib.username}</p>
                <p className="text-sm text-gray-500">{lib.phone || 'No phone'} • {lib.email || '-'}</p>
                <p className="text-xs text-gray-400">{lib.employee_id || '-'} • {lib.institution || '-'}</p>
              </div>

              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold ${lib.is_active === 1 ? 'text-green-600' : 'text-red-500'}`}>
                  {lib.is_active === 1 ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          ))}
          {librarians.length === 0 && <p className="p-6 text-center text-gray-500">No librarians found.</p>}
        </div>
      )}

      {/* Profile Dialog */}
      {selectedLib && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-bold">Librarian Profile</h2>
              <button onClick={() => setSelectedLib(null)}><X size={20} /></button>
            </div>
            
            <div className="p-6 flex flex-col items-center border-b border-gray-100">
              <div className="w-20 h-20 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-3xl mb-3">
                {getInitials(selectedLib.full_name || selectedLib.username)}
              </div>
              <h3 className="text-xl font-bold text-gray-800">{selectedLib.full_name || selectedLib.username}</h3>
              <p className="text-sm text-gray-500">@{selectedLib.username}</p>
            </div>

            <div className="p-6 space-y-3 text-sm text-gray-700 bg-gray-50">
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">ID:</strong> <span>{selectedLib.id}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Employee ID:</strong> <span>{selectedLib.employee_id || '-'}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Email:</strong> <span>{selectedLib.email || '-'}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Phone:</strong> <span>{selectedLib.phone || '-'}</span>
              </div>
              
              {/* Institution with Edit capability */}
              <div className="flex flex-col border-b border-gray-200 pb-2">
                <div className="flex justify-between items-center">
                  <strong className="text-gray-500">Institution:</strong> 
                  {!isEditingInstitution ? (
                    <div className="flex items-center gap-2">
                      <span>{selectedLib.institution || '-'}</span>
                      <button onClick={() => { setNewInstitution(selectedLib.institution || ''); setIsEditingInstitution(true); }} className="text-brand-navy hover:text-brand-navy-dark">
                        <Edit2 size={14} />
                      </button>
                    </div>
                  ) : null}
                </div>
                {isEditingInstitution && (
                  <div className="mt-2 flex gap-2">
                    <input 
                      type="text" 
                      value={newInstitution} 
                      onChange={e => setNewInstitution(e.target.value)} 
                      className="flex-1 px-3 py-1 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-brand-navy bg-white"
                      placeholder="New institution name"
                    />
                    <button onClick={updateInstitution} className="bg-brand-navy text-white px-3 py-1 rounded-lg text-xs font-semibold">Save</button>
                    <button onClick={() => setIsEditingInstitution(false)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded-lg text-xs font-semibold">Cancel</button>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <strong className="text-gray-500">Status:</strong> 
                <span className={selectedLib.is_active === 1 ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
                  {selectedLib.is_active === 1 ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            <div className="p-4 border-t bg-white flex justify-between gap-3">
              <button 
                onClick={() => toggleActive(selectedLib)} 
                className="flex-1 bg-brand-navy text-white py-2 rounded-lg font-medium hover:bg-brand-navy-dark"
              >
                {selectedLib.is_active === 1 ? 'Deactivate' : 'Activate'}
              </button>
              <button 
                onClick={() => deleteLib(selectedLib)} 
                className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Dialog */}
      {isCreating && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={createLibrarian} className="bg-white rounded-xl shadow-lg max-w-md w-full overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-bold">Create Librarian</h2>
              <button type="button" onClick={() => setIsCreating(false)}><X size={20} /></button>
            </div>
            <div className="p-6 space-y-3 overflow-y-auto">
              <input required placeholder="Username" value={form.username} onChange={e => setForm({...form, username: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required type="password" placeholder="Password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required placeholder="Full Name" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required placeholder="Phone" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required placeholder="Employee ID" value={form.employeeId} onChange={e => setForm({...form, employeeId: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required placeholder="Institution" value={form.institution} onChange={e => setForm({...form, institution: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
            </div>
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
              <button type="button" onClick={() => setIsCreating(false)} className="px-4 py-2 text-gray-600 font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark">Create</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}