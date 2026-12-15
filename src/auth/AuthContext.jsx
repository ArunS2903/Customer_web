import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  api,
  clearSession,
  getAccessToken,
  getRefreshToken,
  refreshSession,
  setSession,
  setSessionExpiredHandler,
  toApiError,
  unwrap,
} from '../lib/api';

/**
 * Holds the signed-in customer and the operations that change it.
 *
 * On mount it resolves whether this browser already has a session, from the
 * stored access token or - after it has expired - from the stored refresh
 * token. Until that answers, `initialising` is true and the router shows a
 * splash rather than flashing the sign-in page at somebody who is in fact
 * signed in, and then losing the booking they were in the middle of.
 *
 * **Being offline is not being signed out.** A network failure during the
 * profile fetch keeps the session and surfaces as `offline`, exactly as the
 * app's `AuthController.bootstrap` does: only an error that actually says the
 * session is finished signs anybody out. Without that rule, a customer on a
 * patchy connection is thrown back to the sign-in page mid-booking.
 */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [initialising, setInitialising] = useState(true);

  const signOutLocally = useCallback(() => {
    clearSession();
    setCustomer(null);
  }, []);

  /**
   * The axios interceptor calls this when a refresh has failed for good. It is
   * registered here rather than in api.js so that module stays React-free.
   */
  useEffect(() => {
    setSessionExpiredHandler(signOutLocally);
    return () => setSessionExpiredHandler(null);
  }, [signOutLocally]);

  const loadMe = useCallback(async () => {
    const response = await api.get('/customers/me');
    const data = unwrap(response);
    setCustomer(data.customer);
    return data.customer;
  }, []);

  // Bootstrap: resolve the session once, at startup.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        if (getAccessToken()) {
          // A stored token may be expired; the interceptor will refresh it.
          await loadMe();
        } else if (getRefreshToken()) {
          // The normal path after a browser restart: the access token is gone
          // but the refresh token outlives it.
          await refreshSession();
          await loadMe();
        }
      } catch (error) {
        if (cancelled) return;

        const normalised = toApiError(error);
        const isNetworkProblem =
          normalised.status === 0 ||
          normalised.code === 'NETWORK_ERROR' ||
          normalised.code === 'TIMEOUT';

        // Keep the session on a network problem; drop it on a real refusal.
        if (!isNetworkProblem) {
          clearSession();
          setCustomer(null);
        }
      } finally {
        /**
         * This must run on every path, or the router shows its splash
         * forever. It is guarded only by `cancelled`, which is scoped to this
         * one effect run - a ref that the cleanup sets false and nothing sets
         * back to true would, under StrictMode's mount / unmount / remount in
         * development, leave the site stuck on "Checking your session".
         */
        if (!cancelled) setInitialising(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadMe]);

  /** Signs in and returns the customer. Throws a normalised error on failure. */
  const login = useCallback(async (body) => {
    try {
      const response = await api.post('/auth/login', body);
      const data = unwrap(response);
      setSession(data);
      setCustomer(data.customer);
      return data.customer;
    } catch (error) {
      throw toApiError(error);
    }
  }, []);

  /**
   * Adopts a session another call produced - registration, an OTP sign-in, or
   * a completed password reset all return the same session shape.
   */
  const adoptSession = useCallback((data) => {
    if (!data?.accessToken) return null;
    setSession(data);
    setCustomer(data.customer);
    return data.customer;
  }, []);

  const logout = useCallback(async () => {
    try {
      // Best-effort: revokes the refresh token server-side.
      await api.post('/auth/logout', { refreshToken: getRefreshToken() || undefined });
    } catch {
      // A failed logout must still clear the browser side, or a customer who
      // asked to sign out stays signed in.
    } finally {
      signOutLocally();
    }
  }, [signOutLocally]);

  const value = useMemo(
    () => ({
      customer,
      initialising,
      isAuthenticated: Boolean(customer),
      login,
      logout,
      adoptSession,
      refreshCustomer: loadMe,
      setCustomer,
    }),
    [customer, initialising, login, logout, adoptSession, loadMe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>.');
  }
  return context;
}
