import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

const ACCENTS = {
  brand: 'from-brand-500/10 to-brand-500/0 text-brand-600 dark:text-brand-400',
  emerald: 'from-emerald-500/10 to-emerald-500/0 text-emerald-600 dark:text-emerald-400',
  amber: 'from-amber-500/10 to-amber-500/0 text-amber-600 dark:text-amber-400',
  rose: 'from-rose-500/10 to-rose-500/0 text-rose-600 dark:text-rose-400',
  violet: 'from-violet-500/10 to-violet-500/0 text-violet-600 dark:text-violet-400',
  sky: 'from-sky-500/10 to-sky-500/0 text-sky-600 dark:text-sky-400',
};

export default function StatCard({ label, value, icon: Icon, accent = 'brand', hint, trend, loading = false }) {
  if (loading) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-1/3" />
        <div className="skeleton mt-3 h-8 w-2/3" />
      </div>
    );
  }
  return (
    <div className="card relative overflow-hidden p-5 transition-shadow hover:shadow-card-hover">
      <div className={clsx('absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br', ACCENTS[accent])} />
      <div className="relative flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <div className={clsx('flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800', ACCENTS[accent].split(' ').pop())}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {trend != null && (
        <div className="relative mt-3 flex items-center gap-1 text-xs font-semibold">
          <span className={clsx('inline-flex items-center gap-0.5', trend >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
            {trend >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
            {Math.abs(trend)}%
          </span>
          <span className="text-slate-400">vs last month</span>
        </div>
      )}
    </div>
  );
}
