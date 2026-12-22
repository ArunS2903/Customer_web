/**
 * The site's icon set.
 *
 * One file, one drawing style: 24x24 box, 1.7 stroke, round caps and joins,
 * `currentColor`. Icons drawn ad hoc in the component that needed them is how
 * a page ends up with three different weights of calendar in one row.
 *
 * Every icon is decorative - each is rendered beside its own label - so they
 * carry `aria-hidden` here rather than at each call site.
 */
function Icon({ className = 'h-5 w-5', children, filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p) => (
  <Icon {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-5.5h4V21h3.5a1 1 0 0 0 1-1V9.5" />
  </Icon>
);

export const CarIcon = (p) => (
  <Icon {...p}>
    <path d="M5 11.5 6.6 7a2 2 0 0 1 1.9-1.3h7a2 2 0 0 1 1.9 1.3L19 11.5" />
    <path d="M3.5 17v-3.2a2.3 2.3 0 0 1 2.3-2.3h12.4a2.3 2.3 0 0 1 2.3 2.3V17a1 1 0 0 1-1 1h-1.3v.8a1.2 1.2 0 0 1-2.4 0V18H8.2v.8a1.2 1.2 0 0 1-2.4 0V18H4.5a1 1 0 0 1-1-1Z" />
    <path d="M6.6 14.8h.8M16.6 14.8h.8" />
  </Icon>
);

export const CalendarIcon = (p) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 9.8h17M8.3 3.2v3.4M15.7 3.2v3.4" />
  </Icon>
);

export const GiftIcon = (p) => (
  <Icon {...p}>
    <rect x="3.2" y="9.3" width="17.6" height="4.4" rx="1.2" />
    <path d="M4.8 13.7v5.6a1.6 1.6 0 0 0 1.6 1.6h11.2a1.6 1.6 0 0 0 1.6-1.6v-5.6M12 9.3v11.6" />
    <path d="M12 9.3H7.9a2.35 2.35 0 1 1 0-4.7c2.6 0 4.1 4.7 4.1 4.7Zm0 0h4.1a2.35 2.35 0 1 0 0-4.7C13.5 4.6 12 9.3 12 9.3Z" />
  </Icon>
);

export const SupportIcon = (p) => (
  <Icon {...p}>
    <path d="M4.2 15.5v-3.7a7.8 7.8 0 0 1 15.6 0v3.7" />
    <path d="M4.2 13.6h1.6a1.6 1.6 0 0 1 1.6 1.6v2.4a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6Zm15.6 0h-1.6a1.6 1.6 0 0 0-1.6 1.6v2.4a1.6 1.6 0 0 0 1.6 1.6h.2" />
    <path d="M18.4 19.2a2.6 2.6 0 0 1-2.6 2.6H13" />
  </Icon>
);

export const ListIcon = (p) => (
  <Icon {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
    <path d="M7.5 9.5h9M7.5 13h6" />
  </Icon>
);

export const BellIcon = (p) => (
  <Icon {...p}>
    <path d="M6 9.4a6 6 0 0 1 12 0c0 3 .7 4.7 1.5 5.7.5.6.1 1.6-.7 1.6H5.2c-.8 0-1.2-1-.7-1.6C5.3 14.1 6 12.4 6 9.4Z" />
    <path d="M10 19.5a2.1 2.1 0 0 0 4 0" />
  </Icon>
);

export const ShieldCheckIcon = (p) => (
  <Icon {...p}>
    <path d="M12 2.8 4.8 5.6v6c0 4.4 3 8.3 7.2 9.6 4.2-1.3 7.2-5.2 7.2-9.6v-6Z" />
    <path d="m8.9 11.8 2.2 2.2 4-4.2" />
  </Icon>
);

export const StopwatchIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="13.6" r="7.4" />
    <path d="M12 10.2v3.4l2.2 1.6M9.4 2.6h5.2M12 2.6v3.6M18.8 7.1l1.5-1.5" />
  </Icon>
);

export const ClockIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.4" />
    <path d="M12 7.4V12l3 1.9" />
  </Icon>
);

export const PinIcon = (p) => (
  <Icon {...p}>
    <path d="M12 21.2s6.6-5.6 6.6-10.4a6.6 6.6 0 0 0-13.2 0C5.4 15.6 12 21.2 12 21.2Z" />
    <circle cx="12" cy="10.5" r="2.5" />
  </Icon>
);

