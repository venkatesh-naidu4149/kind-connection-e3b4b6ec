-- Add pickup capacity to schedules
ALTER TABLE public.schedules ADD COLUMN IF NOT EXISTS pickup_capacity_kg numeric NOT NULL DEFAULT 100;

-- Junction table: which waste categories each collector accepts
CREATE TABLE public.collector_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collector_id uuid NOT NULL REFERENCES public.collectors(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.waste_categories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (collector_id, category_id)
);

ALTER TABLE public.collector_categories ENABLE ROW LEVEL SECURITY;

-- Anyone can view
CREATE POLICY "Anyone can view collector categories"
  ON public.collector_categories FOR SELECT TO public USING (true);

-- Collectors can manage their own
CREATE POLICY "Collectors can manage their categories"
  ON public.collector_categories FOR INSERT TO public
  WITH CHECK (collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid()));

CREATE POLICY "Collectors can delete their categories"
  ON public.collector_categories FOR DELETE TO public
  USING (collector_id IN (SELECT id FROM public.collectors WHERE user_id = auth.uid()));