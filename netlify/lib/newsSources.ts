import { storyKey } from '../../src/lib/signals';
import { finnhubNews, googleNews, nasdaqNews, secFilings, yahooNews, type ServerHeadline } from './feeds';
import { isAbout, profiles, type Profile } from './relevance';
import { readServer, writeServer } from './state';
import { hashKey } from './aiBudget';

/** Finnhub key: FINNHUB_KEY (original name) or FINNHUB_API_KEY. */
export const finnhubKey = () => process.env.FINNHUB_KEY || process.env.FINNHUB_API_KEY || '';

const TRACKING = /^(utm_|\.tsrc$|ncid$|guccounter|guce_|cmpid$|src$|soc_|mod$|ref$)/i;

/** Same article address from two feeds: no protocol/www/#, tracking parameters dropped (ids in the query are kept). */
export function urlKey(raw: string): string {
  try {
    const u = new URL(raw);
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) u.searchParams.delete(k);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}${u.search}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

/**
 * One list from many feeds: only headlines really about the stock (feeds also return general market news about other
 * companies), the same story once per stock (same title or same address), newest first.
 */
export function mergeHeadlines(lists: ServerHeadline[][], prof: Record<string, Profile>): ServerHeadline[] {
  const seen = new Set<string>();
  const out: ServerHeadline[] = [];
  for (const list of lists) {
    for (const h of list) {
      if (!h.title || !isAbout(h.title, h.symbol, prof[h.symbol])) continue;
      const keys = [`${h.symbol}|t|${storyKey(h.title)}`, ...(h.url ? [`${h.symbol}|u|${urlKey(h.url)}`] : [])];
      if (keys.some((k) => seen.has(k))) continue;
      keys.forEach((k) => seen.add(k));
      out.push(h);
    }
  }
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/* ---------- Optional keyed sources (each skipped when its key is missing; free tiers, so cached and rationed) ---------- */

const env = (...names: string[]) => names.map((n) => process.env[n]?.trim()).find(Boolean) ?? '';
const cut = (v: unknown, n = 300) => String(v ?? '').slice(0, n);
const iso = (v: unknown) => {
  const d = new Date(typeof v === 'number' ? v : String(v ?? ''));
  return (isNaN(d.getTime()) ? new Date() : d).toISOString();
};

/** GET JSON with a per-source time limit. Errors name only the host (never the address, which can hold the key). */
export async function getJson<T>(url: string, init: RequestInit = {}, ms = 6000): Promise<T> {
  const host = new URL(url).hostname;
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) }).catch((e) => {
    throw new Error(e instanceof Error && e.name === 'TimeoutError' ? `${host}: no answer in ${ms / 1000} s (skipped this time)` : `${host}: ${e instanceof Error ? e.message : e}`);
  });
  if (res.status === 401 || res.status === 403) throw new Error(`${host}: key refused (HTTP ${res.status}), check it in Netlify`);
  if (res.status === 429) throw new Error(`${host}: free limit reached for now (skipped)`);
  if (!res.ok) throw new Error(`${host}: HTTP ${res.status}${res.status === 400 ? ' (check the key in Netlify)' : ''}`);
  return (await res.json()) as T;
}

/** One cached answer per blob key (no shared bucket, so parallel stocks don't overwrite each other). */
async function cachedKey<T>(key: string, ttlMs: number, make: () => Promise<T>): Promise<T> {
  let hit: { at: number; v: T } | null = null;
  try {
    hit = await readServer<{ at: number; v: T } | null>(`nc-${key}`, null);
  } catch {
    return make(); // no storage (local dev)
  }
  if (hit && Date.now() - hit.at < ttlMs) return hit.v;
  const v = await make();
  await writeServer(`nc-${key}`, { at: Date.now(), v }).catch(() => undefined);
  return v;
}

const isFresh = async (key: string, ttlMs: number) => {
  try {
    const hit = await readServer<{ at: number } | null>(`nc-${key}`, null);
    return !!hit && Date.now() - hit.at < ttlMs;
  } catch {
    return false;
  }
};

/** How many of `want` calls the free plan still allows in this day/minute (read and written once per run). */
export async function takeQuota(name: string, want: number, max: number, per: 'day' | 'minute'): Promise<number> {
  const slot = per === 'day' ? new Date().toISOString().slice(0, 10) : new Date().toISOString().slice(0, 16);
  try {
    const q = await readServer<{ slot: string; n: number }>(`quota-${name}`, { slot, n: 0 });
    const used = q.slot === slot ? q.n : 0;
    const n = Math.max(0, Math.min(want, max - used));
    if (n) await writeServer(`quota-${name}`, { slot, n: used + n });
    return n;
  } catch {
    return Math.min(want, max);
  }
}

