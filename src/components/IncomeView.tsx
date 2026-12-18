/**
 * Displays and filters monthly income records and routes create/edit/delete actions back to application state.
 */
import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Trash2,
  Edit2,
  X,
  Plus,
  Coins,
  ArrowLeft,
  TrendingUp,
} from 'lucide-react';
import { Transaction, CreditCard, PaymentMethodItem } from '../types';
import { formatINR, formatDateLabel, formatMonthYear } from '../utils/dateUtils';
import { getCategoryMeta, getCategoryOptions, getPaymentModes, getThemedCategoryColor } from '../utils/categories';
import { CategoryIcon } from './CategoryIcon';
import { ScreenSummaryHeader } from './ScreenHeaders';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  onEditTransaction: (t: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onOpenQuickAdd: () => void;
  onBackToMonitor: () => void;
  creditCards?: CreditCard[];
  paymentMethods?: PaymentMethodItem[];
  incomeCategories?: string[];
}

export const IncomeView: React.FC<Props> = ({
  transactions,
  selectedMonth,
  onEditTransaction,
  onDeleteTransaction,
  onOpenQuickAdd,
  onBackToMonitor,
  creditCards = [],
  paymentMethods = [],
  incomeCategories,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paymentModeFilter, setPaymentModeFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  const paymentModes = useMemo(() => getPaymentModes(creditCards, paymentMethods), [creditCards, paymentMethods]);
  const categoryOptions = useMemo(() => getCategoryOptions('Income', incomeCategories), [incomeCategories]);

  // Income-only transactions
  const incomeTransactions = useMemo(() => {
    return transactions.filter((t) => t.type === 'Income');
  }, [transactions]);

  // Filtered income transactions
  const filtered = useMemo(() => {
    return incomeTransactions.filter((t) => {
      // Month filter
      if (selectedMonth !== 'All' && (!t.date || !t.date.startsWith(selectedMonth))) {
        return false;
      }

      // Category filter
      if (categoryFilter !== 'All' && t.category !== categoryFilter) {
        return false;
      }

      // Payment mode filter
      if (paymentModeFilter !== 'All' && t.paymentMode !== paymentModeFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const descMatch = (t.description || '').toLowerCase().includes(query);
        const catMatch = (t.category || '').toLowerCase().includes(query);
        const modeMatch = (t.paymentMode || '').toLowerCase().includes(query);
        const remMatch = (t.remarks || '').toLowerCase().includes(query);
        const dateMatch = (t.date || '').includes(query);
        if (!descMatch && !catMatch && !modeMatch && !remMatch && !dateMatch) {
          return false;
        }
      }

      return true;
    });
  }, [incomeTransactions, selectedMonth, categoryFilter, paymentModeFilter, searchQuery]);

  // Total Income
  const totalIncome = filtered.reduce((sum, t) => sum + t.amount, 0);

  // Group by date
  const groupedByDate = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    filtered.forEach((t) => {
      const dateKey = t.date || 'Unknown Date';
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(t);
    });
    return groups;
  }, [filtered]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedByDate).sort((a, b) => b.localeCompare(a));
  }, [groupedByDate]);

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. Header Overview Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToMonitor}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <span className="rounded-full border border-[var(--brufin-positive-border)] bg-[var(--brufin-positive-soft)] px-2.5 py-1 text-xs font-bold text-[var(--brufin-positive-ink)] dark:border-[var(--brufin-accent-border)]/30 dark:bg-[var(--brufin-accent-active)]/15 dark:text-[var(--brufin-positive-ink)]">
            {selectedMonth === 'All' ? 'All Time' : formatMonthYear(selectedMonth)}
          </span>
        </div>
        <ScreenSummaryHeader
          icon={TrendingUp}
          eyebrow="Income · Total Inflows Received"
          value={`+${formatINR(totalIncome)}`}
          tone="positive"
          description={`${incomeTransactions.length} ${incomeTransactions.length === 1 ? 'entry' : 'entries'} recorded this ${selectedMonth === 'All' ? 'period' : 'month'}`}
          action={
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--brufin-accent-bg)] px-4 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[var(--brufin-accent-bg-hover)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">Add Income</span>
            </button>
          }
        />
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search salary, cashbacks, refunds..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-slate-400 rounded-2xl pl-10 pr-9 py-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none transition-colors shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Toggle Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-2xl border transition-colors flex items-center justify-center cursor-pointer ${
              showFilters || categoryFilter !== 'All' || paymentModeFilter !== 'All'
                ? 'bg-[var(--brufin-accent-bg)] text-white border-[var(--brufin-accent-border)]'
                : 'bg-white dark:bg-[var(--brufin-surface)] border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Filter Income"
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {/* Expandable Advanced Filters */}
        {showFilters && (
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-sm animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Income Category
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-white focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Received Via
                </label>
                <select
                  value={paymentModeFilter}
                  onChange={(e) => setPaymentModeFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-white focus:outline-none"
                >
                  <option value="All">All Channels</option>
                  {paymentModes.map((pm) => (
                    <option key={pm.name} value={pm.name}>{pm.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => {
                  setCategoryFilter('All');
                  setPaymentModeFilter('All');
                  setSearchQuery('');
                }}
                className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 font-medium"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Income Transaction List Grouped by Date */}
      {sortedDates.length === 0 ? (
        <div className="p-8 text-center rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3">
          <Coins className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-slate-500 dark:text-slate-400 text-xs">No income entries match your search filters.</p>
          <button
            onClick={onOpenQuickAdd}
            className="px-4 py-2 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold transition-colors shadow-sm cursor-pointer"
          >
            Add Income Entry
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map((dateStr) => {
            const items = groupedByDate[dateStr];
            const dayIncome = items.reduce((sum, t) => sum + t.amount, 0);

            return (
              <div key={dateStr} className="space-y-1.5">
                {/* Date Header */}
                <div className="flex items-center justify-between px-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <span>{formatDateLabel(dateStr)}</span>
                  <span className="text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]">+{formatINR(dayIncome)}</span>
                </div>

                {/* Date Items */}
                <div className="rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] divide-y divide-slate-100 dark:divide-slate-800/80 shadow-sm overflow-hidden">
                  {items.map((t) => {
                    const meta = getCategoryMeta(t.category, true);

                    return (
                      <div
                        key={t.id}
                        className="group flex items-start justify-between gap-3 p-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-[var(--brufin-hover-dark)]/40 sm:items-center"
                      >
                        {/* Left: Icon & Details */}
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div
                            className="category-chip w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
                            style={{ '--cat-color': getThemedCategoryColor(meta.name, meta.color) } as React.CSSProperties}
                          >
                            <CategoryIcon name={meta.icon} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="line-clamp-2 break-words text-xs font-bold leading-snug text-slate-900 dark:text-white sm:text-sm">
                              {t.description || t.category}
                            </h4>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]">{t.category}</span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-slate-700 dark:bg-[var(--brufin-surface-alt)] dark:text-slate-300">
                                {t.paymentMode}
                              </span>
                              {t.remarks && (
                                <span className="break-words italic text-slate-500 dark:text-slate-400">
                                  "{t.remarks}"
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Amount & Actions */}
                        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                          <span className="whitespace-nowrap text-sm font-black text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)] sm:text-base">
                            +{formatINR(t.amount)}
                          </span>

                          {/* Quick Action Buttons */}
                          <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-80 sm:group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(t)}
                              title="Edit"
                              aria-label="Edit income entry"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(t.id)}
                              title="Delete"
                              aria-label="Delete income entry"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-[var(--brufin-hover-dark)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
