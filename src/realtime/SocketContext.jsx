import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getAccessToken } from '../lib/api';
import { API_ORIGIN } from '../lib/media';
import { useAuth } from '../auth/AuthContext';

/**
 * Live booking and notification updates, over the backend's Socket.IO server.
 *
 * The app's `SocketService`, with the same three rules:
 *
 *  1. **A socket is an optimisation, never the source of truth.** Every screen
 *     that listens here also loads its data over HTTP and can be refreshed by
 *     hand. If the socket never connects - a proxy that drops websockets, a
 *     corporate network, a deployment with `realtimeUpdates: false` - the site
 *     still works, just without the live nudge.
 *
 *  2. **Failures are silent.** A customer cannot act on "websocket
 *     disconnected", so nothing is shown. Reconnection is left to the client's
 *     own backoff, which is capped so a long outage does not become a
 *     reconnect storm.
 *
 *  3. **The token is passed in the handshake**, not in a query string, because
 *     query strings end up in access logs. An unauthenticated handshake is
 *     rejected by the server, so the socket only exists while signed in.
 *
 * Subscribers register a callback rather than reading state, so an event
 * reaches the open screens without re-rendering every page that merely has the
 * provider above it.
 */

const SocketContext = createContext(null);

/** Events the server emits into the customer's own room. */
const BOOKING_EVENTS = ['booking:created', 'booking:updated', 'booking:cancelled'];

export function SocketProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const socketRef = useRef(null);
  const bookingListeners = useRef(new Set());
  const notificationListeners = useRef(new Set());
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const token = getAccessToken();
    if (!token) return undefined;

    const socket = io(API_ORIGIN, {
      // Websocket only, as the app does: the polling fallback would reconnect
      // every 25 seconds against an endpoint that may be behind a proxy which
      // strips the upgrade, which is worse than no realtime at all.
      transports: ['websocket'],
      auth: { token },
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionDelayMax: 15000,
      // The handshake carries a 15-minute access token. When it has expired the
      // server refuses, and the next sign-in or refresh remounts this effect
      // with a fresh one - so retrying forever is correct and cheap.
      reconnectionAttempts: Infinity,
      timeout: 10000,
    });

    socketRef.current = socket;

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => setIsConnected(false));

    BOOKING_EVENTS.forEach((event) => {
      socket.on(event, (payload) => {
        const booking = payload?.booking || payload;
        if (!booking?.id) return;
        bookingListeners.current.forEach((listener) => {
          try {
            listener(booking, event);
          } catch {
            // One bad listener must not stop the others.
          }
        });
      });
    });

    socket.on('notification:new', (payload) => {
      const notification = payload?.notification || payload;
      notificationListeners.current.forEach((listener) => {
        try {
          listener(notification);
        } catch {
          // As above.
        }
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    };
    // Re-running on the token itself would tear the socket down on every
    // 15-minute refresh; the connection survives a refresh because the server
    // only checks the token at handshake time.
  }, [isAuthenticated]);

  /** Returns its own unsubscribe, so an effect can return it directly. */
  const onBookingUpdate = useCallback((listener) => {
    bookingListeners.current.add(listener);
    return () => bookingListeners.current.delete(listener);
  }, []);

  const onNotification = useCallback((listener) => {
    notificationListeners.current.add(listener);
    return () => notificationListeners.current.delete(listener);
  }, []);

  /**
   * Joins `booking:<id>`, for the detail screen.
   *
   * Re-emitted on every reconnect, because room membership does not survive a
   * dropped connection - without this, a booking page open through a brief
   * network blip would go quiet for good.
   */
  const subscribeToBooking = useCallback((bookingId) => {
    if (!bookingId) return () => {};

    const join = () => socketRef.current?.emit('booking:subscribe', { bookingId });
    join();
    socketRef.current?.on('connect', join);

    return () => {
      socketRef.current?.off('connect', join);
      socketRef.current?.emit('booking:unsubscribe', { bookingId });
    };
  }, []);

  const value = useMemo(
    () => ({ isConnected, onBookingUpdate, onNotification, subscribeToBooking }),
    [isConnected, onBookingUpdate, onNotification, subscribeToBooking]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return (
    useContext(SocketContext) || {
      isConnected: false,
      onBookingUpdate: () => () => {},
      onNotification: () => () => {},
      subscribeToBooking: () => () => {},
    }
  );
}

/** Calls `listener` whenever any of this customer's bookings changes. */
export function useBookingUpdates(listener) {
  const { onBookingUpdate } = useSocket();
  const saved = useRef(listener);
  saved.current = listener;

  useEffect(
    () => onBookingUpdate((booking, event) => saved.current?.(booking, event)),
    [onBookingUpdate]
  );
}
