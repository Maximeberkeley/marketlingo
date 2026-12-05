/**
 * When Intel asks the server for fresh stories. The server search (fetch-market-news) crawls the
 * web and writes a new set of stories, so it is slow and costs crawl credits. It used to run on
 * every open whenever any story lacked a picture, which is nearly always, so learners kept waiting
 * on it and pictures never came. Now: in the background only when the newest saved story is old,
 * at most once per market every REFRESH_GAP_MS on a device, and the foreground wait (no saved
 * stories at all) gives up after SEARCH_TIMEOUT_MS.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Saved stories younger than this are fresh enough: no background search. */
export const STALE_AFTER_MS = 6 * 60 * 60 * 1000;
/** A device asks again for the same market no sooner than this. */
export const REFRESH_GAP_MS = 30 * 60 * 1000;
/** How long the screen waits for a search when it has nothing saved to show. */
export const SEARCH_TIMEOUT_MS = 15000;

const key = (marketId: string) => `intel:lastSearch:${marketId}`;

/** True when the newest saved story is older than STALE_AFTER_MS (or has no usable date). */
export function storiesAreStale(publishedAt: Array<string | null | undefined>, now = Date.now()): boolean {
  const times = publishedAt.map(p => (p ? new Date(p).getTime() : NaN)).filter(t => !isNaN(t));
  if (times.length === 0) return true;
  return now - Math.max(...times) > STALE_AFTER_MS;
}

/** True, and records the attempt, when this device has not asked for this market within REFRESH_GAP_MS. */
export async function claimSearchSlot(marketId: string, now = Date.now()): Promise<boolean> {
  try {
    const last = Number(await AsyncStorage.getItem(key(marketId)));
    if (last && now - last < REFRESH_GAP_MS) return false;
    await AsyncStorage.setItem(key(marketId), String(now));
  } catch {
    // Storage trouble must not block news: allow the search.
  }
  return true;
}

/** Resolves with the promise's value, or with null after ms. */
export function withTimeout<T>(promise: Promise<T>, ms = SEARCH_TIMEOUT_MS): Promise<T | null> {
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, () => { clearTimeout(timer); resolve(null); });
  });
}
