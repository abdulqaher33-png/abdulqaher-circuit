import React, { useState } from 'react';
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
  RotateCcw,
  Cpu,
  Clock,
  Monitor,
  Play,
  Square,
  Code2,
  Sparkles,
  Sliders,
  Settings,
  User,
  Usb,
  Radio,
  Mail,
  Phone,
  CheckCircle2,
  Network,
  Cpu as CpuIcon,
  Smartphone,
} from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { DISTINCT_WIRE_OPTIONS } from '../data/wireColors';
import { computeHeaterNominalAmps, computeMotorNominalSpecs } from '../engine/simulator';
import {
  INSTALL_METHOD_LABEL_AR,
  STANDARD_WIRE_SECTIONS_MM2,
  WIRE_MATERIAL_CONSTANTS,
  areaToDiameterMm,
  evaluateWireThermalStep,
  inferDefaultWireSpec,
} from '../engine/wirePhysics';
import {
  CableInstallationMethod,
  CircuitComponent,
  CircuitProject,
  CircuitWire,
  ConductorMaterial,
  SimulationState,
} from '../types/circuit';
import { SmartNumberInput } from './SmartNumberInput';
import { PLC_BRAND_INFO, getPlcBrandOutLabels, inferBrandFromType } from '../engine/plcEngine';
import { PlcBrandId } from '../types/plc';

function rtModeLabel(mode?: 'cool' | 'defrost') {
  if (mode === 'defrost') {
    return { txt: 'إذابة الصقيع (Defrost)', cls: 'text-amber-600 dark:text-amber-400' };
  }
  return { txt: 'تبريد (Cooling)', cls: 'text-sky-600 dark:text-sky-400' };
}

export type ConnectionMethod = 'simulation' | 'usb' | 'tcp';

export interface AppSettings {
  userName: string;
  autoSave: boolean;
  promptOnPlcDrop: boolean;
  connectionMethod: ConnectionMethod;
  usbBaudRate: number;
  tcpHost: string;
  tcpPort: number;
  hardwareConnected: boolean;
}

const APP_SETTINGS_STORAGE_KEY = 'abdulqaher_app_settings_v1';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  userName: 'عبدالقاهر',
  autoSave: true,
  promptOnPlcDrop: true,
  connectionMethod: 'simulation',
  usbBaudRate: 9600,
  tcpHost: '192.168.0.1',
  tcpPort: 502,
  hardwareConnected: false,
};

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(APP_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS };
    return { ...DEFAULT_APP_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveAppSettings(next: AppSettings): void {
  try {
    localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('abdulqaher:settings-changed', { detail: next }));
  } catch {
    // ignore storage quota errors
  }
}

