import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import {
  BOOKING_STATUS,
  bookingStatusDescription,
  bookingStatusTone,
  isCancellableStatus,
  vehicleCategoryLabel,
} from '../lib/constants';
import {
  formatDateTime,
  formatDays,
  formatDistance,
  formatDuration,
  formatMoney,
  formatRelativeDateTime,
} from '../lib/format';
import { useBookingDraft } from '../booking/BookingDraftContext';
import { useSocket } from '../realtime/SocketContext';
import { BookingActionsCard } from '../components/booking/BookingActionsCard';
import { BookingRouteMap } from '../components/booking/BookingRouteMap';
import { CancelBookingDialog } from '../components/booking/CancelBookingDialog';
import { DriverAllocationCard } from '../components/booking/DriverAllocationCard';
import { PaymentCard } from '../components/booking/PaymentCard';
import { StatusTimeline } from '../components/booking/StatusTimeline';
import { VehicleImage } from '../components/booking/VehicleImage';
import { BusinessContactCard } from '../components/BusinessContactCard';
import { Alert, Badge, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, InfoList, InfoRow, RouteSummary } from '../components/ui/Card';
import { SectionSpinner } from '../components/ui/Spinner';

/**
 * One booking, in full - and the confirmation screen a new booking lands on.
 *
 * It is the same page either way on purpose: the thing a customer wants to see
 * after confirming *is* their booking, and routing to a separate "success"
 * screen would mean two places to keep correct and a page that goes stale the
 * moment the operator touches the booking.
 *
 * `location.state.justCreated` is what turns it into a confirmation: it adds
 * the success banner. It is router state rather than a query parameter so a
 * refresh or a shared link shows the plain booking.
 *
 * **It subscribes to this booking over the socket.** A customer watching this
 * page while dispatch assigns a driver should see the driver appear, not have
 * to guess that reloading might help. The socket is still only an
 * optimisation: every field here came over HTTP first and the page can be
 * reloaded by hand, so nothing breaks where websockets do not reach.
 *
 * The section order follows the app's booking details screen, because the
 * order answers questions in the sequence a worried customer asks them: what
 * is happening, who is driving, where from, what it costs, and who to call.
 */
