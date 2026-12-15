/**
 * Alerts, badges, and the empty / error states every list needs.
 */

const ALERT_TONES = {
  error: {
    wrapper: 'bg-red-50 text-red-800 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900',
    icon: 'text-red-500 dark:text-red-400',
  },
  success: {
    wrapper:
      'bg-green-50 text-green-800 ring-green-200 dark:bg-green-950/50 dark:text-green-200 dark:ring-green-900',
    icon: 'text-green-600 dark:text-green-400',
  },
  warning: {
    wrapper:
      'bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-900',
    icon: 'text-amber-500 dark:text-amber-400',
  },
  info: {
    wrapper:
      'bg-brand-50 text-brand-900 ring-brand-200 dark:bg-brand-950/50 dark:text-brand-100 dark:ring-brand-900',
    icon: 'text-brand-600 dark:text-brand-300',
  },
};

function AlertIcon({ tone }) {
  if (tone === 'success') {
    return (
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.9a.75.75 0 0 0-1.22-.86l-3.24 4.53-1.62-1.62a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.09l3.75-5.25Z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  if (tone === 'error') {
    return (
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM9.25 6a.75.75 0 0 1 1.5 0v4.5a.75.75 0 0 1-1.5 0V6Zm.75 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  if (tone === 'warning') {
    return (
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M8.49 2.98c.64-1.14 2.38-1.14 3.02 0l6.1 10.85c.63 1.12-.17 2.5-1.46 2.5H3.85c-1.29 0-2.09-1.38-1.46-2.5L8.49 2.98ZM10 6a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 6Zm0 7.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.5a.75.75 0 0 0-1.5 0V7a.75.75 0 0 0 1.5 0v-.5ZM9.25 9.5a.75.75 0 0 1 1.5 0V14a.75.75 0 0 1-1.5 0V9.5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

/**
 * `role="alert"` on an error makes a screen reader announce it as soon as it
 * appears, which matters on a booking form: the customer may still have focus
 * in a field and would never see the text otherwise.
 */
export function Alert({ tone = 'info', title, children, className = '', onDismiss, action }) {
  const styles = ALERT_TONES[tone] || ALERT_TONES.info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg p-3.5 text-sm ring-1 ring-inset ${styles.wrapper} ${className}`}
    >
      <span className={`mt-0.5 shrink-0 ${styles.icon}`}>
        <AlertIcon tone={tone} />
      </span>

      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={title ? 'mt-0.5' : ''}>{children}</div> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 rounded p-0.5 opacity-60 transition hover:opacity-100"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path d="M6.3 5.2 5.2 6.3 8.9 10l-3.7 3.7 1.1 1.1L10 11.1l3.7 3.7 1.1-1.1L11.1 10l3.7-3.7-1.1-1.1L10 8.9 6.3 5.2Z" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

const BADGE_TONES = {
  green: 'bg-green-50 text-green-700 ring-green-200 dark:bg-green-950/60 dark:text-green-200 dark:ring-green-900',
  red: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/60 dark:text-red-200 dark:ring-red-900',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-900',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:ring-sky-900',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-100 dark:ring-brand-900',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

export function Badge({ tone = 'slate', children, icon, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        BADGE_TONES[tone] || BADGE_TONES.slate
      } ${className}`}
    >
      {icon ? (
        <span className="shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}

/** Shown when a query succeeded but matched nothing. */
export function EmptyState({ title, description, action, icon = null, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        {icon || (
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
            <path
              d="M4 7h16M4 12h16M4 17h10"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/**
 * Shown when a request failed. Always offers a retry: a transient network blip
 * is the most common cause, and reloading the whole site to recover from one is
 * a poor trade - especially mid-booking.
 */
export function ErrorState({ title = 'Could not load this', message, onRetry, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 dark:bg-red-950/60 dark:text-red-400">
        <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
          <path
            d="M12 8.5v5m0 3h.01M10.3 3.9 2.6 17.2A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.8L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <h3 className="text-sm font-semibold text-ink dark:text-white">{title}</h3>
      {message ? (
        <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
      ) : null}

      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50 dark:bg-night-alt dark:text-slate-200 dark:ring-night-border dark:hover:bg-slate-700"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M15.3 4.7a7 7 0 1 0 1.6 7.3.75.75 0 1 0-1.4-.5 5.5 5.5 0 1 1-1.3-5.7l-1.9-.2a.75.75 0 1 0-.1 1.5l3.6.3a.75.75 0 0 0 .8-.7l.3-3.6a.75.75 0 0 0-1.5-.1l-.1 1.7Z"
              clipRule="evenodd"
            />
          </svg>
          Try again
        </button>
      ) : null}
    </div>
  );
}

/**
 * Field errors the server returned, for a form that has no single field to
 * attach them to. `details.fields` maps a request field to a sentence.
 */
export function FieldErrorList({ fields, className = '' }) {
  const entries = Object.entries(fields || {});
  if (!entries.length) return null;

  return (
    <ul className={`list-inside list-disc space-y-0.5 ${className}`}>
      {entries.map(([field, message]) => (
        <li key={field}>{message}</li>
      ))}
    </ul>
  );
}
