import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api'; // <-- Fixed (removed one ../)
import { Layout } from '../components/Layout'; // <-- Fixed
import type { Book } from './types'; // <-- Fixed (if types.ts is in lib)
import { Search, BookOpen, GraduationCap, Award } from 'lucide-react';

// Helper to pick an icon based on the level name
const getLevelIcon = (level: string) => {
  const l = level.toLowerCase();
  if (l.includes('nta')) return <GraduationCap size={40} className="text-blue-600" />;
  if (l.includes('degree')) return <Award size={40} className="text-purple-600" />;
  if (l.includes('master') || l.includes('phd')) return <Award size={40} className="text-orange-600" />;
  return <BookOpen size={40} className="text-brand-navy" />;
};

export default function BookList() {
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const { data } = await api.get('/api/books');
        if (data.success) {
          setBooks(data.data || []);
        }
      } catch (error) {
        console.error('Failed to load books', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBooks();
  }, []);

  // Group books by level
  const levelCounts = books.reduce((acc, book) => {
    const level = book.nta_level || book.level || 'General';
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const filteredLevels = Object.entries(levelCounts).filter(([level]) => 
    level.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Library Books</h2>
          <p className="text-gray-500">Browse books by academic level</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search level..."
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
      ) : filteredLevels.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          No books found for this level.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredLevels.map(([level, count]) => (
            <button
              key={level}
              onClick={() => navigate(`/student/books/${encodeURIComponent(level)}`)}
              className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all flex flex-col items-center justify-center gap-4 group"
            >
              <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                {getLevelIcon(level)}
              </div>
              <div className="text-center">
                <span className="block text-lg font-bold text-gray-800">{level}</span>
                <span className="text-sm text-gray-500">{count} {count === 1 ? 'book' : 'books'}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </Layout>
  );
}