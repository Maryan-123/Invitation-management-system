import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function HomeRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      navigate('/login', { replace: true });
      return;
    }
    const user = JSON.parse(storedUser);
    const role = user.role;
    switch (role) {
      case 'Exam Staff':
        navigate('/exam', { replace: true });
        break;
      case 'Finance Staff':
        navigate('/finance', { replace: true });
        break;
      case 'Admin':
        navigate('/admin', { replace: true });
        break;
      case 'Graduate':
        navigate('/graduate', { replace: true });
        break;
      case 'Attendance Staff':
        navigate('/attendance', { replace: true });
        break;
      case 'Guest':
        navigate('/guest', { replace: true });
        break;
      case 'Special Guest':
        navigate('/vip', { replace: true });
        break;
      default:
        navigate('/', { replace: true });
    }
  }, [navigate]);
  return null;
}
