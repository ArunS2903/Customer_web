/**
 * The operator's own details, as they gave them.
 *
 * These are a **fallback, not the source of truth**. Everything here is also
 * served by `GET /public/business-contact` once the operator fills it in from
 * the admin panel, and `useBusinessContact` prefers the API every time. They
 * are hardcoded only because that endpoint currently answers 404
 * `BUSINESS_CONTACT_NOT_CONFIGURED`, and a travel site that cannot tell a
 * customer how to reach a human is worse than one carrying a copy of the
 * address. Fill the admin record in and this file stops being read.
 */
export const COMPANY = {
  name: 'PP Track',
  tagline: 'Travel Smart... Travel Safe...',

  addressLines: [
    '2/235/D, Melasothoorani West Street',
    'Near Sakkarakkottai Railway Gate',
    'Collectorate PO',
    'Ramanathapuram \u2013 623503',
  ],

  /** E.164, for `tel:` - a dialler cannot act on a prettified number. */
  supportPhone: '+917092442440',
  supportPhoneDisplay: '+91 70924 42440',
  supportEmail: 'pptrack2026@gmail.com',
};

export const COMPANY_ADDRESS = COMPANY.addressLines.join(', ');
