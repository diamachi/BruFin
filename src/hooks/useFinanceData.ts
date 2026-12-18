/**
 * Owns the finance data and its persistence: loads slices from storage, keeps them in sync with
 * the storage layer, and exposes CRUD actions that write through to IndexedDB/localStorage.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  Transaction,
  CreditCard,
  RecurringPayment,
  InvestmentItem,
  LoanItem,
  MonthlyAccountBalance,
  PaymentMethodItem,
} from '../types';
import type { TransactionCategoryType } from '../utils/categories';
import {
  loadTransactions,
  saveTransactions,
  loadCreditCards,
  saveCreditCards,
  loadRecurringPayments,
  saveRecurringPayments,
  loadMonthlyTarget,
  saveMonthlyTarget,
  loadInvestments,
  saveInvestments,
  loadLoans,
  saveLoans,
  loadMonthlyBalances,
  saveMonthlyBalances,
  loadPaymentMethods,
  savePaymentMethods,
  loadExpenseCategories,
  saveExpenseCategories,
  loadIncomeCategories,
  saveIncomeCategories,
  updateUnifiedMonthlyBalance,
} from '../utils/storage';

export type ToastFn = (message: string, action?: { label: string; onAction: () => void }) => void;

export function useFinanceData(showToast: ToastFn) {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [creditCards, setCreditCards] = useState<CreditCard[]>(() => loadCreditCards());
  const [recurringPayments, setRecurringPayments] = useState<RecurringPayment[]>(() => loadRecurringPayments());
  const [monthlyTarget, setMonthlyTarget] = useState<number>(() => loadMonthlyTarget());
  const [investments, setInvestments] = useState<InvestmentItem[]>(() => loadInvestments());
  const [loans, setLoans] = useState<LoanItem[]>(() => loadLoans());
  const [monthlyBalances, setMonthlyBalances] = useState<MonthlyAccountBalance[]>(() => loadMonthlyBalances());
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>(() => loadPaymentMethods());
  const [expenseCategories, setExpenseCategories] = useState<string[]>(() => loadExpenseCategories());
  const [incomeCategories, setIncomeCategories] = useState<string[]>(() => loadIncomeCategories());

  const persistWrite = useCallback(async (write: Promise<void>): Promise<boolean> => {
    try {
      await write;
      return true;
    } catch (error) {
      console.error('Local database write failed', error);
      showToast('Could not save to this device. Please retry and export a backup.');
      return false;
    }
  }, [showToast]);

  // Reload every slice from storage after a write or an external data change (e.g. a sync).
  const refreshFromDatabase = useCallback(() => {
    setTransactions(loadTransactions());
    setCreditCards(loadCreditCards());
    setRecurringPayments(loadRecurringPayments());
    setMonthlyTarget(loadMonthlyTarget());
    setInvestments(loadInvestments());
    setLoans(loadLoans());
    setMonthlyBalances(loadMonthlyBalances());
    setPaymentMethods(loadPaymentMethods());
    setExpenseCategories(loadExpenseCategories());
    setIncomeCategories(loadIncomeCategories());
  }, []);

  useEffect(() => {
    window.addEventListener('brufin:data-changed', refreshFromDatabase);
    return () => window.removeEventListener('brufin:data-changed', refreshFromDatabase);
  }, [refreshFromDatabase]);

  const handleDeleteTransaction = useCallback(async (id: string) => {
    const previous = transactions;
    const deleted = transactions.find((t) => t.id === id);
    if (!deleted) return;
    const updated = transactions.filter((t) => t.id !== id);
    if (!(await persistWrite(saveTransactions(updated)))) return;
    setTransactions(updated);
    showToast('Transaction deleted', {
      label: 'Undo',
      onAction: async () => {
        if (!(await persistWrite(saveTransactions(previous)))) return;
        setTransactions(previous);
        showToast('Transaction restored');
      },
    });
  }, [transactions, persistWrite, showToast]);

  const handleUpdateTarget = useCallback(async (target: number) => {
    if (!(await persistWrite(saveMonthlyTarget(target)))) return;
    setMonthlyTarget(target);
    showToast(`Monthly budget target set to ₹ ${target.toLocaleString('en-IN')}`);
  }, [persistWrite, showToast]);

  const handleUpdateRecurring = useCallback(async (payments: RecurringPayment[]) => {
    if (!(await persistWrite(saveRecurringPayments(payments)))) return;
    setRecurringPayments(payments);
    showToast('Recurring payments updated');
  }, [persistWrite, showToast]);

  const handleSaveNewRecurring = useCallback(async (rec: RecurringPayment) => {
    const exists = recurringPayments.find((r) => r.id === rec.id);
    const updated = exists
      ? recurringPayments.map((r) => (r.id === rec.id ? rec : r))
      : [...recurringPayments, rec];
    if (!(await persistWrite(saveRecurringPayments(updated)))) return;
    setRecurringPayments(updated);
    showToast(`Saved recurring bill: ${rec.name}`);
  }, [recurringPayments, persistWrite, showToast]);

  const handleUpdateInvestments = useCallback(async (items: InvestmentItem[]) => {
    if (!(await persistWrite(saveInvestments(items)))) return;
    setInvestments(items);
    showToast('Investments updated');
  }, [persistWrite, showToast]);

  const handleUpdateCreditCards = useCallback(async (cards: CreditCard[]) => {
    if (!(await persistWrite(saveCreditCards(cards)))) return;
    setCreditCards(cards);
    showToast('Credit cards updated');
  }, [persistWrite, showToast]);

  const handleUpdatePaymentMethods = useCallback(async (methods: PaymentMethodItem[]): Promise<boolean> => {
    if (!(await persistWrite(savePaymentMethods(methods)))) return false;
    setPaymentMethods(methods);
    showToast('Payment methods updated');
    return true;
  }, [persistWrite, showToast]);

  const handleUpdateCategories = useCallback(async (type: TransactionCategoryType, categories: string[]): Promise<boolean> => {
    const write = type === 'Expense' ? saveExpenseCategories(categories) : saveIncomeCategories(categories);
    if (!(await persistWrite(write))) return false;
    if (type === 'Expense') setExpenseCategories(categories);
    else setIncomeCategories(categories);
    showToast(`${type} categories updated`);
    return true;
  }, [persistWrite, showToast]);

  const handleUpdateLoans = useCallback(async (items: LoanItem[]) => {
    if (!(await persistWrite(saveLoans(items)))) return;
    setLoans(items);
    showToast('Loans updated');
  }, [persistWrite, showToast]);

  const handleUpdateBalances = useCallback(async (bals: MonthlyAccountBalance[]) => {
    if (!(await persistWrite(saveMonthlyBalances(bals)))) return;
    setMonthlyBalances(bals);
    showToast('Bank balances updated');
  }, [persistWrite, showToast]);

  const handleSaveUnifiedBalance = useCallback(async (mKey: string, start: number, end: number, notes?: string) => {
    const updated = updateUnifiedMonthlyBalance(monthlyBalances, mKey, start, end, notes);
    if (!(await persistWrite(saveMonthlyBalances(updated)))) return;
    setMonthlyBalances(updated);
    showToast(`Saved liquid balance for ${mKey}`);
  }, [monthlyBalances, persistWrite, showToast]);

  return {
    transactions, setTransactions,
    creditCards, setCreditCards,
    recurringPayments, setRecurringPayments,
    monthlyTarget, setMonthlyTarget,
    investments, setInvestments,
    loans, setLoans,
    monthlyBalances, setMonthlyBalances,
    paymentMethods, setPaymentMethods,
    expenseCategories, setExpenseCategories,
    incomeCategories, setIncomeCategories,
    persistWrite,
    handleDeleteTransaction,
    handleUpdateTarget,
    handleUpdateRecurring,
    handleSaveNewRecurring,
    handleUpdateInvestments,
    handleUpdateCreditCards,
    handleUpdatePaymentMethods,
    handleUpdateCategories,
    handleUpdateLoans,
    handleUpdateBalances,
    handleSaveUnifiedBalance,
  };
}
