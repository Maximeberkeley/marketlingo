import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(path.resolve(__dirname, '..', p), 'utf8');

// Stories stopped refreshing after Nov 30: one run over all fifteen markets, one search at a time, took longer
// than an edge function may run. Each run now takes a few markets and searches their sources at once.
describe('the news refresh fits in one run', () => {
  const scheduled = read('supabase/functions/refresh-market-news/index.ts');
  const cron = read('drizzle/migrations/0082_news_refresh_every_two_hours.sql');

  it('takes the few markets with the oldest stories, and searches each one\'s sources at once', () => {
    expect(scheduled).toContain('const MARKETS_PER_RUN = 4;');
    expect(scheduled).toContain('marketsToRefresh = await oldestMarkets(supabase, MARKETS_PER_RUN)');
    expect(scheduled).toContain('await Promise.all(config.queries.map(');
    expect(scheduled).toContain("scrapeOptions: { formats: ['markdown'] }");
    expect(scheduled).toContain('const SEARCH_LIMIT = 4;');
  });

  it('still refreshes one market on request, and logs why a market failed', () => {
    expect(scheduled).toContain('marketsToRefresh = [body.marketId];');
    expect(scheduled).toContain('inserted ${results[marketId].inserted}');
  });

  it('runs every two hours in place of twice a day, and waits for the answer', () => {
    expect(cron).toContain("PERFORM cron.unschedule('refresh-market-news-morning')");
    expect(cron).toContain("PERFORM cron.unschedule('refresh-market-news-evening')");
    expect(cron).toContain("'7 */2 * * *'");
    expect(cron).toContain('timeout_milliseconds := 120000');
    const entries = JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries as { tag: string; when: number }[];
    expect(entries.find(e => e.tag === '0082_news_refresh_every_two_hours')?.when).toBe(1797000000082);
  });
});

describe('news searches use Firecrawl version 2', () => {
  it('calls /v2/search everywhere, never the retired /v1/search', async () => {
    for (const f of ['refresh-market-news', 'fetch-market-news', 'fetch-aerospace-news']) {
      const src = read(`supabase/functions/${f}/index.ts`);
      expect(src, f).toContain('FIRECRAWL_SEARCH_URL');
      expect(src, f).toContain('searchHits(');
      expect(src, f).not.toContain('v1/search');
    }
    const { FIRECRAWL_SEARCH_URL } = await import('../supabase/functions/_shared/news');
    expect(FIRECRAWL_SEARCH_URL).toBe('https://api.firecrawl.dev/v2/search');
  });

  it('reads results grouped by source (v2) and as a plain list (v1)', async () => {
    const { searchHits } = await import('../supabase/functions/_shared/news');
    const a = { url: 'https://a.test/x-y-z', title: 'A' };
    const b = { url: 'https://b.test/x-y-z', title: 'B' };
    expect(searchHits({ success: true, data: { web: [a], news: [b] } })).toEqual([a, b]);
    expect(searchHits({ data: [a] })).toEqual([a]);
    expect(searchHits({ success: false, error: 'x' })).toEqual([]);
    expect(searchHits(null)).toEqual([]);
  });

  it('dates 0082 after Lovable\'s 0081 record, so the migration runner does not skip it', () => {
    const entries = JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries as { tag: string; when: number }[];
    const e81 = entries.find(e => e.tag === '0081_run_pending_shop_set_and_advent')!;
    const e82 = entries.find(e => e.tag === '0082_news_refresh_every_two_hours')!;
    expect(e82.when).toBe(1797000000082);
    expect(e82.when).toBeGreaterThan(e81.when);
  });
});

describe('stories get a picture', () => {
  it('searches web and news together in every news function', () => {
    for (const f of ['refresh-market-news', 'fetch-market-news', 'fetch-aerospace-news']) {
      expect(read(`supabase/functions/${f}/index.ts`), f).toContain('sources: SEARCH_SOURCES,');
    }
  });

  it("takes a news result's own picture when the page has none", async () => {
    const { SEARCH_SOURCES, imageOf } = await import('../supabase/functions/_shared/news');
    expect(SEARCH_SOURCES).toEqual(['web', 'news']);
    expect(imageOf({ imageUrl: 'https://img.test/story.jpg' })).toBe('https://img.test/story.jpg');
    expect(imageOf({ metadata: { ogImage: 'https://img.test/og.jpg' }, imageUrl: 'https://img.test/small.jpg' })).toBe('https://img.test/og.jpg');
    expect(imageOf({ imageUrl: 'https://img.test/site-logo.png' })).toBeNull();
  });
});

