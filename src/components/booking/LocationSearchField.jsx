import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  SEARCH_ATTRIBUTION,
  getCurrentCoordinates,
  newSearchSession,
  resolveSuggestion,
  searchAddresses,
  searchInstantLocations,
} from '../../lib/places';
import { readRecentPlaces, rememberPlace } from '../../lib/recentPlaces';
import { api, unwrap } from '../../lib/api';
import { useAuth } from '../../auth/AuthContext';
import { shortAddress } from '../../lib/format';
import { isWithinRamanathapuramDistrict } from '../../lib/serviceArea';
import { PinIcon } from '../icons';
import { Spinner } from '../ui/Spinner';

const LocationMapPicker = lazy(() =>
  import('./LocationMapPicker').then((module) => ({ default: module.LocationMapPicker }))
);

/**
 * A type-ahead for a pickup or drop-off.
 *
 * This is the ARIA combobox pattern rather than an input with a div under it,
 * which matters more here than on most fields: the value a customer is
 * choosing decides where a driver is sent, so it has to be reachable and
 * confirmable from the keyboard alone. Arrow keys move the active option,
 * Enter takes it, Escape closes without changing anything, and the input
 * carries `aria-activedescendant` so a screen reader reads each option as it
 * is moved over.
 *
 * **Typing never sets the value.** Only choosing an option does. The backend
 * requires coordinates with every address - `placeInput` rejects an address
 * without a latitude and longitude - because a silently failed geocode would
 * send a driver to the wrong place. A half-typed string has no coordinates, so
 * it is not a place, and this field will not pretend otherwise: blurring with
 * unconfirmed text restores whatever was last chosen.
 *
 * The list is as wide as the cell on a phone and never narrower than 21rem on
 * a desktop: a cell in the search row is about 220px, which would truncate
 * every suggestion to uselessness.
 *
 * With an empty box it offers map selection, the browser's own location,
 * saved addresses, and recent places from this browser.
 */

const DEBOUNCE_MS = 280;
const MIN_QUERY = 1;
const REMOTE_MIN_QUERY = 2;

