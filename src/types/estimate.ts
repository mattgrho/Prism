// src/types/estimate.ts

export type TradeCategory = 
  | "Roof" | "Gutters" | "Solar" | "Windows" | "Fence" 
  | "Siding" | "Paint" | "Garage Doors" | "Tarping" | "Miscellaneous";

export interface LineItem {
  description: string;
  trade_category: TradeCategory;
  quantity: string;
  unit_price: number;
  rcv: number;
  depreciation: number;
  acv: number;
  tax?: number;
}

export interface EstimateFinancials {
  total_rcv: number;
  total_depreciation: number;
  deductible: number;
  total_acv: number;
  net_claim: number;
}

export interface ClaimInfo {
  claim_number: string;
  policy_number: string;
  insured_name: string;
  property_address: string;
}

// This matches your 'structured_result' Json column
export interface StructuredJobResult {
  claim_info: ClaimInfo;
  financial_summary: EstimateFinancials;
  line_items: LineItem[];
  summary?: string; // Short summary for the dashboard card
}
