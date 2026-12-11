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
