import {
  FbdBlock,
  LadderContact,
  LadderRung,
  PlcBrandId,
  PlcDiagnosticMessage,
  PlcProgram,
  PlcRuntimeMemory,
  PlcTag,
} from '../types/plc';

export interface PlcBrandInfo {
  id: PlcBrandId;
  nameAr: string;
  modelCode: string;
  accentHex: string;
  inLabels: string[];
  outLabels: string[];
}

export const PLC_BRAND_INFO: Record<PlcBrandId, PlcBrandInfo> = {
  siemens_s7_1200: {
    id: 'siemens_s7_1200',
    nameAr: 'سيمنز S7-1200 (CPU 1214C)',
    modelCode: 'SIEMENS S7-1200',
    accentHex: '#0284c7',
    inLabels: ['I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5'],
    outLabels: ['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3'],
  },
  siemens_logo_8: {
    id: 'siemens_logo_8',
    nameAr: 'سيمنز LOGO! 8 Smart Relay',
    modelCode: 'SIEMENS LOGO! 8',
    accentHex: '#0f766e',
    inLabels: ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'],
    outLabels: ['Q1', 'Q2', 'Q3', 'Q4'],
  },
  schneider_m221: {
    id: 'schneider_m221',
    nameAr: 'شنايدر موديكون Modicon M221',
    modelCode: 'SCHNEIDER M221',
    accentHex: '#16a34a',
    inLabels: ['%I0.0', '%I0.1', '%I0.2', '%I0.3', '%I0.4', '%I0.5'],
    outLabels: ['%Q0.0', '%Q0.1', '%Q0.2', '%Q0.3'],
  },
  delta_dvp_fx: {
    id: 'delta_dvp_fx',
    nameAr: 'دلتا DVP-14SS2 / ميتسوبيشي FX3U',
    modelCode: 'DELTA DVP / FX3U',
    accentHex: '#0369a1',
    inLabels: ['X0', 'X1', 'X2', 'X3', 'X4', 'X5'],
    outLabels: ['Y0', 'Y1', 'Y2', 'Y3'],
  },
  ab_micro850: {
    id: 'ab_micro850',
    nameAr: 'ألين برادلي Micro850 / MicroLogix',
    modelCode: 'A-B MICRO 850',
    accentHex: '#d97706',
    inLabels: ['IN0', 'IN1', 'IN2', 'IN3', 'IN4', 'IN5'],
    outLabels: ['OUT0', 'OUT1', 'OUT2', 'OUT3'],
  },
  eaton_easy: {
    id: 'eaton_easy',
    nameAr: 'إيتون إيزي (Eaton easyE4 / Moeller)',
    modelCode: 'EATON EASY E4',
    accentHex: '#dc2626',
    inLabels: ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'],
    outLabels: ['Q1', 'Q2', 'Q3', 'Q4'],
  },
  abb_ac500: {
    id: 'abb_ac500',
    nameAr: 'إيه بي بي ABB AC500 / AC500-eCo PLC',
    modelCode: 'ABB AC500 PLC',
    accentHex: '#ef4444',
    inLabels: ['DI0', 'DI1', 'DI2', 'DI3', 'DI4', 'DI5'],
    outLabels: ['DO0', 'DO1', 'DO2', 'DO3'],
  },
};

export const SIEMENS_12DO_OUT_LABELS = [
  'Q0.0',
  'Q0.1',
  'Q0.2',
  'Q0.3',
  'Q0.4',
  'Q0.5',
  'Q0.6',
  'Q0.7',
  'Q1.0',
  'Q1.1',
  'Q1.2',
  'Q1.3',
];

export function getPlcBrandOutLabels(brandId: PlcBrandId, compType?: string): string[] {
  if (compType === 'plc_s7_1200_ext') {
    return SIEMENS_12DO_OUT_LABELS;
  }
  return PLC_BRAND_INFO[brandId].outLabels;
}

export function inferBrandFromType(compType: string, propBrand?: PlcBrandId): PlcBrandId {
  if (propBrand && PLC_BRAND_INFO[propBrand]) return propBrand;
  switch (compType) {
    case 'plc_logo':
      return 'siemens_logo_8';
    case 'plc_schneider':
      return 'schneider_m221';
    case 'plc_delta':
      return 'delta_dvp_fx';
    case 'plc_ab':
      return 'ab_micro850';
    case 'plc_eaton':
      return 'eaton_easy';
    default:
      return 'siemens_s7_1200';
  }
}

/** Normalize Siemens/LOGO/Schneider/Delta/Allen-Bradley operands into canonical keys (I0..I5, Q0..Q11, M0..M7, M10.0, T0.., C0..) */
export function normalizePlcAddress(raw: string): string {
  const s = raw.trim().toUpperCase().replace(/^%/, '');
  // Inputs
  const mS7In = s.match(/^I0\.([0-5])$/);
  if (mS7In) return `I${mS7In[1]}`;
  const mLogoIn = s.match(/^I([1-6])$/);
  if (mLogoIn) return `I${Number(mLogoIn[1]) - 1}`;
  const mCanonIn = s.match(/^I([0-5])$/);
  if (mCanonIn) return `I${mCanonIn[1]}`;
  const mXIn = s.match(/^X([0-5])$/);
  if (mXIn) return `I${mXIn[1]}`;
  const mAbIn = s.match(/^IN([0-5])$/);
  if (mAbIn) return `I${mAbIn[1]}`;
  if (/^I\d+\.\d+$/.test(s)) return s;

  // Outputs (supports Q0..Q11 including Q0.0..Q0.7 and Q1.0..Q1.3, plus extended Qx.y)
  const mS7Out0 = s.match(/^Q0\.([0-7])$/);
  if (mS7Out0) return `Q${mS7Out0[1]}`;
  const mS7Out1 = s.match(/^Q1\.([0-3])$/);
  if (mS7Out1) return `Q${8 + Number(mS7Out1[1])}`;
  const mLogoOut = s.match(/^Q([1-4])$/);
  if (mLogoOut && !s.includes('.')) return `Q${Number(mLogoOut[1]) - 1}`;
  const mCanonOut = s.match(/^Q([0-9]|1[01])$/);
  if (mCanonOut) return `Q${mCanonOut[1]}`;
  const mYOut = s.match(/^Y([0-9]|1[01])$/);
  if (mYOut) return `Q${mYOut[1]}`;
  const mAbOut = s.match(/^OUT([0-9]|1[01])$/);
  if (mAbOut) return `Q${mAbOut[1]}`;
  if (/^Q\d+\.\d+$/.test(s)) return s;

  // Memory Bits / Words / Timers / Counters (preserves M10.0, T10, C10, etc.)
  if (/^M0\.([0-7])$/.test(s)) return `M${s.slice(-1)}`;
  if (/^M\d+\.\d+$/.test(s)) return s;
  if (/^M(\d+)$/.test(s)) return s;
  if (/^MW(\d+)$/.test(s)) return s;
  if (/^T(\d+)(\.Q|\.ET)?$/.test(s)) return s;
  if (/^C(\d+)(\.Q|\.CV)?$/.test(s)) return s;
  if (s === 'AI0' || s === 'AIW0' || s === 'IW64') return 'AI0';
  return s;
}

