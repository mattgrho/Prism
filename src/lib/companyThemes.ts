// Company-specific PDF theme definitions based on logo colors
// Each company has primary, secondary, and accent colors extracted from their branding

// CSS custom property values (HSL format for consistency with design system)
// These are exported for use in PDF HTML generation
export const CSS_VARS = {
  // Core Arcane colors
  rhinoNavy: 'hsl(213, 75%, 19%)',
  rhinoNavyLight: 'hsl(213, 65%, 30%)',
  rhinoGreen: 'hsl(105, 48%, 43%)',
  
  // Semantic colors
  foreground: 'hsl(220, 9%, 20%)',
  background: 'hsl(0, 0%, 100%)',
  muted: 'hsl(220, 14%, 96%)',
  mutedForeground: 'hsl(220, 9%, 46%)',
  border: 'hsl(220, 13%, 91%)',
  borderLight: 'hsl(220, 13%, 95%)',
  destructive: 'hsl(0, 84%, 60%)',
  success: 'hsl(142, 76%, 36%)',
  white: 'hsl(0, 0%, 100%)',
  
  // Text shades
  textPrimary: 'hsl(220, 15%, 15%)',
  textSecondary: 'hsl(220, 9%, 40%)',
  textMuted: 'hsl(220, 9%, 55%)',
};

export interface CompanyPdfTheme {
  primaryColor: string;      // Main brand color (headers, accents)
  primaryColorRGB: string;   // RGB version for gradients
  secondaryColor: string;    // Secondary color (backgrounds, highlights)
  accentColor: string;       // Accent for emphasis
  textColor: string;         // Primary text color
  lightBg: string;           // Light background for sections
  lightBgAlt: string;        // Alternative light background
  darkBg: string;            // Dark background for cards
  borderColor: string;       // Border color
  gradientStart: string;     // Gradient start color
  gradientEnd: string;       // Gradient end color
}

