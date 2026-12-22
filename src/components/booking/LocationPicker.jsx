import { useCallback, useEffect, useRef, useState } from 'react';
import { api, unwrap } from '../../lib/api';
import {
  SEARCH_UNAVAILABLE_REASON,
  formatCoordinates,
  getCurrentCoordinates,
  isSearchConfigured,
  newSearchSession,
  resolveSuggestion,
  searchAddresses,
  searchInstantLocations,
} from '../../lib/places';
import { readRecentPlaces } from '../../lib/recentPlaces';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';
import { TextField } from '../ui/Field';

/**
 * Choosing a pickup or drop-off.
 *
 * The backend needs an address *and* coordinates (`placeInput` requires both),
 * so every path through this dialog produces both or produces nothing. Four
 * sources, in the order they are offered:
 *
 *   1. **Address search** - needs a Maps key. When there is none the section
 *      is replaced by a plain statement of which value is missing, rather than
 *      a search box that silently never finds anything.
 *   2. **Use my current location** - the browser's own geolocation. It gives
 *      coordinates but no street name, so the customer is asked to describe
 *      the spot. That is usually better than a reverse-geocoded street
 *      anyway: a pickup point is often "the side gate", not an address.
 *   3. **Saved addresses** - from `GET /customers/me/addresses`, which already
 *      carry the coordinates set when they were saved.
 *   4. **Recent places** - from this browser's own history.
 *
 * Nothing here writes to the API. Saved addresses are managed in the mobile
 * app; this only reads them.
 */
