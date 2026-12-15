import axios from 'axios';

/**
 * The single axios instance every page uses.
 *
 * Session handling
 * ----------------
 * This follows the admin panel's `lib/api.js` closely, with one difference
 * that comes from the API itself: the customer refresh endpoint
 * (`POST /auth/refresh-token`) takes the refresh token in the body and sets no
 * cookie, where the admin endpoint uses an httpOnly cookie. So both tokens are
 * held here.
 *
 * They live in `localStorage` rather than `sessionStorage`, because a customer
 * booking a car expects to still be signed in tomorrow - the mobile app keeps
 * its tokens in the device keystore for the same reason. The access token is
 * short-lived (15 minutes by default); the refresh token is one-use and
 * rotates on every refresh, so a copy read out of storage is only useful until
 * the next refresh happens.
 *
 * On a 401 with code TOKEN_EXPIRED or AUTH_REQUIRED the interceptor refreshes
 * once and replays the original request. Concurrent 401s share one in-flight
 * refresh: without that, three parallel requests would each rotate a one-use
 * refresh token and the second and third would present a revoked one, tripping
 * the backend's reuse alarm and signing out a customer who did nothing wrong.
 */

const ACCESS_TOKEN_KEY = 'travels.customer.accessToken';
const REFRESH_TOKEN_KEY = 'travels.customer.refreshToken';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'PP Track';

/** localStorage can throw in private mode, so every access is guarded. */
function readStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key, value) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Non-fatal: the in-memory copy still carries this tab's session.
  }
}

let accessToken = readStored(ACCESS_TOKEN_KEY);
let refreshToken = readStored(REFRESH_TOKEN_KEY);

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  return refreshToken;
}

export function setSession({ accessToken: access, refreshToken: refresh } = {}) {
  accessToken = access || null;
  writeStored(ACCESS_TOKEN_KEY, accessToken);

  // Only overwrite the stored refresh token when the server actually sent one.
  if (refresh !== undefined) {
    refreshToken = refresh || null;
    writeStored(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearSession() {
  accessToken = null;
  refreshToken = null;
  writeStored(ACCESS_TOKEN_KEY, null);
  writeStored(REFRESH_TOKEN_KEY, null);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

/**
 * Called when a refresh fails for good. Set by AuthContext so the app can drop
 * to the login page from anywhere, without this module importing React.
 */
let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
  onSessionExpired = typeof handler === 'function' ? handler : () => {};
}

/** Bare client for the refresh call, so it cannot recurse through the interceptor. */
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

let refreshInFlight = null;

async function performRefresh() {
  if (!refreshToken) {
    const error = new Error('No refresh token stored.');
    error.isMissingRefreshToken = true;
    throw error;
  }

  const { data } = await refreshClient.post('/auth/refresh-token', { refreshToken });
  setSession(data.data);
  return data.data.accessToken;
}

/** One refresh at a time, shared by every caller that is waiting on it. */
function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = performRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    if (!response || !config) return Promise.reject(error);

    const code = response.data?.code;
    const isExpired =
      response.status === 401 && (code === 'TOKEN_EXPIRED' || code === 'AUTH_REQUIRED');

    // `_retried` stops an endless loop when the replayed request 401s again.
    const isRefreshCall = config.url?.includes('/auth/refresh-token');

    if (isExpired && !config._retried && !isRefreshCall) {
      config._retried = true;
      try {
        const fresh = await refreshSession();
        config.headers = { ...config.headers, Authorization: `Bearer ${fresh}` };
        return api(config);
      } catch (refreshError) {
        clearSession();
        onSessionExpired();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export { refreshSession };

/**
 * Normalises any failure into `{ message, code, fields, details, status }`.
 *
 * The backend answers with one envelope for every error
 * ({ success, message, code, details }), so a page never has to inspect an
 * axios error itself - and a network failure or a timeout gets a sentence a
 * person can act on rather than "Network Error".
 *
 * `details` is kept because several booking errors carry data the page shows:
 * `VEHICLE_ALREADY_BOOKED` lists `conflictingDays`, and
 * `BOOKING_STATE_CHANGED` carries the real `bookingStatus`.
 */
export function toApiError(error) {
  if (error?.response) {
    const { status, data } = error.response;
    return {
      status,
      code: data?.code || 'UNKNOWN',
      message: data?.message || 'Something went wrong. Please try again.',
      fields: data?.details?.fields || null,
      details: data?.details || null,
    };
  }

  if (error?.code === 'ECONNABORTED') {
    return {
      status: 0,
      code: 'TIMEOUT',
      message: 'The server took too long to answer. Check your connection and try again.',
      fields: null,
      details: null,
    };
  }

  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message: `Cannot reach the booking service at ${API_BASE_URL}. Check your connection and try again.`,
    fields: null,
    details: null,
  };
}

/** Unwraps the `data` field of the success envelope. */
export function unwrap(response) {
  return response?.data?.data;
}
