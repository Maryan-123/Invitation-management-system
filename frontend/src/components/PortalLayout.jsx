import React from 'react';
import Sidebar from './Sidebar';

const PortalLayout = ({ children }) => (
  <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50">
    <Sidebar />
    <div className="flex-1" style={{ overflowY: 'auto' }}>{children}</div>
  </div>
);

export default PortalLayout;
