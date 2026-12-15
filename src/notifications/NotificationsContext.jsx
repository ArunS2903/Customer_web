import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, unwrap } from '../lib/api';
import { useAuth } from '../auth/AuthContext';
import { useSocket } from '../realtime/SocketContext';

/**
 * The unread badge, and the operations that change it.
 *
 * Only the *count* lives here, not the list: the notifications page owns its
 * own pagination, and keeping a shared list would mean every page that renders
 * the header holds a list it never shows. The count is what the header needs
 * and what has to stay correct across pages.
 *
 * Signed out, the count is zero and nothing is requested - the endpoint needs a
 * session, and a 401 in the console on every visit by a stranger is noise.
 *
 * A failure is swallowed to zero rather than surfaced. A badge is an
 * invitation, not information a customer acts on; an error banner over "we
 * could not count your notifications" would be worse than no badge.
 */

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { onNotification, onBookingUpdate } = useSocket();

  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return 0;
    }

    try {
      const response = await api.get('/notifications/unread-count');
      const next = Number(unwrap(response)?.unreadCount) || 0;
      setUnreadCount(next);
      return next;
    } catch {
      return 0;
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  // A pushed notification bumps the badge straight away rather than waiting
  // for the next page load, and a booking change is re-counted because the
  // backend writes a notification alongside most status transitions.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    return onNotification(() => setUnreadCount((current) => current + 1));
  }, [isAuthenticated, onNotification]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    return onBookingUpdate(() => {
      refreshUnreadCount();
    });
  }, [isAuthenticated, onBookingUpdate, refreshUnreadCount]);

  /**
   * Optimistic, as the app is: the row is drawn read immediately and the count
   * drops, because a tap that does nothing for 400ms reads as broken. The call
   * is idempotent server-side, so a replay is harmless; a genuine failure is
   * reconciled by re-counting rather than by reverting a row the customer has
   * already stopped looking at.
   */
  const markRead = useCallback(
    async (notificationId) => {
      setUnreadCount((current) => Math.max(0, current - 1));
      try {
        await api.post(`/notifications/${notificationId}/read`);
      } catch {
        refreshUnreadCount();
      }
    },
    [refreshUnreadCount]
  );

  const markAllRead = useCallback(async () => {
    const previous = unreadCount;
    setUnreadCount(0);
    try {
      await api.post('/notifications/read-all');
    } catch {
      setUnreadCount(previous);
      throw new Error('Could not mark everything read.');
    }
  }, [unreadCount]);

  const value = useMemo(
    () => ({ unreadCount, refreshUnreadCount, markRead, markAllRead, setUnreadCount }),
    [unreadCount, refreshUnreadCount, markRead, markAllRead]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return (
    useContext(NotificationsContext) || {
      unreadCount: 0,
      refreshUnreadCount: async () => 0,
      markRead: async () => {},
      markAllRead: async () => {},
      setUnreadCount: () => {},
    }
  );
}
