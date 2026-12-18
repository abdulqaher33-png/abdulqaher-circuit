import React, { useRef, useState } from 'react';
import {
  X,
  FileCode2,
  Image as ImageIcon,
  Printer,
  FileJson,
  Upload,
  Check,
  Download,
  Film,
  Cpu,
  Share2,
  Loader2,
  FolderCheck,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { CIRCUIT_TEMPLATES } from '../data/templates';
import { CircuitComponent, CircuitProject, CircuitTemplate, CircuitWire } from '../types/circuit';
import {
  ExportResult,
  canShareNativeFiles,
  downloadBomCsv,
  downloadPdf,
  downloadPlcStCode,
  downloadPng,
  downloadProjectJson,
  downloadSvg,
  isCapacitorNativePlatform,
  shareExportedFile,
} from '../utils/exportSchematic';

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTemplate: (tpl: CircuitTemplate) => void;
  onNewBlank: () => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  open,
  onClose,
  onSelectTemplate,
  onNewBlank,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('الكل');

  if (!open) return null;

  const prioritizedTemplates = [
    ...CIRCUIT_TEMPLATES.filter((t) => t.categoryAr === 'أنظمة PLC الصناعية الجاهزة'),
    ...CIRCUIT_TEMPLATES.filter((t) => t.categoryAr !== 'أنظمة PLC الصناعية الجاهزة'),
  ];

  const categories = [
    'الكل',
    ...Array.from(new Set(prioritizedTemplates.map((t) => t.categoryAr))),
  ];

  const q = search.trim().toLowerCase();
  const filteredTemplates = prioritizedTemplates.filter((tpl) => {
    if (selectedCat !== 'الكل' && tpl.categoryAr !== selectedCat) return false;
    if (!q) return true;
    return (
      tpl.titleAr.toLowerCase().includes(q) ||
      tpl.subtitleAr.toLowerCase().includes(q) ||
      tpl.descriptionAr.toLowerCase().includes(q) ||
      tpl.categoryAr.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              مكتبة الدوائر الجاهزة للتجربة والمحاكاة
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              اختر مخططاً صناعياً جاهزاً لتشغيل المحاكاة فوراً أو التعديل عليه، أو ابدأ لوحة فارغة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Category Tabs */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2 shrink-0">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في الدوائر الجاهزة (مثل: الدواجن، 216، خلية الوزن، PLC، تعبئة، ستار دلتا...)"
            className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 flex-1 overflow-y-auto">
          {filteredTemplates.map((tpl) => {
            const isPlcReady = tpl.categoryAr === 'أنظمة PLC الصناعية الجاهزة';
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onSelectTemplate(tpl);
                  onClose();
                }}
                className={`text-right p-4 rounded-lg border transition-colors flex flex-col justify-between gap-2 cursor-pointer ${
                  isPlcReady
                    ? 'border-amber-400/70 dark:border-amber-600/60 bg-amber-50/45 dark:bg-amber-950/20 hover:border-amber-500 hover:bg-amber-50/80 dark:hover:bg-amber-950/35'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-sky-500 dark:hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20'
                }`}
              >
                <div>
                  <div
                    className={`text-[11px] font-medium ${
                      isPlcReady
                        ? 'text-amber-700 dark:text-amber-400 font-bold'
                        : 'text-sky-700 dark:text-sky-400'
                    }`}
                  >
                    {tpl.categoryAr} · {tpl.components.length} قطعة · {tpl.wires.length} سلك
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {tpl.titleAr}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {tpl.descriptionAr}
                  </div>
                </div>
                <div className="text-xs font-medium text-sky-600 dark:text-sky-400 pt-1">
                  فتح الدائرة ←
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onNewBlank();
              onClose();
            }}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors"
          >
            بدء مخطط فارغ جديد
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  authorName: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
  componentStyle?: 'realistic' | 'iec';
  onChangeComponentStyle?: (style: 'realistic' | 'iec') => void;
  onOpenVideoRecord?: () => void;
  onImportProject: (proj: CircuitProject) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  projectName,
  authorName,
  components,
  wires,
  componentStyle = 'realistic',
  onChangeComponentStyle,
  onOpenVideoRecord,
  onImportProject,
}) => {
  const [exportStyle, setExportStyle] = useState<'realistic' | 'iec'>(componentStyle);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExport, setLastExport] = useState<ExportResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const activeExportStyle = onChangeComponentStyle ? componentStyle : exportStyle;
  const setActiveExportStyle = (next: 'realistic' | 'iec') => {
    setExportStyle(next);
    onChangeComponentStyle?.(next);
  };

  const isNative = isCapacitorNativePlatform();

  const handleExportSuccess = (res: ExportResult, label: string) => {
    setLastExport(res);
    setErrorMsg(null);
    if (res.isNative) {
      setStatusMsg(`تم حفظ ${label} بنجاح: ${res.fileName}`);
    } else {
      setStatusMsg(`تم بدء تنزيل ${label} (${res.fileName}) إلى مجلد التنزيلات بنجاح.`);
    }
  };

  const handleExportError = (err: unknown, fallback: string) => {
    setLastExport(null);
    setStatusMsg(null);
    const reason = err instanceof Error && err.message ? err.message : String(err || '');
    setErrorMsg(reason ? `${fallback}: ${reason}` : fallback);
  };

  const runExport = async (
    label: string,
    fallbackErr: string,
    task: () => Promise<ExportResult>
  ) => {
    if (isExporting) return;
    setIsExporting(true);
    setStatusMsg(null);
    setErrorMsg(null);
    setLastExport(null);
    try {
      const result = await task();
      handleExportSuccess(result, label);
    } catch (err) {
      handleExportError(err, fallbackErr);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSvg = () =>
    runExport('ملف المخطط SVG', 'تعذر تصدير مخطط SVG', () =>
      downloadSvg(projectName, authorName, components, wires, activeExportStyle)
    );

  const handlePng = () =>
    runExport('صورة المخطط PNG', 'تعذر تصدير صورة PNG', () =>
      downloadPng(projectName, authorName, components, wires, activeExportStyle)
    );

  const handlePdfExport = () =>
    runExport('ملف المخطط PDF', 'تعذر إنشاء ملف PDF', () =>
      downloadPdf(projectName, authorName, components, wires, activeExportStyle)
    );

  const handleDesktopPrint = () => {
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleJsonExport = () =>
    runExport('ملف المشروع JSON', 'تعذر حفظ ملف المشروع JSON', () =>
      downloadProjectJson({
        id: `proj_${Date.now()}`,
        name: projectName,
        author: authorName,
        updatedAt: new Date().toISOString(),
        components,
        wires,
      })
    );

  const handlePlcCodeExport = () => {
    const plcComp = components.find((c) => c.props?.plcProgram);
    if (!plcComp || !plcComp.props?.plcProgram) {
      setLastExport(null);
      setStatusMsg(null);
      setErrorMsg('لا توجد وحدة PLC معتمدة في هذا المخطط تحتوي على برنامج.');
      return;
    }
    const stCode = plcComp.props.plcProgram.stCode || '// PLC Structured Text Program\n';
    void runExport('كود PLC (ST)', 'تعذر تصدير كود PLC', () =>
      downloadPlcStCode(projectName, stCode)
    );
  };

  const handleShareLastFile = async () => {
    if (!lastExport?.savedUri) return;
    try {
      await shareExportedFile(lastExport.fileName, lastExport.savedUri);
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : String(err || '');
      setErrorMsg(`تعذر فتح أو مشاركة الملف: ${reason}`);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CircuitProject;
        if (!Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
          throw new Error('Invalid project schema');
        }
        onImportProject(parsed);
        setStatusMsg('تم استيراد المخطط بنجاح.');
        setErrorMsg(null);
        onClose();
      } catch {
        setErrorMsg('ملف المشروع غير صالح أو تالف.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              تصدير واستيراد المخطط الكهربائي
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {projectName} · {components.length} قطعة · {wires.length} سلك
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-5 space-y-3 overflow-y-auto">
          {isExporting && (
            <div className="flex items-center gap-2 p-2.5 rounded border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs text-sky-700 dark:text-sky-300">
              <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              <span>جارٍ تجهيز وحفظ الملف، يرجى الانتظار...</span>
            </div>
          )}
          {statusMsg && (
            <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-800 dark:text-emerald-200 space-y-2">
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-semibold">{statusMsg}</div>
                  {lastExport?.savedPathLabel && (
                    <div
                      className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-300 break-all bg-white/70 dark:bg-slate-900/60 px-2 py-1 rounded border border-emerald-200/80 dark:border-emerald-800/60"
                      dir="ltr"
                    >
                      <FolderCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{lastExport.savedPathLabel}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {lastExport?.isNative && lastExport.savedUri && canShareNativeFiles() && (
                  <button
                    type="button"
                    onClick={handleShareLastFile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    فتح / مشاركة الملف
                  </button>
                )}
                {!isNative && lastExport?.fileName.endsWith('.pdf') && (
                  <button
                    type="button"
                    onClick={handleDesktopPrint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 hover:bg-emerald-100/70 text-emerald-800 dark:text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    إرسال إلى الطابعة
                  </button>
                )}
              </div>
            </div>
          )}
          {errorMsg && (
            <div className="p-2.5 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Symbol Clarity Mode Selector for Print & Export */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
              وضوح رموز القطع عند الطباعة والتصدير:
            </span>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setActiveExportStyle('iec')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeExportStyle === 'iec'
                    ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                رموز IEC واضحة للطباعة
              </button>
              <button
                type="button"
                onClick={() => setActiveExportStyle('realistic')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeExportStyle === 'realistic'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                الشكل الواقعي
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleSvg}
              className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 disabled:opacity-50 text-right transition-colors cursor-pointer"
            >
              <FileCode2 className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  تصدير مخطط SVG
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  رسم متجهي هندسي واضح الرموز والأطراف يقبل التكبير دون فقدان الجودة.
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handlePng}
              className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 disabled:opacity-50 text-right transition-colors cursor-pointer"
            >
              <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  تصدير صورة PNG
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  صورة فائقة الدقة برموز وأرقام أطراف واضحة للمشاركة والتقارير.
                </div>
              </div>
            </button>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={handlePdfExport}
                className="flex-1 flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 disabled:opacity-50 text-right transition-colors cursor-pointer"
              >
                <Printer className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    طباعة / حفظ كملف PDF
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    توليد ملف PDF جاهز للحفظ والفتح يشمل المخطط وجدول القطع الكامل.
                  </div>
                </div>
              </button>
              {!isNative && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleDesktopPrint}
                  className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-600" />
                  فتح نافذة الطباعة المباشرة على سطح المكتب
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleJsonExport}
              className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 disabled:opacity-50 text-right transition-colors cursor-pointer"
            >
              <FileJson className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  حفظ ملف مشروع JSON
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  لفتح المخطط وتعديله لاحقاً على أي جهاز.
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handlePlcCodeExport}
              className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 disabled:opacity-50 text-right transition-colors cursor-pointer"
            >
              <Cpu className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  تصدير كود PLC (ST)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  تصدير برنامج التحكم المنطقي كملف نصي Structured Text جاهز.
                </div>
              </div>
            </button>
          </div>

          {onOpenVideoRecord && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVideoRecord();
              }}
              className="w-full flex items-start gap-3 p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/25 hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 text-right transition-colors cursor-pointer"
            >
              <Film className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-red-800 dark:text-red-200">
                  تصدير فيديو للمحاكاة مع تسجيل الصوت الخارجي
                </div>
                <div className="text-[11px] text-red-700/80 dark:text-red-300/80 mt-0.5">
                  تسجيل عملية المحاكاة كاملة حتى إيقافها مع صوتك عبر الميكروفون لشرح الدائرة.
                </div>
              </div>
            </button>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              استيراد ملف مشروع (.json)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BomModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  components: CircuitComponent[];
}

export const BomModal: React.FC<BomModalProps> = ({
  open,
  onClose,
  projectName,
  components,
}) => {
  const [csvExport, setCsvExport] = useState<ExportResult | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  if (!open) return null;

  const getSpecText = (c: CircuitComponent) => {
    const parts: string[] = [];
    if (c.props.ratedPowerKw) parts.push(`${c.props.ratedPowerKw} kW`);
    if (c.props.capacitanceUf) parts.push(`${c.props.capacitanceUf} µF`);
    if (c.props.ratedAmps) parts.push(`AC-3 ${c.props.ratedAmps} A`);
    if (c.props.tripCurrent) parts.push(`فصل ${c.props.tripCurrent} A`);
    if (c.props.delaySeconds) parts.push(`زمن ${c.props.delaySeconds} s`);
    if (c.props.coolSeconds) parts.push(`تبريد ${c.props.coolSeconds}s / صقيع ${c.props.defrostSeconds ?? 5}s`);
    if (c.props.presetCount) parts.push(`عد ${c.props.presetCount}`);
    if (c.props.setpointTemp) parts.push(`حرارة ${c.props.setpointTemp}°C`);
    if (c.props.maxPressureBar) parts.push(`أقصى ضغط ${c.props.maxPressureBar} bar`);
    if (c.props.setPressureBar) parts.push(`ضبط ${c.props.setPressureBar} bar`);
    if (c.props.boreMm) parts.push(`Ø${c.props.boreMm}×${c.props.strokeMm ?? 200}mm`);
    if (c.props.flowPct) parts.push(`تدفق ${c.props.flowPct}%`);
    if (c.props.coilVoltage) parts.push(c.props.coilVoltage);
    return parts.join(' · ') || 'قياسي';
  };

  const downloadCsv = async () => {
    setCsvError(null);
    setCsvExport(null);
    try {
      const header = 'الرمز,القطعة,النوع,التسمية,المواصفات\n';
      const rows = components
        .map((c) => {
          const def = COMPONENT_CATALOG[c.type];
          return `"${c.tag}","${def.nameAr}","${def.nameEn}","${c.label}","${getSpecText(c)}"`;
        })
        .join('\n');
      const res = await downloadBomCsv(projectName, header + rows);
      setCsvExport(res);
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'تعذر تصدير ملف CSV');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
              جدول القطع والمكونات الكهربائية (BOM)
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {projectName} · إجمالي العناصر: {components.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full min-w-[540px] text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-4 font-semibold">#</th>
                <th className="py-2.5 px-4 font-semibold">الرمز (Tag)</th>
                <th className="py-2.5 px-4 font-semibold">القطعة الكهربائية</th>
                <th className="py-2.5 px-4 font-semibold">الوصف</th>
                <th className="py-2.5 px-4 font-semibold">المواصفات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {components.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    لا توجد قطع مضافة في المخطط بعد.
                  </td>
                </tr>
              ) : (
                components.map((c, idx) => {
                  const def = COMPONENT_CATALOG[c.type];
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-sky-700 dark:text-sky-400" dir="ltr">
                        {c.tag || '-'}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {def.nameAr}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                        {c.label || '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {getSpecText(c)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {(csvExport || csvError) && (
          <div className="px-5 py-2 border-t border-slate-200 dark:border-slate-800 text-xs">
            {csvExport && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-700 dark:text-emerald-300">
                <span>
                  {csvExport.isNative
                    ? `تم حفظ ${csvExport.fileName} في: ${csvExport.savedPathLabel}`
                    : `تم تنزيل ${csvExport.fileName} بنجاح.`}
                </span>
                {csvExport.isNative && csvExport.savedUri && canShareNativeFiles() && (
                  <button
                    type="button"
                    onClick={() => void shareExportedFile(csvExport.fileName, csvExport.savedUri!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" />
                    فتح / مشاركة
                  </button>
                )}
              </div>
            )}
            {csvError && <div className="text-red-600 dark:text-red-400">{csvError}</div>}
          </div>
        )}

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={components.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير جدول Excel (CSV)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            دليل التصميم والربط الهندسي في دائرة عبدالقاهر
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 text-xs text-slate-600 dark:text-slate-300 flex-1 overflow-y-auto leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. ربط الملفات بالنقاط التلامسية عبر الرمز الهندسي (Tag)
            </h3>
            <p>
              لجعل ملف الكنتاكتور يتحكم في أقطاب القدرة والنقاط المساعدة، امنحها نفس الرمز (مثل <span className="font-mono font-semibold text-sky-600">KM1</span>). وبالمثل، التايمر <span className="font-mono font-semibold text-sky-600">KT1</span> يتحكم في نقاطه <span className="font-mono">67-68</span> و <span className="font-mono">55-56</span>، والأوفرلود <span className="font-mono font-semibold text-sky-600">FR1</span> يتحكم في <span className="font-mono">95-96</span> و <span className="font-mono">97-98</span>، والعداد <span className="font-mono font-semibold text-sky-600">KC1</span> يتحكم في نقاط NO/NC التي تحمل الرمز <span className="font-mono">KC1</span>.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. ترقيم أطراف التوصيل القياسي (IEC 60617)
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">A1 / A2</span> : تغذية ملف الكنتاكتور / التايمر / الريلاي / العداد
              </li>
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">13-14 / 21-22</span> : نقاط مساعدة مفتوحة (NO) ومغلقة (NC)
              </li>
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">95-96 / 97-98</span> : نقاط حماية وإنذار الأوفرلود الحراري
              </li>
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">67-68 / 55-56</span> : نقاط التايمر الزمنية (NO / NC)
              </li>
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">CP / R</span> : مدخل نبضات العد وإعادة التصفير للعداد
              </li>
              <li className="p-2 rounded border border-slate-200 dark:border-slate-800">
                <span className="font-mono font-semibold">U1-V1-W1</span> : أطراف المحرك الثلاثي (قلب طورين يعكس الدوران)
              </li>
            </ul>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3. أنظمة النيوماتيك والهيدروليك (ISO 1219)
            </h3>
            <p>
              اربط خطوط الهواء (<span className="font-mono text-cyan-600 font-semibold">هواء</span>) أو الزيت (<span className="font-mono text-orange-600 font-semibold">هيدروليك</span>) بين الضواغط/المضخات والصمامات التوجيهية والأسطوانات. في دوائر الهيدروليك يوصى دائماً بإضافة صمام تنفيس الأمان (<span className="font-mono">PRV</span>) بين خط الضغط <span className="font-mono">P</span> والخزان <span className="font-mono">T</span>. كما يمكنك ربط حساسات نهاية الشوط بأي أسطوانة من لوحة الخصائص لتنفيذ الحركة الترددية التلقائية.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              4. اختصارات لوحة المفاتيح والتحكم
            </h3>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">R : تدوير العنصر 90°</div>
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">Delete : حذف المحدد</div>
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">Ctrl + Z : تراجع</div>
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800">Esc : إلغاء رسم السلك</div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            فهمت
          </button>
        </div>
      </div>
    </div>
  );
};
