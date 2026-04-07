// Prism Intelligence Branding Colors
export const RS_NAVY = '#1F4ED8';
export const RS_GREEN = '#3B82F6';
export const RS_LIGHT_BG = '#F4F7FF';
export const RS_DARK_TEXT = '#0A0A0A';
export const RS_DIVIDER = '#0F0F0F';
export const RS_WHITE = '#FFFFFF';

// Legacy color exports for compatibility
export const TS_OBSIDIAN_BLACK = RS_NAVY;
export const TS_DEEP_GRAPHITE = '#0B1B3A';
export const TS_TITAN_GOLD = RS_NAVY;
export const TS_EMBER_GLOW = RS_GREEN;
export const TS_WHITE = RS_WHITE;
export const TS_ASH_GREY = RS_DIVIDER;
export const TS_DIVIDER_GREY = RS_DIVIDER;

// Legacy color exports for compatibility
export const EG_PRIMARY_PURPLE = RS_NAVY;
export const EG_ACCENT_VIOLET = RS_GREEN;
export const EG_SECONDARY_SILVER = RS_DIVIDER;
export const EG_BG_OFFWHITE = RS_LIGHT_BG;
export const EG_TEXT_CHARCOAL = RS_DARK_TEXT;

export const SHS_PRIMARY_BLUE = RS_NAVY;
export const SHS_ACCENT_GREEN = RS_GREEN;
export const SHS_ACCENT_GOLD = RS_GREEN;
export const SHS_BG_LIGHT = RS_LIGHT_BG;

// Admin email for role checking
export const ADMIN_EMAIL = 'mattg@linearroofing.com';

// 10 Standard Trade Categories
export const TRADE_CATEGORIES = [
  'Roof', 'Gutters', 'Solar', 'Windows', 'Fence', 
  'Siding', 'Paint', 'Garage Doors', 'Tarping', 'Miscellaneous'
] as const;

// Trade category colors for visual identification (Corporate light theme)
export const TRADE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  'Roof': { bg: 'hsl(25 85% 95%)', text: 'hsl(25 70% 35%)', border: 'hsl(25 60% 75%)' },
  'Gutters': { bg: 'hsl(200 80% 95%)', text: 'hsl(200 70% 30%)', border: 'hsl(200 60% 75%)' },
  'Solar': { bg: 'hsl(45 85% 93%)', text: 'hsl(45 80% 30%)', border: 'hsl(45 70% 70%)' },
  'Windows': { bg: 'hsl(170 70% 94%)', text: 'hsl(170 60% 28%)', border: 'hsl(170 50% 70%)' },
  'Fence': { bg: 'hsl(30 60% 94%)', text: 'hsl(30 50% 35%)', border: 'hsl(30 45% 75%)' },
  'Siding': { bg: 'hsl(280 60% 95%)', text: 'hsl(280 50% 35%)', border: 'hsl(280 45% 78%)' },
  'Paint': { bg: 'hsl(340 70% 95%)', text: 'hsl(340 60% 35%)', border: 'hsl(340 50% 78%)' },
  'Garage Doors': { bg: 'hsl(220 60% 95%)', text: 'hsl(220 55% 35%)', border: 'hsl(220 45% 78%)' },
  'Tarping': { bg: 'hsl(0 70% 95%)', text: 'hsl(0 60% 35%)', border: 'hsl(0 50% 78%)' },
  'Miscellaneous': { bg: 'hsl(0 0% 96%)', text: 'hsl(0 0% 35%)', border: 'hsl(0 0% 82%)' },
};

export type TradeCategory = typeof TRADE_CATEGORIES[number];

// View states
export const VIEWS = {
  LOGIN: 'login',
  DASHBOARD: 'dashboard',
  JOB_EDITOR: 'jobEditor',
  RETAIL_EDITOR: 'retailEditor',
  SUPPLEMENT_SCOPE: 'supplementScope',
  SUPPLEMENT_EDITOR: 'supplementEditor',
  SETTINGS: 'settings',
  PROFILE: 'profile',
  LEARNING: 'learning',
  CLIENTS: 'clients',
  CLIENT_PROFILE: 'clientProfile',
} as const;

export type ViewType = typeof VIEWS[keyof typeof VIEWS];

// Initial structure for the inclusion/exclusion state (Default: All included)
export const initialTradeStatus: Record<TradeCategory, boolean> = TRADE_CATEGORIES.reduce((acc, trade) => {
  acc[trade] = true;
  return acc;
}, {} as Record<TradeCategory, boolean>);

// Helper function for safe number access (STABILITY FIX)
export const safeNum = (value: unknown): number => 
  typeof value === 'number' && !isNaN(value) ? value : 0;

// Types for job data
export interface MaterialItem {
  item: string;
  quantity: number;
  unitCost: number;
  trade: TradeCategory;
  lineNumber?: string;
  opAmount?: number;
  taxAmount?: number;
  excluded?: boolean;
  depreciationAmount?: number;
  isNonRecoverableDepreciation?: boolean;
  structureId?: string;
}

export interface StructuredResult {
  customerName: string;
  address: string;
  rcvTotal: number;
  depreciationTotal: number;
  acvTotal: number;
  deductible: number;
  roofAreaSqFt: number;
  materials: MaterialItem[];
  summary: string;
  totalOP?: number;
  opIncludedInLineItems?: boolean;
  totalTax?: number;
  taxIncludedInLineItems?: boolean;
}

export interface JobData {
  id: string;
  title: string;
  rawInput: string;
  tradeInclusionStatus: Record<TradeCategory, boolean>;
  structuredResult: StructuredResult;
  lastSaved: string;
  userId: string | null;
  savedPdfPath?: string | null;
}

export interface GroupedTrade {
  rcvCost: number;
  depreciationCost: number;
  acvCost: number;
  opCost: number;
  taxCost: number;
  included: boolean;
  items: MaterialItem[];
}

// Default Job Data Structure
export const DEFAULT_JOB_DATA: JobData = {
  id: Date.now().toString(),
  title: `New Estimate - ${new Date().toLocaleDateString()}`,
  rawInput: '',
  tradeInclusionStatus: initialTradeStatus,
  structuredResult: {
    customerName: 'Homeowner Name',
    address: '123 Main St',
    rcvTotal: 0,
    depreciationTotal: 0,
    acvTotal: 0,
    deductible: 0,
    roofAreaSqFt: 0,
    materials: [],
    summary: 'A detailed summary will appear here after parsing the raw data.'
  },
  lastSaved: new Date().toISOString(),
  userId: null,
};