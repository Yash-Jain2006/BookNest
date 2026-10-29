import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, QrCode, MapPin, XCircle, CheckCircle, AlertCircle, Bookmark, Users, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function StudentReservationsPage() {
  const { currentUser, refreshNotifications } = useAuth();
  const { success, error, info } = useToast();

  const [reservations, setReservations] = useState([]);
  const [waitlistEntries, setWaitlistEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [claimingId, setClaimingId] = useState(null);
  const [activeTab, setActiveTab] = useState('holds'); // 'holds' | 'waitlist' | 'history'

  useEffect(() => {
    if (currentUser?.id) {
      fetchStudentData();
    }
  }, [currentUser]);

  const fetchStudentData = async () => {
    setLoading(true);
    try {
      const [resResponse, waitlistResponse] = await Promise.all([
        axios.get(`/api/reservations/user/${currentUser.id}`),
        axios.get(`/api/waitlist/user/${currentUser.id}`)
      ]);

      if (resResponse.data?.reservations) {
        setReservations(resResponse.data.reservations);
      }
      if (waitlistResponse.data?.entries) {
        setWaitlistEntries(waitlistResponse.data.entries);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelReservation = async (reservationId) => {
    if (!window.confirm('Are you sure you want to cancel this reservation? It will be immediately released to the next waitlisted student.')) {
      return;
    }

    setCancellingId(reservationId);
    try {
      const res = await axios.post(`/api/reservations/${reservationId}/cancel`, {
        userId: currentUser.id
      });
      if (res.data?.success) {
        success('Reservation cancelled successfully and released.');
        fetchStudentData();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Could not cancel reservation.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleClaimOffer = async (waitlistId) => {
    setClaimingId(waitlistId);
    try {
      const res = await axios.post(`/api/waitlist/${waitlistId}/claim`, {
        userId: currentUser.id
      });
      if (res.data?.success) {
        success('Waitlist offer claimed! A 48-hour pickup pass has been generated under Active Reservations.');
        setActiveTab('holds');
        fetchStudentData();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Could not claim waitlist offer.');
    } finally {
      setClaimingId(null);
    }
  };

  const activeHolds = reservations.filter(r => r.status === 'PENDING_PICKUP');
  const pastReservations = reservations.filter(r => r.status !== 'PENDING_PICKUP');

  // Calculates time left and progress percent
  const getTimeMetrics = (deadline) => {
    const totalSLA = 48 * 60 * 60 * 1000;
    const diff = new Date(deadline) - new Date();
    if (diff <= 0) return { text: 'Expired', percent: 0, isUrgent: true };
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const percent = Math.min(100, Math.max(0, Math.round((diff / totalSLA) * 100)));
    return {
      text: `${hours}h ${mins}m left`,
      percent,
      isUrgent: hours < 12
    };
  };

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 py-8 animate-fadeIn pb-24 md:pb-12">
      
      {/* Student Profile Header & Capacity Meter */}
      <div 
        className="rounded-3xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden text-white"
        style={{
          background: 'linear-gradient(135deg, #0e221b 0%, #193D32 55%, #132d25 100%)',
          border: '1px solid rgba(217, 199, 162, 0.4)',
          boxShadow: '0 20px 40px -10px rgba(18, 43, 35, 0.35)'
        }}
      >
        {/* Ambient Glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#D9C7A2]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <span 
            className="text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-block shadow-2xs"
            style={{
              backgroundColor: 'rgba(217, 199, 162, 0.2)',
              color: '#D9C7A2',
              border: '1px solid rgba(217, 199, 162, 0.35)'
            }}
          >
            Student Dashboard
          </span>
          <h1 className="font-serif-title text-2xl sm:text-4xl font-bold text-[#FAF8F5] mt-2 tracking-tight">
            My Reservations & Queue Positions
          </h1>
          <p className="text-xs text-[#E6E1D5] mt-1 font-medium">
            Logged in as <span className="font-bold text-[#FAF8F5]">{currentUser?.name}</span> ({currentUser?.email})
          </p>
        </div>

        {/* Capacity Meter */}
        <div 
          className="rounded-2xl p-4 flex items-center gap-4 shrink-0 relative z-10 backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(14, 34, 27, 0.7)',
            border: '1px solid rgba(217, 199, 162, 0.3)'
          }}
        >
          <div>
            <p className="text-xs font-bold text-[#D9C7A2]">Active Reservation Capacity</p>
            <p className="text-xl font-bold text-[#FAF8F5] font-serif-title">
              {activeHolds.length} <span className="text-xs text-[#C7BEAA] font-normal">/ 3 Max</span>
            </p>
          </div>
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm"
            style={{
              backgroundColor: '#FAF8F5',
              color: '#193D32',
              border: '1px solid rgba(217, 199, 162, 0.6)'
            }}
          >
            {3 - activeHolds.length} left
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#D9C7A2]/50 mb-8">
        <button
          onClick={() => setActiveTab('holds')}
          className="pb-3.5 px-4 text-sm font-bold transition border-b-2 flex items-center gap-2"
          style={
            activeTab === 'holds'
              ? { borderColor: '#193D32', color: '#193D32' }
              : { borderColor: 'transparent', color: '#6B7265' }
          }
        >
          <Bookmark className="w-4 h-4" />
          Active Reservations ({activeHolds.length})
        </button>

        <button
          onClick={() => setActiveTab('waitlist')}
          className="pb-3.5 px-4 text-sm font-bold transition border-b-2 flex items-center gap-2"
          style={
            activeTab === 'waitlist'
              ? { borderColor: '#193D32', color: '#193D32' }
              : { borderColor: 'transparent', color: '#6B7265' }
          }
        >
          <Users className="w-4 h-4" />
          Waitlist Queue ({waitlistEntries.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className="pb-3.5 px-4 text-sm font-bold transition border-b-2 flex items-center gap-2"
          style={
            activeTab === 'history'
              ? { borderColor: '#193D32', color: '#193D32' }
              : { borderColor: 'transparent', color: '#6B7265' }
          }
        >
          <Clock className="w-4 h-4" />
          Past History ({pastReservations.length})
        </button>
      </div>

      {/* TAB 1: ACTIVE RESERVATIONS & APPLE WALLET STYLE DIGITAL PASS */}
      {activeTab === 'holds' && (
        <div>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="h-64 bg-white rounded-3xl border animate-pulse shadow-sm" />
              ))}
            </div>
          ) : activeHolds.length === 0 ? (
            <div 
              className="text-center py-20 rounded-3xl border border-dashed p-8"
              style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
            >
              <div 
                className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 shadow-sm"
                style={{ backgroundColor: '#EFECE2', color: '#193D32' }}
              >
                <Bookmark className="w-6 h-6 stroke-[1.5]" />
              </div>
              <h3 className="font-serif-title text-lg font-bold" style={{ color: '#193D32' }}>No Active Reservations</h3>
              <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: '#6B7265' }}>
                You do not have any titles currently waiting on the reserve shelf. Explore our catalog to place your next reservation.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {activeHolds.map((res) => {
                const metrics = getTimeMetrics(res.pickup_deadline);
                return (
                  <div 
                    key={res.id}
                    className="rounded-3xl border shadow-md overflow-hidden flex flex-col justify-between relative group hover:shadow-xl transition-all duration-300"
                    style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
                  >
                    {/* Top Wallet Header */}
                    <div 
                      className="p-6 text-white flex items-start justify-between gap-4 relative overflow-hidden"
                      style={{ background: 'linear-gradient(135deg, #0e221b 0%, #193D32 55%, #16362d 100%)' }}
                    >
                      {/* Subtle accent glow */}
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-full pointer-events-none blur-2xl" style={{ backgroundColor: 'rgba(217, 199, 162, 0.12)' }} />

                      <div className="flex gap-4 relative z-10">
                        {res.book_cover && (
                          <img 
                            src={res.book_cover} 
                            alt={res.book_title}
                            className="w-16 h-24 object-cover rounded-xl shadow-lg border shrink-0"
                            style={{ borderColor: 'rgba(217, 199, 162, 0.4)' }}
                          />
                        )}
                        <div>
                          <span 
                            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-sm"
                            style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
                          >
                            Ready for Pickup
                          </span>
                          <h3 className="font-serif-title font-bold text-white text-base mt-2 leading-snug line-clamp-2">
                            {res.book_title}
                          </h3>
                          <p className="text-xs mt-0.5" style={{ color: '#D9C7A2' }}>{res.book_author}</p>
                          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#A5B69C' }}>
                            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#D9C7A2' }} />
                            <span>{res.shelf_location}</span>
                          </div>
                        </div>
                      </div>

                      {/* Countdown Badge */}
                      <div className="text-right shrink-0 relative z-10">
                        <span 
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl shadow-sm border"
                          style={
                            metrics.isUrgent
                              ? { backgroundColor: '#DC2626', color: '#FFFFFF', borderColor: '#EF4444' }
                              : { backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.3)' }
                          }
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {metrics.text}
                        </span>
                        <p className="text-[10px] mt-1 font-medium" style={{ color: 'rgba(217, 199, 162, 0.8)' }}>SLA Deadline</p>
                      </div>
                    </div>

                    {/* Middle Card: Scannable Barcode Pass */}
                    <div className="p-6 space-y-4" style={{ backgroundColor: '#FAF8F5' }}>
                      
                      {/* Barcode Ticket Rendering */}
                      <div 
                        className="p-5 border border-dashed rounded-2xl flex flex-col items-center justify-center shadow-inner"
                        style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.8)' }}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: '#6B7265' }}>
                          Institutional Circulation Pass
                        </p>

                        {/* Simulated Scannable Barcode Lines */}
                        <div 
                          className="h-12 w-full max-w-xs flex items-center justify-center gap-1 px-4 py-1 rounded-lg border shadow-sm"
                          style={{ backgroundColor: '#FAF8F5', borderColor: '#E5DFD0' }}
                        >
                          {[2, 4, 1, 3, 2, 5, 1, 4, 2, 3, 1, 5, 2, 4, 1, 3, 2, 4, 1, 5, 2, 3].map((w, i) => (
                            <div 
                              key={i} 
                              className="h-full rounded-[1px]"
                              style={{ width: `${w * 2}px`, backgroundColor: '#193D32' }} 
                            />
                          ))}
                        </div>

                        <p className="font-mono text-xs font-bold mt-2.5 tracking-widest" style={{ color: '#193D32' }}>
                          {res.id}
                        </p>
                        <p className="text-[10px] mt-0.5" style={{ color: '#6B7265' }}>Present this pass to the librarian at the circulation desk</p>
                      </div>

                      {/* Action Cancel */}
                      <button
                        onClick={() => handleCancelReservation(res.id)}
                        disabled={cancellingId === res.id}
                        className="w-full py-2.5 border text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300"
                        style={{ borderColor: 'rgba(217, 199, 162, 0.7)', color: '#6B7265', backgroundColor: '#FFFFFF' }}
                      >
                        <XCircle className="w-4 h-4" />
                        {cancellingId === res.id ? 'Cancelling...' : 'Cancel Reservation'}
                      </button>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FIFO WAITLIST QUEUE */}
      {activeTab === 'waitlist' && (
        <div>
          {loading ? (
            <div className="h-44 rounded-3xl border animate-pulse" style={{ backgroundColor: '#FAF8F5', borderColor: '#D9C7A2' }} />
          ) : waitlistEntries.length === 0 ? (
            <div 
              className="text-center py-20 rounded-3xl border border-dashed p-8"
              style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
            >
              <div 
                className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 shadow-sm"
                style={{ backgroundColor: '#EFECE2', color: '#193D32' }}
              >
                <Users className="w-6 h-6 stroke-[1.5]" />
              </div>
              <h3 className="font-serif-title text-lg font-bold" style={{ color: '#193D32' }}>No Active Waitlists</h3>
              <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: '#6B7265' }}>
                When an institutional title is fully allocated, join the waitlist in the catalog to reserve your automated priority slot.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {waitlistEntries.map((w) => (
                <div 
                  key={w.id} 
                  className={`rounded-3xl border p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all duration-300 ${
                    w.status === 'OFFERED' 
                      ? 'ring-2 shadow-lg' 
                      : ''
                  }`}
                  style={{
                    backgroundColor: w.status === 'OFFERED' ? '#FAF8F5' : '#FAF8F5',
                    borderColor: w.status === 'OFFERED' ? '#D9C7A2' : 'rgba(217, 199, 162, 0.7)',
                    boxShadow: w.status === 'OFFERED' ? '0 10px 25px -5px rgba(25, 61, 50, 0.1)' : undefined
                  }}
                >
                  <div className="flex gap-4">
                    {w.book_cover && (
                      <img 
                        src={w.book_cover} 
                        alt={w.book_title}
                        className="w-16 h-24 object-cover rounded-xl shadow-md border shrink-0"
                        style={{ borderColor: 'rgba(217, 199, 162, 0.4)' }}
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        {w.status === 'OFFERED' ? (
                          <span 
                            className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1 shadow-sm"
                            style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Book Ready to Claim!
                          </span>
                        ) : (
                          <span 
                            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border"
                            style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: '#D9C7A2' }}
                          >
                            FIFO Queue Position #{w.position} of {w.total_waiting}
                          </span>
                        )}
                        <span className="text-[11px]" style={{ color: '#6B7265' }}>
                          Joined {new Date(w.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <h3 className="font-serif-title font-bold text-lg mt-2" style={{ color: '#193D32' }}>
                        {w.book_title}
                      </h3>
                      <p className="text-xs" style={{ color: '#6B7265' }}>{w.book_author}</p>

                      {w.status === 'OFFERED' && (
                        <p className="text-xs font-bold mt-2" style={{ color: '#193D32' }}>
                          ⚡ A physical copy has arrived at the desk. Claim within 24 hours to generate your 48-hour pickup pass!
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="w-full md:w-auto shrink-0 flex items-center gap-3">
                    {w.status === 'OFFERED' ? (
                      <button
                        onClick={() => handleClaimOffer(w.id)}
                        disabled={claimingId === w.id}
                        className="w-full md:w-auto px-6 py-3 rounded-xl text-xs font-bold shadow-md transition flex items-center justify-center gap-2 text-white hover:opacity-95"
                        style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
                      >
                        <Sparkles className="w-4 h-4" style={{ color: '#D9C7A2' }} />
                        {claimingId === w.id ? 'Claiming...' : 'Claim Pickup Pass Now'}
                      </button>
                    ) : (
                      <span className="text-xs italic font-medium" style={{ color: '#6B7265' }}>
                        Awaiting returned copy from circulation...
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PAST HISTORY */}
      {activeTab === 'history' && (
        <div 
          className="rounded-3xl border overflow-hidden shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          {pastReservations.length === 0 ? (
            <div className="text-center py-20 p-8" style={{ color: '#6B7265' }}>
              <Clock className="w-10 h-10 mx-auto stroke-1 mb-2" style={{ color: '#A5B69C' }} />
              <p>No past reservation records found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr 
                    className="border-b uppercase tracking-wider text-[11px]"
                    style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: 'rgba(217, 199, 162, 0.6)' }}
                  >
                    <th className="py-3.5 px-5 font-bold">Catalog Title</th>
                    <th className="py-3.5 px-5 font-bold">Status</th>
                    <th className="py-3.5 px-5 font-bold">Created Date</th>
                    <th className="py-3.5 px-5 font-bold">Completed Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'rgba(217, 199, 162, 0.3)' }}>
                  {pastReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-white/60 transition">
                      <td className="py-4 px-5 font-bold" style={{ color: '#193D32' }}>{r.book_title}</td>
                      <td className="py-4 px-5">
                        <span 
                          className="px-2.5 py-1 rounded-full font-bold text-[10px]"
                          style={
                            r.status === 'COMPLETED' 
                              ? { backgroundColor: '#E1E9DD', color: '#193D32' } 
                              : r.status === 'CANCELLED' 
                              ? { backgroundColor: '#EFECE2', color: '#6B7265' } 
                              : { backgroundColor: '#FEE2E2', color: '#991B1B' }
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-4 px-5" style={{ color: '#6B7265' }}>{new Date(r.created_at).toLocaleDateString()}</td>
                      <td className="py-4 px-5" style={{ color: '#6B7265' }}>
                        {r.completed_at ? new Date(r.completed_at).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
