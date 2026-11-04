import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft, Edit, Trash2, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

// 1. UPDATED INTERFACE: Matches the exact database columns from Book.js
interface ApiBook {
  id: number;
  title: string;
  author: string;
  isbn?: string;
  category?: string;
  level?: string;              // Matches DB column 'level'
  quantity: number;
  available_quantity?: number; // Matches DB column 'available_quantity'
  published_year?: number;     // Matches DB column 'published_year'
}

export default function LibrarianManageBooks() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<ApiBook[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  
  // Modal state for editing
  const [editingBook, setEditingBook] = useState<ApiBook | null>(null);
  const [editForm, setEditForm] = useState<Partial<ApiBook>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchBooks = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const { data } = await api.get('/api/librarian/books');
      if (data.success) {
        setBooks(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch books', error);
      setErrorMsg('Failed to load institution books.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  // Safe extractors for backend property names
  const getBookLevel = (book: ApiBook) => {
    return (book.level && book.level.trim() !== '') ? book.level.trim() : 'General';
  };

  // 2. FIXED YEAR EXTRACTOR: Uses 'published_year' from the DB
  const getBookYear = (book: ApiBook) => {
    return book.published_year || 'N/A';
  };

  // Group books by level dynamically
  const levelCounts = books.reduce((acc, book) => {
    const level = getBookLevel(book);
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this book? Books with active borrowing history cannot be deleted.")) return;
    try {
      await api.delete(`/api/librarian/books/${id}`);
      fetchBooks();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert("Failed to delete book.");
      }
    }
  };

  const handleSaveEdit = async () => {
    if (!editingBook || !editForm.title || !editForm.author) return;
    setIsSubmitting(true);
    try {
      // 3. UPDATED PAYLOAD: Sends exactly what librarianController.js expects
      const payload = {
        title: editForm.title.trim(),
        author: editForm.author.trim(),
        isbn: editForm.isbn?.trim() || '',
        category: editForm.category?.trim() || '',
        level: editForm.level || 'General',
        quantity: Number(editForm.quantity) || 0,
        available_quantity: Number(editForm.available_quantity ?? 0),
        published_year: editForm.published_year ? Number(editForm.published_year) : null
      };

      await api.put(`/api/librarian/books/${editingBook.id}`, payload);
      setEditingBook(null);
      fetchBooks();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        alert(error.response?.data?.message || "Failed to update book.");
      } else {
        alert("Failed to update book.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const levelsArray = ["NTA Level 4", "NTA Level 5", "NTA Level 6", "Degree", "Masters", "PhD", "NVA", "Secretarial", "Others", "General"];

  if (isLoading) {
    return (
      <Layout>
        <div className="flex justify-center p-12">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            {selectedLevel ? `${selectedLevel} Books` : 'My Institution Books'}
          </h2>
          <p className="text-gray-500">Manage academic levels and book inventory.</p>
        </div>
        {selectedLevel ? (
          <button 
            onClick={() => setSelectedLevel(null)} 
            className="flex items-center gap-2 text-brand-navy font-medium bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={16} /> Back to Levels
          </button>
        ) : (
          <button 
            onClick={() => navigate('/librarian/add-book')} 
            className="bg-brand-navy text-white px-4 py-2 rounded-lg font-medium hover:bg-brand-navy-dark shadow-sm transition-colors"
          >
            + Add Book
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* LEVEL PICKER GRID */}
      {!selectedLevel && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(levelCounts).map(([level, count]) => (
            <button 
              key={level} 
              onClick={() => setSelectedLevel(level)} 
              className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md flex flex-col items-center justify-center gap-2 transition-all group"
            >
              <div className="w-16 h-16 bg-blue-50 text-brand-navy rounded-full flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                <BookOpen size={28} />
              </div>
              <span className="font-bold text-gray-800">{level}</span>
              <span className="text-xs text-gray-500">{count} book{count !== 1 ? 's' : ''}</span>
            </button>
          ))}
          {Object.keys(levelCounts).length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-100 shadow-sm">
              No books found in your institution. Tap "+ Add Book" to upload one.
            </div>
          )}
        </div>
      )}

      {/* BOOK LIST FOR SELECTED LEVEL */}
      {selectedLevel && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {books.filter(b => getBookLevel(b) === selectedLevel).map((book) => (
            <div key={book.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-gray-800 text-lg leading-tight mb-1">{book.title}</h3>
                <p className="text-sm text-gray-600 mb-3">By {book.author}</p>
                <div className="text-xs text-gray-500 space-y-1 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <p>ISBN: <span className="text-gray-700">{book.isbn || 'N/A'}</span></p>
                  <p>Category: <span className="text-gray-700">{book.category || 'N/A'}</span></p>
                  
                  {/* FIXED YEAR RENDERING */}
                  <p>Year: <span className="text-gray-700">{getBookYear(book)}</span></p>
                  
                  {/* FIXED AVAILABLE QUANTITY RENDERING */}
                  <p className="font-bold text-green-600 mt-2 pt-2 border-t border-gray-200">
                    Available: {book.available_quantity ?? 0} / {book.quantity || 0}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 mt-4 pt-3 border-t border-gray-50">
                <button 
                  onClick={() => { setEditingBook(book); setEditForm(book); }} 
                  className="flex-1 bg-blue-50 text-blue-600 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-colors"
                >
                  <Edit size={14} /> Edit
                </button>
                <button 
                  onClick={() => handleDelete(book.id)} 
                  className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1 transition-colors"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* EDIT MODAL */}
      {editingBook && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <h3 className="text-xl font-bold mb-4 text-gray-800">Edit Book Information</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Title *</label>
                <input 
                  value={editForm.title || ''} 
                  onChange={e => setEditForm({...editForm, title: e.target.value})} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Author *</label>
                <input 
                  value={editForm.author || ''} 
                  onChange={e => setEditForm({...editForm, author: e.target.value})} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Total Quantity</label>
                  <input 
                    type="number" 
                    value={editForm.quantity || 0} 
                    onChange={e => setEditForm({...editForm, quantity: parseInt(e.target.value) || 0})} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Available Copies</label>
                  <input 
                    type="number" 
                    value={editForm.available_quantity ?? 0} 
                    onChange={e => setEditForm({...editForm, available_quantity: parseInt(e.target.value) || 0})} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">ISBN</label>
                  <input 
                    value={editForm.isbn || ''} 
                    onChange={e => setEditForm({...editForm, isbn: e.target.value})} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Category</label>
                  <input 
                    value={editForm.category || ''} 
                    onChange={e => setEditForm({...editForm, category: e.target.value})} 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Published Year</label>
                <input 
                  type="number" 
                  value={editForm.published_year || ''} 
                  onChange={e => setEditForm({...editForm, published_year: parseInt(e.target.value) || undefined})} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" 
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Academic Level</label>
                <select 
                  value={editForm.level || 'General'} 
                  onChange={e => setEditForm({...editForm, level: e.target.value})} 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-brand-navy outline-none"
                >
                  {levelsArray.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button 
                onClick={() => setEditingBook(null)} 
                disabled={isSubmitting}
                className="flex-1 py-2 border border-gray-300 rounded-lg font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveEdit} 
                disabled={isSubmitting} 
                className="flex-1 py-2 bg-brand-navy text-white rounded-lg font-medium hover:bg-brand-navy-dark disabled:opacity-50 transition-colors"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}