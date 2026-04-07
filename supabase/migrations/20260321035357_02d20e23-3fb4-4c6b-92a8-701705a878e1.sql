
ALTER TABLE public.xactimate_catalog_items
ADD COLUMN IF NOT EXISTS zip_code text,
ADD COLUMN IF NOT EXISTS date_recorded date DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS carrier text,
ADD COLUMN IF NOT EXISTS format_type text DEFAULT 'xactimate';

CREATE TABLE public.atlantis_supplements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  company_id uuid,
  source_job_id uuid REFERENCES public.jobs(id),
  carrier text,
  status text DEFAULT 'generating',
  input_summary jsonb,
  line_items jsonb DEFAULT '[]'::jsonb,
  justification_language jsonb,
  total_supplement_value numeric DEFAULT 0,
  pdf_path text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.atlantis_supplements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own atlantis supplements"
  ON public.atlantis_supplements FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own atlantis supplements"
  ON public.atlantis_supplements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own atlantis supplements"
  ON public.atlantis_supplements FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own atlantis supplements"
  ON public.atlantis_supplements FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all atlantis supplements"
  ON public.atlantis_supplements FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));
