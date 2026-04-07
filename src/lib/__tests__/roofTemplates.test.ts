import { describe, it, expect, vi } from 'vitest';
import {
  resolveQuantitySource,
  applyRoofTemplate,
  applyCustomRoofTemplate,
  ROOF_TEMPLATES,
} from '../roofTemplates';
import type { EagleViewMeasurements } from '@/types/retail';

// Mock crypto.randomUUID for deterministic tests
vi.stubGlobal('crypto', { randomUUID: () => 'test-uuid' });

const baseMeasurements: EagleViewMeasurements = {
  roofSquares: 25,
  wasteFactor: 10,
  eavesLF: 200,
  rakesLF: 100,
  ridgesLF: 80,
  hipsLF: 40,
  predominantPitch: '6/12',
  stories: 1,
};

describe('resolveQuantitySource', () => {
  it('returns roofSquares for "roof_squares"', () => {
    expect(resolveQuantitySource('roof_squares', baseMeasurements)).toBe(25);
  });

  it('returns roof squares with waste factor for "roof_squares_waste"', () => {
    // 25 * 1.10 = 27.5000...04 (floating point), ceil(* 10) / 10 = 27.6
    expect(resolveQuantitySource('roof_squares_waste', baseMeasurements)).toBe(27.6);
  });

  it('defaults waste factor to 10 when not provided', () => {
    const m = { ...baseMeasurements, wasteFactor: 0 };
    // wasteFactor || 10 → 10, so same as above: 27.6
    expect(resolveQuantitySource('roof_squares_waste', m)).toBe(27.6);
  });

  it('uses custom waste factor', () => {
    const m = { ...baseMeasurements, wasteFactor: 15 };
    // 25 * 1.15 = 28.75 → ceil(28.75 * 10) / 10 = 28.8
    expect(resolveQuantitySource('roof_squares_waste', m)).toBe(28.8);
  });

  it('returns eavesLF for "eaves_lf"', () => {
    expect(resolveQuantitySource('eaves_lf', baseMeasurements)).toBe(200);
  });

  it('returns rakesLF for "rakes_lf"', () => {
    expect(resolveQuantitySource('rakes_lf', baseMeasurements)).toBe(100);
  });

  it('returns eaves + rakes for "eaves_rakes_lf"', () => {
    expect(resolveQuantitySource('eaves_rakes_lf', baseMeasurements)).toBe(300);
  });

  it('returns ridgesLF for "ridges_lf"', () => {
    expect(resolveQuantitySource('ridges_lf', baseMeasurements)).toBe(80);
  });

  it('returns hipsLF for "hips_lf"', () => {
    expect(resolveQuantitySource('hips_lf', baseMeasurements)).toBe(40);
  });

  it('returns ridges + hips for "ridges_hips_lf"', () => {
    expect(resolveQuantitySource('ridges_hips_lf', baseMeasurements)).toBe(120);
  });

  it('calculates ice & water shield squares for "ice_water_sq"', () => {
    // (200 * 6) / 100 = 12 → ceil(12 * 10) / 10 = 12
    expect(resolveQuantitySource('ice_water_sq', baseMeasurements)).toBe(12);
  });

  it('estimates downspouts from eaves for "downspout_estimate"', () => {
    // ceil(200 / 40) * 10 = 5 * 10 = 50
    expect(resolveQuantitySource('downspout_estimate', baseMeasurements)).toBe(50);
  });

  it('calculates battens LF for "battens_lf"', () => {
    // sqWaste = 27.6, ceil(27.6 * 16) = ceil(441.6) = 442
    expect(resolveQuantitySource('battens_lf', baseMeasurements)).toBe(442);
  });

  it('returns fixedQty for "fixed"', () => {
    expect(resolveQuantitySource('fixed', baseMeasurements, 5)).toBe(5);
  });

  it('returns 1 as default for "fixed" without fixedQty', () => {
    expect(resolveQuantitySource('fixed', baseMeasurements)).toBe(1);
  });

  it('returns 0 for unknown source without fixedQty', () => {
    expect(resolveQuantitySource('unknown_source', baseMeasurements)).toBe(0);
  });

  it('returns fixedQty for unknown source with fixedQty', () => {
    expect(resolveQuantitySource('unknown_source', baseMeasurements, 7)).toBe(7);
  });
});

