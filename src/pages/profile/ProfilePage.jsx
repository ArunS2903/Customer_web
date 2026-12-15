import { Link } from 'react-router-dom';
import { formatDate, formatPhone, initialsOf } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useNotifications } from '../../notifications/NotificationsContext';
import { ThemeModeSelector } from '../../theme/ThemeModeSelector';
import { Alert, Badge } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../../components/ui/Card';

/**
 * The account hub - the app's profile screen.
 *
 * Grouped the way the app groups it, because the groups answer different
 * questions: Account is "who am I to this operator", Activity is "what have I
 * asked them for", and Help is "how do I reach them". A flat list of nine links
 * would make somebody read all nine to find the one they want.
 *
 * Two things are surfaced here rather than buried, because they change what
 * the customer can do:
 *
 *  - a **pending deletion request**, which a sign-in has in fact just
 *    cancelled, so saying so is the honest thing;
 *  - an **unverified email**, which is what stands between them and resetting
 *    a forgotten password.
 */
export function ProfilePage() {
  const { customer } = useAuth();
  const { unreadCount } = useNotifications();

  if (!customer) return null;

  const isDeletionRequested = customer.status === 'deletion_requested';

  return (
    <>
      <PageHeader
        title="My account"
        description="Your details, your saved places, and how the operator reaches you."
      />

      {isDeletionRequested ? (
        <Alert tone="warning" className="mb-4" title="Deletion was requested for this account">
          Signing in has cancelled that request - your account and your bookings
          are intact. Ask again from Request account deletion if you still want
          it closed.
        </Alert>
      ) : null}

      {customer.email && !customer.emailVerified ? (
        <Alert
          tone="info"
          className="mb-4"
          title="Your email address is not verified"
          action={
            <Button variant="secondary" size="sm" to="/profile/edit">
              Verify it
            </Button>
          }
        >
          Verifying it lets you sign in by email and reset a forgotten password.
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Who the operator has on file */}
          <Card>
            <div className="flex items-start gap-4">
              <span
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cta-gradient text-lg font-bold text-white"
                aria-hidden="true"
              >
                {initialsOf(customer.fullName)}
              </span>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold text-ink dark:text-white">
                  {customer.fullName}
                </h2>

                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  {formatPhone(customer.phone)}
                  {customer.phoneVerified ? (
                    <Badge tone="green" icon={<TickIcon />}>
                      Verified
                    </Badge>
                  ) : (
                    <Badge tone="amber">Not verified</Badge>
                  )}
                </p>

                <p className="mt-1 flex flex-wrap items-center gap-2 break-all text-sm text-slate-600 dark:text-slate-400">
                  {customer.email || 'No email address added'}
                  {customer.email ? (
                    customer.emailVerified ? (
                      <Badge tone="green" icon={<TickIcon />}>
                        Verified
                      </Badge>
                    ) : (
                      <Badge tone="amber">Not verified</Badge>
                    )
                  ) : null}
                </p>
              </div>

              <Button variant="secondary" size="sm" to="/profile/edit" className="shrink-0">
                Edit
              </Button>
            </div>

            {customer.createdAt ? (
              <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Member since {formatDate(customer.createdAt)}
              </p>
            ) : null}
          </Card>

          <Card padded={false}>
            <div className="p-4 pb-0 sm:px-6">
              <CardHeader title="Account" />
            </div>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              <SettingLink
                to="/profile/edit"
                title="Personal details"
                description="Your name, mobile number and email address."
              />
              <SettingLink
                to="/profile/change-password"
                title={customer.hasPassword ? 'Change password' : 'Set a password'}
                description={
                  customer.hasPassword
                    ? 'Signs you out everywhere else.'
                    : 'Lets you sign in without waiting for a code.'
                }
              />
              <SettingLink
                to="/profile/addresses"
                title="Saved addresses"
                description="Home, Office and anywhere else you travel from."
              />
            </ul>
          </Card>

          <Card padded={false}>
            <div className="p-4 pb-0 sm:px-6">
              <CardHeader title="Activity" />
            </div>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              <SettingLink
                to="/bookings"
                title="My bookings"
                description="Every vehicle you have booked, and what happened to it."
              />
              <SettingLink
                to="/notifications"
                title="Notifications"
                description="Confirmations, driver details and payment updates."
                badge={unreadCount > 0 ? String(unreadCount > 99 ? '99+' : unreadCount) : null}
              />
              <SettingLink
                to="/profile/notifications"
                title="Notification preferences"
                description="Which of these we send, and how."
              />
            </ul>
          </Card>

          <Card padded={false}>
            <div className="p-4 pb-0 sm:px-6">
              <CardHeader title="Help" />
            </div>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              <SettingLink
                to="/support"
                title="Contact support"
                description="The operator's phone number, email and address."
              />
            </ul>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Appearance" description="Light, dark, or whatever your device prefers." />
            <ThemeModeSelector className="mt-4" />
          </Card>

          <Card>
            <CardHeader title="Session" />
            <div className="mt-4 space-y-2">
              <SignOutButton />
              <Button variant="ghost" fullWidth to="/profile/delete-account">
                Request account deletion
              </Button>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Signing out only affects this browser. Your bookings and your
              saved places stay on your account.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

function SignOutButton() {
  const { logout } = useAuth();
  return (
    <Button variant="secondary" fullWidth onClick={() => logout()}>
      Sign out
    </Button>
  );
}

function SettingLink({ to, title, description, badge }) {
  return (
    <li>
      <Link
        to={to}
        className="tap-target flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/60 sm:px-6"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink dark:text-slate-100">{title}</span>
          <span className="mt-0.5 block text-xs leading-5 text-slate-500 dark:text-slate-400">
            {description}
          </span>
        </span>

        {badge ? (
          <span className="shrink-0 rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">
            {badge}
          </span>
        ) : null}

        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600"
          aria-hidden="true"
        >
          <path d="M7.3 4.3 13 10l-5.7 5.7-1.4-1.4L10.2 10 5.9 5.7l1.4-1.4Z" />
        </svg>
      </Link>
    </li>
  );
}

function TickIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.8a1 1 0 0 1 .1 1.4l-7 8a1 1 0 0 1-1.5 0l-3.5-3.5a1 1 0 0 1 1.4-1.4l2.8 2.7 6.3-7.2a1 1 0 0 1 1.4-.1Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
