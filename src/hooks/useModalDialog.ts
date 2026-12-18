/**
 * Accessible modal behavior: moves focus inside, traps Tab, closes on Escape, marks the app inert, and restores focus on close.
 */
import { useEffect, useRef } from 'react';
import type React from 'react';

interface Options {
  /** Element to focus when the dialog opens; defaults to the first focusable control. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** Set false for blocking dialogs that require an explicit choice (e.g. onboarding). */
  closeOnEscape?: boolean;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function useModalDialog<T extends HTMLElement>(
  isOpen: boolean,
  onClose: () => void,
  options: Options = {},
) {
  const containerRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRef = useRef(options.initialFocusRef);
  const closeOnEscapeRef = useRef(options.closeOnEscape ?? true);
  onCloseRef.current = onClose;
  initialFocusRef.current = options.initialFocusRef;
  closeOnEscapeRef.current = options.closeOnEscape ?? true;

  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    if (!container) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const appRoot = document.getElementById('root');
    appRoot?.setAttribute('inert', '');

    const getFocusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );

    const focusTimer = window.requestAnimationFrame(() => {
      const target = initialFocusRef.current?.current ?? getFocusable()[0] ?? container;
      target.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && closeOnEscapeRef.current) {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || document.activeElement === container) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      appRoot?.removeAttribute('inert');
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  return containerRef;
}