/**
 * Per-stock source: fresh cache for each stock, and new calls only for the stale ones the free plan still allows.
 * Stocks over the limit simply wait for the next run.
 */
async function perStock(name: string, symbols: string[], ttlMs: number, max: number, per: 'day' | 'minute', perRun: number, fetchOne: (s: string) => Promise<ServerHeadline[]>): Promise<ServerHeadline[][]> {
  const fresh = await Promise.all(symbols.map((s) => isFresh(`${name}-${s}`, ttlMs)));
  const stale = symbols.filter((_, i) => !fresh[i]);
  const allowed = new Set(stale.slice(0, await takeQuota(name, Math.min(stale.length, perRun), max, per)));
  const use = symbols.filter((s, i) => fresh[i] || allowed.has(s));
  const got = await Promise.allSettled(use.map((s) => cachedKey(`${name}-${s}`, ttlMs, () => fetchOne(s))));
  const ok = got.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
  const bad = got.find((r): r is PromiseRejectedResult => r.status === 'rejected');
  if (bad && !ok.length) throw bad.reason; // e.g. a wrong key: say so; a single slow stock is just skipped
  return ok;
}

/** Alpha Vantage news & sentiment (ALPHAVANTAGE_API_KEY). Free: 25 calls a day, so 8 h cache and at most 20 a day here. */
async function alphaVantageNews(symbols: string[], key: string): Promise<ServerHeadline[][]> {
  return perStock('av', symbols, 8 * 3600_000, 20, 'day', 3, async (symbol) => {
    const j = await getJson<{ feed?: any[]; Information?: string; Note?: string; 'Error Message'?: string }>(
      `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&tickers=${encodeURIComponent(symbol)}&sort=LATEST&limit=50&apikey=${encodeURIComponent(key)}`,
    );
    const msg = j.Information ?? j.Note ?? j['Error Message'];
    if (!j.feed && msg) throw new Error(`alphavantage.co: ${/limit|premium|frequency/i.test(msg) ? 'free daily limit reached (skipped)' : msg.slice(0, 80)}`);
    return (j.feed ?? [])
      .filter((a) => (a.ticker_sentiment ?? []).some((t: any) => t.ticker === symbol && Number(t.relevance_score) >= 0.3))
      .slice(0, 15)
      .map((a) => {
        const t = String(a.time_published ?? '').replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3T$4:$5:$6Z');
        return { id: `av:${cut(a.url)}`, title: cut(a.title), url: cut(a.url, 1000), source: cut(a.source || 'Alpha Vantage', 80), publishedAt: iso(t), symbol };
      });
  });
}

