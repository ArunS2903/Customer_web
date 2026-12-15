/**
 * The enums that cross the API boundary, mirroring
 * `backend/src/constants/domain.js` and the app's
 * `lib/core/constants/booking_status.dart`.
 *
 * The authoritative value is always the string the backend sent. These tables
 * exist only to attach display metadata to it, and every lookup degrades to a
 * usable fallback rather than throwing - if the operator adds a status after
 * this bundle shipped, the customer sees the raw label instead of a blank page.
 */

// --- Booking status ---------------------------------------------------------

export const BOOKING_STATUS = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  DRIVER_ASSIGNED: 'Driver Assigned',
  DRIVER_ARRIVED: 'Driver Arrived',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

/**
 * The happy path, in order, for the status timeline. Cancelled is not on it:
 * it ends the booking rather than advancing it.
 */
export const BOOKING_STATUS_SEQUENCE = [
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.CONFIRMED,
  BOOKING_STATUS.DRIVER_ASSIGNED,
  BOOKING_STATUS.DRIVER_ARRIVED,
  BOOKING_STATUS.IN_PROGRESS,
  BOOKING_STATUS.COMPLETED,
];

/**
 * What the customer is waiting for, in plain language. Copied from the app's
 * `BookingStatus.description` so the two tell the same story.
 */
const STATUS_DESCRIPTIONS = {
  [BOOKING_STATUS.PENDING]:
    'We have received your booking and are confirming it with the operator.',
  [BOOKING_STATUS.CONFIRMED]: 'Your booking is confirmed. A driver will be assigned shortly.',
  [BOOKING_STATUS.DRIVER_ASSIGNED]: 'Your driver is on the way to the pickup point.',
  [BOOKING_STATUS.DRIVER_ARRIVED]: 'Your driver is waiting at the pickup point.',
  [BOOKING_STATUS.IN_PROGRESS]: 'You are on your way to the destination.',
  [BOOKING_STATUS.COMPLETED]: 'This trip is complete.',
  [BOOKING_STATUS.CANCELLED]: 'This booking was cancelled.',
};

/**
 * Status is never colour alone - each tone pairs with the status text and an
 * icon, matching the app's accessibility rule.
 */
const STATUS_TONES = {
  [BOOKING_STATUS.PENDING]: 'amber',
  [BOOKING_STATUS.CONFIRMED]: 'blue',
  [BOOKING_STATUS.DRIVER_ASSIGNED]: 'blue',
  [BOOKING_STATUS.DRIVER_ARRIVED]: 'blue',
  [BOOKING_STATUS.IN_PROGRESS]: 'brand',
  [BOOKING_STATUS.COMPLETED]: 'green',
  [BOOKING_STATUS.CANCELLED]: 'red',
};

export function bookingStatusTone(status) {
  return STATUS_TONES[status] || 'slate';
}

export function bookingStatusDescription(status) {
  return STATUS_DESCRIPTIONS[status] || 'Status unavailable.';
}

/**
 * Whether to offer the cancel button at all. The backend decides
 * authoritatively (and returns 409 if it disagrees); this only keeps us from
 * showing a button that is certain to fail.
 */
export function isCancellableStatus(status) {
  return [
    BOOKING_STATUS.PENDING,
    BOOKING_STATUS.CONFIRMED,
    BOOKING_STATUS.DRIVER_ASSIGNED,
    BOOKING_STATUS.DRIVER_ARRIVED,
  ].includes(status);
}

// --- My Bookings tabs -------------------------------------------------------

/**
 * `value` is the `tab` query parameter on `GET /bookings`.
 *
 * Three tabs, exactly as the app's `BookingTab`: a booking with a driver
 * assigned is still an *upcoming* booking to the person who made it, and the
 * server already folds it into `upcoming`. The API also accepts `active` and
 * `all`, which are used by the home screen rather than offered as tabs.
 */
export const BOOKING_TABS = [
  {
    value: 'upcoming',
    label: 'Upcoming',
    emptyTitle: 'No upcoming trips',
    emptyDescription: 'Upcoming and assigned bookings will appear here.',
  },
  {
    value: 'completed',
    label: 'Completed',
    emptyTitle: 'No completed trips yet',
    emptyDescription: 'Your finished trips and their fares will be listed here.',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    emptyTitle: 'No cancelled bookings',
    emptyDescription: 'Bookings you cancel will be kept here for your records.',
  },
];

// --- Driver allocation ------------------------------------------------------

