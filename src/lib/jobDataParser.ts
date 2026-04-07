/**
 * Pure helper functions extracted from supabase/functions/parse-job-data/index.ts
 * for testability. These handle AI response parsing and normalization of
 * insurance estimate data.
 */

const VALID_TRADES = ['Roof', 'Gutters', 'Solar', 'Windows', 'Fence', 'Siding', 'Paint', 'Garage Doors', 'Tarping', 'Miscellaneous'] as const;

/**
 * Parse raw AI response text into JSON, cleaning markdown wrappers and invalid characters.
 */
export function parseAIResponse(aiContent: string): any {
  let cleanJson = aiContent
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/,\s*}/g, '}')
    .replace(/,\s*]/g, ']')
    .trim();

  return JSON.parse(cleanJson);
}

/**
 * Validate and normalize a parsed AI result into the expected StructuredResult shape.
 */
export function validateAndNormalizeResult(result: any): any {
  const materials = (result.materials || result.line_items || []).map((item: any, index: number) => {
    let trade = item.trade || item.trade_category || 'Miscellaneous';
    if (!VALID_TRADES.includes(trade)) {
      trade = 'Miscellaneous';
    }

    return {
      lineNumber: item.lineNumber || item.line_number || String(index + 1),
      item: item.item || item.description || 'Line Item',
      quantity: Number(item.quantity) || 1,
      unitCost: Number(item.unitCost || item.rcv || item.unit_price || 0),
      trade: trade,
      opAmount: Number(item.opAmount || item.op_amount || item.overhead_profit || 0),
      taxAmount: Number(item.taxAmount || item.tax_amount || 0),
      depreciationAmount: Number(item.depreciationAmount || item.depreciation_amount || item.depreciation || 0),
      isNonRecoverableDepreciation: Boolean(item.isNonRecoverableDepreciation || item.is_non_recoverable_depreciation || false),
      excluded: false,
    };
  });

  const lineItemOPTotal = materials.reduce((sum: number, item: any) => sum + (item.opAmount || 0), 0);
  const lineItemTaxTotal = materials.reduce((sum: number, item: any) => sum + (item.taxAmount || 0), 0);

  const summaryOP = Number(result.totalOP || result.total_op || 0);
  const opIncludedInLineItems = result.opIncludedInLineItems ?? (lineItemOPTotal > 0);

  const summaryTax = Number(result.totalTax || result.total_tax || 0);
  const taxIncludedInLineItems = result.taxIncludedInLineItems ?? (lineItemTaxTotal > 0);

  return {
    customerName: result.customerName || result.insured_name || result.claim_info?.insured_name || 'Unknown',
    address: result.address || result.property_address || result.claim_info?.property_address || 'Unknown',
    rcvTotal: Number(result.rcvTotal || result.total_rcv || result.financial_summary?.total_rcv || 0),
    depreciationTotal: Number(result.depreciationTotal || result.total_depreciation || result.financial_summary?.total_depreciation || 0),
    acvTotal: Number(result.acvTotal || result.total_acv || result.financial_summary?.total_acv || 0),
    deductible: Math.abs(Number(result.deductible || result.financial_summary?.deductible || 0)),
    roofAreaSqFt: Number(result.roofAreaSqFt || 0),
    totalOP: summaryOP > 0 ? summaryOP : lineItemOPTotal,
    opIncludedInLineItems: opIncludedInLineItems,
    totalTax: summaryTax > 0 ? summaryTax : lineItemTaxTotal,
    taxIncludedInLineItems: taxIncludedInLineItems,
    materials: materials,
    summary: result.summary || 'Estimate parsed successfully.',
  };
}
