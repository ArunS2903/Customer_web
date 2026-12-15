import { API_BASE_URL } from './api';

/**
 * Resolving an image or file reference the backend gave us.
 *
 * This is the web counterpart of the app's `AppConfig.resolveMediaUrl`, and it
 * exists for the same two reasons:
 *
 *  1. Uploads are stored as **root-relative paths** (`/uploads/vehicles/x.jpg`).
 *     A relative path resolves against the *site* origin, which on this site is
 *     port 5175 and not where the files are - so every one of them has to be
 *     rebased onto the API origin.
 *
 *  2. Some records were written with an absolute URL that names a **loopback
 *     host** (`localhost`, `127.0.0.1`, `0.0.0.0`, or the Android emulator's
 *     `10.0.2.2`). Those are only meaningful on the machine that wrote them, so
 *     the path is kept and the host is replaced with the API origin we are
 *     actually talking to.
 *
 * Anything else absolute is returned untouched: an S3 or CDN URL is already
 * correct and rewriting its host would break it.
 */

/** `http://host:5000/api/v1` -> `http://host:5000`. */
export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL, window.location.origin).origin;
  } catch {
    return window.location.origin;
  }
})();

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2', '::1']);

export function resolveMediaUrl(reference) {
  const value = typeof reference === 'string' ? reference.trim() : '';
  if (!value) return null;

  if (value.startsWith('data:') || value.startsWith('blob:')) return value;

  if (value.startsWith('http://') || value.startsWith('https://')) {
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return value;
    }

    if (!LOOPBACK_HOSTS.has(parsed.hostname)) return value;

    return `${API_ORIGIN}${parsed.pathname}${parsed.search}`;
  }

  return value.startsWith('/') ? `${API_ORIGIN}${value}` : `${API_ORIGIN}/${value}`;
}

/**
 * The first usable photo of a vehicle, cover first.
 *
 * `GET /vehicles` returns `primaryImageUrl` plus an `images[]` array whose
 * entries carry `isPrimary`; a booking's vehicle snapshot carries a single
 * `imageUrl` and sometimes a `photos[]`. Callers should not have to know which
 * shape they were handed.
 */
export function vehiclePhotoUrls(vehicle) {
  if (!vehicle) return [];

  const urls = [];
  const push = (candidate) => {
    const resolved = resolveMediaUrl(candidate);
    if (resolved && !urls.includes(resolved)) urls.push(resolved);
  };

  push(vehicle.primaryImageUrl);
  push(vehicle.imageUrl);

  const images = Array.isArray(vehicle.images)
    ? vehicle.images
    : Array.isArray(vehicle.photos)
      ? vehicle.photos
      : [];

  // Cover first, then the rest in the order the operator arranged them.
  images
    .slice()
    .sort((a, b) => Number(Boolean(b?.isPrimary)) - Number(Boolean(a?.isPrimary)))
    .forEach((image) => push(typeof image === 'string' ? image : image?.url));

  return urls;
}
