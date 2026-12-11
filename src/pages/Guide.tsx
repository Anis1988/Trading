import type { ReactNode } from 'react';
import { ActionChip, Change, Section, Seg, Skeleton, Sparkline, Stat, Toggle, Icon } from '../components/ui';
import { TabBar } from '../components/Nav';
import { EarningsBadge, InsightLines, MarketCard } from '../components/Insight';
import { BuzzBadge, RedditPanel } from '../components/Buzz';
import type { Buzz } from '../lib/insightTypes';
import { TermCard } from './Words';
import { PriceAlertRow } from '../components/PriceAlerts';
import { WaitBlock } from '../components/Scoreboard';
import { BacktestRow } from '../components/Backtest';
import { VsMarketLine } from '../components/Insight';
import { taxText } from '../lib/holdings';
import { fmtMoney } from '../components/ui';
import { UpdateBanner } from '../components/AppUpdate';
import { WidgetPicture } from '../components/Widget';
import { widgetData } from '../lib/widget';

/* Made-up numbers for the widget picture. */
const GUIDE_WIDGET = widgetData([
  { symbol: 'NVDA', shares: 20, price: 182.4, prevClose: 176.9 },
  { symbol: 'KO', shares: 40, price: 69.1, prevClose: 69.5 },
  { symbol: 'VTI', shares: 30, price: 301.2, prevClose: 299.8 },
], new Date(2026, 9, 16, 15, 42))!;
import { LevelBadge, PreviewBox, RuleRow, ruleLines } from '../components/Strictness';
import { ImportPreview } from '../components/FidelityImport';
import { StopBadge, StopRow } from '../components/StopWatch';
import { BriefCard } from '../components/MorningBrief';
import { stopFor, STOP_DEFAULT } from '../lib/stopWatch';
import type { Brief } from '../lib/brief';
import { OptionCard } from '../components/Options';
import { coveredCall, estimateChain, type OptionIdea } from '../lib/options';
import { simulate } from '../lib/whatif';
import { SimLimits, WhatIfReport } from '../components/WhatIf';
import { DividendCard } from '../components/Dividends';
import type { DivInfo } from '../lib/dividends';

/* Made-up prices for the What if example: a stock that climbs for months, then falls 30%, and a calmer S&P 500. */
const GUIDE_SIM = (() => {
  const dates: string[] = [];
  const d = new Date('2025-05-01T12:00:00Z');
  while (dates.length < 400) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() % 6) dates.push(d.toISOString().slice(0, 10)); }
  const wig = (i: number) => 2.5 * Math.sin(i / 6) + 4 * Math.sin(i / 23);
  const stock = (i: number) => 100 * (1 + 0.0025 * Math.min(i, 320)) * (i > 320 ? 1 - 0.3 * Math.min(1, (i - 320) / 60) : 1) + wig(i);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return simulate({
    symbol: 'EXMPL', months: 12, amount: 10000, level: 'balanced', stop: STOP_DEFAULT,
    series: { dates, closes: dates.map((_, i) => r2(stock(i))) },
    spy: { dates, closes: dates.map((_, i) => r2(500 * (1 + 0.0005 * i) + 3 * wig(i))) },
  });
})();

/* Made-up dividends for the Dividends example. */
const DIV_HELD = [{ symbol: 'KO', shares: 40, avgCost: 58 }, { symbol: 'VTI', shares: 12, avgCost: 240 }, { symbol: 'JNJ', shares: 10, avgCost: 150 }, { symbol: 'TSLA', shares: 3, avgCost: 210 }];
const DIV_INFO: Record<string, DivInfo> = {
  KO: { symbol: 'KO', pays: true, annual: 2.04, yieldPct: 2.9, perYear: 4, next: { exDate: '2026-11-28', payDate: '2026-12-15', amount: 0.51 }, source: 'Nasdaq' },
  VTI: { symbol: 'VTI', pays: true, annual: 3.6, yieldPct: 1.3, perYear: 4, next: { exDate: '2026-12-22', payDate: '2026-12-26', amount: 0.95 }, source: 'Nasdaq' },
  JNJ: { symbol: 'JNJ', pays: true, annual: 3.8, perYear: 4, next: { exDate: '2027-01-19', amount: 0.96, estimated: true }, source: 'Yahoo Finance' },
  TSLA: { symbol: 'TSLA', pays: false, annual: 0, source: 'Nasdaq' },
};

/* Made-up example for the Options section: 300 shares bought at $150, the stock at $180. */
const GUIDE_CALL = ((): OptionIdea | null => {
  const now = new Date();
  const x = coveredCall({ symbol: 'EXMPL', shares: 300, avgCost: 150 }, estimateChain('EXMPL', 180, 0.3, now), 'balanced', now);
  return 'skip' in x ? null : x;
})();

/* made-up examples, only for this guide */
const STOP_A = { symbol: 'AAPL', shares: 10, avgCost: 200 };
const STOP_B = { symbol: 'NVDA', shares: 5, avgCost: 120, boughtAt: '2026-03-02' };
const STOP_B_DATES = ['2026-03-02', '2026-06-01', '2026-09-01', '2026-10-09'];
const STOP_B_CLOSES = [120, 150, 190, 176];
const BRIEF: Brief = {
  at: '2026-10-09T13:05:00Z', day: '2026-10-09', market: { trend: 'up', ret1m: 2.4 }, level: '🔄 Auto',
  last: { value: 18450, change: 212, pct: 1.2 }, movers: [{ symbol: 'NVDA', pct: 3.1, dollars: 26 }, { symbol: 'TSLA', pct: -2.2, dollars: -48 }],
  stops: [{ symbol: 'TSLA', price: 218.5, stop: 214.2, away: 2 }], alerts: [{ symbol: 'MSFT', price: 488, target: 500, away: 2.5 }],
  earnings: [{ symbol: 'AAPL', inDays: 3, text: 'Earnings in 3 days (after the close), 2026-10-12' }],
  buys: [{ symbol: 'COST', price: 912, owned: false, idea: 'Steady climb, not overheated.' }],
};
import { AUTO_DOWN, AUTO_RULES, LEVEL, LOCKED, resolveRules } from '../lib/strictness';

/* ------- made-up example data, only for pictures in this guide ------- */
const wave = (start: number, drift: number, n = 60) => Array.from({ length: n }, (_, i) => Math.round((start + drift * i + Math.sin(i / 3) * start * 0.02) * 100) / 100);
const UP = wave(180, 0.6);
const DOWN = wave(520, -0.9);
const BUZZ_GOOD: Buzz = { mentions: 1284, ratio: 3.1, rank: 2, rankBefore: 9, trending: true, mood: 'positive', pos: 68, neu: 20, neg: 12, why: 'Guidance looks strong, data-center orders still climbing', posts: [
  { title: 'Guidance looks strong, data-center orders still climbing', sub: 'r/stocks', ups: 2400, comments: 611, ageH: 3, url: '#1', tone: '+' },
  { title: 'Is it overvalued at this point? Long-term holders, your plan?', sub: 'r/investing', ups: 940, comments: 388, ageH: 9, url: '#2', tone: '0' },
] };
const BUZZ_BAD: Buzz = { mentions: 2410, ratio: 4.5, rank: 3, rankBefore: 40, trending: true, mood: 'negative', pos: 10, neu: 18, neg: 72, why: 'Deliveries halted after new inspection findings', posts: [] };
const BUZZ_NEWS: Buzz = { mentions: 2410, ratio: 4.5, rank: 3, rankBefore: 40, trending: true, mood: 'negative', moodFrom: 'news', pos: 0, neu: 25, neg: 75, why: 'Maker halts deliveries after safety probe, shares plunge', posts: [
  { title: 'Maker halts deliveries after safety probe, shares plunge', sub: 'Yahoo Finance', ups: 0, comments: 0, ageH: 2, url: '#3', tone: '-' },
  { title: 'Airline customers weigh delays as inspections widen', sub: 'Google News', ups: 0, comments: 0, ageH: 6, url: '#4', tone: '-' },
  { title: 'What the delivery pause means for the quarter', sub: 'Google News', ups: 0, comments: 0, ageH: 11, url: '#5', tone: '0' },
] };
const BUZZ_MIXED: Buzz = { mentions: 830, ratio: 2.2, rank: 6, rankBefore: 11, trending: true, mood: 'mixed', pos: 41, neu: 22, neg: 37, posts: [] };

function Example({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <figure className="space-y-2">
      <div className="relative rounded-2xl border border-dashed border-cyan-300/30 bg-black/20 p-3 pt-6">
        <span className="absolute left-3 top-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300/80">Example</span>
        {children}
      </div>
      {caption && <figcaption className="text-xs text-slate-400">{caption}</figcaption>}
    </figure>
  );
}

