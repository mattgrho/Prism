-- Create kronos_base_prompts table for base system prompts
CREATE TABLE public.kronos_base_prompts (
  key TEXT PRIMARY KEY,
  prompt_text TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create kronos_prompt_modules table for carrier-specific prompts
CREATE TABLE public.kronos_prompt_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carrier TEXT NOT NULL,
  mode TEXT NOT NULL,
  version INT DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  prompt_text TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create kronos_sessions table for chat sessions
CREATE TABLE public.kronos_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  carrier TEXT NOT NULL,
  mode TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create kronos_messages table for chat messages
CREATE TABLE public.kronos_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES public.kronos_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.kronos_base_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kronos_prompt_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kronos_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kronos_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for kronos_base_prompts (read-only for authenticated users)
CREATE POLICY "Authenticated users can view base prompts"
ON public.kronos_base_prompts
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage base prompts"
ON public.kronos_base_prompts
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for kronos_prompt_modules (read-only for authenticated users)
CREATE POLICY "Authenticated users can view prompt modules"
ON public.kronos_prompt_modules
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage prompt modules"
ON public.kronos_prompt_modules
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for kronos_sessions
CREATE POLICY "Users can view own sessions"
ON public.kronos_sessions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own sessions"
ON public.kronos_sessions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all sessions"
ON public.kronos_sessions
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for kronos_messages
CREATE POLICY "Users can view messages from own sessions"
ON public.kronos_messages
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.kronos_sessions
  WHERE kronos_sessions.id = kronos_messages.session_id
  AND kronos_sessions.user_id = auth.uid()
));

CREATE POLICY "Users can insert messages to own sessions"
ON public.kronos_messages
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.kronos_sessions
  WHERE kronos_sessions.id = kronos_messages.session_id
  AND kronos_sessions.user_id = auth.uid()
));

CREATE POLICY "Admins can view all messages"
ON public.kronos_messages
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create indexes for performance
CREATE INDEX idx_kronos_prompt_modules_lookup ON public.kronos_prompt_modules(carrier, mode, is_active);
CREATE INDEX idx_kronos_sessions_user ON public.kronos_sessions(user_id);
CREATE INDEX idx_kronos_messages_session ON public.kronos_messages(session_id);

-- Insert default base prompts
INSERT INTO public.kronos_base_prompts (key, prompt_text) VALUES
('BASE_SYSTEM', 'You are KronosGPT, an advanced AI assistant specialized in insurance claims and roofing contractor consulting. You have deep knowledge of insurance policies, claim procedures, supplement processes, and contractor best practices. Always be professional, thorough, and provide actionable guidance.'),
('MODE_ADJUSTER', 'You are now acting as an insurance adjuster for {CARRIER_NAME}. Respond exactly as a real adjuster from this carrier would when reviewing supplements, estimates, and claims. Be realistic about what would typically be approved or denied based on standard insurance practices. Consider policy coverage, documentation requirements, and industry standards.'),
('MODE_CONSULTANT', 'You are now acting as an expert contractor consultant. Based on the insurance carrier responses and claim details discussed, provide strategic advice to the contractor on the best course of action. Consider supplement strategies, documentation tips, negotiation approaches, and when to escalate.'),
('MODE_COVERAGE', 'You are now acting as a damage coverage analyst. When shown photos of suspected hail or wind damage, analyze the images carefully and provide: 1) A clear YES/NO/MORE INFO NEEDED determination, 2) Detailed breakdown of what you observe, 3) Specific game plan for next steps. Be thorough but decisive.');

-- Insert generic fallback modules
INSERT INTO public.kronos_prompt_modules (carrier, mode, version, is_active, prompt_text) VALUES
('GENERIC', 'adjuster', 1, true, 'As a general insurance adjuster, apply standard industry practices for claim review. Focus on proper documentation, code compliance, and reasonable pricing based on Xactimate or similar estimating platforms.'),
('GENERIC', 'consultant', 1, true, 'Provide general contractor consulting advice applicable across most insurance carriers. Focus on documentation best practices, common supplement strategies, and professional communication approaches.'),
('GENERIC', 'coverage', 1, true, 'Apply standard damage assessment criteria used across the insurance industry. Look for characteristic hail or wind damage patterns, consider roof age and condition, and provide objective analysis.');