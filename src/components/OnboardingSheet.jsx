import { useEffect, useState } from 'react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

/**
 * The first-run introduction, from the app's onboarding screen.
 *
 * Shown once per browser and then never again - the flag is written the moment
 * it opens, not when it is finished, because somebody who dismisses it has
 * decided and must not be shown it a second time for having decided quickly.
 *
 * It is a dialog on the home page rather than a route of its own. On the app
 * an onboarding *screen* makes sense because there is nothing behind it; on
 * the web there is a working booking form behind it, and redirecting a visitor
 * away from the page they asked for to show them a tour would be worse than
 * offering it over the top of it. "Skip" is on every slide for the same
 * reason.
 *
 * It carries no information that is not also in "How booking works", which
 * stays reachable from the header and the footer afterwards.
 */

const STORAGE_KEY = 'travels.customer.onboardingSeen';

const SLIDES = [
  {
    title: 'Hire a vehicle with a driver',
    body: 'Book one specific car for the dates you need it, at a rate the operator set. No auction, no surge, no surprise at the end.',
    Art: FleetArt,
  },
  {
    title: 'See the whole cost first',
    body: 'The hire charge, the day count and any refundable deposit are itemised before you confirm - and the figure you agree to is the figure that is charged.',
    Art: ReceiptArt,
  },
  {
    title: 'Track it from here',
    body: "Your booking, your driver's name and number, and the payment status all live on one page. We text you as soon as a driver is assigned.",
    Art: TrackArt,
  },
];

export function useOnboarding() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let seen = true;
    try {
      seen = window.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      // Private mode: treat it as seen rather than showing it every visit.
    }

    if (!seen) {
      setOpen(true);
      try {
        window.localStorage.setItem(STORAGE_KEY, 'true');
      } catch {
        // Nothing to do; it simply will not be remembered.
      }
    }
  }, []);

  return { open, close: () => setOpen(false) };
}

export function OnboardingSheet({ open, onClose }) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;
  const { Art } = slide;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Welcome (${index + 1} of ${SLIDES.length})`}
      footer={
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={onClose}>
            Skip
          </Button>

          <div className="flex items-center gap-2">
            {index > 0 ? (
              <Button variant="secondary" onClick={() => setIndex(index - 1)}>
                Back
              </Button>
            ) : null}
            <Button
              variant="cta"
              onClick={() => (isLast ? onClose() : setIndex(index + 1))}
            >
              {isLast ? 'Start booking' : 'Next'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center">
        <div className="w-40 text-brand-600 dark:text-brand-300" aria-hidden="true">
          <Art />
        </div>

        <h3 className="mt-5 text-lg font-bold text-ink dark:text-white">{slide.title}</h3>
        <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
          {slide.body}
        </p>

        <div className="mt-5 flex gap-1.5" role="tablist" aria-label="Slides">
          {SLIDES.map((item, itemIndex) => (
            <button
              key={item.title}
              type="button"
              role="tab"
              aria-selected={itemIndex === index}
              aria-label={item.title}
              onClick={() => setIndex(itemIndex)}
              className={`h-1.5 rounded-full transition-all ${
                itemIndex === index
                  ? 'w-6 bg-brand-600'
                  : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-600'
              }`}
            />
          ))}
        </div>
      </div>
    </Modal>
  );
}

function FleetArt() {
  return (
    <svg viewBox="0 0 160 100" fill="none" className="w-full">
      <path d="M0 78h160" stroke="currentColor" strokeWidth="2" strokeOpacity="0.3" />
      <path
        d="M22 78V56l9-18h38l9 18v22"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M22 58h56" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="34" cy="79" r="6" stroke="currentColor" strokeWidth="3" />
      <circle cx="66" cy="79" r="6" stroke="currentColor" strokeWidth="3" />
      <path
        d="M96 78V62l7-14h30l7 14v16"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeOpacity="0.45"
        strokeLinejoin="round"
      />
      <circle cx="106" cy="79" r="5" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.45" />
      <circle cx="131" cy="79" r="5" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.45" />
    </svg>
  );
}

function ReceiptArt() {
  return (
    <svg viewBox="0 0 160 100" fill="none" className="w-full">
      <path
        d="M52 10h56v80l-9-6-9 6-10-6-9 6-10-6-9 6V10Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M64 30h32M64 44h32M64 58h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function TrackArt() {
  return (
    <svg viewBox="0 0 160 100" fill="none" className="w-full">
      <circle cx="40" cy="26" r="7" stroke="currentColor" strokeWidth="3" />
      <circle cx="120" cy="74" r="7" stroke="currentColor" strokeWidth="3" />
      <path
        d="M48 26h36a14 14 0 0 1 0 28H58a14 14 0 0 0 0 28h54"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="2 9"
      />
    </svg>
  );
}
