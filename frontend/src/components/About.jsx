import React from 'react';

const About = () => {
  return (
    <section id="about" className="bg-zinc-50 dark:bg-zinc-950 py-28 md:py-36 px-8 md:px-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24 items-center">
          
          {/* Narrative Side */}
          <div className="lg:col-span-5 order-2 lg:order-1 space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="space-y-6">
               <div className="flex items-center space-x-4">
                  <div className="w-12 h-[2px] bg-secondary"></div>
                  <h4 className="text-primary dark:text-zinc-400 font-bold uppercase tracking-[0.2em] text-xs">Core Philosophy</h4>
               </div>
               <h2 className="text-4xl md:text-5xl font-bold text-primary dark:text-white leading-[1.1] tracking-tight">
                 Scale your events <br />
                 <span className="text-zinc-400 dark:text-zinc-500 font-light italic">without variables.</span>
               </h2>
               <p className="text-zinc-600 dark:text-zinc-400 text-lg leading-relaxed font-normal">
                  Engineered to orchestrate high-density human experiences with the precision of a digital heartbeat. Institutional milestones deserve a flawless operational canvas.
               </p>
            </div>

            <div className="space-y-10 border-l border-zinc-200 dark:border-zinc-800 pl-8">
               <div className="group relative">
                  <div className="absolute -left-[33px] top-1 w-2 h-2 rounded-full bg-primary ring-4 ring-zinc-50 dark:ring-zinc-950 transition-colors group-hover:bg-secondary"></div>
                  <h5 className="font-bold text-lg text-primary dark:text-white mb-2 tracking-tight">Encrypted Access</h5>
                  <p className="text-zinc-500 dark:text-zinc-400 text-base font-normal leading-relaxed">
                    Zero-trust entry protocols utilizing high-entropy QR authentication for graduates and guests.
                  </p>
               </div>
               <div className="group relative">
                  <div className="absolute -left-[33px] top-1 w-2 h-2 rounded-full bg-primary ring-4 ring-zinc-50 dark:ring-zinc-950 transition-colors group-hover:bg-secondary"></div>
                  <h5 className="font-bold text-lg text-primary dark:text-white mb-2 tracking-tight">Live Synthesis</h5>
                  <p className="text-zinc-500 dark:text-zinc-400 text-base font-normal leading-relaxed">
                    Real-time gate telemetry synchronized across all operational nodes, giving you ultimate control.
                  </p>
               </div>
            </div>
          </div>

          {/* Visual Side */}
          <div className="lg:col-span-7 order-1 lg:order-2 relative animate-in fade-in slide-in-from-right-8 duration-1000">
            {/* Architectural Frame */}
            <div className="relative w-full aspect-[4/3] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden group">
              
              {/* Abstract layout lines to look like an interface blueprint */}
              <div className="absolute inset-0 p-8 flex flex-col justify-between">
                <div className="w-full flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <div>
                      <div className="w-24 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full mb-2"></div>
                      <div className="w-16 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full"></div>
                    </div>
                  </div>
                  <div className="w-8 h-8 rounded-full border-2 border-secondary/50 flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-secondary"></div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="w-full h-12 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800 flex items-center px-4 space-x-4 transform transition-transform group-hover:translate-x-2">
                    <div className="w-4 h-4 rounded-sm bg-primary/20"></div>
                    <div className="w-1/3 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full"></div>
                  </div>
                  <div className="w-full h-12 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800 flex items-center px-4 space-x-4 transform transition-transform group-hover:translate-x-4">
                    <div className="w-4 h-4 rounded-sm bg-primary/20"></div>
                    <div className="w-1/2 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full"></div>
                  </div>
                  <div className="w-full h-12 bg-white dark:bg-zinc-800 rounded-lg shadow-sm border border-secondary/30 flex items-center px-4 space-x-4 transform transition-transform group-hover:translate-x-6 relative overflow-hidden">
                    <div className="absolute left-0 top-0 h-full w-1 bg-secondary"></div>
                    <div className="w-4 h-4 rounded-sm bg-secondary/20"></div>
                    <div className="w-2/3 h-2 bg-primary/40 dark:bg-primary/60 rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Overlapping Badge */}
            <div className="absolute -bottom-8 -left-8 bg-primary text-white p-6 rounded-xl shadow-2xl border border-primary/20 max-w-xs transform group-hover:-translate-y-2 transition-transform duration-500">
              <div className="flex items-center space-x-4 mb-3">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary"></span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/80">System Online</span>
              </div>
              <p className="text-sm font-medium leading-relaxed">
                Zero operational friction. Absolute administrative clarity.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
