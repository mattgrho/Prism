
-- Custom trade categories managed by admins, scoped to company
CREATE TABLE public.custom_trades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_bg TEXT NOT NULL DEFAULT 'hsl(210 60% 95%)',
  color_text TEXT NOT NULL DEFAULT 'hsl(210 55% 35%)',
  color_border TEXT NOT NULL DEFAULT 'hsl(210 45% 78%)',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(company_id, name)
);

-- Enable RLS
ALTER TABLE public.custom_trades ENABLE ROW LEVEL SECURITY;

-- Admins can fully manage custom trades
CREATE POLICY "Admins can manage custom trades"
ON public.custom_trades
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Company members can view their company's custom trades
CREATE POLICY "Users can view company custom trades"
ON public.custom_trades
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM user_companies
  WHERE user_companies.company_id = custom_trades.company_id
  AND user_companies.user_id = auth.uid()
));

-- Auto-update updated_at
CREATE TRIGGER update_custom_trades_updated_at
BEFORE UPDATE ON public.custom_trades
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
