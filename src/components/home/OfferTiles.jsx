import { Link } from 'react-router-dom';
import { ArrowRightIcon, PlaneIcon, ShieldCheckIcon, SparkIcon } from '../icons';
import { SectionHeading } from './SectionHeading';

/**
 * The three banner tiles from the reference.
 *
 * **These are trip types, not discounts.** This deployment has no offers or
 * promotions endpoint - there is nothing in the API that could tell us a price
 * is reduced - so no tile claims a saving, a percentage or a code. Each one is
 * a way into a real part of the site. Printing "20% off" over a backend that
 * has never heard of a coupon would be a number invented on a customer's
 * screen, and they would find out at the payment step.
 *
 * The slot is ready for the real thing: pass `offers` and they are rendered in
 * place of these, in the same three positions.
 */

const TONES = {
  blue: {
    panel: 'from-brand-600 to-brand-500',
    wash: 'text-white/15',
    chip: 'bg-white/20 text-white',
  },
  amber: {
    panel: 'from-amber-500 to-orange-400',
    wash: 'text-white/20',
    chip: 'bg-white/25 text-white',
  },
  purple: {
    panel: 'from-violet-600 to-fuchsia-500',
    wash: 'text-white/15',
    chip: 'bg-white/20 text-white',
  },
};

const DEFAULT_TILES = [
  {
    key: 'outstation',
    Icon: SparkIcon,
    title: 'Outstation Trips',
    body: 'Book a car and driver by the day.',
    to: '/vehicles',
    tone: 'blue',
  },
  {
    key: 'airport',
    Icon: PlaneIcon,
    title: 'Airport Rides',
    body: 'Set the pickup time and the driver is waiting.',
    to: '/vehicles',
    tone: 'amber',
  },
  {
    key: 'safety',
    Icon: ShieldCheckIcon,
    title: 'Safe & Reliable',
    body: "Your driver's name and number before they arrive.",
    to: '/support',
    tone: 'purple',
  },
];

export function OfferTiles({ className = '', offers = null }) {
  const tiles = offers?.length ? offers.slice(0, 3) : DEFAULT_TILES;

  return (
    <section className={className} aria-labelledby="offers-heading" id="offers">
      <SectionHeading id="offers-heading" title="Offers for your next trip" />

      <ul className="mt-6 grid gap-4 lg:grid-cols-3">
        {tiles.map(({ key, Icon = SparkIcon, title, body, to, tone }) => {
          const palette = TONES[tone] || TONES.blue;

          return (
            <li key={key}>
              <Link
                to={to}
                className={`group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r ${palette.panel} p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600`}
              >
                {/* The faded scenery behind the text in the reference */}
                <svg
                  viewBox="0 0 400 140"
                  preserveAspectRatio="xMaxYMid slice"
                  className={`pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 ${palette.wash}`}
                  aria-hidden="true"
                >
                  <path d="M0 140 90 54c14-13 36-13 50 0l66 62 44-40c13-12 33-12 46 0l104 64Z" fill="currentColor" />
                  <circle cx="330" cy="36" r="26" fill="currentColor" />
                </svg>

                <span
                  className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${palette.chip}`}
                >
                  <Icon className="h-6 w-6" />
                </span>

                <span className="relative min-w-0 flex-1">
                  <span className="block text-lg font-extrabold leading-tight tracking-tight text-white">
                    {title}
                  </span>
                  <span className="mt-1 block text-sm font-medium text-white/90">{body}</span>
                </span>

                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow-sm transition group-hover:translate-x-0.5">
                  <ArrowRightIcon className="h-[18px] w-[18px]" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
