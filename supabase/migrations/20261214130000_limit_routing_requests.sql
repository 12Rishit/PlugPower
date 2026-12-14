CREATE TABLE public.routing_request_budget (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  minute_start timestamptz NOT NULL,
  minute_count integer NOT NULL,
  day_start date NOT NULL,
  day_count integer NOT NULL
);

ALTER TABLE public.routing_request_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.routing_request_budget FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.consume_routing_budget() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_minute timestamptz := date_trunc('minute', now());
  current_day date := (now() AT TIME ZONE 'UTC')::date;
  allowed boolean;
BEGIN
  INSERT INTO public.routing_request_budget AS budget
    (id, minute_start, minute_count, day_start, day_count)
  VALUES (true, current_minute, 1, current_day, 1)
  ON CONFLICT (id) DO UPDATE SET
    minute_start = current_minute,
    minute_count = CASE WHEN budget.minute_start = current_minute THEN budget.minute_count + 1 ELSE 1 END,
    day_start = current_day,
    day_count = CASE WHEN budget.day_start = current_day THEN budget.day_count + 1 ELSE 1 END
  WHERE (budget.minute_start <> current_minute OR budget.minute_count < 120)
    AND (budget.day_start <> current_day OR budget.day_count < 1000)
  RETURNING true INTO allowed;
  RETURN COALESCE(allowed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_routing_budget() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_routing_budget() TO service_role;
