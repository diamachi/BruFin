/**
 * Selects monthly account balances and edits opening/closing amounts for the chosen month.
 */
import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Landmark, Plus, Edit2, Calendar, X, Check } from 'lucide-react';
import { MonthlyAccountBalance } from '../types';
import { formatINR, formatMonthYear, getCurrentMonthKey } from '../utils/dateUtils';
import { getUnifiedMonthlyBalance, updateUnifiedMonthlyBalance } from '../utils/storage';
import { ScreenSummaryHeader } from './ScreenHeaders';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  monthlyBalances: MonthlyAccountBalance[];
  selectedMonth: string;
  onUpdateBalances: (balances: MonthlyAccountBalance[]) => void;
}

const BalancesViewComponent: React.FC<Props> = ({
  monthlyBalances,
  selectedMonth,
  onUpdateBalances,
}) => {
  // Active month key (if selectedMonth is All, pick latest recorded month or current month)
  const activeMonth = useMemo(() => {
    if (selectedMonth !== 'All') return selectedMonth;
    const months = Array.from(new Set(monthlyBalances.map((b) => b.month))).sort().reverse();
    return months[0] || getCurrentMonthKey();
  }, [selectedMonth, monthlyBalances]);

  // Modal states for editing a month's balance
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [targetMonth, setTargetMonth] = useState(activeMonth);
  const [inputStart, setInputStart] = useState<string>('');
  const [inputEnd, setInputEnd] = useState<string>('');
  const [inputNotes, setInputNotes] = useState<string>('');

  const dialogRef = useModalDialog<HTMLDivElement>(isEditModalOpen, () => setIsEditModalOpen(false));

  // Active month balance
  const activeBal = useMemo(() => {
    return getUnifiedMonthlyBalance(monthlyBalances, activeMonth);
  }, [monthlyBalances, activeMonth]);

  const activeDiff = activeBal.endBalance - activeBal.startBalance;
  const activePct = activeBal.startBalance > 0 ? (activeDiff / activeBal.startBalance) * 100 : 0;

  // Multi-month history list (sorted descending by month)
  const allMonths = useMemo(() => {
    const monthSet = Array.from(new Set(monthlyBalances.map((b) => b.month)));
    if (!monthSet.includes(activeMonth)) monthSet.push(activeMonth);
    return monthSet.sort().reverse().map((m) => {
      const b = getUnifiedMonthlyBalance(monthlyBalances, m);
      const diff = b.endBalance - b.startBalance;
      const pct = b.startBalance > 0 ? (diff / b.startBalance) * 100 : 0;
      return {
        month: m,
        startBalance: b.startBalance,
        endBalance: b.endBalance,
        difference: diff,
        percentChange: pct,
        notes: b.notes,
        isPositive: diff >= 0,
      };
    });
  }, [monthlyBalances, activeMonth]);

  // Open edit modal
  const handleOpenEdit = (m: string) => {
    setTargetMonth(m);
    const existing = getUnifiedMonthlyBalance(monthlyBalances, m);
    setInputStart(existing.startBalance ? existing.startBalance.toString() : '');
    setInputEnd(existing.endBalance ? existing.endBalance.toString() : '');
    setInputNotes(existing.notes || '');
    setIsEditModalOpen(true);
  };

  // Save monthly balance
  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    const s = parseFloat(inputStart) || 0;
    const end = parseFloat(inputEnd) || 0;

    const updated = updateUnifiedMonthlyBalance(monthlyBalances, targetMonth, s, end, inputNotes);
    onUpdateBalances(updated);
    setIsEditModalOpen(false);
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. Header Banner */}
      <ScreenSummaryHeader
        icon={Landmark}
        eyebrow={`Bank & Cash Balance · ${formatMonthYear(activeMonth)}`}
        value={formatINR(activeBal.endBalance || activeBal.startBalance)}
        tone="accent"
        description="Total liquid reserve across banks & cash"
        action={
          <button
            type="button"
            onClick={() => handleOpenEdit(activeMonth)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--brufin-accent-bg)] px-4 py-2.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[var(--brufin-accent-bg-hover)] active:scale-95 cursor-pointer"
          >
            <Edit2 className="h-3.5 w-3.5 stroke-[2.5]" />
            <span className="whitespace-nowrap">Update Balance</span>
          </button>
        }
      />

      {/* 2. Month Overview Card: Starting vs Ending vs Difference */}
      <div className="space-y-3 rounded-3xl border border-[var(--brufin-line)] bg-white p-4 shadow-sm dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {formatMonthYear(activeMonth)} Cash Flow Snapshot
          </span>
          <span className={`self-start whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold sm:self-auto ${
            activeDiff >= 0
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'
          }`}>
            {activeDiff >= 0 ? `+${formatINR(activeDiff)} (+${activePct.toFixed(1)}%)` : `-${formatINR(Math.abs(activeDiff))} (${activePct.toFixed(1)}%)`}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-[var(--brufin-line)] pt-3">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              Starting (1st of month)
            </span>
            <span className="mt-1 block break-words text-sm font-bold text-slate-900 dark:text-white">
              {activeBal.startBalance > 0 ? formatINR(activeBal.startBalance) : 'Not recorded'}
            </span>
          </div>

          <div className="border-l border-[var(--brufin-line)] pl-4">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              Ending (End of month)
            </span>
            <span className="mt-1 block break-words text-sm font-bold text-slate-900 dark:text-white">
              {activeBal.endBalance > 0 ? formatINR(activeBal.endBalance) : (activeBal.startBalance > 0 ? formatINR(activeBal.startBalance) : 'Not recorded')}
            </span>
          </div>
        </div>

        {activeBal.notes && (
          <p className="break-words px-0.5 text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">
            "{activeBal.notes}"
          </p>
        )}
      </div>

      {/* 3. Monthly Balance History Table/Cards */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)]" />
            <span>Monthly Balance History</span>
          </div>
          <button
            onClick={() => {
              const today = new Date();
              const previousMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
              handleOpenEdit(getCurrentMonthKey(previousMonth));
            }}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-xs font-bold text-[var(--brufin-accent-deep)] hover:underline dark:text-[var(--brufin-accent-ink)]"
          >
            <Plus className="w-3 h-3" />
            <span>Add Month Record</span>
          </button>
        </div>

        <div className="space-y-2">
          {allMonths.map((m) => (
            <div
              key={m.month}
              className="p-3.5 rounded-2xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm flex items-center justify-between gap-3 transition-colors hover:border-[var(--brufin-accent-deep)]/40"
            >
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {formatMonthYear(m.month)}
                  </h4>
                  {m.difference !== 0 && (
                    <span className={`text-xs font-bold ${
                      m.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {m.isPositive ? `+${formatINR(m.difference)}` : `-${formatINR(Math.abs(m.difference))}`}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span>Start: {m.startBalance > 0 ? formatINR(m.startBalance) : '—'}</span>
                  <span>•</span>
                  <span>End: {m.endBalance > 0 ? formatINR(m.endBalance) : '—'}</span>
                </div>
                {m.notes && (
                  <p className="mt-0.5 line-clamp-2 break-words text-xs italic text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
                    {m.notes}
                  </p>
                )}
              </div>

              <button
                onClick={() => handleOpenEdit(m.month)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-[var(--brufin-surface-alt)] dark:hover:text-white"
                title="Edit this month"
                aria-label={`Edit ${formatMonthYear(m.month)}`}
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Monthly Balance Modal */}
      {isEditModalOpen && createPortal(
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 flex items-center justify-center animate-fadeIn" onClick={() => setIsEditModalOpen(false)}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="balance-dialog-title"
            tabIndex={-1}
            className="animate-sheetUp w-full max-w-md max-h-[88vh] overflow-y-auto my-auto bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-3xl shadow-2xl p-5 space-y-4 outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] pb-3">
              <div>
                <h3 id="balance-dialog-title" className="text-sm font-bold text-[var(--brufin-accent-deep)] dark:text-[var(--brufin-accent-ink)]">
                  Update Liquid Balance
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatMonthYear(targetMonth)} • Cash in bank accounts & wallet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                aria-label="Close balance editor"
                className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:text-slate-800 dark:text-[var(--brufin-muted-on-dark)] dark:hover:text-[var(--brufin-on-dark)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBalance} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Starting Balance (1st of month)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    placeholder="e.g. 150000"
                    value={inputStart}
                    onChange={(e) => setInputStart(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl pl-8 pr-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Ending Balance (End of month)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    placeholder="e.g. 175000"
                    value={inputEnd}
                    onChange={(e) => setInputEnd(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl pl-8 pr-3.5 py-2.5 text-xs text-slate-900 dark:text-white font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Notes / Context (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Salary credited, bonus, trip expense"
                  value={inputNotes}
                  onChange={(e) => setInputNotes(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="min-h-11 px-4 py-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-[var(--brufin-muted-on-dark)] dark:hover:text-[var(--brufin-on-dark)] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-11 px-5 py-2.5 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-black shadow-md flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Save Balance</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export const BalancesView = React.memo(BalancesViewComponent);
