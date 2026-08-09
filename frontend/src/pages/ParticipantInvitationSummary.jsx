import React, { useEffect, useMemo, useState } from 'react';
import AdminHeader from '../components/AdminHeader';
import { invitationService } from '../services/api';

const formatDateTime = (value) => {
  if (!value) return 'Date pending';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const ParticipantInvitationSummary = ({ user, setIsSidebarOpen }) => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [data, setData] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    let isMounted = true;
    const loadEvents = async () => {
      try {
        setLoadingEvents(true);
        setError('');
        const res = await invitationService.getManagementEvents();
        if (isMounted) setEvents(res || []);
      } catch (err) {
        if (isMounted) setError(err.message || err.error || 'Could not load events');
      } finally {
        if (isMounted) setLoadingEvents(false);
      }
    };
    loadEvents();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!selectedEventId) {
      setData(null);
      return;
    }

    let isMounted = true;
    const loadSummary = async () => {
      try {
        setLoadingSummary(true);
        setError('');
        const res = await invitationService.getParticipantInvitationSummary(selectedEventId);
        if (isMounted) setData(res);
      } catch (err) {
        if (isMounted) setError(err.message || err.error || 'Could not load participant invitation summary');
      } finally {
        if (isMounted) setLoadingSummary(false);
      }
    };
    loadSummary();
    return () => { isMounted = false; };
  }, [selectedEventId]);

  const selectedEvent = useMemo(
    () => events.find(event => event.id === selectedEventId),
    [events, selectedEventId]
  );

  const participants = data?.participants || [];
  const capacity = data?.capacity || null;

  const filteredParticipants = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return participants;
    return participants.filter(p =>
      (p.full_name || '').toLowerCase().includes(term) ||
      (p.username || '').toLowerCase().includes(term) ||
      (p.email || '').toLowerCase().includes(term) ||
      (p.role || '').toLowerCase().includes(term)
    );
  }, [participants, searchTerm]);

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <AdminHeader
        title="Participant Invitation Summary"
        subtitle="View total generated and sent invitations per participant."
        setIsOpen={setIsSidebarOpen}
        user={user}
      />

      <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden mb-8">
        <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-black text-zinc-900 dark:text-white">Select Event</h2>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">
            Load invitation breakdown per participant
          </p>
        </div>
        <div className="p-6 md:p-8">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            disabled={loadingEvents}
            className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none"
          >
            <option value="">{loadingEvents ? 'Loading events...' : 'Select an event'}</option>
            {events.map(event => (
              <option key={event.id} value={event.id}>
                {event.event_name} - {formatDateTime(event.event_date)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">
          {error}
        </div>
      )}

      {selectedEventId && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-zinc-900 dark:text-white">{selectedEvent?.event_name || 'Participant Invitations Summary'}</h2>
              <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">
                {selectedEvent ? `${formatDateTime(selectedEvent.event_date)} / ${selectedEvent.location}` : ''}
              </p>
            </div>
            {capacity && (
              <div className="flex gap-3 flex-wrap">
                <div className="px-4 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                  <p className="text-[9px] font-black uppercase text-zinc-400">Total Generated</p>
                  <p className="text-lg font-black text-primary">{capacity.total_generated_invitations ?? 0}</p>
                </div>
                <div className="px-4 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                  <p className="text-[9px] font-black uppercase text-zinc-400">Remaining Capacity</p>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{capacity.remaining_invitations ?? 'Unlimited'}</p>
                </div>
                <div className="px-4 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                  <p className="text-[9px] font-black uppercase text-zinc-400">Max Capacity</p>
                  <p className="text-lg font-black text-zinc-800 dark:text-zinc-200">{capacity.max_capacity ?? 'Unlimited'}</p>
                </div>
              </div>
            )}
          </div>

          {loadingSummary ? (
            <div className="py-20 text-center text-sm font-black text-zinc-400 uppercase tracking-widest">
              Loading participant invitation summary...
            </div>
          ) : (
            <>
              <div className="px-6 md:px-8 py-5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/20">
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by name, username, or role..."
                  className="w-full max-w-2xl px-5 py-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-800/40">
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Participant</th>
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Role</th>
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Generated Invitations</th>
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Requested Invitations</th>
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Sent</th>
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Pending / Unsent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {filteredParticipants.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-20 text-center text-sm text-zinc-400">
                          No participants found for this event.
                        </td>
                      </tr>
                    ) : filteredParticipants.map(participant => (
                      <tr key={participant.eventparticipant_id}>
                        <td className="px-6 md:px-8 py-5">
                          <p className="text-sm font-black text-zinc-900 dark:text-white">{participant.full_name}</p>
                          <p className="text-xs font-bold text-zinc-400">{participant.username || participant.email || 'N/A'}</p>
                        </td>
                        <td className="px-6 md:px-8 py-5 text-xs font-black uppercase text-zinc-500">
                          {participant.role}
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-black bg-primary/10 text-primary border border-primary/20">
                            {participant.total_invitations_generated} invitations
                          </span>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-black bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            {participant.total_invitations_requested} requested
                          </span>
                        </td>
                        <td className="px-6 md:px-8 py-5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {participant.total_invitations_sent}
                        </td>
                        <td className="px-6 md:px-8 py-5 text-sm font-bold text-amber-600 dark:text-amber-400">
                          {participant.total_invitations_pending}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
};

export default ParticipantInvitationSummary;
