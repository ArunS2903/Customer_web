import { useState } from 'react';
import { formatPhone } from '../../lib/format';
import { Alert } from '../ui/Feedback';
import { Button } from '../ui/Button';
import { Card, CardHeader } from '../ui/Card';
import { Modal } from '../ui/Modal';

/**
 * The two things a customer does from a live booking: reach a person, and find
 * the pickup point.
 *
 * **The snapshot is preferred over the live contact details**, as in the app.
 * `booking.businessContact` is the number the customer was actually given when
 * the booking was made; the operator may have changed it since, and quoting a
 * booking against a number that was never on it wastes everybody's time.
 *
 * Every message is pre-filled with the booking code, because the first thing
 * the operator will ask for is the booking code.
 */
export function BookingActionsCard({ booking }) {
  const [contactOpen, setContactOpen] = useState(false);

  const contact = booking.businessContact || {};
  const phone = contact.supportPhone || contact.adminPhone;
  const email = contact.supportEmail || contact.adminEmail;
  const whatsapp = contact.whatsappNumber || phone;

  const pickup = booking.pickup;
  const destination = booking.destination;

  const quote = `Booking ${booking.bookingCode}`;

  return (
    <>
      <Card>
        <CardHeader title="Need a hand?" icon={<HelpIcon />} />

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" fullWidth onClick={() => setContactOpen(true)}>
            Contact the operator
          </Button>

          {hasCoordinates(pickup) ? (
            <a
              href={directionsUrl(pickup, destination)}
              target="_blank"
              rel="noreferrer noopener"
              className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50 dark:bg-night-alt dark:text-slate-200 dark:ring-night-border dark:hover:bg-slate-700"
            >
              <MapIcon />
              Directions to pickup
            </a>
          ) : null}
        </div>

        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
          Quote <strong className="font-semibold">{booking.bookingCode}</strong> and the operator
          can find this booking straight away.
        </p>
      </Card>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title="Contact the operator"
        description={`About booking ${booking.bookingCode}.`}
      >
        {!phone && !email ? (
          <Alert tone="info">
            The operator has not published contact details for this booking.
          </Alert>
        ) : (
          <div className="space-y-2">
            {phone ? (
              <ContactLink
                href={`tel:${phone}`}
                title="Call"
                detail={formatPhone(phone)}
                icon={<PhoneIcon />}
              />
            ) : null}

            {whatsapp ? (
              <ContactLink
                href={`https://wa.me/${whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(quote)}`}
                title="WhatsApp"
                detail="Opens with your booking code already typed"
                icon={<ChatIcon />}
                external
              />
            ) : null}

            {email ? (
              <ContactLink
                href={`mailto:${email}?subject=${encodeURIComponent(quote)}`}
                title="Email"
                detail={email}
                icon={<MailIcon />}
              />
            ) : null}

            {contact.address ? (
              <div className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
                <p className="font-medium text-ink dark:text-slate-100">Office</p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-400">{contact.address}</p>
              </div>
            ) : null}

            {contact.supportHours ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Support hours: {contact.supportHours}
              </p>
            ) : null}
          </div>
        )}
      </Modal>
    </>
  );
}

function ContactLink({ href, title, detail, icon, external = false }) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
      className="tap-target flex items-center gap-3 rounded-lg p-3 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50 dark:ring-night-border dark:hover:bg-slate-800/60"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-200"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink dark:text-slate-100">{title}</span>
        <span className="block break-all text-xs text-slate-500 dark:text-slate-400">{detail}</span>
      </span>
    </a>
  );
}

function hasCoordinates(place) {
  return (
    Number.isFinite(Number(place?.latitude)) &&
    Number.isFinite(Number(place?.longitude)) &&
    !(Number(place.latitude) === 0 && Number(place.longitude) === 0)
  );
}

/**
 * Google Maps directions to the pickup, continuing to the drop when we have
 * one. No origin is given: the maps app knows where the customer is and we do
 * not need to ask for their location to draw a route for them.
 */
function directionsUrl(pickup, destination) {
  const params = new URLSearchParams({
    api: '1',
    destination: hasCoordinates(destination)
      ? `${destination.latitude},${destination.longitude}`
      : `${pickup.latitude},${pickup.longitude}`,
  });

  if (hasCoordinates(destination)) {
    params.set('waypoints', `${pickup.latitude},${pickup.longitude}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M9.8 9.5a2.2 2.2 0 1 1 3 2.1c-.5.2-.8.7-.8 1.2v.4M12 16.3h.01"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2-6-2Zm0 0v14m6-12v14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M4 12a8 8 0 1 1 3.3 6.5L4 20l1.3-3.5A7.9 7.9 0 0 1 4 12Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <rect x="3" y="5.5" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="m4 7 8 5.5L20 7" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
