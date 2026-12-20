// Temaval: Klassisk (standard) eller Blockvärld. Samma app, konto och framsteg.
// Blockvärld sparas som 'minecraft' så att äldre temaval fortsätter att gälla.
import { installBlockTextures } from './blocks.js';

const KEY = 'kodstig.theme';
export const THEMES = ['classic', 'minecraft'];

export function currentTheme() {
  try { const t = localStorage.getItem(KEY); if (THEMES.includes(t)) return t; } catch { /* ignore */ }
  return 'classic';
}
export const THEME_NAMES = { classic: 'Klassisk', minecraft: 'Blockvärld' };
export const themeName = (t) => THEME_NAMES[t] || THEME_NAMES.classic;

export function applyTheme(t) {
  installBlockTextures();
  document.documentElement.dataset.theme = THEMES.includes(t) ? t : 'classic';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'minecraft' ? '#2a1d12' : '#f7f4fd');
  if (t !== 'minecraft' && document.documentElement.dataset.dark && meta) meta.setAttribute('content', '#17151f');
}
export function setTheme(t) {
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  applyTheme(t);
}

// Ljust eller mörkt läge för Klassisk: följer enheten om inget annat är valt.
// Blockvärld är alltid mörkt.
const SCHEME_KEY = 'kodstig.scheme';
export const SCHEMES = ['auto', 'light', 'dark'];
export function currentScheme() {
  try { const s = localStorage.getItem(SCHEME_KEY); if (SCHEMES.includes(s)) return s; } catch { /* ignore */ }
  return 'auto';
}
const darkQuery = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);
export function applyScheme(s = currentScheme()) {
  const q = darkQuery();
  const dark = s === 'dark' || (s === 'auto' && !!(q && q.matches));
  if (dark) document.documentElement.dataset.dark = '1'; else delete document.documentElement.dataset.dark;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && currentTheme() !== 'minecraft') meta.setAttribute('content', dark ? '#17151f' : '#f7f4fd');
}
export function setScheme(s) {
  try { localStorage.setItem(SCHEME_KEY, s); } catch { /* ignore */ }
  applyScheme(s);
}
let watching = false;
export function watchScheme() {
  const q = darkQuery();
  if (watching || !q) return;
  watching = true;
  const fn = () => { if (currentScheme() === 'auto') applyScheme('auto'); };
  if (q.addEventListener) q.addEventListener('change', fn); else if (q.addListener) q.addListener(fn);
}
