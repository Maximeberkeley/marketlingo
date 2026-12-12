const ADVENT = {
  id: "advent-2026",
  starts: "2026-12-12",
  ends: "2026-12-24",
  /** The Shop shows the calendar (doors still shut) from this day, so learners know it is coming. */
  teaseFrom: "2026-12-01",
  doors: [
    { day: "2026-12-12", xp: 50, items: [] },
    { day: "2026-12-13", xp: 75, items: [] },
    { day: "2026-12-14", xp: 100, items: [] },
    { day: "2026-12-15", xp: 0, items: ["reindeer-nose"] },
    { day: "2026-12-16", xp: 100, items: [] },
    { day: "2026-12-17", xp: 125, items: [] },
    { day: "2026-12-18", xp: 0, items: ["streak-freeze"] },
    { day: "2026-12-19", xp: 150, items: [] },
    { day: "2026-12-20", xp: 0, items: ["holiday-antlers"] },
    { day: "2026-12-21", xp: 175, items: [] },
    { day: "2026-12-22", xp: 200, items: [] },
    { day: "2026-12-23", xp: 0, items: ["holiday-collar"] },
    { day: "2026-12-24", xp: 0, items: ["angel-wings", "sun-diamond-necklace"] }
  ]
};
const adventVisible = (today) => today >= ADVENT.teaseFrom && today <= ADVENT.ends;
const adventRunning = (today) => today >= ADVENT.starts && today <= ADVENT.ends;
function doorState(day, today, opened) {
  if (opened(day)) return "opened";
  return adventRunning(today) && today >= day ? "ready" : "locked";
}
const doorsReady = (today, opened) => ADVENT.doors.filter((d) => doorState(d.day, today, opened) === "ready");
const doorNumber = (day) => Number(day.slice(8));
const isLastDoor = (day) => day === ADVENT.ends;
function daysUntilStart(today) {
  const [y, m, d] = today.split("-").map(Number);
  const [sy, sm, sd] = ADVENT.starts.split("-").map(Number);
  return Math.max(0, Math.round((Date.UTC(sy, sm - 1, sd) - Date.UTC(y, m - 1, d)) / 864e5));
}
function adventLine(today, openedCount, readyCount, lessonToday = true) {
  if (!adventRunning(today)) {
    const n = daysUntilStart(today);
    return n === 1 ? "First door opens tomorrow" : `First door opens in ${n} days`;
  }
  if (readyCount > 0 && !lessonToday) return readyCount > 1 ? `Finish today's lesson to open ${readyCount} doors` : "Finish today's lesson to open today's door";
  if (readyCount > 1) return `${readyCount} doors to open`;
  if (readyCount === 1) return "Today's door is ready";
  return openedCount >= ADVENT.doors.length ? "Every door opened" : "Come back tomorrow for the next door";
}
function gotFromJson(j) {
  const o = j ?? {};
  const list = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  return { xp: Math.max(0, Number(o.xp) || 0), items: list(o.items), swapped: list(o.swapped) };
}
export {
  ADVENT,
  adventLine,
  adventRunning,
  adventVisible,
  daysUntilStart,
  doorNumber,
  doorState,
  doorsReady,
  gotFromJson,
  isLastDoor
};
