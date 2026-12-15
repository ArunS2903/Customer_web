import { Link } from 'react-router-dom';
import { APP_NAME } from '../../lib/api';
import { LogoLockup } from './Logo';

/**
 * The frame around the sign-in, sign-up, OTP and password pages.
 *
 * Two columns on a wide screen and one on a narrow one. The decorative panel
 * is `hidden lg:flex` rather than merely squashed, so a phone gets the form at
 * full width with nothing competing for the viewport.
 */
export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-[#f1f3ff] dark:bg-night-bg">
      {/* Form column */}
      <div className="flex w-full flex-col justify-center px-5 py-10 sm:px-8 lg:w-[52%] lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex rounded-lg" aria-label={`${APP_NAME} home`}>
            <LogoLockup />
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-ink dark:text-white sm:text-3xl">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{subtitle}</p>
          ) : null}

          <div className="mt-8 animate-fade-in">{children}</div>

          {footer ? (
            <div className="mt-8 text-sm text-slate-600 dark:text-slate-400">{footer}</div>
          ) : null}
        </div>
      </div>

      {/* Decorative column. aria-hidden: it repeats nothing the form does not say. */}
      <div
        aria-hidden="true"
        className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-hero-gradient p-14 dark:bg-hero-gradient-dark lg:flex"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 70% 60%, white 1px, transparent 1px)',
            backgroundSize: '48px 48px, 64px 64px',
          }}
        />

        {/* The logo sweep as a band, the way the app uses it. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-brand-gradient" />

        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/80">
            Vehicle hire
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-bold leading-tight text-white">
            Pick your dates, pick your car, and we will take it from there.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-white/90">
            The same fleet and the same prices as the mobile app - this site and
            the app book against one system.
          </p>
        </div>

        <ul className="relative space-y-3 text-sm text-white/90">
          {[
            'A specific vehicle held for your dates',
            'The full cost before you confirm',
            'Pay online or when your travel is complete',
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25">
                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3 w-3 text-white">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.8a1 1 0 0 1 .1 1.4l-7 8a1 1 0 0 1-1.5 0l-3.5-3.5a1 1 0 0 1 1.4-1.4l2.8 2.7 6.3-7.2a1 1 0 0 1 1.4-.1Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
