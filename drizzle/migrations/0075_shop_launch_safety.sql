-- Not in the journal: Lovable's tool runs the journaled 0075a/0075b halves instead. Kept as one readable file.
-- Shop launch safety (Dec 7 launch). The server now refuses to sell anything the phone cannot draw: a cosmetic
-- without art_ready (or hidden) and any set with a piece like that answer 'coming_soon', the same as the phone.
-- Perks stay waitlist-only (shop_purchase already refuses kind 'perk'). The team can read every waitlist request
-- in admin.perk_requests and the totals in admin.perk_waitlist_totals (not reachable from the app).
-- Lovable: run 0075a_*_schema.sql then 0075b_*_data.sql instead of this file (same statements, split by kind).
-- Safe to run again.

-- ── Selling only what can be shown ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.shop_purchase(p_item_id text, p_idem_key uuid, p_deal_date date DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_user uuid := auth.uid();
  v_item public.shop_items%ROWTYPE;
  v_price integer;
  v_deal integer;
  v_held integer;
  v_unmet text;
  v_balance integer;
  v_ledger uuid;
  v_part text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF EXISTS (SELECT 1 FROM public.spend_ledger WHERE user_id = v_user AND idem_key = p_idem_key) THEN
    SELECT balance INTO v_balance FROM public.shop_balance();
    RETURN jsonb_build_object('ok', true, 'replay', true, 'item_id', p_item_id, 'balance', v_balance);
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('shop:' || v_user::text));

  SELECT * INTO v_item FROM public.shop_items WHERE id = p_item_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF v_item.status <> 'live' THEN RETURN jsonb_build_object('ok', false, 'error', 'coming_soon'); END IF;
  IF v_item.acquisition <> 'purchase' OR v_item.price IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'earn_only'); END IF;
  IF v_item.kind NOT IN ('cosmetic', 'freeze', 'bundle') THEN RETURN jsonb_build_object('ok', false, 'error', 'coming_soon'); END IF;
  IF v_item.stock_left IS NOT NULL AND v_item.stock_left <= 0 THEN RETURN jsonb_build_object('ok', false, 'error', 'sold_out'); END IF;
  -- Only what the phone can draw is sold: an undrawn or hidden piece is Coming soon, and a set is sold only
  -- when every piece in it is live, drawn and not hidden.
  IF v_item.kind = 'cosmetic' AND (NOT v_item.art_ready OR v_item.hidden) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'coming_soon');
  END IF;
  IF v_item.kind = 'bundle' AND (
    jsonb_array_length(COALESCE(v_item.meta->'items', '[]'::jsonb)) = 0
    OR EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(v_item.meta->'items') x(id)
      LEFT JOIN public.shop_items p ON p.id = x.id
      WHERE p.id IS NULL OR p.kind <> 'cosmetic' OR p.status <> 'live' OR NOT p.art_ready OR p.hidden
    )
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'coming_soon');
  END IF;

  IF v_item.kind = 'cosmetic' AND EXISTS (SELECT 1 FROM public.user_inventory WHERE user_id = v_user AND item_id = p_item_id AND qty > 0) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'owned');
  END IF;
  IF v_item.kind = 'bundle' AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(v_item.meta->'items') x(id)
    WHERE NOT EXISTS (SELECT 1 FROM public.user_inventory ui WHERE ui.user_id = v_user AND ui.item_id = x.id AND ui.qty > 0)
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'owned');
  END IF;
  IF v_item.kind = 'freeze' THEN
    SELECT COALESCE(qty, 0) INTO v_held FROM public.user_inventory WHERE user_id = v_user AND item_id = p_item_id;
    IF COALESCE(v_held, 0) >= 2 THEN RETURN jsonb_build_object('ok', false, 'error', 'max_held'); END IF;
  END IF;

  v_unmet := public.shop_unmet_requirement(v_user, v_item.requirements);
  IF v_unmet IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'requirement_not_met', 'requirement', v_unmet); END IF;

  v_price := v_item.price;
  IF p_deal_date IS NOT NULL AND p_deal_date BETWEEN (now() AT TIME ZONE 'UTC')::date - 1 AND (now() AT TIME ZONE 'UTC')::date + 1 THEN
    SELECT price INTO v_deal FROM public.shop_deals WHERE deal_date = p_deal_date AND item_id = p_item_id;
    IF v_deal IS NOT NULL THEN v_price := LEAST(v_price, v_deal); END IF;
  END IF;

  SELECT balance INTO v_balance FROM public.shop_balance();
  IF COALESCE(v_balance, 0) < v_price THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_enough', 'balance', COALESCE(v_balance, 0), 'price', v_price);
  END IF;

  INSERT INTO public.spend_ledger (user_id, item_id, amount, idem_key, reason)
  VALUES (v_user, p_item_id, v_price, p_idem_key, CASE WHEN v_deal IS NOT NULL THEN 'deal' ELSE 'purchase' END)
  RETURNING id INTO v_ledger;

  IF v_item.kind = 'freeze' THEN
    INSERT INTO public.user_inventory (user_id, item_id, qty, source) VALUES (v_user, p_item_id, 1, 'purchase')
    ON CONFLICT (user_id, item_id) DO UPDATE SET qty = public.user_inventory.qty + 1;
  ELSIF v_item.kind = 'bundle' THEN
    FOR v_part IN SELECT jsonb_array_elements_text(v_item.meta->'items') LOOP
      INSERT INTO public.user_inventory (user_id, item_id, qty, source, seen_at) VALUES (v_user, v_part, 1, 'purchase', now())
      ON CONFLICT (user_id, item_id) DO NOTHING;
    END LOOP;
  ELSE
    INSERT INTO public.user_inventory (user_id, item_id, qty, source, seen_at) VALUES (v_user, p_item_id, 1, 'purchase', now())
    ON CONFLICT (user_id, item_id) DO UPDATE SET qty = GREATEST(public.user_inventory.qty, 1);
  END IF;
  IF v_item.stock_left IS NOT NULL THEN UPDATE public.shop_items SET stock_left = stock_left - 1 WHERE id = p_item_id; END IF;

  RETURN jsonb_build_object('ok', true, 'item_id', p_item_id, 'price', v_price, 'balance', v_balance - v_price, 'ledger_id', v_ledger);
