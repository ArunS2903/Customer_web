import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import { VEHICLE_CATEGORIES, VEHICLE_SORTS } from '../lib/constants';
import { formatDateTime, formatDays } from '../lib/format';
import { useAuth } from '../auth/AuthContext';
import { useBookingDraft } from '../booking/BookingDraftContext';
import { BookingAuthPromptModal } from '../components/booking/BookingAuthPromptModal';
import { BookingSteps } from '../components/booking/BookingSteps';
import { VehicleCard } from '../components/booking/VehicleCard';
import { Alert, EmptyState, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Pagination } from '../components/ui/Pagination';
import { SelectField } from '../components/ui/Field';
import { SkeletonCards } from '../components/ui/Spinner';

const PAGE_SIZE = 9;

/**
 * The fleet - and, once dates are set, the vehicles actually free for them.
 *
 * This is both of the app's vehicle screens, because they are the same list
 * asked two different questions:
 *
 *  - **With a period** (`availableFrom` / `availableTo`), the backend consults
 *    the holds, so the list is exactly what can be booked for those dates. A
 *    car hired for next month is flagged Booked on its own record, which is
 *    the wrong answer for somebody shopping for next week - which is why the
 *    period, not the flag, decides here.
 *
 *  - **Without one**, it is the whole fleet with each vehicle's own status, as
 *    the app's "available vehicles" screen shows it: Available, Already
 *    Booked, or Under Maintenance, with a count against each. Somebody who has
 *    not chosen dates yet is browsing, and hiding two thirds of the fleet from
 *    them helps nobody.
 *
 * Choosing a vehicle prices it with `POST /bookings/quote` before moving on,
 * rather than trusting the list's rate. That is the same code path that prices
 * the booking itself, so the figure shown and the figure charged cannot
 * diverge - and it is where we find out that somebody else took the car while
 * this page was open.
 */

/** The status filter, mirroring the app's chips. */
const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'booked', label: 'Already booked' },
  { value: 'maintenance', label: 'Under maintenance' },
];

