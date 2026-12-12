/**
 * Shared by fetch-market-news (asked by the phone) and refresh-market-news (the twice-daily schedule).
 * A web search for "site:example.com" returns whatever the site has: tag pages ("Latest X news"), forum
 * threads, job boards, bot-check pages. Those are not stories and have no picture, so Intel filled with
 * blank cards. Only real articles are kept, and the ones with a picture come first.
 * The phone keeps the same isArticle rule in mobile/lib/newsFilter.ts (tests/intel-articles.test.ts holds
 * the two together), so junk saved earlier disappears as soon as the app updates.
 */

/** Path segments that mark a listing, a forum, a utility page or a bot check, not an article. */
const NOT_ARTICLE_PATH = /(^|\/)(tags?|topics?|categor(y|ies)|authors?|forums?|search|cdn-cgi|page|about|contact|newsletters?|subscribe|login|signin|register|events?|webinars?|jobs?|careers?|podcasts?|videos?|whitepapers?|resources?|sponsored|advertise)(\/|$)/i;
/** Titles of listings, forums and error or bot-check pages. */
const NOT_ARTICLE_TITLE = /^(latest .+ news|just a moment|attention required|access denied|page not found|404|home|news|subscribe|sign in|log in)\b|tech support|\bforums?\b|\bjobs\b|^https?:/i;

/** True for a page that reads like one news story: a headline of a few words at an article-shaped address. */
export function isArticle(title: string | null | undefined, url: string | null | undefined): boolean {
  const t = (title ?? '').trim();
  if (t.length < 25 || t.split(/\s+/).length < 4 || NOT_ARTICLE_TITLE.test(t)) return false;
  let path: string;
  let host: string;
  try {
    const u = new URL(url ?? '');
    path = u.pathname;
    host = u.hostname;
  } catch {
    return false;
  }
  if (/^(jobs|forums?|careers|events|shop|store)\./i.test(host)) return false;
  if (NOT_ARTICLE_PATH.test(path)) return false;
  // An article address ends in a slug of several words or carries an id; a section front ("/news/") does not.
  const segments = path.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  return (last.match(/-/g) ?? []).length >= 2 || /\d{4,}/.test(path);
}

const BAD_IMAGE = /icon|logo|avatar|favicon|badge|sprite|pixel|1x1|tracking|placeholder|default[-_]?(image|share|og)/i;
const okImage = (u: unknown): u is string => typeof u === 'string' && /^https?:\/\//i.test(u) && !BAD_IMAGE.test(u);

/** The story's picture from a Firecrawl search result: its share image, else the first real image in the text. */
// deno-lint-ignore no-explicit-any
export function imageOf(item: any): string | null {
  const meta = item?.metadata ?? {};
  // News results (sources "news") carry their own picture as imageUrl; scraped pages carry it in their metadata.
  for (const c of [meta.ogImage, meta['og:image'], meta.image, meta['twitter:image'], meta.twitterImage, item?.imageUrl, item?.image]) {
    const one = Array.isArray(c) ? c[0] : c;
    if (okImage(one)) return one;
  }
  const html: string = typeof item?.html === 'string' ? item.html : '';
  if (html) {
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    if (m && okImage(m[1])) return m[1];
  }
  const md: string = typeof item?.markdown === 'string' ? item.markdown : '';
  for (const m of md.matchAll(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g)) {
    if (okImage(m[1])) return m[1];
  }
  return null;
}

/** Real articles only, one per address, the ones with a picture first, at most `max`. */
// deno-lint-ignore no-explicit-any
export function pickStories<T extends { url?: string; title?: string }>(results: T[], max: number): T[] {
  const seen = new Set<string>();
  const good: T[] = [];
  for (const r of results) {
    if (!r?.url || seen.has(r.url) || !isArticle(r.title, r.url)) continue;
    seen.add(r.url);
    good.push(r);
  }
  return [...good.filter(r => imageOf(r)), ...good.filter(r => !imageOf(r))].slice(0, max);
}

/** Fewer good stories than this and the saved set is kept: a thin search must not empty Intel. */
export const MIN_STORIES_TO_REPLACE = 3;

/** Firecrawl's search address. Version 1 stopped answering (Dec 2026), which emptied every news run. */
export const FIRECRAWL_SEARCH_URL = 'https://api.firecrawl.dev/v2/search';
/**
 * Search the web and Google News together. Web results are scraped pages; news results are dated articles
 * that come with their own picture (imageUrl), so a story has a picture even when its page hides one.
 */
export const SEARCH_SOURCES = ['web', 'news'];

/**
 * The results of a Firecrawl search answer. Version 2 groups them by source ({ data: { web: [...] } });
 * version 1 sent a plain list. Both are read, so a change on their side cannot silently empty a run again.
 */
// deno-lint-ignore no-explicit-any
export function searchHits(json: any): any[] {
  const d = json?.data;
  if (Array.isArray(d)) return d;
  if (d && typeof d === 'object') return [...(Array.isArray(d.web) ? d.web : []), ...(Array.isArray(d.news) ? d.news : [])];
  return [];
}

/** How many stories an industry keeps, and for how long. New finds are added; nothing is wiped. */
export const KEEP_STORIES = 20;
export const KEEP_DAYS = 7;

/** The addresses already saved for an industry, so a run only adds stories it has not seen. */
// deno-lint-ignore no-explicit-any
export async function savedUrls(supabase: any, marketId: string): Promise<Set<string>> {
  const { data } = await supabase.from('news_items').select('source_url').eq('market_id', marketId);
  return new Set(((data ?? []) as { source_url: string | null }[]).map(r => r.source_url ?? '').filter(Boolean));
}

/**
 * Adds an industry's new stories and keeps its feed to the newest KEEP_STORIES of the last KEEP_DAYS.
 * Every run used to delete the industry's stories and save only the last day's dozen, so Intel stayed thin;
 * now each run adds to the feed. Returns the error message, or null.
 */
// deno-lint-ignore no-explicit-any
export async function addStories(supabase: any, marketId: string, rows: { source_url: string }[]): Promise<string | null> {
  if (rows.length) {
    const { error } = await supabase.from('news_items').insert(rows);
    if (error) return error.message;
  }
  const cutoff = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
  await supabase.from('news_items').delete().eq('market_id', marketId).lt('published_at', cutoff);
  const { data } = await supabase.from('news_items').select('id').eq('market_id', marketId)
    .order('published_at', { ascending: false });
  const extra = ((data ?? []) as { id: string }[]).slice(KEEP_STORIES).map(r => r.id);
  if (extra.length) await supabase.from('news_items').delete().in('id', extra);
  return null;
}

