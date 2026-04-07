-- Create companies table
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  city text,
  state text,
  zip text,
  phone text,
  email text,
  website text,
  logo_path text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create user_companies junction table for many-to-many relationship
CREATE TABLE public.user_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, company_id)
);

-- Enable RLS
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_companies ENABLE ROW LEVEL SECURITY;

-- Companies RLS policies (admins can do everything, members can view their companies)
CREATE POLICY "Admins can view all companies" ON public.companies
FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view their companies" ON public.companies
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.user_companies
    WHERE user_companies.company_id = companies.id
    AND user_companies.user_id = auth.uid()
  )
);

CREATE POLICY "Admins can create companies" ON public.companies
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update companies" ON public.companies
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete companies" ON public.companies
FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- User companies RLS policies
CREATE POLICY "Admins can view all user_companies" ON public.user_companies
FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own company memberships" ON public.user_companies
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage user_companies" ON public.user_companies
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete user_companies" ON public.user_companies
FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Trigger for updating updated_at on companies
CREATE TRIGGER update_companies_updated_at
BEFORE UPDATE ON public.companies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for company logos
INSERT INTO storage.buckets (id, name, public) VALUES ('company-logos', 'company-logos', true);

-- Storage policies for company logos
CREATE POLICY "Anyone can view company logos" ON storage.objects
FOR SELECT USING (bucket_id = 'company-logos');

CREATE POLICY "Admins can upload company logos" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'company-logos' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update company logos" ON storage.objects
FOR UPDATE USING (bucket_id = 'company-logos' AND has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete company logos" ON storage.objects
FOR DELETE USING (bucket_id = 'company-logos' AND has_role(auth.uid(), 'admin'));