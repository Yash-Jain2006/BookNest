import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  ScanBarcode, 
  CheckCircle2, 
  RotateCcw, 
  Search, 
  Clock, 
  MapPin, 
  User, 
  AlertCircle, 
  Printer, 
  FileText, 
  X, 
  BookOpen, 
  Layers, 
  ShieldAlert, 
  Wrench, 
  PlusCircle, 
  Calendar, 
  ArrowRight, 
  Filter,
  Check,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function CirculationDeskPage() {
  const { currentUser, refreshNotifications } = useAuth();
  const { success, error, info } = useToast();

  // Active view tab: 'loans' | 'inventory' | 'holds'
  const [activeTab, setActiveTab] = useState('loans');

  // Overview stats
  const [stats, setStats] = useState({
    totalCopies: 0,
    issuedCopies: 0,
    availableCopies: 0,
    onHoldCopies: 0,
    maintenanceCopies: 0,
    pendingHolds: 0
  });

  // Data collections
  const [loans, setLoans] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [activeHolds, setActiveHolds] = useState([]);
  const [students, setStudents] = useState([]);

  // Loading states
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [deskActionLoading, setDeskActionLoading] = useState(false);

  // Scanner Terminal state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Search & Filter state for lists
  const [loanSearch, setLoanSearch] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState('ALL'); // 'ALL' | 'AVAILABLE' | 'ISSUED' | 'ON_HOLD' | 'MAINTENANCE' | 'LOST'

  // Direct Issue Modal state
  const [showDirectIssueModal, setShowDirectIssueModal] = useState(false);
  const [selectedCopyForIssue, setSelectedCopyForIssue] = useState(null);
  const [directIssueStudentId, setDirectIssueStudentId] = useState('');
  const [directIssueLoanDays, setDirectIssueLoanDays] = useState(14);
  const [selectedStudentForIssue, setSelectedStudentForIssue] = useState(null);
  const [studentEnrollmentQuery, setStudentEnrollmentQuery] = useState('');
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [studentSearchResults, setStudentSearchResults] = useState([]);
  const [studentSearchFocused, setStudentSearchFocused] = useState(false);

  // Printable Receipt Modal state
  const [receiptModal, setReceiptModal] = useState(null);

  useEffect(() => {
    fetchAllDeskData();
  }, []);

  const openDirectIssue = (copy = null) => {
    setSelectedCopyForIssue(copy || availableCopies[0] || null);
    setSelectedStudentForIssue(null);
    setDirectIssueStudentId('');
    setStudentEnrollmentQuery('');
    setStudentSearchResults(students.slice(0, 6));
    setStudentSearchFocused(false);
    setShowDirectIssueModal(true);
  };

  const closeDirectIssue = () => {
    setShowDirectIssueModal(false);
    setSelectedCopyForIssue(null);
    setSelectedStudentForIssue(null);
    setDirectIssueStudentId('');
    setStudentEnrollmentQuery('');
    setStudentSearchFocused(false);
  };

  const handleSelectStudent = (student) => {
    setSelectedStudentForIssue(student);
    setDirectIssueStudentId(student.id);
    setStudentEnrollmentQuery(student.student_id || student.name);
    setStudentSearchFocused(false);
  };

  const handleClearSelectedStudent = () => {
    setSelectedStudentForIssue(null);
    setDirectIssueStudentId('');
    setStudentEnrollmentQuery('');
    setStudentSearchResults(students.slice(0, 6));
    setStudentSearchFocused(true);
  };

  // Live database query debounced for enrollment / scholar number search
  useEffect(() => {
    if (!showDirectIssueModal) return;

    const query = studentEnrollmentQuery.trim();
    if (!query) {
      setStudentSearchResults(students.slice(0, 6));
      setIsSearchingStudent(false);
      return;
    }

    setIsSearchingStudent(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get('/api/desk/students', {
          params: { query }
        });
        if (res.data?.success) {
          const list = res.data.students || [];
          setStudentSearchResults(list);

          // If exact match on student_id/enrollment number, auto select
          const exactMatch = list.find(s => 
            s.student_id && s.student_id.toLowerCase() === query.toLowerCase()
          );
          if (exactMatch && (!selectedStudentForIssue || selectedStudentForIssue.id !== exactMatch.id)) {
            setSelectedStudentForIssue(exactMatch);
            setDirectIssueStudentId(exactMatch.id);
          }
        }
      } catch (err) {
        console.error('Error fetching students by enrollment/scholar number:', err);
      } finally {
        setIsSearchingStudent(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [studentEnrollmentQuery, showDirectIssueModal, students]);

  const fetchAllDeskData = async () => {
    setLoadingStats(true);
    setLoadingData(true);
    try {
      const [statsRes, loansRes, invRes, holdsRes, studentsRes] = await Promise.all([
        axios.get('/api/desk/overview-stats').catch(() => ({ data: { stats: {} } })),
        axios.get('/api/desk/loans').catch(() => ({ data: { loans: [] } })),
        axios.get('/api/desk/inventory').catch(() => ({ data: { copies: [] } })),
        axios.get('/api/desk/active-holds').catch(() => ({ data: { activeHolds: [] } })),
        axios.get('/api/desk/students').catch(() => ({ data: { students: [] } }))
      ]);

      if (statsRes.data?.stats) setStats(statsRes.data.stats);
      if (loansRes.data?.loans) setLoans(loansRes.data.loans);
      if (invRes.data?.copies) setInventory(invRes.data.copies);
      if (holdsRes.data?.activeHolds) setActiveHolds(holdsRes.data.activeHolds);
      if (studentsRes.data?.students) setStudents(studentsRes.data.students);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
      setLoadingData(false);
    }
  };

  // Barcode / ID Lookup
  const handleLookup = async (e) => {
    if (e) e.preventDefault();
    if (!lookupQuery.trim()) return;

    setLookupLoading(true);
    try {
      const res = await axios.get('/api/desk/lookup', {
        params: { query: lookupQuery.trim() }
      });
      if (res.data?.result !== null) {
        setLookupResult(res.data);
      } else {
        setLookupResult(null);
        error(res.data?.message || 'No copy or reservation matched query.');
      }
    } catch (err) {
      error('Barcode query failed.');
    } finally {
      setLookupLoading(false);
    }
  };

  // Fulfill Reservation Issue
  const handleIssueHold = async (reservationId, studentName = null, bookTitle = null) => {
    setDeskActionLoading(true);
    try {
      const res = await axios.post('/api/desk/issue', { reservationId });
      if (res.data?.success) {
        success(`Issued copy (${res.data.barcode})! Return due date: ${new Date(res.data.due_date).toLocaleDateString()}.`);
        
        setReceiptModal({
          barcode: res.data.barcode,
          dueDate: res.data.due_date,
          title: bookTitle || lookupResult?.book?.title || 'Library Book',
          student: studentName || lookupResult?.student?.name || 'Enrolled Student',
          timestamp: new Date().toLocaleString()
        });

        setLookupResult(null);
        setLookupQuery('');
        fetchAllDeskData();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Failed to issue book.');
    } finally {
      setDeskActionLoading(false);
    }
  };

  // Direct Walk-In Issue
  const handleDirectIssueSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedCopyForIssue?.id || !directIssueStudentId) {
      error('Please select an available physical copy and a student borrower.');
      return;
    }

    setDeskActionLoading(true);
    try {
      const res = await axios.post('/api/desk/direct-issue', {
        copyId: selectedCopyForIssue.id,
        copyBarcode: selectedCopyForIssue.barcode,
        studentId: directIssueStudentId,
        loanDays: directIssueLoanDays
      });

      if (res.data?.success) {
        success(`Issued ${selectedCopyForIssue.barcode} directly to ${res.data.student_name}!`);

        setReceiptModal({
          barcode: res.data.barcode,
          dueDate: res.data.due_date,
          title: res.data.book_title,
          student: res.data.student_name,
          timestamp: new Date().toLocaleString()
        });

        closeDirectIssue();
        fetchAllDeskData();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Direct issue failed.');
    } finally {
      setDeskActionLoading(false);
    }
  };

  // Process Return / Check-in
  const handleProcessReturn = async (barcode) => {
    setDeskActionLoading(true);
    try {
      const res = await axios.post('/api/desk/return', { barcode });
      if (res.data?.success) {
        const result = res.data.result;
        if (result.status === 'OFFERED_TO_WAITLIST') {
          success(`Returned! Copy (${barcode}) is now reserved for the next waitlisted student.`);
        } else {
          success(`Returned! Copy (${barcode}) is now marked AVAILABLE on shelves.`);
        }
        setLookupResult(null);
        setLookupQuery('');
        fetchAllDeskData();
        refreshNotifications();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Failed to return book.');
    } finally {
      setDeskActionLoading(false);
    }
  };

  // Manage Copy Status (AVAILABLE, MAINTENANCE, LOST)
  const handleUpdateCopyStatus = async (copyId, newStatus) => {
    setDeskActionLoading(true);
    try {
      const res = await axios.patch('/api/desk/copy-status', {
        copyId,
        status: newStatus
      });
      if (res.data?.success) {
        success(`Copy status updated to ${newStatus}.`);
        fetchAllDeskData();
      }
    } catch (err) {
      error(err.response?.data?.message || err.message || 'Failed to update copy status.');
    } finally {
      setDeskActionLoading(false);
    }
  };

  // Filtered Loans
  const filteredLoans = useMemo(() => {
    if (!loanSearch.trim()) return loans;
    const q = loanSearch.toLowerCase();
    return loans.filter((l) => 
      l.book?.title?.toLowerCase().includes(q) ||
      l.book?.author?.toLowerCase().includes(q) ||
      l.barcode?.toLowerCase().includes(q) ||
      l.borrower?.name?.toLowerCase().includes(q) ||
      l.borrower?.email?.toLowerCase().includes(q) ||
      l.borrower?.student_id?.toLowerCase().includes(q)
    );
  }, [loans, loanSearch]);

  // Filtered Inventory
  const filteredInventory = useMemo(() => {
    return inventory.filter((copy) => {
      const matchesStatus = inventoryStatusFilter === 'ALL' || copy.status === inventoryStatusFilter;
      if (!matchesStatus) return false;

      if (!inventorySearch.trim()) return true;
      const q = inventorySearch.toLowerCase();
      return (
        copy.book?.title?.toLowerCase().includes(q) ||
        copy.book?.author?.toLowerCase().includes(q) ||
        copy.barcode?.toLowerCase().includes(q) ||
        copy.shelf_location?.toLowerCase().includes(q) ||
        copy.book?.isbn?.toLowerCase().includes(q)
      );
    });
  }, [inventory, inventoryStatusFilter, inventorySearch]);

  // Available copies list for the Direct Issue modal
  const availableCopies = useMemo(() => {
    return inventory.filter(c => c.status === 'AVAILABLE');
  }, [inventory]);

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-8 xl:px-12 py-8 animate-fadeIn pb-24 md:pb-12 text-[#292C27]">
      
      {/* Editorial Circulation Header */}
      <div 
        className="rounded-3xl p-6 sm:p-10 shadow-xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0e221b 0%, #193D32 55%, #132d25 100%)',
          borderColor: 'rgba(217, 199, 162, 0.4)'
        }}
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <span 
              className="text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider inline-block shadow-sm"
              style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
            >
              Circulation Command & Stacks Management
            </span>
            <span className="text-xs text-[#E5C378] font-medium hidden sm:inline">
              • Direct Student Issuance & Real-time Due Dates
            </span>
          </div>

          <h1 className="font-serif-title text-2xl sm:text-4xl font-bold mt-2.5 text-white tracking-tight">
            Librarian Circulation Desk
          </h1>
          <p className="text-xs mt-1.5 max-w-2xl font-normal leading-relaxed" style={{ color: '#E1E9DD' }}>
            Monitor which books are issued to whom with countdown return periods, manage physical inventory availability, and execute rapid walk-in checkouts directly to students.
          </p>
        </div>

        {/* Header Quick Action */}
        <div className="relative z-10 flex flex-wrap items-center gap-3">
          <button
            onClick={() => openDirectIssue(availableCopies[0] || null)}
            className="px-5 py-3 rounded-2xl text-xs font-bold shadow-lg transition flex items-center gap-2 text-[#102720] hover:scale-[1.02] active:scale-[0.98]"
            style={{ 
              backgroundColor: '#E5C378',
              border: '1px solid #D9C7A2' 
            }}
          >
            <PlusCircle className="w-4 h-4 text-[#102720]" />
            Direct Issue to Student
          </button>

          <div 
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl backdrop-blur-md border"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)', borderColor: 'rgba(217, 199, 162, 0.3)' }}
          >
            <div 
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: '#D9C7A2', color: '#102720' }}
            >
              <ScanBarcode className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-white">Barcode Terminal</p>
              <p className="text-[10px]" style={{ color: '#D9C7A2' }}>Ready</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Overview Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <div 
          className="rounded-2xl border p-4 shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7265]">Total Stacks</span>
            <Layers className="w-4 h-4 text-[#193D32]" />
          </div>
          <p className="font-serif-title text-2xl font-bold mt-2 text-[#193D32]">{stats.totalCopies}</p>
          <p className="text-[10px] text-[#6B7265] mt-0.5">Physical library volumes</p>
        </div>

        <div 
          className="rounded-2xl border p-4 shadow-sm cursor-pointer hover:border-[#193D32] transition"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
          onClick={() => setActiveTab('loans')}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#193D32]">Issued / On Loan</span>
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          </div>
          <p className="font-serif-title text-2xl font-bold mt-2 text-[#193D32]">{stats.issuedCopies}</p>
          <p className="text-[10px] text-[#6B7265] mt-0.5">Checked out to students</p>
        </div>

        <div 
          className="rounded-2xl border p-4 shadow-sm cursor-pointer hover:border-[#193D32] transition"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
          onClick={() => {
            setActiveTab('inventory');
            setInventoryStatusFilter('AVAILABLE');
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#193D32]">Ready on Shelves</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-serif-title text-2xl font-bold mt-2 text-emerald-700">{stats.availableCopies}</p>
          <p className="text-[10px] text-[#6B7265] mt-0.5">Available for checkout</p>
        </div>

        <div 
          className="rounded-2xl border p-4 shadow-sm cursor-pointer hover:border-[#193D32] transition"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
          onClick={() => setActiveTab('holds')}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#193D32]">Reserve Pickups</span>
            <Clock className="w-4 h-4 text-[#D9C7A2]" />
          </div>
          <p className="font-serif-title text-2xl font-bold mt-2 text-[#193D32]">{stats.pendingHolds}</p>
          <p className="text-[10px] text-[#6B7265] mt-0.5">Awaiting desk collection</p>
        </div>

        <div 
          className="rounded-2xl border p-4 shadow-sm cursor-pointer hover:border-[#193D32] transition"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
          onClick={() => {
            setActiveTab('inventory');
            setInventoryStatusFilter('MAINTENANCE');
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6B7265]">In Repair / Lost</span>
            <Wrench className="w-4 h-4 text-amber-700" />
          </div>
          <p className="font-serif-title text-2xl font-bold mt-2 text-amber-800">{stats.maintenanceCopies}</p>
          <p className="text-[10px] text-[#6B7265] mt-0.5">Status maintenance</p>
        </div>
      </div>

      {/* Rapid Scanner Terminal Card */}
      <div 
        className="rounded-3xl border p-6 shadow-sm mb-8"
        style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif-title font-bold text-base flex items-center gap-2 text-[#193D32]">
              <ScanBarcode className="w-5 h-5 text-[#193D32]" />
              Rapid Scanner Terminal & Instant Verification
            </h3>
            <p className="text-xs text-[#6B7265] mt-0.5">
              Scan any copy barcode (e.g. <code className="px-1.5 py-0.5 rounded font-mono font-bold bg-[#EFECE2] text-[#193D32]">BC-CC-03</code>) or digital reservation pass for instant fulfillment or check-in.
            </p>
          </div>

          <form onSubmit={handleLookup} className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7265]" />
              <input
                type="text"
                placeholder="Scan / type barcode or pass ID..."
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 rounded-xl text-xs font-mono focus:outline-none transition border shadow-inner bg-white border-[#D9C7A2] text-[#193D32]"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading}
              className="py-2 px-4 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
            >
              {lookupLoading ? 'Scanning...' : 'Scan / Lookup'}
            </button>
            <button
              type="button"
              onClick={() => { setLookupQuery('BC-CC-03'); }}
              className="py-2 px-3 rounded-xl text-xs font-bold transition border bg-[#EFECE2] text-[#193D32] border-[#D9C7A2] hover:bg-white"
              title="Demo Barcode"
            >
              Demo
            </button>
          </form>
        </div>

        {/* Lookup Result Modal / Card */}
        {lookupResult && (
          <div 
            className="mt-5 p-4 rounded-2xl border animate-slideUp shadow-sm bg-white border-[#D9C7A2] flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span 
                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm bg-[#D9C7A2] text-[#102720]"
                >
                  {lookupResult.type} MATCH
                </span>
                <span className="font-mono text-xs font-bold text-[#193D32]">{lookupResult.copy?.barcode}</span>
              </div>
              <h4 className="font-serif-title font-bold text-base mt-1 text-[#193D32]">
                {lookupResult.book?.title}
              </h4>
              <p className="text-xs text-[#6B7265]">
                Shelf: <strong className="text-[#193D32]">{lookupResult.copy?.shelf_location}</strong> • 
                Status: <strong className="text-[#193D32] uppercase">{lookupResult.copy?.status}</strong>
                {lookupResult.holder && (
                  <span> • Reserved by: <strong className="text-[#193D32]">{lookupResult.holder.name}</strong></span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {lookupResult.reservation && lookupResult.reservation.status === 'PENDING_PICKUP' && (
                <button
                  onClick={() => handleIssueHold(lookupResult.reservation.id, lookupResult.student?.name, lookupResult.book?.title)}
                  disabled={deskActionLoading}
                  className="py-2 px-4 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
                  style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
                >
                  <CheckCircle2 className="w-4 h-4 text-[#D9C7A2]" />
                  Fulfill Reservation & Issue Book
                </button>
              )}

              {lookupResult.copy && lookupResult.copy.status === 'ISSUED' && (
                <button
                  onClick={() => handleProcessReturn(lookupResult.copy.barcode)}
                  disabled={deskActionLoading}
                  className="py-2 px-4 rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5 border bg-[#EFECE2] text-[#193D32] border-[#D9C7A2] hover:bg-white"
                >
                  <RotateCcw className="w-4 h-4" />
                  Check In / Process Return
                </button>
              )}

              {lookupResult.copy && lookupResult.copy.status === 'AVAILABLE' && (
                <button
                  onClick={() => {
                    setSelectedCopyForIssue(lookupResult.copy);
                    setShowDirectIssueModal(true);
                  }}
                  className="py-2 px-4 rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5 bg-[#E5C378] text-[#102720] border border-[#D9C7A2]"
                >
                  <PlusCircle className="w-4 h-4" />
                  Direct Issue to Student
                </button>
              )}

              <button
                onClick={() => setLookupResult(null)}
                className="p-2 text-[#6B7265] hover:text-[#193D32]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Navigation Workspace Tabs */}
      <div className="flex items-center justify-between border-b border-[#D9C7A2]/60 pb-3 mb-6">
        <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('loans')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'loans'
                ? 'bg-[#193D32] text-white shadow-md'
                : 'bg-[#FAF8F5] text-[#193D32] hover:bg-[#EFECE2] border border-[#D9C7A2]/60'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Active Issued Loans & Return Tracker</span>
            <span 
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'loans' ? 'bg-[#E5C378] text-[#102720]' : 'bg-[#EFECE2] text-[#193D32]'
              }`}
            >
              {loans.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'inventory'
                ? 'bg-[#193D32] text-white shadow-md'
                : 'bg-[#FAF8F5] text-[#193D32] hover:bg-[#EFECE2] border border-[#D9C7A2]/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Physical Inventory & Availability Manager</span>
            <span 
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'inventory' ? 'bg-[#E5C378] text-[#102720]' : 'bg-[#EFECE2] text-[#193D32]'
              }`}
            >
              {inventory.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('holds')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'holds'
                ? 'bg-[#193D32] text-white shadow-md'
                : 'bg-[#FAF8F5] text-[#193D32] hover:bg-[#EFECE2] border border-[#D9C7A2]/60'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Reserve Shelf Pickups</span>
            <span 
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'holds' ? 'bg-[#E5C378] text-[#102720]' : 'bg-[#EFECE2] text-[#193D32]'
              }`}
            >
              {activeHolds.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: ACTIVE ISSUED LOANS & DUE DATES */}
      {activeTab === 'loans' && (
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          {/* Header & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif-title font-bold text-xl text-[#193D32]">
                Issued Books & Student Borrowers
              </h2>
              <p className="text-xs text-[#6B7265] mt-0.5">
                Inspect which book copy is issued to whom, track exact return due dates, and monitor overdue deadlines.
              </p>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7265]" />
              <input
                type="text"
                placeholder="Search by student, book, or barcode..."
                value={loanSearch}
                onChange={(e) => setLoanSearch(e.target.value)}
                className="w-full pl-10 pr-3 py-2 rounded-xl text-xs focus:outline-none transition border bg-white border-[#D9C7A2] text-[#193D32]"
              />
            </div>
          </div>

          {filteredLoans.length === 0 ? (
            <div className="text-center py-16 text-[#6B7265]">
              <BookOpen className="w-12 h-12 mx-auto stroke-1 mb-2 text-[#A5B69C]" />
              <p className="text-sm font-medium text-[#193D32]">No issued loans found</p>
              <p className="text-xs mt-1">All copies are currently restocked on shelves or no matches found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr 
                    className="border-b uppercase tracking-wider text-[11px] bg-[#EFECE2] text-[#193D32] border-[#D9C7A2]/60"
                  >
                    <th className="py-3.5 px-4 font-bold">Book Title & Barcode</th>
                    <th className="py-3.5 px-4 font-bold">Borrower (Student)</th>
                    <th className="py-3.5 px-4 font-bold">Shelf Location</th>
                    <th className="py-3.5 px-4 font-bold">Issued Date</th>
                    <th className="py-3.5 px-4 font-bold">Return Due Date & Period</th>
                    <th className="py-3.5 px-4 font-bold text-right">Desk Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9C7A2]/30">
                  {filteredLoans.map((loan) => {
                    const dueDateObj = loan.current_due_date ? new Date(loan.current_due_date) : null;
                    const issuedDateObj = loan.issued_at ? new Date(loan.issued_at) : null;
                    const isOverdue = loan.is_overdue;
                    const daysRemaining = loan.days_remaining;

                    return (
                      <tr key={loan.id} className="hover:bg-white/80 transition">
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            {loan.book?.cover_image_url && (
                              <img 
                                src={loan.book.cover_image_url} 
                                alt={loan.book.title}
                                className="w-9 h-12 object-cover rounded shadow-sm border border-[#D9C7A2]/60 shrink-0" 
                              />
                            )}
                            <div>
                              <p className="font-bold text-sm text-[#193D32] max-w-xs truncate">{loan.book?.title}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#EFECE2] text-[#193D32]">
                                  {loan.barcode}
                                </span>
                                <span className="text-[11px] text-[#6B7265]">{loan.book?.author}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-[#193D32] text-white flex items-center justify-center font-bold text-[10px]">
                              {loan.borrower?.name?.charAt(0) || 'S'}
                            </div>
                            <div>
                              <p className="font-bold text-[#193D32]">{loan.borrower?.name}</p>
                              <p className="text-[10px] text-[#6B7265]">
                                {loan.borrower?.student_id} • {loan.borrower?.email}
                              </p>
                              <span className="text-[9px] font-medium text-[#193D32] bg-[#EFECE2] px-1.5 py-0.2 rounded inline-block mt-0.5">
                                {loan.borrower?.department}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 font-medium text-[#6B7265]">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#193D32]" />
                            <span>{loan.shelf_location}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-[#6B7265]">
                          {issuedDateObj ? issuedDateObj.toLocaleDateString() : 'Active'}
                        </td>

                        <td className="py-4 px-4">
                          <div>
                            <p className="font-bold text-sm text-[#193D32]">
                              {dueDateObj ? dueDateObj.toLocaleDateString() : 'N/A'}
                            </p>
                            <div className="mt-1">
                              {isOverdue ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                  <AlertCircle className="w-3 h-3 text-rose-700" />
                                  Overdue by {Math.abs(daysRemaining)} {Math.abs(daysRemaining) === 1 ? 'day' : 'days'}
                                </span>
                              ) : daysRemaining <= 2 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  <Clock className="w-3 h-3 text-amber-700" />
                                  Due in {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <Check className="w-3 h-3 text-emerald-700" />
                                  {daysRemaining} days remaining
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setReceiptModal({
                                  barcode: loan.barcode,
                                  dueDate: loan.current_due_date,
                                  title: loan.book?.title,
                                  student: loan.borrower?.name,
                                  timestamp: new Date().toLocaleString()
                                });
                              }}
                              className="p-1.5 rounded-lg border border-[#D9C7A2] text-[#193D32] hover:bg-white transition"
                              title="Print Slip"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleProcessReturn(loan.barcode)}
                              disabled={deskActionLoading}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm border bg-[#EFECE2] text-[#193D32] border-[#D9C7A2] hover:bg-white flex items-center gap-1.5"
                            >
                              <RotateCcw className="w-3.5 h-3.5 text-[#193D32]" />
                              Check In (Return)
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PHYSICAL INVENTORY & AVAILABILITY MANAGER */}
      {activeTab === 'inventory' && (
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          {/* Header, Filters & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif-title font-bold text-xl text-[#193D32]">
                Physical Copies & Live Availability
              </h2>
              <p className="text-xs text-[#6B7265] mt-0.5">
                Track which physical books are Available, Issued, Reserved, or under Maintenance. Update statuses instantly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7265]" />
                <input
                  type="text"
                  placeholder="Filter by title, barcode, shelf..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 rounded-xl text-xs focus:outline-none transition border bg-white border-[#D9C7A2] text-[#193D32]"
                />
              </div>

              <select
                value={inventoryStatusFilter}
                onChange={(e) => setInventoryStatusFilter(e.target.value)}
                className="py-2 px-3 rounded-xl text-xs font-bold border bg-white border-[#D9C7A2] text-[#193D32] focus:outline-none"
              >
                <option value="ALL">All Statuses ({inventory.length})</option>
                <option value="AVAILABLE">Available Now</option>
                <option value="ISSUED">Currently Issued</option>
                <option value="ON_HOLD">Reserved for Pickup</option>
                <option value="MAINTENANCE">In Maintenance</option>
                <option value="LOST">Marked Lost</option>
              </select>
            </div>
          </div>

          {filteredInventory.length === 0 ? (
            <div className="text-center py-16 text-[#6B7265]">
              <Layers className="w-12 h-12 mx-auto stroke-1 mb-2 text-[#A5B69C]" />
              <p className="text-sm font-medium text-[#193D32]">No physical copies match this filter</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr 
                    className="border-b uppercase tracking-wider text-[11px] bg-[#EFECE2] text-[#193D32] border-[#D9C7A2]/60"
                  >
                    <th className="py-3.5 px-4 font-bold">Barcode</th>
                    <th className="py-3.5 px-4 font-bold">Book Title & Edition</th>
                    <th className="py-3.5 px-4 font-bold">Shelf Location</th>
                    <th className="py-3.5 px-4 font-bold">Current Availability Status</th>
                    <th className="py-3.5 px-4 font-bold">Borrower / Due Date</th>
                    <th className="py-3.5 px-4 font-bold text-right">Manage Status & Issue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9C7A2]/30">
                  {filteredInventory.map((copy) => {
                    const isAvailable = copy.status === 'AVAILABLE';
                    const isIssued = copy.status === 'ISSUED';
                    const isOnHold = copy.status === 'ON_HOLD';
                    const isMaintenance = copy.status === 'MAINTENANCE';
                    const isLost = copy.status === 'LOST';

                    return (
                      <tr key={copy.id} className="hover:bg-white/80 transition">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-xs px-2 py-1 rounded bg-white border border-[#D9C7A2] text-[#193D32] inline-block shadow-xs">
                            {copy.barcode}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="font-bold text-sm text-[#193D32] truncate">{copy.book?.title}</p>
                          <p className="text-[11px] text-[#6B7265]">
                            {copy.book?.author} {copy.book?.edition && `• ${copy.book.edition}`}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 font-medium text-[#6B7265]">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#193D32]" />
                            <span>{copy.shelf_location}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {isAvailable && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              AVAILABLE ON SHELF
                            </span>
                          )}
                          {isIssued && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              <BookOpen className="w-3 h-3 text-amber-600" />
                              ISSUED (ON LOAN)
                            </span>
                          )}
                          {isOnHold && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                              <Clock className="w-3 h-3 text-blue-600" />
                              RESERVED
                            </span>
                          )}
                          {isMaintenance && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-stone-200 text-stone-800 border border-stone-400">
                              <Wrench className="w-3 h-3 text-stone-700" />
                              IN MAINTENANCE
                            </span>
                          )}
                          {isLost && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                              <ShieldAlert className="w-3 h-3 text-rose-600" />
                              MARKED LOST
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-[#6B7265]">
                          {isIssued ? (
                            <div>
                              <p className="font-bold text-[#193D32]">{copy.borrower?.name || 'Student Borrower'}</p>
                              <p className="text-[10px]">
                                Due: {copy.current_due_date ? new Date(copy.current_due_date).toLocaleDateString() : 'N/A'}
                              </p>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#A5B69C]">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Direct Issue button if available */}
                            {isAvailable && (
                              <button
                                onClick={() => openDirectIssue(copy)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm bg-[#E5C378] text-[#102720] border border-[#D9C7A2] hover:scale-[1.02] flex items-center gap-1"
                                title="Issue this physical copy immediately to a student"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                ⚡ Issue
                              </button>
                            )}

                            {/* Return button if currently issued */}
                            {isIssued && (
                              <button
                                onClick={() => handleProcessReturn(copy.barcode)}
                                disabled={deskActionLoading}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold transition border bg-[#EFECE2] text-[#193D32] border-[#D9C7A2] hover:bg-white flex items-center gap-1"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Return
                              </button>
                            )}

                            {/* Status Change Selector */}
                            <select
                              value={copy.status}
                              onChange={(e) => handleUpdateCopyStatus(copy.id, e.target.value)}
                              disabled={deskActionLoading}
                              className="py-1 px-2 rounded-lg text-[11px] font-semibold border bg-white border-[#D9C7A2] text-[#193D32] focus:outline-none cursor-pointer"
                              title="Update copy availability status"
                            >
                              <option value="AVAILABLE">Available</option>
                              <option value="MAINTENANCE">Maintenance</option>
                              <option value="LOST">Lost</option>
                              <option value="ON_HOLD" disabled>Reserved (via reservation only)</option>
                              <option value="ISSUED" disabled>Issued (Use Issue)</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RESERVE SHELF PICKUP ROSTER */}
      {activeTab === 'holds' && (
        <div 
          className="rounded-3xl border p-6 sm:p-8 shadow-sm"
          style={{ backgroundColor: '#FAF8F5', borderColor: 'rgba(217, 199, 162, 0.7)' }}
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-serif-title font-bold text-xl text-[#193D32]">
                Reserve Shelf Reservation Roster
              </h2>
              <p className="text-xs text-[#6B7265] mt-0.5">
                Physical copies reserved for online reservations awaiting student arrival before the 48-hour deadline.
              </p>
            </div>
            <span 
              className="text-xs font-bold px-3 py-1 rounded-full shadow-sm bg-[#D9C7A2] text-[#102720]"
            >
              {activeHolds.length} Staged on Desk
            </span>
          </div>

          {activeHolds.length === 0 ? (
            <div className="text-center py-16 text-[#6B7265]">
              <CheckCircle2 className="w-12 h-12 mx-auto stroke-1 mb-2 text-[#A5B69C]" />
              <p className="text-sm font-medium text-[#193D32]">All student reservations fulfilled</p>
              <p className="text-xs mt-1">No pending pickup reservations currently staged on reserve shelves.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr 
                    className="border-b uppercase tracking-wider text-[11px] bg-[#EFECE2] text-[#193D32] border-[#D9C7A2]/60"
                  >
                    <th className="py-3 px-4 font-bold">Student</th>
                    <th className="py-3 px-4 font-bold">Book Title</th>
                    <th className="py-3 px-4 font-bold">Barcode</th>
                    <th className="py-3 px-4 font-bold">Shelf Staging</th>
                    <th className="py-3 px-4 font-bold">Pickup Deadline</th>
                    <th className="py-3 px-4 font-bold text-right">Desk Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9C7A2]/30">
                  {activeHolds.map((h) => (
                    <tr key={h.id} className="hover:bg-white/80 transition">
                      <td className="py-3.5 px-4 font-medium text-[#193D32]">
                        <p className="font-bold">{h.student_name}</p>
                        <p className="text-[10px] text-[#6B7265]">{h.student_email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#193D32] max-w-[200px] truncate">
                        {h.book_title}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#193D32]">
                        {h.barcode}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#6B7265]">
                        {h.shelf_location}
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7265]">
                        {new Date(h.pickup_deadline).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleIssueHold(h.id, h.student_name, h.book_title)}
                          disabled={deskActionLoading}
                          className="px-4 py-1.5 text-white rounded-xl text-xs font-bold shadow-sm transition hover:opacity-95"
                          style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
                        >
                          Fulfill & Issue
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DIRECT WALK-IN ISSUE MODAL */}
      {showDirectIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div 
            className="w-full max-w-lg rounded-3xl shadow-2xl border p-6 sm:p-8 overflow-hidden bg-[#FAF8F5] border-[#D9C7A2]"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#D9C7A2]/40">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#193D32] text-[#E5C378] flex items-center justify-center shadow-sm">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-serif-title font-bold text-lg text-[#193D32]">
                    Direct Student Issuance
                  </h4>
                  <p className="text-xs text-[#6B7265]">Walk-in book checkout without requiring an online reservation</p>
                </div>
              </div>
              <button 
                onClick={closeDirectIssue}
                className="p-1 text-[#6B7265] hover:text-[#193D32] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDirectIssueSubmit} className="py-5 space-y-4 text-xs">
              
              {/* Step 1: Select Book Copy */}
              <div>
                <label className="block font-bold text-xs text-[#193D32] mb-1.5">
                  1. Select Available Physical Book Copy
                </label>
                <select
                  value={selectedCopyForIssue?.id || ''}
                  onChange={(e) => {
                    const copy = inventory.find(c => c.id === e.target.value);
                    setSelectedCopyForIssue(copy || null);
                  }}
                  className="w-full p-3 rounded-xl border bg-white border-[#D9C7A2] text-[#193D32] font-medium focus:outline-none"
                  required
                >
                  <option value="">-- Choose from available shelf copies --</option>
                  {availableCopies.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.barcode}] {c.book?.title} — {c.shelf_location}
                    </option>
                  ))}
                </select>

                {selectedCopyForIssue && (
                  <div className="mt-2.5 p-3 rounded-xl bg-white border border-[#D9C7A2]/60 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#193D32]">{selectedCopyForIssue.book?.title}</p>
                      <p className="text-[11px] text-[#6B7265]">
                        Barcode: <span className="font-mono font-bold text-[#193D32]">{selectedCopyForIssue.barcode}</span> • 
                        Location: <span className="font-medium text-[#193D32]">{selectedCopyForIssue.shelf_location}</span>
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      AVAILABLE
                    </span>
                  </div>
                )}
              </div>

              {/* Step 2: Student Borrower (Fetch from Database by Enrollment or Scholar Number) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-bold text-xs text-[#193D32]">
                    2. Enrolled Student Borrower (Enrollment / Scholar Number)
                  </label>
                  {selectedStudentForIssue && (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      Verified Borrower
                    </span>
                  )}
                </div>

                {!selectedStudentForIssue ? (
                  <div className="relative">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#8C7A5E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={studentEnrollmentQuery}
                        onChange={(e) => {
                          setStudentEnrollmentQuery(e.target.value);
                          setStudentSearchFocused(true);
                        }}
                        onFocus={() => setStudentSearchFocused(true)}
                        placeholder="Type Enrollment No. or Scholar No. (e.g. CS-2024-001, EN2024CS105)"
                        className="w-full pl-10 pr-10 py-3 rounded-xl border bg-white border-[#D9C7A2] text-[#193D32] placeholder-[#8C7A5E] font-medium text-xs focus:outline-none focus:ring-2 focus:ring-[#193D32]/20 transition"
                        autoFocus
                      />

                      {isSearchingStudent ? (
                        <div className="w-4 h-4 border-2 border-[#193D32] border-t-transparent rounded-full animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                      ) : studentEnrollmentQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setStudentEnrollmentQuery('');
                            setStudentSearchResults(students.slice(0, 6));
                          }}
                          className="p-1 text-[#8C7A5E] hover:text-[#193D32] absolute right-2.5 top-1/2 -translate-y-1/2 transition"
                          title="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>

                    {/* Results / Suggestions Dropdown */}
                    {studentSearchFocused && (
                      <div className="mt-2 rounded-2xl border border-[#D9C7A2] bg-white shadow-xl overflow-hidden max-h-56 overflow-y-auto divide-y divide-[#D9C7A2]/30 animate-fadeIn z-20 relative">
                        <div className="px-3 py-2 bg-[#FAF8F5] border-b border-[#D9C7A2]/40 flex items-center justify-between text-[11px] text-[#6B7265]">
                          <span className="font-bold">
                            {studentEnrollmentQuery.trim()
                              ? `Database Results (${studentSearchResults.length})`
                              : 'Registered Students in Campus Database'}
                          </span>
                          <span className="text-[10px]">Click student to select</span>
                        </div>

                        {studentSearchResults.length > 0 ? (
                          studentSearchResults.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectStudent(s)}
                              className="w-full px-3.5 py-2.5 text-left hover:bg-[#FAF8F5] transition flex items-center justify-between group"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-[#193D32]/10 text-[#193D32] flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-[#193D32] group-hover:text-[#E5C378] transition">
                                  <User className="w-3.5 h-3.5" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-[#193D32] text-xs">{s.name}</span>
                                    <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-[#193D32]/10 text-[#193D32]">
                                      {s.student_id}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#6B7265]">
                                    {s.department} • <span className="text-[#8C7A5E]">{s.email}</span>
                                  </p>
                                </div>
                              </div>
                              <span className="opacity-0 group-hover:opacity-100 transition text-[11px] font-bold text-[#193D32] flex items-center gap-1">
                                Select <ArrowRight className="w-3 h-3" />
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="p-4 text-center">
                            <AlertCircle className="w-6 h-6 mx-auto text-[#8C7A5E] mb-1.5" />
                            <p className="font-bold text-xs text-[#193D32]">No student borrower found</p>
                            <p className="text-[11px] text-[#6B7265] mt-0.5">
                              No student matched enrollment or scholar number "{studentEnrollmentQuery}".
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6B7265]">
                      <span>
                        ⚡ Fetches live from DB as you type enrollment or scholar number
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Verified Selected Student Borrower Card */
                  <div className="p-3.5 rounded-2xl bg-white border border-[#193D32]/30 shadow-sm flex items-center justify-between animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#193D32] text-[#E5C378] flex items-center justify-center font-bold shrink-0 shadow-sm">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#193D32]">{selectedStudentForIssue.name}</span>
                          <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-[#193D32] text-[#E5C378] shadow-xs">
                            {selectedStudentForIssue.student_id}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B7265] mt-0.5">
                          <span className="font-medium text-[#193D32]">{selectedStudentForIssue.department}</span> • {selectedStudentForIssue.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearSelectedStudent}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border border-[#D9C7A2] bg-[#FAF8F5] text-[#193D32] hover:bg-[#EFECE2] transition flex items-center gap-1 shadow-xs"
                      title="Change borrower"
                    >
                      <RotateCcw className="w-3 h-3 text-[#6B7265]" />
                      Change
                    </button>
                  </div>
                )}
              </div>

              {/* Step 3: Loan Duration */}
              <div>
                <label className="block font-bold text-xs text-[#193D32] mb-1.5">
                  3. Circulation Loan Period
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[7, 14, 21, 30].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDirectIssueLoanDays(days)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        directIssueLoanDays === days
                          ? 'bg-[#193D32] text-white border-[#193D32] shadow-sm'
                          : 'bg-white text-[#193D32] border-[#D9C7A2] hover:bg-[#EFECE2]'
                      }`}
                    >
                      {days} Days {days === 14 && '(Std)'}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#6B7265] mt-1.5">
                  Calculated return deadline: <strong className="text-[#193D32]">
                    {new Date(Date.now() + directIssueLoanDays * 24 * 60 * 60 * 1000).toLocaleDateString()}
                  </strong>
                </p>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-[#D9C7A2]/40 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeDirectIssue}
                  className="py-2.5 px-4 rounded-xl text-xs font-bold border bg-white text-[#6B7265] border-[#D9C7A2] hover:bg-[#EFECE2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deskActionLoading || !selectedCopyForIssue || !directIssueStudentId}
                  className="py-2.5 px-6 rounded-xl text-xs font-bold text-[#102720] shadow-md transition disabled:opacity-50 flex items-center gap-2 hover:scale-[1.02]"
                  style={{ backgroundColor: '#E5C378', border: '1px solid #D9C7A2' }}
                >
                  <Sparkles className="w-4 h-4" />
                  {deskActionLoading ? 'Issuing...' : 'Complete Walk-In Checkout'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Printable Checkout Slip Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div 
            className="w-full max-w-sm rounded-3xl shadow-2xl border p-6 overflow-hidden bg-[#FAF8F5] border-[#D9C7A2]"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#D9C7A2]/40">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#193D32]" />
                <h4 className="font-serif-title font-bold text-base text-[#193D32]">Institutional Checkout Receipt</h4>
              </div>
              <button 
                onClick={() => setReceiptModal(null)}
                className="p-1 text-[#6B7265] hover:text-[#193D32] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 space-y-3 text-xs">
              <div 
                className="p-4 rounded-2xl space-y-2 font-mono border bg-white border-[#D9C7A2]/60"
              >
                <p><span className="text-[#6B7265]">Item:</span> <strong className="text-[#193D32]">{receiptModal.title}</strong></p>
                <p><span className="text-[#6B7265]">Barcode:</span> <strong className="text-[#193D32]">{receiptModal.barcode}</strong></p>
                <p><span className="text-[#6B7265]">Borrower:</span> <strong className="text-[#193D32]">{receiptModal.student}</strong></p>
                <p><span className="text-[#6B7265]">Issued On:</span> <strong className="text-[#193D32]">{receiptModal.timestamp}</strong></p>
                <p><span className="text-[#6B7265]">Return Due:</span> <strong className="text-[#193D32]">{new Date(receiptModal.dueDate).toLocaleDateString()}</strong></p>
              </div>

              <p className="text-[11px] text-center text-[#6B7265]">
                Please return this physical volume to the BookNest circulation desk before the SLA return due date.
              </p>
            </div>

            <button
              onClick={() => { window.print(); }}
              className="w-full py-3 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md hover:opacity-95"
              style={{ background: 'linear-gradient(135deg, #193D32 0%, #102720 100%)', border: '1px solid #D9C7A2' }}
            >
              <Printer className="w-4 h-4 text-[#D9C7A2]" />
              Print Official Slip
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
