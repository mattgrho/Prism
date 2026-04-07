import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { SupplementEstimate, SupplementLineItem } from '@/types/supplement';
import { initialTradeStatus, TradeCategory, StructuredResult } from '@/lib/constants';
import { Json } from '@/integrations/supabase/types';

interface DbSupplementEstimate {
  id: string;
  user_id: string;
  company_id: string | null;
  title: string;
  source_job_id: string | null;
  customer_name: string | null;
  customer_address: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  insurance_carrier: string | null;
  claim_number: string | null;
  policy_number: string | null;
  line_items: Json;
  trade_inclusion_status: Json;
  raw_input: string | null;
  structured_result: Json | null;
  notes: string | null;
  property_photo_path: string | null;
  saved_pdf_path: string | null;
  created_at: string;
  last_saved: string;
}

function mapDbToSupplement(db: DbSupplementEstimate): SupplementEstimate {
  return {
    id: db.id,
    userId: db.user_id,
    companyId: db.company_id ?? undefined,
    title: db.title,
    sourceJobId: db.source_job_id ?? undefined,
    customerName: db.customer_name ?? undefined,
    customerAddress: db.customer_address ?? undefined,
    customerPhone: db.customer_phone ?? undefined,
    customerEmail: db.customer_email ?? undefined,
    insuranceCarrier: db.insurance_carrier ?? undefined,
    claimNumber: db.claim_number ?? undefined,
    policyNumber: db.policy_number ?? undefined,
    lineItems: (Array.isArray(db.line_items) ? db.line_items : []) as unknown as SupplementLineItem[],
    tradeInclusionStatus: (db.trade_inclusion_status && typeof db.trade_inclusion_status === 'object' && !Array.isArray(db.trade_inclusion_status)
      ? db.trade_inclusion_status
      : initialTradeStatus) as Record<TradeCategory, boolean>,
    rawInput: db.raw_input ?? '',
    structuredResult: (db.structured_result ?? { customerName: '', address: '', rcvTotal: 0, depreciationTotal: 0, acvTotal: 0, deductible: 0, roofAreaSqFt: 0, materials: [], summary: '' }) as unknown as StructuredResult,
    notes: db.notes ?? undefined,
    propertyPhotoPath: db.property_photo_path ?? undefined,
    savedPdfPath: db.saved_pdf_path ?? undefined,
    createdAt: db.created_at,
    lastSaved: db.last_saved,
  };
}

export function useSupplementEstimates(userId: string | undefined) {
  const [estimates, setEstimates] = useState<SupplementEstimate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setEstimates([]);
      setIsLoading(false);
      return;
    }
    fetchEstimates();
  }, [userId]);

  const fetchEstimates = async () => {
    if (!userId) return;
    setIsLoading(true);
    const { data, error } = await supabase
      .from('supplement_estimates')
      .select('*')
      .eq('user_id', userId!)
      .order('last_saved', { ascending: false });

    if (error) {
      console.error('Error fetching supplement estimates:', error);
      toast.error('Failed to load supplement estimates');
    } else {
      setEstimates((data || []).map(mapDbToSupplement));
    }
    setIsLoading(false);
  };

  const saveEstimate = async (estimate: SupplementEstimate) => {
    const { error } = await supabase
      .from('supplement_estimates')
      .upsert({
        id: estimate.id,
        user_id: estimate.userId,
        company_id: estimate.companyId || null,
        client_id: estimate.clientId || null,
        title: estimate.title,
        source_job_id: estimate.sourceJobId || null,
        customer_name: estimate.customerName || null,
        customer_address: estimate.customerAddress || null,
        customer_phone: estimate.customerPhone || null,
        customer_email: estimate.customerEmail || null,
        insurance_carrier: estimate.insuranceCarrier || null,
        claim_number: estimate.claimNumber || null,
        policy_number: estimate.policyNumber || null,
        line_items: estimate.lineItems as unknown as Json,
        trade_inclusion_status: estimate.tradeInclusionStatus as unknown as Json,
        raw_input: estimate.rawInput || null,
        structured_result: estimate.structuredResult as unknown as Json,
        notes: estimate.notes || null,
        property_photo_path: estimate.propertyPhotoPath || null,
        saved_pdf_path: estimate.savedPdfPath || null,
        last_saved: new Date().toISOString(),
      });

    if (error) {
      console.error('Error saving supplement estimate:', error);
      toast.error('Failed to save supplement estimate');
      return { error };
    }

    // Silently sync line items to catalog in the background
    supabase.functions.invoke('sync-catalog-items', {
      body: { supplement_estimate_id: estimate.id },
    }).catch((err) => console.warn('Catalog sync failed:', err));

    toast.success('Supplement estimate saved');
    return { error: null };
  };

  const deleteEstimate = async (estimateId: string) => {
    const { error } = await supabase
      .from('supplement_estimates')
      .delete()
      .eq('id', estimateId);

    if (error) {
      console.error('Error deleting supplement estimate:', error);
      toast.error('Failed to delete supplement estimate');
      return { error };
    }

    setEstimates(prev => prev.filter(e => e.id !== estimateId));
    toast.success('Supplement estimate deleted');
    return { error: null };
  };

  const createFromParsedScope = (
    userId: string,
    companyId: string | null,
    parsedResult: StructuredResult,
    rawText: string,
    title: string,
    clientId?: string
  ): SupplementEstimate => {
    // Convert parsed materials into supplement line items (project-specific source)
    const lineItems: SupplementLineItem[] = (parsedResult.materials || []).map((m, idx) => ({
      id: crypto.randomUUID(),
      trade: m.trade,
      itemName: m.item,
      lineNumber: m.lineNumber || String(idx + 1),
      quantity: m.quantity,
      unit: 'EA',
      unitPrice: m.unitCost,
      totalPrice: m.quantity * m.unitCost,
      source: 'parsed_scope' as const,
      excluded: false,
    }));

    return {
      id: crypto.randomUUID(),
      userId,
      companyId: companyId ?? undefined,
      clientId,
      title,
      customerName: parsedResult.customerName !== 'Unknown' ? parsedResult.customerName : undefined,
      customerAddress: parsedResult.address !== 'Unknown' ? parsedResult.address : undefined,
      lineItems: [], // Start empty - user picks from 3 lists
      tradeInclusionStatus: { ...initialTradeStatus },
      rawInput: rawText,
      structuredResult: parsedResult,
      createdAt: new Date().toISOString(),
      lastSaved: new Date().toISOString(),
    };
  };

  return {
    estimates,
    isLoading,
    saveEstimate,
    deleteEstimate,
    createFromParsedScope,
    refetch: fetchEstimates,
  };
}
