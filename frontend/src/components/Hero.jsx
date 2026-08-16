import React from 'react';
import { ArrowRight, CheckCircle2, QrCode, ShieldCheck, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const navigate = useNavigate();

  const stats = [
    { label: 'Invitation control', value: 'QR' },
    { label: 'Staff portals', value: '4' },
    { label: 'Live operations', value: 'Real-time' },
  ];

  return (
    <section className="min-h-screen bg-zinc-50 pt-24 dark:bg-zinc-950">
      <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <ShieldCheck size={15} className="text-secondary" />
            Secure graduation ceremony operations
          </div>
          <h1 className="max-w-3xl text-4xl font-black leading-tight text-zinc-950 dark:text-white sm:text-5xl lg:text-6xl">
            Manage invitations, seating, clearance, and attendance from one system.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-zinc-600 dark:text-zinc-400 sm:text-lg">
            A practical graduation management platform for admins, finance staff, exam staff, gate teams, and participants.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90"
            >
              Open Staff Portal <ArrowRight size={17} />
            </button>
            <button
              onClick={() => document.querySelector('#features')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex h-12 items-center justify-center rounded-md border border-zinc-300 px-5 text-sm font-bold text-zinc-800 hover:bg-white dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
            >
              View Features
            </button>
          </div>

          <div className="mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((item) => (
              <div key={item.label} className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <p className="text-xl font-black text-zinc-950 dark:text-white">{item.value}</p>
                <p className="mt-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="University Logo" className="h-12 w-12 object-contain" />
              <div>
                <p className="text-sm font-black text-zinc-950 dark:text-white">Ceremony Dashboard</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Operational snapshot</p>
              </div>
            </div>
            <span className="rounded-md bg-secondary/10 px-2 py-1 text-xs font-bold text-secondary">Active</span>
          </div>

          <div className="mt-4 grid gap-3">
            {[
              { icon: QrCode, title: 'Digital invitations', detail: 'QR tokens generated and tracked' },
              { icon: UsersRound, title: 'Participant clearance', detail: 'Finance and exam issue routing' },
              { icon: CheckCircle2, title: 'Attendance scanning', detail: 'Gate validation and live reports' },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.title} className="flex items-center gap-4 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
                  <div className="grid h-11 w-11 place-items-center rounded-md bg-primary/10 text-primary dark:bg-primary/20 dark:text-white">
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-950 dark:text-white">{row.title}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{row.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
