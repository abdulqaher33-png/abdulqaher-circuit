import React, { useState } from 'react';
import { DownloadCloud, Smartphone, WifiOff, X, CheckCircle2, Share } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';
import { AppLogo } from './AppLogo';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Helper to check if running inside Capacitor native mobile app
  const isNativeMobile = (() => {
    if (typeof window === 'undefined') return false;
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor;
    if (!cap) return false;
    if (typeof cap.isNativePlatform === 'function') {
      return Boolean(cap.isNativePlatform());
    }
    const p = cap.getPlatform?.();
    return p === 'android' || p === 'ios';
  })();

  // If already running as an installed PWA or inside Capacitor native mobile app, hide the install button completely
  if (isInstalled || isNativeMobile) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        title="تثبيت التطبيق على جهازك بأيقونة وشعار دائرة عبدالقاهر الرسمية"
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-100 bg-linear-to-r from-amber-100 to-yellow-100 hover:from-amber-200 hover:to-yellow-200 dark:from-amber-950/70 dark:to-yellow-950/60 dark:hover:from-amber-900/80 dark:hover:to-yellow-900/70 border border-amber-300 dark:border-amber-600/70 rounded-lg transition-all shadow-xs cursor-pointer whitespace-nowrap shrink-0"
      >
        <DownloadCloud className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="hidden sm:inline">تثبيت التطبيق</span>
        <span className="sm:hidden">تثبيت</span>
      </button>

      {/* Guide Modal for iOS or manual install flow */}
      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <AppLogo size="sm" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  تثبيت دائرة عبدالقاهر
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center py-2 text-center space-y-2">
              <AppLogo size="lg" />
              <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                أيقونة التطبيق الرسمية بعد التثبيت
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 max-w-xs">
                ستظهر أيقونة التطبيق على شاشتك الرئيسية مطابقة تماماً لشعار دائرة عبدالقاهر الذهبي الفاخر.
              </p>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-sky-600" />
                  <span>خطوات التثبيت على iPhone و iPad:</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                  <li>
                    اضغط على زر المشاركة <Share className="w-3 h-3 inline mx-0.5 text-sky-600" /> في شريط متصفح Safari.
                  </li>
                  <li>
                    قم بالتمرير للأسفل واختر <strong>«إضافة إلى الصفحة الرئيسية» (Add to Home Screen)</strong>.
                  </li>
                  <li>
                    اضغط على <strong>«إضافة» (Add)</strong> في أعلى الشاشة.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>خطوات التثبيت على أندرويد والكمبيوتر:</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  اضغط على خيارات المتصفح (⋮) ثم اختر <strong>«تثبيت التطبيق» (Install App)</strong> أو «إضافة إلى الشاشة الرئيسية» لتشغيله كتطبيق مستقل بدون متصفح.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 font-semibold text-xs transition-colors cursor-pointer"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg animate-fade-in">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>وضع عدم الاتصال — التطبيق يعمل بكامل وظائفه من الذاكرة المحلية</span>
    </div>
  );
};
