import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TradeCategory } from '@/lib/constants';

export interface XactimateCatalogItem {
  id: string;
  companyId: string;
  itemName: string;
  tradeCategory: TradeCategory;
  unit: string;
  unitPrice: number;
  xactimateCode: string | null;
  state: string;
  isBlocked: boolean;
  sourceType: string;
  sourceId: string;
}

export function useXactimateCatalog(companyId: string | null | undefined) {
  const [items, setItems] = useState<XactimateCatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!companyId) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    fetchItems();
  }, [companyId]);

  const fetchItems = async () => {
    if (!companyId) return;
    setIsLoading(true);
    const { data, error } = await supabase
      .from('xactimate_catalog_items')
      .select('*')
      .eq('company_id', companyId)
      .eq('is_blocked', false)
      .order('trade_category', { ascending: true });

    if (error) {
      console.error('Error fetching xactimate catalog:', error);
    } else {
      setItems((data || []).map(d => ({
        id: d.id,
        companyId: d.company_id,
        itemName: d.item_name,
        tradeCategory: d.trade_category as TradeCategory,
        unit: d.unit,
        unitPrice: d.unit_price,
        xactimateCode: d.xactimate_code,
        state: d.state,
        isBlocked: d.is_blocked,
        sourceType: d.source_type,
        sourceId: d.source_id,
      })));
    }
    setIsLoading(false);
  };

  return { items, isLoading, refetch: fetchItems };
}
