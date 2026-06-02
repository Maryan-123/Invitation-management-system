/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      colors: {
        primary: {
          50: '#F8FAFC',
          100: '#E2E8F0',
          200: '#CBD5E1',
          300: '#94A3B8',
          400: '#475569',
          500: '#334155',
          600: '#0F172A',
          700: '#0B1120',
          800: '#020617',
          900: '#020617',
          950: '#020617',
        },
        accent: {
          50: '#FCF8EA',
          100: '#F4E7B3',
          200: '#E8D37A',
          300: '#D4AF37',
          400: '#B89424',
          500: '#92731C',
          600: '#6F5716',
          700: '#4D3C11',
          800: '#32270C',
          900: '#1D1707',
          950: '#100C03',
        },
      },
      backgroundImage: {
        'grid-pattern':
          "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40' fill='%2394a3b8' fill-opacity='0.05' fill-rule='evenodd'/%3E%3C/svg%3E\")",
      },
      boxShadow: {
        premium: '0 1px 2px rgba(15, 23, 42, 0.04)',
        'premium-hover': '0 8px 18px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
