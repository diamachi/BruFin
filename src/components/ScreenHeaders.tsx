/**
 * Shared page-header patterns: a summary card for screens led by a total, and a compact toolbar for list screens.
 */
import React from 'react';

type Tone = 'accent' | 'positive' | 'rose' | 'neutral';

const iconTone: Record<Tone, string> = {
  accent: 'bg-[var(--brufin-warm-soft)] text-[var(--brufin-accent-ink)] dark:bg-[var(--brufin-accent-active)]/15 dark:text-[var(--brufin-accent-ink)]',
  positive: 'bg-[var(--brufin-positive-soft)] text-[var(--brufin-positive-ink)] dark:bg-emerald-950/40 dark:text-emerald-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
  neutral: 'bg-[var(--brufin-canvas)] text-slate-600 dark:bg-[var(--brufin-surface-alt)] dark:text-[var(--brufin-muted-on-dark)]',
};

const valueTone: Record<Tone, string> = {
  accent: 'text-[var(--brufin-accent-ink)]',
  positive: 'text-[var(--brufin-positive-ink)] dark:text-[var(--brufin-positive-ink)]',
  rose: 'text-rose-600 dark:text-rose-400',
  neutral: 'text-slate-900 dark:text-[var(--brufin-on-dark)]',
};

interface SummaryHeaderProps {
  icon: React.ComponentType<{ className?: string }>;
  eyebrow: React.ReactNode;
  value: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  tone?: Tone;
  children?: React.ReactNode;
}

export const ScreenSummaryHeader: React.FC<SummaryHeaderProps> = ({
  icon: Icon,
  eyebrow,
  value,
  description,
  action,
  tone = 'accent',
  children,
}) => (
  <section className="rounded-3xl border border-[var(--brufin-line)] bg-white p-4 shadow-sm dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] sm:p-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconTone[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
            {eyebrow}
          </p>
          <p className={`mt-0.5 break-words text-2xl font-black leading-tight tracking-tight sm:text-3xl ${valueTone[tone]}`}>
            {value}
          </p>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              {description}
            </p>
          )}
        </div>
      </div>
      {action && (
        <div className="w-full shrink-0 [&>button]:min-h-11 [&>button]:w-full [&>button]:justify-center sm:w-auto sm:[&>button]:w-auto">
          {action}
        </div>
      )}
    </div>
    {children && (
      <div className="mt-4 border-t border-[var(--brufin-line)] pt-3.5">
        {children}
      </div>
    )}
  </section>
);

interface ToolbarProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  action?: React.ReactNode;
}

export const ScreenToolbar: React.FC<ToolbarProps> = ({ icon: Icon, title, subtitle, meta, action }) => (
  <section className="rounded-3xl border border-[var(--brufin-line)] bg-white p-4 shadow-sm dark:border-[var(--brufin-line)] dark:bg-[var(--brufin-surface)] sm:p-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconTone.neutral}`}>
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-[var(--brufin-on-dark)]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {(meta || action) && (
        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
          {meta && (
            <span className="text-xs font-medium text-slate-500 dark:text-[var(--brufin-muted-on-dark)]">
              {meta}
            </span>
          )}
          {action && (
            <div className="shrink-0 [&>button]:min-h-11 [&>button]:whitespace-nowrap">
              {action}
            </div>
          )}
        </div>
      )}
    </div>
  </section>
);
