-- Add first_login_at field to profiles to track first login
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS first_login_at timestamp with time zone DEFAULT NULL;