import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { financeService } from '../services/api';
import { 
  Search, ShieldAlert, LogOut, CheckCircle, AlertCircle, RefreshCw, Landmark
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
      setGraduates(data || []);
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
      {/* Header Banner */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shadow-sm sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <img src="/logo.png" alt="University Logo" className="h-9 w-9 object-contain" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight uppercase">Finance Clearance Portal</h1>
              <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Graduation system</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden md:block text-right">
              <p className="text-xs font-black text-zinc-900 dark:text-white">{user?.username}</p>
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-tighter">{user?.role}</p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-secondary hover:bg-zinc-100 dark:hover:bg-zinc-700/50 transition-all border border-zinc-200/50 dark:border-zinc-700 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-wider"
              title="Logout"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl mx-auto px-6 py-8 w-full grid lg:grid-cols-[320px_1fr] gap-8">
        
        {/* Left Control Sidebar */}
        <section className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200/60 dark:border-zinc-800 shadow-sm space-y-5">
            <div>
              <h2 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-1">Ceremony Event</h2>
              <p className="text-xs text-zinc-500">Select which active graduation event to audit.</p>
            </div>

            {loadingEvents ? (
              <div className="py-4 text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
                <RefreshCw size={12} className="animate-spin text-primary" />
                <span>Loading active events...</span>
              </div>
            ) : events.length === 0 ? (
              <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>No active events currently scheduled. Please create or activate events in admin dashboard.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-xs cursor-pointer text-zinc-800 dark:text-white"
                >
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.event_name}
                    </option>
                  ))}
                </select>

                {selectedEvent && (
                  <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/40 dark:border-zinc-800/50 space-y-3 text-[11px]">
                    <div>
                      <span className="text-zinc-400 block font-semibold uppercase tracking-wider">Date & Time</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-200">
                        {new Date(selectedEvent.event_date).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block font-semibold uppercase tracking-wider">Location</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-200">{selectedEvent.location}</span>
                    </div>
                    <div>
                      <span className="text-zinc-400 block font-semibold uppercase tracking-wider">Max Capacity</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-200">{selectedEvent.max_capacity || 'N/A'} seats</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Data Grid */}
        <section className="space-y-6">
          {/* Alerts / Success / Error Toasts */}
          {successMsg && (
            <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800/60 text-green-800 dark:text-green-300 text-xs flex items-start gap-3 shadow-sm animate-in fade-in slide-in-from-top-3">
              <CheckCircle size={18} className="shrink-0 text-green-600 dark:text-green-400 mt-0.5" />
              <div>
                <p className="font-bold uppercase tracking-wider">Clearance Success</p>
                <p className="mt-1 font-semibold leading-relaxed">{successMsg}</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-secondary/10 dark:bg-secondary/20 border border-secondary/20 dark:border-secondary/30 text-secondary dark:text-secondary text-xs flex items-start gap-3 shadow-sm animate-in fade-in slide-in-from-top-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-bold uppercase tracking-wider">Operation Error</p>
                <p className="mt-1 font-semibold leading-relaxed">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Search Header */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 rounded-xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
              <input
                type="text"
                placeholder="Search graduates by name, ID, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700 text-xs font-bold outline-none focus:ring-4 focus:ring-primary/10 transition-all placeholder:text-zinc-400/50 text-zinc-900 dark:text-white"
              />
            </div>
            <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-black shrink-0">
              {filteredGraduates.length} graduates shown
            </div>
          </div>

          {/* Graduates Cards */}
          {loadingGraduates ? (
            <div className="py-24 text-center text-xs text-zinc-400 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
              <span>Fetching student financial profiles...</span>
            </div>
          ) : filteredGraduates.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 rounded-xl p-20 text-center flex flex-col items-center justify-center shadow-sm">
              <div className="w-16 h-16 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 flex items-center justify-center text-zinc-300 dark:text-zinc-600 mb-4 border border-zinc-100 dark:border-zinc-700/50">
                <ShieldAlert size={30} />
              </div>
              <p className="font-bold text-sm text-zinc-900 dark:text-white mb-1">No graduates with active finance issue.</p>
              <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
                All currently uploaded graduates for this event are cleared of financial holds or no event is selected.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredGraduates.map((grad) => {
                const hasExamHold = grad.has_exam_issue;
                const isClearing = actionLoading === grad.student_id;
                
                return (
                  <div 
                    key={grad.student_id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 hover:border-primary/30 dark:hover:border-primary/30 rounded-xl p-5 shadow-sm transition-all duration-300 flex flex-col justify-between gap-4 group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-black text-sm text-zinc-900 dark:text-white leading-tight uppercase group-hover:text-primary transition-colors">
                            {grad.full_name}
                          </h3>
                          <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 tracking-tight block mt-0.5">
                            ID: {grad.student_id}
                          </span>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-red-50 dark:bg-red-950/20 text-red-600 border border-red-200/40 dark:border-red-900/40 text-[9px] font-black uppercase tracking-wider shrink-0 flex items-center gap-1.5 animate-pulse">
                          <Landmark size={10} />
                          <span>Finance Hold</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-[10px] pt-1">
                        <div className="space-y-0.5">
                          <span className="text-zinc-400 block font-semibold">Email</span>
                          <span className="font-bold text-zinc-700 dark:text-zinc-300 truncate block max-w-[140px]">
                            {grad.email || 'N/A'}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          <span className="text-zinc-400 block font-semibold">Phone</span>
                          <span className="font-bold text-zinc-700 dark:text-zinc-300 truncate block">
                            {grad.phone || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
                      <div>
                        {hasExamHold ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/10 border border-amber-200/30 px-2 py-0.5 rounded">
                            <ShieldAlert size={10} />
                            <span>Also has Exam Hold</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-green-600 dark:text-green-500 bg-green-50 dark:bg-green-950/10 border border-green-200/30 px-2 py-0.5 rounded">
                            <CheckCircle size={10} />
                            <span>No other holds</span>
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => handleClearIssue(grad.student_id)}
                        disabled={isClearing || !!actionLoading}
                        className="px-3.5 py-2 text-[10px] font-black uppercase tracking-widest bg-primary hover:bg-primary/95 text-white rounded-lg active:scale-95 disabled:opacity-50 disabled:scale-100 disabled:pointer-events-none transition-all flex items-center gap-1.5 shadow-sm"
                      >
                        {isClearing ? (
                          <RefreshCw size={12} className="animate-spin" />
                        ) : (
                          <CheckCircle size={12} />
                        )}
                        <span>{isClearing ? 'Clearing...' : 'Clear Hold'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </PortalLayout>
  );
};

export default FinancePortal;
