import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft, X, Edit2 } from 'lucide-react';

interface UserRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  level: string;
  phone: string;
  institution: string;
  role: string;
  is_active: number;
}

export default function AdminUserList() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit Institution State
  const [isEditingInstitution, setIsEditingInstitution] = useState(false);
  const [newInstitution, setNewInstitution] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/api/admin/users');
      if (data.data) setUsers(data.data);
    } catch (error) {
      console.error('Failed to load users', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (user: UserRow) => {
    try {
      await api.patch(`/api/admin/users/${user.id}/active`, { active: user.is_active !== 1 });
      load();
      setSelectedUser(null);
    } catch (error) {
      console.error(error);
    }
  };

  const deleteUser = async (user: UserRow) => {
    if (!window.confirm(`Delete ${user.full_name || user.username}?`)) return;
    try {
      await api.delete(`/api/admin/users/${user.id}`);
      load();
      setSelectedUser(null);
    } catch (error) {
      console.error(error);
    }
  };

  const updateInstitution = async () => {
    if (!selectedUser) return;
    try {
      // Uses admin endpoint or general profile update matching user attributes
      await api.put(`/api/admin/users/${selectedUser.id}`, {
        username: selectedUser.username,
        email: selectedUser.email,
        fullName: selectedUser.full_name,
        phone: selectedUser.phone,
        level: selectedUser.level,
        institution: newInstitution.trim()
      });
      setIsEditingInstitution(false);
      load();
      setSelectedUser({ ...selectedUser, institution: newInstitution.trim() });
    } catch (error) {
      alert('Failed to update institution');
    }
  };

  const isAdmin = selectedUser?.role === 'ADMIN';

  // Helper for Initial Avatar
  const getInitials = (name: string) => {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
  };

  return (
    <Layout>
      <button onClick={() => navigate('/admin')} className="flex items-center gap-2 text-gray-500 mb-6 hover:text-brand-navy">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>
      
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Manage Users</h1>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {users.map(user => (
            <div 
              key={user.id} 
              onClick={() => { setSelectedUser(user); setIsEditingInstitution(false); }}
              className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors flex items-center gap-4"
            >
              {/* Fallback Avatar */}
              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0">
                {getInitials(user.full_name || user.username)}
              </div>

              <div className="flex-1">
                <p className="font-bold text-gray-800">{user.full_name || user.username}</p>
                <p className="text-sm text-gray-500">{user.phone || 'No phone'} • {user.email || '-'}</p>
                <p className="text-xs text-gray-400">{user.level || '-'} • {user.institution || '-'}</p>
              </div>

              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold ${user.is_active === 1 ? 'text-green-600' : 'text-red-500'}`}>
                  {user.is_active === 1 ? 'Active' : 'Inactive'}
                </p>
                <p className="text-xs font-bold text-gray-400 mt-1">{user.role}</p>
              </div>
            </div>
          ))}
          {users.length === 0 && <p className="p-6 text-center text-gray-500">No users found.</p>}
        </div>
      )}

      {/* Profile Dialog */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-bold">User Profile</h2>
              <button onClick={() => setSelectedUser(null)}><X size={20} /></button>
            </div>
            
            <div className="p-6 flex flex-col items-center border-b border-gray-100">
              <div className="w-20 h-20 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-3xl mb-3">
                {getInitials(selectedUser.full_name || selectedUser.username)}
              </div>
              <h3 className="text-xl font-bold text-gray-800">{selectedUser.full_name || selectedUser.username}</h3>
              <p className="text-sm text-gray-500">@{selectedUser.username}</p>
            </div>

            <div className="p-6 space-y-3 text-sm text-gray-700 bg-gray-50">
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">ID:</strong> <span>{selectedUser.id}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Email:</strong> <span>{selectedUser.email || '-'}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Phone:</strong> <span>{selectedUser.phone || '-'}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Level:</strong> <span>{selectedUser.level || '-'}</span>
              </div>
              
              {/* Institution with Edit capability */}
              <div className="flex flex-col border-b border-gray-200 pb-2">
                <div className="flex justify-between items-center">
                  <strong className="text-gray-500">Institution:</strong> 
                  {!isEditingInstitution ? (
                    <div className="flex items-center gap-2">
                      <span>{selectedUser.institution || '-'}</span>
                      {!isAdmin && (
                        <button onClick={() => { setNewInstitution(selectedUser.institution || ''); setIsEditingInstitution(true); }} className="text-brand-navy hover:text-brand-navy-dark">
                          <Edit2 size={14} />
                        </button>
                      )}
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

              <div className="flex justify-between border-b border-gray-200 pb-2">
                <strong className="text-gray-500">Role:</strong> <span className="font-bold">{selectedUser.role}</span>
              </div>
              <div className="flex justify-between">
                <strong className="text-gray-500">Status:</strong> 
                <span className={selectedUser.is_active === 1 ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
                  {selectedUser.is_active === 1 ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            
            {/* Actions - Hidden for Admins */}
            {!isAdmin && (
              <div className="p-4 border-t bg-white flex justify-between gap-3">
                <button 
                  onClick={() => toggleActive(selectedUser)} 
                  className="flex-1 bg-brand-navy text-white py-2 rounded-lg font-medium hover:bg-brand-navy-dark"
                >
                  {selectedUser.is_active === 1 ? 'Deactivate' : 'Activate'}
                </button>
                <button 
                  onClick={() => deleteUser(selectedUser)} 
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            )}
            {isAdmin && (
              <div className="p-4 border-t bg-white text-center text-sm text-gray-500">
                Admin accounts cannot be modified.
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}