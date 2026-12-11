import React, { useState } from 'react';
import { X, Mail, Phone, User, Check, Copy } from 'lucide-react';
import { AppLogo } from './AppLogo';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const OWNER_EMAIL = 'abdulqaher33@gmail.com';
const OWNER_PHONES = ['967734971701', '967772812122'] as const;

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            حول التطبيق
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* App Brand Hero */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <AppLogo size="lg" />
            <div className="text-center sm:text-right space-y-1 min-w-0">
              <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                دائرة عبدالقاهر
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                منصة هندسية متكاملة لتصميم ومحاكاة الدوائر الكهربائية الصناعية والتحكم الآلي، وأنظمة النيوماتيك والهيدروليك والتكييف والتبريد ثنائية وثلاثية الأبعاد.
              </p>
            </div>
          </div>

          {/* Owner & Contact Details */}
          <div className="space-y-3.5">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              بيانات مالك التطبيق والتواصل
            </h4>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              {/* Owner Name */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <User className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      مالك التطبيق
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      عبدالقاهر أحمد علي محمد
                    </div>
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      البريد الإلكتروني
                    </div>
                    <a
                      href={`mailto:${OWNER_EMAIL}`}
                      dir="ltr"
                      className="text-xs sm:text-sm font-mono font-medium text-sky-700 dark:text-sky-400 hover:underline truncate block"
                    >
                      {OWNER_EMAIL}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('email', OWNER_EMAIL)}
                  title="نسخ البريد الإلكتروني"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  {copiedKey === 'email' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>

              {/* Phone Numbers */}
              {OWNER_PHONES.map((phone, idx) => (
                <div key={phone} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        رقم التواصل {idx + 1}
                      </div>
                      <a
                        href={`tel:+${phone}`}
                        dir="ltr"
                        className="text-xs sm:text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 hover:underline block"
                      >
                        {phone}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyValue(`phone_${idx}`, phone)}
                    title="نسخ الرقم"
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                  >
                    {copiedKey === `phone_${idx}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Core Capabilities Summary */}
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <h4 className="font-semibold text-slate-800 dark:text-slate-200">
              أبرز الإمكانيات الهندسية
            </h4>
            <ul className="list-disc pr-5 space-y-1">
              <li>محاكاة فورية لدوائر القوى والتحكم ثلاثية وأحادية الطور والـ 24V/12V DC.</li>
              <li>تصميم ومحاكاة أنظمة النيوماتيك والهيدروليك والتكييف والتبريد مع قياس الضغط والحرارة والتيار.</li>
              <li>معاينة مجسمة ثلاثية الأبعاد (3D) وتصوير المخططات الورقية لتحويلها إلى دوائر تفاعلية.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between text-xs shrink-0">
          <span className="text-slate-500 dark:text-slate-400">
            دائرة عبدالقاهر · جميع الحقوق محفوظة لـ عبدالقاهر أحمد علي محمد
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
