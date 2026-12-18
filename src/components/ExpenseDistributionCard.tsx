/**
 * Aggregates expense categories into the primary horizontal bar breakdown, including amounts and relative shares.
 */
import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Zap,
  Tag,
  CreditCard,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import { Transaction } from '../types';
import { formatINR, formatMonthYear, formatDateLabel, getTodayDateString } from '../utils/dateUtils';
import { EXPENSE_CATEGORIES, getCategoryMeta, getThemedCategoryColor } from '../utils/categories';
import { CategoryIcon } from './CategoryIcon';

export type DistributionFilterMode = 'monthly' | 'day_wise' | 'specific_date';
export type DistributionChartMode = 'category' | 'method';

interface Props {
  transactions: Transaction[];
  selectedMonth: string; // YYYY-MM or 'All'
  onNavigateToExpenses?: () => void;
  onEditTransaction?: (transaction: Transaction) => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

const METHOD_COLORS = [
  'var(--chart-color-1)',
  'var(--chart-color-2)',
  'var(--chart-color-3)',
  'var(--chart-color-4)',
  'var(--chart-color-5)',
  'var(--chart-color-6)',
  'var(--chart-color-7)',
  'var(--chart-color-8)',
  'var(--chart-color-9)',
  'var(--chart-color-10)',
  'var(--chart-color-11)',
  'var(--chart-color-12)',
  'var(--chart-color-13)',
];

const getCategoryChartColor = (name: string) => {
  const knownIndex = EXPENSE_CATEGORIES.findIndex((category) => category.name.toLowerCase() === name.toLowerCase());
  if (knownIndex >= 0) return METHOD_COLORS[knownIndex % METHOD_COLORS.length];

  let hash = 0;
  for (const character of name.toLowerCase()) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return METHOD_COLORS[Math.abs(hash) % METHOD_COLORS.length];
};

const ExpenseDistributionCardComponent: React.FC<Props> = ({
  transactions,
  selectedMonth,
  onNavigateToExpenses,
  onEditTransaction,
  title = 'Expense Distribution',
  subtitle,
  className = '',
}) => {
  const [filterMode, setFilterMode] = useState<DistributionFilterMode>('monthly');
  const [chartMode, setChartMode] = useState<DistributionChartMode>('category');
  const [specificDate, setSpecificDate] = useState<string>(() => {
    // If selectedMonth is current, default to today; otherwise default to 1st of selectedMonth
    const today = getTodayDateString();
    if (selectedMonth !== 'All' && !today.startsWith(selectedMonth)) {
      return `${selectedMonth}-01`;
    }
    return today;
  });

  // Calculate elapsed days in the period for Day-wise burn velocity
  const { daysElapsed } = useMemo(() => {
    const today = new Date();
    if (selectedMonth === 'All') {
      const dates = transactions.filter((t) => t.type === 'Expense' && t.date).map((t) => t.date).sort();
      if (dates.length === 0) return { daysElapsed: 1 };
      const [year, month, day] = dates[0].split('-').map(Number);
      const firstExpense = new Date(year, month - 1, day);
      const elapsed = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - firstExpense.getTime()) / 86_400_000) + 1;
      return { daysElapsed: Math.max(1, elapsed) };
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    const isCurrent = today.getFullYear() === y && today.getMonth() + 1 === m;
    const elapsed = isCurrent ? Math.min(today.getDate(), totalDays) : totalDays;
    return { daysElapsed: Math.max(1, elapsed) };
  }, [selectedMonth, transactions]);

  // Filtered expense transactions according to the active filter mode
  const activeExpenses = useMemo(() => {
    return transactions.filter((t) => {
      if (t.type !== 'Expense') return false;

      if (filterMode === 'specific_date') {
        return t.date === specificDate;
      }

      // For 'monthly' and 'day_wise', filter by selectedMonth
      if (selectedMonth !== 'All' && (!t.date || !t.date.startsWith(selectedMonth))) {
        return false;
      }

      return true;
    });
  }, [transactions, selectedMonth, filterMode, specificDate]);

