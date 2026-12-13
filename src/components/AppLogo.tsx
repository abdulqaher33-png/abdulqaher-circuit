import React from 'react';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showArabicSubtitle?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 'sm', showArabicSubtitle = false }) => {
  const imgSizeClass =
    size === 'lg'
      ? 'w-24 h-24 rounded-2xl shadow-xl'
      : size === 'md'
        ? 'w-12 h-12 rounded-xl shadow-md'
        : 'w-8 h-8 rounded-lg shadow-xs';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        aria-hidden="true"
        className={`${imgSizeClass} shrink-0`}
      >
        <defs>
          <linearGradient id="logoGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="30%" stopColor="#facc15" />
            <stop offset="70%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#a16207" />
          </linearGradient>

          <linearGradient id="logoDarkMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          <linearGradient id="logoBoltGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          <radialGradient id="logoBgGlow" cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="55%" stopColor="#0b0f19" />
            <stop offset="100%" stopColor="#05070e" />
          </radialGradient>
        </defs>

        {/* Deep Obsidian Rounded Squircle Base */}
        <rect width="512" height="512" rx="112" fill="url(#logoBgGlow)" />

        {/* Dual Outer Gold Engineering Borders */}
        <rect
          x="14"
          y="14"
          width="484"
          height="484"
          rx="102"
          fill="none"
          stroke="url(#logoGoldGrad)"
          strokeWidth="5"
          opacity="0.9"
        />
        <rect
          x="24"
          y="24"
          width="464"
          height="464"
          rx="92"
          fill="none"
          stroke="url(#logoGoldGrad)"
          strokeWidth="1.5"
          strokeDasharray="16 8"
          opacity="0.45"
        />

        {/* Circuit Trace Corner Accents with Gold Solder Nodes */}
        <g stroke="url(#logoGoldGrad)" strokeWidth="2" opacity="0.4" fill="none">
          <path d="M 50 140 L 90 140 L 110 160" />
          <circle cx="50" cy="140" r="4" fill="#eab308" />
          <path d="M 462 140 L 422 140 L 402 160" />
          <circle cx="462" cy="140" r="4" fill="#eab308" />
          <path d="M 50 360 L 100 360 L 120 340" />
          <circle cx="50" cy="360" r="4" fill="#eab308" />
          <path d="M 462 360 L 412 360 L 392 340" />
          <circle cx="462" cy="360" r="4" fill="#eab308" />
        </g>

        {/* Electrical Lightning Bolt Accent */}
        <polygon
          points="385,45 335,165 380,165 315,285 365,285 285,415 305,275 260,275 320,155 275,155"
          fill="url(#logoBoltGrad)"
          opacity="0.95"
        />

        {/* Industrial Mechanical Gear Teeth at Bottom-Right of Q */}
        <g transform="translate(330, 275)">
          <path
            d="M -30 -10 L -45 -18 L -35 -35 L -18 -30 L -10 -45 L 10 -45 L 18 -30 L 35 -35 L 45 -18 L 30 -10 L 45 -2 L 35 15 L 18 10 L 10 25 L -10 25 L -18 10 L -35 15 L -45 -2 Z"
            fill="url(#logoGoldGrad)"
          />
          <circle cx="0" cy="0" r="22" fill="#0b0f19" stroke="url(#logoGoldGrad)" strokeWidth="2" />
        </g>

        {/* Main 3D Metallic AQ Monogram */}
        <g transform="translate(256, 205) scale(1.22)">
          {/* Letter A (Dark Metal Body) */}
          <path
            d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
            fill="none"
            stroke="url(#logoDarkMetal)"
            strokeWidth="32"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Letter A (Gold Core) */}
          <path
            d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
            fill="none"
            stroke="url(#logoGoldGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Letter Q Outer Loop (Dark Metal) */}
          <circle cx="20" cy="10" r="68" fill="none" stroke="url(#logoDarkMetal)" strokeWidth="30" />
          {/* Letter Q Outer Loop (Gold Core) */}
          <circle cx="20" cy="10" r="68" fill="none" stroke="url(#logoGoldGrad)" strokeWidth="10" />

          {/* Letter Q Tail (Dark Metal) */}
          <path d="M 55 50 L 105 105" fill="none" stroke="url(#logoDarkMetal)" strokeWidth="30" strokeLinecap="round" />
          {/* Letter Q Tail (Gold Core) */}
          <path d="M 55 50 L 105 105" fill="none" stroke="url(#logoGoldGrad)" strokeWidth="10" strokeLinecap="round" />
        </g>

        {/* Arabic Branding: دائرة عبدالقاهر */}
        <text
          x="256"
          y="405"
          textAnchor="middle"
          fill="url(#logoGoldGrad)"
          fontFamily="'Noto Kufi Arabic', 'Noto Sans Arabic', 'IBM Plex Sans Arabic', system-ui, sans-serif"
          fontSize="34"
          fontWeight="800"
          letterSpacing="0.5"
        >
          دائرة عبدالقاهر
        </text>

        {/* English Sub-Brand: AQ ENGINEERING */}
        <text
          x="256"
          y="442"
          textAnchor="middle"
          fill="#fde047"
          opacity="0.85"
          fontFamily="'Liberation Sans', 'DejaVu Sans', system-ui, sans-serif"
          fontSize="20"
          fontWeight="700"
          letterSpacing="4"
        >
          AQ ENGINEERING
        </text>
      </svg>

      {size === 'sm' && (
        <span className="flex flex-col leading-none text-right">
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            دائرة عبدالقاهر
          </span>
          {showArabicSubtitle && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
              AQ ENGINEERING
            </span>
          )}
        </span>
      )}
    </span>
  );
};
