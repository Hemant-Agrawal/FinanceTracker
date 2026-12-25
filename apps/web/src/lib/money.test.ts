import { describe, expect, it } from 'vitest';
import { formatMoney, formatShort, formatSigned, parseMoney } from '@/lib/money';

describe('money formatting', () => {
  it('groups digits the Indian way', () => {
    expect(formatMoney(1_25_000_00)).toBe('₹1,25,000');
    expect(formatMoney(12_34_56_789_00)).toBe('₹12,34,56,789');
  });

  it('shows paise only when present', () => {
    expect(formatMoney(450_00)).toBe('₹450');
    expect(formatMoney(450_05)).toBe('₹450.05');
  });

  it('signs money in and out', () => {
    expect(formatSigned(-450_00)).toBe('−₹450');
    expect(formatSigned(450_00)).toBe('+₹450');
    expect(formatSigned(0)).toBe('₹0');
  });

  it('shortens to lakh and crore without rounding up', () => {
    expect(formatShort(99_999_00)).toBe('₹99,999');
    expect(formatShort(1_00_000_00)).toBe('₹1.00 lakh');
    expect(formatShort(99_99_999_00)).toBe('₹99.99 lakh');
    expect(formatShort(1_00_00_000_00)).toBe('₹1.00 crore');
    expect(formatShort(-2_50_000_00)).toBe('−₹2.50 lakh');
  });
});

describe('reading typed amounts', () => {
  it.each([
    ['450', 450_00],
    ['1,25,000.50', 1_25_000_50],
    ['₹ 0.7', 70],
    ['1.10', 1_10],
    ['4.35', 4_35],
    ['-500', -500_00],
    ['0', 0],
  ])('reads %s exactly', (text, paise) => {
    expect(parseMoney(text)).toBe(paise);
  });

  it.each(['', 'abc', '1.234', '1.2.3', '1e5', '.', '99999999999'])('refuses "%s"', text => {
    expect(parseMoney(text)).toBeNull();
  });
});
