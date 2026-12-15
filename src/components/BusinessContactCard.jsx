import { useEffect, useState } from 'react';
import { api, toApiError, unwrap } from '../lib/api';
import { COMPANY, COMPANY_ADDRESS } from '../lib/company';
import { formatPhone } from '../lib/format';
import { Alert } from './ui/Feedback';
import { Card, CardHeader, InfoList, InfoRow } from './ui/Card';
import { SectionSpinner } from './ui/Spinner';

/**
 * Who the customer is booking with.
 *
 * Fetched from `GET /public/business-contact`, never hardcoded: the operator
 * maintains these details in the admin panel and a stale number baked into a
 * bundle is worse than none. The endpoint 404s with
 * `BUSINESS_CONTACT_NOT_CONFIGURED` when the operator has not filled them in,
 * which is reported as "not available" rather than as an error - it is a
 * configuration state, not a failure.
 *
 * `contact` may be passed in instead, for a booking that carries its own
 * `businessContactSnapshot`. That snapshot is the one to show on a booking:
 * it is the number the customer was actually given, even after the operator
 * changes it. **A snapshot is never filled in from the fallback below** - if a
 * booking carries no contact, that is what the customer was given, and
 * inventing a number for it would misreport the record.
 *
 * For the *live* record, the operator's published details stand in when the
 * endpoint 404s, so the support page is never a dead end while the admin
 * record is still empty. See `lib/company.js`.
 */
export function BusinessContactCard({
  title = 'Booking with',
  description = 'Keep these details for any questions about your booking.',
  contact: provided = null,
}) {
  const [contact, setContact] = useState(provided);
  const [loading, setLoading] = useState(!provided);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (provided) {
      setContact(provided);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    api
      .get('/public/business-contact')
      .then((response) => {
        if (cancelled) return;
        setContact(unwrap(response)?.businessContact || null);
      })
      .catch((caught) => {
        if (!cancelled) setError(toApiError(caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [provided]);

  if (loading) {
    return (
      <Card>
        <CardHeader title={title} icon={<BuildingIcon />} />
        <SectionSpinner label="Loading contact details" />
      </Card>
    );
  }

  // The live record falls back to the operator's published details; a booking
  // snapshot does not - see the note above.
  const resolved =
    contact ||
    (provided
      ? null
      : {
          businessName: COMPANY.name,
          supportPhone: COMPANY.supportPhone,
          supportEmail: COMPANY.supportEmail,
          address: COMPANY_ADDRESS,
        });

  if (!resolved) {
    return (
      <Card>
        <CardHeader title={title} icon={<BuildingIcon />} />
        <Alert tone="info" className="mt-4">
          {error?.code === 'BUSINESS_CONTACT_NOT_CONFIGURED' || !error
            ? 'The operator has not published their contact details yet.'
            : error.message}
        </Alert>
      </Card>
    );
  }

  const supportPhone = resolved.supportPhone || resolved.adminPhone;
  const supportEmail = resolved.supportEmail || resolved.adminEmail;
  const whatsapp = resolved.whatsappNumber;

  return (
    <Card>
      <CardHeader title={title} description={description} icon={<BuildingIcon />} />

      <InfoList className="mt-3">
        {resolved.businessName ? (
          <InfoRow label="Business" value={resolved.businessName} emphasised />
        ) : null}
        {resolved.adminContactName ? (
          <InfoRow label="Contact" value={resolved.adminContactName} />
        ) : null}
        {supportPhone ? (
          <InfoRow
            label="Phone"
            value={
              <a
                href={`tel:${supportPhone}`}
                className="font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                {formatPhone(supportPhone)}
              </a>
            }
          />
        ) : null}
        {supportEmail ? (
          <InfoRow
            label="Email"
            value={
              <a
                href={`mailto:${supportEmail}`}
                className="break-all font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                {supportEmail}
              </a>
            }
          />
        ) : null}
        {whatsapp ? (
          <InfoRow
            label="WhatsApp"
            value={
              <a
                href={`https://wa.me/${whatsapp.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-brand-700 hover:underline dark:text-brand-300"
              >
                {formatPhone(whatsapp)}
              </a>
            }
          />
        ) : null}
        {resolved.address ? <InfoRow label="Address" value={resolved.address} /> : null}
        {resolved.supportHours ? <InfoRow label="Support hours" value={resolved.supportHours} /> : null}
        {resolved.workingHours && resolved.workingHours !== resolved.supportHours ? (
          <InfoRow label="Office hours" value={resolved.workingHours} />
        ) : null}
      </InfoList>
    </Card>
  );
}

function BuildingIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path
        d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 21V9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
