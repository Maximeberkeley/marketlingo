-- Sets now contain only drawn pieces, so they can be sold at the Dec 7 launch (shop_purchase refuses a set with
-- an undrawn piece). Same ids, pieces and prices as mobile/lib/shopCatalog.ts BUNDLES. Prices keep the same
-- discount on the new pieces. The Lab set keeps its undrawn goggles and stays Coming soon (the phone hides it).
-- Data only, safe to run again.
UPDATE public.shop_items
SET price = 1575, meta = jsonb_set(meta, '{items}', '["captain-hat","aviators","flight-jacket"]'::jsonb)
WHERE id = 'bundle-aero' AND kind = 'bundle';

UPDATE public.shop_items
SET price = 1800, meta = jsonb_set(meta, '{items}', '["blazer","monocle","top-hat"]'::jsonb)
WHERE id = 'bundle-wallstreet' AND kind = 'bundle';

UPDATE public.shop_items
SET price = 850, meta = jsonb_set(meta, '{items}', '["beanie-startup","startup-hoodie","coffee-cup"]'::jsonb)
WHERE id = 'bundle-startup' AND kind = 'bundle';
