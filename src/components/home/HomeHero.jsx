import { useId } from 'react';
import { SERVICE_MODES } from '../../lib/constants';
import { Container } from '../layout/Container';
import { CarIcon, ClockIcon, PinIcon, PlaneIcon, ShieldCheckIcon, StopwatchIcon, SupportIcon, VanIcon } from '../icons';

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
    <section className="relative isolate overflow-hidden pb-24 sm:pb-32 lg:pb-36">
      <img
        src="/RAMNAD.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
     />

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

      <Container className="relative pt-5 sm:pt-5">
        {/* The service tabs, floating on the sky on tablet/desktop; on phones the
            search card right below already shows all modes without clipping. */}
        <div className="hidden justify-center sm:flex">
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
        <div className="mt-1 max-w-xl sm:mt-14 lg:mt-16">
          <h1 className="text-[2rem] font-extrabold leading-[1.08] tracking-tight text-ink dark:text-white sm:text-[2.625rem] lg:text-[3.25rem]">
            Every journey,
            <span className="mt-1 block w-fit text-brand-600 dark:text-brand-300">
              made easy.
              <JourneyRoadAnimation />
            </span>
          </h1>

          <p className="mt-3.5 text-sm font-medium text-ink-soft dark:text-slate-200 sm:mt-4 sm:text-base">
            Reliable rides. Clear fares. Comfortable travel.
          </p>

          <ul className="mt-5 grid grid-cols-3 gap-2 sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-4">
            {PROMISES.map(({ Icon, title, subtitle, tone }, index) => (
              <li key={title} className="flex items-center gap-2 sm:gap-3">
                {index > 0 ? (
                  <span className="mr-2 hidden h-9 w-px bg-slate-300/70 dark:bg-night-border sm:block" aria-hidden="true" />
                ) : null}
                <Icon className={`h-5 w-5 shrink-0 sm:h-7 sm:w-7 ${tone} dark:text-brand-300`} />
                <span className="text-xs font-bold leading-tight text-ink dark:text-white sm:text-sm">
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

/**
 * Animated curved road underline beneath "made easy." with a miniature car
 * gliding smoothly along the curve. Falls back to a static parked car when
 * `prefers-reduced-motion: reduce` is active.
 */
function JourneyRoadAnimation() {
  const uid = useId().replace(/:/g, '');
  const roadPathId = `${uid}-road-path`;
  const roadGradId = `${uid}-road-grad`;
  const carGradId = `${uid}-car-grad`;
  const beamGradId = `${uid}-beam-grad`;

  const roadPath = 'M 6 24 C 78 30, 174 28, 254 22';

  return (
    <svg
      viewBox="0 0 260 34"
      className="-mt-0.5 block h-auto w-full overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={roadGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
        <linearGradient id={carGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1f6aff" />
          <stop offset="100%" stopColor="#0055fd" />
        </linearGradient>
        <linearGradient id={beamGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>
        <path id={roadPathId} d={roadPath} />
      </defs>

      {/* Soft road glow + crisp curved amber underline */}
      <path
        d={roadPath}
        stroke="#fbbf24"
        strokeOpacity="0.22"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={roadPath}
        stroke={`url(#${roadGradId})`}
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />

      {/* Smoothly moving car following the curved line */}
      <g className="motion-reduce:hidden">
        <animateMotion
          dur="4.6s"
          repeatCount="indefinite"
          rotate="auto"
          calcMode="spline"
          keyPoints="0; 1"
          keyTimes="0; 1"
          keySplines="0.35 0.05 0.25 1"
        >
          <mpath href={`#${roadPathId}`} />
        </animateMotion>
        <g>
          <animate
            attributeName="opacity"
            values="0; 1; 1; 0; 0"
            keyTimes="0; 0.12; 0.84; 0.96; 1"
            dur="4.6s"
            repeatCount="indefinite"
          />
          <MiniCar carGradId={carGradId} beamGradId={beamGradId} animated />
        </g>
      </g>

      {/* Static fallback when reduced motion is preferred */}
      <g className="hidden motion-reduce:block" transform="translate(182 26.2) rotate(-3.5)">
        <MiniCar carGradId={carGradId} beamGradId={beamGradId} animated={false} />
      </g>
    </svg>
  );
}

function MiniCar({ carGradId, beamGradId, animated }) {
  return (
    <g>
      <ellipse cx="0" cy="-1.5" rx="13" ry="1.1" fill="#04102e" opacity="0.16" />
      <path d="M 15 -6.2 L 26 -8.8 L 26 -3.8 Z" fill={`url(#${beamGradId})`} />

      {/* Roof taxi/travel indicator */}
      <rect x="-3.4" y="-16.2" width="6" height="2.2" rx="0.9" fill="#fbbf24" />

      {/* Car body */}
      <path
        d="M -14.2 -6.0 C -14.2 -8.4 -12.4 -9.6 -9.6 -10.0 L -5.4 -13.9 C -4.5 -14.7 -3.3 -15.0 -1.7 -15.0 L 3.4 -15.0 C 5.1 -15.0 6.4 -14.5 7.4 -13.4 L 10.8 -9.9 L 13.4 -9.2 C 14.8 -8.8 15.6 -7.6 15.6 -6.0 L 15.6 -5.0 C 15.6 -4.0 14.8 -3.4 13.8 -3.4 L -13.2 -3.4 C -14.2 -3.4 -14.8 -4.1 -14.8 -5.1 Z"
        fill={`url(#${carGradId})`}
      />

      {/* Side glass */}
      <path d="M -7.7 -9.9 L -4.8 -13.2 L -0.9 -13.2 L -0.9 -9.9 Z" fill="#dce8ff" />
      <path
        d="M 0.4 -13.2 L 3.5 -13.2 C 4.6 -13.2 5.4 -12.8 6.1 -12.1 L 8.4 -9.9 L 0.4 -9.9 Z"
        fill="#dce8ff"
      />

      {/* Subtle body accent & lights */}
      <path d="M -9.2 -7.0 L 10.2 -7.0" stroke="#8db4ff" strokeWidth="0.7" strokeLinecap="round" opacity="0.6" />
      <ellipse cx="14.7" cy="-6.4" rx="1.1" ry="0.85" fill="#fef08a" />
      <rect x="-14.5" y="-7.1" width="1.3" height="1.6" rx="0.6" fill="#fb7185" />

      {/* Wheel wells & rotating wheels */}
      <circle cx="-8.6" cy="-4.1" r="3.1" fill="#04102e" opacity="0.3" />
      <circle cx="8.6" cy="-4.1" r="3.1" fill="#04102e" opacity="0.3" />
      {[-8.6, 8.6].map((wx) => (
        <g key={wx} transform={`translate(${wx} -4.1)`}>
          <circle r="2.6" fill="#0f172a" />
          <circle r="1.35" fill="#e2e8f0" />
          <g>
            <path d="M -0.9 0 H 0.9 M 0 -0.9 V 0.9" stroke="#64748b" strokeWidth="0.55" strokeLinecap="round" />
            {animated ? (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur="0.7s"
                repeatCount="indefinite"
              />
            ) : null}
          </g>
        </g>
      ))}
    </g>
  );
}
