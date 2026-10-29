import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Lock, Mail, User, Building, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('STUDENT');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await register({
        name,
        email,
        password,
        role,
        student_id: studentId || null,
        department: department || null
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 sm:p-6 animate-fadeIn relative overflow-hidden">
      
      {/* Ambient Luxury Glows */}
      <div className="absolute top-1/4 -right-20 w-80 h-80 rounded-full bg-[#193D32]/10 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -left-20 w-80 h-80 rounded-full bg-[#D9C7A2]/20 blur-3xl pointer-events-none" />

      <div 
        className="w-full max-w-lg rounded-3xl p-8 sm:p-10 relative overflow-hidden z-10"
        style={{
          backgroundColor: '#FAF8F5',
          border: '1px solid rgba(217, 199, 162, 0.75)',
          boxShadow: '0 25px 60px -15px rgba(25, 61, 50, 0.12)'
        }}
      >
        
        {/* Top Insignia Emblem */}
        <div className="text-center mb-6">
          <div 
            className="w-14 h-14 rounded-2xl p-[1.5px] shadow-lg mx-auto mb-4 flex items-center justify-center"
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
              <svg className="w-7 h-7 drop-shadow-md" viewBox="0 0 24 24" fill="none">
                <path d="M4 19.5v-14C4 4.12 5.12 3 6.5 3H11v17.5H6.5C5.12 20.5 4 19.5 4 19.5Z" fill="#15362C" stroke="#D9C7A2" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M20 19.5v-14C20 4.12 18.88 3 17.5 3H13v17.5h4.5c1.38 0 2.5 1 2.5 1Z" fill="#15362C" stroke="#D9C7A2" strokeWidth="1.5" strokeLinejoin="round"/>
                <path d="M12 3v17.5" stroke="#FAF8F5" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="12" cy="7.5" r="1.5" fill="#D9C7A2"/>
              </svg>
            </div>
          </div>

          <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#1C241E] tracking-tight">
            Create an Account
          </h1>
          <p className="text-xs text-[#6B7265] mt-1.5 font-medium">
            Register for BookNest campus library discovery and reservations
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#292C27] mb-1.5">
              Full Name *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8C7A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="e.g. Yash Jain"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#292C27] mb-1.5">
              Institutional Email *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8C7A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="e.g. yash@booknest.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#292C27] mb-1.5">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C7A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#292C27] mb-1.5">
                Account Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-3 rounded-xl text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25 cursor-pointer"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              >
                <option value="STUDENT">Student</option>
                <option value="LIBRARIAN">Librarian / Staff</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#292C27] mb-1.5">
                Student ID / Roll No
              </label>
              <input
                type="text"
                placeholder="e.g. EN24CS301"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3 py-3 rounded-xl text-xs transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#292C27] mb-1.5">
              Department
            </label>
            <div className="relative">
              <Building className="w-4 h-4 text-[#8C7A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. Computer Science & Engineering"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm transition focus:outline-none focus:ring-2 focus:ring-[#193D32]/25"
                style={{
                  backgroundColor: '#FAF8F5',
                  color: '#292C27',
                  border: '1px solid rgba(217, 199, 162, 0.7)'
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 py-3.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 hover:scale-[1.01] disabled:opacity-50"
            style={{
              background: 'linear-gradient(145deg, #1D4539 0%, #102720 100%)',
              color: '#FAF8F5',
              border: '1px solid rgba(217, 199, 162, 0.55)',
              boxShadow: '0 4px 16px rgba(18, 43, 35, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.15)'
            }}
          >
            {loading ? 'Creating Account...' : 'Complete Registration'}
            <ArrowRight className="w-4 h-4 text-[#D9C7A2]" />
          </button>
        </form>

        <p className="text-center text-xs text-[#6B7265] mt-6 font-medium">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#193D32] hover:underline underline-offset-2">
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}
