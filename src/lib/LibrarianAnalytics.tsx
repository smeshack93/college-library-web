import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../api';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

interface AnalyticsData {
  days: number;
  dailyBorrows: { date: string; count: number }[];
  byType: { type: string; count: number }[];
  topBooks: { title: string; author: string; count: number }[];
}

const COLORS = ['#1A237E', '#4CAF50', '#FF9800', '#F44336', '#9C27B0'];

export default function LibrarianAnalytics() {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [days, setDays] = useState(7);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);
      try {
        const res = await api.get(`/api/librarian/analytics/trends?days=${days}`);
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, [days]);

  return (
    <Layout>
      <button onClick={() => navigate('/librarian')} className="flex items-center gap-2 text-gray-500 hover:text-brand-navy mb-6 font-medium">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800">Library Analytics</h2>
        <p className="text-gray-500">Visualize borrowing trends and popular resources.</p>
      </div>

      {/* TIME RANGE SELECTOR */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 inline-flex gap-2">
        {[7, 14, 30, 60, 90].map(d => (
          <button 
            key={d} 
            onClick={() => setDays(d)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${days === d ? 'bg-brand-navy text-white' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
          >
            {d} Days
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12"><div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div></div>
      ) : !data ? (
        <div className="text-center py-12 bg-white rounded-xl border text-gray-500">No analytics data available.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* LINE CHART: BORROW TRENDS */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 lg:col-span-2">
            <h3 className="font-bold text-gray-800 mb-4">Borrow Trends (Last {days} Days)</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.dailyBorrows}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{fontSize: 12}} tickMargin={10} />
                  <YAxis allowDecimals={false} tick={{fontSize: 12}} />
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                  <Line type="monotone" dataKey="count" stroke="#1A237E" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* PIE CHART: REQUESTS BY TYPE */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-4">Requests by Type</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.byType} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={80} label>
                    {data.byType.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* BAR CHART: TOP 5 BOOKS */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-4">Top 5 Most Borrowed Books</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topBooks} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis dataKey="title" type="category" width={100} tick={{fontSize: 10}} />
                  <Tooltip cursor={{fill: '#F3F4F6'}} />
                  <Bar dataKey="count" fill="#1A237E" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      )}
    </Layout>
  );
}