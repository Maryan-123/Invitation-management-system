import React from 'react';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-white dark:bg-primary-800 pt-20 transition-colors duration-300 selection:bg-accent-100">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-x-0 top-0 h-px bg-accent-300/50"></div>
        <div className="absolute inset-0 bg-grid-pattern opacity-60 dark:opacity-20"></div>
      </div>

      <div className="max-w-7xl mx-auto px-8 md:px-12 relative z-10 w-full">
        <div className="flex flex-col items-center text-center">
          {/* Status Badge */}
          <div className="inline-flex items-center space-x-3 px-5 py-2.5 rounded-lg bg-slate-50 dark:bg-primary-600 border border-slate-200 dark:border-slate-800 shadow-premium mb-10">
            <span className="relative flex h-2 w-2">
              <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-300"></span>
            </span>
            <span className="text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">
              The Graduation Excellence Protocol
            </span>
          </div>
          
          {/* Main Headline */}
          <div className="max-w-5xl mb-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-primary-600 dark:text-white leading-[0.95] uppercase">
              Graduation <br /> 
              <span className="text-accent-500 dark:text-accent-300">Management</span>
            </h1>
            <div className="flex items-center justify-center space-x-6 mt-8">
               <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800"></div>
               <p className="text-slate-500 dark:text-slate-300 font-bold uppercase tracking-[0.25em] text-xs md:text-sm">University Ceremony Operations</p>
               <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800"></div>
            </div>
          </div>
          
          {/* Narrative */}
          <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed font-medium mb-16 animate-in fade-in duration-1000" style={{ animationDelay: '0.4s' }}>
            The definitive architecture for high-stakes institutional ceremonies. 
            Seamlessly coordinate thousands with cryptographically secure 
            authentication and real-time operational oversight.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-8 w-full sm:w-auto mb-24 animate-in fade-in slide-in-from-bottom-4 duration-1000" style={{ animationDelay: '0.6s' }}>
            <button 
              onClick={() => navigate('/login')}
              className="group w-full sm:w-auto bg-primary-600 dark:bg-white text-white dark:text-primary-600 px-10 py-4 rounded-lg text-xs font-black uppercase tracking-[0.2em] shadow-sm hover:bg-accent-300 hover:text-primary-600 transition-colors active:scale-[0.99] flex items-center justify-center space-x-4"
            >
              <span>Initialize Portal</span>
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
            <button 
              onClick={() => document.querySelector('#about').scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto px-10 py-4 rounded-lg text-xs font-black uppercase tracking-[0.2em] text-primary-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-accent-300 transition-colors flex items-center justify-center group"
            >
              Explore Protocol
              <span className="ml-3 w-1.5 h-1.5 rounded-full bg-accent-300 transition-colors"></span>
            </button>
          </div>

          {/* Real-time Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-14 opacity-80 dark:opacity-70">
             <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">10K+</span>
                <span className="text-[9px] uppercase font-black tracking-[0.3em] text-slate-500 mt-2">Validated</span>
             </div>
             <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">99.9%</span>
                <span className="text-[9px] uppercase font-black tracking-[0.3em] text-slate-500 mt-2">Accuracy</span>
             </div>
             <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">0.4s</span>
                <span className="text-[9px] uppercase font-black tracking-[0.3em] text-slate-500 mt-2">Latency</span>
             </div>
             <div className="flex flex-col items-center">
                <span className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">SSL+</span>
                <span className="text-[9px] uppercase font-black tracking-[0.3em] text-slate-500 mt-2">Encrypted</span>
             </div>
          </div>
        </div>
      </div>
      
      {/* Decorative side text */}
      <div className="absolute right-10 bottom-20 vertical-text hidden lg:block opacity-10 pointer-events-none">
        <span className="text-[10px] font-black uppercase tracking-[1em] text-slate-900 dark:text-white leading-none whitespace-nowrap">MISSION CRITICAL SYSTEMS / CORE 9.2</span>
      </div>
    </section>
  );
};

export default Hero;
