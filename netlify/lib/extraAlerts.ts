import type { PriceAlert, ScoreEntry, Settings } from '../../src/types';
import { PRESETS, resolveRules, sizeQty, type Rules } from '../../src/lib/strictness';
import { analyze, type Analysis } from '../../src/lib/trend';
import { buyStopPct, computeRisk, dailyVolPct } from '../../src/lib/risk';
import { buyWait, type WaitRule } from '../../src/lib/waitRules';
import { yahooHistory, yahooQuote } from './feeds';
import { getInsights, getMarket } from './insights';
import { readServer, writeServer } from './state';
import { stopFor, stopSettings, stopWhy } from '../../src/lib/stopWatch';

export type Notify = (title: string, body: string) => Promise<boolean>;
export type Say = (level: 'info' | 'warn' | 'error', msg: string) => void;

export interface PriceHit { at: string; price: number }
export interface BackOn { symbol: string; rule: string; at: string; price: number; text: string; waitAt: string }

/** Price alerts the user set ("tell me if NVDA drops to $160"). Each one fires once; the server remembers which. */
export async function checkPriceAlerts(alerts: PriceAlert[], notify: Notify, say: Say): Promise<number> {
  const fired = await readServer<Record<string, PriceHit>>('priceFired', {});
  const open = alerts.filter((a) => !fired[a.id]).slice(0, 20);
  let n = 0;
  if (open.length) {
    const prices = new Map<string, number | null>();
    await Promise.all([...new Set(open.map((a) => a.symbol))].map(async (sym) => prices.set(sym, (await yahooQuote(sym).catch(() => null))?.price ?? null)));
    for (const a of open) {
      const p = prices.get(a.symbol);
      if (!p) continue;
      if (a.op === 'below' ? p > a.price : p < a.price) continue;
      const body = `${a.symbol} is now $${p}, ${a.op === 'below' ? 'at or below' : 'at or above'} your $${a.price} alert. Just a price alert, not advice: open the app to see what it says.`;
      if (await notify(`🔔 ${a.symbol} ${a.op === 'below' ? 'dropped to' : 'reached'} $${a.price}`, body)) {
        fired[a.id] = { at: new Date().toISOString(), price: p };
        say('info', `Price alert: ${body}`);
        n++;
      }
    }
  }
  // Forget alerts the user deleted.
  const ids = new Set(alerts.map((a) => a.id));
  await writeServer('priceFired', Object.fromEntries(Object.entries(fired).filter(([id]) => ids.has(id))));
  return n;
}

const CLEARED: Record<WaitRule, string> = {
  earnings: 'Earnings are done.',
  market: 'The market stopped falling (or this stock is now holding up better than it).',
  'reddit-bad': 'The bad buzz on Reddit has calmed down.',
  'reddit-hype': 'The Reddit hype has cooled off.',
  weak: 'Company finances no longer look weak.',
};
const RULES = new Set(Object.keys(CLEARED));
const WATCH_DAYS = 14;
export const BACK_ON_EVERY_MS = 50 * 60_000; // a little under an hour, so the hourly background run never skips it

/**
 * "Tell me when a WAIT turns into a BUY": stocks held back by a free rule in the last 14 days
 * (alerts, stock tiles, Ideas) are re-checked hourly; when the reason is gone and the trend is still good, notify once.
 */
const RULE_NAME: Record<WaitRule, string> = {
  earnings: 'earnings were coming up', market: 'the whole market was falling', 'reddit-bad': 'Reddit was buzzing about it for a bad reason',
  'reddit-hype': 'there was Reddit hype after a big jump', weak: 'the company finances looked weak',
};
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const pct = (n: number) => `${n > 0 ? '+' : ''}${n}%`;

