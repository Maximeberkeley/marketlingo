-- Data only (run after 0080a_advent_calendar_schema.sql). Safe to run twice.
-- The 2026 Advent calendar: 13 doors, December 12 to 24. 975 XP across eight doors, a Streak Freeze, the three
-- Christmas pieces, and on the last door the Angel wings and the Sun diamond necklace.
INSERT INTO public.shop_items (id, kind, slot, rarity, name, price, acquisition, requirements, meta, status, art_ready, hidden) VALUES
  ('advent-2026', 'gift', NULL, NULL, 'Advent calendar 2026', NULL, 'reward', '{}'::jsonb, '{"starts":"2026-12-12","ends":"2026-12-24"}'::jsonb, 'live', false, true)
ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, name = EXCLUDED.name, meta = EXCLUDED.meta, status = EXCLUDED.status, hidden = EXCLUDED.hidden;

INSERT INTO public.advent_doors (calendar, day, xp, items) VALUES
  ('advent-2026', '2026-12-12', 50, '{}'),
  ('advent-2026', '2026-12-13', 75, '{}'),
  ('advent-2026', '2026-12-14', 100, '{}'),
  ('advent-2026', '2026-12-15', 0, '{reindeer-nose}'),
  ('advent-2026', '2026-12-16', 100, '{}'),
  ('advent-2026', '2026-12-17', 125, '{}'),
  ('advent-2026', '2026-12-18', 0, '{streak-freeze}'),
  ('advent-2026', '2026-12-19', 150, '{}'),
  ('advent-2026', '2026-12-20', 0, '{holiday-antlers}'),
  ('advent-2026', '2026-12-21', 175, '{}'),
  ('advent-2026', '2026-12-22', 200, '{}'),
  ('advent-2026', '2026-12-23', 0, '{holiday-collar}'),
  ('advent-2026', '2026-12-24', 0, '{angel-wings,sun-diamond-necklace}')
ON CONFLICT (calendar, day) DO UPDATE SET xp = EXCLUDED.xp, items = EXCLUDED.items;

-- The wings and the necklace now come from the calendar only: no longer sold, alone or in the Angel set.
-- They keep their old price as meta.value, which is what a learner who already bought one gets back in XP
-- when the last door opens. Guarded so it only applies once 0080a's requirement rule exists (without it an
-- earn-only item with requirements would be handed to everyone by the rewards check).
UPDATE public.shop_items
SET meta = meta || jsonb_build_object('value', COALESCE(price, (meta->>'value')::integer, 800)),
    acquisition = 'reward', price = NULL, requirements = '{"advent":"advent-2026"}'::jsonb
WHERE id IN ('angel-wings', 'sun-diamond-necklace')
  AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'shop_advent_open');
UPDATE public.shop_items SET status = 'ended'
WHERE id = 'bundle-angel' AND EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'shop_advent_open');
