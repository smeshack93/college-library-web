import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft, Plus, X, BookOpen, GraduationCap } from 'lucide-react';

interface Book {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  category?: string;
  nta_level?: string;
  level?: string;
  ntaLevel?: string;
  quantity: number;
  available_quantity?: number;
  availableQuantity?: number;
  institution?: string;
}

export default function AdminBookList() {
  const navigate = useNavigate();
  
  // State for drill-down
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedInstitution, setSelectedInstitution] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  
  // State for institution logos map
  const [institutionLogos, setInstitutionLogos] = useState<{ [key: string]: string }>({});

  // State for Modals
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form State
  const [form, setForm] = useState({ title: '', author: '', isbn: '', category: '', ntaLevel: '', quantity: 1, institution: '' });

  const load = async () => {
    try {
      const { data } = await api.get('/api/admin/books');
      if (data.data) {
        setBooks(data.data);

        // Extract unique institutions and fetch their branding logos
        const instSet = Array.from(new Set(data.data.map((b: Book) => getBookInstitution(b))));
        fetchBrandingLogos(instSet as string[]);
      }
    } catch (error) { 
      console.error('Failed to fetch admin books', error); 
    } finally { 
      setLoading(false); 
    }
  };

  const fetchBrandingLogos = async (instList: string[]) => {
    const logosMap: { [key: string]: string } = {};
    await Promise.all(
      instList.map(async (instName) => {
        try {
          const res = await api.get(`/api/admin/institution-branding?institution=${encodeURIComponent(instName)}`);
          if (res.data.success && res.data.data?.logo_image_url) {
            logosMap[instName] = res.data.data.logo_image_url;
          }
        } catch (e) {
          // Fall back gracefully to standard icon on error
        }
      })
    );
    setInstitutionLogos(logosMap);
  };

  useEffect(() => { load(); }, []);

  // Safe Extractors for backend properties (handles both snake_case and camelCase)
  const getBookLevel = (b: Book) => {
    const l = b.level || b.nta_level || b.ntaLevel;
    return (l && l.trim() !== '') ? l.trim() : 'General';
  };

  const getBookInstitution = (b: Book) => {
    return (b.institution && b.institution.trim() !== '') ? b.institution.trim() : 'Unassigned';
  };

  const getAvailableQuantity = (b: Book) => {
    return b.available_quantity ?? b.availableQuantity ?? 0;
  };

  // --- DRILL DOWN LOGIC ---
  const institutions = Array.from(new Set(books.map(b => getBookInstitution(b))));
  
  // Get unique academic levels for books in the selected institution
  const levelsInInstitution = Array.from(
    new Set(books.filter(b => getBookInstitution(b) === selectedInstitution).map(b => getBookLevel(b)))
  );

  // Filter final book list by institution and level
  const filteredBooks = books.filter(
    b => getBookInstitution(b) === selectedInstitution && getBookLevel(b) === selectedLevel
  );

  // --- CRUD ACTIONS ---
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/books', {
        title: form.title.trim(),
        author: form.author.trim(),
        isbn: form.isbn.trim(),
        category: form.category.trim(),
        level: form.ntaLevel || 'General',
        ntaLevel: form.ntaLevel || 'General',
        quantity: Number(form.quantity) || 1,
        institution: form.institution.trim()
      });
      setIsCreating(false);
      load();
    } catch (error) { alert('Failed to create book'); }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBook) return;
    try {
      await api.put(`/api/admin/books/${selectedBook.id}`, {
        title: form.title.trim(),
        author: form.author.trim(),
        isbn: form.isbn.trim(),
        category: form.category.trim(),
        level: form.ntaLevel || 'General',
        ntaLevel: form.ntaLevel || 'General',
        quantity: Number(form.quantity) || 1,
        institution: form.institution.trim()
      });
      setSelectedBook(null);
      load();
    } catch (error) { alert('Failed to update book'); }
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Delete "${book.title}"?`)) return;
    try {
      await api.delete(`/api/admin/books/${book.id}`);
      setSelectedBook(null);
      load();
    } catch (error) { alert('Failed to delete book'); }
  };

  // Open modal helpers
  const openEdit = (book: Book) => {
    setForm({ 
      title: book.title, 
      author: book.author, 
      isbn: book.isbn || '', 
      category: book.category || '', 
      ntaLevel: getBookLevel(book), 
      quantity: book.quantity, 
      institution: getBookInstitution(book) 
    });
    setSelectedBook(book);
  };

  const openCreate = () => {
    setForm({ 
      title: '', 
      author: '', 
      isbn: '', 
      category: '', 
      ntaLevel: selectedLevel || 'General', 
      quantity: 1, 
      institution: selectedInstitution || '' 
    });
    setIsCreating(true);
  };

  const levelsArray = ["NTA Level 4", "NTA Level 5", "NTA Level 6", "Degree", "Masters", "PhD", "NVA", "Secretarial", "Others", "General"];

  return (
    <Layout>
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => {
          if (selectedLevel) setSelectedLevel(null);
          else if (selectedInstitution) setSelectedInstitution(null);
          else navigate('/admin');
        }} className="p-2 bg-white rounded-full shadow-sm hover:bg-gray-100 border border-gray-200">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {selectedLevel 
              ? `${selectedLevel} Books` 
              : selectedInstitution 
              ? `${selectedInstitution} Academic Levels` 
              : 'All Institutions'}
          </h1>
          <p className="text-sm text-gray-500">
            {selectedLevel 
              ? `Showing books in ${selectedInstitution}` 
              : selectedInstitution 
              ? 'Select an academic level to view books' 
              : 'Select an institution to inspect inventory'}
          </p>
        </div>
        
        {selectedLevel && (
          <button onClick={openCreate} className="ml-auto bg-brand-navy text-white p-2 rounded-full hover:bg-brand-navy-dark shadow-md">
            <Plus size={24} />
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Level 1: Institutions */}
          {!selectedInstitution && institutions.map(inst => {
            const count = books.filter(b => getBookInstitution(b) === inst).length;
            const logoUrl = institutionLogos[inst];

            return (
              <button key={inst} onClick={() => setSelectedInstitution(inst)} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 transition-all group">
                <div className="w-14 h-14 bg-blue-50 text-brand-navy rounded-full flex items-center justify-center overflow-hidden border border-gray-100 group-hover:scale-110 transition-transform">
                  {logoUrl ? (
                    <img src={logoUrl} alt={inst} className="w-full h-full object-cover" />
                  ) : (
                    <BookOpen size={28} />
                  )}
                </div>
                <span className="font-bold text-gray-800 text-center line-clamp-2 text-sm leading-snug">{inst}</span>
                <span className="text-xs text-gray-500">{count} book{count !== 1 ? 's' : ''}</span>
              </button>
            );
          })}

          {/* Level 2: Academic Levels inside selected Institution */}
          {selectedInstitution && !selectedLevel && levelsInInstitution.map(lvl => {
            const count = books.filter(b => getBookInstitution(b) === selectedInstitution && getBookLevel(b) === lvl).length;
            return (
              <button key={lvl} onClick={() => setSelectedLevel(lvl)} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-3 h-36 transition-all group">
                <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center text-xl group-hover:scale-110 transition-transform">
                  <GraduationCap size={28} />
                </div>
                <span className="font-bold text-gray-800 text-center">{lvl}</span>
                <span className="text-xs text-gray-500">{count} book{count !== 1 ? 's' : ''}</span>
              </button>
            );
          })}

          {/* Level 3: Books belonging to selected Institution and Level */}
          {selectedLevel && filteredBooks.map(book => (
            <button key={book.id} onClick={() => openEdit(book)} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-start text-left gap-2 transition-all">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center mb-1">
                <BookOpen size={20} />
              </div>
              <span className="font-bold text-gray-800 line-clamp-2 text-base leading-tight">{book.title}</span>
              <span className="text-sm text-gray-500">By {book.author}</span>
              <span className="text-xs font-semibold text-green-600 bg-green-50 px-2.5 py-1 rounded-md mt-auto">
                Avail: {getAvailableQuantity(book)} / {book.quantity}
              </span>
            </button>
          ))}
          
          {selectedLevel && filteredBooks.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-100 shadow-sm">
              No books found in {selectedLevel}. Tap "+" to create one.
            </div>
          )}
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
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Title *</label>
                <input required placeholder="Title *" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Author *</label>
                <input required placeholder="Author *" value={form.author} onChange={e => setForm({...form, author: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">ISBN</label>
                  <input placeholder="ISBN" value={form.isbn} onChange={e => setForm({...form, isbn: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Category</label>
                  <input placeholder="Category" value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Academic Level</label>
                <select 
                  value={form.ntaLevel || 'General'} 
                  onChange={e => setForm({...form, ntaLevel: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-lg bg-white outline-none focus:ring-2 focus:ring-brand-navy"
                >
                  {levelsArray.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Quantity *</label>
                  <input required type="number" min="1" placeholder="Quantity *" value={form.quantity} onChange={e => setForm({...form, quantity: parseInt(e.target.value) || 1})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Institution</label>
                  <input placeholder="Institution" value={form.institution} onChange={e => setForm({...form, institution: e.target.value})} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-brand-navy" />
                </div>
              </div>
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