export function BookingDetailsPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { subscribeToBooking, onBookingUpdate } = useSocket();
  const { reset, setPickup, setDestination } = useBookingDraft();

  const justCreated = Boolean(location.state?.justCreated);
  const wasDeduplicated = Boolean(location.state?.wasDeduplicated);

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelNotice, setCancelNotice] = useState(null);

  const load = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get(`/bookings/${bookingId}`, { signal: controller.signal })
      .then((response) => setDetail(unwrap(response)))
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [bookingId]);

  useEffect(() => load(), [load]);

  // Join this booking's room, and leave it on the way out.
  useEffect(() => subscribeToBooking(bookingId), [subscribeToBooking, bookingId]);

  /**
   * A pushed update carries the booking, but the socket payload is the compact
   * shape rather than the full detail - so it triggers a reload instead of
   * being merged, which would quietly blank the fields it does not carry.
   */
  useEffect(
    () =>
      onBookingUpdate((booking) => {
        if (booking.id === bookingId) load();
      }),
    [onBookingUpdate, bookingId, load]
  );

  /** Folds an updated booking from a cancel or a payment back into the page. */
  function applyBooking(booking) {
    setDetail((current) => ({ ...(current || {}), booking }));
  }

  /** "Book this again": seeds a fresh draft from this booking's route. */
  function handleBookAgain() {
    const booking = detail?.booking;
    if (!booking) return;

    reset();
    if (booking.pickup?.address) setPickup(booking.pickup);
    if (booking.destination?.address) setDestination(booking.destination);
    navigate('/');
  }

  if (loading) {
    return (
      <Card>
        <SectionSpinner label="Loading your booking" />
      </Card>
    );
  }

  if (error || !detail?.booking) {
    return (
      <Card>
        <ErrorState
          title="Could not load this booking"
          message={
            error?.code === 'BOOKING_NOT_FOUND'
              ? 'That booking does not exist, or it is not yours.'
              : error?.message
          }
          onRetry={load}
        />
        <div className="flex justify-center pb-6">
          <Button variant="secondary" to="/bookings">
            My bookings
          </Button>
        </div>
      </Card>
    );
  }

  const { booking, cancellation } = detail;
  const hire = booking.hire;
  const payment = booking.payment;
  const symbol = hire?.currencySymbol || payment?.currencySymbol || '₹';

  const isCancelled = booking.bookingStatus === BOOKING_STATUS.CANCELLED;
  const canCancel =
    (cancellation?.canCancel ?? isCancellableStatus(booking.bookingStatus)) && !isCancelled;

  return (
    <>
      {justCreated ? (
        <Alert
          tone={wasDeduplicated ? 'info' : 'success'}
          className="mb-4"
          title={
            wasDeduplicated
              ? 'This booking already existed'
              : `Booking ${booking.bookingCode} created`
          }
        >
          {wasDeduplicated
            ? 'We matched your submission to a booking you had already made, so you have not been booked twice.'
            : 'Your vehicle is held. The operator will confirm it and assign a driver.'}
        </Alert>
      ) : null}

      {cancelNotice ? (
        <Alert tone="success" className="mb-4" onDismiss={() => setCancelNotice(null)}>
          {cancelNotice}
        </Alert>
      ) : null}

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Booking reference
          </p>
          <h1 className="text-xl font-bold tracking-tight text-ink dark:text-white sm:text-2xl">
            {booking.bookingCode}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Booked {formatRelativeDateTime(booking.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge tone={bookingStatusTone(booking.bookingStatus)}>{booking.bookingStatus}</Badge>
        </div>
      </div>

      <Alert tone={isCancelled ? 'warning' : 'info'} className="mb-4">
        {bookingStatusDescription(booking.bookingStatus)}
      </Alert>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {/* Progress, or why it stopped. */}
          {isCancelled && booking.cancellation ? (
            <Card>
              <CardHeader title="Cancelled" icon={<CrossIcon />} />
              <InfoList className="mt-3">
                <InfoRow label="Reason" value={booking.cancellation.reason} emphasised />
                {booking.cancellation.remarks ? (
                  <InfoRow label="Note" value={booking.cancellation.remarks} />
                ) : null}
                <InfoRow
                  label="Cancelled"
                  value={formatDateTime(booking.cancellation.cancelledAt)}
                />
                <InfoRow
                  label="Fee"
                  value={
                    booking.cancellation.feeWaived || !booking.cancellation.fee
                      ? 'No fee'
                      : formatMoney(booking.cancellation.fee, symbol)
                  }
                />
              </InfoList>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Progress" icon={<ProgressIcon />} />
              <div className="mt-4">
                <StatusTimeline
                  status={booking.bookingStatus}
                  statusHistory={booking.statusHistory}
                />
              </div>
            </Card>
          )}

          <BookingActionsCard booking={booking} />

          {/* Always drawn - "no driver yet" is a state, not an absence. */}
          <DriverAllocationCard booking={booking} />

          {/* The car as it was hired, which is not the same thing as the
              live catalogue entry. */}
          {booking.vehicle ? (
            <Card padded={false}>
              <div className="flex gap-4 p-4">
                <VehicleImage
                  src={booking.vehicle.imageUrl}
                  className="h-20 w-28 shrink-0 rounded-lg"
                  iconClassName="h-8 w-8"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-semibold text-ink dark:text-white">
                    {booking.vehicle.name}
                  </h2>
                  <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                    {[booking.vehicle.brand, booking.vehicle.model, booking.vehicle.year]
                      .filter(Boolean)
                      .join(' ')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {vehicleCategoryLabel(booking.vehicle.category)}
                    {booking.vehicle.registrationNumber
                      ? ` · ${booking.vehicle.registrationNumber}`
                      : ''}
                    {booking.vehicle.seatingCapacity
                      ? ` · ${booking.vehicle.seatingCapacity} seats`
                      : ''}
                  </p>
                  <Link
                    to={`/bookings/${booking.id}/vehicle`}
                    className="mt-1.5 inline-block text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
                  >
                    View details &rarr;
                  </Link>
                </div>
              </div>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Pickup and drop" icon={<RouteIcon />} />

            <div className="mt-4">
              <BookingRouteMap
                pickup={booking.pickup}
                destination={booking.destination}
                routePolyline={booking.routePolyline}
                className="mb-4"
              />

              <RouteSummary
                pickupAddress={booking.pickup?.address}
                destinationAddress={booking.destination?.address}
              />
            </div>

            {booking.distanceKm || booking.durationMinutes ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {booking.distanceKm ? (
                  <Badge tone="slate">{formatDistance(booking.distanceKm)}</Badge>
                ) : null}
                {booking.durationMinutes ? (
                  <Badge tone="slate">about {formatDuration(booking.durationMinutes)}</Badge>
                ) : null}
              </div>
            ) : null}
          </Card>

          {booking.specialInstructions ? (
            <Card>
              <CardHeader title="Your note to the operator" icon={<NoteIcon />} />
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-400">
                {booking.specialInstructions}
              </p>
            </Card>
          ) : null}

          <BusinessContactCard
            title="Booking with"
            description="The details you were given when this booking was made."
            contact={booking.businessContact}
          />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <PaymentCard booking={booking} onBookingUpdated={applyBooking} />

          {hire ? (
            <Card>
              <CardHeader title="Booking information" icon={<CalendarIcon />} />
              <InfoList className="mt-3">
                <InfoRow label="Booking date" value={formatDateTime(hire.startAt)} emphasised />
                <InfoRow label="Return date" value={formatDateTime(hire.endAt)} />
                <InfoRow label="Duration" value={formatDays(hire.days)} />
                <InfoRow label="Daily rate" value={formatMoney(hire.dailyRate, symbol)} />
              </InfoList>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Fare" icon={<ReceiptIcon />} />
              <InfoList className="mt-3">
                <InfoRow
                  label={booking.finalFare == null ? 'Estimated fare' : 'Final fare'}
                  value={formatMoney(booking.displayFare, symbol)}
                  emphasised
                />
              </InfoList>
            </Card>
          )}

          <Card>
            <CardHeader title="Need to change something?" />
            <div className="mt-4 space-y-2">
              {canCancel ? (
                <Button variant="danger" fullWidth onClick={() => setCancelOpen(true)}>
                  Cancel this booking
                </Button>
              ) : null}

              {booking.isTerminal || isCancelled ? (
                <Button variant="cta" fullWidth onClick={handleBookAgain}>
                  Book this trip again
                </Button>
              ) : null}

              <Button variant="secondary" fullWidth to="/support">
                Contact the operator
              </Button>
              <Button variant="ghost" fullWidth to="/bookings">
                All my bookings
              </Button>
            </div>

            {!canCancel && !isCancelled && !booking.isTerminal ? (
              <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                This booking is past the point where it can be cancelled here.
                Contact the operator if you need to change it.
              </p>
            ) : null}

            {canCancel && cancellation && !cancellation.feeWaived && cancellation.estimatedFee ? (
              <p className="mt-3 text-xs leading-5 text-amber-700 dark:text-amber-400">
                Cancelling now would cost {formatMoney(cancellation.estimatedFee, symbol)}.
              </p>
            ) : null}
          </Card>
        </div>
      </div>

      <CancelBookingDialog
        open={cancelOpen}
        bookingId={booking.id}
        onClose={() => setCancelOpen(false)}
        onCancelled={(updated, { fee, feeWaived }) => {
          applyBooking(updated);
          setCancelNotice(
            feeWaived || !fee
              ? 'Your booking was cancelled. No fee was charged.'
              : `Your booking was cancelled. A fee of ${formatMoney(fee, symbol)} applies.`
          );
          // The policy and the cancel flags come from the detail call, so
          // reload rather than patching them by hand.
          load();
        }}
      />
    </>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 10h17M8 3.5V6m8-2.5V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function RouteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="6" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="18" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 6h6a3 3 0 0 1 0 6h-5a3 3 0 0 0 0 6h5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path d="M5 4h14v11l-4 4H5V4ZM15 19v-4h4M8 9h8M8 13h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ReceiptIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 8h6M9 12h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function ProgressIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 9l6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
