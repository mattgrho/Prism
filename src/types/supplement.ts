import { TradeCategory } from '@/lib/constants';
import { StructuredResult } from '@/lib/constants';

export interface SupplementEstimate {
  id: string;
  userId: string;
  companyId?: string;
  clientId?: string;
  title: string;
  sourceJobId?: string;
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  insuranceCarrier?: string;
  claimNumber?: string;
  policyNumber?: string;
  lineItems: SupplementLineItem[];
  tradeInclusionStatus: Record<TradeCategory, boolean>;
  rawInput: string;
  structuredResult: StructuredResult;
  notes?: string;
  propertyPhotoPath?: string;
  savedPdfPath?: string;
  createdAt: string;
  lastSaved: string;
}

export interface SupplementLineItem {
  id: string;
  trade: TradeCategory;
  itemName: string;
  description?: string;
  lineNumber?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  source: 'price_list' | 'xactimate_catalog' | 'parsed_scope';
  excluded?: boolean;
}
