import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { newIdempotencyKey } from '../lib/idempotency';
import { HIRE_LIMITS, PAYMENT_METHOD } from '../lib/constants';
import { hasValidCoordinates, isSameLocation } from '../lib/validators';

/**
 * The booking being composed: the dates, where the car is going, which car,
 * and how it is being paid for.
 *
 * This is the web counterpart of the app's `BookingDraftController`, and it
 * keeps the same rules, because they are what make the flow correct rather
 * than merely convenient:
 *
 *   * **Dates come first.** Which vehicles exist at all depends on the dates,
 *     so asking for a car before a date would mean offering cars that cannot
 *     be had.
 *   * **Changing the dates clears the vehicle and its quote.** A car chosen
 *     for the 12th is not necessarily free on the 19th, and carrying the
 *     selection across a date change would let somebody reach the confirmation
 *     screen holding a booking the server will refuse.
 *   * **The idempotency key is minted when a vehicle is chosen**, at the point
 *     the customer commits to a specific car and price, and is reused across
 *     every retry of that attempt. Going back and choosing differently starts
 *     a new attempt with a new key.
 *   * **No price is ever computed here.** Every rate, day count and total
 *     comes from `POST /bookings/quote`; the day count below only labels the
 *     pickers before a quote exists.
 *
 * It is held in one context rather than passed between routes so the flow
 * survives a re-render, a back-navigation, or a reload - and mirrored into
 * `sessionStorage` so a mid-booking refresh does not lose the draft, including
 * the idempotency key that stops a resubmission creating a second booking.
 */

const STORAGE_KEY = 'travels.customer.bookingDraft';
const LAST_PAYMENT_METHOD_KEY = 'travels.customer.lastPaymentMethod';

/** A quote older than this is refreshed before the booking is submitted. */
export const QUOTE_FRESHNESS_MS = 3 * 60 * 1000;

const EMPTY_DRAFT = {
  pickup: null,
  destination: null,
  /** ISO 8601 strings, so the draft survives JSON round-tripping. */
  startAt: null,
  endAt: null,
  vehicle: null,
  quote: null,
  paymentMethod: PAYMENT_METHOD.CASH,
  specialInstructions: '',
  idempotencyKey: null,
  quotedAt: null,
};

const BookingDraftContext = createContext(null);

// --- Date helpers -----------------------------------------------------------

/** `YYYY-MM-DD` from local date parts, never from `toISOString` - that shifts
 *  the date by the UTC offset and lands on the wrong day. */
export function toDateInputValue(date) {
  const local = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(local.getTime())) return '';
  const month = String(local.getMonth() + 1).padStart(2, '0');
  const day = String(local.getDate()).padStart(2, '0');
  return `${local.getFullYear()}-${month}-${day}`;
}

/** `HH:MM` from local time parts, for an `<input type="time">`. */
export function toTimeInputValue(date) {
  const local = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(local.getTime())) return '';
  return `${String(local.getHours()).padStart(2, '0')}:${String(local.getMinutes()).padStart(
    2,
    '0'
  )}`;
}

/** A local Date from the two input values. */
export function fromDateAndTime(dateValue, timeValue = '09:00') {
  const [year, month, day] = String(dateValue || '').split('-').map(Number);
  const [hour, minute] = String(timeValue || '09:00').split(':').map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day, hour || 0, minute || 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * The earliest pickup the server will accept, with the app's 30-minute buffer.
 *
 * The backend forgives a start up to `START_GRACE_MINUTES` in the past, so
 * this is deliberately stricter than the server: a customer should not be able
 * to pick a time that is about to become invalid while they finish the form.
 */
export function earliestPickup(now = new Date()) {
  return new Date(now.getTime() + HIRE_LIMITS.PICKUP_BUFFER_MINUTES * 60 * 1000);
}

/**
 * 09:00 for a future date, but never a time today that has already passed -
 * mirrors `BookingInformationCard.pickupStartAtForDate` in the app.
 */
export function defaultPickupForDate(dateValue, now = new Date()) {
  const nineAm = fromDateAndTime(dateValue, '09:00');
  if (!nineAm) return null;

  const floor = earliestPickup(now);
  const isToday = toDateInputValue(now) === toDateInputValue(nineAm);

  if (isToday && nineAm <= floor) return floor;
  return nineAm;
}

/**
 * A valid same-day return after `startAt`: 23:59 the same day, or +30 minutes
 * for a late-night pickup. Mirrors `defaultEndAtForStart` in the app.
 */
export function defaultReturnForStart(startAt) {
  const start = startAt instanceof Date ? startAt : new Date(startAt);
  const endOfDay = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
    23,
    59,
    0,
    0
  );
  return endOfDay > start ? endOfDay : new Date(start.getTime() + 30 * 60 * 1000);
}

