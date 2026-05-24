// frontend/src/pages/StudentDashboard.jsx
import { useEffect, useState } from 'react';
import api from '../utils/api';
import BookCover from '../components/BookCover';

export default function StudentDashboard() {
  const [recs, setRecs] = useState([]);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        // Fetch recommendations
        const { data: recData } = await api.get(`/recommend/${user.id}`);
        if (recData.error) {
          console.warn('Recommendation error:', recData.error);
          setRecs([]);
        } else {
          setRecs(recData.recommendations || []);
        }

        // Fetch borrow history
        const { data: histData } = await api.get('/borrow/my');
        setHistory(histData || []);
      } catch (err) {
        console.error(err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user.id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {toast && (
        <div className={`fixed top-6 right-6 px-4 py-2 rounded-lg shadow-lg ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.message}
        </div>
      )}
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-10 rounded-3xl shadow-2xl shadow-blue-100">
        <h1 className="text-4xl font-extrabold mb-2">Welcome, {user.username}! 👋</h1>
        <p className="text-blue-100 text-lg opacity-90">Your reading history.</p>
      </header>

      {/* Recommendations Section */}
      <section>
        <div className="flex items-center gap-4 mb-6">
          <div className="bg-blue-100 text-blue-600 p-3 rounded-lg text-xl">✨</div>
          <h2 className="text-2xl font-extrabold text-gray-800">AI-Powered Recommendations</h2>
        </div>

        {recs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
            {recs.map((rec) => (
              <div key={rec.isbn} className={`p-6 rounded-2xl border shadow-lg transition group ${rec.book_id ? 'bg-white border-gray-100 hover:shadow-xl' : 'bg-gray-50 border-gray-200'}`}>
                <div className="h-40 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl mb-4 overflow-hidden group-hover:from-blue-100 group-hover:to-indigo-100 transition">
                  <BookCover src={rec.cover_image_l} alt={rec.title || rec.isbn} className="h-full w-full object-cover" />
                </div>
                <h3 className={`font-extrabold mb-1 line-clamp-2 ${rec.book_id ? 'text-gray-900' : 'text-gray-500'}`}>{rec.title || (rec.book_id ? `ISBN: ${rec.isbn}` : 'Not in Catalog')}</h3>
                <p className={`text-sm mb-3 line-clamp-1 ${rec.book_id ? 'text-gray-500' : 'text-gray-400'}`}>by {rec.author || (rec.book_id ? 'Unknown' : 'N/A')}</p>
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full" style={{ width: `${Math.min(rec.confidence || 0, 100)}%` }}></div>
                  </div>
                  <span className="text-xs font-bold text-gray-600">{rec.confidence || 0}%</span>
                </div>
                <button disabled={!rec.book_id} onClick={async () => {
                  try {
                    await api.post('/borrow', { book_id: rec.book_id });
                    setToast({ type: 'success', message: 'Book borrowed' });
                    setTimeout(() => setToast(null), 3000);
                    // refresh history
                    const { data: histData } = await api.get('/borrow/my');
                    setHistory(histData || []);
                  } catch (err) {
                    console.error(err);
                    setToast({ type: 'error', message: err.response?.data?.message || 'Failed to borrow' });
                    setTimeout(() => setToast(null), 3000);
                  }
                }} className={`w-full font-bold py-2 rounded-lg transition ${rec.book_id ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}>
                  {rec.book_id ? 'Borrow' : 'Not Available'}
                </button>

              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 mb-6">
            <div className="text-5xl mb-3">📚</div>
            <p className="text-gray-500 font-medium">No recommendations yet</p>
            <p className="text-gray-400 text-sm mt-2">Start rating books from Your Reading History to get personalized recommendations!</p>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-4 mb-6">
          <div className="bg-green-100 text-green-600 p-3 rounded-lg text-xl">📖</div>
          <h2 className="text-2xl font-extrabold text-gray-800">Your Reading History</h2>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 overflow-hidden">
          {history.length > 0 ? (
            <ul className="divide-y divide-gray-100">
              {history.map((h) => (
                <li key={h.book_id} className="py-4 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-gray-900">{h.title}</h3>
                    {h.borrow_date ? (
                      <p className="text-sm text-gray-500">Borrowed: {new Date(h.borrow_date).toLocaleDateString()}</p>
                    ) : (
                      <p className="text-sm text-gray-400 italic">Rated but not borrowed</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-medium text-gray-500 mb-1.5">Your Rating</span>
                    <select
                      value={h.rating || ''}
                      onChange={async (e) => {
                        const val = e.target.value;
                        if (!val) return;
                        try {
                          await api.post(`/books/${h.book_id}/rate`, { rating: val });
                          setToast({ type: 'success', message: 'Rating updated!' });
                          setTimeout(() => setToast(null), 3000);
                          // Update local state
                          setHistory(history.map(item => item.book_id === h.book_id ? { ...item, rating: parseInt(val, 10) } : item));
                        } catch (err) {
                          setToast({ type: 'error', message: 'Failed to update rating' });
                          setTimeout(() => setToast(null), 3000);
                        }
                      }}
                      className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-semibold text-gray-700 shadow-sm"
                    >
                      <option value="">Rate...</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                        <option key={val} value={val}>{val} ★</option>
                      ))}
                    </select>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No reading history yet. Borrow books to build your history.</p>
          )}
        </div>
      </section>
    </div>
  );
}
