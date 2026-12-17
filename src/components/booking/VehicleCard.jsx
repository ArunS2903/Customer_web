import { Link } from 'react-router-dom';
import { formatDays, formatMoney } from '../../lib/format';
import { titleCaseSpec, vehicleCategoryLabel } from '../../lib/constants';
import { Badge } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { VehicleImage } from './VehicleImage';

/**
 * One vehicle in the list.
 *
 * Shows the daily rate as the operator set it, and - once a period is known -
 * what that comes to over the hire, labelled "for N days" exactly as the app's
 * `VehicleCard` does. Both figures come from the backend: `pricePerDay` is the
 * vehicle's own rate and the total is only ever a presentation of it before a
 * real quote is fetched on the confirmation screen.
 *
 * `hasPeriod` is false while the whole fleet is being browsed. The card then
 * still shows the status badge (which is the vehicle's own flag rather than an
 * answer about any dates) and offers "Choose dates" instead of "Book", because
 * there is nothing to price yet.
 */
export function VehicleCard({ vehicle, days, onBook, booking = false, hasPeriod = true }) {
  const symbol = vehicle.currencySymbol || '₹';
  const cover = vehicle.primaryImageUrl || vehicle.images?.[0]?.url || null;

  const isUnderMaintenance = vehicle.availabilityStatus === 'under_maintenance';
  // `isAvailableForPeriod` is the server's answer for the dates that were
  // asked about, and is the only one that means anything once dates are set.
  const isFree = vehicle.isAvailableForPeriod ?? vehicle.isAvailable;

  const specs = [
    vehicle.seatingCapacity ? `${vehicle.seatingCapacity} seats` : null,
    titleCaseSpec(vehicle.fuelType),
    titleCaseSpec(vehicle.transmission),
  ].filter(Boolean);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-slate-200 transition hover:ring-brand-200 dark:bg-night-surface dark:ring-night-border dark:hover:ring-brand-700">
      <Link to={`/vehicles/${vehicle.id}`} className="block" aria-label={`${vehicle.name} details`}>
        <VehicleImage src={cover} className="h-40 w-full" />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-ink dark:text-white">{vehicle.name}</h3>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {[vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(' ')}
            </p>
          </div>
          <Badge tone="brand">{vehicleCategoryLabel(vehicle.category)}</Badge>
        </div>

        {specs.length ? (
          <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            {specs.map((spec) => (
              <li key={spec} className="flex items-center gap-1">
                <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
                {spec}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="mt-3">
          {isUnderMaintenance ? (
            <Badge tone="slate">Under maintenance</Badge>
          ) : !isFree ? (
            <Badge tone="amber">Already booked</Badge>
          ) : (
            <Badge tone="green">{hasPeriod ? 'Free for your dates' : 'Available'}</Badge>
          )}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-lg font-bold text-ink dark:text-white">
                {formatMoney(vehicle.pricePerDay, symbol)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">per day</p>
            </div>

            {days > 0 ? (
              <div className="text-right">
                <p className="text-sm font-semibold text-ink dark:text-white dark:text-slate-100">
                  {formatMoney(vehicle.pricePerDay * days, symbol)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">for {formatDays(days)}</p>
              </div>
            ) : null}
          </div>

          {vehicle.securityDeposit > 0 ? (
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Plus a refundable {formatMoney(vehicle.securityDeposit, symbol)} deposit.
            </p>
          ) : null}

          <div className="mt-3 flex gap-2">
            <Button
              variant="cta"
              size="sm"
              className="flex-1"
              disabled={isUnderMaintenance || (hasPeriod && !isFree)}
              loading={booking}
              loadingLabel="Pricing"
              onClick={() => onBook(vehicle)}
            >
              {isUnderMaintenance ? 'Unavailable' : hasPeriod ? 'Book Now' : 'Choose dates'}
            </Button>
            <Button variant="secondary" size="sm" to={`/vehicles/${vehicle.id}`}>
              View details
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
