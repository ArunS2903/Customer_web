import { useEffect, useState } from 'react';
import { api, unwrap } from '../lib/api';
import { useAuth } from '../auth/AuthContext';
import { BusinessContactCard } from '../components/BusinessContactCard';
import { Alert } from '../components/ui/Feedback';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';

/**
 * How to reach the operator.
 *
 * Unauthenticated, as in the app: `GET /public/business-contact` needs no
 * session, so somebody who cannot sign in can still find a phone number. That
 * is the single most important property of this page - it has to work for the
 * customer whose account is the problem.
 *
 * "Before you call" is shown only to a signed-in customer, because it is about
 * their own bookings. A signed-out visitor is not told to find a booking code
 * they cannot look up.
 */
export function SupportPage() {
  const { isAuthenticated } = useAuth();
  const [contact, setContact] = useState(null);

  // Fetched here as well as inside the card, only for the legal links - the
  // card renders the contact details and this renders the footer links from
  // the same record.
  useEffect(() => {
    let cancelled = false;

    api
      .get('/public/business-contact')
      .then((response) => {
        if (!cancelled) setContact(unwrap(response)?.businessContact || null);
      })
      .catch(() => {
        // The card reports a failure; a second banner would be noise.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const legalLinks = [
    contact?.websiteUrl ? { href: contact.websiteUrl, label: 'Website' } : null,
    contact?.termsUrl ? { href: contact.termsUrl, label: 'Terms of service' } : null,
    contact?.privacyUrl ? { href: contact.privacyUrl, label: 'Privacy policy' } : null,
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Support"
        description="Questions about a booking, a vehicle or a payment go to the operator directly."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <BusinessContactCard
            title="Contact the operator"
            description="These details come from the operator's own records."
          />

          {isAuthenticated ? (
            <Card>
              <CardHeader title="Before you call" />
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                <li>
                  Have your <strong className="font-semibold">booking code</strong> ready - it is on
                  the booking, and it is the first thing they will ask for.
                </li>
                <li>
                  Driver details, the fare and the payment status are all on the
                  booking itself, usually faster than asking.
                </li>
                <li>
                  To cancel, open the booking and use "Cancel this booking" - it
                  shows what cancelling right now would cost before you commit.
                </li>
              </ul>
              <div className="mt-4">
                <Button variant="secondary" fullWidth to="/bookings">
                  Open my bookings
                </Button>
              </div>
            </Card>
          ) : (
            <Alert tone="info">
              You do not need an account to contact the operator. If you are
              asking about a booking you already have, have the booking code
              from your confirmation message to hand.
            </Alert>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Common questions" />
            <dl className="mt-4 space-y-4">
              {[
                {
                  q: 'When is my booking confirmed?',
                  a: 'A new booking starts as Pending while the operator checks it. They confirm it and assign a driver, and we text you the driver\u2019s name and number.',
                },
                {
                  q: 'When is my payment marked paid?',
                  a: 'An online payment is marked paid only after the operator confirms it against their bank. Submitting your reference moves it to Awaiting Verification, which is as far as this site can take it.',
                },
                {
                  q: 'Can I cancel?',
                  a: 'Yes, until a trip is under way. Open the booking and use Cancel this booking - it shows what cancelling right now would cost before you commit.',
                },
                {
                  q: 'Is the security deposit refundable?',
                  a: 'Yes. It is quoted separately from the hire charge and comes back to you when the vehicle does.',
                },
                {
                  q: 'Can I change my mobile number?',
                  a: 'Yes, from Personal details in your account. A verified number is changed by entering a code sent to the new one, so nobody else can move your account onto their phone.',
                },
                {
                  q: 'Can I delete my account?',
                  a: 'You can ask the operator to close it, from your account page. Your bookings stay on their records - they have to, for their accounts - and signing in again cancels the request.',
                },
              ].map((item) => (
                <div key={item.q}>
                  <dt className="text-sm font-semibold text-ink dark:text-slate-100">{item.q}</dt>
                  <dd className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {item.a}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          {legalLinks.length ? (
            <Card>
              <CardHeader title="Legal" description="Published by the operator." />
              <ul className="mt-3 space-y-2">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {link.label} &nearr;
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
