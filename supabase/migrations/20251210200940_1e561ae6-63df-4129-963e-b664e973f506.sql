-- Add default target margin percentage to companies table
ALTER TABLE public.companies 
ADD COLUMN IF NOT EXISTS default_target_margin_percent numeric DEFAULT 30;