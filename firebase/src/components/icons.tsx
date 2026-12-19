import type { ReactNode } from "react";

/**
 * Inline SVG line icons — one consistent stroke style across the app,
 * matching the template's clean outline look. No emoji, no AI-style marks.
 */
export interface IconProps {
  className?: string;
}

function base(children: ReactNode) {
  return function Icon({ className = "w-6 h-6" }: IconProps) {
    return (
      <svg
        className={className}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {children}
      </svg>
    );
  };
}

export const HomeIcon = base(
  <>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M9.5 21v-6h5v6" />
  </>,
);

export const UsersIcon = base(
  <>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" />
    <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6" />
    <path d="M17.5 15.3c2 .6 3.5 2.2 4 4.7" />
  </>,
);

export const BookIcon = base(
  <>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z" />
    <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
  </>,
);

export const RouterIcon = base(
  <>
    <path d="M7 13V4.5" />
    <path d="M17 13V4.5" />
    <rect x="3" y="13" width="18" height="7" rx="2" />
    <circle cx="7.5" cy="16.5" r="0.6" fill="currentColor" stroke="none" />
    <circle cx="11" cy="16.5" r="0.6" fill="currentColor" stroke="none" />
  </>,
);

export const WifiIcon = base(
  <>
    <path d="M2.5 9a15 15 0 0 1 19 0" />
    <path d="M5.5 12.5a10 10 0 0 1 13 0" />
    <path d="M8.6 16a5 5 0 0 1 6.8 0" />
    <circle cx="12" cy="19.4" r="1.1" fill="currentColor" stroke="none" />
  </>,
);

export const WifiOffIcon = base(
  <>
    <path d="M5.5 12.5a10 10 0 0 1 3.2-2.2" />
    <path d="M8.6 16a5 5 0 0 1 4.4-.9" />
    <path d="M12.7 5.1A15 15 0 0 1 21.5 9" />
    <circle cx="12" cy="19.4" r="1.1" fill="currentColor" stroke="none" />
    <path d="M3 3l18 18" />
  </>,
);

export const DishIcon = base(
  <>
    <path d="M4 10a7.31 7.31 0 0 0 10 10Z" />
    <path d="m9 15 3-3" />
    <circle cx="12.6" cy="11.4" r="1.2" fill="currentColor" stroke="none" />
    <path d="M17 13a6 6 0 0 0-6-6" />
    <path d="M21 13A10 10 0 0 0 11 3" />
  </>,
);

export const SearchIcon = base(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.5-4.5" />
  </>,
);

export const SlidersIcon = base(
  <>
    <path d="M4 7h9" />
    <path d="M17 7h3" />
    <circle cx="15" cy="7" r="2" />
    <path d="M4 17h3" />
    <path d="M11 17h9" />
    <circle cx="9" cy="17" r="2" />
  </>,
);

export const BellIcon = base(
  <>
    <path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
    <path d="M10.3 21a2 2 0 0 0 3.4 0" />
  </>,
);

export const LogoutIcon = base(
  <>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </>,
);

export const PhoneIcon = base(
  <path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
);

export const MapPinIcon = base(
  <>
    <path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.8" />
  </>,
);

export const PlusIcon = base(
  <>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </>,
);

export const UserPlusIcon = base(
  <>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20c.7-3.2 3.2-5 6.5-5 1.2 0 2.3.3 3.2.8" />
    <path d="M18 14v6" />
    <path d="M15 17h6" />
  </>,
);

export const ClockIcon = base(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
);

export const CheckIcon = base(<path d="M4 12.5l5 5L20 6.5" />);

export const CheckCircleIcon = base(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </>,
);

export const CircleIcon = base(<circle cx="12" cy="12" r="9" />);

/** আংশিক দেওয়া মাসের চিহ্ন — অর্ধেক ভরা বৃত্ত। */
export const HalfCircleIcon = base(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
  </>,
);

export const XIcon = base(
  <>
    <path d="M6 6l12 12" />
    <path d="M18 6L6 18" />
  </>,
);

export const ChevronRightIcon = base(<path d="M9 6l6 6-6 6" />);

export const ArrowLeftIcon = base(
  <>
    <path d="M19 12H5" />
    <path d="M11 6l-6 6 6 6" />
  </>,
);

export const PencilIcon = base(
  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />,
);

export const TrashIcon = base(
  <>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M6 6l1 15h10l1-15" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </>,
);

export const ExternalIcon = base(
  <>
    <path d="M14 4h6v6" />
    <path d="M20 4L10 14" />
    <path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
  </>,
);

export const MailIcon = base(
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </>,
);

export const LockIcon = base(
  <>
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
);

export const CardIcon = base(
  <>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M2 10h20" />
  </>,
);

export const AlertCircleIcon = base(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5" />
    <circle cx="12" cy="16.4" r="0.7" fill="currentColor" stroke="none" />
  </>,
);

export const CalendarIcon = base(
  <>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18" />
    <path d="M8 3v4" />
    <path d="M16 3v4" />
  </>,
);

export const ShieldCheckIcon = base(
  <>
    <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3z" />
    <path d="M9 12l2 2 4-4" />
  </>,
);
