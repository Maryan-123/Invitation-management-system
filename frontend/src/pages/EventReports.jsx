import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  Mail,
  Search,
  Send,
  Ticket,
  UserCheck,
  Users,
  PieChart as PieChartIcon,
  BarChart3,
  LineChart as LineChartIcon
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import AdminHeader from '../components/AdminHeader';
import { reportService } from '../services/api';

const PIE_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];

const formatDateTime = (value) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const displayValue = (value) => {
  if (value === null || value === undefined || value === '') return 'Not available';
  if (value instanceof Date) return formatDateTime(value);
  return String(value);
};

const StatCard = ({ label, value, icon: Icon, tone = 'primary' }) => {
  const toneClass = {
    primary: 'bg-zinc-50 text-primary border-primary-100 dark:bg-zinc-950/20 dark:text-primary dark:border-primary/40',
    success: 'bg-secondary/10 text-secondary border-secondary/20 dark:bg-secondary/20 dark:text-secondary dark:border-secondary/40',
    neutral: 'bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-zinc-800/50 dark:text-zinc-200 dark:border-zinc-700'
  };

  return (
    <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">{label}</p>
          <p className="mt-3 text-2xl font-black text-zinc-900 dark:text-white">{Number(value || 0).toLocaleString()}</p>
        </div>
        <div className={`h-11 w-11 rounded-lg border flex items-center justify-center ${toneClass[tone]}`}>
          <Icon size={20} strokeWidth={2.4} />
        </div>
      </div>
    </div>
  );
};

