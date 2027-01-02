import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";
import { newInstallId, onAppLeaves, platformOS } from "./funnelDevice";
import { appVersionLabel } from "./appVersion";
import { log } from "./logger";
const INSTALL_KEY = "ml_install_id";
const FIRST_OPEN_KEY = "ml_funnel_first_open";
const CLAIMED_KEY = "ml_funnel_claimed";
const DEV = typeof __DEV__ !== "undefined" && __DEV__;
const FLUSH_MS = 3e3;
const FLUSH_AT = 10;
const MAX_QUEUE = 200;
let installPromise = null;
let pending = [];
let timer = null;
let flushing = null;
let appStateHooked = false;
function getInstallId() {
  if (!installPromise) {
    installPromise = (async () => {
      const saved = await AsyncStorage.getItem(INSTALL_KEY).catch(() => null);
      if (saved) return saved;
      const made = newInstallId();
      await AsyncStorage.setItem(INSTALL_KEY, made).catch(() => {
      });
      return made;
    })();
  }
  return installPromise;
}
async function currentUserId() {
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
  onAppLeaves(() => {
    void flushFunnel();
  });
}
function schedule() {
  if (pending.length >= FLUSH_AT) {
    void flushFunnel();
  } else if (!timer) {
    timer = setTimeout(() => {
      void flushFunnel();
    }, FLUSH_MS);
  }
}
function trackFunnel(event, step = null, properties = {}) {
  hookAppState();
  const occurred_at = (/* @__PURE__ */ new Date()).toISOString();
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
        occurred_at
      });
      if (pending.length > MAX_QUEUE) pending = pending.slice(-MAX_QUEUE);
      if (DEV) log.debug(`[Funnel] ${event}${step ? ` @${step}` : ""}`, properties);
      schedule();
    } catch {
    }
  })();
}
function flushFunnel() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (flushing) return flushing;
  if (pending.length === 0) return Promise.resolve();
  const batch = pending;
  pending = [];
  flushing = (async () => {
    try {
      const { error } = await supabase.from("funnel_events").insert(batch);
      if (error) throw error;
    } catch (e) {
      pending = [...batch, ...pending].slice(-MAX_QUEUE);
      if (DEV) log.warn("[Funnel] send failed", e);
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}
async function trackFirstOpen(properties = {}) {
  try {
    if (await AsyncStorage.getItem(FIRST_OPEN_KEY)) return;
    await AsyncStorage.setItem(FIRST_OPEN_KEY, (/* @__PURE__ */ new Date()).toISOString());
    trackFunnel("first_open", null, properties);
  } catch {
  }
}
async function claimFunnelInstall(userId) {
  try {
    if (await AsyncStorage.getItem(CLAIMED_KEY) === userId) return;
    await flushFunnel();
    const installId = await getInstallId();
    const { error } = await supabase.rpc("funnel_claim_install", { p_install_id: installId });
    if (error) throw error;
    await AsyncStorage.setItem(CLAIMED_KEY, userId);
  } catch (e) {
    if (DEV) log.warn("[Funnel] claim failed", e);
  }
}
function __resetFunnelForTests() {
  installPromise = null;
  pending = [];
  if (timer) clearTimeout(timer);
  timer = null;
  flushing = null;
}
export {
  CLAIMED_KEY,
  FIRST_OPEN_KEY,
  INSTALL_KEY,
  __resetFunnelForTests,
  claimFunnelInstall,
  flushFunnel,
  getInstallId,
  trackFirstOpen,
  trackFunnel
};
