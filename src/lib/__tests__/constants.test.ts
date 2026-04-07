import { describe, it, expect } from 'vitest';
import {
  safeNum,
  TRADE_CATEGORIES,
  TRADE_COLORS,
  initialTradeStatus,
  VIEWS,
} from '../constants';

describe('safeNum', () => {
  it('returns the number when given a valid number', () => {
    expect(safeNum(42)).toBe(42);
    expect(safeNum(0)).toBe(0);
    expect(safeNum(-5.5)).toBe(-5.5);
    expect(safeNum(3.14159)).toBe(3.14159);
  });

  it('returns 0 for NaN', () => {
    expect(safeNum(NaN)).toBe(0);
  });

  it('returns 0 for undefined', () => {
    expect(safeNum(undefined)).toBe(0);
  });

  it('returns 0 for null', () => {
    expect(safeNum(null)).toBe(0);
  });

  it('returns 0 for strings', () => {
    expect(safeNum('42')).toBe(0);
    expect(safeNum('')).toBe(0);
    expect(safeNum('abc')).toBe(0);
  });

  it('returns 0 for booleans', () => {
    expect(safeNum(true)).toBe(0);
    expect(safeNum(false)).toBe(0);
  });

  it('returns 0 for objects and arrays', () => {
    expect(safeNum({})).toBe(0);
    expect(safeNum([])).toBe(0);
  });
});

describe('TRADE_CATEGORIES', () => {
  it('has exactly 10 trade categories', () => {
    expect(TRADE_CATEGORIES).toHaveLength(10);
  });

  it('contains all expected categories', () => {
    expect(TRADE_CATEGORIES).toContain('Roof');
    expect(TRADE_CATEGORIES).toContain('Gutters');
    expect(TRADE_CATEGORIES).toContain('Solar');
    expect(TRADE_CATEGORIES).toContain('Windows');
    expect(TRADE_CATEGORIES).toContain('Fence');
    expect(TRADE_CATEGORIES).toContain('Siding');
    expect(TRADE_CATEGORIES).toContain('Paint');
    expect(TRADE_CATEGORIES).toContain('Garage Doors');
    expect(TRADE_CATEGORIES).toContain('Tarping');
    expect(TRADE_CATEGORIES).toContain('Miscellaneous');
  });
});

describe('TRADE_COLORS', () => {
  it('has a color entry for each trade category', () => {
    TRADE_CATEGORIES.forEach(trade => {
      expect(TRADE_COLORS[trade]).toBeDefined();
      expect(TRADE_COLORS[trade]).toHaveProperty('bg');
      expect(TRADE_COLORS[trade]).toHaveProperty('text');
      expect(TRADE_COLORS[trade]).toHaveProperty('border');
    });
  });
});

describe('initialTradeStatus', () => {
  it('has all trades set to true (included)', () => {
    TRADE_CATEGORIES.forEach(trade => {
      expect(initialTradeStatus[trade]).toBe(true);
    });
  });

  it('has exactly 10 entries', () => {
    expect(Object.keys(initialTradeStatus)).toHaveLength(10);
  });
});

describe('VIEWS', () => {
  it('has all expected view keys', () => {
    expect(VIEWS.LOGIN).toBe('login');
    expect(VIEWS.DASHBOARD).toBe('dashboard');
    expect(VIEWS.JOB_EDITOR).toBe('jobEditor');
    expect(VIEWS.RETAIL_EDITOR).toBe('retailEditor');
    expect(VIEWS.SETTINGS).toBe('settings');
    expect(VIEWS.CLIENTS).toBe('clients');
  });
});
