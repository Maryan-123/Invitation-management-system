import React from 'react';
import Sidebar from './Sidebar';
import useAuthGuard from '../hooks/useAuthGuard';

const PortalLayout = ({ children }) => {
  // Ensure user is authenticated
  useAuthGuard();
  // Parse user from localStorage
  const storedUser = localStorage.getItem('user');
  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
      <Sidebar user={user} />
      <div className="flex-1" style={{ overflowY: 'auto' }}>{children}</div>
    </div>
  );
};

export default PortalLayout;
