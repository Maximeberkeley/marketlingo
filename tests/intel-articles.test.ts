import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isArticle } from '../mobile/lib/newsFilter';
import { MIN_STORIES_TO_REPLACE, imageOf, isArticle as serverIsArticle, pickStories } from '../supabase/functions/_shared/news';

const read = (p: string) => readFileSync(path.resolve(__dirname, '..', p), 'utf8');

// What Intel showed on Dec 6 (founder screenshots): none of these is a story.
const JUNK: [string, string][] = [
  ['Latest New Balance news', 'https://www.bleepingcomputer.com/tag/new-balance/'],
  ['Latest Plaid Karte news', 'https://www.bleepingcomputer.com/tag/plaid-karte/'],
  ['.cryptedmicro, - Ransomware Help & Tech Support', 'https://www.bleepingcomputer.com/forums/t/812345/cryptedmicro/'],
  ['https://www.darkreading.com/cdn-cgi/challenge-platform/h/b/orchestrate', 'https://www.darkreading.com/cdn-cgi/challenge-platform/h/b/orchestrate'],
  ['Just a moment...', 'https://www.darkreading.com/cyberattacks-data-breaches/some-real-looking-slug-here'],
  ['TRI/TRE Jobs - FlightJobs', 'https://jobs.flightglobal.com/jobs/tri-tre/'],
  ['Daily Briefs', 'https://aviationweek.com/daily-briefs'],
  ['Cybersecurity news and analysis for leaders', 'https://www.securityweek.com/'],
  ['Industry News', ''],
];
const STORIES: [string, string][] = [
  ['Tianwen-2 collects first samples from tiny asteroid Kamoʻoalewa', 'https://spacenews.com/tianwen-2-collects-first-samples-from-tiny-asteroid-kamooalewa/'],
  ['FAA finalizes powered-lift training rule', 'https://aviationweek.com/aerospace/advanced-air-mobility/faa-finalizes-powered-lift-training-rule'],
  ['Airbus raises A320 production target for 2027', 'https://www.reuters.com/business/aerospace-defense/airbus-raises-a320-production-target-2027-2026-12-05/'],
  ['Microsoft patches Windows zero-day exploited in ransomware attacks', 'https://www.bleepingcomputer.com/news/security/microsoft-patches-windows-zero-day-exploited-in-ransomware-attacks/'],
  ['Hospital chain says patient data stolen in August breach', 'https://therecord.media/hospital-chain-patient-data-stolen-august-breach'],
];

describe('Intel shows only real stories', () => {
  it('drops tag pages, forum threads, job boards, section fronts and bot-check pages', () => {
    for (const [title, url] of JUNK) expect(isArticle(title, url), title).toBe(false);
  });

  it('keeps real articles', () => {
    for (const [title, url] of STORIES) expect(isArticle(title, url), title).toBe(true);
  });

  it('uses the same rule on the phone and on the server', () => {
    for (const [title, url] of [...JUNK, ...STORIES]) expect(serverIsArticle(title, url), title).toBe(isArticle(title, url));
  });

  it('filters saved rows on the Intel screen and on Home', () => {
    const intel = read('mobile/components/home/DailyNews.tsx');
    expect(intel).toContain('const stories = (data ?? []).filter(realStory);');
    expect(intel).toContain('(fallback ?? []).filter(realStory)');
    expect(read('mobile/hooks/useHomeData.ts')).toContain('isArticle(n.title, n.source_url)');
  });
});

describe('the server keeps articles and their pictures', () => {
  const result = (title: string, url: string, extra: Record<string, unknown> = {}) => ({ title, url, ...extra });

  it('puts stories with a picture first and never repeats an address', () => {
    const [a, b, c] = STORIES;
    const picked = pickStories([
      result(JUNK[0][0], JUNK[0][1], { metadata: { ogImage: 'https://x.test/tag.jpg' } }),
      result(a[0], a[1]),
      result(b[0], b[1], { metadata: { ogImage: 'https://x.test/b.jpg' } }),
      result(b[0], b[1], { metadata: { ogImage: 'https://x.test/b.jpg' } }),
      result(c[0], c[1], { html: '<meta property="og:image" content="https://x.test/c.jpg">' }),
    ], 15);
    expect(picked.map(p => p.url)).toEqual([b[1], c[1], a[1]]);
  });

  it('finds the share image, and skips logos and tracking pixels', () => {
    expect(imageOf({ metadata: { ogImage: 'https://x.test/story.jpg' } })).toBe('https://x.test/story.jpg');
    expect(imageOf({ metadata: { 'og:image': ['https://x.test/first.jpg'] } })).toBe('https://x.test/first.jpg');
    expect(imageOf({ html: '<meta content="https://x.test/tw.jpg" name="twitter:image">' })).toBe('https://x.test/tw.jpg');
    expect(imageOf({ metadata: { ogImage: 'https://x.test/site-logo.png' }, markdown: '![](https://x.test/pixel.gif) ![chart](https://x.test/chart.png)' })).toBe('https://x.test/chart.png');
    expect(imageOf({ markdown: 'no picture here' })).toBeNull();
  });

  it('saves the picture from the scheduled refresh too, and never replaces stories with a thin result', () => {
    const scheduled = read('supabase/functions/refresh-market-news/index.ts');
    expect(scheduled).toContain('image_url: imageOf(item)');
    expect(scheduled).toContain("scrapeOptions: { formats: ['markdown'] }");
    expect(scheduled).toContain('if (top.length < MIN_STORIES_TO_REPLACE)');
    const asked = read('supabase/functions/fetch-market-news/index.ts');
    expect(asked).toContain('pickStories(allResults, 15)');
    expect(asked).toContain('if (newsItems.length >= MIN_STORIES_TO_REPLACE)');
    expect(MIN_STORIES_TO_REPLACE).toBe(3);
  });
});