interface PropertiesPanelProps {
  projectName: string;
  authorName: string;
  onProjectMetaChange: (name: string, author: string) => void;
  selectedComponent: CircuitComponent | null;
  selectedWire: CircuitWire | null;
  onUpdateComponent: (id: string, patch: Partial<CircuitComponent>) => void;
  onUpdateWire?: (id: string, patch: Partial<CircuitWire>) => void;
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
  onOpenPlcIde?: (compId: string) => void;
  onToggleHmiBit?: (bit: string) => void;
  onSetPlcAnalog?: (plcId: string, val: number) => void;
  onOpenHardwareModal?: () => void;
  onOpenGooglePlayModal?: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  projectName,
  authorName,
  onProjectMetaChange,
  selectedComponent,
  selectedWire,
  onUpdateComponent,
  onUpdateWire,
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
  onOpenPlcIde,
  onToggleHmiBit,
  onSetPlcAnalog,
  onOpenHardwareModal,
  onOpenGooglePlayModal,
}) => {
  const runtime = selectedComponent ? simState.components[selectedComponent.id] : undefined;
  const def = selectedComponent ? COMPONENT_CATALOG[selectedComponent.type] : undefined;
  const [activePanelTab, setActivePanelTab] = useState<'properties' | 'settings'>('properties');
  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());
  const [savedNotice, setSavedNotice] = useState(false);

  const updateAppSettings = (patch: Partial<AppSettings>) => {
    setAppSettings((prev) => {
      const next = { ...prev, ...patch };
      saveAppSettings(next);
      return next;
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  // Live simulation summary
  const activeMotors = components.filter(
    (c) =>
      (c.type === 'motor_3ph' ||
        c.type === 'motor_3ph_sd' ||
        c.type === 'motor_1ph' ||
        c.type === 'servo_motor' ||
        c.type === 'stepper_motor' ||
        c.type === 'vfd_inverter' ||
        c.type === 'servo_drive' ||
        c.type === 'compressor_1ph' ||
        c.type === 'compressor_3ph' ||
        c.type === 'compressor_inverter' ||
        c.type === 'condenser_fan' ||
        c.type === 'evaporator_fan' ||
        c.type === 'ac_split_unit' ||
        c.type === 'fridge_unit' ||
        c.type === 'mechanical_gearbox') &&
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
  const overheatedWires = wires.filter((w) => {
    const st = simState.wiresRuntime?.[w.id]?.status;
    return st === 'overload' || st === 'critical';
  });

  return (
    <aside className="no-print w-full shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full overflow-y-auto">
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

      {/* Tab Switcher: Properties | Settings */}
      <div className="grid grid-cols-2 p-1.5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0 text-xs font-semibold gap-1">
        <button
          type="button"
          onClick={() => setActivePanelTab('properties')}
          className={`py-1.5 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activePanelTab === 'properties'
              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>الخصائص</span>
        </button>
        <button
          type="button"
          onClick={() => setActivePanelTab('settings')}
          className={`py-1.5 rounded-md transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activePanelTab === 'settings'
              ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span>الإعدادات</span>
        </button>
      </div>

      {activePanelTab === 'settings' ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-2.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-sky-600" />
                <span>إعدادات النظام والاتصال</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                تُحفظ التغييرات تلقائياً في الذاكرة المحلية.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                <CheckCircle2 className="w-3 h-3" />
                تم الحفظ
              </span>
            )}
          </div>

          {/* 1. User Settings */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
              <User className="w-4 h-4 text-sky-600" />
              <span>إعدادات المستخدم</span>
            </div>
            <div className="space-y-2">
              <div>
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  اسم المهندس / المستخدم:
                </label>
                <input
                  type="text"
                  value={appSettings.userName}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateAppSettings({ userName: val });
                    onProjectMetaChange(projectName, val);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs"
                  placeholder="أدخل اسم المستخدم..."
                />
              </div>

              <label className="flex items-center justify-between gap-2 cursor-pointer py-1">
                <span className="text-[11px] text-slate-700 dark:text-slate-300">
                  تفعيل الحفظ التلقائي للمشاريع
                </span>
                <input
                  type="checkbox"
                  checked={appSettings.autoSave}
                  onChange={(e) => updateAppSettings({ autoSave: e.target.checked })}
                  className="accent-sky-600 w-3.5 h-3.5 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-2 cursor-pointer py-1">
                <span className="text-[11px] text-slate-700 dark:text-slate-300">
                  سؤال الانتقال لمحرر PLC عند إضافته
                </span>
                <input
                  type="checkbox"
                  checked={appSettings.promptOnPlcDrop}
                  onChange={(e) => updateAppSettings({ promptOnPlcDrop: e.target.checked })}
                  className="accent-sky-600 w-3.5 h-3.5 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* 2. Connection Method */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
              <Radio className="w-4 h-4 text-amber-500" />
              <span>طريقة الربط (Connection Method)</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'simulation', label: 'محاكاة', icon: CpuIcon },
                  { id: 'usb', label: 'USB', icon: Usb },
                  { id: 'tcp', label: 'TCP/IP', icon: Network },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = appSettings.connectionMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateAppSettings({
                        connectionMethod: m.id,
                        hardwareConnected: m.id === 'simulation' ? false : appSettings.hardwareConnected,
                      })
                    }
                    className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer transition-all ${
                      active
                        ? 'bg-sky-600 text-white border-sky-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {appSettings.connectionMethod === 'usb' && (
              <div className="pt-1 space-y-1.5">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                  سرعة المنفذ التسلسلي (Baud Rate):
                </label>
                <select
                  value={appSettings.usbBaudRate}
                  onChange={(e) => updateAppSettings({ usbBaudRate: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono text-xs"
                >
                  <option value={9600}>9600 bps (Standard PLC / Arduino)</option>
                  <option value={19200}>19200 bps (Modbus RTU)</option>
                  <option value={38400}>38400 bps</option>
                  <option value={115200}>115200 bps (High Speed)</option>
                </select>
              </div>
            )}

            {appSettings.connectionMethod === 'tcp' && (
              <div className="pt-1 grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                    عنوان IP (PROFINET / Modbus):
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={appSettings.tcpHost}
                    onChange={(e) => updateAppSettings({ tcpHost: e.target.value })}
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                    المنفذ (Port):
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    value={appSettings.tcpPort}
                    onChange={(e) => updateAppSettings({ tcpPort: Number(e.target.value) || 502 })}
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
                  />
                </div>
              </div>
            )}

            {appSettings.connectionMethod === 'simulation' && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                يعمل النظام عبر محرك المحاكاة الافتراضي PLC-SIM لاختبار المخططات دون الحاجة لجهاز فعلي.
              </p>
            )}
          </div>

          {/* 3. Device Connection */}
          <div className="p-3 rounded-xl border border-sky-500/30 bg-sky-950/10 dark:bg-sky-950/20 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
                <Usb className="w-4 h-4 text-emerald-600" />
                <span>ربط الأجهزة (PLC & Arduino)</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  appSettings.hardwareConnected
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                    : simState.running
                    ? 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-500/40'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {appSettings.hardwareConnected
                  ? 'ONLINE'
                  : simState.running
                  ? 'SIMULATION'
                  : 'OFFLINE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  if (appSettings.connectionMethod === 'tcp') {
                    updateAppSettings({ hardwareConnected: !appSettings.hardwareConnected });
                    return;
                  }
                  if (onOpenHardwareModal) {
                    onOpenHardwareModal();
                  } else {
                    void (async () => {
                      if (!('serial' in navigator)) {
                        alert('المتصفح لا يدعم Web Serial API.');
                        return;
                      }
                      try {
                        const port = await (navigator as unknown as { serial: { requestPort: () => Promise<any> } }).serial.requestPort();
                        await port.open({ baudRate: appSettings.usbBaudRate });
                        updateAppSettings({ hardwareConnected: true });
                        alert('تم الاتصال بنجاح بالمنفذ التسلسلي USB.');
                        port.close();
                      } catch {
                        alert('تعذر الاتصال بالمنفذ.');
                      }
                    })();
                  }
                }}
                className="py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs text-center cursor-pointer flex items-center justify-center gap-1"
              >
                <Usb className="w-3.5 h-3.5" />
                <span>
                  {appSettings.connectionMethod === 'tcp'
                    ? appSettings.hardwareConnected
                      ? 'قطع TCP'
                      : 'ربط TCP'
                    : 'اتصال USB'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const plcComp = components.find((c) => c.props?.plcProgram);
                  if (!plcComp || !plcComp.props?.plcProgram) {
                    alert('لا توجد وحدة PLC معتمدة في المخطط.');
                    return;
                  }
                  const stCode = plcComp.props.plcProgram.stCode || '';
                  const blob = new Blob([stCode], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${plcComp.tag}_hardware.st`;
                  a.click();
                  URL.revokeObjectURL(url);
                  alert('تم تصدير كود الـ PLC للتحميل على الجهاز الحقيقي.');
                }}
                className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs text-center cursor-pointer flex items-center justify-center gap-1"
              >
                <span>تحميل الكود</span>
              </button>
            </div>

            {onOpenHardwareModal && (
              <button
                type="button"
                onClick={onOpenHardwareModal}
                className="w-full py-1.5 px-3 rounded-lg border border-sky-500/40 hover:bg-sky-500/10 text-sky-600 dark:text-sky-400 font-semibold text-[11px] text-center cursor-pointer transition-colors"
              >
                فتح تيرمينال الربط المتقدم (USB / Terminal)
              </button>
            )}
          </div>

          {/* 4. Owner Info */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2">
            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
              <User className="w-4 h-4 text-teal-600" />
              <span>بيانات المالك</span>
            </div>
            <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">مالك التطبيق:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">عبدالقاهر أحمد علي محمد</span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <Mail className="w-3 h-3" /> البريد:
                </span>
                <a href="mailto:abdulqaher33@gmail.com" className="font-mono text-sky-600 dark:text-sky-400 hover:underline">
                  abdulqaher33@gmail.com
                </a>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-slate-400 flex items-center gap-1">
                  <Phone className="w-3 h-3" /> الهاتف:
                </span>
                <span className="font-mono tabular-nums" dir="ltr">967734971701</span>
              </div>
            </div>
          </div>

          {/* 5. Google Play Publishing */}
          <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-950/10 dark:bg-emerald-950/20 space-y-2">
            <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs">
              <Smartphone className="w-4 h-4 text-emerald-500" />
              <span>النشر على جوجل بلاي (Google Play)</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              التطبيق جاهز كـ PWA مع جميع متطلبات المتجر. انقر أدناه لعرض خطوات التغليف والنشر كحزمة Android الرسمية.
            </p>
            {onOpenGooglePlayModal && (
              <button
                type="button"
                onClick={onOpenGooglePlayModal}
                className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs text-center cursor-pointer flex items-center justify-center gap-1.5 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>دليل ونشر Google Play</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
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

          {overheatedWires.length > 0 && (
            <div className="p-2 rounded bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-800 text-[11px] text-orange-900 dark:text-orange-200 space-y-1">
              <div className="font-semibold flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                <span>سخونة زائدة في {overheatedWires.length} سلك/كابل!</span>
              </div>
              <p className="text-[10px] opacity-90 leading-relaxed">
                اضغط على أي سلك متوهج في المخطط لعرض درجة حرارته وتطبيق مساحة المقطع المناسبة.
              </p>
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
                selectedComponent.type === 'servo_motor' ||
                selectedComponent.type === 'stepper_motor' ||
                selectedComponent.type === 'vfd_inverter' ||
                selectedComponent.type === 'servo_drive' ||
                selectedComponent.type === 'compressor_1ph' ||
                selectedComponent.type === 'compressor_3ph' ||
                selectedComponent.type === 'compressor_inverter' ||
                selectedComponent.type === 'condenser_fan' ||
                selectedComponent.type === 'evaporator_fan' ||
                selectedComponent.type === 'ac_split_unit' ||
                selectedComponent.type === 'fridge_unit' ||
                selectedComponent.type === 'mechanical_gearbox') && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">
                      {selectedComponent.type === 'mechanical_gearbox' ? 'سرعة عمود الدخل' : 'سرعة الدوران'}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      {runtime.rpm ?? 0} RPM
                      {runtime.direction && runtime.direction !== 'none'
                        ? runtime.direction === 'ccw'
                          ? ' ↺'
                          : ' ↻'
                        : ''}
                    </span>
                  </div>
                  {selectedComponent.type === 'mechanical_gearbox' && (() => {
                    const ratio = Math.max(1, selectedComponent.props.gearRatio ?? 7.5);
                    const outRpm = Math.round((runtime.rpm ?? 0) / ratio);
                    return (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300">
                          عمود الخرج ({ratio}:1)
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                          {outRpm} RPM
                        </span>
                      </div>
                    );
                  })()}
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
                  {(runtime.outputFreqHz ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">تردد الخرج الحالي</span>
                      <span className="font-mono tabular-nums font-bold text-sky-700 dark:text-sky-300">
                        {runtime.outputFreqHz} Hz
                      </span>
                    </div>
                  )}
                  {(runtime.dcBusVolts ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">ناقل الجهد المستمر (DC Bus)</span>
                      <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                        {runtime.dcBusVolts} V DC
                      </span>
                    </div>
                  )}
                  {(runtime.torqueNm ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">العزم الفعلي</span>
                      <span className="font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                        {runtime.torqueNm} N·m
                      </span>
                    </div>
                  )}
                  {(selectedComponent.type === 'servo_motor' || selectedComponent.type === 'stepper_motor') && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">زاوية الموضع / الخطوات</span>
                      <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {runtime.positionDeg ?? 0}°
                        {selectedComponent.type === 'stepper_motor' ? ` (${runtime.stepCount ?? 0} st)` : ''}
                      </span>
                    </div>
                  )}
                </>
              )}

              {selectedComponent.type === 'inductor_coil' && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">الممانعة الحثية (XL @ 50Hz)</span>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                    {runtime.reactanceOhm ?? 3.14} Ω
                  </span>
                </div>
              )}

              {selectedComponent.type === 'stepper_driver' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">تردد النبضات (PUL)</span>
                    <span className="font-mono tabular-nums font-semibold text-sky-700 dark:text-sky-300">
                      {runtime.outputFreqHz ?? 0} Hz
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">تيار الخرج</span>
                    <span className="font-mono tabular-nums font-semibold">
                      {runtime.currentAmps} A
                    </span>
                  </div>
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

              {(selectedComponent.type === 'air_compressor' ||
                selectedComponent.type === 'air_tank' ||
                selectedComponent.type === 'frl_unit' ||
                selectedComponent.type === 'pressure_gauge' ||
                selectedComponent.type === 'pressure_switch' ||
                selectedComponent.type === 'hydraulic_pump' ||
                selectedComponent.type === 'hydraulic_tank' ||
                selectedComponent.type === 'hydraulic_accumulator' ||
                selectedComponent.type === 'hydraulic_return_filter' ||
                selectedComponent.type === 'pressure_relief_valve' ||
                selectedComponent.type === 'flow_control_valve' ||
                selectedComponent.type === 'check_valve' ||
                selectedComponent.type === 'valve_3_2_sol' ||
                selectedComponent.type === 'valve_5_2_sol' ||
                selectedComponent.type === 'valve_5_2_dbl' ||
                selectedComponent.type === 'valve_manual' ||
                selectedComponent.type === 'valve_4_3_hyd' ||
                selectedComponent.type === 'cylinder_single' ||
                selectedComponent.type === 'cylinder_double' ||
                selectedComponent.type === 'hydraulic_tilt_cyl' ||
                selectedComponent.type === 'hydraulic_sideshift_cyl' ||
                selectedComponent.type === 'forklift_mast_forks' ||
                selectedComponent.type === 'hydraulic_motor') && (
                <div className="space-y-1.5 pt-1 border-t border-sky-200/60 dark:border-sky-800/40">
                  {runtime.pressureBar !== undefined && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">
                        {selectedComponent.type === 'cylinder_double' ? 'ضغط غرفة التمدد (A)' : 'الضغط الفعلي'}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-cyan-700 dark:text-cyan-300">
                        {runtime.pressureBar.toFixed(1)} bar
                      </span>
                    </div>
                  )}
                  {selectedComponent.type === 'cylinder_double' && runtime.pressureBarB !== undefined && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">ضغط غرفة الرجوع (B)</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                        {runtime.pressureBarB.toFixed(1)} bar
                      </span>
                    </div>
                  )}
                  {(selectedComponent.type === 'cylinder_single' ||
                    selectedComponent.type === 'cylinder_double' ||
                    selectedComponent.type === 'hydraulic_tilt_cyl' ||
                    selectedComponent.type === 'hydraulic_sideshift_cyl') && (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">شوط الأسطوانة</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {Math.round(runtime.strokePct ?? 0)}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              runtime.fluidMedium === 'oil' ? 'bg-orange-500' : 'bg-cyan-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, runtime.strokePct ?? 0))}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300">قوة الدفع الفعالة</span>
                        <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          {(runtime.forceKn ?? 0).toFixed(2)} kN
                        </span>
                      </div>
                    </>
                  )}
                  {selectedComponent.type === 'forklift_mast_forks' && (() => {
                    const liftPct = runtime.strokePct ?? 0;
                    const shiftPct = runtime.sideShiftPct ?? 50;
                    const tiltPct = runtime.tiltPct ?? 50;
                    const liftMm = Math.round((liftPct / 100) * 4500);
                    const shiftMm = Math.round(((shiftPct - 50) / 50) * 100);
                    const tiltDeg = tiltPct >= 50 ? ((tiltPct - 50) / 50) * 6 : ((tiltPct - 50) / 50) * 10;
                    return (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">ارتفاع السكاكين (Lift)</span>
                          <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                            {liftMm} mm ({Math.round(liftPct)}%)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">إزاحة الجنب (Side-Shift)</span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                            {shiftMm >= 0 ? `+${shiftMm}` : shiftMm} mm
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-600 dark:text-slate-300">إمالة الصاري (Tilt)</span>
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {tiltDeg >= 0 ? `+${tiltDeg.toFixed(1)}` : tiltDeg.toFixed(1)}°
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                  {(selectedComponent.type === 'valve_3_2_sol' ||
                    selectedComponent.type === 'valve_5_2_sol' ||
                    selectedComponent.type === 'valve_5_2_dbl' ||
                    selectedComponent.type === 'valve_manual' ||
                    selectedComponent.type === 'valve_4_3_hyd') && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">وضع الزلاقة (Spool)</span>
                      <span className="font-mono font-semibold text-sky-700 dark:text-sky-300">
                        {selectedComponent.type === 'valve_4_3_hyd'
                          ? runtime.valveSpoolPos === 'a'
                            ? 'تمدد (P→A)'
                            : runtime.valveSpoolPos === 'b'
                            ? 'رجوع (P→B)'
                            : 'مركز مغلق'
                          : runtime.valveSpoolPos === 'a'
                          ? 'مفعل (P→A)'
                          : 'وضع الراحة'}
                      </span>
                    </div>
                  )}
                  {(selectedComponent.type === 'hydraulic_motor' ||
                    selectedComponent.type === 'air_compressor' ||
                    selectedComponent.type === 'hydraulic_pump') && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">السرعة / الدوران</span>
                      <span className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {Math.round(runtime.rpm ?? 0)} RPM
                      </span>
                    </div>
                  )}
                  {(runtime.flowLpm ?? 0) > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">معدل التدفق</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {(runtime.flowLpm ?? 0).toFixed(1)} L/min
                      </span>
                    </div>
                  )}
                  {selectedComponent.type === 'hydraulic_tank' && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 dark:text-slate-300">حرارة الزيت</span>
                      <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                        {runtime.temperature.toFixed(1)} °C
                      </span>
                    </div>
                  )}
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
              selectedComponent.type === 'four_way_valve' ||
              selectedComponent.type === 'valve_3_2_sol' ||
              selectedComponent.type === 'valve_5_2_sol' ||
              selectedComponent.type === 'valve_5_2_dbl' ||
              selectedComponent.type === 'valve_4_3_hyd') && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  جهد تشغيل الملف (Coil Voltage)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['220V AC', '380V AC', '48V DC', '24V DC', '12V DC'] as const).map((vOpt) => {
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

            {/* Contactor Rated Current (AC-3) */}
            {(selectedComponent.type === 'contactor_poles' ||
              selectedComponent.type === 'contactor_coil') && (() => {
                const currentAc3 = selectedComponent.props.ratedAmps ?? 25;
                const presets = [9, 12, 18, 25, 32, 40, 65, 95, 150, 225, 330, 400, 500, 630, 800];
                return (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        قدرة الكونتاكتور (A):
                      </label>
                      <SmartNumberInput
                        min={6}
                        max={1200}
                        step={1}
                        fallback={25}
                        disabled={simState.running}
                        value={currentAc3}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, ratedAmps: val },
                          })
                        }
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {presets.map((amp) => (
                        <button
                          key={amp}
                          type="button"
                          disabled={simState.running}
                          onClick={() =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, ratedAmps: amp },
                            })
                          }
                          className={`py-1 text-[10px] font-mono rounded border transition-colors disabled:opacity-60 ${
                            currentAc3 === amp
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {amp}A
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

            {/* Breaker / Fuse Current Rating */}
            {(selectedComponent.type === 'mcb_3p' ||
              selectedComponent.type === 'mcb_1p' ||
              selectedComponent.type === 'fuse') && (() => {
                const defaultIn =
                  selectedComponent.type === 'mcb_3p' ? 25 : selectedComponent.type === 'mcb_1p' ? 10 : 6;
                const currentIn = selectedComponent.props.tripCurrent ?? defaultIn;
                const presets =
                  selectedComponent.type === 'mcb_3p'
                    ? [16, 25, 40, 63, 100, 125, 160, 250, 400, 500, 630, 800]
                    : [6, 10, 16, 20, 25, 32, 40, 63, 80, 100, 125, 250];
                return (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        تيار القاطع (In A):
                      </label>
                      <SmartNumberInput
                        min={1}
                        max={2000}
                        step={1}
                        fallback={defaultIn}
                        disabled={simState.running}
                        value={currentIn}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, tripCurrent: val },
                          })
                        }
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {presets.map((amp) => (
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
                      ))}
                    </div>
                  </div>
                );
              })()}

            {/* Specific Component Parameters */}
            {(selectedComponent.type === 'timer_on' ||
              selectedComponent.type === 'timer_off') && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    زمن التأخير (ثانية):
                  </label>
                  <SmartNumberInput
                    min={0.5}
                    max={60}
                    step={0.5}
                    fallback={4}
                    value={selectedComponent.props.delaySeconds ?? 4}
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, delaySeconds: val },
                      })
                    }
                    className="w-28 h-6"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={60}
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
                <SmartNumberInput
                  min={1}
                  max={9999}
                  step={1}
                  fallback={5}
                  value={selectedComponent.props.presetCount ?? 5}
                  onChange={(val) =>
                    onUpdateComponent(selectedComponent.id, {
                      props: { ...selectedComponent.props, presetCount: val },
                    })
                  }
                  className="w-full h-8"
                  inputClassName="text-xs px-2"
                />
              </div>
            )}

            {selectedComponent.type === 'overload_power' && (() => {
              const olTrip = selectedComponent.props.tripCurrent ?? 10;
              const olPresets = [4, 10, 16, 25, 40, 63, 100, 160, 250, 400, 630, 800];
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      تيار الفصل (A):
                    </label>
                    <SmartNumberInput
                      min={1}
                      max={1000}
                      step={0.5}
                      fallback={10}
                      value={olTrip}
                      onChange={(val) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, tripCurrent: val },
                        })
                      }
                      className="w-28 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={800}
                    step={1}
                    value={Math.min(800, olTrip)}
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
                  <div className="grid grid-cols-4 gap-1">
                    {olPresets.map((amp) => (
                      <button
                        key={amp}
                        type="button"
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, tripCurrent: amp },
                          })
                        }
                        className={`py-1 text-[10px] font-mono rounded border transition-colors ${
                          olTrip === amp
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {amp}A
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {(selectedComponent.type === 'motor_3ph' ||
              selectedComponent.type === 'motor_3ph_sd' ||
              selectedComponent.type === 'motor_1ph' ||
              selectedComponent.type === 'compressor_1ph' ||
              selectedComponent.type === 'compressor_3ph' ||
              selectedComponent.type === 'compressor_inverter' ||
              selectedComponent.type === 'condenser_fan' ||
              selectedComponent.type === 'evaporator_fan' ||
              selectedComponent.type === 'ac_split_unit' ||
              selectedComponent.type === 'fridge_unit' ||
              selectedComponent.type === 'mechanical_gearbox') && (() => {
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
                    : selectedComponent.type === 'mechanical_gearbox'
                    ? 5.5
                    : 4;
                const kw = selectedComponent.props.ratedPowerKw ?? defaultKw;
                const nom = computeMotorNominalSpecs(selectedComponent.type, kw);
                const isHeavy3Ph =
                  selectedComponent.type === 'motor_3ph' ||
                  selectedComponent.type === 'motor_3ph_sd' ||
                  selectedComponent.type === 'compressor_3ph' ||
                  selectedComponent.type === 'mechanical_gearbox';
                const isSmall = defaultKw < 1;
                const maxKw = isHeavy3Ph ? 300 : isSmall ? 10 : 30;
                const kwPresets = isHeavy3Ph
                  ? [4, 11, 22, 45, 75, 110, 160, 200, 250, 300]
                  : null;
                return (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          القدرة (kW): <span className="font-mono text-[10px] text-slate-400">({(kw * 1.341).toFixed(1)} HP)</span>
                        </label>
                        <SmartNumberInput
                          min={0.05}
                          max={maxKw}
                          step={isSmall ? 0.05 : 0.5}
                          fallback={defaultKw}
                          disabled={simState.running}
                          value={kw}
                          onChange={(val) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, ratedPowerKw: val },
                            })
                          }
                          className="w-28 h-6"
                          inputClassName="text-[11px] px-1"
                        />
                      </div>
                      <input
                        type="range"
                        min={isSmall ? 0.05 : 0.5}
                        max={maxKw}
                        step={isSmall ? 0.05 : isHeavy3Ph ? 1 : 0.25}
                        value={Math.min(maxKw, kw)}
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
                      {kwPresets && (
                        <div className="grid grid-cols-5 gap-1">
                          {kwPresets.map((pVal) => (
                            <button
                              key={pVal}
                              type="button"
                              disabled={simState.running}
                              onClick={() =>
                                onUpdateComponent(selectedComponent.id, {
                                  props: { ...selectedComponent.props, ratedPowerKw: pVal },
                                })
                              }
                              className={`py-1 text-[10px] font-mono rounded border transition-colors disabled:opacity-60 ${
                                kw === pVal
                                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {pVal}kW
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="mt-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        In ≈ {nom.nominalAmps}A · {nom.voltage}V · {nom.ratedRpm} RPM · cosφ {nom.ratedCosPhi}
                      </div>
                      {(() => {
                        const isSD = selectedComponent.type === 'motor_3ph_sd';
                        const targetC = isSD ? nom.nominalAmps * 0.58 * 1.12 : nom.nominalAmps * 1.15;
                        const recCont = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95, 115, 150, 185, 225, 265, 330, 400, 500, 630, 800, 1000].find((v) => v >= targetC) ?? 1000;
                        const recBrk = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250].find((v) => v >= nom.nominalAmps * (isSD ? 1.35 : 1.6)) ?? 1250;
                        const recOl = (isSD ? nom.nominalAmps * 0.58 : nom.nominalAmps).toFixed(1);
                        const recCab = [
                          { s: '1.5mm²', a: 14 }, { s: '2.5mm²', a: 20 }, { s: '4mm²', a: 26 },
                          { s: '6mm²', a: 34 }, { s: '10mm²', a: 48 }, { s: '16mm²', a: 64 },
                          { s: '25mm²', a: 85 }, { s: '35mm²', a: 105 }, { s: '50mm²', a: 128 },
                          { s: '70mm²', a: 162 }, { s: '95mm²', a: 196 }, { s: '120mm²', a: 228 },
                          { s: '150mm²', a: 262 }, { s: '185mm²', a: 298 }, { s: '240mm²', a: 352 },
                          { s: '300mm²', a: 405 }, { s: '2×185mm²', a: 585 }, { s: '2×240mm²', a: 690 },
                        ].find((c) => c.a >= nom.nominalAmps * 1.15)?.s ?? '2×300mm²';
                        return (
                          <div className="p-2 rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[10px] space-y-0.5 text-amber-900 dark:text-amber-200">
                            <div className="font-semibold">المقاسات الموصى بها لتشغيله بأمان:</div>
                            <div className="font-mono flex flex-wrap gap-x-2.5 gap-y-0.5">
                              <span>قاطع: <strong>{recBrk}A</strong></span>
                              <span>كونتاكتور{isSD ? ' (K1/Δ)' : ''}: <strong>{recCont}A</strong></span>
                              <span>أوفرلود: <strong>{recOl}A</strong></span>
                              <span>سلك Cu: <strong>{recCab}</strong></span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          الحمل الميكانيكي (%):
                        </label>
                        <SmartNumberInput
                          min={30}
                          max={220}
                          step={10}
                          fallback={100}
                          value={Math.round((selectedComponent.props.loadFactor ?? 1) * 100)}
                          onChange={(pct) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: {
                                ...selectedComponent.props,
                                loadFactor: Number((pct / 100).toFixed(2)),
                              },
                            })
                          }
                          className="w-28 h-6"
                          inputClassName="text-[11px] px-1"
                        />
                      </div>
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
                    {selectedComponent.type === 'mechanical_gearbox' && (
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            نسبة التخفيض (Gear Ratio :1):
                          </label>
                          <SmartNumberInput
                            min={1.5}
                            max={40}
                            step={0.5}
                            fallback={7.5}
                            value={selectedComponent.props.gearRatio ?? 7.5}
                            onChange={(val) =>
                              onUpdateComponent(selectedComponent.id, {
                                props: {
                                  ...selectedComponent.props,
                                  gearRatio: val,
                                },
                              })
                            }
                            className="w-24 h-6"
                            inputClassName="text-[11px] px-1"
                          />
                        </div>
                        <input
                          type="range"
                          min={1.5}
                          max={40}
                          step={0.5}
                          value={selectedComponent.props.gearRatio ?? 7.5}
                          onChange={(e) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: {
                                ...selectedComponent.props,
                                gearRatio: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full accent-indigo-600"
                        />
                      </div>
                    )}
                  </>
                );
              })()}

            {(selectedComponent.type === 'heater_1ph' ||
              selectedComponent.type === 'heater_3ph' ||
              selectedComponent.type === 'defrost_heater') && (() => {
                const isDefrost = selectedComponent.type === 'defrost_heater';
                const is3PhHeater = selectedComponent.type === 'heater_3ph';
                const kw = selectedComponent.props.ratedPowerKw ?? (is3PhHeater ? 6 : isDefrost ? 0.45 : 2.5);
                const maxHKw = is3PhHeater ? 300 : isDefrost ? 15 : 50;
                const nomAmps = computeHeaterNominalAmps(selectedComponent.type, kw);
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        قدرة السخان (kW):
                      </label>
                      <SmartNumberInput
                        min={0.1}
                        max={maxHKw}
                        step={isDefrost ? 0.1 : 1}
                        fallback={2}
                        disabled={simState.running}
                        value={kw}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, ratedPowerKw: val },
                          })
                        }
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <input
                      type="range"
                      min={isDefrost ? 0.15 : 1}
                      max={maxHKw}
                      step={isDefrost ? 0.1 : is3PhHeater ? 2 : 0.5}
                      value={Math.min(maxHKw, kw)}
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
                      التيار الاسمي: {nomAmps} A · {is3PhHeater ? '380V 3~' : '220V 1~'}
                    </div>
                  </div>
                );
              })()}

            {(selectedComponent.type === 'run_capacitor' ||
              selectedComponent.type === 'start_capacitor') && (() => {
                const isRun = selectedComponent.type === 'run_capacitor';
                const uf = selectedComponent.props.capacitanceUf ?? (isRun ? 35 : 150);
                const presets = isRun
                  ? [15, 25, 35, 45, 50, 60, 100, 200, 400]
                  : [88, 108, 145, 189, 240, 300, 500, 800, 1000];
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        السعة (µF):
                      </label>
                      <SmartNumberInput
                        min={1}
                        max={5000}
                        step={5}
                        fallback={35}
                        disabled={simState.running}
                        value={uf}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, capacitanceUf: val },
                          })
                        }
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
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

            {selectedComponent.type === 'vfd_inverter' && (() => {
              const kw = selectedComponent.props.ratedPowerKw ?? 4;
              const hz = selectedComponent.props.vfdFreqHz ?? 50;
              const accel = selectedComponent.props.accelSec ?? 3;
              const decel = selectedComponent.props.decelSec ?? 3;
              return (
                <div className="space-y-2.5 p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        تردد الخرج المطلوب (Hz):
                      </label>
                      <SmartNumberInput
                        min={5}
                        max={120}
                        step={1}
                        fallback={50}
                        value={hz}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, vfdFreqHz: val },
                          })
                        }
                        className="w-24 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={120}
                      step={1}
                      value={hz}
                      onChange={(e) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, vfdFreqHz: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-sky-600"
                    />
                    <div className="grid grid-cols-5 gap-1 mt-1">
                      {[15, 25, 35, 50, 60].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, vfdFreqHz: f },
                            })
                          }
                          className={`py-1 text-[10px] font-mono rounded border ${
                            hz === f
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {f}Hz
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">قدرة الإنفرتر (kW)</label>
                      <SmartNumberInput
                        min={0.4}
                        max={315}
                        step={0.5}
                        fallback={4}
                        disabled={simState.running}
                        value={kw}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, ratedPowerKw: val },
                          })
                        }
                        className="w-full h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">التسارع / التباطؤ (s)</label>
                      <div className="flex gap-1">
                        <SmartNumberInput
                          min={0.5}
                          max={30}
                          step={0.5}
                          fallback={3}
                          value={accel}
                          onChange={(val) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, accelSec: val },
                            })
                          }
                          className="w-full h-6"
                          inputClassName="text-[11px] px-1"
                        />
                        <SmartNumberInput
                          min={0.5}
                          max={30}
                          step={0.5}
                          fallback={3}
                          value={decel}
                          onChange={(val) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, decelSec: val },
                            })
                          }
                          className="w-full h-6"
                          inputClassName="text-[11px] px-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {(selectedComponent.type === 'servo_drive' || selectedComponent.type === 'servo_motor') && (() => {
              const kw = selectedComponent.props.ratedPowerKw ?? 1.5;
              const targetRpm = selectedComponent.props.targetRpm ?? 1500;
              return (
                <div className="space-y-2 p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">القدرة المقننة (kW):</label>
                    <SmartNumberInput
                      min={0.1}
                      max={30}
                      step={0.25}
                      fallback={1.5}
                      disabled={simState.running}
                      value={kw}
                      onChange={(val) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, ratedPowerKw: val },
                        })
                      }
                      className="w-24 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
                  {selectedComponent.type === 'servo_drive' && (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          السرعة المطلوبة (RPM):
                        </label>
                        <SmartNumberInput
                          min={50}
                          max={3500}
                          step={50}
                          fallback={1500}
                          value={targetRpm}
                          onChange={(val) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, targetRpm: val },
                            })
                          }
                          className="w-24 h-6"
                          inputClassName="text-[11px] px-1"
                        />
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={3000}
                        step={50}
                        value={Math.min(3000, targetRpm)}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, targetRpm: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {(selectedComponent.type === 'stepper_driver' || selectedComponent.type === 'stepper_motor') && (() => {
              const micro = selectedComponent.props.microsteps ?? 8;
              const pulseHz = selectedComponent.props.pulseFreqHz ?? 1600;
              const amps = selectedComponent.props.ratedAmps ?? 3.5;
              const stepDeg = selectedComponent.props.stepAngleDeg ?? 1.8;
              return (
                <div className="space-y-2 p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                  {selectedComponent.type === 'stepper_driver' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          تجزئة الخطوة (Microstepping):
                        </label>
                        <div className="grid grid-cols-6 gap-1">
                          {[1, 2, 4, 8, 16, 32].map((ms) => (
                            <button
                              key={ms}
                              type="button"
                              onClick={() =>
                                onUpdateComponent(selectedComponent.id, {
                                  props: { ...selectedComponent.props, microsteps: ms },
                                })
                              }
                              className={`py-1 text-[10px] font-mono rounded border ${
                                micro === ms
                                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              1/{ms}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            تردد النبضات (PUL Hz):
                          </label>
                          <SmartNumberInput
                            min={50}
                            max={20000}
                            step={50}
                            fallback={1600}
                            value={pulseHz}
                            onChange={(val) =>
                              onUpdateComponent(selectedComponent.id, {
                                props: { ...selectedComponent.props, pulseFreqHz: val },
                              })
                            }
                            className="w-24 h-6"
                            inputClassName="text-[11px] px-1"
                          />
                        </div>
                        <input
                          type="range"
                          min={100}
                          max={10000}
                          step={100}
                          value={Math.min(10000, pulseHz)}
                          onChange={(e) =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, pulseFreqHz: Number(e.target.value) },
                            })
                          }
                          className="w-full accent-emerald-600"
                        />
                      </div>
                    </>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-1">التيار (A/Phase)</label>
                      <SmartNumberInput
                        min={0.5}
                        max={12}
                        step={0.5}
                        fallback={3.5}
                        value={amps}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, ratedAmps: val },
                          })
                        }
                        className="w-full h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    {selectedComponent.type === 'stepper_motor' && (
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">زاوية الخطوة (°)</label>
                        <div className="grid grid-cols-2 gap-1">
                          {[1.8, 0.9].map((deg) => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() =>
                                onUpdateComponent(selectedComponent.id, {
                                  props: { ...selectedComponent.props, stepAngleDeg: deg },
                                })
                              }
                              className={`py-1 text-[10px] font-mono rounded border ${
                                stepDeg === deg
                                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {deg}°
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {selectedComponent.type === 'inductor_coil' && (() => {
              const mh = selectedComponent.props.inductanceMh ?? 10;
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">الحث الذاتي (mH):</label>
                    <SmartNumberInput
                      min={0.1}
                      max={1000}
                      step={1}
                      fallback={10}
                      value={mh}
                      onChange={(val) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, inductanceMh: val },
                        })
                      }
                      className="w-24 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[2, 5, 10, 25, 50, 100].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, inductanceMh: v },
                          })
                        }
                        className={`py-1 text-[10px] font-mono rounded border ${
                          mh === v
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {v}mH
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {selectedComponent.type === 'defrost_timer' && (
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      زمن التبريد (s):
                    </label>
                    <SmartNumberInput
                      min={4}
                      max={30}
                      step={1}
                      fallback={10}
                      value={selectedComponent.props.coolSeconds ?? 10}
                      onChange={(val) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, coolSeconds: val },
                        })
                      }
                      className="w-28 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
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
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      زمن إذابة الصقيع (s):
                    </label>
                    <SmartNumberInput
                      min={2}
                      max={15}
                      step={1}
                      fallback={5}
                      value={selectedComponent.props.defrostSeconds ?? 5}
                      onChange={(val) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, defrostSeconds: val },
                        })
                      }
                      className="w-28 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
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
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        حرارة الفصل (°C):
                      </label>
                      <SmartNumberInput
                        min={isBimetal ? 2 : 35}
                        max={isBimetal ? 25 : 200}
                        step={isBimetal ? 1 : 5}
                        fallback={isBimetal ? 10 : 75}
                        value={selectedComponent.props.setpointTemp ?? (isBimetal ? 10 : 75)}
                        onChange={(val) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, setpointTemp: val },
                          })
                        }
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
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

            {/* Fluid / Pneumatic / Hydraulic Parameters */}
            {(selectedComponent.type === 'air_compressor' ||
              selectedComponent.type === 'air_tank' ||
              selectedComponent.type === 'hydraulic_pump' ||
              selectedComponent.type === 'hydraulic_accumulator') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    أقصى ضغط (bar):
                  </label>
                  <SmartNumberInput
                    min={1}
                    max={selectedComponent.type.startsWith('hydraulic') ? 350 : 20}
                    step={selectedComponent.type.startsWith('hydraulic') ? 10 : 0.5}
                    fallback={selectedComponent.type.startsWith('hydraulic') ? 160 : 8}
                    disabled={simState.running}
                    value={
                      selectedComponent.props.maxPressureBar ??
                      (selectedComponent.type.startsWith('hydraulic') ? 160 : 8)
                    }
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, maxPressureBar: val },
                      })
                    }
                    className="w-28 h-6"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
                {selectedComponent.type === 'air_tank' && (
                  <label className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedComponent.props.standaloneSource)}
                      disabled={simState.running}
                      onChange={(e) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: { ...selectedComponent.props, standaloneSource: e.target.checked },
                        })
                      }
                    />
                    تزويد هواء تلقائي (بدون ضاغط متصل)
                  </label>
                )}
              </div>
            )}

            {(selectedComponent.type === 'frl_unit' ||
              selectedComponent.type === 'pressure_switch' ||
              selectedComponent.type === 'pressure_relief_valve') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {selectedComponent.type === 'pressure_relief_valve'
                      ? 'ضغط التنفيس (bar):'
                      : selectedComponent.type === 'pressure_switch'
                      ? 'ضغط الفصل (bar):'
                      : 'ضغط التنظيم (bar):'}
                  </label>
                  <SmartNumberInput
                    min={1}
                    max={selectedComponent.type === 'pressure_relief_valve' ? 350 : 16}
                    step={selectedComponent.type === 'pressure_relief_valve' ? 5 : 0.5}
                    fallback={selectedComponent.type === 'pressure_relief_valve' ? 140 : 6}
                    value={
                      selectedComponent.props.setPressureBar ??
                      (selectedComponent.type === 'pressure_relief_valve'
                        ? 140
                        : selectedComponent.type === 'pressure_switch'
                        ? 7.5
                        : 6)
                    }
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, setPressureBar: val },
                      })
                    }
                    className="w-28 h-6"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
                {selectedComponent.type === 'pressure_switch' && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'nc_high', label: 'يفصل عند الضغط (NC)' },
                        { id: 'no_high', label: 'يوصل عند الضغط (NO)' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={simState.running}
                        onClick={() =>
                          onUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, switchMode: m.id },
                          })
                        }
                        className={`py-1 px-1.5 text-[10px] rounded border ${
                          (selectedComponent.props.switchMode ?? 'nc_high') === m.id
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedComponent.type === 'flow_control_valve' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    فتحة الخانق (%):
                  </label>
                  <SmartNumberInput
                    min={10}
                    max={100}
                    step={5}
                    fallback={60}
                    value={selectedComponent.props.flowPct ?? 60}
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, flowPct: val },
                      })
                    }
                    className="w-28 h-6"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={selectedComponent.props.flowPct ?? 60}
                  onChange={(e) =>
                    onUpdateComponent(selectedComponent.id, {
                      props: { ...selectedComponent.props, flowPct: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-cyan-600"
                />
              </div>
            )}

            {(selectedComponent.type === 'cylinder_single' ||
              selectedComponent.type === 'cylinder_double') && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">قطر المكبس (mm)</label>
                  <SmartNumberInput
                    min={16}
                    max={300}
                    step={5}
                    fallback={50}
                    disabled={simState.running}
                    value={selectedComponent.props.boreMm ?? 50}
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, boreMm: val },
                      })
                    }
                    className="w-full h-7"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-1">طول الشوط (mm)</label>
                  <SmartNumberInput
                    min={25}
                    max={2000}
                    step={25}
                    fallback={200}
                    disabled={simState.running}
                    value={selectedComponent.props.strokeMm ?? 200}
                    onChange={(val) =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, strokeMm: val },
                      })
                    }
                    className="w-full h-7"
                    inputClassName="text-[11px] px-1"
                  />
                </div>
              </div>
            )}

            {/* Cylinder-to-Limit/Proximity Sensor Linking */}
            {(selectedComponent.type === 'limit_switch_no' ||
              selectedComponent.type === 'limit_switch_nc' ||
              selectedComponent.type === 'proximity_sensor') && (() => {
                const cyls = components.filter(
                  (c) => c.type === 'cylinder_single' || c.type === 'cylinder_double'
                );
                if (cyls.length === 0) return null;
                return (
                  <div className="p-2 rounded border border-cyan-200 dark:border-cyan-900/50 bg-cyan-50/50 dark:bg-cyan-950/20 space-y-1.5">
                    <label className="block text-[11px] font-semibold text-cyan-800 dark:text-cyan-300">
                      ربط تلقائي بأسطوانة (شوط نهاية)
                    </label>
                    <select
                      disabled={simState.running}
                      value={selectedComponent.props.linkedCylinderTag ?? ''}
                      onChange={(e) =>
                        onUpdateComponent(selectedComponent.id, {
                          props: {
                            ...selectedComponent.props,
                            linkedCylinderTag: e.target.value || undefined,
                          },
                        })
                      }
                      className="w-full px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="">-- بدون ربط (يدوي) --</option>
                      {cyls.map((cy) => (
                        <option key={cy.id} value={cy.tag}>
                          {cy.tag} ({cy.label})
                        </option>
                      ))}
                    </select>
                    {selectedComponent.props.linkedCylinderTag && (
                      <div className="grid grid-cols-2 gap-1">
                        {(
                          [
                            { id: 'extended', label: 'عند نهاية التمدد (95%)' },
                            { id: 'retracted', label: 'عند نهاية الرجوع (5%)' },
                          ] as const
                        ).map((tOpt) => (
                          <button
                            key={tOpt.id}
                            type="button"
                            disabled={simState.running}
                            onClick={() =>
                              onUpdateComponent(selectedComponent.id, {
                                props: { ...selectedComponent.props, triggerAt: tOpt.id },
                              })
                            }
                            className={`py-1 px-1 text-[10px] rounded border ${
                              (selectedComponent.props.triggerAt ?? 'extended') === tOpt.id
                                ? 'border-cyan-600 bg-cyan-100 dark:bg-cyan-900/50 text-cyan-800 dark:text-cyan-200 font-semibold'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {tOpt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* PLC Controllers & SCADA Programming Workstation */}
            {(selectedComponent.type === 'plc_cpu' ||
              selectedComponent.type === 'plc_s7_1200_ext' ||
              selectedComponent.type === 'plc_logo' ||
              selectedComponent.type === 'plc_schneider' ||
              selectedComponent.type === 'plc_delta' ||
              selectedComponent.type === 'plc_ab' ||
              selectedComponent.type === 'plc_eaton' ||
              selectedComponent.type === 'programming_pc') && (() => {
              const brand = inferBrandFromType(selectedComponent.type, selectedComponent.props.plcBrand);
              const info = PLC_BRAND_INFO[brand];
              const outLabels = getPlcBrandOutLabels(brand, selectedComponent.type);
              const isRun = selectedComponent.props.runMode !== false && selectedComponent.props.runMode !== 'stop';
              const mem = runtime?.plcMemory;
              const activeLang = selectedComponent.props.plcProgram?.activeLanguage ?? 'lad';
              const langLabel =
                activeLang === 'lad'
                  ? 'مخطط سلمي (LAD)'
                  : activeLang === 'fbd'
                  ? 'مخطط كتل (FBD)'
                  : 'نص مهيكل (ST)';

              return (
                <div className="p-2.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/25 space-y-2.5 text-right">
                  <div className="flex items-center justify-between border-b border-sky-200 dark:border-sky-800/60 pb-1.5">
                    <span className="text-[11px] font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      برمجة وتشغيل الـ PLC
                    </span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold text-white shadow-xs"
                      style={{ backgroundColor: info.accentHex }}
                    >
                      {info.modelCode}
                    </span>
                  </div>

                  {/* Primary IDE Launcher Button */}
                  <button
                    type="button"
                    onClick={() => onOpenPlcIde?.(selectedComponent.id)}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md shadow-sky-600/25 transition-all cursor-pointer"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>فتح محرر برمجة PLC (LAD / FBD / ST)</span>
                    <Sparkles className="w-3.5 h-3.5 opacity-80" />
                  </button>

                  {/* Brand & Language Selection */}
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-0.5">
                        نوع وموديل الـ PLC:
                      </label>
                      <select
                        disabled={simState.running}
                        value={brand}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: {
                              ...selectedComponent.props,
                              plcBrand: e.target.value as PlcBrandId,
                            },
                          })
                        }
                        className="w-full px-1.5 py-1 text-[10px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="siemens_s7_1200">Siemens S7-1200</option>
                        <option value="siemens_logo_8">Siemens LOGO! 8</option>
                        <option value="schneider_m221">Schneider M221</option>
                        <option value="delta_dvp_fx">Delta / FX3U</option>
                        <option value="ab_micro850">Allen-Bradley Micro850</option>
                        <option value="eaton_easy">Eaton easyE4</option>
                        <option value="abb_ac500">ABB AC500 PLC</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-0.5">
                        لغة البرمجة النشطة:
                      </label>
                      <div className="px-1.5 py-1 text-[10px] font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 truncate">
                        {langLabel}
                      </div>
                    </div>
                  </div>

                  {/* Run / Stop Mode Switch */}
                  <div className="flex items-center justify-between pt-1 border-t border-sky-200 dark:border-sky-800/40">
                    <span className="text-[11px] text-slate-700 dark:text-slate-300 font-medium">
                      حالة المعالج (CPU Mode):
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateComponent(selectedComponent.id, {
                          props: {
                            ...selectedComponent.props,
                            runMode: isRun ? 'stop' : 'run',
                          },
                        })
                      }
                      className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                        isRun
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                          : 'bg-amber-600 text-white hover:bg-amber-700 shadow-xs'
                      }`}
                    >
                      {isRun ? (
                        <>
                          <Play className="w-3 h-3 fill-current" />
                          RUN (تشغيل)
                        </>
                      ) : (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          STOP (إيقاف)
                        </>
                      )}
                    </button>
                  </div>

                  {/* Live I/O Status Preview */}
                  <div className="space-y-1 pt-1 border-t border-sky-200 dark:border-sky-800/40">
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold flex items-center justify-between">
                      <span>مداخل الـ PLC المباشرة:</span>
                      <span className="font-mono text-[9px] text-slate-500">
                        دورات الفحص: {mem?.scanCount ?? 0}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1 font-mono text-[10px]">
                      {['I0', 'I1', 'I2', 'I3', 'I4', 'I5'].map((ch, idx) => {
                        const lbl = info.inLabels[idx] || ch;
                        const on = Boolean(mem?.inputs[ch]);
                        return (
                          <div
                            key={ch}
                            title={`${lbl}: ${on ? '1 (مضغوط/موصل)' : '0 (مفصول)'}`}
                            className={`py-0.5 text-center rounded border transition-colors ${
                              on
                                ? 'bg-emerald-500 text-white border-emerald-600 font-bold shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {lbl}
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold pt-1">
                      <span>مخارج الـ PLC المباشرة:</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 font-mono text-[10px]">
                      {outLabels.map((lbl, idx) => {
                        const ch = `Q${idx}`;
                        const on = Boolean(mem?.outputs[ch]);
                        return (
                          <div
                            key={lbl}
                            title={`${lbl}: ${on ? '1 (مفعل)' : '0 (مفصول)'}`}
                            className={`py-0.5 text-center rounded border transition-colors ${
                              on
                                ? 'bg-amber-500 text-white border-amber-600 font-bold shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {lbl}
                          </div>
                        );
                      })}
                    </div>

                    {(() => {
                      const prog = selectedComponent.props.plcProgram;
                      const usesAnalog =
                        typeof selectedComponent.props.initialAnalog === 'number' ||
                        Boolean(
                          prog?.rungs.some(
                            (r) =>
                              r.contacts.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI') ||
                              r.orBranch?.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI')
                          )
                        );
                      if (!usesAnalog || !onSetPlcAnalog) return null;
                      const minVal = selectedComponent.props.analogMin ?? 400;
                      const maxVal = selectedComponent.props.analogMax ?? 900;
                      const unit = selectedComponent.props.analogUnit ?? 'g';
                      const currentAi =
                        simState.interactive.plcAnalogInputs?.[selectedComponent.id] ??
                        selectedComponent.props.initialAnalog ??
                        600;
                      const presets =
                        maxVal >= 1400
                          ? [500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400]
                          : [500, 600, 700, 800];
                      return (
                        <div className="mt-2 p-2 rounded border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-amber-900 dark:text-amber-200">
                              {selectedComponent.props.analogLabel ?? 'المدخل التناظري AI0'}
                            </span>
                            <span className="font-mono font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                              {currentAi} {unit}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={minVal}
                            max={maxVal}
                            step={5}
                            value={currentAi}
                            onChange={(e) =>
                              onSetPlcAnalog(selectedComponent.id, Number(e.target.value))
                            }
                            className="w-full accent-amber-600 cursor-pointer"
                          />
                          <div
                            className={`grid gap-1 font-mono text-[9.5px] ${
                              presets.length > 4 ? 'grid-cols-5' : 'grid-cols-4'
                            }`}
                          >
                            {presets.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => onSetPlcAnalog(selectedComponent.id, preset)}
                                className={`py-0.5 rounded border cursor-pointer ${
                                  Math.abs(currentAi - preset) <= 50
                                    ? 'bg-amber-600 text-white border-amber-500 font-bold'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })()}

            {/* HMI Touch Screen */}
            {selectedComponent.type === 'hmi_touch' && (() => {
              const hmiBits = simState.interactive.hmiBits ?? {};
              return (
                <div className="p-2.5 rounded-lg border border-cyan-300 dark:border-cyan-800 bg-cyan-50/60 dark:bg-cyan-950/25 space-y-2 text-right">
                  <div className="flex items-center justify-between border-b border-cyan-200 dark:border-cyan-800/60 pb-1.5">
                    <span className="text-[11px] font-bold text-cyan-900 dark:text-cyan-200 flex items-center gap-1.5">
                      <Monitor className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      شاشة لمس صناعية (HMI Touch Panel)
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-cyan-700 text-white">
                      7 INCH
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-tight">
                    أزرار تفاعلية لمسية ترسل إشارات برمجية (M0, M1, M2) لمعالج الـ PLC مباشرة:
                  </p>

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleHmiBit?.('M0')}
                      className={`py-1.5 px-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                        hmiBits['M0']
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-400'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      M0: تشغيل
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHmiBit?.('M1')}
                      className={`py-1.5 px-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                        hmiBits['M1']
                          ? 'bg-red-600 text-white border-red-700 shadow-sm ring-2 ring-red-400'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      M1: إيقاف
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHmiBit?.('M2')}
                      className={`py-1.5 px-1 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                        hmiBits['M2']
                          ? 'bg-amber-600 text-white border-amber-700 shadow-sm ring-2 ring-amber-400'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      M2: نبضة Jog
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenPlcIde?.(selectedComponent.id)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-cyan-400 dark:border-cyan-700 bg-white dark:bg-slate-900 text-cyan-800 dark:text-cyan-300 font-semibold text-[11px] hover:bg-cyan-50 dark:hover:bg-cyan-900/30 cursor-pointer"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>برمجة PLC والتحكم بالـ HMI</span>
                  </button>
                </div>
              );
            })()}

            {/* Digital LED / OLED Panel Display */}
            {selectedComponent.type === 'digital_display' && (() => {
              const currentUnit = selectedComponent.props.displayUnit ?? 'V';
              const units = [
                { id: 'V', label: 'V (فولت)' },
                { id: 'A', label: 'A (أمبير)' },
                { id: 'bar', label: 'bar (ضغط)' },
                { id: 'RPM', label: 'RPM (سرعة)' },
                { id: '°C', label: '°C (حرارة)' },
                { id: 'CNT', label: 'CNT (عداد)' },
                { id: 'Hz', label: 'Hz (تردد)' },
                { id: 'kW', label: 'kW (قدرة)' },
              ];
              const reading = runtime?.displayValueStr ?? '00.0';

              return (
                <div className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-right">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      شاشة رقمية (Digital Panel Meter)
                    </span>
                  </div>

                  {/* Neon screen preview */}
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between font-mono">
                    <span className="text-[10px] text-slate-400 font-sans">{selectedComponent.tag}</span>
                    <div className="text-right">
                      <span className="text-xl font-bold tracking-widest text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]">
                        {reading}
                      </span>
                      <span className="text-xs text-emerald-300 ml-1.5 font-bold">{currentUnit}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-1">
                      وحدة القياس المعروضة:
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {units.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            onUpdateComponent(selectedComponent.id, {
                              props: {
                                ...selectedComponent.props,
                                displayUnit: u.id as 'V' | 'A' | 'bar' | 'RPM' | '°C' | 'CNT' | 'Hz' | 'kW',
                              },
                            })
                          }
                          className={`py-1 px-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                            currentUnit === u.id
                              ? 'bg-sky-600 text-white border-sky-700'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {u.id}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Time Clock (RTC Programmable Switch) */}
            {selectedComponent.type === 'time_clock' && (() => {
              const startH = selectedComponent.props.clockStartHour ?? 8;
              const stopH = selectedComponent.props.clockStopHour ?? 17;
              const speed = selectedComponent.props.clockSpeedMultiplier ?? 60;
              const clkSec = runtime?.clockTimeSec ?? 8 * 3600;
              const curH = Math.floor((clkSec / 3600) % 24);
              const curM = Math.floor((clkSec % 3600) / 60);
              const curS = Math.floor(clkSec % 60);
              const timeStr = `${String(curH).padStart(2, '0')}:${String(curM).padStart(2, '0')}:${String(curS).padStart(2, '0')}`;
              const isEnergized = Boolean(runtime?.energized);
              const isActive = Boolean(runtime?.active);

              return (
                <div className="p-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/25 space-y-2 text-right">
                  <div className="flex items-center justify-between border-b border-amber-200 dark:border-amber-800/60 pb-1.5">
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      ساعة زمنية مبرمجة (Time Switch RTC)
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : isEnergized
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isActive ? 'تلامس NO مغلق' : 'تلامس NC مغلق'}
                    </span>
                  </div>

                  {/* LCD Display Preview */}
                  <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between font-mono text-emerald-400">
                    <span className="text-[10px] text-slate-400 font-sans">الوقت الفعلي:</span>
                    <span className="text-lg font-bold tracking-widest">{timeStr}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-0.5">
                        ساعة بدء التشغيل (Start):
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={startH}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: {
                              ...selectedComponent.props,
                              clockStartHour: Math.max(0, Math.min(23, Number(e.target.value))),
                            },
                          })
                        }
                        className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-0.5">
                        ساعة إيقاف التشغيل (Stop):
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={stopH}
                        onChange={(e) =>
                          onUpdateComponent(selectedComponent.id, {
                            props: {
                              ...selectedComponent.props,
                              clockStopHour: Math.max(0, Math.min(23, Number(e.target.value))),
                            },
                          })
                        }
                        className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>

                  {/* Speed test acceleration */}
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 text-[10px] mb-1">
                      سرعة تقدم الوقت للمحاكاة والاختبار:
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { val: 1, lbl: '1× حقيقي' },
                        { val: 60, lbl: '60× (1ث=1د)' },
                        { val: 3600, lbl: '3600× (1ث=1س)' },
                      ].map((sp) => (
                        <button
                          key={sp.val}
                          type="button"
                          onClick={() =>
                            onUpdateComponent(selectedComponent.id, {
                              props: { ...selectedComponent.props, clockSpeedMultiplier: sp.val },
                            })
                          }
                          className={`py-1 px-0.5 text-[10px] rounded border font-semibold transition-colors cursor-pointer ${
                            speed === sp.val
                              ? 'bg-amber-600 text-white border-amber-700'
                              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {sp.lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Hour Meter (Analog Panel Totalizer) */}
            {selectedComponent.type === 'hour_meter' && (() => {
              const sec = runtime?.elapsedSeconds ?? 0;
              const hrs = (sec / 3600).toFixed(1);
              const isEnergized = Boolean(runtime?.energized);

              return (
                <div className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2 text-right">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                      ساعة عداد ساعات التشغيل (Hour Meter)
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                        isEnergized ? 'bg-emerald-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isEnergized ? 'يسجل الآن' : 'متوقف'}
                    </span>
                  </div>

                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between font-mono">
                    <span className="text-[10px] text-slate-400 font-sans">إجمالي الساعات:</span>
                    <div className="text-right">
                      <span className="text-xl font-bold tracking-widest text-white">
                        {String(hrs).padStart(7, '0')}
                      </span>
                      <span className="text-xs text-slate-400 ml-1">h</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateComponent(selectedComponent.id, {
                        props: { ...selectedComponent.props, initialHours: 0 },
                      })
                    }
                    className="w-full py-1 px-2 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    إعادة ضبط وتصفير العداد
                  </button>
                </div>
              );
            })()}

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
        (() => {
          const isFluidWire =
            selectedWire.wireType === 'pneumatic' || selectedWire.wireType === 'hydraulic';
          const compById = new Map<string, CircuitComponent>(components.map((c) => [c.id, c]));
          const wireSpec = inferDefaultWireSpec(selectedWire, compById);
          const wireRt = !isFluidWire
            ? (simState.running ? simState.wiresRuntime?.[selectedWire.id] : undefined) ??
              evaluateWireThermalStep({
                wire: selectedWire,
                spec: wireSpec,
                currentAmps: 0,
                dt: 0,
              })
            : null;
          const canEditWireProps = !simState.running && Boolean(onUpdateWire);
          const statusMeta = wireRt
            ? wireRt.status === 'critical'
              ? {
                  label: 'خطر حراري / انصهار عزل',
                  badgeCls: 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border-red-300 dark:border-red-800',
                  barCls: 'bg-red-600',
                }
              : wireRt.status === 'overload'
              ? {
                  label: 'حمل زائد / ساخن',
                  badgeCls: 'bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-800',
                  barCls: 'bg-orange-500',
                }
              : wireRt.status === 'warm'
              ? {
                  label: 'دافئ / قريب من الحد',
                  badgeCls: 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800',
                  barCls: 'bg-amber-500',
                }
              : {
                  label: 'آمن ومستقر',
                  badgeCls: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
                  barCls: 'bg-emerald-500',
                }
            : null;
          const tempBarPct = wireRt
            ? Math.min(
                100,
                Math.max(
                  6,
                  ((wireRt.temperatureC - 10) / Math.max(40, wireRt.insulationMaxTempC + 20 - 10)) * 100
                )
              )
            : 0;
          const needsUpgrade = Boolean(
            wireRt &&
              wireRt.currentAmps > 0.05 &&
              (wireRt.recommendedMm2 > wireRt.crossSectionMm2 ||
                wireRt.loadPct > 100 ||
                wireRt.voltageDropPct > 3.5)
          );
          const presetSections = STANDARD_WIRE_SECTIONS_MM2.filter((s) => s >= 1 && s <= 120);

          return (
            <div className="p-3.5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {isFluidWire ? 'خصائص الخط / الخرطوم' : 'محاكاة وهندسة السلك'}
                </h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {selectedWire.wireType}
                </span>
              </div>

              {wireRt && statusMeta && (
                <>
                  {/* Live Cable Electrical & Thermal Telemetry */}
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                        <span>الحالة الحرارية والكهربائية</span>
                      </span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${statusMeta.badgeCls}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">درجة حرارة السلك</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {wireRt.temperatureC.toFixed(1)} °C{' '}
                          <span className="text-[10px] font-normal text-slate-400">
                            (حد العزل {wireRt.insulationMaxTempC}°C)
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-150 ${statusMeta.barCls}`}
                          style={{ width: `${tempBarPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <div className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">التيار المار / التحمل</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {wireRt.currentAmps} A{' '}
                          <span className="text-[10px] font-normal text-slate-400">
                            / {wireRt.ampacityAmps}A ({wireRt.loadPct}%)
                          </span>
                        </div>
                      </div>
                      <div className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">المقطع والقطر</div>
                        <div className="font-mono font-bold text-sky-700 dark:text-sky-300">
                          {wireRt.crossSectionMm2} mm² · Ø{wireRt.diameterMm} mm
                        </div>
                      </div>
                      <div className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">المقاومة النوعية ρ(T)</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {wireRt.resistivityAtTemp}
                          <span className="text-[9px] font-normal text-slate-400"> Ω·mm²/m</span>
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          ρ20 = {wireRt.resistivity20OhmMm2PerM}
                        </div>
                      </div>
                      <div className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                        <div className="text-[10px] text-slate-400">المقاومة R ({wireRt.lengthMeters}m)</div>
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {wireRt.resistanceOhm} Ω
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          فقد: {wireRt.powerLossWatts} W
                        </div>
                      </div>
                      <div className="col-span-2 p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">هبوط الجهد (Voltage Drop)</span>
                        <span
                          className={`font-mono font-bold ${
                            wireRt.voltageDropPct > 3
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {wireRt.voltageDropVolts} V ({wireRt.voltageDropPct}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Recommended Cross-Section & Diameter Card */}
                  <div
                    className={`p-2.5 rounded-lg border text-xs space-y-2 ${
                      needsUpgrade
                        ? 'border-orange-300 dark:border-orange-800 bg-orange-50/90 dark:bg-orange-950/40 text-orange-900 dark:text-orange-200'
                        : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold flex items-center gap-1 text-[11px]">
                        {needsUpgrade ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        <span>المقاس المناسب للسلك</span>
                      </span>
                      <span className="font-mono font-bold text-xs">
                        {wireRt.recommendedMm2} mm² (Ø{wireRt.recommendedDiameterMm} mm)
                      </span>
                    </div>
                    <p className="text-[10px] leading-relaxed opacity-90">
                      {needsUpgrade
                        ? `المقاس الحالي (${wireRt.crossSectionMm2} mm²) غير كافٍ للتيار أو هبوط الجهد. يُنصح برفع المقطع إلى ${wireRt.recommendedMm2} mm² بقطر ${wireRt.recommendedDiameterMm} mm.`
                        : wireRt.currentAmps > 0.05
                        ? `المقطع الحالي (${wireRt.crossSectionMm2} mm² · قطر Ø${wireRt.diameterMm} mm) يتحمل التيار بأمان مع هبوط جهد ضمن الحدود.`
                        : `القيمة المحسوبة بناءً على بيانات المسار (${wireRt.lengthMeters}m، ${WIRE_MATERIAL_CONSTANTS[wireRt.material].nameAr}). شغّل المحاكاة لحساب التيار الفعلي.`}
                    </p>
                    {needsUpgrade && canEditWireProps && onUpdateWire && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWire(selectedWire.id, {
                            crossSectionMm2: wireRt.recommendedMm2,
                          })
                        }
                        className="w-full py-1.5 px-2.5 rounded bg-orange-600 hover:bg-orange-700 text-white font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        تطبيق المقاس المناسب ({wireRt.recommendedMm2} mm²)
                      </button>
                    )}
                    {simState.running && (
                      <div className="text-[10px] opacity-80">
                        أوقف المحاكاة لتعديل مقطع السلك أو طوله أو نوع المعدن.
                      </div>
                    )}
                  </div>

                  {/* Cable Engineering Parameters */}
                  {canEditWireProps && onUpdateWire && (
                    <div className="space-y-2.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                          <span>مساحة المقطع (mm²) والقطر (Ø):</span>
                          <span className="font-mono text-sky-700 dark:text-sky-300 font-bold">
                            {wireSpec.crossSectionMm2} mm² · Ø{areaToDiameterMm(wireSpec.crossSectionMm2)} mm
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {presetSections.map((sec) => {
                            const active = Math.abs(wireSpec.crossSectionMm2 - sec) < 0.01;
                            return (
                              <button
                                key={sec}
                                type="button"
                                onClick={() =>
                                  onUpdateWire(selectedWire.id, { crossSectionMm2: sec })
                                }
                                className={`py-1 px-1 rounded border text-center transition-colors cursor-pointer ${
                                  active
                                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold'
                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                <div className="text-[10px] font-mono leading-tight">{sec}</div>
                                <div className="text-[8px] font-mono text-slate-400 leading-tight">
                                  Ø{areaToDiameterMm(sec)}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          معدن الموصل والمقاومة النوعية (ρ20):
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['copper', 'aluminum'] as ConductorMaterial[]).map((matKey) => {
                            const info = WIRE_MATERIAL_CONSTANTS[matKey];
                            const active = wireSpec.material === matKey;
                            return (
                              <button
                                key={matKey}
                                type="button"
                                onClick={() =>
                                  onUpdateWire(selectedWire.id, { material: matKey })
                                }
                                className={`py-1.5 px-2 rounded border text-right transition-colors cursor-pointer ${
                                  active
                                    ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="text-[11px] font-bold">{info.nameAr}</div>
                                <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400">
                                  ρ20 = {info.rho20} Ω·mm²/m
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                          <span>طول السلك (m):</span>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {wireSpec.lengthMeters} متر
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={1}
                            max={300}
                            step={1}
                            value={Math.min(300, wireSpec.lengthMeters)}
                            onChange={(e) =>
                              onUpdateWire(selectedWire.id, {
                                lengthMeters: Number(e.target.value),
                              })
                            }
                            className="flex-1 accent-sky-600 cursor-pointer"
                          />
                          <div className="w-20">
                            <SmartNumberInput
                              min={0.5}
                              max={2000}
                              step={1}
                              value={wireSpec.lengthMeters}
                              onChange={(val) =>
                                onUpdateWire(selectedWire.id, { lengthMeters: val })
                              }
                              className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                            حرارة المحيط (°C)
                          </label>
                          <SmartNumberInput
                            min={-10}
                            max={60}
                            step={1}
                            value={wireSpec.ambientTempC}
                            onChange={(val) =>
                              onUpdateWire(selectedWire.id, { ambientTempC: val })
                            }
                            className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                            نوع العزل (حد الحرارة)
                          </label>
                          <select
                            value={wireSpec.insulationMaxTempC}
                            onChange={(e) =>
                              onUpdateWire(selectedWire.id, {
                                insulationMaxTempC: Number(e.target.value),
                              })
                            }
                            className="w-full px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                          >
                            <option value={70}>PVC (70°C)</option>
                            <option value={90}>XLPE (90°C)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          طريقة التمديد (IEC 60364)
                        </label>
                        <select
                          value={wireSpec.installMethod}
                          onChange={(e) =>
                            onUpdateWire(selectedWire.id, {
                              installMethod: e.target.value as CableInstallationMethod,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                        >
                          {(['conduit', 'tray', 'free_air'] as CableInstallationMethod[]).map(
                            (m) => (
                              <option key={m} value={m}>
                                {INSTALL_METHOD_LABEL_AR[m]}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>
                  )}
                </>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                اضغط على أي مقطع من السلك أو زواياه في المخطط واسحبه لإزاحته ومنع تداخل الأسلاك.
              </p>

              {!simState.running && onUpdateWire && (
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    لون السلك:
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DISTINCT_WIRE_OPTIONS.map((opt) => {
                      const isActive =
                        (selectedWire.color ?? '').toLowerCase() === opt.color.toLowerCase();
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateWire(selectedWire.id, {
                              color: opt.color,
                              wireType: opt.wireType,
                            })
                          }
                          title={opt.label}
                          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded border text-[10px] transition-colors cursor-pointer ${
                            isActive
                              ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotClass}`} />
                          <span className="truncate">{opt.label.split(' ')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!simState.running && (
                <div className="space-y-2 pt-1">
                  {selectedWire.waypoints && selectedWire.waypoints.length > 0 && onUpdateWire && (
                    <button
                      type="button"
                      onClick={() => onUpdateWire(selectedWire.id, { waypoints: undefined })}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      إعادة ضبط مسار السلك (تلقائي)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onDeleteSelected}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    حذف السلك
                  </button>
                </div>
              )}
            </div>
          );
        })()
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
        </div>
      )}
    </aside>
  );
};
