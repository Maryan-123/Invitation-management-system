import React, { useEffect, useState } from 'react';
import { ArrowLeft, LockKeyhole, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import { getRoleRedirectPath, normalizeRole } from '../utils/roleUtils';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (token && storedUser) {
      try {
        const user = JSON.parse(storedUser);
        const path = getRoleRedirectPath(user.role);
        if (path && path !== '/login') navigate(path, { replace: true });
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await authService.login(username, password);
      localStorage.setItem('token', data.token);
      const userData = {
        ...data.user,
        role: normalizeRole(data.user?.role || data.role),
      };
      localStorage.setItem('user', JSON.stringify(userData));
      navigate(data.redirect_path || getRoleRedirectPath(userData.role), { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Login failed. Please check your username and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-white">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[0.95fr_1.05fr]">
        <section className="hidden border-r border-zinc-200 bg-white p-10 dark:border-zinc-800 dark:bg-zinc-900 lg:flex lg:flex-col">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="University Logo" className="h-14 w-14 object-contain" />
            <div>
              <p className="text-base font-black">Graduation System</p>
              <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Secure staff access</p>
            </div>
          </Link>

          <div className="my-auto">
            <p className="text-xs font-black uppercase tracking-widest text-secondary">Operations Login</p>
            <h1 className="mt-3 max-w-md text-4xl font-black leading-tight">
              Route each staff member to the right portal.
            </h1>
            <div className="mt-8 grid gap-3">
              {['Admin dashboard', 'Finance clearance', 'Exam clearance', 'Gate attendance'].map((item) => (
                <div key={item} className="rounded-md border border-zinc-200 px-4 py-3 text-sm font-bold dark:border-zinc-800">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <main className="flex items-center justify-center px-4 py-10 sm:px-6 lg:px-12">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-primary dark:text-zinc-400">
              <ArrowLeft size={17} /> Back to home
            </Link>
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <img src="/logo.png" alt="University Logo" className="h-14 w-14 object-contain" />
              <div>
                <p className="text-base font-black">Graduation System</p>
                <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Secure staff access</p>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
              <h2 className="text-2xl font-black">Sign in</h2>
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Use your assigned staff credentials.</p>

              {error && (
                <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 grid gap-4">
                <label className="grid gap-2">
                  <span className="text-xs font-bold uppercase text-zinc-600 dark:text-zinc-300">Username</span>
                  <span className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={17} />
                    <input
                      type="text"
                      className="h-12 w-full rounded-md border border-zinc-300 bg-white pl-10 pr-3 text-sm font-medium outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter username"
                      required
                    />
                  </span>
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-bold uppercase text-zinc-600 dark:text-zinc-300">Password</span>
                  <span className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={17} />
                    <input
                      type="password"
                      className="h-12 w-full rounded-md border border-zinc-300 bg-white pl-10 pr-3 text-sm font-medium outline-none focus:border-primary dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      required
                    />
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 h-12 rounded-md bg-primary text-sm font-black text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
