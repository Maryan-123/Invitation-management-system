import React from 'react';
import { BarChart3, BookOpen, CreditCard, MailCheck, QrCode, Route, UserCog, UsersRound } from 'lucide-react';

const Features = () => {
  const features = [
    { icon: MailCheck, title: 'Invitation Management', desc: 'Generate, resend, track, and audit invitations for graduates and guests.' },
    { icon: Route, title: 'Seat Assignment', desc: 'Create seat groups and assign participants to organized ceremony zones.' },
    { icon: QrCode, title: 'QR Attendance', desc: 'Validate invitations at the gate and record attendance in real time.' },
    { icon: CreditCard, title: 'Finance Clearance', desc: 'Show only finance issue graduates to finance staff and clear those holds.' },
    { icon: BookOpen, title: 'Exam Clearance', desc: 'Show only exam issue graduates to exam staff and clear academic holds.' },
    { icon: UsersRound, title: 'Participant Portal', desc: 'Let graduates and guests view invitations and request additional passes.' },
    { icon: BarChart3, title: 'Reports', desc: 'Review event capacity, attendance, invitation status, and operational summaries.' },
    { icon: UserCog, title: 'User Roles', desc: 'Route admins, scanners, finance staff, exam staff, and participants to the right tools.' },
  ];

  return (
    <section
      id="features"
      className="relative overflow-hidden bg-gradient-to-b from-primary/[0.03] to-secondary/[0.04] px-4 py-24 dark:from-primary/15 dark:to-secondary/10 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-secondary">Feature Set</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-black text-primary dark:text-white sm:text-4xl">
              Built around the real ceremony workflow.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-7 text-primary/70 dark:text-white/70">
            Each module supports a specific team responsibility, so staff see only the work that belongs to them.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            const isGreen = index % 2 === 1;
            return (
              <article
                key={feature.title}
                className={`group rounded-xl border bg-white p-5 transition-all hover:-translate-y-1 hover:shadow-lg dark:bg-[#152456] ${
                  isGreen
                    ? 'border-secondary/20 hover:border-secondary/40 hover:shadow-secondary/10'
                    : 'border-primary/10 hover:border-primary/25 hover:shadow-primary/10'
                }`}
              >
                <div
                  className={`grid h-11 w-11 place-items-center rounded-xl transition-colors ${
                    isGreen
                      ? 'bg-secondary/10 text-secondary group-hover:bg-secondary group-hover:text-white'
                      : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white dark:text-white'
                  }`}
                >
                  <Icon size={21} />
                </div>
                <h3 className="mt-5 text-base font-black text-primary dark:text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-primary/65 dark:text-white/65">{feature.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;
