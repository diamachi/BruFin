/**
 * Persisted appearance preferences: theme, color palette, and display scale.
 */
import { useState, useEffect } from 'react';
import { loadAppScale, saveAppScale } from '../utils/storage';

export type Theme = 'dark' | 'light';
export type ColorPalette = 'standard' | 'monochrome';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try { return localStorage.getItem('brufin_theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  const [colorPalette, setColorPalette] = useState<ColorPalette>(() => {
    try { return localStorage.getItem('brufin_color_palette') === 'monochrome' ? 'monochrome' : 'standard'; } catch { return 'standard'; }
  });
  const [appScale, setAppScale] = useState<number>(() => loadAppScale());

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
    try { localStorage.setItem('brufin_theme', theme); } catch { /* Keep the theme active for this session. */ }
    // Keep the browser/status-bar chrome in sync with the active theme (iOS PWA).
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? 'var(--brufin-canvas)' : 'var(--brufin-canvas)');
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.palette = colorPalette;
    try { localStorage.setItem('brufin_color_palette', colorPalette); } catch { /* Keep the palette active for this session. */ }
  }, [colorPalette]);

  useEffect(() => {
    try {
      (document.documentElement.style as any).zoom = appScale;
      document.documentElement.style.fontSize = `${appScale * 100}%`;
      document.documentElement.style.setProperty('--app-scale', appScale.toString());
    } catch (error) {
      console.error('Failed to apply display zoom scale', error);
    }
  }, [appScale]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const updateAppScale = (newScale: number) => {
    const clamped = Math.max(0.8, Math.min(1.5, Math.round(newScale * 100) / 100));
    setAppScale(clamped);
    saveAppScale(clamped);
  };

  return { theme, toggleTheme, colorPalette, setColorPalette, appScale, updateAppScale };
}
