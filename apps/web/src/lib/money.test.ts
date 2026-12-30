import { describe, expect, it } from 'vitest';
import {
  formatMoney,
  formatShort,
  formatSigned,
  parseMoney,
  formatForeign,
  parseRate,
  roughly,
  symbolOf,
  groupMoney,
  groupSum,
  isSum,
  sumMoney,
  typedMoney,
  typedRate,
} from '@/lib/money';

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

describe('other currencies', () => {
  const dollars = (amount: number) => ({ currency: 'USD', decimals: 2, amount });

  it('shows their own symbol and decimals', () => {
    expect(formatForeign(dollars(1250_50))).toBe('$1,250.50');
    expect(formatForeign(dollars(-1250_00))).toBe('$1,250');
    expect(formatForeign({ currency: 'JPY', decimals: 0, amount: 1500 })).toBe('¥1,500');
    // Browsers disagree about the decimals of a rupiah, so ours are used.
    expect(formatForeign({ currency: 'IDR', decimals: 2, amount: 1050 }).replace(/\s/g, ' ')).toBe('IDR 10.50');
    expect(symbolOf('EUR')).toBe('€');
  });

  it('reads as many decimals as the currency has', () => {
    expect(parseMoney('1,500', 0)).toBe(1500);
    expect(parseMoney('1500.5', 0)).toBeNull();
    expect(parseMoney('1.250', 3)).toBe(1250);
    expect(parseMoney('1.250', 2)).toBeNull();
    for (const [amount, decimals] of [
      [1500, 0],
      [1250, 3],
      [5, 2],
      [1_00_000_00, 2],
    ] as const)
      expect(parseMoney(typedMoney(amount, decimals), decimals)).toBe(amount);
  });

  it('puts commas where the currency has them, while typing', () => {
    const typed = (text: string) => [groupMoney(text), groupMoney(text, 'USD')];
    expect(typed('125000')).toEqual(['1,25,000', '125,000']);
    expect(typed('1,25,0000')).toEqual(['12,50,000', '1,250,000']);
    expect(typed('123456789.5')).toEqual(['12,34,56,789.5', '123,456,789.5']);
    expect(typed('999')).toEqual(['999', '999']);
    expect(typed('1000.')).toEqual(['1,000.', '1,000.']);
    expect(typed('-₹ 1000.50')).toEqual(['-1,000.50', '-1,000.50']);
    expect(typed('.5')).toEqual(['.5', '.5']);
    expect(typed('about 1000')).toEqual(['about 1000', 'about 1000']);
    expect(typed('')).toEqual(['', '']);
  });

  it('adds and takes off what is typed', () => {
    expect(sumMoney('100 + 200')).toBe(300_00);
    expect(sumMoney('1,250.50+300-50')).toBe(1500_50);
    expect(sumMoney('500 − 120')).toBe(380_00);
    // Still typing.
    expect(sumMoney('100+')).toBe(100_00);
    expect(sumMoney('100')).toBe(100_00);
    expect(sumMoney('0.1+0.2')).toBe(30);
    for (const wrong of ['', '+', '100++200', '100+x', '100*2']) expect(sumMoney(wrong)).toBeNull();
    expect(groupSum('125000 + 1000')).toBe('1,25,000+1,000');
    expect([isSum('100'), isSum('-100'), isSum('100-')]).toEqual([false, false, true]);
  });

  it('reads rates exactly', () => {
    expect(parseRate('92.8951')).toBe(92_895_100);
    expect(parseRate('0.005041')).toBe(5_041);
    expect(parseRate('0')).toBeNull();
    expect(parseRate('about 90')).toBeNull();
    expect(typedRate(5_041)).toBe('0.005041');
    expect(roughly(25_50, 2, 90_000_000)).toBe(2295_00);
    expect(roughly(1500, 0, 600_000)).toBe(900_00);
  });
});
