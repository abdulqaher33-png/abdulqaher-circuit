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
  Workflow,
  Zap,
} from 'lucide-react';
import {
  FbdBlock,
  FbdBlockType,
  LadderCoilKind,
  LadderContact,
  LadderContactKind,
  LadderRung,
  PlcBrandId,
  PlcProgram,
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
  getDefaultPlcProgram,
  getPlcBrandOutLabels,
  inferBrandFromType,
  normalizePlcAddress,
  validatePlcStCode,
} from '../engine/plcEngine';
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
}

type SelectedLadderNode =
  | { rungId: string; section: 'main' | 'or'; contactId: string }
  | { rungId: string; section: 'coil' };

const CONTACT_LABELS: Record<LadderContactKind, string> = {
  NO: 'تلامس مفتوح NO (—| |—)',
  NC: 'تلامس مغلق NC (—|/|—)',
  P_EDGE: 'جبهة صاعدة P_Trig (—|P|—)',
  TIMER_Q: 'تلامس مؤقت T.Q (—|T|—)',
  CTR_Q: 'تلامس عداد C.Q (—|C|—)',
  GT_AI: 'مقارنة أكبر AI >',
  LT_AI: 'مقارنة أصغر AI <',
};

const COIL_LABELS: Record<LadderCoilKind, string> = {
  COIL: 'ملف خرج —( )—',
  SET: 'تثبيت —(S)—',
  RESET: 'إلغاء تثبيت —(R)—',
  TON: 'تايمر تأخير تشغيل [TON]',
  TOF: 'تايمر تأخير إيقاف [TOF]',
  CTU: 'عداد تصاعدي [CTU]',
  CTR_RESET: 'تصفير العداد [C_RST]',
};

const FBD_TYPES: FbdBlockType[] = ['AND', 'OR', 'XOR', 'NOT', 'SR', 'TON', 'TOF', 'CTU'];

function ClassicContactSvg({
  kind,
  wireInHot,
  wireOutHot,
  classicSheet,
}: {
  kind: LadderContactKind;
  wireInHot: boolean;
  wireOutHot: boolean;
  classicSheet: boolean;
}) {
  const passColor = classicSheet ? '#dc2626' : '#10b981';
  const deadColor = classicSheet ? '#334155' : '#64748b';
  const leftStroke = wireInHot ? passColor : deadColor;
  const rightStroke = wireOutHot ? passColor : deadColor;
  const plateStroke = wireOutHot ? passColor : wireInHot ? (classicSheet ? '#0f172a' : '#cbd5e1') : deadColor;

  return (
    <svg viewBox="0 0 64 30" className="w-16 h-7 shrink-0">
      {/* Left lead */}
      <line x1={0} y1={15} x2={21} y2={15} stroke={leftStroke} strokeWidth={2.4} />
      {/* Right lead */}
      <line x1={43} y1={15} x2={64} y2={15} stroke={rightStroke} strokeWidth={2.4} />
      {/* Classic IEC / Ladder contact vertical bars */}
      <line x1={21} y1={4} x2={21} y2={26} stroke={plateStroke} strokeWidth={2.6} />
      <line x1={43} y1={4} x2={43} y2={26} stroke={plateStroke} strokeWidth={2.6} />
      {kind === 'NC' && (
        <line x1={16} y1={25} x2={48} y2={5} stroke={wireOutHot ? passColor : '#d97706'} strokeWidth={2.2} />
      )}
      {kind === 'P_EDGE' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0284c7">
          P
        </text>
      )}
      {kind === 'TIMER_Q' && (
        <text x={32} y={19} textAnchor="middle" fontSize={10} fontWeight={800} fill="#7c3aed">
          T
        </text>
      )}
      {kind === 'CTR_Q' && (
        <text x={32} y={19} textAnchor="middle" fontSize={10} fontWeight={800} fill="#d97706">
          C
        </text>
      )}
      {kind === 'GT_AI' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#059669">
          ≥
        </text>
      )}
      {kind === 'LT_AI' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0284c7">
          ≤
        </text>
      )}
    </svg>
  );
}

