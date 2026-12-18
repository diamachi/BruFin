/**
 * First-run choices: explore demo data, use standalone storage, or connect to a self-hosted server.
 */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Database, HardDrive, Server, ShieldCheck } from 'lucide-react';
import { ServerSyncPanel } from './ServerSyncPanel';
import type { ServerSyncStatus } from '../utils/serverSync';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  isOpen: boolean;
  onSelectDemo: () => void;
  onSelectFresh: () => void;
  serverStatus: ServerSyncStatus;
  onConnectServer: (serverUrl: string, token: string, strategy: 'server' | 'device') => Promise<void>;
  onDisconnectServer: () => Promise<void>;
}

export const OnboardingModal: React.FC<Props> = ({
  isOpen,
  onSelectDemo,
  onSelectFresh,
  serverStatus,
  onConnectServer,
  onDisconnectServer,
}) => {
  const [showServerSetup, setShowServerSetup] = useState(false);
  const dialogRef = useModalDialog<HTMLDivElement>(isOpen, () => {}, { closeOnEscape: false });
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fadeIn">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-md space-y-5 overflow-y-auto rounded-3xl border border-[var(--brufin-line)] bg-white p-5 shadow-2xl dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] sm:p-6 outline-none"
      >
        <div className="text-center">
          <h2 id="onboarding-title" className="text-2xl font-black tracking-tight text-slate-900 dark:text-[var(--brufin-on-dark)]">
            {showServerSetup ? 'Connect to your server' : 'Welcome to BruFin'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[var(--brufin-accent-ink)]">Brewing Calm Finances · Private by design</p>
          <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {showServerSetup
              ? 'Pair with your self-hosted BruFin server. Your phone keeps a local copy and syncs changes when the server is reachable.'
              : 'Choose where your BruFin data will live and how you want to start.'}
          </p>
        </div>

        {showServerSetup ? (
          <div className="space-y-3">
            <button type="button" onClick={() => setShowServerSetup(false)} className="flex min-h-11 items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[var(--brufin-accent-ink)] dark:text-slate-400">
              <ArrowLeft className="h-4 w-4" />Back to choices
            </button>
            <ServerSyncPanel status={serverStatus} onConnect={onConnectServer} onDisconnect={onDisconnectServer} />
          </div>
        ) : (
          <div className="divide-y divide-[var(--brufin-line)] dark:divide-[var(--brufin-line)]">
            <button type="button" onClick={onSelectDemo} className="group flex min-h-11 w-full items-start justify-between gap-3 py-4 text-left transition-colors">
              <div className="space-y-1">
                <span className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-[var(--brufin-accent-ink)]">
                  <Database className="h-4 w-4 shrink-0" />Use demo data and explore
                  <span className="rounded-full bg-[var(--brufin-accent-bg)] px-2 py-0.5 text-xs uppercase text-white">Demo</span>
                </span>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Load sample transactions, cards, balances, and investments to try the app. Replace them with your own data later.</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--brufin-accent-ink)] transition-transform group-hover:translate-x-0.5" />
            </button>

            <button type="button" onClick={onSelectFresh} className="group flex min-h-11 w-full items-start justify-between gap-3 py-4 text-left transition-colors">
              <div className="space-y-1">
                <span className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-[var(--brufin-on-dark)]"><HardDrive className="h-4 w-4 shrink-0 text-slate-500" />Use standalone on this device</span>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Start with an empty database stored only on this phone or browser. No server is needed.</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button type="button" onClick={() => setShowServerSetup(true)} className="group flex min-h-11 w-full items-start justify-between gap-3 py-4 text-left transition-colors">
              <div className="space-y-1">
                <span className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-[var(--brufin-on-dark)]"><Server className="h-4 w-4 shrink-0 text-[var(--brufin-accent-ink)]" />Use my server with seamless sync</span>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Set up a fresh server in its browser, then scan its QR with your phone. Changes sync across devices and queue&nbsp;offline.</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        )}

        <p className="text-center text-xs leading-relaxed text-slate-400 dark:text-slate-500">
          After you choose, a short guided tour will point out the essentials, including where to add your own categories and payment methods. You can skip it anytime.
        </p>

        <div className="flex items-center justify-center gap-2 border-t border-[var(--brufin-line)]/70 pt-3 text-xs text-slate-400 dark:border-[var(--brufin-line)] dark:text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Offline-first · No cloud account required</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
