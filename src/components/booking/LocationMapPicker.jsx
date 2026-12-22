import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { MapContainer, Polygon, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  getCurrentCoordinates,
  newSearchSession,
  resolveSuggestion,
  reverseGeocodeCoordinates,
  searchAddresses,
  searchInstantLocations,
} from '../../lib/places';
import {
  isWithinRamanathapuramDistrict,
  RAMANATHAPURAM_BOUNDARY_RINGS,
} from '../../lib/serviceArea';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';

const DEFAULT_CENTER = [11.0168, 76.9558];
const RAMANATHAPURAM_CENTER = [9.3652354, 78.8343193];
const SEARCH_DEBOUNCE_MS = 280;
const REMOTE_MIN_QUERY = 2;

export function LocationMapPicker({
  open,
  onClose,
  onSelect,
  title = 'Choose a location on the map',
  initialPlace = null,
  restrictToRamanathapuram = false,
}) {
  const initialIsUsable =
    validPlace(initialPlace) &&
    (!restrictToRamanathapuram || isWithinRamanathapuramDistrict(initialPlace));
  const initialCenter = initialIsUsable
    ? [Number(initialPlace.latitude), Number(initialPlace.longitude)]
    : restrictToRamanathapuram
      ? RAMANATHAPURAM_CENTER
      : DEFAULT_CENTER;
  const [center, setCenter] = useState(initialCenter);
  const [address, setAddress] = useState(initialIsUsable ? initialPlace?.address || '' : '');
  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const searchMode = restrictToRamanathapuram ? 'pickup' : 'destination';
  const searchInputId = useId();
  const searchListboxId = `${searchInputId}-listbox`;

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [resolving, setResolving] = useState(false);

  const requestRef = useRef(null);
  const mapRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchListRef = useRef(null);
  const preserveAddressForRef = useRef(null);
  const handleMapReady = useCallback((map) => {
    mapRef.current = map;
  }, []);

  const instantResults = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return searchInstantLocations(trimmed, { mode: searchMode, limit: 25 });
  }, [query, searchMode]);

  const resolveAddress = useCallback((nextCenter) => {
    // If the map just flew to a picked search suggestion, preserve that label
    // instead of wiping it and firing a redundant reverse-geocode request.
    const preserved = preserveAddressForRef.current;
    if (
      preserved &&
      Math.abs(preserved.coords[0] - nextCenter[0]) < 0.0005 &&
      Math.abs(preserved.coords[1] - nextCenter[1]) < 0.0005
    ) {
      preserveAddressForRef.current = null;
      setCenter(nextCenter);
      setAddress(preserved.address);
      setGeocoding(false);
      setGeocodeError(null);
      return;
    }
    preserveAddressForRef.current = null;

    clearTimeout(requestRef.current?.timer);
    requestRef.current?.controller.abort();
    const controller = new AbortController();
    setCenter(nextCenter);
    setAddress('');
    setGeocoding(true);
    setGeocodeError(null);

    const timer = setTimeout(() => {
      reverseGeocodeCoordinates(nextCenter[0], nextCenter[1], { signal: controller.signal })
        .then((result) => {
          if (controller.signal.aborted) return;
          setAddress(result);
        })
        .catch((error) => {
          if (controller.signal.aborted) return;
          setGeocodeError(error.message || 'Could not look up this address.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setGeocoding(false);
        });
    }, 1000);

    requestRef.current = { controller, timer };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const placeIsUsable =
      validPlace(initialPlace) &&
      (!restrictToRamanathapuram || isWithinRamanathapuramDistrict(initialPlace));
    const nextCenter = placeIsUsable
      ? [Number(initialPlace.latitude), Number(initialPlace.longitude)]
      : restrictToRamanathapuram
        ? RAMANATHAPURAM_CENTER
        : DEFAULT_CENTER;
    setCenter(nextCenter);
    setAddress(placeIsUsable ? initialPlace?.address || '' : '');
    setGeocoding(false);
    setGeocodeError(null);
    setLocationError(null);
    setQuery('');
    setSearchOpen(false);
    setSearchResults([]);
    setSearching(false);
    setSearchError(null);
    setActiveIndex(-1);
    setResolving(false);
    preserveAddressForRef.current = null;

    if (!placeIsUsable || !initialPlace?.address) resolveAddress(nextCenter);

    return () => {
      clearTimeout(requestRef.current?.timer);
      requestRef.current?.controller.abort();
    };
  }, [open, initialPlace, restrictToRamanathapuram, resolveAddress]);

  // Real-time From/To prefix search: instant local matches + debounced remote enrichment.
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !trimmed) {
      setSearchResults([]);
      setSearching(false);
      setSearchError(null);
      setActiveIndex(-1);
      return undefined;
    }

    setSearchResults(instantResults);
    setActiveIndex(instantResults.length > 0 ? 0 : -1);
    setSearchError(null);

    if (trimmed.length < REMOTE_MIN_QUERY) {
      setSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(() => {
      searchAddresses(trimmed, { signal: controller.signal, mode: searchMode, limit: 25 })
        .then((found) => {
          if (controller.signal.aborted) return;
          setSearchResults(found);
          setActiveIndex(found.length > 0 ? 0 : -1);
        })
        .catch((caught) => {
          if (controller.signal.aborted || caught?.name === 'AbortError') return;
          if (instantResults.length === 0) {
            setSearchResults([]);
            setSearchError(caught?.message || 'Address search is unavailable right now.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, searchMode, instantResults]);

  // Close the suggestions list when clicking outside the search box.
  useEffect(() => {
    if (!searchOpen) return undefined;
    function handleOutside(event) {
      if (!searchContainerRef.current?.contains(event.target)) {
        setSearchOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [searchOpen]);

  // Keep the highlighted keyboard option visible inside the dropdown list.
  useEffect(() => {
    if (activeIndex < 0) return;
    searchListRef.current
      ?.querySelector(`#${CSS.escape(`${searchInputId}-option-${activeIndex}`)}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, searchInputId]);

  async function handleChooseSuggestion(suggestion) {
    if (!suggestion || resolving) return;
    try {
      setResolving(true);
      setSearchError(null);
      const place = suggestion.place
        ? suggestion.place
        : await resolveSuggestion(suggestion);
      if (!validPlace(place)) {
        setSearchError('Could not locate that place on the map. Try another.');
        return;
      }

      const nextCenter = [Number(place.latitude), Number(place.longitude)];
      const nextAddress = place.address || suggestion.description || suggestion.title;

      clearTimeout(requestRef.current?.timer);
      requestRef.current?.controller.abort();
      preserveAddressForRef.current = { coords: nextCenter, address: nextAddress };

      setCenter(nextCenter);
      setAddress(nextAddress);
      setGeocoding(false);
      setGeocodeError(null);
      setLocationError(null);
      setQuery(suggestion.title);
      setSearchOpen(false);
      setActiveIndex(-1);
      newSearchSession();

      if (mapRef.current) {
        mapRef.current.flyTo(nextCenter, 15, { duration: 0.7 });
      }
    } catch (error) {
      setSearchError(error?.message || 'Could not load that location. Try another.');
    } finally {
      setResolving(false);
    }
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!searchResults.length) return;
      event.preventDefault();
      if (!searchOpen) {
        setSearchOpen(true);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => (current + step + searchResults.length) % searchResults.length);
      return;
    }

    if (event.key === 'Enter') {
      if (searchOpen && activeIndex >= 0 && searchResults[activeIndex]) {
        event.preventDefault();
        handleChooseSuggestion(searchResults[activeIndex]);
      }
      return;
    }

    if (event.key === 'Escape' && searchOpen) {
      event.preventDefault();
      event.stopPropagation();
      setSearchOpen(false);
      setActiveIndex(-1);
    }
  }

  async function handleUseCurrentLocation() {
    setLocating(true);
    setLocationError(null);
    try {
      const position = await getCurrentCoordinates();
      const nextCenter = [position.latitude, position.longitude];
      setCenter(nextCenter);
      setAddress('');
      setGeocodeError(null);
      setGeocoding(true);
      if (mapRef.current && mapRef.current.getCenter().distanceTo(nextCenter) > 1) {
        mapRef.current.flyTo(nextCenter, 16);
      } else {
        resolveAddress(nextCenter);
      }
    } catch (error) {
      setLocationError(error.message || 'Could not get your current location.');
    } finally {
      setLocating(false);
    }
  }

  function handleSelect() {
    const [latitude, longitude] = center;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    if (
      restrictToRamanathapuram &&
      !isWithinRamanathapuramDistrict({ latitude, longitude })
    ) {
      return;
    }

    onSelect({
      address: address || `Pinned location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`,
      latitude,
      longitude,
    });
    onClose();
  }

  const pickupIsInsideDistrict =
    !restrictToRamanathapuram ||
    isWithinRamanathapuramDistrict({ latitude: center[0], longitude: center[1] });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={
        restrictToRamanathapuram
          ? 'Pickup must be within Ramanathapuram district. Move the map under the pin.'
          : 'Move the map until the pin marks the right spot.'
      }
      footer={
        <Button
          fullWidth
          disabled={geocoding || !pickupIsInsideDistrict}
          onClick={handleSelect}
        >
          Use this location
        </Button>
      }
    >
      <div className="space-y-3">
        {/* Top From/To-aware location search */}
        <div ref={searchContainerRef} className="relative z-[1100]">
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500 dark:bg-night-alt dark:ring-night-border dark:focus-within:bg-night-surface">
            <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              id={searchInputId}
              type="text"
              role="combobox"
              autoComplete="off"
              aria-expanded={searchOpen && query.trim().length > 0}
              aria-controls={searchListboxId}
              aria-autocomplete="list"
              aria-activedescendant={
                searchOpen && activeIndex >= 0 ? `${searchInputId}-option-${activeIndex}` : undefined
              }
              aria-label={
                restrictToRamanathapuram
                  ? 'Search pickup location in Ramanathapuram district'
                  : 'Search drop location in Tamil Nadu and India'
              }
              placeholder={
                restrictToRamanathapuram
                  ? 'Search pickup in Ramanathapuram district…'
                  : 'Search cities or places in Tamil Nadu & India…'
              }
              value={query}
              onFocus={() => {
                if (query.trim().length > 0) setSearchOpen(true);
              }}
              onChange={(event) => {
                const next = event.target.value;
                setQuery(next);
                setSearchOpen(next.trim().length > 0);
                setActiveIndex(-1);
              }}
              onKeyDown={handleSearchKeyDown}
              className="w-full min-w-0 border-0 bg-transparent p-0 text-sm font-medium text-ink placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-white dark:placeholder:text-slate-500"
            />
            {searching || resolving ? (
              <Spinner className="h-4 w-4 shrink-0 text-brand-600" label="Searching" />
            ) : query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setSearchResults([]);
                  setSearchOpen(false);
                  setSearchError(null);
                  setActiveIndex(-1);
                }}
                className="shrink-0 rounded-full p-0.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700"
              >
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M6.3 5.2 5.2 6.3 8.9 10l-3.7 3.7 1.1 1.1L10 11.1l3.7 3.7 1.1-1.1L11.1 10l3.7-3.7-1.1-1.1L10 8.9 6.3 5.2Z" />
                </svg>
              </button>
            ) : null}
          </div>

          {searchOpen && query.trim().length > 0 ? (
            <div className="absolute left-0 right-0 top-full mt-1.5 overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-slate-200 dark:bg-night-surface dark:ring-night-border">
              {searchError ? (
                <p className="px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">{searchError}</p>
              ) : null}

              {!searching && !searchError && searchResults.length === 0 ? (
                <p className="px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                  No matching places. Try another spelling, or move the map pin.
                </p>
              ) : null}

              {searchResults.length > 0 ? (
                <ul
                  ref={searchListRef}
                  id={searchListboxId}
                  role="listbox"
                  aria-label="Map location suggestions"
                  className="max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-night-border"
                >
                  {searchResults.map((suggestion, index) => (
                    <li key={suggestion.placeId}>
                      <button
                        id={`${searchInputId}-option-${index}`}
                        type="button"
                        role="option"
                        aria-selected={index === activeIndex}
                        disabled={resolving}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          handleChooseSuggestion(suggestion);
                        }}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={[
                          'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition disabled:opacity-60',
                          index === activeIndex ? 'bg-brand-50 dark:bg-brand-900/40' : '',
                        ].join(' ')}
                      >
                        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true">
                          <path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" stroke="currentColor" strokeWidth="1.7" />
                          <circle cx="12" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.7" />
                        </svg>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-ink dark:text-white">
                              {suggestion.title}
                            </span>
                            {searchMode === 'pickup' && suggestion.region === 'ramanathapuram' ? (
                              <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800">
                                Ramnad
                              </span>
                            ) : searchMode === 'destination' &&
                              (suggestion.region === 'ramanathapuram' || suggestion.region === 'tamil_nadu') ? (
                              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200 dark:bg-brand-900/40 dark:text-brand-200 dark:ring-brand-800">
                                TN
                              </span>
                            ) : null}
                          </span>
                          {suggestion.subtitle ? (
                            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                              {suggestion.subtitle}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="relative h-[46vh] min-h-64 overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-night-border">
          {open ? (
            <MapContainer
              center={center}
              zoom={restrictToRamanathapuram && !initialIsUsable ? 8 : 15}
              scrollWheelZoom
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {restrictToRamanathapuram ? (
                <Polygon
                  positions={RAMANATHAPURAM_BOUNDARY_RINGS}
                  pathOptions={{ color: '#0055fd', fill: false, weight: 2 }}
                />
              ) : null}
              <MapCenterReporter
                onMapReady={handleMapReady}
                onMoveEnd={resolveAddress}
              />
            </MapContainer>
          ) : null}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-[1000] -translate-x-1/2 -translate-y-full">
            <MapPin />
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="absolute right-3 top-3 z-[1000] shadow-md"
            loading={locating}
            loadingLabel="Finding you"
            onClick={handleUseCurrentLocation}
          >
            Use my location
          </Button>
        </div>

        <div aria-live="polite" className="min-h-12">
          {geocoding ? (
            <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Spinner className="h-4 w-4" label="Looking up address" />
              Looking up this address...
            </p>
          ) : (
            <button
              type="button"
              disabled={!pickupIsInsideDistrict}
              onClick={handleSelect}
              className="tap-target w-full rounded-lg p-2 text-left text-sm font-medium text-ink transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed dark:text-white dark:hover:bg-slate-800"
              aria-label={`Use this location: ${address || `Pinned location (${center[0].toFixed(5)}, ${center[1].toFixed(5)})`}`}
            >
              {address || `Pinned location (${center[0].toFixed(5)}, ${center[1].toFixed(5)})`}
            </button>
          )}
        </div>

        {geocodeError ? (
          <Alert tone="warning">
            {geocodeError} You can still confirm the pin using its coordinates.
          </Alert>
        ) : null}
        {locationError ? <Alert tone="warning">{locationError}</Alert> : null}
        {!pickupIsInsideDistrict ? (
          <Alert tone="warning">
            This pin is outside Ramanathapuram district. Move it inside the outlined boundary to use it as a pickup.
          </Alert>
        ) : null}

      </div>
    </Modal>
  );
}

function MapCenterReporter({ onMapReady, onMoveEnd }) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    return () => onMapReady(null);
  }, [map, onMapReady]);

  useMapEvents({
    moveend() {
      const target = map.getCenter();
      onMoveEnd([target.lat, target.lng]);
    },
  });

  return null;
}

function validPlace(place) {
  return (
    Number.isFinite(Number(place?.latitude)) &&
    Number.isFinite(Number(place?.longitude)) &&
    Number(place.latitude) >= -90 &&
    Number(place.latitude) <= 90 &&
    Number(place.longitude) >= -180 &&
    Number(place.longitude) <= 180
  );
}

function SearchIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16.5 16.5 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MapPin() {
  return (
    <svg viewBox="0 0 32 42" className="h-10 w-8 drop-shadow-md" aria-hidden="true">
      <path
        d="M16 1C7.7 1 1 7.7 1 16c0 11 15 25 15 25s15-14 15-25C31 7.7 24.3 1 16 1Z"
        fill="#dc2626"
        stroke="white"
        strokeWidth="2"
      />
      <circle cx="16" cy="16" r="5" fill="white" />
    </svg>
  );
}
