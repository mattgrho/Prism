-- Create scope summary templates table
CREATE TABLE public.scope_summary_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  is_company_template BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.scope_summary_templates ENABLE ROW LEVEL SECURITY;

-- Users can view their own personal templates
CREATE POLICY "Users can view own templates"
ON public.scope_summary_templates
FOR SELECT
USING (auth.uid() = user_id AND is_company_template = false);

-- Users can view company templates they belong to
CREATE POLICY "Users can view company templates"
ON public.scope_summary_templates
FOR SELECT
USING (
  is_company_template = true 
  AND EXISTS (
    SELECT 1 FROM public.user_companies 
    WHERE user_companies.company_id = scope_summary_templates.company_id 
    AND user_companies.user_id = auth.uid()
  )
);

-- Users can create their own personal templates
CREATE POLICY "Users can create own templates"
ON public.scope_summary_templates
FOR INSERT
WITH CHECK (auth.uid() = user_id AND is_company_template = false);

-- Admins can create company templates
CREATE POLICY "Admins can create company templates"
ON public.scope_summary_templates
FOR INSERT
WITH CHECK (
  is_company_template = true 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Users can update their own personal templates
CREATE POLICY "Users can update own templates"
ON public.scope_summary_templates
FOR UPDATE
USING (auth.uid() = user_id AND is_company_template = false);

-- Admins can update company templates
CREATE POLICY "Admins can update company templates"
ON public.scope_summary_templates
FOR UPDATE
USING (
  is_company_template = true 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Users can delete their own personal templates
CREATE POLICY "Users can delete own templates"
ON public.scope_summary_templates
FOR DELETE
USING (auth.uid() = user_id AND is_company_template = false);

-- Admins can delete company templates
CREATE POLICY "Admins can delete company templates"
ON public.scope_summary_templates
FOR DELETE
USING (
  is_company_template = true 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Trigger for updated_at
CREATE TRIGGER update_scope_summary_templates_updated_at
BEFORE UPDATE ON public.scope_summary_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();