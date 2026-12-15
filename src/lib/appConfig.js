import { api, toApiError, unwrap } from './api';

/**
 * `GET /public/app-config`, fetched once and shared.
 *
 * The site reads the vocabularies and limits from here rather than hardcoding
 * them, for the same reason the app does: which payment methods may be chosen
 * depends on whether the operator has configured a UPI payee, and the hire
 * limits belong to the server. The tables in `constants.js` are the fallback
 * for before this answers, or if it fails - a config call that times out must
 * not stop somebody booking a car.
 */

let inFlight = null;
let cached = null;

export function getCachedAppConfig() {
  return cached;
}

export function fetchAppConfig() {
  if (cached) return Promise.resolve(cached);

  if (!inFlight) {
    inFlight = api
      .get('/public/app-config')
      .then((response) => {
        cached = unwrap(response);
        return cached;
      })
      .catch((error) => {
        // Swallowed deliberately: the caller falls back to the local tables.
        throw toApiError(error);
      })
      .finally(() => {
        inFlight = null;
      });
  }

  return inFlight;
}
