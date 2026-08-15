import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoleRedirectPath } from '../utils/roleUtils';
import LandingPage from './LandingPage';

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
      // getRoleRedirectPath falls back to '/login' for unknown roles — skip that
      if (path && path !== '/login') {
        navigate(path, { replace: true });
      }
    } catch {
      // Corrupted storage — clear and stay on landing page
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [navigate]);

  // Show landing page for unauthenticated visitors
  return <LandingPage />;
}
