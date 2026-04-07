-- Allow master admin to delete profiles (needed for user deletion via edge function with service role)
-- The edge function uses service role key so RLS is bypassed, but let's also add explicit policies for safety

-- Add DELETE policy for profiles for master admin
CREATE POLICY "Master admin can delete profiles"
ON public.profiles
FOR DELETE
USING (is_master_admin(auth.uid()));

-- Add DELETE policy for admin_pins for service role (already bypassed, but good practice)
-- admin_pins doesn't have a delete policy, add one for master admin
CREATE POLICY "Master admin can delete admin pins"
ON public.admin_pins
FOR DELETE
USING (is_master_admin(auth.uid()));

-- Add DELETE policy for pending_invites for master admin  
CREATE POLICY "Master admin can delete pending invites"
ON public.pending_invites
FOR DELETE
USING (is_master_admin(auth.uid()));

-- Allow master admin to delete companies (already exists via admin policy, but explicit)
CREATE POLICY "Master admin can delete companies"
ON public.companies
FOR DELETE
USING (is_master_admin(auth.uid()));
