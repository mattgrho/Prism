-- Drop the dangerous policy that exposes all invitation data publicly
DROP POLICY IF EXISTS "Anyone can check if email was invited" ON public.pending_invites;

-- Create a secure RPC function that only checks if an email has a pending invite
-- Returns boolean only, doesn't expose any other fields
CREATE OR REPLACE FUNCTION public.check_invite_exists(check_email text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM pending_invites
    WHERE email ILIKE check_email AND status = 'pending'
  );
$$;

-- Grant execute permission to anon and authenticated users
GRANT EXECUTE ON FUNCTION public.check_invite_exists(text) TO anon;
GRANT EXECUTE ON FUNCTION public.check_invite_exists(text) TO authenticated;