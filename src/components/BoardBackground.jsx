export default function BoardBackground({ theme }) {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: theme.bg }}
      aria-hidden="true"
    >
      {theme.hasRibbons && (
        <svg
          className="absolute inset-0 h-full w-full pointer-events-none"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M -80 180 C 260 220, 420 580, 310 940"
            fill="none"
            stroke={theme.accentLight}
            strokeWidth="22"
            strokeOpacity="0.45"
          />
          <path
            d="M 1020 -60 C 1220 280, 1180 620, 760 940"
            fill="none"
            stroke={theme.accentDark}
            strokeWidth="36"
            strokeOpacity="0.35"
          />
          <path
            d="M 880 940 C 1020 680, 1260 640, 1520 560"
            fill="none"
            stroke={theme.accentLight}
            strokeWidth="18"
            strokeOpacity="0.32"
          />
        </svg>
      )}
    </div>
  )
}