export function extractBaseKey(norm: string): string {
  return norm.replace(/\.(Q|ET|CV)$/i, '');
}

export function resolveOperandAddress(raw: string, tags?: PlcTag[]): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (tags && tags.length > 0) {
    const byName = tags.find((t) => t.name.trim().toUpperCase() === trimmed.toUpperCase());
    if (byName) return normalizePlcAddress(byName.address);
  }
  return normalizePlcAddress(trimmed);
}

export function createEmptyPlcMemory(): PlcRuntimeMemory {
  return {
    inputs: { I0: false, I1: false, I2: false, I3: false, I4: false, I5: false },
    outputs: {
      Q0: false,
      Q1: false,
      Q2: false,
      Q3: false,
      Q4: false,
      Q5: false,
      Q6: false,
      Q7: false,
      Q8: false,
      Q9: false,
      Q10: false,
      Q11: false,
    },
    markers: { M0: false, M1: false, M2: false, M3: false, M4: false, M5: false, M6: false, M7: false },
    words: { MW0: 0, MW1: 0, MW2: 0, MW3: 0, AI0: 0 },
    timers: {
      T0: { et: 0, q: false, prevIn: false },
      T1: { et: 0, q: false, prevIn: false },
      T2: { et: 0, q: false, prevIn: false },
      T3: { et: 0, q: false, prevIn: false },
    },
    counters: {
      C0: { cv: 0, q: false, prevCu: false },
      C1: { cv: 0, q: false, prevCu: false },
      C2: { cv: 0, q: false, prevCu: false },
      C3: { cv: 0, q: false, prevCu: false },
    },
    prevInputs: {},
    blockOut: {},
    rungEnergized: {},
    scanCount: 0,
  };
}

export interface PlcPresetItem {
  id: string;
  titleAr: string;
  descriptionAr: string;
  program: PlcProgram;
}

