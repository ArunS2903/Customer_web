import { formatDays, formatMoney } from '../../lib/format';
import { vehicleCategoryLabel } from '../../lib/constants';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { VehicleImage } from './VehicleImage';

/**
 * Shown when an unauthenticated customer clicks "Book Now".
 *
 * Lets them choose between signing in to an existing account or creating a new
 * one with mobile + OTP verification before continuing to booking confirmation.
 */
export function BookingAuthPromptModal({
  open,
  vehicle,
  days = 0,
  onClose,
  onSignIn,
  onCreateAccount,
}) {
  const symbol = vehicle?.currencySymbol || '₹';
  const cover = vehicle?.primaryImageUrl || vehicle?.images?.[0]?.url || null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in to continue booking"
      description="Sign in or create an account with your mobile number so we can confirm your trip and send driver details."
    >
      <div className="space-y-4">
        {vehicle ? (
          <div className="flex items-center gap-3.5 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/80 dark:bg-night-alt/60 dark:ring-night-border">
            <VehicleImage src={cover} className="h-16 w-24 shrink-0 rounded-lg" iconClassName="h-7 w-7" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink dark:text-white">{vehicle.name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {vehicleCategoryLabel(vehicle.category)}
                {days > 0 ? ` · ${formatDays(days)}` : ''}
              </p>
              {days > 0 && Number.isFinite(vehicle.pricePerDay) ? (
                <p className="mt-0.5 text-sm font-semibold text-brand-700 dark:text-brand-300">
                  {formatMoney(vehicle.pricePerDay * days, symbol)}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    estimated
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-night-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Existing customer
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Sign in quickly with your registered mobile number and a one-time code.
            </p>
            <Button variant="cta" size="lg" fullWidth className="mt-3" onClick={onSignIn}>
              Sign In
            </Button>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-night-border">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              New customer
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Create an account in seconds using your mobile number and OTP verification.
            </p>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              className="mt-3"
              onClick={onCreateAccount}
            >
              Create an Account
            </Button>
          </div>
        </div>

        <Button variant="ghost" fullWidth onClick={onClose}>
          Keep browsing
        </Button>
      </div>
    </Modal>
  );
}
