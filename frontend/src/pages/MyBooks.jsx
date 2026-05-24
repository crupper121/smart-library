import { useEffect, useState } from 'react';
import api from '../utils/api';
import BookCover from '../components/BookCover';

export default function MyBooks() {
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [ratings, setRatings] = useState({});
    const [toast, setToast] = useState(null);

    const fetchMyBooks = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/borrow/my');
            setBooks(data || []);
            
            // Populate initial ratings from the fetched book records
            const initialRatings = {};
            if (data) {
                data.forEach(book => {
                    if (book.rating !== null && book.rating !== undefined) {
                        initialRatings[book.book_id] = book.rating.toString();
                    }
                });
            }
            setRatings(initialRatings);
        } catch (err) {
            console.error(err);
            setBooks([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchMyBooks(); }, []);

    const handleReturn = async (borrowId) => {
        if (!confirm('Return this book now?')) return;
        try {
            await api.post(`/borrow/${borrowId}/return`);
            await fetchMyBooks();
            setToast({ type: 'success', message: 'Book returned successfully' });
            setTimeout(() => setToast(null), 3000);
        } catch (err) {
            console.error(err);
            setToast({ type: 'error', message: err.response?.data?.message || 'Failed to return book' });
            setTimeout(() => setToast(null), 3000);
        }
    };

    const handleRate = async (bookId, value) => {
        if (!value) return;
        try {
            await api.post('/ratings', { book_id: bookId, rating: value });
            setToast({ type: 'success', message: 'Rating saved successfully!' });
            setTimeout(() => setToast(null), 3000);
            setRatings(prev => ({ ...prev, [bookId]: value }));
            
            // Refresh to ensure all data is in sync
            const { data } = await api.get('/borrow/my');
            setBooks(data || []);
        } catch (err) {
            console.error(err);
            setToast({ type: 'error', message: err.response?.data?.message || 'Failed to save rating' });
            setTimeout(() => setToast(null), 3000);
        }
    };

    if (loading) return (
        <div className="flex justify-center items-center min-h-screen">
            <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600 font-medium">Loading your books...</p>
            </div>
        </div>
    );

    return (
        <div className="space-y-8">
            {toast && (
                <div className={`fixed top-6 right-6 px-4 py-2 rounded-lg shadow-lg ${toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                    {toast.message}
                </div>
            )}
            <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6 rounded-3xl shadow-2xl">
                <h1 className="text-3xl font-extrabold">My Books</h1>
                <p className="text-blue-100 mt-1">All your borrowed books and actions.</p>
            </header>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Cover</th>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Title</th>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Borrowed On</th>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Due</th>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Status</th>
                                <th className="p-4 font-extrabold text-gray-600 text-xs">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {books.map((b) => (
                                <tr key={b.id} className="hover:bg-gray-50 transition">
                                    <td className="p-4 w-20">
                                        <div className="h-20 w-14 overflow-hidden rounded-md">
                                            <BookCover src={b.cover_image_l} alt={b.title} className="h-full w-full object-cover" />
                                        </div>
                                    </td>
                                    <td className="p-4 font-bold text-gray-800">{b.title}</td>
                                    <td className="p-4 text-gray-600">{new Date(b.borrow_date).toLocaleDateString()}</td>
                                    <td className="p-4 text-gray-600">{new Date(b.due_date).toLocaleDateString()}</td>
                                    <td className="p-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${b.status === 'borrowed' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>
                                            {b.status}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            {b.status === 'borrowed' && (
                                                <button 
                                                    onClick={() => handleReturn(b.id)} 
                                                    className="bg-red-600 hover:bg-red-700 text-white font-bold px-4 py-1.5 rounded-lg text-sm transition-all shadow-sm"
                                                >
                                                    Return
                                                </button>
                                            )}
                                            <select 
                                                value={ratings[b.book_id] || ''} 
                                                onChange={(e) => handleRate(b.book_id, e.target.value)} 
                                                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-semibold text-gray-700 shadow-sm"
                                            >
                                                <option value="">Rate...</option>
                                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                                                    <option key={val} value={val}>{val} ★</option>
                                                ))}
                                            </select>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {books.length === 0 && (
                    <div className="p-10 text-center text-gray-400 font-medium">
                        <p>No borrowed books found.</p>
                        <p className="text-sm mt-2">Borrow books from the Browse page to manage them here.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
