import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import AdminHeader from '../components/AdminHeader';
import { participantDirectoryService } from '../services/api';

const TYPE_TITLES = {
  graduates: 'Graduates',
  guests: 'Guests',
  vip_guests: 'VIP Guests'
};

const normalizeTypeSlug = (typeSlug = '') => {
  if (typeSlug === 'vips') return 'vip_guests';
  return typeSlug;
};

const formatDate = (value) => {
  if (!value) return 'Date pending';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const getInitials = (name = '') => name
  .split(' ')
  .filter(Boolean)
  .slice(0, 2)
  .map(part => part[0]?.toUpperCase())
  .join('') || 'P';

const ParticipantViewModal = ({ typeSlug, eventId, participantId, onClose }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!typeSlug || !eventId || !participantId) return;

    let isMounted = true;
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const details = await participantDirectoryService.getParticipantDetails(typeSlug, eventId, participantId);
        if (isMounted) setData(details);
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load participant details');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDetails();
    return () => {
      isMounted = false;
    };
  }, [typeSlug, eventId, participantId]);

  if (!participantId) return null;

  const participant = data?.participant;
  const metadataEntries = Object.entries(participant?.metadata || {})
    .filter(([, value]) => value !== null && value !== undefined && value !== '');

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-zinc-950/60  px-4">
      <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Participant Details</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Event assignment profile</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-500 hover:text-secondary transition-colors flex items-center justify-center"
            aria-label="Close participant details"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center gap-4">
            <div className="w-10 h-10 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
            <span className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.2em]">Loading details</span>
          </div>
        ) : error ? (
          <div className="py-24 text-center text-sm font-bold text-secondary">{error}</div>
        ) : participant && (
          <div className="p-6 md:p-8">
            <div className="flex items-start gap-5 mb-8">
              <div className="w-16 h-16 rounded-lg bg-primary text-white flex items-center justify-center text-xl font-black shadow-lg shadow-primary/20">
                {getInitials(participant.full_name)}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-widest text-primary mb-2">
                  Student ID: {participant.student_id || participant.username}
                </p>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">{participant.full_name}</h3>
                <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400 truncate">{participant.email || 'No email stored'}</p>
                <p className="mt-2 text-[11px] font-black uppercase tracking-widest text-zinc-400">Username: {participant.username}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Role</p>
                <p className="text-sm font-black text-zinc-900 dark:text-white">{participant.role}</p>
              </div>
              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">GPA</p>
                <p className="text-sm font-black text-zinc-900 dark:text-white">{participant.gpa ?? 'Not stored'}</p>
              </div>
              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Event</p>
                <p className="text-sm font-black text-zinc-900 dark:text-white">{participant.event_name}</p>
              </div>
              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Event Date</p>
                <p className="text-sm font-black text-zinc-900 dark:text-white">{formatDate(participant.event_date)}</p>
              </div>
            </div>

            <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-4">Stored Profile Data</h4>
            <div className="grid sm:grid-cols-2 gap-3">
              {metadataEntries.map(([key, value]) => (
                <div key={key} className="flex items-start justify-between gap-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">{key.replaceAll('_', ' ')}</span>
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-200 text-right break-words">{String(value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const PasswordModal = ({ credential, onClose }) => {
  const [copiedField, setCopiedField] = useState('');

  if (!credential) return null;

  const copyValue = async (label, value) => {
    await navigator.clipboard.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 1200);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/60  px-4">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm p-6 md:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Login Credential</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Generated 4-digit password</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-500 hover:text-secondary transition-colors flex items-center justify-center"
            aria-label="Close credential"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => copyValue('username', credential.username)}
            className="w-full text-left p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/60 hover:ring-4 hover:ring-primary/10 transition-all"
          >
            <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">Username</p>
            <div className="flex items-center justify-between gap-4">
              <p className="text-xl font-black text-zinc-900 dark:text-white">{credential.username}</p>
              <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                {copiedField === 'username' ? 'Copied' : 'Copy'}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => copyValue('password', credential.password)}
            className="w-full text-left p-4 rounded-lg bg-zinc-50 dark:bg-zinc-950/30 border border-primary-100 dark:border-primary/40 hover:ring-4 hover:ring-primary/10 transition-all"
          >
            <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-1">Password</p>
            <div className="flex items-center justify-between gap-4">
              <p className="text-4xl font-black tracking-[0.25em] text-primary dark:text-primary">{credential.password}</p>
              <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                {copiedField === 'password' ? 'Copied' : 'Copy'}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

const EditParticipantModal = ({ typeSlug, eventId, participantId, onClose, onSaved }) => {
  const [data, setData] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!typeSlug || !eventId || !participantId) return;

    let isMounted = true;
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError('');
        const details = await participantDirectoryService.getParticipantDetails(typeSlug, eventId, participantId);
        if (!isMounted) return;
        setData(details);
        const participant = details.participant;
        const nextForm = {};
        (participant.editable_fields || []).forEach(field => {
          nextForm[field.name] = participant[field.name] ?? '';
        });
        setFormData(nextForm);
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load participant details');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadDetails();
    return () => {
      isMounted = false;
    };
  }, [typeSlug, eventId, participantId]);

  if (!participantId) return null;

  const fields = data?.participant?.editable_fields || [];

  const saveChanges = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      const result = await participantDirectoryService.updateParticipant(typeSlug, eventId, participantId, formData);
      onSaved?.(result);
    } catch (err) {
      setError(err.message || 'Could not save participant');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-zinc-950/60  px-4">
      <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-black text-zinc-900 dark:text-white uppercase tracking-tight">Edit Participant</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400">Update saved profile information</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-500 hover:text-secondary transition-colors flex items-center justify-center"
            aria-label="Close edit form"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-4">
            <div className="w-10 h-10 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
            <span className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.2em]">Loading form</span>
          </div>
        ) : (
          <form onSubmit={saveChanges} className="p-6 md:p-8 space-y-5">
            {error && <div className="rounded-lg bg-secondary/10 border border-secondary/20 px-5 py-3 text-sm font-bold text-secondary">{error}</div>}

            {fields.map(field => (
              <label key={field.name} className="block">
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">{field.label}</span>
                {field.type === 'checkbox' ? (
                  <div className="flex items-center justify-between gap-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-5 py-3.5">
                    <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                      {formData[field.name] ? 'Yes' : 'No'}
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(formData[field.name])}
                      onChange={(event) => setFormData(current => ({ ...current, [field.name]: event.target.checked }))}
                      className="h-5 w-5 rounded border-zinc-300 text-primary focus:ring-primary"
                    />
                  </div>
                ) : field.type === 'select' ? (
                  <select
                    required={Boolean(field.required)}
                    value={formData[field.name] ?? ''}
                    onChange={(event) => setFormData(current => ({ ...current, [field.name]: event.target.value }))}
                    className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
                  >
                    <option value="">Select {field.label}</option>
                    {(field.options || []).map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type || 'text'}
                    required={Boolean(field.required)}
                    step={field.type === 'number' ? '0.01' : undefined}
                    value={formData[field.name] ?? ''}
                    onChange={(event) => setFormData(current => ({ ...current, [field.name]: event.target.value }))}
                    className="w-full px-5 py-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
                  />
                )}
              </label>
            ))}

            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3.5 rounded-lg bg-primary text-white font-bold text-[12px] uppercase tracking-wider hover:bg-primary transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold text-[12px] uppercase tracking-wider hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const ParticipantDirectory = ({ user, setIsSidebarOpen, fixedTypeSlug, subtitle }) => {
  const params = useParams();
  const typeSlug = normalizeTypeSlug(fixedTypeSlug || params.typeSlug);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [typeMeta, setTypeMeta] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [selectedParticipantId, setSelectedParticipantId] = useState(null);
  const [editingParticipantId, setEditingParticipantId] = useState(null);
  const [credential, setCredential] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [availableStatuses, setAvailableStatuses] = useState([]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 350);

    return () => clearTimeout(timeout);
  }, [searchTerm]);

  useEffect(() => {
    let isMounted = true;
    const loadEvents = async () => {
      try {
        setLoadingEvents(true);
        setSelectedEventId('');
        setParticipants([]);
        setError('');
        const data = await participantDirectoryService.getEvents(typeSlug, statusFilter);
        if (!isMounted) return;
        setTypeMeta(data.type);
        setEvents(data.events || []);
        if (data.statuses && data.statuses.length > 0) {
          setAvailableStatuses(data.statuses);
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load events');
      } finally {
        if (isMounted) setLoadingEvents(false);
      }
    };

    loadEvents();
    return () => {
      isMounted = false;
    };
  }, [typeSlug, statusFilter]);

  useEffect(() => {
    if (!selectedEventId) {
      setParticipants([]);
      return;
    }

    let isMounted = true;
    const loadParticipants = async () => {
      try {
        setLoadingParticipants(true);
        setError('');
        const data = await participantDirectoryService.getParticipants(typeSlug, selectedEventId, {
          search: debouncedSearch
        });
        if (!isMounted) return;
        setTypeMeta(data.type);
        setParticipants(data.participants || []);
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load participants');
      } finally {
        if (isMounted) setLoadingParticipants(false);
      }
    };

    loadParticipants();
    return () => {
      isMounted = false;
    };
  }, [typeSlug, selectedEventId, debouncedSearch, refreshKey]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timeout = setTimeout(() => setSuccessMessage(''), 3500);
    return () => clearTimeout(timeout);
  }, [successMessage]);

  const selectedEvent = useMemo(() => {
    return events.find(event => event.id === selectedEventId);
  }, [events, selectedEventId]);

  const title = typeMeta?.type_name || TYPE_TITLES[typeSlug] || 'Participants';
  const usernameLabel = typeMeta?.table_name === 'students' ? 'Student ID / Username' : 'Username';
  const isGraduateEditor = fixedTypeSlug === 'graduates';
  const canEditProfiles = typeSlug !== 'graduates' || isGraduateEditor;
  const pageTitle = isGraduateEditor ? 'Edit Graduate List' : title;

  const generatePassword = async (participant) => {
    try {
      const data = await participantDirectoryService.generatePassword(
        typeSlug,
        selectedEventId,
        participant.eventparticipant_id
      );
      setCredential(data);
      setParticipants(current => current.map(item => (
        item.eventparticipant_id === participant.eventparticipant_id
          ? { ...item, has_login: true }
          : item
      )));
    } catch (err) {
      setError(err.message || 'Could not generate password');
    }
  };

  const showCredential = async (participant) => {
    try {
      const data = await participantDirectoryService.getCredential(
        typeSlug,
        selectedEventId,
        participant.eventparticipant_id
      );
      setCredential(data);
    } catch (err) {
      setError(err.message || 'Password has not been generated for this participant');
    }
  };

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-50 dark:bg-zinc-950 transition-all duration-500">
      <AdminHeader
        title={pageTitle}
        subtitle={subtitle || 'Directory of assigned graduates and guests.'}
        setIsOpen={setIsSidebarOpen}
        user={user}
      />

      <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden mb-8">
        <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
          <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">Select Event</h2>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">Assigned participants are loaded</p>
        </div>

        <div className="p-6 md:p-8">
          {/* 
          <div>
            <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400 mb-2">
              Filter by Status (DB)
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all capitalize"
            >
              <option value="all">All Statuses (Default)</option>
              {availableStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          */}
          <select
            value={selectedEventId}
            onChange={(event) => setSelectedEventId(event.target.value)}
            disabled={loadingEvents}
            className="w-full max-w-2xl px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
          >
            <option value="">{loadingEvents ? 'Loading events...' : 'Select an event'}</option>
            {events.map(event => (
              <option key={event.id} value={event.id}>
                {event.event_name} - {formatDate(event.event_date)} ({event.status || 'N/A'})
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

      {successMessage && (
        <div className="mb-8 rounded-lg border border-secondary/20 bg-secondary/10 px-6 py-4 text-sm font-bold text-secondary shadow-sm">
          {successMessage}
        </div>
      )}

      {selectedEventId && (
        <section className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 md:px-8 py-7 border-b border-zinc-100 dark:border-zinc-800">
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">{selectedEvent?.event_name || title}</h2>
            <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.2em] mt-2">
              {selectedEvent ? `${formatDate(selectedEvent.event_date)} / ${selectedEvent.location}` : 'Selected event'}
            </p>
          </div>

          {loadingParticipants ? (
            <div className="py-24 flex flex-col items-center gap-4">
              <div className="w-10 h-10 rounded-full border-[3px] border-primary border-t-transparent animate-spin"></div>
              <span className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.2em]">Loading participants</span>
            </div>
          ) : (
            <>
            <div className="px-6 md:px-8 py-5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/20">
              <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 mb-2">
                Search
              </label>
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Name, Student ID / User ID, or email"
                className="w-full max-w-2xl px-5 py-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-sm font-bold text-zinc-800 dark:text-zinc-100 outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-800/40">
                    <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Name</th>
                    <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Email</th>
                    <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">{usernameLabel}</th>
                    <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">GPA</th>
                    {typeMeta?.table_name === 'students' && (
                      <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Issues</th>
                    )}
                    <th className="px-6 md:px-8 py-5 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {participants.length === 0 ? (
                    <tr>
                      <td colSpan={typeMeta?.table_name === 'students' ? 6 : 5} className="py-20 text-center text-sm text-zinc-400">
                        <p className="font-semibold text-base mb-1">No participants found.</p>
                        <p className="text-xs opacity-80">Ensure graduates or guests are assigned to this event.</p>
                      </td>
                    </tr>
                  ) : participants.map(participant => (
                    <tr key={participant.eventparticipant_id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-6 md:px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-primary dark:text-primary flex items-center justify-center text-xs font-black">
                            {getInitials(participant.full_name)}
                          </div>
                          <div>
                            <span className="block text-sm font-black text-zinc-900 dark:text-white">{participant.full_name}</span>
                            <span className={`inline-flex mt-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border ${
                              participant.status === 'eligible'
                                ? 'bg-secondary/10 text-secondary border-secondary/20'
                                : 'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
                            }`}>
                              {participant.status === 'eligible' ? 'Eligible' : 'Non-eligible'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 md:px-8 py-5 text-sm font-bold text-zinc-500 dark:text-zinc-400">
                        {participant.email || 'Not stored'}
                      </td>
                      <td className="px-6 md:px-8 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">
                        {participant.username}
                      </td>
                      <td className="px-6 md:px-8 py-5 text-sm font-black text-zinc-700 dark:text-zinc-200">
                        {participant.gpa ?? 'Not stored'}
                      </td>
                      {typeMeta?.table_name === 'students' && (
                        <td className="px-6 md:px-8 py-5">
                          <div className="flex flex-wrap gap-2">
                            {participant.has_finance_issue && (
                              <span className="px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest bg-secondary/10 text-secondary border border-secondary/20">
                                Finance
                              </span>
                            )}
                            {participant.has_exam_issue && (
                              <span className="px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest bg-secondary/10 text-secondary border border-secondary/20">
                                Exam
                              </span>
                            )}
                            {!participant.has_finance_issue && !participant.has_exam_issue && (
                              <span className="text-xs font-bold text-zinc-400">None</span>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-6 md:px-8 py-5">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedParticipantId(participant.eventparticipant_id)}
                            className="px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-[11px] font-black uppercase tracking-widest hover:opacity-90 transition-opacity"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingParticipantId(participant.eventparticipant_id)}
                            className={`px-4 py-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-200 text-[11px] font-black uppercase tracking-widest hover:text-primary transition-colors ${canEditProfiles ? '' : 'hidden'}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => showCredential(participant)}
                            className="px-4 py-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-200 text-[11px] font-black uppercase tracking-widest hover:text-primary transition-colors"
                          >
                            Show
                          </button>
                          <button
                            type="button"
                            onClick={() => generatePassword(participant)}
                            className="px-4 py-2.5 rounded-lg bg-primary text-white text-[11px] font-black uppercase tracking-widest hover:bg-primary transition-colors"
                          >
                            Generate Password
                          </button>
                        </div>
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

      <ParticipantViewModal
        typeSlug={typeSlug}
        eventId={selectedEventId}
        participantId={selectedParticipantId}
        onClose={() => setSelectedParticipantId(null)}
      />
      <PasswordModal credential={credential} onClose={() => setCredential(null)} />
      <EditParticipantModal
        typeSlug={typeSlug}
        eventId={selectedEventId}
        participantId={editingParticipantId}
        onClose={() => setEditingParticipantId(null)}
        onSaved={(result) => {
          setSuccessMessage('Changes saved successfully.');
          setEditingParticipantId(null);
          setRefreshKey(current => current + 1);
        }}
      />
    </div>
  );
};

export default ParticipantDirectory;
