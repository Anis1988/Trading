import type { KeyState } from '../lib/alerts';

/** 🗝️ Keys on the server: ✓ Set up / ○ Missing, what each is for, its env var name(s) and where to get it. No values. */
export function KeyRows({ keys, demo = false }: { keys: KeyState[]; demo?: boolean }) {
  return (
    <ul className="divide-y divide-white/10" aria-label="Keys on the server">
      {keys.map((k) => (
        <li key={k.name} className="flex items-start gap-3 py-2">
          <span className={`mt-0.5 w-[4.6rem] shrink-0 text-xs font-semibold ${k.set ? 'text-emerald-300' : 'text-amber-200'}`}>{k.set ? '✓ Set up' : '○ Missing'}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-100">{k.name}</p>
            <p className="text-xs text-slate-400">{k.for}</p>
            <p className="break-all font-mono text-[11px] text-slate-500">{k.env.join(k.any ? ' or ' : ' + ')}</p>
          </div>
          {!k.set && (demo
            ? <span className="btn pointer-events-none shrink-0 !px-3 !py-1.5 text-xs">Get key</span>
            : <a className="btn shrink-0 !px-3 !py-1.5 text-xs" href={k.url} target="_blank" rel="noreferrer">Get key</a>)}
        </li>
      ))}
    </ul>
  );
}
