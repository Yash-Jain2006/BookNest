import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import CatalogPage from './pages/CatalogPage';
import BookDetailPage from './pages/BookDetailPage';
import StudentReservationsPage from './pages/StudentReservationsPage';
import CirculationDeskPage from './pages/CirculationDeskPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { BookOpen } from 'lucide-react';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#292C27]">
            <Navbar />
            
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<CatalogPage />} />
                <Route path="/books/:id" element={<BookDetailPage />} />
                <Route path="/reservations" element={<StudentReservationsPage />} />
                <Route path="/staff/desk" element={<CirculationDeskPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Routes>
            </main>

            {/* Mobile Bottom Navigation Bar (Thumb-friendly for mobile devices) */}
            <MobileBottomNav />

            {/* Institutional Footer */}
            <footer 
              className="backdrop-blur-md border-t mt-16 py-8"
              style={{ backgroundColor: 'rgba(250, 248, 245, 0.9)', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs" style={{ color: '#6B7265' }}>
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#193D32]" />
                  <span className="font-serif-title font-bold text-[#193D32] tracking-wide">BOOKNEST</span>
                  <span className="hidden sm:inline" style={{ color: '#D9C7A2' }}>•</span>
                  <span>Institutional Library Discovery & Real-Time Circulation</span>
                </div>
                <div style={{ color: '#8C7A5E' }}>
                  <span>© {new Date().getFullYear()} BookNest Academic. All rights reserved.</span>
                </div>
              </div>
            </footer>
          </div>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}
