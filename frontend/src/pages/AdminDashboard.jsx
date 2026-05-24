// frontend/src/pages/AdminDashboard.jsx
import { useEffect, useState, useRef } from 'react';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from 'recharts';

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState({});
  const [trends, setTrends] = useState([]);
  const [mostBorrowed, setMostBorrowed] = useState([]);

  // Admin features state
  const [dataStats, setDataStats] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [trainingStatus, setTrainingStatus] = useState(null);
  const [isTraining, setIsTraining] = useState(false);
  const [sampleData, setSampleData] = useState(null);
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' or 'admin'
  const logsEndRef = useRef(null);

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const { data: m } = await api.get('/dashboard/dashboard');
        setMetrics(m);
        const { data: t } = await api.get('/dashboard/trends');
        setTrends(t);
        const { data: mb } = await api.get('/dashboard/most-borrowed');
        setMostBorrowed(mb);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAnalytics();
  }, []);

  // Fetch admin data stats
  useEffect(() => {
    const fetchDataStats = async () => {
      try {
        const { data } = await api.get('/admin/data-stats');
        setDataStats(data);
        setTrainingStatus(data.training);
      } catch (err) {
        console.error('Error fetching data stats:', err);
      }
    };
    fetchDataStats();
    const interval = setInterval(fetchDataStats, 3000); // Refresh every 3 seconds
    return () => clearInterval(interval);
  }, []);

  // Fetch sample data
  useEffect(() => {
    const fetchSampleData = async () => {
      try {
        const { data } = await api.get('/admin/sample-data');
        setSampleData(data);
      } catch (err) {
        console.error('Error fetching sample data:', err);
      }
    };
    fetchSampleData();
  }, []);

  // Auto-scroll to bottom of logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [trainingStatus?.logs]);

  // Start model training
  const handleTrainModel = async () => {
    try {
      setIsTraining(true);
      const { data } = await api.post('/admin/train-model');
      setTrainingStatus(data.status);
    } catch (err) {
      console.error('Error starting training:', err);
      alert('Failed to start training: ' + err.response?.data?.message);
      setIsTraining(false);
    }
  };

  return (
    <div className="space-y-10 pb-10">
      <h1 className="text-3xl font-extrabold text-gray-900">Admin Command Center</h1>

      {/* Tabs */}
      <div className="flex space-x-4 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-6 py-3 font-semibold transition ${activeTab === 'analytics'
            ? 'border-b-2 border-blue-600 text-blue-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          📊 Analytics
        </button>
        <button
          onClick={() => setActiveTab('admin')}
          className={`px-6 py-3 font-semibold transition ${activeTab === 'admin'
            ? 'border-b-2 border-blue-600 text-blue-600'
            : 'text-gray-600 hover:text-gray-900'
            }`}
        >
          ⚙️ Data & ML
        </button>
      </div>

      {/* ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { label: 'Total Books', value: metrics.total_books, color: 'bg-blue-600' },
              { label: 'Active Users', value: metrics.total_users, color: 'bg-indigo-600' },
              { label: 'Borrowed Now', value: metrics.active_borrows, color: 'bg-green-600' },
              { label: 'Overdue Items', value: metrics.overdue_borrows || 0, color: 'bg-red-600' },
            ].map((card, i) => (
              <div key={i} className={`${card.color} text-white p-8 rounded-2xl shadow-xl transform transition hover:scale-105`}>
                <p className="text-sm font-bold opacity-80 uppercase tracking-widest mb-2">{card.label}</p>
                <h3 className="text-4xl font-extrabold">{card.value || 0}</h3>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Borrowing Trends Chart */}
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
              <h2 className="text-xl font-extrabold mb-8 text-gray-800">Borrowing Trends (Last 30 Days)</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickFormatter={(str) => str.split('-').slice(1).join('/')} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    />
                    <Line type="monotone" dataKey="borrows" stroke="#2563eb" strokeWidth={4} dot={{ r: 6, fill: '#2563eb' }} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Most Borrowed Books Chart */}
            <div className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
              <h2 className="text-xl font-extrabold mb-8 text-gray-800">Most Popular Books</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mostBorrowed} layout="vertical">
                    <XAxis type="number" hide />
                    <YAxis dataKey="title" type="category" width={100} fontSize={10} stroke="#94a3b8" />
                    <Tooltip cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="times_borrowed" fill="#4f46e5" radius={[0, 10, 10, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ADMIN TAB */}
      {activeTab === 'admin' && (
        <div className="space-y-8">
          {/* Data Statistics */}
          {dataStats && (
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
              <h2 className="text-2xl font-extrabold mb-8 text-gray-900">📊 Data Statistics</h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                {[
                  { label: 'Total Books', value: dataStats.data.books },
                  { label: 'Books with Images', value: dataStats.data.booksWithImages },
                  { label: 'Total Users', value: dataStats.data.users },
                  { label: 'Admin Users', value: dataStats.data.admins },
                  { label: 'Total Ratings', value: dataStats.data.ratings },
                  { label: 'Active Borrows', value: dataStats.data.activeBorrows },
                  { label: 'Returned Borrows', value: dataStats.data.returnedBorrows },
                  { label: 'Overdue Borrows', value: dataStats.data.overdueBorrows },
                ].map((stat, i) => (
                  <div key={i} className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                    <p className="text-sm font-semibold text-gray-700 mb-2">{stat.label}</p>
                    <p className="text-3xl font-extrabold text-blue-600">{stat.value}</p>
                  </div>
                ))}
              </div>

              {/* Model Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-8 border-t border-gray-200">
                <div className={`p-6 rounded-2xl ${dataStats.model.exists ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
                  <p className="text-sm font-semibold mb-2">{dataStats.model.exists ? '✅ Model Status' : '⏳ Model Status'}</p>
                  <p className="text-lg font-extrabold mb-2">{dataStats.model.exists ? 'Trained' : 'Not Trained'}</p>
                  {dataStats.model.exists && (
                    <>
                      <p className="text-sm text-gray-700">Size: {dataStats.model.size}</p>
                      <p className="text-sm text-gray-700">
                        Last trained: {new Date(dataStats.model.lastTrainedAt).toLocaleString()}
                      </p>
                    </>
                  )}
                </div>

                <div className="bg-purple-50 border border-purple-200 p-6 rounded-2xl">
                  <p className="text-sm font-semibold mb-4">🚀 Training Control</p>
                  <button
                    onClick={handleTrainModel}
                    disabled={trainingStatus?.isTraining || isTraining}
                    className={`w-full py-3 px-6 rounded-xl font-bold transition ${trainingStatus?.isTraining || isTraining
                      ? 'bg-gray-400 text-white cursor-not-allowed'
                      : 'bg-purple-600 text-white hover:bg-purple-700 active:scale-95'
                      }`}
                  >
                    {trainingStatus?.isTraining || isTraining ? '⏳ Training in progress...' : '🎯 Train Model Now'}
                  </button>
                  <p className="text-xs text-gray-600 mt-3">
                    This will take 2-5 minutes and use item-based collaborative filtering
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Training Progress */}
          {trainingStatus && (
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
              <h2 className="text-2xl font-extrabold mb-6 text-gray-900">🔄 Training Progress</h2>

              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm font-semibold text-gray-700">Progress</p>
                  <p className="text-sm font-extrabold text-blue-600">{trainingStatus.progress}%</p>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-full transition-all duration-300"
                    style={{ width: `${trainingStatus.progress}%` }}
                  />
                </div>
              </div>

              {/* Status Indicators */}
              <div className="grid grid-cols-3 gap-4 mb-6 pb-6 border-b border-gray-200">
                <div className="text-center">
                  <p className="text-2xl mb-2">{trainingStatus.isTraining ? '⏳' : '✅'}</p>
                  <p className="text-xs font-semibold text-gray-600">Status</p>
                  <p className="text-sm font-bold text-gray-900">{trainingStatus.isTraining ? 'In Progress' : 'Idle'}</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl mb-2">⏱️</p>
                  <p className="text-xs font-semibold text-gray-600">Started</p>
                  <p className="text-sm font-bold text-gray-900">
                    {trainingStatus.startTime ? new Date(trainingStatus.startTime).toLocaleTimeString() : 'N/A'}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-2xl mb-2">{trainingStatus.error ? '❌' : '✅'}</p>
                  <p className="text-xs font-semibold text-gray-600">Errors</p>
                  <p className="text-sm font-bold text-gray-900">{trainingStatus.error ? 'Failed' : 'None'}</p>
                </div>
              </div>

              {/* Error Display */}
              {trainingStatus.error && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6">
                  <p className="text-sm font-bold text-red-800">❌ Error: {trainingStatus.error}</p>
                </div>
              )}

              {/* Training Logs */}
              <div className="bg-gray-900 text-gray-100 rounded-2xl p-6 font-mono text-sm overflow-auto max-h-96 border border-gray-800">
                {trainingStatus.logs && trainingStatus.logs.length > 0 ? (
                  <>
                    {trainingStatus.logs.map((log, i) => (
                      <div key={i} className="py-1 text-green-400">
                        {'> '} {log}
                      </div>
                    ))}
                    <div ref={logsEndRef} />
                  </>
                ) : (
                  <p className="text-gray-500">Waiting for logs...</p>
                )}
              </div>
            </div>
          )}

          {/* Sample Data Display */}
          {sampleData && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Sample Books */}
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                <h3 className="text-xl font-extrabold mb-6 text-gray-900">📚 Sample Books</h3>
                <div className="space-y-4">
                  {sampleData.sampleBooks.map((book, i) => (
                    <div key={i} className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                      <p className="font-bold text-sm text-gray-900 truncate">{book.title}</p>
                      <p className="text-xs text-gray-600 truncate">{book.author}</p>
                      <p className="text-xs text-blue-600 font-mono mt-1">{book.isbn}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sample Ratings */}
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                <h3 className="text-xl font-extrabold mb-6 text-gray-900">⭐ Sample Ratings</h3>
                <div className="space-y-4">
                  {sampleData.sampleRatings.map((rating, i) => (
                    <div key={i} className="p-4 bg-yellow-50 rounded-xl border border-yellow-100">
                      <p className="text-xs text-gray-600">User {rating.user_id}</p>
                      <p className="font-bold text-sm text-gray-900 truncate">{rating.title}</p>
                      <p className="text-xs font-extrabold text-yellow-600 mt-1">Rating: {rating.rating}/10</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Borrows */}
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                <h3 className="text-xl font-extrabold mb-6 text-gray-900">📖 Recent Borrows</h3>
                <div className="space-y-4">
                  {sampleData.recentBorrows.map((borrow, i) => (
                    <div key={i} className="p-4 bg-green-50 rounded-xl border border-green-100">
                      <p className="text-xs text-gray-600">{borrow.name}</p>
                      <p className="font-bold text-sm text-gray-900 truncate">{borrow.title}</p>
                      <p className={`text-xs font-bold mt-1 ${borrow.status === 'borrowed' ? 'text-orange-600' : 'text-green-600'
                        }`}>
                        {borrow.status.toUpperCase()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