function ClassicCoilSvg({
  kind,
  energized,
  classicSheet,
}: {
  kind: LadderCoilKind;
  energized: boolean;
  classicSheet: boolean;
}) {
  const hotStroke = classicSheet ? '#dc2626' : '#38bdf8';
  const idleStroke = classicSheet ? '#1e293b' : '#94a3b8';
  const stroke = energized ? hotStroke : idleStroke;

  if (kind === 'TON' || kind === 'TOF' || kind === 'CTU' || kind === 'CTR_RESET') {
    return (
      <svg viewBox="0 0 70 32" className="w-[70px] h-8 shrink-0">
        <line x1={0} y1={16} x2={11} y2={16} stroke={stroke} strokeWidth={2.4} />
        <line x1={59} y1={16} x2={70} y2={16} stroke={stroke} strokeWidth={2.4} />
        <rect
          x={11}
          y={4}
          width={48}
          height={24}
          rx={3}
          fill={
            energized
              ? classicSheet
                ? 'rgba(220,38,38,0.12)'
                : 'rgba(56,189,248,0.18)'
              : classicSheet
              ? '#f8fafc'
              : '#0f172a'
          }
          stroke={stroke}
          strokeWidth={2}
        />
        <text x={35} y={20} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={stroke}>
          {kind === 'CTR_RESET' ? 'RST' : kind}
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 32" className="w-16 h-8 shrink-0">
      <line x1={0} y1={16} x2={18} y2={16} stroke={stroke} strokeWidth={2.4} />
      <line x1={46} y1={16} x2={64} y2={16} stroke={stroke} strokeWidth={2.4} />
      {/* Classic relay coil circle / IEC parentheses */}
      <circle
        cx={32}
        cy={16}
        r={12}
        fill={
          energized
            ? classicSheet
              ? 'rgba(220,38,38,0.16)'
              : 'rgba(16,185,129,0.2)'
            : 'transparent'
        }
        stroke={stroke}
        strokeWidth={2.2}
      />
      {kind === 'SET' && (
        <text x={32} y={20} textAnchor="middle" fontSize={11} fontWeight={800} fill="#10b981">
          S
        </text>
      )}
      {kind === 'RESET' && (
        <text x={32} y={20} textAnchor="middle" fontSize={11} fontWeight={800} fill="#ef4444">
          R
        </text>
      )}
    </svg>
  );
}

export const PlcWorkspaceView: React.FC<PlcWorkspaceViewProps> = ({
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

  useEffect(() => {
    if (activeComp) {
      const next = activeComp.props.plcProgram
        ? clonePlcProgram(activeComp.props.plcProgram)
        : getDefaultPlcProgram('latch_motor');
      setDraftProg(next);
      setSelectedRungId(next.rungs[0]?.id ?? '');
      setSelectedNode(null);
    }
  }, [activeComp?.id, activeComp?.props.plcProgram]);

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
    window.setTimeout(() => setNotice(null), 2200);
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
  const plcMem = compRuntime?.plcMemory;
  const hasPowerWiring = wires.some(
    (w) =>
      (w.fromComponentId === activeComp.id && (w.fromTerminalId === 'L+' || w.fromTerminalId === 'M')) ||
      (w.toComponentId === activeComp.id && (w.toTerminalId === 'L+' || w.toTerminalId === 'M'))
  );
  const isPowered = simState.running && Boolean(compRuntime?.energized);
  const needsPowerBanner = (!hasPowerWiring && Boolean(onAutoPowerPlc)) || (simState.running && !isPowered);
  const isCpuRun =
    activeComp.props.runMode !== false && activeComp.props.runMode !== 'stop';
  const isRunning = isPowered && isCpuRun;
  const forcedMap = simState.interactive.plcForcedInputs?.[activeComp.id] ?? {};
  const hmiBits = simState.interactive.hmiBits ?? {};
  const anyHmiPowered = hmiComps.some((h) => Boolean(simState.components[h.id]?.energized));

  const usedTimerIds = new Set(
    draftProg.rungs
      .filter((r) => r.coil.kind === 'TON' || r.coil.kind === 'TOF')
      .map((r) => normalizePlcAddress(r.coil.operand).slice(0, 2))
  );
  const nextFreeTimer = ['T0', 'T1', 'T2', 'T3'].find((t) => !usedTimerIds.has(t)) ?? 'T0';

  const usedCounterIds = new Set(
    draftProg.rungs
      .filter((r) => r.coil.kind === 'CTU')
      .map((r) => normalizePlcAddress(r.coil.operand).slice(0, 2))
  );
  const nextFreeCounter = ['C0', 'C1', 'C2', 'C3'].find((c) => !usedCounterIds.has(c)) ?? 'C0';

  const targetRungId = draftProg.rungs.some((r) => r.id === selectedRungId)
    ? selectedRungId
    : draftProg.rungs[0]?.id ?? '';

  const applyProgram = (nextProg: PlcProgram, msg?: string) => {
    setDraftProg(nextProg);
    onUpdatePlcProgram(activeComp.id, nextProg, brandId);
    if (msg) showToast(msg);
  };

  const in0 = brandInfo.inLabels[0] ?? 'I0.0';
  const in1 = brandInfo.inLabels[1] ?? 'I0.1';
  const in2 = brandInfo.inLabels[2] ?? 'I0.2';
  const out0 = outLabels[0] ?? 'Q0.0';
  const out1 = outLabels[1] ?? 'Q0.1';
  const out2 = outLabels[2] ?? 'Q0.2';
  const out3 = outLabels[3] ?? 'Q0.3';

  const uid = () => `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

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

  const handleAddContactToSelectedRung = (kind: LadderContactKind, isOrBranch = false) => {
    if (!targetRungId) {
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
      if (r.id !== targetRungId) return r;
      const nc: LadderContact = {
        id: newId,
        kind,
        operand: defaultOperand,
        ...(kind === 'GT_AI' ? { compareVal: 550 } : kind === 'LT_AI' ? { compareVal: 650 } : {}),
      };
      if (isOrBranch) return { ...r, orBranch: [...(r.orBranch ?? []), nc] };
      return { ...r, contacts: [...r.contacts, nc] };
    });
    setSelectedNode({ rungId: targetRungId, section: isOrBranch ? 'or' : 'main', contactId: newId });
    applyProgram({ ...draftProg, rungs: updated });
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

  const quickOperands = [
    ...brandInfo.inLabels,
    ...outLabels,
    'M0',
    'M1',
    'M2',
    'M3',
    'T0',
    'T1',
    'C0',
  ];

  const isContactPassing = (c: LadderContact): boolean => {
    if (!isRunning || !plcMem) return false;
    if (c.kind === 'GT_AI') return (plcMem.words?.AI0 ?? 0) >= (c.compareVal ?? 50);
    if (c.kind === 'LT_AI') return (plcMem.words?.AI0 ?? 0) <= (c.compareVal ?? 50);
    const norm = normalizePlcAddress(c.operand);
    let raw = false;
    if (/^I[0-5]$/.test(norm)) raw = Boolean(plcMem.inputs[norm]);
    else if (/^Q([0-9]|1[01])$/.test(norm)) raw = Boolean(plcMem.outputs[norm]);
    else if (/^M[0-7]$/.test(norm)) raw = Boolean(plcMem.markers[norm]);
    else if (/^T[0-3]/.test(norm)) raw = Boolean(plcMem.timers[norm.slice(0, 2)]?.q);
    else if (/^C[0-3]/.test(norm)) raw = Boolean(plcMem.counters[norm.slice(0, 2)]?.q);
    if (c.kind === 'NC') return !raw;
    return raw;
  };

  const computeChainHotStates = (contacts: LadderContact[]): boolean[] => {
    const hot: boolean[] = [isRunning];
    for (let i = 0; i < contacts.length; i++) {
      hot.push(hot[i] && isContactPassing(contacts[i]));
    }
    return hot;
  };

  // Resolve currently selected contact or coil for the clean Inspector Bar
  const selectedRungObj = selectedNode
    ? draftProg.rungs.find((r) => r.id === selectedNode.rungId) ?? null
    : null;
  const selectedContactObj =
    selectedRungObj && selectedNode && selectedNode.section !== 'coil'
      ? (selectedNode.section === 'main'
          ? selectedRungObj.contacts
          : selectedRungObj.orBranch ?? []
        ).find((c) => c.id === selectedNode.contactId) ?? null
      : null;

  const updateSelectedContact = (patch: Partial<LadderContact>) => {
    if (!selectedNode || selectedNode.section === 'coil') return;
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== selectedNode.rungId) return r;
      if (selectedNode.section === 'main') {
        return {
          ...r,
          contacts: r.contacts.map((c) =>
            c.id === selectedNode.contactId ? { ...c, ...patch } : c
          ),
        };
      }
      return {
        ...r,
        orBranch: (r.orBranch ?? []).map((c) =>
          c.id === selectedNode.contactId ? { ...c, ...patch } : c
        ),
      };
    });
    applyProgram({ ...draftProg, rungs: updated });
  };

  const deleteSelectedContact = () => {
    if (!selectedNode || selectedNode.section === 'coil') return;
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== selectedNode.rungId) return r;
      if (selectedNode.section === 'main') {
        return { ...r, contacts: r.contacts.filter((c) => c.id !== selectedNode.contactId) };
      }
      return {
        ...r,
        orBranch: (r.orBranch ?? []).filter((c) => c.id !== selectedNode.contactId),
      };
    });
    setSelectedNode(null);
    applyProgram({ ...draftProg, rungs: updated });
  };

  const stValidation = validatePlcStCode(draftProg.stCode);

  return (
    <div dir="rtl" className="flex-1 h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* TOP PLC LAB HEADER BAR */}
      <div className="px-3 sm:px-4 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">
                  محرر دوائر الـ PLC (كلاسيك كنترول ولادار)
                </h2>
                <span className="text-xs font-mono font-semibold text-slate-300">
                  · {brandInfo.modelCode}
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                تخطيط كلاسيك كنترول تفاعلي لسريان التيار مع تقسيم شاشة التوصيل 2D ومحاكاة فورية
              </div>
            </div>
          </div>

          {plcComps.length > 1 && (
            <select
              value={activeComp.id}
              onChange={(e) => setSelectedCompId(e.target.value)}
              className="px-2 py-1 text-xs rounded-lg bg-slate-800 border border-slate-700 text-slate-100"
            >
              {plcComps.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tag} — {c.label}
                </option>
              ))}
            </select>
          )}

          <select
            disabled={simState.running}
            value={brandId}
            onChange={(e) => onUpdateComponentBrand(activeComp.id, e.target.value as PlcBrandId)}
            title="تغيير نوع وطراز الـ PLC"
            className="px-2 py-1 text-xs rounded-lg bg-slate-800 border border-slate-700 text-slate-200 disabled:opacity-50"
          >
            <option value="eaton_easy">Eaton easyE4 (إيتون)</option>
            <option value="siemens_s7_1200">Siemens S7-1200</option>
            <option value="siemens_logo_8">Siemens LOGO! 8</option>
            <option value="schneider_m221">Schneider M221</option>
            <option value="delta_dvp_fx">Delta / FX3U</option>
            <option value="ab_micro850">Allen-Bradley Micro850</option>
          </select>
        </div>

        {/* Simulation, Templates & Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {poultryTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(poultryTpl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/45 cursor-pointer whitespace-nowrap"
            >
              فرز الدواجن 216 معلق
            </button>
          )}
          {bottleTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(bottleTpl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-teal-600/20 hover:bg-teal-600/35 text-teal-200 border border-teal-500/40 cursor-pointer whitespace-nowrap"
            >
              تعبئة العبوات
            </button>
          )}
          {tankTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(tankTpl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 cursor-pointer whitespace-nowrap"
            >
              تعبئة خزان PLC
            </button>
          )}
          {eatonTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(eatonTpl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-600/20 hover:bg-red-600/35 text-red-200 border border-red-500/40 cursor-pointer whitespace-nowrap"
            >
              Eaton + HMI
            </button>
          )}
          {logicTpl && (
            <button
              type="button"
              onClick={() => onSelectTemplate(logicTpl)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 cursor-pointer whitespace-nowrap"
            >
              بوابات منطقية
            </button>
          )}

          <select
            value=""
            onChange={(e) => {
              const found = PLC_PROGRAM_PRESETS.find((p) => p.id === e.target.value);
              if (found) applyProgram(clonePlcProgram(found.program), `تم تحميل قالب: ${found.titleAr}`);
            }}
            className="px-2 py-1 text-xs rounded-lg bg-slate-800 border border-slate-700 text-slate-200"
          >
            <option value="" disabled>
              قوالب برامج جاهزة...
            </option>
            {PLC_PROGRAM_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleAr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onTogglePlcRunMode(activeComp.id)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap ${
              isCpuRun
                ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50'
                : 'bg-amber-600/25 text-amber-300 border-amber-500/50'
            }`}
          >
            {isCpuRun ? <Play className="w-3 h-3 fill-current" /> : <Square className="w-3 h-3 fill-current" />}
            CPU: {isCpuRun ? 'RUN' : 'STOP'}
          </button>

          {!simState.running ? (
            <button
              type="button"
              onClick={onStartSim}
              className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              تشغيل المحاكاة
            </button>
          ) : (
            <button
              type="button"
              onClick={onStopSim}
              className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              إيقاف المحاكاة
            </button>
          )}

          <button
            type="button"
            onClick={onResetSim}
            title="تصفير المؤقتات والعدادات"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onSwitchTo2d}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer whitespace-nowrap"
          >
            ملء اللوحة 2D
          </button>
        </div>
      </div>

      {/* LANGUAGE + CLASSIC CONTROL SHEET + SPLIT VIEW BAR */}
      <div className="px-3 sm:px-4 py-1.5 bg-slate-900/75 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => applyProgram({ ...draftProg, activeLanguage: 'lad' })}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeLang === 'lad'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            مخطط السلم (لادار LAD) · {draftProg.rungs.length}
          </button>

          <button
            type="button"
            onClick={() => applyProgram({ ...draftProg, activeLanguage: 'fbd' })}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeLang === 'fbd'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            بوابات منطقية (FBD) · {draftProg.fbdBlocks.length}
          </button>

          <button
            type="button"
            onClick={() => applyProgram({ ...draftProg, activeLanguage: 'st' })}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              activeLang === 'st'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            النص المهيكل (ST / IL)
          </button>

          <span className="h-4 w-px bg-slate-700 mx-1" />

          {splitCanvas && (
            <button
              type="button"
              onClick={() => setShowSplitCanvas((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                showSplitCanvas
                  ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <SplitSquareVertical className="w-3.5 h-3.5" />
              {showSplitCanvas ? 'إظهار الدائرة + اللادار معاً' : 'اللادار فقط'}
            </button>
          )}

          {activeLang === 'lad' && (
            <button
              type="button"
              onClick={() => setClassicSheet((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                classicSheet
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {classicSheet ? 'ورقة كلاسيك كنترول (بيضاء)' : 'الورقة الهندسية الداكنة'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {needsPowerBanner && (
            <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-lg bg-amber-950/70 border border-amber-700 text-amber-300 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>وحدة الـ PLC بدون تغذية 24V (L+ / M)</span>
              {onAutoPowerPlc && (
                <button
                  type="button"
                  onClick={() => onAutoPowerPlc(activeComp.id)}
                  className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-black font-bold text-[10px] cursor-pointer"
                >
                  توصيل 24V تلقائياً
                </button>
              )}
            </div>
          )}
          {notice && (
            <span className="text-[11px] text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {notice}
            </span>
          )}
        </div>
      </div>

      {/* MAIN 3-ZONE WORKBENCH */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* RIGHT TOOLBOX: CLASSIC CONTROL & LADDER ELEMENTS */}
        {activeLang === 'lad' && (
          <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-l border-slate-800 bg-slate-900/80 overflow-y-auto p-3 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-sky-300">رموز الكلاسيك واللادار</h3>
                <button
                  type="button"
                  onClick={handleAddRung}
                  className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  خط جديد
                </button>
              </div>
              <p className="text-[10px] text-slate-400">
                حدد خطاً من اللادار ثم أضف التلامس أو الملف:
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

            {/* CLASSIC CONTROL PATTERNS */}
            <div className="pt-3 border-t border-slate-800 space-y-1.5">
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
          </aside>
        )}

        {/* CENTER WORKSPACE: OPTIONAL SPLIT 2D BOARD + CLASSIC LADDER SCHEMATIC */}
        <div className="flex-1 flex flex-col overflow-hidden bg-slate-950">
          {/* SPLIT-SCREEN LIVE 2D SCHEMATIC / REALISTIC WIRING BOARD */}
          {showSplitCanvas && splitCanvas && (
            <div className="h-[40%] min-h-[220px] max-h-[380px] border-b border-slate-700 relative bg-slate-100 dark:bg-slate-950 shrink-0 flex flex-col">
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

          {/* LIVE MONITOR STRIP (I / Q / M STATUS LIKE CLASSIC PLC MONITOR) */}
          <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center gap-3 text-[10px] font-mono shrink-0">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 font-bold">MONITOR DI:</span>
              {brandInfo.inLabels.map((lbl, idx) => {
                const ch = `I${idx}`;
                const high = isPowered && Boolean(plcMem?.inputs[ch]);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => onToggleForcedInput(activeComp.id, ch)}
                    title="اضغط لاختبار أو تثبيت إشارة المدخل"
                    className={`px-1.5 py-0.5 rounded border cursor-pointer tabular-nums ${
                      high
                        ? 'bg-emerald-500 text-black border-emerald-300 font-bold'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    {lbl}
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

            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 font-bold">M:</span>
              {['M0', 'M1', 'M2', 'M3'].map((m) => {
                const high = isRunning ? Boolean(plcMem?.markers[m]) : Boolean(hmiBits[m]);
                return (
                  <span
                    key={m}
                    className={`px-1.5 py-0.5 rounded border tabular-nums ${
                      high
                        ? 'bg-purple-500 text-white border-purple-300 font-bold'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    {m}
                  </span>
                );
              })}
            </div>

            {(typeof activeComp.props.initialAnalog === 'number' ||
              draftProg.rungs.some(
                (r) =>
                  r.contacts.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI') ||
                  r.orBranch?.some((c) => c.kind === 'GT_AI' || c.kind === 'LT_AI')
              )) && (
              <div className="flex items-center gap-1">
                <span className="text-amber-400 font-bold">AI0:</span>
                <span className="px-1.5 py-0.5 rounded border border-amber-500/50 bg-amber-500/20 text-amber-200 font-bold tabular-nums">
                  {plcMem?.words?.AI0 ??
                    simState.interactive.plcAnalogInputs?.[activeComp.id] ??
                    activeComp.props.initialAnalog ??
                    0}
                  {activeComp.props.analogUnit ?? ''}
                </span>
              </div>
            )}
          </div>

          {/* SELECTED ELEMENT INSPECTOR BAR (KEEPS LADDER RUNG DRAWINGS CLEAN LIKE CLASSIC CONTROL) */}
          {activeLang === 'lad' && selectedRungObj && selectedNode && (
            <div className="px-3 py-1.5 bg-slate-900/95 border-b border-sky-500/40 flex flex-wrap items-center gap-2 text-xs shrink-0">
              <span className="font-bold text-sky-300">
                {selectedNode.section === 'coil' ? 'تحرير ملف الخرج:' : 'تحرير نقطة التلامس:'}
              </span>

              {selectedNode.section === 'coil' ? (
                <>
                  <select
                    value={selectedRungObj.coil.kind}
                    onChange={(e) => {
                      const updated = draftProg.rungs.map((r) =>
                        r.id === selectedRungObj.id
                          ? { ...r, coil: { ...r.coil, kind: e.target.value as LadderCoilKind } }
                          : r
                      );
                      applyProgram({ ...draftProg, rungs: updated });
                    }}
                    className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-100"
                  >
                    {Object.entries(COIL_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    list={`plc-ops-${activeComp.id}`}
                    value={selectedRungObj.coil.operand}
                    onChange={(e) => {
                      const updated = draftProg.rungs.map((r) =>
                        r.id === selectedRungObj.id
                          ? { ...r, coil: { ...r.coil, operand: e.target.value } }
                          : r
                      );
                      applyProgram({ ...draftProg, rungs: updated });
                    }}
                    className="w-24 text-center font-mono font-bold text-xs bg-slate-800 text-sky-300 rounded border border-slate-700 px-2 py-1"
                  />
                  {(selectedRungObj.coil.kind === 'TON' ||
                    selectedRungObj.coil.kind === 'TOF' ||
                    selectedRungObj.coil.kind === 'CTU') && (
                    <label className="flex items-center gap-1 text-[11px] text-slate-300">
                      <span>{selectedRungObj.coil.kind === 'CTU' ? 'الهدف (PV):' : 'الزمن (ث):'}</span>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={
                          selectedRungObj.coil.preset ??
                          (selectedRungObj.coil.kind === 'CTU' ? 5 : 3)
                        }
                        onChange={(e) => {
                          const updated = draftProg.rungs.map((r) =>
                            r.id === selectedRungObj.id
                              ? { ...r, coil: { ...r.coil, preset: Number(e.target.value) } }
                              : r
                          );
                          applyProgram({ ...draftProg, rungs: updated });
                        }}
                        className="w-16 text-center font-mono text-xs bg-slate-800 text-slate-100 rounded border border-slate-700 px-1.5 py-1"
                      />
                    </label>
                  )}
                </>
              ) : selectedContactObj ? (
                <>
                  <select
                    value={selectedContactObj.kind}
                    onChange={(e) =>
                      updateSelectedContact({ kind: e.target.value as LadderContactKind })
                    }
                    className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-100"
                  >
                    {Object.entries(CONTACT_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    list={`plc-ops-${activeComp.id}`}
                    value={selectedContactObj.operand}
                    onChange={(e) => updateSelectedContact({ operand: e.target.value })}
                    className="w-24 text-center font-mono font-bold text-xs bg-slate-800 text-amber-300 rounded border border-slate-700 px-2 py-1"
                  />
                  {(selectedContactObj.kind === 'GT_AI' ||
                    selectedContactObj.kind === 'LT_AI') && (
                    <label className="flex items-center gap-1 text-[11px] text-slate-300">
                      <span>القيمة:</span>
                      <input
                        type="number"
                        step={5}
                        value={selectedContactObj.compareVal ?? 50}
                        onChange={(e) =>
                          updateSelectedContact({ compareVal: Number(e.target.value) })
                        }
                        className="w-20 text-center font-mono text-xs bg-slate-800 text-emerald-300 rounded border border-slate-700 px-1.5 py-1"
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedContact({
                        kind: selectedContactObj.kind === 'NC' ? 'NO' : 'NC',
                      })
                    }
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                  >
                    قلب NO ↔ NC
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelectedContact}
                    className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900 border border-rose-700 text-[11px] text-rose-200 cursor-pointer"
                  >
                    حذف التلامس
                  </button>
                </>
              ) : null}
            </div>
          )}

          {/* MAIN SCROLLABLE CLASSIC CONTROL LADDER / FBD / ST CANVAS */}
          <div
            className={`flex-1 overflow-y-auto p-3 sm:p-4 ${
              activeLang === 'lad' && classicSheet
                ? 'bg-slate-50 text-slate-900 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px]'
                : 'bg-slate-950/90 text-slate-100'
            }`}
          >
            {activeLang === 'lad' && (
              <div className="max-w-5xl mx-auto space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className={`text-xs font-bold ${
                      classicSheet ? 'text-slate-700' : 'text-slate-300'
                    }`}
                  >
                    مخطط السلم الكلاسيكي (اضغط على أي نقطة تلامس أو ملف لتعديلها، واضغط مرتين لقلب NO ↔ NC)
                  </div>
                  <div className="flex items-center gap-2">
                    {draftProg.rungs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRungId('');
                          setSelectedNode(null);
                          applyProgram(
                            { ...draftProg, rungs: [] },
                            'تم مسح أسطر اللادار للبدء من الصفر'
                          );
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                          classicSheet
                            ? 'bg-white border-slate-300 text-slate-700 hover:border-rose-400 hover:text-rose-700'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-rose-700 hover:text-rose-300'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        مسح الأسطر
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddRung}
                      className="flex items-center gap-1 px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      إضافة خط تحكم
                    </button>
                  </div>
                </div>

                {draftProg.rungs.length === 0 ? (
                  <div
                    className={`p-8 rounded-xl border border-dashed text-center space-y-2 ${
                      classicSheet
                        ? 'border-slate-300 bg-white/80 text-slate-600'
                        : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    <Workflow className="w-8 h-8 mx-auto opacity-60" />
                    <p className="text-xs">
                      لا توجد خطوط تحكم بعد. أضف خطاً جديداً أو اختر دائرة كلاسيك كنترول من القائمة الجانبية.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`rounded-xl border overflow-hidden shadow-sm ${
                      classicSheet
                        ? 'border-slate-300 bg-white'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    {draftProg.rungs.map((rung, rIdx) => {
                      const isSelected = rung.id === targetRungId;
                      const mainHot = computeChainHotStates(rung.contacts);
                      const hasOr = Boolean(rung.orBranch && rung.orBranch.length > 0);
                      const orHot = hasOr ? computeChainHotStates(rung.orBranch!) : [false];
                      const mainOutHot = mainHot[mainHot.length - 1];
                      const orOutHot = hasOr && orHot[orHot.length - 1];
                      const coilHot = Boolean(
                        isRunning && (mainOutHot || orOutHot || plcMem?.rungEnergized?.[rung.id])
                      );
                      const wireHotColor = classicSheet ? 'bg-red-600' : 'bg-emerald-400';
                      const wireIdleColor = classicSheet ? 'bg-slate-400' : 'bg-slate-700';

                      return (
                        <div
                          key={rung.id}
                          onClick={() => setSelectedRungId(rung.id)}
                          className={`border-b last:border-b-0 transition-colors cursor-pointer ${
                            classicSheet
                              ? isSelected
                                ? 'border-slate-200 bg-sky-50/45'
                                : 'border-slate-200 hover:bg-slate-50/70'
                              : isSelected
                              ? 'border-slate-800 bg-slate-900'
                              : 'border-slate-800 hover:bg-slate-900/60'
                          }`}
                        >
                          {/* Rung Number & Editable Description */}
                          <div
                            className={`px-3 py-1 flex items-center justify-between gap-2 border-b ${
                              classicSheet ? 'border-slate-100 bg-slate-50/80' : 'border-slate-800/70 bg-slate-950/30'
                            }`}
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                              <span
                                className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums ${
                                  coilHot
                                    ? classicSheet
                                      ? 'bg-red-600 text-white'
                                      : 'bg-emerald-500 text-black'
                                    : isSelected
                                    ? 'bg-sky-600 text-white'
                                    : classicSheet
                                    ? 'bg-slate-200 text-slate-700'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {String(rIdx + 1).padStart(2, '0')}
                              </span>
                              <input
                                type="text"
                                value={rung.comment ?? ''}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const updated = draftProg.rungs.map((r) =>
                                    r.id === rung.id ? { ...r, comment: e.target.value } : r
                                  );
                                  applyProgram({ ...draftProg, rungs: updated });
                                }}
                                placeholder="وصف خط التحكم..."
                                className={`flex-1 bg-transparent text-xs focus:outline-none ${
                                  classicSheet
                                    ? 'text-slate-700 placeholder-slate-400 focus:text-slate-950'
                                    : 'text-slate-300 placeholder-slate-600 focus:text-white'
                                }`}
                              />
                            </div>
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleMoveRung(rIdx, -1)}
                                disabled={rIdx === 0}
                                className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30"
                                title="تحريك للأعلى"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveRung(rIdx, 1)}
                                disabled={rIdx === draftProg.rungs.length - 1}
                                className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30"
                                title="تحريك للأسفل"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedNode?.rungId === rung.id) setSelectedNode(null);
                                  applyProgram({
                                    ...draftProg,
                                    rungs: draftProg.rungs.filter((r) => r.id !== rung.id),
                                  });
                                }}
                                className="p-1 rounded hover:bg-rose-500/20 text-rose-500"
                                title="حذف الخط"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* CLASSIC CONTROL LADDER SCHEMATIC ROW (L+ RAIL -> WIRE -> CONTACTS/OR -> COIL -> 0V RAIL) */}
                          <div dir="ltr" className="px-3 py-2.5 flex items-stretch overflow-x-auto">
                            {/* +24V HOT BUS RAIL */}
                            <div
                              className={`w-2 shrink-0 rounded-xs flex flex-col items-center justify-center font-mono text-[7.5px] font-bold ${
                                isRunning
                                  ? classicSheet
                                    ? 'bg-red-600 text-white'
                                    : 'bg-emerald-500 text-black'
                                  : classicSheet
                                  ? 'bg-slate-700 text-white'
                                  : 'bg-slate-700 text-slate-300'
                              }`}
                            >
                              <span className="-rotate-90 whitespace-nowrap">+24V</span>
                            </div>

                            {/* Series + Parallel Classic Branches */}
                            <div className="flex-1 flex flex-col justify-center min-w-[260px]">
                              {/* Main Horizontal Line */}
                              <div className="flex items-center">
                                <div
                                  className={`h-0.5 w-4 shrink-0 ${
                                    isRunning ? wireHotColor : wireIdleColor
                                  }`}
                                />
                                {rung.contacts.map((c, cIdx) => {
                                  const wireInHot = mainHot[cIdx];
                                  const wireOutHot = mainHot[cIdx + 1];
                                  const nodeSelected =
                                    selectedNode?.rungId === rung.id &&
                                    selectedNode.section === 'main' &&
                                    selectedNode.contactId === c.id;
                                  return (
                                    <React.Fragment key={c.id}>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedRungId(rung.id);
                                          setSelectedNode({
                                            rungId: rung.id,
                                            section: 'main',
                                            contactId: c.id,
                                          });
                                        }}
                                        onDoubleClick={(e) => {
                                          e.stopPropagation();
                                          const updated = draftProg.rungs.map((r) =>
                                            r.id === rung.id
                                              ? {
                                                  ...r,
                                                  contacts: r.contacts.map((x) =>
                                                    x.id === c.id
                                                      ? {
                                                          ...x,
                                                          kind: (x.kind === 'NC'
                                                            ? 'NO'
                                                            : 'NC') as LadderContactKind,
                                                        }
                                                      : x
                                                  ),
                                                }
                                              : r
                                          );
                                          applyProgram({ ...draftProg, rungs: updated });
                                        }}
                                        className={`group flex flex-col items-center px-0.5 py-0.5 rounded-md transition-all cursor-pointer ${
                                          nodeSelected
                                            ? 'ring-2 ring-sky-500 bg-sky-500/10'
                                            : 'hover:bg-sky-500/10'
                                        }`}
                                      >
                                        <span
                                          className={`font-mono text-[11px] font-bold leading-tight ${
                                            wireOutHot
                                              ? classicSheet
                                                ? 'text-red-700'
                                                : 'text-emerald-300'
                                              : classicSheet
                                              ? 'text-slate-800'
                                              : 'text-amber-300'
                                          }`}
                                        >
                                          {c.kind === 'GT_AI'
                                            ? `${c.operand || 'AI0'}≥${c.compareVal ?? 50}`
                                            : c.kind === 'LT_AI'
                                            ? `${c.operand || 'AI0'}≤${c.compareVal ?? 50}`
                                            : c.operand}
                                        </span>
                                        <ClassicContactSvg
                                          kind={c.kind}
                                          wireInHot={wireInHot}
                                          wireOutHot={wireOutHot}
                                          classicSheet={classicSheet}
                                        />
                                        <span className="text-[9px] font-mono text-slate-400 leading-none">
                                          {c.kind}
                                        </span>
                                      </button>
                                      <div
                                        className={`h-0.5 flex-1 min-w-[14px] ${
                                          wireOutHot ? wireHotColor : wireIdleColor
                                        }`}
                                      />
                                    </React.Fragment>
                                  );
                                })}
                              </div>

                              {/* Parallel OR Latch Branch (Classic Holding Contact Line) */}
                              {hasOr && (
                                <div className="flex items-center mt-1.5 relative">
                                  <div
                                    className={`w-0.5 h-8 -mt-8 ml-3 shrink-0 ${
                                      isRunning ? wireHotColor : wireIdleColor
                                    }`}
                                  />
                                  <div
                                    className={`h-0.5 w-3 shrink-0 ${
                                      isRunning ? wireHotColor : wireIdleColor
                                    }`}
                                  />
                                  {rung.orBranch!.map((c, cIdx) => {
                                    const wireInHot = orHot[cIdx];
                                    const wireOutHot = orHot[cIdx + 1];
                                    const nodeSelected =
                                      selectedNode?.rungId === rung.id &&
                                      selectedNode.section === 'or' &&
                                      selectedNode.contactId === c.id;
                                    return (
                                      <React.Fragment key={c.id}>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedRungId(rung.id);
                                            setSelectedNode({
                                              rungId: rung.id,
                                              section: 'or',
                                              contactId: c.id,
                                            });
                                          }}
                                          onDoubleClick={(e) => {
                                            e.stopPropagation();
                                            const updated = draftProg.rungs.map((r) =>
                                              r.id === rung.id
                                                ? {
                                                    ...r,
                                                    orBranch: (r.orBranch ?? []).map((x) =>
                                                      x.id === c.id
                                                        ? {
                                                            ...x,
                                                            kind: (x.kind === 'NC'
                                                              ? 'NO'
                                                              : 'NC') as LadderContactKind,
                                                          }
                                                        : x
                                                    ),
                                                  }
                                                : r
                                            );
                                            applyProgram({ ...draftProg, rungs: updated });
                                          }}
                                          className={`flex flex-col items-center px-0.5 py-0.5 rounded-md transition-all cursor-pointer ${
                                            nodeSelected
                                              ? 'ring-2 ring-sky-500 bg-sky-500/10'
                                              : 'hover:bg-sky-500/10'
                                          }`}
                                        >
                                          <span
                                            className={`font-mono text-[11px] font-bold leading-tight ${
                                              wireOutHot
                                                ? classicSheet
                                                  ? 'text-red-700'
                                                  : 'text-emerald-300'
                                                : classicSheet
                                                ? 'text-slate-800'
                                                : 'text-amber-300'
                                            }`}
                                          >
                                            {c.kind === 'GT_AI'
                                              ? `${c.operand || 'AI0'}≥${c.compareVal ?? 50}`
                                              : c.kind === 'LT_AI'
                                              ? `${c.operand || 'AI0'}≤${c.compareVal ?? 50}`
                                              : c.operand}
                                          </span>
                                          <ClassicContactSvg
                                            kind={c.kind}
                                            wireInHot={wireInHot}
                                            wireOutHot={wireOutHot}
                                            classicSheet={classicSheet}
                                          />
                                          <span className="text-[9px] font-mono text-slate-400 leading-none">
                                            OR·{c.kind}
                                          </span>
                                        </button>
                                        <div
                                          className={`h-0.5 flex-1 min-w-[14px] ${
                                            wireOutHot ? wireHotColor : wireIdleColor
                                          }`}
                                        />
                                      </React.Fragment>
                                    );
                                  })}
                                  <div
                                    className={`w-0.5 h-8 -mt-8 shrink-0 ${
                                      orOutHot ? wireHotColor : wireIdleColor
                                    }`}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Pre-coil Bus Wire */}
                            <div className="flex items-center">
                              <div
                                className={`h-0.5 w-6 shrink-0 ${
                                  coilHot ? wireHotColor : wireIdleColor
                                }`}
                              />
                              {/* Output Coil / Timer / Counter Symbol */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedRungId(rung.id);
                                  setSelectedNode({ rungId: rung.id, section: 'coil' });
                                }}
                                className={`flex flex-col items-center px-1 py-0.5 rounded-md transition-all cursor-pointer ${
                                  selectedNode?.rungId === rung.id &&
                                  selectedNode.section === 'coil'
                                    ? 'ring-2 ring-sky-500 bg-sky-500/10'
                                    : 'hover:bg-sky-500/10'
                                }`}
                              >
                                <span
                                  className={`font-mono text-[11px] font-bold leading-tight ${
                                    coilHot
                                      ? classicSheet
                                        ? 'text-red-700'
                                        : 'text-sky-300'
                                      : classicSheet
                                      ? 'text-slate-900'
                                      : 'text-sky-400'
                                  }`}
                                >
                                  {rung.coil.operand}
                                  {(rung.coil.kind === 'TON' ||
                                    rung.coil.kind === 'TOF' ||
                                    rung.coil.kind === 'CTU') &&
                                    ` (${rung.coil.preset ?? (rung.coil.kind === 'CTU' ? 5 : 3)}${
                                      rung.coil.kind === 'CTU' ? '' : 's'
                                    })`}
                                </span>
                                <ClassicCoilSvg
                                  kind={rung.coil.kind}
                                  energized={coilHot}
                                  classicSheet={classicSheet}
                                />
                                {isRunning &&
                                  (rung.coil.kind === 'TON' || rung.coil.kind === 'TOF') &&
                                  (() => {
                                    const tid = normalizePlcAddress(rung.coil.operand).slice(0, 2);
                                    const tState = plcMem?.timers[tid];
                                    if (!tState) return null;
                                    return (
                                      <span
                                        className={`text-[9.5px] font-mono tabular-nums ${
                                          tState.q
                                            ? 'text-emerald-600 font-bold'
                                            : classicSheet
                                            ? 'text-sky-700'
                                            : 'text-sky-300'
                                        }`}
                                      >
                                        {tState.et.toFixed(1)}s {tState.q ? 'Q=1' : ''}
                                      </span>
                                    );
                                  })()}
                                {isRunning &&
                                  rung.coil.kind === 'CTU' &&
                                  (() => {
                                    const cid = normalizePlcAddress(rung.coil.operand).slice(0, 2);
                                    const cState = plcMem?.counters[cid];
                                    if (!cState) return null;
                                    return (
                                      <span
                                        className={`text-[9.5px] font-mono tabular-nums ${
                                          cState.q
                                            ? 'text-emerald-600 font-bold'
                                            : classicSheet
                                            ? 'text-amber-700'
                                            : 'text-amber-300'
                                        }`}
                                      >
                                        CV={cState.cv} {cState.q ? 'Q=1' : ''}
                                      </span>
                                    );
                                  })()}
                              </button>
                              <div
                                className={`h-0.5 w-4 shrink-0 ${
                                  coilHot ? wireHotColor : wireIdleColor
                                }`}
                              />
                            </div>

                            {/* 0V NEUTRAL BUS RAIL */}
                            <div
                              className={`w-2 shrink-0 rounded-xs flex flex-col items-center justify-center font-mono text-[7.5px] font-bold ${
                                classicSheet
                                  ? 'bg-blue-700 text-white'
                                  : 'bg-slate-700 text-slate-300'
                              }`}
                            >
                              <span className="-rotate-90 whitespace-nowrap">0V</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <datalist id={`plc-ops-${activeComp.id}`}>
                  {quickOperands.map((op) => (
                    <option key={op} value={op} />
                  ))}
                </datalist>
              </div>
            )}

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
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-300">
                    النص المهيكل وقائمة الأوامر ({stValidation.detectedDialect})
                  </div>
                  <button
                    type="button"
                    onClick={() => applyProgram(draftProg, 'تم تحميل الكود للـ PLC')}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    تحميل الكود
                  </button>
                </div>
                <textarea
                  dir="ltr"
                  value={draftProg.stCode}
                  onChange={(e) => setDraftProg({ ...draftProg, stCode: e.target.value })}
                  spellCheck={false}
                  className="flex-1 min-h-[260px] w-full p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                />
                {!stValidation.ok && (
                  <div className="p-2 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs">
                    {stValidation.error}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* LEFT PANEL: LIVE HMI TOUCH PANEL + FIELD & VIRTUAL I/O SIMULATOR */}
        <aside className="w-full lg:w-76 shrink-0 border-t lg:border-t-0 lg:border-r border-slate-800 bg-slate-900/85 overflow-y-auto p-3 space-y-4">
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
        </aside>
      </div>
    </div>
  );
};
