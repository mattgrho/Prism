import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ScopeSummaryTemplate {
  id: string;
  user_id: string;
  company_id: string | null;
  name: string;
  content: string;
  is_company_template: boolean;
  created_at: string;
  updated_at: string;
}

export const useScopeSummaryTemplates = (userId: string, companyId?: string | null) => {
  const [templates, setTemplates] = useState<ScopeSummaryTemplate[]>([]);
  const [defaultTemplateId, setDefaultTemplateId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  // Check if user is admin
  useEffect(() => {
    const checkAdmin = async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      
      setIsAdmin(!!data);
    };
    checkAdmin();
  }, [userId]);

  // Fetch templates and default
  const fetchTemplates = useCallback(async () => {
    setIsLoading(true);
    try {
      // Fetch user's default template preference
      const { data: profileData } = await supabase
        .from('profiles')
        .select('default_scope_template_id')
        .eq('id', userId)
        .single();
      
      if (profileData?.default_scope_template_id) {
        setDefaultTemplateId(profileData.default_scope_template_id);
      }

      // Fetch personal templates
      const { data: personalTemplates, error: personalError } = await supabase
        .from('scope_summary_templates')
        .select('*')
        .eq('user_id', userId)
        .eq('is_company_template', false)
        .order('name');

      if (personalError) throw personalError;

      // Fetch company templates if user has a company
      let companyTemplates: ScopeSummaryTemplate[] = [];
      if (companyId) {
        const { data: compTemplates, error: compError } = await supabase
          .from('scope_summary_templates')
          .select('*')
          .eq('company_id', companyId)
          .eq('is_company_template', true)
          .order('name');

        if (compError) throw compError;
        companyTemplates = (compTemplates || []) as ScopeSummaryTemplate[];
      }

      setTemplates([
        ...((personalTemplates || []) as ScopeSummaryTemplate[]),
        ...companyTemplates
      ]);
    } catch (error: any) {
      console.error('Error fetching templates:', error);
      toast.error('Failed to load templates');
    } finally {
      setIsLoading(false);
    }
  }, [userId, companyId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  // Get the default template content
  const getDefaultTemplate = useCallback((): ScopeSummaryTemplate | null => {
    if (!defaultTemplateId) return null;
    return templates.find(t => t.id === defaultTemplateId) || null;
  }, [defaultTemplateId, templates]);

  // Set a template as default
  const setAsDefault = async (templateId: string | null) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ default_scope_template_id: templateId })
        .eq('id', userId);

      if (error) throw error;

      setDefaultTemplateId(templateId);
      toast.success(templateId ? 'Default template set' : 'Default template cleared');
      return true;
    } catch (error: any) {
      console.error('Error setting default template:', error);
      toast.error('Failed to set default template');
      return false;
    }
  };

  // Save a new template
  const saveTemplate = async (name: string, content: string, isCompanyTemplate: boolean = false) => {
    try {
      const insertData = {
        user_id: userId,
        name,
        content,
        is_company_template: isCompanyTemplate,
        company_id: isCompanyTemplate && companyId ? companyId : null
      };

      const { error } = await supabase
        .from('scope_summary_templates')
        .insert(insertData);

      if (error) throw error;

      toast.success(`Template "${name}" saved`);
      await fetchTemplates();
      return true;
    } catch (error: any) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
      return false;
    }
  };

  // Update an existing template
  const updateTemplate = async (id: string, name: string, content: string) => {
    try {
      const { error } = await supabase
        .from('scope_summary_templates')
        .update({ name, content })
        .eq('id', id);

      if (error) throw error;

      toast.success(`Template "${name}" updated`);
      await fetchTemplates();
      return true;
    } catch (error: any) {
      console.error('Error updating template:', error);
      toast.error('Failed to update template');
      return false;
    }
  };

  // Delete a template
  const deleteTemplate = async (id: string) => {
    try {
      // If deleting the default, clear it first
      if (id === defaultTemplateId) {
        await setAsDefault(null);
      }
      
      const { error } = await supabase
        .from('scope_summary_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Template deleted');
      await fetchTemplates();
      return true;
    } catch (error: any) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
      return false;
    }
  };

  return {
    templates,
    defaultTemplateId,
    isLoading,
    isAdmin,
    saveTemplate,
    updateTemplate,
    deleteTemplate,
    setAsDefault,
    getDefaultTemplate,
    refetch: fetchTemplates
  };
};
