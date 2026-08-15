import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoleRedirectPath } from '../utils/roleUtils';

export default function HomeRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      navigate('/login', { replace: true });
      return;
    }
    const user = JSON.parse(storedUser);
    navigate(getRoleRedirectPath(user.role), { replace: true });
  }, [navigate]);
  return null;
}
