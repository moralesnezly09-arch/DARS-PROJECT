function Svg({ children, size = 18, className = "", filled = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
  </Svg>
);

export const DashboardIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <rect x="3" y="3" width="8" height="9" rx="1.5" />
    <rect x="13" y="3" width="8" height="5" rx="1.5" />
    <rect x="3" y="14" width="8" height="7" rx="1.5" />
    <rect x="13" y="10" width="8" height="11" rx="1.5" />
  </Svg>
);

export const PapersIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M6 2.5h8.5L19 7v14a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 21V4A1.5 1.5 0 0 1 6 2.5Z" />
    <path d="M14 2.5V7.5H19" />
    <path d="M8.5 12h7M8.5 16h5" />
  </Svg>
);

export const CategoriesIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h5l2 2.5h8A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V6.5Z" />
  </Svg>
);

export const BookmarkIcon = ({ size = 18, filled = false }) => (
  <Svg size={size} filled={filled}>
    <path d="M6.5 3.5h11A1.5 1.5 0 0 1 19 5v16l-7-4.2L5 21V5a1.5 1.5 0 0 1 1.5-1.5Z" />
  </Svg>
);

export const StarIcon = ({ size = 18, filled = false }) => (
  <Svg size={size} filled={filled}>
    <path d="m12 2.8 2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.35l-5.71 3.01 1.09-6.35-4.61-4.5 6.38-.93L12 2.8Z" />
  </Svg>
);

export const StudentsIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="9" cy="7.5" r="3.2" />
    <path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <circle cx="16.8" cy="8.5" r="2.4" />
    <path d="M17 13.5c2.4 0 4.2 1.6 4.2 4.2" />
  </Svg>
);

export const ChartIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M3.5 20V4M3.5 20h17" />
    <path d="M7.5 16v-4.5M12 16V8M16.5 16v-6.5" />
  </Svg>
);

export const MessagesIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9A1.5 1.5 0 0 1 18.5 16H9l-5 4v-4.5A1.5 1.5 0 0 1 4 14V5.5Z" />
    <path d="M8 8.5h8M8 12h5" />
  </Svg>
);

export const BellIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M18 8.5a6 6 0 0 0-12 0c0 6.5-2.5 7.5-2.5 9.5h17c0-2-2.5-3-2.5-9.5Z" />
    <path d="M10 21h4" />
  </Svg>
);

export const HistoryIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
    <path d="M3.5 3.5v4.5H8" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);

export const UserIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="8" r="3.8" />
    <path d="M4.5 20c0-3.8 3.3-6 7.5-6s7.5 2.2 7.5 6" />
  </Svg>
);

export const SettingsIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.6 1.6 0 0 0 .32 1.76l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.6 1.6 0 0 0-1.76-.32 1.6 1.6 0 0 0-.97 1.46V21a2 2 0 1 1-4 0v-.09a1.6 1.6 0 0 0-1.05-1.46 1.6 1.6 0 0 0-1.76.32l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.6 1.6 0 0 0 .32-1.76 1.6 1.6 0 0 0-1.46-.97H3a2 2 0 1 1 0-4h.09a1.6 1.6 0 0 0 1.46-1.05 1.6 1.6 0 0 0-.32-1.76l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.6 1.6 0 0 0 1.76.32h.08a1.6 1.6 0 0 0 .97-1.46V3a2 2 0 1 1 4 0v.09a1.6 1.6 0 0 0 .97 1.46 1.6 1.6 0 0 0 1.76-.32l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.6 1.6 0 0 0-.32 1.76v.08a1.6 1.6 0 0 0 1.46.97H21a2 2 0 1 1 0 4h-.09a1.6 1.6 0 0 0-1.46.97Z" />
  </Svg>
);

export const HelpIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.2a2.6 2.6 0 1 1 3.9 2.3c-.9.5-1.4 1.1-1.4 2" />
    <circle cx="12" cy="17" r="0.6" fill="currentColor" />
  </Svg>
);

export const InfoIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <circle cx="12" cy="7.6" r="0.6" fill="currentColor" />
  </Svg>
);

export const SearchIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.8-3.8" />
  </Svg>
);

export const FilterIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </Svg>
);

export const SunIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M21.5 12h-2M4.5 12h-2M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4M18.7 18.7l-1.4-1.4M6.7 6.7 5.3 5.3" />
  </Svg>
);

export const MoonIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />
  </Svg>
);

export const LogoutIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M9.5 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20h4" />
    <path d="m15 16 4-4-4-4M19 12H9" />
  </Svg>
);

export const MenuIcon = ({ size = 20 }) => (
  <Svg size={size}>
    <path d="M4 6.5h16M4 12h16M4 17.5h16" />
  </Svg>
);

export const CloseIcon = ({ size = 20 }) => (
  <Svg size={size}>
    <path d="M6 6 18 18M18 6 6 18" />
  </Svg>
);

export const EyeIcon = ({ visible, size = 18 }) =>
  visible ? (
    <Svg size={size}>
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a15.5 15.5 0 0 1-3.1 3.8" />
      <path d="M6.2 6.2C4.1 7.7 3 10 3 12s3.5 7 9 7a9.5 9.5 0 0 0 2.9-.5" />
    </Svg>
  ) : (
    <Svg size={size}>
      <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );

export const DownloadIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5" />
    <path d="M12 15V3" />
  </Svg>
);

export const ExternalIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M14 4h6v6" />
    <path d="M10 14 20 4" />
    <path d="M19 14v5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H11" />
  </Svg>
);

export const TrashIcon = ({ size = 17 }) => (
  <Svg size={size}>
    <path d="M4 7h16" />
    <path d="M10 11v6M14 11v6" />
    <path d="m5 7 1 13h12l1-13" />
    <path d="M9 7V4h6v3" />
  </Svg>
);

export const PlusIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const EditIcon = ({ size = 17 }) => (
  <Svg size={size}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </Svg>
);

export const ArchiveIcon = ({ size = 17 }) => (
  <Svg size={size}>
    <rect x="3" y="4" width="18" height="4" rx="1" />
    <path d="M5 8v11a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8" />
    <path d="M10 12.5h4" />
  </Svg>
);

export const SendIcon = ({ size = 17 }) => (
  <Svg size={size}>
    <path d="M22 2 11 13" />
    <path d="M22 2 15 22l-4-9-9-4Z" />
  </Svg>
);

export const ShieldIcon = ({ size = 17 }) => (
  <Svg size={size}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <path d="m9 12 2 2 4-4" />
  </Svg>
);

export const UploadCloudIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M16 16l-4-4-4 4" />
    <path d="M12 12v9" />
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
  </Svg>
);

export const RibbonIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <circle cx="12" cy="8.5" r="5" />
    <path d="M9.5 13 8 21l4-2.2L16 21l-1.5-8" />
  </Svg>
);

export const ArrowRightIcon = ({ size = 18 }) => (
  <Svg size={size}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </Svg>
);
