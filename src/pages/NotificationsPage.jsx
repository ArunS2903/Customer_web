import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, toApiError, unwrap } from '../lib/api';
import { notificationTone } from '../lib/constants';
import { formatRelativeDateTime } from '../lib/format';
import { useNotifications } from '../notifications/NotificationsContext';
import { useSocket } from '../realtime/SocketContext';
import { Alert, EmptyState, ErrorState } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, PageHeader } from '../components/ui/Card';
import { SectionSpinner, SkeletonRows } from '../components/ui/Spinner';

const PAGE_SIZE = 20;

/**
 * Everything the operator has told this customer.
 *
 * Paginated the way the app's `NotificationListController` is: pages of 20,
 * appended as the list is scrolled, with the next page requested a little
 * before the bottom so the join is not visible. `hasMore` comes from the
 * server rather than being inferred from a short page.
 *
 * Opening a notification marks it read optimistically - the row loses its tint
 * at once and the badge drops - because a tap that waits on a round trip reads
 * as broken. The call is idempotent, so a replay costs nothing.
 *
 * A new notification pushed over the socket is prepended live, which is the
 * whole point of having the socket: a customer sitting on this page while
 * their driver is assigned should not have to reload to find out.
 */
export function NotificationsPage() {
  const { markRead, markAllRead, refreshUnreadCount, setUnreadCount } = useNotifications();
  const { onNotification } = useSocket();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [markAllError, setMarkAllError] = useState(null);

  const loadPage = useCallback(
    async (requestedPage, { append }) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError(null);

      try {
        const response = await api.get('/notifications', {
          params: { page: requestedPage, limit: PAGE_SIZE },
        });
        const data = unwrap(response);

        setItems((current) =>
          append ? dedupeById([...current, ...(data.items || [])]) : data.items || []
        );
        setPage(data.page || requestedPage);
        setHasMore(Boolean(data.hasMore));

        // The list call carries the authoritative count, so the badge is
        // corrected here rather than by a second request.
        if (typeof data.unreadCount === 'number') setUnreadCount(data.unreadCount);
      } catch (caught) {
        setError(toApiError(caught));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [setUnreadCount]
  );

  useEffect(() => {
    loadPage(1, { append: false });
  }, [loadPage]);

  // Live arrivals go to the top of the list that is already on screen.
  useEffect(
    () =>
      onNotification((notification) => {
        if (!notification?.id) return;
        setItems((current) => dedupeById([notification, ...current]));
      }),
    [onNotification]
  );

  /**
   * The next page is fetched when this sentinel comes into view, a little
   * before the bottom - the web equivalent of the app's
   * `maxScrollExtent - 300` trigger.
   */
  const sentinelRef = useRef(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading || loadingMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadPage(page + 1, { append: true });
      },
      { rootMargin: '300px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, loadPage]);

  async function handleOpen(notification) {
    if (notification.isRead) return;
    setItems((current) =>
      current.map((item) =>
        item.id === notification.id
          ? { ...item, isRead: true, readAt: new Date().toISOString() }
          : item
      )
    );
    await markRead(notification.id);
  }

  async function handleMarkAll() {
    setMarkingAll(true);
    setMarkAllError(null);
    const snapshot = items;

    setItems((current) => current.map((item) => ({ ...item, isRead: true })));

    try {
      await markAllRead();
    } catch (caught) {
      setItems(snapshot);
      setMarkAllError(caught.message);
      refreshUnreadCount();
    } finally {
      setMarkingAll(false);
    }
  }

  const hasUnread = items.some((item) => !item.isRead);

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Booking confirmations, driver details and payment updates from the operator."
        action={
          hasUnread ? (
            <Button
              variant="secondary"
              size="sm"
              loading={markingAll}
              loadingLabel="Marking"
              onClick={handleMarkAll}
            >
              Mark all read
            </Button>
          ) : null
        }
      />

      {markAllError ? (
        <Alert tone="error" className="mb-4" onDismiss={() => setMarkAllError(null)}>
          {markAllError}
        </Alert>
      ) : null}

      {loading ? (
        <Card>
          <SkeletonRows rows={5} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={error.message} onRetry={() => loadPage(1, { append: false })} />
        </Card>
      ) : items.length ? (
        <>
          <Card padded={false}>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((notification) => (
                <li key={notification.id}>
                  <NotificationRow notification={notification} onOpen={handleOpen} />
                </li>
              ))}
            </ul>
          </Card>

          <div ref={sentinelRef} aria-hidden="true" className="h-px" />

          {loadingMore ? <SectionSpinner label="Loading more" /> : null}

          {!hasMore && items.length > PAGE_SIZE ? (
            <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
              That is everything.
            </p>
          ) : null}
        </>
      ) : (
        <Card>
          <EmptyState
            title="Nothing yet"
            description="Updates about your bookings will appear here - when one is confirmed, when a driver is assigned, and when a payment is verified."
            action={<Button to="/">Book a vehicle</Button>}
            icon={<BellIcon />}
          />
        </Card>
      )}
    </>
  );
}

