/**
 * What the home-screen widgets know about the learner.
 *
 * The app writes one small snapshot to the shared App Group and the widgets
 * (mobile/targets/widget, native Swift) draw from it. Keep the shape and the
 * keys in step with MLSnapshot / MLStore in targets/widget/Shared.swift.
 *
 * Widgets never earn XP and never talk to the server: they only mirror what
 * Home already shows, plus glossary terms the app ships.
 */
import { glossaryEntriesFor } from '../lesson-kit/glossary';
import { DAILY_CASES, casesDoneToday } from './homeSteps';

export const WIDGET_APP_GROUP = 'group.app.marketlingo.aerospace';
export const WIDGET_SNAPSHOT_KEY = 'ml.widget.snapshot';

/** Flip-card terms dealt per local day. */
export const WIDGET_MAX_TERMS = 16;
/** A medium widget fits a short term and about four lines of definition. */
const MAX_TERM_CHARS = 22;
const MAX_DEFINITION_CHARS = 110;

export interface WidgetTerm {
  term: string;
  definition: string;
}

export interface WidgetSnapshot {
  /** Local day (yyyy-MM-dd) the values below belong to. */
  day: string;
  signedIn: boolean;
  streak: number;
  lessonDone: boolean;
  arenaDone: boolean;
  casesDone: number;
  casesTotal: number;
  market: string;
  terms: WidgetTerm[];
}

export interface WidgetState {
  /** Today's local day, from lib/dayMath localDateString. */
  day: string;
  userId?: string | null;
  marketId?: string | null;
  streak?: number | null;
  /** Home's own date-checked "today's lesson is credited". */
  lessonDone?: boolean;
  /** The daily completion row Home holds; counted only when it is today's. */
  completionDay?: string | null;
  drillsCompleted?: number | null;
  gamesCompleted?: number | null;
}

/** FNV-1a: a small stable hash so each day deals the same deck on every launch. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Today's flip-card deck: glossary entries for the market that fit the widget,
 * one per definition (the glossary lists spelling variants), in an order that
 * changes each local day.
 */
export function dailyTerms(marketId: string | null | undefined, day: string, limit = WIDGET_MAX_TERMS): WidgetTerm[] {
  if (!marketId) return [];
  const seen = new Set<string>();
  const pool: WidgetTerm[] = [];
  for (const entry of glossaryEntriesFor(marketId)) {
    const term = (entry.term || '').trim();
    const definition = (entry.definition || '').trim();
    if (!term || !definition) continue;
    if (term.length > MAX_TERM_CHARS || definition.length > MAX_DEFINITION_CHARS) continue;
    const key = definition.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push({ term, definition });
  }
  return pool
    .map(item => ({ item, order: hash(`${day}|${marketId}|${item.term}`) }))
    .sort((a, b) => a.order - b.order || a.item.term.localeCompare(b.item.term))
    .slice(0, Math.max(0, limit))
    .map(entry => entry.item);
}

export function buildWidgetSnapshot(state: WidgetState): WidgetSnapshot {
  const signedIn = Boolean(state.userId);
  const market = state.marketId || '';
  if (!signedIn) {
    return {
      day: state.day, signedIn: false, streak: 0, lessonDone: false, arenaDone: false,
      casesDone: 0, casesTotal: DAILY_CASES, market: '', terms: [],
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
    terms: dailyTerms(market, state.day),
  };
}
