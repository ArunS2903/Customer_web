import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import { useAuth } from '../../auth/AuthContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../../components/ui/Card';
import { SwitchField } from '../../components/ui/Field';

/**
 * Which messages the operator sends, and how.
 *
 * Each switch saves on its own, as the app does, and carries its own busy
 * state: a slow save of "Offers" must not freeze the one next to it, and the
 * whole form going grey for one toggle reads as a failure.
 *
 * The switch is moved optimistically and reverted if the call fails. A
 * preference that silently did not save is worse than one that visibly
 * bounced back.
 *
 * **These do not govern live trip updates.** A driver's name and number, and
 * the fact that a trip has started, are delivered regardless - they are the
 * service, not marketing - and that is said on the page rather than left for
 * somebody to discover.
 */
export function NotificationSettingsPage() {
  const { customer, setCustomer } = useAuth();
  const { pushNotifications, smsOtp } = useServerConfig();

  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);

  if (!customer) return null;

  const prefs = customer.notificationPrefs ||
    customer.notificationPreferences || { push: true, email: true, sms: true, promotions: true };

  async function toggle(key, value, label) {
    setBusyKey(key);
    setError(null);
    setSaved(null);

    // Optimistic, so the switch answers the tap.
    const previous = prefs[key];
    setCustomer((current) => ({
      ...current,
      notificationPrefs: { ...prefs, [key]: value },
    }));

    try {
      const response = await api.put('/customers/me/notification-preferences', { [key]: value });
      const updated = unwrap(response)?.customer;
      if (updated) setCustomer(updated);
      setSaved(`${label} ${value ? 'on' : 'off'}.`);
    } catch (caught) {
      setCustomer((current) => ({
        ...current,
        notificationPrefs: { ...prefs, [key]: previous },
      }));
      setError(toApiError(caught));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Notification preferences"
        description="How the operator reaches you about your bookings."
        action={
          <Button variant="ghost" size="sm" to="/profile">
            Back
          </Button>
        }
      />

      {error ? (
        <Alert tone="error" className="mb-4" onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      {saved ? (
        <Alert tone="success" className="mb-4" onDismiss={() => setSaved(null)}>
          {saved}
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="How we reach you"
              description="Booking confirmations, driver details and payment updates."
            />

            {!pushNotifications ? (
              <Alert tone="info" className="mt-4">
                Push notifications are not switched on for this operator yet, so
                that setting has no effect at the moment. Email and text still
                work.
              </Alert>
            ) : null}

            <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              <SwitchField
                label="Push notifications"
                description="In the mobile app, when it is installed on your phone."
                checked={prefs.push}
                busy={busyKey === 'push'}
                disabled={busyKey !== null && busyKey !== 'push'}
                onChange={(value) => toggle('push', value, 'Push notifications')}
              />

              <SwitchField
                label="Text messages"
                description={
                  smsOtp
                    ? 'To your registered mobile number.'
                    : 'To your registered mobile number, where the operator has SMS enabled.'
                }
                checked={prefs.sms}
                busy={busyKey === 'sms'}
                disabled={busyKey !== null && busyKey !== 'sms'}
                onChange={(value) => toggle('sms', value, 'Text messages')}
              />

              <SwitchField
                label="Email"
                description={
                  customer.email
                    ? `To ${customer.email}.`
                    : 'Add an email address to your account to use this.'
                }
                checked={prefs.email}
                busy={busyKey === 'email'}
                disabled={(busyKey !== null && busyKey !== 'email') || !customer.email}
                onChange={(value) => toggle('email', value, 'Email')}
              />
            </div>
          </Card>

          <Card>
            <CardHeader title="Offers" description="Occasional news about fares and new vehicles." />
            <div className="mt-2">
              <SwitchField
                label="Promotions and offers"
                description="Nothing to do with a booking you have already made."
                checked={prefs.promotions}
                busy={busyKey === 'promotions'}
                disabled={busyKey !== null && busyKey !== 'promotions'}
                onChange={(value) => toggle('promotions', value, 'Promotions')}
              />
            </div>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="What is always sent" />
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              Your driver's name and mobile number, the fact that they have
              arrived, and anything about money owed are delivered whatever is
              set here. They are the service rather than news about it, and a
              customer standing at a pickup point needs them.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              You can always read every message the operator has sent on your{' '}
              <Link
                to="/notifications"
                className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
              >
                notifications
              </Link>{' '}
              page.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
