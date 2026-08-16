import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { attendanceService } from '../services/api';

const formatDateTime = (value) => {
  if (!value) return 'Not available';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const Detail = ({ label, value }) => (
  <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-100 dark:border-zinc-800">
    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">{label}</p>
    <p className="text-sm font-black text-zinc-900 dark:text-white">{value || 'Not available'}</p>
  </div>
);

const ReportTable = ({ rows }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left">
      <thead className="bg-zinc-50 dark:bg-zinc-800/40">
        <tr>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Name</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Type</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Email</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Seat Group</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Invitation</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Attendance</th>
          <th className="px-5 py-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Scan Time</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {rows.length === 0 ? (
          <tr>
            <td colSpan="7" className="py-14 text-center text-sm text-zinc-400">
              <p className="font-semibold text-base mb-1">No attendance records found.</p>
              <p className="text-xs opacity-80">Scan a participant's QR code to record their attendance.</p>
            </td>
          </tr>
        ) : rows.map((row, index) => (
          <tr key={`${row.eventparticipant_id}-${row.invitation_id || index}`}>
            <td className="px-5 py-4 text-sm font-black text-zinc-900 dark:text-white">{row.full_name}</td>
            <td className="px-5 py-4 text-sm font-bold text-zinc-500">{row.participant_type}</td>
            <td className="px-5 py-4 text-sm font-bold text-zinc-500">{row.email || 'No email'}</td>
            <td className="px-5 py-4 text-sm font-bold text-zinc-500">{row.seat_group || 'Not assigned'}</td>
            <td className="px-5 py-4 text-sm font-black text-zinc-700 dark:text-zinc-200">{row.invitation_status || 'NO_INVITATION'}</td>
            <td className="px-5 py-4 text-sm font-black text-zinc-700 dark:text-zinc-200">{row.attendance_status}</td>
            <td className="px-5 py-4 text-sm font-bold text-zinc-500">{row.scanned_at ? formatDateTime(row.scanned_at) : '-'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const AttendancePortal = () => {
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [qrToken, setQrToken] = useState('');
  const [pendingScan, setPendingScan] = useState(null);
  const [attendanceList, setAttendanceList] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [activeList, setActiveList] = useState('attended_participants');
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingScan, setLoadingScan] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      navigate('/login');
      return;
    }
    setUser(JSON.parse(storedUser));
  }, [navigate]);

  const loadEvents = useCallback(async (isMounted = () => true) => {
    try {
      setLoadingEvents(true);
      setError('');
      const data = await attendanceService.getEvents();
      if (isMounted()) setEvents(data || []);
    } catch (err) {
      if (isMounted()) setError(err.message || err.error || 'Could not load active events');
    } finally {
      if (isMounted()) setLoadingEvents(false);
    }
  }, []);

  const loadReports = useCallback(async (isMounted = () => true) => {
    if (!selectedEventId) {
      setAttendanceList([]);
      setDashboard(null);
      return;
    }
    try {
      setLoadingReports(true);
      setError('');
      const [listData, dashboardData] = await Promise.all([
        attendanceService.getAttendanceList(selectedEventId),
        attendanceService.getDashboard(selectedEventId)
      ]);
      if (!isMounted()) return;
      setAttendanceList(listData || []);
      setDashboard(dashboardData);
    } catch (err) {
      if (isMounted()) setError(err.message || err.error || 'Could not load attendance reports');
    } finally {
      if (isMounted()) setLoadingReports(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    let isMounted = true;
    loadEvents(() => isMounted);
    return () => { isMounted = false; };
  }, [loadEvents]);

  useEffect(() => {
    let isMounted = true;
    loadReports(() => isMounted);
    return () => { isMounted = false; };
  }, [loadReports, refreshKey]);

  useAutoRefresh(async () => {
    await loadEvents();
    await loadReports();
  }, [loadEvents, loadReports], {
    enabled: Boolean(user),
    intervalMs: 45,
  });

  const selectedEvent = useMemo(
    () => events.find(event => event.id === selectedEventId),
    [events, selectedEventId]
  );

  const validateScan = async (event) => {
    event.preventDefault();
    if (!selectedEventId || !qrToken.trim()) return;
    try {
      setLoadingScan(true);
      setError('');
      setMessage('');
      const data = await attendanceService.validateScan(selectedEventId, qrToken.trim());
      setPendingScan(data);
    } catch (err) {
      setPendingScan(null);
      setError(err.message || err.error || 'Invalid Invitation QR Code');
    } finally {
      setLoadingScan(false);
    }
  };

  const confirmAttendance = async () => {
    try {
      setLoadingScan(true);
      setError('');
      await attendanceService.confirmAttendance(selectedEventId, qrToken.trim());
      setMessage('Changes saved successfully.');
      setPendingScan(null);
      setQrToken('');
      setRefreshKey(current => current + 1);
    } catch (err) {
      setError(err.message || err.error || 'Participant Already Attended');
    } finally {
      setLoadingScan(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const lists = dashboard?.lists || {};
  const reportRows = lists[activeList] || [];
  const pendingDetails = pendingScan ? [
    ['Full Name', pendingScan.full_name],
    ['Participant Type', pendingScan.participant_type],
    ['Event Name', pendingScan.event_name],
    ['Seat Group', pendingScan.seat_group],
    ['Seat Number', pendingScan.seat_number]
  ].filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '') : [];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">Attendance Portal</p>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">QR Attendance Scanner</h1>
            <p className="text-xs font-bold text-zinc-400 mt-1">{user?.username || 'Attendance Staff'}</p>
          </div>
          <button onClick={logout} className="px-5 py-3 rounded-lg bg-secondary/10 text-secondary text-[11px] font-black uppercase tracking-widest border border-secondary/20">
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-8">
        <section className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden">
          <div className="px-6 sm:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-xl font-black tracking-tight">Select Event</h2>
          </div>
          <div className="p-6 sm:p-8">
            <select
              value={selectedEventId}
              onChange={(event) => setSelectedEventId(event.target.value)}
              disabled={loadingEvents}
              className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
            >
              <option value="">{loadingEvents ? 'Loading active events...' : 'Select an event'}</option>
              {events.map(event => (
                <option key={event.id} value={event.id}>
                  {event.event_name} - {formatDateTime(event.event_date)}
                </option>
              ))}
            </select>
          </div>
        </section>

        {error && <div className="rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{error}</div>}
        {message && <div className="rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{message}</div>}

        {selectedEventId && (
          <>
            <section className="grid lg:grid-cols-[420px_1fr] gap-8">
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm p-6 sm:p-8">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-2">Selected Event</p>
                <h2 className="text-2xl font-black mb-6">{selectedEvent?.event_name || 'Event'}</h2>
                <form onSubmit={validateScan} className="space-y-4">
                  <label className="block">
                    <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">QR Code Token</span>
                    <input
                      autoFocus
                      value={qrToken}
                      onChange={(event) => setQrToken(event.target.value)}
                      placeholder="Scan or paste QR token"
                      className="w-full px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={loadingScan || !qrToken.trim()}
                    className="w-full px-5 py-4 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-50"
                  >
                    {loadingScan ? 'Validating...' : 'Validate QR'}
                  </button>
                </form>
              </div>

              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                <div className="px-6 sm:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
                  <h2 className="text-xl font-black tracking-tight">Attendance Dashboard</h2>
                </div>
                <div className="p-6 sm:p-8">
                  {loadingReports ? (
                    <div className="py-12 text-center text-sm font-black text-zinc-400 uppercase tracking-widest">Loading dashboard</div>
                  ) : (
                    <div className="grid sm:grid-cols-4 gap-4">
                      <Detail label="Total Attended" value={dashboard?.metrics?.total_attended ?? 0} />
                      <Detail label="Not Attended With Invitations" value={dashboard?.metrics?.not_attended_with_invitations ?? 0} />
                      <Detail label="No Invitation" value={dashboard?.metrics?.not_attended_without_invitations ?? 0} />
                      <Detail label="Invitations" value={dashboard?.metrics?.total_with_invitations ?? 0} />
                    </div>
                  )}
                </div>
              </div>
            </section>

            <section className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden">
              <div className="px-6 sm:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
                <h2 className="text-xl font-black tracking-tight">Attendance List</h2>
              </div>
              <ReportTable rows={attendanceList.map(row => ({
                ...row,
                eventparticipant_id: row.participant_id,
                invitation_status: 'HAS_INVITATION'
              }))} />
            </section>

            <section className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden">
              <div className="px-6 sm:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
                <h2 className="text-xl font-black tracking-tight">Detailed Reports</h2>
                <div className="mt-5 flex flex-wrap gap-3">
                  {[
                    ['attended_participants', 'Attended'],
                    ['not_attended_participants', 'Not Attended'],
                    ['participants_with_invitations', 'With Invitations'],
                    ['participants_without_invitations', 'Without Invitations']
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveList(key)}
                      className={`px-4 py-2.5 rounded-lg text-[11px] font-black uppercase tracking-widest border ${
                        activeList === key
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <ReportTable rows={reportRows} />
            </section>
          </>
        )}
      </main>

      {pendingScan && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/60  px-4">
          <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            <div className="px-6 sm:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
              <h2 className="text-2xl font-black text-secondary">Eligible Attended Successfully</h2>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mt-2">Confirm to save attendance</p>
            </div>
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                {pendingDetails.map(([label, value]) => (
                  <Detail key={label} label={label} value={value} />
                ))}
              </div>
              <div className="flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={confirmAttendance} 
                  disabled={loadingScan} 
                  className="px-6 py-3.5 rounded-lg bg-secondary text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors"
                >
                  {loadingScan ? 'Saving...' : 'Confirm'}
                </button>
                <button 
                  type="button" 
                  onClick={() => setPendingScan(null)} 
                  className="px-6 py-3.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold text-[12px] uppercase tracking-wider hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePortal;
