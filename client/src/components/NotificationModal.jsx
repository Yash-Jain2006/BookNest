import React from 'react';
import { Bell, CheckCircle2, AlertTriangle, Clock, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotificationModal({ isOpen, onClose }) {
  const { notifications, markNotificationRead } = useAuth();

  if (!isOpen) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'HOLD_READY':
        return <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: '#193D32' }} />;
      case 'WAITLIST_OFFER':
        return <Clock className="w-5 h-5 shrink-0" style={{ color: '#8C6F2D' }} />;
      case 'EXPIRY_WARNING':
        return <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: '#991B1B' }} />;
      default:
        return <Bell className="w-5 h-5 shrink-0" style={{ color: '#193D32' }} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="w-full max-w-lg rounded-3xl shadow-2xl border overflow-hidden flex flex-col max-h-[85vh]"
        style={{ backgroundColor: '#FAF8F5', borderColor: '#D9C7A2' }}
      >
        {/* Header */}
        <div 
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ backgroundColor: '#EFECE2', borderColor: 'rgba(217, 199, 162, 0.6)' }}
        >
          <div className="flex items-center gap-2.5">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center shadow-sm"
              style={{ backgroundColor: '#193D32', color: '#D9C7A2' }}
            >
              <Bell className="w-4 h-4" />
            </div>
            <h3 className="font-serif-title font-bold text-lg" style={{ color: '#193D32' }}>Institutional Alerts</h3>
            <span 
              className="text-xs font-bold px-2.5 py-0.5 rounded-full shadow-sm"
              style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
            >
              {notifications.length} alerts
            </span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl transition hover:opacity-75"
            style={{ color: '#6B7265' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {notifications.length === 0 ? (
            <div className="text-center py-12" style={{ color: '#6B7265' }}>
              <Bell className="w-10 h-10 mx-auto stroke-1 mb-2" style={{ color: '#A5B69C' }} />
              <p className="text-sm font-medium">No pending notifications.</p>
            </div>
          ) : (
            notifications.map((item) => (
              <div 
                key={item.id}
                onClick={() => !item.read && markNotificationRead(item.id)}
                className={`p-4 rounded-2xl border transition cursor-pointer flex gap-3 shadow-sm ${
                  item.read 
                    ? 'opacity-70' 
                    : 'hover:shadow-md'
                }`}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: item.read ? 'rgba(217, 199, 162, 0.4)' : '#D9C7A2'
                }}
              >
                {getIcon(item.type)}
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif-title font-bold text-sm" style={{ color: '#193D32' }}>{item.title}</h4>
                    <span className="text-[11px] shrink-0" style={{ color: '#6B7265' }}>
                      {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: '#6B7265' }}>{item.message}</p>
                </div>
                {!item.read && (
                  <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 shadow-sm" style={{ backgroundColor: '#D9C7A2' }} />
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div 
          className="px-6 py-3.5 border-t text-right"
          style={{ backgroundColor: '#EFECE2', borderColor: 'rgba(217, 199, 162, 0.5)' }}
        >
          <button
            onClick={onClose}
            className="text-xs font-bold px-4 py-2 rounded-xl transition border hover:bg-white"
            style={{ backgroundColor: '#FAF8F5', color: '#193D32', borderColor: 'rgba(217, 199, 162, 0.7)' }}
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
