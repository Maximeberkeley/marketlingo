/**
 * The Shop's Advent calendar: one door a day from December 12 to 24, 2026. A door gives XP to spend or an item;
 * the last door gives the Angel wings and the Sun diamond necklace. A missed door can be opened on any later
 * day until the calendar closes after December 24. Doors open only once today's lesson is done.
 * The server rows (0080b_advent_calendar_data.sql) are the truth; this list draws the doors and keeps the tests
 * in agreement with the migration.
 */
export interface AdventDoor { day: string; xp: number; items: string[] }
export const ADVENT = {
  id: 'advent-2026',
  starts: '2026-12-12',
  ends: '2026-12-24',
  /** The Shop shows the calendar (doors still shut) from this day, so learners know it is coming. */
  teaseFrom: '2026-12-01',
  doors: [
    { day: '2026-12-12', xp: 50, items: [] },
    { day: '2026-12-13', xp: 75, items: [] },
    { day: '2026-12-14', xp: 100, items: [] },
    { day: '2026-12-15', xp: 0, items: ['reindeer-nose'] },
    { day: '2026-12-16', xp: 100, items: [] },
    { day: '2026-12-17', xp: 125, items: [] },
    { day: '2026-12-18', xp: 0, items: ['streak-freeze'] },
    { day: '2026-12-19', xp: 150, items: [] },
    { day: '2026-12-20', xp: 0, items: ['holiday-antlers'] },
    { day: '2026-12-21', xp: 175, items: [] },
    { day: '2026-12-22', xp: 200, items: [] },
    { day: '2026-12-23', xp: 0, items: ['holiday-collar'] },
    { day: '2026-12-24', xp: 0, items: ['angel-wings', 'sun-diamond-necklace'] },
  ] as AdventDoor[],
} as const;

/** What a door gave the learner. `swapped` are pieces they already owned, paid out as XP instead. */
export interface AdventGot { xp: number; items: string[]; swapped: string[] }
export type DoorState = 'locked' | 'ready' | 'opened';

/** Whether the Shop shows the calendar on a local calendar day (YYYY-MM-DD): teased before, gone after. */
export const adventVisible = (today: string) => today >= ADVENT.teaseFrom && today <= ADVENT.ends;
/** Whether doors can be opened that day. */
export const adventRunning = (today: string) => today >= ADVENT.starts && today <= ADVENT.ends;

/** A door is locked until its day, then ready on that day and every later day of the calendar, until opened. */
export function doorState(day: string, today: string, opened: (day: string) => boolean): DoorState {
  if (opened(day)) return 'opened';
  return adventRunning(today) && today >= day ? 'ready' : 'locked';
}

/** The doors waiting to be opened today, oldest first (today's and any missed ones). */
export const doorsReady = (today: string, opened: (day: string) => boolean): AdventDoor[] =>
  ADVENT.doors.filter(d => doorState(d.day, today, opened) === 'ready');

/** The number on a door: the day of the month. */
export const doorNumber = (day: string) => Number(day.slice(8));
export const isLastDoor = (day: string) => day === ADVENT.ends;

/** Days until the first door, 0 once it has started. */
export function daysUntilStart(today: string): number {
  const [y, m, d] = today.split('-').map(Number);
  const [sy, sm, sd] = ADVENT.starts.split('-').map(Number);
  return Math.max(0, Math.round((Date.UTC(sy, sm - 1, sd) - Date.UTC(y, m - 1, d)) / 86400000));
}

/** One line for the Shop card and the calendar. `lessonToday` is false until today's lesson is finished. */
export function adventLine(today: string, openedCount: number, readyCount: number, lessonToday = true): string {
  if (!adventRunning(today)) {
    const n = daysUntilStart(today);
    return n === 1 ? 'First door opens tomorrow' : `First door opens in ${n} days`;
  }
  if (readyCount > 0 && !lessonToday) return readyCount > 1 ? `Finish today's lesson to open ${readyCount} doors` : "Finish today's lesson to open today's door";
  if (readyCount > 1) return `${readyCount} doors to open`;
  if (readyCount === 1) return "Today's door is ready";
  return openedCount >= ADVENT.doors.length ? 'Every door opened' : 'Come back tomorrow for the next door';
}

/** Reads the server's answer for a door into a safe shape. */
export function gotFromJson(j: unknown): AdventGot {
  const o = (j ?? {}) as { xp?: unknown; items?: unknown; swapped?: unknown };
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  return { xp: Math.max(0, Number(o.xp) || 0), items: list(o.items), swapped: list(o.swapped) };
}
