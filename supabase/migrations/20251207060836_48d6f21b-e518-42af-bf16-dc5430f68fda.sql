-- Create storage bucket for estimate PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('estimate-pdfs', 'estimate-pdfs', false)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for estimate-pdfs bucket
CREATE POLICY "Users can upload their own PDFs"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'estimate-pdfs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own PDFs"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'estimate-pdfs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own PDFs"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'estimate-pdfs' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add saved_pdfs column to jobs table to track saved PDFs
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS saved_pdf_path TEXT;