export const PLC_PROGRAM_PRESETS: PlcPresetItem[] = [
  {
    id: 'conveyor_sorter',
    titleAr: 'سير الفرز الذكي + حساس + أسطوانة',
    descriptionAr: 'تشغيل السير Q0.0 عند ضغط I0.0 مع حماية I0.1، وتفعيل صمام الفرز Q0.1 عند كشف القطعة I0.2.',
    program: {
      activeLanguage: 'lad',
      rungs: [
        {
          id: 'r1',
          comment: 'تشغيل السير Q0.0 عند I0.0 (أو زر HMI M0) مع إنترلوك I0.1',
          contacts: [
            { id: 'c1', kind: 'NO', operand: 'I0.0' },
            { id: 'c2', kind: 'NO', operand: 'I0.1' },
          ],
          orBranch: [
            { id: 'c_hmi', kind: 'NO', operand: 'M0' },
            { id: 'c_hmi_int', kind: 'NO', operand: 'I0.1' },
          ],
          coil: { kind: 'COIL', operand: 'Q0.0' },
        },
        {
          id: 'r2',
          comment: 'إطلاق ذراع الفرز Q0.1 عند كشف الحساس I0.2',
          contacts: [
            { id: 'c3', kind: 'NO', operand: 'Q0.0' },
            { id: 'c4', kind: 'NO', operand: 'I0.2' },
          ],
          coil: { kind: 'COIL', operand: 'Q0.1' },
        },
      ],
      fbdBlocks: [
        { id: 'B1', type: 'OR', in1: 'I0.0', in2: 'M0', label: 'Start / HMI' },
        { id: 'B2', type: 'AND', in1: 'B1', in2: 'I0.1', outputTag: 'Q0.0', label: 'Conveyor Run' },
        { id: 'B3', type: 'AND', in1: 'Q0.0', in2: 'I0.2', outputTag: 'Q0.1', label: 'Sorter Valve' },
      ],
      stCode: `// نظام فرز السير باللغة الهيكلية ST\nQ0.0 := (I0.0 OR M0) AND I0.1;\nQ0.1 := Q0.0 AND I0.2;`,
    },
  },
  {
    id: 'latch_motor',
    titleAr: 'حافظ ذاتي للمحرك (Start / Stop Latch)',
    descriptionAr: 'تشغيل بضغطة I0.0 مع استمرار التشغيل بالحافظ الذاتي وإيقاف من I0.1.',
    program: {
      activeLanguage: 'lad',
      rungs: [
        {
          id: 'r1',
          comment: 'تشغيل وحافظ ذاتي عبر Q0.0',
          contacts: [
            { id: 'c1', kind: 'NO', operand: 'I0.0' },
            { id: 'c2', kind: 'NC', operand: 'I0.1' },
          ],
          orBranch: [
            { id: 'c_seal', kind: 'NO', operand: 'Q0.0' },
            { id: 'c_seal_stop', kind: 'NC', operand: 'I0.1' },
          ],
          coil: { kind: 'COIL', operand: 'Q0.0' },
        },
        {
          id: 'r2',
          comment: 'لمبة توقف عند عدم تشغيل المحرك',
          contacts: [{ id: 'c3', kind: 'NC', operand: 'Q0.0' }],
          coil: { kind: 'COIL', operand: 'Q0.1' },
        },
      ],
      fbdBlocks: [
        { id: 'B1', type: 'OR', in1: 'I0.0', in2: 'M0', label: 'Start Cmd' },
        { id: 'B2', type: 'SR', in1: 'B1', in2: 'I0.1', outputTag: 'Q0.0', label: 'Motor Latch' },
        { id: 'B3', type: 'NOT', in1: 'Q0.0', outputTag: 'Q0.1', label: 'Stop Lamp' },
      ],
      stCode: `// دائرة الحافظ الذاتي Start/Stop\nIF (I0.0 OR M0) AND NOT I0.1 THEN\n  Q0.0 := TRUE;\nELSIF I0.1 OR M1 THEN\n  Q0.0 := FALSE;\nEND_IF;\nQ0.1 := NOT Q0.0;`,
    },
  },
  {
    id: 'star_delta_ton',
    titleAr: 'إقلاع نجمة / مثلث أوتوماتيك (TON 4s)',
    descriptionAr: 'Q0.0 الرئيسي + Q0.1 نجمة أولاً ثم التحويل تلقائياً إلى Q0.2 مثلث بعد 4 ثوانٍ.',
    program: {
      activeLanguage: 'st',
      rungs: [
        {
          id: 'r1',
          comment: 'حافظ ذاتي لتشغيل النظام',
          contacts: [
            { id: 'c1', kind: 'NO', operand: 'I0.0' },
            { id: 'c2', kind: 'NC', operand: 'I0.1' },
          ],
          orBranch: [
            { id: 'c_m', kind: 'NO', operand: 'M0' },
            { id: 'c_m_stop', kind: 'NC', operand: 'I0.1' },
          ],
          coil: { kind: 'COIL', operand: 'M0' },
        },
        {
          id: 'r2',
          comment: 'الكونتاكتور الرئيسي Q0.0',
          contacts: [{ id: 'c3', kind: 'NO', operand: 'M0' }],
          coil: { kind: 'COIL', operand: 'Q0.0' },
        },
        {
          id: 'r3',
          comment: 'تايمر التحويل TON T0 = 4 ثوانٍ',
          contacts: [{ id: 'c4', kind: 'NO', operand: 'M0' }],
          coil: { kind: 'TON', operand: 'T0', preset: 4 },
        },
        {
          id: 'r4',
          comment: 'كونتاكتور النجمة Q0.1 قبل انتهاء المؤقت',
          contacts: [
            { id: 'c5', kind: 'NO', operand: 'M0' },
            { id: 'c6', kind: 'NC', operand: 'T0.Q' },
          ],
          coil: { kind: 'COIL', operand: 'Q0.1' },
        },
        {
          id: 'r5',
          comment: 'كونتاكتور المثلث Q0.2 بعد انتهاء المؤقت',
          contacts: [
            { id: 'c7', kind: 'NO', operand: 'M0' },
            { id: 'c8', kind: 'NO', operand: 'T0.Q' },
          ],
          coil: { kind: 'COIL', operand: 'Q0.2' },
        },
      ],
      fbdBlocks: [
        { id: 'B1', type: 'SR', in1: 'I0.0', in2: 'I0.1', outputTag: 'Q0.0', label: 'Main KM' },
        { id: 'B2', type: 'TON', in1: 'Q0.0', preset: 4, label: '4s Timer' },
        { id: 'B3', type: 'NOT', in1: 'B2', label: 'Before 4s' },
        { id: 'B4', type: 'AND', in1: 'Q0.0', in2: 'B3', outputTag: 'Q0.1', label: 'Star Y' },
        { id: 'B5', type: 'AND', in1: 'Q0.0', in2: 'B2', outputTag: 'Q0.2', label: 'Delta D' },
      ],
      stCode: `// إقلاع نجمة - مثلث بمدة 4 ثوانٍ\nIF I0.0 THEN M0 := TRUE; END_IF;\nIF I0.1 THEN M0 := FALSE; END_IF;\n\nTON(T0, IN := M0, PT := 4.0);\n\nQ0.0 := M0;               // الرئيسي\nQ0.1 := M0 AND NOT T0.Q;  // نجمة (Y)\nQ0.2 := M0 AND T0.Q;      // مثلث (Delta)`,
    },
  },
  {
    id: 'counter_packing',
    titleAr: 'عداد إنتاج وتعبئة آلي (CTU PV=5)',
    descriptionAr: 'يعد 5 قطع من الحساس I0.2 ثم يشغل Q0.1 لتبديل الصندوق حتى التصفير I0.3.',
    program: {
      activeLanguage: 'fbd',
      rungs: [
        {
          id: 'r1',
          comment: 'تشغيل خط التعبئة Q0.0',
          contacts: [{ id: 'c1', kind: 'NO', operand: 'I0.0' }],
          coil: { kind: 'COIL', operand: 'Q0.0' },
        },
        {
          id: 'r2',
          comment: 'عداد القطع C0 بضبط 5 قطع',
          contacts: [{ id: 'c2', kind: 'NO', operand: 'I0.2' }],
          coil: { kind: 'CTU', operand: 'C0', preset: 5 },
        },
        {
          id: 'r3',
          comment: 'تصفير العداد C0 من I0.3',
          contacts: [{ id: 'c3', kind: 'NO', operand: 'I0.3' }],
          coil: { kind: 'CTR_RESET', operand: 'C0' },
        },
        {
          id: 'r4',
          comment: 'تفعيل مخرج اكتمال الصندوق Q0.1',
          contacts: [{ id: 'c4', kind: 'NO', operand: 'C0.Q' }],
          coil: { kind: 'COIL', operand: 'Q0.1' },
        },
      ],
      fbdBlocks: [
        { id: 'B1', type: 'OR', in1: 'I0.0', in2: 'M0', outputTag: 'Q0.0', label: 'Line Run' },
        { id: 'B2', type: 'CTU', in1: 'I0.2', in2: 'I0.3', preset: 5, outputTag: 'Q0.1', label: 'Pack Counter (5)' },
      ],
      stCode: `// عداد خطوط الإنتاج والتعبئة\nQ0.0 := I0.0 OR M0;\nCTU(C0, CU := I0.2, R := I0.3, PV := 5);\nQ0.1 := C0.Q;\nMW0 := C0.CV;`,
    },
  },
];

export function clonePlcProgram(p?: PlcProgram): PlcProgram {
  const base = p ?? PLC_PROGRAM_PRESETS[0].program;
  return JSON.parse(JSON.stringify(base)) as PlcProgram;
}

