import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, Settings, Activity, RefreshCw, CheckCircle2, AlertCircle, BarChart3, Sliders, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AdminPage() {
  const { currentUser } = useAuth();
  const { success, error, info } = useToast();

  const [stats, setStats] = useState(null);
  const [settings, setSettings] = useState({
    pickup_window_hours: 48,
    waitlist_claim_hours: 24,
    max_active_reservations: 3
  });
  const [saving, setSaving] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchSettings();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/admin/stats');
      if (res.data?.stats) setStats(res.data.stats);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/admin/settings');
      if (res.data?.settings) setSettings(res.data.settings);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.post('/api/admin/settings', settings);
      if (res.data?.success) {
        success('Institutional policies saved successfully in database.');
      }
    } catch (err) {
      error('Failed to update institutional policies.');
    } finally {
      setSaving(false);
    }
  };

  const handleManualSweep = async () => {
    setSweeping(true);
    try {
      const res = await axios.post('/api/admin/sweep');
      if (res.data?.success) {
        const { expiredHoldCount, expiredWaitlistCount } = res.data.result;
        success(`Sweep complete! Swept ${expiredHoldCount} expired reservations and promoted ${expiredWaitlistCount} waitlist offers.`);
        fetchStats();
      }
    } catch (err) {
      error('Failed to trigger reservation expiry sweep.');
    } finally {
      setSweeping(false);
    }
  };

  // Calculate percentages for SVG chart
  const total = stats ? Math.max(1, stats.totalCopies) : 1;
  const availPct = stats ? Math.round((stats.availableCopies / total) * 100) : 0;
  const holdPct = stats ? Math.round((stats.onHoldCopies / total) * 100) : 0;
  const issuedPct = stats ? Math.round((stats.issuedCopies / total) * 100) : 0;

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 py-8 animate-fadeIn pb-24 md:pb-12">
      
      {/* Admin Header */}
      <div 
        className="rounded-3xl p-6 sm:p-10 shadow-xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0e221b 0%, #193D32 55%, #132d25 100%)',
          borderColor: 'rgba(217, 199, 162, 0.4)'
        }}
      >
        <div className="relative z-10">
          <span 
            className="text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-block shadow-sm"
            style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
          >
            Governance & Institutional Policies
          </span>
          <h1 className="font-serif-title text-2xl sm:text-4xl font-bold mt-2.5 text-white">
            Library Administration & SLA Engine
          </h1>
          <p className="text-xs mt-1.5 max-w-xl font-normal" style={{ color: '#E1E9DD' }}>
            Configure institutional reservation policies, monitor copy utilization ratios, and trigger background SLA expiration sweeps.
          </p>
        </div>

        <div 
          className="flex items-center gap-3 px-5 py-3.5 rounded-2xl backdrop-blur-md border relative z-10"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)', borderColor: 'rgba(217, 199, 162, 0.3)' }}
        >
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
            style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
          >
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">Administrator Terminal</p>
            <p className="text-[10px]" style={{ color: '#D9C7A2' }}>Full policy & queue privileges</p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Bar Chart */}
      {stats && (
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm mb-8"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif-title font-bold text-lg flex items-center gap-2" style={{ color: '#193D32' }}>
                <BarChart3 className="w-5 h-5" style={{ color: '#193D32' }} />
                Physical Copy Allocation & Utilization
              </h3>
              <p className="text-xs" style={{ color: '#6B7265' }}>Live inventory distribution across institutional campus stacks.</p>
            </div>
            <span 
              className="text-xs font-mono font-bold px-3 py-1 rounded-full border shadow-sm"
              style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: '#D9C7A2' }}
            >
              {stats.totalCopies} Total Volumes
            </span>
          </div>

          {/* Stacked Percentage Bar */}
          <div 
            className="h-6 w-full rounded-xl overflow-hidden flex p-0.5 gap-0.5 border"
            style={{ backgroundColor: '#EFECE2', borderColor: 'rgba(217, 199, 162, 0.6)' }}
          >
            <div 
              style={{ width: `${availPct}%`, backgroundColor: '#193D32' }} 
              className="rounded-l-lg transition-all duration-500" 
              title={`Available: ${availPct}%`}
            />
            <div 
              style={{ width: `${holdPct}%`, backgroundColor: '#D9C7A2' }} 
              className="transition-all duration-500" 
              title={`Reserved: ${holdPct}%`}
            />
            <div 
              style={{ width: `${issuedPct}%`, backgroundColor: '#A5B69C' }} 
              className="rounded-r-lg transition-all duration-500" 
              title={`Checked Out: ${issuedPct}%`}
            />
          </div>

          {/* Metric Legend & Value Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t" style={{ borderColor: 'rgba(217, 199, 162, 0.4)' }}>
            <div 
              className="p-4 rounded-2xl border shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#6B7265' }}>Catalog Titles</span>
              <p className="text-2xl font-bold font-serif-title mt-0.5" style={{ color: '#193D32' }}>{stats.totalBooks}</p>
            </div>

            <div 
              className="p-4 rounded-2xl border shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#193D32' }}>Available on Shelf</span>
              <p className="text-2xl font-bold font-serif-title mt-0.5" style={{ color: '#193D32' }}>
                {stats.availableCopies} <span className="text-xs font-normal" style={{ color: '#6B7265' }}>({availPct}%)</span>
              </p>
            </div>

            <div 
              className="p-4 rounded-2xl border shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#8C6F2D' }}>Reserved</span>
              <p className="text-2xl font-bold font-serif-title mt-0.5" style={{ color: '#8C6F2D' }}>
                {stats.onHoldCopies} <span className="text-xs font-normal" style={{ color: '#6B7265' }}>({holdPct}%)</span>
              </p>
            </div>

            <div 
              className="p-4 rounded-2xl border shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#4B6B58' }}>Checked Out (Circulation)</span>
              <p className="text-2xl font-bold font-serif-title mt-0.5" style={{ color: '#4B6B58' }}>
                {stats.issuedCopies} <span className="text-xs font-normal" style={{ color: '#6B7265' }}>({issuedPct}%)</span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Two-Column Controls: Policy Sliders & Background Worker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left: Interactive Policy Form & Sliders */}
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <h3 className="font-serif-title font-bold text-lg mb-1 flex items-center gap-2" style={{ color: '#193D32' }}>
            <Sliders className="w-5 h-5" style={{ color: '#193D32' }} />
            Institutional Policy Configuration
          </h3>
          <p className="text-xs mb-6" style={{ color: '#6B7265' }}>
            Configure system timing constants and borrowing caps across all academic departments.
          </p>

          <form onSubmit={handleSaveSettings} className="space-y-6">
            
            {/* Pickup SLA Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold" style={{ color: '#193D32' }}>Pickup Reservation Window (Hours)</span>
                <span 
                  className="font-mono font-bold px-2.5 py-0.5 rounded-md border shadow-sm"
                  style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: '#D9C7A2' }}
                >
                  {settings.pickup_window_hours} hours
                </span>
              </div>
              <input
                type="range"
                min="12"
                max="96"
                step="6"
                value={settings.pickup_window_hours}
                onChange={(e) => setSettings({ ...settings, pickup_window_hours: Number(e.target.value) })}
                className="w-full cursor-pointer"
                style={{ accentColor: '#193D32' }}
              />
              <p className="text-[11px] mt-1" style={{ color: '#6B7265' }}>Standard: 48 hours for student to claim a reserved copy before expiry.</p>
            </div>

            {/* Waitlist Claim Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold" style={{ color: '#193D32' }}>Waitlist Offer Claim Window (Hours)</span>
                <span 
                  className="font-mono font-bold px-2.5 py-0.5 rounded-md border shadow-sm"
                  style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: '#D9C7A2' }}
                >
                  {settings.waitlist_claim_hours} hours
                </span>
              </div>
              <input
                type="range"
                min="6"
                max="48"
                step="6"
                value={settings.waitlist_claim_hours}
                onChange={(e) => setSettings({ ...settings, waitlist_claim_hours: Number(e.target.value) })}
                className="w-full cursor-pointer"
                style={{ accentColor: '#193D32' }}
              />
              <p className="text-[11px] mt-1" style={{ color: '#6B7265' }}>Standard: 24 hours for waitlisted student to claim an offered returned title.</p>
            </div>

            {/* Max Reservations Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold" style={{ color: '#193D32' }}>Max Active Reservations per Student</span>
                <span 
                  className="font-mono font-bold px-2.5 py-0.5 rounded-md border shadow-sm"
                  style={{ backgroundColor: '#EFECE2', color: '#193D32', borderColor: '#D9C7A2' }}
                >
                  {settings.max_active_reservations} reservations
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={settings.max_active_reservations}
                onChange={(e) => setSettings({ ...settings, max_active_reservations: Number(e.target.value) })}
                className="w-full cursor-pointer"
                style={{ accentColor: '#193D32' }}
              />
              <p className="text-[11px] mt-1" style={{ color: '#6B7265' }}>Enforces fair rotation and prevents textbook hoarding.</p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 text-white rounded-xl text-xs font-bold transition shadow-md disabled:opacity-50 hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
            >
              {saving ? 'Saving Policies...' : 'Save Institutional Policies'}
            </button>
          </form>
        </div>

        {/* Right: Manual Background Sweeper Trigger */}
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm flex flex-col justify-between"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <div>
            <h3 className="font-serif-title font-bold text-lg mb-1 flex items-center gap-2" style={{ color: '#193D32' }}>
              <Activity className="w-5 h-5" style={{ color: '#193D32' }} />
              Automated Background Scheduler
            </h3>
            <p className="text-xs mb-4" style={{ color: '#6B7265' }}>
              In-process background cron worker sweeps expired reservations every 5 minutes automatically.
            </p>

            <div 
              className="p-5 rounded-2xl border text-xs space-y-2.5 shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: 'rgba(217, 199, 162, 0.6)' }}
            >
              <p className="font-bold flex items-center gap-2" style={{ color: '#193D32' }}>
                <RefreshCw className="w-4 h-4 animate-spin" style={{ color: '#193D32' }} />
                Active Sweeper Rules:
              </p>
              <ul className="list-disc pl-5 space-y-1.5" style={{ color: '#6B7265' }}>
                <li>Sweeps reservations where <code className="px-1 py-0.5 rounded font-mono font-bold" style={{ backgroundColor: '#EFECE2', color: '#193D32' }}>pickup_deadline &lt; NOW()</code> and marks them EXPIRED.</li>
                <li>Frees physical copy or immediately cascades it to the next student in the FIFO waitlist.</li>
                <li>Expires waitlist offers where <code className="px-1 py-0.5 rounded font-mono font-bold" style={{ backgroundColor: '#EFECE2', color: '#193D32' }}>claim_deadline &lt; NOW()</code> and promotes Candidate #2.</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t" style={{ borderColor: 'rgba(217, 199, 162, 0.4)' }}>
            <p className="text-xs mb-3" style={{ color: '#6B7265' }}>
              Trigger a manual sweep immediately to test automated expiration and waitlist promotions:
            </p>
            <button
              onClick={handleManualSweep}
              disabled={sweeping}
              className="w-full py-3.5 text-white rounded-xl text-xs font-bold transition shadow-md flex items-center justify-center gap-2 hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
            >
              <RefreshCw className={`w-4 h-4 ${sweeping ? 'animate-spin' : ''}`} style={{ color: '#D9C7A2' }} />
              {sweeping ? 'Running Sweep...' : 'Trigger Immediate Expiry Sweep'}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
