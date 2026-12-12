import { glossaryEntriesFor } from "../lesson-kit/glossary";
import { DAILY_CASES, casesDoneToday } from "./homeSteps";
const WIDGET_APP_GROUP = "group.app.marketlingo.aerospace";
const WIDGET_SNAPSHOT_KEY = "ml.widget.snapshot";
const WIDGET_MAX_TERMS = 16;
const MAX_TERM_CHARS = 22;
const MAX_DEFINITION_CHARS = 110;
function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function dailyTerms(marketId, day, limit = WIDGET_MAX_TERMS) {
  if (!marketId) return [];
  const seen = /* @__PURE__ */ new Set();
  const pool = [];
  for (const entry of glossaryEntriesFor(marketId)) {
    const term = (entry.term || "").trim();
    const definition = (entry.definition || "").trim();
    if (!term || !definition) continue;
    if (term.length > MAX_TERM_CHARS || definition.length > MAX_DEFINITION_CHARS) continue;
    const key = definition.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push({ term, definition });
  }
  return pool.map((item) => ({ item, order: hash(`${day}|${marketId}|${item.term}`) })).sort((a, b) => a.order - b.order || a.item.term.localeCompare(b.item.term)).slice(0, Math.max(0, limit)).map((entry) => entry.item);
}
function buildWidgetSnapshot(state) {
  const signedIn = Boolean(state.userId);
  const market = state.marketId || "";
  if (!signedIn) {
    return {
      day: state.day,
      signedIn: false,
      streak: 0,
      lessonDone: false,
      arenaDone: false,
      casesDone: 0,
      casesTotal: DAILY_CASES,
      market: "",
      terms: []
    };
  }
  const rowIsToday = Boolean(state.completionDay) && state.completionDay === state.day;
  return {
    day: state.day,
    signedIn: true,
    streak: Math.max(0, Math.floor(Number(state.streak) || 0)),
    lessonDone: Boolean(state.lessonDone),
    arenaDone: rowIsToday && (Number(state.drillsCompleted) || 0) > 0,
    casesDone: rowIsToday ? casesDoneToday(state.gamesCompleted) : 0,
    casesTotal: DAILY_CASES,
    market,
    terms: dailyTerms(market, state.day)
  };
}
export {
  WIDGET_APP_GROUP,
  WIDGET_MAX_TERMS,
  WIDGET_SNAPSHOT_KEY,
  buildWidgetSnapshot,
  dailyTerms
};
