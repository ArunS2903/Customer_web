import { useEffect, useState } from 'react';
import { api, toApiError, unwrap } from '../../lib/api';
import { CANCELLATION_REASONS } from '../../lib/constants';
import { formatMoney } from '../../lib/format';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { SectionSpinner } from '../ui/Spinner';
import { SelectField, TextAreaField } from '../ui/Field';

/**
 * Cancelling a booking.
 *
 * The policy is fetched when the dialog opens rather than reused from the
 * detail call, because the fee depends on how long ago a driver was assigned
 * and the figure from a minute ago may no longer be the figure. The reasons
 * come from the same call, so the list always matches what the server accepts.
 *
 * The server decides everything that matters: whether the booking is still
 * cancellable, and what the fee is. A 409 `BOOKING_STATE_CHANGED` means
 * dispatch moved the booking while the dialog was open, and the real status
 * comes back in `details.bookingStatus` - which is reported rather than
 * swallowed, so the customer is told what actually happened.
 */
export function CancelBookingDialog({ open, bookingId, onClose, onCancelled }) {
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [reason, setReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [reasonError, setReasonError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSubmitError(null);
    setReason('');
    setRemarks('');
    setReasonError(null);

    api
      .get(`/bookings/${bookingId}/cancellation-policy`)
      .then((response) => {
        if (!cancelled) setPolicy(unwrap(response));
      })
      .catch((error) => {
        if (!cancelled) setLoadError(toApiError(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, bookingId]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!reason) {
      setReasonError('Choose a reason for cancelling.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await api.post(`/bookings/${bookingId}/cancel`, {
        reason,
        ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
      });
      const data = unwrap(response);
      onCancelled?.(data.booking, { fee: data.cancellationFee, feeWaived: data.feeWaived });
      onClose();
    } catch (error) {
      setSubmitError(toApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  const reasons = policy?.reasons?.length ? policy.reasons : CANCELLATION_REASONS;
  const symbol = policy?.currencySymbol || '₹';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cancel this booking"
      description="Tell the operator why, so they can free the vehicle up."
    >
      {loading ? <SectionSpinner label="Checking the cancellation policy" /> : null}

      {loadError ? (
        <Alert tone="error" title="Could not check the policy">
          {loadError.message}
        </Alert>
      ) : null}

      {!loading && policy && !policy.canCancel ? (
        <Alert tone="warning" title="This booking can no longer be cancelled">
          Its status is now {policy.bookingStatus}. Contact the operator if you
          need to change it.
        </Alert>
      ) : null}

      {!loading && policy?.canCancel ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {policy.feeWaived || !policy.estimatedFee ? (
            <Alert tone="success">Cancelling now is free.</Alert>
          ) : (
            <Alert tone="warning" title="A cancellation fee applies">
              Cancelling now costs {formatMoney(policy.estimatedFee, symbol)}. Some
              reasons are free - the operator decides when you submit.
            </Alert>
          )}

          {submitError ? (
            <Alert tone="error" title="Not cancelled">
              {submitError.message}
              {submitError.details?.bookingStatus ? (
                <p className="mt-1">Its status is now {submitError.details.bookingStatus}.</p>
              ) : null}
            </Alert>
          ) : null}

          <SelectField
            label="Reason"
            value={reason}
            error={reasonError}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(null);
            }}
          >
            <option value="">Choose a reason</option>
            {reasons.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </SelectField>

          <TextAreaField
            label="Anything to add (optional)"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            maxLength={500}
            rows={3}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="danger"
              loading={submitting}
              loadingLabel="Cancelling"
            >
              Cancel booking
            </Button>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Keep it
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
