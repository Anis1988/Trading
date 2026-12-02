import type { KeyState } from '../../src/lib/alerts';

/**
 * 🗝️ Every key the server can use, for Settings → Keys on the server. Only "set or not" leaves the server, never a
 * value. A row is set when all its env vars have a value (`any`: when one of them has).
 */
const KEYS: Omit<KeyState, 'set'>[] = [
  { name: 'Access code', env: ['APP_ACCESS_TOKEN'], for: 'Required: locks /api/* to your devices; needed for sync and background alerts. Make up a long random code.', url: 'https://docs.netlify.com/environment-variables/get-started/' },
  { name: 'Claude (paid AI)', env: ['ANTHROPIC_API_KEY'], for: 'AI notes on signals and Ideas picks, under your daily AI limit', url: 'https://console.anthropic.com/settings/keys' },
  { name: 'EmailJS (server email)', env: ['EMAILJS_SERVICE_ID', 'EMAILJS_TEMPLATE_ID', 'EMAILJS_USER_ID', 'EMAILJS_PRIVATE_KEY'], for: 'Background alerts, morning brief and weekly summary by email', url: 'https://dashboard.emailjs.com/admin/account' },
  { name: 'Web notifications', env: ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'], for: 'Phone/computer notifications from the website (make them with npx web-push generate-vapid-keys)', url: 'https://www.npmjs.com/package/web-push' },
  { name: 'Firebase (Android app)', env: ['FIREBASE_SERVICE_ACCOUNT'], for: 'Notifications in the Android app (or upload the key file in Settings → Notifications)', url: 'https://console.firebase.google.com/' },
  { name: 'Reddit', env: ['REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET'], for: 'Top Reddit posts and their mood (talk counts work without it)', url: 'https://www.reddit.com/prefs/apps' },
  { name: 'SEC contact email', env: ['SEC_CONTACT_EMAIL'], for: '📰 Official 8-K filings (sec.gov asks who is calling; any contact email)', url: 'https://www.sec.gov/os/accessing-edgar-data' },
  { name: 'Finnhub', env: ['FINNHUB_KEY', 'FINNHUB_API_KEY'], any: true, for: '📰 Company news, earnings dates, analysts, finances, insiders', url: 'https://finnhub.io/register' },
  { name: 'Alpha Vantage', env: ['ALPHAVANTAGE_API_KEY'], for: '📰 More news with mood scores; backup earnings dates', url: 'https://www.alphavantage.co/support/#api-key' },
  { name: 'Marketaux', env: ['MARKETAUX_API_KEY'], for: '📰 More news, one check for all your stocks', url: 'https://www.marketaux.com/register' },
  { name: 'Polygon / Massive', env: ['POLYGON_API_KEY', 'MASSIVE_API_KEY'], any: true, for: '📰 More news per stock', url: 'https://polygon.io/dashboard/signup' },
  { name: 'GNews', env: ['GNEWS_API_KEY'], for: '📰 More news, searched by company name', url: 'https://gnews.io/register' },
  { name: 'Web search', env: ['BRAVE_SEARCH_API_KEY', 'TAVILY_API_KEY', 'EXA_API_KEY'], any: true, for: '🔎 Fresh web results right before an AI check (any one of Brave, Tavily or Exa)', url: 'https://brave.com/search/api/' },
  { name: 'NewsAPI (in the app)', env: ['NEWSAPI_KEY'], for: 'Old browser news fallback; built into the public app, so use a limited key', url: 'https://newsapi.org/register' },
  { name: 'MCP server (in the app)', env: ['NETLIFY_MCP_ENDPOINT', 'NETLIFY_MCP_API_KEY'], for: 'Optional own signal server; built into the public app', url: 'https://modelcontextprotocol.io/' },
];

const has = (k: string) => Boolean(process.env[k]?.trim());

/** `extra`: rows that can also be set another way (the Firebase key uploaded in Settings). */
export const keyStatus = (extra: Record<string, boolean> = {}): KeyState[] =>
  KEYS.map((k) => ({ ...k, set: !!extra[k.name] || (k.any ? k.env.some(has) : k.env.every(has)) }));
