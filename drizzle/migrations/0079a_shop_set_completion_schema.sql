-- Schema only (run 0079a, then 0079b). Safe to run twice.
-- A set's price counts only the pieces the learner does not own yet: the set price times the share of the
-- set's value still missing, rounded to 5 XP (at least 5). The phone shows the same number
-- (mobile/lib/shopCatalog bundlePriceFor); shop_set_price lets it ask the server.

CREATE OR REPLACE FUNCTION public.shop_set_price_for(p_user uuid, p_item_id text)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH s AS (
    SELECT si.price AS set_price, x.id AS piece
    FROM public.shop_items si, jsonb_array_elements_text(COALESCE(si.meta->'items', '[]'::jsonb)) x(id)
    WHERE si.id = p_item_id AND si.kind = 'bundle'
  ), v AS (
    SELECT max(s.set_price) AS set_price,
           COALESCE(sum(p.price), 0) AS full_value,
           COALESCE(sum(p.price) FILTER (WHERE NOT EXISTS (
             SELECT 1 FROM public.user_inventory ui WHERE ui.user_id = p_user AND ui.item_id = s.piece AND ui.qty > 0
           )), 0) AS missing_value
    FROM s LEFT JOIN public.shop_items p ON p.id = s.piece
  )
  SELECT CASE
    WHEN set_price IS NULL THEN NULL
    WHEN full_value <= 0 OR missing_value >= full_value THEN set_price
    WHEN missing_value <= 0 THEN 0
    ELSE GREATEST(5, (round(set_price::numeric * missing_value / full_value / 5) * 5)::integer)
  END
  FROM v
$$;
REVOKE ALL ON FUNCTION public.shop_set_price_for(uuid, text) FROM anon, authenticated, public;

-- What the signed-in learner would pay for a set right now.
CREATE OR REPLACE FUNCTION public.shop_set_price(p_item_id text)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE public.shop_set_price_for(auth.uid(), p_item_id) END
$$;
REVOKE ALL ON FUNCTION public.shop_set_price(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.shop_set_price(text) TO authenticated;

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

  -- A set completes what the learner has: pieces already owned come off in proportion to their value
  -- (public.shop_set_price_for), so nobody pays twice for a piece and the set discount still applies.
  v_price := CASE WHEN v_item.kind = 'bundle' THEN public.shop_set_price_for(v_user, p_item_id) ELSE v_item.price END;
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
