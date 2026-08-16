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
    <div className="min-h-screen w-full bg-white text-primary dark:bg-[#0a1230] dark:text-white">
      <div className="grid min-h-screen w-full lg:grid-cols-2">
        <section className="relative hidden min-h-screen w-full overflow-hidden bg-primary lg:block">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 top-0 h-96 w-96 rounded-full bg-secondary/25 blur-3xl" />
            <div className="absolute -left-16 bottom-0 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-secondary via-white/30 to-secondary" />
          </div>
        </section>

        <main className="flex min-h-screen w-full flex-col justify-center px-6 py-10 sm:px-10 lg:px-16 xl:px-24">
          <Link
            to="/"
            className="mb-8 inline-flex w-fit items-center gap-2 text-sm font-bold text-primary/60 transition-colors hover:text-primary dark:text-white/60 dark:hover:text-white"
          >
            <ArrowLeft size={17} /> Back to home
          </Link>

          <div className="mb-8 flex items-center gap-4 lg:hidden">
            <img src="/logo.png" alt="JUST Logo" className="h-14 w-14 object-contain" />
            <div className="leading-tight">
              <p className="text-base font-black text-primary dark:text-white">Jamhuriya University</p>
              <p className="text-xs font-bold text-secondary">of Science and Technology (JUST)</p>
            </div>
          </div>

          <div className="w-full">
            <div className="overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-xl shadow-primary/5 dark:border-white/10 dark:bg-[#152456] dark:shadow-none">
              <div className="h-1.5 bg-gradient-to-r from-primary via-primary to-secondary" />

              <div className="p-6 sm:p-10 lg:p-12">
                <h2 className="text-3xl font-black text-primary dark:text-white">Sign in</h2>
                <p className="mt-2 text-sm text-primary/60 dark:text-white/60">Use your assigned staff credentials.</p>

                {error && (
                  <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                    {error}
                  </div>
                )}

                <form onSubmit={handleLogin} className="mt-8 grid gap-5">
                  <label className="grid gap-2">
                    <span className="text-xs font-bold uppercase text-primary/70 dark:text-white/70">Username</span>
                    <span className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40 dark:text-white/40" size={18} />
                      <input
                        type="text"
                        className="h-14 w-full rounded-xl border border-primary/15 bg-white pl-12 pr-4 text-sm font-medium outline-none transition-colors focus:border-secondary focus:ring-2 focus:ring-secondary/20 dark:border-white/15 dark:bg-[#0a1230] dark:text-white"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter username"
                        required
                      />
                    </span>
                  </label>

                  <label className="grid gap-2">
                    <span className="text-xs font-bold uppercase text-primary/70 dark:text-white/70">Password</span>
                    <span className="relative">
                      <LockKeyhole
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/40 dark:text-white/40"
                        size={18}
                      />
                      <input
                        type="password"
                        className="h-14 w-full rounded-xl border border-primary/15 bg-white pl-12 pr-4 text-sm font-medium outline-none transition-colors focus:border-secondary focus:ring-2 focus:ring-secondary/20 dark:border-white/15 dark:bg-[#0a1230] dark:text-white"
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
                    className="mt-2 h-14 w-full rounded-xl bg-secondary text-sm font-black text-white shadow-lg shadow-secondary/25 transition-all hover:bg-secondary/90 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
