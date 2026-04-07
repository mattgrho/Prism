
-- Master Admin settings table
CREATE TABLE public.master_admin (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.master_admin ENABLE ROW LEVEL SECURITY;

-- Only master admin can view/manage this table
CREATE POLICY "Anyone authenticated can view master admin"
ON public.master_admin FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only master admin can update"
ON public.master_admin FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- Seed the master admin
INSERT INTO public.master_admin (user_id) VALUES ('ea2f4506-cc2c-4434-8ef2-10fdb62da9ac');

-- Admin PINs table
CREATE TABLE public.admin_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  pin_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  is_locked boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_pins ENABLE ROW LEVEL SECURITY;

-- Admins can view/manage their own PIN
CREATE POLICY "Users can view own pin record"
ON public.admin_pins FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can insert own pin"
ON public.admin_pins FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update own pin"
ON public.admin_pins FOR UPDATE
TO authenticated
USING (user_id = auth.uid());

-- Master admin can view and manage all pins (to unlock accounts)
CREATE POLICY "Master admin can view all pins"
ON public.admin_pins FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM master_admin WHERE user_id = auth.uid()));

CREATE POLICY "Master admin can update all pins"
ON public.admin_pins FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM master_admin WHERE user_id = auth.uid()));

-- Edge function to verify PIN server-side
CREATE OR REPLACE FUNCTION public.verify_admin_pin(pin_input text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pin_record RECORD;
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;
  
  SELECT * INTO pin_record FROM admin_pins WHERE user_id = current_user_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'No PIN configured');
  END IF;
  
  IF pin_record.is_locked THEN
    RETURN jsonb_build_object('success', false, 'error', 'Account is locked. Contact Master Admin.', 'locked', true);
  END IF;
  
  IF pin_record.pin_hash = crypt(pin_input, pin_record.pin_hash) THEN
    -- Reset failed attempts on success
    UPDATE admin_pins SET failed_attempts = 0, updated_at = now() WHERE user_id = current_user_id;
    RETURN jsonb_build_object('success', true);
  ELSE
    -- Increment failed attempts
    UPDATE admin_pins 
    SET failed_attempts = pin_record.failed_attempts + 1,
        is_locked = (pin_record.failed_attempts + 1) >= 5,
        updated_at = now()
    WHERE user_id = current_user_id;
    
    IF pin_record.failed_attempts + 1 >= 5 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Too many failed attempts. Account locked.', 'locked', true);
    ELSE
      RETURN jsonb_build_object('success', false, 'error', 'Incorrect PIN', 'attempts_remaining', 5 - (pin_record.failed_attempts + 1));
    END IF;
  END IF;
END;
$$;

-- Function to set/update PIN
CREATE OR REPLACE FUNCTION public.set_admin_pin(new_pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;
  
  IF NOT has_role(current_user_id, 'admin') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not an admin');
  END IF;
  
  IF length(new_pin) != 4 OR new_pin !~ '^\d{4}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'PIN must be exactly 4 digits');
  END IF;
  
  INSERT INTO admin_pins (user_id, pin_hash, failed_attempts, is_locked)
  VALUES (current_user_id, crypt(new_pin, gen_salt('bf')), 0, false)
  ON CONFLICT (user_id)
  DO UPDATE SET pin_hash = crypt(new_pin, gen_salt('bf')), failed_attempts = 0, is_locked = false, updated_at = now();
  
  RETURN jsonb_build_object('success', true);
END;
$$;

-- Function to check if user is master admin
CREATE OR REPLACE FUNCTION public.is_master_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM master_admin WHERE user_id = _user_id);
$$;

-- Function for master admin to unlock accounts
CREATE OR REPLACE FUNCTION public.unlock_admin_account(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_master_admin(auth.uid()) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only Master Admin can unlock accounts');
  END IF;
  
  UPDATE admin_pins SET is_locked = false, failed_attempts = 0, updated_at = now() WHERE user_id = target_user_id;
  
  RETURN jsonb_build_object('success', true);
END;
$$;

-- Function for master admin to transfer title
CREATE OR REPLACE FUNCTION public.transfer_master_admin(new_master_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_master_admin(auth.uid()) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only Master Admin can transfer title');
  END IF;
  
  UPDATE master_admin SET user_id = new_master_user_id WHERE user_id = auth.uid();
  
  RETURN jsonb_build_object('success', true);
END;
$$;

-- Enable pgcrypto for crypt/gen_salt
CREATE EXTENSION IF NOT EXISTS pgcrypto;
