/**
 * Mobile navigation: renders primary destinations, a center quick-add FAB, and a "More" sheet for secondary views.
 */
import React, { useState } from 'react';
import { LayoutDashboard, ReceiptText, Plus, CreditCard, MoreHorizontal, ArrowUpRight, Wallet, TrendingUp, Banknote, X, Moon, Sun, Settings, HelpCircle } from 'lucide-react';
import { ViewTab } from '../types';

interface Props {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  onOpenQuickAdd: () => void;
  onOpenLoans?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onOpenHelp?: () => void;
  onOpenSettings?: () => void;
}

const moreItems: { id: ViewTab | 'loans'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'income', label: 'Income', icon: ArrowUpRight },
  { id: 'balances', label: 'Balances', icon: Wallet },
  { id: 'investments', label: 'Investments', icon: TrendingUp },
  { id: 'loans', label: 'Loans', icon: Banknote },
];

export const BottomNav: React.FC<Props> = ({
  activeTab,
  onTabChange,
  onOpenQuickAdd,
  onOpenLoans,
  theme = 'light',
  onToggleTheme,
  onOpenHelp,
  onOpenSettings,
}) => {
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

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-auto lg:hidden">
      {/* More destinations sheet */}
      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 animate-fadeIn" onClick={() => setMoreOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-3xl border border-[#E8E1DB] bg-white p-4 shadow-2xl dark:border-[#363B44] dark:bg-[#22252A]"
            style={{ paddingBottom: 'calc(var(--app-safe-bottom, 0px) + 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#F2F3F5]">More</h2>
              <button
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {moreItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => handleSelect(id)}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === id
                      ? 'bg-[var(--brufin-accent-selected)] text-[var(--brufin-accent-ink)] border-[var(--brufin-accent-border)] dark:bg-[var(--brufin-accent-active)]/20'
                      : 'bg-white text-slate-700 border-[#E8E1DB] hover:border-[var(--brufin-accent-border)]/50 dark:bg-[#1B1E22] dark:text-slate-200 dark:border-[#363B44]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {(onToggleTheme || onOpenHelp || onOpenSettings) && (
              <div className="mt-3 border-t border-[#E8E1DB] pt-3 dark:border-[#363B44]">
                <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Quick actions
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {onToggleTheme && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onToggleTheme();
                      }}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E8E1DB] bg-white p-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-[var(--brufin-accent-border)]/50 dark:border-[#363B44] dark:bg-[#1B1E22] dark:text-slate-300 cursor-pointer"
                    >
                      {theme === 'dark' ? <Sun className="h-4 w-4 text-[var(--brufin-accent-ink)]" /> : <Moon className="h-4 w-4" />}
                      <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                    </button>
                  )}
                  {onOpenHelp && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onOpenHelp();
                      }}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E8E1DB] bg-white p-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-[var(--brufin-accent-border)]/50 dark:border-[#363B44] dark:bg-[#1B1E22] dark:text-slate-300 cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>Page guide</span>
                    </button>
                  )}
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreOpen(false);
                        onOpenSettings();
                      }}
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#E8E1DB] bg-white p-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-[var(--brufin-accent-border)]/50 dark:border-[#363B44] dark:bg-[#1B1E22] dark:text-slate-300 cursor-pointer"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Settings</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="max-w-md mx-auto px-4 pt-1"
        style={{
          paddingBottom: 'calc(var(--app-safe-bottom, 0px) + 0.75rem)',
        }}
      >
        <nav className="relative bg-white/98 dark:bg-[#22252A]/98 border border-[#E8E1DB] dark:border-[#363B44] rounded-3xl shadow-xl dark:shadow-[0_8px_30px_rgba(0,0,0,0.7)] px-2 py-1.5 grid grid-cols-2 items-center transition-colors">
          {/* Left Half: Dashboard & Expenses */}
          <div className="flex items-center justify-around pr-7">
            {/* 1. Dashboard */}
            <button
              onClick={() => onTabChange('dashboard')}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-200 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'text-[var(--brufin-accent-ink)] font-bold'
                  : 'text-slate-500/70 dark:text-[#A5ACB7] hover:text-[var(--brufin-accent-ink)] dark:hover:text-[#F2F3F5]'
              }`}
            >
              <LayoutDashboard className={`w-5 h-5 transition-transform ${activeTab === 'dashboard' ? 'scale-110' : ''}`} />
              <span className="text-[11px] mt-1 font-semibold">Dashboard</span>
            </button>

            {/* 2. Expenses */}
            <button
              onClick={() => onTabChange('expenses')}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-200 cursor-pointer ${
                isExpensesActive
                  ? 'text-[var(--brufin-accent-ink)] font-bold'
                  : 'text-slate-500/70 dark:text-[#A5ACB7] hover:text-[var(--brufin-accent-ink)] dark:hover:text-[#F2F3F5]'
              }`}
            >
              <ReceiptText className={`w-5 h-5 transition-transform ${isExpensesActive ? 'scale-110' : ''}`} />
              <span className="text-[11px] mt-1 font-semibold">Expenses</span>
            </button>
          </div>

          {/* Absolute Center FAB */}
          <div className="absolute left-1/2 -translate-x-1/2 -top-5 z-20 pointer-events-auto">
            <button
              onClick={onOpenQuickAdd}
              data-tour="quick-add"
              className="w-14 h-14 rounded-full bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white shadow-xl shadow-[var(--brufin-accent-bg)]/35 hover:scale-105 active:scale-95 transition-all flex items-center justify-center border-4 border-white dark:border-[#202322] cursor-pointer"
              title="Add Expense or Income"
            >
              <Plus className="w-7 h-7 stroke-[3.5] text-white" />
            </button>
          </div>

          {/* Right Half: Cards & More */}
          <div className="flex items-center justify-around pl-7">
            {/* 3. Cards */}
            <button
              onClick={() => onTabChange('cards')}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-200 cursor-pointer ${
                activeTab === 'cards'
                  ? 'text-[var(--brufin-accent-ink)] font-bold'
                  : 'text-slate-500/70 dark:text-[#A5ACB7] hover:text-[var(--brufin-accent-ink)] dark:hover:text-[#F2F3F5]'
              }`}
            >
              <CreditCard className={`w-5 h-5 transition-transform ${activeTab === 'cards' ? 'scale-110' : ''}`} />
              <span className="text-[11px] mt-1 font-semibold">Cards</span>
            </button>

            {/* 4. More */}
            <button
              onClick={() => setMoreOpen(true)}
              data-tour="mobile-more"
              aria-label="More options"
              aria-expanded={moreOpen}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all duration-200 cursor-pointer ${
                isMoreActive
                  ? 'text-[var(--brufin-accent-ink)] font-bold'
                  : 'text-slate-500/70 dark:text-[#A5ACB7] hover:text-[var(--brufin-accent-ink)] dark:hover:text-[#F2F3F5]'
              }`}
            >
              <MoreHorizontal className={`w-5 h-5 transition-transform ${isMoreActive ? 'scale-110' : ''}`} />
              <span className="text-[11px] mt-1 font-semibold">More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
