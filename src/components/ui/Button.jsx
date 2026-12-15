import { Link } from 'react-router-dom';
import { Spinner } from './Spinner';

/**
 * The one button in the site.
 *
 * While `loading` is true the button is disabled and its label is replaced by a
 * spinner plus `loadingLabel`, which is what stops a double submit on a slow
 * network - the usual cause of two accounts, or two bookings, from one click.
 *
 * Pass `to` to render a react-router `Link` that looks identical, so a
 * navigation and an action can sit side by side without the styles drifting.
 */

const VARIANTS = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600 disabled:bg-brand-300',
  /** The app's CTA sweep, for the one main action on a screen. */
  cta: 'bg-cta-gradient text-white hover:brightness-110 focus-visible:outline-brand-700 disabled:opacity-60 disabled:hover:brightness-100',
  secondary:
    'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400 disabled:text-slate-400 ' +
    'dark:bg-night-alt dark:text-slate-200 dark:ring-night-border dark:hover:bg-slate-700 dark:disabled:text-slate-500',
  danger:
    'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:bg-red-300',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:outline-slate-400 disabled:text-slate-400 ' +
    'dark:text-slate-300 dark:hover:bg-slate-800 dark:disabled:text-slate-600',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-5 py-3 text-base gap-2',
};

function classesFor({ variant, size, fullWidth, className }) {
  return [
    'tap-target inline-flex items-center justify-center rounded-lg font-semibold transition',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
    'disabled:cursor-not-allowed',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingLabel = 'Working',
  fullWidth = false,
  type = 'button',
  className = '',
  disabled,
  to,
  ...rest
}) {
  const classes = classesFor({ variant, size, fullWidth, className });

  if (to && !disabled && !loading) {
    return (
      <Link to={to} className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      // Tells assistive tech the control is busy, not merely greyed out.
      aria-busy={loading || undefined}
      className={classes}
      {...rest}
    >
      {loading ? (
        <>
          <Spinner className="h-4 w-4" label={loadingLabel} />
          <span>{loadingLabel}...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
