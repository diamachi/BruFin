/**
 * Persisted appearance preferences: theme, color palette, and display scale.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadAppScale, saveAppScale } from '../utils/storage';

export type Theme = 'dark' | 'light';
export type ColorPalette = 'standard' | 'monochrome';

const SWITCHING_CLASS = 'brufin-switching-appearance';
let appearanceSwitchToken = 0;

/** Suppress CSS color transitions for two frames so appearance changes apply in one paint instead of animating the whole tree. */
function withTransitionsSuppressed(apply: () => void) {
  if (typeof document === 'undefined') {
    apply();
    return;
  }
  const root = document.documentElement;
  const token = ++appearanceSwitchToken;
  root.classList.add(SWITCHING_CLASS);
  apply();
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (token === appearanceSwitchToken) root.classList.remove(SWITCHING_CLASS);
    });
  });
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    try { return localStorage.getItem('brufin_theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  const [colorPalette, setColorPaletteState] = useState<ColorPalette>(() => {
    try { return localStorage.getItem('brufin_color_palette') === 'monochrome' ? 'monochrome' : 'standard'; } catch { return 'standard'; }
  });
  const [appScale, setAppScale] = useState<number>(() => loadAppScale());
  const themeRef = useRef(theme);
  const paletteRef = useRef(colorPalette);
  themeRef.current = theme;
  paletteRef.current = colorPalette;

  const setTheme = useCallback((next: Theme) => {
    if (themeRef.current === next) return;
    themeRef.current = next;
    withTransitionsSuppressed(() => setThemeState(next));
  }, []);

  const setColorPalette = useCallback((next: ColorPalette) => {
    if (paletteRef.current === next) return;
    paletteRef.current = next;
    withTransitionsSuppressed(() => setColorPaletteState(next));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(themeRef.current === 'dark' ? 'light' : 'dark');
  }, [setTheme]);

  const updateAppScale = useCallback((newScale: number) => {
    const clamped = Math.max(0.8, Math.min(1.5, Math.round(newScale * 100) / 100));
    setAppScale(clamped);
    saveAppScale(clamped);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try { localStorage.setItem('brufin_theme', theme); } catch { /* Keep the theme active for this session. */ }
    // Keep the browser/status-bar chrome in sync with the active theme (iOS PWA).
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', 'var(--brufin-canvas)');
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.palette = colorPalette;
    try { localStorage.setItem('brufin_color_palette', colorPalette); } catch { /* Keep the palette active for this session. */ }
  }, [colorPalette]);

  useEffect(() => {
    try {
      document.documentElement.style.fontSize = `${appScale * 100}%`;
      document.documentElement.style.setProperty('--app-scale', appScale.toString());
    } catch (error) {
      console.error('Failed to apply display zoom scale', error);
    }
  }, [appScale]);

  return { theme, setTheme, toggleTheme, colorPalette, setColorPalette, appScale, updateAppScale };
}
