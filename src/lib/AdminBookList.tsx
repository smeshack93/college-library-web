import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft, Plus, X, BookOpen } from 'lucide-react';

interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  category: string;
  ntaLevel: string;
  quantity: number;
  availableQuantity: number;
  institution: string;
}

export default function AdminBookList() {
  const navigate = useNavigate();
  
  // State for drill-down
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  
  // State for Modals
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form State
  const [form, setForm] = useState({ title: '', author: '', isbn: '', category: '', ntaLevel: '', quantity: 1, institution: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/api/admin/books');
      if (data.data) setBooks(data.data);
    } catch (error) { console.error(error); } 
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  // --- DRILL DOWN LOGIC ---
  const institutions = Array.from(new Set(books.map(b => b.institution || 'Unassigned')));
  const levels = Array.from(new Set(books.filter(b => (b.institution || 'Unassigned') === selectedInstitution).map(b => b.ntaLevel || 'General')));
  const filteredBooks = books.filter(b => (b.institution || 'Unassigned') === selectedInstitution && (b.ntaLevel || 'General') === selectedLevel);

  // --- CRUD ACTIONS ---
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/books', form);
      setIsCreating(false);
      load();
    } catch (error) { alert('Failed to create book'); }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;
    try {
      await api.put(`/api/admin/books/${selectedBook.id}`, form);
      setSelectedBook(null);
      load();
    } catch (error) { alert('Failed to update book'); }
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Delete ${book.title}?`)) return;
    try {
      await api.delete(`/api/admin/books/${book.id}`);
      setSelectedBook(null);
      load();
    } catch (error) { alert('Failed to delete book'); }
  };

  // Open modal helpers
  const openEdit = (book: Book) => {
    setForm({ title: book.title, author: book.author, isbn: book.isbn || '', category: book.category || '', ntaLevel: book.ntaLevel || '', quantity: book.quantity, institution: book.institution || '' });
    setSelectedBook(book);
  };

  const openCreate = () => {
    setForm({ title: '', author: '', isbn: '', category: '', ntaLevel: selectedLevel || '', quantity: 1, institution: selectedInstitution || '' });
    setIsCreating(true);
  };

  // --- RENDER ---
  return (
    <Layout>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => {
          if (selectedLevel) setSelectedLevel(null);
          else if (selectedInstitution) setSelectedInstitution(null);
          else navigate('/admin');
        }} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-800">
          {selectedLevel ? selectedLevel : selectedInstitution ? selectedInstitution : 'All Institutions'}
        </h1>
        {selectedLevel && (
          <button onClick={openCreate} className="ml-auto bg-brand-navy text-white p-2 rounded-full hover:bg-brand-navy-dark shadow-md">
            <Plus size={24} />
          </button>
        )}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Level 1: Institutions */}
          {!selectedInstitution && institutions.map(inst => (
            <button key={inst} onClick={() => setSelectedInstitution(inst)} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-32">
              <BookOpen size={32} className="text-brand-navy" />
              <span className="font-bold text-gray-800 text-center">{inst}</span>
              <span className="text-xs text-gray-500">{books.filter(b => (b.institution || 'Unassigned') === inst).length} books</span>
            </button>
          ))}

          {/* Level 2: Levels */}
          {selectedInstitution && !selectedLevel && levels.map(lvl => (
            <button key={lvl} onClick={() => setSelectedLevel(lvl)} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-32">
              <BookOpen size={32} className="text-brand-navy" />
              <span className="font-bold text-gray-800 text-center">{lvl}</span>
              <span className="text-xs text-gray-500">{books.filter(b => (b.institution || 'Unassigned') === selectedInstitution && (b.ntaLevel || 'General') === lvl).length} books</span>
            </button>
          ))}

          {/* Level 3: Books */}
          {selectedLevel && filteredBooks.map(book => (
            <button key={book.id} onClick={() => openEdit(book)} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-start text-left gap-2">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center mb-2">
                <BookOpen size={20} />
              </div>
              <span className="font-bold text-gray-800 line-clamp-2">{book.title}</span>
              <span className="text-sm text-gray-500">{book.author}</span>
              <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded-md mt-auto">Avail: {book.availableQuantity}/{book.quantity}</span>
            </button>
          ))}
        </div>
      )}

      {/* --- MODALS --- */}
      {(isCreating || selectedBook) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={isCreating ? handleCreate : handleUpdate} className="bg-white rounded-xl shadow-lg max-w-md w-full overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-bold">{isCreating ? 'Add Book' : 'Edit Book'}</h2>
              <button type="button" onClick={() => { setIsCreating(false); setSelectedBook(null); }}><X size={20} /></button>
            </div>
            <div className="p-6 space-y-3 overflow-y-auto">
              <input required placeholder="Title *" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required placeholder="Author *" value={form.author} onChange={e => setForm({...form, author: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input placeholder="ISBN" value={form.isbn} onChange={e => setForm({...form, isbn: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input placeholder="Category" value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input placeholder="Level" value={form.ntaLevel} onChange={e => setForm({...form, ntaLevel: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input required type="number" min="1" placeholder="Quantity *" value={form.quantity} onChange={e => setForm({...form, quantity: parseInt(e.target.value)})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              <input placeholder="Institution" value={form.institution} onChange={e => setForm({...form, institution: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
            </div>
            <div className="p-4 border-t bg-gray-50 flex justify-between gap-3">
              {!isCreating && (
                <button type="button" onClick={() => handleDelete(selectedBook!)} className="px-4 py-2 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200">Delete</button>
              )}
              <div className="flex gap-3 ml-auto">
                <button type="button" onClick={() => { setIsCreating(false); setSelectedBook(null); }} className="px-4 py-2 text-gray-600 font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark">{isCreating ? 'Create' : 'Update'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}