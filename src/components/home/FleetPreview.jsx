import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, unwrap } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { vehicleCategoryLabel } from '../../lib/constants';
import { useBookingDraft } from '../../booking/BookingDraftContext';
import { Badge } from '../ui/Feedback';
import { SectionHeading } from './SectionHeading';
import { SkeletonCards } from '../ui/Spinner';
import { VehicleImage } from '../booking/VehicleImage';

/**
 * A glance at the fleet, from the app's "available vehicles" section.
 *
 * Shows whatever the customer's dates say when they have set some, and the
 * cheapest few of the whole fleet when they have not - which is the useful
 * answer to "what would this cost me", asked before anybody has typed a date.
 *
 * It renders nothing at all on failure or on an empty fleet. The booking card
 * above it is the page's job; this is a shop window, and a shop window that
 * says "could not load" is worse than a plain wall.
 */
const PREVIEW_COUNT = 6;

export function FleetPreview({ className = '' }) {
  const { draft, hasPeriod, days } = useBookingDraft();

  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    api
      .get('/vehicles', {
        params: {
          ...(hasPeriod
            ? {
                availableFrom: new Date(draft.startAt).toISOString(),
                availableTo: new Date(draft.endAt).toISOString(),
              }
            : { availableOnly: true }),
          page: 1,
          limit: PREVIEW_COUNT,
          sortBy: 'pricePerDay',
          sortDir: 'asc',
        },
        signal: controller.signal,
      })
      .then((response) => setItems(unwrap(response)?.items || []))
      .catch(() => {
        if (!controller.signal.aborted) setItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [hasPeriod, draft.startAt, draft.endAt]);

  if (loading) {
    return (
      <div className={className}>
        <SkeletonCards cards={3} />
      </div>
    );
  }

  if (!items?.length) return null;

  return (
    <section className={className} aria-labelledby="fleet-preview-heading">
      <SectionHeading
        id="fleet-preview-heading"
        title={hasPeriod ? 'Free for your dates' : 'In the fleet'}
        description={
          hasPeriod
            ? `What you can book for the ${days === 1 ? 'day' : `${days} days`} you asked for.`
            : 'A few of the vehicles this operator runs, cheapest first.'
        }
        actionTo="/vehicles"
        actionLabel="See all"
      />

      {/* A strip on a phone, a grid from `sm` up - a four-wide grid of cards on
          a 360px screen is unreadable, and a horizontal strip is what the app
          uses there. */}
      <ul className="no-scrollbar mt-6 flex gap-4 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3 xl:grid-cols-6">
        {items.map((vehicle) => (
          <li key={vehicle.id} className="w-56 shrink-0 sm:w-auto">
            <Link
              to={`/vehicles/${vehicle.id}`}
              className="block h-full overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-brand-200 dark:bg-night-surface dark:ring-night-border dark:hover:ring-brand-800"
            >
              <VehicleImage src={vehicle.primaryImageUrl} className="h-32 w-full" />
              <div className="p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate text-sm font-bold text-ink dark:text-slate-100">
                    {vehicle.name}
                  </p>
                  <Badge tone="brand">{vehicleCategoryLabel(vehicle.category)}</Badge>
                </div>
                <p className="mt-1.5 text-base font-extrabold text-ink dark:text-white">
                  {formatMoney(vehicle.pricePerDay, vehicle.currencySymbol || '₹')}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {' '}
                    per day
                  </span>
                </p>
                {vehicle.seatingCapacity ? (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {vehicle.seatingCapacity} seats
                  </p>
                ) : null}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
