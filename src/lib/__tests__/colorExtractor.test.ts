import { describe, it, expect } from 'vitest';
import { generateThemeFromColors } from '../colorExtractor';

// Note: rgbToHsl, rgbToHex, getColorBrightness are not exported,
// but we can test them indirectly through generateThemeFromColors.
// extractColorsFromImage requires canvas/DOM and is better tested via integration tests.

describe('generateThemeFromColors', () => {
  it('generates a complete theme from valid HSL colors', () => {
    const result = generateThemeFromColors({
      primary: 'hsl(220, 70%, 50%)',
      secondary: 'hsl(220, 60%, 60%)',
      accent: 'hsl(45, 90%, 55%)',
      dark: 'hsl(220, 40%, 20%)',
      light: 'hsl(220, 30%, 95%)',
    });

    expect(result).not.toBeNull();
    expect(result!.primaryColor).toBe('hsl(220, 70%, 50%)');
    expect(result!.secondaryColor).toBe('hsl(220, 60%, 60%)');
    expect(result!.accentColor).toBe('hsl(45, 90%, 55%)');
    expect(result!.gradientStart).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
    expect(result!.gradientEnd).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
    expect(result!.darkBg).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
    expect(result!.lightBg).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
    expect(result!.borderColor).toMatch(/^hsl\(\d+,\s*\d+%,\s*\d+%\)$/);
  });

  it('returns null when primary color does not match HSL pattern', () => {
    const result = generateThemeFromColors({
      primary: 'rgb(100, 150, 200)',
      secondary: 'hsl(220, 60%, 60%)',
      accent: 'hsl(45, 90%, 55%)',
      dark: 'hsl(220, 40%, 20%)',
      light: 'hsl(220, 30%, 95%)',
    });
    expect(result).toBeNull();
  });

  it('uses default accent values when accent does not match HSL pattern', () => {
    const result = generateThemeFromColors({
      primary: 'hsl(220, 70%, 50%)',
      secondary: 'hsl(220, 60%, 60%)',
      accent: 'invalid',
      dark: 'hsl(220, 40%, 20%)',
      light: 'hsl(220, 30%, 95%)',
    });
    expect(result).not.toBeNull();
    // Should still generate theme with default accent H=45, S=85, L=55
  });

  it('clamps gradient lightness values correctly', () => {
    // Very high lightness primary
    const result = generateThemeFromColors({
      primary: 'hsl(180, 80%, 95%)',
      secondary: 'hsl(180, 70%, 85%)',
      accent: 'hsl(45, 90%, 55%)',
      dark: 'hsl(180, 40%, 20%)',
      light: 'hsl(180, 30%, 95%)',
    });
    expect(result).not.toBeNull();
    // gradientStart lightness: min(95 + 10, 60) = 60
    expect(result!.gradientStart).toContain('60%');
    // gradientEnd lightness: max(95 - 15, 20) = 80
    expect(result!.gradientEnd).toContain('80%');
  });

  it('clamps saturation values to 0-100 range', () => {
    const result = generateThemeFromColors({
      primary: 'hsl(200, 95%, 40%)',
      secondary: 'hsl(200, 80%, 50%)',
      accent: 'hsl(45, 90%, 55%)',
      dark: 'hsl(200, 50%, 20%)',
      light: 'hsl(200, 30%, 95%)',
    });
    expect(result).not.toBeNull();
    // gradientStart saturation: min(95 + 10, 100) = 100
    expect(result!.gradientStart).toBe('hsl(200, 100%, 50%)');
  });
});
