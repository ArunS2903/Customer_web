/**
 * The places this browser has booked from and to recently.
 *
 * Mirrors `home.recent_destinations` in the app's `PrefsStore`: it is a local
 * convenience, not data the API owns, so it lives in `localStorage` and is
 * never sent anywhere. A place is only ever stored once it already has
 * coordinates, so a recent entry is immediately usable for a booking.
 */

const KEY = 'travels.customer.recentPlaces';
const MAX_ENTRIES = 6;

/** ~30 m, the same tolerance the app uses to call two places the same spot. */
function isSameSpot(a, b) {
  return (
    Math.abs(a.latitude - b.latitude) < 0.0003 && Math.abs(a.longitude - b.longitude) < 0.0003
  );
}

export function readRecentPlaces() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (place) =>
          place &&
          typeof place.address === 'string' &&
          Number.isFinite(place.latitude) &&
          Number.isFinite(place.longitude)
      )
      .slice(0, MAX_ENTRIES);
  } catch {
    // Corrupt or unavailable storage is the same as having no history.
    return [];
  }
}

export function rememberPlace(place) {
  if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return;

  const entry = {
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    ...(place.placeId ? { placeId: place.placeId } : {}),
    ...(place.label ? { label: place.label } : {}),
  };

  try {
    const existing = readRecentPlaces().filter((item) => !isSameSpot(item, entry));
    window.localStorage.setItem(KEY, JSON.stringify([entry, ...existing].slice(0, MAX_ENTRIES)));
  } catch {
    // Non-fatal: the booking does not depend on this.
  }
}

export function clearRecentPlaces() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}
