import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, MapPin, CheckCircle2, Clock, Users, ShieldCheck, Bookmark, Compass, Sparkles, AlertCircle } from 'lucide-react';
import BookCover from '../components/BookCover';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function BookDetailPage() {
  const { id } = useParams();
  const { currentUser, refreshNotifications } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState(2);

  useEffect(() => {
    fetchBook();
  }, [id]);

  const fetchBook = async () => {
    try {
      const res = await axios.get(`/api/books/${id}`);
      if (res.data?.book) {
        setBook(res.data.book);
        // Detect floor from shelf location (e.g. "Floor 2, Shelf CS-12")
        const loc = res.data.book.copies?.[0]?.shelf_location || '';
        const floorMatch = loc.match(/Floor\s*(\d)/i);
        if (floorMatch) {
          setSelectedFloor(Number(floorMatch[1]));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReserve = async () => {
    if (!currentUser) {
      info('Please sign in to place a 48-hour pickup reservation.');
      navigate('/login');
      return;
    }
    setActionLoading(true);

    try {
      const res = await axios.post('/api/reservations', {
        userId: currentUser.id,
        bookId: book.id
      });
      if (res.data?.success) {
        success(`Reservation placed successfully! Pick up at ${res.data.shelf_location} within 48 hours.`);
        fetchBook();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Could not place reservation.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinWaitlist = async () => {
    if (!currentUser) {
      info('Please sign in to join the reservation waitlist.');
      navigate('/login');
      return;
    }
    setActionLoading(true);

    try {
      const res = await axios.post('/api/waitlist', {
        userId: currentUser.id,
        bookId: book.id
      });
      if (res.data?.success) {
        success('You joined the FIFO waitlist! You will be alerted the moment a copy is checked in.');
        fetchBook();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Could not join waitlist.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-8">
        <div className="h-6 bg-slate-200 rounded-lg w-36" />
        <div className="bg-white rounded-3xl h-96 border border-slate-200" />
      </div>
    );
  }

  if (!book) {
    return (
      <div 
        className="max-w-md mx-auto my-20 text-center p-8 rounded-3xl border shadow-sm"
        style={{ backgroundColor: '#FAF8F5', borderColor: '#D9C7A2' }}
      >
        <h2 className="font-serif-title text-xl font-bold" style={{ color: '#193D32' }}>Title Not Found</h2>
        <p className="text-sm mt-2" style={{ color: '#6B7265' }}>The requested academic catalog volume does not exist or has been archived.</p>
        <Link 
          to="/" 
          className="mt-5 inline-block px-6 py-2.5 text-white rounded-xl text-xs font-bold shadow-md transition hover:opacity-95"
          style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const isAvailable = book.available_copies > 0;
  const primaryCopy = book.copies?.[0];

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 py-8 animate-fadeIn pb-24 md:pb-12">
      
      {/* Back Link */}
      <Link 
        to="/" 
        className="inline-flex items-center gap-2 text-xs font-bold transition mb-6 hover:text-[#193D32]"
        style={{ color: '#6B7265' }}
      >
        <ArrowLeft className="w-4 h-4 text-[#D9C7A2]" />
        Back to Catalog
      </Link>

      {/* Main Book Detail Card */}
      <div 
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl p-6 sm:p-10 shadow-sm mb-10"
        style={{
          backgroundColor: '#FAF8F5',
          border: '1px solid rgba(217, 199, 162, 0.7)',
          boxShadow: '0 10px 30px -10px rgba(41, 44, 39, 0.05)'
        }}
      >
        
        {/* Left: 3D Book Cover View */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div 
            className="w-full max-w-xs aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl relative book-spine-depth group"
            style={{ border: '1px solid rgba(217, 199, 162, 0.5)' }}
          >
            <BookCover book={book} isDetailed={true} className="w-full h-full" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2 justify-center">
            <span 
              className="text-xs font-bold px-3 py-1 rounded-full"
              style={{
                backgroundColor: '#FAF8F5',
                color: '#292C27',
                border: '1px solid rgba(217, 199, 162, 0.6)'
              }}
            >
              {book.subject}
            </span>
            {book.edition && (
              <span 
                className="text-xs font-semibold px-3 py-1 rounded-full"
                style={{
                  backgroundColor: '#EFECE3',
                  color: '#193D32',
                  border: '1px solid rgba(217, 199, 162, 0.6)'
                }}
              >
                {book.edition}
              </span>
            )}
          </div>
        </div>

        {/* Right: Book Details & Reservation Action Station */}
        <div className="lg:col-span-8 flex flex-col justify-between">
          <div>
            <h1 className="font-serif-title text-2xl sm:text-4xl font-bold text-[#292C27] leading-tight">
              {book.title}
            </h1>
            <p className="text-sm font-bold text-[#193D32] mt-2">By {book.author}</p>
            <p className="text-xs text-[#8C7A5E] font-mono mt-1">ISBN: {book.isbn} • Publisher: {book.publisher || 'Academic Press'}</p>

            {/* Availability Status Banner */}
            <div 
              className="mt-6 p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={
                isAvailable
                  ? {
                      backgroundColor: 'rgba(25, 61, 50, 0.08)',
                      borderColor: 'rgba(25, 61, 50, 0.25)',
                      color: '#193D32'
                    }
                  : {
                      backgroundColor: 'rgba(217, 199, 162, 0.2)',
                      borderColor: 'rgba(217, 199, 162, 0.5)',
                      color: '#292C27'
                    }
              }
            >
              <div className="flex items-center gap-3.5">
                {isAvailable ? (
                  <CheckCircle2 className="w-7 h-7 text-[#193D32] shrink-0" />
                ) : (
                  <Clock className="w-7 h-7 text-[#8C7A5E] shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-base">
                    {isAvailable ? `${book.available_copies} of ${book.total_copies} Copies Available` : 'Currently Checked Out'}
                  </h4>
                  <p className="text-xs opacity-85 mt-0.5">
                    {isAvailable 
                      ? 'Physical copies are currently on shelves and ready for 48-hour pickup reservation.'
                      : `${book.waitlist_count} students currently waiting in queue.`}
                  </p>
                </div>
              </div>

              {/* Action Button */}
              {isAvailable ? (
                <button
                  onClick={handleReserve}
                  disabled={actionLoading}
                  className="px-6 py-3 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition shrink-0 flex items-center justify-center gap-2 hover:opacity-95"
                  style={{
                    backgroundColor: '#193D32',
                    color: '#FAF8F5',
                    boxShadow: '0 4px 14px rgba(25, 61, 50, 0.25)'
                  }}
                >
                  <Bookmark className="w-4 h-4 text-[#D9C7A2]" />
                  {actionLoading ? 'Reserving...' : 'Reserve (48h)'}
                </button>
              ) : (
                <button
                  onClick={handleJoinWaitlist}
                  disabled={actionLoading}
                  className="px-6 py-3 disabled:opacity-50 rounded-xl text-xs font-bold shadow-md transition shrink-0 flex items-center justify-center gap-2 hover:bg-[#E5DFD3]"
                  style={{
                    backgroundColor: '#EFECE3',
                    color: '#292C27',
                    border: '1px solid rgba(217, 199, 162, 0.8)'
                  }}
                >
                  <Users className="w-4 h-4 text-[#8C7A5E]" />
                  {actionLoading ? 'Joining...' : 'Join FIFO Waitlist'}
                </button>
              )}
            </div>

            {/* Overview */}
            <div className="mt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Synopsis</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {book.description}
              </p>
            </div>
          </div>

          {/* Guarantee / Institutional Rules Notice */}
          <div className="mt-8 pt-4 border-t border-slate-100 flex items-center gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Reservations guaranteed for 48 hours. Maximum 3 simultaneous active reservations per student.</span>
          </div>
        </div>

      </div>

      {/* Interactive Library Shelf Visualizer */}
      <div 
        className="rounded-3xl border p-6 sm:p-8 shadow-sm mb-10"
        style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-serif-title font-bold text-xl flex items-center gap-2" style={{ color: '#193D32' }}>
              <Compass className="w-5 h-5" style={{ color: '#193D32' }} />
              Interactive Stacks Wayfinder Map
            </h3>
            <p className="text-xs mt-0.5" style={{ color: '#6B7265' }}>
              Navigate physical campus stacks before you walk over. Target bay highlighted in gold.
            </p>
          </div>

          {/* Floor Selector Buttons */}
          <div 
            className="flex items-center gap-1.5 p-1 rounded-xl border"
            style={{ backgroundColor: '#EFECE2', borderColor: 'rgba(217, 199, 162, 0.6)' }}
          >
            {[1, 2, 3].map((f) => (
              <button
                key={f}
                onClick={() => setSelectedFloor(f)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition"
                style={
                  selectedFloor === f 
                    ? { backgroundColor: '#193D32', color: '#FAF8F5', boxShadow: '0 2px 8px rgba(25, 61, 50, 0.2)' }
                    : { backgroundColor: 'transparent', color: '#6B7265' }
                }
              >
                Floor {f}
              </button>
            ))}
          </div>
        </div>

        {/* Visual Map Layout */}
        <div 
          className="p-6 rounded-2xl border text-white relative overflow-hidden shadow-inner"
          style={{
            background: 'linear-gradient(135deg, #0e221b 0%, #193D32 70%, #122c24 100%)',
            borderColor: 'rgba(217, 199, 162, 0.4)'
          }}
        >
          <div className="flex items-center justify-between text-xs border-b pb-3 mb-6" style={{ borderColor: 'rgba(217, 199, 162, 0.25)', color: '#D9C7A2' }}>
            <span className="font-mono font-semibold uppercase tracking-wider">FLOOR {selectedFloor} • CENTRAL MAIN STACKS</span>
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: '#D9C7A2' }} />
              Target Location: {primaryCopy?.shelf_location || 'Floor 2, Shelf CS-12'}
            </span>
          </div>

          {/* Stack Stalls Diagram */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4">
            {['Stack A (01-08)', 'Stack B (09-16)', 'Stack C (17-24)', 'Stack D (25-32)'].map((stack, idx) => {
              const isTarget = (selectedFloor === 2 && idx === 1) || (selectedFloor === 1 && idx === 0) || (selectedFloor === 3 && idx === 1);
              return (
                <div 
                  key={stack} 
                  className={`p-4 rounded-xl border flex flex-col justify-between h-28 transition-all ${
                    isTarget 
                      ? 'ring-2 shadow-lg' 
                      : ''
                  }`}
                  style={{
                    backgroundColor: isTarget ? 'rgba(217, 199, 162, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                    borderColor: isTarget ? '#D9C7A2' : 'rgba(255, 255, 255, 0.1)',
                    color: isTarget ? '#FAF8F5' : '#A5B69C'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{stack}</span>
                    {isTarget && (
                      <span 
                        className="text-[10px] font-bold px-2 py-0.5 rounded shadow-sm"
                        style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
                      >
                        TARGET
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono">
                    {isTarget ? (
                      <p className="font-bold" style={{ color: '#D9C7A2' }}>{primaryCopy?.shelf_location}</p>
                    ) : (
                      <p className="opacity-60">General Stacks</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Library Amenities Bar */}
          <div className="mt-4 pt-3 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'rgba(217, 199, 162, 0.2)', color: '#A5B69C' }}>
            <span>🚪 West Portico Entrance</span>
            <span>🖨️ Archival Scanner Station</span>
            <span>ℹ️ Research Librarian Desk</span>
          </div>
        </div>
      </div>

      {/* Copy-Level Inventory Table */}
      <div 
        className="rounded-3xl border p-6 sm:p-8 shadow-sm"
        style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
      >
        <h3 className="font-serif-title font-bold text-lg mb-1 flex items-center gap-2" style={{ color: '#193D32' }}>
          <MapPin className="w-5 h-5" style={{ color: '#193D32' }} />
          Physical Volume Inventory Breakdown
        </h3>
        <p className="text-xs mb-6" style={{ color: '#6B7265' }}>
          Real-time institutional allocation and barcode tracking for each physical copy.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr 
                className="border-b uppercase tracking-wider text-[11px]"
                style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: 'rgba(217, 199, 162, 0.6)' }}
              >
                <th className="py-3.5 px-4 font-bold">Volume Barcode</th>
                <th className="py-3.5 px-4 font-bold">Shelf Location</th>
                <th className="py-3.5 px-4 font-bold">Circulation Status</th>
                <th className="py-3.5 px-4 font-bold">Estimated Return</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'rgba(217, 199, 162, 0.3)' }}>
              {book.copies?.map((copy) => (
                <tr key={copy.id} className="hover:bg-white/60 transition">
                  <td className="py-3.5 px-4 font-mono font-bold" style={{ color: '#193D32' }}>
                    {copy.barcode}
                  </td>
                  <td className="py-3.5 px-4 font-medium flex items-center gap-1.5" style={{ color: '#6B7265' }}>
                    <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#193D32' }} />
                    {copy.shelf_location}
                  </td>
                  <td className="py-3.5 px-4">
                    {copy.status === 'AVAILABLE' && (
                      <span 
                        className="px-2.5 py-1 rounded-full font-bold text-[10px]"
                        style={{ backgroundColor: '#E1E9DD', color: '#193D32' }}
                      >
                        Available on Shelf
                      </span>
                    )}
                    {copy.status === 'ON_HOLD' && (
                      <span 
                        className="px-2.5 py-1 rounded-full font-bold text-[10px]"
                        style={{ backgroundColor: '#F9F1DC', color: '#8C6F2D' }}
                      >
                        Reserved for Pickup
                      </span>
                    )}
                    {copy.status === 'ISSUED' && (
                      <span 
                        className="px-2.5 py-1 rounded-full font-bold text-[10px]"
                        style={{ backgroundColor: '#E0E7FF', color: '#3730A3' }}
                      >
                        In Circulation
                      </span>
                    )}
                    {['MAINTENANCE', 'LOST'].includes(copy.status) && (
                      <span 
                        className="px-2.5 py-1 rounded-full font-bold text-[10px]"
                        style={{ backgroundColor: '#FEE2E2', color: '#991B1B' }}
                      >
                        {copy.status}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-mono" style={{ color: '#6B7265' }}>
                    {copy.current_due_date 
                      ? new Date(copy.current_due_date).toLocaleDateString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
