import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import { PAYMENT_METHOD } from '../lib/constants';
import { formatDateTime, formatDays, formatMoney, formatPhone } from '../lib/format';
import { rememberPlace } from '../lib/recentPlaces';
import { useAuth } from '../auth/AuthContext';
import { useServerConfig } from '../config/ServerConfigContext';
import { useBookingDraft } from '../booking/BookingDraftContext';
import { BookingSteps } from '../components/booking/BookingSteps';
import { HireTotals } from '../components/booking/HireTotals';
import { PaymentMethodSelector } from '../components/booking/PaymentMethodSelector';
import { VehicleImage } from '../components/booking/VehicleImage';
import { BusinessContactCard } from '../components/BusinessContactCard';
import { Alert, EmptyState, ErrorState, FieldErrorList } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, InfoList, InfoRow, RouteSummary } from '../components/ui/Card';
import { TextAreaField } from '../components/ui/Field';
import { SectionSpinner } from '../components/ui/Spinner';
import { vehicleCategoryLabel } from '../lib/constants';

/**
 * Step 3: the final review before a booking exists.
 *
 * Everything the app's confirmation screen confirms is here, in the same
 * order: the booking dates, the payment method, where the vehicle is going,
 * the itemised total, the customer's own details, any note for the operator,
 * and the operator's contact details.
 *
 * **The quote is re-fetched on open and whenever it goes stale.** That is not
 * cosmetic: between choosing a vehicle and confirming, another customer may
 * have booked it, and the re-quote is how this screen finds that out before
 * taking a payment method and submitting. The server recomputes the price on
 * creation regardless; this is about not surprising anybody with a different
 * figure than the one they agreed to.
 *
 * **What is deliberately not sent:** no amount, no day count, no daily rate.
 * All three come from the vehicle and the dates server-side, so the client
 * cannot propose a price. Anything extra in the body is stripped by the zod
 * schema anyway.
 */
