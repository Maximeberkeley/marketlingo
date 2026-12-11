import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADVENT, adventLine, adventRunning, adventVisible, daysUntilStart, doorNumber, doorState, doorsReady, gotFromJson, isLastDoor } from '../mobile/lib/advent';
import { BUNDLES, COSMETICS, POWER_UPS, cosmetic, priceOf } from '../mobile/lib/shopCatalog';
import { requirementProgress } from '../mobile/lib/shopEconomy';

const read = (p: string) => readFileSync(path.resolve(__dirname, '..', p), 'utf8');
const schema = read('drizzle/migrations/0080a_advent_calendar_schema.sql');
const data = read('drizzle/migrations/0080b_advent_calendar_data.sql');
const none = () => false;

describe('Advent calendar: the doors', () => {
  it('has one door a day from December 12 to 24, the last one holding the wings and the necklace', () => {
    expect(ADVENT.doors.map(d => doorNumber(d.day))).toEqual([12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
    expect(ADVENT.doors[0].day).toBe(ADVENT.starts);
    const last = ADVENT.doors[ADVENT.doors.length - 1];
    expect(isLastDoor(last.day)).toBe(true);
    expect(last.items).toEqual(['angel-wings', 'sun-diamond-necklace']);
  });

  it('gives something behind every door, and only things the catalog knows', () => {
    const known = new Set([...COSMETICS.map(c => c.id), ...POWER_UPS.map(p => p.id)]);
    for (const d of ADVENT.doors) {
      expect(d.xp > 0 || d.items.length > 0).toBe(true);
      for (const id of d.items) expect(known.has(id)).toBe(true);
    }
    // XP grows through the calendar.
    const xp = ADVENT.doors.filter(d => d.xp > 0).map(d => d.xp);
    expect([...xp].sort((a, b) => a - b)).toEqual(xp);
  });

  it('matches the server rows door for door', () => {
    for (const d of ADVENT.doors) {
      expect(data).toContain(`('${ADVENT.id}', '${d.day}', ${d.xp}, '{${d.items.join(',')}}')`);
    }
    expect(data.match(/\('advent-2026', '2026-12-\d\d'/g)).toHaveLength(ADVENT.doors.length);
    expect(data).toContain(`"starts":"${ADVENT.starts}","ends":"${ADVENT.ends}"`);
  });
});

describe('Advent calendar: when a door opens', () => {
  it('keeps every door shut before December 12 and shows the calendar as a teaser', () => {
    expect(adventVisible('2026-12-06')).toBe(true);
    expect(adventRunning('2026-12-11')).toBe(false);
    for (const d of ADVENT.doors) expect(doorState(d.day, '2026-12-11', none)).toBe('locked');
    expect(daysUntilStart('2026-12-06')).toBe(6);
    expect(adventLine('2026-12-06', 0, 0)).toBe('First door opens in 6 days');
    expect(adventLine('2026-12-11', 0, 0)).toBe('First door opens tomorrow');
  });

  it("opens today's door and keeps tomorrow's locked", () => {
    expect(doorState('2026-12-12', '2026-12-12', none)).toBe('ready');
    expect(doorState('2026-12-13', '2026-12-12', none)).toBe('locked');
    expect(adventLine('2026-12-12', 0, 1)).toBe("Today's door is ready");
  });

  it('lets a missed door be opened on any later day until December 24', () => {
    const opened = (day: string) => day === '2026-12-12';
    expect(doorsReady('2026-12-15', opened).map(d => doorNumber(d.day))).toEqual([13, 14, 15]);
    expect(doorsReady('2026-12-24', none)).toHaveLength(13);
    expect(adventLine('2026-12-15', 1, 3)).toBe('3 doors to open');
  });

  it('closes after December 24 and leaves the Shop', () => {
    expect(adventVisible('2026-12-25')).toBe(false);
    expect(doorsReady('2026-12-25', none)).toEqual([]);
    expect(doorState('2026-12-12', '2026-12-25', d => d === '2026-12-12')).toBe('opened');
  });

  it('reads what a door gave, whatever the server sends', () => {
    expect(gotFromJson({ xp: 150, items: [], swapped: [] })).toEqual({ xp: 150, items: [], swapped: [] });
    expect(gotFromJson({ xp: 800, items: ['angel-wings'], swapped: ['sun-diamond-necklace'] })).toEqual({ xp: 800, items: ['angel-wings'], swapped: ['sun-diamond-necklace'] });
    expect(gotFromJson(null)).toEqual({ xp: 0, items: [], swapped: [] });
  });
});

describe('Advent calendar: the wings and the necklace are calendar-only', () => {
  it('no longer sells them, alone or as the Angel set, and keeps the halo on sale', () => {
    for (const id of ['angel-wings', 'sun-diamond-necklace']) {
      expect(cosmetic(id)).toMatchObject({ acquisition: 'reward', requires: { advent: ADVENT.id } });
      expect(priceOf(cosmetic(id)!)).toBeNull();
    }
    expect(BUNDLES.find(b => b.id === 'bundle-angel')).toBeUndefined();
    expect(priceOf(cosmetic('halo')!)).toBe(800);
  });

  it('never counts a calendar prize as earned by a number', () => {
    expect(requirementProgress({ advent: ADVENT.id }, { bestStreak: 999, xpEarned: 999999, weeklyCasesSubmitted: 99, lessonsCompleted: 99 }))
      .toMatchObject({ met: false, label: 'Open door 24 of the Advent calendar' });
  });

  it('takes them off sale on the server and never hands them out through the rewards check', () => {
    expect(schema).toContain("IF p_req ? 'advent' THEN RETURN 'advent'; END IF;");
    expect(data).toContain(`requirements = '{"advent":"advent-2026"}'::jsonb`);
    expect(data).toContain("UPDATE public.shop_items SET status = 'ended'");
    // The data file only flips them once the schema half is in place.
    expect(data.match(/EXISTS \(SELECT 1 FROM pg_proc WHERE proname = 'shop_advent_open'\)/g)).toHaveLength(2);
  });
});

describe('Advent calendar: the server', () => {
  it('opens a door from the first moment its date exists anywhere until the last date has ended everywhere', () => {
    expect(schema).toContain("now() < (p_day::timestamp AT TIME ZONE 'Etc/GMT-14')");
    expect(schema).toContain("now() >= ((v_last + 1)::timestamp AT TIME ZONE 'Etc/GMT+12')");
  });

  it('gives each door once, and XP instead of a piece already owned', () => {
    expect(schema).toContain('PRIMARY KEY (user_id, calendar, day)');
    expect(schema).toContain("'opened', false");
    expect(schema).toContain('v_swapped := v_swapped || v_id');
    expect(schema).toContain("'gift')");
  });

  it('is in the journal after 0079, schema before data', () => {
    const tags = (JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries as { tag: string; when: number }[]);
    const a = tags.findIndex(t => t.tag === '0080a_advent_calendar_schema');
    const b = tags.findIndex(t => t.tag === '0080b_advent_calendar_data');
    expect(a).toBeGreaterThan(tags.findIndex(t => t.tag === '0079b_shop_set_refunds_data'));
    expect(b).toBe(a + 1);
    expect(tags[b].when).toBeGreaterThan(tags[a].when);
  });

  it('shows the calendar in the Shop and gives it a screen', () => {
    expect(read('mobile/app/(tabs)/shop.tsx')).toContain('<AdventCard today={today}');
    expect(read('mobile/app/_layout.tsx')).toContain('<Stack.Screen name="advent"');
    expect(read('mobile/app/advent.tsx')).toContain('advent.open(door.day)');
  });
});

describe('Advent calendar: the Christmas dressing', () => {
  const festive = read('mobile/components/shop/Festive.tsx');
  const screen = read('mobile/app/advent.tsx');

  it('dresses the calendar with snow, lights, gift doors and confetti', () => {
    for (const piece of ['<Snowfall', '<LightString', '<SnowDrift', '<GiftFace', '<ConfettiBurst', '<Wiggle']) expect(screen, piece).toContain(piece);
    expect(read('mobile/components/shop/AdventCard.tsx')).toContain('<LightString');
  });

  it('rests every loop when the phone asks for reduced motion, and animates transforms and opacity only', () => {
    expect(festive.match(/useMotionOff\(\)/g)!.length).toBeGreaterThanOrEqual(3);
    expect(festive).toContain('if (!fire || reduce) return null;');
    expect(festive).not.toContain('useNativeDriver: false');
    expect(screen).toContain('if (reduce) { swing.setValue(1); setBurst(true); return; }');
  });

  it('draws the dressing in code, with no new art files', () => {
    expect(festive).not.toMatch(/require\(/);
  });
});

describe('Advent calendar: a door needs today\'s lesson', () => {
  it('opens a door on the server only on a day with a finished lesson, in any industry', () => {
    expect(schema).toContain('shop_advent_open(p_calendar text, p_day date, p_today date)');
    expect(schema).toContain('DROP FUNCTION IF EXISTS public.shop_advent_open(text, date);');
    expect(schema).toContain("WHERE dc.user_id = v_user AND dc.completion_date = p_today AND dc.lesson_completed");
    expect(schema).toContain("'error', 'lesson_first'");
    // The phone's "today" must exist somewhere on Earth right now, and cannot be before the door's day.
    expect(schema).toContain("p_today < (now() AT TIME ZONE 'Etc/GMT+12')::date OR p_today > (now() AT TIME ZONE 'Etc/GMT-14')::date");
    expect(schema).toContain('p_day > p_today');
  });

  it('sends the phone\'s own date and reads whether today\'s lesson is done', () => {
    const hook = read('mobile/hooks/useAdvent.ts');
    expect(hook).toContain("p_today: localDateString()");
    expect(hook).toContain(".eq('completion_date', today).eq('lesson_completed', true)");
  });

  it('asks for the lesson before a ready door opens', () => {
    expect(adventLine('2026-12-12', 0, 1, false)).toBe("Finish today's lesson to open today's door");
    expect(adventLine('2026-12-15', 1, 3, false)).toBe("Finish today's lesson to open 3 doors");
    expect(adventLine('2026-12-15', 1, 3, true)).toBe('3 doors to open');
    expect(adventLine('2026-12-06', 0, 0, false)).toBe('First door opens in 6 days');
    const screen = read('mobile/app/advent.tsx');
    expect(screen).toContain("if (s === 'ready' && !advent.lessonToday)");
    expect(screen).toContain("Today's lesson opens your door");
  });

  it('reminds learners on the mornings of December 12 and 24, and stops when reminders are off', async () => {
    const nudges = read('mobile/lib/leoNudges.ts');
    expect(nudges).toContain("{ day: '2026-12-12', title: 'Door 12 is open'");
    expect(nudges).toContain("{ day: '2026-12-24', title: 'The big door is open'");
    expect(nudges).toContain("data: { type: 'advent', route: '/advent'");
    expect(nudges).toContain("item.content.data?.type === 'daily_fallback' || item.content.data?.type === 'advent'");
    expect(read('mobile/app/_layout.tsx')).toContain('<Stack.Screen name="advent"');
  });
});

