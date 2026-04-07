-- Add default_scope_template_id to profiles table
ALTER TABLE public.profiles 
ADD COLUMN default_scope_template_id UUID REFERENCES public.scope_summary_templates(id) ON DELETE SET NULL;