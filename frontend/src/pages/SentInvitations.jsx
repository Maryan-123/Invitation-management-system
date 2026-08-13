import React, { useEffect, useMemo, useState } from 'react';
import AdminHeader from '../components/AdminHeader';
import { invitationService } from '../services/api';

const formatDate = (value) => {
  if (!value) return 'Date pending';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const SentInvitations = ({ user, setIsSidebarOpen }) => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [participantType, setParticipantType] = useState('');
  const [capacity, setCapacity] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const loadEvents = async () => {
      try {
        setLoadingEvents(true);
        setError('');
        const data = await invitationService.getManagementEvents();
        if (isMounted) setEvents(data || []);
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
      setParticipants([]);
      setCapacity(null);
      return;
    }
    if (!participantType) {
      setParticipants([]);
      return;
    }

    let isMounted = true;
    const loadParticipants = async () => {
      try {
        setLoadingParticipants(true);
        setError('');
        const data = await invitationService.getSentParticipants(selectedEventId, { type: participantType });
        if (!isMounted) return;
        setParticipants(data.participants || []);
        setCapacity(data.capacity || null);
      } catch (err) {
        if (isMounted) setError(err.message || err.error || 'Could not load sent invitations');
      } finally {
        if (isMounted) setLoadingParticipants(false);
      }
    };
    loadParticipants();
    return () => { isMounted = false; };
  }, [selectedEventId, participantType, refreshKey]);

  const selectedEvent = useMemo(
    () => events.find(event => event.id === selectedEventId),
    [events, selectedEventId]
  );

  const resend = async (participant) => {
    try {
      setBusyId(participant.eventparticipant_id);
      setError('');
      setMessage('');
      const result = await invitationService.resendParticipantInvitation(selectedEventId, participant.eventparticipant_id);
      if ((result.sent || 0) > 0) {
        setMessage('Changes saved successfully.');
      } else {
        setMessage(result.error || result.reason || 'No invitation was sent for this participant.');
      }
      setRefreshKey(current => current + 1);
    } catch (err) {
      setError(err.message || err.error || 'No invitations remaining for this event. Event capacity is full.');
      if (err.data?.capacity) setCapacity(err.data.capacity);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <AdminHeader title="Sent Invitations" subtitle="Track sent invitation details and manage event capacity." setIsOpen={setIsSidebarOpen} user={user} />

      <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden mb-8">
        <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-black text-zinc-900 dark:text-white">Select Event</h2>
        </div>
        <div className="p-6 md:p-8">
          <select
            value={selectedEventId}
            onChange={(event) => setSelectedEventId(event.target.value)}
            disabled={loadingEvents}
            className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
          >
            <option value="">{loadingEvents ? 'Loading events...' : 'Select an event'}</option>
            {events.map(event => (
              <option key={event.id} value={event.id}>
                {event.event_name} - {formatDate(event.event_date)}
              </option>
            ))}
          </select>
          {selectedEventId && (
            <div className="mt-5">
              <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">
                Which invitations do you want to resend?
              </label>
              <select
                value={participantType}
                onChange={(event) => setParticipantType(event.target.value)}
                className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
              >
                <option value="">Select graduate or guest</option>
                <option value="students">Graduates</option>
                <option value="guests">Guests</option>
              </select>
            </div>
          )}
        </div>
      </section>

      {error && <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{error}</div>}
      {message && <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{message}</div>}

      {selectedEventId && participantType && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
              <div>
                <h2 className="text-2xl font-black text-zinc-900 dark:text-white">{selectedEvent?.event_name || 'Event Invitations'}</h2>
                <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">
                  {selectedEvent ? `${formatDate(selectedEvent.event_date)} / ${selectedEvent.location}` : ''}
                </p>
              </div>
              {capacity && (
                <div className="flex gap-3 flex-wrap">
                  <div className="px-4 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <p className="text-[9px] font-black uppercase text-zinc-400">Total Generated</p>
                    <p className="text-lg font-black text-primary">{capacity.total_generated_invitations ?? 0}</p>
                  </div>
                  <div className="px-4 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    <p className="text-[9px] font-black uppercase text-zinc-400">Total Sent</p>
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{capacity.total_sent_invitations ?? 0}</p>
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

          {loadingParticipants ? (
            <div className="py-20 text-center text-sm font-black text-zinc-400 uppercase tracking-widest">Loading invitations</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 dark:bg-zinc-800/40">
                  <tr>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Name</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Role</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Email</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Invitation Status</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {participants.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-20 text-center text-sm text-zinc-400">
                        <p className="font-semibold text-base mb-1">No sent invitations found.</p>
                        <p className="text-xs opacity-80">This ceremony does not have any assigned participants yet.</p>
                      </td>
                    </tr>
                  ) : participants.map(participant => (
                    <tr key={participant.eventparticipant_id}>
                      <td className="px-6 py-5 text-sm font-black text-zinc-900 dark:text-white">{participant.full_name}</td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-500">{participant.role}</td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-500">{participant.email || 'No email stored'}</td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-black text-zinc-700 dark:text-zinc-200">{participant.invitation_status}</p>
                        {participant.invitation_error && (
                          <p className="mt-1 max-w-xs text-xs font-semibold text-red-500">{participant.invitation_error}</p>
                        )}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => resend(participant)}
                          disabled={busyId === participant.eventparticipant_id}
                          className="px-4 py-2.5 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-50"
                        >
                          {busyId === participant.eventparticipant_id ? 'Sending...' : 'Resend Invitation'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default SentInvitations;