/** Polygon.io / Massive news (POLYGON_API_KEY or MASSIVE_API_KEY). Free: 5 calls a minute, so 1 h cache. */
async function polygonNews(symbols: string[], key: string): Promise<ServerHeadline[][]> {
  return perStock('polygon', symbols, 3600_000, 5, 'minute', 5, async (symbol) => {
    const j = await getJson<{ results?: any[] }>(`https://api.polygon.io/v2/reference/news?ticker=${encodeURIComponent(symbol)}&order=desc&sort=published_utc&limit=15`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    return (j.results ?? []).map((a) => ({
      id: `polygon:${cut(a.id || a.article_url)}`, title: cut(a.title), url: cut(a.article_url, 1000), source: cut(a.publisher?.name || 'Polygon', 80), publishedAt: iso(a.published_utc), symbol,
    }));
  });
}

/** GNews search (GNEWS_API_KEY), by company name. Free: 100 calls a day, so 2 h cache and at most 80 a day here. */
async function gnewsNews(symbols: string[], key: string, prof: Record<string, Profile>): Promise<ServerHeadline[][]> {
  return perStock('gnews', symbols, 2 * 3600_000, 80, 'day', 4, async (symbol) => {
    const name = prof[symbol]?.name?.replace(/[,.]|\b(inc|corp|corporation|co|ltd|plc|class [a-c])\b/gi, ' ').replace(/\s+/g, ' ').trim();
    const q = name && !prof[symbol]?.etf ? `"${name}" OR ${symbol}` : `${symbol} stock`;
    const from = new Date(Date.now() - 2 * 86400_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const j = await getJson<{ articles?: any[] }>(`https://gnews.io/api/v4/search?q=${encodeURIComponent(q)}&lang=en&max=10&sortby=publishedAt&from=${from}&apikey=${encodeURIComponent(key)}`);
    return (j.articles ?? []).map((a) => ({ id: `gnews:${cut(a.url)}`, title: cut(a.title), url: cut(a.url, 1000), source: cut(a.source?.name || 'GNews', 80), publishedAt: iso(a.publishedAt), symbol }));
  });
}

/** Marketaux (MARKETAUX_API_KEY): one call for all your stocks. Free: 100 calls a day (3 articles each), 30 min cache. */
async function marketauxNews(symbols: string[], key: string): Promise<ServerHeadline[][]> {
  if (!symbols.length) return [];
  const list = [...symbols].sort();
  const id = `marketaux-${hashKey(list.join(','))}`;
  if (!(await isFresh(id, 30 * 60_000)) && !(await takeQuota('marketaux', 1, 90, 'day'))) return [];
  return [
    await cachedKey(id, 30 * 60_000, async () => {
      const after = new Date(Date.now() - 2 * 86400_000).toISOString().slice(0, 16);
      const j = await getJson<{ data?: any[]; error?: { message?: string } }>(
        `https://api.marketaux.com/v1/news/all?symbols=${encodeURIComponent(list.join(','))}&filter_entities=true&must_have_entities=true&language=en&published_after=${after}&api_token=${encodeURIComponent(key)}`,
      );
      const out: ServerHeadline[] = [];
      for (const a of j.data ?? []) {
        for (const e of a.entities ?? []) {
          if (!list.includes(e.symbol)) continue;
          out.push({ id: `marketaux:${cut(a.uuid || a.url)}:${e.symbol}`, title: cut(a.title), url: cut(a.url, 1000), source: cut(a.source || 'Marketaux', 80), publishedAt: iso(a.published_at), symbol: e.symbol });
        }
      }
      return out;
    }),
  ];
}

/* ---------- 🔎 Search the web for this ticker (Brave / Tavily / Exa): only for a stock that is about to get an AI check ---------- */

/** The web search in use: the first key set of BRAVE_SEARCH_API_KEY, TAVILY_API_KEY, EXA_API_KEY. */
export function webSearchProvider(): { name: 'Brave' | 'Tavily' | 'Exa'; key: string } | null {
  const b = env('BRAVE_SEARCH_API_KEY', 'BRAVE_API_KEY');
  if (b) return { name: 'Brave', key: b };
  const t = env('TAVILY_API_KEY');
  if (t) return { name: 'Tavily', key: t };
  const e = env('EXA_API_KEY');
  return e ? { name: 'Exa', key: e } : null;
}

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
};

/**
 * Fresh web results about one stock (last few days), as headlines marked "Web: site". Cached 3 h per stock and at most
 * 30 searches a day (free plans are monthly). No key, over the limit or an error = an empty list, never a failure.
 */
export async function webSearch(symbol: string): Promise<ServerHeadline[]> {
  const p = webSearchProvider();
  if (!p) return [];
  const ttl = 3 * 3600_000;
  try {
    const prof = await profiles([symbol]).catch(() => ({}) as Record<string, Profile>);
    if (!(await isFresh(`web-${symbol}`, ttl)) && !(await takeQuota('web', 1, 30, 'day'))) return [];
    const list = await cachedKey(`web-${symbol}`, ttl, async (): Promise<ServerHeadline[]> => {
      const name = prof[symbol]?.name;
      const q = `${name ? `${name} (${symbol})` : symbol} stock news`;
      const since = new Date(Date.now() - 3 * 86400_000).toISOString();
      const row = (title: unknown, url: unknown, when: unknown): ServerHeadline => ({
        id: `web:${cut(url)}`, title: cut(title), url: cut(url, 1000), source: `Web: ${hostOf(String(url ?? ''))}`.slice(0, 80), publishedAt: iso(when ?? Date.now()), symbol,
      });
      if (p.name === 'Brave') {
        const j = await getJson<{ results?: any[] }>(`https://api.search.brave.com/res/v1/news/search?q=${encodeURIComponent(q)}&count=10&freshness=pw&country=us&search_lang=en`, {
          headers: { Accept: 'application/json', 'X-Subscription-Token': p.key },
        });
        return (j.results ?? []).map((r) => row(r.title, r.url, r.page_age));
      }
      if (p.name === 'Tavily') {
        const j = await getJson<{ results?: any[] }>('https://api.tavily.com/search', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
          body: JSON.stringify({ query: q, topic: 'news', days: 3, max_results: 8 }),
        });
        return (j.results ?? []).map((r) => row(r.title, r.url, r.published_date));
      }
      const j = await getJson<{ results?: any[] }>('https://api.exa.ai/search', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': p.key },
        body: JSON.stringify({ query: q, type: 'auto', category: 'news', numResults: 8, startPublishedDate: since }),
      });
      return (j.results ?? []).map((r) => row(r.title, r.url, r.publishedDate));
    });
    return mergeHeadlines([list], prof).slice(0, 5);
  } catch {
    return [];
  }
}

