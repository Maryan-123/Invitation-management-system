import React from 'react';
import { useNavigate } from 'react-router-dom';

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-zinc-50 dark:bg-zinc-950 pt-24 lg:pt-0 transition-colors duration-300">
      {/* Subtle Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-primary/[0.02] dark:bg-primary/[0.05] rounded-l-full transform translate-x-1/3"></div>
      </div>

      <div className="max-w-7xl mx-auto px-8 md:px-12 relative z-10 w-full flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
        
        {/* Left Side: Content */}
        <div className="flex-1 w-full flex flex-col items-start text-left pt-12 lg:pt-0">
          <div className="inline-flex items-center space-x-3 px-4 py-2 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm mb-8 animate-in fade-in slide-in-from-left-8 duration-1000">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary"></span>
            </span>
            <span className="text-zinc-600 dark:text-zinc-400 text-[10px] font-bold uppercase tracking-[0.2em]">
              University Ceremony Operations
            </span>
          </div>
          
          <div className="mb-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <h1 className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold text-primary dark:text-white leading-[1.05] tracking-tight">
              Flawless <br /> 
              <span className="text-primary opacity-80 dark:opacity-90">Graduation</span>
              <span className="text-secondary dark:text-secondary block mt-2 text-4xl md:text-6xl lg:text-7xl">Management.</span>
            </h1>
          </div>
          
          <p className="text-lg md:text-xl text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed font-normal mb-12 animate-in fade-in duration-1000" style={{ animationDelay: '0.4s' }}>
            A sophisticated system engineered to orchestrate your university's most important milestones. Manage invitations, seating, and live attendance with absolute precision.
          </p>

          <div className="flex flex-col sm:flex-row items-start space-y-4 sm:space-y-0 sm:space-x-6 w-full sm:w-auto animate-in fade-in slide-in-from-bottom-4 duration-1000" style={{ animationDelay: '0.6s' }}>
            <button 
              onClick={() => navigate('/login')}
              className="group w-full sm:w-auto bg-primary text-white px-8 py-4 rounded text-sm font-semibold shadow-lg shadow-primary/20 hover:bg-primary/90 hover:shadow-primary/30 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-3"
            >
              <span>Access Portal</span>
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
            <button 
              onClick={() => document.querySelector('#about').scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto px-8 py-4 rounded text-sm font-semibold text-primary dark:text-white border border-zinc-300 dark:border-zinc-700 hover:border-primary dark:hover:border-white transition-colors flex items-center justify-center group"
            >
              Explore Features
            </button>
          </div>
        </div>

        {/* Right Side: Staggered Metrics Visual */}
        <div className="flex-1 w-full relative h-[500px] hidden lg:block animate-in fade-in slide-in-from-right-8 duration-1000" style={{ animationDelay: '0.5s' }}>
          
          {/* Card 1 */}
          <div className="absolute top-10 right-10 w-64 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 rounded-xl shadow-2xl z-20 transform hover:-translate-y-2 transition-transform duration-500">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1">Live Attendance</p>
            <p className="text-4xl font-bold text-primary dark:text-white tracking-tight">10K+</p>
            <div className="mt-4 flex items-center space-x-2">
              <div className="w-2 h-2 rounded-full bg-secondary animate-pulse"></div>
              <span className="text-xs text-zinc-500 dark:text-zinc-500">Syncing real-time</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="absolute bottom-20 left-10 w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-8 rounded-xl shadow-xl z-30 transform -translate-y-4 hover:-translate-y-6 transition-transform duration-500">
             <div className="flex items-center justify-between mb-6">
                <div className="w-10 h-10 rounded bg-secondary/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <span className="text-xs font-bold text-secondary bg-secondary/10 px-2 py-1 rounded">Optimal</span>
             </div>
             <p className="text-zinc-500 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider mb-1">Gate Response</p>
             <p className="text-4xl font-bold text-primary dark:text-white tracking-tight">0.4s</p>
          </div>

          {/* Card 3 (Background/Decorative) */}
          <div className="absolute top-40 left-0 w-48 bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200/50 dark:border-zinc-800/50 p-6 rounded-xl shadow-md z-10 opacity-70 blur-[1px]">
             <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full mb-3"></div>
             <div className="w-2/3 h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full mb-6"></div>
             <div className="w-full h-12 bg-primary/5 rounded border border-primary/10"></div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
