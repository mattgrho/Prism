import { describe, it, expect } from 'vitest';
import {
  getCompanyTheme,
  isArcaneCompany,
  getCompanyThemeNames,
  mergeCompanyTheme,
} from '../companyThemes';

describe('getCompanyTheme', () => {
  it('returns default theme for null', () => {
    const theme = getCompanyTheme(null);
    expect(theme.primaryColor).toBe('hsl(220, 65%, 45%)');
  });

  it('returns default theme for undefined', () => {
    const theme = getCompanyTheme(undefined);
    expect(theme.primaryColor).toBe('hsl(220, 65%, 45%)');
  });

  it('returns default theme for empty string', () => {
    const theme = getCompanyTheme('');
    expect(theme.primaryColor).toBe('hsl(220, 65%, 45%)');
  });

  it('returns default theme for unknown company', () => {
    const theme = getCompanyTheme('Unknown Corp');
    expect(theme.primaryColor).toBe('hsl(220, 65%, 45%)');
  });

  it('matches exact company name', () => {
    const theme = getCompanyTheme('Linear Roofing and General Contractors LLC');
    expect(theme.primaryColor).toBe('hsl(185, 85%, 28%)');
  });

  it('matches "Stronghouse Solutions" exactly', () => {
    const theme = getCompanyTheme('Stronghouse Solutions');
    expect(theme.primaryColor).toBe('hsl(213, 55%, 22%)');
  });

  // Partial match tests
  it('partial matches "linear" (case-insensitive)', () => {
    const theme = getCompanyTheme('linear roofing co');
    expect(theme.primaryColor).toBe('hsl(185, 85%, 28%)');
  });

  it('partial matches "arcane"', () => {
    const theme = getCompanyTheme('Arcane LLC');
    expect(theme.primaryColor).toContain('213');
  });

  it('partial matches "prism intelligence"', () => {
    const theme = getCompanyTheme('Prism Intelligence Inc');
    expect(theme.primaryColor).toContain('213');
  });

  it('partial matches "stronghouse"', () => {
    const theme = getCompanyTheme('stronghouse llc');
    expect(theme.primaryColor).toBe('hsl(213, 55%, 22%)');
  });

  it('partial matches "a&f"', () => {
    const theme = getCompanyTheme('A&F Elite Homes LLC');
    expect(theme.primaryColor).toBe('hsl(45, 90%, 42%)');
  });

  it('partial matches "a & f"', () => {
    const theme = getCompanyTheme('A & F Services');
    expect(theme.primaryColor).toBe('hsl(45, 90%, 42%)');
  });

  it('partial matches "elite homes"', () => {
    const theme = getCompanyTheme('Elite Homes Corp');
    expect(theme.primaryColor).toBe('hsl(45, 90%, 42%)');
  });

  it('partial matches "summit"', () => {
    const theme = getCompanyTheme('Summit Roofing LLC');
    expect(theme.primaryColor).toBe('hsl(210, 70%, 35%)');
  });

  it('partial matches "red oak"', () => {
    const theme = getCompanyTheme('Red Oak Construction Co');
    expect(theme.primaryColor).toBe('hsl(15, 65%, 38%)');
  });

  it('partial matches "elite exteriors"', () => {
    const theme = getCompanyTheme('Elite Exteriors Inc');
    expect(theme.primaryColor).toBe('hsl(220, 15%, 25%)');
  });

  it('partial matches "evergreen"', () => {
    const theme = getCompanyTheme('Evergreen Roofing LLC');
    expect(theme.primaryColor).toBe('hsl(145, 55%, 30%)');
  });

  it('partial matches "ironclad"', () => {
    const theme = getCompanyTheme('Ironclad Roofing Co');
    expect(theme.primaryColor).toBe('hsl(200, 18%, 32%)');
  });

  it('partial matches "apex"', () => {
    const theme = getCompanyTheme('Apex Home Solutions LLC');
    expect(theme.primaryColor).toBe('hsl(270, 50%, 35%)');
  });

  it('partial matches "guardian"', () => {
    const theme = getCompanyTheme('Guardian Roofing Inc');
    expect(theme.primaryColor).toBe('hsl(205, 55%, 32%)');
  });

  it('partial matches "copper top"', () => {
    const theme = getCompanyTheme('Copper Top Roofing LLC');
    expect(theme.primaryColor).toBe('hsl(25, 75%, 40%)');
  });

  it('returns a theme with all required fields', () => {
    const theme = getCompanyTheme('Linear Roofing and General Contractors LLC');
    expect(theme).toHaveProperty('primaryColor');
    expect(theme).toHaveProperty('primaryColorRGB');
    expect(theme).toHaveProperty('secondaryColor');
    expect(theme).toHaveProperty('accentColor');
    expect(theme).toHaveProperty('textColor');
    expect(theme).toHaveProperty('lightBg');
    expect(theme).toHaveProperty('lightBgAlt');
    expect(theme).toHaveProperty('darkBg');
    expect(theme).toHaveProperty('borderColor');
    expect(theme).toHaveProperty('gradientStart');
    expect(theme).toHaveProperty('gradientEnd');
  });
});

