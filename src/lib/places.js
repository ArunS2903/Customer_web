/**
 * Resolving a pickup or drop-off into an address plus coordinates.
 *
 * The backend will not accept an address without coordinates - `placeInput`
 * requires a numeric latitude and longitude - because "where is the car going"
 * is an operational question and a silently failed geocode would send a driver
 * to the wrong place. So every source here produces both or produces nothing.
 *
 * The location pickers combine these sources:
 *
 *   1. The browser's own location. No key, no quota, works offline-ish.
 *   2. The customer's saved addresses, from `GET /customers/me/addresses`.
 *      These already carry coordinates, set when they were saved.
 *   3. Recent places from this browser (see `recentPlaces.js`).
 *   4. Address search, which uses OpenStreetMap by default or Google Places
 *      when a Maps JavaScript API key is configured.
 *   5. Map selection, which reverse-geocodes a pin through OpenStreetMap.
 *
 * Google Places needs `VITE_GOOGLE_MAPS_API_KEY`; without it, address search
 * uses the public Nominatim service instead.
 *
 * The HTTP Places endpoints are not usable from a browser - they send no CORS
 * headers - so this loads the Maps JavaScript API instead, which is the
 * supported browser path and is also what keeps the key restrictable by
 * HTTP referrer.
 */

import {
  classifyRegion,
  mergeAndRankSuggestions,
  normalizeQuery,
  searchLocalLocations,
} from './indianLocations';
import { isWithinRamanathapuramDistrict } from './serviceArea';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// Bounding boxes used to bias (NOT restrict) Nominatim results toward the right area.
// Format: west,north,east,south
const RAMANATHAPURAM_VIEWBOX = '78.2149108,9.947231,79.4611126,9.0874559';
const TAMIL_NADU_VIEWBOX = '76.23,13.56,80.35,8.07';
const RAMANATHAPURAM_CENTER = { lat: 9.3652354, lng: 78.8343193 };
const TAMIL_NADU_CENTER = { lat: 11.1271, lng: 78.6569 };

// Simple in-memory cache so re-typing / backspacing stays instant and respects Nominatim fair use.
const remoteCache = new Map();
const MAX_CACHE_ENTRIES = 60;

function readCache(key) {
  return remoteCache.get(key) || null;
}

function writeCache(key, value) {
  if (remoteCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = remoteCache.keys().next().value;
    remoteCache.delete(oldestKey);
  }
  remoteCache.set(key, value);
}

/**
 * Two providers, and which one is in use is decided by one thing: whether a
 * Google key has been set.
 *
 *   `google` - Places Autocomplete, which needs a configured public API key.
 *   `osm`    - OpenStreetMap's Nominatim, the no-key default.
 *
 * **Nominatim is a fair-use community service, not a production geocoder.** It
 * asks for at most one request a second per application and may rate-limit or
 * block a busy site. The field debounces and aborts in flight to stay inside
 * that, but a deployment taking real booking traffic should set the Google key
 * - at which point every call here switches over with no further change.
 *
 * Attribution is a licence condition for OpenStreetMap data, which is why
 * `SEARCH_ATTRIBUTION` is rendered under the suggestions rather than left to
 * whoever writes the next field.
 */
export const searchProvider = MAPS_API_KEY ? 'google' : 'osm';

/** Search now works without configuration; this stays for callers that ask. */
export const isSearchConfigured = true;

export const SEARCH_ATTRIBUTION =
  searchProvider === 'osm' ? 'Address results \u00a9 OpenStreetMap contributors' : '';

/** Named so the picker can tell the customer which value is missing. */
export const SEARCH_UNAVAILABLE_REASON =
  'Address search is unavailable right now. Try again, or pick a saved place.';

/**
 * Nominatim ranks far better when it knows which country to look in, and this
 * operator runs from one. Override with `VITE_PLACES_COUNTRY` (ISO 3166-1
 * alpha-2, comma separated) or set it empty to search worldwide.
 */
const PLACES_COUNTRY =
  import.meta.env.VITE_PLACES_COUNTRY === undefined
    ? 'in'
    : String(import.meta.env.VITE_PLACES_COUNTRY || '').trim();

// --- OpenStreetMap ----------------------------------------------------------

/**
 * Nominatim returns coordinates with the search hit, so there is nothing left
 * to resolve afterwards - the place is carried on the suggestion itself and
 * `resolveSuggestion` just hands it back.
 */
