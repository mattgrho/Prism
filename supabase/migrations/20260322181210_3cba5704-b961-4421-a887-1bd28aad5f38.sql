
-- Training pairs table for admin-uploaded before/after estimates
CREATE TABLE public.atlantis_training_pairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL,
  carrier TEXT,
  trade_category TEXT,
  before_estimate JSONB NOT NULL DEFAULT '{}',
  after_estimate JSONB NOT NULL DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.atlantis_training_pairs ENABLE ROW LEVEL SECURITY;

-- Only admins can manage training pairs
CREATE POLICY "Admins can manage training pairs"
  ON public.atlantis_training_pairs FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Master admin can manage training pairs"
  ON public.atlantis_training_pairs FOR ALL
  TO authenticated
  USING (is_master_admin(auth.uid()));
