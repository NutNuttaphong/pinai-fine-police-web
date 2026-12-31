import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatThaiDate,
  getDaysRemaining,
  toDateTimeLocalValue,
  toThaiDigits,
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

  it('converts Arabic numerals to official Thai Saraban numerals', () => {
    expect(toThaiDigits('14 ธันวาคม พ.ศ. 2569 เวลา 15.11 น.')).toBe(
      '๑๔ ธันวาคม พ.ศ. ๒๕๖๙ เวลา ๑๕.๑๑ น.',
    );
    expect(toThaiDigits(1000)).toBe('๑๐๐๐');
  });
});
