/**
 * Transient toast notifications with an optional action (e.g. an "Undo" button).
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastAction {
  label: string;
  onAction: () => void;
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const showToast = useCallback((message: string, action?: ToastAction) => {
    clearTimer();
    setToast({ message, actionLabel: action?.label, onAction: action?.onAction });
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setToast(null);
    }, action ? 5000 : 3000);
  }, [clearTimer]);

  const dismiss = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  return { toast, showToast, dismiss };
}
