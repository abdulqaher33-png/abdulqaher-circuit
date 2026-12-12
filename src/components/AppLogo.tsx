import React, { useState } from 'react';

interface AppLogoProps {
  size?: 'sm' | 'lg';
  showArabicSubtitle?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({ size = 'sm', showArabicSubtitle = false }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const imgSizeClass = size === 'lg' ? 'w-20 h-20 rounded-2xl shadow-lg' : 'w-8 h-8 rounded-lg shadow-xs';

  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          aria-hidden="true"
          className={`${imgSizeClass} shrink-0`}
        >
          <defs>
            <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
            <linearGradient id="darkMetal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>

          {/* Rounded App Icon Base with Gold Border */}
          <rect width="512" height="512" rx="112" fill="#0b0f19" />
          <rect x="12" y="12" width="488" height="488" rx="104" fill="none" stroke="url(#goldGrad)" strokeWidth="6" opacity="0.85" />

          {/* Electrical Lightning Bolt Accent */}
          <polygon points="380,45 330,165 375,165 315,285 365,285 290,415" fill="#f59e0b" opacity="0.95" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />

          {/* Gear Teeth at Bottom Right of Q */}
          <g transform="translate(330, 270)">
            <path d="M -30 -10 L -45 -18 L -35 -35 L -18 -30 L -10 -45 L 10 -45 L 18 -30 L 35 -35 L 45 -18 L 30 -10 Z" fill="url(#goldGrad)" />
            <circle cx="0" cy="0" r="22" fill="#0b0f19" />
          </g>

          {/* Main 3D Metallic AQ Monogram */}
          <g transform="translate(256, 210) scale(1.25)" textAnchor="middle" dominantBaseline="middle">
            {/* Letter A */}
            <path
              d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
              fill="none"
              stroke="url(#darkMetal)"
              strokeWidth="32"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M -90 100 L -30 -90 L 30 -90 L 90 100 M -60 30 L 60 30"
              fill="none"
              stroke="url(#goldGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Letter Q (overlapping right of A) */}
            <circle cx="20" cy="10" r="68" fill="none" stroke="url(#darkMetal)" strokeWidth="30" />
            <circle cx="20" cy="10" r="68" fill="none" stroke="url(#goldGrad)" strokeWidth="10" />
            <path
              d="M 55 50 L 105 105"
              fill="none"
              stroke="url(#darkMetal)"
              strokeWidth="30"
              strokeLinecap="round"
            />
            <path
              d="M 55 50 L 105 105"
              fill="none"
              stroke="url(#goldGrad)"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </g>

          {/* AQ ENGINEERING Text Banner */}
          <text
            x="256"
            y="432"
            textAnchor="middle"
            fill="url(#goldGrad)"
            fontFamily="system-ui, sans-serif"
            fontSize="46"
            fontWeight="900"
            letterSpacing="3.5"
            filter="drop-shadow(0px 3px 2px rgba(0,0,0,0.8))"
          >
            AQ ENGINEERING
          </text>
        </svg>
      {size === 'sm' && (
        <span className="flex flex-col leading-none text-right">
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            دائرة عبدالقاهر
          </span>
        </span>
      )}
    </span>
  );
};
