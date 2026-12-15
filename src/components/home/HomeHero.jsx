import { SERVICE_MODES } from '../../lib/constants';
import { Container } from '../layout/Container';
import { CarIcon, ClockIcon, PinIcon, PlaneIcon, ShieldCheckIcon, StopwatchIcon, SupportIcon, VanIcon } from '../icons';
import { HeroScene } from './HeroScene';

/**
 * The hero: the service tabs, the promise, and the three things a first-time
 * visitor wants to know before they will type an address.
 *
 * The service tabs are the *same state* as the ones on the search bar below,
 * not a second control that happens to look alike - two tab strips on one
 * screen that disagree with each other is the fastest way to lose someone's
 * trust in a booking form. `serviceMode` is owned by the page and passed to
 * both.
 *
 * The scrim over the artwork is what makes the headline legible, and it has to
 * be heavier on a phone: there the text sits *over* the vehicles rather than
 * beside them, because there is no room for two columns.
 */

const MODE_ICONS = {
  'ride-now': CarIcon,
  airport: PlaneIcon,
  hourly: ClockIcon,
  outstation: PinIcon,
  tempo: VanIcon,
};

const PROMISES = [
  { Icon: ShieldCheckIcon, title: 'Verified', subtitle: 'Drivers', tone: 'text-emerald-600' },
  { Icon: StopwatchIcon, title: 'On-time', subtitle: 'Pickup', tone: 'text-brand-600' },
  { Icon: SupportIcon, title: '24/7', subtitle: 'Support', tone: 'text-brand-600' },
];

export function HomeHero({ serviceMode, onServiceMode }) {
  return (
    <section className="relative isolate overflow-hidden pb-28 sm:pb-32 lg:pb-36">
      <HeroScene className="absolute inset-0 -z-20 h-full w-full" />

      {/*
        Two scrims, not one. The horizontal wash keeps the headline readable on
        a wide screen without greying out the artwork on the right; the vertical
        one stops the white search bar below from meeting bright sky on an
        awkward line.
      */}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-b from-white/95 via-white/85 to-white/45 dark:from-night-bg/95 dark:via-night-bg/85 dark:to-night-bg/50 sm:bg-gradient-to-r sm:from-white/95 sm:via-white/60 sm:to-transparent sm:dark:from-night-bg/95 sm:dark:via-night-bg/70 sm:dark:to-night-bg/20"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-[#f1f3ff] to-transparent dark:from-night-bg"
        aria-hidden="true"
      />

      <Container className="relative pt-4 sm:pt-5">
        {/* The service tabs, floating on the sky as in the reference */}
        <div className="flex justify-center">
          <div
            role="group"
            aria-label="Service type"
            className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-white/95 p-1.5 shadow-lg ring-1 ring-white/70 backdrop-blur dark:bg-night-surface/95 dark:ring-night-border"
          >
            {SERVICE_MODES.map((mode) => {
              const ModeIcon = MODE_ICONS[mode.value] || CarIcon;
              const isSelected = mode.value === serviceMode;

              return (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onServiceMode(mode.value)}
                  className={[
                    'tap-target flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition sm:px-5',
                    isSelected
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                  ].join(' ')}
                >
                  <ModeIcon
                    className={`h-5 w-5 ${
                      isSelected
                        ? 'text-brand-600 dark:text-brand-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="whitespace-nowrap">{mode.longLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* The promise. One column on a phone, half the width on a desktop. */}
        <div className="mt-10 max-w-xl sm:mt-14 lg:mt-16">
          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-ink dark:text-white sm:text-5xl lg:text-6xl">
            Every journey,
            <span className="relative mt-1 block w-fit text-brand-600 dark:text-brand-300">
              made easy.
              {/* The underline sweep from the reference, drawn so it follows the text width */}
              <svg
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                className="absolute -bottom-1 left-0 h-2.5 w-full text-amber-400"
                aria-hidden="true"
              >
                <path
                  d="M2 8.5C40 3 110 1.5 198 5.5"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-5 text-base font-medium text-ink-soft dark:text-slate-200 sm:text-lg">
            Reliable rides. Clear fares. Comfortable travel.
          </p>

          <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-4 sm:gap-x-7">
            {PROMISES.map(({ Icon, title, subtitle, tone }, index) => (
              <li key={title} className="flex items-center gap-3">
                {index > 0 ? (
                  <span className="mr-2 hidden h-9 w-px bg-slate-300/70 dark:bg-night-border sm:block" aria-hidden="true" />
                ) : null}
                <Icon className={`h-7 w-7 shrink-0 ${tone} dark:text-brand-300`} />
                <span className="text-sm font-bold leading-tight text-ink dark:text-white">
                  {title}
                  <span className="block font-semibold text-ink-muted dark:text-slate-300">{subtitle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