  const totalExpenseAmount = useMemo(() => {
    return activeExpenses.reduce((sum, t) => sum + t.amount, 0);
  }, [activeExpenses]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    activeExpenses.forEach((t) => {
      if (!map[t.category]) map[t.category] = { amount: 0, count: 0 };
      map[t.category].amount += t.amount;
      map[t.category].count += 1;
    });

    return Object.entries(map)
      .map(([name, data]) => {
        const percent = totalExpenseAmount > 0 ? (data.amount / totalExpenseAmount) * 100 : 0;
        const avgDaily = Math.round(data.amount / daysElapsed);
        const meta = getCategoryMeta(name);
        const color = getCategoryChartColor(name);
        return { name, amount: data.amount, count: data.count, percent, avgDaily, meta, color };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [activeExpenses, totalExpenseAmount, daysElapsed]);

  // Payment Method breakdown
  const methodBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    activeExpenses.forEach((t) => {
      const mode = t.paymentMode || 'Other';
      if (!map[mode]) map[mode] = { amount: 0, count: 0 };
      map[mode].amount += t.amount;
      map[mode].count += 1;
    });

    return Object.entries(map)
      .map(([name, data], idx) => {
        const percent = totalExpenseAmount > 0 ? (data.amount / totalExpenseAmount) * 100 : 0;
        const avgDaily = Math.round(data.amount / daysElapsed);
        const color = METHOD_COLORS[idx % METHOD_COLORS.length];
        return { name, amount: data.amount, count: data.count, percent, avgDaily, color };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [activeExpenses, totalExpenseAmount, daysElapsed]);

  // Helpers to shift specific date by +/- 1 day
  const handleShiftDate = (days: number) => {
    const d = new Date(specificDate);
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setSpecificDate(`${y}-${m}-${day}`);
  };

  const handleSetToday = () => {
    setSpecificDate(getTodayDateString());
  };

  return (
    <div
      className={`expense-distribution-container p-3.5 sm:p-5 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-3 sm:space-y-4 transition-colors ${className}`}
    >
      {/* Top Header: Title, Subtitle, and Optional "View All" link */}
      <div className="expense-distribution-header flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center space-x-2.5">
          <div className="w-8 h-8 rounded-2xl bg-[var(--brufin-accent-bg)] dark:bg-[var(--brufin-accent-soft)] dark:text-[var(--brufin-accent-ink)] text-[var(--brufin-accent-on)] flex items-center justify-center shadow-sm shrink-0">
            <BarChart3 className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-[var(--brufin-on-dark)] tracking-tight">
                {title}
              </h3>
              {filterMode === 'monthly' && (
                <span className="text-xs sm:text-xs font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">
                  {selectedMonth === 'All' ? 'All Time' : formatMonthYear(selectedMonth)}
                </span>
              )}
              {filterMode === 'day_wise' && (
                <span className="text-xs sm:text-xs font-bold px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                  {daysElapsed} {daysElapsed === 1 ? 'day' : 'days'} velocity
                </span>
              )}
              {filterMode === 'specific_date' && (
                <span className="text-xs sm:text-xs font-bold px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                  Single Day
                </span>
              )}
            </div>
            <p className="hidden sm:block text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              {subtitle ||
                (filterMode === 'monthly'
                  ? 'Monthly totals & distribution'
                  : filterMode === 'day_wise'
                  ? 'Average daily velocity across categories'
                  : `Expenses on ${formatDateLabel(specificDate)}`)}
            </p>
          </div>
        </div>

        {onNavigateToExpenses && (
          <button
            onClick={onNavigateToExpenses}
            className="hidden min-h-11 shrink-0 items-center gap-1 rounded-lg px-1 text-xs font-bold text-[var(--brufin-accent-deep)] transition-transform hover:underline active:scale-95 dark:text-[var(--brufin-accent-ink)] sm:flex"
          >
            <span>Expenses Tab</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Primary Filter Tabs: Monthly vs Day-wise vs Specific Date */}
      <div className="grid gap-2 border-y border-[var(--brufin-line)]/40 dark:border-[var(--brufin-line)] py-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:py-2.5">
        {/* Time Filters */}
        <div className="grid auto-cols-fr grid-flow-col items-stretch gap-1 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] p-1 text-xs font-bold sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => setFilterMode('monthly')}
            className={`brufin-segment flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 sm:px-2.5 ${
              filterMode === 'monthly'
                ? 'brufin-selected'
                 : 'border-transparent text-slate-600 hover:border-[var(--brufin-line)] hover:bg-[var(--brufin-surface)] hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
            }`}
          >
            <Calendar className="hidden sm:block w-3 h-3" />
            <span>Monthly</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('day_wise')}
            className={`brufin-segment flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 sm:px-2.5 ${
              filterMode === 'day_wise'
                ? 'brufin-selected'
                 : 'border-transparent text-slate-600 hover:border-[var(--brufin-line)] hover:bg-[var(--brufin-surface)] hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
            }`}
          >
            <Zap className="hidden sm:block w-3 h-3" />
            <span>Day-wise</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('specific_date')}
            className={`brufin-segment flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 sm:px-2.5 ${
              filterMode === 'specific_date'
                ? 'brufin-selected'
                 : 'border-transparent text-slate-600 hover:border-[var(--brufin-line)] hover:bg-[var(--brufin-surface)] hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
            }`}
          >
            <CalendarDays className="hidden sm:block w-3 h-3" />
            <span className="sm:hidden">Date</span>
            <span className="hidden sm:inline">Specific Date</span>
          </button>
        </div>

        {/* View Toggle: By Category vs By Method */}
        <div className="grid auto-cols-fr grid-flow-col items-stretch gap-1 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] p-1 text-xs font-bold sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => setChartMode('category')}
            className={`brufin-segment flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 sm:px-2.5 ${
              chartMode === 'category'
                ? 'brufin-selected'
                 : 'border-transparent text-slate-600 hover:border-[var(--brufin-line)] hover:bg-[var(--brufin-surface)] hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
            }`}
          >
            <Tag className="hidden sm:block w-3 h-3" />
            <span>Category</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('method')}
            className={`brufin-segment flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg border px-1.5 py-1 sm:px-2.5 ${
              chartMode === 'method'
                ? 'brufin-selected'
                 : 'border-transparent text-slate-600 hover:border-[var(--brufin-line)] hover:bg-[var(--brufin-surface)] hover:text-slate-900 dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
            }`}
          >
            <CreditCard className="hidden sm:block w-3 h-3" />
            <span>Method</span>
          </button>
        </div>
      </div>

      {/* Specific Date Picker Toolbar (visible when 'specific_date' is active) */}
      {filterMode === 'specific_date' && (
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] flex flex-wrap items-center justify-between gap-2 text-xs animate-fadeIn">
          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => handleShiftDate(-1)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-surface-alt)] text-slate-700 dark:text-white transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="min-h-11 bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-2.5 py-1 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            />

