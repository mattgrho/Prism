import { describe, it, expect } from 'vitest';
import { parseAIResponse, validateAndNormalizeResult } from '../jobDataParser';

describe('parseAIResponse', () => {
  it('parses valid JSON', () => {
    const result = parseAIResponse('{"key": "value"}');
    expect(result).toEqual({ key: 'value' });
  });

  it('strips markdown code fences', () => {
    const input = '```json\n{"key": "value"}\n```';
    expect(parseAIResponse(input)).toEqual({ key: 'value' });
  });

  it('removes trailing commas before closing braces', () => {
    const input = '{"key": "value",}';
    expect(parseAIResponse(input)).toEqual({ key: 'value' });
  });

  it('removes trailing commas before closing brackets', () => {
    const input = '{"arr": [1, 2, 3,]}';
    expect(parseAIResponse(input)).toEqual({ arr: [1, 2, 3] });
  });

  it('strips control characters', () => {
    const input = '{"key":\t"val\x00ue"}';
    // \t and \x00 become spaces
    expect(parseAIResponse(input)).toEqual({ key: 'val ue' });
  });

  it('throws on truly invalid JSON', () => {
    expect(() => parseAIResponse('not json at all')).toThrow();
  });

  it('handles nested markdown fences', () => {
    const input = '```json\n```json\n{"nested": true}\n```\n```';
    expect(parseAIResponse(input)).toEqual({ nested: true });
  });
});

