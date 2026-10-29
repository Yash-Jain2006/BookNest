import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  BookOpen, Bookmark, UserCheck, Shield, Bell, ChevronDown, 
  LogOut, User, LogIn, Search, Compass, Sparkles, RefreshCw, 
  CheckCircle2, ArrowRight 
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationModal from './NotificationModal';

export default function Navbar() {
  const { currentUser, logout, login, unreadCount } = useAuth();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path) => location.pathname === path;

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    navigate('/');
  };

  const handleQuickSearchFocus = () => {
    if (location.pathname !== '/') {
      navigate('/');
    }
    setTimeout(() => {
      const searchEl = document.querySelector('input[type="text"]');
      if (searchEl) {
        searchEl.focus();
        searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#F7F5EF]/90 backdrop-blur-xl border-b border-sand-300/40 shadow-[0_4px_30px_rgba(41,44,39,0.03)] transition-all duration-300">
        
        {/* Ambient Top Hairline Accent */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-sand-400/50 to-transparent pointer-events-none" />

        <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 h-20 flex items-center justify-between gap-4">
          
          {/* Left: Brand Identity + Primary Nav Links Cluster */}
          <div className="flex items-center gap-5 lg:gap-7 shrink-0">
            <Link to="/" className="flex items-center gap-4 group select-none shrink-0">
              
              {/* Bespoke Heritage Insignia Emblem */}
              <div 
                className="relative w-12 h-12 rounded-2xl p-[1.5px] shadow-lg group-hover:scale-105 transition-all duration-300 flex items-center justify-center shrink-0"
                style={{
                  background: 'linear-gradient(145deg, #235142 0%, #0F251E 100%)',
                  boxShadow: '0 8px 20px -4px rgba(18, 43, 35, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.25)',
                  border: '1px solid rgba(217, 199, 162, 0.65)'
                }}
              >
                <div 
                  className="w-full h-full rounded-[14px] flex items-center justify-center relative overflow-hidden"
                  style={{
                    background: 'radial-gradient(circle at 35% 30%, #1D4538 0%, #0D211A 90%)',
                    boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.4)'
                  }}
                >
                  <svg className="w-6 h-6 transition-transform group-hover:scale-105 duration-300 drop-shadow-md" viewBox="0 0 24 24" fill="none">
                    <path d="M4 19.5v-14C4 4.12 5.12 3 6.5 3H11v17.5H6.5C5.12 20.5 4 19.5 4 19.5Z" fill="#15362C" stroke="#D9C7A2" strokeWidth="1.5" strokeLinejoin="round"/>
                    <path d="M20 19.5v-14C20 4.12 18.88 3 17.5 3H13v17.5h4.5c1.38 0 2.5 1 2.5 1Z" fill="#15362C" stroke="#D9C7A2" strokeWidth="1.5" strokeLinejoin="round"/>
                    <path d="M12 3v17.5" stroke="#FAF8F5" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M7 7h2.5M7 10.5h2.5M14.5 7H17M14.5 10.5H17" stroke="#FAF8F5" strokeWidth="1.2" strokeLinecap="round" opacity="0.8"/>
                    <circle cx="12" cy="7.5" r="1.5" fill="#D9C7A2"/>
                  </svg>
                  <div className="absolute -top-4 -right-4 w-10 h-10 bg-[#D9C7A2]/20 rounded-full blur-md pointer-events-none" />
                </div>
              </div>

              {/* Authoritative Editorial Typographic Lockup */}
              <div className="flex flex-col justify-center">
                <div className="flex items-center gap-2.5">
                  <span className="font-serif-title font-bold text-2xl tracking-[0.14em] text-[#1C241E] group-hover:text-[#193D32] transition-colors leading-none">
                    BOOKNEST
                  </span>
                  <span 
                    className="text-[9px] font-mono font-bold tracking-[0.25em] uppercase px-2 py-0.5 rounded-md leading-none shadow-2xs"
                    style={{
                      backgroundColor: 'rgba(25, 61, 50, 0.08)',
                      color: '#193D32',
                      border: '1px solid rgba(25, 61, 50, 0.22)'
                    }}
                  >
                    ACADEMIC
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1.5 text-[10px] text-[#6B7265] font-sans font-medium">
                  <span className="tracking-wider uppercase text-[9px] font-semibold text-[#8C7A5E]">Institutional Stacks</span>
                  <span className="w-1 h-1 rounded-full bg-[#D9C7A2]" />
                  <span className="text-[#193D32] font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#397E68] animate-pulse" />
                    Live Circulation
                  </span>
                </div>
              </div>
            </Link>

            {/* Subtle Hairline Vertical Divider */}
            <div className="hidden lg:block h-7 w-[1px] bg-[#D9C7A2]/60" />

            {/* Primary Nav Links Aligned to the Left */}
            <nav 
              className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl shadow-2xs backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(239, 236, 227, 0.75)',
                border: '1px solid rgba(217, 199, 162, 0.6)'
              }}
            >
              
              <Link 
                to="/" 
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                style={
                  isActive('/') 
                    ? { backgroundColor: '#193D32', color: '#FAF8F5', boxShadow: '0 2px 8px rgba(25, 61, 50, 0.25)' } 
                    : { color: '#292C27' }
                }
              >
                <Compass className={`w-3.5 h-3.5 ${isActive('/') ? 'text-[#D9C7A2]' : 'text-[#6B7265]'}`} />
                Browse Catalog
              </Link>

              {/* Student Reservations */}
              {currentUser && (
                <Link 
                  to="/reservations" 
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  style={
                    isActive('/reservations') 
                      ? { backgroundColor: '#193D32', color: '#FAF8F5', boxShadow: '0 2px 8px rgba(25, 61, 50, 0.25)' } 
                      : { color: '#292C27' }
                  }
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isActive('/reservations') ? 'text-[#D9C7A2]' : 'text-[#6B7265]'}`} />
                  My Reservations & Queue
                </Link>
              )}

              {/* Staff Circulation Desk */}
              {currentUser && (currentUser.role === 'LIBRARIAN' || currentUser.role === 'ADMIN') && (
                <Link 
                  to="/staff/desk" 
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  style={
                    isActive('/staff/desk') 
                      ? { backgroundColor: '#193D32', color: '#FAF8F5', boxShadow: '0 2px 8px rgba(25, 61, 50, 0.25)' } 
                      : { color: '#292C27' }
                  }
                >
                  <UserCheck className={`w-3.5 h-3.5 ${isActive('/staff/desk') ? 'text-[#D9C7A2]' : 'text-[#6B7265]'}`} />
                  Circulation Desk
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A5B69C] animate-pulse ml-0.5" />
                </Link>
              )}

              {/* Admin Console */}
              {currentUser && currentUser.role === 'ADMIN' && (
                <Link 
                  to="/admin" 
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  style={
                    isActive('/admin') 
                      ? { backgroundColor: '#193D32', color: '#FAF8F5', boxShadow: '0 2px 8px rgba(25, 61, 50, 0.25)' } 
                      : { color: '#292C27' }
                  }
                >
                  <Shield className={`w-3.5 h-3.5 ${isActive('/admin') ? 'text-[#D9C7A2]' : 'text-[#6B7265]'}`} />
                  Governance
                </Link>
              )}

            </nav>
          </div>

          {/* Center Section: Expansive Quick Omni-Search Bar (Fills the Middle Space) */}
          <div className="hidden lg:flex items-center flex-1 max-w-lg mx-4">
            <button
              onClick={handleQuickSearchFocus}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl transition text-xs group cursor-pointer border shadow-inner hover:border-[#D9C7A2]"
              style={{
                backgroundColor: '#FAF8F5',
                borderColor: 'rgba(217, 199, 162, 0.75)',
                color: '#6B7265'
              }}
              title="Quick Search Catalog (/)"
            >
              <div className="flex items-center gap-3">
                <Search className="w-4 h-4 text-[#D9C7A2] group-hover:text-[#193D32] transition" />
                <span className="font-medium text-[#292C27]/80">Search titles, author, ISBN, or topic...</span>
              </div>
              <kbd className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border text-[#8C7A5E] shadow-2xs" style={{ backgroundColor: '#EFECE2', borderColor: '#D9C7A2' }}>
                /
              </kbd>
            </button>
          </div>

          {/* Right Section: User Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">

            {currentUser ? (
              <>
                {/* Notification Bell */}
                <button
                  onClick={() => setIsNotifOpen(true)}
                  className="relative p-2.5 rounded-full text-ink-600 hover:text-forest-800 hover:bg-white/80 border border-sand-300/70 transition shadow-xs hover:shadow-sm"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-gradient-to-tr from-forest-700 to-forest-600 text-white text-[10px] font-mono font-bold rounded-full flex items-center justify-center shadow-md shadow-forest-900/30 ring-2 ring-[#F7F5EF] animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Logged In User Profile Pill */}
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-full border border-sand-300/70 bg-white/90 hover:bg-white shadow-xs hover:shadow-sm transition text-left group cursor-pointer"
                  >
                    {/* Role-tinted Avatar ring */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs uppercase text-white shadow-sm ${
                      currentUser.role === 'ADMIN'
                        ? 'bg-gradient-to-tr from-purple-800 to-indigo-900 ring-2 ring-purple-400/30'
                        : currentUser.role === 'LIBRARIAN'
                        ? 'bg-gradient-to-tr from-forest-800 to-forest-950 ring-2 ring-sand-400/40'
                        : 'bg-gradient-to-tr from-forest-700 to-forest-900 ring-2 ring-sage-400/40'
                    }`}>
                      {currentUser.name ? currentUser.name[0] : 'U'}
                    </div>

                    <div className="hidden sm:block text-left">
                      <p className="text-xs font-bold text-slate-900 leading-tight group-hover:text-library-800 transition">
                        {currentUser.name.split(' ')[0]}
                      </p>
                      <span className={`inline-block text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.2 rounded ${
                        currentUser.role === 'ADMIN'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200/60'
                          : currentUser.role === 'LIBRARIAN'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200/60'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200/60'
                      }`}>
                        {currentUser.role}
                      </span>
                    </div>

                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Profile Dropdown Popover */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2.5 w-72 bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl border border-amber-900/10 py-3 z-50 animate-slideUp">
                      
                      {/* User Identity Header */}
                      <div className="px-5 py-3 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm uppercase text-white shadow-md ${
                            currentUser.role === 'ADMIN'
                              ? 'bg-gradient-to-tr from-purple-800 to-indigo-900'
                              : currentUser.role === 'LIBRARIAN'
                              ? 'bg-gradient-to-tr from-amber-700 to-stone-900'
                              : 'bg-gradient-to-tr from-library-800 to-slate-900'
                          }`}>
                            {currentUser.name ? currentUser.name[0] : 'U'}
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-xs font-bold text-slate-900 truncate">{currentUser.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono truncate">{currentUser.email}</p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            currentUser.role === 'ADMIN'
                              ? 'bg-purple-100 text-purple-900'
                              : currentUser.role === 'LIBRARIAN'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}>
                            {currentUser.role}
                          </span>
                          {currentUser.department && (
                            <span className="text-[10px] text-slate-400 truncate font-medium">
                              • {currentUser.department}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quick Navigation Items */}
                      <div className="py-2 px-2 space-y-0.5">
                        <Link
                          to="/reservations"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-[#EFECE2] flex items-center gap-2.5 transition"
                        >
                          <Bookmark className="w-4 h-4 text-[#8C6F2D]" />
                          My Reservations & Queue
                        </Link>

                        {(currentUser.role === 'LIBRARIAN' || currentUser.role === 'ADMIN') && (
                          <Link
                            to="/staff/desk"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-[#EFECE2] flex items-center gap-2.5 transition"
                          >
                            <UserCheck className="w-4 h-4 text-[#193D32]" />
                            Circulation Desk Terminal
                          </Link>
                        )}

                        {currentUser.role === 'ADMIN' && (
                          <Link
                            to="/admin"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 hover:bg-[#EFECE2] flex items-center gap-2.5 transition"
                          >
                            <Shield className="w-4 h-4 text-[#8C6F2D]" />
                            Governance Console
                          </Link>
                        )}
                      </div>

                      {/* Sign Out */}
                      <div className="pt-2 px-2 border-t border-[#D9C7A2]/40">
                        <button
                          onClick={handleLogout}
                          className="w-full px-3 py-2 rounded-xl text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition font-bold"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>

                    </div>
                  )}
                </div>
              </>
            ) : (
              /* When Logged Out: Luxury Sign In & Register */
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 hover:bg-[#FAF8F5] group"
                  style={{
                    color: '#292C27',
                    backgroundColor: 'rgba(255, 255, 255, 0.75)',
                    border: '1px solid rgba(217, 199, 162, 0.7)',
                    boxShadow: '0 2px 6px rgba(41, 44, 39, 0.04)'
                  }}
                >
                  <User className="w-3.5 h-3.5 text-[#193D32] group-hover:scale-110 transition-transform" />
                  <span className="tracking-wide">Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold transition-all hover:scale-[1.02] flex items-center gap-2 group shadow-md"
                  style={{
                    background: 'linear-gradient(145deg, #1D4539 0%, #102720 100%)',
                    color: '#FAF8F5',
                    border: '1px solid rgba(217, 199, 162, 0.55)',
                    boxShadow: '0 4px 14px rgba(18, 43, 35, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.15)'
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D9C7A2] group-hover:rotate-12 transition-transform" />
                  <span className="tracking-wide">Register</span>
                </Link>
              </div>
            )}

          </div>

        </div>
      </header>

      {/* Notification Modal */}
      {currentUser && (
        <NotificationModal 
          isOpen={isNotifOpen} 
          onClose={() => setIsNotifOpen(false)} 
        />
      )}
    </>
  );
}
