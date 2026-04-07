
-- Add property_photo_path columns
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS property_photo_path text;
ALTER TABLE public.retail_proposals ADD COLUMN IF NOT EXISTS property_photo_path text;

-- Create property-photos storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('property-photos', 'property-photos', false)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for property-photos bucket
CREATE POLICY "Users can upload their own property photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own property photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own property photos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own property photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'property-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
