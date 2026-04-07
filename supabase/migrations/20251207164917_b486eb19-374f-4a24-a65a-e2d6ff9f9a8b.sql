-- Add first_name, last_name, company to pending_invites
ALTER TABLE public.pending_invites 
ADD COLUMN first_name text,
ADD COLUMN last_name text,
ADD COLUMN company text,
ADD COLUMN completed_at timestamp with time zone;

-- Add first_name, last_name to profiles table
ALTER TABLE public.profiles 
ADD COLUMN first_name text,
ADD COLUMN last_name text;

-- Update handle_new_user function to copy name from pending_invites if available
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  invite_record RECORD;
BEGIN
  -- Check if this user was invited
  SELECT first_name, last_name, id INTO invite_record
  FROM public.pending_invites
  WHERE email = new.email AND status = 'pending'
  LIMIT 1;
  
  -- Insert profile with name from invite if available
  INSERT INTO public.profiles (id, email, first_name, last_name)
  VALUES (
    new.id, 
    new.email,
    COALESCE(invite_record.first_name, new.raw_user_meta_data ->> 'first_name'),
    COALESCE(invite_record.last_name, new.raw_user_meta_data ->> 'last_name')
  );
  
  -- Mark invite as completed if one exists
  IF invite_record.id IS NOT NULL THEN
    UPDATE public.pending_invites
    SET status = 'completed', completed_at = now()
    WHERE id = invite_record.id;
  END IF;
  
  RETURN new;
END;
$$;