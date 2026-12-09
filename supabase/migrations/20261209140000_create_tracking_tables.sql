CREATE TABLE public.charging_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  station text NOT NULL CHECK (length(trim(station)) BETWEEN 1 AND 200),
  session_date date NOT NULL,
  duration_min integer NOT NULL CHECK (duration_min > 0 AND duration_min <= 10080),
  energy_kwh numeric(10,2) NOT NULL CHECK (energy_kwh > 0),
  cost_inr numeric(12,2) NOT NULL CHECK (cost_inr >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.fame_benefits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  description text NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 200),
  amount_inr numeric(12,2) NOT NULL CHECK (amount_inr >= 0),
  status text NOT NULL CHECK (status IN ('applied', 'approved', 'received', 'rejected')),
  record_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.charging_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fame_benefits ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.charging_sessions, public.fame_benefits TO authenticated;

CREATE POLICY "Users manage own charging sessions" ON public.charging_sessions
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own benefits" ON public.fame_benefits
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX charging_sessions_user_date_idx ON public.charging_sessions (user_id, session_date DESC);
CREATE INDEX fame_benefits_user_date_idx ON public.fame_benefits (user_id, record_date DESC);
