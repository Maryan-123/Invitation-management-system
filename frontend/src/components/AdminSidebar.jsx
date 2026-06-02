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

  return (
    <>
      <div
        className={`fixed inset-0 bg-slate-900/50 z-40 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        onClick={() => setIsOpen(false)}
      ></div>

      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-primary-600 dark:bg-primary-800 border-r border-slate-800 z-50 flex flex-col transform transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] lg:translate-x-0 ${isOpen ? 'translate-x-0 shadow-premium' : '-translate-x-full'
          }`}
      >
        {/* Header Section */}
        <div className="px-5 py-6 border-b border-white/10">
          <div className="flex items-center justify-between mb-6">
            <Link to="/admin" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-primary-600 font-black text-lg shadow-sm">G</div>
              <span className="text-lg font-black text-white">Graduation<span className="text-accent-300">.</span></span>
            </Link>

            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-lg bg-white/5 text-slate-200 hover:text-accent-300 border border-white/10 transition-colors active:scale-[0.98]"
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

          <div className="p-3 bg-white/5 rounded-lg border border-white/10 flex items-center space-x-3">
            <div className="w-11 h-11 bg-white rounded-lg flex items-center justify-center text-primary-600 font-black text-base shadow-sm border border-slate-200">
              {user?.username?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-black text-white truncate tracking-tight">{user?.username || 'Admin User'}</h3>
              <p className="text-[10px] font-bold text-accent-300 uppercase tracking-wider">{user?.role || 'Manager'}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-4 custom-scrollbar">
          {MENU_SECTIONS.filter(menu => {
            if (user?.role === 'Admin') return true;
            if (menu.title === 'Management' || menu.title === 'Reports') return false;
            return true;
          }).map((menu) => {
            const isExpanded = expandedMenus.includes(menu.title);
            const parentActive = isParentActive(menu);

            return (
              <div key={menu.title} className="space-y-1.5">
                <button
                  onClick={() => toggleMenu(menu.title)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg transition-colors duration-200 group ${parentActive
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <div className="flex items-center space-x-3.5">
                    <span className={`w-5 h-5 flex items-center justify-center ${parentActive ? 'text-accent-500' : 'text-slate-400 group-hover:text-accent-300'} transition-colors`}>
                      {Icons[menu.icon]}
                    </span>
                    <span className="text-[13px] font-bold tracking-tight">
                      {menu.title}
                    </span>
                  </div>
                  <svg
                    className={`h-4 w-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <div
                  className={`space-y-1 overflow-hidden transition-all duration-500 ease-in-out ${isExpanded ? 'max-h-[500px] mt-1.5 opacity-100' : 'max-h-0 opacity-0'
                    }`}
                >
                  {menu.children.map((child) => (
                    <button
                      key={`${menu.title}-${child.title}`}
                      onClick={() => handleMenuAction(child)}
                      className={`relative w-full flex items-center space-x-3 pl-11 pr-3 py-2.5 rounded-lg text-[12px] font-bold tracking-tight transition-colors duration-200 ${isActive(child.path)
                          ? 'text-white bg-white/8'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                    >
                      {isActive(child.path) && <span className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-1 rounded-full bg-accent-300"></span>}
                      <span>{child.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-5 mt-auto border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-3 p-3.5 rounded-lg bg-white text-primary-600 font-black text-[11px] uppercase tracking-wider hover:bg-accent-300 transition-colors active:scale-[0.99] border border-slate-200 shadow-sm"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
