import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { FIRECRAWL_SEARCH_URL, SEARCH_SOURCES, addStories, imageOf, pickStories, savedUrls, searchHits } from '../_shared/news.ts';

/**
 * refresh-market-news
 * 
 * Runs as service role (no user auth needed) to:
 * 1. Fetch fresh articles via Firecrawl for every active market
 * 2. Upsert them into news_items table with today's published_at
 * 3. Optionally enhance summaries with AI (Lovable AI gateway)
 * 4. Send push notifications to subscribed users
 * 
 * Designed to be called by pg_cron 2× per day (8am + 6pm UTC).
 * Can also be triggered on-demand via POST with { marketId?: string }.
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ─── Market search configs ──────────────────────────────────────────────────

/** Results per search query. Each one is a scraped page, so it costs Firecrawl credits and time. */
const SEARCH_LIMIT = 4;
/** Markets refreshed by one scheduled run (every two hours; see 0082_news_refresh_every_two_hours.sql). */
const MARKETS_PER_RUN = 4;

/** The markets whose newest saved story is oldest; markets with no stories come first. */
// deno-lint-ignore no-explicit-any
async function oldestMarkets(supabase: any, count: number): Promise<string[]> {
  const all = Object.keys(marketSearchConfig);
  const { data, error } = await supabase.from('news_items').select('market_id, published_at');
  if (error || !Array.isArray(data)) return all.slice(0, count);
  const newest: Record<string, number> = {};
  for (const r of data as { market_id: string; published_at: string | null }[]) {
    const t = r.published_at ? Date.parse(r.published_at) : 0;
    if (!(r.market_id in newest) || t > newest[r.market_id]) newest[r.market_id] = t;
  }
  return [...all].sort((a, b) => (newest[a] ?? 0) - (newest[b] ?? 0)).slice(0, count);
}

