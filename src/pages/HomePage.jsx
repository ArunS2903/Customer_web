import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HIRE_LIMITS, SERVICE_MODES } from '../lib/constants';
import { useAuth } from '../auth/AuthContext';
import { useServerConfig } from '../config/ServerConfigContext';
import { BookingSearchCard } from '../components/booking/BookingSearchCard';
import { ActiveBookingCard } from '../components/home/ActiveBookingCard';
import { FleetPreview } from '../components/home/FleetPreview';
import { HomeHero } from '../components/home/HomeHero';
import { OfferTiles } from '../components/home/OfferTiles';
import { RideCategories } from '../components/home/RideCategories';
import { SectionHeading } from '../components/home/SectionHeading';
import { TrustBar } from '../components/home/TrustBar';
import { Container } from '../components/layout/Container';
import { HelpSheet } from '../components/HelpSheet';
import { OnboardingSheet, useOnboarding } from '../components/OnboardingSheet';
import { Alert } from '../components/ui/Feedback';

/**
 * The home page, and step 1 of the booking flow.
 *
 * The page is a stack of full-bleed bands - the hero's sky and the page
 * background both run edge to edge - while every band's *contents* line up on
 * the shared `Container`. That is what lets the search bar sit nearly edge to
 * edge on a desktop monitor without the headings drifting out of alignment.
 *
 * The order is the order of what somebody arriving actually needs:
 *
 *   1. the hero, which says what this is to a first-time visitor;
 *   2. the search bar, overlapping the hero, because it is the one thing
 *      every visitor is here to use;
 *   3. **their live booking**, because that is why most returning visitors
 *      opened the site at all;
 *   4. the classes, the trip types and the fleet, for browsing.
 *
 * `serviceMode` lives here rather than in either control that shows it: the
 * hero's tabs and the search bar's tabs are one choice rendered twice, and two
 * tab strips on one screen that disagree would be a bug a customer could see.
 *
 * The hire limits come from `GET /public/app-config` so the date pickers
 * enforce what this deployment allows, falling back to the local table if that
 * call fails - a config request that times out must not stop somebody booking
 * a car.
 */
export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { hireMaxDays, hireMaxAdvanceDays } = useServerConfig();

  const [serviceMode, setServiceMode] = useState(SERVICE_MODES[0].value);
  const [helpOpen, setHelpOpen] = useState(false);
  const onboarding = useOnboarding();

  return (
    <>
      <HomeHero serviceMode={serviceMode} onServiceMode={setServiceMode} />

      {/* The search bar rides up over the hero, as in the reference. */}
      <Container className="relative z-10 -mt-16 sm:-mt-28 lg:-mt-32">
        <BookingSearchCard
          maxDays={hireMaxDays || HIRE_LIMITS.MAX_DAYS}
          maxAdvanceDays={hireMaxAdvanceDays || HIRE_LIMITS.MAX_ADVANCE_DAYS}
          serviceMode={serviceMode}
          onServiceMode={setServiceMode}
        />

        <ActiveBookingCard className="mt-4" />

        {!isAuthenticated ? (
          <Alert tone="info" className="mt-4">
            You can browse our fleet now.{' '}
            <Link to="/login" className="font-semibold underline">
              Sign in
            </Link>{' '}
            or{' '}
            <Link to="/register" className="font-semibold underline">
              create an account
            </Link>{' '}
            with your mobile number when you are ready to book - we need a number
            to text your driver details to.
          </Alert>
        ) : null}
      </Container>

      <Container className="mt-12 space-y-12 sm:mt-14 sm:space-y-14">
        <RideCategories />

        <OfferTiles />

        <FleetPreview />

        {/* The app's three-step explainer, for anybody who has not hired a car this way */}
        <section aria-labelledby="how-it-works-heading">
          <SectionHeading
            id="how-it-works-heading"
            title="How a hire works"
            description="The same three steps as the mobile app."
          />

          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'Your dates come first',
                body: 'Which vehicles are free depends on when you want one, so we ask for the dates before showing you cars.',
              },
              {
                title: 'One specific vehicle',
                body: 'You book a particular car, held for your dates. Nobody else can take it once the booking is made.',
              },
              {
                title: 'The operator takes it from there',
                body: 'They confirm the booking and assign a driver, and we text their name and number to you.',
              },
            ].map((step, index) => (
              <li
                key={step.title}
                className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-night-surface dark:ring-night-border"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-sm font-extrabold text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-base font-bold text-ink dark:text-slate-100">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="tap-target mt-4 text-sm font-bold text-brand-700 hover:underline dark:text-brand-300"
          >
            More detail
          </button>
        </section>

        <TrustBar />
      </Container>

      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
      <OnboardingSheet open={onboarding.open} onClose={onboarding.close} />
    </>
  );
}
