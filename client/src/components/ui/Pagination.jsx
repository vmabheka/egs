import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

export default function Pagination({ page, pageCount, setPage, total }) {
  if (pageCount <= 1) {
    return (
      <div className="flex items-center justify-between px-5 py-3 text-sm text-slate-500 dark:text-slate-400">
        <span>{total ?? 0} record{total === 1 ? '' : 's'}</span>
      </div>
    );
  }
  const pages = pageRange(page, pageCount);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
      <span className="text-slate-500 dark:text-slate-400">
        Page {page} of {pageCount}
      </span>
      <div className="flex items-center gap-1">
        <button
          className="icon-btn disabled:opacity-40"
          onClick={() => setPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-2 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={clsx(
                'h-9 min-w-9 rounded-lg px-2 text-sm font-medium transition',
                p === page
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              {p}
            </button>
          )
        )}
        <button
          className="icon-btn disabled:opacity-40"
          onClick={() => setPage(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function pageRange(current, total) {
  const delta = 1;
  const range = [];
  const left = Math.max(2, current - delta);
  const right = Math.min(total - 1, current + delta);
  range.push(1);
  if (left > 2) range.push('…');
  for (let i = left; i <= right; i++) range.push(i);
  if (right < total - 1) range.push('…');
  if (total > 1) range.push(total);
  return range;
}
