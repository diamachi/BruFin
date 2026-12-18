/**
 * Guided install overlay shown in browser-tab demo mode, with iPhone/iPad Home Screen steps and generic browser instructions.
 */
import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Download, Monitor, MoreVertical, Share, ShieldCheck, Smartphone, SquarePlus, X } from 'lucide-react';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  isOpen: boolean;
  iosMode: boolean;
  onClose: () => void;
}

export const InstallGuide: React.FC<Props> = ({ isOpen, iosMode, onClose }) => {
  const dialogRef = useModalDialog<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  const iosSteps = [
    {
      icon: Share,
      title: 'Tap the Share button',
      body: 'In Safari, tap the Share icon in the toolbar (on iPhone it is at the bottom; on iPad it is at the top).',
    },
    {
      icon: SquarePlus,
      title: 'Choose Add to Home Screen',
      body: 'Scroll down the share menu and tap “Add to Home Screen”. Keep the name as BruFin and tap Add.',
    },
    {
      icon: Smartphone,
      title: 'Open BruFin from your Home Screen',
      body: 'BruFin launches full-screen like an app and keeps your personal records on this device. Use the Home Screen icon from now on.',
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        tabIndex={-1}
        className="max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--brufin-line)] bg-[var(--brufin-surface)] p-5 text-slate-800 shadow-2xl dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] dark:text-[var(--brufin-on-dark)] sm:p-6 outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--brufin-accent-bg)] text-white shadow-sm">
              {iosMode ? <Share className="h-5 w-5" /> : <Download className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                {iosMode ? 'iPhone & iPad · Safari' : 'Install app'}
              </p>
              <h2 id="install-guide-title" className="mt-0.5 text-lg font-black leading-tight tracking-tight text-slate-900 dark:text-[var(--brufin-on-dark)]">
                {iosMode ? 'Use BruFin on your iPhone' : 'Install BruFin on this device'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {iosMode
            ? 'You are viewing the live demo in your browser. To use BruFin with your own data, add it to your Home Screen — it runs full-screen and stores everything on your device.'
            : 'You are viewing the live demo in your browser. Install BruFin as an app to start fresh with your own records saved on this device.'}
        </p>

        {iosMode ? (
          <ol className="mt-4 space-y-2.5">
            {iosSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/70 p-3 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/70"
                >
                  <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--brufin-accent-ink)] shadow-xs dark:bg-[var(--brufin-surface)]">
                    <Icon className="h-4 w-4" />
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--brufin-accent-bg)] text-xs font-black text-white">
                      {index + 1}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{step.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <ul className="mt-4 space-y-2.5 text-xs">
            <li className="flex items-start gap-3 rounded-2xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/70 p-3 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/70">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--brufin-accent-ink)] dark:bg-[var(--brufin-surface)]">
                <MoreVertical className="h-4 w-4" />
              </span>
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">Chrome on Android</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Tap the browser menu → <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-2xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/70 p-3 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/70">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--brufin-accent-ink)] dark:bg-[var(--brufin-surface)]">
                <Monitor className="h-4 w-4" />
              </span>
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">Chrome or Edge on desktop</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Use the install icon in the address bar, or the browser menu → <strong>Install BruFin</strong>.
                </p>
              </div>
            </li>
          </ul>
        )}

        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[var(--brufin-accent-border)]/50 bg-[var(--brufin-accent-bg)]/10 p-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brufin-accent-ink)]" />
          <span>
            {iosMode
              ? 'Already installed? Close this browser tab and open BruFin from your Home Screen. Adding it to the Home Screen also helps protect your data from Safari cleanup.'
              : 'Your data stays on this device. Open the installed BruFin app to start fresh with your own records.'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brufin-accent-bg)] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--brufin-accent-bg-hover)] cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          Continue browsing the demo
        </button>
      </div>
    </div>,
    document.body,
  );
};
