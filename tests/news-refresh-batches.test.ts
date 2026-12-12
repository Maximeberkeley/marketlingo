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
    const tags = JSON.parse(read('drizzle/migrations/meta/_journal.json')).entries.map((e: { tag: string }) => e.tag);
    expect(tags[tags.length - 1]).toBe('0082_news_refresh_every_two_hours');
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
