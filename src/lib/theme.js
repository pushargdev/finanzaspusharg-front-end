import { useCallback, useEffect, useState } from 'react';

// Preference is 'system' | 'light' | 'dark'; <html data-theme> always holds the resolved one.
// index.html runs the same resolution inline before first paint, so there is no flash.
const KEY = 'pusharg_theme';
const media = () => window.matchMedia('(prefers-color-scheme: light)');

export const resolveTheme = (pref) => (pref === 'light' || pref === 'dark' ? pref : media().matches ? 'light' : 'dark');

function apply(pref) {
  const theme = resolveTheme(pref);
  document.documentElement.dataset.theme = theme;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().replace(/ /g, ',');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${bg})`);
  return theme;
}

export function useTheme() {
  const [pref, setPrefState] = useState(() => localStorage.getItem(KEY) || 'system');
  const [theme, setTheme] = useState(() => resolveTheme(pref));

  useEffect(() => {
    setTheme(apply(pref));
    if (pref !== 'system') return undefined;
    const m = media();
    const onChange = () => setTheme(apply('system'));
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, [pref]);

  const setPref = useCallback((next) => {
    localStorage.setItem(KEY, next);
    setPrefState(next);
  }, []);

  return { pref, theme, setPref, toggle: () => setPref(theme === 'dark' ? 'light' : 'dark') };
}
