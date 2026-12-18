/**
 * Aggregates monthly income, expenses, balances, and portfolio figures into the overview dashboard.
 */
import React, { useMemo } from 'react';
import {
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Banknote,
  Landmark,
  Edit2,
} from 'lucide-react';
import { Transaction, CreditCard, MonthlyAccountBalance } from '../types';
import { formatINR, getGreetingMessage, formatMonthYear, getCurrentMonthKey } from '../utils/dateUtils';
import { getUnifiedMonthlyBalance } from '../utils/storage';
import { ExpenseDistributionCard } from './ExpenseDistributionCard';

interface Props {
  transactions: Transaction[];
  monthlyTarget: number;
  creditCards: CreditCard[];
  monthlyBalances?: MonthlyAccountBalance[];
  selectedMonth: string; // YYYY-MM or 'All'
  onNavigateToTransactions: () => void;
  onNavigateToIncome: () => void;
  onNavigateToCards: () => void;
  onNavigateToLoans?: () => void;
  onNavigateToBalances?: () => void;
  onOpenUpdateBalance?: (monthKey: string) => void;
}

const DashboardViewComponent: React.FC<Props> = ({
  transactions,
  monthlyTarget,
  creditCards,
  monthlyBalances = [],
  selectedMonth,
  onNavigateToTransactions,
  onNavigateToIncome,
  onNavigateToCards,
  onNavigateToLoans,
  onNavigateToBalances,
  onOpenUpdateBalance,
}) => {
  const greeting = getGreetingMessage();

  const activeMonthKey = selectedMonth === 'All'
    ? (transactions[0]?.date ? transactions[0].date.substring(0, 7) : getCurrentMonthKey())
    : selectedMonth;

  const { totalExpense, totalIncome, ccSpending } = useMemo(() => {
    let expense = 0;
    let income = 0;
    let cardSpend = 0;
    transactions.forEach((t) => {
      if (!t.date?.startsWith(activeMonthKey)) return;
      if (t.type === 'Expense') {
        expense += t.amount;
        if ((t.paymentMode || '').toLowerCase().includes('credit card')) cardSpend += t.amount;
      } else if (t.type === 'Income') {
        income += t.amount;
      }
    });
    return { totalExpense: expense, totalIncome: income, ccSpending: cardSpend };
  }, [transactions, activeMonthKey]);

  const remainingBudget = monthlyTarget - totalExpense;
  const isBudgetOvershot = remainingBudget < 0;
  const spentPercent = Math.round((totalExpense / (monthlyTarget || 1)) * 100);

  // Unified Bank & Cash Balance for active month (single total balance)
  const unifiedBal = useMemo(() => {
    return getUnifiedMonthlyBalance(monthlyBalances, activeMonthKey);
  }, [monthlyBalances, activeMonthKey]);

  const unifiedDiff = unifiedBal.endBalance - unifiedBal.startBalance;
  const currentLiquidDisplay = unifiedBal.endBalance > 0
    ? unifiedBal.endBalance
    : (unifiedBal.startBalance > 0 ? unifiedBal.startBalance : 0);

  return (
    <div className="dashboard-container space-y-4 animate-fadeIn">
      {/* 1. Greeting & EOM Banner (compact info is also available in the dashboard cards on phones) */}
      <div className="hidden sm:flex p-4 sm:p-5 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm items-center justify-between gap-3 transition-colors">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center space-x-1.5 text-slate-500 dark:text-[var(--brufin-muted-on-dark)] text-xs font-semibold uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">Dashboard • {greeting.dateText}</span>
          </div>
          <p className="text-slate-900 dark:text-[var(--brufin-on-dark)] text-sm sm:text-base font-bold break-words">
            {greeting.daysLeft === 0 ? "Last day of the month!" : `${greeting.daysLeft} days left this month`}
          </p>
        </div>
        <div className="flex items-center space-x-3 text-right shrink-0">
          <div>
            <span className="text-xs text-slate-400 dark:text-[var(--brufin-muted-on-dark)] block uppercase font-bold">Target</span>
            <span className="text-sm sm:text-base font-black text-slate-700 dark:text-slate-200">{formatINR(monthlyTarget)}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-summary-grid grid grid-cols-1 items-start gap-4">
      {/* 2. Budget Health Card with Direct Link to Expenses Page */}
      <div data-tour="budget-card" className={`p-4 sm:p-5 rounded-3xl border transition-all shadow-sm dark:shadow-xl ${
        isBudgetOvershot
          ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/40'
          : 'bg-white dark:bg-[var(--brufin-surface)] border-[var(--brufin-line)] dark:border-[var(--brufin-line)]'
      }`}>
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
            Monthly Target Status
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 shrink-0 ${
            isBudgetOvershot
              ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40'
              : 'bg-[var(--brufin-positive-soft)] dark:bg-[var(--brufin-accent-active)]/15 text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)] border-[var(--brufin-positive-border)] dark:border-[var(--brufin-accent-border)]/30'
          }`}>
            {isBudgetOvershot ? (
              <>
                <AlertCircle className="w-3 h-3" />
                <span>Overshot</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>On Track</span>
              </>
            )}
          </span>
        </div>

        {/* Dynamic Status Message */}
        <div className="mb-4">
          <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${
            isBudgetOvershot ? 'text-rose-700 dark:text-rose-400' : 'text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]'
          }`}>
            {totalExpense === 0
              ? 'No spending yet'
              : isBudgetOvershot
                ? `Overshot by ${formatINR(Math.abs(remainingBudget))}`
                : `Free to spend ${formatINR(remainingBudget)}`}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {totalExpense === 0
              ? 'Add your first expense to start tracking your budget.'
              : isBudgetOvershot
                ? `Spending exceeded monthly target of ${formatINR(monthlyTarget)}.`
                : `${formatINR(remainingBudget)} remaining of ${formatINR(monthlyTarget)} target.`}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5 mb-1 sm:mb-5">
          <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={onNavigateToTransactions}
              className="-my-2.5 inline-flex min-h-11 items-center gap-1 underline decoration-slate-400/50 underline-offset-2 transition-colors hover:text-slate-900 dark:hover:text-white"
            >
              <span>Spent: {formatINR(totalExpense)}</span>
              <ArrowRight className="w-3 h-3 inline" />
            </button>
            <span>{spentPercent}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-[var(--brufin-surface-alt)] rounded-full overflow-hidden p-0.5 border border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                spentPercent > 100
                  ? 'bg-rose-500 dark:bg-rose-400'
                  : spentPercent > 80
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-[var(--brufin-positive-ink)] dark:bg-[var(--brufin-positive-ink)]'
              }`}
              style={{ width: `${Math.min(100, spentPercent)}%` }}
            />
          </div>
        </div>

        {/* Quick Navigate Buttons: Expenses & Income */}
        <div className="hidden sm:grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-[var(--brufin-line)]">
          <button
            onClick={onNavigateToTransactions}
            className="flex items-center justify-between gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-[var(--brufin-surface-alt)] group"
          >
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold flex items-center gap-1">
                <ArrowDownLeft className="w-3 h-3 text-rose-500" /> Expenses
              </span>
              <span className="text-xs font-extrabold text-slate-800 dark:text-white block mt-0.5">{formatINR(totalExpense)}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-800 dark:group-hover:text-white transition-colors" />
          </button>

          <button
            onClick={onNavigateToIncome}
            className="flex items-center justify-between gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-[var(--brufin-surface-alt)] group"
          >
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-bold flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3 text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]" /> Income
              </span>
              <span className="text-xs font-extrabold text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)] block mt-0.5">{formatINR(totalIncome)}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-800 dark:group-hover:text-white transition-colors" />
          </button>
        </div>
      </div>

      </div>

      {/* 4. Unified Expense Distribution (Monthly, Day-wise, Specific Date) */}
      <ExpenseDistributionCard
        transactions={transactions}
        selectedMonth={selectedMonth}
        onNavigateToExpenses={onNavigateToTransactions}
      />

      <div className="dashboard-detail-grid grid grid-cols-1 items-start gap-4">
      {/* 6. Unified Bank & Cash Balances Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-2xl bg-[var(--brufin-accent-bg)] flex items-center justify-center text-white shadow-sm shrink-0">
              <Landmark className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <h3 className="text-xs font-black text-slate-800 dark:text-white tracking-tight">
                  Bank & Cash Balance
                </h3>
                {unifiedBal.exists && unifiedDiff !== 0 && (
                  <span className={`text-xs px-1.5 py-0.2 rounded font-extrabold ${
                    unifiedDiff >= 0
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                  }`}>
                    {unifiedDiff >= 0 ? `+${formatINR(unifiedDiff)}` : `-${formatINR(Math.abs(unifiedDiff))}`}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {selectedMonth === 'All' ? 'Latest recorded month' : formatMonthYear(activeMonthKey)}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-sm font-black text-[var(--brufin-accent-ink)] block">
              {formatINR(currentLiquidDisplay)}
            </span>
            <span className="text-xs text-slate-400">Total Liquid</span>
          </div>
        </div>

        {/* 2-Column Start & End Balance Display */}
        <div className="grid grid-cols-2 gap-4 border-t border-[var(--brufin-line)] pt-3 dark:border-[var(--brufin-line)]">
          <div className="pr-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Starting (1st of month)
            </span>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
              {unifiedBal.startBalance > 0 ? formatINR(unifiedBal.startBalance) : '₹0 (Unset)'}
            </span>
          </div>

          <div className="border-l border-[var(--brufin-line)] pl-4 dark:border-[var(--brufin-line)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                Ending / Current
              </span>
              {unifiedDiff !== 0 && (
                <span className={`text-xs font-bold ${unifiedDiff >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {unifiedDiff >= 0 ? `+${formatINR(unifiedDiff)}` : `-${formatINR(Math.abs(unifiedDiff))}`}
                </span>
              )}
            </div>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-0.5 block">
              {unifiedBal.endBalance > 0 ? formatINR(unifiedBal.endBalance) : (unifiedBal.startBalance > 0 ? formatINR(unifiedBal.startBalance) : '₹0 (Unset)')}
            </span>
          </div>
        </div>

        {unifiedBal.notes && (
          <p className="text-xs text-slate-400 italic px-1">
            "{unifiedBal.notes}"
          </p>
        )}

        {/* Action Button & History Link */}
        <div className="flex items-center justify-between pt-1">
          {onNavigateToBalances ? (
            <button
              onClick={onNavigateToBalances}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <span>Balance History</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          ) : (
            <span />
          )}

          {onOpenUpdateBalance && (
            <button
              onClick={() => onOpenUpdateBalance(activeMonthKey)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--brufin-accent-bg)] px-3 py-2 text-xs font-black text-white shadow-sm transition-all hover:bg-[var(--brufin-accent-bg-hover)] active:scale-95 cursor-pointer"
            >
              <Edit2 className="w-3 h-3 stroke-[2.5]" />
              <span>Update Balance</span>
            </button>
          )}
        </div>
      </div>

      {/* 7. Quick Portfolio Teasers (Cards & Loans) */}
      <div className="dashboard-portfolio-grid grid grid-cols-1 gap-3">
        {/* Credit Card Quick Teaser */}
        <div
          onClick={onNavigateToCards}
          className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-all flex items-center justify-between shadow-sm"
        >
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[var(--brufin-surface-alt)] text-slate-700 dark:text-slate-300 flex items-center justify-center border border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-white">Credit Cards</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{creditCards.length} cards tracked</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">{formatINR(ccSpending)}</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        {/* Loans & Liabilities Teaser */}
        {onNavigateToLoans && (
          <div
            onClick={onNavigateToLoans}
            className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-all flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-800/40">
                <Banknote className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-white">Loans & Debt</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Payoff Predictor</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400">Schedule</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export const DashboardView = React.memo(DashboardViewComponent);
