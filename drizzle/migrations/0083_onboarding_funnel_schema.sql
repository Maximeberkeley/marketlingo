-- First-open funnel: what a phone does before it has an account.
-- analytics_events needs a signed-in user, and since 1.2.4 the first lesson comes before sign-up,
-- so every download that tries the app and leaves was invisible. funnel_events takes events from
-- a random install id (no name, email or device identifier), anonymous or signed in; a phone that
-- signs up then claims its own earlier rows. Schema only, safe to run twice.

CREATE TABLE IF NOT EXISTS public.funnel_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  install_id uuid NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event text NOT NULL CHECK (char_length(event) BETWEEN 1 AND 64),
  step text CHECK (step IS NULL OR char_length(step) <= 32),
  properties jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(properties) <= 2048),
  app_version text CHECK (app_version IS NULL OR char_length(app_version) <= 32),
  platform text CHECK (platform IS NULL OR char_length(platform) <= 16),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_install_time ON public.funnel_events (install_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_funnel_events_event_time ON public.funnel_events (event, occurred_at);
CREATE INDEX IF NOT EXISTS idx_funnel_events_user ON public.funnel_events (user_id) WHERE user_id IS NOT NULL;

ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;

-- Phones may only add rows: never read, change or delete them. A signed-in phone may only write its own id.
REVOKE ALL ON public.funnel_events FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.funnel_events TO anon, authenticated;
GRANT ALL ON public.funnel_events TO service_role;

DROP POLICY IF EXISTS "Phones add funnel events" ON public.funnel_events;
CREATE POLICY "Phones add funnel events" ON public.funnel_events
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- After sign-up or sign-in, the phone attaches its anonymous rows to the account.
CREATE OR REPLACE FUNCTION public.funnel_claim_install(p_install_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH claimed AS (
    UPDATE public.funnel_events
       SET user_id = auth.uid()
     WHERE install_id = p_install_id
       AND user_id IS NULL
       AND auth.uid() IS NOT NULL
    RETURNING 1
  )
  SELECT count(*)::integer FROM claimed;
$$;

REVOKE ALL ON FUNCTION public.funnel_claim_install(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.funnel_claim_install(uuid) TO authenticated;

-- How many installs reach each milestone, by the week they first opened the app.
-- Read with the service role only (dashboards, Power BI); phones cannot see it.
CREATE OR REPLACE VIEW public.funnel_onboarding_weekly
WITH (security_invoker = true) AS
WITH installs AS (
  SELECT install_id, min(occurred_at) AS first_seen
  FROM public.funnel_events
  GROUP BY install_id
), reached AS (
  SELECT DISTINCT install_id,
         CASE WHEN event = 'onboarding_step' THEN 'step_' || coalesce(step, 'unknown') ELSE event END AS milestone
  FROM public.funnel_events
)
SELECT date_trunc('week', i.first_seen)::date AS cohort_week,
       r.milestone,
       count(*)::integer AS installs
FROM reached r
JOIN installs i USING (install_id)
GROUP BY 1, 2;

REVOKE ALL ON public.funnel_onboarding_weekly FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.funnel_onboarding_weekly TO service_role;
