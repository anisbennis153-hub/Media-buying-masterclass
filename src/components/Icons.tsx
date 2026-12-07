type P = { size?: number; className?: string; strokeWidth?: number };
const base = (size = 18, strokeWidth = 1.8) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  'aria-hidden': true, focusable: false as const,
});

export const IconSearch = ({ size, className, strokeWidth }: P) => (
  <svg {...base(size, strokeWidth)} className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
);
export const IconMenu = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M3 6h18M3 12h18M3 18h18" /></svg>
);
export const IconClose = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M18 6 6 18M6 6l12 12" /></svg>
);
export const IconChevron = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="m9 18 6-6-6-6" /></svg>
);
export const IconCheck = ({ size, className }: P) => (
  <svg {...base(size, 2.2)} className={className}><path d="m20 6-11 11-5-5" /></svg>
);
export const IconBookmark = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M6 3h12v18l-6-4.5L6 21V3Z" /></svg>
);
export const IconSun = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
export const IconMoon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" /></svg>
);
export const IconGlobe = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" /></svg>
);
export const IconBook = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20" /></svg>
);
export const IconArrow = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconArrowBack = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconClock = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const IconTarget = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.4" /></svg>
);
export const IconChart = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const IconList = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>
);
export const IconNote = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 4h11l5 5v11H4z" /><path d="M15 4v5h5" /></svg>
);
export const IconGrid = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.4" /></svg>
);
export const IconType = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 6h16M9 6v13M15 6v13" /></svg>
);
export const IconFocus = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" /></svg>
);

export const IconPlay = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" /></svg>
);
export const IconPause = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /></svg>
);
export const IconStop = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" /></svg>
);
export const IconSpeaker = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 9v6h3l4 3.5v-13L7 9H4z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 7a7 7 0 0 1 0 10" /></svg>
);
export const IconVolume = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 9v6h3l4 3.5v-13L7 9H4z" /><path d="M15 9.5a3.5 3.5 0 0 1 0 5" /></svg>
);
export const IconCards = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="6" width="13" height="14" rx="2" /><path d="M7 3h12a2 2 0 0 1 2 2v12" /></svg>
);
export const IconCalc = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2M12 11h2M16 11h.01M8 15h2M12 15h2M16 15h.01M8 18h6" /></svg>
);
export const IconDownload = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 4v10m0 0 3.5-3.5M12 14 8.5 10.5" /><path d="M5 17v2h14v-2" /></svg>
);
export const IconUpload = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 16V6m0 0 3.5 3.5M12 6 8.5 9.5" /><path d="M5 17v2h14v-2" /></svg>
);
export const IconImage = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m4 17 5-5 4 4 3-3 4 4" /></svg>
);
export const IconPrint = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M7 9V4h10v5" /><rect x="4" y="9" width="16" height="7" rx="2" /><path d="M7 16h10v4H7z" /></svg>
);
export const IconTimer = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2h6" /></svg>
);
export const IconRefresh = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v5h-5" /></svg>
);
export const IconTrophy = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M8 4h8v5a4 4 0 0 1-8 0V4z" /><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3" /><path d="M12 13v4M9 21h6" /></svg>
);

export const IconCopy = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5A1.5 1.5 0 0 0 5.5 15" /></svg>
);

export const IconPlus = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconTrash = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 7h16M10 7V4h4v3M6.5 7l.8 13h9.4l.8-13M10 11v6M14 11v6" /></svg>
);