export function getDefaultPlcProgram(presetId = 'latch_motor'): PlcProgram {
  const found = PLC_PROGRAM_PRESETS.find((x) => x.id === presetId) ?? PLC_PROGRAM_PRESETS[1];
  return clonePlcProgram(found.program);
}

function readBoolCanonical(mem: PlcRuntimeMemory, op: string, prevInputs: Record<string, boolean>): boolean {
  if (op === '1' || op === 'TRUE') return true;
  if (op === '0' || op === 'FALSE') return false;
  if (/^I(\d+|\d+\.\d+)$/.test(op)) return Boolean(mem.inputs[op]);
  if (/^Q(\d+|\d+\.\d+)$/.test(op)) return Boolean(mem.outputs[op]);
  if (/^M(\d+|\d+\.\d+)$/.test(op)) return Boolean(mem.markers[op]);
  if (/^T\d+(\.Q)?$/.test(op)) return Boolean(mem.timers[extractBaseKey(op)]?.q);
  if (/^C\d+(\.Q)?$/.test(op)) return Boolean(mem.counters[extractBaseKey(op)]?.q);
  if (op === 'EDGE_CLEAR') return !prevInputs[op];
  return false;
}

function readBoolOperand(mem: PlcRuntimeMemory, rawOp: string, prevInputs: Record<string, boolean>): boolean {
  return readBoolCanonical(mem, normalizePlcAddress(rawOp), prevInputs);
}

function readNumCanonical(mem: PlcRuntimeMemory, op: string): number {
  if (/^-?\d+(\.\d+)?$/.test(op)) return Number(op);
  if (op === 'TRUE') return 1;
  if (op === 'FALSE') return 0;
  if (op === 'AI0') return mem.words.AI0 ?? 0;
  if (/^MW\d+$/.test(op)) return mem.words[op] ?? 0;
  if (/^T\d+\.ET$/.test(op)) return mem.timers[extractBaseKey(op)]?.et ?? 0;
  if (/^T\d+\.Q$/.test(op)) return mem.timers[extractBaseKey(op)]?.q ? 1 : 0;
  if (/^C\d+\.CV$/.test(op)) return mem.counters[extractBaseKey(op)]?.cv ?? 0;
  if (/^C\d+\.Q$/.test(op)) return mem.counters[extractBaseKey(op)]?.q ? 1 : 0;
  return readBoolCanonical(mem, op, mem.prevInputs) ? 1 : 0;
}

function writeBoolCanonical(mem: PlcRuntimeMemory, op: string, val: boolean) {
  if (/^Q(\d+|\d+\.\d+)$/.test(op)) mem.outputs[op] = val;
  else if (/^M(\d+|\d+\.\d+)$/.test(op)) mem.markers[op] = val;
}

function writeBoolOperand(mem: PlcRuntimeMemory, rawOp: string, val: boolean) {
  writeBoolCanonical(mem, normalizePlcAddress(rawOp), val);
}

function updateTon(mem: PlcRuntimeMemory, tId: string, inSig: boolean, ptSec: number, dt: number): boolean {
  const key = extractBaseKey(normalizePlcAddress(tId)) || 'T0';
  const t = mem.timers[key] ?? { et: 0, q: false, prevIn: false };
  const pt = Math.max(0.05, ptSec || 1);
  if (inSig) {
    t.et = Math.min(pt, Number((t.et + dt).toFixed(3)));
    t.q = t.et >= pt;
  } else {
    t.et = 0;
    t.q = false;
  }
  t.prevIn = inSig;
  mem.timers[key] = t;
  return t.q;
}

function updateTof(mem: PlcRuntimeMemory, tId: string, inSig: boolean, ptSec: number, dt: number): boolean {
  const key = extractBaseKey(normalizePlcAddress(tId)) || 'T0';
  const t = mem.timers[key] ?? { et: 0, q: false, prevIn: false };
  const pt = Math.max(0.05, ptSec || 1);
  if (inSig) {
    t.et = 0;
    t.q = true;
  } else if (t.q) {
    t.et = Math.min(pt, Number((t.et + dt).toFixed(3)));
    if (t.et >= pt) {
      t.et = pt;
      t.q = false;
    }
  }
  t.prevIn = inSig;
  mem.timers[key] = t;
  return t.q;
}

function updateCtu(mem: PlcRuntimeMemory, cId: string, cuSig: boolean, resetSig: boolean, pv: number): boolean {
  const key = extractBaseKey(normalizePlcAddress(cId)) || 'C0';
  const ctr = mem.counters[key] ?? { cv: 0, q: false, prevCu: false };
  const target = Math.max(1, Math.round(pv || 1));
  if (resetSig) {
    ctr.cv = 0;
    ctr.q = false;
  } else if (cuSig && !ctr.prevCu) {
    ctr.cv += 1;
    ctr.q = ctr.cv >= target;
  } else {
    ctr.q = ctr.cv >= target;
  }
  ctr.prevCu = cuSig;
  mem.counters[key] = ctr;
  return ctr.q;
}

function evalContact(c: LadderContact, mem: PlcRuntimeMemory, tags?: PlcTag[]): boolean {
  const op = resolveOperandAddress(c.operand, tags);
  const cur = readBoolCanonical(mem, op, mem.prevInputs);
  switch (c.kind) {
    case 'NO':
      return cur;
    case 'NC':
      return !cur;
    case 'P_EDGE': {
      const prev = Boolean(mem.prevInputs[op]);
      return cur && !prev;
    }
    case 'TIMER_Q':
      return Boolean(mem.timers[extractBaseKey(op)]?.q);
    case 'CTR_Q':
      return Boolean(mem.counters[extractBaseKey(op)]?.q);
    case 'GT_AI':
      return (mem.words.AI0 ?? 0) >= (c.compareVal ?? 50);
    case 'LT_AI':
      return (mem.words.AI0 ?? 0) <= (c.compareVal ?? 50);
    default:
      return cur;
  }
}