/**
 * Whether a driver has been allocated, mirroring the app's
 * `DriverAllocationStatus`.
 *
 * "Not allocated yet" is a state with its own explanation, not the absence of
 * one - which is why the app always draws this card rather than hiding it, and
 * why the web does the same.
 */
export const ALLOCATION_STATUS = {
  NOT_ALLOCATED: 'Not Allocated',
  ALLOCATED: 'Allocated',
};

const ALLOCATION_META = {
  [ALLOCATION_STATUS.ALLOCATED]: {
    label: 'Driver allocated',
    description:
      'Your driver has been assigned. Their name and mobile number are below, and we have texted them to your registered number.',
    tone: 'green',
  },
  [ALLOCATION_STATUS.NOT_ALLOCATED]: {
    label: 'Driver not allocated yet',
    description:
      'The operator has not assigned a driver yet. We will text you their name and mobile number as soon as they do.',
    tone: 'amber',
  },
};

/** Matched case-insensitively, as the app's `fromApi` does; unknown means not allocated. */
export function allocationMeta(status) {
  const match = Object.values(ALLOCATION_STATUS).find(
    (value) => value.toLowerCase() === String(status || '').toLowerCase()
  );
  return ALLOCATION_META[match] || ALLOCATION_META[ALLOCATION_STATUS.NOT_ALLOCATED];
}

export function isDriverAllocated(status) {
  return String(status || '').toLowerCase() === ALLOCATION_STATUS.ALLOCATED.toLowerCase();
}

// --- Notifications ----------------------------------------------------------

/**
 * The accent each notification type is drawn in, mirroring the app's
 * `AppNotification` type mapping. An unknown type still renders - with the
 * neutral accent - rather than being dropped.
 */
const NOTIFICATION_TONES = {
  account: 'brand',
  booking_created: 'brand',
  booking_status: 'blue',
  driver_assigned: 'blue',
  driver_arrived: 'blue',
  trip_completed: 'green',
  booking_cancelled: 'red',
  payment: 'green',
  promotion: 'amber',
};

export function notificationTone(type) {
  return NOTIFICATION_TONES[type] || 'slate';
}

// --- Payment ----------------------------------------------------------------

export const PAYMENT_METHOD = {
  CASH: 'Cash',
  GPAY: 'GPay',
  UPI: 'UPI',
  CARD: 'Card',
  WALLET: 'Wallet',
};

/**
 * The labels the customer sees, mirroring `PaymentMethod.label` in the app.
 *
 * `GPay` is stored as "GPay" and shown as "Online Payment". The stored value
 * is on every historical booking and renaming it would mean a migration, so
 * the database keeps its vocabulary and the customer gets ours.
 *
 * Which of these may actually be chosen is never decided here: the quote's
 * `paymentMethods` array says, and GPay is withheld where the operator has
 * configured no UPI payee.
 */
const PAYMENT_METHOD_LABELS = {
  [PAYMENT_METHOD.GPAY]: 'Online Payment',
  [PAYMENT_METHOD.CASH]: 'Cash on Pay',
  [PAYMENT_METHOD.UPI]: 'UPI',
  [PAYMENT_METHOD.CARD]: 'Card',
  [PAYMENT_METHOD.WALLET]: 'Wallet',
};

const PAYMENT_METHOD_DESCRIPTIONS = {
  [PAYMENT_METHOD.GPAY]:
    'Pay the full amount now from any UPI app. Your booking is marked paid once the operator confirms the payment.',
  [PAYMENT_METHOD.CASH]: 'Pay the operator when your travel is complete.',
  [PAYMENT_METHOD.UPI]: 'Recorded on this booking.',
  [PAYMENT_METHOD.CARD]: 'Recorded on this booking.',
  [PAYMENT_METHOD.WALLET]: 'Recorded on this booking.',
};

export function paymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method || '--';
}

export function paymentMethodDescription(method) {
  return PAYMENT_METHOD_DESCRIPTIONS[method] || 'Recorded on this booking.';
}

