import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, toApiError, unwrap } from '../../lib/api';
import {
  validateConfirmPassword,
  validatePassword,
  validatePasswordPresent,
} from '../../lib/validators';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../../components/ui/Card';
import { PasswordField } from '../../components/ui/Field';

/**
 * Changing - or setting - the account password.
 *
 * Two things here are not cosmetic:
 *
 *  1. **The current password is asked for only when there is one.** An account
 *     created by OTP has none (`hasPassword` is false), and asking for a
 *     password that does not exist would lock that customer out of ever
 *     setting one.
 *
 *  2. **The response is a new session, and it must be adopted.** The endpoint
 *     signs out every other device, which invalidates the token this browser
 *     was using a moment ago. Ignoring the returned session would sign the
 *     customer out of the very browser they just used to change it.
 */
export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { customer, adoptSession } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  if (!customer) return null;

  const hasPassword = customer.hasPassword !== false;

  async function handleSubmit(event) {
    event.preventDefault();

    const next = {
      currentPassword: hasPassword ? validatePasswordPresent(currentPassword) : null,
      newPassword: validatePassword(newPassword),
      confirmPassword: validateConfirmPassword(confirmPassword, newPassword),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setFormError(null);
    setSaving(true);

    try {
      const response = await api.put('/customers/me/password', {
        ...(hasPassword ? { currentPassword } : {}),
        newPassword,
        confirmPassword,
      });

      // Adopting this is what keeps the customer signed in here.
      adoptSession(unwrap(response));

      setDone(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (caught) {
      const normalised = toApiError(caught);

      // Map the server's codes onto the field they belong to, rather than
      // dropping "that is not your password" into a banner at the top.
      const mapped = { ...(normalised.fields || {}) };
      if (normalised.code === 'CURRENT_PASSWORD_INVALID') {
        mapped.currentPassword = 'That is not your current password.';
      } else if (normalised.code === 'CURRENT_PASSWORD_REQUIRED') {
        mapped.currentPassword = 'Enter your current password to change it.';
      } else if (normalised.code === 'WEAK_PASSWORD') {
        mapped.newPassword = normalised.message;
      }

      setErrors(mapped);
      if (!Object.keys(mapped).length) setFormError(normalised);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={hasPassword ? 'Change password' : 'Set a password'}
        description={
          hasPassword
            ? 'You will stay signed in here and be signed out everywhere else.'
            : 'Your account was created with a one-time code. A password lets you sign in without waiting for one.'
        }
        action={
          <Button variant="ghost" size="sm" to="/profile">
            Back
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            {done ? (
              <>
                <Alert tone="success" title="Your password was changed">
                  Every other device has been signed out. This browser is still
                  signed in.
                </Alert>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => navigate('/profile')}>
                    Back to my account
                  </Button>
                  <Button variant="ghost" onClick={() => setDone(false)}>
                    Change it again
                  </Button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {formError ? <Alert tone="error">{formError.message}</Alert> : null}

                {hasPassword ? (
                  <PasswordField
                    label="Current password"
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value);
                      setErrors((current) => ({ ...current, currentPassword: null }));
                    }}
                    error={errors.currentPassword}
                    autoComplete="current-password"
                  />
                ) : null}

                <PasswordField
                  label="New password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setErrors((current) => ({ ...current, newPassword: null }));
                  }}
                  error={errors.newPassword}
                  autoComplete="new-password"
                  description="At least 8 characters, with a letter and a number."
                />

                <PasswordField
                  label="Confirm new password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setErrors((current) => ({ ...current, confirmPassword: null }));
                  }}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                />

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button type="submit" variant="cta" loading={saving} loadingLabel="Saving">
                    {hasPassword ? 'Change password' : 'Set password'}
                  </Button>
                  <Button variant="ghost" to="/profile" disabled={saving}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="What happens when you change it" />
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
              <li>Every other signed-in device is signed out.</li>
              <li>This browser stays signed in.</li>
              <li>Your bookings and saved places are untouched.</li>
            </ul>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Forgotten it instead? Sign out and use "Forgot password" - that
              sends a code to your mobile number or email address.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