function executeLadder(rungs: LadderRung[], mem: PlcRuntimeMemory, dt: number, tags?: PlcTag[]) {
  mem.rungEnergized = {};
  for (const rung of rungs) {
    const seriesOk =
      rung.contacts.length === 0 ? true : rung.contacts.every((c) => evalContact(c, mem, tags));
    const branchOk =
      rung.orBranch && rung.orBranch.length > 0
        ? rung.orBranch.every((c) => evalContact(c, mem, tags))
        : false;
    const powerFlow = seriesOk || branchOk;
    mem.rungEnergized[rung.id] = powerFlow;

    const target = resolveOperandAddress(rung.coil.operand, tags);
    switch (rung.coil.kind) {
      case 'COIL':
        writeBoolCanonical(mem, target, powerFlow);
        break;
      case 'SET':
        if (powerFlow) writeBoolCanonical(mem, target, true);
        break;
      case 'RESET':
        if (powerFlow) writeBoolCanonical(mem, target, false);
        break;
      case 'TON':
        updateTon(mem, target, powerFlow, rung.coil.preset ?? 3, dt);
        break;
      case 'TOF':
        updateTof(mem, target, powerFlow, rung.coil.preset ?? 3, dt);
        break;
      case 'CTU': {
        const key = extractBaseKey(target) || 'C0';
        const ctr = mem.counters[key] ?? { cv: 0, q: false, prevCu: false };
        updateCtu(mem, target, powerFlow, false, rung.coil.preset ?? 5);
        if (ctr.cv > 0 && mem.counters[key]?.cv === 0) {
          mem.counters[key].cv = ctr.cv;
        }
        break;
      }
      case 'CTR_RESET': {
        const key = extractBaseKey(target) || 'C0';
        if (powerFlow && mem.counters[key]) {
          mem.counters[key].cv = 0;
          mem.counters[key].q = false;
        }
        break;
      }
    }
  }
}

function executeFbd(blocks: FbdBlock[], mem: PlcRuntimeMemory, dt: number) {
  const bVals: Record<string, boolean> = {};
  const resolvePin = (pin?: string): boolean => {
    if (!pin) return false;
    const clean = pin.trim().toUpperCase();
    if (clean in bVals) return bVals[clean];
    return readBoolOperand(mem, clean, mem.prevInputs);
  };

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const v1 = resolvePin(b.in1);
    const v2 = resolvePin(b.in2);
    let out = false;
    switch (b.type) {
      case 'AND':
        out = v1 && v2;
        break;
      case 'OR':
        out = v1 || v2;
        break;
      case 'XOR':
        out = v1 !== v2;
        break;
      case 'NOT':
        out = !v1;
        break;
      case 'SR': {
        const prev = Boolean(
          b.outputTag ? readBoolOperand(mem, b.outputTag, mem.prevInputs) : mem.blockOut[b.id]
        );
        out = v2 ? false : v1 ? true : prev;
        break;
      }
      case 'TON':
        out = updateTon(mem, `T${i % 4}`, v1, b.preset ?? 3, dt);
        break;
      case 'TOF':
        out = updateTof(mem, `T${i % 4}`, v1, b.preset ?? 3, dt);
        break;
      case 'CTU':
        out = updateCtu(mem, `C${i % 4}`, v1, v2, b.preset ?? 5);
        break;
    }
    bVals[b.id.toUpperCase()] = out;
    if (b.outputTag) {
      writeBoolOperand(mem, b.outputTag, out);
    }
  }
  mem.blockOut = bVals;
}

// === STRUCTURED TEXT (ST) & INSTRUCTION LIST (IL) INTERPRETER ===
type StToken =
  | { type: 'ident'; val: string }
  | { type: 'num'; val: number }
  | { type: 'op'; val: string }
  | { type: 'punc'; val: string };