export function VehiclesPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { draft, isReadyToSearch, hasPeriod, days, selectVehicle } = useBookingDraft();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * The home search bar hands its choices over in the URL: `category` and
   * `type` narrow the request itself, and `seats` is applied here because the
   * API has no seat filter. Seeding from the URL rather than from props is
   * what makes the resulting list a page somebody can bookmark or share.
   */
  const [searchParams, setSearchParams] = useSearchParams();
  const vehicleTypeId = searchParams.get('type') || '';
  const minSeats = Number(searchParams.get('seats')) || 0;

  const [category, setCategory] = useState(() => {
    const requested = searchParams.get('category') || '';
    return VEHICLE_CATEGORIES.some((option) => option.value === requested) ? requested : '';
  });
  const [sort, setSort] = useState(VEHICLE_SORTS[0].value);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [quotingId, setQuotingId] = useState(null);
  const [quoteError, setQuoteError] = useState(null);
  const [authPromptVehicle, setAuthPromptVehicle] = useState(null);

  const load = useCallback(() => {
    const sortOption = VEHICLE_SORTS.find((option) => option.value === sort) || VEHICLE_SORTS[0];
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    api
      .get('/vehicles', {
        params: {
          // Both or neither: one alone is ignored by the API.
          ...(hasPeriod
            ? {
                availableFrom: new Date(draft.startAt).toISOString(),
                availableTo: new Date(draft.endAt).toISOString(),
              }
            : // Without a period, show the whole fleet and let each card
              // carry its own status, rather than silently hiding vehicles.
              { availableOnly: false }),
          ...(category ? { category } : {}),
          ...(vehicleTypeId ? { vehicleTypeId } : {}),
          page,
          limit: PAGE_SIZE,
          sortBy: sortOption.sortBy,
          sortDir: sortOption.sortDir,
        },
        signal: controller.signal,
      })
      .then((response) => setResult(unwrap(response)))
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [draft.startAt, draft.endAt, hasPeriod, category, vehicleTypeId, page, sort]);

  useEffect(() => load(), [load]);

  // A filter or sort change starts again at page 1; staying on page 3 of a
  // different result set shows an empty page that looks like no vehicles.
  useEffect(() => setPage(1), [category, vehicleTypeId, sort]);

  // The status filter only means anything while browsing the whole fleet: with
  // a period, every vehicle in the list is by definition available.
  useEffect(() => {
    if (hasPeriod) setStatusFilter('all');
  }, [hasPeriod]);

  const items = useMemo(() => result?.items || [], [result]);

  /**
   * Counts come from the page in hand, so they are labelled as being about
   * what is shown rather than about the whole fleet - claiming a total we have
   * not counted would be worse than saying nothing.
   */
  const counts = useMemo(() => {
    const tally = { all: items.length, available: 0, booked: 0, maintenance: 0 };
    items.forEach((vehicle) => {
      tally[statusOf(vehicle)] += 1;
    });
    return tally;
  }, [items]);

  /**
   * The seat minimum is applied here rather than in the request because
   * `GET /vehicles` has no seat parameter. It is deliberately a `>=` on the
   * vehicle's own `seatingCapacity`: somebody who said "six of us" wants every
   * vehicle that seats six **or more**, not exactly six.
   */
  const visible = useMemo(() => {
    let list = statusFilter === 'all' ? items : items.filter((v) => statusOf(v) === statusFilter);
    if (minSeats > 1) {
      list = list.filter((vehicle) => (vehicle.seatingCapacity || 0) >= minSeats);
    }
    return list;
  }, [items, statusFilter, minSeats]);

  /** Drops one URL-borne filter while leaving the others alone. */
  function clearParam(key) {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function proceedToAuth(targetPath) {
    const chosen = authPromptVehicle;
    setAuthPromptVehicle(null);
    if (chosen && isReadyToSearch) {
      selectVehicle(chosen, null);
    }
    navigate(targetPath, {
      state: {
        from: isReadyToSearch ? '/confirm' : '/',
        bookingVehicleName: chosen?.name || null,
      },
    });
  }

  async function handleBook(vehicle) {
    // Without dates there is nothing to price, so send them to set some.
    if (!hasPeriod) {
      navigate('/');
      return;
    }

    if (!isAuthenticated) {
      setAuthPromptVehicle(vehicle);
      return;
    }

    if (!isReadyToSearch) {
      navigate('/');
      return;
    }

    setQuotingId(vehicle.id);
    setQuoteError(null);

    try {
      const response = await api.post('/bookings/quote', {
        vehicleId: vehicle.id,
        startAt: new Date(draft.startAt).toISOString(),
        endAt: new Date(draft.endAt).toISOString(),
      });
      const quote = unwrap(response);

      // An unavailable vehicle is a 200 with isAvailable false, not an error -
      // "that car is taken on the 13th" is an answer, and it belongs on this
      // page rather than on the confirmation screen.
      if (!quote.isAvailable) {
        setQuoteError({
          message: quote.conflictingDays?.length
            ? `${vehicle.name} is already booked on ${quote.conflictingDays.join(', ')}. Choose another vehicle or change your dates.`
            : `${vehicle.name} has just been booked for these dates. Choose another vehicle.`,
        });
        load();
        return;
      }

      selectVehicle(quote.vehicle || vehicle, quote);
      navigate('/confirm');
    } catch (caught) {
      setQuoteError(toApiError(caught));
    } finally {
      setQuotingId(null);
    }
  }

  return (
    <>
      <BookingSteps current={1} />

      {/* The period being searched, with a way back to change it - or an
          invitation to set one. */}
      <Card className="mb-4" padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {hasPeriod ? 'Selected booking dates' : 'Browsing the whole fleet'}
            </p>
            {hasPeriod ? (
              <>
                <p className="mt-0.5 text-sm font-semibold text-ink dark:text-slate-100">
                  {formatDateTime(draft.startAt)} &rarr; {formatDateTime(draft.endAt)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatDays(days)} of hire
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Set your dates to see what is actually free, and what it costs.
              </p>
            )}
          </div>
          <Button variant={hasPeriod ? 'secondary' : 'cta'} size="sm" to="/">
            {hasPeriod ? 'Change' : 'Set dates'}
          </Button>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <SelectField
          label="Vehicle type"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            // The select and the URL are one filter; leaving a stale
            // `?category=` behind would survive a reload and contradict it.
            clearParam('category');
          }}
          className="w-full sm:w-48"
        >
          {VEHICLE_CATEGORIES.map((option) => (
            <option key={option.value || 'all'} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Sort by"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          className="w-full sm:w-56"
        >
          {VEHICLE_SORTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      {/* What the home search narrowed this list to, and how to undo it. A
          filter the customer cannot see is a filter they will read as an
          empty fleet. */}
      {minSeats > 1 || vehicleTypeId ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {minSeats > 1 ? (
            <button
              type="button"
              onClick={() => clearParam('seats')}
              className="tap-target inline-flex items-center gap-2 rounded-full bg-brand-50 py-1.5 pl-3.5 pr-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:hover:bg-brand-900/60"
            >
              Seats {minSeats}+
              <span aria-hidden="true">&times;</span>
              <span className="sr-only">Remove the seat filter</span>
            </button>
          ) : null}

          {vehicleTypeId ? (
            <button
              type="button"
              onClick={() => clearParam('type')}
              className="tap-target inline-flex items-center gap-2 rounded-full bg-brand-50 py-1.5 pl-3.5 pr-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-900/40 dark:text-brand-200 dark:hover:bg-brand-900/60"
            >
              One category
              <span aria-hidden="true">&times;</span>
              <span className="sr-only">Show every category</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* The status chips, only while browsing the whole fleet. */}
      {!hasPeriod && items.length ? (
        <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by availability">
          {STATUS_FILTERS.map((option) => {
            const count = counts[option.value];
            if (option.value !== 'all' && !count) return null;

            const isActive = option.value === statusFilter;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(option.value)}
                className={[
                  'tap-target whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-chip-gradient text-white'
                    : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50 dark:bg-night-surface dark:text-slate-300 dark:ring-night-border dark:hover:bg-slate-800',
                ].join(' ')}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>
      ) : null}

      {quoteError ? (
        <Alert tone="error" className="mb-4" onDismiss={() => setQuoteError(null)}>
          {quoteError.message}
        </Alert>
      ) : null}

      {loading ? (
        <SkeletonCards cards={6} />
      ) : error ? (
        <Card>
          <ErrorState message={error.message} onRetry={load} />
        </Card>
      ) : visible.length ? (
        <>
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
            {hasPeriod
              ? `${result.total} vehicle${result.total === 1 ? '' : 's'} free for these dates`
              : `${visible.length} of ${result.total} vehicle${result.total === 1 ? '' : 's'} shown`}
          </p>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((vehicle) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                days={hasPeriod ? days : 0}
                hasPeriod={hasPeriod}
                booking={quotingId === vehicle.id}
                onBook={handleBook}
              />
            ))}
          </div>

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
            title={
              hasPeriod
                ? 'No vehicles free for these dates'
                : statusFilter !== 'all'
                  ? 'Nothing in this state'
                  : 'No vehicles listed'
            }
            description={
              hasPeriod
                ? category
                  ? 'Try another vehicle type, or change your dates.'
                  : 'Every vehicle is taken for the dates you chose. Try different dates.'
                : statusFilter !== 'all'
                  ? 'No vehicle on this page matches that filter.'
                  : 'The operator has not published any vehicles yet. Contact them and they will tell you what they have.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {statusFilter !== 'all' ? (
                  <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                    Show all
                  </Button>
                ) : null}
                {category ? (
                  <Button variant="secondary" onClick={() => setCategory('')}>
                    Show all types
                  </Button>
                ) : null}
                <Button to="/">{hasPeriod ? 'Change dates' : 'Set dates'}</Button>
              </div>
            }
          />
        </Card>
      )}

      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Looking for something specific?{' '}
        <Link to="/support" className="font-medium text-brand-700 hover:underline dark:text-brand-300">
          Contact the operator
        </Link>
        .
      </p>

      <BookingAuthPromptModal
        open={Boolean(authPromptVehicle)}
        vehicle={authPromptVehicle}
        days={hasPeriod ? days : 0}
        onClose={() => setAuthPromptVehicle(null)}
        onSignIn={() => proceedToAuth('/login')}
        onCreateAccount={() => proceedToAuth('/register')}
      />
    </>
  );
}

/**
 * Which of the app's three states a vehicle is in.
 *
 * `isAvailableForPeriod` is the server's answer for the dates that were asked
 * about and wins where it is present; `isAvailable` is the vehicle's own flag
 * and is all there is when no period was sent.
 */
function statusOf(vehicle) {
  if (vehicle.availabilityStatus === 'under_maintenance') return 'maintenance';
  const free = vehicle.isAvailableForPeriod ?? vehicle.isAvailable;
  return free ? 'available' : 'booked';
}
