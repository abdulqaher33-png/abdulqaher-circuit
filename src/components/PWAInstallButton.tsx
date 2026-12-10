import React, { useState } from 'react';
import {
  MonitorDown,
  Smartphone,
  Share,
  PlusSquare,
  WifiOff,
  X,
  CheckCircle2,
  Package,
  Copy,
  Check,
  Download,
  Terminal,
  Laptop,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

type ModalTab = 'instant' | 'native_pack';

const WINDOWS_BAT_SCRIPT = `@echo off
chcp 65001 >nul
echo ===================================================
echo   بناء برنامج ويندوز التنفيذي (.EXE) - دائرة عبدالقاهر
echo ===================================================
call npm install
if errorlevel 1 exit /b 1
call npm run build
if errorlevel 1 exit /b 1
cd electron
call npm install
if errorlevel 1 exit /b 1
call npm run dist:win
echo.
echo تم التغليف بنجاح! ستجد ملفات .exe داخل مجلد release-desktop
pause
`;

const MOBILE_SH_SCRIPT = `#!/usr/bin/env bash
set -e
echo "=== بناء تطبيق أندرويد (APK) وآيفون (iOS) - دائرة عبدالقاهر ==="
npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios

if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

if [[ "$OSTYPE" == "darwin"* ]]; then
  if [ ! -d "ios" ]; then
    npx cap add ios
  fi
  npx cap sync ios
  echo "لإنشاء ملف الآيفون IPA افتح Xcode عبر: npx cap open ios"
fi

echo "لإنشاء ملف الأندرويد APK نفذ: cd android && ./gradlew assembleDebug"
`;

function triggerTextDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, platform, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('instant');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const isElectron =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { abdulqaherDesktop?: { isDesktopApp?: boolean } }).abdulqaherDesktop?.isDesktopApp);

  // Hide only when already running inside packaged Electron desktop app
  if (isElectron) {
    return null;
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const copyText = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (tag === 'url') {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      } else {
        setCopiedCmd(tag);
        setTimeout(() => setCopiedCmd(null), 2000);
      }
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        title="تثبيت وتغليف التطبيق لويندوز والأندرويد والآيفون"
        className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isIOS || platform === 'android' ? (
          <Smartphone className="w-3.5 h-3.5" />
        ) : (
          <Package className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline">تثبيت / تغليف</span>
        <span className="sm:hidden">تثبيت</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-2.5 sm:p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92dvh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="أيقونة دائرة عبدالقاهر"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg shadow-xs shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    تشغيل وتغليف تطبيق دائرة عبدالقاهر
                  </h3>
                  <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    ويندوز (.EXE) · أندرويد (.APK) · آيفون (.IPA) — يعمل بدون إنترنت
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="no-scrollbar flex items-center gap-1 px-3 sm:px-5 pt-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('instant')}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'instant'
                    ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900 rounded-t'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <MonitorDown className="w-3.5 h-3.5" />
                التثبيت الفوري (ويندوز / أندرويد / آيفون)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('native_pack')}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'native_pack'
                    ? 'border-sky-600 text-sky-700 dark:text-sky-400 bg-white dark:bg-slate-900 rounded-t'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                تغليف ملفات (EXE / APK / IPA)
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 text-xs text-slate-700 dark:text-slate-300">
              {activeTab === 'instant' ? (
                <>
                  {isInstallable && !isInstalled && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await install();
                        if (ok) setShowModal(false);
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      تثبيت التطبيق الآن بنقرة واحدة على هذا الجهاز
                    </button>
                  )}

                  {isInstalled && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      التطبيق يعمل حالياً في الوضع التنفيذي المستقل (Standalone App).
                    </div>
                  )}

                  {/* Copy App URL Box */}
                  <div className="p-3 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 space-y-2">
                    <div className="font-semibold text-sky-900 dark:text-sky-200">
                      رابط التطبيق المباشر للتثبيت على أي جهاز:
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        dir="ltr"
                        value={appUrl}
                        onClick={(e) => e.currentTarget.select()}
                        className="flex-1 px-2.5 py-1.5 text-[11px] font-mono rounded border border-sky-200 dark:border-sky-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 select-text"
                      />
                      <button
                        type="button"
                        onClick={() => copyText(appUrl, 'url')}
                        className="flex items-center gap-1 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedUrl ? 'تم النسخ' : 'نسخ الرابط'}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      عند فتح الرابط مباشرة في متصفح الجهاز (خارج نافذة المعاينة)، يظهر خيار التثبيت الفوري كبرنامج مستقل.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Windows */}
                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-indigo-600" />
                        كمبيوتر ويندوز (Windows)
                      </div>
                      <ol className="space-y-1 pr-4 list-decimal text-[11px] leading-relaxed">
                        <li>افتح الرابط في متصفح <strong>Edge</strong> أو <strong>Chrome</strong>.</li>
                        <li>اضغط أيقونة <strong>تثبيت التطبيق</strong> في شريط العنوان (أو قائمة المتصفح ← التطبيقات ← تثبيت).</li>
                        <li>سيُنشئ اختصاراً على <strong>سطح المكتب</strong> وقائمة ابدأ ويعمل كبرنامج ويندوز مستقل.</li>
                      </ol>
                    </div>

                    {/* Android */}
                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-600" />
                        جوال أندرويد (Android)
                      </div>
                      <ol className="space-y-1 pr-4 list-decimal text-[11px] leading-relaxed">
                        <li>افتح الرابط في متصفح <strong>Chrome</strong>.</li>
                        <li>اضغط القائمة (⋮) ثم اختر <strong>تثبيت التطبيق (Install app)</strong>.</li>
                        <li>يُثبّت كـ WebAPK حقيقي بأيقونة في درج التطبيقات ويعمل بملء الشاشة.</li>
                      </ol>
                    </div>

                    {/* iPhone */}
                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-2">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-sky-600" />
                        آيفون وآيباد (iPhone / iPad)
                      </div>
                      <ol className="space-y-1 pr-4 list-decimal text-[11px] leading-relaxed">
                        <li>افتح الرابط في متصفح <strong>Safari</strong>.</li>
                        <li>
                          اضغط زر المشاركة <Share className="w-3 h-3 inline text-sky-600" /> بالأسفل.
                        </li>
                        <li>
                          اختر <strong>إضافة إلى الشاشة الرئيسية</strong>{' '}
                          <PlusSquare className="w-3 h-3 inline text-sky-600" /> ليظهر كتطبيق مستقل.
                        </li>
                      </ol>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] space-y-1.5">
                    <div className="font-bold text-amber-900 dark:text-amber-200">
                      ملفات التغليف الأصلية مدمجة وجاهزة داخل المشروع (Electron + Capacitor + GitHub Actions):
                    </div>
                    <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                      تم إعداد ملفات التغليف الكاملة لإنتاج ملف تنفيذي لويندوز (<code dir="ltr">.exe</code>) وحزمة أندرويد (<code dir="ltr">.apk</code>) وحزمة آيفون (<code dir="ltr">.ipa</code>) بعد تنزيل كود المشروع أو رفعه إلى GitHub.
                    </p>
                  </div>

                  {/* Windows EXE Packaging */}
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-indigo-600" />
                        1. تغليف تطبيق ويندوز تنفيذي (Setup .EXE + Portable .EXE عبر Electron)
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerTextDownload('build-windows-exe.bat', WINDOWS_BAT_SCRIPT)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        تنزيل سكريبت بناء ويندوز (.bat)
                      </button>
                    </div>
                    <div className="relative">
                      <pre
                        dir="ltr"
                        className="p-2.5 rounded bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto"
                      >
                        npm install && npm run build && cd electron && npm install && npm run dist:win
                      </pre>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'npm install && npm run build && cd electron && npm install && npm run dist:win',
                            'win'
                          )
                        }
                        className="absolute top-1.5 right-1.5 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCmd === 'win' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedCmd === 'win' ? 'نُسخ' : 'نسخ'}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      المخرج: ملفات <code dir="ltr">دائرة عبدالقاهر Setup.exe</code> ونسخة محمولة <code dir="ltr">.exe</code> داخل مجلد <code dir="ltr">release-desktop</code>.
                    </p>
                  </div>

                  {/* Android & iOS Capacitor Packaging */}
                  <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-600" />
                        2. تغليف الأندرويد (APK) والآيفون (IPA) عبر Capacitor
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerTextDownload('build-mobile-apps.sh', MOBILE_SH_SCRIPT)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        تنزيل سكريبت الجوال (.sh)
                      </button>
                    </div>
                    <div className="relative">
                      <pre
                        dir="ltr"
                        className="p-2.5 rounded bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto"
                      >
                        npm run build && npx cap add android && npx cap add ios && npx cap sync
                      </pre>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'npm run build && npx cap add android && npx cap add ios && npx cap sync',
                            'cap'
                          )
                        }
                        className="absolute top-1.5 right-1.5 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCmd === 'cap' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedCmd === 'cap' ? 'نُسخ' : 'نسخ'}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      كما يتضمن المشروع ملف البناء التلقائي <code dir="ltr">.github/workflows/build-native-apps.yml</code> لتوليد ملفات <code dir="ltr">.exe</code> و<code dir="ltr">.apk</code> و<code dir="ltr">.ipa</code> تلقائياً عبر GitHub Actions بدون تثبيت Android Studio أو Xcode.
                    </p>
                  </div>

                  {/* PWABuilder Tip */}
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2">
                      <Terminal className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <div className="text-[11px]">
                        <strong>بديل سحابي فوري:</strong> انسخ رابط التطبيق المباشر وألصقه في أداة مايكروسوفت{' '}
                        <span className="font-mono font-semibold text-sky-700 dark:text-sky-400" dir="ltr">
                          pwabuilder.com
                        </span>{' '}
                        لتوليد حزم Windows وAndroid APK وiOS مباشرة خلال دقيقة.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(appUrl, 'url')}
                      className="px-2.5 py-1.5 rounded border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? 'تم النسخ ✓' : 'نسخ الرابط'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between shrink-0">
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                جاهز للتثبيت والتشغيل بدون إنترنت
              </span>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
              >
                إغلاق
              </button>
            </div>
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
    <div className="no-print fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>وضع عدم الاتصال — التطبيق يعمل من الذاكرة المحلية</span>
    </div>
  );
};
