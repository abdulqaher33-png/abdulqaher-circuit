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
      <img
        src={size === 'lg' ? '/pwa-512x512.png' : '/pwa-192x192.png'}
        alt="شعار دائرة عبدالقاهر - AQ ENGINEERING"
        className={`${imgSizeClass} shrink-0 object-contain`}
      />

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
