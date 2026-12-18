/**
 * Shared money and calendar formatting. Local calendar dates are used for entry fields to avoid UTC date shifts.
 */
// Intl formatters are expensive to construct, especially in Android WebView. Reuse a small set of instances.
const INR_FORMATTERS = {
  integer: new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }),
  fractional: new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }),
  fixed: new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }),
};

const DATE_LABEL_FORMATTER = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const MONTH_YEAR_SHORT_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });
const GREETING_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });

// Small bounded caches so repeated list rows and date headers do not reformat the same strings on every render.
const formatCache = new Map<string, string>();
function cachedFormat(cacheKey: string, compute: () => string): string {
  const existing = formatCache.get(cacheKey);
  if (existing !== undefined) return existing;
  const value = compute();
  if (formatCache.size > 1500) formatCache.clear();
  formatCache.set(cacheKey, value);
  return value;
}

/** Format a signed currency amount with Indian digit grouping and the requested decimal precision. */
export function formatINR(amount: number, showDecimals: boolean = false): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount);

  const formatter = showDecimals
    ? INR_FORMATTERS.fixed
    : abs % 1 === 0
      ? INR_FORMATTERS.integer
      : INR_FORMATTERS.fractional;
  const formatted = formatter.format(abs);

  return isNegative ? `-${formatted}` : formatted;
}

/** Build a YYYY-MM-DD string from local date components rather than converting through UTC. */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getCurrentTimestampString(): string {
  const d = new Date();
  const dateStr = getTodayDateString();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${dateStr} ${hours}:${minutes}:${seconds}`;
}

/** Calculate the remaining days using the final calendar date of the supplied month. */
export function getDaysToEOM(dateObj: Date = new Date()): number {
  const year = dateObj.getFullYear();
  const month = dateObj.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const currentDay = dateObj.getDate();
  return Math.max(0, lastDay - currentDay);
}

export function getGreetingMessage(dateObj: Date = new Date()): { dateText: string; daysLeft: number } {
  const days = getDaysToEOM(dateObj);
  const dateText = GREETING_DATE_FORMATTER.format(dateObj);
  return { dateText, daysLeft: days };
}

export function formatDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  return cachedFormat(`d:${dateStr}`, () => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return DATE_LABEL_FORMATTER.format(d);
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  });
}

export function getMonthYearKey(dateStr: string): string {
  if (!dateStr) return '';
  return dateStr.substring(0, 7); // YYYY-MM
}

export function formatMonthYear(monthKey: string): string {
  if (!monthKey || monthKey === 'All') return 'All Time';
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  return cachedFormat(`m:${monthKey}`, () => {
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
    return MONTH_YEAR_FORMATTER.format(d);
  });
}

export function formatMonthYearShort(monthKey: string): string {
  if (!monthKey || monthKey === 'All') return 'All Time';
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  return cachedFormat(`ms:${monthKey}`, () => {
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
    return MONTH_YEAR_SHORT_FORMATTER.format(d);
  });
}