export function LocationPicker({
  open,
  onClose,
  onSelect,
  title,
  description,
  /** Prefilled when re-opening the picker on a place already chosen. */
  initialAddress = '',
}) {
  const { isAuthenticated } = useAuth();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const [recent, setRecent] = useState([]);

  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [describedAddress, setDescribedAddress] = useState('');
  const [describeError, setDescribeError] = useState(null);

  // Reset everything on open, so a second visit does not show the first one's
  // results or errors.
  useEffect(() => {
    if (!open) return;

    setQuery('');
    setSuggestions([]);
    setSearchError(null);
    setResolvingId(null);
    setCoords(null);
    setLocating(false);
    setLocationError(null);
    setDescribedAddress(initialAddress || '');
    setDescribeError(null);
    setRecent(readRecentPlaces());
    newSearchSession();
  }, [open, initialAddress]);

  // The customer's saved addresses, once per open.
  useEffect(() => {
    if (!open || !isAuthenticated) return undefined;

    let cancelled = false;
    setLoadingSaved(true);

    api
      .get('/customers/me/addresses')
      .then((response) => {
        if (cancelled) return;
        // `items`, not `addresses` - that is the key this endpoint answers
        // with (see `listAddresses` in the backend's customer controller; the
        // POST on the same path replies with `savedAddresses` instead).
        const data = unwrap(response);
        setSavedAddresses(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => {
        // A failure here is not worth an error banner: the other three
        // sources still work, and the customer has not asked for this one.
        if (!cancelled) setSavedAddresses([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSaved(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, isAuthenticated]);

  // Debounced search. The timer is cleared on every keystroke, so a fast
  // typist costs one request rather than one per character.
  const abortRef = useRef(null);

  useEffect(() => {
    if (!open || !isSearchConfigured) return undefined;

    const trimmed = query.trim();
    if (!trimmed) {
      setSuggestions([]);
      setSearching(false);
      setSearchError(null);
      return undefined;
    }

    const instant = searchInstantLocations(trimmed, { mode: 'destination', limit: 25 });
    setSuggestions(instant);
    setSearchError(null);

    if (trimmed.length < 2) {
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    setSearching(true);

    const timer = setTimeout(() => {
      searchAddresses(trimmed, { signal: controller.signal, mode: 'destination', limit: 25 })
        .then((results) => {
          if (controller.signal.aborted) return;
          setSuggestions(results);
        })
        .catch((error) => {
          if (controller.signal.aborted) return;
          if (instant.length === 0) {
            setSuggestions([]);
            setSearchError(error.message || 'Address search is unavailable right now.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  const choose = useCallback(
    (place) => {
      onSelect(place);
      onClose();
    },
    [onSelect, onClose]
  );

  async function handleSuggestion(suggestion) {
    setResolvingId(suggestion.placeId);
    setSearchError(null);

    try {
      const place = await resolveSuggestion(suggestion);
      choose(place);
    } catch (error) {
      setSearchError(error.message || 'Could not get that address. Choose another.');
    } finally {
      setResolvingId(null);
    }
  }

  async function handleUseCurrentLocation() {
    setLocating(true);
    setLocationError(null);

    try {
      const position = await getCurrentCoordinates();
      setCoords(position);
    } catch (error) {
      setLocationError(error.message);
    } finally {
      setLocating(false);
    }
  }

  function handleConfirmDescribed() {
    const address = describedAddress.trim();

    // Mirrors the backend's `placeInput`: 3-500 characters.
    if (address.length < 3) {
      setDescribeError('Describe the spot in at least 3 characters.');
      return;
    }
    if (address.length > 500) {
      setDescribeError('Use 500 characters or fewer.');
      return;
    }

    choose({ address, latitude: coords.latitude, longitude: coords.longitude });
  }

  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <div className="space-y-6">
        {/* 1. Address search */}
        {isSearchConfigured ? (
          <section>
            <TextField
              label="Search for an address"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="City, town, street or landmark"
              autoComplete="off"
              description="Type any starting letter for instant suggestions across Tamil Nadu and India."
            />

            {searching ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Spinner className="h-4 w-4" label="Searching" />
                Searching...
              </p>
            ) : null}

            {searchError ? (
              <Alert tone="error" className="mt-3">
                {searchError}
              </Alert>
            ) : null}

            {suggestions.length ? (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-night-border">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.placeId}>
                    <button
                      type="button"
                      onClick={() => handleSuggestion(suggestion)}
                      disabled={Boolean(resolvingId)}
                      className="tap-target flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-60"
                    >
                      <PinIcon />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink dark:text-white">
                          {suggestion.title}
                        </span>
                        {suggestion.subtitle ? (
                          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {suggestion.subtitle}
                          </span>
                        ) : null}
                      </span>
                      {resolvingId === suggestion.placeId ? (
                        <Spinner className="h-4 w-4 text-brand-600 dark:text-brand-200" label="Loading address" />
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : (
          <Alert tone="info" title="Address search is not available">
            {SEARCH_UNAVAILABLE_REASON} You can still use your current location,
            a saved address, or a recent place below.
          </Alert>
        )}

        {/* 2. The browser's location */}
        <section>
          <h3 className="text-sm font-semibold text-ink dark:text-white">Use my current location</h3>

          {!coords ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                loading={locating}
                loadingLabel="Finding you"
                onClick={handleUseCurrentLocation}
              >
                <CrosshairIcon />
                Find my location
              </Button>

              {locationError ? (
                <Alert tone="warning" className="mt-3">
                  {locationError}
                </Alert>
              ) : null}
            </>
          ) : (
            <div className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3.5 ring-1 ring-slate-200 dark:ring-night-border">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Found you at{' '}
                <span className="font-medium text-ink dark:text-white">{formatCoordinates(coords)}</span>
                {Number.isFinite(coords.accuracyMetres)
                  ? ` (within about ${Math.round(coords.accuracyMetres)} m)`
                  : ''}
                .
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                We cannot look up the street name without an address-search key,
                so please describe the spot for the driver.
              </p>

              <TextField
                label="Describe this spot"
                className="mt-3"
                value={describedAddress}
                maxLength={500}
                onChange={(event) => {
                  setDescribedAddress(event.target.value);
                  setDescribeError(null);
                }}
                placeholder="e.g. Side gate, 12 Gandhipuram, Coimbatore"
                error={describeError}
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={handleConfirmDescribed}>
                  Use this location
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setCoords(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* 3. Saved addresses */}
        {isAuthenticated ? (
          <section>
            <h3 className="text-sm font-semibold text-ink dark:text-white">Saved addresses</h3>

            {loadingSaved ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Spinner className="h-4 w-4" label="Loading saved addresses" />
                Loading...
              </p>
            ) : savedAddresses.length ? (
              <PlaceList
                places={savedAddresses}
                onChoose={(place) =>
                  choose({
                    address: place.address,
                    latitude: place.latitude,
                    longitude: place.longitude,
                    placeId: place.placeId || undefined,
                    label: place.label || undefined,
                  })
                }
              />
            ) : (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                You have no saved addresses. They can be added in the mobile app.
              </p>
            )}
          </section>
        ) : null}

        {/* 4. Recent places from this browser */}
        {recent.length ? (
          <section>
            <h3 className="text-sm font-semibold text-ink dark:text-white">Recent places</h3>
            <PlaceList places={recent} onChoose={choose} />
          </section>
        ) : null}
      </div>
    </Modal>
  );
}

function PlaceList({ places, onChoose }) {
  return (
    <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-night-border">
      {places.map((place, index) => (
        <li key={place.id || `${place.latitude},${place.longitude},${index}`}>
          <button
            type="button"
            onClick={() => onChoose(place)}
            className="tap-target flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <PinIcon />
            <span className="min-w-0 flex-1">
              {place.label ? (
                <span className="block text-sm font-semibold text-ink dark:text-white">{place.label}</span>
              ) : null}
              <span className="block truncate text-sm text-slate-600 dark:text-slate-400">{place.address}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function PinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500"
      aria-hidden="true"
    >
      <path
        d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function CrosshairIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