/**
 * Billable days, mirroring `billableDays` in the backend's hire service and
 * `HirePeriod.days` in the app - including the same 15-minute grace, so the
 * count shown while the customer moves the dates matches the one the server
 * quotes back.
 *
 * Only ever used as a label before a quote exists. The charged figure is
 * always `quote.days`.
 */
export function billableDays(startAt, endAt) {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;

  const elapsedMs = end - start;
  if (elapsedMs <= 0) return 1;

  const chargeableMs = elapsedMs - 15 * 60 * 1000;
  if (chargeableMs <= 0) return 1;

  const days = Math.ceil(chargeableMs / (24 * 60 * 60 * 1000));
  return Math.min(Math.max(days, 1), HIRE_LIMITS.MAX_DAYS);
}

// --- Persistence ------------------------------------------------------------

function readStoredDraft() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...EMPTY_DRAFT, ...parsed } : EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
}

function writeStoredDraft(draft) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Non-fatal: the in-memory draft still carries the booking.
  }
}

function readLastPaymentMethod() {
  try {
    return window.localStorage.getItem(LAST_PAYMENT_METHOD_KEY);
  } catch {
    return null;
  }
}

function writeLastPaymentMethod(method) {
  try {
    window.localStorage.setItem(LAST_PAYMENT_METHOD_KEY, method);
  } catch {
    // Non-fatal.
  }
}

// --- Provider ---------------------------------------------------------------

