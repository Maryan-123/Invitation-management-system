import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Landmark, BookOpen, LogOut } from 'lucide-react';
import { normalizeRole } from '../utils/roleUtils';

const Sidebar = ({ user }) => {
  const navigate = useNavigate();
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const role = normalizeRole(user?.role);
  const routes = [
    // { path: '/', label: 'Dashboard', icon: <Home size={18} />, roles: ['Admin'] },
    { path: '/finance', label: 'Finance', icon: <Landmark size={18} />, roles: ['Finance Staff', 'Admin'] },
    { path: '/exam', label: 'Exam', icon: <BookOpen size={18} />, roles: ['Exam Staff', 'Admin'] },
    { path: '/system-logs', label: 'System Logs', icon: <LogOut size={18} />, roles: ['Admin'] },
  ];

  const filteredRoutes = routes.filter(r => r.roles.includes(role));

  return (
    <aside className="w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200/60 dark:border-zinc-800 p-6 flex flex-col justify-between h-screen">
      <div className="space-y-8">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="University Logo" className="h-11 w-11 object-contain rounded-lg bg-white" />
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">Portal</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{role || 'Staff'}</p>
          </div>
        </div>
        <nav className="space-y-4">
          {filteredRoutes.map(route => (
            <NavLink
              key={route.path}
              to={route.path}
              className={({ isActive }) =>
                `flex items-center space-x-2 text-sm font-medium p-2 rounded transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`
              }
            >
              {route.icon}
              <span>{route.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <button
        onClick={handleLogout}
        className="flex items-center space-x-2 text-sm font-medium p-2 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
      >
        <LogOut size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );

        
};

export default Sidebar;
