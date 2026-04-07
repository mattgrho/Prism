import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CompanyPdfTheme } from '@/lib/companyThemes';

export type TradeTargetMargins = Record<string, number>;

export interface CompanyInfo {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_path: string | null;
  default_target_margin_percent: number | null;
  trade_target_margins: TradeTargetMargins | null;
  custom_pdf_theme: Partial<CompanyPdfTheme> | null;
}

export function useCompany(companyId: string | null) {
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!companyId) {
      setCompany(null);
      setLogoUrl(null);
      setIsLoading(false);
      return;
    }

    fetchCompany();
  }, [companyId]);

  const fetchCompany = async () => {
    if (!companyId) return;

    setIsLoading(true);
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();

    if (error) {
      console.error('Error fetching company:', error);
      setIsLoading(false);
      return;
    }

    // Parse trade_target_margins and custom_pdf_theme from JSON
    const companyData: CompanyInfo = {
      ...data,
      trade_target_margins: data.trade_target_margins as TradeTargetMargins | null,
      custom_pdf_theme: data.custom_pdf_theme as Partial<CompanyPdfTheme> | null,
    };

    setCompany(companyData);

    // Get logo URL if exists
    if (data?.logo_path) {
      const { data: urlData } = supabase.storage
        .from('company-logos')
        .getPublicUrl(data.logo_path);
      setLogoUrl(urlData?.publicUrl || null);
    }

    setIsLoading(false);
  };

  const getFullAddress = (): string => {
    if (!company) return '';
    const parts = [company.address, company.city, company.state, company.zip].filter(Boolean);
    return parts.join(', ');
  };

  const updateTargetMargin = async (marginPercent: number) => {
    if (!companyId) return;
    
    const { error } = await supabase
      .from('companies')
      .update({ default_target_margin_percent: marginPercent })
      .eq('id', companyId);

    if (!error) {
      setCompany(prev => prev ? { ...prev, default_target_margin_percent: marginPercent } : null);
    }
  };

  const updateTradeTargetMargins = useCallback(async (tradeMargins: TradeTargetMargins) => {
    if (!companyId) return;
    
    const { error } = await supabase
      .from('companies')
      .update({ trade_target_margins: tradeMargins })
      .eq('id', companyId);

    if (!error) {
      setCompany(prev => prev ? { ...prev, trade_target_margins: tradeMargins } : null);
    }
  }, [companyId]);

  return {
    company,
    logoUrl,
    isLoading,
    getFullAddress,
    refetch: fetchCompany,
    updateTargetMargin,
    updateTradeTargetMargins,
  };
}