// Company themes based on their logo colors
const COMPANY_THEMES: Record<string, CompanyPdfTheme> = {
  // Linear Roofing - Refined Teal/Cyan theme from logo
  'Linear Roofing and General Contractors LLC': {
    primaryColor: 'hsl(185, 85%, 28%)',
    primaryColorRGB: '18, 114, 125',
    secondaryColor: 'hsl(185, 75%, 35%)',
    accentColor: 'hsl(185, 90%, 22%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(185, 30%, 96%)',
    lightBgAlt: 'hsl(185, 25%, 93%)',
    darkBg: 'hsl(185, 85%, 22%)',
    borderColor: 'hsl(185, 60%, 75%)',
    gradientStart: 'hsl(185, 85%, 28%)',
    gradientEnd: 'hsl(185, 75%, 35%)',
  },
  
  // Stronghouse Solutions - Deep Navy and Gold theme
  'Stronghouse Solutions': {
    primaryColor: 'hsl(213, 55%, 22%)',
    primaryColorRGB: '25, 50, 86',
    secondaryColor: 'hsl(213, 50%, 32%)',
    accentColor: 'hsl(42, 70%, 55%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(213, 20%, 96%)',
    lightBgAlt: 'hsl(213, 18%, 93%)',
    darkBg: 'hsl(213, 55%, 18%)',
    borderColor: 'hsl(213, 40%, 75%)',
    gradientStart: 'hsl(213, 55%, 22%)',
    gradientEnd: 'hsl(213, 50%, 32%)',
  },
  
  // Prism Intelligence - Corporate Navy and Blue theme
  'Prism Intelligence': {
    primaryColor: CSS_VARS.rhinoNavy,
    primaryColorRGB: '12, 45, 87',
    secondaryColor: CSS_VARS.rhinoNavyLight,
    accentColor: CSS_VARS.rhinoGreen,
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(213, 18%, 96%)',
    lightBgAlt: 'hsl(213, 15%, 93%)',
    darkBg: 'hsl(213, 75%, 15%)',
    borderColor: 'hsl(213, 40%, 75%)',
    gradientStart: CSS_VARS.rhinoNavy,
    gradientEnd: CSS_VARS.rhinoNavyLight,
  },

  // Summit Roofing - Mountain Blue theme
  'Summit Roofing': {
    primaryColor: 'hsl(210, 70%, 35%)',
    primaryColorRGB: '27, 75, 152',
    secondaryColor: 'hsl(210, 65%, 45%)',
    accentColor: 'hsl(35, 85%, 55%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(210, 25%, 96%)',
    lightBgAlt: 'hsl(210, 22%, 93%)',
    darkBg: 'hsl(210, 70%, 25%)',
    borderColor: 'hsl(210, 45%, 75%)',
    gradientStart: 'hsl(210, 70%, 35%)',
    gradientEnd: 'hsl(210, 65%, 45%)',
  },

  // Red Oak Construction - Earthy Red/Brown theme
  'Red Oak Construction': {
    primaryColor: 'hsl(15, 65%, 38%)',
    primaryColorRGB: '160, 70, 34',
    secondaryColor: 'hsl(15, 55%, 48%)',
    accentColor: 'hsl(35, 70%, 45%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(25, 30%, 96%)',
    lightBgAlt: 'hsl(25, 25%, 93%)',
    darkBg: 'hsl(15, 65%, 28%)',
    borderColor: 'hsl(15, 40%, 75%)',
    gradientStart: 'hsl(15, 65%, 38%)',
    gradientEnd: 'hsl(15, 55%, 48%)',
  },

  // Elite Exteriors - Premium Charcoal/Silver theme
  'Elite Exteriors': {
    primaryColor: 'hsl(220, 15%, 25%)',
    primaryColorRGB: '54, 57, 64',
    secondaryColor: 'hsl(220, 12%, 35%)',
    accentColor: 'hsl(45, 60%, 55%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(220, 10%, 96%)',
    lightBgAlt: 'hsl(220, 8%, 93%)',
    darkBg: 'hsl(220, 15%, 18%)',
    borderColor: 'hsl(220, 12%, 75%)',
    gradientStart: 'hsl(220, 15%, 25%)',
    gradientEnd: 'hsl(220, 12%, 35%)',
  },

  // Evergreen Roofing - Forest Green theme
  'Evergreen Roofing': {
    primaryColor: 'hsl(145, 55%, 30%)',
    primaryColorRGB: '34, 119, 68',
    secondaryColor: 'hsl(145, 50%, 38%)',
    accentColor: 'hsl(85, 45%, 50%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(145, 25%, 96%)',
    lightBgAlt: 'hsl(145, 22%, 93%)',
    darkBg: 'hsl(145, 55%, 22%)',
    borderColor: 'hsl(145, 40%, 75%)',
    gradientStart: 'hsl(145, 55%, 30%)',
    gradientEnd: 'hsl(145, 50%, 38%)',
  },

  // Ironclad Roofing - Industrial Slate/Orange theme
  'Ironclad Roofing': {
    primaryColor: 'hsl(200, 18%, 32%)',
    primaryColorRGB: '67, 83, 94',
    secondaryColor: 'hsl(200, 15%, 42%)',
    accentColor: 'hsl(25, 95%, 50%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(200, 12%, 96%)',
    lightBgAlt: 'hsl(200, 10%, 93%)',
    darkBg: 'hsl(200, 18%, 24%)',
    borderColor: 'hsl(200, 15%, 75%)',
    gradientStart: 'hsl(200, 18%, 32%)',
    gradientEnd: 'hsl(200, 15%, 42%)',
  },

  // Apex Home Solutions - Royal Purple theme
  'Apex Home Solutions': {
    primaryColor: 'hsl(270, 50%, 35%)',
    primaryColorRGB: '89, 45, 134',
    secondaryColor: 'hsl(270, 45%, 45%)',
    accentColor: 'hsl(45, 80%, 55%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(270, 25%, 96%)',
    lightBgAlt: 'hsl(270, 22%, 93%)',
    darkBg: 'hsl(270, 50%, 25%)',
    borderColor: 'hsl(270, 35%, 75%)',
    gradientStart: 'hsl(270, 50%, 35%)',
    gradientEnd: 'hsl(270, 45%, 45%)',
  },

  // Guardian Roofing - Steel Blue/Red theme
  'Guardian Roofing': {
    primaryColor: 'hsl(205, 55%, 32%)',
    primaryColorRGB: '37, 82, 126',
    secondaryColor: 'hsl(205, 50%, 42%)',
    accentColor: 'hsl(0, 70%, 50%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(205, 25%, 96%)',
    lightBgAlt: 'hsl(205, 22%, 93%)',
    darkBg: 'hsl(205, 55%, 24%)',
    borderColor: 'hsl(205, 40%, 75%)',
    gradientStart: 'hsl(205, 55%, 32%)',
    gradientEnd: 'hsl(205, 50%, 42%)',
  },

  // Copper Top Roofing - Warm Copper/Bronze theme
  'Copper Top Roofing': {
    primaryColor: 'hsl(25, 75%, 40%)',
    primaryColorRGB: '178, 102, 26',
    secondaryColor: 'hsl(25, 65%, 50%)',
    accentColor: 'hsl(40, 80%, 55%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(30, 30%, 96%)',
    lightBgAlt: 'hsl(30, 25%, 93%)',
    darkBg: 'hsl(25, 75%, 30%)',
    borderColor: 'hsl(25, 50%, 75%)',
    gradientStart: 'hsl(25, 75%, 40%)',
    gradientEnd: 'hsl(25, 65%, 50%)',
  },

  // A&F Elite Homes - Premium Black and Gold theme
  'A&F Elite Homes': {
    primaryColor: 'hsl(45, 90%, 42%)',
    primaryColorRGB: '204, 163, 11',
    secondaryColor: 'hsl(45, 85%, 50%)',
    accentColor: 'hsl(0, 0%, 15%)',
    textColor: CSS_VARS.textPrimary,
    lightBg: 'hsl(45, 30%, 96%)',
    lightBgAlt: 'hsl(45, 25%, 93%)',
    darkBg: 'hsl(0, 0%, 12%)',
    borderColor: 'hsl(45, 60%, 70%)',
    gradientStart: 'hsl(0, 0%, 15%)',
    gradientEnd: 'hsl(45, 90%, 42%)',
  },
};


