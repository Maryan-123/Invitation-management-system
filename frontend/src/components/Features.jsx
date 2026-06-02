import React from 'react';

const Features = () => {
  const features = [
    {
      id: '01',
      title: 'Invitation Records',
      desc: 'Create and send digital invitations to graduates and guests.',
    },
    {
      id: '02',
      title: 'Seat Planning',
      desc: 'Organize seating by group, role, and event needs.',
    },
    {
      id: '03',
      title: 'QR Entry',
      desc: 'Check invitations quickly for graduates, guests, and VIP guests.',
    },
    {
      id: '04',
      title: 'Event Tools',
      desc: 'Manage events, people, attendance, and reports from one place.',
    }
  ];

  return (
    <section id="features" className="bg-white dark:bg-primary-600 py-28 md:py-36 px-8 md:px-12 transition-colors duration-300 relative overflow-hidden">
      {/* Visual background element */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none opacity-[0.03] dark:opacity-[0.05]">
        <div className="w-full h-full bg-grid-slate-900/[0.1] dark:bg-grid-white/[0.1]"></div>
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-24 gap-12">
          <div className="max-w-2xl space-y-8">
            <div className="inline-flex items-center space-x-3 px-4 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <span className="text-accent-500 dark:text-accent-300 font-black uppercase tracking-[0.3em] text-[9px]">Capabilities</span>
            </div>
            <h2 className="text-5xl md:text-7xl font-black text-slate-900 dark:text-white tracking-tighter uppercase leading-[0.9]">
              Simple <br /> 
              <span className="text-accent-500 dark:text-accent-300">Tools.</span>
            </h2>
          </div>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-xl max-w-md leading-relaxed">
            Easy tools designed to help university teams run graduation events with confidence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, i) => (
            <div key={i} className="group p-8 rounded-xl bg-slate-50 dark:bg-primary-800 border border-slate-200 dark:border-slate-800 hover:border-accent-300 transition-colors duration-300 h-full flex flex-col">
              <div className="text-accent-300 font-black text-5xl transition-colors duration-300 mb-10">
                {f.id}
              </div>
              
              <h3 className="text-xl font-black text-primary-600 dark:text-white mb-6 uppercase">
                {f.title}
              </h3>
              
              <p className="text-slate-500 dark:text-slate-300 text-sm leading-relaxed font-medium mt-auto">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
