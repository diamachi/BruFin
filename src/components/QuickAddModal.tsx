/**
 * Creates or edits transactions. Form state is initialized from an existing record or defaults, validated, and passed to onSave.
 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, RotateCcw, Plus } from 'lucide-react';
import { Transaction, TransactionType, CreditCard, PaymentMethodItem } from '../types';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getCategoryMeta, getCategoryOptions, getPaymentModes, getThemedCategoryColor } from '../utils/categories';
import { getTodayDateString, getCurrentTimestampString } from '../utils/dateUtils';
import { CategoryIcon } from './CategoryIcon';
import { useModalDialog } from '../hooks/useModalDialog';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transaction: Omit<Transaction, 'id'>) => void;
  recentDescriptions?: string[];
  initialData?: Transaction | null;
  creditCards?: CreditCard[];
  paymentMethods?: PaymentMethodItem[];
  expenseCategories?: string[];
  incomeCategories?: string[];
  onCreateCategory?: (type: TransactionType, name: string) => Promise<boolean>;
  onCreatePaymentMethod?: (name: string) => Promise<boolean>;
}

export const QuickAddModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSave,
  recentDescriptions = [],
  initialData = null,
  creditCards = [],
  paymentMethods = [],
  expenseCategories,
  incomeCategories,
  onCreateCategory,
  onCreatePaymentMethod,
}) => {
  const [type, setType] = useState<TransactionType>('Expense');
  const [category, setCategory] = useState<string>('Dining out / Food Delivery');
  const [customCategory, setCustomCategory] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<string>('UPI');
  const [customPaymentMode, setCustomPaymentMode] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayDateString());
  const [remarks, setRemarks] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryCreateError, setCategoryCreateError] = useState('');
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [showNewPaymentMethod, setShowNewPaymentMethod] = useState(false);
  const [newPaymentMethodName, setNewPaymentMethodName] = useState('');
  const [paymentCreateError, setPaymentCreateError] = useState('');
  const [isCreatingPaymentMethod, setIsCreatingPaymentMethod] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const dialogRef = useModalDialog<HTMLDivElement>(isOpen, onClose, { initialFocusRef: amountRef });

  const paymentModes = useMemo(() => getPaymentModes(creditCards, paymentMethods), [creditCards, paymentMethods]);
  const categories = useMemo(
    () => getCategoryOptions(type, type === 'Expense' ? expenseCategories : incomeCategories),
    [type, expenseCategories, incomeCategories]
  );
  const categoryOptions = initialData && !categories.some((item) => item.name === category)
    ? [...categories, getCategoryMeta(category, type === 'Income')]
    : categories;

  useEffect(() => {
    if (initialData) {
      setType(initialData.type);
      setCategory(initialData.category);
      setDescription(initialData.description || '');
      setAmount(initialData.amount ? initialData.amount.toString() : '');
      setPaymentMode(initialData.paymentMode || 'UPI');
      setDate(initialData.date || getTodayDateString());
      setRemarks(initialData.remarks || '');
    } else {
      handleClear();
    }
  }, [initialData, isOpen]);

  const handleClear = () => {
    setType('Expense');
    setCategory(getCategoryOptions('Expense', expenseCategories)[0]?.name || EXPENSE_CATEGORIES[0].name);
    setCustomCategory('');
    setDescription('');
    setAmount('');
    setPaymentMode('UPI');
    setCustomPaymentMode('');
    setDate(getTodayDateString());
    setRemarks('');
    setError('');
    setShowNewCategory(false);
    setNewCategoryName('');
    setCategoryCreateError('');
    setShowNewPaymentMethod(false);
    setNewPaymentMethodName('');
    setPaymentCreateError('');
  };

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    const categoryNames = newType === 'Expense' ? expenseCategories : incomeCategories;
    const options = getCategoryOptions(newType, categoryNames);
    setCategory(options[0]?.name || (newType === 'Expense' ? EXPENSE_CATEGORIES[0].name : INCOME_CATEGORIES[0].name));
    setShowNewCategory(false);
    setNewCategoryName('');
    setCategoryCreateError('');
  };

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    if (!name || !onCreateCategory) return;
    if (categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setCategoryCreateError('That category already exists.');
      return;
    }
    if (categories.length >= 40) {
      setCategoryCreateError('You can have up to 40 categories in this group.');
      return;
    }
    setIsCreatingCategory(true);
    setCategoryCreateError('');
    try {
      if (await onCreateCategory(type, name)) {
        setCategory(name);
        setNewCategoryName('');
        setShowNewCategory(false);
      } else {
        setCategoryCreateError('Could not add this category. Try again.');
      }
    } finally {
      setIsCreatingCategory(false);
    }
  };

  const handleCreatePaymentMethod = async () => {
    const name = newPaymentMethodName.trim();
    if (!name || !onCreatePaymentMethod) return;
    if (paymentModes.some((mode) => mode.name.toLowerCase() === name.toLowerCase())) {
      setPaymentCreateError('That payment method already exists.');
      return;
    }
    setIsCreatingPaymentMethod(true);
    setPaymentCreateError('');
    try {
      if (await onCreatePaymentMethod(name)) {
        setPaymentMode(name);
        setNewPaymentMethodName('');
        setShowNewPaymentMethod(false);
      } else {
        setPaymentCreateError('Could not add this payment method. Try again.');
      }
    } finally {
      setIsCreatingPaymentMethod(false);
    }
  };

  const handleQuickAmount = (val: number) => {
    setAmount(val.toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
    const finalPaymentMode = paymentMode === 'Other' && customPaymentMode.trim() ? customPaymentMode.trim() : paymentMode;

    onSave({
      type,
      category: finalCategory,
      description: description.trim(),
      amount: numAmount,
      paymentMode: finalPaymentMode,
      date: date || getTodayDateString(),
      timestamp: initialData?.timestamp || getCurrentTimestampString(),
      remarks: remarks.trim(),
    });

    handleClear();
    onClose();
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 transition-all animate-fadeIn" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        tabIndex={-1}
        className="w-full max-w-lg max-h-[92vh] sm:max-h-[85vh] bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--brufin-line)] dark:border-[var(--brufin-line)] flex items-center justify-between bg-white dark:bg-[var(--brufin-surface-alt)] sticky top-0 z-10">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--brufin-accent-bg)]" />
            <h2 id="quick-add-title" className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              {initialData ? 'Edit transaction' : 'Add transaction'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction form"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Type Toggle (Expense / Income) */}
          <div>
            <span id="quick-add-type-label" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Transaction type <span className="text-rose-600 dark:text-rose-400">*</span>
            </span>
            <div role="group" aria-labelledby="quick-add-type-label" className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[var(--brufin-canvas)] rounded-2xl border border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
              <button
                type="button"
                aria-pressed={type === 'Expense'}
                onClick={() => handleTypeChange('Expense')}
                className={`min-h-11 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'Expense'
                    ? 'bg-[var(--brufin-accent-bg)] text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Expense</span>
              </button>
              <button
                type="button"
                aria-pressed={type === 'Income'}
                onClick={() => handleTypeChange('Income')}
                className={`min-h-11 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  type === 'Income'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <span>Income</span>
              </button>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <label htmlFor="quick-add-amount" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Amount (₹) <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 text-xl font-bold">
                ₹
              </div>
              <input
                id="quick-add-amount"
                ref={amountRef}
                type="number"
                inputMode="decimal"
                step="any"
                required
                aria-required="true"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                className="w-full bg-slate-50 dark:bg-[var(--brufin-canvas)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] rounded-2xl pl-9 pr-4 py-3 text-2xl font-black text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none"
              />
            </div>
            {/* Quick Amount Chips */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1 text-xs">
              {[50, 100, 200, 500, 1000, 2000].map((quickVal) => (
                <button
                  key={quickVal}
                  type="button"
                  onClick={() => handleQuickAmount(quickVal)}
                  className="min-h-11 px-3 py-1 rounded-xl bg-slate-100 dark:bg-[var(--brufin-canvas)] hover:bg-slate-200 dark:hover:bg-[var(--brufin-surface-alt)] text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] transition-colors text-xs cursor-pointer"
                >
                  ₹{quickVal}
                </button>
              ))}
            </div>
          </div>

          {/* Category Picker */}
          <div>
            <div className="mb-2 flex items-start justify-between gap-2">
              <span id="quick-add-category-label" className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {type} Category <span className="text-rose-600 dark:text-rose-400">*</span>
              </span>
              <span aria-live="polite" className="max-w-[55%] break-words text-right text-xs font-medium text-slate-600 dark:text-[var(--brufin-muted-on-dark)]">{category}</span>
            </div>
            <div role="group" aria-labelledby="quick-add-category-label" className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto pr-1 min-[520px]:grid-cols-2 sm:grid-cols-3">
              {categoryOptions.map((c) => {
                const isSelected = category === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setCategory(c.name)}
                    className={`flex min-h-11 items-center gap-2 px-3 py-2 rounded-xl text-left text-xs transition-all border cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brufin-accent-bg)] text-white border-[var(--brufin-accent-border)] font-bold shadow-sm'
                        : 'bg-slate-50 dark:bg-[var(--brufin-canvas)] border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div
                      className="category-chip w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{ '--cat-color': getThemedCategoryColor(c.name, c.color) } as React.CSSProperties}
                    >
                      <CategoryIcon name={c.icon} className="w-3.5 h-3.5" />
                    </div>
                    <span className="break-words text-left leading-snug">{c.name}</span>
                  </button>
                );
              })}
            </div>
            {onCreateCategory && (
              <div className="mt-2">
                {!showNewCategory ? (
                  <button
                    type="button"
                    onClick={() => { setShowNewCategory(true); setCategoryCreateError(''); }}
                    className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--brufin-line)] px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:border-[var(--brufin-accent-border)] hover:text-[var(--brufin-accent-ink)] dark:border-[var(--brufin-line)] dark:text-slate-400 dark:hover:text-[var(--brufin-accent-ink)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add your own {type.toLowerCase()} category</span>
                  </button>
                ) : (
                  <div className="space-y-2 rounded-xl border border-[var(--brufin-line)] bg-slate-50 p-2 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-canvas)] animate-fadeIn">
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        type="text"
                        maxLength={36}
                        placeholder={type === 'Expense' ? 'e.g. Pet care' : 'e.g. Freelance'}
                        value={newCategoryName}
                        onChange={(event) => { setNewCategoryName(event.target.value); setCategoryCreateError(''); }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            void handleCreateCategory();
                          }
                        }}
                        aria-label={`New ${type.toLowerCase()} category name`}
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--brufin-line)] bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCreateCategory()}
                        disabled={!newCategoryName.trim() || isCreatingCategory}
                        className="min-h-11 rounded-lg bg-[var(--brufin-accent-bg)] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--brufin-accent-bg-hover)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        {isCreatingCategory ? 'Adding…' : 'Add'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNewCategory(false); setNewCategoryName(''); setCategoryCreateError(''); }}
                        aria-label="Cancel new category"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {categoryCreateError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{categoryCreateError}</p>}
                  </div>
                )}
              </div>
            )}
            {category === 'Other' && (
              <input
                type="text"
                aria-label="Custom category name"
                placeholder="Specify other category..."
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="mt-2 w-full bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] focus:ring-1 focus:ring-[var(--brufin-accent-ink)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] placeholder-slate-400 focus:outline-none"
              />
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="quick-add-description" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Description
            </label>
            <div className="relative">
              <input
                id="quick-add-description"
                type="text"
                placeholder="e.g. Chai, Groceries, Rent, Salary..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-11 w-full bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] focus:ring-1 focus:ring-[var(--brufin-accent-ink)] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] placeholder-slate-400 focus:outline-none transition-colors"
              />
            </div>
            {/* Suggestions */}
            {recentDescriptions.length > 0 && !description && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {recentDescriptions.slice(0, 5).map((desc, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setDescription(desc)}
                    className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[var(--brufin-surface-alt)] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:border-[var(--brufin-accent-border)] cursor-pointer"
                  >
                    {desc}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Payment Mode (Dynamically includes added cards, removes deleted cards) */}
          <div>
            <div className="mb-2 flex items-start justify-between gap-2">
              <span id="quick-add-payment-label" className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Payment Mode <span className="text-rose-600 dark:text-rose-400">*</span>
              </span>
              <span aria-live="polite" className="max-w-[55%] break-words text-right text-xs font-medium text-slate-600 dark:text-[var(--brufin-muted-on-dark)]">{paymentMode}</span>
            </div>
            <div role="group" aria-labelledby="quick-add-payment-label" className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {paymentModes.map((pm) => {
                const isSelected = paymentMode === pm.name;
                return (
                  <button
                    key={pm.name}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setPaymentMode(pm.name)}
                    className={`min-h-11 px-3 py-1.5 rounded-xl text-xs transition-all border flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--brufin-accent-bg)] text-white font-bold border-[var(--brufin-accent-border)] shadow-sm'
                        : 'bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] text-slate-700 dark:text-slate-300 hover:border-[var(--brufin-accent-border)]/50'
                    }`}
                  >
                    <CategoryIcon name={pm.icon} className="w-3.5 h-3.5" />
                    <span>{pm.name.replace('Credit Card - ', 'CC: ')}</span>
                  </button>
                );
              })}
            </div>
            {onCreatePaymentMethod && (
              <div className="mt-2">
                {!showNewPaymentMethod ? (
                  <button
                    type="button"
                    onClick={() => { setShowNewPaymentMethod(true); setPaymentCreateError(''); }}
                    className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--brufin-line)] px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:border-[var(--brufin-accent-border)] hover:text-[var(--brufin-accent-ink)] dark:border-[var(--brufin-line)] dark:text-slate-400 dark:hover:text-[var(--brufin-accent-ink)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add your own payment method</span>
                  </button>
                ) : (
                  <div className="space-y-2 rounded-xl border border-[var(--brufin-line)] bg-slate-50 p-2 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-canvas)] animate-fadeIn">
                    <div className="flex gap-2">
                      <input
                        autoFocus
                        type="text"
                        maxLength={36}
                        placeholder="e.g. Sodexo, Cheque, Forex card"
                        value={newPaymentMethodName}
                        onChange={(event) => { setNewPaymentMethodName(event.target.value); setPaymentCreateError(''); }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            void handleCreatePaymentMethod();
                          }
                        }}
                        aria-label="New payment method name"
                        className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--brufin-line)] bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCreatePaymentMethod()}
                        disabled={!newPaymentMethodName.trim() || isCreatingPaymentMethod}
                        className="min-h-11 rounded-lg bg-[var(--brufin-accent-bg)] px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[var(--brufin-accent-bg-hover)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        {isCreatingPaymentMethod ? 'Adding…' : 'Add'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNewPaymentMethod(false); setNewPaymentMethodName(''); setPaymentCreateError(''); }}
                        aria-label="Cancel new payment method"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {paymentCreateError && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{paymentCreateError}</p>}
                  </div>
                )}
              </div>
            )}
            {paymentMode === 'Other' && (
              <input
                type="text"
                aria-label="Custom payment mode name"
                placeholder="Specify other payment mode..."
                value={customPaymentMode}
                onChange={(e) => setCustomPaymentMode(e.target.value)}
                className="mt-2 w-full bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] focus:ring-1 focus:ring-[var(--brufin-accent-ink)] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] placeholder-slate-400 focus:outline-none"
              />
            )}
          </div>

          {/* Date Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="quick-add-date" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Date (Defaults to Today)
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setDate(getTodayDateString())}
                  className="min-h-9 text-xs px-3 py-1 rounded-lg bg-slate-100 dark:bg-[var(--brufin-surface-alt)] text-slate-600 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                >
                  Today
                </button>
              </div>
            </div>
            <input
              id="quick-add-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11 w-full bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] focus:ring-1 focus:ring-[var(--brufin-accent-ink)] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] focus:outline-none accent-[var(--brufin-accent-bg)] [color-scheme:light] dark:[color-scheme:dark]"
            />
          </div>

          {/* Remarks / Custom Labels */}
          <div>
            <label htmlFor="quick-add-remarks" className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Remarks (Custom tags / notes)
            </label>
            <input
              id="quick-add-remarks"
              type="text"
              placeholder="e.g. Coupon worked, Split with roommate, Bill #..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full bg-white dark:bg-[var(--brufin-surface-alt)] border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] focus:border-[var(--brufin-accent-border)] focus:ring-1 focus:ring-[var(--brufin-accent-ink)] rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-[var(--brufin-on-dark)] placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-[var(--brufin-line)] dark:border-[var(--brufin-line)]">
            <button
              type="button"
              onClick={handleClear}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-[var(--brufin-line)] dark:border-[var(--brufin-line)] hover:bg-slate-100 dark:hover:bg-[var(--brufin-hover-dark)] text-slate-600 dark:text-slate-400 text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Form</span>
            </button>

            <button
              type="submit"
              className="min-h-11 flex-1 py-2.5 rounded-xl bg-[var(--brufin-accent-bg)] hover:bg-[var(--brufin-accent-bg-hover)] text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{initialData ? 'Update Entry' : 'Submit Entry'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
