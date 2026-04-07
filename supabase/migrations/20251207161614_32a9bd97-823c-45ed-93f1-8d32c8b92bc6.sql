-- Allow admins to delete pending invites (for cancellation)
CREATE POLICY "Admins can delete invites"
ON public.pending_invites
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));