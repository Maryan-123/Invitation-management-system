import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

/* ─── Icon Set — all outline, strokeWidth 1.75, h-4 w-4 ─────────────────── */
const Icons = {
  dashboard: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  calendar: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  users: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  mail: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  chart: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  cog: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  logout: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  chevron: (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  ),
  sun: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
    </svg>
  ),
  moon: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  ),
};

const MENU_SECTIONS = [
  {
    title: 'Overview',
    icon: 'dashboard',
    hasChildren: false,
    children: [
      { title: 'Dashboard', path: '/admin' }
    ]
  },
  {
    title: 'Events',
    icon: 'calendar',
    hasChildren: true,
    children: [
      { title: 'Event List', path: '/admin/events' },
      { title: 'Assign People', action: 'assignPeople' }
    ]
  },
  {
    title: 'Participants',
    icon: 'users',
    hasChildren: true,
    children: [
      { title: 'Graduates', path: '/admin/participants/graduates' },
      { title: 'Guests', path: '/admin/participants/guests' },
      { title: 'VIP Guests', path: '/admin/participants/vip_guests' }
    ]
  },
  {
    title: 'Invitations',
    icon: 'mail',
    hasChildren: true,
    children: [
      { title: 'Sent Invitations', path: '/admin/invitations/sent' },
      { title: 'Invitation Requests', path: '/admin/invitations/requests' }
    ]
  },
  {
    title: 'Reports',
    icon: 'chart',
    hasChildren: true,
    children: [
      { title: 'Attendance', path: '/admin/attendance' },
      { title: 'Event Reports', path: '/admin/reports/events' }
    ]
  },
  {
    title: 'Management',
    icon: 'cog',
    hasChildren: true,
    children: [
      { title: 'Users', path: '/admin/users' },
      { title: 'System Logs', path: '/admin/settings/logs' }
    ]
  }
];

const SECTION_GROUPS = [
  { label: null, keys: ['Overview'] },
  { label: 'Operations', keys: ['Events', 'Participants', 'Invitations'] },
  { label: 'Analytics & Control', keys: ['Reports', 'Management'] },
];

