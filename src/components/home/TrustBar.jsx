import { RupeeIcon, ShieldCheckIcon, SupportIcon, UsersIcon } from '../icons';

/**
 * The reassurance strip that closes the page.
 *
 * Four claims, and each is one this deployment actually keeps: payments go
 * through the operator's configured gateway or are verified by hand before a
 * booking reads as paid, the hire total is the daily rate times the days and
 * is shown before anything is confirmed, drivers are allocated by the operator
 * and their name and number are sent to the customer, and the support contact
 * is the one the operator published. Nothing here is a slogan the product does
 * not back.
 */

const POINTS = [
  { Icon: ShieldCheckIcon, label: 'Secure Payments' },
  { Icon: RupeeIcon, label: 'Transparent Fares' },
  { Icon: UsersIcon, label: 'Verified Drivers' },
  { Icon: SupportIcon, label: 'Dedicated Customer Support' },
];

export function TrustBar({ className = '' }) {
  return (
    <section
      className={`rounded-2xl bg-white px-4 py-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-night-surface dark:ring-night-border sm:px-8 ${className}`}
      aria-label="Why book with us"
    >
      <ul className="grid grid-cols-2 gap-y-5 lg:grid-cols-4">
        {POINTS.map(({ Icon, label }, index) => (
          <li
            key={label}
            className={[
              'flex items-center justify-center gap-3 px-2 text-center',
              index > 0 ? 'lg:border-l lg:border-slate-200 dark:lg:border-night-border' : '',
            ].join(' ')}
          >
            <Icon className="h-6 w-6 shrink-0 text-brand-600 dark:text-brand-300" />
            <span className="text-sm font-bold text-ink dark:text-slate-100">{label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
