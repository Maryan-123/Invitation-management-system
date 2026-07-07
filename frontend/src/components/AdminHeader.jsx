import React from 'react';

const AdminHeader = ({ title, subtitle, setIsOpen, user, children }) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2 pb-5 border-b border-zinc-200 dark:border-zinc-800">

      <div className="flex items-center gap-4">
        {/* Mobile sidebar toggle */}
        <button
          onClick={() => setIsOpen(true)}
          className="lg:hidden p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-primary dark:hover:text-primary hover:border-primary/30 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16m-7 6h7" />
          </svg>
        </button>

        {/* Title block */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              {title}
            </h1>
            <span className="w-1.5 h-1.5 rounded-full bg-secondary mt-0.5 flex-shrink-0" />
          </div>
          {subtitle && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5 font-normal">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Slot for action buttons passed as children */}
        {children && (
          <div className="hidden sm:flex items-center gap-3">
            {children}
          </div>
        )}

        {/* User badge */}
        <div className="hidden md:flex items-center gap-2.5 pl-4 pr-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors">
          <div className="text-right">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-tight">
              {user?.username || 'Administrator'}
            </p>
            <div className="flex items-center justify-end gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary flex-shrink-0" />
              <span className="text-[9px] font-bold text-secondary uppercase tracking-widest">
                Active
              </span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
