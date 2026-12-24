"use client";

export function HeroRibbon({ flip = false }: { flip?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${
        flip ? "scale-y-[-1]" : ""
      }`}
    >
      <svg
        viewBox="0 0 1600 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-85"
      >
        <defs>
          <linearGradient id="qmux-silk-1" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.02" />
            <stop offset="32%" stopColor="#e2e8f0" stopOpacity="0.28" />
            <stop offset="58%" stopColor="#bae6fd" stopOpacity="0.34" />
            <stop offset="85%" stopColor="#f8fafc" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="qmux-silk-2" x1="15%" y1="0%" x2="95%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.0" />
            <stop offset="40%" stopColor="#cbd5e1" stopOpacity="0.18" />
            <stop offset="70%" stopColor="#7dd3fc" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="qmux-edge" x1="0%" y1="10%" x2="100%" y2="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.04" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.08" />
          </linearGradient>
          <filter id="qmux-soft" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="qmux-subtle" x="-5%" y="-5%" width="110%" height="110%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        {/* Sculptural sweeping quantum lattice ribbons */}
        <path
          d="M -140 120 C 260 220, 620 440, 1080 390 C 1360 360, 1520 395, 1740 460 L 1740 565 C 1490 500, 1300 485, 1040 500 C 590 525, 210 340, -140 245 Z"
          fill="url(#qmux-silk-1)"
          filter="url(#qmux-soft)"
        />
        <path
          d="M -120 300 C 310 360, 660 245, 1060 335 C 1330 395, 1500 505, 1740 590 L 1740 650 C 1470 570, 1270 465, 1020 420 C 640 350, 290 450, -120 375 Z"
          fill="url(#qmux-silk-2)"
          filter="url(#qmux-soft)"
        />
        <path
          d="M -100 42 C 340 168, 720 382, 1180 412 C 1410 426, 1560 410, 1720 370"
          stroke="url(#qmux-edge)"
          strokeWidth="2.2"
          filter="url(#qmux-subtle)"
        />
        <path
          d="M -140 210 C 310 310, 740 455, 1210 475 C 1450 485, 1590 515, 1740 575"
          stroke="url(#qmux-edge)"
          strokeWidth="1.4"
          strokeOpacity="0.65"
        />
        <path
          d="M -100 415 C 330 470, 780 355, 1220 435 C 1440 475, 1590 565, 1740 655"
          stroke="url(#qmux-edge)"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
        {/* Crisp architectural quantum orbital hairlines */}
        <circle
          cx="1180"
          cy="340"
          r="285"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <circle
          cx="1180"
          cy="340"
          r="410"
          stroke="rgba(186,230,253,0.045)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
      </svg>
    </div>
  );
}
