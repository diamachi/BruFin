/**
 * Formatting regression coverage: cached formatters must keep the same currency and date output.
 */
import { describe, expect, it } from 'vitest';
import { formatDateLabel, formatINR, formatMonthYear, formatMonthYearShort } from './dateUtils';

describe('date and currency formatting', () => {
  it('formats currency the same for integers, decimals, and forced decimals', () => {
    expect(formatINR(1234)).toBe('₹1,234');
    expect(formatINR(1234.5)).toBe('₹1,234.5');
    expect(formatINR(1234.567)).toBe('₹1,234.57');
    expect(formatINR(-2500)).toBe('-₹2,500');
    expect(formatINR(1234, true)).toBe('₹1,234.00');
    expect(formatINR(0)).toBe('₹0');
  });

  it('returns the same cached labels for repeated month and date keys', () => {
    expect(formatMonthYear('2026-12')).toBe('December 2026');
    expect(formatMonthYear('2026-12')).toBe('December 2026');
    expect(formatMonthYear('All')).toBe('All Time');
    expect(formatMonthYearShort('2026-01')).toBe('Jan 2026');
    expect(formatDateLabel('2026-12-18')).toBe(formatDateLabel('2026-12-18'));
    expect(formatDateLabel('2026-12-18')).toContain('2026');
  });
});
