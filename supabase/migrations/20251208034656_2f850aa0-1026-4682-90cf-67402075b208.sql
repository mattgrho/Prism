-- Fix: Replace overly permissive policy with proper email-based access control
DROP POLICY IF EXISTS "Anyone can check their own invite by email" ON pending_invites;

CREATE POLICY "Users can check their own invite by email"
ON pending_invites FOR SELECT
USING (
  email = (auth.jwt()->>'email')::text
  OR has_role(auth.uid(), 'admin'::app_role)
);