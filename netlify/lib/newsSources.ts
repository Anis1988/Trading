import { storyKey } from '../../src/lib/signals';
import { finnhubNews, googleNews, nasdaqNews, secFilings, yahooNews, type ServerHeadline } from './feeds';
import { isAbout, profiles, type Profile } from './relevance';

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
  const settled = await Promise.allSettled(jobs);
  const errors = new Set<string>();
  const lists: ServerHeadline[][] = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') lists.push(r.value);
    else errors.add(r.reason instanceof Error ? r.reason.message : String(r.reason));
  }
  return { headlines: mergeHeadlines(lists, prof), errors: [...errors], prof };
}
