/**
 * Application coordinator: owns finance state, navigation, imports, and persistence callbacks. Screens receive data and actions through props; storage and sync stay in the utility layer.
 */
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Transaction, CreditCard, RecurringPayment, InvestmentItem, LoanItem, MonthlyAccountBalance, ViewTab, PaymentMethodItem } from './types';
import {
  loadTransactions,
  saveTransactions,
  loadCreditCards,
  loadRecurringPayments,
  loadMonthlyTarget,
  loadInvestments,
  loadLoans,
  loadMonthlyBalances,
  loadPaymentMethods,
  loadExpenseCategories,
  loadIncomeCategories,
  saveDatabaseSections,
  postRecurringPaymentToExpenses,
  getRecurringPaymentStatuses,
  clearAllData,
  hasUserOnboarded,
  setUserOnboarded,
  hasSeenGuidedTour,
  markGuidedTourSeen,
  resetGuidedTour,
  isDemoModeActive,
  setDemoModeActive,
  loadDemoDataset,
  isBalancePromptsEnabled,
  setBalancePromptsEnabled,
  getDismissedBalancePrompts,
  getUnifiedMonthlyBalance,
  isDiagnosticsEnabled,
  setDiagnosticsEnabled,
} from './utils/storage';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { DiagnosticsBar } from './components/DiagnosticsBar';
import { DesktopNav } from './components/DesktopNav';
import { QuickAddModal } from './components/QuickAddModal';
import { AddRecurringModal } from './components/AddRecurringModal';
import { MonthlyBalancePromptModal, BalancePromptMode } from './components/MonthlyBalancePromptModal';
import { getCurrentMonthKey } from './utils/dateUtils';
import { Smartphone } from 'lucide-react';
import { parseHistoricalDataFile } from './utils/archiveImport';
import type { InvestSubTab } from './components/InvestmentsView';
import {
  configureServerSync,
  disconnectServerSync,
  getServerSyncStatus,
  startServerSyncMonitor,
  subscribeToServerSync,
} from './utils/serverSync';
import type { ServerSyncStatus } from './utils/serverSync';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { useFinanceData } from './hooks/useFinanceData';

const ArchiveViewerModal = React.lazy(() => import('./components/ArchiveViewerModal').then((module) => ({ default: module.ArchiveViewerModal })));
const DiagnosticsModal = React.lazy(() => import('./components/DiagnosticsModal').then((module) => ({ default: module.DiagnosticsModal })));
const DashboardView = React.lazy(() => import('./components/DashboardView').then((module) => ({ default: module.DashboardView })));
const ExpensesView = React.lazy(() => import('./components/ExpensesView').then((module) => ({ default: module.ExpensesView })));
const IncomeView = React.lazy(() => import('./components/IncomeView').then((module) => ({ default: module.IncomeView })));
const BalancesView = React.lazy(() => import('./components/BalancesView').then((module) => ({ default: module.BalancesView })));
const CreditCardsView = React.lazy(() => import('./components/CreditCardsView').then((module) => ({ default: module.CreditCardsView })));
const InvestmentsView = React.lazy(() => import('./components/InvestmentsView').then((module) => ({ default: module.InvestmentsView })));
const SettingsModal = React.lazy(() => import('./components/SettingsModal').then((module) => ({ default: module.SettingsModal })));
import { PageHelpModal } from './components/PageHelpModal';
const OnboardingModal = React.lazy(() => import('./components/OnboardingModal').then((module) => ({ default: module.OnboardingModal })));
const GuidedTour = React.lazy(() => import('./components/GuidedTour').then((module) => ({ default: module.GuidedTour })));
import { InstallGuide } from './components/InstallGuide';
import { HOSTED_DEMO_ONLY, consumeInstallQueryParam, isIOSDevice, isIOSInstallRequest, isStandalonePwa } from './utils/installMode';

const VIEW_TITLES: Record<ViewTab, string> = {
  dashboard: 'Dashboard',
  expenses: 'Expenses',
  income: 'Income',
  balances: 'Balances',
  cards: 'Cards',
  investments: 'Investments & loans',
};

