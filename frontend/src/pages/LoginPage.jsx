import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await authService.login(username, password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      navigate(data.redirect_path || '/');
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        (typeof err === 'string' ? err : 'Authentication failed. Please check your credentials.');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary-50 dark:bg-primary-800 p-6 relative overflow-hidden transition-colors duration-300 selection:bg-accent-100">
      <div className="absolute inset-0 bg-grid-pattern opacity-50 dark:opacity-20"></div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header Section */}
        <div className="text-center mb-12">
          <Link to="/" className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 dark:bg-white border border-slate-200 dark:border-slate-800 rounded-xl shadow-premium mb-8 group transition-colors duration-300">
            <span className="text-accent-300 dark:text-primary-600 text-3xl font-black">D</span>
          </Link>
          <h1 className="text-4xl font-black text-primary-600 dark:text-white mb-2 uppercase leading-none">Authentication</h1>
          <div className="flex items-center justify-center space-x-3 mt-2">
            <div className="h-px w-6 bg-slate-200 dark:bg-slate-800"></div>
            <p className="text-[10px] font-black text-slate-500 dark:text-slate-300 uppercase tracking-[0.25em]">Ceremony Secure Gateway</p>
            <div className="h-px w-6 bg-slate-200 dark:bg-slate-800"></div>
          </div>
        </div>

        <div className="bg-white dark:bg-primary-600 border border-slate-200 dark:border-slate-800 rounded-xl shadow-premium p-8 md:p-10 relative overflow-hidden group">
          <div className="absolute top-0 left-0 h-1 w-full bg-accent-300"></div>
          <form onSubmit={handleLogin} className="space-y-8 relative z-10">
            {error && (
              <div className="p-4 bg-white border border-accent-300/60 dark:bg-slate-800 dark:border-accent-300/50 text-primary-600 dark:text-accent-300 text-[11px] font-black uppercase tracking-widest rounded-lg flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-300"></div>
                {error}
              </div>
            )}

            <div className="space-y-3">
              <label className="text-[11px] font-black text-slate-500 dark:text-slate-300 uppercase tracking-[0.2em]">
                Username
              </label>
              <div className="relative group/input">
                <input
                  type="text"
                  className="input-modern"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  required
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500 group-focus-within/input:text-accent-300 transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[11px] font-black text-slate-500 dark:text-slate-300 uppercase tracking-[0.2em]">
                Password
              </label>
              <div className="relative group/input">
                <input
                  type="password"
                  className="input-modern"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 dark:text-slate-500 group-focus-within/input:text-accent-300 transition-colors">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary-600 dark:bg-white text-white dark:text-primary-600 py-4 rounded-lg font-black text-[11px] uppercase tracking-[0.22em] shadow-sm active:scale-[0.99] hover:bg-accent-300 hover:text-primary-600 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-h-[56px]"
            >
              {loading ? (
                <div className="flex items-center space-x-4">
                  <div className="w-5 h-5 border-[3px] border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span className="animate-pulse">Authorizing...</span>
                </div>
              ) : (
                'Initialize Session'
              )}
            </button>
          </form>
        </div>

        {/* Footer Area */}
        <div className="mt-10 text-center">
           <button 
             onClick={() => navigate('/')}
             className="px-8 py-4 rounded-lg text-[10px] font-black text-slate-500 hover:text-accent-500 dark:hover:text-accent-300 transition-colors uppercase tracking-[0.25em] flex items-center justify-center mx-auto space-x-3 active:scale-[0.99]"
           >
             <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
             </svg>
             <span>Return to Registry</span>
           </button>
           
           <p className="mt-8 text-[9px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.45em]">
             Secure Uplink v9.2.1
           </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
