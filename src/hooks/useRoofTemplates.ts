import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CustomTemplateItem {
  itemName: string;
  trade: string;
  unit: string;
  isLabor: boolean;
  /** Preset formula key OR 'fixed' for manual quantity */
  quantitySource: string;
  /** Only used when quantitySource === 'fixed' */
  fixedQuantity?: number;
  description?: string;
}

export interface CustomRoofTemplate {
  id: string;
  companyId: string;
  createdBy: string;
  name: string;
  description: string;
  items: CustomTemplateItem[];
  createdAt: string;
  updatedAt: string;
}

export const QUANTITY_SOURCE_OPTIONS = [
  { value: 'roof_squares', label: 'Roof Squares (no waste)' },
  { value: 'roof_squares_waste', label: 'Roof Squares + Waste Factor' },
  { value: 'eaves_lf', label: 'Eaves LF' },
  { value: 'rakes_lf', label: 'Rakes LF' },
  { value: 'eaves_rakes_lf', label: 'Eaves + Rakes LF' },
  { value: 'ridges_lf', label: 'Ridges LF' },
  { value: 'hips_lf', label: 'Hips LF' },
  { value: 'ridges_hips_lf', label: 'Ridges + Hips LF' },
  { value: 'ice_water_sq', label: 'Ice & Water Shield (eaves × 6ft → sq)' },
  { value: 'downspout_estimate', label: 'Downspout Estimate (1 per 40 LF eaves × 10ft)' },
  { value: 'battens_lf', label: 'Battens (~16 LF per square + waste)' },
  { value: 'fixed', label: 'Fixed Quantity (manual)' },
] as const;

export function useRoofTemplates(companyId: string | null) {
  const [templates, setTemplates] = useState<CustomRoofTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    if (!companyId) {
      setTemplates([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('roof_templates')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setTemplates(
        (data || []).map((row: any) => ({
          id: row.id,
          companyId: row.company_id,
          createdBy: row.created_by,
          name: row.name,
          description: row.description || '',
          items: (row.items as CustomTemplateItem[]) || [],
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }))
      );
    } catch (err) {
      console.error('Error fetching roof templates:', err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const saveTemplate = async (
    template: Omit<CustomRoofTemplate, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    try {
      const payload = {
        company_id: template.companyId,
        created_by: template.createdBy,
        name: template.name,
        description: template.description,
        items: template.items as any,
      };

      if (existingId) {
        const { error } = await supabase
          .from('roof_templates')
          .update(payload)
          .eq('id', existingId);
        if (error) throw error;
        toast.success('Template updated');
      } else {
        const { error } = await supabase
          .from('roof_templates')
          .insert(payload);
        if (error) throw error;
        toast.success('Template created');
      }

      await fetchTemplates();
    } catch (err: any) {
      console.error('Error saving roof template:', err);
      toast.error(`Failed to save template: ${err.message}`);
    }
  };

  const deleteTemplate = async (id: string) => {
    try {
      const { error } = await supabase
        .from('roof_templates')
        .delete()
        .eq('id', id);
      if (error) throw error;
      toast.success('Template deleted');
      await fetchTemplates();
    } catch (err: any) {
      console.error('Error deleting roof template:', err);
      toast.error(`Failed to delete template: ${err.message}`);
    }
  };

  return { templates, loading, fetchTemplates, saveTemplate, deleteTemplate };
}
