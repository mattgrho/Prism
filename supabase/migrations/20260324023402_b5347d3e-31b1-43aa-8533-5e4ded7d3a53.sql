
-- Beta invites table
CREATE TABLE public.beta_invites (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  email text NOT NULL,
  modules text[] NOT NULL DEFAULT '{"extracta"}',
  expires_at timestamptz NOT NULL,
  invite_token text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  status text NOT NULL DEFAULT 'pending',
  invited_by text NOT NULL DEFAULT 'mattg@linearroofing.com',
  accepted_at timestamptz,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE public.beta_invites ENABLE ROW LEVEL SECURITY;

-- Admin full access (using admin email)
CREATE POLICY "Admin full access to beta_invites"
ON public.beta_invites
FOR ALL
USING (
  (SELECT email FROM auth.users WHERE id = auth.uid()) = 'mattg@linearroofing.com'
);

-- Users can read their own invite
CREATE POLICY "Users can read own beta invite"
ON public.beta_invites
FOR SELECT
USING (
  user_id = auth.uid() 
  OR email = (SELECT email FROM auth.users WHERE id = auth.uid())
);