export function ConfirmBookingPage() {
  const navigate = useNavigate();
  const { customer } = useAuth();
  const config = useServerConfig();
  const {
    draft,
    isReadyToSearch,
    isQuoteStale,
    refreshQuote,
    setPaymentMethod,
    setSpecialInstructions,
    restoreLastPaymentMethod,
    reset,
  } = useBookingDraft();

  const [refreshing, setRefreshing] = useState(false);
  const [quoteLoadError, setQuoteLoadError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const { vehicle, quote } = draft;
  const hire = quote?.hire;
  const symbol = hire?.currencySymbol || '₹';

  /** Re-prices the hire, and checks the vehicle is still free for the dates. */
  const doRefreshQuote = useCallback(
    async ({ silent = false } = {}) => {
      if (!draft.vehicle || !draft.startAt || !draft.endAt) return;

      setRefreshing(true);
      setQuoteLoadError(null);
      if (!silent) setNotice(null);

      const previousTotal = draft.quote?.hire?.amountDue;

      try {
        const response = await api.post('/bookings/quote', {
          vehicleId: draft.vehicle.id,
          startAt: new Date(draft.startAt).toISOString(),
          endAt: new Date(draft.endAt).toISOString(),
        });
        const fresh = unwrap(response);
        refreshQuote(fresh);

        if (!fresh.isAvailable) {
          setNotice({
            tone: 'error',
            message: fresh.conflictingDays?.length
              ? `${draft.vehicle.name} is now booked on ${fresh.conflictingDays.join(', ')}.`
              : `${draft.vehicle.name} has just been booked for these dates.`,
          });
          return;
        }

        const nextTotal = fresh.hire?.amountDue;
        if (previousTotal != null && nextTotal != null && nextTotal !== previousTotal) {
          setNotice({
            tone: 'warning',
            message: `The total changed to ${formatMoney(nextTotal, fresh.hire?.currencySymbol || symbol)}.`,
          });
        } else if (!silent) {
          setNotice({ tone: 'success', message: 'Still available at this price.' });
        }
      } catch (caught) {
        const normalised = toApiError(caught);
        if (!draft.quote) {
          setQuoteLoadError(normalised);
        } else {
          setNotice({ tone: 'error', message: normalised.message });
        }
      } finally {
        setRefreshing(false);
      }
    },
    [draft.vehicle, draft.startAt, draft.endAt, draft.quote, refreshQuote, symbol]
  );

  // Re-quote once on open when the figure has gone cold. The ref stops
  // StrictMode's double mount firing two quotes in development.
  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    if (isReadyToSearch && isQuoteStale && draft.vehicle) doRefreshQuote({ silent: true });
    // Only on mount: re-running on every quote change would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore the method used last time, but only if the operator still offers
  // it - a remembered GPay must not be restored into a cash-only form.
  useEffect(() => {
    if (quote?.paymentMethods?.length) restoreLastPaymentMethod(quote.paymentMethods);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote?.paymentMethods?.join(',')]);

  async function handleConfirm() {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.post('/bookings', {
        vehicleId: vehicle.id,
        startAt: new Date(draft.startAt).toISOString(),
        endAt: new Date(draft.endAt).toISOString(),
        pickup: toPlacePayload(draft.pickup),
        destination: toPlacePayload(draft.destination),
        paymentMethod: draft.paymentMethod,
        source: 'customer_web',
        idempotencyKey: draft.idempotencyKey,
        ...(draft.specialInstructions?.trim()
          ? { specialInstructions: draft.specialInstructions.trim() }
          : {}),
      });

      const data = unwrap(response);

      // 200 (rather than 201) also means "already existed", so trust either
      // signal - the server dedupes on the idempotency key.
      const wasDeduplicated = Boolean(data.deduplicated) || response.status === 200;

      rememberPlace(draft.pickup);
      rememberPlace(draft.destination);

      // Clear the draft so the back button cannot lead to a second submission
      // of the same hire, keeping the pickup for convenience.
      reset({ keepPickup: true });

      navigate(`/bookings/${data.booking.id}`, {
        replace: true,
        state: { justCreated: true, wasDeduplicated, payment: data.payment || null },
      });
    } catch (caught) {
      const normalised = toApiError(caught);
      setSubmitError(normalised);

      // Somebody else took the car between the quote and the submit. Re-quote
      // so the screen shows the real state rather than the stale "available".
      if (normalised.code === 'VEHICLE_ALREADY_BOOKED') doRefreshQuote({ silent: true });
    } finally {
      setSubmitting(false);
    }
  }

  if (!isReadyToSearch || !vehicle) {
    return (
      <>
        <BookingSteps current={2} />
        <Card>
          <EmptyState
            title="Booking details are incomplete"
            description="Choose your booking dates, pickup and drop locations, and a vehicle before confirming."
            action={<Button to="/">Complete booking</Button>}
          />
        </Card>
      </>
    );
  }

  if (!quote) {
    return (
      <>
        <BookingSteps current={2} />
        <Card>
          {quoteLoadError ? (
            <>
              <ErrorState
                title="Could not price this booking"
                message={quoteLoadError.message}
                onRetry={() => doRefreshQuote({ silent: true })}
              />
              <div className="flex justify-center pb-6">
                <Button variant="secondary" to="/vehicles">
                  Back to vehicles
                </Button>
              </div>
            </>
          ) : (
            <SectionSpinner label="Preparing your booking" />
          )}
        </Card>
      </>
    );
  }

  const canSubmit = quote.isAvailable && !submitting;

  return (
    <>
      <BookingSteps current={2} />

      {!quote.isAvailable ? (
        <Alert
          tone="error"
          className="mb-4"
          title="This vehicle is no longer free"
          action={
            <Button variant="secondary" size="sm" to="/vehicles">
              Choose another vehicle
            </Button>
          }
        >
          {quote.conflictingDays?.length
            ? `It is now booked on ${quote.conflictingDays.join(', ')}.`
            : 'Somebody else booked it for these dates.'}
        </Alert>
      ) : isQuoteStale ? (
        <Alert
          tone="warning"
          className="mb-4"
          action={
            <Button
              variant="secondary"
              size="sm"
              loading={refreshing}
              loadingLabel="Checking"
              onClick={() => doRefreshQuote()}
            >
              Check again
            </Button>
          }
        >
          This was checked a few minutes ago. Check again to confirm the vehicle
          is still free at this price.
        </Alert>
      ) : null}

      {notice ? (
        <Alert tone={notice.tone} className="mb-4" onDismiss={() => setNotice(null)}>
          {notice.message}
        </Alert>
      ) : null}

      {submitError ? (
        <Alert tone="error" className="mb-4" title="Your booking was not created">
          {submitError.message}
          {submitError.details?.conflictingDays?.length ? (
            <p className="mt-1">
              Those days are already taken: {submitError.details.conflictingDays.join(', ')}.
            </p>
          ) : null}
          <FieldErrorList fields={submitError.fields} className="mt-1" />
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {/* The vehicle being booked */}
          <Card padded={false}>
            <div className="flex gap-4 p-4">
              <VehicleImage
                src={vehicle.primaryImageUrl || vehicle.images?.[0]?.url || null}
                className="h-20 w-28 shrink-0 rounded-lg"
                iconClassName="h-8 w-8"
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold text-ink dark:text-white">{vehicle.name}</h2>
                <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                  {[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(' ')}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {vehicleCategoryLabel(vehicle.category)}
                  {vehicle.seatingCapacity ? ` · ${vehicle.seatingCapacity} seats` : ''}
                </p>
              </div>
              <Button variant="ghost" size="sm" to="/vehicles" className="shrink-0 self-start">
                Change
              </Button>
            </div>
          </Card>

          {/* Booking information */}
          <Card>
            <CardHeader
              title="Booking information"
              icon={<CalendarIcon />}
              action={
                <Button variant="ghost" size="sm" to="/">
                  Change
                </Button>
              }
            />
            <InfoList className="mt-3">
              <InfoRow label="Booking date" value={formatDateTime(hire.startAt)} emphasised />
              <InfoRow label="Return date" value={formatDateTime(hire.endAt)} />
              <InfoRow label="Duration" value={formatDays(hire.days)} />
            </InfoList>
          </Card>

          {/* Payment method, directly below booking information as in the app */}
          <Card>
            <CardHeader title="Payment method" icon={<PaymentIcon />} />
            <div className="mt-4">
              <PaymentMethodSelector
                offered={quote.paymentMethods}
                selected={draft.paymentMethod}
                onSelect={setPaymentMethod}
                disabled={submitting}
              />
            </div>
          </Card>

          {/* Pickup and drop */}
          <Card>
            <CardHeader
              title="Pickup and drop"
              icon={<RouteIcon />}
              action={
                <Button variant="ghost" size="sm" to="/">
                  Change
                </Button>
              }
            />
            <div className="mt-4">
              <RouteSummary
                pickupAddress={draft.pickup.address}
                destinationAddress={draft.destination.address}
              />
            </div>
          </Card>

          {/* Your details */}
          <Card>
            <CardHeader title="Your details" icon={<PersonIcon />} />
            <InfoList className="mt-3">
              <InfoRow label="Name" value={customer?.fullName || '--'} />
              <InfoRow label="Mobile" value={formatPhone(customer?.phone)} />
              <InfoRow label="Email" value={customer?.email || 'Not added'} />
            </InfoList>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              We text your driver's details to this mobile number as soon as the
              operator allocates one. Change them in{' '}
              <Link
                to="/profile/edit"
                className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                your personal details
              </Link>{' '}
              if they are wrong.
            </p>
          </Card>

          {/* Note for the operator */}
          <Card>
            <CardHeader title="Note for the operator" icon={<NoteIcon />} />
            <div className="mt-4">
              <TextAreaField
                label="Anything useful to know"
                value={draft.specialInstructions}
                onChange={(event) => setSpecialInstructions(event.target.value)}
                maxLength={500}
                rows={3}
                placeholder="Collection time, a landmark, or anything else useful (optional)"
                description={`${draft.specialInstructions.length}/500 characters`}
                disabled={submitting}
              />
            </div>
          </Card>

          <BusinessContactCard />
        </div>

        {/* The total, and the one action. Sticky on a wide screen so it stays
            in view while the customer reads the rest. */}
        <div className="lg:col-span-2">
          <div className="lg:sticky lg:top-24">
            <Card>
              <CardHeader title="Total" icon={<ReceiptIcon />} />
              <div className="mt-3">
                <HireTotals hire={hire} />
              </div>

              <Button
                variant="cta"
                size="lg"
                fullWidth
                className="mt-5"
                loading={submitting}
                loadingLabel="Creating your booking"
                disabled={!canSubmit}
                onClick={handleConfirm}
              >
                Confirm booking
              </Button>

              {!quote.isAvailable ? (
                <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                  Choose another vehicle to continue.
                </p>
              ) : (
                <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                  {draft.paymentMethod === PAYMENT_METHOD.GPAY
                    ? config.usesGateway
                      ? 'You will be taken to the payment window next.'
                      : 'You will get the operator\u2019s UPI details next.'
                    : 'Pay the operator when your travel is complete.'}
                </p>
              )}

              <button
                type="button"
                onClick={() => doRefreshQuote()}
                disabled={refreshing}
                className="mt-3 w-full rounded-lg px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-60"
              >
                {refreshing ? 'Checking availability and price...' : 'Check availability and price again'}
              </button>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

/** Only the four fields `placeInput` accepts; anything else is stripped anyway. */
function toPlacePayload(place) {
  return {
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    ...(place.placeId ? { placeId: place.placeId } : {}),
  };
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 10h17M8 3.5V6m8-2.5V6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PaymentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 10h19" stroke="currentColor" strokeWidth="1.6" />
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

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M5 4h14v11l-4 4H5V4ZM15 19v-4h4M8 9h8M8 13h5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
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
