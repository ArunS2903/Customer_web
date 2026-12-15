import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { COMPANY } from '../../lib/company';
import { useBusinessContact } from '../../lib/useBusinessContact';
import { Container } from './Container';
import { LogoWordmark } from './Logo';

/**
 * The site footer: who the operator is, where they are, and how to reach a
 * person.
 *
 * The address and the support details come from `useBusinessContact`, which
 * prefers `GET /public/business-contact` and falls back to the operator's
 * published details - so this is correct now and stays correct once the admin
 * record is filled in.
 *
 * The phone and the email are real links, not text: on a phone the number is
 * the fastest route to a human, and making somebody copy it out by hand is a
 * small cruelty when their driver has not arrived.
 */
export function SiteFooter({ onOpenHelp }) {
  const { isAuthenticated } = useAuth();
  const contact = useBusinessContact();
  const year = new Date().getFullYear();

  const links = [
    { to: '/', label: 'Book a Cab' },
    { to: '/vehicles', label: 'Our Fleet' },
    ...(isAuthenticated ? [{ to: '/bookings', label: 'My Bookings' }] : []),
    { to: '/#offers', label: 'Offers' },
    { to: '/support', label: 'Help & Support' },
  ];

  return (
    /*
      `pb-20` below `lg`: the footer is the last thing in the document, and the
      mobile nav is `fixed bottom-0`, so without clearance the nav sits on top
      of the copyright line once the page is scrolled to the end. `main` has
      its own padding, which does nothing for anything rendered after it.
    */
    <footer className="mt-16 border-t border-slate-200 bg-white pb-20 dark:border-night-border dark:bg-night-surface lg:pb-0">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {/* Who */}
        <div className="sm:col-span-2 lg:col-span-1">
          <LogoWordmark className="h-10" />
          <p className="mt-3 text-sm font-semibold text-brand-700 dark:text-brand-300">
            {COMPANY.tagline}
          </p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-400">
            Car and driver hire across Tamil Nadu - airport runs, outstation
            trips and tempo travellers, booked online and confirmed by the
            operator.
          </p>
        </div>

        {/* Where to go */}
        <nav aria-labelledby="footer-links-heading">
          <h2
            id="footer-links-heading"
            className="text-sm font-bold uppercase tracking-wide text-ink dark:text-white"
          >
            Quick links
          </h2>
          <ul className="mt-4 space-y-2.5">
            {links.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className="text-sm text-slate-600 transition hover:text-brand-700 hover:underline dark:text-slate-400 dark:hover:text-brand-300"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={onOpenHelp}
                className="text-left text-sm text-slate-600 transition hover:text-brand-700 hover:underline dark:text-slate-400 dark:hover:text-brand-300"
              >
                How booking works
              </button>
            </li>
          </ul>
        </nav>

        {/* Where they are */}
        <section aria-labelledby="footer-address-heading">
          <h2
            id="footer-address-heading"
            className="text-sm font-bold uppercase tracking-wide text-ink dark:text-white"
          >
            Our office
          </h2>
          <address className="mt-4 flex gap-3 not-italic">
            <PinGlyph />
            <span className="text-sm leading-6 text-slate-600 dark:text-slate-400">
              {contact.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </span>
          </address>
          {contact.officeHours ? (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-500">
              Office hours: {contact.officeHours}
            </p>
          ) : null}
        </section>

        {/* How to reach a person */}
        <section aria-labelledby="footer-support-heading">
          <h2
            id="footer-support-heading"
            className="text-sm font-bold uppercase tracking-wide text-ink dark:text-white"
          >
            Customer support
          </h2>

          <ul className="mt-4 space-y-4">
            <li className="flex gap-3">
              <PhoneGlyph />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-slate-500 dark:text-slate-500">
                  Call us
                </span>
                <a
                  href={`tel:${contact.phone}`}
                  className="block text-sm font-bold text-ink transition hover:text-brand-700 dark:text-slate-100 dark:hover:text-brand-300"
                >
                  {contact.phoneDisplay}
                </a>
              </span>
            </li>

            <li className="flex gap-3">
              <MailGlyph />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-slate-500 dark:text-slate-500">
                  Email us
                </span>
                <a
                  href={`mailto:${contact.email}`}
                  className="block break-all text-sm font-bold text-ink transition hover:text-brand-700 dark:text-slate-100 dark:hover:text-brand-300"
                >
                  {contact.email}
                </a>
              </span>
            </li>

            {contact.supportHours ? (
              <li className="text-sm text-slate-500 dark:text-slate-500">
                Support hours: {contact.supportHours}
              </li>
            ) : null}
          </ul>
        </section>
      </Container>

      <div className="border-t border-slate-200 dark:border-night-border">
        <Container className="flex flex-col gap-2 py-5 text-xs text-slate-500 dark:text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {contact.name}. All rights reserved.
          </p>
          <p>Prices, availability and payment options come from the operator's own system.</p>
        </Container>
      </div>
    </footer>
  );
}

// --- Glyphs -----------------------------------------------------------------

const GLYPH = 'mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300';

function PinGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={GLYPH} aria-hidden="true">
      <path
        d="M12 21.2s6.6-5.6 6.6-10.4a6.6 6.6 0 0 0-13.2 0C5.4 15.6 12 21.2 12 21.2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10.5" r="2.5" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function PhoneGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={GLYPH} aria-hidden="true">
      <path
        d="M6.4 3.6h3l1.5 3.8-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 3.8 1.5v3a1.8 1.8 0 0 1-2 1.8A15.6 15.6 0 0 1 4.6 5.6a1.8 1.8 0 0 1 1.8-2Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MailGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={GLYPH} aria-hidden="true">
      <rect x="3" y="5.5" width="18" height="13" rx="2.4" stroke="currentColor" strokeWidth="1.7" />
      <path d="m3.8 7 7.1 5.2a2 2 0 0 0 2.2 0L20.2 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
