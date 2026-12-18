/**
 * Desktop navigation: renders available destinations and highlights the active application section.
 */
import React from 'react';
import {
  Banknote, CreditCard, LayoutDashboard, Plus, ReceiptText, Settings, Smartphone, TrendingUp, Wallet,
} from 'lucide-react';
import { ViewTab } from '../types';
import { BruFinLogo } from './Navbar';

interface Props {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
  onOpenPhonePreview: () => void;
}

const items: { id: ViewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'expenses', label: 'Expenses', icon: ReceiptText },
  { id: 'income', label: 'Income', icon: TrendingUp },
  { id: 'balances', label: 'Balances', icon: Wallet },
  { id: 'cards', label: 'Cards', icon: CreditCard },
  { id: 'investments', label: 'Investments & loans', icon: Banknote },
];

const DesktopNavComponent: React.FC<Props> = ({ activeTab, onTabChange, onOpenQuickAdd, onOpenSettings, onOpenPhonePreview }) => (
  <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[var(--brufin-line)] bg-[var(--brufin-canvas)] px-4 py-6 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-canvas)] lg:flex">
    <div className="mb-8 flex items-center gap-3 px-2">
      <BruFinLogo className="h-10 w-10" />
      <div>
        <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-[var(--brufin-on-dark)]">BruFin</h1>
        <p className="text-xs font-medium text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Brewing calm finances</p>
      </div>
    </div>
    <button onClick={onOpenQuickAdd} data-tour="quick-add" className="mb-6 flex h-11 items-center justify-center gap-2 rounded-2xl bg-[var(--brufin-accent-bg)] text-sm font-bold text-white shadow-md shadow-[var(--brufin-accent-bg)]/20 transition hover:bg-[var(--brufin-accent-bg-hover)] active:scale-[0.98]">
      <Plus className="h-4 w-4" /> Add transaction
    </button>
    <p className="mb-2 px-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-600 dark:text-[var(--brufin-on-dark)]">Workspace</p>
    <nav aria-label="Main navigation" className="space-y-1">
      {items.map(({ id, label, icon: Icon }) => {
        const selected = activeTab === id;
        return (
          <button key={id} onClick={() => onTabChange(id)} aria-current={selected ? 'page' : undefined} data-tour={id === 'expenses' ? 'desktop-expenses-nav' : undefined} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${selected ? 'brufin-selected border font-bold' : 'border border-transparent text-slate-700 hover:bg-[var(--brufin-warm-soft)] hover:text-slate-900 dark:text-[var(--brufin-on-dark)] dark:hover:bg-[var(--brufin-surface-alt)] dark:hover:text-white'}`}>
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
    <div className="mt-auto rounded-2xl border border-[var(--brufin-line)] bg-white/80 p-3 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)]">
      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Private by design</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Your records stay on this device or your BruFin server.</p>
      <div className="mt-2 flex flex-col border-t border-[var(--brufin-line)] pt-1.5">
        <button onClick={onOpenSettings} data-tour="settings" className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-slate-500 transition hover:bg-[var(--brufin-warm-soft)] hover:text-[var(--brufin-accent-ink)] dark:text-slate-400">
          <Settings className="h-3.5 w-3.5" /> Settings
        </button>
        <button type="button" onClick={onOpenPhonePreview} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-semibold text-slate-500 transition hover:bg-[var(--brufin-warm-soft)] hover:text-[var(--brufin-accent-ink)] dark:text-slate-400">
          <Smartphone className="h-3.5 w-3.5" /> Phone preview
        </button>
      </div>
    </div>
  </aside>
);

export const DesktopNav = React.memo(DesktopNavComponent);
