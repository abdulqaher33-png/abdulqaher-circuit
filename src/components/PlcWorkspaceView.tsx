import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Code2,
  Columns2,
  Cpu,
  Download,
  FileSpreadsheet,
  Gauge,
  Layers,
  Monitor,
  Play,
  Plus,
  RotateCcw,
  SplitSquareVertical,
  Square,
  Trash2,
  Usb,
  Workflow,
  Zap,
  Glasses,
  Folder,
  FolderOpen,
  FileCode,
  Settings,
  Search,
  Save,
  Upload,
  HardDrive,
  Table,
  Binary,
  Sliders,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Activity,
  Check,
  FileText,
  LayoutGrid,
  SlidersHorizontal,
  User,
  Radio,
  Network,
  FileUp,
  FileDown,
} from 'lucide-react';
import { AppSettings, loadAppSettings, saveAppSettings } from './PropertiesPanel';
import {
  FbdBlock,
  FbdBlockType,
  LadderCoilKind,
  LadderContact,
  LadderContactKind,
  LadderRung,
  PlcBrandId,
  PlcDiagnosticMessage,
  PlcProgram,
  PlcRuntimeMemory,
  PlcTag,
} from '../types/plc';
import {
  CircuitComponent,
  CircuitTemplate,
  CircuitWire,
  ComponentType,
  SimulationState,
  WirePoint,
  WireType,
} from '../types/circuit';
import { CIRCUIT_TEMPLATES } from '../data/templates';
import {
  PLC_BRAND_INFO,
  PLC_PROGRAM_PRESETS,
  clonePlcProgram,
  executePlcScan,
  extractBaseKey,
  getDefaultPlcProgram,
  getPlcBrandOutLabels,
  inferBrandFromType,
  normalizePlcAddress,
  validatePlcNetworks,
  validatePlcStCode,
} from '../engine/plcEngine';
import {
  DEFAULT_PLC_TAGS,
  clonePlcTags,
  exportPlcProjectJson,
  loadPlcEditorStorage,
  parseImportedPlcJson,
  resetPlcEditorStorage,
  savePlcEditorStorage,
} from '../engine/plcProgramStorage';
import { PlcTagsTable, isTagToggleable } from './PlcTagsTable';
import { PlcNetworksEditor, SelectedLadderNode } from './PlcNetworksEditor';
import {
  ComponentVisualStyle,
  EditorTool,
  SchematicCanvas,
} from './SchematicCanvas';

export interface PlcSplitCanvasBridge {
  tool: EditorTool;
  componentStyle: ComponentVisualStyle;
  activeWireType: WireType;
  activeWireColor?: string;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  snapEnabled: boolean;
  onToolChange: (tool: EditorTool) => void;
  onChangeComponentStyle: (style: ComponentVisualStyle) => void;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onMoveComponent: (id: string, x: number, y: number) => void;
  onCommitComponentMove: () => void;
  onRotateComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onDeleteSelected: () => void;
  onDropNewComponent: (type: ComponentType, x: number, y: number) => void;
  onAddWire: (
    fromCompId: string,
    fromTermId: string,
    toCompId: string,
    toTermId: string,
    waypoints: WirePoint[]
  ) => void;
  onUpdateWireWaypoints?: (wireId: string, waypoints: WirePoint[] | undefined) => void;
  onCommitWireEdit?: () => void;
  onSetSelectorPosition?: (compId: string, pos: 0 | 1 | 2) => void;
  onUpdateComponent?: (id: string, patch: Partial<CircuitComponent>) => void;
  onOpenPlcIde?: (compId: string) => void;
}

interface PlcWorkspaceViewProps {
  projectName?: string;
  authorName?: string;
  onProjectMetaChange?: (name: string, author: string) => void;
  components: CircuitComponent[];
  wires: CircuitWire[];
  simState: SimulationState;
  initialCompId?: string | null;
  splitCanvas?: PlcSplitCanvasBridge;
  onStartSim: () => void;
  onStopSim: () => void;
  onResetSim: () => void;
  onUpdatePlcProgram: (compId: string, prog: PlcProgram, brand?: PlcBrandId) => void;
  onUpdateComponentBrand: (compId: string, brand: PlcBrandId) => void;
  onTogglePlcRunMode: (compId: string) => void;
  onToggleHmiBit: (bit: string) => void;
  onToggleForcedInput: (plcId: string, channelKey: string) => void;
  onSetPlcAnalog?: (plcId: string, value: number) => void;
  onInteractivePress: (compId: string, pressed: boolean) => void;
  onInteractiveToggle: (compId: string) => void;
  onSelectTemplate: (tpl: CircuitTemplate) => void;
  onAddPlcComponent: (type: ComponentType) => void;
  onAutoPowerPlc?: (plcId: string) => void;
  onSwitchTo2d: () => void;
  onOpenHardwareModal?: () => void;
  onRegisterBackStep?: (fn: (() => boolean) | null) => void;
}

const FBD_TYPES: FbdBlockType[] = ['AND', 'OR', 'XOR', 'NOT', 'SR', 'TON', 'TOF', 'CTU'];

