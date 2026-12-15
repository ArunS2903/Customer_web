import { Button } from './Button';

/**
 * Previous / next pagination over the API's `{ page, limit, total, hasMore }`.
 *
 * Deliberately not numbered: the list endpoints return `hasMore` rather than a
 * page count, and inventing page numbers from `total / limit` would be wrong
 * the moment a booking is added between two requests.
 */
export function Pagination({ page, limit, total, hasMore, onPageChange, loading = false }) {
  if (!total || total <= limit) return null;

  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800"
      aria-label="Pagination"
    >
      <p className="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
        Showing <span className="font-medium text-ink dark:text-slate-100">{first}</span>-
        <span className="font-medium text-ink dark:text-slate-100">{last}</span> of{' '}
        <span className="font-medium text-ink dark:text-slate-100">{total}</span>
      </p>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasMore || loading}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