export function LocationSearchField({
  id: providedId,
  label,
  placeholder,
  value,
  onChange,
  tone = 'pickup',
  invalid = false,
  divided = false,
  className = '',
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const listboxId = `${id}-listbox`;

  const { isAuthenticated } = useAuth();

  const [query, setQuery] = useState('');
  const [typing, setTyping] = useState(false);
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState([]);
  const [mapOpen, setMapOpen] = useState(false);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const recent = useMemo(() => readRecentPlaces(), [open]);

  const close = useCallback(() => {
    setOpen(false);
    setTyping(false);
    setQuery('');
    setActiveIndex(-1);
    setError(null);
  }, []);


  // Saved addresses are fetched once, on the first time the field is opened -
  // a customer who never touches the box should not cost a request.
  const [savedLoaded, setSavedLoaded] = useState(false);
  useEffect(() => {
    if (!open || savedLoaded || !isAuthenticated) return undefined;

    const controller = new AbortController();
    setSavedLoaded(true);

    api
      .get('/customers/me/addresses', { signal: controller.signal })
      .then((response) => setSaved(unwrap(response)?.items || []))
      .catch(() => {
        // A convenience list. Its absence is not worth a message.
      });

    return () => controller.abort();
  }, [open, savedLoaded, isAuthenticated]);

  const searchMode = tone === 'pickup' ? 'pickup' : 'destination';

  // Instant synchronous matches from the curated catalog (0ms latency).
  const instantResults = useMemo(() => {
    const trimmed = query.trim();
    if (!typing || trimmed.length < MIN_QUERY) return [];
    return searchInstantLocations(trimmed, { mode: searchMode, limit: 25 });
  }, [query, typing, searchMode]);

  /**
   * The options on offer, as one flat list so the arrow keys can walk it
   * without caring which section an option came from.
   */
  const options = useMemo(() => {
    const trimmed = query.trim();
    const mapOption = {
      key: 'map',
      kind: 'map',
      title: 'Choose on map',
      subtitle: 'Pan the map and drop a pin',
    };

    if (trimmed.length >= MIN_QUERY) {
      return [
        mapOption,
        ...results.map((suggestion) => ({
          key: suggestion.placeId,
          kind: 'suggestion',
          title: suggestion.title,
          subtitle: suggestion.subtitle,
          region: suggestion.region,
          suggestion,
        })),
      ];
    }

    const list = [
      mapOption,
      { key: 'current', kind: 'current', title: 'Use my current location', subtitle: 'From this device' },
    ];

    saved.forEach((address) => {
      if (!Number.isFinite(address.latitude) || !Number.isFinite(address.longitude)) return;
      list.push({
        key: `saved:${address.id}`,
        kind: 'saved',
        title: address.label || 'Saved place',
        subtitle: shortAddress(address.address),
        place: {
          address: address.address,
          latitude: address.latitude,
          longitude: address.longitude,
          label: address.label,
        },
      });
    });

    recent.forEach((place, index) => {
      list.push({
        key: `recent:${index}`,
        kind: 'recent',
        title: shortAddress(place.address),
        subtitle: 'Recent',
        place,
      });
    });

    return list;
  }, [query, results, saved, recent]);

  // Real-time search: immediately paint local prefix matches, then enrich with
  // remote results (Nominatim / Google Places) once 2+ characters are typed.
  useEffect(() => {
    const trimmed = query.trim();
    if (!typing || trimmed.length < MIN_QUERY) {
      setResults([]);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setResults(instantResults);
    setActiveIndex(instantResults.length > 0 ? 1 : 0);
    setError(null);

    if (trimmed.length < REMOTE_MIN_QUERY) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(() => {
      searchAddresses(trimmed, { signal: controller.signal, mode: searchMode, limit: 25 })
        .then((found) => {
          if (controller.signal.aborted) return;
          setResults(found);
          setActiveIndex(found.length > 0 ? 1 : 0);
        })
        .catch((caught) => {
          if (controller.signal.aborted || caught?.name === 'AbortError') return;
          // Keep instant local results visible if the remote provider is unreachable.
          if (instantResults.length === 0) {
            setResults([]);
            setError(caught?.message || 'Address search is unavailable right now.');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, typing, searchMode, instantResults]);

  // Close on a click elsewhere. A list left open floats over the page.
  useEffect(() => {
    if (!open) return undefined;

    function onPointerDown(event) {
      if (!containerRef.current?.contains(event.target)) close();
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, close]);

  // Keep the active option in view when the arrows walk past the fold.
  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current
      ?.querySelector(`#${CSS.escape(`${id}-option-${activeIndex}`)}`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, id]);

  const commit = useCallback(
    (place) => {
      if (!place) return;
      if (tone === 'pickup' && !isWithinRamanathapuramDistrict(place)) {
        setError('Pickup must be within Ramanathapuram district. Choose a location inside the district.');
        setOpen(true);
        return;
      }

      setError(null);
      onChange(place);
      rememberPlace(place);
      // A finished choice ends the Google billing session; the next search
      // starts a fresh one.
      newSearchSession();
      close();
      inputRef.current?.blur();
    },
    [onChange, close, tone]
  );

  async function choose(option) {
    if (!option || busy) return;

    try {
      setBusy(true);
      setError(null);

      if (option.kind === 'map') {
        close();
        setMapOpen(true);
        return;
      }

      if (option.kind === 'current') {
        const coords = await getCurrentCoordinates();
        commit({
          address: `Current location (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)})`,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        return;
      }

      if (option.place) {
        commit(option.place);
        return;
      }

      commit(await resolveSuggestion(option.suggestion));
    } catch (caught) {
      setError(caught?.message || 'Could not use that place. Choose another.');
    } finally {
      setBusy(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (options.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => (current + step + options.length) % options.length);
      return;
    }

    if (event.key === 'Enter') {
      if (open && activeIndex >= 0 && options[activeIndex]) {
        event.preventDefault();
        choose(options[activeIndex]);
      }
      return;
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  const displayValue = typing ? query : value ? shortAddress(value.address) : '';
  const showAttribution = SEARCH_ATTRIBUTION && query.trim().length >= REMOTE_MIN_QUERY;

  return (
    <>
      <div
        ref={containerRef}
        className={[
          'relative flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 transition',
          divided ? 'xl:border-l xl:border-slate-200/80 dark:xl:border-night-border' : '',
          invalid ? 'bg-red-50 ring-1 ring-inset ring-red-300 dark:bg-red-950/30 dark:ring-red-800' : '',
          className,
        ].join(' ')}
      >
        <PinIcon
          className={`h-5 w-5 shrink-0 ${tone === 'pickup' ? 'text-emerald-600' : 'text-red-500'}`}
        />

      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="block cursor-pointer text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          {label}
        </label>

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={invalid ? 'search-errors' : undefined}
          placeholder={placeholder}
          value={displayValue}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setTyping(true);
            setOpen(true);
            setQuery(event.target.value);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full truncate border-0 bg-transparent p-0 text-sm font-semibold text-ink placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      {value && !typing ? (
        <button
          type="button"
          onClick={() => {
            onChange(null);
            inputRef.current?.focus();
          }}
          aria-label={`Clear ${label.toLowerCase()}`}
          className="shrink-0 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
            <path d="M6.3 5.2 5.2 6.3 8.9 10l-3.7 3.7 1.1 1.1L10 11.1l3.7 3.7 1.1-1.1L11.1 10l3.7-3.7-1.1-1.1L10 8.9 6.3 5.2Z" />
          </svg>
        </button>
      ) : null}

      {open ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 min-w-[21rem] max-w-[calc(100vw_-_2rem)] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 dark:bg-night-surface dark:ring-night-border">
          {loading && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">Searching…</p>
          ) : null}

          {error ? (
            <p className="px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : null}

          {!loading && !error && results.length === 0 && query.trim().length >= MIN_QUERY ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              No matching places. Try a different spelling, or choose the map option above.
            </p>
          ) : null}

          <ul ref={listRef} id={listboxId} role="listbox" aria-label={label} className="max-h-72 overflow-y-auto">
            {options.map((option, index) => (
              <li key={option.key}>
                <button
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  disabled={busy}
                  // `onMouseDown` rather than `onClick`: the input's blur would
                  // otherwise close the list before the click ever lands.
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(option);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={[
                    'flex w-full items-center gap-3 px-4 py-2.5 text-left transition disabled:opacity-60',
                    index === activeIndex ? 'bg-brand-50 dark:bg-brand-900/40' : '',
                  ].join(' ')}
                >
                  <OptionIcon kind={option.kind} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink dark:text-white">
                        {option.title}
                      </span>
                      {option.kind === 'suggestion' && searchMode === 'pickup' && option.region === 'ramanathapuram' ? (
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800">
                          Ramnad
                        </span>
                      ) : option.kind === 'suggestion' && searchMode === 'destination' && (option.region === 'ramanathapuram' || option.region === 'tamil_nadu') ? (
                        <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-200 dark:bg-brand-900/40 dark:text-brand-200 dark:ring-brand-800">
                          TN
                        </span>
                      ) : null}
                    </span>
                    {option.subtitle ? (
                      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                        {option.subtitle}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {loading && results.length > 0 ? (
            <p className="border-t border-slate-100 px-4 py-1.5 text-[11px] text-slate-400 dark:border-night-border dark:text-slate-500">
              Checking more places…
            </p>
          ) : null}

          {showAttribution ? (
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-night-border dark:text-slate-500">
              {SEARCH_ATTRIBUTION}
            </p>
          ) : null}
        </div>
      ) : null}
      </div>
      {mapOpen ? (
        <Suspense
          fallback={
            <div role="status" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50">
              <Spinner className="h-6 w-6 text-white" label="Loading map" />
            </div>
          }
        >
          <LocationMapPicker
            open
            onClose={() => setMapOpen(false)}
            onSelect={commit}
            title={`Choose ${label.toLowerCase()} on the map`}
            initialPlace={value}
            restrictToRamanathapuram={tone === 'pickup'}
          />
        </Suspense>
      ) : null}
    </>
  );
}

function OptionIcon({ kind }) {
  const common = 'h-5 w-5 shrink-0';

  if (kind === 'map') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`${common} text-brand-600`} aria-hidden="true">
        <path
          d="m3.5 6 5-2.5 7 2.5 5-2.5v14l-5 2.5-7-2.5-5 2.5V6Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M8.5 3.5v14m7-11.5v14" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  if (kind === 'current') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`${common} text-brand-600`} aria-hidden="true">
        <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="7.6" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  if (kind === 'saved') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`${common} text-amber-500`} aria-hidden="true">
        <path
          d="M12 3.6 14.6 9l5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.8 9.4 9Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === 'recent') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={`${common} text-slate-400`} aria-hidden="true">
        <circle cx="12" cy="12" r="8.4" stroke="currentColor" strokeWidth="1.7" />
        <path d="M12 7.4V12l3 1.9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  return <PinIcon className={`${common} text-slate-400`} />;
}
