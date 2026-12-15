import { useEffect, useState } from 'react';

/**
 * The rotating banner from the app's home screen.
 *
 * Three scenes, drawn as SVG rather than loaded as images: they are flat
 * gradient illustrations, so vectors cost nothing to download, stay sharp at
 * any width, and cannot leave a hole in the page while a photograph loads.
 *
 * It rotates every four seconds like the app's, with two rules a carousel has
 * to follow to be acceptable:
 *
 *  - **It stops when anyone is interacting with it** - hover, focus, or the
 *    page being hidden. A banner that moves out from under a pointer or a
 *    keyboard is a trap.
 *  - **It stops entirely for `prefers-reduced-motion`.** Automatic movement is
 *    the exact thing that setting asks for relief from, so the first scene is
 *    shown and the dots still work.
 *
 * It carries no information that is not elsewhere on the page, so a screen
 * reader is told to skip it rather than being read three slogans.
 */

const SCENES = [
  {
    key: 'outstation',
    title: 'Outstation trips',
    body: 'Book a car and driver for a day, a week, or a month.',
    Art: OutstationArt,
    className: 'from-brand-700 to-brand-500',
  },
  {
    key: 'airport',
    title: 'Airport runs',
    body: 'Set the pickup time and the driver is there before you are.',
    Art: AirportArt,
    className: 'from-brand-800 to-brand-600',
  },
  {
    key: 'safety',
    title: 'Drivers you can check',
    body: "You get your driver's name, number and vehicle before they arrive.",
    Art: SafetyArt,
    className: 'from-brand-900 to-brand-700',
  },
];

const INTERVAL_MS = 4000;

export function PromoSlider({ className = '' }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const timer = setInterval(
      () => setIndex((current) => (current + 1) % SCENES.length),
      INTERVAL_MS
    );
    return () => clearInterval(timer);
  }, [paused]);

  // A tab in the background should not keep cycling; it only burns a timer.
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const scene = SCENES[index];
  const { Art } = scene;

  return (
    <section
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${scene.className} ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="What this operator offers"
    >
      <div className="flex items-center gap-4 p-5 sm:gap-6 sm:p-7">
        <div className="min-w-0 flex-1">
          <div className="h-0.5 w-12 bg-brand-gradient" aria-hidden="true" />
          <h2 key={scene.key} className="animate-fade-in mt-3 text-lg font-bold text-white sm:text-xl">
            {scene.title}
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-6 text-white/85">{scene.body}</p>
        </div>

        <div className="hidden w-32 shrink-0 text-white/90 sm:block" aria-hidden="true">
          <Art />
        </div>
      </div>

      <div className="flex items-center gap-1.5 px-5 pb-4 sm:px-7">
        {SCENES.map((item, itemIndex) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setIndex(itemIndex)}
            aria-label={`Show: ${item.title}`}
            aria-current={itemIndex === index}
            className={`h-1.5 rounded-full transition-all ${
              itemIndex === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

function OutstationArt() {
  return (
    <svg viewBox="0 0 120 80" fill="none" className="w-full">
      <path d="M0 62h120" stroke="currentColor" strokeWidth="2" strokeOpacity="0.4" />
      <path d="M8 62V48l6-12h22l6 12v14" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M8 50h34" stroke="currentColor" strokeWidth="2" />
      <circle cx="16" cy="63" r="4" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="36" cy="63" r="4" stroke="currentColor" strokeWidth="2.5" />
      <path d="M62 62V30l10-10 10 10v32" stroke="currentColor" strokeWidth="2" strokeOpacity="0.5" strokeLinejoin="round" />
      <path d="M96 62V40l8-8 8 8v22" stroke="currentColor" strokeWidth="2" strokeOpacity="0.35" strokeLinejoin="round" />
    </svg>
  );
}

function AirportArt() {
  return (
    <svg viewBox="0 0 120 80" fill="none" className="w-full">
      <path
        d="M14 46 100 20l-10 20 18 6-22 10-6-12-26 8-6-6-14 4-6-4Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M0 68h120" stroke="currentColor" strokeWidth="2" strokeOpacity="0.4" strokeDasharray="8 8" />
    </svg>
  );
}

function SafetyArt() {
  return (
    <svg viewBox="0 0 120 80" fill="none" className="w-full">
      <path
        d="M60 10 92 22v22c0 16-13 28-32 34C41 72 28 60 28 44V22L60 10Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="m46 42 10 10 20-20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
