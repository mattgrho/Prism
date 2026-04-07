import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { RetailProposal, RetailLineItem } from '@/types/retail';
import { initialTradeStatus, TradeCategory } from '@/lib/constants';
import { Json } from '@/integrations/supabase/types';

interface DbRetailProposal {
  id: string;
  user_id: string;
  company_id: string | null;
  title: string;
  customer_name: string | null;
  customer_address: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  roof_squares: number | null;
  waste_factor_percent: number | null;
  eaves_lf: number | null;
  rakes_lf: number | null;
  ridges_lf: number | null;
  hips_lf: number | null;
  predominant_pitch: string | null;
  stories: number | null;
  line_items: Json;
  trade_inclusion_status: Json;
  notes: string | null;
  raw_eagleview_text: string | null;
  saved_pdf_path: string | null;
  created_at: string;
  last_saved: string;
}

function mapDbToRetailProposal(db: DbRetailProposal): RetailProposal {
  return {
    id: db.id,
    userId: db.user_id,
    companyId: db.company_id ?? undefined,
    title: db.title,
    customerName: db.customer_name ?? undefined,
    customerAddress: db.customer_address ?? undefined,
    customerPhone: db.customer_phone ?? undefined,
    customerEmail: db.customer_email ?? undefined,
    roofSquares: db.roof_squares ?? undefined,
    wasteFactor: db.waste_factor_percent ?? undefined,
    eavesLF: db.eaves_lf ?? undefined,
    rakesLF: db.rakes_lf ?? undefined,
    ridgesLF: db.ridges_lf ?? undefined,
    hipsLF: db.hips_lf ?? undefined,
    predominantPitch: db.predominant_pitch ?? undefined,
    stories: db.stories ?? undefined,
    lineItems: (Array.isArray(db.line_items) ? db.line_items : []) as unknown as RetailLineItem[],
    tradeInclusionStatus: (db.trade_inclusion_status && typeof db.trade_inclusion_status === 'object' && !Array.isArray(db.trade_inclusion_status) 
      ? db.trade_inclusion_status 
      : initialTradeStatus) as Record<TradeCategory, boolean>,
    notes: db.notes ?? undefined,
    rawEagleviewText: db.raw_eagleview_text ?? undefined,
    savedPdfPath: db.saved_pdf_path ?? undefined,
    createdAt: db.created_at,
    lastSaved: db.last_saved,
  };
}

export function useRetailProposals(userId: string | undefined) {
  const [proposals, setProposals] = useState<RetailProposal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setProposals([]);
      setIsLoading(false);
      return;
    }

    const fetchProposals = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('retail_proposals')
        .select('*')
        .eq('user_id', userId)
        .order('last_saved', { ascending: false });

      if (error) {
        console.error('Error fetching retail proposals:', error);
        toast.error('Failed to load retail proposals');
      } else {
        setProposals((data || []).map(mapDbToRetailProposal));
      }
      setIsLoading(false);
    };

    fetchProposals();

    // Set up realtime subscription
    const channel = supabase
      .channel('retail_proposals_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'retail_proposals',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchProposals();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const saveProposal = async (proposal: RetailProposal) => {
    const { error } = await supabase
      .from('retail_proposals')
      .upsert({
        id: proposal.id,
        user_id: proposal.userId,
        company_id: proposal.companyId || null,
        title: proposal.title,
        customer_name: proposal.customerName || null,
        customer_address: proposal.customerAddress || null,
        customer_phone: proposal.customerPhone || null,
        customer_email: proposal.customerEmail || null,
        roof_squares: proposal.roofSquares || null,
        waste_factor_percent: proposal.wasteFactor || null,
        eaves_lf: proposal.eavesLF || null,
        rakes_lf: proposal.rakesLF || null,
        ridges_lf: proposal.ridgesLF || null,
        hips_lf: proposal.hipsLF || null,
        predominant_pitch: proposal.predominantPitch || null,
        stories: proposal.stories || null,
        line_items: proposal.lineItems as unknown as Json,
        trade_inclusion_status: proposal.tradeInclusionStatus as unknown as Json,
        notes: proposal.notes || null,
        raw_eagleview_text: proposal.rawEagleviewText || null,
        saved_pdf_path: proposal.savedPdfPath || null,
        last_saved: new Date().toISOString(),
      });

    if (error) {
      console.error('Error saving retail proposal:', error);
      toast.error('Failed to save proposal');
      return { error };
    }

    toast.success('Proposal saved');
    return { error: null };
  };

  const deleteProposal = async (proposalId: string) => {
    const { error } = await supabase
      .from('retail_proposals')
      .delete()
      .eq('id', proposalId);

    if (error) {
      console.error('Error deleting retail proposal:', error);
      toast.error('Failed to delete proposal');
      return { error };
    }

    setProposals((prev) => prev.filter((p) => p.id !== proposalId));
    toast.success('Proposal deleted');
    return { error: null };
  };

  const createNewProposal = (): RetailProposal => {
    return {
      id: crypto.randomUUID(),
      userId: userId || '',
      title: `New Proposal - ${new Date().toLocaleDateString()}`,
      lineItems: [],
      tradeInclusionStatus: { ...initialTradeStatus },
      createdAt: new Date().toISOString(),
      lastSaved: new Date().toISOString(),
    };
  };

  return {
    proposals,
    isLoading,
    saveProposal,
    deleteProposal,
    createNewProposal,
  };
}
