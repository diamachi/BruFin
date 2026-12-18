/**
 * Filters expense records for the selected month, groups them by date, and highlights recurring bills that still need posting.
 */
import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Trash2,
  X,
  Clock,
  Zap,
  Plus,
  CheckCircle2,
  Receipt,
  Repeat,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Transaction, CreditCard, PaymentMethodItem, RecurringPayment } from '../types';
import { formatINR, formatDateLabel, formatMonthYear, getTodayDateString, getCurrentMonthKey } from '../utils/dateUtils';
import { getCategoryMeta, getCategoryOptions, getPaymentModes, getThemedCategoryColor } from '../utils/categories';
import { getRecurringPaymentStatuses } from '../utils/storage';
import { CategoryIcon } from './CategoryIcon';

interface Props {
  transactions: Transaction[];
  recurringPayments: RecurringPayment[];
  selectedMonth: string;
  onEditTransaction: (t: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onOpenAddRecurring: () => void;
  onPostRecurring: (rec: RecurringPayment) => void;
  onPostAllDueRecurring: () => void;
  creditCards?: CreditCard[];
  paymentMethods?: PaymentMethodItem[];
  expenseCategories?: string[];
}

export const ExpensesView: React.FC<Props> = ({
  transactions,
  recurringPayments,
  selectedMonth,
  onEditTransaction,
  onDeleteTransaction,
  onOpenAddRecurring,
  onPostRecurring,
  onPostAllDueRecurring,
  creditCards = [],
  paymentMethods = [],
  expenseCategories,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [paymentModeFilter, setPaymentModeFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [showAllRecurringRules, setShowAllRecurringRules] = useState(false);

  const activeMonthKey = selectedMonth === 'All'
    ? (transactions[0]?.date ? transactions[0].date.substring(0, 7) : getCurrentMonthKey())
    : selectedMonth;

  const paymentModes = useMemo(() => getPaymentModes(creditCards, paymentMethods), [creditCards, paymentMethods]);
  const categoryOptions = useMemo(() => getCategoryOptions('Expense', expenseCategories), [expenseCategories]);

  // Recurring bills status for this month
  const recurringStatuses = useMemo(() => {
    return getRecurringPaymentStatuses(recurringPayments, transactions, activeMonthKey);
  }, [recurringPayments, transactions, activeMonthKey]);

  // Pending recurring bills that have NOT been added yet this month
  const pendingRecurringBills = useMemo(() => {
    return recurringStatuses.filter((s) => s.isActive && !s.isPaid);
  }, [recurringStatuses]);

  const totalPendingAmount = useMemo(() => {
    return pendingRecurringBills.reduce((sum, s) => sum + s.recurring.amount, 0);
  }, [pendingRecurringBills]);

  // Filtered expense transactions only
  const expenseTransactions = useMemo(() => {
    return transactions.filter((t) => {
      // Must be an Expense
      if (t.type !== 'Expense') return false;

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
  }, [transactions, selectedMonth, categoryFilter, paymentModeFilter, searchQuery]);

  // Aggregate stats
  const totalExpenseAmount = useMemo(() => {
    return expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
  }, [expenseTransactions]);

  // Compute days in period & days elapsed for accurate daily average
  const { daysElapsed } = useMemo(() => {
    const today = new Date();
    if (selectedMonth === 'All') {
      const dates = new Set(expenseTransactions.map((t) => t.date));
      const count = Math.max(1, dates.size);
      return { daysElapsed: count };
    }
    const [y, m] = selectedMonth.split('-').map(Number);
    const totalDays = new Date(y, m, 0).getDate();
    const isCurrent = today.getFullYear() === y && today.getMonth() + 1 === m;
    const elapsed = isCurrent ? Math.min(today.getDate(), totalDays) : totalDays;
    return {
      daysElapsed: Math.max(1, elapsed),
    };
  }, [selectedMonth, expenseTransactions]);

  const avgDailyTotal = Math.round(totalExpenseAmount / daysElapsed);

  // Sorted expenses newest first
  const sortedExpenses = useMemo(() => {
    return [...expenseTransactions].sort((a, b) => {
      const dateA = a.date || '';
      const dateB = b.date || '';
      return dateB.localeCompare(dateA);
    });
  }, [expenseTransactions]);

  // Group sorted expenses by date with daily totals
  const groupedByDate = useMemo(() => {
    const groups: { dateKey: string; items: Transaction[]; total: number }[] = [];
    const map = new Map<string, Transaction[]>();

    sortedExpenses.forEach((t) => {
      const key = t.date || 'Unknown Date';
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(t);
    });

    map.forEach((items, dateKey) => {
      const total = items.reduce((sum, t) => sum + t.amount, 0);
      groups.push({ dateKey, items, total });
    });

    return groups;
  }, [sortedExpenses]);

  const formatDateHeader = (dateStr: string) => {
    if (!dateStr || dateStr === 'Unknown Date') return 'Other Expenses';
    const today = getTodayDateString();
    if (dateStr === today) return 'Today';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (dateStr === yStr) return 'Yesterday';
    return formatDateLabel(dateStr);
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. Page Header & Stats Banner (Zero clutter, no redundant add/help buttons) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm transition-colors">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5 text-slate-500 dark:text-[var(--brufin-muted-on-dark)] text-xs font-semibold uppercase tracking-wider">
              <Receipt className="w-3.5 h-3.5 text-[var(--brufin-accent-ink)] shrink-0" />
              <span className="truncate">Expenses • {selectedMonth === 'All' ? 'All Time' : formatMonthYear(selectedMonth)}</span>
            </div>
            <p className="text-2xl font-black text-[var(--brufin-accent-ink)] mt-1 tracking-tight">
              {formatINR(totalExpenseAmount)}
            </p>
          </div>
        </div>

        {/* Sub-bar with clean stats */}
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[var(--brufin-line)]/40 dark:border-[var(--brufin-line)]/60 text-xs">
          <span className="text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
            {expenseTransactions.length} {expenseTransactions.length === 1 ? 'transaction' : 'transactions'}
          </span>
          <span className="text-slate-300 dark:text-[#4A5250]">•</span>
          <span className="text-xs font-bold text-slate-700 dark:text-[var(--brufin-on-dark)]">
            Avg: <strong className="text-[var(--brufin-accent-ink)]">~{formatINR(avgDailyTotal)}</strong>/day
          </span>
        </div>
      </div>

      {/* 2. RECURRING BILLS CARD: Shows unposted bills at the start of month, disappears when added */}
      {pendingRecurringBills.length > 0 ? (
        <div className="p-4 rounded-3xl bg-gradient-to-br from-[#FFF8F3] via-white to-[#FDF2E9] dark:from-[var(--brufin-surface-alt)] dark:via-[#202328] dark:to-[var(--brufin-surface-alt)] border-2 border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-md space-y-3.5 animate-fadeIn">
          {/* Card Header: Single row, clean title with count, zero clutter */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center space-x-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-xl bg-[var(--brufin-accent-bg)] flex items-center justify-center text-white shrink-0">
                <Clock className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] leading-tight truncate">
                    Recurring Bills Due
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-full text-xs font-bold bg-[var(--brufin-accent-bg)]/15 text-[var(--brufin-accent-ink)] shrink-0">
                    {pendingRecurringBills.length}
                  </span>
                </div>
                <p className="text-xs sm:text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)] mt-0.5 truncate">
                  Total due: <strong className="text-slate-800 dark:text-[var(--brufin-on-dark)] font-bold">{formatINR(totalPendingAmount)}</strong>
                </p>
              </div>
            </div>

            <button
              onClick={onPostAllDueRecurring}
              className="px-3 py-1.5 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0 whitespace-nowrap cursor-pointer"
              title="Post all due recurring bills to this month's expenses"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Post All</span>
            </button>
          </div>

          {/* Pending Bills List: Tap "+ Add" and it disappears from this list! */}
          <div className="space-y-2">
            {pendingRecurringBills.map(({ recurring: r }) => (
              <div
                key={r.id}
                className="p-3 rounded-2xl bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm flex items-center justify-between gap-2 transition-all hover:border-[var(--brufin-accent-border)]/50"
              >
                <div className="min-w-0 flex items-center space-x-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface)] flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 border border-[var(--brufin-line)]/60 dark:border-[var(--brufin-line)]">
                    <CategoryIcon name={getCategoryMeta(r.category).icon} className="w-4 h-4" />
                  </div>
                  <div className="truncate">
                    <div className="flex items-center space-x-1.5">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {r.name}
                      </h4>
                      {r.dueDay && (
                        <span className="text-xs px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 font-semibold shrink-0">
                          Due {r.dueDay}th
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {r.paymentMode.replace('Credit Card - ', 'CC: ')} • {r.validTill || 'Recurring'}
                    </p>
                  </div>
                </div>

                {/* Amount and High-Contrast Add Button */}
                <div className="flex items-center space-x-2.5 shrink-0">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {formatINR(r.amount)}
                  </span>
                  <button
                    onClick={() => onPostRecurring(r)}
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-black shadow-sm flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                    title="Add this bill to expenses"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="text-xs">Bills disappear from here as soon as you add them.</span>
            <button
              onClick={onOpenAddRecurring}
              className="text-[var(--brufin-accent-ink)] font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add New Rule</span>
            </button>
          </div>
        </div>
      ) : (
        /* When all bills are posted or none due, show a clean, subtle bar with manage rules toggle */
        <div className="p-3 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {recurringPayments.length > 0
                ? `All ${recurringPayments.length} monthly recurring bills recorded for ${formatMonthYear(activeMonthKey)}`
                : 'No recurring bills yet — add subscriptions or fixed payments to post them each month'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {recurringPayments.length > 0 && (
              <button
                onClick={() => setShowAllRecurringRules(!showAllRecurringRules)}
                className="px-2 py-1 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[var(--brufin-surface-alt)] flex items-center gap-1 cursor-pointer"
              >
                <span>{showAllRecurringRules ? 'Hide Rules' : 'View Rules'}</span>
                {showAllRecurringRules ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
            <button
              onClick={onOpenAddRecurring}
              className={`px-2.5 py-1 rounded-xl font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                recurringPayments.length === 0
                  ? 'bg-[var(--brufin-accent-bg)] text-white shadow-sm hover:bg-[var(--brufin-accent-bg-hover)]'
                  : 'bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] text-[var(--brufin-accent-ink)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:bg-[var(--brufin-accent-soft)]/30'
              }`}
            >
              <Plus className="w-3 h-3" />
              <span>{recurringPayments.length === 0 ? 'Add first bill' : 'New Bill'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Collapsible View of All Configured Recurring Rules */}
      {showAllRecurringRules && recurringPayments.length > 0 && (
        <div className="p-4 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-[var(--brufin-line)]/40 dark:border-[var(--brufin-line)] pb-2">
            <span className="text-xs font-bold text-[var(--brufin-accent-ink)] flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5" />
              <span>All Active Recurring Rules ({recurringPayments.length})</span>
            </span>
            <button
              onClick={onOpenAddRecurring}
              className="text-xs font-bold text-[var(--brufin-accent-ink)] hover:underline cursor-pointer"
            >
              + Add Bill
            </button>
          </div>

          <div className="space-y-1.5">
            {recurringStatuses.map(({ recurring: r, isPaid, isActive }) => (
              <div
                key={r.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)]/50 dark:border-[var(--brufin-line)] flex items-center justify-between text-xs"
              >
                <div className="truncate pr-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{r.name}</span>
                    {!isActive ? (
                      <span className="text-xs px-1.5 py-0.2 rounded bg-slate-200 dark:bg-[var(--brufin-line)] text-slate-600 dark:text-slate-300 font-bold">Inactive</span>
                    ) : isPaid ? (
                      <span className="text-xs px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 font-bold">
                        ✓ Recorded this month
                      </span>
                    ) : (
                      <span className="text-xs px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 font-bold">
                        Due
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {r.validTill} • Due on {r.dueDay || '5'}th via {r.paymentMode.replace('Credit Card - ', 'CC: ')}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-slate-900 dark:text-white">{formatINR(r.amount)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Search and Category Filters */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search expenses by title, category, payment mode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-2xl pl-9 pr-8 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[var(--brufin-accent-ink)] shadow-sm transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-2xl border transition-all cursor-pointer ${
              showFilters || categoryFilter !== 'All' || paymentModeFilter !== 'All'
                ? 'bg-[var(--brufin-accent-bg)] text-white border-[var(--brufin-accent-border)]'
                : 'bg-white dark:bg-[var(--brufin-surface)] text-slate-600 dark:text-slate-400 border-[var(--brufin-line)] dark:border-[var(--brufin-line)]'
            }`}
            title="Filter options"
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Dropdowns */}
        {showFilters && (
          <div className="p-3 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-2.5 animate-fadeIn text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Category
                </label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {categoryOptions.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentModeFilter}
                  onChange={(e) => setPaymentModeFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none"
                >
                  <option value="All">All Payment Modes</option>
                  {paymentModes.map((pm) => (
                    <option key={pm.name} value={pm.name}>{pm.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {(categoryFilter !== 'All' || paymentModeFilter !== 'All') && (
              <button
                onClick={() => {
                  setCategoryFilter('All');
                  setPaymentModeFilter('All');
                }}
                className="text-xs font-bold text-[var(--brufin-accent-ink)] hover:underline block ml-auto cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* 4. Complete Scrollable Expense List (Grouped by Date, Minimal Cards) */}
      <div className="space-y-4">
        {groupedByDate.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] flex items-center justify-center mx-auto text-[var(--brufin-accent-ink)]">
              <Receipt className="w-6 h-6 stroke-[1.5]" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No expenses found</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {searchQuery || categoryFilter !== 'All' || paymentModeFilter !== 'All'
                  ? 'Try clearing the search or category filter.'
                  : 'Tap the + button below to add an expense.'}
              </p>
            </div>
          </div>
        ) : (
          groupedByDate.map(({ dateKey, items, total }) => (
            <div key={dateKey} className="space-y-1.5">
              {/* Clean Date Header with Day Total */}
              <div className="flex items-center justify-between px-2 pt-1">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-tight">
                  {formatDateHeader(dateKey)}
                </span>
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                  {items.length} {items.length === 1 ? 'item' : 'items'} • {formatINR(total)}
                </span>
              </div>

              {/* Minimal Expense Cards */}
              <div className="space-y-1.5">
                {items.map((t) => {
                  const meta = getCategoryMeta(t.category);
                  const categoryColor = getThemedCategoryColor(meta.name, meta.color);
                  return (
                    <div
                      key={t.id}
                      onClick={() => onEditTransaction(t)}
                      className="p-3 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)]/70 dark:border-[var(--brufin-line)] shadow-xs flex items-center justify-between gap-3 transition-all hover:border-[var(--brufin-accent-border)]/50 cursor-pointer active:scale-[0.99]"
                    >
                      {/* Left: Category Icon with subtle color tint + Clean Title & Meta */}
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div
                          className="category-chip w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-black/5 dark:border-white/5"
                          style={{ '--cat-color': categoryColor } as React.CSSProperties}
                        >
                          <CategoryIcon name={meta.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] truncate leading-tight">
                            {t.description || t.category}
                          </h4>
                          <p className="text-xs sm:text-xs text-slate-400 dark:text-[var(--brufin-muted-on-dark)] mt-0.5 truncate">
                            {t.category} • {t.paymentMode.replace('Credit Card - ', 'CC: ')}
                          </p>
                        </div>
                      </div>

                      {/* Right: Bold Amount + Minimal Delete Action */}
                      <div className="flex items-center space-x-2.5 shrink-0">
                        <span className="text-xs sm:text-sm font-black text-[var(--brufin-accent-ink)]">
                          -{formatINR(t.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTransaction(t.id);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:text-slate-500 dark:hover:text-rose-400 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                          title="Delete"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
