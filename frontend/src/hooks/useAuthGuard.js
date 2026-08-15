import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function useAuthGuard() {
  const navigate = useNavigate();
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');
      if (!token || !user) {
        navigate('/login', { replace: true });
      }
    };
    checkAuth();
    const storageHandler = (e) => {
      if (e.key === 'token' && e.newValue === null) {
        // token removed (logout in another tab)
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener('storage', storageHandler);
    return () => window.removeEventListener('storage', storageHandler);
  }, [navigate]);
}
