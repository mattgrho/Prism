
CREATE TABLE public.module_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  module text NOT NULL,
  granted_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, module)
);

ALTER TABLE public.module_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Master admin can manage module access"
ON public.module_access
FOR ALL
TO authenticated
USING (is_master_admin(auth.uid()));

CREATE POLICY "Users can view own module access"
ON public.module_access
FOR SELECT
TO authenticated
USING (user_id = auth.uid());