// Default theme for unknown companies
const DEFAULT_THEME: CompanyPdfTheme = {
  primaryColor: 'hsl(220, 65%, 45%)',
  primaryColorRGB: '51, 92, 173',
  secondaryColor: 'hsl(220, 60%, 55%)',
  accentColor: 'hsl(220, 70%, 35%)',
  textColor: CSS_VARS.textPrimary,
  lightBg: 'hsl(220, 20%, 97%)',
  lightBgAlt: 'hsl(220, 18%, 94%)',
  darkBg: 'hsl(220, 65%, 20%)',
  borderColor: 'hsl(220, 35%, 80%)',
  gradientStart: 'hsl(220, 65%, 45%)',
  gradientEnd: 'hsl(220, 60%, 55%)',
};

/**
 * Get the PDF theme for a company based on its name
 */
export function getCompanyTheme(companyName: string | undefined | null): CompanyPdfTheme {
  if (!companyName) return DEFAULT_THEME;
  
  // Check for exact match first
  if (COMPANY_THEMES[companyName]) {
    return COMPANY_THEMES[companyName];
  }
  
  // Check for partial matches
  const lowerName = companyName.toLowerCase();
  if (lowerName.includes('linear')) {
    return COMPANY_THEMES['Linear Roofing and General Contractors LLC'];
  }
  if (lowerName.includes('arcane') || lowerName.includes('prism intelligence')) {
    return COMPANY_THEMES['Prism Intelligence'] || DEFAULT_THEME;
  }
  if (lowerName.includes('stronghouse')) {
    return COMPANY_THEMES['Stronghouse Solutions'] || DEFAULT_THEME;
  }
  if (lowerName.includes('a&f') || lowerName.includes('a & f') || lowerName.includes('elite homes')) {
    return COMPANY_THEMES['A&F Elite Homes'];
  }
  if (lowerName.includes('summit')) {
    return COMPANY_THEMES['Summit Roofing'];
  }
  if (lowerName.includes('red oak')) {
    return COMPANY_THEMES['Red Oak Construction'];
  }
  if (lowerName.includes('elite exteriors')) {
    return COMPANY_THEMES['Elite Exteriors'];
  }
  if (lowerName.includes('evergreen')) {
    return COMPANY_THEMES['Evergreen Roofing'];
  }
  if (lowerName.includes('ironclad')) {
    return COMPANY_THEMES['Ironclad Roofing'];
  }
  if (lowerName.includes('apex')) {
    return COMPANY_THEMES['Apex Home Solutions'];
  }
  if (lowerName.includes('guardian')) {
    return COMPANY_THEMES['Guardian Roofing'];
  }
  if (lowerName.includes('copper top')) {
    return COMPANY_THEMES['Copper Top Roofing'];
  }
  
  return DEFAULT_THEME;
}

/**
 * Check if the company is Prism Intelligence (to determine whether to show Prism footer branding)
 */
export function isArcaneCompany(companyName: string | undefined | null): boolean {
  if (!companyName) return false;
  const lowerName = companyName.toLowerCase();
  return lowerName.includes('arcane') || lowerName.includes('prism intelligence');
}

// Get suggested company names for display in selectors
export function getCompanyThemeNames(): string[] {
  return [
    'Linear Roofing and General Contractors LLC',
    'Stronghouse Solutions',
    'Prism Intelligence',
    'Summit Roofing',
    'Red Oak Construction',
    'Elite Exteriors',
    'Evergreen Roofing',
    'Ironclad Roofing',
    'Apex Home Solutions',
    'Guardian Roofing',
    'Copper Top Roofing',
    'A&F Elite Homes',
  ];
}

/**
 * Merge custom theme overrides with the base theme
 */
export function mergeCompanyTheme(
  companyName: string | undefined | null,
  customTheme: Partial<CompanyPdfTheme> | null | undefined
): CompanyPdfTheme {
  const baseTheme = getCompanyTheme(companyName);
  
  if (!customTheme || Object.keys(customTheme).length === 0) {
    return baseTheme;
  }
  
  return {
    ...baseTheme,
    ...Object.fromEntries(
      Object.entries(customTheme).filter(([_, v]) => v !== undefined && v !== null && v !== '')
    ),
  } as CompanyPdfTheme;
}

/**
 * Get the platform logo URL for footer branding (deprecated - no longer used)
 */
export function getArcaneLogoUrl(): string {
  return '';
}
