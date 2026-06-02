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
  Users
} from 'lucide-react';
import AdminHeader from '../components/AdminHeader';
import { dashboardService } from '../services/api';

const StatCard = ({ label, value, icon, helper }) => (
  <div className="rounded-lg bg-white dark:bg-primary-600 border border-slate-200 dark:border-slate-800 p-5 shadow-premium">
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{label}</p>
        <h3 className="text-3xl font-black text-slate-950 dark:text-white tracking-tight">
          {typeof value === 'number' ? value.toLocaleString() : value ?? 0}
        </h3>
      </div>
      <div className="h-11 w-11 rounded-lg bg-primary-50 dark:bg-slate-800 text-primary-600 dark:text-accent-300 flex items-center justify-center">
        {React.createElement(icon, { size: 21, strokeWidth: 2.2 })}
      </div>
    </div>
    {helper && <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">{helper}</p>}
  </div>
);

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
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="relative w-20 h-20 mb-8">
          <div className="absolute inset-0 rounded-full border-4 border-slate-200 dark:border-slate-800"></div>
          <div className="absolute inset-0 rounded-full border-4 border-accent-300 border-t-transparent animate-spin"></div>
        </div>
        <p className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Loading dashboard</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 min-h-screen bg-primary-50 dark:bg-primary-800">
      <AdminHeader
        title="Dashboard"
        subtitle="Key graduation updates in one place"
        setIsOpen={setIsSidebarOpen}
        user={user}
      />

      {error && (
        <div className="mb-8 p-5 rounded-lg bg-white dark:bg-primary-600 border border-accent-300/60 flex items-center space-x-4 text-primary-600 dark:text-accent-300">
          <AlertCircle size={22} />
          <p className="font-bold">{error}</p>
        </div>
      )}

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <StatCard label="Active Events" value={metrics.active_events} icon={Calendar} helper="Open ceremonies" />
        <StatCard label="Graduates" value={metrics.graduates} icon={Award} helper="Listed graduates" />
        <StatCard label="Guests" value={metrics.guests} icon={Users} helper="Listed guests" />
        <StatCard label="VIP Guests" value={metrics.vip_guests} icon={Star} helper="Special guests" />
        <StatCard label="Checked In" value={metrics.total_attended} icon={CheckCircle} helper="Marked present" />
        <StatCard label="Finished Events" value={metrics.finished_events} icon={Clock} helper="Closed ceremonies" />
      </section>

      <div className="grid xl:grid-cols-[1.35fr_0.9fr] gap-6 mb-8">
        <section className="rounded-lg bg-white dark:bg-primary-600 border border-slate-200 dark:border-slate-800 shadow-premium overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-slate-950 dark:text-white">Graduation Statistics</h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">Simple totals for the current records</p>
            </div>
            <ClipboardList className="text-accent-400" size={22} />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Participants</p>
              <p className="mt-2 text-3xl font-black">{metrics.total_participants?.toLocaleString() || 0}</p>
            </div>
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Invitations Sent</p>
              <p className="mt-2 text-3xl font-black">{metrics.total_invitations_sent?.toLocaleString() || 0}</p>
            </div>
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Attendance Rate</p>
              <p className="mt-2 text-3xl font-black">{metrics.attendance_rate || 0}%</p>
            </div>
            <div className="p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Top Event Count</p>
              <p className="mt-2 text-3xl font-black">{summary.highest_count || 0}</p>
            </div>
          </div>
          <div className="px-6 py-5 bg-slate-50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Most Attended Event</p>
            <p className="text-base font-black text-slate-950 dark:text-white">{summary.highest_attended_event || 'Not available'}</p>
          </div>
        </section>

        <section className="rounded-lg bg-primary-600 text-white border border-slate-800 shadow-premium overflow-hidden">
          <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black">Important Notices</h2>
              <p className="text-xs font-semibold text-slate-300 mt-1">Items to review today</p>
            </div>
            <Bell className="text-accent-300" size={22} />
          </div>
          <div className="p-6 space-y-4">
            <div className="rounded-lg bg-white/8 border border-white/10 p-4">
              <p className="text-xs font-bold text-accent-300 uppercase tracking-wider">Attendance</p>
              <p className="mt-1 text-sm font-semibold text-slate-200">{metrics.total_attended || 0} people have been checked in.</p>
            </div>
            <div className="rounded-lg bg-white/8 border border-white/10 p-4">
              <p className="text-xs font-bold text-accent-300 uppercase tracking-wider">Events</p>
              <p className="mt-1 text-sm font-semibold text-slate-200">{metrics.active_events || 0} active events need normal monitoring.</p>
            </div>
            <button className="w-full flex items-center justify-center space-x-3 py-3.5 rounded-lg bg-accent-300 text-primary-600 font-black text-xs uppercase tracking-wider hover:bg-accent-400 transition-colors">
              <span>View Full Report</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      </div>

      <div className="grid xl:grid-cols-[1fr_360px] gap-6">
        <section className="rounded-lg bg-white dark:bg-primary-600 border border-slate-200 dark:border-slate-800 shadow-premium overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-lg font-black tracking-tight">Recent Activities</h2>
          </div>
          <div className="p-6 space-y-3">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-primary-600 dark:text-accent-300">
                    <Activity size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{activity.description}</p>
                    <p className="text-xs font-semibold text-slate-500 mt-1">
                      By {activity.performed_by} - {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm font-bold text-slate-500 text-center py-6">No recent activities found.</p>
            )}
          </div>
        </section>

        <section className="rounded-lg bg-white dark:bg-primary-600 border border-slate-200 dark:border-slate-800 shadow-premium overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-lg font-black tracking-tight">Quick Actions</h2>
          </div>
          <div className="p-6 space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <Calendar className="text-primary-600 dark:text-accent-300" size={20} />
              <div>
                <p className="text-sm font-black">Review events</p>
                <p className="text-xs font-semibold text-slate-500">Check active and finished events.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <Send className="text-primary-600 dark:text-accent-300" size={20} />
              <div>
                <p className="text-sm font-black">Check invitations</p>
                <p className="text-xs font-semibold text-slate-500">Review sent and pending invitations.</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-4">
              <CheckCircle className="text-primary-600 dark:text-accent-300" size={20} />
              <div>
                <p className="text-sm font-black">Track attendance</p>
                <p className="text-xs font-semibold text-slate-500">See check-in progress.</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
