import { initials as toInitials, avatarColor } from '../../lib/format.js';

export default function Avatar({ name = '', src, size = 'md', className = '' }) {
  const sizes = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-16 w-16 text-lg',
  };
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`rounded-full object-cover ${sizes[size]} ${className}`}
      />
    );
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${avatarColor(name)} ${sizes[size]} ${className}`}
      aria-hidden="true"
    >
      {toInitials(name) || '?'}
    </div>
  );
}
