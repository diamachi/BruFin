/**
 * Mobile navigation: renders primary destinations, a center quick-add FAB, and a "More" sheet for secondary views.
 */
import React, { useState } from 'react';
import { LayoutDashboard, ReceiptText, Plus, CreditCard, MoreHorizontal, ArrowUpRight, Wallet, TrendingUp, Banknote, X } from 'lucide-react';
import { ViewTab } from '../types';

interface Props {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  onOpenQuickAdd: () => void;
  onOpenLoans?: () => void;
}

const moreItems: { id: ViewTab | 'loans'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'income', label: 'Income', icon: ArrowUpRight },
  { id: 'balances', label: 'Balances', icon: Wallet },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'loans', label: 'Loans', icon: Banknote },
];

const BottomNavComponent: React.FC<Props> = ({ activeTab, onTabChange, onOpenQuickAdd, onOpenLoans }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const isExpensesActive = activeTab === 'expenses';
  const isMoreActive = moreItems.some((item) => item.id === activeTab);

  const handleSelect = (id: ViewTab | 'loans') => {
    setMoreOpen(false);
    if (id === 'loans') {
      onOpenLoans?.();
    } else {
      onTabChange(id);
    }
  };

  const itemClass = (selected: boolean) =>
    `brufin-segment flex h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border px-0.5 active:scale-95 ${
      selected
        ? 'brufin-selected font-semibold'
        : 'border-transparent text-slate-600 hover:text-[var(--brufin-accent-ink)] dark:text-[var(--brufin-muted-on-dark)] dark:hover:text-[var(--brufin-on-dark)]'
    }`;
  const labelClass = 'whitespace-nowrap text-[10px] font-semibold leading-none tracking-tight min-[360px]:text-[11px] min-[360px]:tracking-normal min-[400px]:text-xs';

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-auto lg:hidden">
      {/* More destinations sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 animate-fadeIn" onClick={() => setMoreOpen(false)}>
          <div
            className="animate-sheetUp absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-3xl border border-[var(--brufin-line)] bg-[var(--brufin-surface)] p-4 shadow-2xl"
            style={{ paddingBottom: 'calc(var(--app-safe-bottom, 0px) + 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-[var(--brufin-on-dark)]">More</h2>
              <button
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {moreItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => handleSelect(id)}
                  className={`flex min-h-11 items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === id
                      ? 'brufin-selected'
                      : 'border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] text-slate-700 hover:border-[var(--brufin-accent-border)]/50 dark:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div
        className="mx-auto max-w-md px-2 pt-3 sm:px-4"
        style={{
          paddingBottom: 'calc(var(--app-safe-bottom, 0px) + 0.75rem)',
        }}
      >
        <div className="relative">
          <nav className="grid grid-cols-[repeat(2,minmax(0,1fr))_3rem_repeat(2,minmax(0,1fr))] items-stretch gap-0 rounded-[1.75rem] border border-[var(--brufin-line)] bg-[var(--brufin-surface)] p-1 shadow-lg shadow-black/10 min-[360px]:grid-cols-[repeat(2,minmax(0,1fr))_3.5rem_repeat(2,minmax(0,1fr))] min-[360px]:gap-1 min-[360px]:p-2 dark:shadow-black/35">
            <button
              type="button"
              aria-current={activeTab === 'dashboard' ? 'page' : undefined}
              onClick={() => onTabChange('dashboard')}
              className={itemClass(activeTab === 'dashboard')}
            >
              <LayoutDashboard className="h-5 w-5" />
              <span className={labelClass}>Dashboard</span>
            </button>

            <button
              type="button"
              aria-current={isExpensesActive ? 'page' : undefined}
              onClick={() => onTabChange('expenses')}
              className={itemClass(isExpensesActive)}
            >
              <ReceiptText className="h-5 w-5" />
              <span className={labelClass}>Expenses</span>
            </button>

            <div aria-hidden="true" />

            <button
              type="button"
              aria-current={activeTab === 'cards' ? 'page' : undefined}
              onClick={() => onTabChange('cards')}
              className={itemClass(activeTab === 'cards')}
            >
              <CreditCard className="h-5 w-5" />
              <span className={labelClass}>Cards</span>
            </button>

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              data-tour="mobile-more"
              aria-label="More options"
              aria-expanded={moreOpen}
              className={itemClass(isMoreActive)}
            >
              <MoreHorizontal className="h-5 w-5" />
              <span className={labelClass}>More</span>
            </button>
          </nav>

          {/* Center quick-add FAB */}
          <div className="pointer-events-auto absolute left-1/2 -top-4 z-20 -translate-x-1/2">
            <button
              type="button"
              onClick={onOpenQuickAdd}
              data-tour="quick-add"
              aria-label="Add transaction"
              className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[var(--brufin-canvas)] bg-[var(--brufin-accent-bg)] text-[var(--brufin-accent-on)] shadow-lg shadow-black/20 transition-transform hover:scale-105 active:scale-95 dark:border-[var(--brufin-canvas)] dark:shadow-black/40 cursor-pointer"
              title="Add Expense or Income"
            >
              <Plus className="h-7 w-7 stroke-[3] text-[var(--brufin-accent-on)]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BottomNav = React.memo(BottomNavComponent);
