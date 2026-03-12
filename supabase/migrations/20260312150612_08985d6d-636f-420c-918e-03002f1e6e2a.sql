-- Create user type enum
CREATE TYPE public.user_type AS ENUM ('resident', 'collector');

-- Create request status enum
CREATE TYPE public.request_status AS ENUM ('pending', 'scheduled', 'completed', 'cancelled');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  address TEXT,
  phone TEXT,
  user_type user_type NOT NULL DEFAULT 'resident',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Create waste_categories table (public read)
CREATE TABLE public.waste_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.waste_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view waste categories" ON public.waste_categories FOR SELECT USING (true);

-- Create collectors table
CREATE TABLE public.collectors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  area TEXT,
  available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.collectors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view collectors" ON public.collectors FOR SELECT USING (true);
CREATE POLICY "Collectors can update their own record" ON public.collectors FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Collectors can insert their own record" ON public.collectors FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create waste_requests table
CREATE TABLE public.waste_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.waste_categories(id),
  description TEXT,
  address TEXT NOT NULL,
  status request_status NOT NULL DEFAULT 'pending',
  collector_id UUID REFERENCES public.collectors(id),
  scheduled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.waste_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own requests" ON public.waste_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create requests" ON public.waste_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own requests" ON public.waste_requests FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Collectors can view assigned requests" ON public.waste_requests FOR SELECT USING (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);
CREATE POLICY "Collectors can update assigned requests" ON public.waste_requests FOR UPDATE USING (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);

-- Create schedules table
CREATE TABLE public.schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  collector_id UUID NOT NULL REFERENCES public.collectors(id) ON DELETE CASCADE,
  day_of_week INT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  area TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view schedules" ON public.schedules FOR SELECT USING (true);
CREATE POLICY "Collectors can manage their schedules" ON public.schedules FOR INSERT WITH CHECK (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);
CREATE POLICY "Collectors can update their schedules" ON public.schedules FOR UPDATE USING (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);

-- Create reports table
CREATE TABLE public.reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.waste_requests(id) ON DELETE CASCADE,
  collector_id UUID NOT NULL REFERENCES public.collectors(id),
  notes TEXT,
  weight_kg NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view reports for their requests" ON public.reports FOR SELECT USING (
  request_id IN (SELECT id FROM public.waste_requests WHERE user_id = auth.uid())
);
CREATE POLICY "Collectors can view their reports" ON public.reports FOR SELECT USING (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);
CREATE POLICY "Collectors can create reports" ON public.reports FOR INSERT WITH CHECK (
  collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid())
);

-- Trigger function for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_collectors_updated_at BEFORE UPDATE ON public.collectors FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_waste_requests_updated_at BEFORE UPDATE ON public.waste_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();