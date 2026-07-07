import React from 'react';

const Features = () => {
  const features = [
    {
      id: '01',
      title: 'Invitation Records',
      desc: 'Create, track, and securely send digital invitations to your graduates and VIP guests with full audit trails.',
      colSpan: 'lg:col-span-2',
      theme: 'primary'
    },
    {
      id: '02',
      title: 'Seat Planning',
      desc: 'Intelligent seating matrix to organize zones by group, priority, and special event requirements.',
      colSpan: 'lg:col-span-1',
      theme: 'white'
    },
    {
      id: '03',
      title: 'QR Entry',
      desc: 'High-speed encrypted QR scanning for zero-friction entry at the gates.',
      colSpan: 'lg:col-span-1',
      theme: 'white'
    },
    {
      id: '04',
      title: 'Live Event Telemetry',
      desc: 'Monitor real-time attendance, manage sudden seating changes, and generate instant executive reports all from a single dashboard.',
      colSpan: 'lg:col-span-2',
      theme: 'secondary'
    }
  ];

  return (
    <section id="features" className="bg-white dark:bg-zinc-900 py-28 md:py-36 px-8 md:px-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-20 gap-8">
          <div className="max-w-2xl space-y-6">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary dark:text-white tracking-tight">
              Powerful tools, <br className="hidden md:block" />
              <span className="text-zinc-400 dark:text-zinc-500 font-light italic">simplified operations.</span>
            </h2>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 font-medium text-lg max-w-sm leading-relaxed">
            Everything your team needs to confidently orchestrate high-profile graduation ceremonies without the chaos.
          </p>
        </div>

        {/* Bento Box Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div 
              key={i} 
              className={`group relative overflow-hidden rounded-2xl p-8 md:p-10 transition-all duration-500 hover:-translate-y-1 ${f.colSpan} ${
                f.theme === 'primary' 
                  ? 'bg-primary text-white shadow-xl shadow-primary/10 border border-primary' 
                  : f.theme === 'secondary'
                  ? 'bg-secondary text-white shadow-xl shadow-secondary/10 border border-secondary'
                  : 'bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-primary dark:text-white hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-lg'
              }`}
            >
              {/* Decorative accent for non-colored cards */}
              {f.theme === 'white' && (
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 dark:bg-primary/10 rounded-full blur-2xl transform translate-x-1/2 -translate-y-1/2 group-hover:scale-150 transition-transform duration-700"></div>
              )}

              <div className={`text-5xl font-black mb-8 ${f.theme === 'white' ? 'text-zinc-200 dark:text-zinc-800' : 'text-white/20'}`}>
                {f.id}
              </div>
              
              <h3 className="text-2xl font-bold mb-4 tracking-tight">
                {f.title}
              </h3>
              
              <p className={`text-base leading-relaxed ${f.theme === 'white' ? 'text-zinc-600 dark:text-zinc-400' : 'text-white/80'} max-w-md`}>
                {f.desc}
              </p>

              <div className="mt-8 flex items-center space-x-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-2 group-hover:translate-y-0">
                <span className={`text-sm font-semibold ${f.theme === 'white' ? 'text-primary dark:text-white' : 'text-white'}`}>Explore capability</span>
                <svg className={`w-4 h-4 ${f.theme === 'white' ? 'text-secondary' : 'text-white'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
