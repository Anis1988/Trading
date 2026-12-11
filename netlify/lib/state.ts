import { getStore } from '@netlify/blobs';
import { masterSwitch } from './masterSwitch';
import type { HistoryItem, ScoreEntry, Settings } from '../../src/types';

/** The synced document written by /api/sync (see src/lib/sync.ts). */
export interface StoredState {
  updatedAt: string;
  data: {
    settings: Partial<Settings>;
    watchlist: string[];
    history: HistoryItem[];
    scoreLog?: ScoreEntry[];
  };
}

export const syncStore = () => getStore('trading-sync');
const serverStore = () => getStore('trading-server');

export async function readState(): Promise<StoredState | null> {
  return (await syncStore().get('state', { type: 'json' })) as StoredState | null;
}

/** ⛔ Stop pressed in the app (synced): no AI, no email, no notifications, no background checks. Unreadable = not stopped. */
export async function isStopped(): Promise<boolean> {
  if ((await masterSwitch()).work) return true; // 🎛️ paused from Master (the owner's apps dashboard)
  try {
    return !!(await readState())?.data.settings.stopped;
  } catch {
    return false;
  }
}

export const STOPPED_TEXT = 'Everything is stopped (the Stop button in the app). Tap Resume to turn it back on.';

export async function writeState(next: StoredState['data']): Promise<string> {
  const updatedAt = new Date().toISOString();
  await syncStore().setJSON('state', { updatedAt, data: next });
  return updatedAt;
}

export async function readServer<T>(key: string, fallback: T): Promise<T> {
  return ((await serverStore().get(key, { type: 'json' })) as T | null) ?? fallback;
}

export async function writeServer(key: string, value: unknown): Promise<void> {
  await serverStore().setJSON(key, value);
}

/** Strongly consistent store for claims: a write is seen by every later read at once. */
const claimStore = () => getStore({ name: 'trading-claims', consistency: 'strong' });

/**
 * True only for the first caller with this key in this clock hour. Two background runs that overlap (seen as the same
 * alert emailed twice, seconds apart) both ask before sending; only one gets true. Storage trouble = true: a possible
 * double is better than a missed warning.
 */
export async function claimOnce(key: string, now = new Date()): Promise<boolean> {
  const k = `${now.toISOString().slice(0, 13)}/${key.replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120)}`;
  try {
    return (await claimStore().setJSON(k, { at: now.toISOString() }, { onlyIfNew: true })).modified;
  } catch {
    return true;
  }
}

/** Forget claims older than 2 days (keys start with the hour they were made). */
export async function pruneClaims(now = Date.now()): Promise<void> {
  const cutoff = new Date(now - 2 * 86400_000).toISOString().slice(0, 13);
  try {
    const store = claimStore();
    const { blobs } = await store.list();
    await Promise.all(blobs.filter((b) => b.key.slice(0, 13) < cutoff).slice(0, 200).map((b) => store.delete(b.key)));
  } catch {
    /* tidy-up only */
  }
}

export interface ServerLogEntry {
  ts: string;
  level: 'info' | 'warn' | 'error';
  msg: string;
}

export async function appendServerLog(entries: ServerLogEntry[]): Promise<void> {
  if (!entries.length) return;
  const log = await readServer<ServerLogEntry[]>('log', []);
  await writeServer('log', [...entries.reverse(), ...log].slice(0, 100));
}
