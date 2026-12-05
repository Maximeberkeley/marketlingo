import AsyncStorage from "@react-native-async-storage/async-storage";
const STALE_AFTER_MS = 6 * 60 * 60 * 1e3;
const REFRESH_GAP_MS = 30 * 60 * 1e3;
const SEARCH_TIMEOUT_MS = 15e3;
const key = (marketId) => `intel:lastSearch:${marketId}`;
function storiesAreStale(publishedAt, now = Date.now()) {
  const times = publishedAt.map((p) => p ? new Date(p).getTime() : NaN).filter((t) => !isNaN(t));
  if (times.length === 0) return true;
  return now - Math.max(...times) > STALE_AFTER_MS;
}
async function claimSearchSlot(marketId, now = Date.now()) {
  try {
    const last = Number(await AsyncStorage.getItem(key(marketId)));
    if (last && now - last < REFRESH_GAP_MS) return false;
    await AsyncStorage.setItem(key(marketId), String(now));
  } catch {
  }
  return true;
}
function withTimeout(promise, ms = SEARCH_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then((value) => {
      clearTimeout(timer);
      resolve(value);
    }, () => {
      clearTimeout(timer);
      resolve(null);
    });
  });
}
export {
  REFRESH_GAP_MS,
  SEARCH_TIMEOUT_MS,
  STALE_AFTER_MS,
  claimSearchSlot,
  storiesAreStale,
  withTimeout
};
