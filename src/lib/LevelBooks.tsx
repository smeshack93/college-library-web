import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api'; // <-- Fixed
import { Layout } from '../components/Layout'; // <-- Fixed
import type { Book } from './types'; // <-- Fixed
import { Search, ArrowLeft, BookOpen } from 'lucide-react';

export default function LevelBooks() {
  const { level } = useParams<{ level: string }>();
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const { data } = await api.get('/api/books');
        if (data.success) {
          // Filter by the level passed in the URL
          const allBooks: Book[] = data.data || [];
          const filtered = allBooks.filter(
            b => (b.nta_level || b.level || 'General').toLowerCase() === level?.toLowerCase()
          );
          setBooks(filtered);
        }
      } catch (error) {
        console.error('Failed to load books', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBooks();
  }, [level]);

  // Client-side search within this level
  const displayedBooks = books.filter(b => 
    b.title.toLowerCase().includes(search.toLowerCase()) || 
    b.author.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/student/books')} className="p-2 bg-white rounded-full shadow-sm hover:bg-gray-50 border border-gray-200">
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{level}</h2>
            <p className="text-gray-500">{books.length} books available</p>
          </div>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search title or author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-navy outline-none"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : displayedBooks.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          No books found matching your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displayedBooks.map((book) => (
            <button
              key={book.id}
              onClick={() => navigate(`/student/book/${book.id}`)}
              className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all overflow-hidden flex flex-col text-left group"
            >
              <div className="h-40 bg-gray-50 flex items-center justify-center relative overflow-hidden">
                {book.cover_image_url || book.coverImageUrl ? (
                  <img src={book.cover_image_url || book.coverImageUrl} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <BookOpen size={48} className="text-gray-300 group-hover:scale-110 transition-transform" />
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-bold text-gray-800 line-clamp-2 leading-tight mb-1">{book.title}</h3>
                <p className="text-sm text-gray-500 mb-3 line-clamp-1">{book.author}</p>
                <div className="mt-auto flex items-center justify-between text-xs font-medium">
                  <span className="text-gray-500">Available:</span>
                <span className={((book.available_quantity ?? book.availableQuantity) ?? 0) > 0 ? 'text-green-600' : 'text-red-600'}>
                    {(book.available_quantity ?? book.availableQuantity) ?? 0} / {book.quantity}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </Layout>
  );
}