export const App: React.FC = () => {
  const { theme, setTheme, colorPalette, setColorPalette, appScale, updateAppScale } = useTheme();
  const { toast, showToast, dismiss } = useToast();

  const [isStandalone] = useState<boolean>(() => isStandalonePwa());
  const browserDemoOnly = HOSTED_DEMO_ONLY && !isStandalone;

  // Onboarding & Demo Mode state
  const [hasOnboarded, setHasOnboarded] = useState<boolean>(() => (browserDemoOnly ? true : hasUserOnboarded()));
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => (browserDemoOnly ? true : isDemoModeActive()));
  const [browserDemoReady, setBrowserDemoReady] = useState<boolean>(() => !browserDemoOnly || isDemoModeActive());
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [shouldStartTour, setShouldStartTour] = useState<boolean>(() => !browserDemoOnly && hasUserOnboarded() && !hasSeenGuidedTour());
  const [showTourOnNextLaunch, setShowTourOnNextLaunch] = useState<boolean>(() => !browserDemoOnly && !hasSeenGuidedTour());
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);
  const [installGuideIOS, setInstallGuideIOS] = useState<boolean>(() => isIOSInstallRequest() || isIOSDevice());

  // Browser tabs are demo-only. Personal data is reserved for the installed app.
  useEffect(() => {
    if (!browserDemoOnly || browserDemoReady) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await loadDemoDataset();
        if (cancelled) return;
        setTransactions(data.transactions);
        setCreditCards(data.creditCards);
        setRecurringPayments(data.recurringPayments);
        setMonthlyTarget(data.monthlyTarget);
        setInvestments(data.investments);
        setLoans(data.loans);
        setMonthlyBalances(data.monthlyBalances);
        setPaymentMethods(loadPaymentMethods());
        setExpenseCategories(loadExpenseCategories());
        setIncomeCategories(loadIncomeCategories());
        setIsDemoMode(true);
        setHasOnboarded(true);
        setShouldStartTour(false);
        setShowTourOnNextLaunch(false);
      } catch (error) {
        console.error(error);
        showToast('Could not load the demo dataset.');
      } finally {
        if (!cancelled) setBrowserDemoReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [browserDemoOnly, browserDemoReady]);

  // Opening the app from the landing page's iOS button shows the Home Screen guide.
  useEffect(() => {
    if (!HOSTED_DEMO_ONLY || isStandalone) return;
    if (consumeInstallQueryParam()) {
      setInstallGuideIOS(true);
      setIsInstallGuideOpen(true);
    }
  }, [isStandalone]);

  const {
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
  } = useFinanceData(showToast);

  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [investSubTab, setInvestSubTab] = useState<InvestSubTab>('investments');
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsAnchor, setSettingsAnchor] = useState<string | undefined>(undefined);
  const [archivePreview, setArchivePreview] = useState<Transaction[] | null>(null);
  const [isAddRecurringOpen, setIsAddRecurringOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isPhoneFrame, setIsPhoneFrame] = useState(false);
  const [serverSyncStatus, setServerSyncStatus] = useState<ServerSyncStatus>(() => getServerSyncStatus());

  useEffect(() => {
    const unsubscribe = subscribeToServerSync(setServerSyncStatus);
    startServerSyncMonitor();
    return () => unsubscribe();
  }, []);

  // Warm the lazy route chunks while idle so the first visit to each page is immediate on phones.
  useEffect(() => {
    const preload = () => {
      void import('./components/DashboardView');
      void import('./components/ExpensesView');
      void import('./components/IncomeView');
      void import('./components/BalancesView');
      void import('./components/CreditCardsView');
      void import('./components/InvestmentsView');
      void import('./components/SettingsModal');
      void import('./components/ArchiveViewerModal');
      void import('./components/DiagnosticsModal');
      void import('./components/OnboardingModal');
      void import('./components/GuidedTour');
    };
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(preload, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = window.setTimeout(preload, 800);
    return () => window.clearTimeout(timer);
  }, []);

  // Monthly balance prompt states
  const [balancePromptsEnabled, setBalancePromptsEnabledState] = useState<boolean>(() => isBalancePromptsEnabled());
  const [isBalancePromptOpen, setIsBalancePromptOpen] = useState(false);
  const [balancePromptMode, setBalancePromptMode] = useState<BalancePromptMode>('start_of_month');
  const [balancePromptMonthKey, setBalancePromptMonthKey] = useState<string>(() => getCurrentMonthKey());

  // Start the guided tour after a first-run choice (or when re-enabled in Settings), once blocking dialogs close.
  useEffect(() => {
    if (!shouldStartTour || !hasOnboarded || !showTourOnNextLaunch) return;
    if (isTourOpen || isSettingsOpen || isHelpOpen || isQuickAddOpen || isBalancePromptOpen) return;
    const timer = window.setTimeout(() => {
      setActiveTab('dashboard');
      setIsTourOpen(true);
      setShouldStartTour(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [shouldStartTour, hasOnboarded, showTourOnNextLaunch, isTourOpen, isSettingsOpen, isHelpOpen, isQuickAddOpen, isBalancePromptOpen]);

  // Storage & RAM diagnostics state
  const [isDiagnosticsActive, setIsDiagnosticsActive] = useState<boolean>(() => isDiagnosticsEnabled());
  const [isDiagnosticsExpanded, setIsDiagnosticsExpanded] = useState(false);
  const [isDiagnosticsModalOpen, setIsDiagnosticsModalOpen] = useState(false);

  const handleToggleDiagnostics = (enabled: boolean) => {
    setIsDiagnosticsActive(enabled);
    setDiagnosticsEnabled(enabled);
    if (!enabled) setIsDiagnosticsExpanded(false);
    showToast(enabled ? 'Diagnostics monitor enabled' : 'Diagnostics monitor hidden');
  };

  const handleTapCoffee = useCallback(() => {
    if (isDiagnosticsExpanded) {
      setIsDiagnosticsExpanded(false);
      return;
    }

    if (!isDiagnosticsActive) {
      handleToggleDiagnostics(true);
      // Let the monitor mount in its collapsed state before starting the dropdown animation.
      window.requestAnimationFrame(() => setIsDiagnosticsExpanded(true));
      return;
    }

    setIsDiagnosticsExpanded(true);
  }, [isDiagnosticsActive, isDiagnosticsExpanded]);


  // Automatic Start / End of Month Balance Check-in trigger
  useEffect(() => {
    if (!balancePromptsEnabled || !hasOnboarded) return;

    const today = new Date();
    const year = today.getFullYear();
    const monthNum = today.getMonth() + 1;
    const currentMonthKey = `${year}-${monthNum.toString().padStart(2, '0')}`;
    const currentDay = today.getDate();
    const lastDayOfMonth = new Date(year, monthNum, 0).getDate();
    const daysLeft = lastDayOfMonth - currentDay;

    const dismissed = getDismissedBalancePrompts();
    const currentBal = getUnifiedMonthlyBalance(monthlyBalances, currentMonthKey);

    // 1. Check Start of Month: Days 1 to 5
    if (currentDay <= 5) {
      const promptId = `prompt_start_${currentMonthKey}`;
      if (!dismissed.includes(promptId) && (!currentBal.exists || currentBal.startBalance <= 0)) {
        setBalancePromptMonthKey(currentMonthKey);
        setBalancePromptMode('start_of_month');
        setIsBalancePromptOpen(true);
        return;
      }
    }

    // 2. Check End of Month: Last 4 days (daysLeft <= 4)
    if (daysLeft <= 4) {
      const promptId = `prompt_end_${currentMonthKey}`;
      if (!dismissed.includes(promptId) && (!currentBal.exists || currentBal.endBalance <= 0)) {
        setBalancePromptMonthKey(currentMonthKey);
        setBalancePromptMode('end_of_month');
        setIsBalancePromptOpen(true);
        return;
      }
    }
  }, [hasOnboarded, balancePromptsEnabled, monthlyBalances]);

  /** Open the investments workspace on a specific sub-tab (e.g. loans). */
  const openInvestments = useCallback((sub: InvestSubTab) => {
    setInvestSubTab(sub);
    setActiveTab('investments');
  }, []);

  // Compute available months from transactions & balances
  const availableMonths = useMemo(() => {
    const monthSet = new Set<string>();
    transactions.forEach((t) => {
      if (t.date && t.date.length >= 7) {
        monthSet.add(t.date.substring(0, 7));
      }
    });
    monthlyBalances.forEach((b) => {
      if (b.month) monthSet.add(b.month);
    });
    return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
  }, [transactions, monthlyBalances]);

  // Default selected month to the latest available month
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const months = Array.from(
      new Set(
        loadTransactions()
          .map((t) => t.date?.substring(0, 7))
          .filter(Boolean)
      )
    ).sort((a, b) => (b as string).localeCompare(a as string));
    return months[0] || getCurrentMonthKey();
  });

  // Unique recent descriptions for autocompletion
  const recentDescriptions = useMemo(() => {
    const descs = Array.from(new Set(transactions.map((t) => t.description).filter(Boolean)));
    return descs.slice(0, 10);
  }, [transactions]);

  // Stable callbacks so memoized screens do not re-render when theme or dialog state changes.
  const handleEditTransaction = useCallback((t: Transaction) => {
    setEditingTransaction(t);
    setIsQuickAddOpen(true);
  }, []);

  const handleOpenQuickAdd = useCallback(() => {
    setEditingTransaction(null);
    setIsQuickAddOpen(true);
  }, []);

  const handleOpenAddRecurring = useCallback(() => setIsAddRecurringOpen(true), []);
  const handleOpenSettings = useCallback(() => setIsSettingsOpen(true), []);
  const handleOpenHelp = useCallback(() => setIsHelpOpen(true), []);
  const handleOpenPhonePreview = useCallback(() => setIsPhoneFrame(true), []);
  const goDashboard = useCallback(() => setActiveTab('dashboard'), []);
  const goExpenses = useCallback(() => setActiveTab('expenses'), []);
  const goIncome = useCallback(() => setActiveTab('income'), []);
  const goCards = useCallback(() => setActiveTab('cards'), []);
  const goBalances = useCallback(() => setActiveTab('balances'), []);
  const goLoans = useCallback(() => openInvestments('loans'), [openInvestments]);

  const handleCreateCategory = useCallback((type: 'Expense' | 'Income', name: string) => {
    const list = type === 'Expense' ? expenseCategories : incomeCategories;
    if (list.some((category) => category.toLowerCase() === name.toLowerCase())) return Promise.resolve(false);
    return handleUpdateCategories(type, [...list, name]);
  }, [expenseCategories, incomeCategories, handleUpdateCategories]);

  const handleCreatePaymentMethod = useCallback(async (name: string) => {
    if (paymentMethods.some((method) => method.name.toLowerCase() === name.toLowerCase())) return false;
    return handleUpdatePaymentMethods([
      ...paymentMethods,
      { id: `pm_${Date.now()}`, name, type: 'other', icon: 'HelpCircle', isCustom: true },
    ]);
  }, [paymentMethods, handleUpdatePaymentMethods]);

  // Handlers
  const handleSaveTransaction = async (transactionData: Omit<Transaction, 'id'>) => {
    if (editingTransaction) {
      const updated = transactions.map((t) =>
        t.id === editingTransaction.id ? { ...transactionData, id: editingTransaction.id } : t
      );
      if (!(await persistWrite(saveTransactions(updated)))) return;
      setTransactions(updated);
      setEditingTransaction(null);
      showToast('Transaction updated');
    } else {
      const newTransaction: Transaction = {
        ...transactionData,
        id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };
      const updated = [newTransaction, ...transactions];
      if (!(await persistWrite(saveTransactions(updated)))) return;
      setTransactions(updated);
      showToast('Transaction recorded locally');
    }
  };

  const handlePostRecurring = useCallback(async (rec: RecurringPayment) => {
    const monthKey = selectedMonth === 'All' ? getCurrentMonthKey() : selectedMonth;
    const updated = postRecurringPaymentToExpenses(rec, monthKey, transactions);
    if (!(await persistWrite(saveTransactions(updated)))) return;
    setTransactions(updated);
    showToast(`Posted ${rec.name} (₹${rec.amount}) to expenses`);
  }, [selectedMonth, transactions, persistWrite, showToast]);

  const handlePostAllDueRecurring = useCallback(async () => {
    const monthKey = selectedMonth === 'All' ? getCurrentMonthKey() : selectedMonth;
    const statuses = getRecurringPaymentStatuses(recurringPayments, transactions, monthKey);
    const unposted = statuses.filter((s) => s.isActive && !s.isPaid);

    if (unposted.length === 0) {
      showToast('All recurring bills are already posted for this month!');
      return;
    }

    let currentTx = [...transactions];
    unposted.forEach(({ recurring: rec }) => {
      currentTx = postRecurringPaymentToExpenses(rec, monthKey, currentTx);
    });

    if (!(await persistWrite(saveTransactions(currentTx)))) return;
    setTransactions(currentTx);
    showToast(`Posted ${unposted.length} recurring bills to expenses!`);
  }, [selectedMonth, recurringPayments, transactions, persistWrite, showToast]);

  const handleOpenUpdateBalance = useCallback((monthKey: string) => {
    setBalancePromptMonthKey(monthKey);
    setBalancePromptMode('manual_edit');
    setIsBalancePromptOpen(true);
  }, []);

  const handleToggleBalancePrompts = useCallback((enabled: boolean) => {
    setBalancePromptsEnabled(enabled);
    setBalancePromptsEnabledState(enabled);
    showToast(enabled ? 'Monthly balance prompts turned on' : 'Monthly balance prompts turned off');
  }, [showToast]);

  const handleConnectServer = async (serverUrl: string, token: string, strategy: 'server' | 'device') => {
    await configureServerSync(serverUrl, token, strategy);
    setUserOnboarded(true);
    setHasOnboarded(true);
    // Connecting may replace this device's current cache with the server copy.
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
    if (strategy === 'server') {
      setDemoModeActive(false);
      setIsDemoMode(false);
    } else {
      setIsDemoMode(isDemoModeActive());
    }
  };

  const handleOnboardingConnectServer = async (serverUrl: string, token: string, strategy: 'server' | 'device') => {
    await handleConnectServer(serverUrl, token, strategy);
    setShouldStartTour(true);
    setIsSettingsOpen(true);
  };

  const handleDisconnectServer = async () => {
    await disconnectServerSync();
  };

  const handleImportJSON = async (file: File) => {
    try {
      const text = await file.text();
      const data: unknown = JSON.parse(text);
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Backup must be an object');
      const backup = data as Record<string, unknown>;
      if (backup.version !== 2) throw new Error('Unsupported backup version');
      const arrayFields = ['transactions', 'creditCards', 'recurringPayments', 'investments', 'loans', 'bankAccounts', 'monthlyBalances', 'paymentMethods', 'expenseCategories', 'incomeCategories'];
      for (const field of arrayFields) {
        if (backup[field] !== undefined && !Array.isArray(backup[field])) throw new Error(`Invalid ${field}`);
      }
      for (const field of ['expenseCategories', 'incomeCategories']) {
        const categories = backup[field];
        if (categories !== undefined && (!Array.isArray(categories) || categories.length === 0 || categories.some((item) => typeof item !== 'string' || !item.trim()))) {
          throw new Error(`Invalid ${field}`);
        }
      }
      if (backup.monthlyTarget !== undefined && (typeof backup.monthlyTarget !== 'number' || !Number.isFinite(backup.monthlyTarget) || backup.monthlyTarget <= 0)) {
        throw new Error('Invalid monthly target');
      }
      const txRows = (backup.transactions || []) as unknown[];
      if (txRows.some((row) => !row || typeof row !== 'object' || typeof (row as any).id !== 'string' || !['Expense', 'Income'].includes((row as any).type) || typeof (row as any).date !== 'string' || !Number.isFinite((row as any).amount))) {
        throw new Error('Invalid transaction record');
      }
      const updates: Record<string, unknown> = {};
      for (const field of arrayFields) if (backup[field] !== undefined) updates[field] = backup[field];
      if (backup.monthlyTarget !== undefined) updates.monthlyTarget = backup.monthlyTarget;
      await saveDatabaseSections(updates as Parameters<typeof saveDatabaseSections>[0]);
      if (backup.transactions !== undefined) setTransactions(backup.transactions as Transaction[]);
      if (backup.creditCards !== undefined) setCreditCards(backup.creditCards as CreditCard[]);
      if (backup.recurringPayments !== undefined) setRecurringPayments(backup.recurringPayments as RecurringPayment[]);
      if (backup.monthlyTarget !== undefined) setMonthlyTarget(backup.monthlyTarget as number);
      if (backup.investments !== undefined) setInvestments(backup.investments as InvestmentItem[]);
      if (backup.loans !== undefined) setLoans(backup.loans as LoanItem[]);
      if (backup.monthlyBalances !== undefined) setMonthlyBalances(backup.monthlyBalances as MonthlyAccountBalance[]);
      if (backup.paymentMethods !== undefined) setPaymentMethods(backup.paymentMethods as PaymentMethodItem[]);
      if (backup.expenseCategories !== undefined) setExpenseCategories(backup.expenseCategories as string[]);
      if (backup.incomeCategories !== undefined) setIncomeCategories(backup.incomeCategories as string[]);
      showToast('Database backup imported successfully!');
      setIsSettingsOpen(false);
    } catch (e) {
      alert(`Backup import failed: ${e instanceof Error ? e.message : 'Invalid format or storage unavailable.'}`);
    }
  };

  const handleOpenArchiveImport = async (file: File) => {
    try {
      const archived = await parseHistoricalDataFile(file);
      if (archived.length === 0) {
        showToast('This file contains no transactions to preview.');
        return;
      }
      setIsSettingsOpen(false);
      setArchivePreview(archived);
    } catch (error) {
      alert(`Could not open historical data: ${error instanceof Error ? error.message : 'Unsupported file format.'}`);
    }
  };

  const handleRestoreArchive = async (archived: Transaction[]) => {
    const merged = [...transactions, ...archived].sort((a, b) =>
      b.date.localeCompare(a.date) || (b.timestamp || '').localeCompare(a.timestamp || '')
    );
    if (!(await persistWrite(saveTransactions(merged)))) return;
    setTransactions(merged);
    setArchivePreview(null);
    showToast(`Restored ${archived.length} historical transactions to this device.`);
  };

  // Onboarding & Demo Dataset Handlers
  const handleSelectDemo = async () => {
    let data;
    try { data = await loadDemoDataset(); } catch (error) {
      console.error(error);
      showToast('Could not load demo data into local storage.');
      return;
    }
    setTransactions(data.transactions);
    setCreditCards(data.creditCards);
    setRecurringPayments(data.recurringPayments);
    setMonthlyTarget(data.monthlyTarget);
    setInvestments(data.investments);
    setLoans(data.loans);
    setMonthlyBalances(data.monthlyBalances);
    setExpenseCategories(loadExpenseCategories());
    setIncomeCategories(loadIncomeCategories());
    setIsDemoMode(true);
    setHasOnboarded(true);
    setShouldStartTour(true);
    showToast('Loaded demo data! Tap "Clear Demo" whenever you are ready to start fresh.');
  };

  const handleSelectFresh = async () => {
    try { await clearAllData(); } catch (error) {
      console.error(error);
      showToast('Could not initialize the local database.');
      return;
    }
    setTransactions([]);
    setCreditCards([]);
    setRecurringPayments([]);
    setInvestments([]);
    setLoans([]);
    setMonthlyBalances([]);
    setMonthlyTarget(loadMonthlyTarget());
    setPaymentMethods(loadPaymentMethods());
    setExpenseCategories(loadExpenseCategories());
    setIncomeCategories(loadIncomeCategories());
    setSelectedMonth(getCurrentMonthKey());
    setIsDemoMode(false);
    setHasOnboarded(true);
    setShouldStartTour(true);
    showToast('Clean slate ready! Add your first account or transaction.');
  };

  const handleClearDemoAndStartFresh = async () => {
    const prompt = serverSyncStatus.configured
      ? 'Clear the demo records and start fresh on this device and the connected server? Other devices will sync the empty dataset.'
      : 'Clear demo data and start fresh? This will delete all sample records and create a clean database for your personal use.';
    if (confirm(prompt)) {
      try { await clearAllData(); } catch (error) {
        console.error(error);
        showToast('Could not clear the local database.');
        return;
      }
      setTransactions([]);
      setCreditCards([]);
      setRecurringPayments([]);
      setInvestments([]);
      setLoans([]);
      setMonthlyBalances([]);
      setMonthlyTarget(loadMonthlyTarget());
      setPaymentMethods(loadPaymentMethods());
      setExpenseCategories(loadExpenseCategories());
      setIncomeCategories(loadIncomeCategories());
      setSelectedMonth(getCurrentMonthKey());
      setIsDemoMode(false);
      showToast('Demo data cleared! Your private database is ready.');
    }
  };

  const handleLoadDemoData = async () => {
    if (serverSyncStatus.configured && !confirm('Replace the shared BruFin data with the sample dataset? All connected devices will receive the demo records.')) return;
    let data;
    try { data = await loadDemoDataset(); } catch (error) {
      console.error(error);
      showToast('Could not load demo data into local storage.');
      return;
    }
    setTransactions(data.transactions);
    setCreditCards(data.creditCards);
    setRecurringPayments(data.recurringPayments);
    setMonthlyTarget(data.monthlyTarget);
    setInvestments(data.investments);
    setLoans(data.loans);
    setMonthlyBalances(data.monthlyBalances);
    setExpenseCategories(loadExpenseCategories());
    setIncomeCategories(loadIncomeCategories());
    setIsDemoMode(true);
    showToast('Sample demo data loaded successfully!');
  };

  // Permanently delete all personal data
  const handleDeleteAllPersonalData = async () => {
    try { await clearAllData(); } catch (error) {
      console.error(error);
      showToast('Could not clear the local database.');
      return;
    }
    setTransactions([]);
    setCreditCards([]);
    setRecurringPayments([]);
    setMonthlyBalances([]);
    setInvestments([]);
    setLoans([]);
    setMonthlyTarget(loadMonthlyTarget());
    setPaymentMethods(loadPaymentMethods());
    setExpenseCategories(loadExpenseCategories());
    setIncomeCategories(loadIncomeCategories());
    setSelectedMonth(getCurrentMonthKey());
    setIsDemoMode(false);
    showToast('All data has been permanently cleared from this device');
  };

  const handleStartTour = () => {
    setActiveTab('dashboard');
    setIsPhoneFrame(false);
    setIsSettingsOpen(false);
    setIsHelpOpen(false);
    setIsQuickAddOpen(false);
    setEditingTransaction(null);
    setIsTourOpen(true);
  };

  const handleToggleTourOnNextLaunch = (enabled: boolean) => {
    setShowTourOnNextLaunch(enabled);
    if (enabled) {
      resetGuidedTour();
      setShouldStartTour(true);
      showToast('The guided tour will start when you close Settings');
    } else {
      markGuidedTourSeen();
      setShouldStartTour(false);
      showToast('Guided tour disabled for future launches');
    }
  };

  const handleCloseTour = (action?: 'add-transaction' | 'customize') => {
    setIsTourOpen(false);
    setShouldStartTour(false);
    setShowTourOnNextLaunch(false);
    markGuidedTourSeen();
    if (action === 'add-transaction') {
      setEditingTransaction(null);
      setIsQuickAddOpen(true);
    } else if (action === 'customize') {
      setSettingsAnchor('settings-customize');
      setIsSettingsOpen(true);
    }
  };

  if (isPhoneFrame) {
    const previewSrc = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : './';
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--brufin-canvas)] p-4 dark:bg-[var(--brufin-canvas)]">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="fixed left-4 top-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--brufin-line)] bg-white/95 px-3.5 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:border-[var(--brufin-accent-border)] hover:text-[var(--brufin-accent-ink)] dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] dark:text-[var(--brufin-on-dark)] cursor-pointer"
        >
          <span>Exit phone preview</span>
        </button>
        <div className="h-[860px] max-h-[calc(100vh-2rem)] w-[406px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[44px] border-8 border-[var(--brufin-line)] bg-[var(--brufin-canvas)] shadow-2xl">
          <iframe
            key="phone-preview"
            src={previewSrc}
            title="BruFin phone preview"
            className="h-full w-full border-0 bg-[var(--brufin-canvas)]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-canvas)] text-slate-800 dark:text-[var(--brufin-on-dark)] flex flex-col justify-between selection:bg-[var(--brufin-accent-soft)] selection:text-[#202322] dark:selection:bg-[var(--brufin-accent-bg)]/30 dark:selection:text-[var(--brufin-accent-ink)] font-sans antialiased transition-colors duration-200">
      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[var(--brufin-accent-bg)] text-white text-xs font-semibold shadow-xl border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] backdrop-blur-md animate-fadeIn flex items-center gap-2"
          style={{
            top: 'calc(var(--app-safe-top, 0px) + 4.5rem)',
          }}
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              onClick={() => {
                const onAction = toast.onAction;
                dismiss();
                onAction?.();
              }}
              className="px-2 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* Desktop navigation + phone-frame preview entry */}
      {!isPhoneFrame && <DesktopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenQuickAdd={handleOpenQuickAdd}
        onOpenSettings={handleOpenSettings}
        onOpenPhonePreview={handleOpenPhonePreview}
      />}

      {isPhoneFrame && (
        <button
          type="button"
          onClick={() => setIsPhoneFrame(false)}
          className="fixed left-4 top-4 z-40 hidden min-h-11 items-center gap-2 rounded-xl border border-[var(--brufin-line)] bg-white/90 px-3.5 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:border-[var(--brufin-accent-border)] hover:text-[var(--brufin-accent-ink)] dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] dark:text-[var(--brufin-on-dark)] lg:inline-flex cursor-pointer"
        >
          <span>Exit phone preview</span>
        </button>
      )}

      {/* Main Container */}
      <div
        className={`w-full mx-auto flex-1 flex flex-col ${
          isPhoneFrame
            ? 'max-w-md my-6 rounded-[40px] border-8 border-[var(--brufin-line)] dark:border-[var(--brufin-line)] shadow-2xl overflow-hidden bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-canvas)] relative min-h-[820px]'
          : 'max-w-7xl lg:ml-64 lg:w-[calc(100%-16rem)] lg:max-w-none'
        }`}
      >
        {/* Top App Bar with Light/Dark Mode Switcher */}
        <Navbar
          selectedMonth={selectedMonth}
          availableMonths={availableMonths}
          onSelectMonth={setSelectedMonth}
          onOpenSettings={handleOpenSettings}
          onOpenHelp={handleOpenHelp}
          onTapCoffee={handleTapCoffee}
          diagnosticsExpanded={isDiagnosticsExpanded}
          syncState={serverSyncStatus.state}
          syncLabel={{ local: 'Local', setup: 'Setup', syncing: 'Syncing', connected: 'Synced', offline: 'Queued', conflict: 'Conflict' }[serverSyncStatus.state]}
          pageTitle={VIEW_TITLES[activeTab]}
        >
          {/* Compact diagnostics dropdown anchored to the BruFin logo */}
          {isDiagnosticsActive && (
            <DiagnosticsBar
              onOpenDetails={() => {
                setIsDiagnosticsExpanded(false);
                setIsDiagnosticsModalOpen(true);
              }}
            />
          )}
        </Navbar>

        {/* Demo Mode Notice Banner */}
        {isDemoMode && (
          <div className="bg-gradient-to-r from-[#FDF4E7] via-[#FFF8F3] to-[#FDF4E7] dark:from-[var(--brufin-surface-alt)] dark:via-[#202328] dark:to-[var(--brufin-surface-alt)] border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] px-4 py-2 flex items-center justify-between gap-2.5 text-xs animate-fadeIn">
            <div className="flex items-center space-x-2 truncate">
              <span className="text-sm">☕</span>
              <span className="font-bold text-[var(--brufin-accent-ink)]">Demo Mode:</span>
              <span className="hidden sm:inline text-slate-600 dark:text-slate-300 text-xs truncate">
                Previewing sample records
              </span>
              <span className="sm:hidden text-slate-600 dark:text-slate-300 text-xs truncate">
                Sample data
              </span>
            </div>
            {browserDemoOnly ? (
              <button
                onClick={() => setIsInstallGuideOpen(true)}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[var(--brufin-accent-bg)] px-3 py-1 text-xs font-bold text-white shadow-sm transition-transform hover:bg-[var(--brufin-accent-bg-hover)] active:scale-95 cursor-pointer"
              >
                <Smartphone className="h-3 w-3" />
                <span className="sm:hidden">Install</span>
                <span className="hidden sm:inline">{installGuideIOS ? 'Add to Home Screen' : 'Install app'}</span>
              </button>
            ) : (
              <button
                onClick={handleClearDemoAndStartFresh}
                className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[var(--brufin-accent-bg)] px-3 py-1 text-xs font-bold text-white shadow-sm transition-transform hover:bg-[var(--brufin-accent-bg-hover)] active:scale-95 cursor-pointer"
              >
                <span className="sm:hidden">Start fresh</span>
                <span className="hidden sm:inline">Clear &amp; Start Fresh</span>
              </button>
            )}
          </div>
        )}

        {/* View Content */}
        <main
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7"
        >
          <React.Suspense fallback={<div className="py-10 text-center text-sm text-slate-500">Loading view…</div>}>
          <div key={activeTab} className="animate-viewIn">
          {activeTab === 'dashboard' && (
            <DashboardView
              transactions={transactions}
              monthlyTarget={monthlyTarget}
              creditCards={creditCards}
              monthlyBalances={monthlyBalances}
              selectedMonth={selectedMonth}
              onNavigateToTransactions={goExpenses}
              onNavigateToIncome={goIncome}
              onNavigateToCards={goCards}
              onNavigateToLoans={goLoans}
              onNavigateToBalances={goBalances}
              onOpenUpdateBalance={handleOpenUpdateBalance}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              transactions={transactions}
              recurringPayments={recurringPayments}
              selectedMonth={selectedMonth}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onOpenAddRecurring={handleOpenAddRecurring}
              onPostRecurring={handlePostRecurring}
              onPostAllDueRecurring={handlePostAllDueRecurring}
              creditCards={creditCards}
              paymentMethods={paymentMethods}
              expenseCategories={expenseCategories}
            />
          )}

          {activeTab === 'balances' && (
            <BalancesView
              monthlyBalances={monthlyBalances}
              selectedMonth={selectedMonth}
              onUpdateBalances={handleUpdateBalances}
            />
          )}

          {activeTab === 'income' && (
            <IncomeView
              transactions={transactions}
              selectedMonth={selectedMonth}
              onEditTransaction={handleEditTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onOpenQuickAdd={handleOpenQuickAdd}
              onBackToMonitor={goDashboard}
              creditCards={creditCards}
              paymentMethods={paymentMethods}
              incomeCategories={incomeCategories}
            />
          )}

          {activeTab === 'cards' && (
            <CreditCardsView
              creditCards={creditCards}
              transactions={transactions}
              selectedMonth={selectedMonth}
              onEditTransaction={handleEditTransaction}
              onUpdateCreditCards={handleUpdateCreditCards}
            />
          )}

          {activeTab === 'investments' && (
            <InvestmentsView
              key={investSubTab}
              investments={investments}
              onUpdateInvestments={handleUpdateInvestments}
              loans={loans}
              onUpdateLoans={handleUpdateLoans}
              initialSubTab={investSubTab}
            />
          )}
          </div>
          </React.Suspense>
        </main>

        {/* Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenQuickAdd={handleOpenQuickAdd}
          onOpenLoans={goLoans}
        />
      </div>

      {/* Modals */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => {
          setIsQuickAddOpen(false);
          setEditingTransaction(null);
        }}
        onSave={handleSaveTransaction}
        recentDescriptions={recentDescriptions}
        initialData={editingTransaction}
        creditCards={creditCards}
        paymentMethods={paymentMethods}
        expenseCategories={expenseCategories}
        incomeCategories={incomeCategories}
        onCreateCategory={handleCreateCategory}
        onCreatePaymentMethod={handleCreatePaymentMethod}
      />

      <AddRecurringModal
        isOpen={isAddRecurringOpen}
        onClose={() => setIsAddRecurringOpen(false)}
        onSave={handleSaveNewRecurring}
        creditCards={creditCards}
        paymentMethods={paymentMethods}
        expenseCategories={expenseCategories}
      />

      {isSettingsOpen && <React.Suspense fallback={null}><SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => { setIsSettingsOpen(false); setSettingsAnchor(undefined); }}
        initialAnchor={settingsAnchor}
        monthlyTarget={monthlyTarget}
        onUpdateTarget={handleUpdateTarget}
        recurringPayments={recurringPayments}
        onUpdateRecurring={handleUpdateRecurring}
        paymentMethods={paymentMethods}
        onUpdatePaymentMethods={handleUpdatePaymentMethods}
        expenseCategories={expenseCategories}
        incomeCategories={incomeCategories}
        onUpdateCategories={handleUpdateCategories}
        onImportJSON={handleImportJSON}
        onOpenArchiveImport={handleOpenArchiveImport}
        onResetData={handleDeleteAllPersonalData}
        isDemoMode={isDemoMode}
        onLoadDemoData={handleLoadDemoData}
        onClearDemoData={handleClearDemoAndStartFresh}
        balancePromptsEnabled={balancePromptsEnabled}
        onToggleBalancePrompts={handleToggleBalancePrompts}
        diagnosticsEnabled={isDiagnosticsActive}
        onToggleDiagnostics={handleToggleDiagnostics}
        onOpenDiagnostics={() => setIsDiagnosticsModalOpen(true)}
        appScale={appScale}
        onUpdateAppScale={updateAppScale}
        colorPalette={colorPalette}
        onColorPaletteChange={setColorPalette}
        theme={theme}
        onThemeChange={setTheme}
        serverSyncStatus={serverSyncStatus}
        onConnectServer={handleConnectServer}
        onDisconnectServer={handleDisconnectServer}
        onStartTour={handleStartTour}
        showTourOnNextLaunch={showTourOnNextLaunch}
        onToggleShowTourOnNextLaunch={handleToggleTourOnNextLaunch}
      /></React.Suspense>}

      {archivePreview && (
        <React.Suspense fallback={null}>
          <ArchiveViewerModal
            transactions={archivePreview}
            existingTransactions={transactions}
            onClose={() => setArchivePreview(null)}
            onRestore={handleRestoreArchive}
          />
        </React.Suspense>
      )}

      {/* System Diagnostics & 1-Year Retention Center Modal */}
      {isDiagnosticsModalOpen && <React.Suspense fallback={null}><DiagnosticsModal
        isOpen={isDiagnosticsModalOpen}
        onClose={() => setIsDiagnosticsModalOpen(false)}
        onToggleDiagnostics={handleToggleDiagnostics}
        isDiagnosticsActive={isDiagnosticsActive}
      /></React.Suspense>}

      {/* Monthly Balance Prompt / Manual Edit Modal */}
      <MonthlyBalancePromptModal
        isOpen={isBalancePromptOpen}
        onClose={() => setIsBalancePromptOpen(false)}
        monthKey={balancePromptMonthKey}
        mode={balancePromptMode}
        monthlyBalances={monthlyBalances}
        onSaveBalance={handleSaveUnifiedBalance}
        onDisablePrompts={() => handleToggleBalancePrompts(false)}
      />

      {isHelpOpen && <PageHelpModal
        tab={activeTab}
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />}

      {/* First-time Welcome & Onboarding Modal */}
      {!hasOnboarded && !browserDemoOnly && <React.Suspense fallback={null}><OnboardingModal
        isOpen={!hasOnboarded}
        onSelectDemo={handleSelectDemo}
        onSelectFresh={handleSelectFresh}
        serverStatus={serverSyncStatus}
        onConnectServer={handleOnboardingConnectServer}
        onDisconnectServer={handleDisconnectServer}
      /></React.Suspense>}

      {/* Contextual first-run tour */}
      {isTourOpen && <React.Suspense fallback={null}><GuidedTour
        isOpen={isTourOpen}
        isDemoMode={isDemoMode}
        onClose={handleCloseTour}
      /></React.Suspense>}

      <InstallGuide
        isOpen={isInstallGuideOpen}
        iosMode={installGuideIOS}
        onClose={() => setIsInstallGuideOpen(false)}
      />
    </div>
  );
};

export default App;