export const UsersIcon = (p) => (
  <Icon {...p}>
    <circle cx="9.2" cy="8.4" r="3.4" />
    <path d="M3.2 19.6a6 6 0 0 1 12 0" />
    <path d="M16.2 5.4a3.4 3.4 0 0 1 0 6M17.6 14.4a6 6 0 0 1 3.2 5.2" />
  </Icon>
);

export const SearchIcon = (p) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.6" />
    <path d="m15.9 15.9 4.3 4.3" />
  </Icon>
);

export const ArrowRightIcon = (p) => (
  <Icon {...p}>
    <path d="M4.8 12h14.4M13.4 6.2 19.2 12l-5.8 5.8" />
  </Icon>
);

export const SwapIcon = (p) => (
  <Icon {...p}>
    <path d="M8 4.2v15.6M8 19.8 4.6 16.4M8 19.8l3.4-3.4" />
    <path d="M16 19.8V4.2M16 4.2 12.6 7.6M16 4.2l3.4 3.4" />
  </Icon>
);

export const PlaneIcon = (p) => (
  <Icon {...p}>
    <path d="M10.4 3.1a1.6 1.6 0 0 1 3.2 0v5.2l7.6 4.4v2.4l-7.6-2.2v4.3l2.4 1.8v1.9L12 19.8l-4 1.1v-1.9l2.4-1.8v-4.3l-7.6 2.2v-2.4l7.6-4.4Z" />
  </Icon>
);

export const VanIcon = (p) => (
  <Icon {...p}>
    <path d="M2.8 17v-7.4a2 2 0 0 1 2-2h8.9a2 2 0 0 1 1.7 1l2.6 4.3 2.6.8a1.6 1.6 0 0 1 1.1 1.5V17a1 1 0 0 1-1 1h-1.4" />
    <path d="M8.6 18H4a1 1 0 0 1-1-1" />
    <circle cx="6.8" cy="18.1" r="1.9" />
    <circle cx="17.5" cy="18.1" r="1.9" />
    <path d="M6.2 11.4h7" />
  </Icon>
);

export const EyeIcon = (p) => (
  <Icon {...p}>
    <path d="M2.4 12S5.9 5.8 12 5.8 21.6 12 21.6 12 18.1 18.2 12 18.2 2.4 12 2.4 12Z" />
    <circle cx="12" cy="12" r="2.9" />
  </Icon>
);

export const BagIcon = (p) => (
  <Icon {...p}>
    <rect x="3.4" y="7.6" width="17.2" height="12.8" rx="2.2" />
    <path d="M8.6 7.6V5.4a1.8 1.8 0 0 1 1.8-1.8h3.2a1.8 1.8 0 0 1 1.8 1.8v2.2" />
  </Icon>
);

export const SeatIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="7" r="3.2" />
    <path d="M5.4 20.4a6.6 6.6 0 0 1 13.2 0" />
  </Icon>
);

export const RupeeIcon = (p) => (
  <Icon {...p}>
    <path d="M7.4 4.6h9.2M7.4 9h9.2M15.4 4.6c0 2.9-2.4 4.4-5.3 4.4H7.4l7.6 10.4" />
  </Icon>
);

export const WalletIcon = (p) => (
  <Icon {...p}>
    <path d="M3.4 8.4A2.4 2.4 0 0 1 5.8 6h11.6a2.4 2.4 0 0 1 2.4 2.4v8.8a2.4 2.4 0 0 1-2.4 2.4H5.8a2.4 2.4 0 0 1-2.4-2.4Z" />
    <path d="M3.4 10.6h5a2.2 2.2 0 0 1 0 4.4h-5" />
  </Icon>
);

export const SparkIcon = (p) => (
  <Icon {...p}>
    <path d="m12 3 1.9 5.4L19.4 10l-5.5 1.6L12 17l-1.9-5.4L4.6 10l5.5-1.6Z" />
    <path d="M18.6 16.2 19.4 18l1.8.8-1.8.8-.8 1.8-.8-1.8L16 18l1.8-.8Z" />
  </Icon>
);

export const ChevronLeftIcon = (p) => (
  <Icon {...p}>
    <path d="m14.5 6.5-5.5 5.5 5.5 5.5" />
  </Icon>
);

export const ChevronRightIcon = (p) => (
  <Icon {...p}>
    <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />
  </Icon>
);

export const ChevronsUpDownIcon = (p) => (
  <Icon {...p}>
    <path d="m8.2 9.4 3.8-3.8 3.8 3.8M8.2 14.6l3.8 3.8 3.8-3.8" />
  </Icon>
);
