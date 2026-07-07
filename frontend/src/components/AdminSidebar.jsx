import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

const Icons = {
  calendar: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  users: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
  mail: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  chart: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  settings: (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
};

const MENU_SECTIONS = [
  {
    title: 'Overview',
    icon: 'chart',
    children: [
      { title: 'Dashboard', path: '/admin' }
    ]
  },
  {
    title: 'Events',
    icon: 'calendar',
    children: [
      { title: 'Event List', path: '/admin/events' },
      { title: 'Assign People', action: 'assignPeople' }
    ]
  },
  {
    title: 'Participants',
    icon: 'users',
    children: [
      { title: 'Graduates', path: '/admin/participants/graduates' },
      { title: 'Guests', path: '/admin/participants/guests' },
      { title: 'VIP Guests', path: '/admin/participants/vip_guests' }
    ]
  },
  {
    title: 'Invitations',
    icon: 'mail',
    children: [
      { title: 'Sent Invitations', path: '/admin/invitations/sent' },
      { title: 'Invitation Requests', path: '/admin/invitations/requests' }
    ]
  },
  {
    title: 'Reports',
    icon: 'chart',
    children: [
      { title: 'Attendance', path: '/admin/attendance' },
      { title: 'Event Reports', path: '/admin/reports/events' }
    ]
  },
  {
    title: 'Management',
    icon: 'settings',
    children: [
      { title: 'Users', path: '/admin/users' },
      { title: 'System Logs', path: '/admin/settings/logs' }
    ]
  }
];

// Group sections into named categories for visual hierarchy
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

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 bg-zinc-950/60 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsOpen(false)}
      ></div>

      <aside
        className={`fixed top-0 left-0 h-full w-72 z-50 flex flex-col transform transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:translate-x-0
          bg-white dark:bg-zinc-950
          border-r border-zinc-200 dark:border-zinc-800
          ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
      >
        {/* ── Header: Logo + Theme Toggle ── */}
        <div className="px-6 pt-6 pb-5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between flex-shrink-0">
          <Link to="/admin" className="block">
            <div className="bg-white dark:bg-zinc-100 rounded-lg px-3 py-2 inline-block shadow-sm border border-zinc-100 dark:border-zinc-200">
              <img src="/logo.png" alt="University Logo" className="h-9 w-auto object-contain" />
            </div>
          </Link>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-primary dark:hover:text-primary hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDarkMode ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        </div>

        {/* ── User Profile Card ── */}
        <div className="px-4 py-4 flex-shrink-0">
          <div className="flex items-center space-x-3 px-3 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-base flex-shrink-0 shadow-sm">
              {user?.username?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">{user?.username || 'Admin User'}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary flex-shrink-0"></span>
                <p className="text-[10px] font-bold text-secondary uppercase tracking-wider">{user?.role || 'Manager'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar space-y-5">
          {SECTION_GROUPS.map((group) => {
            const groupSections = filteredSections.filter(s => group.keys.includes(s.title));
            if (groupSections.length === 0) return null;

            return (
              <div key={group.label || 'root'}>
                {group.label && (
                  <div className="px-2 mb-2 flex items-center space-x-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-zinc-400 dark:text-zinc-600 whitespace-nowrap">
                      {group.label}
                    </span>
                    <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800"></div>
                  </div>
                )}

                <div className="space-y-0.5">
                  {groupSections.map((menu) => {
                    const isExpanded = expandedMenus.includes(menu.title);
                    const parentActive = isParentActive(menu);

                    return (
                      <div key={menu.title}>
                        {/* Parent Button */}
                        <button
                          onClick={() => toggleMenu(menu.title)}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-200 group
                            ${parentActive
                              ? 'bg-primary/8 dark:bg-primary/15 text-primary dark:text-primary'
                              : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                            }`}
                        >
                          <div className="flex items-center space-x-3">
                            <span className={`flex-shrink-0 transition-colors duration-200
                              ${parentActive ? 'text-primary' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300'}`}>
                              {Icons[menu.icon]}
                            </span>
                            <span className={`text-sm transition-all duration-200 ${parentActive ? 'font-semibold' : 'font-medium'}`}>
                              {menu.title}
                            </span>
                          </div>
                          <svg
                            className={`h-4 w-4 flex-shrink-0 transition-transform duration-300 text-zinc-400 dark:text-zinc-600 ${isExpanded ? 'rotate-180' : ''}`}
                            fill="none" viewBox="0 0 24 24" stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>

                        {/* Children */}
                        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                          <div className="mt-0.5 ml-4 pl-4 border-l border-zinc-200 dark:border-zinc-800 space-y-0.5 py-1">
                            {menu.children.map((child) => {
                              const active = isActive(child.path);
                              return (
                                <button
                                  key={`${menu.title}-${child.title}`}
                                  onClick={() => handleMenuAction(child)}
                                  className={`relative w-full flex items-center space-x-2 px-3 py-2 rounded-md text-sm transition-all duration-200
                                    ${active
                                      ? 'bg-primary text-white font-semibold shadow-sm shadow-primary/20'
                                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 font-medium'
                                    }`}
                                >
                                  {active && (
                                    <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[17px] w-px h-5 bg-primary"></span>
                                  )}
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

        {/* ── Footer: Logout ── */}
        <div className="px-4 py-4 border-t border-zinc-100 dark:border-zinc-800/80 flex-shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2.5 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-red-300 dark:hover:border-red-800 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all duration-200 text-sm font-medium"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
