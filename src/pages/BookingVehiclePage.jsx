import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import { titleCaseSpec, vehicleCategoryLabel } from '../lib/constants';
import { formatDateTime, formatDays, formatMoney } from '../lib/format';
import { vehiclePhotoUrls } from '../lib/media';
import { VehicleImage } from '../components/booking/VehicleImage';
import { Alert, Badge, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, InfoList, InfoRow, PageHeader } from '../components/ui/Card';
import { SectionSpinner } from '../components/ui/Spinner';

/**
 * The vehicle on a booking, as it was when the booking was made.
 *
 * This reads the booking's own **snapshot**, not `GET /vehicles/:id`, and that
 * distinction is the whole reason the page exists. The catalogue entry can have
 * moved on - a new registration number, a repaint, a different daily rate, or
 * the vehicle retired altogether - while the booking is a record of what was
 * actually hired and at what price. Showing today's catalogue entry against a
 * booking from last month would quietly contradict the fare beside it.
 *
 * `vehicle.imageUrls` is the gallery as it was then. The backend fills it from
 * the live vehicle for bookings written before galleries were snapshotted, so
 * an old booking does not show one photo where a new one shows five.
 */
export function BookingVehiclePage() {
  const { bookingId } = useParams();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activePhoto, setActivePhoto] = useState(0);

  const load = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .get(`/bookings/${bookingId}`, { signal: controller.signal })
      .then((response) => {
        setDetail(unwrap(response));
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
  }, [bookingId]);

  useEffect(() => load(), [load]);

  if (loading) {
    return (
      <Card>
        <SectionSpinner label="Loading the vehicle" />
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

  const { booking } = detail;
  const vehicle = booking.vehicle;
  const hire = booking.hire;
  const symbol = hire?.currencySymbol || '₹';

  if (!vehicle) {
    return (
      <>
        <PageHeader
          title="Vehicle"
          action={
            <Button variant="ghost" size="sm" to={`/bookings/${booking.id}`}>
              Back to booking
            </Button>
          }
        />
        <Card>
          <Alert tone="info">
            This booking has no vehicle recorded against it yet. The operator
            allocates one when they confirm it.
          </Alert>
        </Card>
      </>
    );
  }

  const gallery = vehiclePhotoUrls({
    primaryImageUrl: vehicle.imageUrl,
    images: vehicle.imageUrls || [],
  });

  const specs = [
    vehicle.seatingCapacity ? ['Seats', String(vehicle.seatingCapacity)] : null,
    vehicle.fuelType ? ['Fuel', titleCaseSpec(vehicle.fuelType)] : null,
    vehicle.transmission ? ['Transmission', titleCaseSpec(vehicle.transmission)] : null,
    vehicle.year ? ['Year', String(vehicle.year)] : null,
    vehicle.registrationNumber ? ['Registration', vehicle.registrationNumber] : null,
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title={vehicle.name}
        description={`The vehicle on booking ${booking.bookingCode}, as it was when you booked it.`}
        action={
          <Button variant="ghost" size="sm" to={`/bookings/${booking.id}`}>
            Back to booking
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Card padded={false} className="overflow-hidden">
            <VehicleImage
              src={gallery[activePhoto] || null}
              className="h-56 w-full sm:h-80"
              iconClassName="h-16 w-16"
            />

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
                      index === activePhoto
                        ? 'ring-brand-600'
                        : 'ring-transparent hover:ring-slate-300'
                    }`}
                  >
                    <VehicleImage src={url} className="h-16 w-24" iconClassName="h-6 w-6" />
                  </button>
                ))}
              </div>
            ) : null}
          </Card>

          <Card className="mt-4">
            <CardHeader title="Specifications" />
            <InfoList className="mt-3">
              {specs.map(([label, value]) => (
                <InfoRow key={label} label={label} value={value} />
              ))}
            </InfoList>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-ink dark:text-white">{vehicle.name}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {[vehicle.brand, vehicle.model].filter(Boolean).join(' ')}
                </p>
              </div>
              <Badge tone="brand">{vehicleCategoryLabel(vehicle.category)}</Badge>
            </div>

            {hire ? (
              <InfoList className="mt-4">
                <InfoRow label="Daily rate" value={formatMoney(hire.dailyRate, symbol)} />
                <InfoRow
                  label={`Hire charge (${formatDays(hire.days)})`}
                  value={formatMoney(hire.hireCharge, symbol)}
                />
                {hire.securityDeposit > 0 ? (
                  <InfoRow
                    label="Security deposit"
                    value={formatMoney(hire.securityDeposit, symbol)}
                    hint="Refundable"
                  />
                ) : null}
                <InfoRow label="Amount due" value={formatMoney(hire.amountDue, symbol)} emphasised />
              </InfoList>
            ) : null}

            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              These are the figures agreed when the booking was made. The
              operator's current rate for this vehicle may differ.
            </p>
          </Card>

          {hire ? (
            <Card>
              <CardHeader title="Your hire" />
              <InfoList className="mt-3">
                <InfoRow label="From" value={formatDateTime(hire.startAt)} />
                <InfoRow label="Until" value={formatDateTime(hire.endAt)} />
                <InfoRow label="Duration" value={formatDays(hire.days)} />
              </InfoList>
            </Card>
          ) : null}

          <Button variant="secondary" fullWidth to="/vehicles">
            See what else is available
          </Button>
        </div>
      </div>
    </>
  );
}
