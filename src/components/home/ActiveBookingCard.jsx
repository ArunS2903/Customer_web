import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, unwrap } from '../../lib/api';
import {
  bookingStatusDescription,
  bookingStatusTone,
  isDriverAllocated,
} from '../../lib/constants';
import { formatMoney, formatPhone, formatRelativeDateTime } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useSocket } from '../../realtime/SocketContext';
import { Badge } from '../ui/Feedback';
import { ArrowRightIcon, CalendarIcon, EyeIcon } from '../icons';
import { VehicleImage } from '../booking/VehicleImage';

/**
 * The booking the customer most likely came here about.
 *
 * The app shows the newest live booking at the top of the home screen, and so
 * does this: somebody opening the site while a driver is on the way is not
 * there to browse the fleet.
 *
 * It asks for `tab=upcoming`, limit 1 - the server already knows which
 * statuses count as upcoming, including a booking with a driver assigned, so
 * that judgement is not made again here. An error or an empty list renders
 * nothing: this is a convenience on top of a page that works without it, and a
 * failure banner for a card nobody asked for would be noise.
 *
 * It is dismissible for the visit, as the app's is. Somebody who has read it
 * should not have to keep reading it.
 */
export function ActiveBookingCard({ className = '' }) {
  const { isAuthenticated } = useAuth();
  const { onBookingUpdate } = useSocket();

  const [booking, setBooking] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  const load = useCallback(() => {
    if (!isAuthenticated) {
      setBooking(null);
      return undefined;
    }

    const controller = new AbortController();

    api
      .get('/bookings', {
        params: { tab: 'upcoming', page: 1, limit: 1 },
        signal: controller.signal,
      })
      .then((response) => setBooking(unwrap(response)?.items?.[0] || null))
      .catch(() => {
        // Silent by design - see the note above.
      });

    return () => controller.abort();
  }, [isAuthenticated]);

  useEffect(() => load(), [load]);

  // A booking that changes while this is on screen should change here too -
  // that is the whole reason the socket exists.
  useEffect(() => onBookingUpdate(() => load()), [onBookingUpdate, load]);

  if (!booking || dismissed) return null;

  const symbol = booking.currencySymbol || '₹';
  const allocated = isDriverAllocated(booking.driverAllocationStatus) || booking.isDriverAllocated;

  return (
    <div
      className={`overflow-hidden rounded-2xl bg-white shadow-lg shadow-ink/5 ring-1 ring-slate-200/80 dark:bg-night-surface dark:shadow-black/30 dark:ring-night-border ${className}`}
    >
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:gap-6 lg:px-6">
        {/* Vehicle, reference and when it starts - the three things at a glance */}
        <Link
          to={`/bookings/${booking.id}`}
          className="flex min-w-0 flex-1 items-center gap-4 rounded-xl transition hover:opacity-90"
        >
          <VehicleImage
            src={booking.vehicleImageUrl}
            className="h-16 w-24 shrink-0 rounded-xl bg-brand-50 dark:bg-brand-900/30"
            iconClassName="h-7 w-7"
          />

          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink dark:text-slate-100">
              <span className="text-brand-600 dark:text-brand-300">Your next</span> booking
            </p>
            <p className="mt-0.5 truncate text-xl font-extrabold tracking-tight text-ink dark:text-white">
              {booking.bookingCode}
            </p>
            {booking.hireStartAt ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                <CalendarIcon className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="truncate">{formatRelativeDateTime(booking.hireStartAt)}</span>
              </p>
            ) : null}
          </div>
        </Link>

        {/* Status, price and the way in. Dividers only once the row is a row. */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6 lg:shrink-0">
          <div className="lg:border-l lg:border-slate-200 lg:pl-6 dark:lg:border-night-border">
            <Badge tone={bookingStatusTone(booking.bookingStatus)}>{booking.bookingStatus}</Badge>
          </div>

          <p className="text-2xl font-extrabold tracking-tight text-ink dark:text-white lg:border-l lg:border-slate-200 lg:pl-6 dark:lg:border-night-border">
            {formatMoney(booking.displayFare, symbol)}
          </p>

          <Link
            to={`/bookings/${booking.id}`}
            className="tap-target ml-auto inline-flex items-center gap-2 rounded-full border-2 border-brand-600 px-5 py-2.5 text-sm font-bold text-brand-700 transition hover:bg-brand-50 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-900/30 lg:ml-0"
          >
            <EyeIcon className="h-[18px] w-[18px]" />
            View booking
            <ArrowRightIcon className="h-4 w-4" />
          </Link>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Hide this booking"
            className="tap-target rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
              <path d="M6.3 5.2 5.2 6.3 8.9 10l-3.7 3.7 1.1 1.1L10 11.1l3.7 3.7 1.1-1.1L11.1 10l3.7-3.7-1.1-1.1L10 8.9 6.3 5.2Z" />
            </svg>
          </button>
        </div>
      </div>

      {allocated && booking.driverName ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 dark:border-night-border dark:bg-night-alt/40 lg:px-6">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-ink dark:text-slate-200">{booking.driverName}</span>{' '}
            is your driver - {bookingStatusDescription(booking.bookingStatus)}
          </p>
          {booking.driverPhone ? (
            <a
              href={`tel:${booking.driverPhone}`}
              className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
            >
              Call {formatPhone(booking.driverPhone)}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
