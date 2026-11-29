import { marketOf } from '../../src/lib/trend';
import type { Health, Insight, Insiders, Market } from '../../src/lib/insightTypes';
import { yahooHistory } from './feeds';
import { cached } from './aiBudget';
import { getBuzz } from './reddit';
import { finnhubKey, getJson, takeQuota } from './newsSources';

const FINNHUB = 'https://finnhub.io/api/v1';
const day = (d: Date) => d.toISOString().slice(0, 10);

async function finnhub<T>(path: string): Promise<T | null> {
  const key = finnhubKey();
  if (!key) return null;
  const res = await fetch(`${FINNHUB}${path}`, { headers: { 'X-Finnhub-Token': key }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`finnhub.io: HTTP ${res.status}`);
  return (await res.json()) as T;
}

/** S&P 500 (SPY) trend, the backdrop for every BUY. Cached 1 hour. */
export function getMarket(): Promise<Market | null> {
  return cached('insights-cache', `market-${day(new Date())}-${new Date().getUTCHours()}`, 3600_000, async () => {
    const h = await yahooHistory('SPY');
    return h ? marketOf(h.closes) : null;
  }).catch(() => null);
}

type EarningsMap = Record<string, { date: string; hour?: string }>;

/** Backup 1: Alpha Vantage's earnings calendar (ALPHAVANTAGE_API_KEY), all US companies in one CSV call. */
async function avEarnings(from: string, to: string): Promise<EarningsMap> {
  const key = process.env.ALPHAVANTAGE_API_KEY?.trim();
  if (!key || !(await takeQuota('av', 1, 22, 'day'))) return {};
  const res = await fetch(`https://www.alphavantage.co/query?function=EARNINGS_CALENDAR&horizon=3month&apikey=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return {};
  const [head, ...rows] = (await res.text()).trim().split(/\r?\n/).map((l) => l.split(','));
  const col = (n: string) => head?.indexOf(n) ?? -1;
  const [cs, cd, ct] = [col('symbol'), col('reportDate'), col('timeOfTheDay')];
  const out: EarningsMap = {};
  if (cs < 0 || cd < 0) return out; // a limit message instead of the CSV
  for (const r of rows) {
    const sym = r[cs], date = r[cd];
    if (!sym || !/^\d{4}-\d\d-\d\d$/.test(date ?? '') || date < from || date > to) continue;
    const t = ct >= 0 ? r[ct]?.toLowerCase() : '';
    if (!out[sym] || date < out[sym].date) out[sym] = { date, hour: t?.includes('pre') ? 'bmo' : t?.includes('post') ? 'amc' : undefined };
  }
  return out;
}

/** Backup 2 (no key): Nasdaq's free earnings calendar, one call per weekday for the next 2 weeks. */
async function nasdaqEarnings(days = 14): Promise<EarningsMap> {
  const dates = Array.from({ length: days }, (_, i) => new Date(Date.now() + i * 86400_000)).filter((d) => d.getUTCDay() % 6 !== 0).map(day);
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', Accept: 'application/json, text/plain, */*', Origin: 'https://www.nasdaq.com', Referer: 'https://www.nasdaq.com/' };
  const got = await Promise.allSettled(dates.map((d) => getJson<{ data?: { rows?: { symbol?: string; time?: string }[] | null } }>(`https://api.nasdaq.com/api/calendar/earnings?date=${d}`, { headers }, 6000).then((j) => [d, j] as const)));
  const out: EarningsMap = {};
  for (const r of got) {
    if (r.status !== 'fulfilled') continue;
    const [date, j] = r.value;
    for (const row of j.data?.rows ?? []) {
      const sym = row.symbol?.trim().toUpperCase();
      if (sym && (!out[sym] || date < out[sym].date)) out[sym] = { date, hour: row.time === 'time-pre-market' ? 'bmo' : row.time === 'time-after-hours' ? 'amc' : undefined };
    }
  }
  return out;
}

/**
 * Upcoming earnings for the next 3 weeks, all US companies in one call. Cached 6 hours. Finnhub first; without a
 * Finnhub key (or when it fails) Alpha Vantage, else Nasdaq (free, next 2 weeks), so "no buying on earnings day" still works.
 */
export async function earningsMap(): Promise<EarningsMap> {
  const from = new Date();
  const to = new Date(Date.now() + 21 * 86400_000);
  return cached('insights-cache', `earnings-${day(from)}`, 6 * 3600_000, async () => {
    const j = await finnhub<{ earningsCalendar?: { symbol: string; date: string; hour?: string }[] }>(`/calendar/earnings?from=${day(from)}&to=${day(to)}`).catch(() => null);
    const out: EarningsMap = {};
    for (const e of j?.earningsCalendar ?? []) if (!out[e.symbol] || e.date < out[e.symbol].date) out[e.symbol] = { date: e.date, hour: e.hour };
    if (Object.keys(out).length) return out;
    const av = await avEarnings(day(from), day(to)).catch(() => ({}));
    if (Object.keys(av).length) return av;
    return nasdaqEarnings().catch(() => ({}));
  }).catch(() => ({}));
}

type Info = Pick<Insight, 'analysts' | 'basics' | 'health' | 'insiders'>;

/** Simple 4-point check of the company's last 12 months. Banks and funds often lack these numbers. */
function health(m: Record<string, number | null>, num: (v: unknown) => number | undefined): Health | undefined {
  const h: Health = {
    label: 'ok',
    revGrowth: num(m.revenueGrowthTTMYoy),
    epsGrowth: num(m.epsGrowthTTMYoy),
    margin: num(m.netProfitMarginTTM),
    debtEq: num(m['totalDebt/totalEquityQuarterly'] ?? m['totalDebt/totalEquityAnnual']),
  };
  const known = [h.revGrowth, h.epsGrowth, h.margin, h.debtEq].filter((v) => v !== undefined).length;
  if (known < 2) return undefined;
  let score = 0;
  if (h.revGrowth !== undefined) score += h.revGrowth >= 5 ? 1 : h.revGrowth < -5 ? -1 : 0;
  if (h.epsGrowth !== undefined) score += h.epsGrowth >= 5 ? 1 : h.epsGrowth < -15 ? -1 : 0;
  if (h.margin !== undefined) score += h.margin >= 10 ? 1 : h.margin < 0 ? -1 : 0;
  if (h.debtEq !== undefined) score += h.debtEq < 0.5 ? 1 : h.debtEq > 2 ? -1 : 0;
  h.label = score >= 2 ? 'strong' : score <= -1 ? 'weak' : 'ok';
  return h;
}

/** Open-market buys (code P) and sells (code S) by company insiders in the last 90 days. */
function insiders(rows: { name: string; change: number; transactionCode: string; transactionPrice: number; transactionDate: string }[]): Insiders {
  const since = day(new Date(Date.now() - 90 * 86400_000));
  const out: Insiders = { bought: 0, sold: 0, buyers: 0 };
  const who = new Set<string>();
  for (const r of rows) {
    if (r.transactionDate < since || !(r.transactionPrice > 0)) continue;
    const value = Math.abs(r.change) * r.transactionPrice;
    if (r.transactionCode === 'P') (out.bought += value), who.add(r.name);
    else if (r.transactionCode === 'S') out.sold += value;
  }
  out.buyers = who.size;
  out.bought = Math.round(out.bought);
  out.sold = Math.round(out.sold);
  return out;
}

/** Analyst ratings, company basics and health, insider trades for one stock. Cached 12 hours. */
function stockInfo(symbol: string): Promise<Info> {
  return cached('insights-cache', `info2-${symbol}-${day(new Date())}`, 12 * 3600_000, async () => {
    const from = day(new Date(Date.now() - 90 * 86400_000));
    const [rec, met, ins] = await Promise.all([
      finnhub<{ period: string; strongBuy: number; buy: number; hold: number; sell: number; strongSell: number }[]>(`/stock/recommendation?symbol=${encodeURIComponent(symbol)}`).catch(() => null),
      finnhub<{ metric?: Record<string, number | null> }>(`/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`).catch(() => null),
      finnhub<{ data?: Parameters<typeof insiders>[0] }>(`/stock/insider-transactions?symbol=${encodeURIComponent(symbol)}&from=${from}`).catch(() => null),
    ]);
    const r = rec?.[0];
    const m = met?.metric ?? {};
    const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : undefined);
    return {
      analysts: r && r.strongBuy + r.buy + r.hold + r.sell + r.strongSell > 0 ? { buy: r.strongBuy + r.buy, hold: r.hold, sell: r.sell + r.strongSell, period: r.period } : undefined,
      basics: met
        ? {
            pe: num(m.peTTM ?? m.peBasicExclExtraTTM),
            divYield: num(m.currentDividendYieldTTM ?? m.dividendYieldIndicatedAnnual),
            high52: num(m['52WeekHigh']),
            low52: num(m['52WeekLow']),
            beta: num(m.beta),
          }
        : undefined,
      health: met ? health(m, num) : undefined,
      insiders: ins?.data ? insiders(ins.data) : undefined,
    };
  });
}

export async function getInsights(symbols: string[]): Promise<Record<string, Insight>> {
  const [earnings, buzz] = await Promise.all([earningsMap(), getBuzz(symbols).catch(() => ({}) as Awaited<ReturnType<typeof getBuzz>>)]);
  const today = Date.parse(day(new Date()));
  const out: Record<string, Insight> = {};
  await Promise.all(
    symbols.map(async (s) => {
      const e = earnings[s];
      const info = await stockInfo(s).catch(() => ({}) as Info);
      out[s] = {
        ...info,
        earnings: e ? { date: e.date, hour: e.hour, inDays: Math.round((Date.parse(e.date) - today) / 86400_000) } : undefined,
        buzz: buzz[s],
      };
    }),
  );
  return out;
}

export const EARNINGS_WAIT_DAYS = 5;
