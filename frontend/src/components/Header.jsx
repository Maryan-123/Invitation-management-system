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
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-primary/10 bg-white/95 shadow-sm backdrop-blur-md dark:border-primary/20 dark:bg-[#0f1a3d]/95'
          : 'border-b border-transparent bg-white/70 backdrop-blur-md dark:bg-[#0f1a3d]/70'
      }`}
    >
      <div className="h-1 bg-gradient-to-r from-primary via-primary to-secondary" />

      <div className="mx-auto flex min-h-[4.25rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-3 text-left">
          <img src="/logo.png" alt="JUST Logo" className="h-12 w-12 object-contain" />
          <div className="hidden sm:block leading-tight">
            <p className="text-sm font-black text-primary dark:text-white">Jamhuriya University</p>
            <p className="text-[11px] font-bold text-secondary">of Science and Technology (JUST)</p>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <button
              key={link.name}
              onClick={() => handleNavClick(link.href)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-primary/70 transition-colors hover:bg-primary/5 hover:text-primary dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {link.name}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <button
            onClick={toggleTheme}
            className="grid h-10 w-10 place-items-center rounded-lg border border-primary/15 text-primary transition-colors hover:bg-primary/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            title="Toggle theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={() => navigate('/login')}
            className="h-10 rounded-lg bg-secondary px-5 text-sm font-bold text-white shadow-sm transition-all hover:bg-secondary/90 hover:shadow-md"
          >
            Staff Login
          </button>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-white md:hidden"
          title="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-[60] bg-primary/40 md:hidden" onClick={() => setIsOpen(false)}>
          <div
            className="ml-auto flex h-full w-[86%] max-w-sm flex-col bg-white dark:bg-[#0f1a3d]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 bg-gradient-to-r from-primary to-secondary" />
            <div className="flex items-center justify-between p-5">
              <img src="/logo.png" alt="JUST Logo" className="h-11 w-11 object-contain" />
              <button
                className="grid h-10 w-10 place-items-center rounded-lg border border-primary/15 dark:border-white/15"
                onClick={() => setIsOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <nav className="grid gap-2 px-5">
              {navLinks.map((link) => (
                <button
                  key={link.name}
                  onClick={() => handleNavClick(link.href)}
                  className="rounded-lg bg-primary/5 px-4 py-3 text-left text-sm font-bold text-primary dark:bg-white/5 dark:text-white"
                >
                  {link.name}
                </button>
              ))}
            </nav>
            <div className="mt-auto grid gap-2 p-5">
              <button
                onClick={toggleTheme}
                className="h-11 rounded-lg border border-primary/15 text-sm font-bold text-primary dark:border-white/15 dark:text-white"
              >
                {isDark ? 'Light Mode' : 'Dark Mode'}
              </button>
              <button
                onClick={() => navigate('/login')}
                className="h-11 rounded-lg bg-secondary text-sm font-bold text-white"
              >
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
