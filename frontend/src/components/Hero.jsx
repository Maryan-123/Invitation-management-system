import React from 'react';
import { ArrowRight, CheckCircle2, QrCode, ShieldCheck, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const navigate = useNavigate();

  const stats = [
    { label: 'Invitation control', value: 'QR', accent: 'primary' },
    { label: 'Staff portals', value: '4', accent: 'secondary' },
    { label: 'Live operations', value: 'Real-time', accent: 'primary' },
  ];

  return (
    <section className="relative min-h-screen overflow-hidden pt-24">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/[0.04] via-white to-secondary/[0.06] dark:from-primary/20 dark:via-[#0f1a3d] dark:to-secondary/10" />
      <div className="absolute right-0 top-24 -z-10 h-72 w-72 rounded-full bg-secondary/10 blur-3xl" />
      <div className="absolute bottom-20 left-0 -z-10 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

      <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-secondary/25 bg-secondary/10 px-4 py-2 text-xs font-bold text-secondary">
            <ShieldCheck size={15} />
            Secure graduation ceremony operations
          </div>

          <h1 className="max-w-3xl text-4xl font-black leading-[1.08] sm:text-5xl lg:text-6xl">
            <span className="text-primary dark:text-white">Graduation Invitation</span>
            <br />
            <span className="text-secondary">Management System</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-primary/70 dark:text-white/70 sm:text-lg">
            A unified platform for Jamhuriya University of Science and Technology — manage invitations,
            seating, clearance, and attendance from one secure system.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-sm font-bold text-white shadow-lg shadow-secondary/25 transition-all hover:bg-secondary/90 hover:shadow-xl"
            >
              Open Staff Portal <ArrowRight size={17} />
            </button>
            <button
              onClick={() => document.querySelector('#features')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex h-12 items-center justify-center rounded-xl border-2 border-primary/20 px-6 text-sm font-bold text-primary transition-colors hover:border-primary hover:bg-primary/5 dark:border-white/20 dark:text-white dark:hover:border-white dark:hover:bg-white/5"
            >
              View Features
            </button>
          </div>

          <div className="mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((item) => (
              <div
                key={item.label}
                className={`rounded-xl border p-4 ${
                  item.accent === 'secondary'
                    ? 'border-secondary/20 bg-secondary/5'
                    : 'border-primary/15 bg-primary/5'
                }`}
              >
                <p
                  className={`text-xl font-black ${
                    item.accent === 'secondary' ? 'text-secondary' : 'text-primary dark:text-white'
                  }`}
                >
                  {item.value}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary/60 dark:text-white/60">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-primary/20 to-secondary/20 blur-2xl" />
          <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-2xl shadow-primary/10 dark:border-white/10 dark:bg-[#152456]">
            <div className="bg-gradient-to-r from-primary to-primary/90 px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src="/logo.png" alt="JUST Logo" className="h-12 w-12 rounded-lg bg-white/10 object-contain p-1" />
                  <div>
                    <p className="text-sm font-black text-white">Ceremony Dashboard</p>
                    <p className="text-xs text-white/70">Operational snapshot</p>
                  </div>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-white">Active</span>
              </div>
            </div>

            <div className="grid gap-3 p-5">
              {[
                { icon: QrCode, title: 'Digital invitations', detail: 'QR tokens generated and tracked', color: 'primary' },
                { icon: UsersRound, title: 'Participant clearance', detail: 'Finance and exam issue routing', color: 'secondary' },
                { icon: CheckCircle2, title: 'Attendance scanning', detail: 'Gate validation and live reports', color: 'primary' },
              ].map((row) => {
                const Icon = row.icon;
                const isGreen = row.color === 'secondary';
                return (
                  <div
                    key={row.title}
                    className={`flex items-center gap-4 rounded-xl border p-4 ${
                      isGreen ? 'border-secondary/20 bg-secondary/5' : 'border-primary/10 bg-primary/[0.03]'
                    }`}
                  >
                    <div
                      className={`grid h-11 w-11 place-items-center rounded-xl ${
                        isGreen ? 'bg-secondary text-white' : 'bg-primary text-white'
                      }`}
                    >
                      <Icon size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary dark:text-white">{row.title}</p>
                      <p className="text-xs text-primary/60 dark:text-white/60">{row.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
