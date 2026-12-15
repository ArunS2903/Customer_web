import { BOOKING_STATUS, BOOKING_STATUS_SEQUENCE } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

/**
 * How far along a booking is.
 *
 * Built from `statusHistory` where the backend has a timestamp, and from the
 * documented sequence for the steps that have not happened yet. A cancelled
 * booking does not get the sequence at all: it left the happy path, and
 * drawing the remaining steps as "still to come" would be a lie.
 *
 * Each step carries its state as text as well as colour, because a tracker
 * drawn only in colour tells a colour-blind customer nothing.
 */
export function StatusTimeline({ status, statusHistory = [] }) {
  const isCancelled = status === BOOKING_STATUS.CANCELLED;

  const timestamps = new Map();
  statusHistory.forEach((entry) => {
    if (entry?.status && !timestamps.has(entry.status)) timestamps.set(entry.status, entry.at);
  });

  if (isCancelled) {
    return (
      <ol className="space-y-4">
        {statusHistory.map((entry, index) => (
          <Step
            key={`${entry.status}-${index}`}
            label={entry.status}
            at={entry.at}
            note={entry.note}
            state={entry.status === BOOKING_STATUS.CANCELLED ? 'cancelled' : 'done'}
            isLast={index === statusHistory.length - 1}
          />
        ))}
      </ol>
    );
  }

  const currentIndex = BOOKING_STATUS_SEQUENCE.indexOf(status);

  return (
    <ol className="space-y-4">
      {BOOKING_STATUS_SEQUENCE.map((step, index) => {
        const state =
          currentIndex === -1
            ? 'pending'
            : index < currentIndex
              ? 'done'
              : index === currentIndex
                ? 'current'
                : 'pending';

        return (
          <Step
            key={step}
            label={step}
            at={timestamps.get(step)}
            state={state}
            isLast={index === BOOKING_STATUS_SEQUENCE.length - 1}
          />
        );
      })}
    </ol>
  );
}

const STATE_STYLES = {
  done: { dot: 'bg-green-600', text: 'text-ink dark:text-white', label: 'Done' },
  current: { dot: 'bg-brand-600 ring-4 ring-brand-100', text: 'text-ink dark:text-white font-semibold', label: 'Now' },
  pending: { dot: 'bg-slate-200 dark:bg-slate-700', text: 'text-slate-400 dark:text-slate-500', label: 'To come' },
  cancelled: { dot: 'bg-red-600', text: 'text-red-700 font-semibold', label: 'Cancelled' },
};

function Step({ label, at, note, state, isLast }) {
  const styles = STATE_STYLES[state] || STATE_STYLES.pending;

  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center" aria-hidden="true">
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${styles.dot}`} />
        {!isLast ? <span className="my-1 w-px flex-1 bg-slate-200 dark:bg-slate-700" /> : null}
      </div>

      <div className="min-w-0 flex-1 pb-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className={`text-sm ${styles.text}`}>{label}</p>
          {/* The state in words, so it is not carried by the dot's colour alone. */}
          <span className="text-xs text-slate-400 dark:text-slate-500">{styles.label}</span>
        </div>
        {at ? <p className="text-xs text-slate-500 dark:text-slate-400">{formatDateTime(at)}</p> : null}
        {note ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{note}</p> : null}
      </div>
    </li>
  );
}