const TONE_ACCENTS = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200',
  blue: 'bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-200',
  green: 'bg-green-50 text-green-600 dark:bg-green-900/40 dark:text-green-200',
  red: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-200',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-200',
  slate: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};

function NotificationRow({ notification, onOpen }) {
  const tone = notificationTone(notification.type);
  const accent = TONE_ACCENTS[tone] || TONE_ACCENTS.slate;
  const isUnread = !notification.isRead;

  const body = (
    <div className="flex gap-3">
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${accent}`}
        aria-hidden="true"
      >
        <TypeIcon type={notification.type} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p
            className={`text-sm ${
              isUnread
                ? 'font-semibold text-ink dark:text-white'
                : 'font-medium text-ink-soft dark:text-slate-200'
            }`}
          >
            {notification.title}
          </p>
          {isUnread ? (
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600"
              aria-label="Unread"
            />
          ) : null}
        </div>

        {notification.body ? (
          <p className="mt-0.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
            {notification.body}
          </p>
        ) : null}

        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
          {formatRelativeDateTime(notification.createdAt)}
          {notification.data?.bookingCode ? ` · ${notification.data.bookingCode}` : ''}
        </p>

        {notification.bookingId ? (
          <span className="mt-1.5 inline-block text-xs font-semibold text-brand-700 dark:text-brand-300">
            View booking &rarr;
          </span>
        ) : null}
      </div>
    </div>
  );

  const padding = `block w-full p-4 text-left transition ${
    isUnread ? 'bg-brand-50/60 dark:bg-brand-900/20' : ''
  }`;

  // A notification that names a booking is a link to it; one that does not is
  // a button whose only job is to mark it read.
  if (notification.bookingId) {
    return (
      <Link
        to={`/bookings/${notification.bookingId}`}
        onClick={() => onOpen(notification)}
        className={`${padding} hover:bg-slate-50 dark:hover:bg-slate-800/60`}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={`${padding} hover:bg-slate-50 dark:hover:bg-slate-800/60`}
    >
      {body}
    </button>
  );
}

/** The socket can re-deliver what a page fetch already returned. */
function dedupeById(list) {
  const seen = new Set();
  return list.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function TypeIcon({ type }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', className: 'h-5 w-5' };

  if (type === 'driver_assigned' || type === 'driver_arrived') {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'payment') {
    return (
      <svg {...common}>
        <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M2.5 10h19" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }

  if (type === 'booking_cancelled') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9 9l6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'trip_completed') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="m8.5 12 2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'promotion') {
    return (
      <svg {...common}>
        <path
          d="m12 3 2.6 5.5 6 .8-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9.3l6-.8L12 3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (type === 'account') {
    return (
      <svg {...common}>
        <path
          d="M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6l7-2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return <BellIcon />;
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M6.5 10a5.5 5.5 0 0 1 11 0c0 3.2.8 4.7 1.5 5.5H5c.7-.8 1.5-2.3 1.5-5.5ZM10 18.5a2 2 0 0 0 4 0"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
