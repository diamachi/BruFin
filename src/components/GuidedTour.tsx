/**
 * First-run coach marks: dims the app, spotlights real controls, and walks through the dashboard, quick add, navigation, and settings.
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Compass,
  Plus,
  Settings,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  body: string;
  targets?: string[];
  icon: React.ElementType;
}

interface Props {
  isOpen: boolean;
  isDemoMode?: boolean;
  onClose: (action?: 'add-transaction' | 'customize') => void;
}

const STEPS: TourStep[] = [
  {
    id: 'budget',
    title: 'Your month at a glance',
    body: 'This card tracks spending against your monthly target. Use the month picker at the top to review any past month — the whole dashboard follows it.',
    targets: ['[data-tour="budget-card"]'],
    icon: Wallet,
  },
  {
    id: 'months',
    title: 'Travel through time',
    body: 'Pick a month to compare spending, income, balances, and card activity. Choose All Time for a wider view of your records.',
    targets: ['[data-tour="month-filter"]'],
    icon: CalendarDays,
  },
  {
    id: 'add',
    title: 'Log a transaction in seconds',
    body: 'Tap Add transaction to record an expense or income. The amount field is focused, quick chips speed up common values, and Escape closes the dialog.',
    targets: ['[data-tour="quick-add"]'],
    icon: Plus,
  },
  {
    id: 'navigate',
    title: 'Everything has a home',
    body: 'Expenses, income, balances, cards, and investments each have their own view. On a phone, secondary views live behind the More button.',
    targets: ['[data-tour="desktop-expenses-nav"]', '[data-tour="mobile-more"]'],
    icon: Compass,
  },
  {
    id: 'settings',
    title: 'Make BruFin yours',
    body: 'Settings holds your budget target, custom categories, payment methods, recurring bills, themes, backups, and server pairing. It is also where you can replay this tour.',
    targets: ['[data-tour="settings"]'],
    icon: Settings,
  },
  {
    id: 'finish',
    title: 'You are ready to brew',
    body: '',
    icon: Sparkles,
  },
];

const FINAL_STEP_INDEX = STEPS.length - 1;

function getDocumentZoom(): number {
  const value = Number.parseFloat(window.getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

function findVisibleTarget(selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const candidate of candidates) {
      const style = window.getComputedStyle(candidate);
      const rect = candidate.getBoundingClientRect();
      if (style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
        return candidate;
      }
    }
  }
  return null;
}

export const GuidedTour: React.FC<Props> = ({ isOpen, isDemoMode = false, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [cardPosition, setCardPosition] = useState(() => {
    const zoom = getDocumentZoom();
    const widthVisual = Math.min(360, window.innerWidth - 32);
    return {
      top: Math.max(16, (window.innerHeight - 240 * zoom) / 2) / zoom,
      left: Math.max(16, (window.innerWidth - widthVisual) / 2) / zoom,
      width: widthVisual / zoom,
    };
  });
  const cardRef = useRef<HTMLDivElement>(null);

  // Reset to the first step whenever the tour is replayed.
  useEffect(() => {
    if (isOpen) setStepIndex(0);
  }, [isOpen]);

  const measure = useCallback(() => {
    if (!isOpen) return;
    const zoom = getDocumentZoom();
    const step = STEPS[stepIndex];
    const target = step.targets ? findVisibleTarget(step.targets) : null;
    const padding = 6;
    const nextSpotlight = target
      ? (() => {
          const rect = target.getBoundingClientRect();
          // getBoundingClientRect is already zoom-scaled; store CSS values for the overlay.
          return {
            top: rect.top / zoom - padding,
            left: rect.left / zoom - padding,
            width: rect.width / zoom + padding * 2,
            height: rect.height / zoom + padding * 2,
          };
        })()
      : null;
    setSpotlight(nextSpotlight);

    const margin = 16;
    const widthVisual = Math.min(360, window.innerWidth - 32);
    const width = widthVisual / zoom;
    const card = cardRef.current;
    const heightVisual = (card?.offsetHeight ?? 240) * zoom;
    let topVisual = Math.max(margin, (window.innerHeight - heightVisual) / 2);
    let leftVisual = Math.max(margin, (window.innerWidth - widthVisual) / 2);

    if (nextSpotlight) {
      const spotlightVisual = {
        top: nextSpotlight.top * zoom,
        left: nextSpotlight.left * zoom,
        width: nextSpotlight.width * zoom,
        height: nextSpotlight.height * zoom,
      };
      const below = spotlightVisual.top + spotlightVisual.height + 12;
      const spaceBelow = window.innerHeight - below - margin;
      const spaceAbove = spotlightVisual.top - margin - 12;
      const fitsBelow = spaceBelow >= heightVisual;
      const fitsAbove = spaceAbove >= heightVisual;

      topVisual = fitsBelow || !fitsAbove ? below : spotlightVisual.top - heightVisual - 12;
      leftVisual = Math.min(
        Math.max(margin, spotlightVisual.left + spotlightVisual.width / 2 - widthVisual / 2),
        window.innerWidth - widthVisual - margin,
      );
      topVisual = Math.min(Math.max(margin, topVisual), window.innerHeight - heightVisual - margin);
    }

    setCardPosition({ top: topVisual / zoom, left: leftVisual / zoom, width });
  }, [isOpen, stepIndex]);

  // Position the card after each step renders, then keep the spotlight in sync while the page scrolls.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(frame);
  }, [isOpen, stepIndex, measure]);

  useEffect(() => {
    if (!isOpen) return;
    const step = STEPS[stepIndex];
    const target = step.targets ? findVisibleTarget(step.targets) : null;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };
    schedule();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [isOpen, stepIndex, measure]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, stepIndex]);

  // Keep keyboard and screen-reader focus inside the tour while it is open.
  useEffect(() => {
    if (!isOpen) return;
    const root = document.getElementById('root');
    if (!root) return;
    root.setAttribute('inert', '');
    return () => root.removeAttribute('inert');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const step = STEPS[stepIndex];
  const Icon = step.icon;
  const isFinalStep = stepIndex === FINAL_STEP_INDEX;
  const finalBody = isDemoMode
    ? 'The dashboard is filled with sample records. Explore freely, then use “Clear & Start Fresh” when you are ready for your own data. Make BruFin yours to add categories and payment methods that fit your life.'
    : 'Start with one transaction, or look around first. Make BruFin yours to add custom categories, payment methods, and recurring bills, and replay this tour anytime from Settings → General.';

  const goNext = () => setStepIndex((current) => Math.min(current + 1, FINAL_STEP_INDEX));
  const goBack = () => setStepIndex((current) => Math.max(current - 1, 0));

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goBack();
    } else if (event.key === 'Tab') {
      const focusables = cardRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables?.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return createPortal(
    <>
      {spotlight ? (
        <div
          className="tour-spotlight pointer-events-none fixed z-[61] rounded-2xl border-2 border-[var(--brufin-accent-bg)] shadow-[0_0_0_9999px_rgba(10,12,15,0.66)]"
          aria-hidden="true"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
          }}
        />
      ) : (
        <div className="fixed inset-0 z-[60] bg-black/60" aria-hidden="true" />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guided-tour-title"
        aria-describedby="guided-tour-body"
        tabIndex={-1}
        onKeyDown={handleCardKeyDown}
        className="animate-tourCard fixed z-[62] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-3xl border border-[var(--brufin-line)] bg-white p-4 text-slate-800 shadow-2xl outline-none dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] dark:text-[var(--brufin-on-dark)] sm:p-5"
        style={{ top: cardPosition.top, left: cardPosition.left, width: cardPosition.width }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--brufin-accent-bg)] text-white shadow-sm">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
                Guided tour · {stepIndex + 1} of {STEPS.length}
              </p>
              <h2 id="guided-tour-title" className="mt-0.5 text-sm font-black tracking-tight text-slate-900 dark:text-[var(--brufin-on-dark)]">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Skip guided tour"
            title="Skip tour"
            className="shrink-0 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p id="guided-tour-body" className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {isFinalStep ? finalBody : step.body}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center" role="group" aria-label="Tour progress">
            {STEPS.map((tourStep, index) => (
              <button
                key={tourStep.id}
                type="button"
                onClick={() => setStepIndex(index)}
                aria-label={`Go to step ${index + 1}: ${tourStep.title}`}
                aria-current={index === stepIndex ? 'step' : undefined}
                className="flex h-6 items-center px-1"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-200 ${
                    index === stepIndex
                      ? 'w-5 bg-[var(--brufin-accent-bg)]'
                      : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-[var(--brufin-line)] dark:hover:bg-[#55483D]'
                  }`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            title="Skip tour (Esc)"
            className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-[var(--brufin-hover-dark)] dark:hover:text-slate-200"
          >
            Skip tour
          </button>
        </div>

        <div className={`mt-4 flex gap-2 border-t border-[var(--brufin-line)]/70 pt-3 dark:border-[var(--brufin-line)] ${
          isFinalStep ? 'flex-col' : 'flex-col-reverse sm:flex-row sm:items-center sm:justify-between'
        }`}>
          <div>
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={goBack}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[var(--brufin-hover-dark)] sm:w-auto"
              >
                <ArrowLeft className="h-3.5 w-3.5" />Back
              </button>
            )}
          </div>
          <div className={`flex gap-2 ${isFinalStep ? 'w-full' : ''}`}>
            {isFinalStep ? (
              <div className="flex w-full flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onClose('add-transaction')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brufin-accent-bg)] px-3 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[var(--brufin-accent-bg-hover)] active:scale-[0.98]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />Add a transaction
                </button>
                <button
                  type="button"
                  onClick={() => onClose('customize')}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--brufin-accent-border)] bg-[var(--brufin-accent-soft)]/20 px-3 py-2.5 text-xs font-bold text-[var(--brufin-accent-ink)] transition-colors hover:bg-[var(--brufin-accent-soft)]/40 dark:bg-[var(--brufin-accent-bg)]/10 dark:hover:bg-[var(--brufin-accent-bg)]/20"
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" />
                  Make BruFin yours
                </button>
                <button
                  type="button"
                  onClick={() => onClose()}
                  className="w-full rounded-xl border border-[var(--brufin-line)] bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface-alt)] dark:text-slate-200 dark:hover:bg-[var(--brufin-hover-dark)]"
                >
                  Explore dashboard
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={goNext}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brufin-accent-bg)] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[var(--brufin-accent-bg-hover)] active:scale-[0.98] sm:flex-none"
              >
                {stepIndex === FINAL_STEP_INDEX - 1 ? 'Finish' : 'Next'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
};
