import { PAYMENT_METHOD, paymentMethodDescription, paymentMethodLabel } from '../../lib/constants';
import { Alert } from '../ui/Feedback';

/**
 * How the customer wants to pay.
 *
 * The options are never decided here. `offered` is the quote's own
 * `paymentMethods` array, which the server narrows to what the operator can
 * actually take right now - so an online-payment option never appears when no
 * UPI payee is configured, and the customer is not offered a payment to
 * nobody.
 *
 * Radios rather than buttons, so arrow keys move between them and the group
 * reads as one choice to a screen reader.
 */
export function PaymentMethodSelector({ offered = [], selected, onSelect, disabled = false }) {
  if (!offered.length) {
    return (
      <Alert tone="warning">
        The operator has not enabled any payment method for online booking.
        Please contact them to book this vehicle.
      </Alert>
    );
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">Payment method</legend>

      <div className="space-y-2.5">
        {offered.map((method) => {
          const isSelected = method === selected;

          return (
            <label
              key={method}
              className={[
                'tap-target flex cursor-pointer items-start gap-3 rounded-lg p-3.5 transition',
                'ring-1 ring-inset',
                isSelected
                  ? 'bg-brand-50 dark:bg-brand-900/40 ring-brand-300'
                  : 'bg-white dark:bg-night-surface ring-slate-200 dark:ring-night-border hover:bg-slate-50 dark:hover:bg-slate-800/60',
                disabled ? 'cursor-not-allowed opacity-60' : '',
              ].join(' ')}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                checked={isSelected}
                onChange={() => onSelect(method)}
                className="mt-0.5 h-4 w-4 shrink-0 border-slate-300 text-brand-600 dark:text-brand-200 focus:ring-brand-600"
              />

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink dark:text-white">
                    {paymentMethodLabel(method)}
                  </span>
                  <MethodIcon method={method} />
                </span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {paymentMethodDescription(method)}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {selected === PAYMENT_METHOD.GPAY ? (
        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
          You will get the operator's UPI details on the next screen. A payment
          is marked paid only after the operator confirms it against their bank
          - nothing a payment app reports back can be trusted on its own.
        </p>
      ) : null}
    </fieldset>
  );
}

function MethodIcon({ method }) {
  if (method === PAYMENT_METHOD.GPAY || method === PAYMENT_METHOD.UPI) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4 text-slate-400 dark:text-slate-500"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 9h18M7 14h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 text-slate-400 dark:text-slate-500" aria-hidden="true">
      <rect x="2.5" y="6" width="19" height="12" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
