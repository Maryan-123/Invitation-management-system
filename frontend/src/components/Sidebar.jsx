import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Landmark, BookOpen, LogOut } from 'lucide-react';

const Sidebar = ({ user }) => {
  const navigate = useNavigate();
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const role = user?.role || '';
  const routes = [
    // { path: '/', label: 'Dashboard', icon: <Home size={18} />, roles: ['Admin'] },
    { path: '/finance', label: 'Finance', icon: <Landmark size={18} />, roles: ['Finance Staff', 'Admin'] },
    { path: '/exam', label: 'Exam', icon: <BookOpen size={18} />, roles: ['Exam Staff', 'Admin'] },
    { path: '/system-logs', label: 'System Logs', icon: <LogOut size={18} />, roles: ['Admin'] },
  ];

  const filteredRoutes = routes.filter(r => r.roles.includes(role));

  return (
    <aside className="w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200/60 dark:border-zinc-800 p-6 flex flex-col justify-between h-screen">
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
      <button
        onClick={handleLogout}
        className="flex items-center space-x-2 text-sm font-medium p-2 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
      >
        <LogOut size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );
}; {
  const navigate = useNavigate();
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <aside className="w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200/60 dark:border-zinc-800 p-6 flex flex-col justify-between h-screen">
      <nav className="space-y-4">
        <NavLink to="/" className={({ isActive }) =>
          `flex items-center space-x-2 text-sm font-medium p-2 rounded transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`
        }>
          <Home size={18} />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/finance" className={({ isActive }) =>
          `flex items-center space-x-2 text-sm font-medium p-2 rounded transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`
        }>
          <Landmark size={18} />
          <span>Finance</span>
        </NavLink>
        <NavLink to="/exam" className={({ isActive }) =>
          `flex items-center space-x-2 text-sm font-medium p-2 rounded transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`
        }>
          <BookOpen size={18} />
          <span>Exam</span>
        </NavLink>
        <NavLink to="/system-logs" className={({ isActive }) =>
          `flex items-center space-x-2 text-sm font-medium p-2 rounded transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`
        }>
          <LogOut size={18} />
          <span>System Logs</span>
        </NavLink>
      </nav>
      <button
        onClick={handleLogout}
        className="flex items-center space-x-2 text-sm font-medium p-2 rounded text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
      >
        <LogOut size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );
};

export default Sidebar;