END $$;
REVOKE ALL ON FUNCTION public.shop_purchase(text, uuid, date) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shop_purchase(text, uuid, date) TO authenticated;

-- ── Perk waitlist requests, for the team ─────────────────────────────────────
-- The admin schema is not exposed to the app's API: only the dashboard / SQL editor (service role) reads it.
-- Email shows only for learners who agreed to be emailed about the perk (consent_email).
CREATE SCHEMA IF NOT EXISTS admin;
REVOKE ALL ON SCHEMA admin FROM PUBLIC;
REVOKE ALL ON SCHEMA admin FROM anon, authenticated;
GRANT USAGE ON SCHEMA admin TO service_role;

CREATE OR REPLACE VIEW admin.perk_requests AS
SELECT
  si.name AS perk,
  w.item_id AS perk_id,
  row_number() OVER (PARTITION BY w.item_id ORDER BY w.created_at) AS place_in_line,
  w.created_at AS joined_at,
  p.display_name,
  p.friend_code,
  p.selected_market AS industry,
  w.consent_email AS ok_to_email,
  CASE WHEN w.consent_email THEN u.email END AS email,
  w.user_id
FROM public.perk_waitlist w
JOIN public.shop_items si ON si.id = w.item_id
LEFT JOIN public.profiles p ON p.id = w.user_id
LEFT JOIN auth.users u ON u.id = w.user_id;
REVOKE ALL ON admin.perk_requests FROM PUBLIC;
REVOKE ALL ON admin.perk_requests FROM anon, authenticated;
GRANT SELECT ON admin.perk_requests TO service_role;

CREATE OR REPLACE VIEW admin.perk_waitlist_totals AS
SELECT si.name AS perk, si.id AS perk_id,
       count(w.user_id) AS people,
       count(w.user_id) FILTER (WHERE w.consent_email) AS ok_to_email,
       max(w.created_at) AS latest
FROM public.shop_items si
LEFT JOIN public.perk_waitlist w ON w.item_id = si.id
WHERE si.kind = 'perk'
GROUP BY si.name, si.id;
REVOKE ALL ON admin.perk_waitlist_totals FROM PUBLIC;
REVOKE ALL ON admin.perk_waitlist_totals FROM anon, authenticated;
GRANT SELECT ON admin.perk_waitlist_totals TO service_role;


-- ── The app shows whether the learner agreed to be emailed about a perk ──────
-- One more column (email_ok) after the three older app versions read.
DROP FUNCTION IF EXISTS public.shop_perks();
CREATE FUNCTION public.shop_perks()
RETURNS TABLE(item_id text, waitlist integer, joined boolean, email_ok boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT si.id,
         (SELECT count(*)::integer FROM public.perk_waitlist w WHERE w.item_id = si.id),
         EXISTS (SELECT 1 FROM public.perk_waitlist w WHERE w.item_id = si.id AND w.user_id = auth.uid()),
         EXISTS (SELECT 1 FROM public.perk_waitlist w WHERE w.item_id = si.id AND w.user_id = auth.uid() AND w.consent_email)
  FROM public.shop_items si WHERE si.kind = 'perk' AND auth.uid() IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.shop_perks() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shop_perks() TO authenticated;

-- ── Drawn cosmetics are art_ready ────────────────────────────────────────────
UPDATE public.shop_items SET art_ready = (id = ANY (ARRAY['astro-helmet', 'beanie-startup', 'captain-hat', 'ember-band', 'eternal-flame-halo', 'flower-crown', 'grad-cap', 'halo', 'holiday-antlers', 'monthly-crown', 'phoenix-feather', 'raven-crown', 'sapphire-tiara', 'top-hat', 'trader-visor', 'ar-glasses', 'aviators', 'monocle', 'pixel-shades', 'reindeer-nose', 'sunglasses', 'blazer', 'case-blazer', 'commander-coat', 'crow-cape', 'ermine-cape', 'flight-jacket', 'golden-scarf', 'hi-vis-vest', 'holiday-collar', 'holly-wreath', 'lab-coat', 'royal-mantle', 'royal-mantle-blue', 'royal-mantle-green', 'spacesuit', 'startup-hoodie', 'stethoscope', 'sun-diamond-necklace', 'tuxedo', 'angel-wings', 'coffee-cup', 'magnifier', 'medal-bronze', 'medal-gold', 'medal-silver', 'microphone', 'test-tube', 'token-coin']::text[])) WHERE kind = 'cosmetic';