            <button
              type="button"
              onClick={() => handleShiftDate(1)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-surface-alt)] text-slate-700 dark:text-white transition-colors"
              title="Next Day"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleSetToday}
              className="min-h-11 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface)] text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] px-3 text-xs font-bold hover:bg-[var(--brufin-accent-soft)]/40 transition-colors"
            >
              Today
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {formatDateLabel(specificDate)} •{' '}
            <span className="font-bold text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)]">
              {formatINR(totalExpenseAmount)}
            </span>
          </div>
        </div>
      )}

      {/* Content Area: Chart & Breakdown or Empty State */}
      {activeExpenses.length === 0 ? (
        <div className="space-y-1.5 border-t border-[var(--brufin-line)] px-4 py-8 text-center text-xs text-slate-500 dark:border-[var(--brufin-line)] dark:text-slate-400">
          <Sparkles className="mx-auto h-5 w-5 text-[var(--brufin-accent-ink)]" />
          <p className="font-semibold text-slate-600 dark:text-slate-400">
            {filterMode === 'specific_date'
              ? `No expenses recorded on ${formatDateLabel(specificDate)}`
              : 'No expenses recorded for this period.'}
          </p>
          <p className="text-xs">
            {filterMode === 'specific_date' ? 'Select another date or add an expense for this day.' : 'Tap + to add your first expense.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 py-1">
            <div>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {chartMode === 'category' ? 'Spending by Category' : 'Spending by Payment Method'}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {activeExpenses.length} {activeExpenses.length === 1 ? 'transaction' : 'transactions'}
                {filterMode === 'day_wise' ? ` · ${daysElapsed} ${daysElapsed === 1 ? 'day' : 'days'}` : ''}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-400 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider">
                {filterMode === 'day_wise' ? 'Daily Average' : 'Total'}
              </p>
              <p className="text-sm font-black text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)] tracking-tight">
                {formatINR(filterMode === 'day_wise' ? Math.round(totalExpenseAmount / daysElapsed) : totalExpenseAmount)}
              </p>
            </div>
          </div>

          <div className="divide-y-0">
              {(chartMode === 'category' ? categoryBreakdown : methodBreakdown).map((item: any) => {
                const color = item.color;
                return (
                  <div
                    key={item.name}
                    className="space-y-1.5 border-b border-[var(--brufin-line)]/70 py-2.5 last:border-b-0 dark:border-[var(--brufin-line)]/70 sm:space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center space-x-2 sm:space-x-2.5">
                        {item.meta ? (
                          <div
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-slate-100 dark:bg-[#30353D] flex items-center justify-center shrink-0 border border-black/5 dark:border-white/5"
                            style={{ color }}
                          >
                            <CategoryIcon name={item.meta.icon} className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          </div>
                        ) : (
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                          />
                        )}
                        <div className="min-w-0 break-words">
                          <span className="font-bold text-slate-800 dark:text-[var(--brufin-on-dark)] break-words block">
                            {item.name}
                          </span>
                          <span className="hidden sm:block text-xs text-slate-400 dark:text-[var(--brufin-muted-on-dark)]">
                            {item.count} {item.count === 1 ? 'transaction' : 'transactions'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <div className="flex items-center justify-end space-x-1.5">
                          <span className="font-black text-slate-900 dark:text-white">
                            {formatINR(item.amount)}
                          </span>
                          <span className="text-xs font-bold px-1.5 py-0.2 rounded bg-slate-200 dark:bg-[var(--brufin-surface)] text-slate-700 dark:text-[var(--brufin-accent-ink)]">
                            {item.percent.toFixed(1)}%
                          </span>
                        </div>
                        {filterMode === 'day_wise' && (
                          <div className="text-xs font-bold text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)]">
                            ~{formatINR(item.avgDaily)}/day
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ranked share bar */}
                    <div
                      className="w-full h-2 bg-slate-200/80 dark:bg-[#30353D] rounded-full overflow-hidden"
                      role="progressbar"
                      aria-label={`${item.name} share of expenses`}
                      aria-valuenow={Math.round(item.percent)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.percent))}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Specific Date: List of transactions on that date */}
          {filterMode === 'specific_date' && activeExpenses.length > 0 && (
            <div className="pt-2 border-t border-[var(--brufin-line)]/40 dark:border-[var(--brufin-line)] space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Transactions on {formatDateLabel(specificDate)} ({activeExpenses.length})
              </span>
              <div>
                {activeExpenses.map((t) => {
                  const meta = getCategoryMeta(t.category);
                  const categoryColor = getThemedCategoryColor(meta.name, meta.color);
                  return (
                    <div
                      key={t.id}
                      onClick={() => onEditTransaction?.(t)}
                      role={onEditTransaction ? 'button' : undefined}
                      tabIndex={onEditTransaction ? 0 : undefined}
                      onKeyDown={(event) => {
                        if (!onEditTransaction) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onEditTransaction(t);
                        }
                      }}
                      className={`flex items-center justify-between gap-2 border-b border-[var(--brufin-line)]/60 py-2.5 last:border-b-0 dark:border-[var(--brufin-line)] ${
                        onEditTransaction ? 'cursor-pointer rounded-lg px-1 transition-colors hover:bg-[var(--brufin-canvas)] dark:hover:bg-[var(--brufin-surface-alt)]' : ''
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div
                          className="category-chip w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={{ '--cat-color': categoryColor } as React.CSSProperties}
                        >
                          <CategoryIcon name={meta.icon} className="w-3 h-3" />
                        </div>
                        <div className="break-words">
                          <span className="text-xs font-bold text-slate-800 dark:text-white break-words block">
                            {t.description || t.category}
                          </span>
                          <span className="text-xs text-slate-400">
                            {t.paymentMode || 'Cash'} {t.remarks ? `• ${t.remarks}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)] shrink-0">
                        {formatINR(t.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const ExpenseDistributionCard = React.memo(ExpenseDistributionCardComponent);
