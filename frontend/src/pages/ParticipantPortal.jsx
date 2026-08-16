import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { invitationService } from '../services/api';

const formatDateTime = (value) => {
  if (!value) return 'Date and time pending';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const uniqueEvents = (events = []) => {
  const seen = new Set();
  return events.filter((event) => {
    const id = event?.id || event?.event_id;
    if (!id || seen.has(String(id))) return false;
    seen.add(String(id));
    return true;
  });
};

const Detail = ({ label, value }) => (
  <div className="rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4">
    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">{label}</p>
    <p className="text-sm font-black text-zinc-900 dark:text-white">{value || 'Not available'}</p>
  </div>
);

const invitationPaymentAmount = import.meta.env.VITE_INVITATION_PAYMENT_AMOUNT || '0.01';
const invitationPaymentCurrency = import.meta.env.VITE_INVITATION_PAYMENT_CURRENCY || 'USD';
const evcPlusCountryCode = import.meta.env.VITE_EVC_PLUS_COUNTRY_CODE || '252';

const onlyDigits = (value) => String(value || '').replace(/\D/g, '');

const StatusNotice = ({ isEligible, reason }) => (
  <div className={`rounded-lg border p-5 ${
    isEligible
      ? 'border-primary-100 bg-zinc-50 dark:border-primary/40 dark:bg-zinc-950/20'
      : 'border-secondary/20 bg-secondary/10 dark:border-secondary/40 dark:bg-secondary/20'
  }`}>
    <div className="flex items-start gap-4">
      <div className={`mt-0.5 h-10 w-10 rounded-lg flex items-center justify-center text-sm font-black ${
        isEligible ? 'bg-primary text-white' : 'bg-secondary text-white'
      }`}>
        {isEligible ? 'OK' : '!'}
      </div>
      <div>
        <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${isEligible ? 'text-primary dark:text-primary' : 'text-secondary dark:text-secondary'}`}>
          {isEligible ? 'Eligible for this event' : 'Not eligible for this event'}
        </p>
        <p className={`mt-2 text-sm font-bold leading-6 ${isEligible ? 'text-primary dark:text-zinc-50' : 'text-secondary dark:text-zinc-500'}`}>
          {isEligible
            ? 'Your invitation is ready for entry verification.'
            : (reason || 'No reason has been recorded yet. Please contact the administration office for clarification.')}
        </p>
      </div>
    </div>
  </div>
);

const RequestInvitationModal = ({ invitation, eventId, onClose, onSubmitted }) => {
  const [formData, setFormData] = useState({
    receiver_type: 'Family',
    receiver_name: '',
    relationship: 'Family',
    payer_account_no: ''
  });
  const [acceptedPayment, setAcceptedPayment] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!invitation) return null;

  const submit = async (event) => {
    event.preventDefault();
    const evcPlusNumber = onlyDigits(formData.payer_account_no).slice(-9);
    const selectedRequestEventId = invitation.event_id || eventId;

    if (!/^\d{9}$/.test(evcPlusNumber)) {
      setError('EVC Plus number must be exactly 9 digits.');
      return;
    }

    if (!selectedRequestEventId) {
      setError('Please select an event before requesting more invitations.');
      return;
    }

    const confirmed = window.confirm(
      `You already received your first 2 invitations. To request 1 more invitation you must pay ${invitationPaymentAmount} ${invitationPaymentCurrency} by EVC Plus from ${evcPlusCountryCode}${evcPlusNumber}. Do you want to continue?`
    );
    if (!confirmed) return;

    try {
      setSaving(true);
      setError('');
      await invitationService.createMoreInvitationRequest({
        event_id: selectedRequestEventId,
        ...formData,
        payer_account_no: evcPlusNumber,
        accept_payment: acceptedPayment
      });
      onSubmitted?.('Payment received. Your request is waiting for admin approval. After admin accepts, the extra QR invitation will appear here.');
      onClose();
    } catch (err) {
      const errMsg = typeof err === 'string' ? err : (err?.error || err?.message || 'Could not submit invitation request');
      setError(errMsg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/60  px-4">
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Request More Invitation</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">{invitation.event_name}</p>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-500">X</button>
        </div>

        <form onSubmit={submit} className="p-6 space-y-5">
          {error && <div className="rounded-lg bg-secondary/10 border border-secondary/20 px-5 py-3 text-sm font-bold text-secondary">{error}</div>}

          <div className="rounded-lg border border-primary/20 bg-primary/5 px-5 py-4">
            <p className="text-sm font-black text-zinc-900 dark:text-white">Additional invitations require payment.</p>
            <p className="mt-1 text-xs font-bold text-zinc-500 dark:text-zinc-400">
              Payment is made with EVC Plus. Enter your 9 digit local number; the system will send the payment request to {evcPlusCountryCode} + your number. Admin approval is required after payment.
            </p>
          </div>

          <label className="block">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">Receiver Type</span>
            <select
              required
              value={formData.receiver_type}
              onChange={(e) => setFormData(current => ({ ...current, receiver_type: e.target.value }))}
              className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
            >
              <option value="Family">Family</option>
              <option value="Friend">Friend</option>
              <option value="Wife / Husband">Wife / Husband</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">Payment Account</span>
            <input
              required
              inputMode="numeric"
              pattern="[0-9]{9,12}"
              maxLength={12}
              value={formData.payer_account_no}
              onChange={(event) => setFormData(current => ({ ...current, payer_account_no: onlyDigits(event.target.value) }))}
              placeholder="618827482"
              className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
            />
            <span className="mt-2 block text-xs font-bold text-zinc-500 dark:text-zinc-400">EVC Plus account used for payment: {formData.payer_account_no.length >= 9 ? `${evcPlusCountryCode}${formData.payer_account_no.slice(-9)}` : 'Enter 9 digits'}</span>
          </label>

          <label className="flex items-start gap-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 p-4">
            <input
              type="checkbox"
              checked={acceptedPayment}
              onChange={(event) => setAcceptedPayment(event.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-zinc-300 text-primary focus:ring-primary"
            />
            <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
              I accept the payment and want to generate this additional invitation after successful payment.
            </span>
          </label>
          <label className="block">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">Person Name</span>
            <input
              required
              value={formData.receiver_name}
              onChange={(event) => setFormData(current => ({ ...current, receiver_name: event.target.value }))}
              className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
            />
          </label>

          <label className="block">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">Relationship</span>
            <select
              required
              value={formData.relationship}
              onChange={(e) => setFormData(current => ({ ...current, relationship: e.target.value }))}
              className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
            >
              <option value="Family">Family</option>
              <option value="Friend">Friend</option>
              <option value="Wife / Husband">Wife / Husband</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-black uppercase tracking-widest">Cancel</button>
            <button type="submit" disabled={saving || !acceptedPayment} className="px-5 py-3 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-50">
              {saving ? 'Processing...' : 'Pay and Generate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ParticipantPortal = () => {
  const [user, setUser] = useState(null);
  const [fullName, setFullName] = useState('');
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [invitation, setInvitation] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingInvitation, setLoadingInvitation] = useState(false);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [refreshInvitationKey, setRefreshInvitationKey] = useState(0);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadEvents = useCallback(async (isMounted = () => true) => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) return;
    try {
      setLoadingEvents(true);
      setError('');
      const data = await invitationService.getMyEvents();
      if (!isMounted()) return;
      const nextEvents = uniqueEvents(data.events || []);
      setFullName(data.full_name || JSON.parse(storedUser).username);
      setEvents(nextEvents);
      setSelectedEventId(current => current || nextEvents[0]?.id || '');
    } catch (err) {
      if (isMounted()) setError(err.message || 'Could not load your events');
    } finally {
      if (isMounted()) setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      navigate('/login');
      return undefined;
    }

    setUser(JSON.parse(storedUser));
    let isMounted = true;
    loadEvents(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [loadEvents, navigate]);

  const loadInvitation = useCallback(async (isMounted = () => true) => {
    if (!selectedEventId) {
      setInvitation(null);
      return;
    }
    try {
      setLoadingInvitation(true);
      setError('');
      const data = await invitationService.getMyEventInvitation(selectedEventId);
      if (isMounted()) setInvitation(data);
    } catch (err) {
      if (isMounted()) {
        setInvitation(null);
        setError(err.message || 'Could not load your invitation');
      }
    } finally {
      if (isMounted()) setLoadingInvitation(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    let isMounted = true;
    loadInvitation(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [loadInvitation, refreshInvitationKey]);

  useAutoRefresh(async () => {
    await loadEvents();
    if (selectedEventId) await loadInvitation();
  }, [selectedEventId], {
    enabled: Boolean(user),
    intervalMs: 45,
  });

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const participantStatus = invitation?.metadata?.participant_status || invitation?.participant_status;
  const isEligible = participantStatus === 'eligible';
  const statusReason = invitation?.metadata?.status_reason || invitation?.status_reason;
  const relatedInvitations = Array.isArray(invitation?.related_invitations) && invitation.related_invitations.length > 0
    ? invitation.related_invitations
    : (invitation ? [invitation] : []);
  const hasEvents = events.length > 0;

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">Invitation Portal</p>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Welcome, {fullName || user?.username || 'Participant'}</h1>
          </div>
          <button
            onClick={handleLogout}
            className="px-5 py-3 rounded-lg bg-white dark:bg-zinc-950 text-secondary dark:text-secondary text-[11px] font-black uppercase tracking-widest border border-secondary/20 dark:border-secondary/40"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden mb-8">
          <div className="px-6 sm:px-8 py-7 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="text-xl font-black tracking-tight">Select an event to view your invitation</h2>
            <p className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mt-2">Only events assigned to your account are shown here.</p>
          </div>
          <div className="p-6 sm:p-8">
            {hasEvents || loadingEvents ? (
              <select
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(event.target.value)}
                disabled={loadingEvents}
                className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
              >
                <option value="">{loadingEvents ? 'Loading your events...' : 'Choose an event'}</option>
                {events.map(event => (
                  <option key={event.id} value={event.id}>
                    {event.event_name} - {formatDateTime(event.event_date)}{event.participant_status === 'rejected' ? ' - Non-eligible' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid md:grid-cols-[56px_1fr] gap-5 items-start rounded-lg border border-dashed border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950/40 p-6">
                <div className="w-14 h-14 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-primary">
                  <span className="text-2xl font-black">QR</span>
                </div>
                <div>
                  <h3 className="text-lg font-black text-zinc-900 dark:text-white">No invitations assigned yet</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-zinc-500 dark:text-zinc-400">
                    Your account is ready, but there is no active event invitation linked to it right now. Once an administrator sends an invitation, it will appear here with the event details and QR code.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {error && (
          <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">
            {successMessage}
          </div>
        )}

        {loadingInvitation && (
          <div className="py-20 flex flex-col items-center gap-4">
            <div className="w-10 h-10 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
            <span className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.2em]">Loading your invitation</span>
          </div>
        )}

        {invitation && !loadingInvitation && (
          <section className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
            <div className="grid lg:grid-cols-[1fr_360px]">
              <div className="p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary mb-2">Your Invitation</p>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-2">{invitation.event_name}</h2>
                    <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">{invitation.location || 'Location pending'}</p>
                  </div>
                  <span className={`w-fit rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] border ${
                    isEligible
                      ? 'bg-zinc-50 text-primary border-primary-100 dark:bg-zinc-950/20 dark:text-primary dark:border-primary/40'
                      : 'bg-secondary/10 text-secondary border-secondary/20 dark:bg-secondary/20 dark:text-secondary dark:border-secondary/40'
                  }`}>
                    {isEligible ? 'Eligible' : 'Non-eligible'}
                  </span>
                </div>

                <div className="mb-6">
                  <StatusNotice isEligible={isEligible} reason={statusReason} />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <Detail label="Date and Time" value={formatDateTime(invitation.event_date)} />
                  <Detail label="Participant Role" value={invitation.invitation_type} />
                  <Detail label="Total Invitations" value={relatedInvitations.length} />
                  {/* <Detail label="Seat Group" value={invitation.seat_group || 'Not assigned yet'} /> */}
                  {invitation.seat_group && <Detail label="Seat Group" value={invitation.seat_group} />}
                  {invitation.seat_number && <Detail label="Seat Number" value={invitation.seat_number} />}
                </div>

                {relatedInvitations.length >= 1 && (
                  <div className="mt-8">
                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-4">Approved Invitations</h3>
                    <div className={`grid ${relatedInvitations.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'} gap-4`}>
                      {relatedInvitations.map((item, idx) => {
                        const isGuest = String(item.invitation_type || item.attendee_type || '').toLowerCase() === 'guest';
                        const itemName = isGuest ? 'Guest' : (item.full_name || 'Graduate');
                        const itemRole = isGuest ? 'Guest' : (item.invitation_type || 'Graduate');
                        const hasSeatInfo = !!(item.seat_number || item.seat_group);
                        return (
                          <div key={item.id || item.eventparticipant_id || idx} className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
                            <p className="text-sm font-black text-zinc-900 dark:text-white">{itemName}</p>
                            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mt-1">{itemRole}</p>
                            {/* <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 mt-2">Seat: {item.seat_number || item.seat_group || 'Not assigned yet'}</p> */}
                            {hasSeatInfo && <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400 mt-2">Seat: {item.seat_number || item.seat_group}</p>}
                            {item.qr_code && (
                              <img src={item.qr_code} alt={`${itemName} QR code`} className={`mt-4 ${relatedInvitations.length === 1 ? 'w-48 h-48' : 'w-28 h-28'} object-contain bg-white rounded-lg border border-zinc-200 p-2`} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isEligible && (
                  <>
                    <button
                      type="button"
                      onClick={() => setRequestModalOpen(true)}
                      disabled={invitation.capacity?.remaining_invitations === 0}
                      className="mt-8 px-5 py-3 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Request More Invitation
                    </button>
                    {invitation.capacity?.remaining_invitations === 0 && (
                      <p className="mt-3 text-xs font-bold text-red-500">
                        Event capacity is full. Please request the admin to increase capacity to get the requested invitation.
                      </p>
                    )}
                  </>
                )}
              </div>

              
            </div>
          </section>
        )}
      </main>

      <RequestInvitationModal
        invitation={requestModalOpen ? invitation : null}
        eventId={selectedEventId}
        onClose={() => setRequestModalOpen(false)}
        onSubmitted={(nextMessage) => {
          setSuccessMessage(nextMessage);
          setRefreshInvitationKey(current => current + 1);
        }}
      />
    </div>
  );
};

export default ParticipantPortal;