async function searchAddressesOsm(query, { signal, mode = 'destination' } = {}) {
  const cacheKey = `osm:${mode}:${normalizeQuery(query)}`;
  const cached = readCache(cacheKey);
  if (cached) return cached;

  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    limit: '15',
    q: query,
    viewbox: mode === 'pickup' ? RAMANATHAPURAM_VIEWBOX : TAMIL_NADU_VIEWBOX,
    bounded: '0',
  });
  if (PLACES_COUNTRY) params.set('countrycodes', PLACES_COUNTRY);

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Address search is unavailable right now.');

  const results = await response.json();
  if (!Array.isArray(results)) return [];

  const mapped = results
    .map((result) => {
      // `display_name` is "Name, Street, Town, District, State, PIN, Country".
      // The first part names the place and the rest places it, which is the same
      // split Google gives us as main_text / secondary_text.
      const parts = String(result.display_name || '').split(',').map((part) => part.trim());
      const latitude = Number(result.lat);
      const longitude = Number(result.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

      const title = result.name || parts[0] || result.display_name;
      const subtitle = parts.slice(1).join(', ');
      const region = classifyRegion(
        {
          latitude,
          longitude,
          text: result.display_name,
          addressDetails: result.address,
        },
        isWithinRamanathapuramDistrict
      );

      // Estimate prominence from Nominatim place_rank / type so cities outrank tiny hamlets.
      const placeRank = Number(result.place_rank);
      const priority = Number.isFinite(placeRank)
        ? placeRank <= 12
          ? 1
          : placeRank <= 16
            ? 2
            : 3
        : 3;

      return {
        placeId: `osm:${result.osm_type || 'n'}:${result.osm_id}`,
        title,
        subtitle,
        description: result.display_name,
        region,
        priority,
        aliases: [],
        // Carried through so `resolveSuggestion` needs no second request.
        place: { address: result.display_name, latitude, longitude },
      };
    })
    .filter(Boolean);

  writeCache(cacheKey, mapped);
  return mapped;
}

// --- The browser's location -------------------------------------------------

/**
 * The current position, as an unnamed place.
 *
 * Deliberately returns no address: resolving coordinates to a street name
 * needs a geocoder, which needs the same key search does. The picker asks the
 * customer to describe the spot instead, which is more useful than a wrong
 * street - a pickup point is often "the side gate", not an address.
 */
export function getCurrentCoordinates({ timeoutMs = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser cannot share your location.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMetres: position.coords.accuracy,
        }),
      (error) => reject(new Error(geolocationMessage(error))),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
    );
  });
}

function geolocationMessage(error) {
  switch (error?.code) {
    case 1:
      return 'Location permission was denied. Allow it in your browser, or choose an address instead.';
    case 2:
      return 'Your location is unavailable right now. Choose an address instead.';
    case 3:
      return 'Finding your location took too long. Try again, or choose an address instead.';
    default:
      return 'Could not get your location. Choose an address instead.';
  }
}

// --- Google Places, when a key is configured --------------------------------

let mapsLoader = null;

/**
 * Loads the Maps JavaScript API once, with the Places library.
 *
 * Injected rather than bundled because it must not be fetched at all when no
 * key is set: a script tag with an empty key renders a console full of
 * authentication failures and bills nothing useful.
 */
export function loadMapsApi() {
  if (!isSearchConfigured) return Promise.reject(new Error(SEARCH_UNAVAILABLE_REASON));
  if (window.google?.maps?.places) return Promise.resolve(window.google.maps);

  if (!mapsLoader) {
    mapsLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const params = new URLSearchParams({
        key: MAPS_API_KEY,
        // `geometry` carries the polyline codec the booking route map decodes
        // `routePolyline` with, so it is loaded alongside `places` rather than
        // in a second script tag.
        libraries: 'places,geometry',
        // Pinned so a future breaking change to the default channel cannot
        // break address search without a deploy here.
        v: 'quarterly',
        loading: 'async',
      });

      script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
      script.async = true;
      script.onload = () =>
        window.google?.maps?.places
          ? resolve(window.google.maps)
          : reject(new Error('Address search could not start. Try again.'));
      script.onerror = () => {
        // Let a later attempt retry rather than caching the failure forever.
        mapsLoader = null;
        reject(new Error('Address search could not be reached. Check your connection.'));
      };

      document.head.appendChild(script);
    });
  }

  return mapsLoader;
}

/**
 * One autocomplete session groups the keystrokes and the final details call
 * into a single billable request, as the app's `PlacesService` does. Without
 * it, Google bills per keystroke.
 */
let sessionToken = null;

