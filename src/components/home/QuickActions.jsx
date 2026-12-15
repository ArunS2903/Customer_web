import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';

/**
 * The shortcut row from the app's home screen.
 *
 * Only the actions a signed-out visitor can actually take are shown to them:
 * a tile that bounces straight to a sign-in page is a worse answer than no
 * tile, because it looks like something they can do.
 */
const ACTIONS = [
  {
    to: '/vehicles',
    label: 'View fleet',
    description: 'Every vehicle and rate',
    icon: CarIcon,
  },
  {
    to: '/bookings',
    label: 'My bookings',
    description: 'Past and upcoming',
    icon: ListIcon,
    requiresAuth: true,
  },
  {
    to: '/profile/addresses',
    label: 'Saved places',
    description: 'Home and Office',
    icon: PinIcon,
    requiresAuth: true,
  },
  {
    to: '/support',
    label: 'Support',
    description: 'Call or email',
    icon: SupportIcon,
  },
];

export function QuickActions({ className = '' }) {
  const { isAuthenticated } = useAuth();
  const actions = ACTIONS.filter((action) => !action.requiresAuth || isAuthenticated);

  return (
    <nav className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${className}`} aria-label="Shortcuts">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Link
            key={action.to}
            to={action.to}
            className="tap-target flex flex-col items-start gap-2 rounded-xl bg-white p-3.5 ring-1 ring-slate-200 transition hover:ring-brand-300 dark:bg-night-surface dark:ring-night-border dark:hover:ring-brand-700"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200"
              aria-hidden="true"
            >
              <Icon />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink dark:text-slate-100">
                {action.label}
              </span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                {action.description}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function CarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M5 17a2 2 0 1 0 4 0m6 0a2 2 0 1 0 4 0M4 17V11l1.8-4.5A2 2 0 0 1 7.7 5h8.6a2 2 0 0 1 1.9 1.5L20 11v6M4 12h16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M4 13a8 8 0 1 1 16 0v3a3 3 0 0 1-3 3h-1.5v-6H20M4 13v3h2.5v-6H4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
