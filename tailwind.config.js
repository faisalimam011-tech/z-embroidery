import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */

// ── Layout- and user-controlled scales ──────────────────────────────────────────
// --fs       text size multiplier (the A- / A+ control, default 1)
// --density  padding / margin / gap multiplier (set per Design Studio layout)
// --r-*      corner radii (set per Design Studio layout)
const fontScale = (v) => `calc(${v} * var(--fs, 1))`;
const densityScale = (v) => (v === '0px' || v === '1px' || v === 'auto' ? v : `calc(${v} * var(--density, 1))`);
const scaleMap = (map, fn) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, fn(v)]));

// Standard text-xs … text-9xl, scaled.
const scaledFontSizes = Object.fromEntries(
  Object.entries(defaultTheme.fontSize).map(([name, value]) => {
    const [size, meta] = Array.isArray(value) ? value : [value, {}];
    const lineHeight = typeof meta === 'string' ? meta : meta?.lineHeight;
    return [name, [fontScale(size), lineHeight && /rem$/.test(lineHeight) ? { lineHeight: fontScale(lineHeight) } : { lineHeight }]];
  }),
);
// Pixel sizes that used to be written text-[11px] are now text-t11 (text-t10p5 for 10.5px), scaled the same way.
const pixelFontSizes = {};
for (let px = 6; px <= 40; px += 0.5) {
  pixelFontSizes[`t${String(px).replace('.', 'p')}`] = fontScale(`${px / 16}rem`);
}

const spacing = defaultTheme.spacing;

// Colour ramps are CSS variables holding "r g b" channels (set per theme by src/utils/themes.js),
// so every existing blue/amber/slate utility follows the active theme automatically.
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const ramp = (prefix) =>
  Object.fromEntries(SHADES.map((s) => [s, `rgb(var(--${prefix}-${s}) / <alpha-value>)`]));

// Semantic colours: "r g b" channel variables (--<name>-rgb) so opacity modifiers like bg-accent/10 work.
const token = (name) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

const primary = ramp('p'); // navy family  -> blue, indigo, violet, purple, sky, cyan, teal
const pop = ramp('o');     // warm family  -> amber, orange, yellow
const neutral = ramp('n'); // tinted greys -> slate, gray, zinc, neutral, stone

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Flat design: no coloured glow shadows anywhere.
    boxShadowColor: {},
    boxShadow: {
      none: 'none',
      '2xs': 'none',
      xs: 'none',
      sm: 'none',
      DEFAULT: 'none',
      md: 'none',
      inner: 'none',
      // Elevation only for floating layers (bottom nav, sheets, popovers, FAB).
      lg: '0 10px 28px -14px rgb(var(--p-900) / 0.30)',
      xl: '0 16px 40px -16px rgb(var(--p-900) / 0.34)',
      '2xl': '0 24px 56px -20px rgb(var(--p-900) / 0.40)',
    },
    borderColor: ({ theme }) => ({
      ...theme('colors'),
      DEFAULT: 'transparent',
    }),
    borderRadius: {
      none: '0',
      sm: 'var(--r-sm, 0.375rem)',
      DEFAULT: 'var(--r-md, 0.625rem)',
      md: 'var(--r-md, 0.625rem)',
      lg: 'var(--r-lg, 0.875rem)',
      xl: 'var(--r-xl, 1.125rem)',
      '2xl': 'var(--r-2xl, 1.5rem)',
      '3xl': 'var(--r-3xl, 2rem)',
      full: '9999px',
    },
    fontSize: { ...scaledFontSizes, ...pixelFontSizes },
    padding: scaleMap(spacing, densityScale),
    margin: { auto: 'auto', ...scaleMap(spacing, densityScale) },
    gap: scaleMap(spacing, densityScale),
    space: scaleMap(spacing, densityScale),
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        /* ── Semantic, theme-aware tokens ── */
        'app-bg':      token('app-bg'),
        'app-surface': token('app-surface'),
        'app-border':  token('app-border'),
        't-primary':   token('t-primary'),
        't-secondary': token('t-secondary'),
        't-muted':     token('t-muted'),
        accent: {
          DEFAULT: token('accent'),
          light:   token('accent-light'),
          soft:    token('accent-soft'),
          dark:    token('accent-dark'),
          text:    'var(--accent-text)',
        },
        /* Flat-design surfaces: dark hero card, warm tinted card, warm highlight, filled field */
        hero: {
          DEFAULT: token('hero'),
          text:    'var(--hero-text)',
        },
        tint: token('tint'),
        field: token('field'),
        pop: {
          DEFAULT: token('pop'),
          soft:    token('pop-soft'),
          dark:    token('pop-dark'),
        },

        /* ── Palette families re-pointed at the theme ── */
        blue: primary,
        indigo: primary,
        violet: primary,
        purple: primary,
        sky: primary,
        cyan: primary,
        teal: primary,
        brand: primary,
        amber: pop,
        orange: pop,
        yellow: pop,
        slate: neutral,
        gray: neutral,
        zinc: neutral,
        neutral,
        stone: neutral,
      },
      keyframes: {
        'status-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        // Halo / glow animations are disabled for the flat look.
        ping: 'none',
        'radar-blink': 'none',
        'status-pulse': 'status-pulse 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
