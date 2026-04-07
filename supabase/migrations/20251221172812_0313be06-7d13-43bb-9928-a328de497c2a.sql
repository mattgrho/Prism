-- Add custom PDF theme column to companies table
ALTER TABLE public.companies 
ADD COLUMN IF NOT EXISTS custom_pdf_theme JSONB DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.companies.custom_pdf_theme IS 'Custom PDF theme colors: primaryColor, secondaryColor, accentColor, etc.';