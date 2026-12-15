import { useState } from 'react';
import { allocationMeta, isDriverAllocated } from '../../lib/constants';
import { formatDateTime, formatPhone, initialsOf } from '../../lib/format';
import { resolveMediaUrl } from '../../lib/media';
import { Alert, Badge } from '../ui/Feedback';
import { Card, CardHeader, InfoList, InfoRow } from '../ui/Card';

/**
 * Who is driving, or the fact that nobody is yet.
 *
 * **Always drawn**, allocated or not. That is deliberate and matches the app:
 * the backend sends `driverAllocationStatus` on every booking precisely so a
 * client never has to infer "no driver yet" from a missing `driver` object -
 * which is indistinguishable from a field it failed to parse. Hiding the card
 * until a driver exists leaves the customer wondering whether the operator has
 * forgotten them, or whether the page is broken.
 *
 * Nothing here is writable. There is no customer-facing endpoint that assigns
 * a driver; this is a read of what dispatch did.
 */
export function DriverAllocationCard({ booking }) {
  const [copied, setCopied] = useState(null);

  const allocation = booking.driverAllocation || {};
  const status = allocation.status || booking.driverAllocationStatus;
  const meta = allocationMeta(status);
  const allocated = isDriverAllocated(status) || Boolean(booking.driver?.name);

  const driver = booking.driver || {};
  const name = driver.name || allocation.driverName;
  const phone = driver.phone || allocation.driverPhone;
  const allocatedAt = allocation.allocatedAt || driver.assignedAt;
  const photo = resolveMediaUrl(driver.photoUrl);

  async function copy(value, key) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard access can be refused; the value is on screen regardless.
    }
  }

  return (
    <Card>
      <CardHeader
        title="Driver"
        icon={<DriverIcon />}
        action={<Badge tone={meta.tone}>{meta.label}</Badge>}
      />

      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
        {meta.description}
      </p>

      {!allocated ? (
        <Alert tone="info" className="mt-4">
          We will text the driver's name and mobile number to{' '}
          <strong className="font-semibold">{formatPhone(booking.customer?.phone)}</strong> as soon
          as the operator assigns one.
        </Alert>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
            {photo ? (
              <img
                src={photo}
                alt=""
                className="h-12 w-12 shrink-0 rounded-full object-cover"
                loading="lazy"
              />
            ) : (
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cta-gradient text-sm font-bold text-white"
                aria-hidden="true"
              >
                {initialsOf(name)}
              </span>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink dark:text-slate-100">{name}</p>
              {driver.rating ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rated {Number(driver.rating).toFixed(1)} out of 5
                </p>
              ) : null}
            </div>

            {phone ? (
              // A `tel:` destination, so a real anchor rather than the Button
              // component - which routes with react-router and would try to
              // navigate to a path called "tel:...".
              <a
                href={`tel:${phone}`}
                className="tap-target inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-cta-gradient px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <PhoneIcon />
                Call
              </a>
            ) : null}
          </div>

          <InfoList className="mt-3">
            {phone ? (
              <InfoRow
                label="Mobile"
                value={
                  <span className="inline-flex items-center gap-2">
                    <a
                      href={`tel:${phone}`}
                      className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {formatPhone(phone)}
                    </a>
                    <button
                      type="button"
                      onClick={() => copy(phone, 'phone')}
                      className="rounded px-1.5 py-0.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/40"
                    >
                      {copied === 'phone' ? 'Copied' : 'Copy'}
                    </button>
                  </span>
                }
              />
            ) : null}
            {driver.driverCode ? <InfoRow label="Driver code" value={driver.driverCode} /> : null}
            {driver.vehicleNumber ? (
              <InfoRow label="Vehicle number" value={driver.vehicleNumber} />
            ) : null}
            {driver.vehicleModel ? <InfoRow label="Vehicle" value={driver.vehicleModel} /> : null}
            {allocatedAt ? <InfoRow label="Allocated on" value={formatDateTime(allocatedAt)} /> : null}
          </InfoList>
        </>
      )}
    </Card>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DriverIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 20a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
