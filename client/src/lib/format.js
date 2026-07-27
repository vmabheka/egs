import { format, formatDistanceToNow, parseISO } from 'date-fns';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const currencyCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export const fmtCurrency = (n) => currency.format(Number(n) || 0);
export const fmtCurrencyCents = (n) => currencyCents.format(Number(n) || 0);

export const fmtNumber = (n) => new Intl.NumberFormat('en-US').format(Number(n) || 0);

export const fmtPct = (n, digits = 0) =>
  `${((Number(n) || 0) * 100).toFixed(digits)}%`;

export const fmtDate = (d, pattern = 'MMM d, yyyy') => {
  if (!d) return '—';
  try {
    const date = typeof d === 'string' ? parseISO(d) : new Date(d);
    return format(isNaN(date) ? new Date() : date, pattern);
  } catch {
    return String(d);
  }
};

export const fmtDateTime = (d) => fmtDate(d, 'MMM d, yyyy · h:mm a');

export const fmtRelative = (d) => {
  if (!d) return 'never';
  try {
    const date = typeof d === 'string' ? parseISO(d) : new Date(d);
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return 'just now';
  }
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');

// Deterministic avatar color from a string.
const AVATAR_COLORS = [
  'bg-rose-500',
  'bg-pink-500',
  'bg-fuchsia-500',
  'bg-violet-500',
  'bg-indigo-500',
  'bg-blue-500',
  'bg-sky-500',
  'bg-cyan-500',
  'bg-teal-500',
  'bg-emerald-500',
  'bg-green-500',
  'bg-amber-500',
  'bg-orange-500',
];

export const avatarColor = (seed = '') => {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

export const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
