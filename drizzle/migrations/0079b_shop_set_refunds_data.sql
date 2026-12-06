-- Data only (run after 0079a). Safe to run twice.
-- Refunds learners who bought a set while already owning some of its pieces: they paid the full set price,
-- and now get back the difference to the fair price (0079a's rule, applied to what they actually paid and
-- to the pieces they owned at that moment). A refund is a negative spend_ledger row pointing at the purchase,
-- keyed by the purchase id so it is written once. Pieces a set added carry the purchase's own time, so
-- "owned before" means acquired strictly earlier.
INSERT INTO public.spend_ledger (user_id, item_id, amount, idem_key, ref_id, reason)
SELECT r.user_id, r.item_id, -r.refund, md5('set-completion-refund:' || r.ledger_id::text)::uuid, r.ledger_id, 'refund'
FROM (
  SELECT l.id AS ledger_id, l.user_id, l.item_id,
         l.amount - GREATEST(5, (round(l.amount::numeric * v.missing_value / v.full_value / 5) * 5)::integer) AS refund
  FROM public.spend_ledger l
  JOIN public.shop_items si ON si.id = l.item_id AND si.kind = 'bundle'
  CROSS JOIN LATERAL (
    SELECT COALESCE(sum(p.price), 0) AS full_value,
           COALESCE(sum(p.price) FILTER (WHERE NOT EXISTS (
             SELECT 1 FROM public.user_inventory ui
             WHERE ui.user_id = l.user_id AND ui.item_id = x.id AND ui.acquired_at < l.created_at
           )), 0) AS missing_value
    FROM jsonb_array_elements_text(COALESCE(si.meta->'items', '[]'::jsonb)) x(id)
    LEFT JOIN public.shop_items p ON p.id = x.id
  ) v
  WHERE l.amount > 0
    AND l.reason IN ('purchase', 'deal')
    AND v.full_value > 0 AND v.missing_value > 0 AND v.missing_value < v.full_value
    AND NOT EXISTS (SELECT 1 FROM public.spend_ledger rf WHERE rf.ref_id = l.id)
) r
WHERE r.refund > 0
ON CONFLICT (user_id, idem_key) DO NOTHING;
