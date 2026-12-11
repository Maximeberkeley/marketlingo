-- Advent calendar in the Shop (founder Dec 6): one door a day from December 12 to 24, 2026. A door gives XP to
-- spend, or an item; the last door gives the Angel wings and the Sun diamond necklace. A missed door can still
-- be opened on any later day until the calendar closes after December 24. Doors open only on a day the learner
-- has finished a lesson (founder Dec 10): the calendar rewards the daily habit, not just opening the app.
-- Schema half of 0080 (run first, then 0080b_advent_calendar_data.sql). Safe to run again.

-- ── Doors and what each learner has opened ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.advent_doors (
  calendar text NOT NULL,
  day date NOT NULL,
  -- XP to spend (a gift: it never moves XP earned, races, the crown or levels)
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  -- cosmetics or a Streak Freeze, by shop_items id
  items text[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (calendar, day)
);
ALTER TABLE public.advent_doors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.advent_doors FROM anon, authenticated;
GRANT SELECT ON public.advent_doors TO authenticated;
GRANT ALL ON public.advent_doors TO service_role;
DROP POLICY IF EXISTS "Advent doors are readable" ON public.advent_doors;
CREATE POLICY "Advent doors are readable" ON public.advent_doors FOR SELECT TO authenticated USING (true);

CREATE TABLE IF NOT EXISTS public.advent_opened (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  calendar text NOT NULL,
  day date NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  -- what the door gave this learner: {"xp": 150, "items": ["halo"], "swapped": ["halo"]}
  got jsonb NOT NULL DEFAULT '{}'::jsonb,
  PRIMARY KEY (user_id, calendar, day)
);
ALTER TABLE public.advent_opened ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.advent_opened FROM anon, authenticated;
GRANT SELECT ON public.advent_opened TO authenticated;
GRANT ALL ON public.advent_opened TO service_role;
DROP POLICY IF EXISTS "Learners read their own doors" ON public.advent_opened;
CREATE POLICY "Learners read their own doors" ON public.advent_opened FOR SELECT TO authenticated USING (user_id = auth.uid());

-- The calendar's XP is written to the spend ledger against a shop row of its own.
ALTER TABLE public.shop_items DROP CONSTRAINT IF EXISTS shop_items_kind_check;
ALTER TABLE public.shop_items ADD CONSTRAINT shop_items_kind_check
  CHECK (kind IN ('cosmetic', 'freeze', 'powerup', 'perk', 'bundle', 'gift'));

-- ── Calendar-only items are never bought and never granted by a rewards check ─
-- An item whose requirements carry "advent" comes from a calendar door only.
CREATE OR REPLACE FUNCTION public.shop_unmet_requirement(p_user uuid, p_req jsonb)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_cases integer;
BEGIN
  IF p_req IS NULL OR p_req = '{}'::jsonb THEN RETURN NULL; END IF;
  -- granted elsewhere (live standings, month close, a calendar door), never by a check or a purchase
  IF p_req ? 'crown_live' THEN RETURN 'crown_live'; END IF;
  IF p_req ? 'crown_keepsake' THEN RETURN 'crown_keepsake'; END IF;
  IF p_req ? 'advent' THEN RETURN 'advent'; END IF;
  IF p_req ? 'min_streak_days' AND COALESCE((SELECT MAX(longest_streak) FROM public.user_progress WHERE user_id = p_user), 0)
       < (p_req->>'min_streak_days')::integer THEN RETURN 'min_streak_days'; END IF;
  IF p_req ? 'min_xp_earned' AND public.shop_xp_earned(p_user) < (p_req->>'min_xp_earned')::integer THEN RETURN 'min_xp_earned'; END IF;
  IF p_req ? 'min_lessons_completed' AND COALESCE((SELECT MAX(cardinality(completed_stacks)) FROM public.user_progress WHERE user_id = p_user), 0)
       < (p_req->>'min_lessons_completed')::integer THEN RETURN 'min_lessons_completed'; END IF;
  IF p_req ? 'weekly_case_submitted_count' OR p_req ? 'requires_weekly_case_submission' THEN
    SELECT count(*) INTO v_cases FROM public.weekly_case_submissions WHERE user_id = p_user AND status = 'submitted';
    IF p_req ? 'weekly_case_submitted_count' AND v_cases < (p_req->>'weekly_case_submitted_count')::integer THEN RETURN 'weekly_case_submitted_count'; END IF;
    IF (p_req->>'requires_weekly_case_submission')::boolean IS TRUE AND v_cases < 1 THEN RETURN 'requires_weekly_case_submission'; END IF;
  END IF;
  IF (p_req->>'weekly_case_top3')::boolean IS TRUE AND NOT public.shop_weekly_case_top3(p_user) THEN RETURN 'weekly_case_top3'; END IF;
  IF p_req ? 'weekly_podium_first_count' AND (SELECT count(*) FROM public.weekly_case_placements wp WHERE wp.user_id = p_user AND wp.rank = 1 AND wp.board_size >= 3)
       < (p_req->>'weekly_podium_first_count')::integer THEN RETURN 'weekly_podium_first_count'; END IF;
  IF p_req ? 'weekly_podium_second_count' AND (SELECT count(*) FROM public.weekly_case_placements wp WHERE wp.user_id = p_user AND wp.rank = 2 AND wp.board_size >= 3)
       < (p_req->>'weekly_podium_second_count')::integer THEN RETURN 'weekly_podium_second_count'; END IF;
  IF p_req ? 'weekly_podium_third_count' AND (SELECT count(*) FROM public.weekly_case_placements wp WHERE wp.user_id = p_user AND wp.rank = 3 AND wp.board_size >= 3)
       < (p_req->>'weekly_podium_third_count')::integer THEN RETURN 'weekly_podium_third_count'; END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.shop_unmet_requirement(uuid, jsonb) FROM anon, authenticated, public;

-- ── Open a door ──────────────────────────────────────────────────────────────
-- A door opens from the first moment its date exists anywhere (UTC+14) and stays open until the calendar's
-- last date has ended everywhere (UTC-12), so nobody is early or late because of their time zone and a missed
-- door can be caught up. Each door opens once per learner.
-- An item the learner already owns turns into its shop price in XP (a third Streak Freeze into the price of
-- one), so nobody loses a door to something they bought earlier.
-- p_today is the learner's own calendar day (the phone's date, as daily_completions stores it). It must be a
-- date that exists somewhere on Earth right now, and a lesson must be finished on it, in any industry.
DROP FUNCTION IF EXISTS public.shop_advent_open(text, date);
CREATE OR REPLACE FUNCTION public.shop_advent_open(p_calendar text, p_day date, p_today date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_door public.advent_doors%ROWTYPE;
  v_last date;
  v_xp integer;
  v_id text;
  v_item public.shop_items%ROWTYPE;
  v_held integer;
  v_items text[] := '{}';
  v_swapped text[] := '{}';
  v_got jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT * INTO v_door FROM public.advent_doors WHERE calendar = p_calendar AND day = p_day;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.shop_items WHERE id = p_calendar AND kind = 'gift' AND status = 'live') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unavailable');
  END IF;
  SELECT max(day) INTO v_last FROM public.advent_doors WHERE calendar = p_calendar;
  IF now() < (p_day::timestamp AT TIME ZONE 'Etc/GMT-14') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_yet', 'day', p_day);
  END IF;
  IF now() >= ((v_last + 1)::timestamp AT TIME ZONE 'Etc/GMT+12') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ended');
  END IF;
  IF p_today IS NULL OR p_day > p_today
     OR p_today < (now() AT TIME ZONE 'Etc/GMT+12')::date OR p_today > (now() AT TIME ZONE 'Etc/GMT-14')::date THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_yet', 'day', p_day);
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('shop:' || v_user::text));
  SELECT got INTO v_got FROM public.advent_opened WHERE user_id = v_user AND calendar = p_calendar AND day = p_day;
  IF FOUND THEN RETURN jsonb_build_object('ok', true, 'opened', false, 'day', p_day, 'got', v_got); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.daily_completions dc
                 WHERE dc.user_id = v_user AND dc.completion_date = p_today AND dc.lesson_completed) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'lesson_first', 'day', p_day);
  END IF;

  v_xp := v_door.xp;
  FOREACH v_id IN ARRAY v_door.items LOOP
    SELECT * INTO v_item FROM public.shop_items WHERE id = v_id;
    IF NOT FOUND THEN CONTINUE; END IF;
    SELECT COALESCE(qty, 0) INTO v_held FROM public.user_inventory WHERE user_id = v_user AND item_id = v_id;
    v_held := COALESCE(v_held, 0);
    IF v_item.kind = 'freeze' THEN
      IF v_held >= 2 THEN
        v_xp := v_xp + COALESCE(v_item.price, 0); v_swapped := v_swapped || v_id;
      ELSE
        INSERT INTO public.user_inventory (user_id, item_id, qty, source) VALUES (v_user, v_id, 1, 'gift')
        ON CONFLICT (user_id, item_id) DO UPDATE SET qty = public.user_inventory.qty + 1;
        v_items := v_items || v_id;
      END IF;
    ELSIF v_held > 0 THEN
      v_xp := v_xp + COALESCE(v_item.price, (v_item.meta->>'value')::integer, 0); v_swapped := v_swapped || v_id;
    ELSE
      INSERT INTO public.user_inventory (user_id, item_id, qty, source, seen_at) VALUES (v_user, v_id, 1, 'gift', now())
      ON CONFLICT (user_id, item_id) DO UPDATE SET qty = GREATEST(public.user_inventory.qty, 1);
      v_items := v_items || v_id;
    END IF;
  END LOOP;

  IF v_xp > 0 THEN
    INSERT INTO public.spend_ledger (user_id, item_id, amount, idem_key, reason)
    VALUES (v_user, p_calendar, -v_xp, md5('advent:' || p_calendar || ':' || p_day::text || ':' || v_user::text)::uuid, 'gift')
    ON CONFLICT (user_id, idem_key) DO NOTHING;
  END IF;
  v_got := jsonb_build_object('xp', v_xp, 'items', to_jsonb(v_items), 'swapped', to_jsonb(v_swapped));
  INSERT INTO public.advent_opened (user_id, calendar, day, got) VALUES (v_user, p_calendar, p_day, v_got);
  RETURN jsonb_build_object('ok', true, 'opened', true, 'day', p_day, 'got', v_got);
END $$;
REVOKE ALL ON FUNCTION public.shop_advent_open(text, date, date) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shop_advent_open(text, date, date) TO authenticated;

-- The doors this learner has opened, oldest first.
CREATE OR REPLACE FUNCTION public.shop_advent_state(p_calendar text)
RETURNS TABLE(day date, got jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT o.day, o.got FROM public.advent_opened o
  WHERE o.user_id = auth.uid() AND o.calendar = p_calendar ORDER BY o.day;
$$;
REVOKE ALL ON FUNCTION public.shop_advent_state(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shop_advent_state(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
