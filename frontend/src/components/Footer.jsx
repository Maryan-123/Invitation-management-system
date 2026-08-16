import React from 'react';

const Footer = () => {
  return (
    <footer className="relative overflow-hidden border-t border-primary/10 bg-white px-8 py-20 dark:border-white/10 dark:bg-[#0a1230] md:px-12">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mb-20 grid grid-cols-1 gap-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-24">
          <div className="col-span-1 space-y-6 lg:col-span-2">
            <div className="flex items-center gap-4">
              <img src="/logo.png" alt="JUST Logo" className="h-14 w-auto" />
              <div className="leading-tight">
                <p className="text-sm font-black text-primary dark:text-white">Jamhuriya University</p>
                <p className="text-xs font-bold text-secondary">of Science and Technology (JUST)</p>
              </div>
            </div>
            <p className="max-w-sm text-base font-medium leading-relaxed text-primary/65 dark:text-white/65">
              Helping universities manage graduation events with clear, secure digital tools.
            </p>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-primary dark:text-white">Resources</h4>
            <ul className="space-y-3">
              {['Help Docs', 'API Help', 'System Status'].map((item) => (
                <li key={item}>
                  <a
                    href="#"
                    className="text-xs font-bold uppercase tracking-widest text-primary/50 transition-colors hover:text-secondary dark:text-white/50 dark:hover:text-secondary"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-primary dark:text-white">
              Institutional
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="#about"
                  className="text-xs font-bold uppercase tracking-widest text-primary/50 transition-colors hover:text-secondary dark:text-white/50 dark:hover:text-secondary"
                >
                  Our Vision
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  className="text-xs font-bold uppercase tracking-widest text-primary/50 transition-colors hover:text-secondary dark:text-white/50 dark:hover:text-secondary"
                >
                  Direct Support
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-xs font-bold uppercase tracking-widest text-primary/50 transition-colors hover:text-secondary dark:text-white/50 dark:hover:text-secondary"
                >
                  Legal
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-6 border-t border-primary/10 pt-10 dark:border-white/10 md:flex-row">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary/40 dark:text-white/40">
            &copy; {new Date().getFullYear()} Jamhuriya University of Science and Technology
          </p>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-black uppercase tracking-[0.35em] text-secondary">Secure Access Enabled</span>
            <div className="h-2 w-2 animate-pulse rounded-full bg-secondary" />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 right-0 select-none opacity-[0.03] dark:opacity-[0.06]">
        <span className="text-[12rem] font-black leading-none tracking-tighter text-primary dark:text-white">JUST</span>
      </div>
    </footer>
  );
};

export default Footer;
