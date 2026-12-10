import React, { useMemo, useState } from 'react';
import { Search, Plus, ChevronRight } from 'lucide-react';
import { CATALOG_LIST, CATEGORY_META } from '../data/componentCatalog';
import { ComponentCategory, ComponentDefinition, ComponentType } from '../types/circuit';
import { RealisticComponent2D } from './RealisticComponent2D';
import { SchematicSymbol } from './SchematicSymbol';

interface LibraryPanelProps {
  onAddComponent: (type: ComponentType) => void;
  simRunning: boolean;
  componentStyle?: 'realistic' | 'iec';
  onCollapse?: () => void;
}

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
  onAddComponent,
  simRunning,
  componentStyle = 'realistic',
  onCollapse,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<ComponentCategory | 'all'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CATALOG_LIST.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.nameAr.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.defaultTagPrefix.toLowerCase().includes(q) ||
        item.descriptionAr.toLowerCase().includes(q)
      );
    });
  }, [search, activeCategory]);

  const handleDragStart = (e: React.DragEvent, def: ComponentDefinition) => {
    if (simRunning) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('application/abdulqaher-component', def.type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside className="no-print w-full shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full overflow-hidden">
      <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                title="طيّ مكتبة القطع (إخفاء السايدبار)"
                className="p-1 -mr-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              مكتبة القطع الكهربائية
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {filtered.length} قطعة
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث: 12V، 24V، ضاغط، مكيف، ثلاجة، مروحة، كنتاكتور..."
            className="w-full pr-8 pl-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {CATEGORY_META.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.labelAr}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {simRunning && (
          <div className="p-2.5 mb-2 rounded-md border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 text-[11px] text-amber-800 dark:text-amber-300">
            أوقف المحاكاة لإضافة أو تحريك القطع على المخطط.
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            لا توجد قطع مطابقة لبحثك
          </div>
        ) : (
          filtered.map((def) => (
            <div
              key={def.type}
              draggable={!simRunning}
              onDragStart={(e) => handleDragStart(e, def)}
              onClick={() => !simRunning && onAddComponent(def.type)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !simRunning) {
                  e.preventDefault();
                  onAddComponent(def.type);
                }
              }}
              title={def.descriptionAr}
              className={`group flex items-center gap-2.5 p-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 transition-colors ${
                simRunning
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:border-sky-400 dark:hover:border-sky-600 hover:bg-sky-50/50 dark:hover:bg-sky-950/30 cursor-grab active:cursor-grabbing'
              }`}
            >
              <div className="w-12 h-12 shrink-0 rounded bg-white dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-200 overflow-hidden">
                <svg
                  viewBox={`${-def.width / 2 - 12} ${-def.height / 2 - 8} ${def.width + 24} ${def.height + 16}`}
                  className="w-11 h-11"
                >
                  {componentStyle === 'realistic' ? (
                    <RealisticComponent2D
                      component={{
                        id: 'preview',
                        type: def.type,
                        tag: '',
                        label: '',
                        x: 0,
                        y: 0,
                        rotation: 0,
                        props: def.defaultProps,
                      }}
                    />
                  ) : (
                    <SchematicSymbol
                      component={{
                        id: 'preview',
                        type: def.type,
                        tag: '',
                        label: '',
                        x: 0,
                        y: 0,
                        rotation: 0,
                        props: def.defaultProps,
                      }}
                    />
                  )}
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {def.nameAr}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  <span className="font-mono">{def.defaultTagPrefix}</span>
                  <span className="mx-1">·</span>
                  <span>{def.nameEn}</span>
                </div>
              </div>
              {!simRunning && (
                <Plus className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 transition-colors" />
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
