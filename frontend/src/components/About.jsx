import React from 'react';

const About = () => {
  return (
    <section id="about" className="relative overflow-hidden bg-white px-8 py-24 dark:bg-[#0f1a3d] md:px-12 md:py-32">
      <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-primary via-secondary to-primary" />

      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-12 lg:gap-24">
          <div className="order-2 space-y-12 lg:order-1 lg:col-span-5">
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-[3px] w-12 bg-secondary" />
                <h4 className="text-xs font-black uppercase tracking-[0.2em] text-primary dark:text-secondary">
                  Core Philosophy
                </h4>
              </div>
              <h2 className="text-4xl font-black leading-[1.1] tracking-tight text-primary dark:text-white md:text-5xl">
                Scale your events
                <br />
                <span className="text-secondary">with precision.</span>
              </h2>
              <p className="text-lg font-normal leading-relaxed text-primary/70 dark:text-white/70">
                Engineered to orchestrate high-density graduation ceremonies with institutional-grade
                reliability. Every milestone deserves a flawless operational canvas.
              </p>
            </div>

            <div className="space-y-10 border-l-2 border-primary/15 pl-8 dark:border-white/10">
              <div className="group relative">
                <div className="absolute -left-[37px] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-white transition-colors group-hover:bg-secondary dark:ring-[#0f1a3d]" />
                <h5 className="mb-2 text-lg font-bold tracking-tight text-primary dark:text-white">
                  Encrypted Access
                </h5>
                <p className="text-base font-normal leading-relaxed text-primary/60 dark:text-white/60">
                  Zero-trust entry protocols utilizing high-entropy QR authentication for graduates and guests.
                </p>
              </div>
              <div className="group relative">
                <div className="absolute -left-[37px] top-1 h-3 w-3 rounded-full bg-secondary ring-4 ring-white transition-colors group-hover:bg-primary dark:ring-[#0f1a3d]" />
                <h5 className="mb-2 text-lg font-bold tracking-tight text-primary dark:text-white">
                  Live Synthesis
                </h5>
                <p className="text-base font-normal leading-relaxed text-primary/60 dark:text-white/60">
                  Real-time gate telemetry synchronized across all operational nodes, giving you ultimate control.
                </p>
              </div>
            </div>
          </div>

          <div className="relative order-1 lg:order-2 lg:col-span-7">
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-primary/[0.03] to-secondary/[0.06] shadow-xl dark:border-white/10 dark:from-primary/20 dark:to-secondary/10">
              <div className="absolute inset-0 flex flex-col justify-between p-8">
                <div className="flex w-full items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
                      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                    </div>
                    <div>
                      <div className="mb-2 h-2 w-24 rounded-full bg-primary/20" />
                      <div className="h-2 w-16 rounded-full bg-secondary/20" />
                    </div>
                  </div>
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-secondary">
                    <div className="h-3 w-3 rounded-full bg-secondary" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex h-12 w-full items-center space-x-4 rounded-xl border border-primary/10 bg-white/80 px-4 transition-transform group-hover:translate-x-2 dark:bg-white/5">
                    <div className="h-4 w-4 rounded-sm bg-primary/30" />
                    <div className="h-2 w-1/3 rounded-full bg-primary/20" />
                  </div>
                  <div className="flex h-12 w-full items-center space-x-4 rounded-xl border border-secondary/20 bg-secondary/5 px-4 transition-transform group-hover:translate-x-4">
                    <div className="h-4 w-4 rounded-sm bg-secondary/40" />
                    <div className="h-2 w-1/2 rounded-full bg-secondary/30" />
                  </div>
                  <div className="relative flex h-12 w-full items-center space-x-4 overflow-hidden rounded-xl border border-primary/20 bg-white px-4 shadow-sm transition-transform group-hover:translate-x-6 dark:bg-white/10">
                    <div className="absolute left-0 top-0 h-full w-1 bg-secondary" />
                    <div className="h-4 w-4 rounded-sm bg-secondary/30" />
                    <div className="h-2 w-2/3 rounded-full bg-primary/40" />
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-8 -left-8 max-w-xs transform rounded-xl border border-secondary/30 bg-secondary p-6 text-white shadow-2xl transition-transform duration-500 group-hover:-translate-y-2">
              <div className="mb-3 flex items-center gap-4">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/90">System Online</span>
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
