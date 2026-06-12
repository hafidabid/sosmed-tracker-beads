import { describe, it, expect } from 'vitest';

import { formatNum, abbreviateNum } from './format';

describe('formatNum', () => {
  it('formats thousands with one decimal + K', () => {
    expect(formatNum(1500)).toBe('1.5K');
  });

  it('formats millions with one decimal + M (keeps trailing .0)', () => {
    expect(formatNum(2000000)).toBe('2.0M');
  });

  it('returns "0" for zero', () => {
    expect(formatNum(0)).toBe('0');
  });

  it('returns "0" for null / undefined', () => {
    expect(formatNum(null)).toBe('0');
    expect(formatNum(undefined)).toBe('0');
  });

  it('uses locale string under 1000', () => {
    expect(formatNum(999)).toBe('999');
  });
});

describe('abbreviateNum', () => {
  it('returns "0" for zero / null / undefined', () => {
    expect(abbreviateNum(0)).toBe('0');
    expect(abbreviateNum(null)).toBe('0');
    expect(abbreviateNum(undefined)).toBe('0');
  });

  it('returns plain string below 1000', () => {
    expect(abbreviateNum(999)).toBe('999');
  });

  it('abbreviates thousands (K) and strips .0', () => {
    expect(abbreviateNum(1500)).toBe('1.5K');
    expect(abbreviateNum(2000)).toBe('2K');
  });

  it('abbreviates millions (M) and strips .0', () => {
    expect(abbreviateNum(1500000)).toBe('1.5M');
    expect(abbreviateNum(2000000)).toBe('2M');
  });

  it('abbreviates billions (B) and strips .0', () => {
    expect(abbreviateNum(1500000000)).toBe('1.5B');
    expect(abbreviateNum(2000000000)).toBe('2B');
  });
});
