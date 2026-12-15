import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useNotifications } from '../../notifications/NotificationsContext';
import { useTheme } from '../../theme/ThemeContext';
import { APP_NAME } from '../../lib/api';
import { initialsOf } from '../../lib/format';
import { HelpSheet } from '../HelpSheet';
import {
  BellIcon,
  CalendarIcon,
  CarIcon,
  GiftIcon,
  HomeIcon,
  SupportIcon,
} from '../icons';
import { Container } from './Container';
import { SiteFooter } from './SiteFooter';
import { LogoLockup, LogoMark } from './Logo';

/**
 * The frame every page sits in: a header, the page, and a footer.
 *
 * Responsive shape, mirroring the app: on a wide screen the links sit in the
 * header as a pill group; on a phone they move into a bottom bar, which is
 * where the app puts them and where a thumb can reach. The bottom bar is
 * `lg:hidden` and the header links are `hidden lg:flex`, so only one is ever
 * rendered.
 *
 * **The home page is full bleed and every other page is not.** Home is a stack
 * of bands whose backgrounds run edge to edge and which line their contents up
 * on `Container` themselves; a booking form or a profile page is reading
 * material and gets a narrower, centred column, because a seven-field form
 * stretched across 1400px is harder to use, not easier.
 */

const NAV_ITEMS = [
  { to: '/', label: 'Book a Cab', exact: true, icon: HomeIcon },
  { to: '/vehicles', label: 'Our Fleet', icon: CarIcon },
  { to: '/bookings', label: 'My Bookings', icon: CalendarIcon, requiresAuth: true },
  { to: '/#offers', label: 'Offers', icon: GiftIcon, hash: true },
  { to: '/support', label: 'Help', icon: SupportIcon },
];

