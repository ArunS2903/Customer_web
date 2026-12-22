/**
 * Form validators and phone normalisation.
 *
 * These mirror the app's `lib/core/utils/validators.dart`, which in turn
 * mirrors the backend's rules, so a customer gets instant feedback. They are
 * never the enforcement point: the server validates everything again, and a
 * server-side field error is always shown in preference to one of these.
 */

const DIGITS_ONLY = /\D/g;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[\p{L}\p{M}\s.'-]+$/u;

export function validateNamePart(value, label) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return `Enter your ${label}.`;
  if (trimmed.length > 80) return 'Please use 80 characters or fewer.';
  if (!NAME_PATTERN.test(trimmed)) {
    return 'Use letters, spaces, apostrophes and hyphens only.';
  }
  return null;
}

export function validateFullName(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Enter your full name.';
  if (trimmed.length < 2) return 'That name looks too short.';
  if (trimmed.length > 80) return 'Please use 80 characters or fewer.';
  if (!NAME_PATTERN.test(trimmed)) {
    return 'Use letters, spaces, apostrophes and hyphens only.';
  }
  return null;
}

export function validatePhone(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Enter your mobile number.';

  const digits = trimmed.replace(DIGITS_ONLY, '');
  if (digits.length < 10) return 'Enter all 10 digits of your mobile number.';
  if (!trimmed.startsWith('+') && digits.length > 12) return 'That number has too many digits.';
  if (digits.length > 15) return 'That number has too many digits.';
  return null;
}

export function validateEmail(value, { optional = false } = {}) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return optional ? null : 'Enter your email address.';
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address.';
  if (trimmed.length > 160) return 'That email address is too long.';
  return null;
}

/** Same policy as the backend: 8+ characters, at least one letter and digit. */
export function validatePassword(value) {
  const password = String(value || '');
  if (!password) return 'Enter a password.';
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 128) return 'Use 128 characters or fewer.';
  if (!/[A-Za-z]/.test(password)) return 'Include at least one letter.';
  if (!/\d/.test(password)) return 'Include at least one number.';
  return null;
}

/** For a sign-in field, where we must not hint at the stored password's shape. */
export function validatePasswordPresent(value) {
  return String(value || '') ? null : 'Enter your password.';
}

export function validateConfirmPassword(value, original) {
  if (!String(value || '')) return 'Re-enter your password.';
  if (value !== original) return 'Passwords do not match.';
  return null;
}

/**
 * The name on a saved address, mirroring the app's `Validators.addressLabel`
 * and the backend's 40-character cap.
 */
export function validateAddressLabel(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Give this address a name.';
  if (trimmed.length > 40) return 'Use 40 characters or fewer.';
  return null;
}

export function validateOtp(value, length = 6) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Enter the code we sent you.';
  if (trimmed.length !== length) return `Enter all ${length} digits.`;
  if (/\D/.test(trimmed)) return 'The code is digits only.';
  return null;
}

/**
 * The combined "mobile number or email" sign-in field. Validates whichever it
 * looks like, so one field can accept both.
 */
export function validateIdentifier(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return 'Enter your mobile number or email address.';
  return looksLikeEmail(trimmed) ? validateEmail(trimmed) : validatePhone(trimmed);
}

/**
 * Phone normalisation matching `backend/src/utils/phone.js` and the app's
 * `Validators.normalizePhone`, so the number the customer typed and the number
 * the account is keyed on can never diverge - which is the difference between
 * "wrong password" and an OTP that goes to a number nobody owns.
 */
export function normalizePhone(raw, countryCode = '+91') {
  const trimmed = String(raw || '')
    .trim()
    .replace(/[\s()\-.]/g, '');
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(DIGITS_ONLY, '');

  if (!digits) return String(raw || '').trim();
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `${countryCode}${digits}`;
  if (digits.length > 10 && digits.startsWith('0')) {
    return `${countryCode}${digits.replace(/^0+/, '')}`;
  }
  return `+${digits}`;
}

/** True when the string looks like an email rather than a phone number. */
export function looksLikeEmail(value) {
  return String(value || '').includes('@');
}

/**
 * Builds the identifier part of a request body from whatever the customer
 * typed into a combined field, exactly as the app's
 * `AuthRepository.identifierBody` does.
 */
export function identifierBody(identifier) {
  const trimmed = String(identifier || '').trim();
  if (looksLikeEmail(trimmed)) return { email: trimmed.toLowerCase() };
  return { phone: normalizePhone(trimmed) };
}

/**
 * The UTR from a UPI receipt, mirroring the backend's `paymentReferenceSchema`:
 * 6-30 characters, letters and digits only.
 */
export function validateTransactionId(value) {
  const trimmed = String(value || '')
    .trim()
    .toUpperCase();
  if (!trimmed) return 'Enter the reference number from your payment receipt.';
  if (trimmed.length < 6) return 'That reference looks too short. Check your receipt.';
  if (trimmed.length > 30) return 'That reference looks too long. Check your receipt.';
  if (!/^[A-Za-z0-9]+$/.test(trimmed)) {
    return 'The reference should contain only letters and numbers.';
  }
  return null;
}

/**
 * Rejects the uninitialised coordinate pair, which otherwise reaches the
 * backend as a journey to the Gulf of Guinea. Mirrors
 * `Place.hasValidCoordinates` in the app.
 */
export function hasValidCoordinates(place) {
  if (!place) return false;
  const { latitude, longitude } = place;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (latitude === 0 && longitude === 0) return false;
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

/**
 * True when two places are close enough to be the same spot (~30 m), so the
 * site does not offer a drop-off that is where the car is being collected.
 * Mirrors `Place.isSameLocationAs`.
 */
export function isSameLocation(a, b, toleranceMetres = 30) {
  if (!a || !b) return false;

  const earthRadiusMetres = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const distance = 2 * earthRadiusMetres * Math.asin(Math.min(1, Math.sqrt(h)));

  return distance <= toleranceMetres;
}
