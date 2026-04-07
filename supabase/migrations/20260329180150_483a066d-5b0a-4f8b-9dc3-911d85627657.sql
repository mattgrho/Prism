CREATE TABLE public.brochure_downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_name text NOT NULL,
  file_name text NOT NULL,
  downloaded_at timestamptz NOT NULL DEFAULT now(),
  referrer text NULL
);

ALTER TABLE public.brochure_downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert brochure downloads"
  ON public.brochure_downloads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can view brochure downloads"
  ON public.brochure_downloads FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));