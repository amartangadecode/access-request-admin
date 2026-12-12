// Small inline icons for navigation; decorative (SideNav hides them from assistive tech).
const base = {
  viewBox: '0 0 20 20',
  width: '100%',
  height: '100%',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const RequestsIcon = () => (
  <svg {...base} aria-hidden="true" focusable="false">
    <path d="M3.5 6.5 5.5 3h9l2 3.5v8.5a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 15z" />
    <path d="M3.5 6.5h4l1 2h3l1-2h4" />
  </svg>
);

/** Product mark: a shield with a check, for identity governance. */
export const BrandMark = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 24 24"
    width="100%"
    height="100%"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.3 7.5 9.5 4.4-1.2 7.5-5.1 7.5-9.5V6z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </svg>
);
