-- Add company_id column to pending_invites to link to companies table
ALTER TABLE public.pending_invites ADD COLUMN company_id uuid REFERENCES public.companies(id);

-- Update handle_new_user function to also add user to their assigned company
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  invite_record RECORD;
BEGIN
  -- Check if this user was invited
  SELECT first_name, last_name, id, company_id INTO invite_record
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
  
  -- If invite has a company_id, add user to that company
  IF invite_record.company_id IS NOT NULL THEN
    INSERT INTO public.user_companies (user_id, company_id)
    VALUES (new.id, invite_record.company_id);
  END IF;
  
  -- Mark invite as completed if one exists
  IF invite_record.id IS NOT NULL THEN
    UPDATE public.pending_invites
    SET status = 'completed', completed_at = now()
    WHERE id = invite_record.id;
  END IF;
  
  RETURN new;
END;
$function$;