/**
 * Display helpers. Everything here is presentation only - no money is ever
 * recomputed in the browser, because the backend is the authority on every
 * rate, day count and total (see `backend/src/services/hire.service.js`).
 *
 * Mirrors the app's `lib/core/utils/formatters.dart`, including the cases that
 * read badly if done naively.
 */

const DATE_TIME = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const DATE_ONLY = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const TIME_ONLY = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const WEEKDAY_DATE = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
/** `14 Mar` - a date inside the current year, where the year is noise. */
const DAY_MONTH = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export function formatDateTime(value) {
  const date = toDate(value);
  return date ? DATE_TIME.format(date) : '--';
}

export function formatDate(value) {
  const date = toDate(value);
  return date ? DATE_ONLY.format(date) : '--';
}

export function formatTime(value) {
  const date = toDate(value);
  return date ? TIME_ONLY.format(date) : '--';
}

/** "Fri, 12 Dec" - for the date chips on the booking card. */
export function formatWeekdayDate(value) {
  const date = toDate(value);
  return date ? WEEKDAY_DATE.format(date) : '--';
}

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Money, using the symbol the backend sent with the amount rather than a
 * locale guess - every quote and fare breakdown carries its own
 * `currencySymbol`.
 *
 * A whole number prints without decimals, matching the app: "₹2,200", not
 * "₹2,200.00".
 */
export function formatMoney(amount, symbol = '₹') {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${symbol}0`;
  const isWhole = Number.isInteger(value);
  return `${symbol}${value.toLocaleString(undefined, {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "1 day" / "4 days" - never "1 days". */
export function formatDays(days) {
  const value = Number(days);
  if (!Number.isFinite(value) || value <= 0) return '--';
  return value === 1 ? '1 day' : `${value} days`;
}

/** "12.5 km", or "850 m" below a kilometre - "0.9 km" reads as nothing. */
export function formatDistance(km) {
  const value = Number(km);
  if (!Number.isFinite(value) || value <= 0) return '--';
  if (value < 1) return `${Math.round(value * 1000)} m`;
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} km`;
}

/** "1 hr 5 min" / "45 min". */
export function formatDuration(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return '--';
  const hours = Math.floor(value / 60);
  const mins = Math.round(value % 60);
  if (!hours) return `${mins} min`;
  if (!mins) return `${hours} hr`;
  return `${hours} hr ${mins} min`;
}

export function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : '0';
}

/** "3 minutes ago" / "in 2 hours", falling back to an absolute date past a week. */
export function formatRelative(value) {
  const date = toDate(value);
  if (!date) return '--';

  const diffMs = date.getTime() - Date.now();
  const absSeconds = Math.abs(diffMs) / 1000;

  if (absSeconds < 45) return 'just now';
  if (absSeconds > 7 * 24 * 60 * 60) return DATE_ONLY.format(date);

  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const units = [
    ['day', 24 * 60 * 60],
    ['hour', 60 * 60],
    ['minute', 60],
    ['second', 1],
  ];

  for (const [unit, seconds] of units) {
    if (absSeconds >= seconds) {
      return rtf.format(Math.round(diffMs / 1000 / seconds), unit);
    }
  }
  return 'just now';
}

/**
 * `45s` / `2m 05s`, matching the app's `Formatters.countdown`.
 *
 * Not `mm:ss`: a bare `0:45` next to a "Resend in" label reads as a clock time
 * rather than a wait, and the app settled this already.
 */
export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (safe <= 0) return '0s';
  if (safe < 60) return `${safe}s`;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

/** "+91 98765 43210" - the stored E.164 number, grouped so it can be read. */
export function formatPhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return '--';

  const match = raw.match(/^\+(\d{1,3})(\d{10})$/);
  if (!match) return raw;

  const [, country, national] = match;
  return `+${country} ${national.slice(0, 5)} ${national.slice(5)}`;
}

/** First line of an address, for one-line rows. */
export function shortAddress(address) {
  const value = String(address || '').trim();
  if (!value) return '--';
  const comma = value.indexOf(',');
  return comma > 0 ? value.slice(0, comma).trim() : value;
}

/** Everything after the first line. */
export function addressDetail(address) {
  const value = String(address || '').trim();
  const comma = value.indexOf(',');
  return comma > 0 && comma + 1 < value.length ? value.slice(comma + 1).trim() : '';
}

/** `AB` from "Asha Babu", for the avatar - one letter from a single name. */
export function initialsOf(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * `Today, 3:40 pm` / `Yesterday, 9:15 am` / `14 Mar, 9:15 am`, matching the
 * app's `Formatters.relativeDateTime`.
 *
 * Used where the exact year is noise - a booking list, a notification feed -
 * and distinct from `formatRelative`, which counts elapsed time instead.
 */
export function formatRelativeDateTime(value) {
  const date = toDate(value);
  if (!date) return '--';

  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDifference = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

  const time = TIME_ONLY.format(date);
  if (dayDifference === 0) return `Today, ${time}`;
  if (dayDifference === 1) return `Yesterday, ${time}`;
  if (dayDifference === -1) return `Tomorrow, ${time}`;

  if (date.getFullYear() === now.getFullYear()) return `${DAY_MONTH.format(date)}, ${time}`;
  return `${DATE_ONLY.format(date)}, ${time}`;
}

/** `Now` when nothing is scheduled, otherwise `Fri, 12 Dec, 9:15 am`. */
export function formatScheduledAt(value) {
  const date = toDate(value);
  if (!date) return 'Now';
  return `${WEEKDAY_DATE.format(date)}, ${TIME_ONLY.format(date)}`;
}

/** First name, for greetings. `there` when we have no name at all. */
export function firstNameOf(fullName) {
  const trimmed = String(fullName || '').trim();
  if (!trimmed) return 'there';
  const space = trimmed.indexOf(' ');
  return space > 0 ? trimmed.slice(0, space) : trimmed;
}

/** `1 min away`, for a driver ETA. `Checking` while we have no figure. */
export function formatEta(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value)) return 'Checking';
  const rounded = Math.round(value);
  return rounded <= 1 ? '1 min away' : `${rounded} min away`;
}
