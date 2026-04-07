import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PriceList, PriceListItem, DEFAULT_ROOF_MATERIALS, DEFAULT_PRICE_LIST_TEMPLATES } from '@/types/retail';
import { TradeCategory } from '@/lib/constants';

interface DbPriceList {
  id: string;
  company_id: string;
  name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

interface DbPriceListItem {
  id: string;
  price_list_id: string;
  trade_category: string;
  item_name: string;
  unit: string;
  unit_price: number;
  is_labor: boolean;
  created_at: string;
  updated_at: string;
}

export function usePriceList(companyId: string | undefined | null) {
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [currentPriceList, setCurrentPriceList] = useState<PriceList | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!companyId) {
      setPriceLists([]);
      setCurrentPriceList(null);
      setIsLoading(false);
      return;
    }

    fetchPriceLists();
  }, [companyId]);

  const fetchPriceLists = async () => {
    if (!companyId) return;
    
    setIsLoading(true);
    
    // Fetch price lists
    const { data: listsData, error: listsError } = await supabase
      .from('price_lists')
      .select('*')
      .eq('company_id', companyId)
      .order('is_default', { ascending: false });

    if (listsError) {
      console.error('Error fetching price lists:', listsError);
      setIsLoading(false);
      return;
    }

    if (!listsData || listsData.length === 0) {
      // No price lists exist, will need to create one
      setPriceLists([]);
      setCurrentPriceList(null);
      setIsLoading(false);
      return;
    }

    // Fetch items for all price lists
    const { data: itemsData, error: itemsError } = await supabase
      .from('price_list_items')
      .select('*')
      .in('price_list_id', listsData.map((l: DbPriceList) => l.id));

    if (itemsError) {
      console.error('Error fetching price list items:', itemsError);
    }

    const mappedLists: PriceList[] = listsData.map((list: DbPriceList) => ({
      id: list.id,
      companyId: list.company_id,
      name: list.name,
      isDefault: list.is_default,
      items: ((itemsData || []) as DbPriceListItem[])
        .filter((item) => item.price_list_id === list.id)
        .map((item) => ({
          id: item.id,
          priceListId: item.price_list_id,
          tradeCategory: item.trade_category as TradeCategory,
          itemName: item.item_name,
          unit: item.unit,
          unitPrice: Number(item.unit_price),
          isLabor: item.is_labor,
        })),
    }));

    setPriceLists(mappedLists);
    setCurrentPriceList(mappedLists.find((l) => l.isDefault) || mappedLists[0] || null);
    setIsLoading(false);
  };

  const createDefaultPriceList = async () => {
    if (!companyId) {
      toast.error('No company selected');
      return null;
    }

    // Create the default price list
    const { data: listData, error: listError } = await supabase
      .from('price_lists')
      .insert({
        company_id: companyId,
        name: 'Default Price List',
        is_default: true,
      })
      .select()
      .single();

    if (listError || !listData) {
      console.error('Error creating price list:', listError);
      toast.error('Failed to create price list');
      return null;
    }

    // Insert default materials
    const itemsToInsert = DEFAULT_ROOF_MATERIALS.map((item) => ({
      price_list_id: listData.id,
      trade_category: item.tradeCategory,
      item_name: item.itemName,
      unit: item.unit,
      unit_price: item.unitPrice,
      is_labor: item.isLabor,
    }));

    const { error: itemsError } = await supabase
      .from('price_list_items')
      .insert(itemsToInsert);

    if (itemsError) {
      console.error('Error inserting default items:', itemsError);
      toast.error('Failed to add default materials');
    }

    // Create template price lists for each shingle line
    for (const templateName of DEFAULT_PRICE_LIST_TEMPLATES) {
      await supabase
        .from('price_lists')
        .insert({
          company_id: companyId,
          name: templateName,
          is_default: false,
        });
    }

    toast.success('Price lists created with templates');
    await fetchPriceLists();
    return listData.id;
  };

  const updatePriceListItem = async (itemId: string, updates: Partial<PriceListItem>) => {
    const { error } = await supabase
      .from('price_list_items')
      .update({
        item_name: updates.itemName,
        unit: updates.unit,
        unit_price: updates.unitPrice,
        trade_category: updates.tradeCategory,
        is_labor: updates.isLabor,
      })
      .eq('id', itemId);

    if (error) {
      console.error('Error updating price list item:', error);
      toast.error('Failed to update item');
      return { error };
    }

    await fetchPriceLists();
    return { error: null };
  };

  const addPriceListItem = async (priceListId: string, item: Omit<PriceListItem, 'id' | 'priceListId'>) => {
    const { error } = await supabase
      .from('price_list_items')
      .insert({
        price_list_id: priceListId,
        trade_category: item.tradeCategory,
        item_name: item.itemName,
        unit: item.unit,
        unit_price: item.unitPrice,
        is_labor: item.isLabor,
      });

    if (error) {
      console.error('Error adding price list item:', error);
      toast.error('Failed to add item');
      return { error };
    }

    await fetchPriceLists();
    toast.success('Item added');
    return { error: null };
  };

  const deletePriceListItem = async (itemId: string) => {
    const { error } = await supabase
      .from('price_list_items')
      .delete()
      .eq('id', itemId);

    if (error) {
      console.error('Error deleting price list item:', error);
      toast.error('Failed to delete item');
      return { error };
    }

    await fetchPriceLists();
    toast.success('Item deleted');
    return { error: null };
  };

  return {
    priceLists,
    currentPriceList,
    isLoading,
    createDefaultPriceList,
    updatePriceListItem,
    addPriceListItem,
    deletePriceListItem,
    refetch: fetchPriceLists,
  };
}
