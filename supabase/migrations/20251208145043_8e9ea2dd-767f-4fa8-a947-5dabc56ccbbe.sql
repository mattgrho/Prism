-- Add email tracking columns to pending_invites
ALTER TABLE public.pending_invites 
ADD COLUMN IF NOT EXISTS email_id TEXT,
ADD COLUMN IF NOT EXISTS email_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS email_status_updated_at TIMESTAMP WITH TIME ZONE;

-- Create index for email_id lookups from webhooks
CREATE INDEX IF NOT EXISTS idx_pending_invites_email_id ON public.pending_invites(email_id);