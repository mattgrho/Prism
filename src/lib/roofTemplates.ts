// Roof estimate templates that auto-calculate quantities from EagleView measurements
import { EagleViewMeasurements, RetailLineItem } from '@/types/retail';
import { TradeCategory } from '@/lib/constants';

export interface RoofTemplateItem {
  itemName: string;
  trade: TradeCategory;
  unit: string;
  isLabor: boolean;
  /** Function that computes quantity from measurements */
  getQuantity: (m: EagleViewMeasurements) => number;
  /** Description shown in template picker */
  description?: string;
}

export interface RoofTemplate {
  id: string;
  name: string;
  description: string;
  items: RoofTemplateItem[];
}

// Helper: shingle squares with waste
const shingleSqWithWaste = (m: EagleViewMeasurements) =>
  Math.ceil(m.roofSquares * (1 + (m.wasteFactor || 10) / 100) * 10) / 10;

// Helper: drip edge total (eaves + rakes)
const dripEdgeTotal = (m: EagleViewMeasurements) => m.eavesLF + m.rakesLF;

// Helper: ridge + hip cap
const ridgeHipTotal = (m: EagleViewMeasurements) => m.ridgesLF + m.hipsLF;

export const ROOF_TEMPLATES: RoofTemplate[] = [
  {
    id: 'arch-shingle-standard',
    name: 'Architectural Shingle — Standard',
    description: 'Complete tear-off & re-roof with architectural shingles, underlayment, drip edge, starter, ridge cap, and ice & water shield at eaves.',
    items: [
      // Tear-off
      {
        itemName: 'Tear Off - Shingles',
        trade: 'Roof',
        unit: 'sq',
        isLabor: true,
        getQuantity: (m) => m.roofSquares,
        description: 'Roof squares (no waste)',
      },
      {
        itemName: 'Tear Off - Disposal',
        trade: 'Roof',
        unit: 'sq',
        isLabor: false,
        getQuantity: (m) => m.roofSquares,
        description: 'Roof squares (no waste)',
      },
      // Shingles with waste
      {
        itemName: 'Shingles - Architectural',
        trade: 'Roof',
        unit: 'sq',
        isLabor: false,
        getQuantity: shingleSqWithWaste,
        description: 'Roof squares + waste factor',
      },
      {
        itemName: 'Shingles - Install Labor',
        trade: 'Roof',
        unit: 'sq',
        isLabor: true,
        getQuantity: shingleSqWithWaste,
        description: 'Roof squares + waste factor',
      },
      // Underlayment — covers same area as shingles
      {
        itemName: 'Synthetic Underlayment',
        trade: 'Roof',
        unit: 'sq',
        isLabor: false,
        getQuantity: shingleSqWithWaste,
        description: 'Roof squares + waste factor',
      },
      // Ice & Water Shield at eaves (typically 2 rows = ~6 ft up, roughly eaves LF * 6 / 100 to get squares)
      {
        itemName: 'Ice & Water Shield',
        trade: 'Roof',
        unit: 'sq',
        isLabor: false,
        getQuantity: (m) => Math.ceil((m.eavesLF * 6) / 100 * 10) / 10,
        description: 'Eaves LF × 6 ft coverage → squares',
      },
      // Drip Edge
      {
        itemName: 'Drip Edge',
        trade: 'Roof',
        unit: 'lf',
        isLabor: false,
        getQuantity: dripEdgeTotal,
        description: 'Eaves + Rakes LF',
      },
      // Starter Strip
      {
        itemName: 'Starter Strip',
        trade: 'Roof',
        unit: 'lf',
        isLabor: false,
        getQuantity: (m) => m.eavesLF + m.rakesLF,
        description: 'Eaves + Rakes LF',
      },
      // Ridge Cap
      {
        itemName: 'Ridge Cap Shingles',
        trade: 'Roof',
        unit: 'lf',
        isLabor: false,
        getQuantity: (m) => m.ridgesLF,
        description: 'Ridges LF',
      },
      // Hip Cap
      {
        itemName: 'Hip Cap',
        trade: 'Roof',
        unit: 'lf',
        isLabor: false,
        getQuantity: (m) => m.hipsLF,
        description: 'Hips LF',
      },
      // Ridge Vent
      {
        itemName: 'Ridge Vent',
        trade: 'Roof',
        unit: 'lf',
        isLabor: false,
        getQuantity: (m) => m.ridgesLF,
        description: 'Ridges LF',
      },
    ],
  },
  {
    id: 'arch-shingle-with-gutters',
    name: 'Architectural Shingle — With Gutters',
    description: 'Full architectural shingle re-roof plus 5" seamless gutter replacement with downspouts.',
    items: [
      { itemName: 'Tear Off - Shingles', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: (m) => m.roofSquares },
      { itemName: 'Tear Off - Disposal', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => m.roofSquares },
      { itemName: 'Shingles - Architectural', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste },
      { itemName: 'Shingles - Install Labor', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: shingleSqWithWaste },
      { itemName: 'Synthetic Underlayment', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste },
      { itemName: 'Ice & Water Shield', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => Math.ceil((m.eavesLF * 6) / 100 * 10) / 10 },
      { itemName: 'Drip Edge', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: dripEdgeTotal },
      { itemName: 'Starter Strip', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.eavesLF + m.rakesLF },
      { itemName: 'Ridge Cap Shingles', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF },
      { itemName: 'Hip Cap', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.hipsLF },
      { itemName: 'Ridge Vent', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF },
      { itemName: '5" Seamless Gutters', trade: 'Gutters', unit: 'lf', isLabor: false, getQuantity: (m) => m.eavesLF, description: 'Eaves LF' },
      { itemName: 'Gutter Install Labor', trade: 'Gutters', unit: 'lf', isLabor: true, getQuantity: (m) => m.eavesLF, description: 'Eaves LF' },
      { itemName: 'Downspouts 2x3', trade: 'Gutters', unit: 'lf', isLabor: false, getQuantity: (m) => Math.ceil(m.eavesLF / 40) * 10, description: 'Estimated from eaves LF' },
    ],
  },
  {
    id: 'standing-seam-metal',
    name: 'Standing Seam Metal Roof',
    description: 'Complete tear-off & re-roof with standing seam metal panels, underlayment, drip edge, ridge cap, and ice & water shield.',
    items: [
      { itemName: 'Tear Off - Existing Roof', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: (m) => m.roofSquares, description: 'Roof squares (no waste)' },
      { itemName: 'Tear Off - Disposal', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => m.roofSquares, description: 'Roof squares (no waste)' },
      { itemName: 'Standing Seam Metal Panels', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'Metal Roof - Install Labor', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'High-Temp Synthetic Underlayment', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'Ice & Water Shield', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => Math.ceil((m.eavesLF * 6) / 100 * 10) / 10, description: 'Eaves LF × 6 ft coverage → squares' },
      { itemName: 'Metal Drip Edge', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: dripEdgeTotal, description: 'Eaves + Rakes LF' },
      { itemName: 'Metal Ridge Cap', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF, description: 'Ridges LF' },
      { itemName: 'Metal Hip Cap', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.hipsLF, description: 'Hips LF' },
      { itemName: 'Metal Eave Trim', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.eavesLF, description: 'Eaves LF' },
      { itemName: 'Metal Rake Trim', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.rakesLF, description: 'Rakes LF' },
      { itemName: 'Metal Panel Clips & Fasteners', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'Ridge Vent', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF, description: 'Ridges LF' },
    ],
  },
  {
    id: 'stone-coated-steel',
    name: 'Stone Coated Steel Roof',
    description: 'Complete tear-off & re-roof with stone coated steel tiles, battens, underlayment, and trim accessories.',
    items: [
      { itemName: 'Tear Off - Existing Roof', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: (m) => m.roofSquares, description: 'Roof squares (no waste)' },
      { itemName: 'Tear Off - Disposal', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => m.roofSquares, description: 'Roof squares (no waste)' },
      { itemName: 'Stone Coated Steel Tiles', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'Stone Coated Steel - Install Labor', trade: 'Roof', unit: 'sq', isLabor: true, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'High-Temp Synthetic Underlayment', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: shingleSqWithWaste, description: 'Roof squares + waste factor' },
      { itemName: 'Ice & Water Shield', trade: 'Roof', unit: 'sq', isLabor: false, getQuantity: (m) => Math.ceil((m.eavesLF * 6) / 100 * 10) / 10, description: 'Eaves LF × 6 ft coverage → squares' },
      // Battens: ~16 LF per square (horizontal battens spaced ~22" apart)
      { itemName: 'Wood Battens (1x2)', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => Math.ceil(shingleSqWithWaste(m) * 16), description: '~16 LF per square' },
      { itemName: 'Batten Install Labor', trade: 'Roof', unit: 'lf', isLabor: true, getQuantity: (m) => Math.ceil(shingleSqWithWaste(m) * 16), description: '~16 LF per square' },
      { itemName: 'Metal Drip Edge', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: dripEdgeTotal, description: 'Eaves + Rakes LF' },
      { itemName: 'Stone Coated Ridge Cap', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF, description: 'Ridges LF' },
      { itemName: 'Stone Coated Hip Cap', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.hipsLF, description: 'Hips LF' },
      { itemName: 'Metal Eave Trim', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.eavesLF, description: 'Eaves LF' },
      { itemName: 'Metal Rake Trim', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.rakesLF, description: 'Rakes LF' },
      { itemName: 'Ridge Vent', trade: 'Roof', unit: 'lf', isLabor: false, getQuantity: (m) => m.ridgesLF, description: 'Ridges LF' },
    ],
  },
];
/**
 * Apply a roof template using EagleView measurements and the user's price list.
 * Matches template item names to price list items to pull correct unit costs/prices.
 */