const Table = ({ title, rows, columns, onView }) => (
  <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
    <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
      <div>
        <h3 className="text-lg font-black text-zinc-900 dark:text-white">{title}</h3>
        <p className="mt-1 text-xs font-bold text-zinc-400">{rows.length.toLocaleString()} records</p>
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-zinc-50 dark:bg-zinc-800/40">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className="px-5 py-4 text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">
                {column.label}
              </th>
            ))}
            <th className="px-5 py-4 text-right text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">View</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length + 1} className="px-5 py-14 text-center text-sm font-bold text-zinc-400">
                No records found for this table.
              </td>
            </tr>
          ) : rows.map((row, index) => (
            <tr key={`${row.id || row.eventparticipant_id || row.attendance_id || index}`} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
              {columns.map((column) => (
                <td key={column.key} className="px-5 py-4 text-sm font-bold text-zinc-600 dark:text-zinc-300">
                  {column.render ? column.render(row) : displayValue(row[column.key])}
                </td>
              ))}
              <td className="px-5 py-4 text-right">
                <button
                  type="button"
                  onClick={() => onView(row)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-primary hover:border-primary-200"
                  aria-label="View details"
                >
                  <Eye size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const DetailsModal = ({ record, onClose }) => {
  if (!record) return null;
  const entries = Object.entries(record).filter(([, value]) => value !== null && value !== undefined && value !== '');

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/60 px-4">
      <div className="w-full max-w-3xl max-h-[86vh] overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl">
        <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Record Details</p>
            <h3 className="text-xl font-black text-zinc-900 dark:text-white">{record.full_name || record.name || record.id || 'Details'}</h3>
          </div>
          <button type="button" onClick={onClose} className="h-10 w-10 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500">X</button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[68vh] grid sm:grid-cols-2 gap-4">
          {entries.map(([key, value]) => (
            <div key={key} className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40 p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-zinc-400">{key.replaceAll('_', ' ')}</p>
              <p className="mt-2 text-sm font-black text-zinc-900 dark:text-white break-words">
                {key.includes('date') || key.includes('time') || key.includes('scanned_at') || key.includes('created_at')
                  ? formatDateTime(value)
                  : displayValue(value)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const EventReports = ({ user, setIsSidebarOpen }) => {
  const [events, setEvents] = useState([]);
  const [eventSummaries, setEventSummaries] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [availableStatuses, setAvailableStatuses] = useState([]);
  const [report, setReport] = useState(null);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [error, setError] = useState('');
  const [activeTable, setActiveTable] = useState('participants');
  const [details, setDetails] = useState(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoadingEvents(true);
        setError('');
        const response = await reportService.getEvents(statusFilter);
        const eventsData = response.data || [];
        if (response.statuses && response.statuses.length > 0) {
          setAvailableStatuses(response.statuses);
        }
        setEvents(eventsData);
        // Fetch summary for each event
        const reports = await Promise.all(eventsData.map((e) =>
          reportService.getEventReport(e.id).catch(() => null)
        ));
        const summaries = eventsData.map((e, idx) => {
          const summary = reports[idx]?.summary || {};
          return {
            id: e.id,
            name: e.event_name,
            date: e.event_date,
            status: e.status,
            total_guests_attended: summary.total_guests_attended ?? 0,
            total_graduates_attended: summary.total_graduates_attended ?? 0,
            total_vip_guests_attended: summary.total_vip_guests_attended ?? 0,
          };
        });
        setEventSummaries(summaries);
      } catch (err) {
        setError(err.message || err.error || 'Failed to load events list');
      } finally {
        setLoadingEvents(false);
      }
    };
    loadEvents();
  }, [statusFilter]);

  const loadReport = async (eventId) => {
    if (!eventId) return;
    try {
      setLoadingReport(true);
      setError('');
      setSelectedEventId(eventId);
      const data = await reportService.getEventReport(eventId);
      setReport(data);
      setActiveTable('participants');
    } catch (err) {
      setError(err.message || err.error || 'Failed to generate report for this event');
    } finally {
      setLoadingReport(false);
    }
  };

  const summary = report?.summary || {};
  const lists = report?.lists || {};
  const charts = report?.charts || {};
  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId),
    [events, selectedEventId]
  );

  const tableConfig = {
    participants: {
      title: 'All Participants',
      rows: lists.participants || [],
      columns: [
        { key: 'full_name', label: 'Name' },
        { key: 'participant_type', label: 'Type' },
        { key: 'participant_status', label: 'Eligibility' },
        { key: 'seat_group', label: 'Seat Group' },
        { key: 'attendance_status', label: 'Attendance' }
      ]
    },
    invitations: {
      title: 'Invitations',
      rows: lists.invitations || [],
      columns: [
        { key: 'full_name', label: 'Name' },
        { key: 'participant_type', label: 'Type' },
        { key: 'quantity', label: 'Qty' },
        { key: 'comm_status', label: 'Send Status' },
        { key: 'seat_group', label: 'Seat Group' }
      ]
    },
    attended: {
      title: 'Attended Participants',
      rows: lists.attended || [],
      columns: [
        { key: 'full_name', label: 'Name' },
        { key: 'participant_type', label: 'Type' },
        { key: 'seat_group', label: 'Seat Group' },
        { key: 'scanned_at', label: 'Scan Time', render: (row) => formatDateTime(row.scanned_at) }
      ]
    },
    absent: {
      title: 'Not Yet Attended',
      rows: lists.absent || [],
      columns: [
        { key: 'full_name', label: 'Name' },
        { key: 'participant_type', label: 'Type' },
        { key: 'comm_status', label: 'Invitation Sent' },
        { key: 'seat_group', label: 'Seat Group' }
      ]
    }
  };
  const currentTable = tableConfig[activeTable];

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-100 dark:bg-zinc-950">
      <AdminHeader title="Event Reports" subtitle="Event totals, invitation delivery, and attendance details." setIsOpen={setIsSidebarOpen} user={user} />

      {error && (
        <div className="mt-6 rounded-lg border border-secondary/20 bg-secondary/10 px-5 py-4 text-sm font-bold text-secondary">
          {error}
        </div>
      )}

      {!report && (
        <section className="mt-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-zinc-900 dark:text-white">Select Event</h2>
              <p className="mt-1 text-sm font-bold text-zinc-400">Choose an event to load its report.</p>
            </div>
            <Search size={18} className="text-zinc-400" />
          </div>
          <div className="p-6 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400 mb-2">
                Filter by Status (DB)
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none capitalize"
              >
                <option value="all">All Statuses (Default)</option>
                {availableStatuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400 mb-2">
                Select Event ({events.length} found)
              </label>
              <select
                value={selectedEventId}
                onChange={(event) => loadReport(event.target.value)}
                disabled={loadingEvents}
                className="w-full px-5 py-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold outline-none"
              >
                <option value="">{loadingEvents ? 'Loading events...' : 'Choose an event'}</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.event_name} - {formatDateTime(event.event_date)} ({event.status || 'N/A'})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      )}

      {loadingReport && (
        <div className="py-16 text-center text-[11px] font-black uppercase tracking-[0.2em] text-zinc-400">
          Loading report
        </div>
      )}

      {report && !loadingReport && (
        <div className="mt-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => {
                  setSelectedEventId('');
                  setReport(null);
                }}
                className="mb-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-primary"
              >
                <ArrowLeft size={16} />
                Back to event list
              </button>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-black text-zinc-900 dark:text-white">{summary.name || selectedEvent?.event_name}</h1>
                <span className="px-3 py-1 text-xs font-black uppercase tracking-wider rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700">
                  {report?.event?.status || selectedEvent?.status || 'N/A'}
                </span>
              </div>
              <p className="mt-2 text-sm font-bold text-zinc-500 dark:text-zinc-400">
                <Calendar size={14} className="inline mr-2" />
                {formatDateTime(summary.date || selectedEvent?.event_date)} · {summary.location || selectedEvent?.location || 'Location not available'}
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-5 py-4">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-zinc-400">Attendance Rate</p>
              <p className="mt-1 text-2xl font-black text-primary">{summary.attendance_percentage || 0}%</p>
            </div>
          </div>

          <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Total Participants" value={summary.total_participants} icon={Users} tone="primary" />
            <StatCard label="Total Invitations" value={summary.total_invitations} icon={Ticket} tone="primary" />
            <StatCard label="Total Attended" value={summary.total_attended} icon={UserCheck} tone="success" />
            <StatCard label="Not Attended" value={summary.total_not_attended} icon={Clock} tone="neutral" />
            <StatCard label="Graduates Attended" value={summary.total_graduates_attended} icon={Award} tone="success" />
            <StatCard label="Guests Attended" value={summary.total_guests_attended} icon={CheckCircle} tone="success" />
            <StatCard label="VIP Guests Attended" value={summary.total_vip_guests_attended} icon={CheckCircle} tone="success" />
          </section>

          {/* Event Specific Charts (Pie, Bar, Line) */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* 1. Pie Chart: Participant Type Breakdown for Event */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <PieChartIcon size={16} className="text-primary" />
                    <span>Participant Distribution</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Breakdown for this event</p>
                </div>
              </div>
              <div className="h-64 w-full">
                {(charts.participant_type_pie && charts.participant_type_pie.length > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.participant_type_pie}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {charts.participant_type_pie.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }} />
                      <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-400 font-bold">No participant data available</div>
                )}
              </div>
            </div>

            {/* 2. Bar Chart: Seat Group Breakdown */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <BarChart3 size={16} className="text-primary" />
                    <span>Seat Group Attendance</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Assigned vs Attended per zone</p>
                </div>
              </div>
              <div className="h-64 w-full">
                {(charts.seat_group_bar && charts.seat_group_bar.length > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.seat_group_bar} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#71717a' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#71717a' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <Bar dataKey="Assigned" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Attended" fill="#10B981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-400 font-bold">No seat group data available</div>
                )}
              </div>
            </div>

            {/* 3. Line Chart: Hourly Check-in Timeline */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                    <LineChartIcon size={16} className="text-primary" />
                    <span>Check-in Timeline</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500">Scan volume over time</p>
                </div>
              </div>
              <div className="h-64 w-full">
                {(charts.checkin_timeline_line && charts.checkin_timeline_line.length > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts.checkin_timeline_line} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="time" tick={{ fontSize: 9, fill: '#71717a' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#71717a' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '8px', border: 'none', color: '#fff', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                      <Line type="monotone" dataKey="Checkins" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-400 font-bold">No scan timeline records yet</div>
                )}
              </div>
            </div>

          </section>

          <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm p-5">
            <div className="flex flex-wrap gap-3">
              {Object.entries(tableConfig).map(([key, config]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTable(key)}
                  className={`px-4 py-2.5 rounded-lg text-[11px] font-black uppercase tracking-widest border ${
                    activeTable === key
                      ? 'bg-primary border-primary text-white'
                      : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {config.title}
                </button>
              ))}
            </div>
          </section>

          <Table title={currentTable.title} rows={currentTable.rows} columns={currentTable.columns} onView={setDetails} />
        </div>
      )}

      {!report && !loadingReport && !loadingEvents && (
        <div className="mt-8 space-y-8">
            {eventSummaries.length > 0 && (
              <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {eventSummaries.map((ev) => (
                  <div key={ev.id} className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h3 className="text-base font-black text-zinc-900 dark:text-white line-clamp-1">{ev.name}</h3>
                        <span className="px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700">
                          {ev.status || 'N/A'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-zinc-400 mb-4">{formatDateTime(ev.date)}</p>

                      <div className="grid grid-cols-3 gap-2 bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-lg border border-zinc-100 dark:border-zinc-800/80 mb-4">
                        <div className="text-center">
                          <p className="text-[9px] font-black uppercase text-zinc-400">Graduates</p>
                          <p className="mt-1 text-sm font-black text-zinc-800 dark:text-zinc-200">{ev.total_graduates_attended}</p>
                        </div>
                        <div className="text-center border-x border-zinc-200 dark:border-zinc-800">
                          <p className="text-[9px] font-black uppercase text-zinc-400">Guests</p>
                          <p className="mt-1 text-sm font-black text-zinc-800 dark:text-zinc-200">{ev.total_guests_attended}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-[9px] font-black uppercase text-zinc-400">VIP</p>
                          <p className="mt-1 text-sm font-black text-zinc-800 dark:text-zinc-200">{ev.total_vip_guests_attended}</p>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => loadReport(ev.id)}
                      className="w-full py-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 hover:bg-primary hover:text-white text-zinc-700 dark:text-zinc-200 text-xs font-black uppercase tracking-wider border border-zinc-200 dark:border-zinc-700 transition-colors"
                    >
                      View Report
                    </button>
                  </div>
                ))}
              </section>
            )}
        </div>
      )}

      <DetailsModal record={details} onClose={() => setDetails(null)} />
    </div>
  );
};

export default EventReports;
