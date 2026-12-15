/**
 * Surfaces and page furniture: the card every section sits in, the page
 * header, and the labelled rows the booking screens are built from.
 */

export function Card({ children, className = '', padded = true }) {
  return (
    <section
      className={`rounded-xl bg-white ring-1 ring-slate-200 dark:bg-night-surface dark:ring-night-border ${padded ? 'p-4 sm:p-6' : ''} ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, description, action, icon, className = '' }) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-start gap-3">
        {icon ? (
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200"
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink dark:text-white">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({ title, description, action, className = '' }) {
  return (
    <div className={`mb-5 flex flex-wrap items-start justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-ink dark:text-white sm:text-2xl">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/**
 * One label-and-value row, the unit the confirmation and detail screens are
 * made of - the web counterpart of the app's `InfoRow`.
 *
 * It stacks on a narrow screen rather than squeezing a long address into half
 * the width.
 */
export function InfoRow({ label, value, hint, emphasised = false, className = '' }) {
  return (
    <div
      className={`flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6 ${className}`}
    >
      <dt className={`text-sm ${
          emphasised ? 'font-semibold text-ink dark:text-white' : 'text-slate-500 dark:text-slate-400'
        }`}>
        {label}
      </dt>
      <dd
        className={`sm:text-right ${
          emphasised
            ? 'text-base font-bold text-ink dark:text-white'
            : 'text-sm font-medium text-ink-soft dark:text-slate-200'
        }`}
      >
        {value ?? '--'}
        {hint ? (
          <p className="mt-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">{hint}</p>
        ) : null}
      </dd>
    </div>
  );
}

/** The `<dl>` the InfoRows sit in, with hairlines between them. */
export function InfoList({ children, className = '' }) {
  return <dl className={`divide-y divide-slate-100 dark:divide-slate-800 ${className}`}>{children}</dl>;
}

/**
 * Pickup above drop-off, joined by a line - the app's `RouteSummary`.
 *
 * The two ends are deliberately given different marks as well as different
 * colours (a filled dot for pickup, a square pin for the drop), because colour
 * alone does not distinguish them for everyone.
 */
export function RouteSummary({ pickupAddress, destinationAddress, className = '' }) {
  return (
    <div className={`flex gap-3 ${className}`}>
      <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-green-600 ring-2 ring-green-100" />
        <span className="my-1 w-px flex-1 bg-slate-200 dark:bg-slate-700" />
        <span className="h-2.5 w-2.5 rounded-sm bg-red-600 ring-2 ring-red-100" />
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Pickup location
          </p>
          <p className="break-words text-sm font-medium text-ink dark:text-slate-100">
            {pickupAddress || '--'}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Drop location
          </p>
          <p className="break-words text-sm font-medium text-ink dark:text-slate-100">
            {destinationAddress || '--'}
          </p>
        </div>
      </div>
    </div>
  );
}
