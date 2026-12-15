import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, unwrap } from '../../lib/api';
import { VEHICLE_CATEGORIES } from '../../lib/constants';
import { formatMoney } from '../../lib/format';
import { vehiclePhotoUrls } from '../../lib/media';
import { ArrowRightIcon, BagIcon, SeatIcon } from '../icons';
import { VehicleImage } from '../booking/VehicleImage';
import { SectionHeading } from './SectionHeading';

/**
 * "Choose the right ride" - the bookable classes, from whichever source this
 * deployment actually has one.
 *
 * There are two, and the order matters:
 *
 *  1. `GET /vehicles/types`, the categories the operator has configured, with
 *     the seat and luggage counts they published. This is the right answer
 *     when it exists.
 *  2. If the operator has configured none - which is the case on a fresh
 *     install, where that endpoint returns an empty list - the fleet itself is
 *     grouped by its `category` field instead, and each tile carries the real
 *     count and the real cheapest daily rate. A tile is only drawn for a
 *     category that has vehicles in it.
 *
 * If neither yields anything the section renders nothing at all, rather than
 * showing four tiles of invented classes that lead to an empty fleet page.
 */

const CATEGORY_LABELS = Object.fromEntries(
  VEHICLE_CATEGORIES.filter((entry) => entry.value).map((entry) => [entry.value, entry.label])
);

/** The fallback tiles read better with a word about what the class is for. */
const CATEGORY_BLURBS = {
  car: 'Comfortable for city runs and small groups.',
  suv: 'Higher ride and more luggage for longer roads.',
  van: 'Room for a family and everything they packed.',
  bus: 'For a large group travelling together.',
  tempo: 'The group traveller, for a dozen or more.',
  bike: 'Quickest way through traffic, for one.',
};

export function RideCategories({ className = '' }) {
  const [types, setTypes] = useState(null);
  const [fleet, setFleet] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/vehicles/types', { signal: controller.signal })
      .then((response) => setTypes(unwrap(response)?.items || []))
      .catch(() => setTypes([]));

    return () => controller.abort();
  }, []);

  // Only ask for the fleet once the categories are known to be empty, so a
  // configured deployment never makes the second request at all.
  useEffect(() => {
    if (types === null || types.length > 0) return undefined;

    const controller = new AbortController();

    api
      .get('/vehicles', {
        params: { availableOnly: false, page: 1, limit: 50 },
        signal: controller.signal,
      })
      .then((response) => setFleet(unwrap(response)?.items || []))
      .catch(() => setFleet([]));

    return () => controller.abort();
  }, [types]);

  const tiles = useMemo(() => {
    if (types === null) return null;

    if (types.length > 0) {
      return types
        .slice()
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .slice(0, 4)
        .map((type) => ({
          key: type.id,
          title: type.name,
          imageUrl: type.imageUrl,
          to: `/vehicles?type=${encodeURIComponent(type.id)}`,
          seats: type.passengerCapacity,
          bags: type.luggageCapacity,
          note: type.description,
        }));
    }

    if (!fleet || fleet.length === 0) return [];

    const groups = new Map();
    for (const vehicle of fleet) {
      const key = vehicle.category;
      if (!key) continue;

      const group = groups.get(key) || { key, vehicles: [] };
      group.vehicles.push(vehicle);
      groups.set(key, group);
    }

    return Array.from(groups.values())
      .sort((a, b) => b.vehicles.length - a.vehicles.length)
      .slice(0, 4)
      .map(({ key, vehicles }) => {
        const rates = vehicles.map((v) => v.pricePerDay).filter((rate) => Number.isFinite(rate));
        const seats = Math.max(...vehicles.map((v) => v.seatingCapacity || 0));
        const symbol = vehicles[0]?.currencySymbol || '₹';

        return {
          key,
          title: CATEGORY_LABELS[key] || key,
          imageUrl: vehiclePhotoUrls(vehicles[0])[0] || null,
          to: `/vehicles?category=${encodeURIComponent(key)}`,
          seats: seats > 0 ? seats : null,
          bags: null,
          note: CATEGORY_BLURBS[key] || null,
          count: vehicles.length,
          fromRate: rates.length > 0 ? formatMoney(Math.min(...rates), symbol) : null,
        };
      });
  }, [types, fleet]);

  // Nothing to say and nothing to apologise for: this is a browsing aid above
  // a fleet page that works without it.
  if (!tiles || tiles.length === 0) return null;

  return (
    <section className={className} aria-labelledby="ride-categories-heading">
      <SectionHeading
        id="ride-categories-heading"
        title="Choose the right ride"
        actionTo="/vehicles"
        actionLabel="View all cars"
      />

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.key}>
            <Link
              to={tile.to}
              className="group flex h-full items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-brand-200 dark:bg-night-surface dark:ring-night-border dark:hover:ring-brand-800"
            >
              <VehicleImage
                src={tile.imageUrl}
                className="h-[72px] w-[104px] shrink-0 rounded-xl bg-brand-50 dark:bg-brand-900/30"
                iconClassName="h-8 w-8"
              />

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-bold text-ink dark:text-white">
                  {tile.title}
                </h3>

                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tile.seats ? (
                    <span className="inline-flex items-center gap-1.5">
                      <SeatIcon className="h-4 w-4 text-slate-400" />
                      {tile.seats} Seats
                    </span>
                  ) : null}
                  {tile.bags ? (
                    <span className="inline-flex items-center gap-1.5">
                      <BagIcon className="h-4 w-4 text-slate-400" />
                      {tile.bags} Bags
                    </span>
                  ) : null}
                  {tile.count ? (
                    <span>
                      {tile.count} available
                      {tile.fromRate ? ` - from ${tile.fromRate}/day` : ''}
                    </span>
                  ) : null}
                </p>

                <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 transition group-hover:gap-2.5 dark:text-brand-300">
                  View cars
                  <ArrowRightIcon className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
