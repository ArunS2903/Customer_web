import { useState } from 'react';
import { api, toApiError, unwrap } from '../../lib/api';
import { openRazorpayCheckout } from '../../lib/razorpay';
import {
  BOOKING_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  paymentStatusLabel,
  paymentStatusTone,
} from '../../lib/constants';
import { formatDateTime, formatMoney } from '../../lib/format';
import { useAuth } from '../../auth/AuthContext';
import { useServerConfig } from '../../config/ServerConfigContext';
import { UpiPaymentPanel } from './UpiPaymentPanel';
import { Alert, Badge } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Card, CardHeader, InfoList, InfoRow } from '../ui/Card';

/**
 * Everything about money on one booking.
 *
 * There are three ways a booking gets settled, and they are genuinely
 * different - which is why this card branches rather than pretending they are
 * one flow:
 *
 *  1. **Gateway checkout** (`onlinePaymentMode: "razorpay"`). An order is
 *     created server-side, checkout is opened, and the result is handed to
 *     `payment/verify`, where the backend checks the signature *and*
 *     independently fetches the payment from Razorpay. Only that marks it
 *     `Paid`. Nothing the browser reports is believed on its own.
 *
 *  2. **Direct UPI** (`onlinePaymentMode: "upi"`). Money goes into the
 *     operator's own UPI ID, which has no status API, so the customer submits
 *     the reference from their receipt and an administrator confirms it
 *     against the bank credit. This site can only move it to
 *     `Awaiting Verification`.
 *
 *  3. **Cash on Pay.** Settled in person. The customer may confirm they have
 *     paid once travel is `Completed`, which is recorded as *their* claim.
 *
 * ### The one rule that is easy to get wrong
 *
 * `payment.isTruePayment` is **not** `paymentStatus === 'Paid'`. `Paid` is a
 * state the operator can also reach by taking cash; `isTruePayment` is proof
 * that money was confirmed received - by the gateway, by an administrator
 * against the bank, or as cash in hand. The **Completed** and **Confirm Paid**
 * acknowledgements are offered only when it is true, because that is the only
 * condition under which `payment/acknowledge` will accept them; offering them
 * sooner means a button that always returns 409 `PAYMENT_NOT_VERIFIED`.
 */
