/**
 * First-open funnel. analytics_events only takes signed-in users, and since 1.2.4 a newcomer
 * answers the onboarding questions and plays a first lesson before making an account, so those
 * steps went unseen. These events go to funnel_events under a random install id kept on this
 * phone (no name, email or device identifier), signed in or not. After sign-up or sign-in the
 * phone claims its earlier rows (funnel_claim_install), so the funnel joins up with the account.
 *
 * Fire-and-forget: a failure never reaches the learner, and nothing here blocks a screen.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { newInstallId, onAppLeaves, platformOS } from './funnelDevice';
import { appVersionLabel } from './appVersion';
import { log } from './logger';

export type FunnelEvent =
  | 'first_open'
  | 'onboarding_step'
  | 'onboarding_answer'
  | 'first_lesson_started'
  | 'first_lesson_completed'
  | 'first_lesson_skipped'
  | 'signup_opened'
  | 'account_created'
  | 'signed_in';

type Props = Record<string, string | number | boolean | null>;

interface Row {
  install_id: string;
  user_id: string | null;
  event: FunnelEvent;
  step: string | null;
  properties: Props;
  app_version: string | null;
  platform: string;
  occurred_at: string;
}

// Not in storage's KEYS, so signing out (storage.clearAll) keeps the same install.
export const INSTALL_KEY = 'ml_install_id';
export const FIRST_OPEN_KEY = 'ml_funnel_first_open';
export const CLAIMED_KEY = 'ml_funnel_claimed';

// __DEV__ exists in the app bundle only; tests and the web preview run without it.
const DEV = typeof __DEV__ !== 'undefined' && __DEV__;

const FLUSH_MS = 3000;
const FLUSH_AT = 10;
const MAX_QUEUE = 200;

let installPromise: Promise<string> | null = null;
let pending: Row[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> | null = null;
let appStateHooked = false;

/** This phone's random install id, made once and kept across sign-outs. */
export function getInstallId(): Promise<string> {
  if (!installPromise) {
    installPromise = (async () => {
      const saved = await AsyncStorage.getItem(INSTALL_KEY).catch(() => null);
      if (saved) return saved;
      const made = newInstallId();
      await AsyncStorage.setItem(INSTALL_KEY, made).catch(() => {});
      return made;
    })();
  }
  return installPromise;
}

async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

function hookAppState() {
  if (appStateHooked) return;
  appStateHooked = true;
  // A newcomer who leaves mid-onboarding is exactly who we want to count: send before the app sleeps.
  onAppLeaves(() => { void flushFunnel(); });
}

function schedule() {
  if (pending.length >= FLUSH_AT) {
    void flushFunnel();
  } else if (!timer) {
    timer = setTimeout(() => { void flushFunnel(); }, FLUSH_MS);
  }
}

/** Record one funnel event. `step` is the onboarding screen it happened on, when there is one. */
export function trackFunnel(event: FunnelEvent, step: string | null = null, properties: Props = {}) {
  hookAppState();
  const occurred_at = new Date().toISOString();
  void (async () => {
    try {
      const [install_id, user_id] = await Promise.all([getInstallId(), currentUserId()]);
      pending.push({
        install_id,
        user_id,
        event,
        step,
        properties,
        app_version: appVersionLabel().slice(0, 32) || null,
        platform: platformOS(),
        occurred_at,
      });
      if (pending.length > MAX_QUEUE) pending = pending.slice(-MAX_QUEUE);
      if (DEV) log.debug(`[Funnel] ${event}${step ? ` @${step}` : ''}`, properties);
      schedule();
    } catch {
      // Never let measurement break the app.
    }
  })();
}

/** Send what is queued. Rows that fail go back in the queue for the next try. */
export function flushFunnel(): Promise<void> {
  if (timer) { clearTimeout(timer); timer = null; }
  if (flushing) return flushing;
  if (pending.length === 0) return Promise.resolve();
  const batch = pending;
  pending = [];
  flushing = (async () => {
    try {
      const { error } = await supabase.from('funnel_events').insert(batch);
      if (error) throw error;
    } catch (e) {
      pending = [...batch, ...pending].slice(-MAX_QUEUE);
      if (DEV) log.warn('[Funnel] send failed', e);
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

/** First launch of the app on this phone, counted once per install. */
export async function trackFirstOpen(properties: Props = {}) {
  try {
    if (await AsyncStorage.getItem(FIRST_OPEN_KEY)) return;
    await AsyncStorage.setItem(FIRST_OPEN_KEY, new Date().toISOString());
    trackFunnel('first_open', null, properties);
  } catch {
    // ignore
  }
}

/**
 * Attach this install's anonymous rows to the account that just signed in. Sends the queue first
 * so the newest anonymous rows are claimed too; done once per account on this phone.
 */
export async function claimFunnelInstall(userId: string) {
  try {
    if ((await AsyncStorage.getItem(CLAIMED_KEY)) === userId) return;
    await flushFunnel();
    const installId = await getInstallId();
    const { error } = await supabase.rpc('funnel_claim_install', { p_install_id: installId });
    if (error) throw error;
    await AsyncStorage.setItem(CLAIMED_KEY, userId);
  } catch (e) {
    if (DEV) log.warn('[Funnel] claim failed', e);
  }
}

/** Tests only. */
export function __resetFunnelForTests() {
  installPromise = null;
  pending = [];
  if (timer) clearTimeout(timer);
  timer = null;
  flushing = null;
}
