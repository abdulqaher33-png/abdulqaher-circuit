import React, { useState } from 'react';
import {
  Play,
  Square,
  Undo2,
  Redo2,
  Trash2,
  MousePointer,
  Cable,
  Spline,
  Check,
  ChevronUp,
} from 'lucide-react';
import { WireType } from '../types/circuit';
import { DISTINCT_WIRE_OPTIONS } from '../data/wireColors';

export interface FloatingControlDockProps {
  simRunning: boolean;
  onStartSim: () => void;
  onStopSim: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  canUndo: boolean;
  canRedo: boolean;
  canDelete: boolean;
  undoCount?: number;
  redoCount?: number;
  selectedTag?: string | null;
  selectedLabel?: string | null;
  isWireSelected?: boolean;

  // New Requested Controls:
  tool: 'select' | 'wire' | 'pan';
  onToolChange: (tool: 'select' | 'wire') => void;
  activeWireType: WireType;
  activeWireColor: string;
  onSelectWireColor: (color: string, wireType: WireType) => void;
}

export const FloatingControlDock: React.FC<FloatingControlDockProps> = ({
  simRunning,
  onStartSim,
  onStopSim,
  onUndo,
  onRedo,
  onDelete,
  canUndo,
  canRedo,
  canDelete,
  undoCount = 0,
  redoCount = 0,
  selectedTag,
  selectedLabel,
  isWireSelected,
  tool,
  onToolChange,
  activeWireType,
  activeWireColor,
  onSelectWireColor,
}) => {
  const [colorMenuOpen, setColorMenuOpen] = useState(false);

  const activeOption =
    DISTINCT_WIRE_OPTIONS.find((o) => o.color.toLowerCase() === activeWireColor.toLowerCase()) ||
    DISTINCT_WIRE_OPTIONS.find((o) => o.wireType === activeWireType) ||
    DISTINCT_WIRE_OPTIONS[0];

  return (
    <aside
      aria-label="شريط العمليات والتحكم الأساسي الثابت"
      className="no-print pointer-events-auto absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center select-none max-w-[calc(100%-1rem)]"
      dir="rtl"
    >
      {/* 🎨 Floating Color Palette Popover (Appears directly above the dock when 'سلك' is clicked) */}
      {colorMenuOpen && !simRunning && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-2 p-2.5 rounded-2xl bg-white/98 dark:bg-slate-900/98 border border-slate-300 dark:border-slate-700 shadow-2xl backdrop-blur-md max-w-[min(92vw,28rem)] flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center justify-between text-xs border-b border-slate-200 dark:border-slate-800 pb-1.5 px-1">
            <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full border border-black/20"
                style={{ backgroundColor: activeWireColor }}
              />
              {isWireSelected ? 'تغيير لون السلك المحدد:' : 'اختر لون ونوع سلك التوصيل:'}
            </span>
            <button
              type="button"
              onClick={() => setColorMenuOpen(false)}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-1.5 py-0.5 rounded cursor-pointer"
            >
              إغلاق ✕
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
            {DISTINCT_WIRE_OPTIONS.map((opt) => {
              const isSelected =
                opt.color.toLowerCase() === activeWireColor.toLowerCase() ||
                opt.wireType === activeWireType;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={`${opt.label} — ${opt.desc}`}
                  onClick={() => {
                    onSelectWireColor(opt.color, opt.wireType);
                    onToolChange('wire');
                    setColorMenuOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl border transition-all cursor-pointer group text-center ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 shadow-xs ring-2 ring-sky-400/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shadow-xs flex items-center justify-center group-hover:scale-110 transition-transform"
                    style={{ backgroundColor: opt.color }}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                  </span>
                  <span className="text-[10px] font-medium text-slate-700 dark:text-slate-300 truncate w-full mt-1">
                    {opt.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
          {isWireSelected && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400 text-center font-medium bg-amber-50 dark:bg-amber-950/40 py-0.5 px-1.5 rounded-md">
              💡 النقر على أي لون سيغير فوراً لون السلك المحدد حالياً
            </p>
          )}
        </div>
      )}

      {/* Main Persistent Dock Capsule */}
      <div className="flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 sm:px-3 sm:py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-300 dark:border-slate-700/80 shadow-2xl backdrop-blur-md overflow-x-auto no-scrollbar max-w-full">
        {/* 1. زر تحديد (Select Tool) */}
        <button
          type="button"
          disabled={simRunning}
          onClick={() => {
            onToolChange('select');
            setColorMenuOpen(false);
          }}
          title="أداة التحديد: تحديد القطع ونقلها والتفاعل مع المفاتيح (مفتاح V)"
          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
            tool === 'select' && !simRunning
              ? 'bg-sky-100 dark:bg-sky-950/60 border-sky-400 text-sky-800 dark:text-sky-200 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          } disabled:opacity-35 disabled:cursor-not-allowed`}
        >
          <MousePointer className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-sky-600 dark:text-sky-400" />
          <span>تحديد</span>
        </button>

        {/* 2. زر توصيل (Connect / Wire Tool) */}
        <button
          type="button"
          disabled={simRunning}
          onClick={() => {
            onToolChange('wire');
            setColorMenuOpen(false);
          }}
          title="أداة التوصيل: انقر على أي طرف لبدء السلك ثم انقر على الطرف الآخر للربط (مفتاح W)"
          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
            tool === 'wire' && !simRunning
              ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          } disabled:opacity-35 disabled:cursor-not-allowed`}
        >
          <Cable className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-emerald-600 dark:text-emerald-400" />
          <span>توصيل</span>
        </button>

        {/* 3. زر سلك + اختيار اللون (Wire Color Picker Button) */}
        <button
          type="button"
          disabled={simRunning}
          onClick={() => {
            setColorMenuOpen((v) => !v);
            if (tool !== 'wire') onToolChange('wire');
          }}
          title="ألوان أسلاك التوصيل: انقر لاختيار لون مختلف (أحمر، أزرق، أسود، بني، أصفر، هواء، هيدروليك...)"
          className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
            colorMenuOpen
              ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 shadow-xs'
              : 'border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
          } disabled:opacity-35 disabled:cursor-not-allowed`}
        >
          <span
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border border-black/30 shadow-xs shrink-0"
            style={{ backgroundColor: activeWireColor }}
          />
          <Spline className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
          <span>سلك</span>
          <ChevronUp
            className={`w-3 h-3 text-slate-400 transition-transform ${
              colorMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* فاصل */}
        <div className="h-6 sm:h-7 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 sm:mx-1 shrink-0" />

        {/* 4. زر تراجع (Undo) */}
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title={
            canUndo
              ? `تراجع عن آخر خطوة (Ctrl+Z) — خطوات محفوظة: ${undoCount}`
              : 'لا توجد خطوات للتراجع عنها'
          }
          className="relative flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent shrink-0 cursor-pointer"
        >
          <Undo2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-slate-700 dark:text-slate-200" />
          <span className="hidden xs:inline">تراجع</span>
          {undoCount > 0 && canUndo && (
            <span className="hidden sm:inline-flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-bold rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono">
              {undoCount}
            </span>
          )}
        </button>

        {/* 5. زر رجوع / إعادة (Redo) */}
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title={
            canRedo
              ? `إعادة الخطوة المتراجع عنها (Ctrl+Y) — خطوات متاحة: ${redoCount}`
              : 'لا توجد خطوات متراجع عنها للإعادة'
          }
          className="relative flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent shrink-0 cursor-pointer"
        >
          <Redo2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-slate-700 dark:text-slate-200" />
          <span className="hidden xs:inline">إعادة</span>
          {redoCount > 0 && canRedo && (
            <span className="hidden sm:inline-flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-bold rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono">
              {redoCount}
            </span>
          )}
        </button>

        {/* 6. زر حذف (Delete) */}
        <button
          type="button"
          onClick={onDelete}
          disabled={!canDelete}
          title={
            canDelete
              ? selectedTag
                ? `حذف القطعة المحددة (${selectedTag} - ${selectedLabel || ''}) (مفتاح Delete أو Backspace)`
                : isWireSelected
                ? 'حذف السلك المحدد (مفتاح Delete أو Backspace)'
                : 'حذف العنصر المحدد (Delete)'
              : 'حذف (حدد قطعة أو سلكاً أولاً للتمكن من حذفه)'
          }
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all active:scale-95 shrink-0 cursor-pointer border ${
            canDelete
              ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 border-red-200 dark:border-red-800/80 shadow-sm'
              : 'text-slate-400 dark:text-slate-500 opacity-35 cursor-not-allowed border-transparent hover:bg-transparent'
          }`}
        >
          <Trash2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-red-500 dark:text-red-400" />
          <span>حذف</span>
          {canDelete && (
            <span className="hidden sm:inline font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/70 text-red-700 dark:text-red-300">
              {selectedTag || (isWireSelected ? 'سلك' : 'محدد')}
            </span>
          )}
        </button>

        {/* فاصل */}
        <div className="h-6 sm:h-7 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 sm:mx-1 shrink-0" />

        {/* 7. زر تشغيل / إيقاف المحاكاة (Simulation Run / Stop) */}
        {!simRunning ? (
          <button
            type="button"
            onClick={onStartSim}
            title="تشغيل محاكاة الدائرة وتدفق الكهرباء والهواء والزيت (مفتاح المسافة Space)"
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer whitespace-nowrap shrink-0 group"
          >
            <Play className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current text-white group-hover:scale-110 transition-transform" />
            <span>تشغيل المحاكاة</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onStopSim}
            title="إيقاف المحاكاة الحالية والعودة لوضع التصميم (مفتاح المسافة Space)"
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-red-600 hover:bg-red-700 active:scale-95 text-white shadow-md shadow-red-600/30 transition-all cursor-pointer whitespace-nowrap shrink-0 group ring-2 ring-red-400 ring-offset-1 dark:ring-offset-slate-900 animate-pulse"
          >
            <Square className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current text-white group-hover:scale-110 transition-transform" />
            <span>إيقاف المحاكاة</span>
          </button>
        )}
      </div>
    </aside>
  );
};
