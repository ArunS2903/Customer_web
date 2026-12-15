import { useEffect, useState } from 'react';
import { api, toApiError, unwrap } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { validateTransactionId } from '../../lib/validators';
import { PAYMENT_STATUS } from '../../lib/constants';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Card, CardHeader, InfoList, InfoRow } from '../ui/Card';
import { SectionSpinner } from '../ui/Spinner';
import { TextField } from '../ui/Field';

/**
 * Paying for an online-payment booking, and telling the operator you have.
 *
 * Why this is two steps rather than one: the operator takes UPI through a
 * `upi://pay` deep link to their own account, not through a payment gateway.
 * Nothing trustworthy comes back from that - the paying device composes the
 * result and reports success whether or not money moved - so the customer
 * submits the reference from their own receipt and an admin confirms it
 * against the bank credit. A booking reaches `Paid` only then, from the admin
 * API; this screen can only move it to `Awaiting Verification`.
 *
 * The deep links are fetched from `POST /bookings/:id/payment/intent` rather
 * than built here, because the amount, the payee and the reference are the
 * server's to decide and a client that built its own intent could build one
 * for the wrong amount.
 *
 * A `upi://` link only resolves on a device with a UPI app, so the payee
 * details are always shown as copyable text as well. A customer booking on a
 * desktop pays from their phone and comes back with the reference.
 */
