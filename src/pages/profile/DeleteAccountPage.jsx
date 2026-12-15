import { useState } from 'react';
import { api, toApiError } from '../../lib/api';
import { useAuth } from '../../auth/AuthContext';
import { Alert } from '../../components/ui/Feedback';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../../components/ui/Card';
import { TextAreaField, TextField } from '../../components/ui/Field';

/**
 * Asking for the account to be closed.
 *
 * A *request*, not a deletion, and the page says so plainly. The backend sets
 * `status: "deletion_requested"`, clears the registered devices and revokes
 * every session; it does not remove rows, because the operator has to keep
 * their booking records and a hard delete would orphan them. Promising
 * "everything will be erased" would be a promise the system does not keep.
 *
 * Two guards before it goes through:
 *
 *  - the customer types the confirmation word, so the button cannot be hit by
 *    accident on a page they were only reading;
 *  - a trip in progress refuses with 409 `ACTIVE_BOOKING_EXISTS`, which is
 *    reported as the reason it is rather than as a generic failure.
 *
 * Signing in again cancels the request, which is the one piece of good news
 * here and is worth saying before somebody panics.
 */
const CONFIRM_WORD = 'DELETE';

export function DeleteAccountPage() {
  const { customer, logout } = useAuth();

  const [confirmation, setConfirmation] = useState('');
  const [reason, setReason] = useState('');
  const [confirmError, setConfirmError] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (!customer) return null;

  async function handleSubmit(event) {
    event.preventDefault();

    if (confirmation.trim().toUpperCase() !== CONFIRM_WORD) {
      setConfirmError(`Type ${CONFIRM_WORD} to confirm.`);
      return;
    }

    setConfirmError(null);
    setError(null);
    setSubmitting(true);

    try {
      await api.delete('/customers/me', {
        data: { confirm: true, ...(reason.trim() ? { reason: reason.trim() } : {}) },
      });
      setDone(true);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <>
        <PageHeader title="Deletion requested" />
        <Card>
          <Alert tone="success" title="We have passed your request to the operator">
            Your sessions have been ended. Your bookings stay on the operator's
            records, as they must for their accounts.
          </Alert>
          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400">
            Changed your mind? Signing in again cancels the request, and nothing
            will have been lost.
          </p>
          <div className="mt-4">
            <Button variant="secondary" onClick={() => logout()}>
              Sign out
            </Button>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Request account deletion"
        description="This asks the operator to close your account."
        action={
          <Button variant="ghost" size="sm" to="/profile">
            Back
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <Alert tone="warning" title="What this does, and what it does not">
              <ul className="mt-1 list-inside list-disc space-y-1">
                <li>Your account is marked for deletion and your sessions end.</li>
                <li>You are signed out of every device, including this one.</li>
                <li>
                  Your bookings are <strong>kept</strong> on the operator's records - they
                  have to be, for their accounts.
                </li>
                <li>Signing in again cancels the request.</li>
              </ul>
            </Alert>

            {error ? (
              <Alert tone="error" className="mt-4" title="Not requested">
                {error.code === 'ACTIVE_BOOKING_EXISTS'
                  ? 'You have a trip in progress. Wait until it is finished, or ask the operator to close it, and then try again.'
                  : error.message}
              </Alert>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <TextAreaField
                label="Why are you leaving? (optional)"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                rows={3}
                description="Passed to the operator. It does not change what happens."
              />

              <TextField
                label={`Type ${CONFIRM_WORD} to confirm`}
                value={confirmation}
                onChange={(event) => {
                  setConfirmation(event.target.value);
                  setConfirmError(null);
                }}
                error={confirmError}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck="false"
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  variant="danger"
                  loading={submitting}
                  loadingLabel="Requesting"
                >
                  Request deletion
                </Button>
                <Button variant="secondary" to="/profile" disabled={submitting}>
                  Keep my account
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader title="Before you go" />
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              If this is about a booking that went wrong, the operator would
              rather hear it - they can refund, re-book or explain, and none of
              that is possible once the account is closed.
            </p>
            <div className="mt-4">
              <Button variant="secondary" fullWidth to="/support">
                Contact the operator
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
