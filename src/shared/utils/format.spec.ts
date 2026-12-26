import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatThaiDate,
  getDaysRemaining,
  toDateTimeLocalValue,
} from './format';

describe('Thai format utilities', () => {
  it('formats Thai currency with 2 decimals', () => {
    expect(formatCurrency(1500)).toBe('1,500.00 บาท');
  });

  it('returns dash for empty or invalid dates', () => {
    expect(formatThaiDate(null)).toBe('-');
    expect(formatThaiDate('invalid-date')).toBe('-');
  });

  it('computes positive days remaining for future dates', () => {
    const inFiveDays = new Date(Date.now() + 5 * 86400000).toISOString();
    const remaining = getDaysRemaining(inFiveDays);
    expect(remaining).toBeGreaterThanOrEqual(4);
    expect(remaining).toBeLessThanOrEqual(6);
  });

  it('preserves local wall-clock time across datetime-local round-trips (no -7h drift)', () => {
    const original = new Date('2026-11-25T14:37:00.000Z');
    const localInput = toDateTimeLocalValue(original.toISOString());
    const roundTripped = new Date(localInput);
    expect(roundTripped.getTime()).toBe(original.getTime());
    expect(toDateTimeLocalValue(roundTripped.toISOString())).toBe(localInput);
  });
});
