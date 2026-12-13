// Small decorative icons for the detail property list (hidden from assistive tech by the caller).
const base = {
  viewBox: '0 0 16 16',
  width: 16,
  height: 16,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const StatusIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5.5V8l1.75 1.25" />
  </svg>
);
export const PriorityIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <path d="M3.5 13.5v-11M3.5 3h8l-1.5 2.5L11.5 8h-8" />
  </svg>
);
export const CalendarIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
    <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
  </svg>
);
export const ClockIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 4.75V8h2.5" />
  </svg>
);
export const PersonIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <circle cx="8" cy="5.5" r="2.5" />
    <path d="M3 13.5a5 5 0 0 1 10 0" />
  </svg>
);
export const ManagerIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <circle cx="6" cy="5.5" r="2.25" />
    <path d="M2 13a4 4 0 0 1 8 0M10.5 3.5a2.25 2.25 0 0 1 0 4.25M12 9.5a4 4 0 0 1 2 3.5" />
  </svg>
);
export const ShieldIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <path d="M8 2 3 4v3.75c0 2.9 2.1 5.4 5 6.25 2.9-.85 5-3.35 5-6.25V4z" />
  </svg>
);
export const NoteIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <path d="M4 2.5h5.5l2.5 2.5v8.5H4z" />
    <path d="M9.5 2.5V5H12M6 8h4M6 10.5h4" />
  </svg>
);
export const ActivityIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <path d="M2 8h2.5l1.5-4 3 8 1.5-4H14" />
  </svg>
);