const AdminSidebar = ({ isOpen, setIsOpen, user, handleLogout, onOpenAssignPeople }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setIsDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    document.documentElement.classList.toggle('dark', newMode);
    localStorage.setItem('theme', newMode ? 'dark' : 'light');
  };

  useEffect(() => {
    const currentPath = location.pathname;
    const parentToExpand = MENU_SECTIONS.find(item =>
      item.children?.some(child => child.path === currentPath)
    );
    if (parentToExpand && !expandedMenus.includes(parentToExpand.title)) {
      setExpandedMenus(prev => [...prev, parentToExpand.title]);
    }
  }, [location.pathname]);

  const toggleMenu = (title) => {
    setExpandedMenus(prev =>
      prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]
    );
  };

  const isActive = (path) => location.pathname === path;
  const isParentActive = (item) => item.children?.some(child => isActive(child.path));

  const handleMenuAction = (child) => {
    if (child.action === 'assignPeople') {
      onOpenAssignPeople?.();
    } else if (child.path) {
      navigate(child.path, child.state ? { state: child.state } : undefined);
    }
    setIsOpen(false);
  };

  const filteredSections = MENU_SECTIONS.filter(menu => {
    if (user?.role === 'Admin') return true;
    if (menu.title === 'Management' || menu.title === 'Reports') return false;
    return true;
  });

  /* Single-child menus navigate directly (no expand/collapse needed) */
  const handleParentClick = (menu) => {
    if (!menu.hasChildren || menu.children.length === 1) {
      const onlyChild = menu.children[0];
      handleMenuAction(onlyChild);
    } else {
      toggleMenu(menu.title);
    }
  };

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 bg-zinc-950/70 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      />

      <aside
        className={`fixed top-0 left-0 h-full w-64 z-50 flex flex-col transform transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:translate-x-0
          bg-white dark:bg-zinc-950
          border-r border-zinc-200/80 dark:border-zinc-800
          ${isOpen ? 'translate-x-0 shadow-2xl shadow-zinc-900/20' : '-translate-x-full'}`}
      >

        {/* ═══════════════════════════════════════════
            HEADER — Logo + User + Theme  (one unified block)
        ═══════════════════════════════════════════ */}
        <div className="px-4 pt-5 pb-4 border-b border-zinc-100 dark:border-zinc-800 flex-shrink-0">

          {/* Logo row */}
          <div className="flex items-center justify-between mb-4">
            <Link to="/admin" className="block">
              <img
                src="/logo.png"
                alt="University Logo"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-md text-zinc-400 hover:text-primary dark:hover:text-primary hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title={isDarkMode ? 'Light mode' : 'Dark mode'}
            >
              {isDarkMode ? Icons.sun : Icons.moon}
            </button>
          </div>

          {/* User info — flows directly under logo, same block */}
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.username?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
                {user?.username || 'Admin User'}
              </p>
              <div className="flex items-center space-x-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary flex-shrink-0" />
                <span className="text-[9px] font-bold text-secondary uppercase tracking-widest">
                  {user?.role || 'Manager'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════════════════════════════════════════
            NAV — Grouped sections
        ═══════════════════════════════════════════ */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4 custom-scrollbar">
          {SECTION_GROUPS.map((group) => {
            const groupSections = filteredSections.filter(s => group.keys.includes(s.title));
            if (groupSections.length === 0) return null;

            return (
              <div key={group.label || 'root'}>
                {/* Section label */}
                {group.label && (
                  <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400 dark:text-zinc-600">
                    {group.label}
                  </p>
                )}

                <div className="space-y-0.5">
                  {groupSections.map((menu) => {
                    const isExpanded = expandedMenus.includes(menu.title);
                    const parentActive = isParentActive(menu);
                    const showChevron = menu.hasChildren && menu.children.length > 1;

                    /* Dashboard special case — single child, treat as direct link */
                    if (!menu.hasChildren || menu.children.length === 1) {
                      const child = menu.children[0];
                      const active = child.path ? isActive(child.path) : false;
                      return (
                        <button
                          key={menu.title}
                          onClick={() => handleMenuAction(child)}
                          className={`relative w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-md text-sm transition-all duration-150
                            ${active
                              ? 'bg-primary/8 dark:bg-primary/15 text-primary dark:text-primary font-semibold'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium'
                            }`}
                        >
                          {active && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r bg-primary" />
                          )}
                          <span className={`flex-shrink-0 ${active ? 'text-primary' : 'text-zinc-400 dark:text-zinc-500'}`}>
                            {Icons[menu.icon]}
                          </span>
                          <span>{menu.title}</span>
                        </button>
                      );
                    }

                    return (
                      <div key={menu.title}>
                        {/* Expandable parent */}
                        <button
                          onClick={() => handleParentClick(menu)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm transition-all duration-150
                            ${parentActive
                              ? 'text-primary dark:text-primary font-semibold'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-900 dark:hover:text-zinc-100 font-medium'
                            }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <span className={`flex-shrink-0 ${parentActive ? 'text-primary' : 'text-zinc-400 dark:text-zinc-500'}`}>
                              {Icons[menu.icon]}
                            </span>
                            <span>{menu.title}</span>
                          </div>
                          {showChevron && (
                            <span className={`flex-shrink-0 text-zinc-400 dark:text-zinc-600 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
                              {Icons.chevron}
                            </span>
                          )}
                        </button>

                        {/* Sub-menu */}
                        <div className={`overflow-hidden transition-all duration-250 ease-in-out ${isExpanded ? 'max-h-96 opacity-100 mt-0.5' : 'max-h-0 opacity-0'}`}>
                          <div className="ml-3 pl-3 border-l-2 border-zinc-100 dark:border-zinc-800 py-0.5 space-y-0.5">
                            {menu.children.map((child) => {
                              const active = child.path ? isActive(child.path) : false;
                              return (
                                <button
                                  key={`${menu.title}-${child.title}`}
                                  onClick={() => handleMenuAction(child)}
                                  className={`relative w-full flex items-center px-2.5 py-1.5 rounded-md text-[13px] transition-all duration-150 text-left
                                    ${active
                                      ? 'bg-primary text-white font-semibold shadow-sm'
                                      : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
                                    }`}
                                >
                                  <span>{child.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* ═══════════════════════════════════════════
            FOOTER — Sign Out (clearly distinct, pinned bottom)
        ═══════════════════════════════════════════ */}
        <div className="px-3 py-3 border-t border-zinc-100 dark:border-zinc-800 flex-shrink-0">
          <button
            onClick={handleLogout}
            className="group w-full flex items-center space-x-2.5 px-2.5 py-2 rounded-md text-sm font-medium
              text-zinc-500 dark:text-zinc-400
              hover:bg-red-50 dark:hover:bg-red-950/40
              hover:text-red-600 dark:hover:text-red-400
              transition-all duration-150"
          >
            <span className="flex-shrink-0 transition-colors duration-150 group-hover:text-red-500">
              {Icons.logout}
            </span>
            <span>Sign Out</span>
          </button>
        </div>

      </aside>
    </>
  );
};

export default AdminSidebar;
