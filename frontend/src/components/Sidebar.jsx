import React from 'react';
import { Activity, BookOpen, Landmark, LogOut } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { normalizeRole } from '../utils/roleUtils';

const Sidebar = ({ user }) => {
  const navigate = useNavigate();
  const role = normalizeRole(user?.role);

  const routes = [
    { path: '/finance', label: 'Finance', icon: Landmark, roles: ['Finance Staff', 'Admin'] },
    { path: '/exam', label: 'Exam', icon: BookOpen, roles: ['Exam Staff', 'Admin'] },
    { path: '/system-logs', label: 'System Logs', icon: Activity, roles: ['Admin'] },
  ].filter((route) => route.roles.includes(role));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <aside className="hidden h-screen w-64 shrink-0 border-r border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 lg:flex lg:flex-col">
      <div className="flex items-center gap-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <img src="/logo.png" alt="University Logo" className="h-12 w-12 object-contain" />
        <div className="min-w-0">
          <p className="truncate text-sm font-black text-zinc-950 dark:text-white">Staff Portal</p>
          <p className="truncate text-xs font-semibold text-zinc-500 dark:text-zinc-400">{role || 'Staff'}</p>
        </div>
      </div>

      <nav className="mt-5 grid gap-1">
        {routes.map((route) => {
          const Icon = route.icon;
          return (
            <NavLink
              key={route.path}
              to={route.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition-colors ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              <span>{route.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <button
        onClick={handleLogout}
        className="mt-auto flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
      >
        <LogOut size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );
};

export default Sidebar;
