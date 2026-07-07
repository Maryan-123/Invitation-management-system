import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Calendar,
  CheckCircle,
  ClipboardList,
  Clock,
  Send,
  Star,
  Users,
  TrendingUp,
  Zap,
} from 'lucide-react';
import AdminHeader from '../components/AdminHeader';
import { dashboardService } from '../services/api';

/* ─── Stat Card Variants ─────────────────────────────────────────────────── */

/** Hero card — Primary Blue, large number, white text */
const HeroStatCard = ({ label, value, icon: Icon, helper }) => (
  <div className="relative rounded-xl bg-primary text-white p-6 overflow-hidden flex flex-col justify-between min-h-[140px]">
    <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/5" />
    <div className="absolute -bottom-8 -left-4 w-28 h-28 rounded-full bg-white/5" />
    <div className="relative z-10 flex items-start justify-between">
      <p className="text-xs font-semibold text-white/70 uppercase tracking-widest">{label}</p>
      <div className="p-2 rounded-lg bg-white/10 text-secondary">
        <Icon size={18} strokeWidth={2} />
      </div>
    </div>
    <div className="relative z-10 mt-4">
      <p className="text-4xl font-bold text-white tracking-tight">
        {typeof value === 'number' ? value.toLocaleString() : value ?? 0}
      </p>
      {helper && <p className="text-xs text-white/60 mt-1 font-medium">{helper}</p>}
    </div>
  </div>
);