export function PaymentCard({ booking, onBookingUpdated }) {
  const { customer } = useAuth();
  const config = useServerConfig();

  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const payment = booking.payment || {};
  const hire = booking.hire;
  const symbol = hire?.currencySymbol || payment.currencySymbol || '₹';

  const status = payment.status || booking.paymentStatus;
  const isCancelled = booking.bookingStatus === BOOKING_STATUS.CANCELLED;
  const isPaid = status === PAYMENT_STATUS.PAID;
  const isAwaitingVerification = status === PAYMENT_STATUS.AWAITING_VERIFICATION;
  const isRefunded = status === PAYMENT_STATUS.REFUNDED;
  const isOnlineMethod =
    booking.paymentMethod === PAYMENT_METHOD.GPAY || booking.paymentMethod === PAYMENT_METHOD.UPI;
  const isCash = booking.paymentMethod === PAYMENT_METHOD.CASH;

  const amountDue = hire?.amountDue ?? payment.amount ?? booking.displayFare;

  /**
   * Whether to offer paying online at all, mirroring the app's `canPayOnline`.
   * A refused payment attempt tells a customer nothing useful, so the button
   * only appears where the server will accept one.
   */
  const canPayOnline =
    isOnlineMethod &&
    config.hasOnlinePayments &&
    !isCancelled &&
    !isPaid &&
    !isRefunded &&
    !isAwaitingVerification;

  /** The app's two acknowledgements, both gated on proof of payment. */
  const canAcknowledge = Boolean(payment.isTruePayment) && !isCancelled;
  const hasAcknowledgedCompletion = Boolean(payment.customerCompletedAt);
  const hasConfirmedPaid = Boolean(payment.customerConfirmedPaidAt);

  /** Cash, after travel finished: the customer's own confirmation. */
  const canConfirmCash =
    isCash && !isPaid && !isCancelled && booking.bookingStatus === BOOKING_STATUS.COMPLETED;

  function applyBooking(updated, message) {
    if (updated) onBookingUpdated?.(updated);
    if (message) setNotice(message);
  }

  /** Gateway checkout: create an order, open it, hand the result to verify. */
  async function handleGatewayPayment() {
    setBusy('gateway');
    setError(null);
    setNotice(null);

    try {
      const orderResponse = await api.post(`/bookings/${booking.id}/payment/order`);
      const order = unwrap(orderResponse)?.payment;

      const result = await openRazorpayCheckout({
        order,
        customer,
        appName: config.appName,
        bookingCode: booking.bookingCode,
      });

      const verifyResponse = await api.post(`/bookings/${booking.id}/payment/verify`, result);
      applyBooking(unwrap(verifyResponse)?.booking, 'Your payment was verified. Thank you.');
    } catch (caught) {
      if (caught?.code === 'PAYMENT_CANCELLED') {
        setNotice('The payment window was closed. Nothing has been charged.');
      } else if (caught?.code === 'PAYMENT_FAILED') {
        setError({ message: caught.message });
      } else {
        setError(toApiError(caught));
      }
    } finally {
      setBusy(null);
    }
  }

  async function handleConfirmCash() {
    setBusy('cash');
    setError(null);
    setNotice(null);

    try {
      const response = await api.post(`/bookings/${booking.id}/payment/confirm-cash`);
      applyBooking(
        unwrap(response)?.booking,
        'Thank you - the operator has your confirmation that you paid in cash.'
      );
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setBusy(null);
    }
  }

  async function handleAcknowledge(action, message) {
    setBusy(action);
    setError(null);
    setNotice(null);

    try {
      const response = await api.post(`/bookings/${booking.id}/payment/acknowledge`, { action });
      applyBooking(unwrap(response)?.booking, message);
    } catch (caught) {
      setError(toApiError(caught));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <CardHeader
        title="Payment"
        description={config.labelForPaymentMethod(booking.paymentMethod)}
        icon={<PaymentIcon />}
        action={<Badge tone={paymentStatusTone(status)}>{paymentStatusLabel(status)}</Badge>}
      />

      <InfoList className="mt-3">
        {hire ? (
          <>
            <InfoRow label="Hire charge" value={formatMoney(hire.hireCharge, symbol)} />
            {hire.securityDeposit > 0 ? (
              <InfoRow
                label="Security deposit"
                value={formatMoney(hire.securityDeposit, symbol)}
                hint="Refundable when the vehicle comes back"
              />
            ) : null}
          </>
        ) : null}
        <InfoRow
          label={isPaid ? 'Amount paid' : 'Amount due'}
          value={formatMoney(amountDue, symbol)}
          emphasised
        />
        {payment.transactionId ? (
          <InfoRow label="Your reference" value={payment.transactionId} />
        ) : null}
        {payment.verifiedAt ? (
          <InfoRow
            label="Verified"
            value={formatDateTime(payment.verifiedAt)}
            hint={verifiedByLabel(payment.verifiedBy)}
          />
        ) : null}
      </InfoList>

      {error ? (
        <Alert tone="error" className="mt-4" onDismiss={() => setError(null)}>
          {error.message}
        </Alert>
      ) : null}

      {notice ? (
        <Alert tone="success" className="mt-4" onDismiss={() => setNotice(null)}>
          {notice}
        </Alert>
      ) : null}

      {/* A reference the operator rejected: the customer has to act, so this
          comes before anything else. */}
      {payment.rejectionReason && !isPaid ? (
        <Alert tone="warning" className="mt-4" title="Your last reference was not accepted">
          {payment.rejectionReason}
        </Alert>
      ) : null}

      {isRefunded ? (
        <Alert tone="info" className="mt-4" title="This booking was refunded">
          The operator has returned what you paid. Contact them if it has not
          reached your account.
        </Alert>
      ) : null}

      {isPaid ? (
        <Alert tone="success" className="mt-4">
          This booking is paid
          {payment.isTruePayment ? ' and the operator has confirmed the payment' : ''}.
        </Alert>
      ) : null}

      {isAwaitingVerification ? (
        <Alert tone="info" className="mt-4" title="Waiting for the operator to confirm">
          We have your reference
          {payment.transactionId ? ` (${payment.transactionId})` : ''} and are
          checking it against our account. You do not need to do anything else.
        </Alert>
      ) : null}

      {isCash && !isPaid && !isCancelled && !canConfirmCash ? (
        <Alert tone="info" className="mt-4">
          Pay the operator {formatMoney(amountDue, symbol)} when your travel is
          complete. You can confirm it here afterwards.
        </Alert>
      ) : null}

      {/* 1. Gateway checkout. */}
      {canPayOnline && config.usesGateway ? (
        <div className="mt-4">
          <Button
            variant="cta"
            fullWidth
            loading={busy === 'gateway'}
            loadingLabel="Opening payment"
            onClick={handleGatewayPayment}
          >
            Pay {formatMoney(amountDue, symbol)} now
          </Button>
          <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Card, UPI or net banking, through the operator's payment provider.
            Your booking is marked paid as soon as the payment is confirmed.
          </p>
        </div>
      ) : null}

      {/* 2. Direct UPI: its own panel, because it is a two-step flow. */}
      {canPayOnline && config.usesDirectUpi ? (
        <div className="mt-4">
          <UpiPaymentPanel
            bookingId={booking.id}
            payment={payment}
            onPaymentUpdated={(updated) =>
              applyBooking(updated, 'Your reference was submitted. The operator will confirm it.')
            }
            embedded
          />
        </div>
      ) : null}

      {canPayOnline && !config.usesGateway && !config.usesDirectUpi ? (
        <Alert tone="warning" className="mt-4">
          This booking is set to pay online, but the operator has no online
          payment route configured at the moment. Contact them to settle it.
        </Alert>
      ) : null}

      {/* 3. Cash, confirmed by the customer after travel. */}
      {canConfirmCash ? (
        <div className="mt-4">
          <Button
            variant="cta"
            fullWidth
            loading={busy === 'cash'}
            loadingLabel="Confirming"
            onClick={handleConfirmCash}
          >
            I have paid {formatMoney(amountDue, symbol)} in cash
          </Button>
          <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
            This records your confirmation for the operator. They reconcile it
            against what they received.
          </p>
        </div>
      ) : null}

      {/* The two acknowledgements, only once the money is proven. */}
      {canAcknowledge ? (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {hasConfirmedPaid ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              You confirmed this payment on {formatDateTime(payment.customerConfirmedPaidAt)}.
            </p>
          ) : (
            <Button
              variant="secondary"
              fullWidth
              loading={busy === 'confirm_paid'}
              loadingLabel="Recording"
              onClick={() =>
                handleAcknowledge('confirm_paid', 'Recorded - thank you for confirming.')
              }
            >
              Confirm paid
            </Button>
          )}

          {booking.bookingStatus === BOOKING_STATUS.COMPLETED ? (
            hasAcknowledgedCompletion ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                You marked this trip complete on {formatDateTime(payment.customerCompletedAt)}.
              </p>
            ) : (
              <Button
                variant="secondary"
                fullWidth
                loading={busy === 'completed'}
                loadingLabel="Recording"
                onClick={() => handleAcknowledge('completed', 'Recorded - thank you.')}
              >
                Trip completed
              </Button>
            )
          ) : null}

          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            These are for your records and the operator's. Closing a booking
            stays the operator's decision.
          </p>
        </div>
      ) : null}
    </Card>
  );
}

function verifiedByLabel(verifiedBy) {
  if (verifiedBy === 'gateway') return 'By the payment provider';
  if (verifiedBy === 'admin') return 'By the operator, against their bank';
  if (verifiedBy === 'cash') return 'Cash taken in hand';
  return null;
}

function PaymentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M2.5 10h19" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
