
DROP POLICY IF EXISTS "Anyone can insert email leads" ON public.email_leads;

CREATE POLICY "Anyone can insert email leads"
ON public.email_leads
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
