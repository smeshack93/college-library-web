import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft } from 'lucide-react';
import axios from 'axios';

export default function LibrarianAddBook() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: '',
    level: 'NTA Level 4',
    quantity: '',
    availableQuantity: '',
    publishedYear: ''
  });

  const levels = ["NTA Level 4", "NTA Level 5", "NTA Level 6", "Degree", "Masters", "PhD", "NVA", "Secretarial", "Others"];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!formData.title || !formData.author || !formData.quantity) {
      setError('Title, Author, and Quantity are required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title: formData.title.trim(),
        author: formData.author.trim(),
        isbn: formData.isbn.trim(),
        category: formData.category.trim(),
        level: formData.level,
        quantity: parseInt(formData.quantity) || 0,
        availableQuantity: formData.availableQuantity ? parseInt(formData.availableQuantity) : parseInt(formData.quantity),
        publishedYear: formData.publishedYear ? parseInt(formData.publishedYear) : null
      };

      await api.post('/api/librarian/books', payload);
      setSuccess(true);
      setTimeout(() => navigate('/librarian/books'), 1500);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 409) {
          setError('This book already exists in your institution.');
        } else {
          setError(err.response?.data?.message || 'Failed to add book.');
        }
      } else {
        setError('Network error occurred.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <button onClick={() => navigate('/librarian')} className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      <div className="max-w-2xl mx-auto bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Add Book / Resource</h2>

        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">{error}</div>}
        {success && <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">Book added successfully! Redirecting...</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <input name="title" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Author *</label>
              <input name="author" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ISBN</label>
              <input name="isbn" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <input name="category" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Level</label>
              <select name="level" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none bg-white">
                {levels.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Published Year</label>
              <input type="number" name="publishedYear" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Quantity *</label>
              <input type="number" name="quantity" onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Available Quantity</label>
              <input type="number" name="availableQuantity" onChange={handleChange} placeholder="Defaults to Quantity" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-navy outline-none" />
            </div>
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full mt-6 bg-brand-navy hover:bg-brand-navy-dark text-white font-bold py-3 rounded-lg transition-colors disabled:opacity-70">
            {isSubmitting ? 'Uploading...' : 'Upload Book'}
          </button>
        </form>
      </div>
    </Layout>
  );
}