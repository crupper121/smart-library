// frontend/src/pages/BrowseBooks.jsx
import { useEffect, useState } from 'react';
import api from '../utils/api';
import BookCover from '../components/BookCover';

export default function BrowseBooks() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [ratings, setRatings] = useState({});
  const [toast, setToast] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchBooks = async (page = 1) => {
    setLoading(true);

    try {
      const limit = 12;

      const { data } = await api.get(
        `/books?search=${search}&page=${page}&limit=${limit}`
      );

      setBooks(data);
      setCurrentPage(page);

      // Populate initial ratings
      const initialRatings = {};
      if (data) {
        data.forEach(book => {
          if (book.rating !== null && book.rating !== undefined) {
            initialRatings[book.id] = book.rating.toString();
          }
        });
      }
      setRatings(initialRatings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => fetchBooks(1), 500);

    return () => clearTimeout(timeout);
  }, [search]);

  const handleBorrow = async (bookId) => {
    try {
      await api.post('/borrow', { book_id: bookId });

      setToast({
        type: 'success',
        message: 'Book borrowed successfully',
      });

      setTimeout(() => setToast(null), 3000);

      fetchBooks(currentPage);
    } catch (err) {
      setToast({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to borrow book',
      });

      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleRate = async (bookId, value) => {
    if (!value) return;

    try {
      await api.post('/ratings', {
        book_id: bookId,
        rating: value,
      });

      setToast({
        type: 'success',
        message: 'Rating saved successfully!',
      });

      setTimeout(() => setToast(null), 3000);
      setRatings(prev => ({ ...prev, [bookId]: value }));

      fetchBooks(currentPage);
    } catch (err) {
      console.error(err);

      setToast({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to save rating',
      });

      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-8">
      {toast && (
        <div
          className={`fixed top-6 right-6 px-4 py-2 rounded-lg shadow-lg z-50 ${toast.type === 'success'
              ? 'bg-green-600 text-white'
              : 'bg-red-600 text-white'
            }`}
        >
          {toast.message}
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        <h1 className="text-3xl font-extrabold text-gray-900">
          Explore Collection
        </h1>

        <div className="relative w-full md:w-96">
          <input
            type="text"
            placeholder="Search by title, author, or ISBN..."
            className="w-full p-4 pl-12 bg-white border border-gray-100 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
            🔍
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {books.map((book) => (
              <div
                key={book.id}
                className="bg-white rounded-3xl overflow-hidden shadow-lg border border-gray-50 flex flex-col group hover:shadow-2xl transition-all"
              >
                <div className="h-56 bg-gray-100 relative overflow-hidden group-hover:bg-blue-50 transition">
                  <BookCover
                    src={book.cover_image_l}
                    alt={`${book.title} cover`}
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold text-gray-700 shadow-sm border border-gray-100">
                    {book.category || 'General'}
                  </div>
                </div>

                <div className="p-6 flex-grow flex flex-col">
                  <h3 className="font-extrabold text-lg text-gray-900 line-clamp-2 mb-2">
                    {book.title}
                  </h3>

                  <p className="text-gray-500 text-sm font-medium mb-4 italic">
                    by {book.author}
                  </p>

                  <div className="mt-auto flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold uppercase tracking-wider">
                        {book.available_copies > 0 ? (
                          <span className="text-green-600 bg-green-50 px-2 py-1 rounded-md">
                            {book.available_copies} Available
                          </span>
                        ) : (
                          <span className="text-red-600 bg-red-50 px-2 py-1 rounded-md">
                            Out of Stock
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleBorrow(book.id)}
                        disabled={book.available_copies === 0}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-bold px-5 py-2 rounded-xl text-sm transition shadow-lg shadow-blue-100 active:scale-95"
                      >
                        Borrow
                      </button>
                    </div>

                    <div className="flex items-center gap-2 mt-2 w-full">
                      <select
                        value={ratings[book.id] || ''}
                        onChange={(e) => handleRate(book.id, e.target.value)}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all font-semibold text-gray-700 shadow-sm w-full"
                      >
                        <option value="">Rate book...</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                          <option key={val} value={val}>{val} ★</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {books.length === 0 && (
              <div className="col-span-full py-20 text-center text-gray-400 font-medium">
                No books found matching your search.
              </div>
            )}
          </div>

          {books.length > 0 && (
            <div className="flex justify-center gap-3 mt-8">
              <button
                onClick={() => fetchBooks(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 hover:bg-blue-700 transition"
              >
                ← Previous
              </button>

              <span className="px-4 py-2 text-gray-600 font-medium">
                Page {currentPage}
              </span>

              <button
                onClick={() => fetchBooks(currentPage + 1)}
                disabled={books.length < 12}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-300 hover:bg-blue-700 transition"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}