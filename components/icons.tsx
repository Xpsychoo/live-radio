type P = { size?: number };

const svg = (size: number, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {children}
  </svg>
);

export const PlayIcon = ({ size = 24 }: P) => svg(size, <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z" />);

export const PauseIcon = ({ size = 24 }: P) =>
  svg(size, <path d="M7 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm7 0h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />);

export const NextIcon = ({ size = 24 }: P) => svg(size, <path d="M5 6.2v11.6a1 1 0 0 0 1.53.85L15 13v4.5a1 1 0 0 0 2 0v-11a1 1 0 0 0-2 0V11L6.53 5.35A1 1 0 0 0 5 6.2z" />);

export const PrevIcon = ({ size = 24 }: P) => svg(size, <path d="M19 6.2v11.6a1 1 0 0 1-1.53.85L9 13v4.5a1 1 0 0 1-2 0v-11a1 1 0 0 1 2 0V11l8.47-5.65A1 1 0 0 1 19 6.2z" />);

export const HeartIcon = ({ size = 22, filled = false }: P & { filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
    <path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.7 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.6 3.2 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z" />
  </svg>
);

export const SearchIcon = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const VolumeIcon = ({ size = 20 }: P) =>
  svg(size, <path d="M4 9h3l4.3-3.6A1 1 0 0 1 13 6.2v11.6a1 1 0 0 1-1.7.8L7 15H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zm12.5-1.8a1 1 0 0 1 1.4 0 6.8 6.8 0 0 1 0 9.6 1 1 0 1 1-1.4-1.4 4.8 4.8 0 0 0 0-6.8 1 1 0 0 1 0-1.4z" />);

export const ChevronDownIcon = ({ size = 26 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const ListIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
    <path d="M4 6h11M4 12h11M4 18h7" />
    <path d="M18 14v6M18 20a2 2 0 1 1-2-2" />
  </svg>
);

export const ExpandIcon = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m6 15 6-6 6 6" />
  </svg>
);

export const ShareIcon = ({ size = 22 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
    <path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12" />
  </svg>
);
