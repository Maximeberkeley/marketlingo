/**
 * Which saved Intel rows are real stories. The server search can save tag pages ("Latest X news"), forum
 * threads, job boards and bot-check pages; they have no picture and are not news, so the phone never shows
 * them. Same rule as the server's (supabase/functions/_shared/news.ts); tests/intel-articles.test.ts holds
 * the two together.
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