describe('isArcaneCompany', () => {
  it('returns false for null', () => {
    expect(isArcaneCompany(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isArcaneCompany(undefined)).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isArcaneCompany('')).toBe(false);
  });

  it('returns true for "arcane" substring', () => {
    expect(isArcaneCompany('Arcane LLC')).toBe(true);
    expect(isArcaneCompany('arcane solutions')).toBe(true);
  });

  it('returns true for "prism intelligence" substring', () => {
    expect(isArcaneCompany('Prism Intelligence LLC')).toBe(true);
    expect(isArcaneCompany('prism intelligence')).toBe(true);
  });

  it('returns false for unrelated company', () => {
    expect(isArcaneCompany('Linear Roofing')).toBe(false);
    expect(isArcaneCompany('Stronghouse Solutions')).toBe(false);
  });
});

describe('getCompanyThemeNames', () => {
  it('returns an array of company names', () => {
    const names = getCompanyThemeNames();
    expect(Array.isArray(names)).toBe(true);
    expect(names.length).toBe(12);
  });

  it('includes all expected companies', () => {
    const names = getCompanyThemeNames();
    expect(names).toContain('Linear Roofing and General Contractors LLC');
    expect(names).toContain('Stronghouse Solutions');
    expect(names).toContain('Prism Intelligence');
    expect(names).toContain('A&F Elite Homes');
  });
});

describe('mergeCompanyTheme', () => {
  it('returns base theme when custom theme is null', () => {
    const result = mergeCompanyTheme('Linear Roofing and General Contractors LLC', null);
    expect(result.primaryColor).toBe('hsl(185, 85%, 28%)');
  });

  it('returns base theme when custom theme is undefined', () => {
    const result = mergeCompanyTheme('Linear Roofing and General Contractors LLC', undefined);
    expect(result.primaryColor).toBe('hsl(185, 85%, 28%)');
  });

  it('returns base theme when custom theme is empty object', () => {
    const result = mergeCompanyTheme('Linear Roofing and General Contractors LLC', {});
    expect(result.primaryColor).toBe('hsl(185, 85%, 28%)');
  });

  it('overrides base theme fields with custom values', () => {
    const result = mergeCompanyTheme('Linear Roofing and General Contractors LLC', {
      primaryColor: 'hsl(0, 100%, 50%)',
    });
    expect(result.primaryColor).toBe('hsl(0, 100%, 50%)');
    // Other fields should remain from base
    expect(result.secondaryColor).toBe('hsl(185, 75%, 35%)');
  });

  it('ignores null, undefined, and empty string custom values', () => {
    const result = mergeCompanyTheme('Linear Roofing and General Contractors LLC', {
      primaryColor: '',
      secondaryColor: undefined,
    });
    expect(result.primaryColor).toBe('hsl(185, 85%, 28%)');
    expect(result.secondaryColor).toBe('hsl(185, 75%, 35%)');
  });

  it('uses default theme when company is unknown', () => {
    const result = mergeCompanyTheme('Unknown', { primaryColor: 'hsl(0, 0%, 0%)' });
    expect(result.primaryColor).toBe('hsl(0, 0%, 0%)');
    // secondaryColor should be from default theme
    expect(result.secondaryColor).toBe('hsl(220, 60%, 55%)');
  });
});