/** Standard card — flat surface, colored accent dot */
const StatCard = ({ label, value, icon: Icon, helper, accent = 'blue' }) => (
  <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between min-h-[120px]">
    <div className="flex items-start justify-between mb-3">
      <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest">{label}</p>
      <div className={`p-2 rounded-lg ${accent === 'green' ? 'bg-secondary/10 text-secondary' : 'bg-primary/8 text-primary dark:bg-primary/20 dark:text-primary'}`}>
        <Icon size={16} strokeWidth={2} />
      </div>
    </div>
    <div>
      <p className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
        {typeof value === 'number' ? value.toLocaleString() : value ?? 0}
      </p>
      {helper && <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">{helper}</p>}
    </div>
  </div>
);

/* ─── Main Component ─────────────────────────────────────────────────────── */
const AdminDashboard = ({ user, setIsSidebarOpen }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const overview = await dashboardService.getOverview();
        if (isMounted) setData(overview);
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load dashboard data');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 300000);
    return () => { isMounted = false; clearInterval(interval); };
  }, []);

  const metrics = data?.metrics || {};
  const summary = data?.summary || {};
  const recentActivities = data?.recent_activity || [];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="relative w-16 h-16 mb-6">
          <div className="absolute inset-0 rounded-full border-4 border-zinc-200 dark:border-zinc-800" />
          <div className="absolute inset-0 rounded-full border-4 border-secondary border-t-transparent animate-spin" />
        </div>
        <p className="text-sm font-semibold text-zinc-400 uppercase tracking-widest">Loading dashboard</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-5 md:p-8 space-y-6">

      {/* ── Page Header ── */}
      <AdminHeader
        title="Dashboard"
        subtitle="Graduation management overview"
        setIsOpen={setIsSidebarOpen}
        user={user}
      />

      {/* ── Error Banner ── */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 flex items-center space-x-3 text-red-700 dark:text-red-400">
          <AlertCircle size={18} />
          <p className="text-sm font-semibold">{error}</p>
        </div>
      )}

      {/* ── Key Metrics: 1 hero + 5 supporting ── */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Hero — most important metric */}
          <div className="col-span-2 sm:col-span-1 lg:col-span-2">
            <HeroStatCard
              label="Active Events"
              value={metrics.active_events}
              icon={Calendar}
              helper="Currently running ceremonies"
            />
          </div>
          {/* Supporting cards */}
          <StatCard label="Graduates" value={metrics.graduates} icon={Award} helper="Registered" accent="blue" />
          <StatCard label="Guests" value={metrics.guests} icon={Users} helper="Registered" accent="blue" />
          <StatCard label="Checked In" value={metrics.total_attended} icon={CheckCircle} helper="Present today" accent="green" />
          <StatCard label="Finished Events" value={metrics.finished_events} icon={Clock} helper="Completed" accent="blue" />
        </div>
      </section>

      {/* ── Main Content: Stats panel + Notices ── */}
      <section className="grid xl:grid-cols-[1fr_320px] gap-5">

        {/* Left: Graduation Stats — flat, divided layout */}
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Graduation Statistics</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Totals for the current academic records</p>
            </div>
            <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
              <ClipboardList size={18} strokeWidth={2} />
            </div>
          </div>

          {/* 4 inline stat cells — divided by borders, not shadows */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-100 dark:divide-zinc-800">
            <div className="px-6 py-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2">Participants</p>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{metrics.total_participants?.toLocaleString() || 0}</p>
            </div>
            <div className="px-6 py-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2">Invitations Sent</p>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{metrics.total_invitations_sent?.toLocaleString() || 0}</p>
            </div>
            <div className="px-6 py-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2">Attendance Rate</p>
              <div className="flex items-end gap-2">
                <p className="text-3xl font-bold text-zinc-900 dark:text-white">{metrics.attendance_rate || 0}%</p>
                <span className="mb-1 flex items-center text-secondary text-xs font-semibold">
                  <TrendingUp size={13} className="mr-0.5" /> Live
                </span>
              </div>
            </div>
            <div className="px-6 py-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2">Top Event Count</p>
              <p className="text-3xl font-bold text-zinc-900 dark:text-white">{summary.highest_count || 0}</p>
            </div>
          </div>

          {/* Footer highlight */}
          <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-800/40 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-1">Most Attended Event</p>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">{summary.highest_attended_event || 'Not available'}</p>
            </div>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-secondary/10 text-secondary">
              Top Event
            </span>
          </div>
        </div>

        {/* Right: Notices — Primary Blue panel */}
        <div className="rounded-xl bg-primary text-white overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Important Notices</h2>
              <p className="text-[11px] text-white/60 mt-0.5">Items requiring attention</p>
            </div>
            <Bell size={18} className="text-secondary" strokeWidth={2} />
          </div>
          <div className="p-5 space-y-3 flex-1">
            <div className="rounded-lg bg-white/8 border border-white/10 px-4 py-3">
              <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">Attendance</p>
              <p className="text-sm text-white/80 font-medium">{metrics.total_attended || 0} people have been checked in.</p>
            </div>
            <div className="rounded-lg bg-white/8 border border-white/10 px-4 py-3">
              <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mb-1">Events</p>
              <p className="text-sm text-white/80 font-medium">{metrics.active_events || 0} active events need monitoring.</p>
            </div>
          </div>
          <div className="px-5 pb-5">
            <button className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary text-primary font-semibold text-sm hover:bg-secondary/90 transition-colors">
              <span>View Full Report</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* ── Bottom: Activity feed + Quick actions ── */}
      <section className="grid xl:grid-cols-[1fr_300px] gap-5">

        {/* Recent Activity — clean rows, no card-in-card */}
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Recent Activity</h2>
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">Live feed</span>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 px-6 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-primary flex-shrink-0 mt-0.5">
                    <Activity size={14} strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-snug">{activity.description}</p>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                      {activity.performed_by} · {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="px-6 py-10 text-center">
                <p className="text-sm text-zinc-400 dark:text-zinc-500">No recent activities found.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions — distinct from activity, simple list */}
        <div className="rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
            <Zap size={15} className="text-secondary" strokeWidth={2} />
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Quick Actions</h2>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {[
              { icon: Calendar, label: 'Review Events', sub: 'Check active and finished events' },
              { icon: Send, label: 'Check Invitations', sub: 'Review sent and pending invitations' },
              { icon: CheckCircle, label: 'Track Attendance', sub: 'See check-in progress for events' },
              { icon: Users, label: 'Manage Participants', sub: 'Graduates, guests and VIP guests' },
            ].map(({ icon: Icon, label, sub }) => (
              <button
                key={label}
                className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-left transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/8 dark:bg-primary/20 flex items-center justify-center text-primary flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                  <Icon size={14} strokeWidth={2} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{label}</p>
                  <p className="text-xs text-zinc-400 dark:text-zinc-500 truncate">{sub}</p>
                </div>
                <ArrowRight size={13} className="text-zinc-300 dark:text-zinc-600 flex-shrink-0 group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
};

export default AdminDashboard;
