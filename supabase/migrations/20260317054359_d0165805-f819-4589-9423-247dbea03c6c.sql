
CREATE TABLE public.email_leads (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.email_leads ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (public landing page capture)
CREATE POLICY "Anyone can insert email leads"
ON public.email_leads
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Only admins can view
CREATE POLICY "Admins can view email leads"
ON public.email_leads
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