export function UpiPaymentPanel({ bookingId, payment, onPaymentUpdated, embedded = false }) {
  const [intent, setIntent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [transactionId, setTransactionId] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const isAwaitingVerification = payment?.status === PAYMENT_STATUS.AWAITING_VERIFICATION;
  const isPaid = payment?.status === PAYMENT_STATUS.PAID;

  useEffect(() => {
    // Nothing to pay once it is settled, and the endpoint 409s on a paid
    // booking - so do not ask.
    if (isPaid) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    api
      .post(`/bookings/${bookingId}/payment/intent`)
      .then((response) => {
        if (!cancelled) setIntent(unwrap(response));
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
  }, [bookingId, isPaid]);

  async function handleSubmit(event) {
    event.preventDefault();

    const problem = validateTransactionId(transactionId);
    if (problem) {
      setFieldError(problem);
      return;
    }

    setFieldError(null);
    setSubmitError(null);
    setSubmitting(true);

    try {
      const response = await api.post(`/bookings/${bookingId}/payment/reference`, {
        transactionId: transactionId.trim().toUpperCase(),
      });
      const data = unwrap(response);
      onPaymentUpdated?.(data.booking);
      setTransactionId('');
    } catch (error) {
      const normalised = toApiError(error);
      // A field error belongs under the field; anything else is a banner.
      if (normalised.fields?.transactionId) setFieldError(normalised.fields.transactionId);
      else setSubmitError(normalised);
    } finally {
      setSubmitting(false);
    }
  }

  if (isPaid) {
    if (embedded) return null;
    return (
      <Card>
        <CardHeader title="Payment" icon={<PaymentIcon />} />
        <Alert tone="success" className="mt-4">
          This booking is paid. The operator has confirmed your payment
          {payment?.transactionId ? ` against reference ${payment.transactionId}` : ''}.
        </Alert>
      </Card>
    );
  }

  // Nested inside `PaymentCard` the surrounding card and heading are already
  // drawn, so a second one would read as a card inside a card.
  const Shell = embedded ? 'div' : Card;

  return (
    <Shell>
      {embedded ? (
        <p className="text-sm font-semibold text-ink dark:text-white dark:text-slate-100">
          Pay the operator by UPI, then submit the reference from your receipt.
        </p>
      ) : (
        <CardHeader
          title="Pay for this booking"
          description="Pay the operator by UPI, then submit the reference from your receipt."
          icon={<PaymentIcon />}
        />
      )}

      {loading ? <SectionSpinner label="Loading payment details" /> : null}

      {loadError ? (
        <Alert tone="error" className="mt-4" title="Payment details unavailable">
          {loadError.message}
        </Alert>
      ) : null}

      {intent?.payment ? (
        <div className="mt-4 space-y-4">
          <InfoList>
            <InfoRow
              label="Amount to pay"
              value={formatMoney(intent.payment.amount, intent.payment.currencySymbol)}
              emphasised
            />
            <CopyRow label="UPI ID" value={intent.payment.payeeVpa} />
            <InfoRow label="Pay to" value={intent.payment.payeeName} />
            <CopyRow
              label="Reference to quote"
              value={intent.payment.reference}
              hint="Include this so the operator can match your payment."
            />
          </InfoList>

          {/*
            Deep links. They do nothing on a desktop browser, so they are
            offered as a convenience rather than as the route to payment, and
            the UPI ID above is always usable.
          */}
          <div className="flex flex-wrap gap-2">
            {intent.payment.intentUrl ? (
              <Button
                variant="cta"
                size="sm"
                onClick={() => {
                  window.location.href = intent.payment.intentUrl;
                }}
              >
                Open a UPI app
              </Button>
            ) : null}

            {/*
              The per-app schemes are shortcuts only. `intentUrl` is the one to
              prefer: it offers every installed UPI app rather than assuming
              which one the customer uses.
            */}
            {[
              ['gpayUrl', 'Google Pay'],
              ['phonePeUrl', 'PhonePe'],
              ['paytmUrl', 'Paytm'],
            ].map(([key, label]) =>
              intent.payment[key] ? (
                <Button
                  key={key}
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    window.location.href = intent.payment[key];
                  }}
                >
                  {label}
                </Button>
              ) : null
            )}
          </div>

          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            These buttons only work on a device with a UPI app installed. On a
            computer, pay the UPI ID above from your phone and come back with
            the reference.
          </p>
        </div>
      ) : null}

      {isAwaitingVerification && !embedded ? (
        <Alert tone="info" className="mt-4" title="Waiting for the operator to confirm">
          We have your reference
          {payment?.transactionId ? ` (${payment.transactionId})` : ''} and are
          checking it against our account. You do not need to do anything else.
          {payment?.rejectionReason ? (
            <span className="mt-1 block">
              A previous reference was not accepted: {payment.rejectionReason}
            </span>
          ) : null}
        </Alert>
      ) : isAwaitingVerification ? null : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800"
        >
          {payment?.rejectionReason ? (
            <Alert tone="warning" className="mb-4" title="Your last reference was not accepted">
              {payment.rejectionReason} Check your receipt and submit it again.
            </Alert>
          ) : null}

          {submitError ? (
            <Alert tone="error" className="mb-4">
              {submitError.message}
            </Alert>
          ) : null}

          <TextField
            label={intent?.payment?.referenceLabel || 'UPI transaction ID (UTR)'}
            value={transactionId}
            onChange={(event) => {
              setTransactionId(event.target.value);
              setFieldError(null);
            }}
            error={fieldError}
            maxLength={30}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck="false"
            placeholder="e.g. 418523907712"
            description={
              intent?.payment?.referenceHint ||
              intent?.verification?.instructions ||
              'Copy it from your payment receipt. We confirm it against our account, usually within a few hours.'
            }
          />

          <Button
            type="submit"
            variant="cta"
            className="mt-4"
            loading={submitting}
            loadingLabel="Submitting"
            disabled={loading}
          >
            Submit payment reference
          </Button>
        </form>
      )}
    </Shell>
  );
}

/** A value with a copy button, for the UPI ID and the reference. */
function CopyRow({ label, value, hint }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard access can be refused; the value is on screen regardless.
    }
  }

  return (
    <InfoRow
      label={label}
      hint={hint}
      value={
        <span className="inline-flex items-center gap-2">
          <span className="font-mono text-sm">{value}</span>
          <button
            type="button"
            onClick={copy}
            className="rounded px-1.5 py-0.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/40"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </span>
      }
    />
  );
}

function PaymentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 10h19" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
