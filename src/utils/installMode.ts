import { Capacitor } from '@capacitor/core';

/**
 * Detects whether BruFin is running as an installed PWA (standalone), native app, or regular browser tab.
 */
type NavigatorWithStandalone = Navigator & { standalone?: boolean };

/** True only for the GitHub Pages build, where browser tabs stay in demo mode and personal data requires installing the PWA. */
export const HOSTED_DEMO_ONLY = import.meta.env.VITE_HOSTED_DEMO_ONLY === 'true';

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return true;
  const iosStandalone = (window.navigator as NavigatorWithStandalone).standalone === true;
  const media = typeof window.matchMedia === 'function';
  const displayMode = media
    ? window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches
    : false;
  return iosStandalone || displayMode;
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const iPadDesktopMode = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || iPadDesktopMode;
}

export function isIOSInstallRequest(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('install') === 'ios' || params.get('ios') === '1';
}

export function consumeInstallQueryParam(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('install') === 'ios' || params.get('ios') === '1';
  if (!requested) return false;
  params.delete('install');
  params.delete('ios');
  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
  return true;
}
