import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Gauge,
  KeyRound,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { CircuitComponent, SimulationState } from '../types/circuit';

interface ForkliftCabinHUDProps {
  components: CircuitComponent[];
  simState: SimulationState;
  viewMode: '2d' | '3d';
  onSetSelectorPosition: (compId: string, pos: 0 | 1 | 2) => void;
  onInteractiveToggle: (compId: string) => void;
}

function findControlByKeywords(
  components: CircuitComponent[],
  types: string[],
  keywords: string[],
  fallbackIndex?: number
): CircuitComponent | undefined {
  const candidates = components.filter((c) => types.includes(c.type));
  const matched = candidates.find((c) => {
    const hay = `${c.tag} ${c.label}`.toUpperCase();
    return keywords.some((kw) => hay.includes(kw));
  });
  if (matched) return matched;
  return fallbackIndex !== undefined ? candidates[fallbackIndex] : undefined;
}

export const ForkliftCabinHUD: React.FC<ForkliftCabinHUDProps> = ({
  components,
  simState,
  viewMode,
  onSetSelectorPosition,
  onInteractiveToggle,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const holdStartRef = useRef<Record<string, number>>({});

  const mastComp = useMemo(
    () => components.find((c) => c.type === 'forklift_mast_forks'),
    [components]
  );
  const ecuComp = useMemo(
    () => components.find((c) => c.type === 'forklift_controller_48v'),
    [components]
  );
  const pumpComp = useMemo(
    () => components.find((c) => c.type === 'hydraulic_pump'),
    [components]
  );
  const gaugeComp = useMemo(
    () => components.find((c) => c.type === 'pressure_gauge'),
    [components]
  );

  // Locate safety interlocks & 3 hydraulic axis controls in the schematic
  const keyComp = useMemo(
    () => findControlByKeywords(components, ['selector_switch'], ['KEY', 'مفتاح', 'IGN'], 0),
    [components]
  );
  const seatComp = useMemo(
    () => findControlByKeywords(components, ['limit_switch_no', 'float_switch'], ['SEAT', 'DEADMAN', 'مقعد', 'سائق'], 0),
    [components]
  );
  const estopComp = useMemo(
    () => components.find((c) => c.type === 'estop_nc'),
    [components]
  );

  // Prefer electric selector switches wired to the valves, or direct 4/3 hydraulic valves
  const liftCtrl = useMemo(
    () =>
      findControlByKeywords(components, ['selector_switch'], ['LIFT', 'رفع', 'تنزيل']) ??
      findControlByKeywords(components, ['valve_4_3_hyd'], ['LIFT', 'رفع', 'HV1'], 0),
    [components]
  );
  const shiftCtrl = useMemo(
    () =>
      findControlByKeywords(components, ['selector_switch'], ['SHIFT', 'SIDE', 'جنب', 'إزاحة']) ??
      findControlByKeywords(components, ['valve_4_3_hyd'], ['SHIFT', 'SIDE', 'جنب', 'HV2'], 1),
    [components]
  );
  const tiltCtrl = useMemo(
    () =>
      findControlByKeywords(components, ['selector_switch'], ['TILT', 'إمالة', 'صاري']) ??
      findControlByKeywords(components, ['valve_4_3_hyd'], ['TILT', 'إمالة', 'HV3'], 2),
    [components]
  );

  if (!simState.running || (!mastComp && !ecuComp)) {
    return null;
  }

  const mastRt = mastComp ? simState.components[mastComp.id] : undefined;
  const ecuRt = ecuComp ? simState.components[ecuComp.id] : undefined;
  const pumpRt = pumpComp ? simState.components[pumpComp.id] : undefined;
  const gaugeRt = gaugeComp ? simState.components[gaugeComp.id] : undefined;

  const liftPct = mastRt?.strokePct ?? 0;
  const shiftPct = mastRt?.sideShiftPct ?? 50;
  const tiltPct = mastRt?.tiltPct ?? 50;

  const liftMm = Math.round((liftPct / 100) * 4500);
  const shiftMm = Math.round(((shiftPct - 50) / 50) * 100);
  const tiltDeg = tiltPct >= 50 ? ((tiltPct - 50) / 50) * 6 : ((tiltPct - 50) / 50) * 10;

  const pressureBar = Math.round(gaugeRt?.pressureBar ?? pumpRt?.pressureBar ?? mastRt?.pressureBar ?? 0);
  const ecuReady = ecuComp ? Boolean(ecuRt?.active) : true;
  const keyOn = keyComp ? (simState.interactive.selectorPositions[keyComp.id] ?? 0) !== 0 : true;
  const seatOn = seatComp ? Boolean(simState.interactive.switches[seatComp.id]) : true;
  const estopTripped = estopComp ? Boolean(simState.interactive.pressedButtons[estopComp.id]) : false;

  const liftPos = liftCtrl ? (simState.interactive.selectorPositions[liftCtrl.id] ?? 0) : 0;
  const shiftPos = shiftCtrl ? (simState.interactive.selectorPositions[shiftCtrl.id] ?? 0) : 0;
  const tiltPos = tiltCtrl ? (simState.interactive.selectorPositions[tiltCtrl.id] ?? 0) : 0;

  // Smart lever action: quick click (< 260ms) latches position (or returns to 0 if already active);
  // press-and-hold (>= 260ms) springs back to Center (0) when released like a real hydraulic joystick!
  const startLever = (ctrl: CircuitComponent | undefined, targetPos: 1 | 2) => {
    if (!ctrl) return;
    const key = `${ctrl.id}:${targetPos}`;
    const curr = simState.interactive.selectorPositions[ctrl.id] ?? 0;
    holdStartRef.current[key] = performance.now();
    if (curr === targetPos) {
      // Mark for toggle-off on release
      holdStartRef.current[key] = -1;
      onSetSelectorPosition(ctrl.id, 0);
    } else {
      onSetSelectorPosition(ctrl.id, targetPos);
    }
  };

  const endLever = (ctrl: CircuitComponent | undefined, targetPos: 1 | 2) => {
    if (!ctrl) return;
    const key = `${ctrl.id}:${targetPos}`;
    const started = holdStartRef.current[key];
    if (!started || started < 0) return;
    const elapsed = performance.now() - started;
    delete holdStartRef.current[key];
    if (elapsed >= 260) {
      onSetSelectorPosition(ctrl.id, 0);
    }
  };

  return (
    <section
      aria-label="لوحة قيادة الرافعة الشوكية 48V"
      dir="rtl"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`no-print absolute z-20 left-2.5 ${
        viewMode === '3d' ? 'top-2.5 sm:top-3' : 'top-10'
      } w-[min(92vw,17.5rem)] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl text-xs overflow-hidden select-none`}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 text-white border-b border-slate-700">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              estopTripped
                ? 'bg-red-500'
                : ecuReady
                ? 'bg-emerald-400'
                : 'bg-amber-400'
            }`}
          />
          <span className="font-bold text-[11px] truncate">كابينة الرافعة 48V</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[10px] text-orange-400 flex items-center gap-0.5">
            <Gauge className="w-3 h-3" />
            {pressureBar} bar
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'توسيع أذرع التحكم' : 'طيّ لوحة الكابينة'}
            className="p-0.5 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-2.5 space-y-2.5">
          {/* Safety Interlocks Strip */}
          {(keyComp || seatComp || estopComp) && (
            <div className="grid grid-cols-3 gap-1 text-[10px]">
              {keyComp && (
                <button
                  type="button"
                  onClick={() => onSetSelectorPosition(keyComp.id, keyOn ? 0 : 1)}
                  className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded border font-semibold cursor-pointer transition-colors ${
                    keyOn
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{keyOn ? 'مفتاح ON' : 'مفتاح OFF'}</span>
                </button>
              )}
              {seatComp && (
                <button
                  type="button"
                  onClick={() => onInteractiveToggle(seatComp.id)}
                  className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded border font-semibold cursor-pointer transition-colors ${
                    seatOn
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <UserCheck className="w-3 h-3" />
                  <span>{seatOn ? 'سائق جالس' : 'بدون سائق'}</span>
                </button>
              )}
              {estopComp && (
                <button
                  type="button"
                  onClick={() => onInteractiveToggle(estopComp.id)}
                  className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded border font-semibold cursor-pointer transition-colors ${
                    estopTripped
                      ? 'bg-red-600 border-red-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <ShieldAlert className="w-3 h-3" />
                  <span>{estopTripped ? 'طوارئ!' : 'أمان OK'}</span>
                </button>
              )}
            </div>
          )}

          {!ecuReady && (
            <div className="px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-[10px] text-amber-800 dark:text-amber-200 font-medium text-center">
              تأكد من تفعيل المفتاح وجلوس السائق وإغلاق الطوارئ
            </div>
          )}

          {/* 1. Lift Up / Down Lever */}
          {liftCtrl && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  1. سكاكين الرفع (أعلى / أسفل)
                </span>
                <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {liftMm} mm ({Math.round(liftPct)}%)
                </span>
              </div>
              <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-orange-500 transition-all duration-75"
                  style={{ width: `${Math.min(100, Math.max(0, liftPct))}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onPointerDown={() => startLever(liftCtrl, 1)}
                  onPointerUp={() => endLever(liftCtrl, 1)}
                  onPointerLeave={() => endLever(liftCtrl, 1)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    liftPos === 1
                      ? 'bg-orange-600 border-orange-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-orange-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>رفع</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSelectorPosition(liftCtrl.id, 0)}
                  className={`py-1.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                    liftPos === 0
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  تثبيت ■
                </button>
                <button
                  type="button"
                  onPointerDown={() => startLever(liftCtrl, 2)}
                  onPointerUp={() => endLever(liftCtrl, 2)}
                  onPointerLeave={() => endLever(liftCtrl, 2)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    liftPos === 2
                      ? 'bg-sky-600 border-sky-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>تنزيل</span>
                </button>
              </div>
            </div>
          )}

          {/* 2. Side-Shift Left / Right Lever */}
          {shiftCtrl && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  2. حركة الجنب (يسار / يمين)
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {shiftMm >= 0 ? `+${shiftMm}` : shiftMm} mm
                </span>
              </div>
              <div className="relative h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400" />
                <div
                  className="absolute top-0 bottom-0 w-2.5 -ml-1.25 rounded-sm bg-amber-500 transition-all duration-75"
                  style={{ left: `${Math.min(100, Math.max(0, shiftPct))}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onPointerDown={() => startLever(shiftCtrl, 1)}
                  onPointerUp={() => endLever(shiftCtrl, 1)}
                  onPointerLeave={() => endLever(shiftCtrl, 1)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    shiftPos === 1
                      ? 'bg-amber-600 border-amber-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>يمين</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSelectorPosition(shiftCtrl.id, 0)}
                  className={`py-1.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                    shiftPos === 0
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  وسط ■
                </button>
                <button
                  type="button"
                  onPointerDown={() => startLever(shiftCtrl, 2)}
                  onPointerUp={() => endLever(shiftCtrl, 2)}
                  onPointerLeave={() => endLever(shiftCtrl, 2)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    shiftPos === 2
                      ? 'bg-amber-600 border-amber-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-amber-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>يسار</span>
                </button>
              </div>
            </div>
          )}

          {/* 3. Mast Tilt Forward / Backward Lever */}
          {tiltCtrl && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  3. إمالة الصاري (أمام / خلف)
                </span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {tiltDeg >= 0 ? `+${tiltDeg.toFixed(1)}` : tiltDeg.toFixed(1)}°
                </span>
              </div>
              <div className="relative h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-400" />
                <div
                  className="absolute top-0 bottom-0 w-2.5 -ml-1.25 rounded-sm bg-indigo-500 transition-all duration-75"
                  style={{ left: `${Math.min(100, Math.max(0, tiltPct))}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onPointerDown={() => startLever(tiltCtrl, 1)}
                  onPointerUp={() => endLever(tiltCtrl, 1)}
                  onPointerLeave={() => endLever(tiltCtrl, 1)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    tiltPos === 1
                      ? 'bg-indigo-600 border-indigo-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>أمام</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetSelectorPosition(tiltCtrl.id, 0)}
                  className={`py-1.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                    tiltPos === 0
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-800'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  ثبات ■
                </button>
                <button
                  type="button"
                  onPointerDown={() => startLever(tiltCtrl, 2)}
                  onPointerUp={() => endLever(tiltCtrl, 2)}
                  onPointerLeave={() => endLever(tiltCtrl, 2)}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                    tiltPos === 2
                      ? 'bg-indigo-600 border-indigo-700 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-indigo-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>خلف</span>
                </button>
              </div>
            </div>
          )}

          <p className="text-[9.5px] text-slate-500 dark:text-slate-400 text-center pt-0.5">
            اضغط مطولاً أو انقر لتشغيل الذراع · انقر ثبات لإيقاف الحركة
          </p>
        </div>
      )}
    </section>
  );
};
