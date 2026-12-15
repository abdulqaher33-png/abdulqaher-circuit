import React from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Camera,
  ChevronRight,
  Film,
  Info,
  Layers,
  Snowflake,
  TableProperties,
  Zap,
  Cpu,
  Ruler,
} from 'lucide-react';

interface SideMenuPanelProps {
  onCollapse: () => void;
  onOpenPhotoScan: () => void;
  onOpenVideoRecord: () => void;
  onOpenTemplates: () => void;
  onOpenElecCalc: () => void;
  onOpenHvacCalc: () => void;
  onOpenUnitConverter: () => void;
  onOpenEngineerCalc?: () => void;
  onOpenBom: () => void;
  onOpenGuide: () => void;
  onOpenAbout: () => void;
  onOpenPlcIde?: () => void;
}

export const SideMenuPanel: React.FC<SideMenuPanelProps> = ({
  onCollapse,
  onOpenPhotoScan,
  onOpenVideoRecord,
  onOpenTemplates,
  onOpenElecCalc,
  onOpenHvacCalc,
  onOpenUnitConverter,
  onOpenEngineerCalc,
  onOpenBom,
  onOpenGuide,
  onOpenAbout,
  onOpenPlcIde,
}) => {
  const triggerItem = (fn: () => void) => {
    fn();
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onCollapse();
    }
  };

  return (
    <aside className="no-print w-full shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full overflow-hidden">
      {/* Header matching LibraryPanel */}
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onCollapse}
            title="طيّ القائمة الجانبية (إخفاء السايدبار)"
            className="p-1 -mr-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            القائمة والأدوات
          </h2>
        </div>
      </div>

      {/* Menu Sections */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Section 1: Design & Schematics */}
        <div className="space-y-1.5">
          <div className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            التصميم والمخططات
          </div>
          <button
            type="button"
            onClick={() => triggerItem(onOpenPhotoScan)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:border-emerald-500 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50 transition-colors text-right cursor-pointer"
          >
            <Camera className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">تصوير مخطط</span>
          </button>
          {onOpenPlcIde && (
            <button
              type="button"
              onClick={() => triggerItem(onOpenPlcIde)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-bold text-sky-800 dark:text-sky-300 hover:border-sky-500 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors text-right cursor-pointer shadow-xs"
            >
              <Cpu className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <div className="flex flex-col text-right leading-tight">
                <span className="truncate">برمجة الـ PLC ومحرر الكود</span>
                <span className="text-[10px] text-sky-600 dark:text-sky-400 font-mono font-normal">LAD / FBD / ST</span>
              </div>
            </button>
          )}
          <button
            type="button"
            onClick={() => triggerItem(onOpenVideoRecord)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-xs font-semibold text-red-800 dark:text-red-300 hover:border-red-500 hover:bg-red-100/70 dark:hover:bg-red-950/50 transition-colors text-right cursor-pointer"
          >
            <Film className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
            <span className="truncate">تصدير فيديو المحاكاة</span>
          </button>
          <button
            type="button"
            onClick={() => triggerItem(onOpenTemplates)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-slate-800 transition-colors text-right cursor-pointer"
          >
            <Layers className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <span className="truncate">الدوائر الجاهزة</span>
          </button>
          <button
            type="button"
            onClick={() => triggerItem(onOpenBom)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-slate-800 transition-colors text-right cursor-pointer"
          >
            <TableProperties className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <span className="truncate">جدول القطع</span>
          </button>
        </div>

        {/* Section 2: Engineering Calculators */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            الحاسبات الهندسية
          </div>
          <button
            type="button"
            onClick={() => triggerItem(onOpenElecCalc)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:border-amber-500 hover:bg-amber-100/70 dark:hover:bg-amber-950/50 transition-colors text-right cursor-pointer"
          >
            <Zap className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="truncate">حاسبة الكهربائي</span>
          </button>
          <button
            type="button"
            onClick={() => triggerItem(onOpenHvacCalc)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:border-sky-500 hover:bg-sky-100/70 dark:hover:bg-sky-950/50 transition-colors text-right cursor-pointer"
          >
            <Snowflake className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span className="truncate">حاسبة التكييف والتبريد</span>
          </button>
          <button
            type="button"
            onClick={() => triggerItem(onOpenUnitConverter)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-xs font-semibold text-indigo-800 dark:text-indigo-300 hover:border-indigo-500 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/50 transition-colors text-right cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span className="truncate">حاسبة التحويل (الوحدات)</span>
          </button>
          {onOpenEngineerCalc && (
            <button
              type="button"
              onClick={() => triggerItem(onOpenEngineerCalc)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-purple-200 dark:border-purple-900/60 bg-purple-50/70 dark:bg-purple-950/30 text-xs font-semibold text-purple-800 dark:text-purple-300 hover:border-purple-500 hover:bg-purple-100/70 dark:hover:bg-purple-950/50 transition-colors text-right cursor-pointer"
            >
              <Ruler className="w-4 h-4 shrink-0 text-purple-600 dark:text-purple-400" />
              <div className="flex flex-col text-right leading-tight min-w-0">
                <span className="truncate font-bold">حاسبة المهندس (مساحات وأحجام)</span>
                <span className="text-[10px] text-purple-600 dark:text-purple-400 font-normal truncate">ميكانيك · عمارة · مدني</span>
              </div>
            </button>
          )}
        </div>

        {/* Section 3: Reference & Info */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            الدليل والمعلومات
          </div>
          <button
            type="button"
            onClick={() => triggerItem(onOpenGuide)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-slate-800 transition-colors text-right cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
            <span className="truncate">دليل الرموز</span>
          </button>
          <button
            type="button"
            onClick={() => triggerItem(onOpenAbout)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-xs font-medium text-slate-800 dark:text-slate-100 hover:border-sky-400 hover:bg-sky-50/50 dark:hover:bg-slate-800 transition-colors text-right cursor-pointer"
          >
            <Info className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span className="truncate">حول التطبيق</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
