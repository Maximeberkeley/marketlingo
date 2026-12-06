/**
 * The learner's Advent calendar: which doors they have opened and what each gave. One shared store, so the
 * Shop card and the calendar screen agree. Until migration 0080 is applied the server functions are missing:
 * `available` stays false and the doors stay shut.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { log } from '../lib/logger';
import { trackEvent } from '../lib/analytics';
import { ADVENT, AdventGot, gotFromJson } from '../lib/advent';
import { useAuth } from './useAuth';
import { refreshShop } from './useShop';

export interface AdventState { ready: boolean; available: boolean; opened: Record<string, AdventGot> }
const EMPTY: AdventState = { ready: false, available: false, opened: {} };

let state: AdventState = EMPTY;
let storeUser: string | null = null;
const listeners = new Set<(s: AdventState) => void>();
const emit = (next: Partial<AdventState>) => {
  state = { ...state, ...next };
  listeners.forEach(fn => fn(state));
};

async function load(): Promise<void> {
  const { data, error } = await supabase.rpc('shop_advent_state', { p_calendar: ADVENT.id });
  if (error) {
    if (!/does not exist|Could not find/i.test(error.message || '') && error.code !== 'PGRST202') log.warn('[Advent] Doors could not load:', error.message);
    emit({ ready: true, available: false });
    return;
  }
  const opened: Record<string, AdventGot> = {};
  for (const r of (Array.isArray(data) ? data : []) as { day: string; got: unknown }[]) opened[String(r.day).slice(0, 10)] = gotFromJson(r.got);
  emit({ ready: true, available: true, opened });
}

export type OpenResult = { ok: true; got: AdventGot; first: boolean } | { ok: false; error: string };

export function useAdvent() {
  const { user } = useAuth();
  const [snap, setSnap] = useState<AdventState>(state);

  useEffect(() => {
    listeners.add(setSnap);
    return () => { listeners.delete(setSnap); };
  }, []);

  useEffect(() => {
    const uid = user?.id ?? null;
    if (uid !== storeUser) { storeUser = uid; state = EMPTY; setSnap(EMPTY); }
    if (uid && !state.ready) void load();
  }, [user]);

  const refresh = useCallback(async () => { if (user) await load(); }, [user]);

  /** Opens a door. The server decides whether its day has come and gives each door once. */
  const open = useCallback(async (day: string): Promise<OpenResult> => {
    if (!user) return { ok: false, error: 'signed_out' };
    const { data, error } = await supabase.rpc('shop_advent_open', { p_calendar: ADVENT.id, p_day: day });
    if (error) return { ok: false, error: /does not exist|Could not find/i.test(error.message || '') || error.code === 'PGRST202' ? 'unavailable' : error.message };
    const r = (data ?? {}) as { ok?: boolean; opened?: boolean; got?: unknown; error?: string };
    if (!r.ok) return { ok: false, error: r.error ?? 'unavailable' };
    const got = gotFromJson(r.got);
    emit({ available: true, opened: { ...state.opened, [day]: got } });
    if (r.opened) {
      trackEvent('advent_door_opened', { day, xp: got.xp, items: got.items.join(',') });
      await refreshShop(user.id);
    }
    return { ok: true, got, first: !!r.opened };
  }, [user]);

  return { ...snap, refresh, open, isOpened: (day: string) => !!snap.opened[day] };
}
