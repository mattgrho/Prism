
CREATE TABLE public.compliance_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES public.kronos_sessions(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  warning_type text NOT NULL,
  trigger_content text,
  carrier text,
  mode text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.compliance_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all compliance logs"
  ON public.compliance_audit_log
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Service role can insert compliance logs"
  ON public.compliance_audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX idx_compliance_audit_session ON public.compliance_audit_log(session_id);
CREATE INDEX idx_compliance_audit_user ON public.compliance_audit_log(user_id);
CREATE INDEX idx_compliance_audit_type ON public.compliance_audit_log(warning_type);
