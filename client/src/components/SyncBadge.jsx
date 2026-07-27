import { Cloud, CloudOff, RefreshCw, Check, AlertCircle, Link2Off } from 'lucide-react';
import clsx from 'clsx';
import { useSync } from '../context/SyncContext.jsx';
import { fmtRelative } from '../lib/format.js';

export default function SyncBadge({ detailed = false }) {
  const { online, status, pending, lastSyncedAt, configured } = useSync();

  const offline = !online;

  const state = !configured
    ? {
        icon: Link2Off,
        label: 'Local only',
        tone: 'text-slate-500 dark:text-slate-400',
        chip: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
      }
    : offline
    ? {
        icon: CloudOff,
        label: 'Offline',
        tone: 'text-amber-600 dark:text-amber-400',
        chip: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      }
    : status === 'syncing'
    ? {
        icon: RefreshCw,
        label: 'Syncing…',
        tone: 'text-brand-600 dark:text-brand-400',
        chip: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
      }
    : status === 'error'
    ? {
        icon: AlertCircle,
        label: 'Sync issue',
        tone: 'text-rose-600 dark:text-rose-400',
        chip: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      }
    : {
        icon: Check,
        label: 'All synced',
        tone: 'text-emerald-600 dark:text-emerald-400',
        chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      };

  const Icon = state.icon;
  const spinning = Icon === RefreshCw && status === 'syncing';

  const sublabel = !configured
    ? 'Dashboard not linked'
    : offline
    ? 'Changes saved locally'
    : pending > 0
    ? `${pending} pending upload`
    : `Synced ${fmtRelative(lastSyncedAt)}`;

  if (detailed) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-2.5">
          <div className={clsx('flex h-8 w-8 items-center justify-center rounded-lg', state.chip)}>
            <Icon className={clsx('h-4 w-4', spinning && 'animate-spin')} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{state.label}</p>
            <p className="truncate text-xs text-slate-400">{sublabel}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', state.chip)}>
      <Icon className={clsx('h-3.5 w-3.5', spinning && 'animate-spin')} />
      {state.label}
      {configured && !offline && pending > 0 && <span className="opacity-70">· {pending}</span>}
      {configured && offline && <Cloud className="h-3 w-3 opacity-0" />}
    </span>
  );
}
