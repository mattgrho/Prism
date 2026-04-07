-- Create table for company price lists
CREATE TABLE public.price_lists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Default Price List',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for price list line items
CREATE TABLE public.price_list_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  price_list_id UUID NOT NULL REFERENCES public.price_lists(id) ON DELETE CASCADE,
  trade_category TEXT NOT NULL,
  item_name TEXT NOT NULL,
  unit TEXT NOT NULL, -- 'sq', 'lf', 'each', 'sq ft'
  unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_labor BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for labor adjustments (pitch/stories adders)
CREATE TABLE public.labor_adjustments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  adjustment_type TEXT NOT NULL, -- 'pitch' or 'stories'
  threshold TEXT NOT NULL, -- e.g., '7/12', '10/12', '2', '3'
  adder_per_unit DECIMAL(10,2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'sq', -- unit the adder applies to
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(company_id, adjustment_type, threshold)
);

-- Create table for retail proposals (jobs)
CREATE TABLE public.retail_proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  company_id UUID REFERENCES public.companies(id),
  title TEXT NOT NULL,
  customer_name TEXT,
  customer_address TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  -- EagleView parsed measurements
  roof_squares DECIMAL(10,2),
  waste_factor_percent DECIMAL(5,2),
  eaves_lf DECIMAL(10,2),
  rakes_lf DECIMAL(10,2),
  ridges_lf DECIMAL(10,2),
  hips_lf DECIMAL(10,2),
  predominant_pitch TEXT,
  stories INTEGER,
  -- Calculated/stored results
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  trade_inclusion_status JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  raw_eagleview_text TEXT,
  saved_pdf_path TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_saved TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.price_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labor_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_proposals ENABLE ROW LEVEL SECURITY;

-- Price Lists Policies (company-level, admin managed)
CREATE POLICY "Admins can manage price lists"
  ON public.price_lists FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their company price lists"
  ON public.price_lists FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_companies
    WHERE user_companies.company_id = price_lists.company_id
    AND user_companies.user_id = auth.uid()
  ));

-- Price List Items Policies
CREATE POLICY "Admins can manage price list items"
  ON public.price_list_items FOR ALL
  USING (EXISTS (
    SELECT 1 FROM price_lists
    WHERE price_lists.id = price_list_items.price_list_id
    AND has_role(auth.uid(), 'admin'::app_role)
  ));

CREATE POLICY "Users can view their company price list items"
  ON public.price_list_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM price_lists
    JOIN user_companies ON user_companies.company_id = price_lists.company_id
    WHERE price_lists.id = price_list_items.price_list_id
    AND user_companies.user_id = auth.uid()
  ));

-- Labor Adjustments Policies
CREATE POLICY "Admins can manage labor adjustments"
  ON public.labor_adjustments FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users can view their company labor adjustments"
  ON public.labor_adjustments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM user_companies
    WHERE user_companies.company_id = labor_adjustments.company_id
    AND user_companies.user_id = auth.uid()
  ));

-- Retail Proposals Policies
CREATE POLICY "Users can create own retail proposals"
  ON public.retail_proposals FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own retail proposals"
  ON public.retail_proposals FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own retail proposals"
  ON public.retail_proposals FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own retail proposals"
  ON public.retail_proposals FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all retail proposals"
  ON public.retail_proposals FOR SELECT
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Triggers for updated_at
CREATE TRIGGER update_price_lists_updated_at
  BEFORE UPDATE ON public.price_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_price_list_items_updated_at
  BEFORE UPDATE ON public.price_list_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_labor_adjustments_updated_at
  BEFORE UPDATE ON public.labor_adjustments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();