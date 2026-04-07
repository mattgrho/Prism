
-- Custom roof templates created by admins for their company
CREATE TABLE public.roof_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_by UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.roof_templates ENABLE ROW LEVEL SECURITY;

-- Admins can full CRUD
CREATE POLICY "Admins can manage roof templates"
ON public.roof_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- All company members can view
CREATE POLICY "Users can view company roof templates"
ON public.roof_templates
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_companies
  WHERE user_companies.company_id = roof_templates.company_id
    AND user_companies.user_id = auth.uid()
));

-- Auto-update updated_at
CREATE TRIGGER update_roof_templates_updated_at
BEFORE UPDATE ON public.roof_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
