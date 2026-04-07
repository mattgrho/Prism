-- Add job_id column to kronos_sessions to link chats with projects
ALTER TABLE public.kronos_sessions 
ADD COLUMN job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL;

-- Create index for better query performance
CREATE INDEX idx_kronos_sessions_job_id ON public.kronos_sessions(job_id);