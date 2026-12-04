-- The shop launches on Dec 7, 2026, so the 750 XP opening gift opens that day instead of Dec 17.
-- Data only: moves the start date in the gift row's meta. Safe to run again.
UPDATE public.shop_items
SET meta = jsonb_set(meta, '{starts}', '"2026-12-07"'::jsonb)
WHERE id = 'opening-gift-2026';
