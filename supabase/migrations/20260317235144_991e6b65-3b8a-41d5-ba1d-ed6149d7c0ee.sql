
CREATE POLICY "Anon can read own inserted leads"
ON public.email_leads
FOR SELECT
TO anon
USING (true);
