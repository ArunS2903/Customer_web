import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  billableDays,
  defaultPickupForDate,
  defaultReturnForStart,
  earliestPickup,
  fromDateAndTime,
  toDateInputValue,
  toTimeInputValue,
  useBookingDraft,
} from '../../booking/BookingDraftContext';
import { HIRE_LIMITS, SERVICE_MODES } from '../../lib/constants';
import { formatDays } from '../../lib/format';
import { isWithinRamanathapuramDistrict } from '../../lib/serviceArea';
import { Alert } from '../ui/Feedback';
import { CalendarIcon, ClockIcon, SearchIcon, SwapIcon, UsersIcon } from '../icons';
import { LocationSearchField } from './LocationSearchField';

/**
 * Step 1 of the booking flow - the web counterpart of the app's home
 * `BookingInformationCard`, laid out as the reference's single search bar.
 *
 * What the bar asks for is set by the business, not by the reference: this is a
 * **vehicle hire**, so a return date is not optional - the price is the daily
 * rate times the days, and there is no price without both ends. The reference's
 * "Pickup Date / Pickup Time" pair therefore becomes "Pickup date / Return date
 * / Pickup time", in the same row and the same style.
 *
 * `serviceMode` is controlled by the page so that this bar and the hero's tabs
 * are one control in two places. Passing neither prop leaves it uncontrolled,
 * which is what any other page embedding the bar would want.
 *
 * Passengers is the one filter here that does something: it is carried to the
 * fleet page as a minimum seat count, because a customer who says "6 of us"
 * should not be shown a hatchback. Every other service mode is presentation
 * only, exactly as in the app - nothing about the mode is sent to the server.
 *
 * Dates are validated here against the limits the server enforces, so the
 * message lands on the field that is wrong instead of arriving as a generic
 * rejection after a round trip. The server checks again regardless.
 */

const PASSENGER_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 17];