const marketSearchConfig: Record<string, { queries: string[]; categories: string[]; label: string }> = {
  aerospace: {
    queries: ['site:aviationweek.com aerospace', 'site:spacenews.com', 'site:flightglobal.com aviation'],
    categories: ['Space', 'Aviation', 'Defense', 'Deals', 'Innovation'],
    label: 'Aerospace & Defense',
  },
  ai: {
    queries: ['site:techcrunch.com artificial intelligence', 'site:wired.com AI machine learning', 'site:venturebeat.com AI'],
    categories: ['Models', 'Hardware', 'Research', 'Startups', 'Enterprise'],
    label: 'Artificial Intelligence',
  },
  biotech: {
    queries: ['site:fiercebiotech.com', 'site:biopharmadive.com', 'site:statnews.com biotech'],
    categories: ['Clinical', 'FDA', 'Deals', 'Research', 'IPO'],
    label: 'Biotech',
  },
  cleanenergy: {
    queries: ['site:renewableenergyworld.com', 'site:utilitydive.com clean energy', 'site:greentechmedia.com'],
    categories: ['Solar', 'Wind', 'Storage', 'Grid', 'Policy'],
    label: 'Clean Energy',
  },
  climatetech: {
    queries: ['site:canarymedia.com', 'site:greenbiz.com climate', 'site:climatechangenews.com'],
    categories: ['Carbon', 'Policy', 'Investment', 'Tech', 'Impact'],
    label: 'Climate Tech',
  },
  cybersecurity: {
    queries: ['site:darkreading.com', 'site:bleepingcomputer.com', 'site:therecord.media cybersecurity'],
    categories: ['Threats', 'Defense', 'Enterprise', 'Breach', 'Policy'],
    label: 'Cybersecurity',
  },
  ev: {
    queries: ['site:electrek.co', 'site:insideevs.com', 'site:chargedevs.com'],
    categories: ['Vehicles', 'Charging', 'Battery', 'Policy', 'Deals'],
    label: 'Electric Vehicles',
  },
  fintech: {
    queries: ['site:fintechfutures.com', 'site:pymnts.com fintech', 'site:finextra.com'],
    categories: ['Payments', 'Banking', 'Crypto', 'Lending', 'Deals'],
    label: 'Fintech',
  },
  healthtech: {
    queries: ['site:mobihealthnews.com', 'site:healthcareitnews.com', 'site:fiercehealthcare.com digital health'],
    categories: ['Telehealth', 'AI', 'Devices', 'FDA', 'Deals'],
    label: 'Health Tech',
  },
  logistics: {
    queries: ['site:freightwaves.com', 'site:supplychaindive.com', 'site:dcvelocity.com logistics'],
    categories: ['Shipping', 'Last-Mile', 'Automation', 'Supply Chain', 'Tech'],
    label: 'Logistics',
  },
  neuroscience: {
    queries: ['site:neurosciencenews.com', 'site:statnews.com brain'],
    categories: ['BCI', 'Research', 'FDA', 'Therapeutics', 'Devices'],
    label: 'Neuroscience',
  },
  robotics: {
    queries: ['site:therobotreport.com', 'site:roboticsandautomationnews.com'],
    categories: ['Industrial', 'Service', 'AI', 'Humanoid', 'Deals'],
    label: 'Robotics',
  },
  spacetech: {
    queries: ['site:spacenews.com', 'site:arstechnica.com space', 'site:nasaspaceflight.com'],
    categories: ['Launch', 'Satellites', 'Exploration', 'Commercial', 'Policy'],
    label: 'Space Tech',
  },
  agtech: {
    queries: ['site:agfundernews.com', 'site:agweb.com technology'],
    categories: ['Precision', 'Biotech', 'Climate', 'Robotics', 'Deals'],
    label: 'AgTech',
  },
  web3: {
    queries: ['site:theblock.co', 'site:coindesk.com', 'site:decrypt.co blockchain'],
    categories: ['DeFi', 'NFT', 'Layer2', 'Regulation', 'Deals'],
    label: 'Web3',
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getCategoryFromContent(title: string, content: string, marketId: string): string {
  const combined = (title + ' ' + content).toLowerCase();
  const config = marketSearchConfig[marketId];
  if (!config) return 'Industry';

  if (marketId === 'aerospace') {
    if (combined.includes('spacex') || combined.includes('rocket') || combined.includes('launch')) return 'Space';
    if (combined.includes('boeing') || combined.includes('airbus') || combined.includes('airline')) return 'Aviation';
    if (combined.includes('defense') || combined.includes('military')) return 'Defense';
  } else if (marketId === 'ai') {
    if (combined.includes('gpt') || combined.includes('llm') || combined.includes('model')) return 'Models';
    if (combined.includes('chip') || combined.includes('gpu') || combined.includes('nvidia')) return 'Hardware';
    if (combined.includes('startup') || combined.includes('funding')) return 'Startups';
  } else if (marketId === 'biotech') {
    if (combined.includes('fda') || combined.includes('approval')) return 'FDA';
    if (combined.includes('trial') || combined.includes('phase')) return 'Clinical';
    if (combined.includes('acquisition') || combined.includes('deal')) return 'Deals';
  }

  if (combined.includes('funding') || combined.includes('raises') || combined.includes('investment')) return 'Deals';
  if (combined.includes('research') || combined.includes('study') || combined.includes('discovery')) return 'Research';
  return config.categories[0] || 'Industry';
}

async function sendPushNotifications(
  supabase: any,
  marketId: string,
  topHeadline: string,
): Promise<number> {
  try {
    // Get users subscribed to this market with push tokens and news alerts enabled
    const { data: profiles, error } = await supabase
      .from('profiles')
      .select('push_token, notification_preferences')
      .eq('selected_market', marketId)
      .not('push_token', 'is', null);

    if (error || !profiles || profiles.length === 0) return 0;

    const marketLabel = marketSearchConfig[marketId]?.label || marketId;
    let sent = 0;
    // One phone can hold several accounts; never alert the same device twice.
    const seenTokens = new Set<string>();

    for (const profile of profiles) {
      const prefs = profile.notification_preferences as any;
      // Only send if user has news alerts enabled (default true)
      if (prefs && prefs.newsAlerts === false) continue;

      const token = profile.push_token;
      if (!token || seenTokens.has(token)) continue;
      seenTokens.add(token);

      try {
        // Send via Expo Push API
        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: token,
            title: `${marketLabel} News`,
            body: topHeadline,
            data: { type: 'news', marketId, route: '/(tabs)/home' },
            sound: 'default',
            badge: 0,
          }),
        });
        sent++;
      } catch (_) {
        // Skip individual failures
      }
    }

    console.log(`[push] Sent ${sent} notifications for ${marketId}`);
    return sent;
  } catch (e) {
    console.error(`[push] Error sending notifications:`, (e as Error).message);
    return 0;
  }
}

