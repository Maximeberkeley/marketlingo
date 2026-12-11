import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { log } from "../lib/logger";
import { trackEvent } from "../lib/analytics";
import { ADVENT, gotFromJson } from "../lib/advent";
import { localDateString } from "../lib/dayMath";
import { useAuth } from "./useAuth";
import { refreshShop } from "./useShop";
const EMPTY = { ready: false, available: false, opened: {}, lessonDay: null };
let state = EMPTY;
let storeUser = null;
const listeners = /* @__PURE__ */ new Set();
const emit = (next) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn(state));
};
async function loadLesson(userId) {
  const today = localDateString();
  const { data, error } = await supabase.from("daily_completions").select("id").eq("user_id", userId).eq("completion_date", today).eq("lesson_completed", true).limit(1);
  if (!error) emit({ lessonDay: Array.isArray(data) && data.length > 0 ? today : null });
}
async function load() {
  if (storeUser) void loadLesson(storeUser);
  const { data, error } = await supabase.rpc("shop_advent_state", { p_calendar: ADVENT.id });
  if (error) {
    if (!/does not exist|Could not find/i.test(error.message || "") && error.code !== "PGRST202") log.warn("[Advent] Doors could not load:", error.message);
    emit({ ready: true, available: false });
    return;
  }
  const opened = {};
  for (const r of Array.isArray(data) ? data : []) opened[String(r.day).slice(0, 10)] = gotFromJson(r.got);
  emit({ ready: true, available: true, opened });
}
function useAdvent() {
  const { user } = useAuth();
  const [snap, setSnap] = useState(state);
  useEffect(() => {
    listeners.add(setSnap);
    return () => {
      listeners.delete(setSnap);
    };
  }, []);
  useEffect(() => {
    const uid = user?.id ?? null;
    if (uid !== storeUser) {
      storeUser = uid;
      state = EMPTY;
      setSnap(EMPTY);
    }
    if (uid && !state.ready) void load();
  }, [user]);
  const refresh = useCallback(async () => {
    if (user) await load();
  }, [user]);
  const open = useCallback(async (day) => {
    if (!user) return { ok: false, error: "signed_out" };
    const { data, error } = await supabase.rpc("shop_advent_open", { p_calendar: ADVENT.id, p_day: day, p_today: localDateString() });
    if (error) return { ok: false, error: /does not exist|Could not find/i.test(error.message || "") || error.code === "PGRST202" ? "unavailable" : error.message };
    const r = data ?? {};
    if (!r.ok) {
      if (r.error === "lesson_first") emit({ lessonDay: null });
      return { ok: false, error: r.error ?? "unavailable" };
    }
    const got = gotFromJson(r.got);
    emit({ available: true, opened: { ...state.opened, [day]: got } });
    if (r.opened) {
      trackEvent("advent_door_opened", { day, xp: got.xp, items: got.items.join(",") });
      await refreshShop(user.id);
    }
    return { ok: true, got, first: !!r.opened };
  }, [user]);
  return { ...snap, refresh, open, isOpened: (day) => !!snap.opened[day], lessonToday: snap.lessonDay === localDateString() };
}
export {
  useAdvent
};
