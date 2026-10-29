import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('booknest_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('booknest_token') || null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Configure axios authorization header
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Verify session on mount
  useEffect(() => {
    const verifySession = async () => {
      if (token) {
        try {
          const res = await axios.get('/api/auth/me');
          if (res.data?.user) {
            setCurrentUser(res.data.user);
            localStorage.setItem('booknest_user', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.warn('Session expired or invalid, logging out.');
          logout();
        }
      }
      setLoading(false);
    };

    verifySession();
  }, [token]);

  // Poll notifications when user is logged in
  useEffect(() => {
    if (currentUser?.id) {
      fetchNotifications(currentUser.id);
      const interval = setInterval(() => {
        fetchNotifications(currentUser.id);
      }, 10000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [currentUser]);

  const fetchNotifications = async (userId) => {
    try {
      const res = await axios.get(`/api/auth/notifications/${userId}`);
      if (res.data?.notifications) {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.notifications.filter(n => !n.read).length);
      }
    } catch (err) {
      // silent
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await axios.patch(`/api/auth/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      // silent
    }
  };

  const login = async (email, password) => {
    const res = await axios.post('/api/auth/login', { email, password });
    if (res.data?.success && res.data?.token) {
      setToken(res.data.token);
      setCurrentUser(res.data.user);
      localStorage.setItem('booknest_token', res.data.token);
      localStorage.setItem('booknest_user', JSON.stringify(res.data.user));
      return res.data;
    }
    throw new Error(res.data?.message || 'Login failed');
  };

  const register = async (formData) => {
    const res = await axios.post('/api/auth/register', formData);
    if (res.data?.success && res.data?.token) {
      setToken(res.data.token);
      setCurrentUser(res.data.user);
      localStorage.setItem('booknest_token', res.data.token);
      localStorage.setItem('booknest_user', JSON.stringify(res.data.user));
      return res.data;
    }
    throw new Error(res.data?.message || 'Registration failed');
  };

  const logout = () => {
    setToken(null);
    setCurrentUser(null);
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem('booknest_token');
    localStorage.removeItem('booknest_user');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      token,
      login,
      register,
      logout,
      notifications,
      unreadCount,
      markNotificationRead,
      refreshNotifications: () => currentUser && fetchNotifications(currentUser.id),
      loading
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