async function fetchAndPersistMarket(
  supabase: any,
  firecrawlKey: string,
  lovableKey: string | undefined,
  marketId: string,
): Promise<{ inserted: number; notified: number; errors: string[] }> {
  const config = marketSearchConfig[marketId];
  if (!config) return { inserted: 0, notified: 0, errors: [`No config for ${marketId}`] };

  const allResults: any[] = [];
  const errors: string[] = [];

  // The day's results for each query, all queries at once (one after another took minutes per run). Markdown
  // only: the story's picture comes from the page metadata, and a full html copy only made each search slower.
  await Promise.all(config.queries.map(async (query) => {
    try {
      const res = await fetch(FIRECRAWL_SEARCH_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${firecrawlKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          limit: SEARCH_LIMIT,
          tbs: 'qdr:d',
          sources: SEARCH_SOURCES,
          scrapeOptions: { formats: ['markdown'] },
        }),
      });

      if (!res.ok) {
        // 402 means the Firecrawl credits are used up; 429 means too many requests.
        errors.push(`Firecrawl ${query}: ${res.status} ${(await res.text().catch(() => '')).slice(0, 160)}`);
        return;
      }
      const data = await res.json();
      allResults.push(...searchHits(data));
    } catch (e) {
      errors.push(`Firecrawl fetch error: ${(e as Error).message}`);
    }
  }));

  // Real articles only (no tag pages, forums or bot checks), the ones with a picture first. A thin result
  // keeps the saved set instead of replacing it.
  // Only stories this industry has not saved yet: the feed grows, and nobody is alerted twice.
  const seen = await savedUrls(supabase, marketId);
  const top = pickStories(allResults, 12).filter(r => !seen.has(r.url ?? ''));
  if (top.length === 0) {
    errors.push(`No new articles in ${allResults.length} results; kept the saved stories`);
    return { inserted: 0, notified: 0, errors };
  }

  // Build news items
  interface NewsRow {
    market_id: string;
    title: string;
    source_name: string;
    source_url: string;
    published_at: string;
    category_tag: string;
    summary: string;
    // The schedule used to save stories without their picture, wiping the ones the phone had fetched.
    image_url: string | null;
  }

  const newsRows: NewsRow[] = top.map((item: any) => {
    let sourceName = 'News';
    try {
      const hostname = new URL(item.url).hostname.replace('www.', '');
      sourceName = hostname.split('.')[0];
      sourceName = sourceName.charAt(0).toUpperCase() + sourceName.slice(1);
    } catch (_) { /* ok */ }

    let summary = item.description || item.snippet || '';
    if (item.markdown && item.markdown.length > summary.length) {
      const paragraphs = item.markdown.split('\n').filter((p: string) => p.trim().length > 50);
      summary = paragraphs[0]?.substring(0, 250) || summary;
    }
    summary = summary.replace(/\[.*?\]/g, '').replace(/\n/g, ' ').trim();
    if (summary.length > 200) summary = summary.substring(0, 200) + '...';

    return {
      market_id: marketId,
      title: item.title || 'Industry News',
      source_name: sourceName,
      source_url: item.url,
      published_at: new Date().toISOString(),
      category_tag: getCategoryFromContent(item.title || '', item.markdown || '', marketId),
      summary,
      image_url: imageOf(item),
    };
  });

  // AI-enhance summaries
  if (lovableKey && newsRows.length > 0) {
    try {
      const marketName = marketId.charAt(0).toUpperCase() + marketId.slice(1);
      const prompt = `You are a ${marketName} industry analyst. For each headline, write a 1-sentence insight (15-25 words) explaining why this matters for startups and investors in this space.

Headlines:
${newsRows.map((n, i) => `${i + 1}. ${n.title}: ${n.summary}`).join('\n')}

Respond with a JSON array of insight strings only, no other text.`;

      const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${lovableKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: 'You are an industry analyst. Respond only with valid JSON arrays.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.3,
        }),
      });

      if (aiRes.ok) {
        const aiData = await aiRes.json();
        const content = aiData.choices?.[0]?.message?.content || '';
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const insights: string[] = JSON.parse(jsonMatch[0]);
          newsRows.forEach((row, i) => {
            if (insights[i] && typeof insights[i] === 'string') {
              row.summary = insights[i];
            }
          });
        }
      }
    } catch (e) {
      errors.push(`AI summary error: ${(e as Error).message}`);
    }
  }

  // Add the new stories to the feed (the newest 20 of the week stay).
  const insertError = await addStories(supabase, marketId, newsRows);
  if (insertError) {
    errors.push(`DB insert error: ${insertError}`);
    return { inserted: 0, notified: 0, errors };
  }

  console.log(`[refresh-market-news] ${marketId}: inserted ${newsRows.length} articles`);

  // Send push notifications with top headline
  const topHeadline = newsRows[0]?.title || 'New articles available';
  const notified = await sendPushNotifications(supabase, marketId, topHeadline);

  return { inserted: newsRows.length, notified, errors };
}