describe('validateAndNormalizeResult', () => {
  const validResult = {
    customerName: 'John Doe',
    address: '123 Main St',
    rcvTotal: 50000,
    depreciationTotal: 10000,
    acvTotal: 40000,
    deductible: 2500,
    roofAreaSqFt: 2000,
    materials: [
      {
        lineNumber: '1',
        item: 'Shingles',
        quantity: 25,
        unitCost: 120,
        trade: 'Roof',
        opAmount: 50,
        taxAmount: 10,
        depreciationAmount: 200,
        isNonRecoverableDepreciation: false,
      },
    ],
    summary: 'Standard roofing estimate.',
  };

  it('passes through valid data correctly', () => {
    const result = validateAndNormalizeResult(validResult);
    expect(result.customerName).toBe('John Doe');
    expect(result.address).toBe('123 Main St');
    expect(result.rcvTotal).toBe(50000);
    expect(result.depreciationTotal).toBe(10000);
    expect(result.acvTotal).toBe(40000);
    expect(result.deductible).toBe(2500);
    expect(result.roofAreaSqFt).toBe(2000);
    expect(result.summary).toBe('Standard roofing estimate.');
    expect(result.materials).toHaveLength(1);
    expect(result.materials[0].trade).toBe('Roof');
  });

  it('normalizes invalid trade to Miscellaneous', () => {
    const result = validateAndNormalizeResult({
      ...validResult,
      materials: [{ trade: 'InvalidTrade', item: 'Test' }],
    });
    expect(result.materials[0].trade).toBe('Miscellaneous');
  });

  it('defaults missing trade to Miscellaneous', () => {
    const result = validateAndNormalizeResult({
      ...validResult,
      materials: [{ item: 'Test' }],
    });
    expect(result.materials[0].trade).toBe('Miscellaneous');
  });

  it('supports alternative field names (snake_case)', () => {
    const result = validateAndNormalizeResult({
      insured_name: 'Jane Doe',
      property_address: '456 Oak Ave',
      total_rcv: 75000,
      total_depreciation: 15000,
      total_acv: 60000,
      line_items: [
        { line_number: '2', description: 'Underlayment', trade_category: 'Roof', unit_price: 50 },
      ],
    });
    expect(result.customerName).toBe('Jane Doe');
    expect(result.address).toBe('456 Oak Ave');
    expect(result.rcvTotal).toBe(75000);
    expect(result.materials[0].lineNumber).toBe('2');
    expect(result.materials[0].item).toBe('Underlayment');
    expect(result.materials[0].unitCost).toBe(50);
  });

  it('supports claim_info nested object', () => {
    const result = validateAndNormalizeResult({
      claim_info: { insured_name: 'Bob Smith', property_address: '789 Elm' },
      financial_summary: { total_rcv: 30000, total_acv: 25000, total_depreciation: 5000, deductible: 1000 },
      materials: [],
    });
    expect(result.customerName).toBe('Bob Smith');
    expect(result.address).toBe('789 Elm');
    expect(result.rcvTotal).toBe(30000);
    expect(result.deductible).toBe(1000);
  });

  it('makes deductible always positive', () => {
    const result = validateAndNormalizeResult({
      ...validResult,
      deductible: -2500,
    });
    expect(result.deductible).toBe(2500);
  });

  it('defaults missing fields', () => {
    const result = validateAndNormalizeResult({});
    expect(result.customerName).toBe('Unknown');
    expect(result.address).toBe('Unknown');
    expect(result.rcvTotal).toBe(0);
    expect(result.depreciationTotal).toBe(0);
    expect(result.acvTotal).toBe(0);
    expect(result.deductible).toBe(0);
    expect(result.roofAreaSqFt).toBe(0);
    expect(result.materials).toEqual([]);
    expect(result.summary).toBe('Estimate parsed successfully.');
  });

  it('defaults quantity to 1 when invalid', () => {
    const result = validateAndNormalizeResult({
      materials: [{ item: 'Test', quantity: 'invalid' }],
    });
    expect(result.materials[0].quantity).toBe(1);
  });

  it('assigns sequential line numbers when missing', () => {
    const result = validateAndNormalizeResult({
      materials: [
        { item: 'Item A' },
        { item: 'Item B' },
        { item: 'Item C' },
      ],
    });
    expect(result.materials[0].lineNumber).toBe('1');
    expect(result.materials[1].lineNumber).toBe('2');
    expect(result.materials[2].lineNumber).toBe('3');
  });

  it('sets all materials to excluded: false', () => {
    const result = validateAndNormalizeResult({
      materials: [{ item: 'Test', excluded: true }],
    });
    expect(result.materials[0].excluded).toBe(false);
  });

  describe('O&P tracking', () => {
    it('uses summary O&P when provided', () => {
      const result = validateAndNormalizeResult({
        ...validResult,
        totalOP: 5000,
        opIncludedInLineItems: false,
        materials: [{ item: 'Test', opAmount: 0 }],
      });
      expect(result.totalOP).toBe(5000);
      expect(result.opIncludedInLineItems).toBe(false);
    });

    it('calculates O&P from line items when present', () => {
      const result = validateAndNormalizeResult({
        materials: [
          { item: 'A', opAmount: 100 },
          { item: 'B', opAmount: 200 },
        ],
      });
      expect(result.totalOP).toBe(300);
      expect(result.opIncludedInLineItems).toBe(true);
    });

    it('prefers summary O&P over line item totals', () => {
      const result = validateAndNormalizeResult({
        totalOP: 1000,
        materials: [
          { item: 'A', opAmount: 100 },
          { item: 'B', opAmount: 200 },
        ],
      });
      // summary > 0, so totalOP = summary
      expect(result.totalOP).toBe(1000);
    });
  });

  describe('Tax tracking', () => {
    it('uses summary tax when provided', () => {
      const result = validateAndNormalizeResult({
        totalTax: 400,
        taxIncludedInLineItems: false,
        materials: [],
      });
      expect(result.totalTax).toBe(400);
      expect(result.taxIncludedInLineItems).toBe(false);
    });

    it('calculates tax from line items when present', () => {
      const result = validateAndNormalizeResult({
        materials: [
          { item: 'A', taxAmount: 25 },
          { item: 'B', taxAmount: 75 },
        ],
      });
      expect(result.totalTax).toBe(100);
      expect(result.taxIncludedInLineItems).toBe(true);
    });
  });

  describe('depreciation tracking', () => {
    it('captures depreciation amount and type', () => {
      const result = validateAndNormalizeResult({
        materials: [
          { item: 'A', depreciationAmount: 500, isNonRecoverableDepreciation: true },
          { item: 'B', depreciation_amount: 300, is_non_recoverable_depreciation: false },
        ],
      });
      expect(result.materials[0].depreciationAmount).toBe(500);
      expect(result.materials[0].isNonRecoverableDepreciation).toBe(true);
      expect(result.materials[1].depreciationAmount).toBe(300);
      expect(result.materials[1].isNonRecoverableDepreciation).toBe(false);
    });

    it('supports "depreciation" field name', () => {
      const result = validateAndNormalizeResult({
        materials: [{ item: 'A', depreciation: 250 }],
      });
      expect(result.materials[0].depreciationAmount).toBe(250);
    });
  });
});