function tokenizeSt(code: string): StToken[] {
  const stripped = code
    .replace(/\(\*[\s\S]*?\*\)/g, ' ')
    .replace(/\/\/[^\n]*/g, ' ');
  const tokens: StToken[] = [];
  let i = 0;
  while (i < stripped.length) {
    const ch = stripped[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    const two = stripped.slice(i, i + 2);
    if (two === ':=' || two === '=>' || two === '<>' || two === '!=' || two === '>=' || two === '<=') {
      tokens.push({ type: 'op', val: two });
      i += 2;
      continue;
    }
    if ('=<>+-*/'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    if ('();:,'.includes(ch)) {
      tokens.push({ type: 'punc', val: ch });
      i++;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let numStr = '';
      while (i < stripped.length && /[0-9.]/.test(stripped[i])) {
        numStr += stripped[i++];
      }
      tokens.push({ type: 'num', val: Number(numStr) || 0 });
      continue;
    }
    if (/[A-Za-z_%#]/.test(ch)) {
      let id = '';
      while (i < stripped.length && /[A-Za-z0-9_.%#]/.test(stripped[i])) {
        id += stripped[i++];
      }
      const up = id.toUpperCase();
      // Support IEC T#3s or T#3000ms literal
      if (up.startsWith('T#')) {
        const msMatch = up.match(/^T#([0-9.]+)MS$/);
        const sMatch = up.match(/^T#([0-9.]+)S$/);
        const secVal = msMatch ? Number(msMatch[1]) / 1000 : sMatch ? Number(sMatch[1]) : 1;
        tokens.push({ type: 'num', val: secVal });
      } else if (up === 'AND' || up === 'OR' || up === 'XOR' || up === 'NOT') {
        tokens.push({ type: 'op', val: up });
      } else {
        tokens.push({ type: 'ident', val: up });
      }
      continue;
    }
    i++;
  }
  return tokens;
}

function isIlCode(code: string): boolean {
  const lines = code
    .replace(/\/\/[^\n]*/g, '')
    .split(/\r?\n/)
    .map((l) => l.trim().toUpperCase())
    .filter(Boolean);
  if (lines.length === 0) return false;
  const ilHits = lines.filter((l) =>
    /^(LD|LDN|AND|AN|ANDN|OR|ON|ORN|ST|=|S|R|TON|CTU)\b/.test(l)
  ).length;
  return ilHits >= Math.max(2, Math.ceil(lines.length * 0.6));
}

function executeIlCode(code: string, mem: PlcRuntimeMemory, dt: number) {
  let acc = false;
  const lines = code
    .replace(/\(\*[\s\S]*?\*\)/g, '')
    .replace(/\/\/[^\n]*/g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const rawLine of lines) {
    const clean = rawLine.replace(/;$/, '').trim();
    const parts = clean.split(/[\s,]+/);
    const op = (parts[0] ?? '').toUpperCase();
    const arg1 = parts[1] ?? '';
    const arg2 = parts[2] ?? '';
    switch (op) {
      case 'LD':
        acc = readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'LDN':
        acc = !readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'AND':
        acc = acc && readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'AN':
      case 'ANDN':
        acc = acc && !readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'OR':
        acc = acc || readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'ON':
      case 'ORN':
        acc = acc || !readBoolOperand(mem, arg1, mem.prevInputs);
        break;
      case 'ST':
      case '=':
        writeBoolOperand(mem, arg1, acc);
        break;
      case 'S':
        if (acc) writeBoolOperand(mem, arg1, true);
        break;
      case 'R':
        if (acc) writeBoolOperand(mem, arg1, false);
        break;
      case 'TON':
        acc = updateTon(mem, arg1 || 'T0', acc, Number(arg2) || 3, dt);
        break;
      case 'CTU':
        acc = updateCtu(mem, arg1 || 'C0', acc, false, Number(arg2) || 5);
        break;
    }
  }
}

function executeStCode(code: string, mem: PlcRuntimeMemory, dt: number): string | undefined {
  if (isIlCode(code)) {
    executeIlCode(code, mem, dt);
    return undefined;
  }

  const tokens = tokenizeSt(code);
  let idx = 0;
  const peek = () => tokens[idx];
  const consume = () => tokens[idx++];

  const evalExpr = (): number | boolean => parseOr();

  const toBool = (v: number | boolean): boolean => (typeof v === 'boolean' ? v : v !== 0);
  const toNum = (v: number | boolean): number => (typeof v === 'boolean' ? (v ? 1 : 0) : v);

  function parseOr(): number | boolean {
    let left = parseXor();
    while (peek()?.type === 'op' && peek()?.val === 'OR') {
      consume();
      const right = parseXor();
      left = toBool(left) || toBool(right);
    }
    return left;
  }

  function parseXor(): number | boolean {
    let left = parseAnd();
    while (peek()?.type === 'op' && peek()?.val === 'XOR') {
      consume();
      const right = parseAnd();
      left = toBool(left) !== toBool(right);
    }
    return left;
  }

  function parseAnd(): number | boolean {
    let left = parseCmp();
    while (peek()?.type === 'op' && peek()?.val === 'AND') {
      consume();
      const right = parseCmp();
      left = toBool(left) && toBool(right);
    }
    return left;
  }

  function parseCmp(): number | boolean {
    let left = parseAdd();
    const p = peek();
    if (p?.type === 'op' && ['=', '<>', '!=', '>', '<', '>=', '<='].includes(p.val)) {
      consume();
      const right = parseAdd();
      const ln = toNum(left);
      const rn = toNum(right);
      switch (p.val) {
        case '=':
          return ln === rn;
        case '<>':
        case '!=':
          return ln !== rn;
        case '>':
          return ln > rn;
        case '<':
          return ln < rn;
        case '>=':
          return ln >= rn;
        case '<=':
          return ln <= rn;
      }
    }
    return left;
  }

  function parseAdd(): number | boolean {
    let left = parseMul();
    while (peek()?.type === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = consume().val;
      const right = parseMul();
      left = op === '+' ? toNum(left) + toNum(right) : toNum(left) - toNum(right);
    }
    return left;
  }

  function parseMul(): number | boolean {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek()?.val === '*' || peek()?.val === '/')) {
      const op = consume().val;
      const right = parseUnary();
      left = op === '*' ? toNum(left) * toNum(right) : toNum(right) !== 0 ? toNum(left) / toNum(right) : 0;
    }
    return left;
  }

  function parseUnary(): number | boolean {
    const p = peek();
    if (p?.type === 'op' && p.val === 'NOT') {
      consume();
      return !toBool(parseUnary());
    }
    if (p?.type === 'op' && p.val === '-') {
      consume();
      return -toNum(parseUnary());
    }
    return parsePrimary();
  }

  function parsePrimary(): number | boolean {
    const p = peek();
    if (!p) return false;
    if (p.type === 'punc' && p.val === '(') {
      consume();
      const v = evalExpr();
      if (peek()?.type === 'punc' && peek()?.val === ')') consume();
      return v;
    }
    if (p.type === 'num') {
      consume();
      return p.val;
    }
    if (p.type === 'ident') {
      consume();
      const norm = normalizePlcAddress(p.val);
      if (norm === 'TRUE') return true;
      if (norm === 'FALSE') return false;
      if (/^(MW[0-7]|AI0|T[0-3]\.ET|C[0-3]\.CV)$/.test(norm)) {
        return readNumCanonical(mem, norm);
      }
      return readBoolCanonical(mem, norm, mem.prevInputs);
    }
    consume();
    return false;
  }

  const parseBlock = (stopWords: string[], maxSteps = 200) => {
    let guard = 0;
    while (idx < tokens.length && guard++ < maxSteps) {
      const tok = peek();
      if (!tok) break;
      if (tok.type === 'ident' && stopWords.includes(tok.val)) {
        break;
      }
      if (tok.type === 'punc' && tok.val === ';') {
        consume();
        continue;
      }

      if (tok.type === 'ident' && tok.val === 'IF') {
        consume();
        const cond = toBool(evalExpr());
        if (peek()?.type === 'ident' && peek()?.val === 'THEN') consume();
        let taken = false;
        if (cond) {
          taken = true;
          parseBlock(['ELSIF', 'ELSE', 'END_IF']);
        } else {
          skipBlock(['ELSIF', 'ELSE', 'END_IF']);
        }
        while (peek()?.type === 'ident' && peek()?.val === 'ELSIF') {
          consume();
          const eCond = toBool(evalExpr());
          if (peek()?.type === 'ident' && peek()?.val === 'THEN') consume();
          if (!taken && eCond) {
            taken = true;
            parseBlock(['ELSIF', 'ELSE', 'END_IF']);
          } else {
            skipBlock(['ELSIF', 'ELSE', 'END_IF']);
          }
        }
        if (peek()?.type === 'ident' && peek()?.val === 'ELSE') {
          consume();
          if (!taken) {
            parseBlock(['END_IF']);
          } else {
            skipBlock(['END_IF']);
          }
        }
        if (peek()?.type === 'ident' && peek()?.val === 'END_IF') consume();
        continue;
      }

      if (tok.type === 'ident' && (tok.val === 'TON' || tok.val === 'TOF' || tok.val === 'CTU' || tok.val === 'SR')) {
        const fn = consume().val;
        const args: Record<string, number | boolean | string> = {};
        const outArgs: Record<string, string> = {};
        const posArgs: Array<number | boolean | string> = [];
        if (peek()?.type === 'punc' && peek()?.val === '(') {
          consume();
          let argIdx = 0;
          while (idx < tokens.length && !(peek()?.type === 'punc' && peek()?.val === ')')) {
            const aTok = peek();
            const nextTok = tokens[idx + 1];
            if (aTok?.type === 'ident' && nextTok?.type === 'op' && nextTok.val === ':=') {
              const name = consume().val;
              consume(); // :=
              const val = evalExpr();
              args[name] = val;
            } else if (aTok?.type === 'ident' && nextTok?.type === 'op' && nextTok.val === '=>') {
              const name = String(consume().val);
              consume(); // =>
              if (peek()?.type === 'ident') {
                outArgs[name] = String(consume().val);
              }
            } else if (argIdx === 0 && aTok?.type === 'ident') {
              const rawName = consume().val;
              posArgs.push(rawName);
            } else {
              posArgs.push(evalExpr());
            }
            argIdx++;
            if (peek()?.type === 'punc' && peek()?.val === ',') consume();
          }
          if (peek()?.type === 'punc' && peek()?.val === ')') consume();
        }
        const targetId = String(posArgs[0] ?? (fn === 'CTU' ? 'C0' : fn === 'SR' ? 'M0' : 'T0'));
        if (fn === 'TON') {
          const inVal = toBool((args.IN ?? posArgs[1] ?? false) as number | boolean);
          const ptVal = toNum((args.PT ?? posArgs[2] ?? 3) as number | boolean);
          const qOut = updateTon(mem, targetId, inVal, ptVal, dt);
          if (outArgs.Q) writeBoolOperand(mem, outArgs.Q, qOut);
        } else if (fn === 'TOF') {
          const inVal = toBool((args.IN ?? posArgs[1] ?? false) as number | boolean);
          const ptVal = toNum((args.PT ?? posArgs[2] ?? 3) as number | boolean);
          const qOut = updateTof(mem, targetId, inVal, ptVal, dt);
          if (outArgs.Q) writeBoolOperand(mem, outArgs.Q, qOut);
        } else if (fn === 'CTU') {
          const cuVal = toBool((args.CU ?? posArgs[1] ?? false) as number | boolean);
          const rVal = toBool((args.R ?? posArgs[2] ?? false) as number | boolean);
          const pvVal = toNum((args.PV ?? posArgs[3] ?? 5) as number | boolean);
          const qOut = updateCtu(mem, targetId, cuVal, rVal, pvVal);
          if (outArgs.Q) writeBoolOperand(mem, outArgs.Q, qOut);
        } else if (fn === 'SR') {
          const s1 = toBool((args.S1 ?? posArgs[1] ?? false) as number | boolean);
          const r1 = toBool((args.R ?? posArgs[2] ?? false) as number | boolean);
          const normId = normalizePlcAddress(targetId);
          const cur = readBoolCanonical(mem, normId, mem.prevInputs);
          writeBoolCanonical(mem, normId, r1 ? false : s1 ? true : cur);
        }
        continue;
      }

      if (tok.type === 'ident') {
        const lhs = normalizePlcAddress(String(consume().val));
        if (peek()?.type === 'op' && peek()?.val === ':=') {
          consume();
          const val = evalExpr();
          if (/^MW[0-7]$/.test(lhs)) {
            mem.words[lhs] = Number(toNum(val).toFixed(2));
          } else {
            writeBoolCanonical(mem, lhs, toBool(val));
          }
        }
        continue;
      }

      consume();
    }
  };

  const skipBlock = (stopWords: string[]) => {
    let depth = 0;
    while (idx < tokens.length) {
      const tok = peek();
      if (!tok) break;
      if (tok.type === 'ident') {
        if (tok.val === 'IF') {
          depth++;
        } else if (tok.val === 'END_IF') {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && stopWords.includes(tok.val)) {
          break;
        }
      }
      consume();
    }
  };

  try {
    parseBlock([]);
    return undefined;
  } catch (e) {
    return e instanceof Error ? e.message : 'خطأ في صيغة الكود';
  }
}

export function validatePlcStCode(code: string): {
  ok: boolean;
  error?: string;
  detectedDialect: 'ST' | 'IL';
} {
  if (!code.trim()) {
    return { ok: false, error: 'الكود فارغ', detectedDialect: 'ST' };
  }
  const dialect = isIlCode(code) ? 'IL' : 'ST';
  if (dialect === 'IL') {
    return { ok: true, detectedDialect: 'IL' };
  }
  const tokens = tokenizeSt(code);
  let ifDepth = 0;
  let parenDepth = 0;
  for (const t of tokens) {
    if (t.type === 'ident' && t.val === 'IF') ifDepth++;
    if (t.type === 'ident' && t.val === 'END_IF') ifDepth--;
    if (t.type === 'punc' && t.val === '(') parenDepth++;
    if (t.type === 'punc' && t.val === ')') parenDepth--;
    if (ifDepth < 0) return { ok: false, error: 'يوجد END_IF بدون IF مطابقة', detectedDialect: 'ST' };
    if (parenDepth < 0) return { ok: false, error: 'يوجد قوس إغلاق ) زائد', detectedDialect: 'ST' };
  }
  if (ifDepth > 0) return { ok: false, error: 'ينقص الكود END_IF لإغلاق جملة IF', detectedDialect: 'ST' };
  if (parenDepth > 0) return { ok: false, error: 'يوجد قوس مفتوح ( غير مغلق', detectedDialect: 'ST' };
  return { ok: true, detectedDialect: 'ST' };
}

export function validatePlcNetworks(
  program: PlcProgram,
  tags: PlcTag[]
): PlcDiagnosticMessage[] {
  const messages: PlcDiagnosticMessage[] = [];
  const tagByAddress = new Map<string, PlcTag>();
  const tagByName = new Map<string, PlcTag>();

  for (const t of tags) {
    tagByAddress.set(extractBaseKey(normalizePlcAddress(t.address)), t);
    tagByName.set(t.name.trim().toUpperCase(), t);
  }

  const coilUsage = new Map<string, number[]>();

  if (program.rungs.length === 0 && program.activeLanguage === 'lad') {
    messages.push({
      id: 'diag_no_rungs',
      severity: 'warning',
      message: 'البرنامج لا يحتوي على أي شبكات منطقية (Networks). أضف شبكة جديدة للبدء.',
    });
    return messages;
  }

  program.rungs.forEach((rung, idx) => {
    const netNum = idx + 1;
    const allContacts = [...rung.contacts, ...(rung.orBranch ?? [])];

    if (rung.contacts.length === 0) {
      messages.push({
        id: `diag_empty_contacts_${rung.id}`,
        severity: 'warning',
        networkIndex: netNum,
        message: `Network ${netNum}: لا توجد نقاط تلامس (NO / NC) — سيعمل الخرج بشكل دائم بدون شرط.`,
      });
    }

    for (const c of allContacts) {
      if (!c.operand.trim()) {
        messages.push({
          id: `diag_empty_contact_op_${c.id}`,
          severity: 'error',
          networkIndex: netNum,
          message: `Network ${netNum}: يوجد عنصر تلامس (${c.kind}) بدون عنوان أو علامة مرتبطة.`,
        });
        continue;
      }
      if (c.kind === 'GT_AI' || c.kind === 'LT_AI') continue;
      const baseOp = extractBaseKey(resolveOperandAddress(c.operand, tags));
      const matchedTag =
        tagByName.get(c.operand.trim().toUpperCase()) ?? tagByAddress.get(baseOp);
      if (!matchedTag && c.operand !== '1' && c.operand !== '0') {
        messages.push({
          id: `diag_unbound_contact_${c.id}`,
          severity: 'warning',
          networkIndex: netNum,
          message: `Network ${netNum}: العنوان "${c.operand}" في نقطة التلامس غير مسجل في جدول العلامات (Tags Table).`,
        });
      }
    }

    const coilOp = rung.coil.operand.trim();
    if (!coilOp) {
      messages.push({
        id: `diag_empty_coil_${rung.id}`,
        severity: 'error',
        networkIndex: netNum,
        message: `Network ${netNum}: ملف الخرج (${rung.coil.kind}) غير مرتبط بعنوان أو علامة.`,
      });
    } else {
      const baseCoil = extractBaseKey(resolveOperandAddress(coilOp, tags));
      const matchedTag = tagByName.get(coilOp.toUpperCase()) ?? tagByAddress.get(baseCoil);
      if (!matchedTag) {
        messages.push({
          id: `diag_unbound_coil_${rung.id}`,
          severity: 'warning',
          networkIndex: netNum,
          message: `Network ${netNum}: عنوان الخرج "${coilOp}" غير مسجل في جدول العلامات.`,
        });
      } else {
        if ((rung.coil.kind === 'TON' || rung.coil.kind === 'TOF') && matchedTag.type !== 'Timer') {
          messages.push({
            id: `diag_type_timer_${rung.id}`,
            severity: 'warning',
            networkIndex: netNum,
            message: `Network ${netNum}: المؤقت ${rung.coil.kind} مرتبط بالعلامة "${matchedTag.name}" من نوع ${matchedTag.type} بدلاً من Timer.`,
          });
        }
        if ((rung.coil.kind === 'CTU' || rung.coil.kind === 'CTR_RESET') && matchedTag.type !== 'Counter') {
          messages.push({
            id: `diag_type_ctr_${rung.id}`,
            severity: 'warning',
            networkIndex: netNum,
            message: `Network ${netNum}: العداد ${rung.coil.kind} مرتبط بالعلامة "${matchedTag.name}" من نوع ${matchedTag.type} بدلاً من Counter.`,
          });
        }
      }

      if (rung.coil.kind === 'COIL') {
        const list = coilUsage.get(baseCoil) ?? [];
        list.push(netNum);
        coilUsage.set(baseCoil, list);
      }
    }
  });

  for (const [op, nets] of coilUsage.entries()) {
    if (nets.length > 1) {
      messages.push({
        id: `diag_dup_coil_${op}`,
        severity: 'warning',
        message: `تعارض منطقي: ملف الخرج "${op}" مكرر في الشبكات (${nets.join(', ')})؛ الشبكة الأخيرة ستطغى على السابقة.`,
      });
    }
  }

  if (messages.length === 0) {
    messages.push({
      id: 'diag_ok',
      severity: 'info',
      message: `تم فحص البرنامج (${program.rungs.length} شبكات و${tags.length} علامة): المنطق سليم ولا توجد أخطاء أو علامات مفقودة.`,
    });
  }

  return messages;
}

export function executePlcScan(
  program: PlcProgram | undefined,
  inputs: Record<string, boolean>,
  prevMem: PlcRuntimeMemory | undefined,
  dt: number,
  analogPercent = 0,
  hmiMarkers?: Record<string, boolean>,
  tagsOverride?: PlcTag[]
): PlcRuntimeMemory {
  const prog = program ?? getDefaultPlcProgram('conveyor_sorter');
  const activeTags = tagsOverride ?? prog.tags;
  const base = prevMem ? (JSON.parse(JSON.stringify(prevMem)) as PlcRuntimeMemory) : createEmptyPlcMemory();
  const nextInputs: Record<string, boolean> = {
    I0: Boolean(inputs.I0),
    I1: Boolean(inputs.I1),
    I2: Boolean(inputs.I2),
    I3: Boolean(inputs.I3),
    I4: Boolean(inputs.I4),
    I5: Boolean(inputs.I5),
  };
  for (const [k, v] of Object.entries(inputs)) {
    nextInputs[normalizePlcAddress(k)] = Boolean(v);
  }
  base.inputs = nextInputs;
  base.words.AI0 = Math.round(analogPercent);
  if (hmiMarkers) {
    for (const [k, v] of Object.entries(hmiMarkers)) {
      base.markers[normalizePlcAddress(k)] = Boolean(v);
    }
  }

  let err: string | undefined;
  if (prog.activeLanguage === 'lad') {
    executeLadder(prog.rungs ?? [], base, dt, activeTags);
  } else if (prog.activeLanguage === 'fbd') {
    executeFbd(prog.fbdBlocks ?? [], base, dt);
  } else {
    err = executeStCode(prog.stCode ?? '', base, dt);
  }

  base.lastError = err;
  base.scanCount += 1;
  base.prevInputs = { ...base.inputs };
  return base;
}
