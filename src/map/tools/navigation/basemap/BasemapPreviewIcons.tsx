export function DimSunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
      <line x1="3" y1="21" x2="21" y2="3" strokeWidth="2.2" />
    </svg>
  )
}

export function BrightSunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  )
}

export function DayNightPreviewSvg({ enabled }: { enabled: boolean }) {
  return (
    <svg
      viewBox="0 0 160 72"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{
        display: 'block',
        filter: enabled ? 'none' : 'saturate(0.55) opacity(0.82)',
        transition: 'filter 0.2s ease',
      }}
      aria-hidden="true"
    >
      <rect width="160" height="72" fill="#89b5e8" />
      <path
        d="M0 10 L18 6 L34 12 L48 16 L60 11 L68 18 L58 28 L46 34 L38 44 L25 46 L14 38 L0 36 Z"
        fill="#a3d59c"
      />
      <path
        d="M12 18 L34 16 L46 24 L36 32 L18 30 Z"
        fill="#cde5b0"
        opacity="0.7"
      />
      <path
        d="M84 6 L104 8 L124 6 L144 10 L160 14 L160 44 L148 52 L134 46 L124 38 L114 30 L102 26 L92 18 L78 16 Z"
        fill="#a3d59c"
      />
      <path
        d="M106 14 L132 16 L146 28 L134 38 L118 28 Z"
        fill="#cde5b0"
        opacity="0.7"
      />
      <path
        d="M142 54 L156 56 L160 66 L148 72 L138 66 Z"
        fill="#a3d59c"
      />
      <path
        d="M14 72 C 26 24, 134 24, 146 72 Z"
        fill="#1e3a6d"
        fillOpacity="0.22"
      />
      <path
        d="M24 72 C 36 31, 124 31, 136 72 Z"
        fill="#172e59"
        fillOpacity="0.24"
      />
      <path
        d="M34 72 C 46 38, 114 38, 126 72 Z"
        fill="#102246"
        fillOpacity="0.28"
      />
      <path
        d="M14 72 C 26 24, 134 24, 146 72"
        fill="none"
        stroke="#60a5fa"
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />
    </svg>
  )
}