describe('the feed grows instead of being wiped', () => {
  // A tiny stand-in for the database client: records what each call does to the news_items rows.
  function fakeDb(rows: { id: string; market_id: string; source_url: string; published_at: string }[]) {
    const db = { rows: [...rows], inserted: [] as unknown[] };
    const from = () => {
      let filters: ((r: typeof rows[number]) => boolean)[] = [];
      let op: 'select' | 'delete' = 'select';
      let desc = false;
      const q: Record<string, unknown> = {
        select: () => { op = 'select'; return q; },
        delete: () => { op = 'delete'; return q; },
        insert: (r: typeof rows) => { db.inserted.push(...r); db.rows.push(...r.map((x, i) => ({ id: `n${db.rows.length + i}`, published_at: new Date().toISOString(), ...x }))); return Promise.resolve({ error: null }); },
        eq: (k: string, v: string) => { filters.push(r => (r as Record<string, string>)[k] === v); return q; },
        lt: (k: string, v: string) => { filters.push(r => (r as Record<string, string>)[k] < v); return q; },
        in: (k: string, v: string[]) => { filters.push(r => v.includes((r as Record<string, string>)[k])); return q; },
        order: (_k: string, o: { ascending: boolean }) => { desc = !o.ascending; return q; },
        then: (res: (v: unknown) => void) => {
          const hit = db.rows.filter(r => filters.every(f => f(r)));
          if (op === 'delete') { db.rows = db.rows.filter(r => !hit.includes(r)); filters = []; return res({ error: null }); }
          const sorted = [...hit].sort((a, b) => (desc ? b.published_at.localeCompare(a.published_at) : a.published_at.localeCompare(b.published_at)));
          filters = []; return res({ data: sorted, error: null });
        },
      };
      return q;
    };
    return { db, client: { from } };
  }
  const day = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

  it('adds new stories, drops those older than a week, and keeps the newest 20', async () => {
    const { addStories, savedUrls, KEEP_STORIES } = await import('../supabase/functions/_shared/news');
    const old = Array.from({ length: 19 }, (_, i) => ({ id: `o${i}`, market_id: 'aerospace', source_url: `https://a.test/s-${i}-x`, published_at: day(1 + i * 0.1) }));
    const stale = { id: 'stale', market_id: 'aerospace', source_url: 'https://a.test/old-old-x', published_at: day(9) };
    const other = { id: 'cy', market_id: 'cybersecurity', source_url: 'https://c.test/c-c-x', published_at: day(1) };
    const { db, client } = fakeDb([...old, stale, other]);
    expect((await savedUrls(client, 'aerospace')).has('https://a.test/s-0-x')).toBe(true);
    const err = await addStories(client, 'aerospace', [1, 2, 3].map(n => ({ market_id: 'aerospace', source_url: `https://a.test/new-${n}-x` })));
    expect(err).toBeNull();
    const aero = db.rows.filter(r => r.market_id === 'aerospace');
    expect(aero).toHaveLength(KEEP_STORIES);
    expect(aero.some(r => r.id === 'stale')).toBe(false);
    expect(aero.filter(r => r.source_url.includes('/new-'))).toHaveLength(3);
    expect(db.rows.some(r => r.id === 'cy')).toBe(true);
  });

  it('only saves and alerts for stories not seen before, in both news functions', () => {
    const scheduled = read('supabase/functions/refresh-market-news/index.ts');
    expect(scheduled).toContain(".filter(r => !seen.has(r.url ?? ''))");
    expect(scheduled).toContain('await addStories(supabase, marketId, newsRows)');
    expect(scheduled).not.toContain(".from('news_items').delete().eq('market_id', marketId);\n  const { error: insertError }");
    const asked = read('supabase/functions/fetch-market-news/index.ts');
    expect(asked).toContain('newsItems.filter(item => !seen.has(item.sourceUrl))');
    expect(asked).toContain('await addStories(supabase, marketId, dbRows)');
  });
});
