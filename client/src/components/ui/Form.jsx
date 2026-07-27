import clsx from 'clsx';

export function Field({ label, error, required, hint, children, className }) {
  return (
    <label className={clsx('block', className)}>
      {label && (
        <span className="label">
          {label} {required && <span className="text-rose-500">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-rose-500">{error}</span>}
    </label>
  );
}

export function Input({ invalid, className = '', ...props }) {
  return <input className={clsx('input', invalid && 'border-rose-400 focus:border-rose-400 focus:ring-rose-400/20', className)} {...props} />;
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={clsx('input min-h-[88px] resize-y', className)} {...props} />;
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={clsx('input cursor-pointer pr-9', className)} {...props}>
      {children}
    </select>
  );
}
