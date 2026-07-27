import clsx from 'clsx';

export default function Spinner({ size = 18, className = '' }) {
  const px = { 14: 'h-3.5 w-3.5', 16: 'h-4 w-4', 18: 'h-4.5 w-4.5', 20: 'h-5 w-5', 24: 'h-6 w-6' };
  const sizeClass =
    px[size] || (size >= 24 ? 'h-6 w-6' : size >= 20 ? 'h-5 w-5' : size >= 16 ? 'h-4 w-4' : 'h-3.5 w-3.5');
  return (
    <svg
      className={clsx('animate-spin text-current', sizeClass, className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

export function LoadingOverlay({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
      <Spinner size={28} className="text-brand-500" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