/** The "BUY is back on" email: which stock, buy what, why it waited, what changed, the trend and a safe size. */
export function backOnText(e: ScoreEntry, a: Analysis, ownedShares: number | undefined, s: Partial<Settings>, closes: number[], rules: Rules = PRESETS.balanced): string {
  const stopPct = buyStopPct(e.symbol, dailyVolPct(closes), s);
  const risk0 = computeRisk('BUY', a.price, s.riskPerTrade ?? 100, stopPct);
  // 🎚️ Shares follow the level in use (Risky buys smaller; "Buy half now" halves it again).
  const risk = risk0 ? { ...risk0, suggestedQty: sizeQty(risk0.suggestedQty, rules, a.half) } : null;
  const site = process.env.URL ?? '';
  return [
    `${e.symbol}: BUY is back on.`,
    '',
    `What: BUY ${e.symbol}. ${ownedShares ? `You own ${ownedShares} shares, so this means adding more.` : "You don't own it yet: it is a new buy idea."}`,
    `Price now: about $${a.price} (it was $${e.entryPrice} on ${day(e.createdAt)}, when the app said WAIT).`,
    `Why it said WAIT: ${RULE_NAME[e.why as WaitRule] ?? e.why}.`,
    `What changed: ${CLEARED[e.why as WaitRule]}`,
    `Trend: ${a.idea} (1 month ${pct(a.ret1m)}, 3 months ${pct(a.ret3m)}).`,
    ...(risk ? [`If you buy: a stop-loss around $${risk.stop} (−${stopPct}%) and about ${risk.suggestedQty} shares keeps a possible loss near $${s.riskPerTrade ?? 100}.`] : []),
    '',
    `This is not an order and not advice: the app never buys anything. Open the app to check it first${site ? `: ${site}` : '.'}`,
  ].join('\n');
}

export async function checkBackOn(s: Partial<Settings>, scoreLog: ScoreEntry[], notify: Notify, say: Say): Promise<number> {
  const since = new Date(Date.now() - WATCH_DAYS * 86400_000).toISOString();
  const latest = new Map<string, ScoreEntry>();
  for (const e of scoreLog) {
    if (e.side !== 'BUY' || e.verdict !== 'CAUTION' || !e.why || !RULES.has(e.why) || e.createdAt < since) continue;
    const cur = latest.get(e.symbol);
    if (!cur || e.createdAt > cur.createdAt) latest.set(e.symbol, e);
  }
  const done = await readServer<BackOn[]>('backOn', []);
  const todo = [...latest.values()].filter((e) => !done.some((d) => d.symbol === e.symbol && d.waitAt >= e.createdAt)).slice(0, 10);
  if (!todo.length) return 0;

  const [market, info] = await Promise.all([getMarket(), getInsights(todo.map((e) => e.symbol)).catch(() => ({}) as Awaited<ReturnType<typeof getInsights>>)]);
  // 🎚️ The level in use (Settings → How careful; Auto follows the market): the same rules as the app's tiles.
  const lv = resolveRules(s, market);
  let n = 0;
  for (const e of todo) {
    const hist = await yahooHistory(e.symbol).catch(() => null);
    const owned = s.holdings?.find((h) => h.symbol === e.symbol);
    const a = hist ? analyze(e.symbol, hist.closes, owned, lv.rules) : null;
    if (!a) continue;
    const good = owned ? a.action === 'BUY' : a.ideaKind === 'buy';
    if (!good || buyWait({ info: info[e.symbol], market, ret1m: a.ret1m, rsi: a.rsi, score: a.score }, lv.rules)) continue;
    // Short line for the app (Today, log); the full details go in the email / notification.
    const text = `${CLEARED[e.why as WaitRule]} The trend still looks good, so BUY ${e.symbol} is back on at about $${a.price} (it said WAIT on ${day(e.createdAt)} because ${RULE_NAME[e.why as WaitRule] ?? e.why}).`;
    if (await notify(`✅ ${e.symbol}: BUY is back on`, backOnText(e, a, owned?.shares, s, hist?.closes ?? [], lv.rules))) {
      done.unshift({ symbol: e.symbol, rule: e.why!, at: new Date().toISOString(), price: a.price, text, waitAt: e.createdAt });
      say('info', `${e.symbol}: back on BUY. ${text}`);
      n++;
    }
  }
  await writeServer('backOn', done.slice(0, 30));
  return n;
}

export interface StopHit { at: string; price: number; stop: number }

/** When the app last told you to get out of a stock (stop-loss warning or SELL alert): when, and at what price. */
export interface Told { at: string; price: number }
export const QUIET_DAYS = 7; // after a warning, stay quiet about the same stock for a week...
export const FURTHER_DROP = 10; // ...unless it falls another 10% below the price of that warning