export function BookingSearchCard({
  maxDays = HIRE_LIMITS.MAX_DAYS,
  maxAdvanceDays = HIRE_LIMITS.MAX_ADVANCE_DAYS,
  serviceMode: controlledMode,
  onServiceMode,
  className = '',
}) {
  const navigate = useNavigate();
  const { draft, setPickup, setDestination, swapEnds, setPeriod, endsAreSame } = useBookingDraft();

  const [uncontrolledMode, setUncontrolledMode] = useState(SERVICE_MODES[0].value);
  const serviceMode = controlledMode ?? uncontrolledMode;
  const setServiceMode = onServiceMode ?? setUncontrolledMode;

  const [passengers, setPassengers] = useState(1);
  const [errors, setErrors] = useState({});

  const now = useMemo(() => new Date(), []);
  const todayValue = toDateInputValue(now);
  const tomorrowValue = useMemo(() => {
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return toDateInputValue(next);
  }, [now]);
  const maxDateValue = toDateInputValue(
    new Date(now.getTime() + maxAdvanceDays * 24 * 60 * 60 * 1000)
  );

  const startDate = draft.startAt ? toDateInputValue(draft.startAt) : '';
  const startTime = draft.startAt ? toTimeInputValue(draft.startAt) : '09:00';
  const returnDate = draft.endAt ? toDateInputValue(draft.endAt) : '';
  const isTodaySelected = startDate === todayValue;
  const isTomorrowSelected = startDate === tomorrowValue;

  const dayCount =
    draft.startAt && draft.endAt ? billableDays(draft.startAt, draft.endAt) : 0;

  function clearError(field) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  /** Moving the start keeps the span, mirroring the app's `setStartDate`. */
  function handleStartDate(value) {
    clearError('startAt');
    if (!value) return;

    const nextStart = defaultPickupForDate(value, now) || fromDateAndTime(value, startTime);
    if (!nextStart) return;

    if (!draft.startAt || !draft.endAt) {
      setPeriod(nextStart, defaultReturnForStart(nextStart));
      return;
    }

    const previousStart = new Date(draft.startAt);
    const previousEnd = new Date(draft.endAt);
    const spanDays = Math.round(
      (new Date(previousEnd.getFullYear(), previousEnd.getMonth(), previousEnd.getDate()) -
        new Date(previousStart.getFullYear(), previousStart.getMonth(), previousStart.getDate())) /
        (24 * 60 * 60 * 1000)
    );

    if (spanDays <= 0) {
      setPeriod(nextStart, defaultReturnForStart(nextStart));
      return;
    }

    const nextEnd = new Date(
      nextStart.getFullYear(),
      nextStart.getMonth(),
      nextStart.getDate() + spanDays,
      previousEnd.getHours(),
      previousEnd.getMinutes()
    );
    setPeriod(nextStart, nextEnd);
  }

  function handleReturnDate(value) {
    clearError('endAt');
    if (!value || !draft.startAt) return;

    const start = new Date(draft.startAt);
    const endDay = fromDateAndTime(value, '18:00');
    if (!endDay) return;

    const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const chosenDay = new Date(endDay.getFullYear(), endDay.getMonth(), endDay.getDate());

    // A same-day return is legitimate and bills one day; the app falls back to
    // the end of the pickup day rather than refusing it.
    if (chosenDay <= startDay) {
      setPeriod(start, defaultReturnForStart(start));
      return;
    }

    setPeriod(start, endDay);
  }

  function handleTime(value) {
    clearError('startAt');
    if (!value || !startDate) return;

    const nextStart = fromDateAndTime(startDate, value);
    if (!nextStart) return;

    const end = draft.endAt ? new Date(draft.endAt) : null;
    setPeriod(nextStart, end && end > nextStart ? end : defaultReturnForStart(nextStart));
  }

  /** The same checks the server makes, so the message lands on the right field. */
  function validate() {
    const next = {};

    if (!draft.pickup) {
      next.pickup = 'Choose where the vehicle should be collected.';
    } else if (!isWithinRamanathapuramDistrict(draft.pickup)) {
      next.pickup = 'Pickup must be within Ramanathapuram district.';
    }
    if (!draft.destination) next.destination = 'Choose where you are going.';
    if (draft.pickup && draft.destination && endsAreSame) {
      next.destination = 'The drop location is the same as the pickup. Choose another.';
    }

    if (!draft.startAt) next.startAt = 'Choose a pickup date.';
    if (!draft.endAt) next.endAt = 'Choose a return date.';

    if (draft.startAt) {
      const start = new Date(draft.startAt);
      if (start < earliestPickup(new Date())) {
        next.startAt = `Pick a time at least ${HIRE_LIMITS.PICKUP_BUFFER_MINUTES} minutes from now.`;
      }
    }

    if (draft.startAt && draft.endAt) {
      if (new Date(draft.endAt) <= new Date(draft.startAt)) {
        next.endAt = 'The return date must be after the pickup time.';
      } else if (billableDays(draft.startAt, draft.endAt) > maxDays) {
        next.endAt = `A hire can run for at most ${maxDays} days.`;
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    // The mode's vehicle class and the seat count are the only two things on
    // this bar the fleet page can act on; both are optional there.
    const mode = SERVICE_MODES.find((entry) => entry.value === serviceMode);
    const params = new URLSearchParams();
    if (mode?.category) params.set('category', mode.category);
    if (passengers > 1) params.set('seats', String(passengers));

    const query = params.toString();
    navigate(query ? `/vehicles?${query}` : '/vehicles');
  }

  const errorList = Object.entries(errors);

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        // No `overflow-hidden`: the suggestion lists drop out of the bar.
        className={`rounded-2xl bg-white shadow-xl shadow-ink/10 ring-1 ring-slate-200/80 dark:bg-night-surface dark:shadow-black/40 dark:ring-night-border ${className}`}
      >
        {/* The service tabs, repeating the hero's choice where the eye already is */}
        <div className="border-b border-slate-100 p-2 dark:border-night-border xl:flex xl:items-center xl:justify-between xl:gap-3">
          <div
            role="group"
            aria-label="Service type"
            className="flex flex-wrap justify-center gap-1.5 sm:grid sm:grid-cols-3 lg:grid-cols-5 xl:flex xl:flex-wrap xl:justify-start"
          >
            {SERVICE_MODES.map((mode) => {
              const isSelected = mode.value === serviceMode;
              return (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setServiceMode(mode.value)}
                  className={[
                    'tap-target rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-3.5 sm:py-2.5 sm:text-sm',
                    isSelected
                      ? 'bg-cta-gradient text-white shadow-sm shadow-brand-600/30'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                  ].join(' ')}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          <div className="hidden xl:flex xl:items-center xl:gap-2 xl:pr-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick pickup:</span>
            <QuickDateButtons
              isTodaySelected={isTodaySelected}
              isTomorrowSelected={isTomorrowSelected}
              onSelectToday={() => handleStartDate(todayValue)}
              onSelectTomorrow={() => handleStartDate(tomorrowValue)}
              compact
            />
          </div>
        </div>

        {/* The fields: one row on a desktop, structured compact cards on a phone */}
        <div className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-2 sm:gap-2 xl:grid-cols-[minmax(0,1.45fr)_auto_minmax(0,1.45fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.95fr)_auto] xl:items-stretch xl:gap-1 xl:p-2">
          <div className="relative flex flex-col divide-y divide-slate-200/80 rounded-xl bg-slate-50/80 dark:divide-night-border dark:bg-night-alt/50 sm:col-span-2 xl:contents xl:divide-y-0 xl:bg-transparent dark:xl:bg-transparent">
            <LocationSearchField
              id="search-pickup"
              label="From"
              placeholder="Enter pickup location"
              value={draft.pickup}
              onChange={(place) => {
                setPickup(place);
                clearError('pickup');
              }}
              invalid={Boolean(errors.pickup)}
              tone="pickup"
              className="pr-14 xl:pr-3"
            />

            <div className="pointer-events-none absolute right-3 top-1/2 z-10 -translate-y-1/2 xl:pointer-events-auto xl:static xl:flex xl:translate-y-0 xl:items-center xl:justify-center xl:px-1">
              <button
                type="button"
                onClick={swapEnds}
                disabled={!draft.pickup || !draft.destination}
                aria-label="Swap pickup and drop locations"
                title="Swap pickup and drop"
                className="pointer-events-auto tap-target flex h-9 w-9 items-center justify-center rounded-full bg-cta-gradient text-white shadow-md shadow-brand-600/30 ring-2 ring-white transition hover:brightness-110 disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none dark:ring-night-surface dark:disabled:bg-slate-700 xl:h-10 xl:w-10 xl:ring-0"
              >
                <SwapIcon className="h-[17px] w-[17px] xl:h-[18px] xl:w-[18px]" />
              </button>
            </div>

            <LocationSearchField
              id="search-drop"
              label="To"
              placeholder="Enter drop location"
              value={draft.destination}
              onChange={(place) => {
                setDestination(place);
                clearError('destination');
              }}
              invalid={Boolean(errors.destination)}
              tone="destination"
              divided
              className="pr-14 xl:pr-3"
            />
          </div>

          {/* Mobile & tablet quick-pick for Today / Tomorrow */}
          <div className="sm:col-span-2 xl:hidden">
            <QuickDateButtons
              isTodaySelected={isTodaySelected}
              isTomorrowSelected={isTomorrowSelected}
              onSelectToday={() => handleStartDate(todayValue)}
              onSelectTomorrow={() => handleStartDate(tomorrowValue)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:col-span-2 xl:contents">
            <FieldCell
              htmlFor="pickup-date"
              label="Pickup Date"
              Icon={CalendarIcon}
              invalid={Boolean(errors.startAt)}
              divided
              hideIconOnMobile
            >
              <input
                id="pickup-date"
                type="date"
                value={startDate}
                min={todayValue}
                max={maxDateValue}
                onChange={(event) => handleStartDate(event.target.value)}
                aria-invalid={errors.startAt ? true : undefined}
                aria-describedby={errors.startAt ? 'search-errors' : undefined}
                className={controlClasses}
              />
            </FieldCell>

            <FieldCell
              htmlFor="return-date"
              label="Return Date"
              Icon={CalendarIcon}
              invalid={Boolean(errors.endAt)}
              divided
              hideIconOnMobile
            >
              <input
                id="return-date"
                type="date"
                value={returnDate}
                min={startDate || todayValue}
                max={maxDateValue}
                disabled={!startDate}
                onChange={(event) => handleReturnDate(event.target.value)}
                aria-invalid={errors.endAt ? true : undefined}
                aria-describedby={errors.endAt ? 'search-errors' : undefined}
                className={controlClasses}
              />
            </FieldCell>
          </div>

          <FieldCell
            htmlFor="pickup-time"
            label="Pickup Time"
            Icon={ClockIcon}
            divided
            className="sm:col-span-2 xl:col-span-1"
          >
            <input
              id="pickup-time"
              type="time"
              value={startTime}
              disabled={!startDate}
              onChange={(event) => handleTime(event.target.value)}
              className={controlClasses}
            />
          </FieldCell>

          <div className="flex items-center pt-0.5 sm:col-span-2 xl:col-span-1 xl:pl-2 xl:pt-0">
            <button
              type="submit"
              className="tap-target flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-cta-gradient px-7 text-base font-bold text-white shadow-lg shadow-brand-600/30 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 xl:h-[52px] xl:w-auto"
            >
              <SearchIcon className="h-5 w-5" />
              <span className="whitespace-nowrap">Find a Ride</span>
            </button>
          </div>
        </div>

        {(errorList.length > 0 || dayCount > 0 || endsAreSame) && (
          <div className="border-t border-slate-100 px-4 py-3 dark:border-night-border">
            {errorList.length > 0 ? (
              <ul id="search-errors" className="space-y-1 text-sm text-red-600 dark:text-red-400">
                {errorList.map(([field, message]) => (
                  <li key={field}>{message}</li>
                ))}
              </ul>
            ) : endsAreSame ? (
              <Alert tone="warning">
                The pickup and drop locations are the same spot. Choose a different drop location.
              </Alert>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                That is{' '}
                <span className="font-semibold text-ink dark:text-white">{formatDays(dayCount)}</span>{' '}
                of hire. The operator prices it when you choose a vehicle.
              </p>
            )}
          </div>
        )}
      </form>

    </>
  );
}

/**
 * Borderless by design: the bar is one surface, and a box drawn around every
 * field inside it turns a clean row into a wall of rectangles. The cells are
 * told apart by a hairline on a wide screen and by stacking on a narrow one.
 */
const controlClasses =
  'w-full border-0 bg-transparent p-0 text-sm font-semibold text-ink placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-0 disabled:text-slate-400 dark:text-white dark:disabled:text-slate-500';

function cellClasses({ invalid, divided, className = '' }) {
  return [
    'relative flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 transition',
    divided ? 'xl:border-l xl:border-slate-200/80 dark:xl:border-night-border' : '',
    invalid
      ? 'bg-red-50 ring-1 ring-inset ring-red-300 dark:bg-red-950/30 dark:ring-red-800'
      : 'bg-slate-50/80 dark:bg-night-alt/50 xl:bg-transparent dark:xl:bg-transparent',
    className,
  ].join(' ');
}

function QuickDateButtons({
  isTodaySelected,
  isTomorrowSelected,
  onSelectToday,
  onSelectTomorrow,
  compact = false,
}) {
  const options = [
    { label: 'Today', active: isTodaySelected, onClick: onSelectToday },
    { label: 'Tomorrow', active: isTomorrowSelected, onClick: onSelectTomorrow },
  ];

  return (
    <div
      className={compact ? 'flex items-center gap-1.5' : 'grid grid-cols-2 gap-2'}
      role="group"
      aria-label="Quick pickup date"
    >
      {options.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={option.active}
          onClick={option.onClick}
          className={[
            'tap-target rounded-xl font-semibold transition',
            compact ? 'px-3 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm',
            option.active
              ? 'bg-cta-gradient text-white shadow-sm shadow-brand-600/25'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-night-alt dark:text-slate-200 dark:hover:bg-slate-700',
          ].join(' ')}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function FieldCell({
  htmlFor,
  label,
  Icon,
  invalid,
  divided,
  hideIconOnMobile = false,
  className = '',
  children,
}) {
  return (
    <div className={cellClasses({ invalid, divided, className })}>
      <Icon
        className={`h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300 ${
          hideIconOnMobile ? 'hidden sm:block' : ''
        }`}
      />
      <span className="min-w-0 flex-1">
        <label
          htmlFor={htmlFor}
          className="block cursor-pointer text-xs font-medium text-slate-500 dark:text-slate-400"
        >
          {label}
        </label>
        {children}
      </span>
    </div>
  );
}

