-- Add is_active column to profiles table (default true so existing users are unaffected)
ALTER TABLE public.profiles ADD COLUMN is_active boolean NOT NULL DEFAULT true;
