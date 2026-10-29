import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Bookmark, UserCheck, Shield, User, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MobileBottomNav() {
  const { currentUser } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav 
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-lg border-t px-3 py-2 shadow-2xl safe-area-bottom"
      style={{ backgroundColor: 'rgba(247, 245, 239, 0.95)', borderColor: 'rgba(217, 199, 162, 0.6)' }}
    >
      <div className="flex items-center justify-around">
        {/* Browse */}
        <Link
          to="/"
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition"
          style={{ color: isActive('/') ? '#193D32' : '#6B7265', fontWeight: isActive('/') ? '700' : '500' }}
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Catalog</span>
        </Link>

        {/* My Reservations */}
        <Link
          to={currentUser ? "/reservations" : "/login"}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition"
          style={{ color: isActive('/reservations') ? '#193D32' : '#6B7265', fontWeight: isActive('/reservations') ? '700' : '500' }}
        >
          <Bookmark className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Reservations</span>
        </Link>

        {/* Staff Desk (if staff/admin) */}
        {currentUser && (currentUser.role === 'LIBRARIAN' || currentUser.role === 'ADMIN') && (
          <Link
            to="/staff/desk"
            className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition"
            style={{ color: isActive('/staff/desk') ? '#193D32' : '#6B7265', fontWeight: isActive('/staff/desk') ? '700' : '500' }}
          >
            <UserCheck className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Desk</span>
          </Link>
        )}

        {/* Admin (if admin) */}
        {currentUser && currentUser.role === 'ADMIN' && (
          <Link
            to="/admin"
            className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition"
            style={{ color: isActive('/admin') ? '#193D32' : '#6B7265', fontWeight: isActive('/admin') ? '700' : '500' }}
          >
            <Shield className="w-5 h-5" />
            <span className="text-[10px] tracking-tight">Admin</span>
          </Link>
        )}

        {/* Auth / Account */}
        <Link
          to={currentUser ? "/reservations" : "/login"}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition"
          style={{ color: (isActive('/login') || isActive('/register')) ? '#193D32' : '#6B7265', fontWeight: (isActive('/login') || isActive('/register')) ? '700' : '500' }}
        >
          {currentUser ? (
            <div 
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shadow-sm"
              style={{ backgroundColor: '#193D32', color: '#FAF8F5' }}
            >
              {currentUser.name ? currentUser.name[0] : 'U'}
            </div>
          ) : (
            <LogIn className="w-5 h-5" />
          )}
          <span className="text-[10px] tracking-tight">{currentUser ? 'Account' : 'Sign In'}</span>
        </Link>
      </div>
    </nav>
  );
}