export function applyRoofTemplate(
  template: RoofTemplate,
  measurements: EagleViewMeasurements,
  priceListItems: Array<{ itemName: string; unitPrice: number; isLabor: boolean; unit: string; tradeCategory: string }>,
): RetailLineItem[] {
  return template.items
    .map((templateItem) => {
      const quantity = templateItem.getQuantity(measurements);
      // Skip items with 0 quantity
      if (quantity <= 0) return null;

      // Try to match price list item by name (case-insensitive)
      const priceMatch = priceListItems.find(
        (p) => p.itemName.toLowerCase() === templateItem.itemName.toLowerCase()
      );

      const unitPrice = priceMatch?.unitPrice ?? 0;
      const unitCost = unitPrice; // Cost defaults to price list price

      return {
        id: crypto.randomUUID(),
        trade: templateItem.trade,
        itemName: templateItem.itemName,
        quantity: Math.round(quantity * 10) / 10,
        unit: templateItem.unit,
        unitCost,
        unitPrice,
        totalCost: Math.round(quantity * unitCost * 100) / 100,
        totalPrice: Math.round(quantity * unitPrice * 100) / 100,
        isLabor: templateItem.isLabor,
      } as RetailLineItem;
    })
    .filter(Boolean) as RetailLineItem[];
}

