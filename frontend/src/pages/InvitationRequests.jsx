import React, { useCallback, useEffect, useMemo, useState } from 'react';
import AdminHeader from '../components/AdminHeader';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { invitationService } from '../services/api';

const formatDateTime = (value) => {
  if (!value) return 'Date pending';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const Detail = ({ label, value }) => (
  <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
    <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">{label}</p>
    <p className="text-sm font-black text-zinc-900 dark:text-white">{value || 'Not available'}</p>
  </div>
);

const money = (value, currency = 'USD') => `${Number(value || 0).toFixed(2)} ${currency}`;

const RequestDetailsModal = ({ requestId, onClose, onApproved }) => {
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!requestId) return undefined;
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await invitationService.getMoreInvitationRequestDetails(requestId);
        if (isMounted) setRequest(data);
      } catch (err) {
        if (isMounted) setError(err.message || err.error || 'Could not load request');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [requestId]);

  if (!requestId) return null;

  const approve = async () => {
    try {
      setSaving(true);
      setError('');
      await invitationService.approveMoreInvitationRequest(requestId);
      onApproved?.('Changes saved successfully.');
      onClose();
    } catch (err) {
      setError(err.message || err.error || 'Could not send invitation');
    } finally {
      setSaving(false);
    }
  };

  const reject = async () => {
    const reason = window.prompt('Reason for rejecting this invitation request:', 'Payment not received or request not approved.');
    if (reason === null) return;
    try {
      setSaving(true);
      setError('');
      await invitationService.rejectMoreInvitationRequest(requestId, reason);
      onApproved?.('Request rejected successfully.');
      onClose();
    } catch (err) {
      setError(err.message || err.error || 'Could not reject request');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/60  px-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Invitation Request</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Full request details</p>
          </div>
          <button type="button" onClick={onClose} className="w-11 h-11 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-500">X</button>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm font-black text-zinc-400 uppercase tracking-widest">Loading request</div>
        ) : (
          <div className="p-6 md:p-8 space-y-8">
            {error && <div className="rounded-lg bg-secondary/10 border border-secondary/20 px-5 py-3 text-sm font-bold text-secondary">{error}</div>}
            {request && (
              <>
                <section>
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-4">Request Sender Details</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Detail label="Full Name" value={request.requester_name} />
                    <Detail label="Role" value={request.requester_role} />
                    <Detail label="Email" value={request.requester_email} />
                    <Detail label="Participant Info" value={request.requester_participant_ref} />
                  </div>
                </section>

                <section>
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-4">Requested Invitation Receiver</h3>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Detail label="Name" value={request.receiver_name} />
                    <Detail label="Relationship" value={request.relationship} />
                    <Detail label="Invitation Type" value={request.receiver_type} />
                  </div>
                </section>

                <section>
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-4">Request Metadata</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Detail label="Request Date/Time" value={formatDateTime(request.created_at)} />
                    <Detail label="Status" value={request.status} />
                    <Detail label="Payment Status" value={request.payment_status} />
                    <Detail label="Paid Amount" value={request.payment_amount ? money(request.payment_amount, request.payment_currency) : 'Not paid'} />
                    <Detail label="Event" value={request.event_name} />
                    <Detail label="Event Info" value={`${formatDateTime(request.event_date)} / ${request.location || 'Location pending'}`} />
                  </div>
                </section>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={approve}
                    disabled={saving || request.status !== 'PAID' || request.payment_status !== 'PAID'}
                    className="px-6 py-3.5 rounded-lg bg-primary text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'Sending...' : 'Approve and Send'}
                  </button>
                  <button
                    type="button"
                    onClick={reject}
                    disabled={saving || ['APPROVED', 'REJECTED'].includes(request.status)}
                    className="px-6 py-3.5 rounded-lg bg-secondary text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors"
                  >
                    Reject
                  </button>
                  <button type="button" onClick={onClose} className="px-6 py-3.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold text-[12px] uppercase tracking-wider hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors">Cancel</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const InvitationRequests = ({ user, setIsSidebarOpen }) => {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [requests, setRequests] = useState([]);
  const [report, setReport] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const loadEvents = useCallback(async (isMounted = () => true) => {
    try {
      setLoadingEvents(true);
      const data = await invitationService.getManagementEvents();
      if (isMounted()) setEvents(data || []);
    } catch (err) {
      if (isMounted()) setError(err.message || err.error || 'Could not load events');
    } finally {
      if (isMounted()) setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    loadEvents(() => isMounted);
    return () => { isMounted = false; };
  }, [loadEvents]);

  const loadRequests = useCallback(async (isMounted = () => true) => {
    if (!selectedEventId) {
      setRequests([]);
      setReport(null);
      return;
    }
    try {
      setLoadingRequests(true);
      setError('');
      const data = await invitationService.getMoreInvitationRequests(selectedEventId);
      const reportData = await invitationService.getInvitationRequestReport(selectedEventId);
      if (!isMounted()) return;
      setRequests(data || []);
      setReport(reportData || null);
    } catch (err) {
      if (isMounted()) setError(err.message || err.error || 'Could not load invitation requests');
    } finally {
      if (isMounted()) setLoadingRequests(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    let isMounted = true;
    loadRequests(() => isMounted);
    return () => { isMounted = false; };
  }, [loadRequests, refreshKey]);

  useAutoRefresh(async () => {
    await loadEvents();
    await loadRequests();
  }, [loadEvents, loadRequests], {
    enabled: true,
    intervalMs: 45,
  });

  const selectedEvent = useMemo(
    () => events.find(event => event.id === selectedEventId),
    [events, selectedEventId]
  );

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <AdminHeader title="Invitation Requests" subtitle="Review and approve additional invitation requests." setIsOpen={setIsSidebarOpen} user={user} />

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
              <option key={event.id} value={event.id}>{event.event_name} - {formatDateTime(event.event_date)}</option>
            ))}
          </select>
        </div>
      </section>

      {error && <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{error}</div>}
      {message && <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary">{message}</div>}

      {selectedEventId && report && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden mb-8">
          <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-xl font-black text-zinc-900 dark:text-white">Paid Invitation Report</h2>
          </div>
          <div className="p-6 md:p-8 grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <Detail label="Earned" value={money(report.summary?.total_earned, report.payments?.[0]?.currency || 'USD')} />
            <Detail label="Paid Requests" value={report.summary?.paid_requests} />
            <Detail label="Awaiting Approval" value={report.summary?.awaiting_admin_approval} />
            <Detail label="Generated Paid Inv." value={report.summary?.generated_paid_invitations} />
            <Detail label="Failed Payments" value={report.summary?.failed_payments} />
            <Detail label="Rejected" value={report.summary?.rejected_requests} />
            <Detail label="Invitations Left" value={report.capacity?.remaining_invitations ?? 'Unlimited'} />
          </div>
          <div className="overflow-x-auto border-t border-zinc-100 dark:border-zinc-800">
            <table className="w-full text-left">
              <thead className="bg-zinc-50 dark:bg-zinc-800/40">
                <tr>
                  <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Paid By</th>
                  <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Receiver</th>
                  <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Amount</th>
                  <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Status</th>
                  <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Paid At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {(report.payments || []).length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-sm font-bold text-zinc-400">No payment records yet.</td>
                  </tr>
                ) : report.payments.map(payment => (
                  <tr key={payment.id}>
                    <td className="px-6 py-5 text-sm font-black text-zinc-900 dark:text-white">{payment.requester_name || 'Not available'}</td>
                    <td className="px-6 py-5 text-sm font-bold text-zinc-500">{payment.receiver_name || 'Not available'}</td>
                    <td className="px-6 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">{money(payment.amount, payment.currency)}</td>
                    <td className="px-6 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">{payment.status}</td>
                    <td className="px-6 py-5 text-sm font-bold text-zinc-500">{formatDateTime(payment.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {selectedEventId && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white">{selectedEvent?.event_name || 'Requests'}</h2>
          </div>

          {loadingRequests ? (
            <div className="py-20 text-center text-sm font-black text-zinc-400 uppercase tracking-widest">Loading requests</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 dark:bg-zinc-800/40">
                  <tr>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Request Sender</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Generated Inv.</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Total Requests</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Requested Person</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Relationship</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Request Date</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Status</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Payment</th>
                    <th className="px-6 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="py-20 text-center text-sm text-zinc-400">
                        <p className="font-semibold text-base mb-1">No invitation requests found.</p>
                        <p className="text-xs opacity-80">There are no pending invitation requests for this ceremony.</p>
                      </td>
                    </tr>
                  ) : requests.map(request => (
                    <tr key={request.id}>
                      <td className="px-6 py-5 text-sm font-black text-zinc-900 dark:text-white">{request.requester_name}</td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-900 dark:text-white">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-primary/10 text-primary border border-primary/20">
                          {request.generated_invitations_count ?? 0}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-900 dark:text-white">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          {request.requested_invitations_count ?? 0}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-500">{request.receiver_name}</td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-500">{request.relationship}</td>
                      <td className="px-6 py-5 text-sm font-bold text-zinc-500">{formatDateTime(request.created_at)}</td>
                      <td className="px-6 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">{request.status}</td>
                      <td className="px-6 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">
                        {request.payment_status || 'NOT_REQUIRED'}
                        {request.payment_amount ? ` / ${money(request.payment_amount, request.payment_currency)}` : ''}
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button type="button" onClick={() => setSelectedRequestId(request.id)} className="px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-black uppercase tracking-widest">View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <RequestDetailsModal
        requestId={selectedRequestId}
        onClose={() => setSelectedRequestId(null)}
        onApproved={(nextMessage) => {
          setMessage(nextMessage);
          setRefreshKey(current => current + 1);
        }}
      />
    </div>
  );
};

export default InvitationRequests;
