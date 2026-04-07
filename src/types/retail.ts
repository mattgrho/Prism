// Types for Retail Proposal feature
import { TradeCategory } from '@/lib/constants';

export interface EagleViewMeasurements {
  roofSquares: number;
  wasteFactor: number; // percentage from EagleView
  eavesLF: number;
  rakesLF: number;
  ridgesLF: number;
  hipsLF: number;
  predominantPitch: string;
  stories: number;
}

export interface RetailLineItem {
  id: string;
  trade: TradeCategory;
  itemName: string;
  description?: string;
  quantity: number;
  unit: string; // 'sq', 'lf', 'each', 'sq ft'
  unitCost: number; // Internal cost
  unitPrice: number; // Price we charge customer
  totalCost: number; // quantity * unitCost
  totalPrice: number; // quantity * unitPrice
  isLabor: boolean;
  excluded?: boolean;
}

export interface LaborAdjustment {
  id: string;
  companyId: string;
  adjustmentType: 'pitch' | 'stories' | 'base_install' | 'misc_labor';
  threshold: string; // e.g., '7/12', '10/12', '2', '3', 'Shingle', 'Re-deck'
  adderPerUnit: number;
  unit: string;
}

export interface PriceListItem {
  id: string;
  priceListId: string;
  tradeCategory: TradeCategory;
  itemName: string;
  unit: string;
  unitPrice: number;
  isLabor: boolean;
}

export interface PriceList {
  id: string;
  companyId: string;
  name: string;
  isDefault: boolean;
  items: PriceListItem[];
}

export interface RetailProposal {
  id: string;
  userId: string;
  companyId?: string;
  title: string;
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  // EagleView measurements
  roofSquares?: number;
  wasteFactor?: number;
  eavesLF?: number;
  rakesLF?: number;
  ridgesLF?: number;
  hipsLF?: number;
  predominantPitch?: string;
  stories?: number;
  // Line items and status
  lineItems: RetailLineItem[];
  tradeInclusionStatus: Record<TradeCategory, boolean>;
  notes?: string;
  rawEagleviewText?: string;
  savedPdfPath?: string;
  createdAt: string;
  lastSaved: string;
}

