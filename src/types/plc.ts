export type PlcLanguage = 'lad' | 'fbd' | 'st';

export type PlcBrandId =
  | 'siemens_s7_1200'
  | 'siemens_logo_8'
  | 'schneider_m221'
  | 'delta_dvp_fx'
  | 'ab_micro850'
  | 'eaton_easy'
  | 'abb_ac500';

export type LadderContactKind = 'NO' | 'NC' | 'P_EDGE' | 'GT_AI' | 'LT_AI' | 'TIMER_Q' | 'CTR_Q';
export type LadderCoilKind = 'COIL' | 'SET' | 'RESET' | 'TON' | 'TOF' | 'CTU' | 'CTR_RESET';

export type PlcTagType = 'Bool' | 'Timer' | 'Counter';

export interface PlcTag {
  id: string;
  name: string;
  address: string; // e.g. 'I0.0', 'M10.0', 'Q0.0', 'T0', 'C0'
  type: PlcTagType;
  comment: string;
}

export interface PlcDiagnosticMessage {
  id: string;
  severity: 'error' | 'warning' | 'info';
  networkIndex?: number;
  message: string;
}

export interface LadderContact {
  id: string;
  kind: LadderContactKind;
  operand: string; // e.g. 'I0.0', 'M10.0', 'Q0.0', 'T0', 'C0', 'AI0'
  tagName?: string;
  compareVal?: number;
}

export interface LadderRung {
  id: string;
  comment?: string;
  contacts: LadderContact[]; // Series AND contacts
  orBranch?: LadderContact[]; // Optional parallel OR branch across series contacts
  coil: {
    kind: LadderCoilKind;
    operand: string; // e.g. 'Q0.0', 'M10.0', 'T0', 'C0'
    tagName?: string;
    preset?: number; // Seconds for TON/TOF, count for CTU
  };
}

export type FbdBlockType = 'AND' | 'OR' | 'XOR' | 'NOT' | 'SR' | 'TON' | 'TOF' | 'CTU';

export interface FbdBlock {
  id: string; // e.g. 'B1'
  type: FbdBlockType;
  in1: string; // 'I0.0' | 'B1' | 'M0' | 'Q0.0' | '1' | '0'
  in2?: string; // second input or Reset for SR/CTU
  preset?: number; // seconds for TON/TOF or count for CTU
  outputTag?: string; // optional coil assigned directly e.g. 'Q0.0' or 'M0'
  label?: string;
}

export interface PlcProgram {
  activeLanguage: PlcLanguage;
  brand?: PlcBrandId;
  rungs: LadderRung[];
  fbdBlocks: FbdBlock[];
  stCode: string;
  tags?: PlcTag[];
}

export interface PlcTimerState {
  et: number;
  q: boolean;
  prevIn?: boolean;
}

export interface PlcCounterState {
  cv: number;
  q: boolean;
  prevCu?: boolean;
}

export interface PlcRuntimeMemory {
  inputs: Record<string, boolean>; // I0..I5
  outputs: Record<string, boolean>; // Q0..Q3
  markers: Record<string, boolean>; // M0..M7
  words: Record<string, number>; // MW0..MW7
  timers: Record<string, PlcTimerState>; // T0..T3
  counters: Record<string, PlcCounterState>; // C0..C3
  prevInputs: Record<string, boolean>;
  blockOut: Record<string, boolean>; // B1..B12 for FBD live debugging
  rungEnergized: Record<string, boolean>; // live highlight per rung id
  scanCount: number;
  lastError?: string;
}
