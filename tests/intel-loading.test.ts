import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); } },
}));

import { REFRESH_GAP_MS, STALE_AFTER_MS, claimSearchSlot, storiesAreStale, withTimeout } from '../mobile/lib/intelRefresh';

describe('Intel asks the server for news only when it needs to', () => {
  beforeEach(() => store.clear());

  it('leaves fresh stories alone and refreshes old or undated ones', () => {
    const now = Date.parse('2026-12-05T12:00:00Z');
    expect(storiesAreStale([new Date(now - 60 * 60 * 1000).toISOString()], now)).toBe(false);
    expect(storiesAreStale([new Date(now - STALE_AFTER_MS - 1000).toISOString()], now)).toBe(true);
    expect(storiesAreStale([null, 'not a date'], now)).toBe(true);
  });

  it('lets a device ask once per market per gap', async () => {
    const now = 1_000_000_000;
    expect(await claimSearchSlot('aerospace', now)).toBe(true);
    expect(await claimSearchSlot('aerospace', now + 60_000)).toBe(false);
    expect(await claimSearchSlot('fintech', now + 60_000)).toBe(true);
    expect(await claimSearchSlot('aerospace', now + REFRESH_GAP_MS + 1)).toBe(true);
  });

  it('stops waiting for a slow search', async () => {
    vi.useFakeTimers();
    const slow = withTimeout(new Promise(() => {}), 15000);
    vi.advanceTimersByTime(15001);
    expect(await slow).toBeNull();
    vi.useRealTimers();
    expect(await withTimeout(Promise.resolve(5), 15000)).toBe(5);
  });

  it('no longer searches on every open just because a story has no picture', () => {
    const src = readFileSync('mobile/components/home/DailyNews.tsx', 'utf8');
    expect(src).not.toContain('hasAnyMissingImages');
    expect(src).toContain('storiesAreStale(');
    expect(src).toContain('withTimeout(supabase.functions.invoke');
  });

  it('features only stories with pictures and drops empty picture boxes and broken pictures', () => {
    const src = readFileSync('mobile/components/home/DailyNews.tsx', 'utf8');
    expect(src).toContain('shown.filter(item => Boolean(item.imageUrl)).slice(0, 5)');
    expect(src).not.toContain('name="file-text" size={20}');
    expect((src.match(/onError=\{\(\) => onImageError\?\.\(item\.id\)\}/g) || []).length).toBe(2);
  });
});
