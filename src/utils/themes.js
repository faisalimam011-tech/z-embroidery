// Flat-design themes. A theme is a dark "primary" (text, buttons, hero cards), a warm "pop"
// highlight (FAB, progress, chips) and a few surface tones. All colour ramps are derived here
// and written to CSS variables, which tailwind.config.js maps onto every colour utility.

export const THEME_STORAGE_KEY = 'zemb-theme-v2';
export const DEFAULT_THEME_ID = 'navy-amber';

export const THEMES = [
  {
    id: 'navy-amber',
    name: 'Navy & Amber', desc: 'Calm & warm',
    primary: '#1A3F58', pop: '#F07B35',
    bg: '#D6DFE8', surface: '#FFFFFF', tint: '#FEF0E4', field: '#EBF0F5',
  },
  {
    id: 'teal-saffron',
    name: 'Teal & Saffron', desc: 'Fresh & bright',
    primary: '#0F6B6E', pop: '#F5B83D',
    bg: '#C8DEDE', surface: '#FFFFFF', tint: '#FFF3D6', field: '#DFF0F0',
  },
  {
    id: 'forest-sand',
    name: 'Forest & Sand', desc: 'Natural & soft',
    primary: '#25523F', pop: '#E8A94A',
    bg: '#CAD8C8', surface: '#FFFFFF', tint: '#F8EFDF', field: '#D9E3D6',
  },
  {
    id: 'ink-coral',
    name: 'Ink & Coral', desc: 'Bold & modern',
    primary: '#2B3A55', pop: '#F26B5B',
    bg: '#CDD3DF', surface: '#FFFFFF', tint: '#FDEAE6', field: '#D9DDEA',
  },
  {
    id: 'plum-peach',
    name: 'Plum & Peach', desc: 'Rich & gentle',
    primary: '#5A2D5C', pop: '#F29A76',
    bg: '#D8D0D8', surface: '#FFFFFF', tint: '#FDECE4', field: '#E4DCE4',
  },
  {
    id: 'charcoal-gold',
    name: 'Charcoal & Gold', desc: 'Classic & sharp',
    primary: '#33363B', pop: '#D9A441',
    bg: '#D4D4D0', surface: '#FFFFFF', tint: '#F6EEDC', field: '#E0E0DC',
  },
];

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
const channels = (rgb) => rgb.join(' ');
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

// Primary: base colour sits at shade 600 (dark enough for text and buttons).
const PRIMARY_STEPS = { 50: 0.93, 100: 0.85, 200: 0.7, 300: 0.5, 400: 0.28, 500: 0.12, 600: 0, 700: -0.2, 800: -0.38, 900: -0.54, 950: -0.68 };
// Pop: base colour sits at shade 500 (a light warm highlight); text shades go much darker for contrast.
const POP_STEPS = { 50: 0.92, 100: 0.82, 200: 0.64, 300: 0.42, 400: 0.2, 500: 0, 600: -0.18, 700: -0.38, 800: -0.52, 900: -0.64, 950: -0.74 };
// Neutral: greys tinted with the primary hue, interpolated from near-white to near-black.
const NEUTRAL_POS = { 50: 0, 100: 0.045, 200: 0.12, 300: 0.22, 400: 0.42, 500: 0.58, 600: 0.7, 700: 0.8, 800: 0.89, 900: 0.95, 950: 1 };

function shade(base, step) {
  return step >= 0 ? mix(base, WHITE, step) : mix(base, BLACK, -step);
}

export function buildThemeVars(theme) {
  const primary = toRgb(theme.primary);
  const pop = toRgb(theme.pop);
  const vars = {};

  SHADES.forEach((s) => {
    vars[`--p-${s}`] = channels(shade(primary, PRIMARY_STEPS[s]));
    vars[`--o-${s}`] = channels(shade(pop, POP_STEPS[s]));
  });

  const nLight = mix(primary, WHITE, 0.965);
  const nDark = mix(primary, BLACK, 0.62);
  SHADES.forEach((s) => {
    vars[`--n-${s}`] = channels(mix(nLight, nDark, NEUTRAL_POS[s]));
  });

  // Each semantic colour is written twice: "#hex" for plain CSS and "r g b" (--name-rgb) so Tailwind
  // opacity modifiers such as bg-accent/10 or bg-hero/50 work.
  const semantic = {
    accent: primary,
    'accent-light': mix(primary, WHITE, 0.4),
    'accent-soft': toRgb(theme.tint),
    'accent-dark': mix(primary, BLACK, 0.25),
    hero: primary,
    tint: toRgb(theme.tint),
    pop,
    'pop-soft': toRgb(theme.tint),
    'pop-dark': shade(pop, POP_STEPS[700]),
    'app-bg': toRgb(theme.bg),
    'app-surface': toRgb(theme.surface),
    'app-border': mix(nLight, nDark, 0.07),
    't-primary': mix(primary, BLACK, 0.5),
    't-secondary': mix(primary, WHITE, 0.15),
    't-muted': mix(primary, WHITE, 0.5),
  };
  Object.entries(semantic).forEach(([name, rgb]) => {
    vars[`--${name}`] = hex(rgb);
    vars[`--${name}-rgb`] = channels(rgb);
  });
  // Tone-on-tone card edges: the surface's own colour family, a notch darker (see index.css "card edges").
  const bgRgb = toRgb(theme.bg);
  const tintRgb = toRgb(theme.tint);
  vars['--edge'] = hex(mix(bgRgb, primary, 0.22));
  vars['--edge-strong'] = hex(mix(bgRgb, primary, 0.38));
  vars['--edge-warm'] = hex(mix(tintRgb, pop, 0.38));
  vars['--edge-warm-strong'] = hex(mix(tintRgb, pop, 0.62));
  vars['--field-bg'] = theme.field;
  vars['--field-rgb'] = channels(toRgb(theme.field));
  vars['--accent-text'] = '#FFFFFF';
  vars['--hero-text'] = '#FFFFFF';
  return vars;
}

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function readStoredTheme() {
  try {
    return getTheme(localStorage.getItem(THEME_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

// ── Text size (the A- / A+ control) ────────────────────────────────────────────
export const FONT_SCALE_KEY = 'zemb-font-scale';
export const FONT_SCALES = [0.85, 0.92, 1, 1.08, 1.16, 1.25, 1.35];

export function readStoredFontScale() {
  try {
    const v = Number(localStorage.getItem(FONT_SCALE_KEY));
    return FONT_SCALES.includes(v) ? v : 1;
  } catch {
    return 1;
  }
}

export function applyFontScale(scale) {
  const safe = FONT_SCALES.includes(scale) ? scale : 1;
  document.documentElement.style.setProperty('--fs', String(safe));
  return safe;
}

export function stepFontScale(current, direction) {
  const i = FONT_SCALES.indexOf(current);
  const next = Math.max(0, Math.min(FONT_SCALES.length - 1, (i < 0 ? FONT_SCALES.indexOf(1) : i) + direction));
  return FONT_SCALES[next];
}

export function applyTheme(id) {
  const theme = getTheme(id);
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.id);
  Object.entries(buildThemeVars(theme)).forEach(([k, v]) => root.style.setProperty(k, v));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme.primary);
  return theme;
}