const P = ({ children }: { children: ReactNode }) => <p className="text-[15px] leading-relaxed text-slate-300">{children}</p>;
const Steps = ({ items }: { items: ReactNode[] }) => (
  <ol className="space-y-2">
    {items.map((x, i) => (
      <li key={i} className="flex gap-3 text-[15px] text-slate-300">
        <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-500/30 text-xs font-bold text-cyan-100">{i + 1}</span>
        <span>{x}</span>
      </li>
    ))}
  </ol>
);
const Tip = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 py-2 text-sm text-cyan-50">💡 {children}</p>
);
const Warn = ({ children }: { children: ReactNode }) => (
  <p className="rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100">⚠ {children}</p>
);

/** Plain-language manual with live examples built from the same pieces the app uses. */
export function Guide() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Guide</h2>
        <p className="text-sm text-slate-400">Everything in this app, in plain words. Tap a topic to open it. The examples use made-up numbers.</p>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start">
        <div className="space-y-3">
          <Section title="How the app works" subtitle="From news to your Fidelity order" icon={Icon.guide} defaultOpen>
            <Steps
              items={[
                'Every few minutes the app reads the news about the stocks you own (and any you are watching).',
                'If the news is clearly good or bad, it creates a signal: a suggestion to BUY or SELL. Every hour it also checks the price trend of what you own: if one has been sliding for weeks, it creates a SELL signal even when the news is quiet.',
                'Free safety rules check it first: you cannot sell what you do not own, no buying right before earnings, no buying a stock that is doing no better than a falling market, no buying into Reddit hype or bad-news buzz, no buying a company with weak finances.',
                'If it passes, Claude (the AI) reads the news, the price and your holdings, and gives its opinion in simple words.',
                'You see the result on Today. You decide. You can email yourself the instruction or copy it.',
                'You place the order yourself in Fidelity. The app never trades for you.',
                'In History, mark the instruction as Executed with the order number and price, so the app keeps an honest record.',
              ]}
            />
            <Warn>This app is not a broker and not financial advice. Every decision and every order is yours.</Warn>
          </Section>

          <Section title="How it looks" subtitle="Find your way around, on a phone or a computer" icon={Icon.today}>
            <P>On a phone the tabs sit in a bar at the bottom of the screen, where your thumb is: tap one and the glowing highlight slides over to it. A small number on Today means new signals are waiting. On a computer the same tabs are at the top.</P>
            <P>Colours always mean the same thing, and every one comes with a word and an arrow, so you never have to rely on the colour alone: green ▲ = gain or BUY, red ▼ = loss or SELL, amber ◆ = WAIT, grey = HOLD or SKIP. Prices and money use an even-width font, so the numbers line up.</P>
            <P>Buttons and tiles sink a little and glow when you tap them. Switches slide on and off. While something loads you see softly shimmering grey blocks. If your phone is set to reduce motion, all movement stops.</P>
            <Example caption="Made-up numbers. Nothing here can be tapped.">
              <div className="pointer-events-none space-y-3" aria-hidden="true">
                <TabBar tabs={[['Today', Icon.today], ['Ideas', Icon.ideas], ['What if', Icon.whatif], ['History', Icon.history], ['Settings', Icon.settings], ['Guide', Icon.guide], ['Words', Icon.words]] as const} current="Today" onPick={() => undefined} badge={{ Today: 2 }} inline />
                <Seg label="Example" value="stocks" onChange={() => undefined} options={[['stocks', '📈 Stocks'], ['options', '🎯 Options']] as const} />
                <div className="card space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-semibold">EXMPL</span>
                    <ActionChip action="BUY" size="sm" />
                    <span className="num ml-auto text-lg font-semibold">$184.20</span>
                  </div>
                  <p className="text-sm"><Change value={312} pct={4.1} /> <span className="muted">on what you paid</span></p>
                  <Sparkline values={UP} height={56} label="Example price line" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ActionChip action="SELL" size="sm" />
                  <ActionChip action="WAIT" size="sm" />
                  <ActionChip action="HOLD" size="sm" />
                  <ActionChip action="SKIP" size="sm" />
                  <span className="ml-auto"><Toggle on onChange={() => undefined} label="Example switch" /></span>
                </div>
                <div className="space-y-1.5"><Skeleton className="h-4 w-32" /><Skeleton className="h-8 w-48" /></div>
              </div>
            </Example>
          </Section>

          <Section title="Where the news comes from" subtitle="5 free sources, checked every few minutes" icon={Icon.today}>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Yahoo Finance</b> and <b>Nasdaq</b>: stock news for each of your stocks.</li>
              <li><b>Google News</b>: searches thousands of newspapers and sites at once.</li>
              <li><b>Finnhub</b>: company news from Reuters, MarketWatch, Seeking Alpha and others.</li>
              <li><b>SEC filings</b>: official announcements the company <i>must</i> file with the US government within days of a big event (results, a boss leaving, layoffs, a big deal, bankruptcy). Never rumour, and often out before the articles. The app turns the form's codes into plain words.</li>
            </ul>
            <Example caption="An official filing in the news list. Bad ones (restatement, bankruptcy, delisting warning) count strongly against a BUY.">
              <ul className="space-y-1 text-sm">
                <li><span className="text-slate-300">AAPL official filing (8-K): results announced; leadership change (executive or director)</span> <span className="text-xs text-slate-500">· SEC filing · 2h</span></li>
                <li><span className="text-slate-300">Apple tops estimates as services hit a record</span> <span className="text-xs text-slate-500">· Nasdaq · 3h</span></li>
              </ul>
            </Example>
            <P>The same story from two places only counts once. If a source is down or blocks the app, it is skipped and the others still work.</P>
            <P>A headline only counts for a stock if it names the stock (its ticker, like AAPL, or its company name, like Apple). News sites mix in general market stories about other companies; those are left out. For a fund like VTI or SPY, only headlines that name the fund count, so most of its signals come from its price trend instead.</P>
          </Section>

          <Section title="The 5 words" subtitle="BUY · SELL · HOLD · WAIT · SKIP" icon={Icon.today}>
            <P>The app only ever uses these five words, each always with the same colour and symbol.</P>
            <div className="space-y-2.5">
              {(
                [
                  ['BUY', 'Good time to buy (or add more). Green, arrow up.'],
                  ['SELL', 'Good time to sell some or all. Red, arrow down.'],
                  ['HOLD', 'You own it and nothing needs to change. Keep it.'],
                  ['WAIT', 'Maybe, but not now: unclear news, earnings soon, or a falling market. How strict this is: 🎚️ How careful (below).'],
                  ['SKIP', 'Do not do it. The AI or a safety rule said no; emailing is blocked.'],
                ] as const
              ).map(([a, t]) => (
                <div key={a} className="flex items-center gap-3">
                  <span className="w-20 shrink-0"><ActionChip action={a} /></span>
                  <span className="text-sm text-slate-300">{t}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="🎚️ How careful should the app be?" subtitle="🔄 Auto · 🎛️ Custom" icon={Icon.shield}>
            <P>Before the app says <b>BUY</b>, the stock must pass a few safety rules (a good trend, no earnings coming up, no falling market…). Getting a lot of <b>WAIT</b>? That’s these rules. In <b>Settings → How careful should the app be?</b> there are just two choices. Your choice is saved on the server, so your phone and computer use the same one, and it changes everything at once: the stock tiles on Today, Ideas, the AI review and the background alerts.</P>
            <Example caption="The level in use always shows on Today and Ideas. Tap it to go to Settings.">
              <div className="flex flex-wrap gap-2">
                <LevelBadge r={resolveRules({ strictness: 'auto' }, { trend: 'up', price: 0, ret1m: 3, ret3m: 6, closes: [] })} example />
                <LevelBadge r={resolveRules({ strictness: 'auto' }, { trend: 'down', price: 0, ret1m: -4, ret3m: -6, closes: [] })} example />
                <LevelBadge r={resolveRules({ strictness: 'custom' })} example />
              </div>
            </Example>

            <p className="label pt-1">The two choices</p>
            <div className="overflow-hidden rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs text-slate-400"><tr><th className="px-3 py-2 font-medium">Choice</th><th className="px-3 py-2 font-medium">What it does</th></tr></thead>
                <tbody>
                  {(['auto', 'custom'] as const).map((lv) => (
                    <tr key={lv} className="border-t border-white/5 align-top">
                      <td className="whitespace-nowrap px-3 py-2 font-display font-semibold">{LEVEL[lv].icon} {LEVEL[lv].name}</td>
                      <td className="px-3 py-2 text-slate-300">{LEVEL[lv].who}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <P><b>🔄 Auto</b> comes from checking your own past calls (October 2026) against the market: it keeps the app’s original rules, waits 5 days before earnings, and waits when Reddit hypes a stock after a 10% jump (the rule that helped most). When the whole market falls it gets <b>stricter</b>: no new buys until the market turns, and only the strongest trends (5 of 5).</P>

            <p className="label pt-1">What Auto does, rule by rule</p>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="bg-white/5 text-slate-400">
                  <tr><th className="px-2 py-2 font-medium">Rule</th><th className="px-2 py-2 font-medium">Market rising or mixed</th><th className="px-2 py-2 font-medium">Market falling</th></tr>
                </thead>
                <tbody>
                  {ruleLines(AUTO_RULES).map(([name, v], i) => (
                    <tr key={name} className="border-t border-white/5 align-top">
                      <td className="px-2 py-2 font-medium text-slate-200">{name}</td>
                      <td className="px-2 py-2 text-slate-300">{v}</td>
                      <td className="px-2 py-2 text-slate-300">{ruleLines(AUTO_DOWN)[i][1]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">On a phone, slide the table sideways to see both columns.</p>

            <p className="label pt-1">Why each rule is there</p>
            <div className="overflow-hidden rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <tbody>
                  {(
                    [
                      ['Trend needed', 'Points for: price above its 50-day average, its 20-day average above its 50-day one, up over 1 month, up over 3 months, and RSI between 40 and 70 (not overheated). More points = a steadier climb.'],
                      ['Rising too fast', 'RSI measures how hot a price is (0–100). Above 70 it often pauses or dips. In Custom you can turn on “Buy half now” instead: half today, the rest on a dip.'],
                      ['Earnings', 'On the day a company reports its results the price can jump or drop 10% or more. Waiting a few days avoids that coin flip.'],
                      ['Falling market', 'When the whole market (the S&P 500) falls, most stocks fall with it, even good ones.'],
                      ['Weak finances', 'Shrinking sales, losses or heavy debt: a struggling company can fall further.'],
                      ['Reddit', 'A sudden crowd talking about a stock for a bad reason, or hype right after a big jump, often reverses.'],
                      ['AI reviewer', 'The AI second opinion is told how strict to be. Relaxed approves more; strict rejects more.'],
                      ['Shares to buy', 'Looser rules mean more buys that turn out wrong, so if you loosen rules in Custom, buying fewer shares keeps the money at risk about the same.'],
                    ] as const
                  ).map(([k, v]) => (
                    <tr key={k} className="border-t border-white/5 align-top first:border-0"><td className="w-28 px-3 py-2 font-medium text-slate-200">{k}</td><td className="px-3 py-2 text-slate-300">{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="label pt-1">🔒 Always on, at every level</p>
            <ul className="space-y-1 text-sm text-slate-300">{LOCKED.map((x) => <li key={x}>🔒 {x}</li>)}</ul>
            <P>These can never be switched off, not even in Custom: they protect you from the mistakes that hurt the most.</P>

            <p className="label pt-1">Before you switch: what would change</p>
            <P>Tap Auto or Custom in Settings and, before anything changes, the app shows how many of your stocks (and watchlist) would turn from WAIT into BUY, or the other way, with today’s prices. Tap <b>Use</b> to switch, or <b>Cancel</b>.</P>
            <Example caption="Made up: switching from Auto to your Custom rules.">
              <PreviewBox name="🎛️ Custom" more={['NVDA', 'AMD']} fewer={[]} total={8} example />
            </Example>

            <p className="label pt-1">🎛️ Custom, step by step</p>
            <Steps items={[
              <>In Settings, tap <b>🎛️ Custom</b>. Your list starts from Auto’s rules, so nothing jumps.</>,
              <>Changed too much? Tap <b>Reset to 🔄 Auto</b> to start again from Auto’s rules.</>,
              <>Switch each rule on or off, and change its number (for example: wait 2 days before earnings instead of 5).</>,
              <>Under each rule you see the scoreboard’s answer to “was waiting worth it?”. <span className="text-red-300">Red</span> after 5 or more checks means that rule held you back more than it helped: a good one to loosen.</>,
              <>Tap <b>Use 🎛️ Custom</b>. If 3 or more safety rules are off, a warning reminds you that you’ll see many more BUYs.</>,
            ]} />
            <Example caption="One rule in the Custom list (made-up score).">
              <RuleRow name="Earnings WAIT" hint="Waits this many days before the company reports earnings." on onToggle={() => undefined} example
                score={{ why: 'earnings', scored: 10, right: 3, ifBought: 2.1, waiting: 0 }}>
                <input className="input w-20 !py-1.5 text-center" value={5} readOnly tabIndex={-1} aria-label="Days (example)" />
              </RuleRow>
            </Example>

            <p className="label pt-1">Did it work?</p>
            <P>Every call is tagged with the level in use. Open <b>History → Scoreboard</b>: “By level” shows how often each level’s BUYs beat the market, and “Which rules helped?” marks each WAIT rule ✓ Helped or ✕ Held you back. Give it a few weeks (20+ calls) before judging.</P>
            <Warn>Loosening rules in Custom shows more BUYs, and some will be the ones the rules would have protected you from, especially when the whole market falls. The app never places orders: you always decide.</Warn>
          </Section>

          <Section title="What the AI looks at" subtitle="Everything it gets before it answers" icon={Icon.ideas}>
            <P><b>Who decides BUY and SELL</b> (Settings → Risk &amp; orders): by default the <b>free rules</b> decide, and the AI only adds a note, like “it would have said WAIT: …”.</P>
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
              <li><b>BUY</b>: the trend must be good enough for your level (same as the stock tiles) and no WAIT rule may apply.</li>
              <li><b>SELL a stock you own</b>: when its trend turns weak (1 of 5 or less) or the price reaches your 🛑 stop-loss.</li>
              <li><b>SELL a broad fund</b> (like VTI, which holds the whole market): only at your stop-loss. Funds usually come back, so the app holds them through dips.</li>
            </ul>
            <P>Why: when we checked your past calls, the BUYs the AI approved mostly did worse than the market and the ones it skipped did better (October), and it blocked all 99 SELLs on stocks you owned while NVDA fell 41% (November). The scoreboard keeps tracking what the AI would have said, so you can switch back to <b>AI</b> if it starts getting it right.</P>
            <Example caption="The switch in Settings (this one does nothing).">
              <Seg label="Who decides BUY and SELL (example)" value="notes" onChange={() => undefined} options={[['notes', 'Free rules'], ['decide', 'AI']] as const} />
            </Example>
            <P>When a signal passes the free safety rules, Claude gets all of this and answers in plain words:</P>
            <ul className="grid gap-1.5 text-sm text-slate-300 sm:grid-cols-2">
              {[
                ['📰', 'The headlines about the stock (titles, up to 15), with official SEC filings marked as reliable facts'],
                ['💲', 'Today\'s price and the last few days'],
                ['📈', 'The 6-month trend: 1 and 3-month change, 50-day average, overheated or not'],
                ['🏁', 'Whether the stock is beating the whole market or just riding it'],
                ['🌎', 'Whether the whole market is rising or falling'],
                ['🗓', 'Upcoming earnings date'],
                ['👥', 'What analysts say, P/E, dividend, 52-week range'],
                ['💬', 'What Reddit is saying: only how much talk and whether it is good or bad (never the posts themselves)'],
                ['💼', 'What you own: shares, price paid, gain or loss, and how long you have held it (for taxes)'],
                ['🏢', 'Company health: sales and profit growth, profit margin, debt'],
                ['👔', 'Whether company insiders bought or sold their own stock lately'],
                ['💵', 'Your cash ready to invest and how long you plan to stay invested'],
                ['🥧', 'How big a share of your money this stock would become'],
                ['🛡', 'Your stop-loss and your risk limit per trade'],
              ].map(([i, t]) => (
                <li key={t} className="flex gap-2"><span aria-hidden="true">{i}</span><span>{t}</span></li>
              ))}
            </ul>
            <Tip>It reads headline titles, not full articles, so a misleading headline can still fool it. That is why you always decide.</Tip>
          </Section>

          <Section title="Reading a signal card" subtitle="The cards under Action needed" icon={Icon.today}>
            <Example caption="Read it from top to bottom: the word, one sentence why, then the money numbers, then the buttons.">
              <article className="card relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-emerald-400">
                <div className="flex flex-wrap items-center gap-2">
                  <ActionChip action="BUY" size="lg" />
                  <span className="font-display text-xl font-semibold">COST</span>
                  <span className="num text-sm text-slate-400">× 5</span>
                </div>
                <p className="mt-2 text-[15px] text-slate-200">Strong sales report and a steady price climb. Not overheated.</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Stat label="Buy near" value="$900.00" />
                  <Stat label="Stop-loss −4%" value="$864.00" tone="down" />
                  <Stat label="Max loss" value="−$180.00" tone="down" />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="btn-primary pointer-events-none">Email me</span>
                  <span className="btn pointer-events-none">Copy</span>
                  <span className="btn pointer-events-none">Re-check</span>
                  <span className="btn pointer-events-none">Dismiss</span>
                </div>
              </article>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Buy near</b>: the price when it was checked.</li>
              <li><b>Stop-loss</b>: if the price falls to this, sell to limit the damage. You set this order yourself in Fidelity.</li>
              <li><b>Max loss</b>: about how much you lose if the stop-loss is hit.</li>
              <li><b>Email me</b> sends the instruction to your inbox. <b>Copy</b> puts it on the clipboard. <b>Re-check</b> asks the AI again (uses a credit). <b>Dismiss</b> hides it.</li>
              <li><b>Details</b> shows the headline that caused it, the AI's warnings, the market, earnings and analysts.</li>
              <li>A <span className="rounded-md bg-violet-400/15 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-violet-200">trend</span> tag means it came from the hourly price-trend check, not from news.</li>
            </ul>
            <Tip>A "Use 7" link means: buying 7 shares keeps your possible loss within your risk limit (Settings → Risk).</Tip>
          </Section>

          <Section title="The Today screen" subtitle="Your money, what to do, your stocks" icon={Icon.wallet}>
            <Example caption="Total profit / loss: what your stocks are worth now compared with what you paid.">
              <div>
                <p className="label">Total profit / loss</p>
                <p className="num mt-1 text-4xl font-semibold text-emerald-300 glow-up">+$1,240</p>
                <p className="text-sm"><Change pct={12.4} /> <span className="muted">on what you paid</span> · <span className="muted">Today </span><Change value={-35.2} pct={-0.4} /></p>
                <div className="mt-2"><Sparkline values={UP} height={60} label="Example portfolio value" /></div>
              </div>
            </Example>
            <Example caption="One tile per stock you own: the advice word, the price, and your gain or loss. Tap it for a chart, earnings and analyst info.">
              <div className="card !p-4">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-semibold">AAPL</span>
                  <ActionChip action="HOLD" size="sm" />
                  <EarningsBadge e={{ date: '2026-10-30', inDays: 9 }} />
                  <span className="num ml-auto text-lg">$233.48</span>
                </div>
                <div className="mt-1 flex justify-between text-sm"><span className="muted num">2 sh · paid $173.15</span><Change value={120.66} pct={34.8} /></div>
                <p className="mt-2 text-sm text-slate-300">No clear reason to act. Keep holding.</p>
              </div>
            </Example>
            <P>A tile only says <ActionChip action="BUY" size="sm" /> if nothing says "not now". It switches to <ActionChip action="WAIT" size="sm" /> and tells you why when: earnings are within 5 days, the whole market is falling and the stock is doing no better than it, Reddit is buzzing for a bad reason (or with hype after a big jump), or the company's finances are weak. These are the same free checks the alerts use. Buying gets the extra caution on purpose: a missed buy costs nothing, a bad one costs money.</P>
            <P><b>Where your money is</b> shows how your money is split. <b>News on your stocks</b> lists the latest headlines. <b>Background alerts</b> shows the last server check and how many AI checks you used today.</P>
          </Section>

          <Section title="Ideas: what to buy" subtitle="Scanning about 70 big stocks and funds" icon={Icon.ideas}>
            <P>The app looks at about 70 large US stocks and funds, gives each a score out of 100, and shows only the healthy ones that are not overheated.</P>
            <Example caption="The bar is the score. Higher = steadier climb, better news, not overheated.">
              <div className="flex items-center gap-3">
                <span className="font-display text-xl font-semibold">XLK</span>
                <ActionChip action="BUY" size="sm" />
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[79%] rounded-full bg-gradient-to-r from-cyan-400 to-violet-500" /></div>
                <span className="num text-xs">79/100</span>
              </div>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Price per share</b>: pick a range such as "Under $50" to see only stocks you can afford.</li>
              <li><b>Ask the AI</b>: Claude picks its best few from the list (one credit, saved for an hour).</li>
              <li><b>Check with AI &amp; send to Today</b>: turns an idea into a signal card at the <b>top</b> of Today, checked against what you own. If it is already on Today, it moves to the top: with a fresh AI check, or reusing the last one if it is less than an hour old (no extra AI cost).</li>
              <li><b>Shares to buy</b>: how many shares keep your possible loss within your risk limit.</li>
            </ul>
            <Warn>A high score means the stock has been doing well. It cannot promise the future; any stock can fall.</Warn>
          </Section>

          <Section title="🎯 Options: extra income" subtitle="Covered calls and cash-secured puts, explained" icon={Icon.ideas}>
            <P>In <b>Ideas → 🎯 Options</b> the app suggests ways to <b>get paid now</b> using what you already have. It only suggests <b>selling</b> options that are fully backed, and it <b>never places the order</b>: you copy the order into Fidelity yourself.</P>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>📞 Covered call</b> (you own 100+ shares): someone pays you now for the right to buy your shares at a higher price (the <b>strike</b>) until a date. If the stock ends above the strike, your shares are sold at that price, plus you keep the payment. If not, you keep both.</li>
              <li><b>💵 Cash-secured put</b> (a stock you’d like to own): someone pays you now for the right to sell you 100 shares at a lower price. If the stock ends below the strike, you buy them at that price, really a bit less thanks to the payment. If not, you just keep the payment. Keep the cash aside.</li>
              <li><b>Chance</b>: how likely it is that the shares are sold (call) or bought (put) by the date. Your level in Settings decides: 🔄 Auto about 25% (about 15% when the whole market falls); 🎛️ Custom about 25%. Both pick a date that ends <b>before earnings</b>.</li>
              <li><b>Never</b>: a call without the shares (unlimited risk), a put without the cash, or a call below what you paid (that would lock in a loss).</li>
              <li><b>Try any option</b>: type a symbol, pick put or call, a date and a strike: you get the same numbers, chart and order.</li>
            </ul>
            <Example caption="Made-up covered call (estimated prices). The chart is your profit or loss on the date, for prices from −30% to +30%: green above zero, red below.">
              {GUIDE_CALL && <OptionCard idea={GUIDE_CALL} example />}
            </Example>
            <P>Before your first one, Fidelity asks for <b>options approval</b> (a short form in your account; these two are the lowest level). Prices come from Cboe and are about 15 minutes old; when they can’t be reached the app estimates them and says <b>estimate</b>.</P>
            <Warn>Options can still lose money: if the stock falls a lot, the payment only softens the loss. A covered call also caps your gain if the stock shoots up.</Warn>
          </Section>

          <Section title="🔮 What if" subtitle="Would following the app have made money?" icon={Icon.whatif}>
            <P>The <b>What if</b> tab answers: “if I had done every BUY and SELL the app gave, over the last 3, 6 or 12 months, what would my money be now?”. Pick a stock you own or watch (or <b>★ All</b>, or type any symbol), how far back, a starting amount, and a level (yours is picked). Tap <b>Run the test</b>.</P>
            <Steps items={[
              'The app goes back day by day over the past prices. On each day it only looks at the prices up to that day, never the ones that came after, so it can’t cheat.',
              'It uses the very same rules as your stock tiles: the trend score, “rising too fast”, the falling-market rule, the share size of your level, and your 🛑 stop-loss watch. 🔄 Auto changes level with the market of each day.',
              'When they say BUY, it buys at that day’s closing price. When they say SELL, or the stop-loss is reached, it sells everything.',
              'At the end it compares with just keeping the stock the whole time, and with the S&P 500 (the whole market).',
            ]} />
            <Example caption="Made-up prices: a stock that climbed, then fell 30%. The chart shows your starting $10,000 over time: solid = following the rules, dashed = just holding, dotted = the S&P 500. In the app you can touch the chart to read a day.">
              <div className="pointer-events-none">{GUIDE_SIM && <WhatIfReport r={GUIDE_SIM} example />}</div>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Win rate</b>: of the times it sold, how many made money.</li>
              <li><b>Biggest drop</b>: the largest fall from a high along the way: how scary it would have felt.</li>
              <li>Following the rules often makes <b>less</b> than just holding a stock that kept rising, but loses less when a stock keeps falling. That’s the trade-off.</li>
            </ul>
            <p className="label pt-1">What it can’t replay (skipped, not guessed)</p>
            <SimLimits />
            <Warn>A simulation on past prices: not advice, and no promise for the future. It never places an order. Free: no AI.</Warn>
          </Section>

          <Section title="History & Scoreboard" subtitle="Your record of every instruction" icon={Icon.history}>
            <Example caption="Tap a status on the right to change it. Executed asks for the order number and the price you paid.">
              <div className="flex gap-3">
                <div className="flex-1">
                  <b className="font-display">BUY 4 NVDA</b>
                  <p className="text-xs text-slate-500">10/4/2026 · MARKET · email</p>
                </div>
                <div className="flex w-[92px] flex-col gap-1.5">
                  <span className="flex h-8 items-center gap-1.5 rounded-lg border border-amber-300/60 bg-amber-400/20 px-2 text-[11px] font-semibold text-amber-100"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />Pending</span>
                  <span className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2 text-[11px] font-semibold text-emerald-200/70"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Executed</span>
                  <span className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2 text-[11px] font-semibold text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-slate-400" />Cancelled</span>
                </div>
              </div>
            </Example>
            <P><b>Pending</b> = not done yet. <b>Executed</b> = you placed it in Fidelity. <b>Cancelled</b> = you decided not to.</P>
            <P><b>Scoreboard</b> checks old calls after <b>1 week</b> or <b>1 month</b> (tap to switch). A BUY counts as right only if it did <b>better than the whole market</b> (S&amp;P 500): when everything rises, a rising pick is not skill. A SELL is right if it did worse than the market. A BUY repeated day after day for the same stock counts once.</P>
            <Tip>Do not trust the scoreboard until it has 20 or more calls. If "AI said skip" does as well as "AI said go", the AI is not helping.</Tip>
            <P><b>Which rules helped?</b> Every WAIT is remembered with its reason (from alerts, your stock tiles and Ideas, once per stock, per day), and so is every BUY the AI said to skip. Later the app checks: if buying would <b>not</b> have beaten the market, holding back was right. After 10 checks each rule gets a verdict: <b>✓ Helped</b> (it mostly stopped losers), <b>✕ Held you back</b> (it mostly stopped winners, so it may be worth turning off in Custom), or <b>◆ No clear effect</b>. It also shows what you would have made on average by buying anyway.</P>
            <Example caption="Example after a few weeks (made-up numbers).">
              <WaitBlock rows={[
                { why: 'earnings', scored: 12, right: 8, ifBought: -1.4, waiting: 2 },
                { why: 'market', scored: 10, right: 5, ifBought: 0.2, waiting: 0 },
                { why: 'reddit-bad', scored: 11, right: 3, ifBought: 1.8, waiting: 1 },
                { why: 'ai-skip', scored: 4, right: 3, ifBought: -0.9, waiting: 2 },
              ]} />
            </Example>
            <P><b>Export everything</b> (Settings → Backup) saves one file with all of it: your settings and holdings, history, the scoreboard, the rules in use and every level’s rules, the activity log, current signals and headlines, and the background check’s log. Your passphrase is never in it. Send the file to Claude after a few weeks to see which rules to change.</P>
            <Example caption="The button in Settings → Backup (this one does nothing).">
              <div className="flex flex-wrap gap-2">
                <span className="btn pointer-events-none">Export everything (JSON)</span>
                <span className="btn pointer-events-none">Import</span>
              </div>
            </Example>
          </Section>
        </div>

        <div className="space-y-3">
          <Section title="Market check" subtitle="Is the whole market going up or down?" icon={Icon.today}>
            <P>The app watches the S&amp;P 500, the 500 biggest US companies together. When the whole market falls, most single-stock buys lose money too.</P>
            <Example>
              <MarketCard m={{ trend: 'down', price: 500, ret1m: -4.2, ret3m: -6.1, closes: DOWN }} />
            </Example>
            <P><b>Rising</b>: normal. <b>Sideways</b>: no clear direction. <b>Falling</b>: a BUY becomes <ActionChip action="WAIT" size="sm" /> if the stock did no better than the market this month. A stock that is holding up better (for example +3% while the market is −4%) stays <ActionChip action="BUY" size="sm" /> with a heads-up to buy a smaller amount. Free, no AI credit used.</P>
          </Section>

          <Section title="Earnings warning" subtitle="Why buying right before earnings is risky" icon={Icon.today}>
            <P>Four times a year, each company reports its results ("earnings"). On that day the price can jump or drop 5–15% in minutes, which can blow through your stop-loss.</P>
            <Example caption="Grey = earnings within 2 weeks. Amber = within 5 days.">
              <div className="flex flex-wrap gap-2">
                <EarningsBadge e={{ date: '2026-10-20', inDays: 12 }} />
                <EarningsBadge e={{ date: '2026-10-11', inDays: 3 }} />
                <EarningsBadge e={{ date: '2026-10-09', inDays: 1 }} />
              </div>
            </Example>
            <P>A BUY within 5 days of earnings becomes <ActionChip action="WAIT" size="sm" />: "wait until after". Free rule, no AI credit used.</P>
          </Section>

          <Section title="Analysts & company basics" subtitle="Analysts, P/E, dividend, 52-week range" icon={Icon.ideas}>
            <Example>
              <InsightLines i={{ analysts: { buy: 25, hold: 5, sell: 1, period: '2026-10-01' }, basics: { pe: 28.4, divYield: 0.5, low52: 150, high52: 260 } }} />
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Analysts</b>: how many Wall Street analysts say buy, hold or sell. The bar shows the mix (green / grey / red). Useful, but they are often too optimistic.</li>
              <li><b>P/E</b>: price compared with yearly profit. Around 15–25 is typical; much higher means people expect fast growth (more risk if it disappoints).</li>
              <li><b>Dividend</b>: cash the company pays you each year, as a % of the price.</li>
              <li><b>52-week</b>: the lowest and highest price in the last year.</li>
            </ul>
          </Section>

          <Section title="Company health & insiders" subtitle="Is the business doing well? Are the bosses buying?" icon={Icon.ideas}>
            <Example caption="Shown when you tap a stock on Today, and on Ideas cards.">
              <InsightLines i={{ health: { label: 'strong', revGrowth: 12, epsGrowth: 18, margin: 24, debtEq: 0.4 }, insiders: { bought: 1_200_000, sold: 300_000, buyers: 2 } }} />
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Company health</b> looks at the last 12 months: are sales growing, is profit per share growing, how many cents of each $1 of sales are kept as profit, and how much debt it has. Mostly good = <span className="text-emerald-300">healthy</span>, mostly bad = <span className="text-red-300">weak</span>, otherwise average.</li>
              <li><b>Insiders</b> are the company's own bosses and directors. When they buy their own stock with their own money, it's a good sign: they know the business best. When they sell, it's usually routine (taxes, a house, planned sales), so it means much less.</li>
              <li><b>Weak finances turn a BUY into <ActionChip action="WAIT" size="sm" /></b> everywhere: on alerts (before any paid AI check), on your stock tiles and on Ideas. Selling is not affected.</li>
              <li>Both are free and passed to the AI check. Funds (ETFs) and some banks don't have these numbers, so nothing is shown for them.</li>
            </ul>
          </Section>

          <Section title="💵 Dividends" subtitle="When the next payments come, and about how much a year" icon={Icon.wallet}>
            <P>Some companies pay you cash a few times a year just for owning their shares: a <b>dividend</b>. The <b>💵 Dividends</b> card on Today shows, for the stocks you own, the next dates and amounts, and about how much they pay you in a year (your shares × the yearly dividend per share).</P>
            <Example caption="Made-up example of the card on Today (nothing here can be tapped).">
              <div className="pointer-events-none"><DividendCard holdings={DIV_HELD} info={DIV_INFO} /></div>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Ex-date</b>: you must own the shares <b>before</b> this day to get the next payment. Buying on the ex-date or later is too late for that one.</li>
              <li><b>Paid</b>: the day the cash arrives in your Fidelity account.</li>
              <li><b>Estimate</b>: the company hasn’t announced its next date yet, so the app guesses it from its usual rhythm (for example every 3 months) and its last amount.</li>
              <li>A stock that pays nothing (many growth companies) is listed under “No dividend”.</li>
              <li>The dates come from Nasdaq (free), or Yahoo Finance when Nasdaq has nothing; they are checked twice a day. Dates and amounts can change until the company announces them. The yearly total is before tax.</li>
            </ul>
          </Section>

          <Section title="Taxes: when you bought" subtitle="Why the purchase date matters when selling" icon={Icon.wallet}>
            <P>In the US, profit on shares you held <b>1 year or less</b> is taxed like your salary (short-term). Held <b>more than 1 year</b>, it is usually taxed less (long-term). Add the date you first bought each stock in Settings → My holdings, and the app tells you where you stand.</P>
            <Example caption="On a SELL with a gain, close to the 1-year mark.">
              <p className="rounded-lg border border-amber-300/40 bg-amber-400/10 px-2 py-1.5 text-xs text-amber-100">🧾 {taxText({ days: 340, longTerm: false, longOn: '2026-11-01', daysToLong: 26 }, 30)}</p>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li>Within 60 days of the 1-year mark, a SELL tile shows a <b>tax tip</b>, and the AI check leans toward WAIT unless the stock is falling fast.</li>
              <li>Selling at a loss has no reason to wait for taxes.</li>
              <li>If you bought at different times, use your first purchase date. This is a rule of thumb, not tax advice.</li>
            </ul>
          </Section>

          <Section title="📥 Import from Fidelity" subtitle="Fill in your holdings from one file" icon={Icon.wallet}>
            <P>Instead of typing each stock, let Fidelity’s own list fill in your holdings and your cash.</P>
            <Steps items={[
              <>On <b>fidelity.com</b> (a computer, or your phone’s browser): <b>Accounts &amp; Trade → Portfolio → Positions</b>, then the <b>Download</b> button. You get a file like <span className="font-mono text-xs">Portfolio_Positions_Oct-10-2026.csv</span>.</>,
              <>In this app: <b>Settings → My holdings → 📥 Import from Fidelity</b>, and pick that file (or drag it in on a computer).</>,
              <>Check the list: 🆕 new stocks, ✏️ changed shares or price, ➖ stocks the app has but Fidelity doesn’t (sold?), and your 💵 cash. Untick anything you don’t want, then tap <b>Import</b>.</>,
            ]} />
            <Example caption="Made-up example of the list you check before importing.">
              <ImportPreview example ticked={new Set(['VTI', 'AAPL'])} cashOn cash={{ now: 1200, file: 2850.12 }}
                changes={[
                  { kind: 'new', symbol: 'VTI', after: { symbol: 'VTI', shares: 8, avgCost: 241.3 } },
                  { kind: 'changed', symbol: 'AAPL', before: { symbol: 'AAPL', shares: 10, avgCost: 172 }, after: { symbol: 'AAPL', shares: 20, avgCost: 175.75 } },
                  { kind: 'missing', symbol: 'DDD', before: { symbol: 'DDD', shares: 5, avgCost: 120 } },
                  { kind: 'same', symbol: 'NVDA' },
                ]} />
            </Example>
            <div className="overflow-hidden rounded-xl border border-white/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs text-slate-400"><tr><th className="px-3 py-2 font-medium">In Fidelity’s file</th><th className="px-3 py-2 font-medium">In the app</th></tr></thead>
                <tbody>
                  {(
                    [
                      ['Symbol', 'the stock or fund'],
                      ['Quantity', 'shares (fractions are fine)'],
                      ['Average Cost Basis', 'the average price you paid'],
                      ['Money-market funds (SPAXX, FDRXX…)', 'your cash ready to invest'],
                      ['Several accounts', 'the same stock is added up, with the right average price; untick an account to leave it out'],
                      ['Options, bonds, pending activity', 'skipped'],
                    ] as const
                  ).map(([a, b]) => <tr key={a} className="border-t border-white/5 align-top"><td className="px-3 py-2 text-slate-200">{a}</td><td className="px-3 py-2 text-slate-300">{b}</td></tr>)}
                </tbody>
              </table>
            </div>
            <Tip>The dates you typed in (for the tax tips) are kept: Fidelity’s positions file doesn’t include them. Stocks missing from the file are not removed unless you tick them.</Tip>
            <P>After you mark an order as executed in History, the app reminds you to re-import, and Today shows a small “Re-import from Fidelity” card until you do, so the advice always uses your real shares.</P>
            <P>Privacy: the file is read on your phone or computer and never uploaded. Only the holdings are saved, like when you type them.</P>
          </Section>

          <Section title="Your cash & goal" subtitle="What you can afford, and for how long" icon={Icon.wallet}>
            <P>In Settings → My holdings you can add <b>cash ready to invest</b> and <b>how long</b> you plan to keep the money invested. Both are optional.</P>
            <Example caption="A buy that costs more than your cash gets a reminder. It's information only: it does not change BUY to WAIT.">
              <p className="rounded-lg border border-amber-300/40 bg-amber-400/10 px-2 py-1.5 text-xs text-amber-100">This costs about {fmtMoney(1850)}, but you have {fmtMoney(1200)} cash. Add money or buy fewer shares.</p>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Cash</b> is added to "Where your money is", so "too much in one stock" is measured against all your money.</li>
              <li><b>Under 1 year</b>: the AI is stricter about jumpy, risky stocks. <b>More than 5 years</b>: day-to-day noise matters less.</li>
            </ul>
          </Section>

          <Section title="Words tab" subtitle="A plain-English trading dictionary" icon={Icon.words}>
            <P>Not sure what "bullish", "RSI" or "P/E" means? Open the <b>Words</b> tab. Every word has a one-line meaning, often an example, and a note if this app uses it. Type in the search box to find a word fast.</P>
            <Example caption="One entry from the Words tab.">
              <TermCard t={{ word: 'Bull', also: 'bullish', means: 'Someone who thinks prices will go up. "Bullish" = expecting a rise.', example: '"I\'m bullish on Apple" = I think Apple will go up.' }} />
            </Example>
          </Section>

          <Section title="Reddit buzz" subtitle="What people are saying, and whether it's good or bad" icon={Icon.ideas}>
            <P>The app counts how often each of your stocks is mentioned on r/stocks, r/wallstreetbets and r/investing, compares it with the day before, and reads the top posts of the day to tell if the talk is good or bad.</P>
            <Example caption="A badge only appears when a stock is talked about at least twice as much as usual. The colour tells you if the talk is good (green), bad (red) or mixed (amber).">
              <div className="flex flex-wrap gap-2">
                <BuzzBadge b={BUZZ_GOOD} />
                <BuzzBadge b={BUZZ_BAD} />
                <BuzzBadge b={BUZZ_MIXED} />
              </div>
            </Example>
            <Example caption="Tap a stock on Today to see the details: how much talk, rank among all stocks, the mood bar, why it's talked about, and the top posts (tap a post to open it on Reddit).">
              <RedditPanel b={BUZZ_GOOD} />
            </Example>
            <P><b>No Reddit key yet? Here's how the mood is found for now.</b> Without the key the app can still count mentions, but it can't read the posts. So when a stock suddenly trends, it reads that stock's <b>news headlines from the last 2 days</b> instead, because the news usually explains why people are talking. Each headline is scored with simple good and bad words ("surge", "beats", "record" vs "plunge", "probe", "lawsuit"). If clearly more headlines are bad than good, the mood is bad; if clearly more are good, it is good; otherwise mixed. The badge then says "news" and the details show the headlines instead of posts.</P>
            <Example caption="Without a Reddit key: the talk numbers come from Reddit, the mood and the likely reason come from the news.">
              <div className="space-y-2">
                <BuzzBadge b={BUZZ_NEWS} />
                <RedditPanel b={BUZZ_NEWS} />
              </div>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Trending for a bad reason</b> (lots of talk, mostly negative): a BUY becomes <ActionChip action="WAIT" size="sm" /> (on alerts, on your stock tiles and on Ideas), and if you own the stock you get a red heads-up on Today.</li>
              <li><b>Crowd hype</b> (lots of happy talk and the price already jumped): a BUY becomes <ActionChip action="WAIT" size="sm" /> everywhere, because hype often reverses.</li>
              <li>Reddit never creates a BUY or SELL on its own. It is context. The AI check only gets the numbers and the mood (like "busy, mostly negative"), never the posts themselves, and it is told this is untrusted chatter.</li>
              <li>All of this is free (no AI credit).</li>
            </ul>
            <Warn>Crowds are often wrong, and some posts are written to push a price up or down. Treat Reddit as a warning light, never as a reason to buy.</Warn>
          </Section>

          <Section title="Smart stop-loss" subtitle="A safety exit sized to each stock" icon={Icon.shield}>
            <P>A stop-loss is a price where you sell to stop a loss from growing. The app sizes it to how much each stock normally moves in a day (about 2.5 normal days, between 3% and 15%).</P>
            <P>This smart stop is used when your 🛑 <b>stop-loss watch is off</b>. With the watch on (the normal setting), every BUY uses the watch's % instead, so the stop you buy with is the same one that warns you later, and the number of shares keeps that loss at your limit.</P>
            <Example caption="Calm stock vs jumpy stock, both bought at $100.">
              <div className="grid grid-cols-2 gap-2">
                <div className="panel space-y-1 text-sm">
                  <p className="font-semibold">Coca-Cola style</p>
                  <p className="text-xs text-slate-400">Moves ~1% a day</p>
                  <Stat label="Stop-loss −3%" value="$97.00" tone="down" />
                </div>
                <div className="panel space-y-1 text-sm">
                  <p className="font-semibold">Tesla style</p>
                  <p className="text-xs text-slate-400">Moves ~3.5% a day</p>
                  <Stat label="Stop-loss −8.8%" value="$91.25" tone="down" />
                </div>
              </div>
            </Example>
            <P>Your risk limit (Settings → Risk, default $100) then sets the number of shares: the jumpier the stock, the fewer shares, so the possible loss stays the same.</P>
            <Tip>The app does not place the stop-loss for you. After buying, add a "stop" sell order in Fidelity at that price.</Tip>
          </Section>

          <Section title="Too much in one stock" subtitle="Spreading your money" icon={Icon.wallet}>
            <P>If one single company is more than a quarter (25%) of your money, the app shows a small reminder, because one bad day there hurts more. It's information only: it never turns a BUY into WAIT. Funds like VTI or VOO are not counted, because they already hold hundreds of companies.</P>
            <Example>
              <p className="rounded-lg border border-amber-300/40 bg-amber-400/10 px-2 py-1.5 text-sm text-amber-100">This would make AAPL about 41% of your money. Consider fewer shares.</p>
            </Example>
          </Section>

          <Section title="Beating the market?" subtitle="Rising with everything, or really strong" icon={Icon.today}>
            <P>A stock up 8% sounds good, but if the whole market (S&amp;P 500) is up 10%, it is actually <b>weaker</b> than average. The app compares each stock's last 3 months with the market.</P>
            <Example caption="On your stock tiles (only when clearly stronger or weaker) and on every Ideas card.">
              <div className="space-y-1">
                <VsMarketLine v={{ diff: 8, label: 'stronger', text: "Stronger than the market: +12% vs the S&P 500's +4% over 3 months" }} />
                <VsMarketLine v={{ diff: -9, label: 'weaker', text: "Weaker than the market: -5% vs the S&P 500's +4% over 3 months" }} />
              </div>
            </Example>
            <P>The AI sees it too: beating the market supports a BUY; falling while the market rises supports a SELL. Free.</P>
          </Section>

          <Section title="Test the rules on the past" subtitle="Would the BUY / SELL have worked before?" icon={Icon.history}>
            <P>In <b>History</b>, tap <b>Test the rules on the past</b>. The app replays its price-trend rules day by day over the last 2 years of each of your stocks, as if you owned it. Every time the rules switched to BUY or SELL, it checks the price about a month later and compares with simply holding.</P>
            <Example caption="Made-up result. Here BUYs beat just holding (+3.1% vs +1.2%) and SELLs came before weaker months, so the rules helped on this stock.">
              <ul><BacktestRow r={{ symbol: 'AAPL', days: 354, buy: { count: 9, right: 6, avg: 3.1 }, sell: { count: 4, right: 3, avg: -1.8 }, anyDay: 1.2, verdict: 'helped' }} /></ul>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>✓ The rules helped</b>: trust the trend part of the advice more for this stock.</li>
              <li><b>✕ The rules did not help</b>: for this stock, lean on the news, the AI check and your own judgment instead.</li>
              <li>It tests the price trend only: old news and the AI can't be replayed. The past is no promise for the future.</li>
            </ul>
          </Section>

          <Section title="Back on BUY" subtitle="Told when a WAIT turns into a BUY" icon={Icon.bell}>
            <P>A WAIT doesn't just sit there. For 14 days the background check looks again every hour at any stock that got a WAIT because of a free rule (earnings, falling market, Reddit, weak finances). When the reason is gone <b>and</b> the price trend still looks good, you get one email and/or phone notification.</P>
            <Example caption="It also shows at the top of Today for 3 days.">
              <section className="card space-y-1 !border-emerald-300/40 !bg-emerald-500/10 text-sm">
                <p className="label !text-emerald-200">Back on BUY · Oct 6</p>
                <p><b className="font-display">AAPL</b>: Earnings are done. The trend still looks good, so BUY AAPL is back on at about $231.40 (it said WAIT on Oct 2 because earnings were coming up).</p>
              </section>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li>The email says it all: which stock, whether it is a new buy or adding to one you own, the price now and when it said WAIT, why it waited, what changed, the trend, and a stop-loss and number of shares that keep the risk at your limit.</li>
              <li>Free: no AI credit. Tap <b>AI check</b> in the app if you want a second opinion before buying.</li>
              <li>Needs <b>Background alerts</b> and sync on (Settings). WAITs on your stock tiles and Ideas are remembered when you open those screens.</li>
              <li>WAITs the AI decided on its own are not followed, because there is no clear "reason gone" moment.</li>
            </ul>
          </Section>

          <Section title="Price alerts" subtitle="Tell me if a stock hits my price" icon={Icon.bell}>
            <P>On Today, add a price alert: a symbol, "drops to" or "rises to", and a price. The background check looks once an hour on weekdays (about 7am–7pm New York), even with the app closed, and tells you once.</P>
            <Example caption="One waiting, one already hit.">
              <ul className="space-y-2">
                <PriceAlertRow a={{ id: 'g1', symbol: 'NVDA', op: 'below', price: 160, createdAt: '' }} price={172.4} />
                <PriceAlertRow a={{ id: 'g2', symbol: 'MSFT', op: 'above', price: 500, createdAt: '' }} hit={{ at: '2026-10-03T15:00:00Z', price: 501.2 }} />
              </ul>
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li>It's only a price alert, not advice. When it fires, open the app to see what it says about that stock.</li>
              <li>Up to 20 alerts. Remove one with ✕. Needs <b>Background alerts</b> on.</li>
            </ul>
          </Section>

          <Section title="🛑 Stop-loss watch" subtitle="A warning when a stock you own falls too far" icon={Icon.bell}>
            <P>A stop-loss is the price where you say “that's enough, I'd rather get out”. The app works it out for every stock you own and warns you (email + phone notification) the moment the price gets there. It never sells anything: you decide, and you sell in Fidelity if you want to.</P>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Below what you paid:</b> with 10%, a stock you bought at $200 warns you at $180.</li>
              <li><b>Trailing (follows the price up):</b> it is also measured from the highest close since you bought, so when a stock has gone up, the stop goes up with it and protects your gain. It never goes back down. Needs the date you bought (My holdings).</li>
              <li>The higher of the two is your stop. Each stock can have its own % ("Same" = the main setting).</li>
              <li>Checked once an hour on weekdays with <b>Background alerts</b> on. You get a warning when it gets there. If it stays below, you get a reminder after it falls another 10%, or once a week, whichever comes first. It starts watching again once the price climbs back 3% above the stop.</li>
              <li><b>Same stop for buying:</b> while the watch is on, every BUY suggests this stop and a number of shares so that a fall to it loses about your limit (Settings → Risk, <i>Most I want to lose on one trade</i>). With 10% and $100: a $50 stock gets a $45 stop and 20 shares.</li>
              <li>On Today, each stock shows its stop: grey = fine, <span className="text-amber-200">amber</span> = within 3%, <span className="text-red-300">red</span> = reached.</li>
            </ul>
            <Example caption="Made-up numbers. Settings → Alerts & email → Stop-loss watch (the list does nothing here).">
              <ul className="divide-y divide-white/5">
                <StopRow h={STOP_A} l={stopFor(STOP_A, 186, STOP_DEFAULT)} />
                <StopRow h={STOP_B} l={stopFor(STOP_B, 176, STOP_DEFAULT, STOP_B_DATES, STOP_B_CLOSES)} custom={undefined} />
              </ul>
            </Example>
            <Example caption="Made-up reminder: the stock kept falling after the first warning.">
              <section className="card space-y-1 !border-red-400/40 !bg-red-500/10 text-sm">
                <p className="label !text-red-200">🛑 EXMPL still below your stop-loss ($180)</p>
                <p>EXMPL is $158, still below your stop-loss of $180 (10% under what you paid, $200). It fell another 12.2% since my last warning on Nov 3 ($180).</p>
              </section>
            </Example>
            <Example caption="What the tile on Today shows: AAPL (paid $200) is fine; NVDA rose to $190 and slid back, so its trailing stop of $171 is close.">
              <StopBadge l={stopFor(STOP_A, 186, STOP_DEFAULT)!} />
              <StopBadge l={stopFor(STOP_B, 176, STOP_DEFAULT, STOP_B_DATES, STOP_B_CLOSES)!} />
            </Example>
            <Tip>Picking the %: about 8–10% suits most big stocks; very jumpy stocks need more room (15–20%) or you get warned on normal wiggles.</Tip>
          </Section>

          <Section title="☀️ Morning brief" subtitle="One look before the market opens" icon={Icon.today}>
            <P>Every weekday at about 9am New York (before the 9:30 open), the app sends you a short brief: a phone notification with one line, an email with everything, and a card at the top of Today (✕ hides it until tomorrow).</P>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Market:</b> rising, falling or no clear direction, and your “How careful” level.</li>
              <li><b>Your stocks:</b> how much you made or lost on the last trading day, and the biggest movers.</li>
              <li><b>Stop-loss and price alerts</b> that are close (within 3%).</li>
              <li><b>Earnings</b> in the next 7 days for your stocks and watchlist (prices can jump either way).</li>
              <li><b>BUY now:</b> your stocks and watchlist that pass your rules today, the same rules as the tiles and Ideas.</li>
              <li>Free (no AI). Turn it off, or send one now, in Settings → Alerts & email.</li>
            </ul>
            <Example caption="Made-up example of the card on Today.">
              <BriefCard b={BRIEF} />
            </Example>
          </Section>

          <Section title="Alerts, emails & notifications" subtitle="How the app reaches you" icon={Icon.bell}>
            <ul className="space-y-2 text-sm text-slate-300">
              <li><b>Email me</b> (button): sends one instruction now.</li>
              <li><b>Auto-email (app open)</b>: emails BUY/SELL calls the AI approved, but only while the app is open on that device.</li>
              <li><b>Background alerts (app closed)</b>: the server checks once an hour on weekdays (about 7am–7pm New York) and emails you approved calls even when your phone is locked. It also checks your stocks' trends every hour. When this is on, the app does not send its own auto-email too, so you never get the same email twice.</li>
              <li><b>No repeats:</b> once you've been told to SELL a stock (a SELL alert or a 🛑 stop-loss warning), the app stays quiet about it for a week, unless the price falls another 10%. Each alert goes out once, even if two hourly checks happen to run at the same moment.</li>
              <li><b>Notifications</b>: a phone alert for background alerts. On iPhone, first add the app to your Home Screen (Safari → Share → Add to Home Screen) and open it from there.</li>
              <li><b>Android app notifications</b>: the Android app gets the same alerts as phone notifications through Google's free Firebase service. One-time setup: upload your Firebase key file in <b>Settings → Notifications → Android app notifications</b> (from your computer), then turn on Notifications inside the app.</li>
              <li><b>Weekly summary</b>: every Friday after the market closes: your profit/loss, the week's instructions and the scoreboard.</li>
              <li><b>Stop all</b> (top right): everything stops, on all your devices and on the server: no AI checks (no AI cost), no emails, no phone notifications, no news checks, no hourly background check, no morning brief, no weekly email. Prices still show while you look at the app. It does not touch Fidelity and deletes nothing. Press <b>Resume</b> on Today to start again (auto-email stays off until you turn it back on).</li>
              <li><b>🎛️ Paused from Master</b> (your dashboard of all your apps): Master can pause this app or switch its AI off, together with your other apps. Paused there = the same as Stop all on the server (no AI, emails, notifications or background checks); AI off there = no AI checks, while the free rules still decide BUY and SELL. Turn it back on in Master: it counts here within a minute.</li>
            </ul>
            <Example caption="What Today shows while everything is stopped (this Resume does nothing).">
              <div className="card flex items-center justify-between gap-3 !border-red-400/40 !bg-red-500/10">
                <span className="text-sm">Everything is stopped on all your devices: no AI, no email, no notifications, no news or background checks. Prices still show while you look.</span>
                <span className="btn-primary pointer-events-none">Resume</span>
              </div>
            </Example>
          </Section>

          <Section title="Android app" subtitle="The same app, installed on your phone" icon={Icon.bell}>
            <P>There is also a real Android app. It has the same screens and rules, and it uses the same server, so your stocks, history, settings and AI limit are shared with the website. Like the website, it never places orders.</P>
            <Example caption="What you see on the download page, opened on your phone.">
              <section className="card space-y-1 text-sm">
                <p className="label">Android app (latest) · version 1.0.12</p>
                <p><b className="font-display">Trading.apk</b> <span className="text-slate-400">· 4.1 MB</span></p>
              </section>
            </Example>
            <Example caption="The home-screen widget (made-up numbers).">
              <WidgetPicture d={GUIDE_WIDGET} />
            </Example>
            <Example caption="The update banner (example numbers).">
              <UpdateBanner have={12} next={13} />
            </Example>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Install</b>: on your phone, open the GitHub release called <b>android-latest</b> and tap <b>Trading.apk</b>. The first time, Android asks to allow installing apps from your browser: allow it once.</li>
              <li><b>Update</b>: when a new version is ready, a banner shows at the top of the app. Tap <b>Update</b>: the app downloads the new version itself (you see the progress in your notifications) and then opens Android’s installer: tap <b>Update</b> there. It installs over the old one and keeps your data. The very first time, Android asks you to allow Trading to install updates: switch it on, come back and tap <b>Update</b> again. If that doesn’t work on your phone, the download opens in your browser instead: tap the downloaded file. <b>Later</b> hides the banner until the next version. You can also check in <b>Settings → App version</b>.</li>
              <li><b>Home-screen widget</b>: press and hold an empty spot on your home screen → <b>Widgets</b> → <b>Trading</b> → drag “Portfolio today” onto the screen. It shows what your stocks are worth, today’s change in $ and % (with ▲ or ▼), and the biggest mover. It updates each time the app loads prices; tap it to open the app.</li>
              <li>Open <b>Settings → Sync &amp; access</b> and enter the same access token as on the website, so your data appears.</li>
              <li>The phone's back button goes back to Today, then closes the app.</li>
              <li><b>Phone notifications</b>: turn on <b>Settings → Notifications</b> inside the app. You get the same alerts as by email, even when the app is closed. While the app is open, they show as a message at the top.</li>
              <li><b>One-time Firebase setup</b> (Google's free notification service): 1. On <b>console.firebase.google.com</b>, create a project. 2. Add an <b>Android</b> app with the name <b>app.tradinganis</b> and download <b>google-services.json</b>: give it to Claude to add to the app (it only names your project, it is not a password). 3. In Project settings → <b>Service accounts</b>, tap <b>Generate new private key</b>: this file IS private. Upload it on the website in <b>Settings → Notifications → Android app notifications</b>, and never send it to anyone.</li>
            </ul>
          </Section>

          <Section title="📊 On your “My apps” page" subtitle="This app’s status, next to your other apps" icon={Icon.today}>
            <P>Your “My apps” page shows a small card for this app: your portfolio today, the BUY signals right now, the next earnings or dividend date, and what the AI checks cost today, this week and this month.</P>
            <Example caption="Made-up example of the three lines.">
              <ul className="space-y-1 text-sm text-slate-200">
                <li>📈 Portfolio ▲ +1.2% today (+$212), worth $18,450</li>
                <li>🟢 BUY now: COST, NVDA</li>
                <li>🗓️ Next: AAPL earnings in 3 days · KO ex-dividend Nov 28</li>
              </ul>
            </Example>
            <P>It needs the same <b>access token</b> you typed in Settings → Sync &amp; access: enter it once on the My apps page. It only reads; it changes nothing and never places orders. AI cost counts from the day this was added; amounts are worked out from the AI’s own usage numbers at list prices.</P>
          </Section>

          <Section title="Saving AI credits" subtitle="What costs money and what is free" icon={Icon.shield}>
            <ul className="space-y-1.5 text-sm text-slate-300">
              <li><b>Costs about 1 cent</b>: an AI check of a signal, Ask the AI on Ideas, Re-check.</li>
              <li><b>Free</b>: news, prices, charts, scores, earnings, analysts, the market check, and the safety rules (sell what you do not own, earnings soon, falling market, Reddit buzz, weak finances).</li>
              <li>Only strong signals (75%+ by default) get an automatic AI check; weaker ones show an "AI check" button.</li>
              <li>The same question within 2 hours is answered from memory for free.</li>
              <li>A daily limit (default 20) covers all your devices together. Change both in Settings → Alerts &amp; email.</li>
            </ul>
          </Section>

          <Section title="Words you will see" subtitle="Quick glossary" icon={Icon.guide}>
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[140px_1fr]">
              {(
                [
                  ['Signal', 'A suggestion created from the news. It is checked before you see a BUY or SELL.'],
                  ['Score / confidence', 'How strong the news signal is, from 0 to 100%. Not a promise of profit.'],
                  ['Trend', 'Which way the price has been going over the last months.'],
                  ['50-day average', 'The average price of the last 50 trading days. Above it usually means a healthy trend.'],
                  ['RSI / overheated', 'A 0–100 measure of how fast it rose. Above 70 = rose too fast, often pulls back.'],
                  ['Stop-loss', 'A price where you sell to stop a loss from getting bigger.'],
                  ['Market order', 'Buy or sell now at the current price.'],
                  ['Limit order', 'Buy or sell only at your price or better (set it in Settings → Risk).'],
                  ['ETF / fund', 'One share that holds many companies (like VTI). Safer than one stock.'],
                  ['Earnings', 'The quarterly results report. Prices move a lot that day.'],
                  ['S&P 500', 'The 500 biggest US companies together: "the market".'],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="font-semibold text-slate-100">{k}</dt>
                  <dd className="text-slate-400">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>
        </div>
      </div>

      <p className="pt-2 text-center text-[11px] text-slate-600">Not a broker: this app never places trades. You place every order yourself in Fidelity. Not financial advice.</p>
    </div>
  );
}
