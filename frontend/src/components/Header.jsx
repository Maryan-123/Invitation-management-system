import React, { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    setIsDark(next);
  };

  const navLinks = [
    { name: 'Overview', href: '#about' },
    { name: 'Features', href: '#features' },
    { name: 'Support', href: '#contact' },
  ];

  const handleNavClick = (href) => {
    setIsOpen(false);
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors ${
      scrolled
        ? 'border-zinc-200 bg-white/95 dark:border-zinc-800 dark:bg-zinc-950/95'
        : 'border-transparent bg-white/80 dark:bg-zinc-950/80'
    } backdrop-blur`}>
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-3 text-left">
          <img src="/logo.png" alt="University Logo" className="h-11 w-11 object-contain" />
          <div className="hidden sm:block">
            <p className="text-sm font-black text-zinc-950 dark:text-white">Graduation System</p>
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Invitation management</p>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <button
              key={link.name}
              onClick={() => handleNavClick(link.href)}
              className="rounded-md px-3 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:hover:text-white"
            >
              {link.name}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button
            onClick={toggleTheme}
            className="grid h-10 w-10 place-items-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            title="Toggle theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={() => navigate('/login')}
            className="h-10 rounded-md bg-primary px-4 text-sm font-bold text-white hover:bg-primary/90"
          >
            Staff Login
          </button>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-md bg-primary text-white md:hidden"
          title="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-[60] bg-zinc-950/60 md:hidden" onClick={() => setIsOpen(false)}>
          <div className="ml-auto flex h-full w-[86%] max-w-sm flex-col bg-white p-5 dark:bg-zinc-950" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <img src="/logo.png" alt="University Logo" className="h-11 w-11 object-contain" />
              <button className="grid h-10 w-10 place-items-center rounded-md border border-zinc-200 dark:border-zinc-800" onClick={() => setIsOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <nav className="mt-8 grid gap-2">
              {navLinks.map((link) => (
                <button
                  key={link.name}
                  onClick={() => handleNavClick(link.href)}
                  className="rounded-md bg-zinc-50 px-4 py-3 text-left text-sm font-bold text-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {link.name}
                </button>
              ))}
            </nav>
            <div className="mt-auto grid gap-2">
              <button onClick={toggleTheme} className="h-11 rounded-md border border-zinc-200 text-sm font-bold dark:border-zinc-800">
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </button>
              <button onClick={() => navigate('/login')} className="h-11 rounded-md bg-primary text-sm font-bold text-white">
                Staff Login
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
