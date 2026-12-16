import React, { useState } from 'react';
import { Smartphone, Download, Globe, CheckCircle2, Copy, ExternalLink, ShieldCheck, Cpu, ArrowRight } from 'lucide-react';

interface GooglePlayPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GooglePlayPublishModal: React.FC<GooglePlayPublishModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://abdulqaher-circuit.app';

  if (!isOpen) return null;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(appUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">تجهيز تطبيق "دائرة عبدالقاهر" للنشر على جوجل بلاي</h2>
              <p className="text-xs text-slate-400">تحويل التطبيق إلى تطبيق Android رسمي (Google Play App Bundle - AAB)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-300">
          {/* Status banner */}
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-4 flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-emerald-300">التطبيق جاهز فنياً بنسبة 100% (جاهز للتحويل)</h3>
              <p className="text-xs text-emerald-400/80 mt-1">
                تطبيقك يدعم معايير PWA (Progressive Web App) بالكامل مع ملف Manifest، أيقونات متسلسلة، Service Worker، ودعم العمل دون إنترنت والتثبيت المباشر.
              </p>
            </div>
          </div>

          {/* URL Sharing */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">رابط التطبيق الحي (تأكيد النشر)</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={appUrl}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-200 font-mono select-all"
              />
              <button
                onClick={handleCopyUrl}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-medium text-white transition shrink-0"
              >
                {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'تم النسخ' : 'نسخ الرابط'}
              </button>
            </div>
          </div>

          {/* Steps for Google Play */}
          <div className="space-y-4">
            <h3 className="font-bold text-white text-base border-b border-slate-800 pb-2">خطوات الرفع على متجر Google Play (Google Play Console):</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Step 1 */}
              <div className="rounded-xl bg-slate-800/50 border border-slate-700/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400 font-bold text-xs">1</span>
                  <Globe className="h-4 w-4 text-blue-400" />
                </div>
                <h4 className="font-semibold text-white">استخدام PWABuilder</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  قم بزيارة موقع <a href="https://www.pwabuilder.com" target="_blank" rel="noreferrer" className="text-blue-400 underline inline-flex items-center gap-0.5">PWABuilder <ExternalLink className="h-3 w-3"/></a>، والصق رابط تطبيقك بالأعلى ثم اضغط "Start".
                </p>
              </div>

              {/* Step 2 */}
              <div className="rounded-xl bg-slate-800/50 border border-slate-700/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-600/20 text-purple-400 font-bold text-xs">2</span>
                  <Download className="h-4 w-4 text-purple-400" />
                </div>
                <h4 className="font-semibold text-white">توليد حزمة Android</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  انقر على خيار <strong>"Generate"</strong> بجانب Android، وسيقوم الموقع بتوليد حزمة التطبيق بصيغة <code className="text-purple-300 font-mono">.aab</code> وشهادة التوقيع (Signing Key).
                </p>
              </div>

              {/* Step 3 */}
              <div className="rounded-xl bg-slate-800/50 border border-slate-700/60 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600/20 text-emerald-400 font-bold text-xs">3</span>
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                </div>
                <h4 className="font-semibold text-white">النشر في Google Play Console</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  سجّل الدخول إلى <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-emerald-400 underline inline-flex items-center gap-0.5">Google Play Console <ExternalLink className="h-3 w-3"/></a>، أنشئ تطبيقاً جديداً، وارفَع حزمة AAB المرفقة مع الأيقونات ووصف التطبيق.
                </p>
              </div>
            </div>
          </div>

          {/* Store Listing Descriptions */}
          <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 space-y-3">
            <h4 className="font-semibold text-slate-200 text-xs uppercase tracking-wider">مستندات ونصوص المتجر الجاهزة (Google Play):</h4>
            <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
              <li>اسم التطبيق: <strong>دائرة عبدالقاهر — Abdulqaher Circuit</strong></li>
              <li>معرف الحزمة (Package ID): <code className="text-slate-300 font-mono">com.abdulqaher.circuit</code></li>
              <li>أيقونات التطبيق متوفرة بأحجام 192x192 و 512x512 و Maskable Icon و Android mipmap.</li>
              <li>يدعم الاتصال الآمن (HTTPS) والمحاكاة الكاملة للدوائر و PLC والتحكم.</li>
            </ul>

            <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
              <div>
                <div className="font-semibold text-emerald-400 mb-1">الوصف القصير (Short Description):</div>
                <p className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 leading-relaxed select-all">
                  التطبيق الهندسي الأول في الكهرباء، التحكم الآلي، PLC، والتكييف والتبريد.
                </p>
              </div>
              <div>
                <div className="font-semibold text-sky-400 mb-1">الوصف التفصيلي (Full Description):</div>
                <p className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 leading-relaxed whitespace-pre-line select-all">
                  {`دائرة عبدالقاهر (Abdulqaher Circuit) هو التطبيق الهندسي والتعليمي الشامل لكل مهندس ميكاترونكس، فني، ودارس في مجالات الكهرباء والتحكم الآلي الصناعي.

يتيح لك التطبيق تصميم ومحاكاة الدوائر الكهربائية، وأنظمة الهيدروليك والنيوماتيك، وبرمجة وحدات الـ PLC (مثل سيمنز، شنايدر، ABB، ودلتا) باستخدام لغات Ladder و FBD و ST. كما يغطي التطبيق قطاع التكييف والتبريد وأنظمة الثلاجات التجارية والمنزلية.

المميزات والأدوات المتاحة:
• حاسبة مهندس وحاسبة كهربائي متقدمة لحساب الأحمال، الكابلات، وتيارات المحركات.
• حاسبة تكييف وتبريد لتصميم دورات التبريد وموازنة الأحمال الحرارية.
• محاكاة حية لعناصر الميكاترونكس والمحركات والنيوماتيك والهيدروليك.
• دعم واجهات التشغيل HMI ومحاكاة اللوحات الكهربائية.`}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 px-5 py-2 text-sm font-medium text-white transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