/** Already told: within a week, and the price has not fallen another 10% since (no price known = still told). */
export function stillTold(t: Told | undefined, price: number | undefined, now = Date.now()): boolean {
  if (!t) return false;
  if (now - Date.parse(t.at) >= QUIET_DAYS * 86400_000) return false;
  return !(price && price <= t.price * (1 - FURTHER_DROP / 100));
}

/** The newer of two "told" records. */
export const newerTold = (a?: Told, b?: Told): Told | undefined => (!a ? b : !b ? a : a.at >= b.at ? a : b);

/**
 * 🛑 Stop-loss watch: a stock you own fell to its stop (below what you paid, or below its highest close since you bought).
 * A warning when it gets there, then a reminder while it stays below: after another 10% fall or once a week, whichever
 * comes first. It re-arms when the price climbs back 3% above the stop. Never an order.
 * Returns the warnings sent and who was warned when (so a SELL alert in the same run doesn't repeat it).
 */
export async function checkStops(s: Partial<Settings>, notify: Notify, say: Say): Promise<{ sent: number; fired: Record<string, StopHit> }> {
  const sw = stopSettings(s);
  const holdings = (s.holdings ?? []).slice(0, 20);
  const fired = await readServer<Record<string, StopHit>>('stopFired', {});
  let n = 0;
  if (sw.on && holdings.length) {
    for (const h of holdings) {
      const trail = sw.trailing && !!h.boughtAt;
      const range = trail && Date.parse(h.boughtAt!) < Date.now() - 150 * 86400_000 ? '2y' : '6mo'; // the highest close since you bought
      const [q, hist] = await Promise.all([yahooQuote(h.symbol).catch(() => null), trail ? yahooHistory(h.symbol, range).catch(() => null) : Promise.resolve(null)]);
      // No price, or no history for a trailing stop (a one-off failure would wrongly lower the stop): try next hour.
      if (!q?.price || (trail && !hist)) continue;
      const l = stopFor(h, q.price, sw, hist?.dates, hist?.closes);
      if (!l) continue;
      const prev = fired[h.symbol];
      if (prev && q.price > l.stop * 1.03) {
        delete fired[h.symbol]; // back above: watch again
        continue;
      }
      if (!l.hit) continue;
      // Still below after a warning: remind after another 10% fall or a week, not every hour.
      if (prev && stillTold(prev, q.price)) continue;
      const site = process.env.URL ?? '';
      const fell = prev ? Math.round((1 - q.price / prev.price) * 1000) / 10 : 0;
      const body = [
        prev
          ? `${h.symbol} is $${q.price}, still below your stop-loss of $${l.stop} (${stopWhy(l, h)}). ${fell >= FURTHER_DROP ? `It fell another ${fell}% since my last warning on ${day(prev.at)} ($${prev.price}).` : `My last warning was on ${day(prev.at)}, at $${prev.price}.`}`
          : `${h.symbol} is $${q.price}, at or below your stop-loss of $${l.stop} (${stopWhy(l, h)}).`,
        `You own ${h.shares} shares${h.avgCost ? `, paid $${h.avgCost}` : ''}: ${q.price >= h.avgCost ? 'still a gain' : 'a loss'} of about $${Math.abs(Math.round((q.price - h.avgCost) * h.shares)).toLocaleString('en-US')}.`,
        '',
        `This is a warning, not an order: the app never sells. If you want out, sell in Fidelity. If you keep it, I'll remind you if it falls another ${FURTHER_DROP}% or in a week, and the watch starts again once it climbs back above $${Math.round(l.stop * 1.03 * 100) / 100}.${site ? `\n${site}` : ''}`,
      ].join('\n');
      if (await notify(prev ? `🛑 ${h.symbol} still below your stop-loss ($${l.stop})` : `🛑 ${h.symbol} hit your stop-loss ($${l.stop})`, body)) {
        fired[h.symbol] = { at: new Date().toISOString(), price: q.price, stop: l.stop };
        say('info', `Stop-loss: ${h.symbol} $${q.price} ≤ $${l.stop}.`);
        n++;
      }
    }
  }
  // Forget stocks you no longer own.
  const held = new Set(holdings.map((h) => h.symbol));
  const kept = Object.fromEntries(Object.entries(fired).filter(([sym]) => held.has(sym)));
  await writeServer('stopFired', kept);
  return { sent: n, fired: kept };
}