export function newSearchSession() {
  sessionToken = null;
}

/**
 * Instant synchronous prefix search against the curated catalog.
 * Works from the very first typed character with zero network latency.
 */
export function searchInstantLocations(query, { mode = 'destination', limit = 25 } = {}) {
  return searchLocalLocations(query, { mode, limit });
}

/**
 * Address suggestions for a partial query (local catalog + remote provider).
 *
 *   - From (`mode: 'pickup'`): prioritizes Ramanathapuram District locations first,
 *     then Tamil Nadu, then India.
 *   - To (`mode: 'destination'`): prioritizes all of Tamil Nadu first, then India,
 *     with NO restriction to Ramanathapuram District.
 */
export async function searchAddresses(query, { signal, mode = 'destination', limit = 25 } = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) return [];

  const localResults = searchLocalLocations(trimmed, { mode, limit });

  // Avoid hammering Nominatim/Google for single-character inputs; local catalog covers them instantly.
  if (trimmed.length < 2) return localResults;

  let remoteResults = [];

  if (searchProvider === 'osm') {
    remoteResults = await searchAddressesOsm(trimmed, { signal, mode });
  } else {
    const maps = await loadMapsApi();
    if (signal?.aborted) return localResults;

    if (!sessionToken) sessionToken = new maps.places.AutocompleteSessionToken();
    const service = new maps.places.AutocompleteService();

    const request = {
      input: trimmed,
      sessionToken,
      componentRestrictions: { country: PLACES_COUNTRY || 'in' },
      locationBias:
        mode === 'pickup'
          ? { center: RAMANATHAPURAM_CENTER, radius: 55000 }
          : { center: TAMIL_NADU_CENTER, radius: 300000 },
    };

    const predictions = await new Promise((resolve, reject) => {
      service.getPlacePredictions(request, (results, status) => {
        const { OK, ZERO_RESULTS } = maps.places.PlacesServiceStatus;
        if (status === OK) resolve(results || []);
        else if (status === ZERO_RESULTS) resolve([]);
        else reject(new Error('Address search is unavailable right now.'));
      });
    });

    remoteResults = predictions.map((prediction) => {
      const title = prediction.structured_formatting?.main_text || prediction.description;
      const subtitle = prediction.structured_formatting?.secondary_text || '';
      return {
        placeId: prediction.place_id,
        title,
        subtitle,
        description: prediction.description,
        region: classifyRegion({ text: prediction.description }, isWithinRamanathapuramDistrict),
        priority: 2,
        aliases: [],
      };
    });
  }

  return mergeAndRankSuggestions(trimmed, localResults, remoteResults, { mode, limit });
}

/**
 * Turns a suggestion into a place with coordinates.
 *
 * Separate from the search because this is the call that costs: the
 * autocomplete keystrokes are free within a session and only the chosen
 * suggestion is resolved.
 */
export async function resolveSuggestion(suggestion) {
  // The OpenStreetMap path already has the coordinates; nothing to look up.
  if (suggestion?.place) return { ...suggestion.place, placeId: suggestion.placeId };

  const maps = await loadMapsApi();

  // PlacesService needs a node to attribute results to; it is never rendered.
  const service = new maps.places.PlacesService(document.createElement('div'));

  const detail = await new Promise((resolve, reject) => {
    service.getDetails(
      {
        placeId: suggestion.placeId,
        fields: ['formatted_address', 'name', 'geometry'],
        sessionToken,
      },
      (result, status) => {
        if (status === maps.places.PlacesServiceStatus.OK && result) resolve(result);
        else reject(new Error('Could not get that address. Choose another.'));
      }
    );
  });

  // The session ends with the details call; the next search starts a new one.
  sessionToken = null;

  const location = detail.geometry?.location;
  if (!location) throw new Error('That address has no location. Choose another.');

  return {
    address: detail.formatted_address || suggestion.description,
    latitude: location.lat(),
    longitude: location.lng(),
    placeId: suggestion.placeId,
  };
}

/** Reverse-geocodes a map pin, falling back to coordinates at the call site. */
export async function reverseGeocodeCoordinates(latitude, longitude, { signal } = {}) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '18',
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Address lookup is unavailable right now.');

  const result = await response.json();
  if (!result?.display_name) throw new Error('No address was found for this pin.');
  return result.display_name;
}

/** `11.0183, 76.9725` - shown so a customer can see the coordinates in use. */
export function formatCoordinates(place) {
  if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return '';
  return `${place.latitude.toFixed(5)}, ${place.longitude.toFixed(5)}`;
}
