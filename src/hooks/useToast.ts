/**
 * Transient toast notifications with an optional action (e.g. an "Undo" button).
 */
import { useRef, useState } from 'react';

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

  const showToast = (message: string, action?: ToastAction) => {
    if (timer.current) window.clearTimeout(timer.current);
    setToast({ message, actionLabel: action?.label, onAction: action?.onAction });
    timer.current = window.setTimeout(() => setToast(null), action ? 5000 : 3000);
  };

  const dismiss = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setToast(null);
  };

  return { toast, showToast, dismiss };
}
