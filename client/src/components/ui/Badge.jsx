import clsx from 'clsx';

const TONES = {
  gray: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  red: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
  violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
};

export function toneFor(value) {
  const v = String(value || '').toLowerCase();
  if (['active', 'present', 'paid'].includes(v)) return 'green';
  if (['inactive', 'absent', 'overdue', 'on leave', 'failed'].includes(v)) return 'red';
  if (['pending', 'late', 'on leave'.toLowerCase()].includes(v) || v === 'late') return 'amber';
  if (['a'].includes(v)) return 'green';
  if (['b'].includes(v)) return 'blue';
  if (['c'].includes(v)) return 'brand';
  if (['d'].includes(v)) return 'amber';
  if (['f'].includes(v)) return 'red';
  return 'gray';
}

export default function Badge({ children, tone, pulse = false, className = '' }) {
  const t = TONES[tone] || TONES.gray;
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
        t,
        className
      )}
    >
      {pulse && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}
