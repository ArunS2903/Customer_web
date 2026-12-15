import { Link } from 'react-router-dom';

/**
 * Where the customer is in the booking flow.
 *
 * The four steps are the app's four screens: the dates and route, the vehicle
 * list, the confirmation, and the booking itself. A completed step is a link
 * back to it; the current and later ones are not, because jumping forward past
 * an unanswered step would land on an incomplete screen.
 *
 * `aria-current="step"` is what tells a screen reader which one is live - the
 * colour alone does not.
 */

const STEPS = [
  { label: 'Trip details', to: '/' },
  { label: 'Vehicle', to: '/vehicles' },
  { label: 'Confirm', to: '/confirm' },
  { label: 'Booked', to: null },
];

export function BookingSteps({ current }) {
  return (
    <nav aria-label="Booking progress" className="mb-5">
      <ol className="flex items-center gap-1.5 sm:gap-2">
        {STEPS.map((step, index) => {
          const isDone = index < current;
          const isCurrent = index === current;
          const canGoBack = isDone && step.to;

          const content = (
            <>
              <span
                className={[
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  isCurrent
                    ? 'bg-brand-600 text-white'
                    : isDone
                      ? 'bg-brand-100 text-brand-700 dark:text-brand-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500',
                ].join(' ')}
              >
                {isDone ? <CheckIcon /> : index + 1}
              </span>
              {/*
                Below sm there is not room for four labels: truncating them to
                "Trip d..." and "Ve..." is worse than not showing them, so a
                phone gets numbered circles plus the label of the step it is
                actually on.
              */}
              <span
                className={[
                  'whitespace-nowrap text-xs font-medium sm:inline sm:text-sm',
                  isCurrent ? 'inline text-ink dark:text-white' : 'hidden',
                  isDone ? 'text-brand-700 dark:text-brand-300' : isCurrent ? '' : 'text-slate-400 dark:text-slate-500',
                ].join(' ')}
              >
                {step.label}
              </span>
            </>
          );

          return (
            <li key={step.label} className="flex items-center gap-1.5 sm:gap-2">
              {canGoBack ? (
                <Link
                  to={step.to}
                  className="flex items-center gap-1.5 rounded-lg px-1 py-0.5 transition hover:bg-brand-50 sm:gap-2"
                >
                  {content}
                </Link>
              ) : (
                <span
                  className="flex items-center gap-1.5 px-1 py-0.5 sm:gap-2"
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {content}
                </span>
              )}

              {index < STEPS.length - 1 ? (
                <span
                  className={`h-px w-3 shrink-0 sm:w-8 ${isDone ? 'bg-brand-300' : 'bg-slate-200 dark:bg-slate-700'}`}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.8a1 1 0 0 1 .1 1.4l-7 8a1 1 0 0 1-1.5 0l-3.5-3.5a1 1 0 0 1 1.4-1.4l2.8 2.7 6.3-7.2a1 1 0 0 1 1.4-.1Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