export function BookingDraftProvider({ children }) {
  const [draft, setDraft] = useState(readStoredDraft);

  useEffect(() => {
    writeStoredDraft(draft);
  }, [draft]);

  const setPickup = useCallback((pickup) => {
    // The pickup does not affect availability or price - a hire is billed by
    // the day - so the chosen vehicle survives a change of address.
    setDraft((current) => ({ ...current, pickup }));
  }, []);

  const setDestination = useCallback((destination) => {
    setDraft((current) => ({ ...current, destination }));
  }, []);

  const swapEnds = useCallback(() => {
    setDraft((current) =>
      current.pickup && current.destination
        ? { ...current, pickup: current.destination, destination: current.pickup }
        : current
    );
  }, []);

  /**
   * Sets the hire period, clearing the vehicle and its quote.
   *
   * That clearing is the important rule in this module - see the note at the
   * top. The payment method, instructions and addresses are kept, because none
   * of them depends on the dates.
   */
  const setPeriod = useCallback((startAt, endAt) => {
    const startIso = startAt instanceof Date ? startAt.toISOString() : startAt;
    const endIso = endAt instanceof Date ? endAt.toISOString() : endAt;

    setDraft((current) => {
      if (current.startAt === startIso && current.endAt === endIso) return current;

      return {
        ...current,
        startAt: startIso,
        endAt: endIso,
        vehicle: null,
        quote: null,
        idempotencyKey: null,
        quotedAt: null,
      };
    });
  }, []);

  /**
   * Chooses a vehicle and starts a booking attempt.
   *
   * The idempotency key is minted here, at the point the customer commits to a
   * specific car and price, so every retry of *this* booking shares a key.
   */
  const selectVehicle = useCallback((vehicle, quote = null) => {
    setDraft((current) => ({
      ...current,
      vehicle,
      quote,
      quotedAt: quote ? new Date().toISOString() : null,
      idempotencyKey: newIdempotencyKey(),
    }));
  }, []);

  /**
   * Refreshes the quote in place, keeping the same idempotency key because it
   * is still the same booking attempt. The quote carries the vehicle as the
   * server currently has it, which is more current than whatever the list
   * returned.
   */
  const refreshQuote = useCallback((quote) => {
    setDraft((current) => ({
      ...current,
      quote,
      vehicle: quote?.vehicle || current.vehicle,
      quotedAt: new Date().toISOString(),
    }));
  }, []);

  const clearVehicle = useCallback(() => {
    setDraft((current) => ({
      ...current,
      vehicle: null,
      quote: null,
      idempotencyKey: null,
      quotedAt: null,
    }));
  }, []);

  const setPaymentMethod = useCallback((method) => {
    writeLastPaymentMethod(method);
    setDraft((current) => ({ ...current, paymentMethod: method }));
  }, []);

  const setSpecialInstructions = useCallback((instructions) => {
    setDraft((current) => ({ ...current, specialInstructions: instructions || '' }));
  }, []);

  /**
   * Called after a booking is created, so the next one starts clean while the
   * pickup - usually where the customer is - is kept.
   */
  const reset = useCallback(({ keepPickup = true } = {}) => {
    setDraft((current) => ({ ...EMPTY_DRAFT, pickup: keepPickup ? current.pickup : null }));
  }, []);

  /**
   * Restores the method used last time, if it is still one the operator offers.
   * A remembered `Card` from an older build must not be restored into a form
   * that can only submit GPay or Cash.
   */
  const restoreLastPaymentMethod = useCallback((offered) => {
    const remembered = readLastPaymentMethod();
    if (!remembered || !offered?.includes(remembered)) return;
    setDraft((current) =>
      current.paymentMethod === remembered ? current : { ...current, paymentMethod: remembered }
    );
  }, []);

  const derived = useMemo(() => {
    const hasPeriod = Boolean(
      draft.startAt && draft.endAt && new Date(draft.endAt) > new Date(draft.startAt)
    );

    const hasRoute =
      hasValidCoordinates(draft.pickup) && hasValidCoordinates(draft.destination);

    const endsDiffer =
      hasRoute && !isSameLocation(draft.pickup, draft.destination);

    const isReadyToSearch = hasPeriod && hasRoute && endsDiffer;

    const isQuoteStale = draft.quotedAt
      ? Date.now() - new Date(draft.quotedAt).getTime() > QUOTE_FRESHNESS_MS
      : true;

    return {
      hasPeriod,
      hasRoute,
      /** True when the two ends are the same spot, so the UI can say so. */
      endsAreSame: hasRoute && !endsDiffer,
      isReadyToSearch,
      /** The quote must say the vehicle is still free - a stale "available" is not enough. */
      isReadyToConfirm:
        isReadyToSearch && Boolean(draft.vehicle) && Boolean(draft.quote?.isAvailable),
      isQuoteStale,
      /** Shown while the customer picks dates; the charged figure is `quote.days`. */
      days: draft.quote?.hire?.days ?? (hasPeriod ? billableDays(draft.startAt, draft.endAt) : 0),
    };
  }, [draft]);

  const value = useMemo(
    () => ({
      draft,
      ...derived,
      setPickup,
      setDestination,
      swapEnds,
      setPeriod,
      selectVehicle,
      refreshQuote,
      clearVehicle,
      setPaymentMethod,
      setSpecialInstructions,
      restoreLastPaymentMethod,
      reset,
    }),
    [
      draft,
      derived,
      setPickup,
      setDestination,
      swapEnds,
      setPeriod,
      selectVehicle,
      refreshQuote,
      clearVehicle,
      setPaymentMethod,
      setSpecialInstructions,
      restoreLastPaymentMethod,
      reset,
    ]
  );

  return <BookingDraftContext.Provider value={value}>{children}</BookingDraftContext.Provider>;
}

export function useBookingDraft() {
  const context = useContext(BookingDraftContext);
  if (!context) {
    throw new Error('useBookingDraft must be used inside a <BookingDraftProvider>.');
  }
  return context;
}
