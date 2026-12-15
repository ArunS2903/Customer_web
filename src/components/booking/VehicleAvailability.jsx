import { useEffect, useMemo, useState } from 'react';
import { api, toApiError, unwrap } from '../../lib/api';
import { Alert, Badge } from '../ui/Feedback';
import { Card, CardHeader } from '../ui/Card';
import { SectionSpinner } from '../ui/Spinner';

/**
 * Which days this vehicle is already taken.
 *
 * From `GET /vehicles/:id/availability`, which returns `takenDays` as plain
 * `YYYY-MM-DD` strings in the server's own timezone - days, not instants. They
 * are compared as strings and the local date key is built from local date
 * parts rather than from `toISOString()`, which would shift the day across the
 * date line for anybody east of UTC and quietly mark the wrong dates.
 *
 * Who holds a day is another customer's business and the endpoint never says,
 * so neither does this.
 *
 * The first twelve are listed as chips with "and N more", as the app does: a
 * customer scanning for their own dates wants to see them, and a vehicle
 * booked for most of a quarter would otherwise fill the page.
 */
const VISIBLE_DAYS = 12;

export function VehicleAvailability({ vehicleId, className = '' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setExpanded(false);

    api
      .get(`/vehicles/${vehicleId}/availability`, { signal: controller.signal })
      .then((response) => setData(unwrap(response)))
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [vehicleId]);

  const days = useMemo(() => {
    const taken = Array.isArray(data?.takenDays) ? data.takenDays : [];
    const todayKey = localDayKey(new Date());
    // Past days cannot be booked anyway, so listing them is noise.
    return taken.filter((day) => day >= todayKey).sort();
  }, [data]);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader title="Availability" />
        <SectionSpinner label="Checking the calendar" />
      </Card>
    );
  }

  // A failed availability call must not block booking - the quote and the
  // booking call both check the holds again server-side.
  if (error) return null;

  const shown = expanded ? days : days.slice(0, VISIBLE_DAYS);
  const hidden = days.length - shown.length;

  return (
    <Card className={className}>
      <CardHeader
        title="Availability"
        description="The days this vehicle is already taken, for the next three months."
        icon={<CalendarIcon />}
      />

      {data?.underMaintenance ? (
        <Alert tone="warning" className="mt-4">
          This vehicle is under maintenance and cannot be booked at the moment.
        </Alert>
      ) : null}

      {days.length ? (
        <>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {shown.map((day) => (
              <li key={day}>
                <Badge tone="amber">{formatDayKey(day)}</Badge>
              </li>
            ))}
          </ul>

          {hidden > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="mt-2 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
            >
              and {hidden} more
            </button>
          ) : null}

          <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Any other date is free. We check again when you choose your dates.
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          Nothing is booked on this vehicle for the next three months.
        </p>
      )}
    </Card>
  );
}

/** `YYYY-MM-DD` from local date parts - never from `toISOString()`. */
function localDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * `13 Nov`, built from the string's own parts.
 *
 * Deliberately not `new Date('2026-11-13')`, which is parsed as midnight UTC
 * and prints as the 12th for anybody behind UTC - the exact bug this whole
 * module is careful about.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDayKey(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  if (!year || !month || !day) return key;
  const name = MONTHS[month - 1] || '';
  const thisYear = new Date().getFullYear();
  return year === thisYear ? `${day} ${name}` : `${day} ${name} ${year}`;
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 10h17M8 3.5V6m8-2.5V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
