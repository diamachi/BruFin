/**
 * Shows loan balances and repayment projections and manages add/edit/delete interactions.
 */
import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Banknote,
  Plus,
  CheckCircle2,
  Edit2,
  Trash2,
  X,
  Zap,
  TrendingDown,
} from 'lucide-react';
import { LoanItem } from '../types';
import { formatINR, getTodayDateString } from '../utils/dateUtils';
import { ScreenSummaryHeader } from './ScreenHeaders';

interface Props {
  loans: LoanItem[];
  onUpdateLoans: (loans: LoanItem[]) => void;
}

export const LoansView: React.FC<Props> = ({ loans, onUpdateLoans }) => {
  const [selectedLoanId, setSelectedLoanId] = useState<string>(loans[0]?.id || '');
  const [extraPayment, setExtraPayment] = useState<number>(1000);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formLender, setFormLender] = useState('');
  const [formPrincipal, setFormPrincipal] = useState('');
  const [formRate, setFormRate] = useState('');
  const [formPayment, setFormPayment] = useState('');

  const activeLoan = loans.find((l) => l.id === selectedLoanId) || loans[0];

  // Payoff calculations
  const calculation = useMemo(() => {
    if (!activeLoan) return null;

    const P = activeLoan.currentPrincipal;
    const annualRate = activeLoan.interestRate;
    const monthlyRate = annualRate / 12 / 100;
    const baseM = activeLoan.monthlyPayment;
    const totalM = baseM + extraPayment;

    // Minimum payment check
    const minInterest = P * monthlyRate;
    if (![P, annualRate, baseM, totalM].every(Number.isFinite) || P <= 0 || annualRate < 0 || baseM <= 0 || totalM <= 0 || baseM <= minInterest) {
      return {
        isValid: false,
        error: `Monthly payment of ${formatINR(baseM)} is less than monthly interest of ${formatINR(minInterest)}. The loan balance will grow.`,
      };
    }

    // Standard payoff (without extra payment)
    const baseMonths = monthlyRate === 0 ? P / baseM : -Math.log(1 - (P * monthlyRate) / baseM) / Math.log(1 + monthlyRate);
    const baseTotalInterest = monthlyRate === 0 ? 0 : baseMonths * baseM - P;

    // Accelerated payoff (with extra payment)
    const accelMonths = monthlyRate === 0 ? P / totalM : -Math.log(1 - (P * monthlyRate) / totalM) / Math.log(1 + monthlyRate);
    const accelTotalInterest = monthlyRate === 0 ? 0 : accelMonths * totalM - P;

    const monthsSaved = Math.max(0, Math.round(baseMonths - accelMonths));
    const interestSaved = Math.max(0, Math.round(baseTotalInterest - accelTotalInterest));

    // Target payoff date
    const today = new Date();
    const payoffDate = new Date(today.getFullYear(), today.getMonth() + Math.ceil(accelMonths), 1);
    const payoffDateStr = payoffDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const totalMonths = Math.ceil(accelMonths);
    const years = Math.floor(totalMonths / 12);
    const remainingMonths = totalMonths % 12;
    const durationText = years > 0
      ? `${years} yr${years > 1 ? 's' : ''} ${remainingMonths > 0 ? `${remainingMonths} mo` : ''}`
      : `${totalMonths} months`;

    return {
      isValid: true,
      totalMonths,
      durationText,
      payoffDateStr,
      totalInterest: Math.round(accelTotalInterest),
      totalPayment: Math.round(P + accelTotalInterest),
      monthsSaved,
      interestSaved,
    };
  }, [activeLoan, extraPayment]);

  const totalOutstanding = loans.reduce((sum, l) => sum + l.currentPrincipal, 0);
  const totalMonthlyEMI = loans.reduce((sum, l) => sum + l.monthlyPayment, 0);

  const handleOpenAdd = () => {
    setEditingLoan(null);
    setFormName('');
    setFormLender('');
    setFormPrincipal('');
    setFormRate('9.5');
    setFormPayment('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (loan: LoanItem) => {
    setEditingLoan(loan);
    setFormName(loan.name);
    setFormLender(loan.lender || '');
    setFormPrincipal(loan.currentPrincipal.toString());
    setFormRate(loan.interestRate.toString());
    setFormPayment(loan.monthlyPayment.toString());
    setIsModalOpen(true);
  };

  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    const principal = parseFloat(formPrincipal) || 0;
    const rate = parseFloat(formRate) || 0;
    const payment = parseFloat(formPayment) || 0;

    if (!formName.trim() || !Number.isFinite(principal) || principal <= 0 || !Number.isFinite(rate) || rate < 0 || !Number.isFinite(payment) || payment <= 0) return;

    if (editingLoan) {
      const updated = loans.map((l) =>
        l.id === editingLoan.id
          ? {
              ...l,
              name: formName.trim(),
              lender: formLender.trim(),
              currentPrincipal: principal,
              interestRate: rate,
              monthlyPayment: payment,
            }
          : l
      );
      onUpdateLoans(updated);
    } else {
      const newLoan: LoanItem = {
        id: `loan_${Date.now()}`,
        name: formName.trim(),
        lender: formLender.trim(),
        originalAmount: principal,
        currentPrincipal: principal,
        interestRate: rate,
        monthlyPayment: payment,
        startDate: getTodayDateString(),
      };
      onUpdateLoans([...loans, newLoan]);
      setSelectedLoanId(newLoan.id);
    }

    setIsModalOpen(false);
  };

  const handleDeleteLoan = (id: string) => {
    if (confirm('Delete this loan?')) {
      const updated = loans.filter((l) => l.id !== id);
      onUpdateLoans(updated);
      if (selectedLoanId === id) {
        setSelectedLoanId(updated[0]?.id || '');
      }
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Global Debt Overview */}
      <ScreenSummaryHeader
        icon={Banknote}
        eyebrow="Loans & Debt Payoff"
        value={formatINR(totalOutstanding)}
        tone="rose"
        description={`Total outstanding across ${loans.length} active loan${loans.length !== 1 ? 's' : ''} · Track liabilities and early payoff`}
        action={
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Add Loan</span>
          </button>
        }
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
            Monthly EMI Commitment
          </span>
          <span className="text-base font-black text-slate-900 dark:text-[var(--brufin-on-dark)] sm:text-lg">
            {formatINR(totalMonthlyEMI)}
            <span className="ml-2 text-xs font-medium text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Due each month</span>
          </span>
        </div>
      </ScreenSummaryHeader>

      {/* 2. Select Loan to Predict */}
      {loans.length === 0 ? (
        <div className="p-8 text-center rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
            <TrendingDown className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-[var(--brufin-on-dark)]">No Loans Tracked</h3>
          <p className="text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)] max-w-xs mx-auto">
            Add a loan or mortgage to calculate early payoff dates, interest savings, and simulate extra monthly prepayments.
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold shadow-sm transition-all"
          >
            + Add Your First Loan
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {loans.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLoanId(l.id)}
                className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition-all border shrink-0 flex items-center gap-2 ${
                  l.id === activeLoan?.id
                    ? 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-500/50 shadow-sm'
                    : 'bg-white dark:bg-[var(--brufin-surface-alt)] border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-slate-600 dark:text-[var(--brufin-muted-on-dark)] hover:text-slate-900 dark:hover:text-[var(--brufin-on-dark)]'
                }`}
              >
                <span>{l.name}</span>
                <span className="text-xs font-normal opacity-75">({formatINR(l.currentPrincipal)})</span>
              </button>
            ))}
          </div>

          {activeLoan && (
            <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-sm space-y-6">
              {/* Active Loan Details Header */}
              <div className="flex items-center justify-between border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] pb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] tracking-tight">{activeLoan.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
                    Lender: {activeLoan.lender || 'Bank'} • Interest: {activeLoan.interestRate}% p.a.
                  </p>
                </div>
                <button
                  onClick={() => handleOpenEdit(activeLoan)}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-200 dark:hover:bg-[var(--brufin-hover-dark)] text-slate-600 dark:text-[var(--brufin-accent-ink)] transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Payoff Prediction Big Display */}
              {calculation && calculation.isValid ? (
                <div className="space-y-6">
                  {/* Debt-free Announcement */}
                  <div className="-mx-5 flex flex-col gap-3 border-y border-[var(--brufin-line)] bg-[var(--brufin-positive-soft)]/60 px-5 py-4 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] sm:-mx-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="min-w-0 space-y-1">
                      <span className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> Debt-Free Target Date
                      </span>
                      <p className="break-words text-xl font-black text-slate-900 dark:text-[var(--brufin-on-dark)] sm:text-2xl">
                        {calculation.payoffDateStr}
                      </p>
                      <p className="break-words text-xs leading-relaxed text-slate-600 dark:text-[var(--brufin-muted-on-dark)]">
                        Total time remaining: <strong className="text-slate-800 dark:text-[var(--brufin-on-dark)]">{calculation.durationText}</strong>
                      </p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Total Interest</span>
                      <span className="text-base font-bold text-rose-600 dark:text-rose-400">{formatINR(calculation.totalInterest)}</span>
                    </div>
                  </div>

                  {/* Simulator Slider: "What if you pay extra?" */}
                  <div className="space-y-3.5 border-t border-[var(--brufin-line)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-1.5 text-xs font-bold text-[var(--brufin-accent-ink)]">
                        <Zap className="w-4 h-4 fill-current" />
                        <span>Payoff Accelerator Simulator</span>
                      </div>
                      <span className="text-xs font-black text-[var(--brufin-accent-ink)] px-2.5 py-1 rounded-lg bg-[var(--brufin-accent-bg)]/15 border border-[var(--brufin-accent-border)]/30">
                        +{formatINR(extraPayment)} / mo
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <input
                        type="range"
                        min="0"
                        max="15000"
                        step="500"
                        value={extraPayment}
                        onChange={(e) => setExtraPayment(parseFloat(e.target.value))}
                        className="w-full cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-xs text-slate-400 dark:text-[var(--brufin-muted-on-dark)] font-medium px-0.5">
                        <span>+₹0</span>
                        <span>+₹7,500</span>
                        <span>+₹15,000 / mo</span>
                      </div>
                    </div>

                    {extraPayment > 0 && calculation.monthsSaved > 0 && (
                      <div className="flex flex-col justify-between gap-1.5 pt-1 text-xs text-slate-700 dark:text-[var(--brufin-on-dark)] sm:flex-row sm:items-center animate-fadeIn">
                        <span>You become debt-free <strong className="text-[var(--brufin-accent-ink)]">{calculation.monthsSaved} months sooner</strong></span>
                        <span className="font-bold text-[var(--brufin-accent-ink)]">Save {formatINR(calculation.interestSaved)}</span>
                      </div>
                    )}
                  </div>

                  {/* Metric Breakdown Table */}
                  <div className="grid grid-cols-3 border-t border-[var(--brufin-line)] pt-3 text-center">
                    <div className="min-w-0 px-1.5">
                      <span className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Principal</span>
                      <span className="mt-0.5 block break-words text-xs font-bold text-slate-800 dark:text-[var(--brufin-on-dark)] sm:text-sm">{formatINR(activeLoan.currentPrincipal)}</span>
                    </div>
                    <div className="min-w-0 border-l border-[var(--brufin-line)] px-1.5">
                      <span className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Total Interest</span>
                      <span className="mt-0.5 block break-words text-xs font-bold text-rose-600 dark:text-rose-400 sm:text-sm">{formatINR(calculation.totalInterest)}</span>
                    </div>
                    <div className="min-w-0 border-l border-[var(--brufin-line)] px-1.5">
                      <span className="block text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Total Paid</span>
                      <span className="mt-0.5 block break-words text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] sm:text-sm">{formatINR(calculation.totalPayment)}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
                  {calculation?.error || 'Unable to calculate payoff schedule.'}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal for adding/editing loan */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 flex items-center justify-center animate-fadeIn">
          <div className="w-full max-w-md max-h-[88vh] overflow-y-auto my-auto bg-white dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-3xl shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--brufin-on-dark)]">
                {editingLoan ? 'Edit Loan' : 'Add New Loan'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-[var(--brufin-on-dark)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoan} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider mb-1">
                  Loan Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Personal Loan, Car Loan, Tech Loan..."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider mb-1">
                  Lender / Bank
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank, SBI, ICICI..."
                  value={formLender}
                  onChange={(e) => setFormLender(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider mb-1">
                    Current Principal (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 150000"
                    value={formPrincipal}
                    onChange={(e) => setFormPrincipal(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] font-bold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider mb-1">
                    Interest Rate (% p.a.) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 10.5"
                    value={formRate}
                    onChange={(e) => setFormRate(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-[var(--brufin-muted-on-dark)] uppercase tracking-wider mb-1">
                  Monthly Payment (EMI) (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="e.g. 4500"
                  value={formPayment}
                  onChange={(e) => setFormPayment(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] font-bold"
                  required
                />
              </div>

              <div className="pt-2 flex justify-between">
                {editingLoan && (
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteLoan(editingLoan.id);
                      setIsModalOpen(false);
                    }}
                    className="text-rose-500 hover:text-rose-600 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-slate-500 dark:text-[var(--brufin-muted-on-dark)] text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold shadow-sm transition-all"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
