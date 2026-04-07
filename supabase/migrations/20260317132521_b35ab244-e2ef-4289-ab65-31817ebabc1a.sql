
DROP POLICY IF EXISTS "Admins can view email leads" ON public.email_leads;

CREATE POLICY "Admins can view email leads"
ON public.email_leads
FOR SELECT
TO authenticated
USING (auth.email() = 'mattg@godfreyhnc.com');