export const PAYMENT_STATUS = {
  /**
   * The backend serves both `Unpaid` and `Pending`, and a stored booking may
   * carry either - `Pending` is the older value and is still on historical
   * records. They mean the same thing to a customer, so both are listed and
   * both read as "Unpaid".
   */
  UNPAID: 'Unpaid',
  PENDING: 'Pending',
  AWAITING_VERIFICATION: 'Awaiting Verification',
  PAID: 'Paid',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

/** "Pending" reads as a system state; "Unpaid" is what it means to a customer. */
export function paymentStatusLabel(status) {
  return status === PAYMENT_STATUS.PENDING ? 'Unpaid' : status || '--';
}

/** True while there is still money owed, whichever name the server used. */
export function isUnpaidStatus(status) {
  return status === PAYMENT_STATUS.UNPAID || status === PAYMENT_STATUS.PENDING;
}

const PAYMENT_STATUS_TONES = {
  [PAYMENT_STATUS.PAID]: 'green',
  [PAYMENT_STATUS.FAILED]: 'red',
  [PAYMENT_STATUS.REFUNDED]: 'blue',
  [PAYMENT_STATUS.AWAITING_VERIFICATION]: 'blue',
  [PAYMENT_STATUS.PENDING]: 'amber',
  [PAYMENT_STATUS.UNPAID]: 'amber',
};

export function paymentStatusTone(status) {
  return PAYMENT_STATUS_TONES[status] || 'slate';
}

// --- Vehicles ---------------------------------------------------------------

/**
 * Category labels are spelt out rather than derived by capitalising, for the
 * same reason the backend's `VEHICLE_CATEGORY_LABELS` is: `SUV` is an acronym
 * and `Car` is a word, and no rule based on length tells them apart.
 */
const VEHICLE_CATEGORY_LABELS = {
  car: 'Car',
  suv: 'SUV',
  van: 'Van',
  bus: 'Bus',
  bike: 'Bike',
  tempo: 'Tempo',
};

/** The filter strip on the vehicle list. `value: ''` means every category. */
export const VEHICLE_CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'van', label: 'Van' },
  { value: 'bus', label: 'Bus' },
  { value: 'tempo', label: 'Tempo' },
  { value: 'bike', label: 'Bike' },
];

export function vehicleCategoryLabel(category) {
  if (!category) return 'Vehicle';
  return (
    VEHICLE_CATEGORY_LABELS[category] || category.charAt(0).toUpperCase() + category.slice(1)
  );
}

/** `cng` and `lpg` are acronyms; everything else is a word. */
export function titleCaseSpec(value) {
  if (!value) return '';
  if (value.length <= 3) return value.toUpperCase();
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** The sort options `GET /vehicles` accepts, as the list page offers them. */
export const VEHICLE_SORTS = [
  { value: 'pricePerDay:asc', label: 'Price: low to high', sortBy: 'pricePerDay', sortDir: 'asc' },
  { value: 'pricePerDay:desc', label: 'Price: high to low', sortBy: 'pricePerDay', sortDir: 'desc' },
  {
    value: 'seatingCapacity:desc',
    label: 'Seats: most first',
    sortBy: 'seatingCapacity',
    sortDir: 'desc',
  },
  { value: 'year:desc', label: 'Newest first', sortBy: 'year', sortDir: 'desc' },
  { value: 'name:asc', label: 'Name: A to Z', sortBy: 'name', sortDir: 'asc' },
];

// --- Hire period limits -----------------------------------------------------

/**
 * Mirrors `HIRE_LIMITS` in the backend, and is also served by
 * `GET /public/app-config` - which is what the pickers prefer once it has
 * answered. These are the values used before it does.
 */
export const HIRE_LIMITS = {
  MIN_DAYS: 1,
  MAX_DAYS: 90,
  MAX_ADVANCE_DAYS: 365,
  /** How many minutes ahead of now the earliest pickup may be. */
  PICKUP_BUFFER_MINUTES: 30,
};

/** The cancellation reasons, before `GET /public/app-config` answers. */
export const CANCELLATION_REASONS = [
  'Driver is taking too long',
  'Booked by mistake',
  'Found another ride',
  'Plans changed',
  'Wrong pickup location',
  'Driver asked to cancel',
  'Other',
];

/**
 * The service modes the app's home card offers.
 *
 * They are presentation only, exactly as in the app: every one of them
 * creates the same vehicle hire, and nothing about the mode is sent to the
 * server. They are kept because a customer who has used the app looks for
 * them.
 */
export const SERVICE_MODES = [
  { value: 'ride-now', label: 'Ride Now', longLabel: 'Ride Now' },
  { value: 'airport', label: 'Airport', longLabel: 'Airport Transfer' },
  { value: 'hourly', label: 'Hourly', longLabel: 'Hourly Rental' },
  { value: 'outstation', label: 'Outstation', longLabel: 'Outstation' },
  /**
   * The one mode that is not purely cosmetic: a tempo traveller is a vehicle
   * class, so choosing it seeds the fleet page's `category` filter. Every
   * other mode still creates the same hire, exactly as in the app.
   */
  { value: 'tempo', label: 'Tempo', longLabel: 'Tempo Traveller', category: 'tempo' },
];
