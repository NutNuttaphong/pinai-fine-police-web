export function RtpThemeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#eef1f5]"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id="rtp-silver-bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#dde3eb" />
            <stop offset="48%" stopColor="#f2f4f8" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
          <linearGradient
            id="rtp-crimson-wave"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#850e18" />
            <stop offset="55%" stopColor="#b01321" />
            <stop offset="100%" stopColor="#8f0f1a" />
          </linearGradient>
          <linearGradient id="rtp-navy-wave" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#030a45" />
            <stop offset="55%" stopColor="#0b2478" />
            <stop offset="100%" stopColor="#04104e" />
          </linearGradient>
          <linearGradient
            id="rtp-royal-band"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#14379e" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#030650" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Base light silver-gray canvas */}
        <rect width="1440" height="900" fill="url(#rtp-silver-bg)" />

        {/* Subtle diagonal geometric lines matching Bg_RTP */}
        <path
          d="M 190 0 L 920 900 M 540 0 L 1440 660 M 0 240 L 660 900"
          stroke="#cbd5e1"
          strokeWidth="1.5"
          strokeOpacity="0.45"
          fill="none"
        />
        <polygon
          points="0,0 410,0 165,300 0,230"
          fill="#cfd6e0"
          fillOpacity="0.42"
        />

        {/* Upper-left diagonal navy & white accent */}
        <path
          d="M 0 0 L 185 0 C 275 150 385 280 515 390 L 0 215 Z"
          fill="url(#rtp-navy-wave)"
        />
        <path
          d="M 165 0 L 220 0 C 310 150 415 275 550 382 L 500 398 C 370 290 265 160 165 0 Z"
          fill="#ffffff"
          fillOpacity="0.95"
        />

        {/* Sweeping diagonal Crimson ribbon positioned cleanly below the right-hand agency title */}
        <path
          d="M 0 235 C 375 420 885 620 1440 750 L 1440 855 C 885 730 375 535 0 365 Z"
          fill="url(#rtp-crimson-wave)"
        />

        {/* Deep Royal Navy main wave below crimson */}
        <path
          d="M 0 345 C 380 515 885 710 1440 835 L 1440 900 L 0 900 Z"
          fill="url(#rtp-navy-wave)"
        />

        {/* Secondary royal blue shimmer band */}
        <path
          d="M 540 655 C 820 745 1130 825 1440 882 L 1440 900 L 820 900 C 710 830 615 745 540 655 Z"
          fill="url(#rtp-royal-band)"
        />

        {/* Crisp lower-left white diagonal wedge */}
        <path
          d="M 0 470 C 245 595 520 745 770 900 L 0 900 Z"
          fill="#ffffff"
        />
      </svg>
    </div>
  );
}