export function SiteShell() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [helpOpen, setHelpOpen] = useState(false);

  const items = NAV_ITEMS.filter((item) => !item.requiresAuth || isAuthenticated);
  const isHome = location.pathname === '/';

  // A `Link` to a hash changes the URL but does not scroll; the router has no
  // opinion about fragments. Without this, "Offers" would appear to do nothing
  // for anybody already on the home page.
  useEffect(() => {
    if (!location.hash) return;

    // `querySelector` throws on a fragment that is not a valid selector - and
    // a hash is user-supplied, straight off the address bar. An unparseable
    // one means "no such section", not "break the router".
    let target = null;
    try {
      target = document.querySelector(location.hash);
    } catch {
      return;
    }
    if (!target) return;

    target.scrollIntoView({
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'start',
    });
  }, [location.hash, location.pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Keyboard users land here first; the bottom nav makes the page long. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-700 focus:shadow-lg dark:focus:bg-night-surface dark:focus:text-brand-300"
      >
        Skip to content
      </a>

      <SiteHeader items={items} />

      {/* The bottom padding clears the mobile nav bar. */}
      <main
        id="main"
        className={
          isHome
            ? 'flex-1 pb-24 lg:pb-12'
            : 'mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-12'
        }
      >
        <Outlet />
      </main>

      <SiteFooter onOpenHelp={() => setHelpOpen(true)} />
      <MobileNav items={items} />
      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

function SiteHeader({ items }) {
  const { isAuthenticated, customer } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-night-border dark:bg-night-surface/95">
      <Container className="flex h-[70px] items-center gap-3 sm:gap-5">
        <Link to="/" className="shrink-0 rounded-lg" aria-label={`${APP_NAME} home`}>
          <span className="hidden sm:inline-flex">
            <LogoLockup withTagline wordmarkClassName="h-9 lg:h-10" />
          </span>
          <span className="sm:hidden">
            <LogoMark className="h-10 w-10" />
          </span>
        </Link>

        {/* The pill group, centred between the lockup and the account controls */}
        <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Main">
          {items.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  [
                    'tap-target flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition',
                    // A hash link shares its path with the home page, so the
                    // router would mark both active. Only the real page wins.
                    isActive && !item.hash
                      ? 'bg-cta-gradient text-white shadow-md shadow-brand-600/25'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] ${
                        isActive && !item.hash ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
          <ThemeToggle />

          {isAuthenticated ? (
            <>
              <NotificationBell />
              <span
                className="mx-1 hidden h-7 w-px bg-slate-200 dark:bg-night-border sm:block"
                aria-hidden="true"
              />
              <AccountMenu customer={customer} />
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="tap-target inline-flex items-center rounded-full px-3.5 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="tap-target hidden items-center rounded-full bg-cta-gradient px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-600/25 transition hover:brightness-110 sm:inline-flex"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}

/** Light / dark, cycling through the app's three modes. */
function ThemeToggle() {
  const { mode, setMode, isDark } = useTheme();

  const next = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
  const label = `Appearance: ${mode}. Switch to ${next}.`;

  return (
    <button
      type="button"
      onClick={() => setMode(next)}
      aria-label={label}
      title={label}
      className="tap-target rounded-full p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-ink dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      {mode === 'system' ? <SystemIcon /> : isDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

/**
 * The unread badge. Capped at 99+ so a long-neglected inbox does not widen
 * the header, and the count is also given as text for a screen reader - a
 * number in a coloured circle is not announced on its own.
 */
function NotificationBell() {
  const { unreadCount } = useNotifications();

  return (
    <Link
      to="/notifications"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      className="tap-target relative rounded-full p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-ink dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
    >
      <BellIcon />
      {unreadCount > 0 ? (
        <span
          className="absolute right-1 top-1 min-w-[1.1rem] rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-[1.1rem] text-white ring-2 ring-white dark:ring-night-surface"
          aria-hidden="true"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}

/**
 * The account button and its menu.
 *
 * Closes on Escape, on a click outside, and on navigation - a menu left open
 * across a route change covers the new page.
 */
function AccountMenu({ customer }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const { logout } = useAuth();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;

    function onPointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const MENU_ITEMS = [
    { to: '/profile', label: 'My account' },
    { to: '/bookings', label: 'My bookings' },
    { to: '/notifications', label: 'Notifications' },
    { to: '/profile/addresses', label: 'Saved addresses' },
    { to: '/profile/notifications', label: 'Notification preferences' },
    { to: '/support', label: 'Support' },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="tap-target flex items-center gap-2 rounded-full p-1 pr-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cta-gradient text-sm font-bold text-white">
          {initialsOf(customer?.fullName)}
        </span>
        <span className="hidden max-w-[9rem] truncate text-sm font-bold text-ink dark:text-slate-100 sm:block">
          {customer?.fullName || 'Account'}
        </span>
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="hidden h-4 w-4 text-slate-400 sm:block"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.2 7.5 10 12.3l4.8-4.8 1.1 1.1-5.9 5.9-5.9-5.9 1.1-1.1Z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open ? (
        <div
          role="menu"
          className="animate-fade-in absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 dark:bg-night-surface dark:ring-night-border"
        >
          <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <p className="truncate text-sm font-bold text-ink dark:text-slate-100">
              {customer?.fullName}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{customer?.phone}</p>
          </div>

          {MENU_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              role="menuitem"
              className="block px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {item.label}
            </Link>
          ))}

          <button
            type="button"
            role="menuitem"
            onClick={logout}
            className="block w-full border-t border-slate-100 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-slate-800 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

function MobileNav({ items }) {
  return (
    <nav
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-night-border dark:bg-night-surface/95 lg:hidden"
      aria-label="Main"
    >
      <div className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                [
                  'flex flex-1 flex-col items-center gap-1 px-1 py-2 text-[11px] font-semibold transition',
                  isActive && !item.hash
                    ? 'text-brand-700 dark:text-brand-300'
                    : 'text-slate-500 dark:text-slate-400',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                      isActive && !item.hash ? 'bg-brand-50 dark:bg-brand-900/40' : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}


// --- Icons that belong to the header alone ----------------------------------

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SystemIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8.5 20h7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
