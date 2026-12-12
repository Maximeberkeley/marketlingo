const NOT_ARTICLE_PATH = /(^|\/)(tags?|topics?|categor(y|ies)|authors?|forums?|search|cdn-cgi|page|about|contact|newsletters?|subscribe|login|signin|register|events?|webinars?|jobs?|careers?|podcasts?|videos?|whitepapers?|resources?|sponsored|advertise)(\/|$)/i;
const NOT_ARTICLE_TITLE = /^(latest .+ news|just a moment|attention required|access denied|page not found|404|home|news|subscribe|sign in|log in)\b|tech support|\bforums?\b|\bjobs\b|^https?:/i;
function isArticle(title, url) {
  const t = (title ?? "").trim();
  if (t.length < 25 || t.split(/\s+/).length < 4 || NOT_ARTICLE_TITLE.test(t)) return false;
  let path;
  let host;
  try {
    const u = new URL(url ?? "");
    path = u.pathname;
    host = u.hostname;
  } catch {
    return false;
  }
  if (/^(jobs|forums?|careers|events|shop|store)\./i.test(host)) return false;
  if (NOT_ARTICLE_PATH.test(path)) return false;
  const segments = path.split("/").filter(Boolean);
  const last = segments[segments.length - 1] ?? "";
  return (last.match(/-/g) ?? []).length >= 2 || /\d{4,}/.test(path);
}
export {
  isArticle
};
