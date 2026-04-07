INSERT INTO storage.buckets (id, name, public)
VALUES ('platform-documents', 'platform-documents', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can view platform documents"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'platform-documents');