/** Which news sources are switched on (for Settings). Never shows a key. */
export function newsSourceStatus(): { name: string; on: boolean; env?: string }[] {
  return [
    { name: 'Yahoo Finance', on: true },
    { name: 'Google News', on: true },
    { name: 'Nasdaq', on: true },
    { name: 'SEC filings', on: !!env('SEC_CONTACT_EMAIL'), env: 'SEC_CONTACT_EMAIL' },
    { name: 'Finnhub', on: !!finnhubKey(), env: 'FINNHUB_KEY' },
    { name: 'Alpha Vantage', on: !!env('ALPHAVANTAGE_API_KEY'), env: 'ALPHAVANTAGE_API_KEY' },
    { name: 'Marketaux', on: !!env('MARKETAUX_API_KEY'), env: 'MARKETAUX_API_KEY' },
    { name: 'Polygon', on: !!env('POLYGON_API_KEY', 'MASSIVE_API_KEY'), env: 'POLYGON_API_KEY' },
    { name: 'GNews', on: !!env('GNEWS_API_KEY'), env: 'GNEWS_API_KEY' },
    { name: `Web search${webSearchProvider() ? ` (${webSearchProvider()!.name})` : ''}`, on: !!webSearchProvider(), env: 'BRAVE_SEARCH_API_KEY' },
  ];
}

/** The keyed sources, as lists of headline lists (one job each, so one failing source never stops the others). */
function keyedJobs(symbols: string[], prof: Record<string, Profile>): Promise<ServerHeadline[][]>[] {
  const companies = symbols.filter((s) => !prof[s]?.etf);
  const jobs: Promise<ServerHeadline[][]>[] = [];
  const av = env('ALPHAVANTAGE_API_KEY');
  const mx = env('MARKETAUX_API_KEY');
  const pg = env('POLYGON_API_KEY', 'MASSIVE_API_KEY');
  const gn = env('GNEWS_API_KEY');
  if (av && companies.length) jobs.push(alphaVantageNews(companies, av));
  if (mx && companies.length) jobs.push(marketauxNews(companies, mx));
  if (pg) jobs.push(polygonNews(symbols, pg));
  if (gn) jobs.push(gnewsNews(symbols, gn, prof));
  return jobs;
}

/** Every news source that is switched on, for these stocks. A failing source is skipped; its error is reported. */
export async function collectNews(symbols: string[]): Promise<{ headlines: ServerHeadline[]; errors: string[]; prof: Record<string, Profile> }> {
  const prof = await profiles(symbols).catch(() => ({}) as Record<string, Profile>);
  const key = finnhubKey();
  const jobs: Promise<ServerHeadline[]>[] = [];
  for (const s of symbols) {
    // Official filings first: when two feeds carry the same story, the first one is kept.
    jobs.push(secFilings(s), yahooNews(s), nasdaqNews(s), googleNews(s));
    // Finnhub's free plan refuses funds (HTTP 403), so only ask it about companies.
    if (key && !prof[s]?.etf) jobs.push(finnhubNews(s, key));
  }
  const [settled, keyed] = await Promise.all([Promise.allSettled(jobs), Promise.allSettled(keyedJobs(symbols, prof))]);
  const errors = new Set<string>();
  const lists: ServerHeadline[][] = [];
  const fail = (e: unknown) => errors.add(e instanceof Error ? e.message : String(e));
  for (const r of settled) r.status === 'fulfilled' ? lists.push(r.value) : fail(r.reason);
  for (const r of keyed) r.status === 'fulfilled' ? lists.push(...r.value) : fail(r.reason);
  return { headlines: mergeHeadlines(lists, prof), errors: [...errors], prof };
}