// Default materials for pre-populated price list
export const DEFAULT_ROOF_MATERIALS: Omit<PriceListItem, 'id' | 'priceListId'>[] = [
  // Roof - Tear Off
  { tradeCategory: 'Roof', itemName: 'Tear Off - Shingles', unit: 'sq', unitPrice: 75, isLabor: true },
  { tradeCategory: 'Roof', itemName: 'Tear Off - Disposal', unit: 'sq', unitPrice: 35, isLabor: false },
  // Roof - Install
  { tradeCategory: 'Roof', itemName: 'Shingles - Architectural', unit: 'sq', unitPrice: 150, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Shingles - Install Labor', unit: 'sq', unitPrice: 85, isLabor: true },
  { tradeCategory: 'Roof', itemName: 'Synthetic Underlayment', unit: 'sq', unitPrice: 25, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Ice & Water Shield', unit: 'sq', unitPrice: 45, isLabor: false },
  // Drip Edge & Starter
  { tradeCategory: 'Roof', itemName: 'Drip Edge', unit: 'lf', unitPrice: 2.50, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Starter Strip', unit: 'lf', unitPrice: 1.25, isLabor: false },
  // Ridge & Hip
  { tradeCategory: 'Roof', itemName: 'Ridge Cap Shingles', unit: 'lf', unitPrice: 6.50, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Hip Cap', unit: 'lf', unitPrice: 6.50, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Ridge Vent', unit: 'lf', unitPrice: 8.00, isLabor: false },
  // Flashing & Vents
  { tradeCategory: 'Roof', itemName: 'Step Flashing', unit: 'lf', unitPrice: 4.50, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Pipe Boots', unit: 'each', unitPrice: 35, isLabor: false },
  { tradeCategory: 'Roof', itemName: 'Box Vents', unit: 'each', unitPrice: 65, isLabor: false },
  // Gutters
  { tradeCategory: 'Gutters', itemName: '5" Seamless Gutters', unit: 'lf', unitPrice: 12, isLabor: false },
  { tradeCategory: 'Gutters', itemName: '6" Seamless Gutters', unit: 'lf', unitPrice: 15, isLabor: false },
  { tradeCategory: 'Gutters', itemName: 'Downspouts 2x3', unit: 'lf', unitPrice: 8, isLabor: false },
  { tradeCategory: 'Gutters', itemName: 'Gutter Guards', unit: 'lf', unitPrice: 6, isLabor: false },
  { tradeCategory: 'Gutters', itemName: 'Gutter Install Labor', unit: 'lf', unitPrice: 4, isLabor: true },
  // Siding
  { tradeCategory: 'Siding', itemName: 'Vinyl Siding', unit: 'sq', unitPrice: 175, isLabor: false },
  { tradeCategory: 'Siding', itemName: 'Siding Install Labor', unit: 'sq', unitPrice: 125, isLabor: true },
  { tradeCategory: 'Siding', itemName: 'House Wrap', unit: 'sq', unitPrice: 20, isLabor: false },
  // Windows
  { tradeCategory: 'Windows', itemName: 'Vinyl Window - Standard', unit: 'each', unitPrice: 350, isLabor: false },
  { tradeCategory: 'Windows', itemName: 'Window Install Labor', unit: 'each', unitPrice: 150, isLabor: true },
  // Paint
  { tradeCategory: 'Paint', itemName: 'Exterior Paint - Body', unit: 'sq ft', unitPrice: 2.50, isLabor: false },
  { tradeCategory: 'Paint', itemName: 'Exterior Paint - Trim', unit: 'lf', unitPrice: 3.00, isLabor: false },
  { tradeCategory: 'Paint', itemName: 'Paint Labor', unit: 'sq ft', unitPrice: 1.50, isLabor: true },
  // Garage Doors
  { tradeCategory: 'Garage Doors', itemName: 'Single Garage Door', unit: 'each', unitPrice: 850, isLabor: false },
  { tradeCategory: 'Garage Doors', itemName: 'Double Garage Door', unit: 'each', unitPrice: 1400, isLabor: false },
  { tradeCategory: 'Garage Doors', itemName: 'Garage Door Install', unit: 'each', unitPrice: 350, isLabor: true },
  // Fence
  { tradeCategory: 'Fence', itemName: 'Wood Fence Panel 6ft', unit: 'lf', unitPrice: 35, isLabor: false },
  { tradeCategory: 'Fence', itemName: 'Fence Post', unit: 'each', unitPrice: 45, isLabor: false },
  { tradeCategory: 'Fence', itemName: 'Fence Install Labor', unit: 'lf', unitPrice: 12, isLabor: true },
  // Miscellaneous
  { tradeCategory: 'Miscellaneous', itemName: 'Permit Fee', unit: 'each', unitPrice: 250, isLabor: false },
  { tradeCategory: 'Miscellaneous', itemName: 'Dumpster Rental', unit: 'each', unitPrice: 450, isLabor: false },
];

// Default company price list templates (shingle lines)
export const DEFAULT_PRICE_LIST_TEMPLATES = [
  'CertainTeed Landmark AR',
  'IKO Dynasty IR',
  'Malarkey Vista IR4',
  'Owens Corning Duration AR',
  'IKO Nordic IR4',
  'CertainTeed ClimateFlex IR4',
  'CertainTeed Presidential IR4',
  'CertainTeed Belmont IR4',
  'IKO Royal Estate IR3',
  'Standing Seam Metal',
  'Stone Coated Steel - Teflute',
  'Stone Coated Steel - Roser',
];

// Default labor adjustments
export const DEFAULT_LABOR_ADJUSTMENTS: Omit<LaborAdjustment, 'id' | 'companyId'>[] = [
  // Base install prices (per square)
  { adjustmentType: 'base_install', threshold: 'Shingle', adderPerUnit: 80, unit: 'sq' },
  { adjustmentType: 'base_install', threshold: 'Metal', adderPerUnit: 150, unit: 'sq' },
  { adjustmentType: 'base_install', threshold: 'Tile', adderPerUnit: 225, unit: 'sq' },
  // Pitch adders (per square)
  { adjustmentType: 'pitch', threshold: '7/12', adderPerUnit: 5, unit: 'sq' },
  { adjustmentType: 'pitch', threshold: '8/12', adderPerUnit: 10, unit: 'sq' },
  { adjustmentType: 'pitch', threshold: '9/12', adderPerUnit: 15, unit: 'sq' },
  { adjustmentType: 'pitch', threshold: '10/12', adderPerUnit: 25, unit: 'sq' },
  { adjustmentType: 'pitch', threshold: '11/12', adderPerUnit: 35, unit: 'sq' },
  { adjustmentType: 'pitch', threshold: '12/12+', adderPerUnit: 50, unit: 'sq' },
  // Story adders (per square)
  { adjustmentType: 'stories', threshold: '2', adderPerUnit: 10, unit: 'sq' },
  { adjustmentType: 'stories', threshold: '3', adderPerUnit: 25, unit: 'sq' },
];
