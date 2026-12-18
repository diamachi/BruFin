/**
 * Edits categories, payment methods, recurring payments, appearance, and storage preferences; delegates persistence to supplied callbacks.
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sun,
  Moon,
  Save,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Landmark,
  Cpu,
  Archive,
  Type,
  Palette,
  Tag,
  Compass,
  ChevronRight,
  CreditCard,
  Repeat,
  Sparkles,
} from 'lucide-react';
import { RecurringPayment, PaymentMethodItem } from '../types';
import { formatINR } from '../utils/dateUtils';
import { exportDatabaseJSON, exportTransactionsCSV, APP_SCALE_PRESETS } from '../utils/storage';
import { DEFAULT_BASE_PAYMENT_MODES, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../utils/categories';
import type { TransactionCategoryType } from '../utils/categories';
import { CategoryIcon } from './CategoryIcon';
import { ServerSyncPanel } from './ServerSyncPanel';
import type { ServerSyncStatus } from '../utils/serverSync';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialAnchor?: string;
  onStartTour?: () => void;
  showTourOnNextLaunch?: boolean;
  onToggleShowTourOnNextLaunch?: (enabled: boolean) => void;
  monthlyTarget: number;
  onUpdateTarget: (target: number) => void;
  recurringPayments: RecurringPayment[];
  onUpdateRecurring: (payments: RecurringPayment[]) => void;
  paymentMethods: PaymentMethodItem[];
  onUpdatePaymentMethods: (methods: PaymentMethodItem[]) => void;
  expenseCategories: string[];
  incomeCategories: string[];
  onUpdateCategories: (type: TransactionCategoryType, categories: string[]) => Promise<boolean>;
  onImportJSON: (file: File) => void;
  onOpenArchiveImport: (file: File) => void;
  onResetData: () => void;
  isDemoMode?: boolean;
  onLoadDemoData?: () => void;
  onClearDemoData?: () => void;
  balancePromptsEnabled?: boolean;
  onToggleBalancePrompts?: (enabled: boolean) => void;
  diagnosticsEnabled?: boolean;
  onToggleDiagnostics?: (enabled: boolean) => void;
  onOpenDiagnostics?: () => void;
  appScale?: number;
  onUpdateAppScale?: (scale: number) => void;
  colorPalette: 'standard' | 'monochrome';
  onColorPaletteChange: (palette: 'standard' | 'monochrome') => void;
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  serverSyncStatus: ServerSyncStatus;
  onConnectServer: (serverUrl: string, token: string, strategy: 'server' | 'device') => Promise<void>;
  onDisconnectServer: () => Promise<void>;
}

const METHOD_ICON_OPTIONS = [
  { label: 'UPI / Digital', icon: 'Smartphone', type: 'digital' as const },
  { label: 'Card / Debit', icon: 'CreditCard', type: 'bank' as const },
  { label: 'Cash', icon: 'Banknote', type: 'cash' as const },
  { label: 'Bank / Net Banking', icon: 'Landmark', type: 'bank' as const },
  { label: 'Wallet', icon: 'Wallet', type: 'digital' as const },
  { label: 'Other', icon: 'HelpCircle', type: 'other' as const },
];

type SettingsSection = 'general' | 'budget' | 'payment' | 'data';

const SECTION_TABS: { id: SettingsSection; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'budget', label: 'Budget & categories' },
  { id: 'payment', label: 'Payment & bills' },
  { id: 'data', label: 'Sync & data' },
];

export const SettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialAnchor,
  onStartTour,
  showTourOnNextLaunch = false,
  onToggleShowTourOnNextLaunch,
  monthlyTarget,
  onUpdateTarget,
  recurringPayments,
  onUpdateRecurring,
  paymentMethods,
  onUpdatePaymentMethods,
  expenseCategories,
  incomeCategories,
  onUpdateCategories,
  onImportJSON,
  onOpenArchiveImport,
  onResetData,
  isDemoMode = false,
  onLoadDemoData,
  onClearDemoData,
  balancePromptsEnabled = true,
  onToggleBalancePrompts,
  diagnosticsEnabled = true,
  onToggleDiagnostics,
  onOpenDiagnostics,
  appScale = 1.0,
  onUpdateAppScale,
  colorPalette,
  onColorPaletteChange,
  theme,
  onThemeChange,
  serverSyncStatus,
  onConnectServer,
  onDisconnectServer,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const [targetInput, setTargetInput] = useState(monthlyTarget.toString());
  useEffect(() => {
    if (isOpen) setTargetInput(monthlyTarget.toString());
  }, [isOpen, monthlyTarget]);
  const [targetSaved, setTargetSaved] = useState(false);

  const contentRef = useRef<HTMLDivElement>(null);
  const pendingScrollRef = useRef<string | null>(null);
  const [undoScale, setUndoScale] = useState<number | null>(null);
  const dialogRef = useModalDialog<HTMLDivElement>(isOpen, onClose);

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = SECTION_TABS.findIndex((tab) => tab.id === activeSection);
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? SECTION_TABS.length - 1
        : (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + SECTION_TABS.length) % SECTION_TABS.length;
    const nextTab = SECTION_TABS[nextIndex];
    goToSection(nextTab.id);
    requestAnimationFrame(() => document.getElementById(`settings-tab-${nextTab.id}`)?.focus());
  };

  // Drop transient UI state when the modal closes so Undo never points at a stale size later.
  useEffect(() => {
    if (isOpen) return;
    setUndoScale(null);
    pendingScrollRef.current = null;
  }, [isOpen]);

  const scrollToAnchor = (anchorId?: string) => {
    if (anchorId) {
      document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Switch tabs from the shortcut cards and scroll the requested section into view after it renders.
  const goToSection = (section: SettingsSection, anchorId?: string) => {
    if (section === activeSection) {
      scrollToAnchor(anchorId);
      return;
    }
    pendingScrollRef.current = anchorId ?? '';
    setActiveSection(section);
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = pendingScrollRef.current;
    if (target === null) return;
    pendingScrollRef.current = null;
    const frame = requestAnimationFrame(() => scrollToAnchor(target || undefined));
    return () => cancelAnimationFrame(frame);
  }, [activeSection, isOpen]);

  // Deep-link from the guided tour straight to the customization shortcuts.
  useEffect(() => {
    if (!isOpen || !initialAnchor) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => scrollToAnchor(initialAnchor));
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, initialAnchor]);

  const applyScale = (nextScale: number) => {
    if (Math.abs(nextScale - appScale) < 0.005) return;
    setUndoScale(appScale);
    onUpdateAppScale?.(nextScale);
  };

  const resetScale = () => {
    setUndoScale(null);
    onUpdateAppScale?.(1.0);
  };

  // New recurring payment form state
  const [showAddRecurring, setShowAddRecurring] = useState(false);
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recValidity, setRecValidity] = useState('');

  // Payment method form state
  const [showAddPaymentMethod, setShowAddPaymentMethod] = useState(false);
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodIcon, setNewMethodIcon] = useState('Smartphone');
  const [newMethodType, setNewMethodType] = useState<'digital' | 'bank' | 'cash' | 'credit' | 'other'>('digital');

  const [categoryType, setCategoryType] = useState<TransactionCategoryType>('Expense');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState('');
  const categoryNames = categoryType === 'Expense' ? expenseCategories : incomeCategories;
  const defaultCategoryNames = (categoryType === 'Expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)
    .map((category) => category.name);

  const submitNewCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    if (categoryNames.some((category) => category.toLowerCase() === name.toLowerCase())) {
      setCategoryError('This category already exists.');
      return;
    }
    if (categoryNames.length >= 40) {
      setCategoryError('You can have up to 40 categories in each group.');
      return;
    }
    if (await onUpdateCategories(categoryType, [...categoryNames, name])) {
      setNewCategoryName('');
      setCategoryError('');
    }
  };

  const removeCategory = (name: string) => {
    if (categoryNames.length <= 1) return;
    void onUpdateCategories(categoryType, categoryNames.filter((category) => category !== name));
  };

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(targetInput);
    if (!isNaN(val) && val > 0) {
      onUpdateTarget(val);
      setTargetSaved(true);
      setTimeout(() => setTargetSaved(false), 2000);
    }
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(recAmount);
    if (!recName.trim() || isNaN(num) || num <= 0) return;

    const newRec: RecurringPayment = {
      id: `rec_${Date.now()}`,
      name: recName.trim(),
      category: 'Subscriptions',
      amount: num,
      validTill: recValidity.trim() || 'Active',
      frequency: 'Monthly',
      paymentMode: 'UPI',
    };

    onUpdateRecurring([...recurringPayments, newRec]);
    setRecName('');
    setRecAmount('');
    setRecValidity('');
    setShowAddRecurring(false);
  };

  const handleDeleteRecurring = (id: string) => {
    onUpdateRecurring(recurringPayments.filter((r) => r.id !== id));
  };

  const handleAddPaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newMethodName.trim();
    if (!cleanName) return;

    // Check duplicate
    if (paymentMethods.some((pm) => pm.name.toLowerCase() === cleanName.toLowerCase())) {
      alert('This payment method already exists');
      return;
    }

    const newMethod: PaymentMethodItem = {
      id: `pm_${Date.now()}`,
      name: cleanName,
      type: newMethodType,
      icon: newMethodIcon,
      isCustom: true,
    };

    onUpdatePaymentMethods([...paymentMethods, newMethod]);
    setNewMethodName('');
    setShowAddPaymentMethod(false);
  };

  const handleDeletePaymentMethod = (id: string, name: string) => {
    if (confirm(`Remove "${name}" from payment options? It will no longer appear in the expenses and income logs.`)) {
      const updated = paymentMethods.filter((pm) => pm.id !== id);
      onUpdatePaymentMethods(updated);
    }
  };

  const handleResetDefaultPaymentMethods = () => {
    if (confirm('Reset payment methods back to the standard defaults (UPI, Debit Card, Cash, Net Banking, Other)?')) {
      onUpdatePaymentMethods(DEFAULT_BASE_PAYMENT_MODES);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
    }
  };

  const handleHistoricalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onOpenArchiveImport(file);
    e.target.value = '';
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 flex items-center justify-center animate-fadeIn" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-dialog-title"
        tabIndex={-1}
        className="w-full max-w-lg max-h-[88vh] my-auto bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-[var(--brufin-on-dark)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] flex items-center justify-between bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface)]">
          <div className="flex items-center space-x-2">
            <Database className="w-5 h-5 text-[var(--brufin-accent-ink)]" />
            <h2 id="settings-dialog-title" className="text-base font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] tracking-tight">Settings & Preferences</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 pt-3 pb-3 border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
          <div
            role="tablist"
            aria-label="Settings sections"
            onKeyDown={handleTabKeyDown}
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] p-1.5 sm:flex sm:gap-1 sm:overflow-x-auto scrollbar-none"
          >
            {SECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                id={`settings-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeSection === tab.id}
                aria-controls={`settings-panel-${tab.id}`}
                tabIndex={activeSection === tab.id ? 0 : -1}
                onClick={() => goToSection(tab.id)}
                className={`inline-flex min-h-11 items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer sm:min-h-10 sm:py-1.5 ${
                  activeSection === tab.id
                    ? 'brufin-selected font-bold'
                    : 'border-transparent text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div
          ref={contentRef}
          id={`settings-panel-${activeSection}`}
          role="tabpanel"
          aria-labelledby={`settings-tab-${activeSection}`}
          tabIndex={-1}
          className="flex-1 overflow-y-auto p-5 space-y-6 outline-none"
        >
          {activeSection === 'general' && (
            <>
              {/* Appearance */}
              <div className="p-4 rounded-2xl bg-[var(--brufin-surface)] border border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-[var(--brufin-accent-ink)]" /> : <Sun className="w-4 h-4 text-[var(--brufin-accent-ink)]" />}
                  <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">Appearance</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">Use a warm light theme in daylight or a softer dark theme at night.</p>
                <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] p-1">
                  {([['light', 'Light', Sun], ['dark', 'Dark', Moon]] as const).map(([value, label, Icon]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={theme === value}
                      onClick={() => onThemeChange(value)}
                      className={`brufin-segment inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold cursor-pointer ${theme === value ? 'brufin-selected font-bold' : 'border-transparent text-slate-600 hover:bg-[var(--brufin-surface)] dark:text-[var(--brufin-muted-on-dark)] dark:hover:bg-[var(--brufin-hover-dark)]'}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Customization shortcuts */}
              <div id="settings-customize" className="scroll-mt-4 p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">Make BruFin yours</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  BruFin starts with sensible defaults. Add the categories, payment channels, and recurring bills you actually use.
                </p>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => goToSection('budget', 'settings-categories')}
                    className="group flex w-full items-center gap-2.5 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/60 p-2.5 text-left transition-colors hover:border-[var(--brufin-accent-border)] hover:bg-[var(--brufin-canvas)] dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/60 dark:hover:bg-[var(--brufin-surface-alt)] cursor-pointer sm:gap-3"
                  >
                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brufin-accent-bg)]/15 text-[var(--brufin-accent-ink)] sm:flex">
                      <Tag className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">Categories</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {expenseCategories.length} expense · {incomeCategories.length} income · add your own
                      </span>
                    </span>
                    <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 sm:block" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSection('payment', 'settings-payment-methods')}
                    className="group flex w-full items-center gap-2.5 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/60 p-2.5 text-left transition-colors hover:border-[var(--brufin-accent-border)] hover:bg-[var(--brufin-canvas)] dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/60 dark:hover:bg-[var(--brufin-surface-alt)] cursor-pointer sm:gap-3"
                  >
                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brufin-accent-bg)]/15 text-[var(--brufin-accent-ink)] sm:flex">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">Payment methods</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {paymentMethods.length} available · UPI, cards, cash, or your own channel
                      </span>
                    </span>
                    <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 sm:block" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSection('payment', 'settings-recurring')}
                    className="group flex w-full items-center gap-2.5 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/60 p-2.5 text-left transition-colors hover:border-[var(--brufin-accent-border)] hover:bg-[var(--brufin-canvas)] dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)]/60 dark:hover:bg-[var(--brufin-surface-alt)] cursor-pointer sm:gap-3"
                  >
                    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brufin-accent-bg)]/15 text-[var(--brufin-accent-ink)] sm:flex">
                      <Repeat className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-200">Recurring bills</span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400">
                        {recurringPayments.length === 0
                          ? 'Track subscriptions and fixed monthly bills'
                          : `${recurringPayments.length} ${recurringPayments.length === 1 ? 'bill' : 'bills'} tracked · add another`}
                      </span>
                    </span>
                    <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 sm:block" />
                  </button>
                </div>
              </div>

              {/* Guided Tour Replay */}
              {onStartTour && (
                <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-[var(--brufin-accent-bg)] text-white shadow-sm">
                        <Compass className="w-4 h-4" />
                      </span>
                      <div className="space-y-0.5">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">Guided tour</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Walk through the dashboard, quick add, navigation, and settings. Replay it whenever you like.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onStartTour}
                      className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-[var(--brufin-accent-bg)] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--brufin-accent-bg-hover)] cursor-pointer"
                    >
                      Replay
                    </button>
                  </div>
                  {onToggleShowTourOnNextLaunch && (
                    <div className="flex items-center justify-between gap-3 border-t border-[var(--brufin-line)]/70 pt-3 dark:border-[var(--brufin-line)]">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Show on next launch</p>
                        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {showTourOnNextLaunch
                            ? 'The tour will start again when BruFin opens.'
                            : 'Turn on to start the tour again on the next launch.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showTourOnNextLaunch}
                        aria-label="Show guided tour on next launch"
                        onClick={() => onToggleShowTourOnNextLaunch(!showTourOnNextLaunch)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-[''] ${
                          showTourOnNextLaunch ? 'bg-[var(--brufin-accent-bg)]' : 'bg-slate-300 dark:bg-[var(--brufin-line)]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out dark:bg-[var(--brufin-surface-alt)] ${
                            showTourOnNextLaunch ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Color Palette */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">Color palette</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Choose BruFin’s warm accents or a neutral monochrome look. The palette works with either light or dark mode.</p>
                <div role="group" aria-label="Color palette" className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--brufin-surface-alt)] p-1 border border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
                  {(['standard', 'monochrome'] as const).map((palette) => (
                    <button
                      key={palette}
                      type="button"
                      aria-pressed={colorPalette === palette}
                      onClick={() => onColorPaletteChange(palette)}
                      className={`inline-flex min-h-11 items-center justify-center rounded-lg border py-2 text-xs font-semibold transition-colors ${colorPalette === palette ? 'brufin-selected font-bold' : 'border-transparent text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]'}`}
                    >
                      {palette === 'standard' ? 'BruFin' : 'Monochrome'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display & Text Size Scaling */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center space-x-2">
                    <Type className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                      Display & Text Size
                    </h3>
                  </div>
                  <span aria-live="polite" className="text-xs font-bold text-[var(--brufin-accent-ink)] bg-[var(--brufin-accent-bg)]/15 px-2 py-0.5 rounded-full border border-[var(--brufin-accent-border)]/30">
                    {Math.round(appScale * 100)}%
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose a size for text, buttons, and tap targets. Pick an option below — it applies immediately and you can undo or reset it.
                </p>

                {/* Discrete size presets: no draggable slider, so scrolling the page cannot change the scale by accident. */}
                <div role="group" aria-label="Display size" className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] p-1 dark:border-[var(--brufin-line)] sm:grid-cols-5">
                  {APP_SCALE_PRESETS.map((preset, index) => {
                    const isSelected = Math.abs(appScale - preset.value) < 0.02;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`${preset.name} size (${preset.label})`}
                        onClick={() => applyScale(preset.value)}
                        className={`flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'brufin-selected font-bold'
                            : 'border-transparent text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white'
                        }`}
                      >
                        <span aria-hidden="true" className="font-black leading-none" style={{ fontSize: `${11 + index * 2}px` }}>A</span>
                        <span className="w-full break-words text-xs font-bold uppercase tracking-wide">{preset.name}</span>
                        <span className="text-xs opacity-75">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Preview and recovery actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white dark:bg-[var(--brufin-surface-alt)] border border-dashed border-[var(--brufin-line)] dark:border-[var(--brufin-line)] p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Preview</p>
                    <p className="mt-0.5 break-words text-xs font-semibold text-slate-700 dark:text-slate-200">
                      ₹17,153 free to spend · 29 days left
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {undoScale !== null && (
                      <button
                        type="button"
                        onClick={() => { onUpdateAppScale?.(undoScale); setUndoScale(null); }}
                        className="inline-flex min-h-11 items-center rounded-lg px-3 py-1 text-xs font-bold text-[var(--brufin-accent-ink)] transition-colors hover:bg-[var(--brufin-accent-bg)]/10 cursor-pointer"
                      >
                        Undo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetScale}
                      disabled={Math.abs(appScale - 1.0) < 0.02}
                      className="inline-flex min-h-11 items-center rounded-lg border border-[var(--brufin-line)] px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-[var(--brufin-line)] dark:text-slate-300 dark:hover:bg-[var(--brufin-line)] cursor-pointer"
                    >
                      Reset 100%
                    </button>
                  </div>
                </div>
              </div>

              {/* Monthly Balance Check-in Prompts Toggle */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] flex items-center justify-between gap-3 shadow-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <Landmark className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                      Monthly Balance Check-in Prompts
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Prompt at the start & end of every month to record your total liquid balance.
                  </p>
                </div>
                {onToggleBalancePrompts && (
                  <button
                    type="button"
                    onClick={() => onToggleBalancePrompts(!balancePromptsEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-[''] ${
                      balancePromptsEnabled ? 'bg-[var(--brufin-accent-bg)]' : 'bg-slate-300 dark:bg-[var(--brufin-line)]'
                    }`}
                    title="Toggle monthly balance check-in prompts"
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[var(--brufin-surface-alt)] shadow ring-0 transition duration-200 ease-in-out ${
                        balancePromptsEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                )}
              </div>

              {/* Storage & RAM Live Monitor Toggle */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <Cpu className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                      <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                        Storage & RAM Monitor
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Shows live memory usage & storage quota at the top of the app to check for leaks.
                    </p>
                  </div>
                  {onToggleDiagnostics && (
                    <button
                      type="button"
                      onClick={() => onToggleDiagnostics(!diagnosticsEnabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-[''] ${
                        diagnosticsEnabled ? 'bg-[var(--brufin-accent-bg)]' : 'bg-slate-300 dark:bg-[var(--brufin-line)]'
                      }`}
                      title="Toggle the storage and RAM diagnostics monitor"
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white dark:bg-[var(--brufin-surface-alt)] shadow ring-0 transition duration-200 ease-in-out ${
                          diagnosticsEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  )}
                </div>

                {onOpenDiagnostics && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDiagnostics();
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-slate-700 dark:text-[var(--brufin-on-dark)] text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Archive className="w-3.5 h-3.5 text-[var(--brufin-accent-ink)]" />
                    <span>Open Storage & 1-Year Retention Center</span>
                  </button>
                )}
              </div>
            </>
          )}

          {activeSection === 'budget' && (
            <>
              {/* Monthly Expense Target */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                  Monthly Budget Target
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The spending limit target for the month (defaults to ₹50,000 from Excel).
                </p>
                <form onSubmit={handleSaveTarget} className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">
                      ₹
                    </span>
                    <input
                      type="number"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      className="w-full bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl pl-7 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm"
                  >
                    {targetSaved ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
                    <span>{targetSaved ? 'Saved' : 'Save'}</span>
                  </button>
                </form>
              </div>

              {/* Manage transaction categories */}
              <div id="settings-categories" className="scroll-mt-4 p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[var(--brufin-accent-ink)]" />
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">Categories</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onUpdateCategories(categoryType, defaultCategoryNames)}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-[var(--brufin-accent-ink)] flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Restore defaults
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Add or remove categories for new entries. Removing one keeps its label on existing transactions.
                </p>

                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--brufin-surface-alt)] p-1 border border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
                  {(['Expense', 'Income'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => { setCategoryType(type); setCategoryError(''); }}
                      className={`inline-flex min-h-11 items-center justify-center rounded-lg border py-1.5 text-xs font-semibold transition-colors ${categoryType === type ? 'brufin-selected font-bold' : 'border-transparent text-slate-600 hover:bg-white/60 dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]'}`}
                    >
                      {type} categories
                    </button>
                  ))}
                </div>

                <form onSubmit={submitNewCategory} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={36}
                    value={newCategoryName}
                    onChange={(event) => { setNewCategoryName(event.target.value); setCategoryError(''); }}
                    placeholder={categoryType === 'Expense' ? 'e.g. Pet care' : 'e.g. Freelance'}
                    aria-label={`New ${categoryType.toLowerCase()} category name`}
                    className="min-w-0 flex-1 bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--brufin-accent-ink)]/30"
                  />
                  <button
                    type="submit"
                    className="px-3 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
                {categoryError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{categoryError}</p>}

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-0.5">
                  {categoryNames.map((name) => (
                    <div key={name} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] bg-[var(--brufin-canvas)]/70 dark:bg-[var(--brufin-surface-alt)] px-2.5 py-2">
                      <span className="line-clamp-2 min-w-0 break-words text-xs font-medium leading-snug text-slate-700 dark:text-slate-200">{name}</span>
                      <button
                        type="button"
                        onClick={() => removeCategory(name)}
                        disabled={categoryNames.length <= 1}
                        title={categoryNames.length <= 1 ? 'Keep at least one category' : `Remove ${name}`}
                        aria-label={`Remove ${name} category`}
                        className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400 dark:text-slate-500">{categoryNames.length} of 40 categories</p>
              </div>
            </>
          )}

          {activeSection === 'payment' && (
            <>
              {/* Manage Pre-Existing Payment Methods */}
              <div id="settings-payment-methods" className="scroll-mt-4 p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                      Payment Methods
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      UPI, cash, Sodexo, or any channel you use. Credit cards are managed in the Cards tab.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddPaymentMethod(!showAddPaymentMethod)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      showAddPaymentMethod
                        ? 'border border-[var(--brufin-line)] bg-white text-slate-600 hover:bg-slate-50 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]'
                        : 'bg-[var(--brufin-accent-bg)] text-white shadow-sm hover:bg-[var(--brufin-accent-bg-hover)]'
                    }`}
                  >
                    {showAddPaymentMethod ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{showAddPaymentMethod ? 'Cancel' : 'Add method'}</span>
                  </button>
                </div>

                {/* Inline Add Method Form */}
                {showAddPaymentMethod && (
                  <form onSubmit={handleAddPaymentMethod} className="p-3.5 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 animate-fadeIn">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                        Method Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Sodexo Meal Card, Cheque, Forex Card..."
                        value={newMethodName}
                        onChange={(e) => setNewMethodName(e.target.value)}
                        className="w-full bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                        Icon Type
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {METHOD_ICON_OPTIONS.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              setNewMethodIcon(opt.icon);
                              setNewMethodType(opt.type);
                            }}
                            className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-all cursor-pointer ${
                              newMethodIcon === opt.icon
                                ? 'brufin-selected font-bold'
                                : 'border-[var(--brufin-line)] bg-[var(--brufin-surface-alt)] text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <CategoryIcon name={opt.icon} className="w-3.5 h-3.5 shrink-0" />
                            <span className="break-words">{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      Save Payment Method
                    </button>
                  </form>
                )}

                {/* List of active payment methods */}
                <div className="space-y-1.5 pt-1">
                  {paymentMethods.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[var(--brufin-line)] p-3 text-center text-xs text-slate-500 dark:border-[var(--brufin-line)] dark:text-slate-400">
                      No payment methods yet. Use <strong>Add method</strong> above to create your first one.
                    </p>
                  )}
                  {paymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      className="p-2.5 rounded-xl bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[var(--brufin-surface-alt)] text-slate-600 dark:text-slate-300 flex items-center justify-center">
                          <CategoryIcon name={pm.icon || 'CreditCard'} className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                            {pm.name}
                          </span>
                          <span className="text-xs text-slate-400 capitalize">
                            {pm.type || 'Custom'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeletePaymentMethod(pm.id, pm.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                        title={`Remove ${pm.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleResetDefaultPaymentMethods}
                    className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Default Methods</span>
                  </button>
                </div>
              </div>

              {/* Manage Recurring Payments */}
              <div id="settings-recurring" className="scroll-mt-4 p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                      Recurring Payments
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Track subscriptions and fixed monthly bills so they appear in Expenses each month.</p>
                  </div>
                  <button
                    onClick={() => setShowAddRecurring(!showAddRecurring)}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      showAddRecurring
                        ? 'border border-[var(--brufin-line)] bg-white text-slate-600 hover:bg-slate-50 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]'
                        : 'bg-[var(--brufin-accent-bg)] text-white shadow-sm hover:bg-[var(--brufin-accent-bg-hover)]'
                    }`}
                  >
                    {showAddRecurring ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{showAddRecurring ? 'Cancel' : 'Add bill'}</span>
                  </button>
                </div>

                {showAddRecurring && (
                  <form onSubmit={handleAddRecurring} className="p-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-2 animate-fadeIn">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Name (e.g. Netflix)"
                        value={recName}
                        onChange={(e) => setRecName(e.target.value)}
                        className="w-full bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        placeholder="Amount (₹)"
                        value={recAmount}
                        onChange={(e) => setRecAmount(e.target.value)}
                        className="w-full bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Validity (e.g. Till Dec 2026)"
                      value={recValidity}
                      onChange={(e) => setRecValidity(e.target.value)}
                      className="w-full bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="min-h-11 w-full py-2 rounded-lg bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      Add Recurring Payment
                    </button>
                  </form>
                )}

                <div className="divide-y divide-slate-200/80 dark:divide-[var(--brufin-line)]">
                  {recurringPayments.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[var(--brufin-line)] p-3 text-center text-xs text-slate-500 dark:border-[var(--brufin-line)] dark:text-slate-400">
                      No recurring bills yet. Use <strong>Add bill</strong> above to track a subscription or fixed payment.
                    </p>
                  )}
                  {recurringPayments.map((r) => (
                    <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{r.name}</span>
                        <span className="text-xs text-slate-500 block">{r.validTill}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 dark:text-white">{formatINR(r.amount)}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecurring(r.id)}
                          aria-label={`Remove ${r.name} recurring bill`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeSection === 'data' && (
            <>
              <ServerSyncPanel
                status={serverSyncStatus}
                onConnect={onConnectServer}
                onDisconnect={onDisconnectServer}
              />

              {/* Demo Mode & Database State */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                      Database &amp; Demo Data
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Sample preview vs personal database
                    </p>
                  </div>
                  <span className={`mt-0.5 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold leading-none ${
                    isDemoMode
                      ? 'bg-amber-50 dark:bg-[var(--brufin-accent-active)]/15 text-[var(--brufin-warm-ink)] dark:text-[var(--brufin-warm-ink)] border-[var(--brufin-warm-border)] dark:border-[var(--brufin-accent-border)]/30'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                  }`}>
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${isDemoMode ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                    {isDemoMode ? 'Demo Mode Active' : 'Personal Database'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  {isDemoMode ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Clear all sample demo data and start fresh with an empty database?')) {
                          if (onClearDemoData) onClearDemoData();
                          onClose();
                        }
                      }}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brufin-accent-bg)] px-3 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[var(--brufin-accent-bg-hover)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear Demo & Start Fresh</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Load sample demo data? This is great for exploring all features, but will replace current records.')) {
                          if (onLoadDemoData) onLoadDemoData();
                          onClose();
                        }
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                    >
                      <Database className="w-3.5 h-3.5 text-[var(--brufin-gold)] dark:text-[var(--brufin-accent-ink)]" />
                      <span>Load Sample Demo Data</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Backup & Export / Import */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] space-y-3 shadow-xs">
                <h3 className="text-xs font-bold text-slate-900 dark:text-[var(--brufin-on-dark)] uppercase tracking-wider">
                  Backup & Data Portability
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  All your financial data is stored 100% offline on this device.
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={exportDatabaseJSON}
                    className="p-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-left transition-colors flex items-center space-x-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[var(--brufin-accent-ink)] shrink-0" />
                    <span>Export JSON Backup</span>
                  </button>

                  <button
                    onClick={exportTransactionsCSV}
                    className="p-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-left transition-colors flex items-center space-x-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[var(--brufin-accent-ink)] shrink-0" />
                    <span>Export to Excel / CSV</span>
                  </button>
                </div>

                <div className="pt-2">
                  <label className="block p-3 rounded-xl bg-[var(--brufin-canvas)] dark:bg-[var(--brufin-surface-alt)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] border border-dashed border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-center cursor-pointer transition-colors text-xs text-slate-600 dark:text-slate-300 font-semibold">
                    <Upload className="w-4 h-4 text-[var(--brufin-accent-ink)] inline mr-2" />
                    <span>Import JSON Backup File</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
                <label className="block cursor-pointer rounded-xl border border-dashed border-[var(--brufin-line)] bg-[var(--brufin-canvas)] p-3 text-center text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)]">
                  <Archive className="mr-2 inline h-4 w-4 text-[var(--brufin-accent-ink)]" />
                  <span>View or Restore Historical JSON / CSV</span>
                  <input type="file" accept=".json,.csv,application/json,text/csv" onChange={handleHistoricalFileChange} className="hidden" />
                </label>
                <p className="text-xs text-slate-500 dark:text-slate-400">Supports BruFin archive exports, BruFin CSV exports, and JSON files containing a transactions array.</p>
              </div>

              {/* Delete Data */}
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/20 space-y-2">
                <h3 className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />
                  <span>Delete All Personal Data</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {serverSyncStatus.configured
                    ? 'Permanently wipes transactions and finance records from this device and the connected BruFin server.'
                    : 'Permanently wipes all transactions, balances, loans, and investments stored on this device.'}
                </p>
                <button
                  onClick={() => {
                    const prompt = serverSyncStatus.configured
                      ? 'Permanently delete all financial data from this device and the connected server? Other connected devices will also lose this data after their next sync.'
                      : 'Permanently delete all your personal financial data from this device? This will erase all transactions and records completely.';
                    if (confirm(prompt)) {
                      onResetData();
                      onClose();
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete All Data</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
