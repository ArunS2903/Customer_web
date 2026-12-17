import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import { titleCaseSpec, vehicleCategoryLabel } from '../lib/constants';
import { formatDateTime, formatDays, formatMoney } from '../lib/format';
import { vehiclePhotoUrls } from '../lib/media';
import { useAuth } from '../auth/AuthContext';
import { useBookingDraft } from '../booking/BookingDraftContext';
import { BookingAuthPromptModal } from '../components/booking/BookingAuthPromptModal';
import { BookingSteps } from '../components/booking/BookingSteps';
import { VehicleAvailability } from '../components/booking/VehicleAvailability';
import { VehicleImage } from '../components/booking/VehicleImage';
import { Alert, Badge, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, InfoList, InfoRow } from '../components/ui/Card';
import { SectionSpinner } from '../components/ui/Spinner';

/**
 * One vehicle, in full.
 *
 * Reached by its own URL rather than from an object passed in state, so the
 * page works from a shared link and after a reload - the same reason the app
 * routes to `/vehicles/:vehicleId` with a path parameter.
 *
 * "Book this vehicle" prices the hire with `POST /bookings/quote` exactly as
 * the list does; the two share the behaviour because they share the
 * consequence of getting it wrong.
 */
export function VehicleDetailsPage() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { draft, hasPeriod, isReadyToSearch, days, selectVehicle } = useBookingDraft();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activePhoto, setActivePhoto] = useState(0);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState(null);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  const load = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get(`/vehicles/${vehicleId}`, { signal: controller.signal })
      .then((response) => {
        setVehicle(unwrap(response)?.vehicle || null);
        setActivePhoto(0);
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setError(toApiError(caught));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [vehicleId]);

  useEffect(() => load(), [load]);

  function proceedToAuth(targetPath) {
    setAuthPromptOpen(false);
    if (vehicle && isReadyToSearch) {
      selectVehicle(vehicle, null);
    }
    navigate(targetPath, {
      state: {
        from: isReadyToSearch ? '/confirm' : '/',
        bookingVehicleName: vehicle?.name || null,
      },
    });
  }

  async function handleBook() {
    if (!hasPeriod) {
      navigate('/');
      return;
    }

    if (!isAuthenticated) {
      setAuthPromptOpen(true);
      return;
    }

    if (!isReadyToSearch) {
      navigate('/');
      return;
    }

    setQuoting(true);
    setQuoteError(null);

    try {
      const response = await api.post('/bookings/quote', {
        vehicleId: vehicle.id,
        startAt: new Date(draft.startAt).toISOString(),
        endAt: new Date(draft.endAt).toISOString(),
      });
      const quote = unwrap(response);

      if (!quote.isAvailable) {
        setQuoteError({
          message: quote.conflictingDays?.length
            ? `This vehicle is already booked on ${quote.conflictingDays.join(', ')}. Change your dates or choose another vehicle.`
            : 'This vehicle has just been booked for these dates. Choose another vehicle.',
        });
        return;
      }

      selectVehicle(quote.vehicle || vehicle, quote);
      navigate('/confirm');
    } catch (caught) {
      setQuoteError(toApiError(caught));
    } finally {
      setQuoting(false);
    }
  }

  if (loading) {
    return (
      <>
        <BookingSteps current={1} />
        <Card>
          <SectionSpinner label="Loading vehicle" />
        </Card>
      </>
    );
  }

  if (error || !vehicle) {
    return (
      <>
        <BookingSteps current={1} />
        <Card>
          <ErrorState
            title="Could not load this vehicle"
            message={error?.message || 'That vehicle is no longer listed.'}
            onRetry={load}
          />
          <div className="flex justify-center pb-6">
            <Button variant="secondary" to="/vehicles">
              Back to vehicles
            </Button>
          </div>
        </Card>
      </>
    );
  }

  const symbol = vehicle.currencySymbol || '₹';
  // Cover photo first, then the rest in the order the operator arranged them.
  const gallery = vehiclePhotoUrls(vehicle);
  const isUnderMaintenance = vehicle.availabilityStatus === 'under_maintenance';

  return (
    <>
      <BookingSteps current={1} />

      <div className="mb-4">
        <Button variant="ghost" size="sm" to="/vehicles">
          &larr; Back to vehicles
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card padded={false} className="overflow-hidden">
            <VehicleImage src={gallery[activePhoto] || null} className="h-56 w-full sm:h-80" iconClassName="h-16 w-16" />

            {gallery.length > 1 ? (
              <div className="no-scrollbar flex gap-2 overflow-x-auto p-3">
                {gallery.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActivePhoto(index)}
                    aria-label={`Photo ${index + 1} of ${gallery.length}`}
                    aria-current={index === activePhoto}
                    className={`shrink-0 overflow-hidden rounded-lg ring-2 transition ${
                      index === activePhoto ? 'ring-brand-600' : 'ring-transparent hover:ring-slate-300 dark:hover:ring-slate-600'
                    }`}
                  >
                    <VehicleImage src={url} className="h-16 w-24" iconClassName="h-6 w-6" />
                  </button>
                ))}
              </div>
            ) : null}
          </Card>

          {vehicle.description ? (
            <Card className="mt-4">
              <CardHeader title="About this vehicle" />
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-400">
                {vehicle.description}
              </p>
            </Card>
          ) : null}

          <VehicleAvailability vehicleId={vehicle.id} className="mt-4" />

          {vehicle.features?.length ? (
            <Card className="mt-4">
              <CardHeader title="Features" />
              <ul className="mt-3 flex flex-wrap gap-2">
                {vehicle.features.map((feature) => (
                  <li key={feature}>
                    <Badge tone="slate">{feature}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-2">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-ink dark:text-white">{vehicle.name}</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(' ')}
                </p>
              </div>
              <Badge tone="brand">{vehicleCategoryLabel(vehicle.category)}</Badge>
            </div>

            <InfoList className="mt-4">
              <InfoRow label="Daily rate" value={formatMoney(vehicle.pricePerDay, symbol)} emphasised />
              {vehicle.securityDeposit > 0 ? (
                <InfoRow
                  label="Security deposit"
                  value={formatMoney(vehicle.securityDeposit, symbol)}
                  hint="Refundable"
                />
              ) : null}
              {vehicle.seatingCapacity ? (
                <InfoRow label="Seats" value={vehicle.seatingCapacity} />
              ) : null}
              {vehicle.fuelType ? <InfoRow label="Fuel" value={titleCaseSpec(vehicle.fuelType)} /> : null}
              {vehicle.transmission ? (
                <InfoRow label="Transmission" value={titleCaseSpec(vehicle.transmission)} />
              ) : null}
            </InfoList>

            {hasPeriod ? (
              <div className="mt-4 rounded-lg bg-brand-50 dark:bg-brand-900/40 p-3.5 ring-1 ring-inset ring-brand-200 dark:ring-brand-900">
                <p className="text-xs font-medium uppercase tracking-wide text-brand-700 dark:text-brand-300">
                  Your dates
                </p>
                <p className="mt-1 text-sm font-semibold text-ink dark:text-white dark:text-slate-100">
                  {formatDateTime(draft.startAt)} &rarr; {formatDateTime(draft.endAt)}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {formatDays(days)} &middot; about{' '}
                  {formatMoney(vehicle.pricePerDay * days, symbol)} before the deposit
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  The operator confirms the exact total on the next screen.
                </p>
              </div>
            ) : (
              <Alert tone="info" className="mt-4">
                Choose your dates to see what this vehicle costs and whether it
                is free.
              </Alert>
            )}

            {quoteError ? (
              <Alert tone="error" className="mt-4">
                {quoteError.message}
              </Alert>
            ) : null}

            {isUnderMaintenance ? (
              <Alert tone="warning" className="mt-4">
                This vehicle is under maintenance and cannot be booked.
              </Alert>
            ) : null}

            <Button
              variant="cta"
              size="lg"
              fullWidth
              className="mt-4"
              disabled={isUnderMaintenance}
              loading={quoting}
              loadingLabel="Checking availability"
              onClick={handleBook}
            >
              {hasPeriod ? 'Book Now' : 'Choose dates'}
            </Button>
          </Card>
        </div>
      </div>

      <BookingAuthPromptModal
        open={authPromptOpen}
        vehicle={vehicle}
        days={hasPeriod ? days : 0}
        onClose={() => setAuthPromptOpen(false)}
        onSignIn={() => proceedToAuth('/login')}
        onCreateAccount={() => proceedToAuth('/register')}
      />
    </>
  );
}