/**
 * Resolve a custom template's quantity source string to an actual quantity.
 */
export function resolveQuantitySource(
  source: string,
  m: EagleViewMeasurements,
  fixedQty?: number
): number {
  switch (source) {
    case 'roof_squares':
      return m.roofSquares;
    case 'roof_squares_waste':
      return Math.ceil(m.roofSquares * (1 + (m.wasteFactor || 10) / 100) * 10) / 10;
    case 'eaves_lf':
      return m.eavesLF;
    case 'rakes_lf':
      return m.rakesLF;
    case 'eaves_rakes_lf':
      return m.eavesLF + m.rakesLF;
    case 'ridges_lf':
      return m.ridgesLF;
    case 'hips_lf':
      return m.hipsLF;
    case 'ridges_hips_lf':
      return m.ridgesLF + m.hipsLF;
    case 'ice_water_sq':
      return Math.ceil((m.eavesLF * 6) / 100 * 10) / 10;
    case 'downspout_estimate':
      return Math.ceil(m.eavesLF / 40) * 10;
    case 'battens_lf': {
      const sqWaste = Math.ceil(m.roofSquares * (1 + (m.wasteFactor || 10) / 100) * 10) / 10;
      return Math.ceil(sqWaste * 16);
    }
    case 'fixed':
      return fixedQty ?? 1;
    default:
      return fixedQty ?? 0;
  }
}

/**
 * Apply a custom (DB-stored) roof template using EagleView measurements.
 */
export function applyCustomRoofTemplate(
  customTemplate: { name: string; items: Array<{ itemName: string; trade: string; unit: string; isLabor: boolean; quantitySource: string; fixedQuantity?: number }> },
  measurements: EagleViewMeasurements,
  priceListItems: Array<{ itemName: string; unitPrice: number; isLabor: boolean; unit: string; tradeCategory: string }>,
): RetailLineItem[] {
  return customTemplate.items
    .map((item) => {
      const quantity = resolveQuantitySource(item.quantitySource, measurements, item.fixedQuantity);
      if (quantity <= 0) return null;

      const priceMatch = priceListItems.find(
        (p) => p.itemName.toLowerCase() === item.itemName.toLowerCase()
      );

      const unitPrice = priceMatch?.unitPrice ?? 0;

      return {
        id: crypto.randomUUID(),
        trade: item.trade,
        itemName: item.itemName,
        quantity: Math.round(quantity * 10) / 10,
        unit: item.unit,
        unitCost: unitPrice,
        unitPrice,
        totalCost: Math.round(quantity * unitPrice * 100) / 100,
        totalPrice: Math.round(quantity * unitPrice * 100) / 100,
        isLabor: item.isLabor,
      } as RetailLineItem;
    })
    .filter(Boolean) as RetailLineItem[];
}
