/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        /* ── Global theme-aware semantic colors ── */
        'app-bg':      'var(--app-bg)',
        'app-surface': 'var(--app-surface)',
        'app-border':  'var(--app-border)',
        't-primary':   'var(--t-primary)',
        't-secondary': 'var(--t-secondary)',
        't-muted':     'var(--t-muted)',
        accent: {
          DEFAULT: 'var(--accent)',
          light:   'var(--accent-light)',
          soft:    'var(--accent-soft)',
          dark:    'var(--accent-dark)',
          text:    'var(--accent-text)',
        },
        /* ── Legacy brand palette (kept for compatibility) ── */
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        }
      },
      keyframes: {
        'status-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(1.15)' },
        },
        'radar': {
          '0%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(234, 179, 8, 0.7)' },
          '70%': { transform: 'scale(1)', boxShadow: '0 0 0 10px rgba(234, 179, 8, 0)' },
          '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(234, 179, 8, 0)' },
        }
      },
      animation: {
        'status-pulse': 'status-pulse 1.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'radar-blink': 'radar 1.8s infinite',
      }
    },
  },
  plugins: [],
}