// 1. TIA Portal Device Configuration View (Siemens S7-1200 CPU 1214C DC/DC/DC)
function TiaDeviceConfigurationView({
  brandInfo,
  isCpuRun,
  isRunning,
  plcMem,
  forcedMap,
  onToggleForcedInput,
  activeComp,
  simState,
}: {
  brandInfo: (typeof PLC_BRAND_INFO)[PlcBrandId];
  isCpuRun: boolean;
  isRunning: boolean;
  plcMem?: {
    inputs: Record<string, boolean>;
    outputs: Record<string, boolean>;
    words: Record<string, number>;
  };
  forcedMap: Record<string, boolean>;
  onToggleForcedInput: (plcId: string, channelKey: string) => void;
  activeComp: CircuitComponent;
  simState: SimulationState;
}) {
  return (
    <div className="p-4 max-w-5xl mx-auto space-y-4">
      {/* Device Overview Banner */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-teal-950 border border-teal-600/40 text-teal-400 font-bold">
              SIEMENS SIMATIC
            </span>
            <h3 className="text-sm font-bold text-white">
              PLC_1: CPU 1214C DC/DC/DC (6ES7 214-1AG40-0XB0)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            وحدة المعالجة المركزية S7-1200 المدمجة مع 14 دخل رقمي (24V DC)، 10 خرج ترانزستور/ريلاي، 2 دخل تماثلي (0..10V)، ومنفذ PROFINET.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">إصدار الفيرموير:</span>
          <span className="font-mono text-xs bg-slate-800 px-2 py-0.5 rounded text-slate-200">V4.5.1</span>
        </div>
      </div>

      {/* Photorealistic Siemens S7-1200 Faceplate */}
      <div className="rounded-2xl border-2 border-slate-700 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 shadow-2xl overflow-hidden p-6 relative">
        {/* Top Siemens Teal Stripe */}
        <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-teal-500 via-teal-400 to-teal-600" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: CPU Info & Status LEDs */}
          <div className="space-y-4 border-l border-slate-700/60 pl-4">
            <div className="space-y-1">
              <div className="text-teal-400 font-mono font-black text-base tracking-widest">SIEMENS</div>
              <div className="text-white font-bold text-sm tracking-wide">SIMATIC S7-1200</div>
              <div className="text-slate-400 font-mono text-xs">CPU 1214C DC/DC/DC</div>
              <div className="text-[10px] font-mono text-slate-500">MLFB: 6ES7 214-1AG40-0XB0</div>
            </div>

            {/* Diagnostic LEDs */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-300">مؤشرات الـ CPU (Status LEDs):</div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 transition-all ${
                      isCpuRun
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                        : 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                    }`}
                  />
                  <span className="text-slate-200">RUN/STOP</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${
                      simState.shortCircuits.length > 0
                        ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'
                        : 'bg-slate-700'
                    }`}
                  />
                  <span className="text-slate-200">ERROR</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-slate-700 shrink-0" />
                  <span className="text-slate-200">MAINT</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-3 h-3 rounded-full shrink-0 ${
                      isRunning
                        ? 'bg-teal-400 shadow-[0_0_8px_#2dd4bf] animate-pulse'
                        : 'bg-slate-700'
                    }`}
                  />
                  <span className="text-slate-200">PROFINET</span>
                </div>
              </div>
            </div>

            {/* PROFINET Port Info */}
            <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] space-y-1 font-mono">
              <div className="text-slate-400 font-semibold">منفذ PROFINET (X1):</div>
              <div className="text-teal-300">IP: 192.168.0.1</div>
              <div className="text-slate-400">Subnet: 255.255.255.0</div>
              <div className="text-slate-500 text-[10px]">MAC: 00:1B:1B:34:5A:01</div>
            </div>
          </div>

          {/* Center Column: Digital Inputs (DI 14x24VDC) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-700 pb-1.5">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Binary className="w-3.5 h-3.5" />
                المداخل الرقمية (DI 14x24VDC)
              </span>
              <span className="text-[10px] font-mono text-slate-400">Byte 0 & 1 (%I0.0..%I1.5)</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              {brandInfo.inLabels.map((lbl, idx) => {
                const ch = `I${idx}`;
                const isHigh = Boolean(plcMem?.inputs[ch]);
                const isForced = Boolean(forcedMap[ch]);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onToggleForcedInput(activeComp.id, ch)}
                    className={`p-2 rounded-lg border text-right transition-all cursor-pointer flex items-center justify-between ${
                      isHigh || isForced
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200 shadow-xs'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white text-[11px]">{lbl}</div>
                      <div className="text-[10px] text-slate-400">Pin {idx + 1}</div>
                    </div>
                    <span
                      className={`w-3 h-3 rounded-full transition-all ${
                        isHigh || isForced
                          ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                          : 'bg-slate-700'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Digital Outputs (DQ 10x24VDC) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-700 pb-1.5">
              <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                <Binary className="w-3.5 h-3.5" />
                المخارج الرقمية (DQ 10xRelay)
              </span>
              <span className="text-[10px] font-mono text-slate-400">Byte 0 & 1 (%Q0.0..%Q1.1)</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              {['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7'].map((lbl, idx) => {
                const ch = `Q${idx}`;
                const isOn = Boolean(plcMem?.outputs[ch]);
                return (
                  <div
                    key={lbl}
                    className={`p-2 rounded-lg border text-right transition-all flex items-center justify-between ${
                      isOn
                        ? 'bg-sky-950/60 border-sky-500 text-sky-200 shadow-xs'
                        : 'bg-slate-900 border-slate-800 text-slate-500'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white text-[11px]">{lbl}</div>
                      <div className="text-[10px] text-slate-400">Relay {idx + 1}</div>
                    </div>
                    <span
                      className={`w-3 h-3 rounded-full transition-all ${
                        isOn
                          ? 'bg-sky-400 shadow-[0_0_8px_#38bdf8]'
                          : 'bg-slate-700'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {/* Analog Inputs AI0, AI1 */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                المداخل التماثلية (AI 2x0..10V)
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300">AI0 (%IW64):</span>
                  <span className="text-amber-300 font-bold tabular-nums">
                    {plcMem?.words?.AI0 ?? 0}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-300">AI1 (%IW66):</span>
                  <span className="text-slate-500 tabular-nums">0 V</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// (TiaTagTableView replaced by dedicated modular PlcTagsTable component)

// 3. TIA Portal Watch & Force Table View
function TiaWatchTableView({
  brandInfo,
  outLabels,
  plcMem,
  forcedMap,
  onToggleForcedInput,
  activeComp,
  isRunning,
}: {
  brandInfo: (typeof PLC_BRAND_INFO)[PlcBrandId];
  outLabels: string[];
  plcMem?: {
    inputs: Record<string, boolean>;
    outputs: Record<string, boolean>;
    markers: Record<string, boolean>;
    timers: Record<string, { q: boolean; et: number }>;
    counters: Record<string, { q: boolean; cv: number }>;
    words: Record<string, number>;
  };
  forcedMap: Record<string, boolean>;
  onToggleForcedInput: (plcId: string, channelKey: string) => void;
  activeComp: CircuitComponent;
  isRunning: boolean;
}) {
  return (
    <div className="p-4 max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Watch and force table_1 [PLC_1]</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            مراقبة الإشارات الحية وإجبار القنوات (Force Values) لاختبار الاستجابة وفحص الأعطال.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Force Inputs Table */}
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-xs text-emerald-400">مراقبة وإجبار المداخل (%I):</span>
            <span className="text-[10px] text-slate-400 font-mono">14 Channels</span>
          </div>
          <div className="space-y-1.5">
            {brandInfo.inLabels.map((lbl, idx) => {
              const ch = `I${idx}`;
              const isHigh = Boolean(plcMem?.inputs[ch]);
              const isForced = Boolean(forcedMap[ch]);
              return (
                <div
                  key={lbl}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{lbl}</span>
                    <span className="text-[10px] text-slate-500">Pin {idx + 1}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isHigh
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {isHigh ? 'TRUE' : 'FALSE'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleForcedInput(activeComp.id, ch)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                        isForced
                          ? 'bg-amber-500 text-black shadow-xs'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      {isForced ? 'إلغاء الإجبار' : 'إجبار (Force)'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Outputs & Timers Monitor Table */}
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-xs text-sky-400">مراقبة المخارج والتايمرات (%Q / %M / T / C):</span>
            <span className="text-[10px] text-slate-400 font-mono">Live Registers</span>
          </div>
          <div className="space-y-1.5">
            {outLabels.map((lbl, idx) => {
              const ch = `Q${idx}`;
              const isOn = isRunning && Boolean(plcMem?.outputs[ch]);
              return (
                <div
                  key={lbl}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono"
                >
                  <span className="font-bold text-white">{lbl}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isOn
                        ? 'bg-sky-950 text-sky-300 border border-sky-500'
                        : 'bg-slate-800 text-slate-500 border border-slate-700'
                    }`}
                  >
                    {isOn ? 'ON (TRUE)' : 'OFF (FALSE)'}
                  </span>
                </div>
              );
            })}
            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono flex items-center justify-between">
              <span className="font-bold text-purple-300">T0.ET (Timer 0 Elapsed):</span>
              <span className="text-white font-bold tabular-nums">
                {(plcMem?.timers.T0?.et ?? 0).toFixed(1)} s
              </span>
            </div>
            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono flex items-center justify-between">
              <span className="font-bold text-amber-300">C0.CV (Counter 0 Value):</span>
              <span className="text-white font-bold tabular-nums">
                {plcMem?.counters.C0?.cv ?? 0}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono flex items-center justify-between">
              <span className="font-bold text-teal-300">AI0 (Analog AI0 Value):</span>
              <span className="text-white font-bold tabular-nums">
                {plcMem?.words?.AI0 ?? 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// 4. TIA Portal Inspector Window (Bottom Pane)
function TiaInspectorWindow({
  activeTab,
  setActiveTab,
  compileLogs,
  diagnostics,
  brandInfo,
  isCpuRun,
  plcMem,
  isOpen,
  setIsOpen,
}: {
  activeTab: 'properties' | 'info' | 'diagnostics' | 'watch';
  setActiveTab: (t: 'properties' | 'info' | 'diagnostics' | 'watch') => void;
  compileLogs: string[];
  diagnostics: PlcDiagnosticMessage[];
  brandInfo: (typeof PLC_BRAND_INFO)[PlcBrandId];
  isCpuRun: boolean;
  plcMem?: { scanCount?: number; words?: Record<string, number> };
  isOpen: boolean;
  setIsOpen: (o: boolean) => void;
}) {
  if (!isOpen) {
    return (
      <div className="h-8 bg-slate-900 border-t border-slate-800 flex items-center justify-between px-3 shrink-0 text-xs font-semibold text-slate-300">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 hover:text-white cursor-pointer"
        >
          <ChevronDown className="w-4 h-4 rotate-180" />
          <span>فتح نافذة الخصائص والتشخيص (Inspector window)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-48 bg-slate-900/95 border-t border-slate-800 flex flex-col shrink-0 text-xs">
      {/* Inspector Tabs Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-3 bg-slate-950/70 shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('properties')}
            className={`px-3 py-1.5 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'properties'
                ? 'border-sky-500 text-sky-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            الخصائص (Properties)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`px-3 py-1.5 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'info'
                ? 'border-sky-500 text-sky-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            الترجمة والرسائل (Info / Compile)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diagnostics')}
            className={`px-3 py-1.5 border-b-2 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'diagnostics'
                ? 'border-sky-500 text-sky-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            التشخيص وحالة الـ CPU (Diagnostics)
          </button>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
          title="تصغير نافذة Inspector"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {/* Inspector Content */}
      <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px]">
        {activeTab === 'properties' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-slate-300">
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500 text-[10px]">الطراز (Device):</div>
              <div className="font-bold text-white">{brandInfo.nameAr}</div>
              <div className="text-[10px] text-teal-400">{brandInfo.modelCode}</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500 text-[10px]">زمن دورة المسح (Scan Cycle):</div>
              <div className="font-bold text-emerald-400">2.4 ms (Min: 1.8ms, Max: 3.6ms)</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500 text-[10px]">استهلاك الذاكرة (Memory Load):</div>
              <div className="font-bold text-sky-400">18.4 KB / 100 KB (Work memory)</div>
            </div>
            <div className="p-2 rounded bg-slate-950 border border-slate-800">
              <div className="text-slate-500 text-[10px]">عنوان PROFINET IP:</div>
              <div className="font-bold text-amber-400">192.168.0.1 (Subnet /24)</div>
            </div>
          </div>
        )}

        {activeTab === 'info' && (
          <div className="space-y-1.5">
            {diagnostics.map((d) => (
              <div
                key={d.id}
                className={
                  d.severity === 'error'
                    ? 'text-rose-400 font-semibold'
                    : d.severity === 'warning'
                    ? 'text-amber-300'
                    : 'text-emerald-400 font-semibold'
                }
              >
                [{d.severity.toUpperCase()}] {d.message}
              </div>
            ))}
            <div className="border-t border-slate-800 pt-1.5 space-y-1">
              {compileLogs.map((log, i) => (
                <div
                  key={i}
                  className={
                    log.includes('ERROR')
                      ? 'text-rose-400'
                      : log.includes('successfully')
                      ? 'text-emerald-400 font-semibold'
                      : 'text-slate-300'
                  }
                >
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'diagnostics' && (
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-slate-400">حالة التشغيل:</span>
              <span
                className={`px-2 py-0.5 rounded font-bold text-xs ${
                  isCpuRun
                    ? 'bg-emerald-950 text-emerald-400 border border-emerald-600'
                    : 'bg-amber-950 text-amber-400 border border-amber-600'
                }`}
              >
                CPU: {isCpuRun ? 'RUN' : 'STOP'}
              </span>
              <span className="text-slate-400">إجمالي المسحات (Total Scans):</span>
              <span className="text-white font-bold tabular-nums">{plcMem?.scanCount ?? 0}</span>
            </div>
            <div className="border border-slate-800 rounded p-2 bg-slate-950 text-[10.5px] space-y-1 text-slate-300">
              <div className="text-emerald-400">● [INFO] Operating mode switched to RUN without diagnostic alarms.</div>
              <div className="text-slate-400">● [INFO] Power supply 24V DC within nominal tolerance (24.1 V).</div>
              <div className="text-slate-400">● [INFO] PROFINET IO system synchronized. Real-time cyclic data exchange active.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const PlcWorkspaceView: React.FC<PlcWorkspaceViewProps> = ({
  projectName = 'دائرة عبدالقاهر',
  authorName = 'عبدالقاهر',
  onProjectMetaChange,
  components,
  wires,
  simState,
  initialCompId,
  splitCanvas,
  onStartSim,
  onStopSim,
  onResetSim,
  onUpdatePlcProgram,
  onUpdateComponentBrand,
  onTogglePlcRunMode,
  onToggleHmiBit,
  onToggleForcedInput,
  onSetPlcAnalog,
  onInteractivePress,
  onInteractiveToggle,
  onSelectTemplate,
  onAddPlcComponent,
  onAutoPowerPlc,
  onSwitchTo2d,
  onOpenHardwareModal,
  onRegisterBackStep,
}) => {
  const plcComps = useMemo(
    () =>
      components.filter(
        (c) =>
          c.type === 'plc_cpu' ||
          c.type === 'plc_s7_1200_ext' ||
          c.type === 'plc_logo' ||
          c.type === 'plc_schneider' ||
          c.type === 'plc_delta' ||
          c.type === 'plc_ab' ||
          c.type === 'plc_eaton' ||
          c.type === 'programming_pc'
      ),
    [components]
  );

  const [selectedCompId, setSelectedCompId] = useState<string>('');
  const [selectedRungId, setSelectedRungId] = useState<string>('');
  const [selectedNode, setSelectedNode] = useState<SelectedLadderNode | null>(null);
  const [classicSheet, setClassicSheet] = useState<boolean>(true);
  const [showSplitCanvas, setShowSplitCanvas] = useState<boolean>(true);
  const [splitZoom, setSplitZoom] = useState<number>(0.76);
  const [splitPan, setSplitPan] = useState<WirePoint>({ x: 30, y: 18 });
  const [notice, setNotice] = useState<string | null>(null);

  // Siemens TIA Portal State
  const [centralTab, setCentralTab] = useState<'ob1' | 'tags' | 'device' | 'watch' | 'settings' | 'split'>('ob1');
  const [inspectorTab, setInspectorTab] = useState<'properties' | 'info' | 'diagnostics' | 'watch'>('info');
  const [monitoringOnline, setMonitoringOnline] = useState<boolean>(true);
  const [projectTreeOpen, setProjectTreeOpen] = useState<boolean>(true);
  const [instructionsOpen, setInstructionsOpen] = useState<boolean>(true);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());

  useEffect(() => {
    const sync = () => setAppSettings(loadAppSettings());
    window.addEventListener('abdulqaher:settings-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('abdulqaher:settings-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!onRegisterBackStep) return;
    onRegisterBackStep(() => {
      if (centralTab !== 'ob1') {
        setCentralTab('ob1');
        return true;
      }
      return false;
    });
    return () => onRegisterBackStep(null);
  }, [centralTab, onRegisterBackStep]);

  const updateTiaSettings = (patch: Partial<AppSettings>) => {
    setAppSettings((prev) => {
      const next = { ...prev, ...patch };
      saveAppSettings(next);
      return next;
    });
    setNotice('تم حفظ الإعدادات محلياً');
    window.setTimeout(() => setNotice(null), 1800);
  };
  const [leftNavTab, setLeftNavTab] = useState<'project_tree' | 'hmi'>('project_tree');
  const [rightTaskTab, setRightTaskTab] = useState<'instructions' | 'classic'>('instructions');
  const [treeSearch, setTreeSearch] = useState<string>('');
  const [activeBlockId, setActiveBlockId] = useState<string>('OB1');
  const [editorMode, setEditorMode] = useState<'edit' | 'simulation'>(() =>
    simState.running ? 'simulation' : 'edit'
  );
  const [simTagBits, setSimTagBits] = useState<Record<string, boolean>>({});
  const [standaloneMem, setStandaloneMem] = useState<PlcRuntimeMemory | undefined>(undefined);
  const importFileRef = React.useRef<HTMLInputElement | null>(null);
  const hydratedCompIdRef = React.useRef<string | null>(null);

  const [plcTags, setPlcTags] = useState<PlcTag[]>(() => clonePlcTags(DEFAULT_PLC_TAGS));
  const [compileLogs, setCompileLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] TIA Portal V19: Initializing automation project...`,
    `[${new Date().toLocaleTimeString()}] Target: PLC_1 [CPU 1214C DC/DC/DC, 6ES7 214-1AG40-0XB0].`,
    `[${new Date().toLocaleTimeString()}] Block "Main" [OB1] checked: 0 Errors, 0 Warnings. Ready for online monitoring.`,
  ]);

  useEffect(() => {
    if (initialCompId && plcComps.some((c) => c.id === initialCompId)) {
      setSelectedCompId(initialCompId);
    } else if (plcComps.length > 0 && !plcComps.some((c) => c.id === selectedCompId)) {
      setSelectedCompId(plcComps[0].id);
    }
  }, [initialCompId, plcComps, selectedCompId]);

  const activeComp = plcComps.find((c) => c.id === selectedCompId) ?? plcComps[0];
  const brandId: PlcBrandId = activeComp
    ? inferBrandFromType(activeComp.type, activeComp.props.plcBrand)
    : 'eaton_easy';
  const brandInfo = PLC_BRAND_INFO[brandId];
  const outLabels = getPlcBrandOutLabels(brandId, activeComp?.type);

  const [draftProg, setDraftProg] = useState<PlcProgram>(() =>
    activeComp?.props.plcProgram
      ? clonePlcProgram(activeComp.props.plcProgram)
      : getDefaultPlcProgram('latch_motor')
  );

  // Load saved PLC program & tags from localStorage when switching PLC device
  useEffect(() => {
    if (!activeComp) return;
    if (hydratedCompIdRef.current !== activeComp.id) {
      hydratedCompIdRef.current = activeComp.id;
      const stored = loadPlcEditorStorage(activeComp.id);
      if (stored) {
        setDraftProg(stored.program);
        setPlcTags(stored.tags);
        setSelectedRungId(stored.program.rungs[0]?.id ?? '');
        setSelectedNode(null);
        return;
      }
      const next = activeComp.props.plcProgram
        ? clonePlcProgram(activeComp.props.plcProgram)
        : getDefaultPlcProgram('latch_motor');
      setDraftProg(next);
      setPlcTags(clonePlcTags(next.tags ?? DEFAULT_PLC_TAGS));
      setSelectedRungId(next.rungs[0]?.id ?? '');
      setSelectedNode(null);
    }
  }, [activeComp?.id, activeComp?.props.plcProgram]);

  // Keep draftProg synced if external template changes activeComp program
  useEffect(() => {
    if (!activeComp || hydratedCompIdRef.current !== activeComp.id) return;
    if (activeComp.props.plcProgram) {
      setDraftProg(clonePlcProgram(activeComp.props.plcProgram));
      if (activeComp.props.plcProgram.tags && activeComp.props.plcProgram.tags.length > 0) {
        setPlcTags(clonePlcTags(activeComp.props.plcProgram.tags));
      }
    }
  }, [activeComp?.props.plcProgram]);

  const diagnostics = useMemo(
    () => validatePlcNetworks(draftProg, plcTags),
    [draftProg, plcTags]
  );

  // Auto-save program and tags to localStorage
  useEffect(() => {
    if (!activeComp) return;
    savePlcEditorStorage(activeComp.id, draftProg, plcTags);
  }, [activeComp?.id, draftProg, plcTags]);

  // Run standalone real-time PLC scan cycle during Simulation Mode
  const activeCompCpuRun = activeComp
    ? activeComp.props.runMode !== false && activeComp.props.runMode !== 'stop'
    : true;
  const activeCompEnergized = activeComp
    ? Boolean(simState.components[activeComp.id]?.energized)
    : false;
  const activeCompForced = activeComp
    ? simState.interactive.plcForcedInputs?.[activeComp.id] ?? {}
    : {};
  const activeCompAnalog = activeComp
    ? simState.interactive.plcAnalogInputs?.[activeComp.id] ?? activeComp.props.initialAnalog ?? 0
    : 0;

  useEffect(() => {
    if (!activeComp || editorMode !== 'simulation' || !activeCompCpuRun) {
      return;
    }
    const useStandaloneLoop =
      !simState.running || !activeCompEnergized || Object.keys(simTagBits).length > 0;
    if (!useStandaloneLoop) return;

    const runTick = () => {
      const mergedInputs: Record<string, boolean> = {
        ...activeCompForced,
      };
      const mergedMarkers: Record<string, boolean> = {
        ...(simState.interactive.hmiBits ?? {}),
      };
      const hwMem = simState.components[activeComp.id]?.plcMemory;
      if (hwMem?.inputs) {
        for (const [k, v] of Object.entries(hwMem.inputs)) {
          if (v) mergedInputs[k] = true;
        }
      }
      for (const [k, v] of Object.entries(simTagBits)) {
        const norm = normalizePlcAddress(k);
        if (/^I/.test(norm)) mergedInputs[norm] = v;
        else if (/^M/.test(norm)) mergedMarkers[norm] = v;
      }
      setStandaloneMem((prev) =>
        executePlcScan(
          draftProg,
          mergedInputs,
          prev,
          0.1,
          activeCompAnalog,
          mergedMarkers,
          plcTags
        )
      );
    };

    runTick();
    const timer = window.setInterval(runTick, 100);
    return () => window.clearInterval(timer);
  }, [
    activeComp?.id,
    editorMode,
    activeCompCpuRun,
    simState.running,
    activeCompEnergized,
    activeCompForced,
    simState.interactive.hmiBits,
    simTagBits,
    draftProg,
    plcTags,
    activeCompAnalog,
  ]);

  const poultryTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'plc_poultry_216_sorter');
  const bottleTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'plc_bottle_packaging_line');
  const eatonTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'eaton_plc_hmi_station');
  const tankTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'plc_tank_filling');
  const logicTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'plc_logic_gates_ladder');
  const siemensTpl = CIRCUIT_TEMPLATES.find((t) => t.id === 'plc_all_languages_station');

  const hmiComps = useMemo(() => components.filter((c) => c.type === 'hmi_touch'), [components]);
  const fieldInputComps = useMemo(
    () =>
      components.filter(
        (c) =>
          c.type === 'pushbutton_no' ||
          c.type === 'pushbutton_nc' ||
          c.type === 'estop_nc' ||
          c.type === 'selector_switch' ||
          c.type === 'limit_switch_no' ||
          c.type === 'limit_switch_nc' ||
          c.type === 'proximity_sensor' ||
          c.type === 'float_switch'
      ),
    [components]
  );

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  if (!activeComp) {
    return (
      <div
        dir="rtl"
        className="flex-1 h-full overflow-y-auto bg-slate-950 text-slate-100 flex items-center justify-center p-6"
      >
        <div className="max-w-4xl w-full rounded-2xl border border-slate-800 bg-slate-900/90 p-6 md:p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400 shrink-0">
              <Cpu className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold text-white">
                محرر دوائر الـ PLC الكلاسيكية ولغة لادار (Classic Control & Ladder IDE)
              </h2>
              <p className="text-xs md:text-sm text-slate-400 mt-1">
                صمم وبرمج دوائر الـ PLC بأسلوب لوحات الكلاسيك كنترول مع محاكاة حية لتدفق التيار بين التلامسات والملفات واللوحة التنفيذية.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {poultryTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(poultryTpl)}
                className="text-right p-4 rounded-xl border border-amber-500/50 bg-amber-950/25 hover:bg-amber-950/40 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-amber-300">S7-1200 12DO · 216 SHACKLES · 10 BINS</div>
                <div className="font-bold text-sm text-white">وزن وفرز الدواجن المتكامل (10 أوزان)</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  كهرباء 3 فاز + ضاغط هواء وخزان ووحدة FRL + 10 صمامات وأسطوانات إسقاط للأوزان 500..1400 مع خلية وزن AI0.
                </p>
              </button>
            )}

            {bottleTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(bottleTpl)}
                className="text-right p-4 rounded-xl border border-teal-500/40 bg-teal-950/20 hover:bg-teal-950/35 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-teal-300">S7-1200 · BATCH 12</div>
                <div className="font-bold text-sm text-white">خط تعبئة وتغليف العبوات</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  سير تعبئة بمضخة وصمام سيلينويد ومؤقت تعبئة TON وعداد دفعات 12 عبوة مع بوابة دفع هوائية.
                </p>
              </button>
            )}

            {tankTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(tankTpl)}
                className="text-right p-4 rounded-xl border border-cyan-500/40 bg-cyan-950/20 hover:bg-cyan-950/35 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-cyan-300">S7-1200 · TANK FILL</div>
                <div className="font-bold text-sm text-white">محطة تعبئة الخزان PLC</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  لوحة كلاسيك كنترول + PLC S7-1200 مع عوامتي مستوى ومضخة 3 فاز وكونتاكتور.
                </p>
              </button>
            )}

            {eatonTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(eatonTpl)}
                className="text-right p-4 rounded-xl border border-red-500/40 bg-red-950/20 hover:bg-red-950/35 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-red-300">EATON easyE4 · HMI</div>
                <div className="font-bold text-sm text-white">PLC إيتون + شاشة لمس HMI</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  منظومة إيتون الكاملة بلغة لادار مع شاشة HMI وحساس تقارب وتايمر ومخارج حية.
                </p>
              </button>
            )}

            {logicTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(logicTpl)}
                className="text-right p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 hover:bg-emerald-950/35 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-emerald-300">LOGIC LADDER</div>
                <div className="font-bold text-sm text-white">مختبر البوابات المنطقية</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  بوابات AND وOR وXOR وNOT مبرمجة بلغة لادار مع لمبات بيان لنتائج المنطق.
                </p>
              </button>
            )}

            {siemensTpl && (
              <button
                type="button"
                onClick={() => onSelectTemplate(siemensTpl)}
                className="text-right p-4 rounded-xl border border-sky-500/40 bg-sky-950/20 hover:bg-sky-950/35 transition-all cursor-pointer space-y-2"
              >
                <div className="font-mono text-[10px] font-bold text-sky-300">SIEMENS S7-1200</div>
                <div className="font-bold text-sm text-white">محطة سيمنز S7-1200 + HMI</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  وحدة سيمنز مع شاشة HMI وساعة توقيت RTC وعداد ساعات وشاشة قياس رقمية.
                </p>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-xs text-slate-400 font-semibold">أو أضف وحدة PLC مباشرة للوحة الحالية:</div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { type: 'plc_eaton', label: '+ Eaton easyE4 (إيتون)' },
                  { type: 'plc_cpu', label: '+ Siemens S7-1200' },
                  { type: 'plc_s7_1200_ext', label: '+ Siemens S7-1200 (12DO)' },
                  { type: 'plc_logo', label: '+ Siemens LOGO! 8' },
                  { type: 'plc_schneider', label: '+ Schneider M221' },
                  { type: 'plc_delta', label: '+ Delta DVP / FX3U' },
                  { type: 'plc_ab', label: '+ Allen-Bradley Micro850' },
                  { type: 'hmi_touch', label: '+ شاشة لمس HMI 7"' },
                ] as { type: ComponentType; label: string }[]
              ).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  disabled={simState.running}
                  onClick={() => onAddPlcComponent(item.type)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 disabled:opacity-40 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeLang = draftProg.activeLanguage;
  const compRuntime = simState.components[activeComp.id];
  const hasPowerWiring = wires.some(
    (w) =>
      (w.fromComponentId === activeComp.id && (w.fromTerminalId === 'L+' || w.fromTerminalId === 'M')) ||
      (w.toComponentId === activeComp.id && (w.toTerminalId === 'L+' || w.toTerminalId === 'M'))
  );
  const isPowered = simState.running && Boolean(compRuntime?.energized);
  const needsPowerBanner = (!hasPowerWiring && Boolean(onAutoPowerPlc)) || (simState.running && !isPowered);
  const isCpuRun =
    activeComp.props.runMode !== false && activeComp.props.runMode !== 'stop';
  const isSimulationMode = editorMode === 'simulation';
  const isRunning = (isPowered || isSimulationMode) && isCpuRun;
  const useStandaloneMem =
    isSimulationMode && (!isPowered || !simState.running || Object.keys(simTagBits).length > 0);
  const plcMem = useStandaloneMem ? standaloneMem : compRuntime?.plcMemory;
  const forcedMap = simState.interactive.plcForcedInputs?.[activeComp.id] ?? {};
  const hmiBits = simState.interactive.hmiBits ?? {};
  const anyHmiPowered = hmiComps.some((h) => Boolean(simState.components[h.id]?.energized));

  const usedTimerIds = new Set(
    draftProg.rungs
      .filter((r) => r.coil.kind === 'TON' || r.coil.kind === 'TOF')
      .map((r) => extractBaseKey(normalizePlcAddress(r.coil.operand)))
  );
  const nextFreeTimer = ['T0', 'T1', 'T2', 'T3'].find((t) => !usedTimerIds.has(t)) ?? 'T0';

  const usedCounterIds = new Set(
    draftProg.rungs
      .filter((r) => r.coil.kind === 'CTU')
      .map((r) => extractBaseKey(normalizePlcAddress(r.coil.operand)))
  );
  const nextFreeCounter = ['C0', 'C1', 'C2', 'C3'].find((c) => !usedCounterIds.has(c)) ?? 'C0';

  const targetRungId = draftProg.rungs.some((r) => r.id === selectedRungId)
    ? selectedRungId
    : draftProg.rungs[0]?.id ?? '';

  const applyProgram = (nextProg: PlcProgram, msg?: string) => {
    const withTags: PlcProgram = { ...nextProg, tags: plcTags };
    setDraftProg(withTags);
    savePlcEditorStorage(activeComp.id, withTags, plcTags);
    onUpdatePlcProgram(activeComp.id, withTags, brandId);
    if (msg) showToast(msg);
  };

  const handleChangeTags = (nextTags: PlcTag[]) => {
    setPlcTags(nextTags);
    const withTags: PlcProgram = { ...draftProg, tags: nextTags };
    setDraftProg(withTags);
    savePlcEditorStorage(activeComp.id, withTags, nextTags);
    onUpdatePlcProgram(activeComp.id, withTags, brandId);
  };

  const handleToggleSimBit = (rawAddress: string) => {
    const norm = normalizePlcAddress(rawAddress);
    if (/^I[0-5]$/.test(norm) && isPowered && simState.running) {
      onToggleForcedInput(activeComp.id, norm);
    }
    if (/^M[0-3]$/.test(norm) && isPowered && simState.running) {
      onToggleHmiBit(norm);
    }
    setSimTagBits((prev) => {
      const cur =
        norm in prev
          ? prev[norm]
          : /^I/.test(norm)
          ? Boolean(plcMem?.inputs[norm])
          : Boolean(plcMem?.markers[norm]);
      return { ...prev, [norm]: !cur };
    });
  };

  const handleSwitchEditorMode = (nextMode: 'edit' | 'simulation') => {
    const ts = new Date().toLocaleTimeString();
    if (nextMode === 'simulation') {
      setEditorMode('simulation');
      setMonitoringOnline(true);
      if (hasPowerWiring && !simState.running) {
        onStartSim();
      }
      setCompileLogs((prev) => [
        ...prev.slice(-30),
        `[${ts}] تم تشغيل وضع المحاكاة (Simulation Mode ON) — يمكنك تبديل حالة العلامات والمداخل لحظياً.`,
      ]);
      showToast('تم تفعيل وضع المحاكاة (Simulation Mode)');
    } else {
      setEditorMode('edit');
      setStandaloneMem(undefined);
      if (simState.running) {
        onStopSim();
      }
      setCompileLogs((prev) => [
        ...prev.slice(-30),
        `[${ts}] تم الرجوع إلى وضع التحرير (Edit Mode).`,
      ]);
      showToast('تم الرجوع إلى وضع التحرير (Edit Mode)');
    }
  };

  const handleExportProjectJson = () => {
    const json = exportPlcProjectJson(projectName, draftProg, plcTags);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeComp.tag}_plc_program.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تصدير البرنامج وجدول العلامات بصيغة JSON');
  };

  const handleImportProjectJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImportedPlcJson(String(reader.result ?? ''));
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      setPlcTags(res.tags);
      const nextProg: PlcProgram = { ...res.program, tags: res.tags };
      setDraftProg(nextProg);
      setSelectedRungId(nextProg.rungs[0]?.id ?? '');
      setSelectedNode(null);
      savePlcEditorStorage(activeComp.id, nextProg, res.tags);
      onUpdatePlcProgram(activeComp.id, nextProg, brandId);
      setCompileLogs((prev) => [
        ...prev.slice(-30),
        `[${new Date().toLocaleTimeString()}] تم استيراد برنامج PLC بنجاح (${nextProg.rungs.length} شبكات، ${res.tags.length} علامة).`,
      ]);
      showToast('تم استيراد البرنامج وجدول العلامات بنجاح');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetProgramAndTags = () => {
    const fresh = resetPlcEditorStorage(activeComp.id);
    setPlcTags(fresh.tags);
    const nextProg: PlcProgram = { ...fresh.program, tags: fresh.tags };
    setDraftProg(nextProg);
    setSimTagBits({});
    setStandaloneMem(undefined);
    setSelectedRungId(nextProg.rungs[0]?.id ?? '');
    setSelectedNode(null);
    onUpdatePlcProgram(activeComp.id, nextProg, brandId);
    setCompileLogs((prev) => [
      ...prev.slice(-30),
      `[${new Date().toLocaleTimeString()}] تمت إعادة تعيين البرنامج وجدول العلامات إلى الإعداد الافتراضي.`,
    ]);
    showToast('تمت إعادة تعيين البرنامج والعلامات');
  };

  const in0 = brandInfo.inLabels[0] ?? 'I0.0';
  const in1 = brandInfo.inLabels[1] ?? 'I0.1';
  const in2 = brandInfo.inLabels[2] ?? 'I0.2';
  const out0 = outLabels[0] ?? 'Q0.0';
  const out1 = outLabels[1] ?? 'Q0.1';
  const out2 = outLabels[2] ?? 'Q0.2';
  const out3 = outLabels[3] ?? 'Q0.3';

  const uid = () => `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const handleExportSt = () => {
    const code = draftProg.stCode || '// PLC Structured Text Program\n';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeComp.tag}_program.st`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تصدير كود IEC 61131-3 ST بنجاح');
  };

  const handleExportArduino = () => {
    const sketch = `/*
 * Project: ${activeComp.tag} (${activeComp.label})
 * Brand: ${brandInfo.modelCode}
 * Generated by دائرة عبدالقاهر PLC Studio
 */
#include <Arduino.h>

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP); // I0.0
  pinMode(3, INPUT_PULLUP); // I0.1
  pinMode(4, INPUT_PULLUP); // I0.2
  pinMode(8, OUTPUT);       // Q0.0
  pinMode(9, OUTPUT);       // Q0.1
}

void loop() {
  bool I0_0 = (digitalRead(2) == LOW);
  bool I0_1 = (digitalRead(3) == LOW);
  bool I0_2 = (digitalRead(4) == LOW);
  bool Q0_0 = false;
  bool Q0_1 = false;
  bool M0 = false;

  // --- PLC Structured Text Logic ---
  ${draftProg.stCode || '// No logic defined'}
  // ---------------------------------

  digitalWrite(8, Q0_0 ? HIGH : LOW);
  digitalWrite(9, Q0_1 ? HIGH : LOW);
  delay(50);
}
`;
    const blob = new Blob([sketch], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeComp.tag}_arduino.ino`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('تم تصدير كود Arduino C++ بنجاح');
  };

  const handleWebSerialUpload = async () => {
    if (!('serial' in navigator)) {
      alert('متصفحك لا يدعم Web Serial API. يرجى استخدام متصفح Chrome أو Edge لتوصيل الأردوينو أو الـ PLC عبر USB.');
      return;
    }
    try {
      const port = await (navigator as unknown as { serial: { requestPort: () => Promise<any> } }).serial.requestPort();
      await port.open({ baudRate: 9600 });
      const encoder = new TextEncoder();
      const writer = port.writable.getWriter();
      await writer.write(encoder.encode(`// UPLOAD: ${activeComp.tag}\n` + draftProg.stCode + '\n'));
      writer.releaseLock();
      await port.close();
      showToast('تم إرسال البرنامج بنجاح عبر منفذ USB Serial!');
    } catch (err: unknown) {
      console.error(err);
      alert('تعذر الاتصال بالمنفذ التسلسلي أو تم إلغاء العملية.');
    }
  };

  const handleCompileOB1 = () => {
    const ts = new Date().toLocaleTimeString();
    const stRes = validatePlcStCode(draftProg.stCode);
    if (!stRes.ok) {
      setCompileLogs((prev) => [
        ...prev.slice(-30),
        `[${ts}] Compiling block "Main" [OB1]...`,
        `[${ts}] ERROR in SCL/ST: ${stRes.error}`,
        `[${ts}] Compilation finished with errors (1 Error, 0 Warnings).`,
      ]);
      setInspectorTab('info');
      setInspectorOpen(true);
      showToast('خطأ في ترجمة الكود! راجع نافذة Inspector Info');
      return;
    }
    setCompileLogs((prev) => [
      ...prev.slice(-30),
      `[${ts}] Compiling block "Main" [OB1] (Cycle execution)...`,
      `[${ts}] Checking syntax: LAD (${draftProg.rungs.length} Networks), FBD (${draftProg.fbdBlocks.length} Blocks), SCL syntax OK.`,
      `[${ts}] Block "Main" [OB1] compiled successfully. 0 Errors, 0 Warnings. Size: 1.4 KB.`,
    ]);
    setInspectorTab('info');
    setInspectorOpen(true);
    showToast('تمت ترجمة Block Main [OB1] بنجاح (0 أخطاء)');
  };

  const handleDownloadToPlc = () => {
    const ts = new Date().toLocaleTimeString();
    applyProgram(draftProg, 'تم تحميل البرنامج بنجاح إلى وحدة الـ PLC');
    setCompileLogs((prev) => [
      ...prev.slice(-30),
      `[${ts}] Downloading configuration and blocks to PLC_1 [${brandInfo.nameAr}]...`,
      `[${ts}] Transferring block "Main" [OB1]...`,
      `[${ts}] Transferring PLC tag table...`,
      `[${ts}] Download finished successfully. CPU operating mode: ${isCpuRun ? 'RUN' : 'STOP'}.`,
    ]);
    setInspectorTab('info');
  };

  const handleUploadFromPlc = () => {
    const ts = new Date().toLocaleTimeString();
    if (activeComp?.props.plcProgram) {
      setDraftProg(clonePlcProgram(activeComp.props.plcProgram));
      setCompileLogs((prev) => [
        ...prev.slice(-30),
        `[${ts}] Uploading configuration and blocks from hardware PLC_1...`,
        `[${ts}] Block "Main" [OB1] loaded (${activeComp.props.plcProgram?.rungs.length ?? 0} Networks).`,
        `[${ts}] Upload complete.`,
      ]);
      showToast('تم سحب البرنامج من وحدة الـ PLC بنجاح');
    }
  };

  const toggleMonitoring = () => {
    if (!monitoringOnline) {
      setMonitoringOnline(true);
      if (!simState.running) {
        onStartSim();
      }
      showToast('تم تفعيل المراقبة الحية (Online Monitoring ON)');
    } else {
      setMonitoringOnline(false);
      showToast('تم إيقاف المراقبة الحية (Offline Mode)');
    }
  };

  const handleAddRung = () => {
    const outIdx = Math.min(outLabels.length - 1, draftProg.rungs.length);
    const newRung: LadderRung = {
      id: `r_${uid()}`,
      comment: `خط تحكم ${draftProg.rungs.length + 1}`,
      contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in0 }],
      coil: { kind: 'COIL', operand: outLabels[outIdx] ?? out0 },
    };
    setSelectedRungId(newRung.id);
    setSelectedNode({ rungId: newRung.id, section: 'coil' });
    applyProgram({ ...draftProg, rungs: [...draftProg.rungs, newRung] }, 'تمت إضافة خط تحكم جديد');
  };

  const handleAddContactToRungId = (
    rungId: string,
    kind: LadderContactKind,
    isOrBranch = false
  ) => {
    if (!rungId) {
      handleAddRung();
      return;
    }
    const defaultOperand =
      kind === 'TIMER_Q'
        ? 'T0'
        : kind === 'CTR_Q'
        ? 'C0'
        : kind === 'GT_AI' || kind === 'LT_AI'
        ? 'AI0'
        : isOrBranch
        ? out0
        : in1;
    const newId = `c_${uid()}`;
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== rungId) return r;
      const nc: LadderContact = {
        id: newId,
        kind,
        operand: defaultOperand,
        ...(kind === 'GT_AI' ? { compareVal: 550 } : kind === 'LT_AI' ? { compareVal: 650 } : {}),
      };
      if (isOrBranch) return { ...r, orBranch: [...(r.orBranch ?? []), nc] };
      return { ...r, contacts: [...r.contacts, nc] };
    });
    setSelectedRungId(rungId);
    setSelectedNode({ rungId, section: isOrBranch ? 'or' : 'main', contactId: newId });
    applyProgram({ ...draftProg, rungs: updated });
  };

  const handleAddContactToSelectedRung = (kind: LadderContactKind, isOrBranch = false) => {
    handleAddContactToRungId(targetRungId, kind, isOrBranch);
  };

  const handleSetCoilOnSelectedRung = (kind: LadderCoilKind) => {
    if (!targetRungId) {
      handleAddRung();
      return;
    }
    const operand =
      kind === 'TON' || kind === 'TOF'
        ? nextFreeTimer
        : kind === 'CTU' || kind === 'CTR_RESET'
        ? nextFreeCounter
        : out0;
    const updated = draftProg.rungs.map((r) =>
      r.id === targetRungId
        ? {
            ...r,
            coil: {
              kind,
              operand,
              preset:
                kind === 'TON' || kind === 'TOF' ? 3 : kind === 'CTU' ? 5 : undefined,
            },
          }
        : r
    );
    setSelectedNode({ rungId: targetRungId, section: 'coil' });
    applyProgram({ ...draftProg, rungs: updated });
  };

  const handleInsertClassicPattern = (
    pattern:
      | 'CLASSIC_LATCH'
      | 'CLASSIC_INTERLOCK'
      | 'CLASSIC_STAR_DELTA'
      | 'AND'
      | 'OR'
      | 'NOT'
      | 'NAND'
      | 'NOR'
      | 'XOR'
      | 'SR'
      | 'TON'
      | 'CTU'
  ) => {
    const newRungs: LadderRung[] = [];
    if (pattern === 'CLASSIC_LATCH') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `تشغيل وإيقاف بقفل ذاتي (Start ${in0} / Latch ${out0} / Stop ${in1})`,
        contacts: [
          { id: `c_${uid()}`, kind: 'NO', operand: in0 },
          { id: `c_${uid()}`, kind: 'NC', operand: in1 },
        ],
        orBranch: [
          { id: `c_${uid()}`, kind: 'NO', operand: out0 },
          { id: `c_${uid()}`, kind: 'NC', operand: in1 },
        ],
        coil: { kind: 'COIL', operand: out0 },
      });
    } else if (pattern === 'CLASSIC_INTERLOCK') {
      newRungs.push(
        {
          id: `r_${uid()}`,
          comment: `اتجاه أمامي ${out0} مع إنترلوك عكسي (NC ${out1})`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: in0 },
            { id: `c_${uid()}`, kind: 'NC', operand: in2 },
            { id: `c_${uid()}`, kind: 'NC', operand: out1 },
          ],
          orBranch: [
            { id: `c_${uid()}`, kind: 'NO', operand: out0 },
            { id: `c_${uid()}`, kind: 'NC', operand: in2 },
            { id: `c_${uid()}`, kind: 'NC', operand: out1 },
          ],
          coil: { kind: 'COIL', operand: out0 },
        },
        {
          id: `r_${uid()}`,
          comment: `اتجاه عكسي ${out1} مع إنترلوك أمامي (NC ${out0})`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: in1 },
            { id: `c_${uid()}`, kind: 'NC', operand: in2 },
            { id: `c_${uid()}`, kind: 'NC', operand: out0 },
          ],
          orBranch: [
            { id: `c_${uid()}`, kind: 'NO', operand: out1 },
            { id: `c_${uid()}`, kind: 'NC', operand: in2 },
            { id: `c_${uid()}`, kind: 'NC', operand: out0 },
          ],
          coil: { kind: 'COIL', operand: out1 },
        }
      );
    } else if (pattern === 'CLASSIC_STAR_DELTA') {
      newRungs.push(
        {
          id: `r_${uid()}`,
          comment: `الكونتاكتور الرئيسي ${out0} (قفل ذاتي)`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: in0 },
            { id: `c_${uid()}`, kind: 'NC', operand: in1 },
          ],
          orBranch: [
            { id: `c_${uid()}`, kind: 'NO', operand: out0 },
            { id: `c_${uid()}`, kind: 'NC', operand: in1 },
          ],
          coil: { kind: 'COIL', operand: out0 },
        },
        {
          id: `r_${uid()}`,
          comment: `مؤقت التحويل ${nextFreeTimer} (4 ثوانٍ ستار ← دلتا)`,
          contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: out0 }],
          coil: { kind: 'TON', operand: nextFreeTimer, preset: 4 },
        },
        {
          id: `r_${uid()}`,
          comment: `كونتاكتور ستار ${out1} (يفصل عند انتهاء ${nextFreeTimer} وقبل دلتا ${out2})`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: out0 },
            { id: `c_${uid()}`, kind: 'NC', operand: nextFreeTimer },
            { id: `c_${uid()}`, kind: 'NC', operand: out2 },
          ],
          coil: { kind: 'COIL', operand: out1 },
        },
        {
          id: `r_${uid()}`,
          comment: `كونتاكتور دلتا ${out2} (يعمل بعد ${nextFreeTimer} مع إنترلوك ستار)`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: out0 },
            { id: `c_${uid()}`, kind: 'TIMER_Q', operand: nextFreeTimer },
            { id: `c_${uid()}`, kind: 'NC', operand: out1 },
          ],
          coil: { kind: 'COIL', operand: out2 },
        }
      );
    } else if (pattern === 'AND') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `توصيل توالي AND: ${out0} = ${in0} AND ${in1}`,
        contacts: [
          { id: `c_${uid()}`, kind: 'NO', operand: in0 },
          { id: `c_${uid()}`, kind: 'NO', operand: in1 },
        ],
        coil: { kind: 'COIL', operand: out0 },
      });
    } else if (pattern === 'OR') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `توصيل توازي OR: ${out1} = ${in0} OR ${in1}`,
        contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in0 }],
        orBranch: [{ id: `c_${uid()}`, kind: 'NO', operand: in1 }],
        coil: { kind: 'COIL', operand: out1 },
      });
    } else if (pattern === 'NOT') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `نقطة معكوسة NOT: ${out3} = NOT ${in0}`,
        contacts: [{ id: `c_${uid()}`, kind: 'NC', operand: in0 }],
        coil: { kind: 'COIL', operand: out3 },
      });
    } else if (pattern === 'NAND') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `بوابة NAND: ${out0} = NOT (${in0} AND ${in1})`,
        contacts: [{ id: `c_${uid()}`, kind: 'NC', operand: in0 }],
        orBranch: [{ id: `c_${uid()}`, kind: 'NC', operand: in1 }],
        coil: { kind: 'COIL', operand: out0 },
      });
    } else if (pattern === 'NOR') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `بوابة NOR: ${out1} = NOT (${in0} OR ${in1})`,
        contacts: [
          { id: `c_${uid()}`, kind: 'NC', operand: in0 },
          { id: `c_${uid()}`, kind: 'NC', operand: in1 },
        ],
        coil: { kind: 'COIL', operand: out1 },
      });
    } else if (pattern === 'XOR') {
      newRungs.push({
        id: `r_${uid()}`,
        comment: `بوابة XOR الحصرية: ${out2} = ${in0} XOR ${in1}`,
        contacts: [
          { id: `c_${uid()}`, kind: 'NO', operand: in0 },
          { id: `c_${uid()}`, kind: 'NC', operand: in1 },
        ],
        orBranch: [
          { id: `c_${uid()}`, kind: 'NC', operand: in0 },
          { id: `c_${uid()}`, kind: 'NO', operand: in1 },
        ],
        coil: { kind: 'COIL', operand: out2 },
      });
    } else if (pattern === 'SR') {
      newRungs.push(
        {
          id: `r_${uid()}`,
          comment: `تثبيت Latch (SET ${out0}) من ${in0} أو HMI M0`,
          contacts: [
            { id: `c_${uid()}`, kind: 'NO', operand: in0 },
            { id: `c_${uid()}`, kind: 'NC', operand: in1 },
          ],
          orBranch: [
            { id: `c_${uid()}`, kind: 'NO', operand: 'M0' },
            { id: `c_${uid()}`, kind: 'NC', operand: in1 },
          ],
          coil: { kind: 'SET', operand: out0 },
        },
        {
          id: `r_${uid()}`,
          comment: `إلغاء التثبيت (RESET ${out0}) من ${in1} أو HMI M1`,
          contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in1 }],
          orBranch: [{ id: `c_${uid()}`, kind: 'NO', operand: 'M1' }],
          coil: { kind: 'RESET', operand: out0 },
        }
      );
    } else if (pattern === 'TON') {
      newRungs.push(
        {
          id: `r_${uid()}`,
          comment: `مؤقت تشغيل ${nextFreeTimer} (3 ثوانٍ) عند تفعيل ${in0}`,
          contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in0 }],
          coil: { kind: 'TON', operand: nextFreeTimer, preset: 3 },
        },
        {
          id: `r_${uid()}`,
          comment: `مخرج المؤقت ${nextFreeTimer}.Q يشغل ${out1}`,
          contacts: [{ id: `c_${uid()}`, kind: 'TIMER_Q', operand: nextFreeTimer }],
          coil: { kind: 'COIL', operand: out1 },
        }
      );
    } else if (pattern === 'CTU') {
      newRungs.push(
        {
          id: `r_${uid()}`,
          comment: `عداد تصاعدي ${nextFreeCounter} (5 نبضات) من ${in0}`,
          contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in0 }],
          coil: { kind: 'CTU', operand: nextFreeCounter, preset: 5 },
        },
        {
          id: `r_${uid()}`,
          comment: `تصفير العداد من ${in1}`,
          contacts: [{ id: `c_${uid()}`, kind: 'NO', operand: in1 }],
          coil: { kind: 'CTR_RESET', operand: nextFreeCounter },
        },
        {
          id: `r_${uid()}`,
          comment: `تشغيل ${out2} عند اكتمال العد ${nextFreeCounter}.Q`,
          contacts: [{ id: `c_${uid()}`, kind: 'CTR_Q', operand: nextFreeCounter }],
          coil: { kind: 'COIL', operand: out2 },
        }
      );
    }

    if (newRungs.length > 0) {
      setSelectedRungId(newRungs[0].id);
      setSelectedNode({ rungId: newRungs[0].id, section: 'coil' });
      applyProgram(
        { ...draftProg, activeLanguage: 'lad', rungs: [...draftProg.rungs, ...newRungs] },
        `تمت إضافة دائرة ${pattern} بلغة لادار`
      );
    }
  };

  const handleMoveRung = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= draftProg.rungs.length) return;
    const copy = [...draftProg.rungs];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    applyProgram({ ...draftProg, rungs: copy });
  };

  const quickOperands = Array.from(
    new Set([
      ...plcTags.map((t) => t.address),
      ...brandInfo.inLabels,
      ...outLabels,
      'M0',
      'M1',
      'M10.0',
      'T0',
      'T1',
      'C0',
    ])
  );

  const stValidation = validatePlcStCode(draftProg.stCode);

  return (
    <div dir="rtl" className="flex-1 h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden select-none">
      {/* 1. SIEMENS CORPORATE & TIA PORTAL TITLE BAR */}
      <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs shrink-0 select-none">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-teal-950/90 border border-teal-500/50 text-teal-400 font-black tracking-widest">
            SIEMENS
          </span>
          <div className="flex items-center gap-1.5 font-bold text-white tracking-wide">
            <span>Totally Integrated Automation Portal</span>
            <span className="text-teal-400 font-mono text-[11px] px-1.5 py-0.2 rounded bg-teal-950/60 border border-teal-800">
              V19
            </span>
          </div>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-slate-300 font-semibold text-[11px] hidden sm:inline truncate max-w-[240px]">
            {projectName}
          </span>
          <span className="text-slate-500 font-mono text-[10px] hidden md:inline">
            \ PLC_1 [{brandInfo.modelCode}]
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Online / Simulation / Offline Status Pill */}
          {(() => {
            const isOnline =
              appSettings.hardwareConnected ||
              (monitoringOnline && simState.running && appSettings.connectionMethod !== 'simulation');
            const isSim = (simState.running || isSimulationMode) && !isOnline;
            return (
              <div
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold transition-all ${
                  isOnline
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                    : isSim
                    ? 'bg-sky-950 text-sky-300 border border-sky-500/70 shadow-[0_0_8px_rgba(56,189,248,0.25)]'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isOnline
                      ? 'bg-emerald-400 animate-ping'
                      : isSim
                      ? 'bg-sky-400 animate-pulse'
                      : 'bg-slate-600'
                  }`}
                />
                <span>
                  {isOnline ? 'ONLINE' : isSim ? 'SIMULATION' : 'OFFLINE'}
                </span>
              </div>
            );
          })()}

          {/* CPU Operating Mode LED */}
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${
              isCpuRun
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600/60'
                : 'bg-amber-950/80 text-amber-300 border-amber-600/60'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isCpuRun ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-amber-400'
              }`}
            />
            <span>CPU: {isCpuRun ? 'RUN' : 'STOP'}</span>
          </div>

          <button
            type="button"
            onClick={onSwitchTo2d}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer whitespace-nowrap"
            title="الرجوع إلى لوحة المخطط الهندسي 2D"
          >
            لوحة 2D
          </button>
        </div>
      </div>

      {/* 2. SIEMENS CLASSIC DESKTOP MENU BAR */}
      <div className="px-3 py-1 bg-slate-900/90 border-b border-slate-800 flex items-center gap-4 text-xs font-medium text-slate-300 shrink-0 select-none overflow-x-auto">
        <button
          type="button"
          onClick={() => showToast('مشروع TIA Portal نشط')}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Project (مشروع)
        </button>
        <button
          type="button"
          onClick={() => showToast('تعديل الكتل والشبكات')}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Edit (تعديل)
        </button>
        <button
          type="button"
          onClick={() => setCentralTab(centralTab === 'ob1' ? 'device' : 'ob1')}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          View (عرض)
        </button>
        <button
          type="button"
          onClick={handleAddRung}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Insert (إدراج خط / شبكة)
        </button>
        <button
          type="button"
          onClick={toggleMonitoring}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors text-emerald-400 font-bold"
        >
          Online (أونلاين وتشخيص)
        </button>
        <button
          type="button"
          onClick={() => setInspectorOpen((o) => !o)}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Options (خيارات)
        </button>
        <button
          type="button"
          onClick={() => handleCompileOB1()}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Tools (أدوات الترجمة)
        </button>
        <button
          type="button"
          onClick={() => showToast('مساعدة Siemens TIA Portal V19')}
          className="hover:text-white hover:bg-slate-800 px-1.5 py-0.5 rounded cursor-pointer transition-colors"
        >
          Help (مساعدة)
        </button>
      </div>

      {/* 3. TIA PORTAL INDUSTRIAL AUTOMATION TOOLBAR */}
      <div className="px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Save */}
          <button
            type="button"
            onClick={() => showToast('تم حفظ المشروع بنجاح')}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            title="حفظ المشروع (Save)"
          >
            <Save className="w-4 h-4 text-sky-400" />
          </button>

          {/* Compile */}
          <button
            type="button"
            onClick={handleCompileOB1}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
            title="ترجمة كتل البرنامج (Compile OB1)"
          >
            <Settings className="w-3.5 h-3.5 text-amber-400" />
            <span>ترجمة (Compile)</span>
          </button>

          {/* Download to Device */}
          <button
            type="button"
            onClick={handleDownloadToPlc}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
            title="تحميل البرنامج إلى جهاز الـ PLC (Download to device)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>تحميل (Download)</span>
          </button>

          {/* Upload from Device */}
          <button
            type="button"
            onClick={handleUploadFromPlc}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 cursor-pointer"
            title="سحب البرنامج من جهاز الـ PLC (Upload from device)"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>سحب (Upload)</span>
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          {/* Clear Switch: Edit Mode vs Simulation Mode */}
          <div className="flex items-center rounded-lg bg-slate-950 border border-slate-700 p-0.5">
            <button
              type="button"
              onClick={() => handleSwitchEditorMode('edit')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
                !isSimulationMode
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="الانتقال إلى وضع التحرير وبناء الشبكات"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>وضع التحرير (Edit)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchEditorMode('simulation')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-all whitespace-nowrap ${
                isSimulationMode
                  ? 'bg-emerald-600 text-white shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="تشغيل وضع المحاكاة وتبديل حالة المدخلات والعلامات لحظياً"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>وضع المحاكاة (Simulation)</span>
            </button>
          </div>

          {/* TIA Portal Online Monitoring Glasses Button */}
          <button
            type="button"
            onClick={toggleMonitoring}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold border cursor-pointer transition-all whitespace-nowrap ${
              monitoringOnline && isRunning
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
            title="تفعيل أو إيقاف المراقبة الحية لتدفق التيار (Monitoring ON/OFF)"
          >
            <Glasses className="w-4 h-4" />
            <span>مراقبة حية</span>
            {monitoringOnline && isRunning && (
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            )}
          </button>

          {/* CPU RUN / STOP Toggle */}
          <button
            type="button"
            onClick={() => onTogglePlcRunMode(activeComp.id)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold border cursor-pointer whitespace-nowrap ${
              isCpuRun
                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                : 'bg-amber-950 text-amber-300 border-amber-600'
            }`}
            title="تبديل وضع تشغيل المعالج RUN / STOP"
          >
            {isCpuRun ? <Play className="w-3 h-3 fill-current" /> : <Square className="w-3 h-3 fill-current" />}
            <span>CPU: {isCpuRun ? 'RUN' : 'STOP'}</span>
          </button>

          <span className="h-4 w-px bg-slate-700 mx-0.5" />

          {/* Export / Import / Reset JSON */}
          <button
            type="button"
            onClick={handleExportProjectJson}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-[11px] font-semibold cursor-pointer"
            title="تصدير البرنامج وجدول العلامات كملف JSON"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">تصدير JSON</span>
          </button>

          <button
            type="button"
            onClick={() => importFileRef.current?.click()}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-[11px] font-semibold cursor-pointer"
            title="استيراد برنامج وجدول علامات من ملف JSON"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">استيراد JSON</span>
          </button>
          <input
            ref={importFileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportProjectJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleResetProgramAndTags}
            title="إعادة تعيين البرنامج وجدول العلامات للافتراضي"
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-rose-950/70 border border-slate-700 hover:border-rose-600/60 text-slate-300 hover:text-rose-200 text-[11px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">إعادة تعيين</span>
          </button>

          {/* Hardware USB Connection */}
          {onOpenHardwareModal && (
            <button
              type="button"
              onClick={onOpenHardwareModal}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/50 text-xs font-bold cursor-pointer whitespace-nowrap"
              title="ربط جهاز حقيقي عبر منفذ USB Serial"
            >
              <Usb className="w-3.5 h-3.5" />
              <span className="hidden md:inline">ربط USB</span>
            </button>
          )}

          {/* Brand Selector */}
          <select
            disabled={simState.running}
            value={brandId}
            onChange={(e) => onUpdateComponentBrand(activeComp.id, e.target.value as PlcBrandId)}
            title="تغيير طراز الـ PLC"
            className="px-2 py-1 text-xs rounded bg-slate-800 border border-slate-700 text-slate-200 disabled:opacity-50 font-mono"
          >
            <option value="siemens_s7_1200">Siemens S7-1200 (CPU 1214C)</option>
            <option value="siemens_logo_8">Siemens LOGO! 8</option>
            <option value="eaton_easy">Eaton easyE4</option>
            <option value="schneider_m221">Schneider M221</option>
            <option value="delta_dvp_fx">Delta / FX3U</option>
            <option value="ab_micro850">Allen-Bradley Micro850</option>
            <option value="abb_ac500">ABB AC500 PLC</option>
          </select>
        </div>

        {/* Template & Preset Selectors */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value=""
            onChange={(e) => {
              const found = PLC_PROGRAM_PRESETS.find((p) => p.id === e.target.value);
              if (found) applyProgram(clonePlcProgram(found.program), `تم تحميل قالب: ${found.titleAr}`);
            }}
            className="px-2 py-1 text-xs rounded bg-slate-800 border border-slate-700 text-slate-200 font-sans"
          >
            <option value="" disabled>
              برامج نموذجية جاهزة...
            </option>
            {PLC_PROGRAM_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleAr}
              </option>
            ))}
          </select>

          {tankTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(tankTpl)}
              className="px-2 py-1 rounded text-[11px] font-semibold bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 cursor-pointer whitespace-nowrap"
            >
              تعبئة خزان PLC
            </button>
          )}
          {poultryTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(poultryTpl)}
              className="px-2 py-1 rounded text-[11px] font-semibold bg-amber-600/20 hover:bg-amber-600/35 text-amber-200 border border-amber-500/40 cursor-pointer whitespace-nowrap"
            >
              فرز الدواجن
            </button>
          )}
          {bottleTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(bottleTpl)}
              className="px-2 py-1 rounded text-[11px] font-semibold bg-teal-600/20 hover:bg-teal-600/35 text-teal-200 border border-teal-500/40 cursor-pointer whitespace-nowrap"
            >
              تعبئة العبوات
            </button>
          )}
        </div>
      </div>

      {/* 4. TIA PORTAL DOCUMENT TABS + LANGUAGE BAR */}
      <div className="px-3 py-1 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 flex-wrap">
          {/* Pane Toggle: Project Tree */}
          <button
            type="button"
            onClick={() => setProjectTreeOpen((v) => !v)}
            className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
              projectTreeOpen
                ? 'bg-slate-800 border-teal-500/50 text-teal-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
            title="إظهار / إخفاء شجرة المشروع (Project tree)"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">شجرة المشروع</span>
          </button>

          <span className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* Document Tabs */}
          <button
            type="button"
            onClick={() => setCentralTab('ob1')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
              centralTab === 'ob1'
                ? 'bg-slate-950 border-teal-400 text-white'
                : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileCode className="w-3.5 h-3.5 text-sky-400" />
            <span>Main [OB1]</span>
          </button>

          <button
            type="button"
            onClick={() => setCentralTab('tags')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
              centralTab === 'tags'
                ? 'bg-slate-950 border-teal-400 text-white'
                : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Table className="w-3.5 h-3.5 text-amber-400" />
            <span>جدول العلامات ({plcTags.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCentralTab('device')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
              centralTab === 'device'
                ? 'bg-slate-950 border-teal-400 text-white'
                : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5 text-teal-400" />
            <span>Device view</span>
          </button>

          <button
            type="button"
            onClick={() => setCentralTab('watch')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
              centralTab === 'watch'
                ? 'bg-slate-950 border-teal-400 text-white'
                : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>Watch table_1</span>
          </button>

          <button
            type="button"
            onClick={() => setCentralTab('settings')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
              centralTab === 'settings'
                ? 'bg-slate-950 border-teal-400 text-white'
                : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Settings className="w-3.5 h-3.5 text-sky-400" />
            <span>الإعدادات</span>
          </button>

          {splitCanvas && (
            <button
              type="button"
              onClick={() => setCentralTab('split')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-b-2 cursor-pointer whitespace-nowrap transition-colors ${
                centralTab === 'split'
                  ? 'bg-slate-950 border-teal-400 text-white'
                  : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" />
              <span>لوحة التوصيل 2D</span>
            </button>
          )}

          {centralTab === 'ob1' && (
            <>
              <span className="h-4 w-px bg-slate-700 mx-1" />

              <button
                type="button"
                onClick={() => applyProgram({ ...draftProg, activeLanguage: 'lad' })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  activeLang === 'lad'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Workflow className="w-3 h-3" />
                LAD ({draftProg.rungs.length})
              </button>

              <button
                type="button"
                onClick={() => applyProgram({ ...draftProg, activeLanguage: 'fbd' })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  activeLang === 'fbd'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3 h-3" />
                FBD ({draftProg.fbdBlocks.length})
              </button>

              <button
                type="button"
                onClick={() => applyProgram({ ...draftProg, activeLanguage: 'st' })}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  activeLang === 'st'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Code2 className="w-3 h-3" />
                SCL / ST
              </button>

              {splitCanvas && (
                <button
                  type="button"
                  onClick={() => setShowSplitCanvas((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                    showSplitCanvas
                      ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  <SplitSquareVertical className="w-3 h-3" />
                  {showSplitCanvas ? 'تقسيم 2D + OB1' : 'OB1 فقط'}
                </button>
              )}

              {activeLang === 'lad' && (
                <button
                  type="button"
                  onClick={() => setClassicSheet((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer whitespace-nowrap ${
                    classicSheet
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <FileSpreadsheet className="w-3 h-3" />
                  {classicSheet ? 'ورقة بيضاء' : 'ورقة TIA داكنة'}
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportSt}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium cursor-pointer whitespace-nowrap"
            title="تصدير كود ST القياسي"
          >
            <Download className="w-3 h-3 text-sky-400" />
            ST
          </button>

          <button
            type="button"
            onClick={handleExportArduino}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-medium cursor-pointer whitespace-nowrap"
            title="تصدير كود Arduino C++"
          >
            <Download className="w-3 h-3 text-amber-400" />
            INO
          </button>

          {centralTab === 'ob1' && activeLang === 'lad' && (
            <button
              type="button"
              onClick={() => setInstructionsOpen((v) => !v)}
              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                instructionsOpen
                  ? 'bg-slate-800 border-sky-500/50 text-sky-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title="إظهار / إخفاء قائمة التعليمات (Instructions Task Card)"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">التعليمات</span>
            </button>
          )}

          {needsPowerBanner && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-950/70 border border-amber-700 text-amber-300 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>بدون تغذية 24V</span>
              {onAutoPowerPlc && (
                <button
                  type="button"
                  onClick={() => onAutoPowerPlc(activeComp.id)}
                  className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] cursor-pointer"
                >
                  توصيل 24V
                </button>
              )}
            </div>
          )}
          {notice && (
            <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {notice}
            </span>
          )}
        </div>
      </div>

      {/* MAIN TIA PORTAL WORKBENCH + BOTTOM INSPECTOR */}
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
          {/* RIGHT TASK CARD: TIA INSTRUCTIONS & CLASSIC CONTROL */}
          {centralTab === 'ob1' && activeLang === 'lad' && instructionsOpen && (
            <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-l border-slate-800 bg-slate-900/85 overflow-y-auto flex flex-col">
              {/* Task Card Header Tabs */}
              <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/70 text-[11px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setRightTaskTab('instructions')}
                  className={`py-2 px-2 border-b-2 cursor-pointer transition-colors ${
                    rightTaskTab === 'instructions'
                      ? 'border-teal-400 text-teal-300 bg-slate-900'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  تعليمات (Instructions)
                </button>
                <button
                  type="button"
                  onClick={() => setRightTaskTab('classic')}
                  className={`py-2 px-2 border-b-2 cursor-pointer transition-colors ${
                    rightTaskTab === 'classic'
                      ? 'border-amber-400 text-amber-300 bg-slate-900'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  دوائر كلاسيك كنترول
                </button>
              </div>
              <div className="p-3 space-y-4 overflow-y-auto flex-1">
                {rightTaskTab === 'instructions' && (
                  <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-teal-300">Basic instructions</h3>
                <button
                  type="button"
                  onClick={handleAddRung}
                  className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  + Network
                </button>
              </div>
              <p className="text-[10px] text-slate-400">
                حدد Network من المحرر ثم أضف التلامس أو الملف:
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('NO', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-emerald-400 font-bold">—| |— NO</div>
                  <div className="text-slate-400">نقطة مفتوحة</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('NC', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-amber-400 font-bold">—|/|— NC</div>
                  <div className="text-slate-400">نقطة مغلقة</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('NO', true)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-sky-400 font-bold">└| |┘ Latch</div>
                  <div className="text-slate-400">توازي / استمرارية</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('P_EDGE', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-cyan-400 font-bold">—|P|— Edge</div>
                  <div className="text-slate-400">نبضة صاعدة</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('GT_AI', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-emerald-300 font-bold">—|≥|— AI ≥</div>
                  <div className="text-slate-400">مقارنة أكبر</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddContactToSelectedRung('LT_AI', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-sky-300 font-bold">—|≤|— AI ≤</div>
                  <div className="text-slate-400">مقارنة أصغر</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('COIL')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-sky-300 font-bold">—( )— Coil</div>
                  <div className="text-slate-400">ملف كونتاكتور/خرج</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('SET')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-emerald-300 font-bold">—(S)— SET</div>
                  <div className="text-slate-400">تثبيت خرج</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('RESET')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-rose-300 font-bold">—(R)— RST</div>
                  <div className="text-slate-400">فصل خرج</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('TON')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-purple-300 font-bold">[TON] Timer</div>
                  <div className="text-slate-400">تايمر تشغيل</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('TOF')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-indigo-300 font-bold">[TOF] Off</div>
                  <div className="text-slate-400">تايمر إيقاف</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetCoilOnSelectedRung('CTU')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-right cursor-pointer"
                >
                  <div className="font-mono text-teal-300 font-bold">[CTU] Cnt</div>
                  <div className="text-slate-400">عداد تصاعدي</div>
                </button>
              </div>
            </div>
                  </>
                )}

                {rightTaskTab === 'classic' && (
                  <>
            {/* CLASSIC CONTROL PATTERNS */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Columns2 className="w-3.5 h-3.5" />
                دوائر كلاسيك كنترول جاهزة
              </div>
              <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleInsertClassicPattern('CLASSIC_LATCH')}
                  className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-right cursor-pointer"
                >
                  <div className="font-bold text-emerald-300">+ تشغيل / إيقاف (قفل ذاتي Latch)</div>
                  <div className="text-[10px] text-slate-400 font-mono">Start + Hold Contact + Stop NC</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertClassicPattern('CLASSIC_INTERLOCK')}
                  className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-right cursor-pointer"
                >
                  <div className="font-bold text-sky-300">+ عكس حركة متداخل (Fwd / Rev)</div>
                  <div className="text-[10px] text-slate-400 font-mono">Electrical Interlock NC Q1/Q2</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertClassicPattern('CLASSIC_STAR_DELTA')}
                  className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-right cursor-pointer"
                >
                  <div className="font-bold text-amber-300">+ إقلاع ستار / دلتا (Star-Delta)</div>
                  <div className="text-[10px] text-slate-400 font-mono">Main + Timer + Star + Delta</div>
                </button>
              </div>
            </div>

            {/* LOGIC GATES IN LADDER BUILDER */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <Zap className="w-3.5 h-3.5" />
                البوابات المنطقية باللادار
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
                {(
                  [
                    { id: 'AND', cls: 'text-emerald-300 border-emerald-700/60 bg-emerald-950/30' },
                    { id: 'OR', cls: 'text-sky-300 border-sky-700/60 bg-sky-950/30' },
                    { id: 'NOT', cls: 'text-rose-300 border-rose-700/60 bg-rose-950/30' },
                    { id: 'NAND', cls: 'text-amber-300 border-amber-700/60 bg-amber-950/30' },
                    { id: 'NOR', cls: 'text-orange-300 border-orange-700/60 bg-orange-950/30' },
                    { id: 'XOR', cls: 'text-purple-300 border-purple-700/60 bg-purple-950/30' },
                    { id: 'SR', cls: 'text-cyan-300 border-cyan-700/60 bg-cyan-950/30' },
                    { id: 'TON', cls: 'text-indigo-300 border-indigo-700/60 bg-indigo-950/30' },
                    { id: 'CTU', cls: 'text-teal-300 border-teal-700/60 bg-teal-950/30' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleInsertClassicPattern(g.id)}
                    className={`py-1.5 rounded-lg border font-bold hover:brightness-125 transition-all cursor-pointer ${g.cls}`}
                  >
                    + {g.id}
                  </button>
                ))}
              </div>
            </div>
                  </>
                )}
              </div>
            </aside>
          )}

          {/* CENTER WORKSPACE: TIA MULTI-VIEW EDITOR (OB1 / TAGS / DEVICE / WATCH / SPLIT 2D) */}
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-950 min-w-0">
            {centralTab === 'device' && (
              <div className="flex-1 overflow-y-auto bg-slate-950">
                <TiaDeviceConfigurationView
                  brandInfo={brandInfo}
                  isCpuRun={isCpuRun}
                  isRunning={isRunning}
                  plcMem={plcMem}
                  forcedMap={forcedMap}
                  onToggleForcedInput={onToggleForcedInput}
                  activeComp={activeComp}
                  simState={simState}
                />
              </div>
            )}

            {centralTab === 'tags' && (
              <div className="flex-1 overflow-y-auto bg-slate-950">
                <PlcTagsTable
                  tags={plcTags}
                  onChangeTags={handleChangeTags}
                  plcMem={plcMem}
                  isSimulationMode={isSimulationMode}
                  onToggleSimBit={handleToggleSimBit}
                />
              </div>
            )}

            {centralTab === 'watch' && (
              <div className="flex-1 overflow-y-auto bg-slate-950">
                <TiaWatchTableView
                  brandInfo={brandInfo}
                  outLabels={outLabels}
                  plcMem={plcMem}
                  forcedMap={forcedMap}
                  onToggleForcedInput={onToggleForcedInput}
                  activeComp={activeComp}
                  isRunning={isRunning}
                />
              </div>
            )}

            {centralTab === 'settings' && (
              <div className="flex-1 overflow-y-auto bg-slate-950 p-4 sm:p-6">
                <div className="max-w-4xl mx-auto space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Settings className="w-4 h-4 text-teal-400" />
                        <h3 className="text-sm font-bold text-white">إعدادات المشروع والاتصال (Settings)</h3>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        تخصيص إعدادات المستخدم، ربط الأجهزة، طريقة الاتصال، وبيانات المالك (محفوظة محلياً).
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/50 border border-emerald-700/50 px-2.5 py-1 rounded">
                      ✓ LocalStorage Sync Active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* User Settings */}
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="font-bold text-sky-300 flex items-center gap-1.5">
                        <User className="w-4 h-4" />
                        <span>إعدادات المستخدم</span>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">اسم المستخدم / المهندس:</label>
                        <input
                          type="text"
                          value={appSettings.userName}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateTiaSettings({ userName: val });
                            if (onProjectMetaChange) onProjectMetaChange(projectName, val);
                          }}
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs"
                        />
                      </div>
                      <label className="flex items-center justify-between cursor-pointer pt-1">
                        <span className="text-slate-300">حفظ تلقائي للمشاريع محلياً</span>
                        <input
                          type="checkbox"
                          checked={appSettings.autoSave}
                          onChange={(e) => updateTiaSettings({ autoSave: e.target.checked })}
                          className="accent-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-slate-300">سؤال فتح المحرر عند إنزال PLC</span>
                        <input
                          type="checkbox"
                          checked={appSettings.promptOnPlcDrop}
                          onChange={(e) => updateTiaSettings({ promptOnPlcDrop: e.target.checked })}
                          className="accent-teal-500 w-4 h-4 cursor-pointer"
                        />
                      </label>
                    </div>

                    {/* Connection Method */}
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Radio className="w-4 h-4" />
                        <span>طريقة الربط (Connection Method)</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'simulation', label: 'محاكاة', icon: Cpu },
                            { id: 'usb', label: 'USB Serial', icon: Usb },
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
                                updateTiaSettings({
                                  connectionMethod: m.id,
                                  hardwareConnected: m.id === 'simulation' ? false : appSettings.hardwareConnected,
                                })
                              }
                              className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex flex-col items-center gap-1 cursor-pointer ${
                                active
                                  ? 'bg-teal-600 text-white border-teal-400'
                                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              <span>{m.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      {appSettings.connectionMethod === 'usb' && (
                        <select
                          value={appSettings.usbBaudRate}
                          onChange={(e) => updateTiaSettings({ usbBaudRate: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs"
                        >
                          <option value={9600}>Baud Rate: 9600 bps</option>
                          <option value={19200}>Baud Rate: 19200 bps</option>
                          <option value={38400}>Baud Rate: 38400 bps</option>
                          <option value={115200}>Baud Rate: 115200 bps</option>
                        </select>
                      )}
                      {appSettings.connectionMethod === 'tcp' && (
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            dir="ltr"
                            value={appSettings.tcpHost}
                            onChange={(e) => updateTiaSettings({ tcpHost: e.target.value })}
                            className="col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs"
                          />
                          <input
                            type="number"
                            dir="ltr"
                            value={appSettings.tcpPort}
                            onChange={(e) => updateTiaSettings({ tcpPort: Number(e.target.value) || 502 })}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs"
                          />
                        </div>
                      )}
                    </div>

                    {/* Device Connection */}
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                      <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Usb className="w-4 h-4" />
                        <span>ربط الأجهزة الحقيقية</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        توصيل وحدة {brandInfo.nameAr} لنقل الكود وتشغيل المراقبة الحية.
                      </p>
                      <div className="flex items-center gap-2">
                        {onOpenHardwareModal && (
                          <button
                            type="button"
                            onClick={onOpenHardwareModal}
                            className="flex-1 py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer"
                          >
                            فتح واجهة اتصال USB / Serial
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDownloadToPlc}
                          className="py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                        >
                          تحميل البرنامج
                        </button>
                      </div>
                    </div>

                    {/* Owner Info */}
                    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                      <div className="font-bold text-teal-300 flex items-center gap-1.5">
                        <User className="w-4 h-4" />
                        <span>بيانات المالك (Owner Info)</span>
                      </div>
                      <div className="space-y-1.5 text-[11px] text-slate-300">
                        <div className="flex justify-between">
                          <span className="text-slate-500">مالك المشروع:</span>
                          <span className="font-bold text-white">عبدالقاهر أحمد علي محمد</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">البريد الإلكتروني:</span>
                          <span className="font-mono text-sky-400">abdulqaher33@gmail.com</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">رقم التواصل:</span>
                          <span className="font-mono" dir="ltr">967734971701</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">المصمم الحالي:</span>
                          <span className="text-slate-200">{authorName}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {((centralTab === 'split' && splitCanvas) ||
              (centralTab === 'ob1' && showSplitCanvas && splitCanvas)) && (
              <div
                className={
                  centralTab === 'split'
                    ? 'flex-1 relative bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden'
                    : 'h-[38%] min-h-[200px] max-h-[340px] border-b border-slate-700 relative bg-slate-100 dark:bg-slate-950 shrink-0 flex flex-col'
                }
              >
              <div className="px-3 py-1 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
                <div className="flex items-center gap-2 text-slate-200 font-semibold">
                  <span>لوحة التوصيل الحية (اضغط على الأزرار والقواطع والعوامات للتشغيل)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      splitCanvas.onChangeComponentStyle(
                        splitCanvas.componentStyle === 'realistic' ? 'iec' : 'realistic'
                      )
                    }
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
                  >
                    {splitCanvas.componentStyle === 'realistic' ? 'شكل واقعي' : 'رموز IEC'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono cursor-pointer"
                  >
                    -
                  </button>
                  <span className="font-mono tabular-nums text-slate-300 w-9 text-center">
                    {Math.round(splitZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setSplitZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-mono cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex-1 relative overflow-hidden">
                <SchematicCanvas
                  components={components}
                  wires={wires}
                  simState={simState}
                  tool={simState.running ? 'pan' : splitCanvas.tool}
                  componentStyle={splitCanvas.componentStyle}
                  activeWireType={splitCanvas.activeWireType}
                  activeWireColor={splitCanvas.activeWireColor}
                  selectedComponentId={splitCanvas.selectedComponentId}
                  selectedWireId={splitCanvas.selectedWireId}
                  snapEnabled={splitCanvas.snapEnabled}
                  zoom={splitZoom}
                  pan={splitPan}
                  onZoomChange={setSplitZoom}
                  onPanChange={setSplitPan}
                  onSelectComponent={splitCanvas.onSelectComponent}
                  onSelectWire={splitCanvas.onSelectWire}
                  onMoveComponent={splitCanvas.onMoveComponent}
                  onCommitComponentMove={splitCanvas.onCommitComponentMove}
                  onRotateComponent={splitCanvas.onRotateComponent}
                  onDuplicateComponent={splitCanvas.onDuplicateComponent}
                  onDeleteSelected={splitCanvas.onDeleteSelected}
                  onDropNewComponent={splitCanvas.onDropNewComponent}
                  onAddWire={splitCanvas.onAddWire}
                  onUpdateWireWaypoints={splitCanvas.onUpdateWireWaypoints}
                  onCommitWireEdit={splitCanvas.onCommitWireEdit}
                  onInteractivePress={onInteractivePress}
                  onInteractiveToggle={onInteractiveToggle}
                  onSetSelectorPosition={splitCanvas.onSetSelectorPosition}
                  onUpdateComponent={splitCanvas.onUpdateComponent}
                  onOpenPlcIde={splitCanvas.onOpenPlcIde}
                />
              </div>
            </div>
            )}

            {/* OB1 PROGRAMMING BLOCK VIEW */}
            {centralTab === 'ob1' && (
              <>
                {/* TIA PORTAL LADDER FAVORITES SHORTCUT BAR */}
                {activeLang === 'lad' && (
                  <div className="px-3 py-1 bg-slate-900/95 border-b border-slate-800 flex items-center gap-1.5 flex-wrap text-[11px] font-mono shrink-0">
                    <span className="text-[10px] text-teal-400 font-bold mr-1">OB1 Favorites:</span>
                    <button
                      type="button"
                      onClick={() => handleAddContactToSelectedRung('NO', false)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 cursor-pointer font-bold"
                      title="إدراج تلامس مفتوح NO"
                    >
                      --| |--
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddContactToSelectedRung('NC', false)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 cursor-pointer font-bold"
                      title="إدراج تلامس مغلق NC"
                    >
                      --|/|--
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddContactToSelectedRung('NO', true)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 cursor-pointer font-bold"
                      title="فتح فرع توازي Open branch"
                    >
                      └| |┘
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCoilOnSelectedRung('COIL')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 cursor-pointer font-bold"
                      title="إدراج ملف خرج Coil"
                    >
                      --( )--
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCoilOnSelectedRung('SET')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 cursor-pointer font-bold"
                      title="تثبيت الخرج SET"
                    >
                      --(S)--
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCoilOnSelectedRung('RESET')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-rose-300 cursor-pointer font-bold"
                      title="إلغاء تثبيت الخرج RESET"
                    >
                      --(R)--
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCoilOnSelectedRung('TON')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-purple-300 cursor-pointer font-bold"
                      title="تايمر TON"
                    >
                      [TON]
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCoilOnSelectedRung('CTU')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-300 cursor-pointer font-bold"
                      title="عداد CTU"
                    >
                      [CTU]
                    </button>
                    <button
                      type="button"
                      onClick={handleAddRung}
                      className="px-2 py-0.5 rounded bg-teal-600/30 hover:bg-teal-600/50 border border-teal-500/50 text-teal-200 cursor-pointer font-bold"
                    >
                      + Insert Network
                    </button>
                  </div>
                )}

                {/* LIVE SIMULATION MONITOR & BOOL TAG TOGGLES + STATUS DIAGNOSTICS LOG */}
                <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center gap-3 text-[10px] font-mono shrink-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-slate-400 font-bold">
                      {isSimulationMode ? 'SIMULATION (تبديل المداخل/العلامات):' : 'MONITOR DI:'}
                    </span>
                    {plcTags.filter(isTagToggleable).map((tag) => {
                      const norm = normalizePlcAddress(tag.address);
                      const high =
                        isRunning &&
                        (/^I/.test(norm)
                          ? Boolean(plcMem?.inputs[norm])
                          : Boolean(plcMem?.markers[norm]));
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            if (!isSimulationMode) {
                              handleSwitchEditorMode('simulation');
                            }
                            handleToggleSimBit(tag.address);
                          }}
                          title={`${tag.name} (${tag.address}) — اضغط لتبديل ON / OFF`}
                          className={`px-2 py-0.5 rounded border cursor-pointer tabular-nums transition-all ${
                            high
                              ? 'bg-emerald-500 text-black border-emerald-300 font-bold shadow-[0_0_8px_rgba(16,185,129,0.4)]'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-sky-500'
                          }`}
                        >
                          {tag.name} ({tag.address}) {high ? 'ON' : 'OFF'}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-slate-400 font-bold">DO:</span>
                    {outLabels.map((lbl, idx) => {
                      const ch = `Q${idx}`;
                      const high = isRunning && Boolean(plcMem?.outputs[ch]);
                      return (
                        <span
                          key={lbl}
                          className={`px-1.5 py-0.5 rounded border tabular-nums ${
                            high
                              ? 'bg-sky-500 text-black border-sky-300 font-bold'
                              : 'bg-slate-800 text-slate-500 border-slate-700'
                          }`}
                        >
                          {lbl}
                        </span>
                      );
                    })}
                  </div>

                  <span className="text-[10px] text-emerald-400/90 font-sans mr-auto">
                    ✓ محفوظ محلياً
                  </span>
                </div>

                {/* DIAGNOSTIC / STATUS WARNING BANNER */}
                {diagnostics.some((d) => d.severity !== 'info') && (
                  <div className="px-3 py-1.5 bg-amber-950/45 border-b border-amber-700/50 flex flex-col gap-1 text-[11px] shrink-0 max-h-24 overflow-y-auto">
                    {diagnostics
                      .filter((d) => d.severity !== 'info')
                      .map((d) => (
                        <div
                          key={d.id}
                          className={`flex items-center gap-1.5 ${
                            d.severity === 'error' ? 'text-rose-300 font-semibold' : 'text-amber-300'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{d.message}</span>
                        </div>
                      ))}
                  </div>
                )}

                {/* MAIN LADDER NETWORKS / FBD / ST WORKSPACE */}
                {activeLang === 'lad' ? (
                  <PlcNetworksEditor
                    plcId={activeComp.id}
                    program={draftProg}
                    tags={plcTags}
                    diagnostics={diagnostics}
                    plcMem={plcMem}
                    isSimulationActive={isRunning && monitoringOnline}
                    classicSheet={classicSheet}
                    selectedRungId={targetRungId}
                    selectedNode={selectedNode}
                    quickOperands={quickOperands}
                    onSelectRung={setSelectedRungId}
                    onSelectNode={setSelectedNode}
                    onUpdateProgram={applyProgram}
                    onAddNetwork={handleAddRung}
                    onAddElementToRung={handleAddContactToRungId}
                    onMoveRung={handleMoveRung}
                  />
                ) : (
                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-950/90 text-slate-100">

            {/* TAB: FBD LOGIC GATES */}
            {activeLang === 'fbd' && (
              <div className="max-w-5xl mx-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-300">
                    مخطط البوابات المنطقية والكتل الوظيفية (FBD Logic)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FBD_TYPES.map((bt) => (
                      <button
                        key={bt}
                        type="button"
                        onClick={() => {
                          const nextIdx = draftProg.fbdBlocks.length + 1;
                          const blk: FbdBlock = {
                            id: `B${nextIdx}`,
                            type: bt,
                            in1: in0,
                            in2: bt === 'NOT' ? undefined : in1,
                            outputTag: brandInfo.outLabels[Math.min(3, nextIdx - 1)] ?? out0,
                            preset: bt === 'TON' || bt === 'TOF' ? 3 : bt === 'CTU' ? 5 : undefined,
                          };
                          applyProgram({ ...draftProg, fbdBlocks: [...draftProg.fbdBlocks, blk] });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono text-slate-200 cursor-pointer"
                      >
                        + {bt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {draftProg.fbdBlocks.map((b) => {
                    const high = isRunning && Boolean(plcMem?.blockOut?.[b.id]);
                    return (
                      <div
                        key={b.id}
                        className={`p-3 rounded-xl border ${
                          high
                            ? 'border-emerald-500/70 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-900/70'
                        }`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
                          <span className="font-mono text-xs font-bold text-amber-300">
                            {b.id} · {b.type}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applyProgram({
                                ...draftProg,
                                fbdBlocks: draftProg.fbdBlocks.filter((x) => x.id !== b.id),
                              })
                            }
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">IN1</span>
                            <input
                              type="text"
                              value={b.in1}
                              onChange={(e) =>
                                applyProgram({
                                  ...draftProg,
                                  fbdBlocks: draftProg.fbdBlocks.map((x) =>
                                    x.id === b.id ? { ...x, in1: e.target.value } : x
                                  ),
                                })
                              }
                              className="w-24 bg-slate-800 text-center font-mono rounded border border-slate-700 px-1 py-0.5"
                            />
                          </div>
                          {b.type !== 'NOT' && (
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-slate-400">IN2</span>
                              <input
                                type="text"
                                value={b.in2 ?? ''}
                                onChange={(e) =>
                                  applyProgram({
                                    ...draftProg,
                                    fbdBlocks: draftProg.fbdBlocks.map((x) =>
                                      x.id === b.id ? { ...x, in2: e.target.value } : x
                                    ),
                                  })
                                }
                                className="w-24 bg-slate-800 text-center font-mono rounded border border-slate-700 px-1 py-0.5"
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-slate-400">OUT</span>
                            <input
                              type="text"
                              value={b.outputTag ?? ''}
                              onChange={(e) =>
                                applyProgram({
                                  ...draftProg,
                                  fbdBlocks: draftProg.fbdBlocks.map((x) =>
                                    x.id === b.id ? { ...x, outputTag: e.target.value } : x
                                  ),
                                })
                              }
                              className="w-24 bg-slate-800 text-center font-mono text-sky-400 rounded border border-slate-700 px-1 py-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB: ST / IL */}
            {activeLang === 'st' && (
              <div className="max-w-4xl mx-auto space-y-3 h-full flex flex-col">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs font-semibold text-slate-300">
                    النص المهيكل وقائمة الأوامر ({stValidation.detectedDialect})
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleExportSt}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-400" />
                      تصدير ST (.st)
                    </button>
                    <button
                      type="button"
                      onClick={handleExportArduino}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-400" />
                      تصدير Arduino (.ino)
                    </button>
                    <button
                      type="button"
                      onClick={handleWebSerialUpload}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 text-sky-200 border border-sky-500/50 text-xs font-bold cursor-pointer"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      تحميل إلى PLC عبر USB Serial
                    </button>
                    <button
                      type="button"
                      onClick={() => applyProgram(draftProg, 'تم تحميل الكود للـ PLC')}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      تفعيل المحاكاة
                    </button>
                  </div>
                </div>
                <textarea
                  dir="ltr"
                  value={draftProg.stCode}
                  onChange={(e) => setDraftProg({ ...draftProg, stCode: e.target.value })}
                  spellCheck={false}
                  className="w-full h-[500px] min-h-[450px] p-4 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs text-slate-100 focus:outline-none focus:border-sky-500 shadow-inner resize-y"
                />
                {!stValidation.ok && (
                  <div className="p-2 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs">
                    {stValidation.error}
                  </div>
                )}
              </div>
            )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* LEFT PANEL: TIA PORTAL PROJECT TREE + LIVE HMI TOUCH & I/O SIMULATOR */}
          {projectTreeOpen && (
            <aside className="w-full lg:w-76 shrink-0 border-t lg:border-t-0 lg:border-r border-slate-800 bg-slate-900/90 overflow-hidden flex flex-col">
              {/* Top Switcher Tabs: Project Tree vs HMI & I/O */}
              <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/80 text-[11px] font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => setLeftNavTab('project_tree')}
                  className={`py-2 px-2 border-b-2 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    leftNavTab === 'project_tree'
                      ? 'border-teal-400 text-teal-300 bg-slate-900'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>شجرة المشروع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftNavTab('hmi')}
                  className={`py-2 px-2 border-b-2 flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    leftNavTab === 'hmi'
                      ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>شاشة HMI والمداخل</span>
                </button>
              </div>

              {leftNavTab === 'project_tree' ? (
                <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
                  {/* Tree Search Filter */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-2" />
                    <input
                      type="text"
                      value={treeSearch}
                      onChange={(e) => setTreeSearch(e.target.value)}
                      placeholder="بحث في شجرة المشروع..."
                      className="w-full pr-8 pl-2 py-1.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Project Root */}
                  <div className="space-y-1 font-sans">
                    <div className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-slate-800/70 text-white font-bold">
                      <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">Abdulqaher_Automation</span>
                    </div>

                    {/* PLC_1 Node */}
                    <div className="pr-3 space-y-1 border-r border-slate-800 mr-2">
                      <div className="flex items-center justify-between px-1.5 py-1 rounded bg-slate-950/60 text-teal-300 font-bold text-[11px]">
                        <div className="flex items-center gap-1.5 truncate">
                          <Cpu className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                          <span className="truncate font-mono">PLC_1 [{brandInfo.modelCode}]</span>
                        </div>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isCpuRun ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                      </div>

                      <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                        {(!treeSearch || 'device configuration إعداد الجهاز'.includes(treeSearch.toLowerCase())) && (
                          <button
                            type="button"
                            onClick={() => setCentralTab('device')}
                            className={`w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] cursor-pointer transition-colors ${
                              centralTab === 'device'
                                ? 'bg-teal-600/25 text-teal-200 border border-teal-500/40 font-bold'
                                : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <HardDrive className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                            <span className="truncate">Device configuration</span>
                          </button>
                        )}

                        {(!treeSearch || 'online diagnostics التشخيص'.includes(treeSearch.toLowerCase())) && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectorTab('diagnostics');
                              setInspectorOpen(true);
                              setCentralTab('device');
                            }}
                            className="w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
                          >
                            <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">Online & diagnostics</span>
                          </button>
                        )}

                        {/* Program Blocks Folder */}
                        <div className="pt-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-semibold text-slate-400">
                            <Folder className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>Program blocks</span>
                          </div>
                          <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveBlockId('OB1');
                                setCentralTab('ob1');
                              }}
                              className={`w-full text-right flex items-center justify-between px-2 py-1.5 rounded text-[11px] cursor-pointer transition-colors ${
                                centralTab === 'ob1' && activeBlockId === 'OB1'
                                  ? 'bg-sky-600/30 text-white border border-sky-500/50 font-bold'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <FileCode className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                <span className="font-mono">Main [OB1]</span>
                              </div>
                              <span className="text-[9px] font-mono text-sky-300 bg-sky-950 px-1 rounded">
                                {activeLang.toUpperCase()}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* PLC Tags Folder */}
                        <div className="pt-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-semibold text-slate-400">
                            <Folder className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>PLC tags</span>
                          </div>
                          <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                            <button
                              type="button"
                              onClick={() => setCentralTab('tags')}
                              className={`w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] cursor-pointer transition-colors ${
                                centralTab === 'tags'
                                  ? 'bg-amber-600/25 text-amber-200 border border-amber-500/40 font-bold'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <Table className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>Default tag table</span>
                            </button>
                          </div>
                        </div>

                        {/* Watch & Force Tables Folder */}
                        <div className="pt-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-semibold text-slate-400">
                            <Folder className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>Watch and force tables</span>
                          </div>
                          <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                            <button
                              type="button"
                              onClick={() => setCentralTab('watch')}
                              className={`w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] cursor-pointer transition-colors ${
                                centralTab === 'watch'
                                  ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40 font-bold'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>Watch table_1</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* HMI_1 Node */}
                      <div className="pt-2 space-y-0.5">
                        <div className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-slate-950/60 text-cyan-300 font-bold text-[11px]">
                          <Monitor className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="truncate font-mono">HMI_1 [TP700 Comfort]</span>
                        </div>
                        <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                          <button
                            type="button"
                            onClick={() => setLeftNavTab('hmi')}
                            className="w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] text-cyan-200 hover:bg-cyan-950/40 border border-cyan-800/40 cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span>فتح شاشة اللمس والمداخل HMI</span>
                          </button>
                        </div>
                      </div>

                      {/* Settings Node inside Project Tree */}
                      {(!treeSearch || 'settings الإعدادات الاتصال المستخدم'.includes(treeSearch.toLowerCase())) && (
                        <div className="pt-2 space-y-0.5">
                          <div className="flex items-center gap-1.5 px-1.5 py-1 text-[11px] font-semibold text-slate-400">
                            <Folder className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>Settings & Communication</span>
                          </div>
                          <div className="pr-3 space-y-0.5 border-r border-slate-800 mr-1.5">
                            <button
                              type="button"
                              onClick={() => setCentralTab('settings')}
                              className={`w-full text-right flex items-center gap-1.5 px-2 py-1.5 rounded text-[11px] cursor-pointer transition-colors ${
                                centralTab === 'settings'
                                  ? 'bg-sky-600/25 text-sky-200 border border-sky-500/40 font-bold'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              <Settings className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              <span>الإعدادات والاتصال (Settings)</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Hardware Diagnostics Summary inside Tree */}
                  <div className="mt-4 p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-[10.5px]">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>المراقبة الحية:</span>
                      <span className={monitoringOnline && simState.running ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                        {monitoringOnline && simState.running ? 'ONLINE 👓' : 'OFFLINE'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>دورات المسح:</span>
                      <span className="font-mono text-white tabular-nums">{plcMem?.scanCount ?? 0}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Simulated 7" HMI Touch Panel */}
          <div className="rounded-xl border border-cyan-500/40 bg-slate-950 p-3 space-y-2.5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Monitor className="w-4 h-4" />
                <span>شاشة اللمس HMI Touch</span>
              </div>
              <span className="font-mono text-[10px] font-bold text-cyan-300">
                {simState.running ? (anyHmiPowered ? 'HMI ONLINE' : 'VIRTUAL') : 'STANDBY'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onToggleHmiBit('M0')}
                className={`py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  hmiBits['M0']
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                M0 تشغيل
              </button>
              <button
                type="button"
                onClick={() => onToggleHmiBit('M1')}
                className={`py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  hmiBits['M1']
                    ? 'bg-rose-600 text-white border-rose-400 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                M1 إيقاف
              </button>
              <button
                type="button"
                onClick={() => onToggleHmiBit('M2')}
                className={`py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                  hmiBits['M2']
                    ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                M2 نبضة
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] font-mono tabular-nums">
              <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">T0.ET:</span>
                <span className={plcMem?.timers.T0?.q ? 'text-emerald-400 font-bold' : 'text-sky-300'}>
                  {(plcMem?.timers.T0?.et ?? 0).toFixed(1)}s
                </span>
              </div>
              <div className="px-2 py-1 rounded bg-slate-900 border border-slate-800 flex justify-between">
                <span className="text-slate-400">C0.CV:</span>
                <span className={plcMem?.counters.C0?.q ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                  {plcMem?.counters.C0?.cv ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Analog Load Cell / Weight Sensor & Shackle Counter Simulator */}
          {(typeof activeComp.props.initialAnalog === 'number' ||
            draftProg.rungs.some(
              (r) =>
                r.contacts.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI') ||
                r.orBranch?.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI')
            )) &&
            onSetPlcAnalog &&
            (() => {
              const aiMin = activeComp.props.analogMin ?? 400;
              const aiMax = activeComp.props.analogMax ?? 900;
              const aiUnit = activeComp.props.analogUnit ?? 'g';
              const aiVal =
                simState.interactive.plcAnalogInputs?.[activeComp.id] ??
                activeComp.props.initialAnalog ??
                600;
              const ctuRung = draftProg.rungs.find((r) => r.coil.kind === 'CTU');
              const ctuPv = ctuRung?.coil.preset ?? 216;
              const ctuCur = plcMem?.counters.C0?.cv ?? 0;

              return (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-amber-500/20 pb-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Gauge className="w-4 h-4" />
                      <span>{activeComp.props.analogLabel ?? 'خلية الوزن AI0'}</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-white bg-amber-600/40 px-2 py-0.5 rounded tabular-nums">
                      {aiVal} {aiUnit}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={aiMin}
                    max={aiMax}
                    step={5}
                    value={aiVal}
                    onChange={(e) => onSetPlcAnalog(activeComp.id, Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />

                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    {(aiMax >= 1400
                      ? [
                          { val: 500, lbl: 'حوض 500 (450-549)' },
                          { val: 600, lbl: 'حوض 600 (550-650)' },
                          { val: 700, lbl: 'حوض 700 (651-750)' },
                          { val: 800, lbl: 'حوض 800 (751-850)' },
                          { val: 900, lbl: 'حوض 900 (851-950)' },
                          { val: 1000, lbl: 'حوض 1000 (951-1050)' },
                          { val: 1100, lbl: 'حوض 1100 (1051-1150)' },
                          { val: 1200, lbl: 'حوض 1200 (1151-1250)' },
                          { val: 1300, lbl: 'حوض 1300 (1251-1350)' },
                          { val: 1400, lbl: 'حوض 1400 (1351-1450)' },
                        ]
                      : [
                          { val: 500, lbl: 'حوض 500 (450-549)' },
                          { val: 600, lbl: 'حوض 600 (550-650)' },
                          { val: 700, lbl: 'حوض 700 (651-750)' },
                          { val: 800, lbl: 'حوض 800 (751-850)' },
                        ]
                    ).map((bin) => (
                      <button
                        key={bin.val}
                        type="button"
                        onClick={() => onSetPlcAnalog(activeComp.id, bin.val)}
                        className={`py-1 px-1.5 rounded border text-center cursor-pointer transition-all ${
                          Math.abs(aiVal - bin.val) <= 50
                            ? 'bg-amber-500 text-black border-amber-300 font-bold'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {bin.lbl}
                      </button>
                    ))}
                  </div>

                  {ctuRung && (
                    <div className="pt-2 border-t border-amber-500/20 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-300">عداد المعالق (Shackles):</span>
                        <span className="font-bold text-emerald-300 tabular-nums">
                          {ctuCur} / {ctuPv}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${Math.min(100, (ctuCur / Math.max(1, ctuPv)) * 100)}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={!simState.running}
                        onClick={() => {
                          onToggleForcedInput(activeComp.id, 'I2');
                          window.setTimeout(() => onToggleForcedInput(activeComp.id, 'I2'), 90);
                        }}
                        className="w-full py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/45 border border-emerald-500/50 text-emerald-200 text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                      >
                        مرور معلق تالي على خلية الوزن (+1)
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* Interactive Field Switches & Sensors in Circuit */}
          {fieldInputComps.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-300">
                مفاتيح وحساسات الدائرة:
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {fieldInputComps.map((fc) => {
                  const isMomentary = fc.type === 'pushbutton_no' || fc.type === 'pushbutton_nc';
                  const isOn = isMomentary
                    ? Boolean(simState.interactive.pressedButtons[fc.id])
                    : fc.type === 'selector_switch'
                    ? (simState.interactive.selectorPositions[fc.id] ?? 0) === 1
                    : fc.type === 'estop_nc'
                    ? !Boolean(simState.interactive.pressedButtons[fc.id])
                    : Boolean(simState.interactive.switches[fc.id]);
                  return (
                    <button
                      key={fc.id}
                      type="button"
                      disabled={!simState.running}
                      onMouseDown={() => isMomentary && onInteractivePress(fc.id, true)}
                      onMouseUp={() => isMomentary && onInteractivePress(fc.id, false)}
                      onMouseLeave={() => isMomentary && isOn && onInteractivePress(fc.id, false)}
                      onClick={() => !isMomentary && onInteractiveToggle(fc.id)}
                      className={`p-1.5 rounded-lg border text-right text-[10px] transition-all disabled:opacity-45 cursor-pointer ${
                        isOn
                          ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <div className="font-mono font-bold">{fc.tag}</div>
                      <div className="truncate text-[9.5px] opacity-85">{fc.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct PLC Input Force / Test Buttons */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span>اختبار مداخل PLC مباشرة:</span>
              <span className="font-mono text-[9px] text-slate-500 tabular-nums">
                Scans: {plcMem?.scanCount ?? 0}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
              {brandInfo.inLabels.map((lbl, idx) => {
                const ch = `I${idx}`;
                const liveHigh = isPowered && Boolean(plcMem?.inputs[ch]);
                const forced = Boolean(forcedMap[ch]);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onToggleForcedInput(activeComp.id, ch)}
                    className={`py-1.5 px-1 rounded-lg border font-bold transition-all cursor-pointer ${
                      liveHigh || forced
                        ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {lbl} {liveHigh ? '●' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Outputs Monitor */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="text-[11px] font-bold text-slate-300">مخارج الـ PLC الحية (Outputs):</div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
              {outLabels.map((lbl, idx) => {
                const ch = `Q${idx}`;
                const on = isRunning && Boolean(plcMem?.outputs[ch]);
                return (
                  <div
                    key={lbl}
                    className={`py-2 px-2.5 rounded-lg border flex items-center justify-between transition-all ${
                      on
                        ? 'bg-sky-500/25 text-sky-300 border-sky-400'
                        : 'bg-slate-800/80 text-slate-500 border-slate-800'
                    }`}
                  >
                    <span className="font-bold">{lbl}</span>
                    <span className="text-[10px] font-bold">{on ? 'ON' : 'OFF'}</span>
                  </div>
                );
              })}
            </div>
          </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* BOTTOM TIA PORTAL INSPECTOR WINDOW */}
        <TiaInspectorWindow
          activeTab={inspectorTab}
          setActiveTab={setInspectorTab}
          compileLogs={compileLogs}
          diagnostics={diagnostics}
          brandInfo={brandInfo}
          isCpuRun={isCpuRun}
          plcMem={plcMem}
          isOpen={inspectorOpen}
          setIsOpen={setInspectorOpen}
        />
      </div>
    </div>
  );
};
