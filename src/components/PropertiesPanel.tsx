import React from 'react';
import {
  RotateCw,
  Trash2,
  FolderOpen,
  Save,
  AlertTriangle,
  Zap,
  Thermometer,
  Gauge,
  ChevronLeft,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { computeHeaterNominalAmps, computeMotorNominalSpecs } from '../engine/simulator';
import { CircuitComponent, CircuitProject, CircuitWire, SimulationState } from '../types/circuit';

function rtModeLabel(mode?: 'cool' | 'defrost') {
  if (mode === 'defrost') {
    return { txt: 'إذابة الصقيع (Defrost)', cls: 'text-amber-600 dark:text-amber-400' };
  }
  return { txt: 'تبريد (Cooling)', cls: 'text-sky-600 dark:text-sky-400' };
}

interface PropertiesPanelProps {
  projectName: string;
  authorName: string;
  onProjectMetaChange: (name: string, author: string) => void;
  selectedComponent: CircuitComponent | null;
  selectedWire: CircuitWire | null;
  onUpdateComponent: (id: string, patch: Partial<CircuitComponent>) => void;
  onRotateComponent: (id: string) => void;
  onDeleteSelected: () => void;
  simState: SimulationState;
  onResetOverload: (compId: string) => void;
  onTriggerOverload: (compId: string) => void;
  savedProjects: CircuitProject[];
  onSaveProjectLocal: () => void;
  onLoadProjectLocal: (project: CircuitProject) => void;
  onDeleteSavedProject: (id: string) => void;
  components: CircuitComponent[];
  wires: CircuitWire[];
  onCollapse?: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  projectName,
  authorName,
  onProjectMetaChange,
  selectedComponent,
  selectedWire,
  onUpdateComponent,
  onRotateComponent,
  onDeleteSelected,
  simState,
  onResetOverload,
  onTriggerOverload,
  savedProjects,
  onSaveProjectLocal,
  onLoadProjectLocal,
  onDeleteSavedProject,
  components,
  wires,
  onCollapse,
}) => {
  const runtime = selectedComponent ? simState.components[selectedComponent.id] : undefined;
  const def = selectedComponent ? COMPONENT_CATALOG[selectedComponent.type] : undefined;

  // Live simulation summary
  const activeMotors = components.filter(
    (c) =>
      (c.type === 'motor_3ph' ||
        c.type === 'motor_3ph_sd' ||
        c.type === 'motor_1ph' ||
        c.type === 'compressor_1ph' ||
        c.type === 'compressor_3ph' ||
        c.type === 'compressor_inverter' ||
        c.type === 'condenser_fan' ||
        c.type === 'evaporator_fan' ||
        c.type === 'ac_split_unit' ||
        c.type === 'fridge_unit') &&
      simState.components[c.id]?.energized
  );
  const activeHeaters = components.filter(
    (c) =>
      (c.type === 'heater_1ph' || c.type === 'heater_3ph' || c.type === 'defrost_heater') &&
      simState.components[c.id]?.energized
  );
  const trippedOverloads = components.filter(
    (c) =>
      c.type === 'overload_power' &&
      simState.components[c.id]?.fault === 'overload_tripped'
  );
  const trippedBreakers = components.filter(
    (c) =>
      (c.type === 'mcb_3p' || c.type === 'mcb_1p' || c.type === 'fuse') &&
      Boolean(simState.interactive.trippedAuto?.[c.id])
  );

  return (
    <aside className="no-print w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full overflow-y-auto">
      {/* Top Header with Collapse Button */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
        <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          {selectedComponent ? 'خصائص وتعديل القطعة' : selectedWire ? 'خصائص السلك' : 'خصائص المخطط والمشروع'}
        </h2>
        {onCollapse && (
          <button
            type="button"
            onClick={onCollapse}
            title="طيّ لوحة الخصائص (إخفاء السايدبار)"
            className="p-1 -ml-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Live Simulation Diagnostics Banner */}
      {simState.running && (
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-600" />
              مراقبة المحاكاة الحية
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {simState.simTimeSeconds.toFixed(1)}s
            </span>
          </div>

          {simState.shortCircuits.length > 0 && (
            <div className="p-2 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 space-y-1">
              <div className="font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                تحذير قصر كهربائي!
              </div>
              {simState.shortCircuits.map((sc, i) => (
                <div key={i}>{sc}</div>
              ))}
            </div>
          )}

          {trippedBreakers.length > 0 && (
            <div className="p-2 rounded bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-[11px] text-red-800 dark:text-red-300 space-y-1.5">
              <div className="font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                فصل قاطع الحماية ({trippedBreakers.map((t) => t.tag).join('، ')})
              </div>
              <p className="text-[10px] opacity-90">
                فصل تلقائي بسبب قصر أو تجاوز التيار المقنن.
              </p>
              <button
                type="button"
                onClick={() => trippedBreakers.forEach((t) => onResetOverload(t.id))}
                className="w-full py-1 px-2 rounded bg-red-600 hover:bg-red-700 text-white font-medium text-[11px] transition-colors"
              >
                إعادة تفعيل القواطع (Reset)
              </button>
            </div>
          )}

          {trippedOverloads.length > 0 && (
            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 space-y-1.5">
              <div className="font-semibold">فصل حماية الأوفرلود ({trippedOverloads.map((t) => t.tag).join('، ')})</div>
              <button
                type="button"
                onClick={() => trippedOverloads.forEach((t) => onResetOverload(t.id))}
                className="w-full py-1 px-2 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium text-[11px] transition-colors"
              >
                إرجاع الأوفرلود (Reset)
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-slate-500 dark:text-slate-400">محركات عاملة</div>
              <div className="font-mono tabular-nums font-bold text-sm text-emerald-600 dark:text-emerald-400 mt-0.5">
                {activeMotors.length}
              </div>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-slate-500 dark:text-slate-400">سخانات نشطة</div>
              <div className="font-mono tabular-nums font-bold text-sm text-amber-600 dark:text-amber-400 mt-0.5">
                {activeHeaters.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selected Component Inspector */}
      {selectedComponent && def ? (
        <div className="p-3.5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {def.nameAr}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {def.descriptionAr}
              </p>
            </div>
          </div>

          {/* Live Runtime Telemetry for Selected Component */}
          {simState.running && runtime && (
            <div className="p-2.5 rounded-md border border-sky-200 dark:border-sky-900/70 bg-sky-50/70 dark:bg-sky-950/30 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">الحالة الكهربائية</span>
                <span className={`font-semibold ${runtime.fault ? 'text-red-600 dark:text-red-400' : runtime.energized || runtime.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                  {runtime.fault
                    ? '▲ عطل / فصل'
                    : runtime.energized || runtime.active
                    ? '● نشط / مغذّى'
                    : '○ غير مغذّى'}
                </span>
              </div>

              {runtime.fault && runtime.fault !== 'overload_tripped' && (
                <div className="p-1.5 rounded bg-red-100/80 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[11px] font-medium">
                  {runtime.fault}
                </div>
              )}

              {(runtime.appliedVoltage ?? 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">الجهد المطبق</span>
                  <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                    {runtime.appliedVoltage} V
                  </span>
                </div>
              )}

              {(runtime.currentAmps > 0 ||
                selectedComponent.type === 'ammeter' ||
                selectedComponent.type === 'overload_power') && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5" /> التيار الفعلي
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {runtime.currentAmps} A
                  </span>
                </div>
              )}

              {(selectedComponent.type === 'motor_3ph' ||
                selectedComponent.type === 'motor_3ph_sd' ||
                selectedComponent.type === 'motor_1ph' ||
                selectedComponent.type === 'compressor_1ph' ||
                selectedComponent.type === 'compressor_3ph' ||
                selectedComponent.type === 'compressor_inverter' ||
                selectedComponent.type === 'condenser_fan' ||
                selectedComponent.type === 'evaporator_fan' ||
                selectedComponent.type === 'ac_split_unit' ||
                selectedComponent.type === 'fridge_unit') && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">سرعة الدوران</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      {runtime.rpm ?? 0} RPM
                      {runtime.direction && runtime.direction !== 'none'
                        ? runtime.direction === 'ccw'
                          ? ' ↺'
                          : ' ↻'
                        : ''}
                    </span>
                  </div>
                  {(runtime.powerFactor ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">معامل القدرة / الفعالة</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                        {runtime.powerFactor} · {runtime.activePowerKw ?? 0} kW
                      </span>
                    </div>
                  )}
                  {(selectedComponent.type === 'ac_split_unit' ||
                    selectedComponent.type === 'fridge_unit') && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5" /> درجة الحرارة
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                        {runtime.temperature.toFixed(1)} °C
                      </span>
                    </div>
                  )}
                  {selectedComponent.type === 'motor_3ph_sd' && runtime.windingMode && runtime.windingMode !== 'none' && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">توصيل الملفات</span>
                      <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                        {runtime.windingMode === 'star' ? 'نجمة (Y)' : 'مثلث (Δ)'}
                      </span>
                    </div>
                  )}
                </>
              )}

              {(selectedComponent.type === 'heater_1ph' ||
                selectedComponent.type === 'heater_3ph' ||
                selectedComponent.type === 'defrost_heater' ||
                selectedComponent.type === 'thermostat' ||
                selectedComponent.type === 'bimetal_thermostat') && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5" /> درجة الحرارة
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                      {Math.round(runtime.temperature)} °C
                    </span>
                  </div>
                  {(runtime.activePowerKw ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">القدرة الحرارية</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {runtime.activePowerKw} kW
                      </span>
                    </div>
                  )}
                </>
              )}

              {selectedComponent.type === 'defrost_timer' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">طور التشغيل</span>
                    <span className={`font-semibold ${rtModeLabel(runtime.defrostMode).cls}`}>
                      {rtModeLabel(runtime.defrostMode).txt}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">زمن الدور الحالي</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {runtime.elapsedSeconds.toFixed(1)} s
                    </span>
                  </div>
                </>
              )}

              {selectedComponent.type === 'hp_lp_switch' && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">حالة الضغط</span>
                  <span className={`font-semibold ${runtime.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                    {runtime.active ? 'ضغط طبيعي (مغلق)' : 'فصل حماية الضغط (مفتوح)'}
                  </span>
                </div>
              )}

              {(selectedComponent.type === 'overload_power' ||
                selectedComponent.type === 'mcb_3p' ||
                selectedComponent.type === 'mcb_1p') && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-600 dark:text-slate-300">الإجهاد الحراري (I²t)</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {Math.min(100, runtime.thermalLoadPct ?? 0)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        (runtime.thermalLoadPct ?? 0) > 75
                          ? 'bg-red-600'
                          : (runtime.thermalLoadPct ?? 0) > 35
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, runtime.thermalLoadPct ?? 0)}%` }}
                    />
                  </div>
                </div>
              )}

              {(selectedComponent.type === 'timer_on' || selectedComponent.type === 'timer_off') && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">الزمن المنقضي</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {runtime.elapsedSeconds.toFixed(1)} / {selectedComponent.props.delaySeconds ?? 4} s
                  </span>
                </div>
              )}
              {selectedComponent.type === 'counter' && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">العد الحالي</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {runtime.count} / {selectedComponent.props.presetCount ?? 5}
                  </span>
                </div>
              )}
              {selectedComponent.type === 'overload_power' && (
                <div className="pt-1 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTriggerOverload(selectedComponent.id)}
                    className="flex-1 py-1 px-2 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium"
                  >
                    اختبار فصل (Test)
                  </button>
                  <button
                    type="button"
                    onClick={() => onResetOverload(selectedComponent.id)}
                    className="flex-1 py-1 px-2 rounded bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-medium"
                  >
                    إرجاع
                  </button>
                </div>
              )}
              {(selectedComponent.type === 'mcb_3p' ||
                selectedComponent.type === 'mcb_1p' ||
                selectedComponent.type === 'fuse') &&
                Boolean(simState.interactive.trippedAuto?.[selectedComponent.id]) && (
                  <button
                    type="button"
                    onClick={() => onResetOverload(selectedComponent.id)}
                    className="w-full py-1 px-2 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium"
                  >
                    إرجاع القاطع المفصول (Reset)
                  </button>
                )}
            </div>
          )}

          {/* Tag & Label Editing */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                الرمز الهندسي (Tag) — يربط الملف بنقاطه
              </label>
              <input
                type="text"
                dir="ltr"
                value={selectedComponent.tag}
                disabled={simState.running}
                onChange={(e) =>
                  onUpdateComponent(selectedComponent.id, { tag: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                الوصف / التسمية
              </label>
              <input
                type="text"
                value={selectedComponent.label}
                disabled={simState.running}
                onChange={(e) =>
                  onUpdateComponent(selectedComponent.id, { label: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 disabled:opacity-60"
              />
            </div>

            {/* Coil Voltage Rating */}
            {(selectedComponent.type === 'contactor_coil' ||
              selectedComponent.type === 'relay_coil' ||
              selectedComponent.type === 'timer_on' ||
              selectedComponent.type === 'timer_off' ||
              selectedComponent.type === 'counter' ||
              selectedComponent.type === 'solenoid_valve' ||
              selectedComponent.type === 'four_way_valve') && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  جهد تشغيل الملف (Coil Voltage)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['220V AC', '380V AC', '24V DC', '12V DC'] as const).map((vOpt) => {
                    const active = (selectedComponent.props.coilVoltage ?? '220V AC') === vOpt;
                    return (
                      <button
                        key={vOpt}
                        type="button"
                        disabled={simState.running}
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, coilVoltage: vOpt },
                          })
                        }
                        className={`py-1 text-[10px] font-mono rounded border transition-colors disabled:opacity-60 ${
                          active
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {vOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Breaker / Fuse Current Rating */}
            {(selectedComponent.type === 'mcb_3p' ||
              selectedComponent.type === 'mcb_1p' ||
              selectedComponent.type === 'fuse') && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  التيار المقنن للقاطع (In): {selectedComponent.props.tripCurrent ?? (selectedComponent.type === 'mcb_3p' ? 25 : selectedComponent.type === 'mcb_1p' ? 10 : 6)} A
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[6, 10, 16, 20, 25, 32, 40, 63].map((amp) => {
                    const currentIn =
                      selectedComponent.props.tripCurrent ??
                      (selectedComponent.type === 'mcb_3p' ? 25 : selectedComponent.type === 'mcb_1p' ? 10 : 6);
                    return (
                      <button
                        key={amp}
                        type="button"
                        disabled={simState.running}
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, tripCurrent: amp },
                          })
                        }
                        className={`py-1 text-[10px] font-mono rounded border transition-colors disabled:opacity-60 ${
                          currentIn === amp
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {amp}A
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Specific Component Parameters */}
            {(selectedComponent.type === 'timer_on' ||
              selectedComponent.type === 'timer_off') && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  زمن التأخير (بالثواني): {selectedComponent.props.delaySeconds ?? 4}s
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={selectedComponent.props.delaySeconds ?? 4}
                  onChange={(e) =>
                    onUpdateComponent(selectedComponent.id, {
                      props: {
                        ...selectedComponent.props,
                        delaySeconds: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-sky-600"
                />
              </div>
            )}

            {selectedComponent.type === 'counter' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  العدد المضبوط (Preset): {selectedComponent.props.presetCount ?? 5}
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={selectedComponent.props.presetCount ?? 5}
                  onChange={(e) =>
                    onUpdateComponent(selectedComponent.id, {
                      props: {
                        ...selectedComponent.props,
                        presetCount: Math.max(1, Number(e.target.value)),
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            )}

            {selectedComponent.type === 'overload_power' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  تيار الفصل الحراري (أمبير): {selectedComponent.props.tripCurrent ?? 10} A
                </label>
                <input
                  type="range"
                  min={2}
                  max={60}
                  step={1}
                  value={selectedComponent.props.tripCurrent ?? 10}
                  onChange={(e) =>
                    onUpdateComponent(selectedComponent.id, {
                      props: {
                        ...selectedComponent.props,
                        tripCurrent: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-sky-600"
                />
              </div>
            )}

            {(selectedComponent.type === 'motor_3ph' ||
              selectedComponent.type === 'motor_3ph_sd' ||
              selectedComponent.type === 'motor_1ph' ||
              selectedComponent.type === 'compressor_1ph' ||
              selectedComponent.type === 'compressor_3ph' ||
              selectedComponent.type === 'compressor_inverter' ||
              selectedComponent.type === 'condenser_fan' ||
              selectedComponent.type === 'evaporator_fan' ||
              selectedComponent.type === 'ac_split_unit' ||
              selectedComponent.type === 'fridge_unit') && (() => {
                const defaultKw =
                  selectedComponent.type === 'motor_1ph'
                    ? 1.5
                    : selectedComponent.type === 'compressor_1ph'
                    ? 1.1
                    : selectedComponent.type === 'compressor_inverter'
                    ? 1.8
                    : selectedComponent.type === 'condenser_fan'
                    ? 0.25
                    : selectedComponent.type === 'evaporator_fan'
                    ? 0.12
                    : selectedComponent.type === 'ac_split_unit'
                    ? 2.2
                    : selectedComponent.type === 'fridge_unit'
                    ? 0.35
                    : 4;
                const kw = selectedComponent.props.ratedPowerKw ?? defaultKw;
                const nom = computeMotorNominalSpecs(selectedComponent.type, kw);
                const isSmall = defaultKw < 1;
                return (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        القدرة (كيلوواط): {kw} kW
                      </label>
                      <input
                        type="range"
                        min={isSmall ? 0.05 : 0.5}
                        max={isSmall ? 2 : 30}
                        step={isSmall ? 0.05 : 0.25}
                        value={kw}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: {
                              ...selectedComponent.props,
                              ratedPowerKw: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-sky-600"
                      />
                      <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        In ≈ {nom.nominalAmps}A · {nom.voltage}V · {nom.ratedRpm} RPM · cosφ {nom.ratedCosPhi}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        معامل الحمل الميكانيكي: {((selectedComponent.props.loadFactor ?? 1) * 100).toFixed(0)}%
                      </label>
                      <input
                        type="range"
                        min={0.3}
                        max={2.2}
                        step={0.1}
                        value={selectedComponent.props.loadFactor ?? 1}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: {
                              ...selectedComponent.props,
                              loadFactor: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-amber-600"
                      />
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        رفع الحمل يفعل منحنى الفصل الحراري I²t للأوفرلود تلقائياً؛ وفوق 185% يعيق الدوران.
                      </p>
                    </div>
                  </>
                );
              })()}

            {(selectedComponent.type === 'heater_1ph' ||
              selectedComponent.type === 'heater_3ph' ||
              selectedComponent.type === 'defrost_heater') && (() => {
                const isDefrost = selectedComponent.type === 'defrost_heater';
                const kw = selectedComponent.props.ratedPowerKw ?? (selectedComponent.type === 'heater_3ph' ? 6 : isDefrost ? 0.45 : 2.5);
                const nomAmps = computeHeaterNominalAmps(selectedComponent.type, kw);
                return (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      قدرة السخان (كيلوواط): {kw} kW
                    </label>
                    <input
                      type="range"
                      min={isDefrost ? 0.15 : 1}
                      max={isDefrost ? 3 : 20}
                      step={isDefrost ? 0.05 : 0.5}
                      value={kw}
                      onChange={(e) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: {
                            ...selectedComponent.props,
                            ratedPowerKw: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full accent-amber-600"
                    />
                    <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      التيار الاسمي: {nomAmps} A · {selectedComponent.type === 'heater_3ph' ? '380V 3~' : '220V 1~'}
                    </div>
                  </div>
                );
              })()}

            {(selectedComponent.type === 'run_capacitor' ||
              selectedComponent.type === 'start_capacitor') && (() => {
                const isRun = selectedComponent.type === 'run_capacitor';
                const uf = selectedComponent.props.capacitanceUf ?? (isRun ? 35 : 150);
                const presets = isRun ? [15, 25, 35, 45, 50, 60] : [88, 108, 145, 189, 240, 300];
                return (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      سعة المكثف (µF): {uf} µF
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {presets.map((val) => (
                        <button
                          key={val}
                          type="button"
                          disabled={simState.running}
                          onClick={() =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, capacitanceUf: val },
                            })
                          }
                          className={`py-1 text-[10px] font-mono rounded border transition-colors disabled:opacity-60 ${
                            uf === val
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {val}µF
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

            {selectedComponent.type === 'defrost_timer' && (
              <div className="space-y-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    زمن دورة التبريد (Cool): {selectedComponent.props.coolSeconds ?? 10}s
                  </label>
                  <input
                    type="range"
                    min={4}
                    max={30}
                    step={1}
                    value={selectedComponent.props.coolSeconds ?? 10}
                    onChange={(e) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, coolSeconds: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-sky-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    زمن إذابة الصقيع (Defrost): {selectedComponent.props.defrostSeconds ?? 5}s
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    step={1}
                    value={selectedComponent.props.defrostSeconds ?? 5}
                    onChange={(e) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, defrostSeconds: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-600"
                  />
                </div>
              </div>
            )}

            {(selectedComponent.type === 'thermostat' ||
              selectedComponent.type === 'bimetal_thermostat') && (() => {
                const isBimetal = selectedComponent.type === 'bimetal_thermostat';
                return (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      درجة حرارة الفصل (°C): {selectedComponent.props.setpointTemp ?? (isBimetal ? 10 : 75)}°C
                    </label>
                    <input
                      type="range"
                      min={isBimetal ? 2 : 35}
                      max={isBimetal ? 25 : 200}
                      step={isBimetal ? 1 : 5}
                      value={selectedComponent.props.setpointTemp ?? (isBimetal ? 10 : 75)}
                      onChange={(e) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: {
                            ...selectedComponent.props,
                            setpointTemp: Number(e.target.value),
                          },
                        })
                      }
                      className="w-full accent-amber-600"
                    />
                  </div>
                );
              })()}

            {selectedComponent.type === 'pilot_lamp' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  لون اللمبة
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['green', 'red', 'amber', 'blue'] as const).map((col) => {
                    const labels: Record<string, string> = {
                      green: 'أخضر',
                      red: 'أحمر',
                      amber: 'أصفر',
                      blue: 'أزرق',
                    };
                    const active = (selectedComponent.props.lampColor ?? 'green') === col;
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, lampColor: col },
                          })
                        }
                        className={`py-1 text-[11px] rounded border transition-colors ${
                          active
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {labels[col]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!simState.running && (
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => onRotateComponent(selectedComponent.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  تدوير 90°
                </button>
                <button
                  type="button"
                  onClick={onDeleteSelected}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  حذف
                </button>
              </div>
            )}
          </div>
        </div>
      ) : selectedWire ? (
        <div className="p-3.5 space-y-3">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
            خصائص السلك المحدد
          </h3>
          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <div>
              نوع الخط: <span className="font-mono font-semibold">{selectedWire.wireType}</span>
            </div>
          </div>
          {!simState.running && (
            <button
              type="button"
              onClick={onDeleteSelected}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              حذف السلك
            </button>
          )}
        </div>
      ) : (
        <div className="p-3.5 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              معلومات المشروع والمخطط
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              تظهر هذه البيانات في جدول العنوان عند تصدير المخطط.
            </p>
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                اسم المخطط الكهربائي
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => onProjectMetaChange(e.target.value, authorName)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                المهندس / المصمم
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => onProjectMetaChange(projectName, e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">عدد القطع</div>
              <div className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-slate-100">
                {components.length}
              </div>
            </div>
            <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الأسلاك</div>
              <div className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-slate-100">
                {wires.length}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSaveProjectLocal}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            حفظ المشروع في المتصفح
          </button>

          {/* Saved Projects List */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
                المشاريع المحفوظة
              </span>
              <span className="text-[11px] font-mono text-slate-400">{savedProjects.length}</span>
            </div>

            {savedProjects.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-2">
                لا توجد مشاريع محفوظة بعد.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {savedProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                  >
                    <button
                      type="button"
                      onClick={() => onLoadProjectLocal(proj)}
                      className="text-right min-w-0 flex-1 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                    >
                      <div className="text-xs font-medium truncate">{proj.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {proj.components.length} قطعة · {new Date(proj.updatedAt).toLocaleDateString('ar-EG')}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedProject(proj.id)}
                      title="حذف المشروع"
                      className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
