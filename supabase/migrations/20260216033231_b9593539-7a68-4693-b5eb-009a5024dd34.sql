
-- 1. Xactimate Catalog: stores every parsed line item for per-state average pricing
CREATE TABLE public.xactimate_catalog_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL CHECK (source_type IN ('extracta', 'quotestack')),
  source_id UUID NOT NULL, -- references jobs.id or retail_proposals.id
  item_name TEXT NOT NULL,
  xactimate_code TEXT, -- optional Xactimate line code
  trade_category TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'EA',
  unit_price NUMERIC NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for fast lookups
CREATE INDEX idx_xact_catalog_company ON public.xactimate_catalog_items(company_id);
CREATE INDEX idx_xact_catalog_item_state ON public.xactimate_catalog_items(company_id, item_name, state);

-- Enable RLS
ALTER TABLE public.xactimate_catalog_items ENABLE ROW LEVEL SECURITY;

-- Company members can view their company's catalog (excluding blocked items unless master admin)
CREATE POLICY "Users can view company catalog items"
  ON public.xactimate_catalog_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_companies
      WHERE user_companies.company_id = xactimate_catalog_items.company_id
        AND user_companies.user_id = auth.uid()
    )
    AND (is_blocked = false OR is_master_admin(auth.uid()))
  );

-- Any authenticated user can insert catalog items for their company
CREATE POLICY "Users can insert catalog items"
  ON public.xactimate_catalog_items FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM user_companies
      WHERE user_companies.company_id = xactimate_catalog_items.company_id
        AND user_companies.user_id = auth.uid()
    )
  );

-- Only master admin can update (block/unblock)
CREATE POLICY "Master admin can update catalog items"
  ON public.xactimate_catalog_items FOR UPDATE
  USING (is_master_admin(auth.uid()));

-- Only master admin can delete
CREATE POLICY "Master admin can delete catalog items"
  ON public.xactimate_catalog_items FOR DELETE
  USING (is_master_admin(auth.uid()));


-- 2. Supplement Estimates table
CREATE TABLE public.supplement_estimates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  company_id UUID REFERENCES public.companies(id),
  title TEXT NOT NULL,
  source_job_id UUID, -- optional: linked insurance estimate from Extracta
  customer_name TEXT,
  customer_address TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  insurance_carrier TEXT,
  claim_number TEXT,
  policy_number TEXT,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  trade_inclusion_status JSONB NOT NULL DEFAULT '{}'::jsonb,
  raw_input TEXT DEFAULT '',
  structured_result JSONB DEFAULT '{}'::jsonb,
  notes TEXT,
  property_photo_path TEXT,
  saved_pdf_path TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_saved TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.supplement_estimates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own supplement estimates"
  ON public.supplement_estimates FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all supplement estimates"
  ON public.supplement_estimates FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can create own supplement estimates"
  ON public.supplement_estimates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own supplement estimates"
  ON public.supplement_estimates FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own supplement estimates"
  ON public.supplement_estimates FOR DELETE
  USING (auth.uid() = user_id);
