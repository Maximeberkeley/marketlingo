/** Set when onboarding ends, so Home offers the app tour (once) a moment after the learner lands. */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@marketlingo/tour_offer_pending';

export async function setTourOfferPending(): Promise<void> {
  try { await AsyncStorage.setItem(KEY, '1'); } catch { /* best effort */ }
}

export async function isTourOfferPending(): Promise<boolean> {
  try { return (await AsyncStorage.getItem(KEY)) === '1'; } catch { return false; }
}

export async function clearTourOffer(): Promise<void> {
  try { await AsyncStorage.removeItem(KEY); } catch { /* best effort */ }
}
