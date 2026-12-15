import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import {
  BOOKING_TABS,
  bookingStatusTone,
  isDriverAllocated,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from '../lib/constants';
import { formatDays, formatMoney, formatPhone, formatRelativeDateTime } from '../lib/format';
import { useSocket } from '../realtime/SocketContext';
import { Badge, EmptyState, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonRows } from '../components/ui/Spinner';
import { VehicleImage } from '../components/booking/VehicleImage';

const PAGE_SIZE = 10;

/**
 * Every booking this customer has made, in the app's three tabs.
 *
 * Three, not four: the server folds a booking with a driver assigned into
 * `upcoming`, because to the person who made it that is still a booking that
 * has not happened yet. The `tab` query parameter is what decides which
 * statuses belong where, so the mapping lives in one place rather than being
 * guessed from a status list here.
 *
 * The counts on the tabs come from each tab's own `total`, cached as it is
 * seen. They are shown rather than computed from the current page, which would
 * say "3" on a list of thirty.
 *
 * A booking changed by the operator while this page is open refreshes the
 * list, which is what the socket is for - a driver assigned to the booking at
 * the top of the list should appear on it.
 */
export function MyBookingsPage() {
  const { onBookingUpdate } = useSocket();

  const [tab, setTab] = useState(BOOKING_TABS[0].value);
  const [page, setPage] = useState(1);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [counts, setCounts] = useState({});

  const load = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get('/bookings', {
        params: { tab, page, limit: PAGE_SIZE },
        signal: controller.signal,
      })
      .then((response) => {
        const data = unwrap(response);
        setResult(data);
        setCounts((current) => ({ ...current, [tab]: data.total }));
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [tab, page]);

  useEffect(() => load(), [load]);

  // A tab change starts again at page 1.
  useEffect(() => setPage(1), [tab]);

  // Any change to any booking can move it between tabs, so the counts and the
  // visible page are both refetched rather than patched.
  useEffect(() => onBookingUpdate(() => load()), [onBookingUpdate, load]);

  const activeTab = BOOKING_TABS.find((option) => option.value === tab) || BOOKING_TABS[0];
  const items = result?.items || [];

  return (
    <>
      <PageHeader
        title="My bookings"
        description="Every vehicle you have booked, and what happened to it."
        action={<Button to="/">Book a vehicle</Button>}
      />

      {/* Horizontally scrollable on a narrow screen rather than wrapped, so
          the tab row stays one line and the active tab is always findable. */}
      <div
        className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800"
        role="tablist"
      >
        {BOOKING_TABS.map((option) => {
          const isActive = option.value === tab;
          const count = counts[option.value];

          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(option.value)}
              className={[
                'tap-target flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'border-brand-600 text-brand-700 dark:text-brand-300'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-ink dark:text-slate-400 dark:hover:text-slate-100',
              ].join(' ')}
            >
              {option.label}
              {typeof count === 'number' ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card>
          <SkeletonRows rows={4} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={error.message} onRetry={load} />
        </Card>
      ) : items.length ? (
        <>
          <ul className="space-y-3">
            {items.map((booking) => (
              <li key={booking.id}>
                <BookingRow booking={booking} />
              </li>
            ))}
          </ul>

          <div className="mt-5">
            <Pagination
              page={result.page}
              limit={result.limit}
              total={result.total}
              hasMore={result.hasMore}
              loading={loading}
              onPageChange={setPage}
            />
          </div>
        </>
      ) : (
        <Card>
          <EmptyState
            title={activeTab.emptyTitle}
            description={activeTab.emptyDescription}
            action={<Button to="/">Book a vehicle</Button>}
          />
        </Card>
      )}
    </>
  );
}

function BookingRow({ booking }) {
  const symbol = booking.currencySymbol || '₹';
  const allocated = isDriverAllocated(booking.driverAllocationStatus) || booking.isDriverAllocated;

  return (
    <div className="rounded-xl bg-white ring-1 ring-slate-200 transition hover:ring-brand-300 dark:bg-night-surface dark:ring-night-border dark:hover:ring-brand-700">
      <Link to={`/bookings/${booking.id}`} className="block p-4">
        <div className="flex gap-4">
          <VehicleImage
            src={booking.vehicleImageUrl}
            className="h-16 w-24 shrink-0 rounded-lg"
            iconClassName="h-7 w-7"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink dark:text-slate-100">
                  {booking.vehicleName || booking.vehicleTypeName || 'Vehicle'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {booking.bookingCode}
                  {booking.registrationNumber ? ` · ${booking.registrationNumber}` : ''}
                </p>
              </div>
              <Badge tone={bookingStatusTone(booking.bookingStatus)}>{booking.bookingStatus}</Badge>
            </div>

            {booking.hireStartAt ? (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                {formatRelativeDateTime(booking.hireStartAt)} &rarr;{' '}
                {formatRelativeDateTime(booking.hireEndAt)}
                {booking.hireDays ? ` · ${formatDays(booking.hireDays)}` : ''}
              </p>
            ) : null}

            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-500">
              {booking.pickupAddress} &rarr; {booking.destinationAddress}
            </p>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-sm font-bold text-ink dark:text-white">
                {formatMoney(booking.displayFare, symbol)}
              </span>
              {booking.finalFare == null ? (
                <span className="text-xs text-slate-500 dark:text-slate-400">estimated</span>
              ) : null}
              <Badge tone={paymentStatusTone(booking.paymentStatus)}>
                {paymentStatusLabel(booking.paymentStatus)}
              </Badge>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {paymentMethodLabel(booking.paymentMethod)}
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/*
        The driver strip sits outside the card's own link, because it contains
        a `tel:` link of its own and a link inside a link is invalid HTML - and
        in practice means one of the two never fires.
      */}
      {allocated && booking.driverName ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 dark:border-slate-800">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-ink dark:text-slate-200">{booking.driverName}</span>{' '}
            is your driver
          </p>
          {booking.driverPhone ? (
            <a
              href={`tel:${booking.driverPhone}`}
              className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
            >
              Call {formatPhone(booking.driverPhone)}
            </a>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
