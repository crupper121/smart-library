// frontend/src/components/Navbar.jsx
import { Link } from 'react-router-dom';

export default function Navbar({ user, logout }) {
  return (
    <nav className="bg-blue-600 text-white shadow-lg py-4 px-6 flex justify-between items-center">
      <Link to="/" className="text-2xl font-bold tracking-tight">📚 SmartLibrary</Link>
      <div className="flex gap-6 items-center">
        <Link to="/" className="hover:text-blue-200 transition">Dashboard</Link>
        <Link to="/books" className="hover:text-blue-200 transition">Browse</Link>
        <Link to="/my-books" className="hover:text-blue-200 transition">My Books</Link>
        <div className="flex items-center gap-4 border-l border-blue-500 pl-6">
          <span className="text-sm font-medium opacity-90">Hello, {user.username} ({user.role})</span>
          <button
            onClick={logout}
            className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-lg text-sm font-bold transition"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
