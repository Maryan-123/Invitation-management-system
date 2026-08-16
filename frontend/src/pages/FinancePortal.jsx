import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { financeService } from '../services/api';
import { 
  Search, ShieldAlert, LogOut, CheckCircle, AlertCircle, RefreshCw, Landmark, CalendarDays, MapPin, Users
} from 'lucide-react';
import PortalLayout from '../components/PortalLayout';
import { normalizeRole } from '../utils/roleUtils';
import { getDisplayError } from '../utils/errorUtils';

const FinancePortal = () => {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [graduates, setGraduates] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingGraduates, setLoadingGraduates] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // studentId of currently clearing student
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const navigate = useNavigate();

  // 1. Authentication Check
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!storedUser || !token) {
      navigate('/login');
      return;
    }
    try {
      const parsedUser = JSON.parse(storedUser);
      const role = normalizeRole(parsedUser.role);
      if (role !== 'Finance Staff' && role !== 'Admin') {
        navigate('/login');
        return;
      }
      setUser({ ...parsedUser, role });
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    }
  }, [navigate]);

  // 2. Load Active Events
  const loadEvents = async () => {
    try {
      setLoadingEvents(true);
      setErrorMsg('');
      const data = await financeService.getEvents();
      setEvents(data || []);
      if (data && data.length > 0) {
        setSelectedEventId(data[0].id);
      }
    } catch (err) {
      setErrorMsg(getDisplayError(err, 'Could not load active events from the backend.'));
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    if (user) loadEvents();
  }, [user]);

  // 3. Load Graduates with Finance Issues
  const loadGraduates = async (eventId) => {
    if (!eventId) return;
    try {
      setLoadingGraduates(true);
      setErrorMsg('');
      const data = await financeService.getGraduates(eventId);
      setGraduates((data || []).filter(g => g.has_finance_issue === true || g.has_finance_issue === 'true'));
    } catch (err) {
      setErrorMsg(getDisplayError(err, 'Failed to load graduates list from the backend.'));
    } finally {
      setLoadingGraduates(false);
    }
  };

  useEffect(() => {
    if (selectedEventId) {
      loadGraduates(selectedEventId);
    } else {
      setGraduates([]);
    }
  }, [selectedEventId]);

  // 4. Handle Clear Action
  const handleClearIssue = async (studentId) => {
    if (!selectedEventId || !studentId) return;
    
    setActionLoading(studentId);
    setErrorMsg('');
    setSuccessMsg('');
    
    try {
      const res = await financeService.clearFinanceIssue(selectedEventId, studentId);
      
      let successDetail = `Finance issue cleared for student ${studentId}.`;
      if (res.eligibilityChanged) {
        successDetail += ` Student is now marked eligible!`;
        if (res.invitationsDispatched > 0) {
          successDetail += ` ${res.invitationsDispatched} invitation(s) generated and sent to email.`;
        }
      } else {
        successDetail += ` Remaining issues (e.g. Exam issues) still exist.`;
      }
      
      setSuccessMsg(successDetail);
      
      // Remove from list
      setGraduates(prev => prev.filter(g => g.student_id !== studentId));
      
      // Auto-clear success message after 7 seconds
      setTimeout(() => setSuccessMsg(''), 7000);
    } catch (err) {
      setErrorMsg(getDisplayError(err, 'Clearance operation failed.'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // 5. Filter List
  const filteredGraduates = graduates.filter(g => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      g.full_name?.toLowerCase().includes(q) ||
      g.student_id?.toLowerCase().includes(q) ||
      g.email?.toLowerCase().includes(q)
    );
  });

  const selectedEvent = events.find(e => e.id === selectedEventId);

  return (
    <PortalLayout>
      <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="px-4 sm:px-6 min-h-16 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/logo.png" alt="University Logo" className="h-12 w-12 object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="text-lg font-black text-zinc-950 dark:text-white">Finance Clearance</h1>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Finance issue records only</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block text-right">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">{user?.username}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">{user?.role}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="h-9 px-3 rounded-md border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-2"
              title="Logout"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 sm:px-6 py-4 space-y-4">
        {(successMsg || errorMsg) && (
          <div className={`rounded-md border px-4 py-3 text-sm flex items-start gap-2 ${
            successMsg
              ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/60 dark:bg-green-950/30 dark:text-green-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300'
          }`}>
            {successMsg ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            <span>{successMsg || errorMsg}</span>
          </div>
        )}

        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-200 bg-zinc-950 px-4 py-4 text-white dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-emerald-300">Finance Portal</p>
                <h2 className="mt-1 text-xl font-black">Graduates with finance issues</h2>
              </div>
              <div className="rounded-md bg-white/10 px-3 py-2 text-sm font-bold">
                {filteredGraduates.length} pending
              </div>
            </div>
          </div>
          <div className="grid gap-3 p-4 lg:grid-cols-[minmax(240px,360px)_1fr_auto] lg:items-end">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-300">Event</label>
              {loadingEvents ? (
                <div className="h-10 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-500 flex items-center gap-2 dark:border-zinc-700 dark:bg-zinc-800">
                  <RefreshCw size={14} className="animate-spin text-primary" />
                  Loading events
                </div>
              ) : events.length === 0 ? (
                <div className="h-10 rounded-md border border-amber-200 bg-amber-50 px-3 text-sm text-amber-800 flex items-center gap-2 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                  <AlertCircle size={14} />
                  No active events
                </div>
              ) : (
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-900 outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                >
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>{e.event_name}</option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-600 dark:text-zinc-300">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={15} />
                <input
                  type="text"
                  placeholder="Name, student ID, or email"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-md border border-zinc-300 bg-white pl-9 pr-3 text-sm text-zinc-900 outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950">
              <span className="font-semibold text-zinc-900 dark:text-white">{filteredGraduates.length}</span>
              <span className="ml-1 text-zinc-500 dark:text-zinc-400">finance holds</span>
            </div>
          </div>

          {selectedEvent && (
            <div className="border-t border-zinc-200 px-4 py-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400 grid gap-2 sm:grid-cols-3">
              <span className="flex items-center gap-2"><CalendarDays size={14} className="text-emerald-600" /> {new Date(selectedEvent.event_date).toLocaleString()}</span>
              <span className="flex items-center gap-2"><MapPin size={14} className="text-emerald-600" /> {selectedEvent.location}</span>
              <span className="flex items-center gap-2"><Users size={14} className="text-emerald-600" /> Capacity: {selectedEvent.max_capacity || 'N/A'}</span>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden">
          <div className="grid grid-cols-[1.2fr_0.9fr_0.8fr_0.8fr_auto] gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <span>Graduate</span>
            <span>Email</span>
            <span>Phone</span>
            <span>Status</span>
            <span className="text-right">Action</span>
          </div>

          {loadingGraduates ? (
            <div className="px-4 py-8 text-sm text-zinc-500 flex items-center gap-2">
              <RefreshCw size={16} className="animate-spin text-primary" />
              Loading graduates with finance holds
            </div>
          ) : filteredGraduates.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <ShieldAlert size={28} className="mx-auto text-zinc-300 dark:text-zinc-600" />
              <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-white">No finance holds found</p>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Everyone in this event is clear for finance.</p>
            </div>
          ) : (
            filteredGraduates.map((grad) => {
              const isClearing = actionLoading === grad.student_id;

              return (
                <div
                  key={grad.student_id}
                  className="grid grid-cols-1 gap-2 border-b border-zinc-100 px-4 py-3 text-sm last:border-b-0 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-950 md:grid-cols-[1.2fr_0.9fr_0.8fr_0.8fr_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-950 dark:text-white truncate">{grad.full_name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">ID: {grad.student_id}</p>
                  </div>
                  <span className="text-zinc-600 dark:text-zinc-300 truncate">{grad.email || 'N/A'}</span>
                  <span className="text-zinc-600 dark:text-zinc-300">{grad.phone || 'N/A'}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300">
                      <Landmark size={12} /> {grad.clearance_label || 'Finance issue'}
                    </span>
                  </span>
                  <button
                    onClick={() => handleClearIssue(grad.student_id)}
                    disabled={isClearing || !!actionLoading}
                    className="h-9 justify-self-start md:justify-self-end rounded-md bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 flex items-center gap-2"
                  >
                    {isClearing ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                    {isClearing ? 'Clearing' : 'Clear'}
                  </button>
                </div>
              );
            })
          )}
        </section>
      </main>
    </PortalLayout>
  );
};

export default FinancePortal;