// ─── Handler ─────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const firecrawlKey = Deno.env.get('FIRECRAWL_API_KEY');
    const lovableKey = Deno.env.get('LOVABLE_API_KEY');

    if (!firecrawlKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'FIRECRAWL_API_KEY not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // Which markets: the one asked for, or else the few whose stories are oldest. A run over all fifteen took
    // longer than a function may run and was cut off before it could finish; the schedule now runs every two
    // hours and each run takes the next few, so every market is refreshed several times a day.
    let marketsToRefresh: string[] = [];
    try {
      const body = await req.json().catch(() => ({}));
      if (body?.marketId && typeof body.marketId === 'string') {
        marketsToRefresh = [body.marketId];
      } else if (Number.isInteger(body?.count) && body.count > 0) {
        marketsToRefresh = await oldestMarkets(supabase, Math.min(body.count, 15));
      }
    } catch (_) { /* no body: the default batch */ }
    if (!marketsToRefresh.length) marketsToRefresh = await oldestMarkets(supabase, MARKETS_PER_RUN);

    console.log(`[refresh-market-news] Refreshing ${marketsToRefresh.length} markets`);

    const results: Record<string, { inserted: number; notified: number; errors: string[] }> = {};

    for (const marketId of marketsToRefresh) {
      results[marketId] = await fetchAndPersistMarket(supabase, firecrawlKey, lovableKey, marketId);
      // Every market's outcome in the logs, so a failing run says why (credits, rate limit, no articles).
      console.log(`[refresh-market-news] ${marketId}: inserted ${results[marketId].inserted}${results[marketId].errors.length ? `; ${results[marketId].errors.join(' | ')}` : ''}`);
      // Brief pause to respect Firecrawl rate limits
      await new Promise((r) => setTimeout(r, 500));
    }

    const totalInserted = Object.values(results).reduce((s, r) => s + r.inserted, 0);
    const totalNotified = Object.values(results).reduce((s, r) => s + r.notified, 0);
    console.log(`[refresh-market-news] Done. Inserted: ${totalInserted}, Notified: ${totalNotified}`);

    return new Response(
      JSON.stringify({ success: true, refreshed: marketsToRefresh.length, totalInserted, totalNotified, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('[refresh-market-news] Fatal error:', error);
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
