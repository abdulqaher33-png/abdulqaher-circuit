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
      {!imgFailed ? (
        <img
          src={size === 'lg' ? '/pwa-512x512.png' : '/pwa-192x192.png'}
          alt="شعار تطبيق دائرة عبدالقاهر"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${imgSizeClass} object-cover shrink-0 border border-sky-500/30`}
        />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          aria-hidden="true"
          className={`${imgSizeClass} shrink-0`}
        >
          <rect width="512" height="512" rx="112" fill="#0f172a" />
          <circle cx="256" cy="214" r="102" fill="#0f172a" stroke="#38bdf8" strokeWidth="10" />
          <polygon
            points="268,136 202,226 250,226 238,294 310,202 262,202"
            fill="#f59e0b"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <text
            x="256"
            y="424"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="sans-serif"
            fontSize="56"
            fontWeight="700"
          >
            Abdulqaher
          </text>
        </svg>
      )}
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
