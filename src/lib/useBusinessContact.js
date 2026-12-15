import { useEffect, useState } from 'react';
import { api, unwrap } from './api';
import { COMPANY, COMPANY_ADDRESS } from './company';

/**
 * The operator's contact details, from the API where it has them.
 *
 * `GET /public/business-contact` is the source of truth and is asked first.
 * Anything it does not return falls back to `COMPANY`, so the site always has
 * a number and an address to show - including right now, where that endpoint
 * answers 404 because the operator has not filled the record in yet.
 *
 * Unauthenticated and cached per mount; a failure is silent because a fallback
 * is already on screen and an error banner about a call the customer did not
 * make would only be noise.
 */
export function useBusinessContact() {
  const [contact, setContact] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/public/business-contact', { signal: controller.signal })
      .then((response) => setContact(unwrap(response)?.businessContact || null))
      .catch(() => {
        // 404 BUSINESS_CONTACT_NOT_CONFIGURED is the expected answer today.
      });

    return () => controller.abort();
  }, []);

  const phone = contact?.supportPhone || contact?.adminPhone || COMPANY.supportPhone;

  return {
    /** True once the operator has published a record of their own. */
    isPublished: Boolean(contact),
    name: contact?.businessName || COMPANY.name,
    phone,
    phoneDisplay: phone === COMPANY.supportPhone ? COMPANY.supportPhoneDisplay : phone,
    whatsapp: contact?.whatsappNumber || phone,
    email: contact?.supportEmail || contact?.adminEmail || COMPANY.supportEmail,
    address: contact?.address || COMPANY_ADDRESS,
    addressLines: contact?.address ? [contact.address] : COMPANY.addressLines,
    supportHours: contact?.supportHours || null,
    officeHours: contact?.officeHours || null,
    websiteUrl: contact?.websiteUrl || null,
    termsUrl: contact?.termsUrl || null,
    privacyUrl: contact?.privacyUrl || null,
  };
}