describe('applyRoofTemplate', () => {
  const priceList = [
    { itemName: 'Tear Off - Shingles', unitPrice: 50, isLabor: true, unit: 'sq', tradeCategory: 'Roof' },
    { itemName: 'Shingles - Architectural', unitPrice: 120, isLabor: false, unit: 'sq', tradeCategory: 'Roof' },
    { itemName: 'Drip Edge', unitPrice: 3.5, isLabor: false, unit: 'lf', tradeCategory: 'Roof' },
  ];

  it('applies the standard architectural shingle template', () => {
    const template = ROOF_TEMPLATES.find(t => t.id === 'arch-shingle-standard')!;
    const result = applyRoofTemplate(template, baseMeasurements, priceList);

    expect(result.length).toBeGreaterThan(0);
    // All items should have an id, trade, and itemName
    result.forEach(item => {
      expect(item.id).toBeDefined();
      expect(item.trade).toBeDefined();
      expect(item.itemName).toBeTruthy();
      expect(item.quantity).toBeGreaterThan(0);
    });
  });

  it('matches price list items case-insensitively', () => {
    const template = ROOF_TEMPLATES[0];
    const upperPriceList = [
      { itemName: 'TEAR OFF - SHINGLES', unitPrice: 50, isLabor: true, unit: 'sq', tradeCategory: 'Roof' },
    ];
    const result = applyRoofTemplate(template, baseMeasurements, upperPriceList);
    const tearOff = result.find(i => i.itemName === 'Tear Off - Shingles');
    expect(tearOff?.unitPrice).toBe(50);
  });

  it('defaults unitPrice to 0 when no price list match found', () => {
    const template = ROOF_TEMPLATES[0];
    const result = applyRoofTemplate(template, baseMeasurements, []);
    result.forEach(item => {
      expect(item.unitPrice).toBe(0);
      expect(item.totalPrice).toBe(0);
    });
  });

  it('filters out items with 0 quantity', () => {
    const zeroMeasurements: EagleViewMeasurements = {
      roofSquares: 25,
      wasteFactor: 10,
      eavesLF: 200,
      rakesLF: 100,
      ridgesLF: 0,
      hipsLF: 0,
      predominantPitch: '6/12',
      stories: 1,
    };
    const template = ROOF_TEMPLATES[0];
    const result = applyRoofTemplate(template, zeroMeasurements, priceList);
    // Ridge Cap and Hip Cap should be filtered out (0 LF)
    expect(result.find(i => i.itemName === 'Hip Cap')).toBeUndefined();
    expect(result.find(i => i.itemName === 'Ridge Vent')).toBeUndefined();
  });

  it('correctly calculates totalPrice = quantity * unitPrice', () => {
    const template = ROOF_TEMPLATES[0];
    const result = applyRoofTemplate(template, baseMeasurements, priceList);
    const dripEdge = result.find(i => i.itemName === 'Drip Edge');
    expect(dripEdge).toBeDefined();
    // Drip edge = eaves + rakes = 200 + 100 = 300 LF, price = 3.5/lf
    expect(dripEdge!.quantity).toBe(300);
    expect(dripEdge!.totalPrice).toBe(1050);
  });
});

describe('applyCustomRoofTemplate', () => {
  const customTemplate = {
    name: 'Custom Template',
    items: [
      { itemName: 'Custom Shingles', trade: 'Roof', unit: 'sq', isLabor: false, quantitySource: 'roof_squares_waste' },
      { itemName: 'Custom Labor', trade: 'Roof', unit: 'sq', isLabor: true, quantitySource: 'fixed', fixedQuantity: 3 },
      { itemName: 'Zero Item', trade: 'Roof', unit: 'lf', isLabor: false, quantitySource: 'hips_lf' },
    ],
  };

  const priceList = [
    { itemName: 'Custom Shingles', unitPrice: 100, isLabor: false, unit: 'sq', tradeCategory: 'Roof' },
    { itemName: 'Custom Labor', unitPrice: 75, isLabor: true, unit: 'sq', tradeCategory: 'Roof' },
  ];

  it('applies a custom template with various quantity sources', () => {
    const result = applyCustomRoofTemplate(customTemplate, baseMeasurements, priceList);
    // Custom Shingles: 27.6 sq * $100 = $2760
    const shingles = result.find(i => i.itemName === 'Custom Shingles');
    expect(shingles!.quantity).toBe(27.6);
    expect(shingles!.totalPrice).toBe(2760);

    // Custom Labor: fixed 3 * $75 = $225
    const labor = result.find(i => i.itemName === 'Custom Labor');
    expect(labor!.quantity).toBe(3);
    expect(labor!.totalPrice).toBe(225);
  });

  it('filters out items with zero quantity', () => {
    const zeroHips = { ...baseMeasurements, hipsLF: 0 };
    const result = applyCustomRoofTemplate(customTemplate, zeroHips, priceList);
    expect(result.find(i => i.itemName === 'Zero Item')).toBeUndefined();
  });
});

describe('ROOF_TEMPLATES', () => {
  it('has 4 built-in templates', () => {
    expect(ROOF_TEMPLATES).toHaveLength(4);
  });

  it('each template has a unique id', () => {
    const ids = ROOF_TEMPLATES.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('each template item has a valid getQuantity function', () => {
    ROOF_TEMPLATES.forEach(template => {
      template.items.forEach(item => {
        expect(typeof item.getQuantity).toBe('function');
        const q = item.getQuantity(baseMeasurements);
        expect(typeof q).toBe('number');
        expect(q).toBeGreaterThanOrEqual(0);
      });
    });
  });
});
