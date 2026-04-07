-- Add per-trade target margins as JSONB column to companies table
ALTER TABLE public.companies 
ADD COLUMN trade_target_margins jsonb DEFAULT '{}'::jsonb;