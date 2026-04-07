import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CustomTrade {
  id: string;
  company_id: string;
  name: string;
  color_bg: string;
  color_text: string;
  color_border: string;
  display_order: number;
}

export const useCustomTrades = (companyId?: string | null) => {
  const [customTrades, setCustomTrades] = useState<CustomTrade[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchCustomTrades = useCallback(async () => {
    if (!companyId) {
      setCustomTrades([]);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('custom_trades')
        .select('*')
        .eq('company_id', companyId)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setCustomTrades((data as CustomTrade[]) || []);
    } catch (error: any) {
      console.error('Error fetching custom trades:', error);
    } finally {
      setIsLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchCustomTrades();
  }, [fetchCustomTrades]);

  const addCustomTrade = async (name: string, colors: { bg: string; text: string; border: string }) => {
    if (!companyId) return false;

    try {
      const { error } = await supabase
        .from('custom_trades')
        .insert({
          company_id: companyId,
          name: name.trim(),
          color_bg: colors.bg,
          color_text: colors.text,
          color_border: colors.border,
          display_order: customTrades.length,
        });

      if (error) throw error;
      toast.success(`Custom trade "${name}" added`);
      await fetchCustomTrades();
      return true;
    } catch (error: any) {
      if (error.message?.includes('duplicate')) {
        toast.error(`A trade named "${name}" already exists`);
      } else {
        toast.error(`Failed to add trade: ${error.message}`);
      }
      return false;
    }
  };

  const updateCustomTrade = async (id: string, updates: Partial<Pick<CustomTrade, 'name' | 'color_bg' | 'color_text' | 'color_border' | 'display_order'>>) => {
    try {
      const { error } = await supabase
        .from('custom_trades')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      toast.success('Custom trade updated');
      await fetchCustomTrades();
      return true;
    } catch (error: any) {
      toast.error(`Failed to update: ${error.message}`);
      return false;
    }
  };

  const deleteCustomTrade = async (id: string) => {
    try {
      const { error } = await supabase
        .from('custom_trades')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Custom trade deleted');
      await fetchCustomTrades();
      return true;
    } catch (error: any) {
      toast.error(`Failed to delete: ${error.message}`);
      return false;
    }
  };

  return {
    customTrades,
    isLoading,
    addCustomTrade,
    updateCustomTrade,
    deleteCustomTrade,
    refetch: fetchCustomTrades,
  };
};
