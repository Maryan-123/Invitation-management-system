import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LandingPage from './LandingPage';

const getRoleRedirectPath = (role) => {
  switch (role) {
    case 'Admin': return '/admin';
    case 'Exam Staff': return '/exam';
    case 'Finance Staff': return '/finance';
    case 'Attendance Staff': return '/attendance';
    case 'Graduate': return '/graduate';
    case 'Guest': return '/guest';
    case 'Special Guest': return '/vip';
    default: return null;
  }
};

export default function HomeRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!storedUser || !token) {
      // Not logged in — stay on landing page, no redirect
      return;
    }
    try {
      const user = JSON.parse(storedUser);
      const path = getRoleRedirectPath(user.role);
      if (path) navigate(path, { replace: true });
    } catch {
      // Corrupted storage — clear and stay on landing page
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [navigate]);

  // Show landing page while we determine auth state
  return <LandingPage />;
}
