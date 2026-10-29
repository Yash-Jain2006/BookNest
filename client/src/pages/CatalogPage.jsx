import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Search, Filter, BookOpen, Layers, CheckCircle2, BookmarkCheck, Sparkles, BookCopy, Clock, X, ArrowRight } from 'lucide-react';
import BookCard from '../components/BookCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function CatalogPage() {
  const { currentUser, refreshNotifications } = useAuth();
  const { success, error, info } = useToast();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [reservingId, setReservingId] = useState(null);

  const subjects = ['All', 'Computer Science', 'System Design', 'Programming'];

  // Global keyboard shortcut to focus search with '/'
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [search, subject, availableOnly]);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/books', {
        params: { search, subject, availableOnly: availableOnly.toString() }
      });
      if (res.data?.books) {
        setBooks(res.data.books);
      }
    } catch (err) {
      console.error('Error fetching catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReserve = async (bookId) => {
    if (!currentUser) {
      info('Please sign in to place a 48-hour pickup reservation.');
      navigate('/login');
      return;
    }
    setReservingId(bookId);

    try {
      const res = await axios.post('/api/reservations', {
        userId: currentUser.id,
        bookId
      });

      if (res.data?.success) {
        success(`Reservation placed for "${res.data.book_title}"! Pick it up at ${res.data.shelf_location}.`);
        fetchBooks();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Failed to place reservation.');
    } finally {
      setReservingId(null);
    }
  };

  const handleQuickWaitlist = async (bookId) => {
    if (!currentUser) {
      info('Please sign in to join the reservation waitlist.');
      navigate('/login');
      return;
    }
    setReservingId(bookId);

    try {
      const res = await axios.post('/api/waitlist', {
        userId: currentUser.id,
        bookId
      });

      if (res.data?.success) {
        success('You joined the FIFO waitlist! You will be alerted the moment a copy is returned.');
        fetchBooks();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Failed to join waitlist.');
    } finally {
      setReservingId(null);
    }
  };

  // Metrics
  const totalPhysicalCopies = books.reduce((acc, b) => acc + (b.total_copies || 0), 0);
  const totalAvailableCopies = books.reduce((acc, b) => acc + (b.available_copies || 0), 0);

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 py-8 animate-fadeIn pb-24 md:pb-12">
      
      {/* Modern Heritage Editorial Hero Header */}
      <div 
        className="heritage-hero-banner relative rounded-3xl p-8 sm:p-12 overflow-hidden mb-10"
        style={{
          background: 'linear-gradient(135deg, #0e221b 0%, #193D32 55%, #132d25 100%)',
          color: '#FAF8F5',
          border: '1px solid rgba(217, 199, 162, 0.35)',
          boxShadow: '0 25px 50px -12px rgba(14, 34, 27, 0.35)'
        }}
      >
        
        {/* Ambient Glow Orbs */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#D9C7A2]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-[#A5B69C]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl">
          <div 
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5 shadow-xs"
            style={{
              backgroundColor: 'rgba(25, 61, 50, 0.9)',
              border: '1px solid rgba(217, 199, 162, 0.45)',
              color: '#E5C378'
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E5C378]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#E5C378]">
              Smart Institutional Library System
            </span>
          </div>

          <h1 className="font-serif-title text-3xl sm:text-5xl font-bold tracking-tight text-[#FAF8F5] leading-[1.15] drop-shadow-sm">
            Discover, reserve, and <span style={{ color: '#E5C378' }}>never miss a textbook.</span>
          </h1>

          <p className="text-sm sm:text-base text-[#E6E1D5] mt-4 font-normal leading-relaxed max-w-2xl">
            Real-time shelf tracking, copy-level availability across floors, and automated 48-hour pickup reservations directly on your personal device.
          </p>

          {/* Glass Metric Stat Cards with Golden Typography */}
          <div className="grid grid-cols-3 gap-3 sm:gap-5 mt-8 pt-8 border-t border-[#D9C7A2]/25">
            <div 
              className="p-4 sm:p-5 rounded-2xl backdrop-blur-md shadow-sm transition hover:-translate-y-0.5"
              style={{
                backgroundColor: 'rgba(14, 34, 27, 0.75)',
                border: '1px solid rgba(217, 199, 162, 0.35)'
              }}
            >
              <div className="flex items-center justify-between text-[#E5C378] mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E5C378]">Titles</span>
                <BookOpen className="w-4 h-4 text-[#E5C378]" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-[#FAF8F5] font-serif-title">{books.length}</p>
              <p className="text-[11px] text-[#D9C7A2] mt-0.5 font-medium">In Campus Catalog</p>
            </div>

            <div 
              className="p-4 sm:p-5 rounded-2xl backdrop-blur-md shadow-sm transition hover:-translate-y-0.5"
              style={{
                backgroundColor: 'rgba(14, 34, 27, 0.75)',
                border: '1px solid rgba(217, 199, 162, 0.35)'
              }}
            >
              <div className="flex items-center justify-between text-[#E5C378] mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E5C378]">Total Copies</span>
                <BookCopy className="w-4 h-4 text-[#E5C378]" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-[#E5C378] font-serif-title drop-shadow-sm">{totalPhysicalCopies}</p>
              <p className="text-[11px] text-[#D9C7A2] mt-0.5 font-medium">Physical Inventory</p>
            </div>

            <div 
              className="p-4 sm:p-5 rounded-2xl backdrop-blur-md shadow-sm transition hover:-translate-y-0.5"
              style={{
                backgroundColor: 'rgba(14, 34, 27, 0.75)',
                border: '1px solid rgba(217, 199, 162, 0.35)'
              }}
            >
              <div className="flex items-center justify-between text-[#E5C378] mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E5C378]">Ready Now</span>
                <CheckCircle2 className="w-4 h-4 text-[#A5B69C]" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-[#FAF8F5] font-serif-title">{totalAvailableCopies}</p>
              <p className="text-[11px] text-[#D9C7A2] mt-0.5 font-medium">On Library Shelves</p>
            </div>
          </div>
        </div>
      </div>

      {/* Omnibar Search & Multi-Facet Filters */}
      <div 
        className="rounded-3xl p-4 sm:p-6 mb-10 space-y-4"
        style={{
          backgroundColor: '#FAF8F5',
          border: '1px solid rgba(217, 199, 162, 0.65)',
          boxShadow: '0 10px 30px -5px rgba(41, 44, 39, 0.04)'
        }}
      >
        <div className="flex flex-col md:flex-row items-center gap-3">
          
          {/* Search Input with Hotkey Icon */}
          <div className="relative flex-1 w-full">
            <Search className="w-5 h-5 text-[#8C7A5E] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by title, author name, ISBN, or topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-16 py-3.5 rounded-2xl text-sm transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/20"
              style={{
                backgroundColor: '#FAF8F5',
                color: '#292C27',
                border: '1px solid rgba(217, 199, 162, 0.7)'
              }}
            />
            {search ? (
              <button 
                onClick={() => setSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8C7A5E] hover:text-[#292C27] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span 
                className="hidden sm:flex items-center absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: '#EFECE3',
                  color: '#6B7265',
                  border: '1px solid rgba(217, 199, 162, 0.5)'
                }}
              >
                /
              </span>
            )}
          </div>

          {/* Availability Filter Toggle */}
          <label 
            className="flex items-center gap-3 px-5 py-3.5 rounded-2xl cursor-pointer select-none shrink-0 w-full md:w-auto transition hover:bg-[#EFECE3]"
            style={{
              backgroundColor: '#FAF8F5',
              border: '1px solid rgba(217, 199, 162, 0.7)',
              color: '#292C27'
            }}
          >
            <input 
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="rounded-lg w-4 h-4 cursor-pointer accent-[#193D32]"
            />
            <span className="text-xs font-bold text-[#292C27]">Available on Shelf Only</span>
          </label>
        </div>

        {/* Subject Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs pt-1">
          <span className="text-[#8C7A5E] font-bold flex items-center gap-1 shrink-0 mr-1 uppercase text-[10px] tracking-wider">
            <Filter className="w-3.5 h-3.5" /> Topic:
          </span>
          {subjects.map((sub) => (
            <button
              key={sub}
              onClick={() => setSubject(sub)}
              className="px-4 py-2 rounded-xl font-bold transition shrink-0"
              style={
                subject === sub
                  ? {
                      backgroundColor: '#193D32',
                      color: '#FAF8F5',
                      boxShadow: '0 2px 8px rgba(25, 61, 50, 0.25)'
                    }
                  : {
                      backgroundColor: '#FAF8F5',
                      color: '#292C27',
                      border: '1px solid rgba(217, 199, 162, 0.6)'
                    }
              }
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div 
              key={i} 
              className="rounded-3xl h-96 animate-pulse border shadow-sm"
              style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div 
          className="text-center py-20 rounded-3xl border border-dashed p-8"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <BookOpen className="w-12 h-12 mx-auto stroke-1 mb-3" style={{ color: '#D9C7A2' }} />
          <h3 className="font-serif-title text-xl font-bold" style={{ color: '#193D32' }}>No Volumes Found</h3>
          <p className="text-sm mt-1 max-w-sm mx-auto" style={{ color: '#6B7265' }}>
            Try adjusting your search criteria, clearing topic filters, or browsing all institutional subjects.
          </p>
          <button
            onClick={() => { setSearch(''); setSubject('All'); setAvailableOnly(false); }}
            className="mt-5 px-6 py-2.5 text-white text-xs font-bold rounded-xl transition shadow-md hover:opacity-95"
            style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              onQuickReserve={handleQuickReserve}
              onQuickWaitlist={handleQuickWaitlist}
              isReserving={reservingId === book.id}
            />
          ))}
        </div>
      )}

    </div>
  );
}
