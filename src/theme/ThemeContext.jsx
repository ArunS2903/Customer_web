import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Light, dark, or whatever the device prefers - the app's
 * `ThemeModeController`, on the web.
 *
 * `system` is the default and is a live choice, not a one-off reading: a
 * customer whose phone switches to dark at sunset expects this site to follow
 * without being told again, so the media query stays subscribed while `system`
 * is selected.
 *
 * The resolved mode is written to `documentElement` as Tailwind's `dark`
 * class, and to `color-scheme` so form controls, scrollbars and the browser's
 * own chrome match rather than staying stubbornly light inside a dark page.
 */

const STORAGE_KEY = 'travels.customer.themeMode';

export const THEME_MODES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const ThemeContext = createContext(null);

function readStoredMode() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function prefersDark() {
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(readStoredMode);
  const [systemIsDark, setSystemIsDark] = useState(prefersDark);

  // Only subscribed while `system` is the choice; an explicit light or dark
  // should not move when the OS does.
  useEffect(() => {
    if (mode !== 'system') return undefined;

    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) return undefined;

    const onChange = (event) => setSystemIsDark(event.matches);
    setSystemIsDark(query.matches);

    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [mode]);

  const isDark = mode === 'dark' || (mode === 'system' && systemIsDark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';

    // Keep the address-bar tint in step with the page it sits above.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0d1422' : '#0055fd');
  }, [isDark]);

  const setMode = useCallback((next) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode can refuse storage; the choice still holds for this visit.
    }
  }, []);

  const value = useMemo(() => ({ mode, setMode, isDark }), [mode, setMode, isDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext) || { mode: 'system', setMode: () => {}, isDark: false };
}
