-- Add policy for unauthenticated users to check if their email was invited
CREATE POLICY "Anyone can check if email was invited" 
ON public.pending_invites 
FOR SELECT 
USING (true);