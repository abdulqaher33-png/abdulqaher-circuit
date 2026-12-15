import React, { useMemo, useState } from 'react';
import {
  Zap,
  Cpu,
  Cable,
  Gauge,
  BatteryCharging,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  HelpCircle,
  Activity,
  ArrowRightLeft,
  RotateCcw,
  Check,
} from 'lucide-react';
import { SmartNumberInput } from './SmartNumberInput';

interface ElectricianCalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

type ElecTab = 'motor_starter' | 'cable_sizing' | 'power_amps' | 'capacitor' | 'drives_vfd';

const STD_VFD_KW = [0.75, 1.5, 2.2, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110, 132, 160, 200, 250, 315];

// Standard IEC AC-3 Contactor Current Ratings (Amps)
const STD_CONTACTORS_AC3 = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95, 115, 150, 185, 225, 265, 330, 400, 500, 630, 800, 1000];

// Standard IEC Circuit Breaker Ratings (MCB / MCCB / ACB)
const STD_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250];

// Standard Thermal Overload Relay Brackets
const STD_OVERLOAD_RANGES: Array<{ min: number; max: number; label: string }> = [
  { min: 0.63, max: 1, label: '0.63 – 1 A' },
  { min: 1, max: 1.6, label: '1 – 1.6 A' },
  { min: 1.6, max: 2.5, label: '1.6 – 2.5 A' },
  { min: 2.5, max: 4, label: '2.5 – 4 A' },
  { min: 4, max: 6, label: '4 – 6 A' },
  { min: 5.5, max: 8, label: '5.5 – 8 A' },
  { min: 7, max: 10, label: '7 – 10 A' },
  { min: 9, max: 13, label: '9 – 13 A' },
  { min: 12, max: 18, label: '12 – 18 A' },
  { min: 16, max: 24, label: '16 – 24 A' },
  { min: 23, max: 32, label: '23 – 32 A' },
  { min: 30, max: 40, label: '30 – 40 A' },
  { min: 37, max: 50, label: '37 – 50 A' },
  { min: 48, max: 65, label: '48 – 65 A' },
  { min: 63, max: 80, label: '63 – 80 A' },
  { min: 80, max: 104, label: '80 – 104 A' },
  { min: 95, max: 120, label: '95 – 120 A' },
  { min: 110, max: 150, label: '110 – 150 A' },
  { min: 130, max: 185, label: '130 – 185 A' },
  { min: 160, max: 240, label: '160 – 240 A' },
  { min: 200, max: 315, label: '200 – 315 A' },
  { min: 280, max: 400, label: '280 – 400 A' },
  { min: 350, max: 500, label: '350 – 500 A' },
  { min: 450, max: 630, label: '450 – 630 A' },
  { min: 550, max: 800, label: '550 – 800 A' },
];

// IEC 60364-5-52 XLPE/PVC Copper & Aluminum Reference Table (up to 2x300 mm² parallel runs)
interface CableSpec {
  label: string;
  runs: number;
  areaPerRun: number;
  totalArea: number;
  cuAmps: number;
  alAmps: number;
  reactanceOhmPerKm: number;
}

const CABLE_TABLE: CableSpec[] = [
  { label: '1.5 mm²', runs: 1, areaPerRun: 1.5, totalArea: 1.5, cuAmps: 17.5, alAmps: 0, reactanceOhmPerKm: 0.11 },
  { label: '2.5 mm²', runs: 1, areaPerRun: 2.5, totalArea: 2.5, cuAmps: 24, alAmps: 0, reactanceOhmPerKm: 0.105 },
  { label: '4 mm²', runs: 1, areaPerRun: 4, totalArea: 4, cuAmps: 32, alAmps: 25, reactanceOhmPerKm: 0.10 },
  { label: '6 mm²', runs: 1, areaPerRun: 6, totalArea: 6, cuAmps: 41, alAmps: 32, reactanceOhmPerKm: 0.095 },
  { label: '10 mm²', runs: 1, areaPerRun: 10, totalArea: 10, cuAmps: 57, alAmps: 44, reactanceOhmPerKm: 0.09 },
  { label: '16 mm²', runs: 1, areaPerRun: 16, totalArea: 16, cuAmps: 76, alAmps: 59, reactanceOhmPerKm: 0.085 },
  { label: '25 mm²', runs: 1, areaPerRun: 25, totalArea: 25, cuAmps: 101, alAmps: 78, reactanceOhmPerKm: 0.082 },
  { label: '35 mm²', runs: 1, areaPerRun: 35, totalArea: 35, cuAmps: 125, alAmps: 97, reactanceOhmPerKm: 0.080 },
  { label: '50 mm²', runs: 1, areaPerRun: 50, totalArea: 50, cuAmps: 151, alAmps: 118, reactanceOhmPerKm: 0.078 },
  { label: '70 mm²', runs: 1, areaPerRun: 70, totalArea: 70, cuAmps: 192, alAmps: 150, reactanceOhmPerKm: 0.076 },
  { label: '95 mm²', runs: 1, areaPerRun: 95, totalArea: 95, cuAmps: 232, alAmps: 183, reactanceOhmPerKm: 0.075 },
  { label: '120 mm²', runs: 1, areaPerRun: 120, totalArea: 120, cuAmps: 269, alAmps: 212, reactanceOhmPerKm: 0.074 },
  { label: '150 mm²', runs: 1, areaPerRun: 150, totalArea: 150, cuAmps: 309, alAmps: 245, reactanceOhmPerKm: 0.073 },
  { label: '185 mm²', runs: 1, areaPerRun: 185, totalArea: 185, cuAmps: 353, alAmps: 280, reactanceOhmPerKm: 0.072 },
  { label: '240 mm²', runs: 1, areaPerRun: 240, totalArea: 240, cuAmps: 415, alAmps: 330, reactanceOhmPerKm: 0.071 },
  { label: '300 mm²', runs: 1, areaPerRun: 300, totalArea: 300, cuAmps: 477, alAmps: 381, reactanceOhmPerKm: 0.070 },
  { label: '2 × 150 mm² (توازي)', runs: 2, areaPerRun: 150, totalArea: 300, cuAmps: 605, alAmps: 480, reactanceOhmPerKm: 0.037 },
  { label: '2 × 185 mm² (توازي)', runs: 2, areaPerRun: 185, totalArea: 370, cuAmps: 690, alAmps: 545, reactanceOhmPerKm: 0.036 },
  { label: '2 × 240 mm² (توازي)', runs: 2, areaPerRun: 240, totalArea: 480, cuAmps: 810, alAmps: 645, reactanceOhmPerKm: 0.0355 },
  { label: '2 × 300 mm² (توازي)', runs: 2, areaPerRun: 300, totalArea: 600, cuAmps: 930, alAmps: 745, reactanceOhmPerKm: 0.035 },
];

function pickStandard(val: number, list: number[]): number {
  return list.find((s) => s >= val) ?? list[list.length - 1];
}

function pickOverloadBracket(settingAmps: number): { min: number; max: number; label: string } {
  return (
    STD_OVERLOAD_RANGES.find((r) => settingAmps >= r.min * 0.9 && settingAmps <= r.max * 0.98) ??
    STD_OVERLOAD_RANGES.find((r) => r.max >= settingAmps) ??
    STD_OVERLOAD_RANGES[STD_OVERLOAD_RANGES.length - 1]
  );
}

function computeVoltageDrop(
  currentA: number,
  lengthM: number,
  voltage: number,
  system: 'dc' | '1ph' | '3ph',
  material: 'cu' | 'al',
  cosPhi: number,
  cable: CableSpec
): { dropV: number; dropPct: number; powerLossW: number } {
  // Resistivity at 70°C operating temp: Cu ≈ 0.0215 Ω·mm²/m, Al ≈ 0.035 Ω·mm²/m
  const rho = material === 'cu' ? 0.0215 : 0.035;
  const rPerKm = (rho * 1000) / cable.totalArea;
  const xPerKm = system === 'dc' ? 0 : cable.reactanceOhmPerKm;
  const sinPhi = system === 'dc' ? 0 : Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
  const zEffOhmPerKm = rPerKm * (system === 'dc' ? 1 : cosPhi) + xPerKm * sinPhi;
  const kFactor = system === '3ph' ? Math.sqrt(3) : 2;
  const dropV = (kFactor * currentA * (lengthM / 1000) * zEffOhmPerKm);
  const dropPct = voltage > 0 ? (dropV / voltage) * 100 : 0;
  const conductors = system === '3ph' ? 3 : 2;
  const powerLossW = conductors * currentA * currentA * ((rho * lengthM) / cable.totalArea);
  return { dropV, dropPct, powerLossW };
}

export const ElectricianCalculatorModal: React.FC<ElectricianCalculatorModalProps> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ElecTab>('motor_starter');

  // === TAB 1: MOTOR STARTER & PROTECTION ===
  const [mPowerVal, setMPowerVal] = useState(75);
  const [mPowerUnit, setMPowerUnit] = useState<'kW' | 'HP'>('kW');
  const [mSystem, setMSystem] = useState<'3ph' | '1ph'>('3ph');
  const [mVoltage, setMVoltage] = useState(380);
  const [mStarter, setMStarter] = useState<'dol' | 'star_delta'>('star_delta');
  const [mCosPhi, setMCosPhi] = useState(0.86);
  const [mEtaPct, setMEtaPct] = useState(93);
  const [mCableLen, setMCableLen] = useState(35);
  const [mMaterial, setMMaterial] = useState<'cu' | 'al'>('cu');

  const motorCalc = useMemo(() => {
    const kw = mPowerUnit === 'kW' ? Math.max(0.1, mPowerVal) : Math.max(0.1, mPowerVal * 0.7457);
    const hp = kw * 1.341;
    const eta = Math.max(0.5, Math.min(0.99, mEtaPct / 100));
    const pf = Math.max(0.5, Math.min(1, mCosPhi));
    const V = mSystem === '1ph' ? (mVoltage > 260 ? 220 : mVoltage) : mVoltage;

    const flc =
      mSystem === '3ph'
        ? (kw * 1000) / (Math.sqrt(3) * V * eta * pf)
        : (kw * 1000) / (V * eta * pf);

    const isSD = mSystem === '3ph' && mStarter === 'star_delta';
    const phaseCurrent = isSD ? flc / Math.sqrt(3) : flc;
    const starCurrent = isSD ? flc / 3 : flc;

    // Starting current estimate
    const lraDol = flc * 6.5;
    const lraActual = isSD ? flc * 2.2 : lraDol;

    // Contactor AC-3 selection with industrial safety margin
    const mainContactor = isSD
      ? pickStandard(phaseCurrent * 1.12, STD_CONTACTORS_AC3)
      : pickStandard(flc * 1.15, STD_CONTACTORS_AC3);
    const deltaContactor = isSD ? mainContactor : 0;
    const starContactor = isSD ? pickStandard(starCurrent * 1.15, STD_CONTACTORS_AC3) : 0;

    // Overload dial setting & range
    // Note: in standard Star-Delta, overload is mounted under Main Contactor K1M (sees 0.58 * In)
    const overloadSettingA = isSD ? phaseCurrent : flc;
    const overloadBracket = pickOverloadBracket(overloadSettingA);

    // Breaker (MCB / MCCB / ACB) selection
    // DOL needs ~1.6x FLC (to pass DOL inrush); Star-Delta needs ~1.35x FLC
    const breakerFactor = isSD ? 1.35 : 1.6;
    const breakerAmps = pickStandard(flc * breakerFactor, STD_BREAKERS);
    const breakerType =
      breakerAmps <= 63
        ? isSD
          ? 'MCB Curve C'
          : 'MCB Curve D (يتحمل إقلاع المحرك)'
        : breakerAmps <= 630
        ? 'MCCB قاطع مقولب حراري-مغناطيسي'
        : 'ACB قاطع هوائي رئيسي';

    // Cable sizing for motor feeder (must carry 1.15 * FLC and keep voltage drop <= 3%)
    const currentToCarry = flc * 1.15;
    let recommendedCable = CABLE_TABLE[CABLE_TABLE.length - 1];
    for (const c of CABLE_TABLE) {
      const ampCap = (mMaterial === 'cu' ? c.cuAmps : c.alAmps) * 0.85;
      if (ampCap < currentToCarry) continue;
      const vd = computeVoltageDrop(flc, mCableLen, V, mSystem, mMaterial, pf, c);
      if (vd.dropPct <= 3.0 || c === CABLE_TABLE[CABLE_TABLE.length - 1]) {
        recommendedCable = c;
        break;
      }
    }
    const vdResult = computeVoltageDrop(flc, mCableLen, V, mSystem, mMaterial, pf, recommendedCable);

    // For Star-Delta, two runs go from panel to motor box (each carries 0.58 * FLC)
    const sdPerBranchCable = (() => {
      if (!isSD) return null;
      const brTarget = phaseCurrent * 1.15;
      return (
        CABLE_TABLE.find((c) => (mMaterial === 'cu' ? c.cuAmps : c.alAmps) * 0.85 >= brTarget) ??
        CABLE_TABLE[CABLE_TABLE.length - 1]
      );
    })();

    return {
      kw,
      hp,
      V,
      flc,
      phaseCurrent,
      lraActual,
      isSD,
      mainContactor,
      deltaContactor,
      starContactor,
      overloadSettingA,
      overloadBracket,
      breakerAmps,
      breakerType,
      recommendedCable,
      sdPerBranchCable,
      vdResult,
    };
  }, [mPowerVal, mPowerUnit, mSystem, mVoltage, mStarter, mCosPhi, mEtaPct, mCableLen, mMaterial]);

  // === TAB 2: WIRE / CABLE SIZING ===
  const [cSystem, setCSystem] = useState<'3ph' | '1ph' | 'dc'>('3ph');
  const [cVoltage, setCVoltage] = useState(380);
  const [cInputMode, setCInputMode] = useState<'amps' | 'kw'>('amps');
  const [cCurrentInput, setCCurrentInput] = useState(120);
  const [cKwInput, setCKwInput] = useState(55);
  const [cCosPhi, setCCosPhi] = useState(0.85);
  const [cLength, setCLength] = useState(50);
  const [cMaxDropPct, setCMaxDropPct] = useState(3);
  const [cMaterial, setCMaterial] = useState<'cu' | 'al'>('cu');
  const [cInstallFactor, setCInstallFactor] = useState(0.85);

  const cableCalc = useMemo(() => {
    const I =
      cInputMode === 'amps'
        ? Math.max(0.5, cCurrentInput)
        : cSystem === '3ph'
        ? (cKwInput * 1000) / (Math.sqrt(3) * cVoltage * Math.max(0.5, cCosPhi))
        : cSystem === '1ph'
        ? (cKwInput * 1000) / (cVoltage * Math.max(0.5, cCosPhi))
        : (cKwInput * 1000) / cVoltage;

    let selected = CABLE_TABLE[CABLE_TABLE.length - 1];
    for (const c of CABLE_TABLE) {
      const cap = (cMaterial === 'cu' ? c.cuAmps : c.alAmps) * cInstallFactor;
      if (cap < I * 1.1) continue;
      const vd = computeVoltageDrop(I, cLength, cVoltage, cSystem, cMaterial, cCosPhi, c);
      if (vd.dropPct <= cMaxDropPct) {
        selected = c;
        break;
      }
    }

    const vd = computeVoltageDrop(I, cLength, cVoltage, cSystem, cMaterial, cCosPhi, selected);
    const deratedCap = (cMaterial === 'cu' ? selected.cuAmps : selected.alAmps) * cInstallFactor;
    const breaker = pickStandard(I * 1.25, STD_BREAKERS);
    return { I, selected, vd, deratedCap, breaker };
  }, [cSystem, cVoltage, cInputMode, cCurrentInput, cKwInput, cCosPhi, cLength, cMaxDropPct, cMaterial, cInstallFactor]);

  // === TAB 3: POWER & AMPS CONVERTER ===
  const [pSystem, setPSystem] = useState<'3ph' | '1ph' | 'dc'>('3ph');
  const [pMode, setPMode] = useState<'from_kw' | 'from_amps'>('from_kw');
  const [pVoltage, setPVoltage] = useState(380);
  const [pKwInput, setPKwInput] = useState(110);
  const [pAmpsInput, setPAmpsInput] = useState(195);
  const [pCosPhi, setPCosPhi] = useState(0.85);
  const [pEtaPct, setPEtaPct] = useState(92);
  const [pHoursPerDay, setPHoursPerDay] = useState(8);

  const powerCalc = useMemo(() => {
    const pf = cClamp(pCosPhi, 0.4, 1);
    const eta = cClamp(pEtaPct / 100, 0.4, 1);
    let amps = 0;
    let kwElec = 0;
    let kwMech = 0;
    let kva = 0;
    let kvar = 0;

    if (pMode === 'from_kw') {
      kwElec = Math.max(0.01, pKwInput);
      kwMech = kwElec * eta;
      kva = pSystem === 'dc' ? kwElec : kwElec / pf;
      kvar = pSystem === 'dc' ? 0 : Math.sqrt(Math.max(0, kva * kva - kwElec * kwElec));
      amps =
        pSystem === '3ph'
          ? (kwElec * 1000) / (Math.sqrt(3) * pVoltage * pf)
          : pSystem === '1ph'
          ? (kwElec * 1000) / (pVoltage * pf)
          : (kwElec * 1000) / pVoltage;
    } else {
      amps = Math.max(0.1, pAmpsInput);
      kva =
        pSystem === '3ph'
          ? (Math.sqrt(3) * pVoltage * amps) / 1000
          : (pVoltage * amps) / 1000;
      kwElec = pSystem === 'dc' ? kva : kva * pf;
      kwMech = kwElec * eta;
      kvar = pSystem === 'dc' ? 0 : Math.sqrt(Math.max(0, kva * kva - kwElec * kwElec));
    }

    const hp = kwMech * 1.341;
    const dailyKwh = kwElec * pHoursPerDay;
    const monthlyKwh = dailyKwh * 30;
    const recBreaker = pickStandard(amps * 1.25, STD_BREAKERS);
    const recContactor = pickStandard(amps * 1.15, STD_CONTACTORS_AC3);

    return { amps, kwElec, kwMech, hp, kva, kvar, dailyKwh, monthlyKwh, recBreaker, recContactor };
  }, [pSystem, pMode, pVoltage, pKwInput, pAmpsInput, pCosPhi, pEtaPct, pHoursPerDay]);

  // === TAB 4: CAPACITORS & POWER FACTOR CORRECTION ===
  const [capSubMode, setCapSubMode] = useState<'pf_bank' | 'motor_cap' | 'winding_diagram'>('pf_bank');
  // 4A: PF Correction Bank
  const [pfLoadKw, setPfLoadKw] = useState(200);
  const [pfCurr, setPfCurr] = useState(0.72);
  const [pfTarget, setPfTarget] = useState(0.96);
  const [pfVoltage, setPfVoltage] = useState(380);
  const [pfFreq, setPfFreq] = useState(50);
  const [pfSystem, setPfSystem] = useState<'3ph' | '1ph'>('3ph');

  const pfCalc = useMemo(() => {
    const phi1 = Math.acos(cClamp(pfCurr, 0.3, 0.99));
    const phi2 = Math.acos(cClamp(pfTarget, 0.5, 0.999));
    const kvarNeeded = Math.max(0, pfLoadKw * (Math.tan(phi1) - Math.tan(phi2)));

    const iBefore =
      pfSystem === '3ph'
        ? (pfLoadKw * 1000) / (Math.sqrt(3) * pfVoltage * pfCurr)
        : (pfLoadKw * 1000) / (pfVoltage * pfCurr);
    const iAfter =
      pfSystem === '3ph'
        ? (pfLoadKw * 1000) / (Math.sqrt(3) * pfVoltage * pfTarget)
        : (pfLoadKw * 1000) / (pfVoltage * pfTarget);
    const iSaved = Math.max(0, iBefore - iAfter);
    const savedPct = iBefore > 0 ? (iSaved / iBefore) * 100 : 0;

    // Capacitance (µF)
    // For 3ph Delta connected bank: Q_total = 3 * 2*pi*f * C_delta * V_LL^2  => C_delta = Q / (3 * omega * V^2)
    // For 1ph: C = Q / (omega * V^2)
    const omega = 2 * Math.PI * pfFreq;
    const varTotal = kvarNeeded * 1000;
    const capDeltaUf = (varTotal / (3 * omega * pfVoltage * pfVoltage)) * 1e6;
    const capSingleUf = (varTotal / (omega * pfVoltage * pfVoltage)) * 1e6;

    const capCurrentA =
      pfSystem === '3ph'
        ? varTotal / (Math.sqrt(3) * pfVoltage)
        : varTotal / pfVoltage;
    const capBreakerA = pickStandard(capCurrentA * 1.43, STD_BREAKERS);
    const capContactorA = pickStandard(capCurrentA * 1.35, STD_CONTACTORS_AC3);

    return {
      kvarNeeded,
      iBefore,
      iAfter,
      iSaved,
      savedPct,
      capDeltaUf,
      capSingleUf,
      capCurrentA,
      capBreakerA,
      capContactorA,
    };
  }, [pfLoadKw, pfCurr, pfTarget, pfVoltage, pfFreq, pfSystem]);

  // 4B: Motor Run & Start Capacitor
  const [mcType, setMcType] = useState<'1ph_motor' | '3ph_to_1ph'>('1ph_motor');
  const [mcPowerKw, setMcPowerKw] = useState(1.5);
  const [mcVoltage, setMcVoltage] = useState(220);
  const [mcFreq, setMcFreq] = useState(50);

  const motorCapCalc = useMemo(() => {
    const hp = mcPowerKw * 1.341;
    // Standard engineering formula: C_run (µF) = (I * 1000) / (2 * pi * f * V) * K ≈ P(W)*eta*...
    // Standard practical Run Capacitor rule at 220V 50Hz: ~40–45 µF/kW for 1Ph; ~70 µF/kW for 3Ph-to-1Ph Steinmetz
    const baseFactor = mcType === '3ph_to_1ph' ? 70 : 42;
    const voltScale = (220 / mcVoltage) * (220 / mcVoltage);
    const freqScale = 50 / mcFreq;
    const runUf = mcPowerKw * baseFactor * voltScale * freqScale;
    const startUf = runUf * (mcType === '3ph_to_1ph' ? 2.5 : 3.2);
    const motorAmps = (mcPowerKw * 1000) / (mcVoltage * 0.82 * 0.85);
    const shaftPowerOut = mcType === '3ph_to_1ph' ? mcPowerKw * 0.72 : mcPowerKw;

    return { hp, runUf, startUf, motorAmps, shaftPowerOut };
  }, [mcType, mcPowerKw, mcVoltage, mcFreq]);

  // 4C: Motor Winding Identification Simulator & C-R-S Finder
  const [testR12, setTestR12] = useState<number>(26);
  const [testR23, setTestR23] = useState<number>(8);
  const [testR13, setTestR13] = useState<number>(18);
  const [diagramMotorType, setDiagramMotorType] = useState<'psc' | 'csir' | 'cscr'>('psc');

  const terminalAnalysis = useMemo(() => {
    const r12 = Number(testR12) || 0;
    const r23 = Number(testR23) || 0;
    const r13 = Number(testR13) || 0;

    if (r12 <= 0 || r23 <= 0 || r13 <= 0) {
      return {
        valid: false,
        message: 'يرجى إدخال قيم مقاومة موجبة أكبر من صفر لجميع الأزواج الثلاثة.',
        commonTerm: 0,
        runTerm: 0,
        startTerm: 0,
        rCommonRun: 0,
        rCommonStart: 0,
        maxR: 0,
        sum: 0,
        diffPct: 0,
        isSumHealthy: false,
      };
    }

    let commonTerm = 3;
    let runTerm = 2;
    let startTerm = 1;
    let maxR = r12;
    let rCommonRun = r23;
    let rCommonStart = r13;

    if (r12 >= r23 && r12 >= r13) {
      commonTerm = 3;
      maxR = r12;
      if (r23 <= r13) {
        runTerm = 2;
        startTerm = 1;
        rCommonRun = r23;
        rCommonStart = r13;
      } else {
        runTerm = 1;
        startTerm = 2;
        rCommonRun = r13;
        rCommonStart = r23;
      }
    } else if (r23 >= r12 && r23 >= r13) {
      commonTerm = 1;
      maxR = r23;
      if (r12 <= r13) {
        runTerm = 2;
        startTerm = 3;
        rCommonRun = r12;
        rCommonStart = r13;
      } else {
        runTerm = 3;
        startTerm = 2;
        rCommonRun = r13;
        rCommonStart = r12;
      }
    } else {
      commonTerm = 2;
      maxR = r13;
      if (r12 <= r23) {
        runTerm = 1;
        startTerm = 3;
        rCommonRun = r12;
        rCommonStart = r23;
      } else {
        runTerm = 3;
        startTerm = 1;
        rCommonRun = r23;
        rCommonStart = r12;
      }
    }

    const sum = rCommonRun + rCommonStart;
    const diffPct = sum > 0 ? (Math.abs(maxR - sum) / sum) * 100 : 0;
    const isSumHealthy = diffPct < 15;

    return {
      valid: true,
      message: '',
      commonTerm,
      runTerm,
      startTerm,
      rCommonRun,
      rCommonStart,
      maxR,
      sum,
      diffPct,
      isSumHealthy,
    };
  }, [testR12, testR23, testR13]);

  // === TAB 5: VFD INVERTERS, SERVO, STEPPER & INDUCTOR REACTANCE ===
  const [vfdPowerKw, setVfdPowerKw] = useState(4);
  const [vfdInputPhase, setVfdInputPhase] = useState<'1ph_220' | '3ph_380'>('3ph_380');
  const [vfdTargetHz, setVfdTargetHz] = useState(50);
  const [vfdPoles, setVfdPoles] = useState<2 | 4 | 6>(4);
  const [vfdDuty, setVfdDuty] = useState<'normal' | 'heavy'>('heavy');
  const [vfdInductanceMh, setVfdInductanceMh] = useState(10);

  const [servoKw, setServoKw] = useState(1.5);
  const [servoRpm, setServoRpm] = useState(1500);
  const [stpAngleDeg, setStpAngleDeg] = useState<1.8 | 0.9>(1.8);
  const [stpMicrostep, setStpMicrostep] = useState(8);
  const [stpPulseHz, setStpPulseHz] = useState(1600);

  const vfdDriveCalc = useMemo(() => {
    const kw = Math.max(0.25, vfdPowerKw);
    const motorVolts = vfdInputPhase === '1ph_220' ? 220 : 380;
    const outputAmps = (kw * 1000) / (Math.sqrt(3) * motorVolts * 0.85 * 0.90);
    const inputAmps =
      vfdInputPhase === '1ph_220'
        ? (kw * 1000) / (220 * 0.88 * 0.72)
        : outputAmps * 1.08;
    const dcBusVolts = vfdInputPhase === '1ph_220' ? 311 : 538;
    const recVfdKw = pickStandard(vfdDuty === 'heavy' ? kw * 1.2 : kw, STD_VFD_KW);
    const syncRpm = (120 * vfdTargetHz) / vfdPoles;
    const estShaftRpm = Math.round(syncRpm * 0.965);
    const outVolts = Math.round(motorVolts * Math.min(1, vfdTargetHz / 50));
    const dcPeak = vfdInputPhase === '1ph_220' ? 390 : 760;
    const brakeOhm = Math.max(8, Math.round((dcPeak * dcPeak) / (kw * 1000 * 0.85)));
    const brakeWatts = Math.max(100, Math.round(kw * 1000 * (vfdDuty === 'heavy' ? 0.25 : 0.15)));
    const inputBreaker = pickStandard(inputAmps * 1.25, STD_BREAKERS);
    const inputCable =
      CABLE_TABLE.find((c) => c.cuAmps * 0.85 >= inputAmps * 1.2) ?? CABLE_TABLE[CABLE_TABLE.length - 1];
    const xlLineOhm = 2 * Math.PI * 50 * (Math.max(0.1, vfdInductanceMh) / 1000);
    const xlAtFreqOhm = 2 * Math.PI * vfdTargetHz * (Math.max(0.1, vfdInductanceMh) / 1000);
    const chokeDropV = inputAmps * xlLineOhm;

    return {
      outputAmps,
      inputAmps,
      dcBusVolts,
      recVfdKw,
      syncRpm,
      estShaftRpm,
      outVolts,
      brakeOhm,
      brakeWatts,
      inputBreaker,
      inputCable,
      xlLineOhm,
      xlAtFreqOhm,
      chokeDropV,
    };
  }, [vfdPowerKw, vfdInputPhase, vfdTargetHz, vfdPoles, vfdDuty, vfdInductanceMh]);

  const motionCalc = useMemo(() => {
    const sKw = Math.max(0.1, servoKw);
    const sRpm = Math.max(50, servoRpm);
    const servoTorqueNm = (9550 * sKw) / sRpm;
    const servoInputAmps = (sKw * 1000) / (220 * 0.92 * 0.95);
    const fullStepsPerRev = Math.round(360 / stpAngleDeg);
    const pulsesPerRev = fullStepsPerRev * Math.max(1, stpMicrostep);
    const degPerPulse = 360 / pulsesPerRev;
    const stepperRpm = (Math.max(1, stpPulseHz) * 60) / pulsesPerRev;

    return {
      servoTorqueNm,
      servoInputAmps,
      fullStepsPerRev,
      pulsesPerRev,
      degPerPulse,
      stepperRpm,
    };
  }, [servoKw, servoRpm, stpAngleDeg, stpMicrostep, stpPulseHz]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[93dvh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                حاسبة الكهربائي الصناعية الشاملة (حتى 300 كيلوواط)
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                حماية وتشغيل المحركات · قطر السلك وهبوط الجهد · الإنفرترات VFD والسيرفو والستيبر والملفات · المكثفات ومعامل القدرة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="no-scrollbar flex items-center gap-1 px-3 sm:px-4 pt-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 overflow-x-auto shrink-0">
          {[
            { id: 'motor_starter' as ElecTab, label: 'حماية وتشغيل المحرك (كونتاكتور/أوفرلود/قاطع/سلك)', icon: Cpu },
            { id: 'cable_sizing' as ElecTab, label: 'قطر السلك وهبوط الجهد', icon: Cable },
            { id: 'power_amps' as ElecTab, label: 'حاسبة القدرة والسحب (kW / A / HP)', icon: Gauge },
            { id: 'capacitor' as ElecTab, label: 'المكثفات وتحسين معامل القدرة', icon: BatteryCharging },
            { id: 'drives_vfd' as ElecTab, label: 'الإنفرترات والسيرفو والستيبر والملفات (VFD)', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-amber-600 text-amber-700 dark:text-amber-400 bg-white dark:bg-slate-900'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 sm:space-y-5">
          {/* === TAB 1: MOTOR STARTER SIZING === */}
          {activeTab === 'motor_starter' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Inputs */}
              <div className="lg:col-span-5 space-y-4 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                  بيانات المحرك وظروف التشغيل
                </h3>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      قدرة المحرك:
                    </label>
                    <div className="flex rounded overflow-hidden border border-slate-300 dark:border-slate-700 text-[10px]">
                      {(['kW', 'HP'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setMPowerUnit(u)}
                          className={`px-2 py-0.5 font-mono font-semibold cursor-pointer ${
                            mPowerUnit === u
                              ? 'bg-amber-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <SmartNumberInput
                      min={0.1}
                      max={500}
                      step={0.5}
                      fallback={75}
                      value={mPowerVal}
                      onChange={setMPowerVal}
                      className="w-36 h-8"
                      inputClassName="text-sm font-bold px-1.5"
                    />
                    <input
                      type="range"
                      min={0.5}
                      max={300}
                      step={0.5}
                      value={Math.min(300, mPowerVal)}
                      onChange={(e) => setMPowerVal(Number(e.target.value))}
                      className="flex-1 accent-amber-600"
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1 mt-2">
                    {[4, 11, 22, 45, 75, 110, 160, 200, 250, 300].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          setMPowerUnit('kW');
                          setMPowerVal(v);
                          if (v >= 11) setMStarter('star_delta');
                        }}
                        className={`py-1 rounded text-[10px] font-mono border cursor-pointer ${
                          mPowerUnit === 'kW' && mPowerVal === v
                            ? 'bg-amber-600 text-white border-amber-600 font-bold'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {v}kW
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      نوع التغذية
                    </label>
                    <select
                      value={mSystem}
                      onChange={(e) => {
                        const sys = e.target.value as '3ph' | '1ph';
                        setMSystem(sys);
                        setMVoltage(sys === '1ph' ? 220 : 380);
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="3ph">ثلاثي الطور (3 Phase)</option>
                      <option value="1ph">أحادي الطور (1 Phase)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      جهد المصدر (V)
                    </label>
                    <select
                      value={mVoltage}
                      onChange={(e) => setMVoltage(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {mSystem === '3ph' ? (
                        <>
                          <option value={380}>380V</option>
                          <option value={400}>400V</option>
                          <option value={415}>415V</option>
                          <option value={220}>220V 3~</option>
                          <option value={690}>690V</option>
                        </>
                      ) : (
                        <>
                          <option value={220}>220V</option>
                          <option value={230}>230V</option>
                          <option value={110}>110V</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {mSystem === '3ph' && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      طريقة البدء (Starter)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMStarter('dol')}
                        className={`py-1.5 px-2 text-xs rounded border font-medium cursor-pointer ${
                          mStarter === 'dol'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        مباشر (DOL)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMStarter('star_delta')}
                        className={`py-1.5 px-2 text-xs rounded border font-medium cursor-pointer ${
                          mStarter === 'star_delta'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        نجمة / مثلث (Y / Δ)
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      معامل القدرة (cosφ)
                    </label>
                    <SmartNumberInput
                      min={0.6}
                      max={1}
                      step={0.01}
                      fallback={0.85}
                      value={mCosPhi}
                      onChange={setMCosPhi}
                      className="w-full h-7"
                      inputClassName="text-xs px-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      كفاءة المحرك (%)
                    </label>
                    <SmartNumberInput
                      min={65}
                      max={98}
                      step={1}
                      fallback={90}
                      value={mEtaPct}
                      onChange={setMEtaPct}
                      className="w-full h-7"
                      inputClassName="text-xs px-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      طول الكابل (متر)
                    </label>
                    <SmartNumberInput
                      min={1}
                      max={1000}
                      step={5}
                      fallback={35}
                      value={mCableLen}
                      onChange={setMCableLen}
                      className="w-full h-7"
                      inputClassName="text-xs px-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      معدن السلك
                    </label>
                    <select
                      value={mMaterial}
                      onChange={(e) => setMMaterial(e.target.value as 'cu' | 'al')}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="cu">نحاس (Copper)</option>
                      <option value="al">ألمنيوم (Aluminum)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Results */}
              <div className="lg:col-span-7 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                    <div className="text-[11px] text-sky-700 dark:text-sky-300">تيار المحرك الكامل (In)</div>
                    <div className="text-xl font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                      {motorCalc.flc.toFixed(1)} A
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {motorCalc.kw.toFixed(1)} kW / {motorCalc.hp.toFixed(1)} HP
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                    <div className="text-[11px] text-amber-700 dark:text-amber-300">تيار الإقلاع التقريبي</div>
                    <div className="text-xl font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                      {Math.round(motorCalc.lraActual)} A
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {motorCalc.isSD ? 'توصيل نجمة/مثلث (×2.2)' : 'بدء مباشر DOL (×6.5)'}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300">القاطع الرئيسي (Breaker)</div>
                    <div className="text-xl font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                      {motorCalc.breakerAmps} A
                    </div>
                    <div className="text-[10px] text-slate-500">{motorCalc.breakerType}</div>
                  </div>

                  <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                    <div className="text-[11px] text-indigo-700 dark:text-indigo-300">الكابل المغذي للوحة</div>
                    <div className="text-lg font-bold font-mono text-indigo-800 dark:text-indigo-200 mt-0.5">
                      {motorCalc.recommendedCable.label}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      هبوط: {motorCalc.vdResult.dropPct.toFixed(2)}% ({motorCalc.vdResult.dropV.toFixed(1)}V)
                    </div>
                  </div>
                </div>

                {/* Contactor & Overload Detailed Engineering Breakdown */}
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    اختيار الكونتاكتورات والأوفرلود والكابلات المناسبة:
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-1.5">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        {motorCalc.isSD ? 'الكونتاكتورات (دائرة نجمة/مثلث Y/Δ):' : 'الكونتاكتور الرئيسي (DOL AC-3):'}
                      </div>
                      {motorCalc.isSD ? (
                        <div className="space-y-1 font-mono text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-slate-500">الرئيسي (K1M):</span>
                            <span className="font-bold text-sky-700 dark:text-sky-400">
                              {motorCalc.mainContactor} A (AC-3)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">الدلتا (K3D):</span>
                            <span className="font-bold text-sky-700 dark:text-sky-400">
                              {motorCalc.deltaContactor} A (AC-3)
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">النجمة (K2Y):</span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              {motorCalc.starContactor} A (AC-3)
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="font-mono text-base font-bold text-sky-700 dark:text-sky-400">
                          كونتاكتور {motorCalc.mainContactor} A (تصنيف AC-3)
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-1.5">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        ضبط الأوفرلود الحراري (Overload Relay):
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] text-slate-500">نطاق الأوفرلود المقترح:</span>
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                          {motorCalc.overloadBracket.label}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] text-slate-500">قيمة ضبط المؤشر بدقة:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {motorCalc.overloadSettingA.toFixed(1)} A
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        {motorCalc.isSD
                          ? 'يركّب أسفل الكونتاكتور الرئيسي K1M ويُضبط على 0.58 × In.'
                          : 'يركّب بعد الكونتاكتور ويُضبط عند تيار الحمل الكامل 1.0 × In.'}
                      </p>
                    </div>
                  </div>

                  {motorCalc.isSD && motorCalc.sdPerBranchCable && (
                    <div className="p-2.5 rounded-md bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-900 dark:text-sky-200 flex items-center justify-between">
                      <span>مقطع الكابل بين اللوحة والمحرك (6 أطراف، خطّين متوازيين لكل فرع 0.58×In):</span>
                      <span className="font-mono font-bold">2 × ({motorCalc.sdPerBranchCable.label})</span>
                    </div>
                  )}

                  {motorCalc.kw >= 15 && mStarter === 'dol' && mSystem === '3ph' && (
                    <div className="p-2.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      قدرة المحرك ({motorCalc.kw.toFixed(0)} kW) كبيرة على البدء المباشر؛ يُنصح هندسياً بالتحويل إلى (نجمة/مثلث) أو سوفت ستارتر لتخفيض تيار البدء إلى الثلث.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* === TAB 2: WIRE & VOLTAGE DROP === */}
          {activeTab === 'cable_sizing' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                  معطيات السلك وطول المسافة
                </h3>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">النظام والطور</label>
                    <select
                      value={cSystem}
                      onChange={(e) => {
                        const s = e.target.value as '3ph' | '1ph' | 'dc';
                        setCSystem(s);
                        setCVoltage(s === '3ph' ? 380 : s === '1ph' ? 220 : 24);
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="3ph">ثلاثي الطور 3~</option>
                      <option value="1ph">أحادي الطور 1~</option>
                      <option value="dc">تيار مستمر DC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الجهد (فولت)</label>
                    <select
                      value={cVoltage}
                      onChange={(e) => setCVoltage(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {cSystem === '3ph' ? (
                        <>
                          <option value={380}>380V</option>
                          <option value={400}>400V</option>
                          <option value={415}>415V</option>
                        </>
                      ) : cSystem === '1ph' ? (
                        <>
                          <option value={220}>220V</option>
                          <option value={230}>230V</option>
                          <option value={110}>110V</option>
                        </>
                      ) : (
                        <>
                          <option value={12}>12V DC</option>
                          <option value={24}>24V DC</option>
                          <option value={48}>48V DC</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">الإدخال حسب:</label>
                    <div className="flex rounded overflow-hidden border border-slate-300 dark:border-slate-700 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setCInputMode('amps')}
                        className={`px-2 py-0.5 cursor-pointer ${
                          cInputMode === 'amps' ? 'bg-sky-600 text-white' : 'bg-white dark:bg-slate-800'
                        }`}
                      >
                        أمبير (A)
                      </button>
                      <button
                        type="button"
                        onClick={() => setCInputMode('kw')}
                        className={`px-2 py-0.5 cursor-pointer ${
                          cInputMode === 'kw' ? 'bg-sky-600 text-white' : 'bg-white dark:bg-slate-800'
                        }`}
                      >
                        كيلوواط (kW)
                      </button>
                    </div>
                  </div>
                  {cInputMode === 'amps' ? (
                    <SmartNumberInput
                      min={1}
                      max={1000}
                      step={5}
                      fallback={120}
                      value={cCurrentInput}
                      onChange={setCCurrentInput}
                      className="w-full h-8"
                      inputClassName="text-sm font-bold px-2"
                    />
                  ) : (
                    <SmartNumberInput
                      min={0.1}
                      max={500}
                      step={0.5}
                      fallback={55}
                      value={cKwInput}
                      onChange={setCKwInput}
                      className="w-full h-8"
                      inputClassName="text-sm font-bold px-2"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      طول السلك (متر)
                    </label>
                    <SmartNumberInput
                      min={1}
                      max={1000}
                      step={5}
                      fallback={50}
                      value={cLength}
                      onChange={setCLength}
                      className="w-full h-7"
                      inputClassName="text-xs px-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      أقصى هبوط جهد (%)
                    </label>
                    <select
                      value={cMaxDropPct}
                      onChange={(e) => setCMaxDropPct(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value={1.5}>1.5% (حساس / تحكم)</option>
                      <option value={3}>3.0% (إنارة / قياسي)</option>
                      <option value={5}>5.0% (محركات / أحمال)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">مادة الموصل</label>
                    <select
                      value={cMaterial}
                      onChange={(e) => setCMaterial(e.target.value as 'cu' | 'al')}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="cu">نحاس (Cu)</option>
                      <option value="al">ألمنيوم (Al)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طريقة التمديد</label>
                    <select
                      value={cInstallFactor}
                      onChange={(e) => setCInstallFactor(Number(e.target.value))}
                      className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value={0.85}>داخل مواسير / حائط (0.85)</option>
                      <option value={1.0}>مكشوف على تراي (1.0)</option>
                      <option value={0.75}>حرارة عالية / متجاورة (0.75)</option>
                    </select>
                  </div>
                </div>

                {cSystem !== 'dc' && (
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] text-slate-600 dark:text-slate-400">
                        معامل القدرة (cosφ)
                      </label>
                      <SmartNumberInput
                        min={0.65}
                        max={1}
                        step={0.01}
                        fallback={0.85}
                        value={cCosPhi}
                        onChange={setCCosPhi}
                        className="w-28 h-6"
                        inputClassName="text-[11px] px-1"
                      />
                    </div>
                    <input
                      type="range"
                      min={0.65}
                      max={1}
                      step={0.01}
                      value={cCosPhi}
                      onChange={(e) => setCCosPhi(Number(e.target.value))}
                      className="w-full accent-sky-600"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                    <div className="text-[11px] text-sky-700 dark:text-sky-300">مقطع السلك المناسب</div>
                    <div className="text-xl font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                      {cableCalc.selected.label}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      تحمل فعلي: {Math.round(cableCalc.deratedCap)} A
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300">التيار الفعلي</div>
                    <div className="text-xl font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                      {cableCalc.I.toFixed(1)} A
                    </div>
                    <div className="text-[10px] text-slate-500">قاطع مقترح: {cableCalc.breaker} A</div>
                  </div>

                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                    <div className="text-[11px] text-amber-700 dark:text-amber-300">هبوط الجهد (ΔV)</div>
                    <div className="text-xl font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                      {cableCalc.vd.dropPct.toFixed(2)}%
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">{cableCalc.vd.dropV.toFixed(1)} V</div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">الفقد الحراري بالسلك</div>
                    <div className="text-xl font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                      {(cableCalc.vd.powerLossW / 1000).toFixed(2)} kW
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">{Math.round(cableCalc.vd.powerLossW)} W</div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    جدول مقاطع الكابلات القياسية والتحمل وهبوط الجهد عند تيار {cableCalc.I.toFixed(1)} A
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <table className="w-full text-[11px] text-right">
                      <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <tr>
                          <th className="py-1.5 px-3">المقطع</th>
                          <th className="py-1.5 px-3">التحمل ({cMaterial === 'cu' ? 'نحاس' : 'ألمنيوم'})</th>
                          <th className="py-1.5 px-3">هبوط الجهد %</th>
                          <th className="py-1.5 px-3">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {CABLE_TABLE.filter((c) => (cMaterial === 'cu' ? c.cuAmps : c.alAmps) > 0).map((c) => {
                          const rawCap = cMaterial === 'cu' ? c.cuAmps : c.alAmps;
                          const cap = rawCap * cInstallFactor;
                          const vd = computeVoltageDrop(cableCalc.I, cLength, cVoltage, cSystem, cMaterial, cCosPhi, c);
                          const isOk = cap >= cableCalc.I * 1.1 && vd.dropPct <= cMaxDropPct;
                          const isSelected = c.label === cableCalc.selected.label;
                          return (
                            <tr
                              key={c.label}
                              className={
                                isSelected
                                  ? 'bg-sky-50 dark:bg-sky-950/50 font-bold text-sky-900 dark:text-sky-200'
                                  : isOk
                                  ? 'text-slate-700 dark:text-slate-300'
                                  : 'text-slate-400 dark:text-slate-600'
                              }
                            >
                              <td className="py-1.5 px-3">{c.label}</td>
                              <td className="py-1.5 px-3">{Math.round(cap)} A</td>
                              <td className="py-1.5 px-3">{vd.dropPct.toFixed(2)}%</td>
                              <td className="py-1.5 px-3 font-sans">
                                {isSelected ? (
                                  <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> المختار
                                  </span>
                                ) : isOk ? (
                                  'صالح'
                                ) : (
                                  'غير كافٍ'
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === TAB 3: POWER, AMPS & LOAD === */}
          {activeTab === 'power_amps' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                  تحويل القدرة والسحب الكهربائي (kW ⇄ A ⇄ HP ⇄ kVA)
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPMode('from_kw')}
                    className={`py-1.5 px-2 text-xs rounded border font-medium cursor-pointer ${
                      pMode === 'from_kw'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    حساب السحب (A) من القدرة
                  </button>
                  <button
                    type="button"
                    onClick={() => setPMode('from_amps')}
                    className={`py-1.5 px-2 text-xs rounded border font-medium cursor-pointer ${
                      pMode === 'from_amps'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    حساب القدرة (kW) من السحب
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نوع التيار</label>
                    <select
                      value={pSystem}
                      onChange={(e) => {
                        const s = e.target.value as '3ph' | '1ph' | 'dc';
                        setPSystem(s);
                        setPVoltage(s === '3ph' ? 380 : s === '1ph' ? 220 : 24);
                      }}
                      className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="3ph">ثلاثي الطور 3~</option>
                      <option value="1ph">أحادي الطور 1~</option>
                      <option value="dc">تيار مستمر DC</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الجهد (V)</label>
                    <SmartNumberInput
                      min={5}
                      max={11000}
                      step={10}
                      fallback={380}
                      value={pVoltage}
                      onChange={setPVoltage}
                      className="w-full h-8"
                      inputClassName="text-xs px-1"
                    />
                  </div>
                </div>

                {pMode === 'from_kw' ? (
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      القدرة الكهربائية الفعالة (kW)
                    </label>
                    <SmartNumberInput
                      min={0.01}
                      max={2000}
                      step={0.5}
                      fallback={110}
                      value={pKwInput}
                      onChange={setPKwInput}
                      className="w-full h-8"
                      inputClassName="text-sm font-bold px-2"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                      شدة التيار المقاسة (أمبير A)
                    </label>
                    <SmartNumberInput
                      min={0.1}
                      max={3000}
                      step={5}
                      fallback={195}
                      value={pAmpsInput}
                      onChange={setPAmpsInput}
                      className="w-full h-8"
                      inputClassName="text-sm font-bold px-2"
                    />
                  </div>
                )}

                {pSystem !== 'dc' && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        معامل القدرة cosφ
                      </label>
                      <SmartNumberInput
                        min={0.4}
                        max={1}
                        step={0.01}
                        fallback={0.85}
                        value={pCosPhi}
                        onChange={setPCosPhi}
                        className="w-full h-7"
                        inputClassName="text-xs px-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        كفاءة التحويل η (%)
                      </label>
                      <SmartNumberInput
                        min={50}
                        max={100}
                        step={1}
                        fallback={90}
                        value={pEtaPct}
                        onChange={setPEtaPct}
                        className="w-full h-7"
                        inputClassName="text-xs px-1"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-400">
                      ساعات التشغيل اليومية:
                    </label>
                    <SmartNumberInput
                      min={1}
                      max={24}
                      step={1}
                      fallback={8}
                      value={pHoursPerDay}
                      onChange={setPHoursPerDay}
                      className="w-28 h-6"
                      inputClassName="text-[11px] px-1"
                    />
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={24}
                    value={pHoursPerDay}
                    onChange={(e) => setPHoursPerDay(Number(e.target.value))}
                    className="w-full accent-sky-600"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                    <div className="text-[11px] text-sky-700 dark:text-sky-300">التيار المسحوب (Amps)</div>
                    <div className="text-2xl font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                      {powerCalc.amps.toFixed(1)} A
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-300">القدرة الفعالة (kW)</div>
                    <div className="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                      {powerCalc.kwElec.toFixed(2)} kW
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      ميكانيكية: {powerCalc.hp.toFixed(1)} HP
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                    <div className="text-[11px] text-amber-700 dark:text-amber-300">القدرة الظاهرية (kVA)</div>
                    <div className="text-2xl font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                      {powerCalc.kva.toFixed(2)} kVA
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      الغير فعالة: {powerCalc.kvar.toFixed(1)} kVAR
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">استهلاك يومي</div>
                    <div className="font-mono font-bold text-sm mt-0.5">{powerCalc.dailyKwh.toFixed(1)} kWh</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">استهلاك شهري</div>
                    <div className="font-mono font-bold text-sm mt-0.5">{Math.round(powerCalc.monthlyKwh)} kWh</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">القاطع المناسب</div>
                    <div className="font-mono font-bold text-sm text-emerald-600 mt-0.5">{powerCalc.recBreaker} A</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">الكونتاكتور المناسب</div>
                    <div className="font-mono font-bold text-sm text-sky-600 mt-0.5">{powerCalc.recContactor} A</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === TAB 4: CAPACITORS === */}
          {activeTab === 'capacitor' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCapSubMode('pf_bank')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                    capSubMode === 'pf_bank'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  تحسين معامل القدرة (لوحات المكثفات kVAR / µF)
                </button>
                <button
                  type="button"
                  onClick={() => setCapSubMode('motor_cap')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                    capSubMode === 'motor_cap'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  حساب سعات مكثفات المحركات (µF)
                </button>
                <button
                  type="button"
                  onClick={() => setCapSubMode('winding_diagram')}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border cursor-pointer flex items-center gap-1.5 transition-colors ${
                    capSubMode === 'winding_diagram'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  مخطط توصيل وفحص ملفات C - R - S (البدء والتشغيل والمقاومات)
                </button>
              </div>

              {capSubMode === 'pf_bank' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        حمل اللوحة الفعال (kW)
                      </label>
                      <SmartNumberInput
                        min={1}
                        max={2000}
                        step={5}
                        fallback={200}
                        value={pfLoadKw}
                        onChange={setPfLoadKw}
                        className="w-full h-8"
                        inputClassName="text-sm font-bold px-2"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          cosφ الحالي (قبل)
                        </label>
                        <SmartNumberInput
                          min={0.35}
                          max={0.98}
                          step={0.01}
                          fallback={0.72}
                          value={pfCurr}
                          onChange={setPfCurr}
                          className="w-full h-7"
                          inputClassName="text-xs px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          cosφ المطلوب (بعد)
                        </label>
                        <SmartNumberInput
                          min={0.8}
                          max={0.999}
                          step={0.01}
                          fallback={0.96}
                          value={pfTarget}
                          onChange={setPfTarget}
                          className="w-full h-7"
                          inputClassName="text-xs px-1"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">النظام</label>
                        <select
                          value={pfSystem}
                          onChange={(e) => {
                            const s = e.target.value as '3ph' | '1ph';
                            setPfSystem(s);
                            setPfVoltage(s === '3ph' ? 380 : 220);
                          }}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="3ph">3 فاز</option>
                          <option value="1ph">1 فاز</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الجهد (V)</label>
                        <SmartNumberInput
                          min={110}
                          max={1000}
                          step={10}
                          fallback={380}
                          value={pfVoltage}
                          onChange={setPfVoltage}
                          className="w-full h-7"
                          inputClassName="text-xs px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">التردد</label>
                        <select
                          value={pfFreq}
                          onChange={(e) => setPfFreq(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value={50}>50 Hz</option>
                          <option value={60}>60 Hz</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
                    <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300">القدرة المطلوبة للمكثفات</div>
                      <div className="text-2xl font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                        {pfCalc.kvarNeeded.toFixed(1)} kVAR
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                      <div className="text-[11px] text-sky-700 dark:text-sky-300">
                        {pfSystem === '3ph' ? 'السعة لكل ضلع (Delta Δ)' : 'سعة المكثف المطلوبة'}
                      </div>
                      <div className="text-2xl font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                        {(pfSystem === '3ph' ? pfCalc.capDeltaUf : pfCalc.capSingleUf).toFixed(1)} µF
                      </div>
                      <div className="text-[10px] text-slate-500">
                        جهد العزل ≥ {pfVoltage >= 380 ? '440V AC' : '250V AC'}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300">الوفر في شدة التيار</div>
                      <div className="text-2xl font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {pfCalc.iSaved.toFixed(1)} A
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        من {pfCalc.iBefore.toFixed(0)}A ← {pfCalc.iAfter.toFixed(0)}A ({pfCalc.savedPct.toFixed(1)}%)
                      </div>
                    </div>

                    <div className="col-span-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">تيار بنك المكثفات</div>
                        <div className="font-mono font-bold mt-0.5">{pfCalc.capCurrentA.toFixed(1)} A</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">قاطع المكثفات (×1.43)</div>
                        <div className="font-mono font-bold text-emerald-600 mt-0.5">{pfCalc.capBreakerA} A</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">كونتاكتور مكثفات</div>
                        <div className="font-mono font-bold text-sky-600 mt-0.5">{pfCalc.capContactorA} A</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : capSubMode === 'motor_cap' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">حالة التوصيل</label>
                      <select
                        value={mcType}
                        onChange={(e) => setMcType(e.target.value as '1ph_motor' | '3ph_to_1ph')}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="1ph_motor">محرك 1 فاز قياسي (تشغيل / بدء)</option>
                        <option value="3ph_to_1ph">تحويل محرك 3 فاز ليعمل على 220V 1 فاز (شتاينمتز)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        قدرة المحرك (kW): {mcPowerKw} kW ({motorCapCalc.hp.toFixed(1)} HP)
                      </label>
                      <SmartNumberInput
                        min={0.1}
                        max={22}
                        step={0.25}
                        fallback={1.5}
                        value={mcPowerKw}
                        onChange={setMcPowerKw}
                        className="w-full h-8"
                        inputClassName="text-sm font-bold px-2"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الجهد</label>
                        <select
                          value={mcVoltage}
                          onChange={(e) => setMcVoltage(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value={220}>220V</option>
                          <option value={110}>110V</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">التردد</label>
                        <select
                          value={mcFreq}
                          onChange={(e) => setMcFreq(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value={50}>50 Hz</option>
                          <option value={60}>60 Hz</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
                    <div className="p-4 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                      <div className="text-xs text-sky-700 dark:text-sky-300 font-semibold">مكثف التشغيل الدائم (Run Capacitor)</div>
                      <div className="text-2xl font-bold font-mono text-sky-800 dark:text-sky-200 mt-1">
                        {Math.round(motorCapCalc.runUf)} µF
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">الجهد المطلوب: 400–450V AC (زيتي دائم)</div>
                    </div>

                    <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-xs text-amber-700 dark:text-amber-300 font-semibold">مكثف البدء اللحظي (Start Capacitor)</div>
                      <div className="text-2xl font-bold font-mono text-amber-800 dark:text-amber-200 mt-1">
                        {Math.round(motorCapCalc.startUf)} µF
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">يفصل بعد 2 ثانية عبر مفتاح طرد مركزي أو ريليه</div>
                    </div>

                    {mcType === '3ph_to_1ph' && (
                      <div className="col-span-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                        <div className="font-semibold">ملاحظات تحويل محرك 3 فاز (نجمة/مثلث) للعمل على 220V:</div>
                        <div>• يتم ربط ملفات المحرك <strong>مثلث (Δ - Delta)</strong> على لوحة التوصيل.</div>
                        <div>• يفقد المحرك حوالي 25–30% من قدرته الميكانيكية (الناتج الفعلي ≈ {motorCapCalc.shaftPowerOut.toFixed(2)} kW).</div>
                      </div>
                    )}

                    <div className="col-span-full pt-1">
                      <button
                        type="button"
                        onClick={() => setCapSubMode('winding_diagram')}
                        className="w-full py-2.5 px-4 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
                      >
                        <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>عرض المخطط التوضيحي لتوصيل المكثف بملفات الإقلاع والتشغيل والفرق بينهما وطريقة قياس أطراف C-R-S</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* === WINDING DIAGRAM, COMPARISON & C-R-S IDENTIFICATION === */
                <div className="space-y-5">
                  {/* Mode switcher for schematic */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">نوع دائرة المحرك بالمخطط:</span>
                      <div className="flex rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 text-xs">
                        {[
                          { id: 'psc' as const, label: 'مكثف تشغيل دائم (PSC)' },
                          { id: 'csir' as const, label: 'مكثف بدء + طرد مركزي (CSIR)' },
                          { id: 'cscr' as const, label: 'مكثفان: بدء وتشغيل (CSCR)' },
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDiagramMotorType(item.id)}
                            className={`px-3 py-1 font-semibold cursor-pointer transition-colors ${
                              diagramMotorType === item.id
                                ? 'bg-amber-600 text-white'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {diagramMotorType === 'psc' && 'الأكثر انتشاراً في المكيفات، الغطاسات، المراوح، والثلاجات'}
                      {diagramMotorType === 'csir' && 'عزم بدء عالي (كمبروسرات قديمة ومضخات ضغط عالي)'}
                      {diagramMotorType === 'cscr' && 'أعلى عزم بدء مع أعلى كفاءة تشغيل واستهلاك طاقة'}
                    </span>
                  </div>

                  {/* SVG Circuit Schematic */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-white shadow-inner overflow-x-auto">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <Activity className="w-4 h-4" />
                        مخطط التوصيل الكهربائي لملفات المحرك (C - R - S) مع المكثف وتغذية 220V AC
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        C = Common (مشترك) · R = Run (تشغيل) · S = Start (بدء/إقلاع)
                      </div>
                    </div>

                    <div className="min-w-[680px]">
                      <svg viewBox="0 0 760 275" className="w-full h-auto select-none font-sans">
                        <defs>
                          <marker id="arrowBlue" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                            <path d="M0,0 L6,3 L0,6" fill="#22c55e" />
                          </marker>
                          <linearGradient id="statorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#1e293b" />
                            <stop offset="100%" stopColor="#0f172a" />
                          </linearGradient>
                        </defs>

                        {/* Power Supply Box (Left) */}
                        <g transform="translate(20, 55)">
                          <rect x="0" y="0" width="90" height="150" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                          <text x="45" y="24" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="bold">مصدر 220V</text>
                          <text x="45" y="40" textAnchor="middle" fill="#94a3b8" fontSize="10" direction="ltr">50/60 Hz</text>

                          {/* Line L */}
                          <circle cx="90" cy="65" r="4.5" fill="#ef4444" />
                          <text x="78" y="69" textAnchor="end" fill="#f87171" fontSize="11" fontWeight="bold">L (حار)</text>

                          {/* Neutral N */}
                          <circle cx="90" cy="125" r="4.5" fill="#38bdf8" />
                          <text x="78" y="129" textAnchor="end" fill="#38bdf8" fontSize="11" fontWeight="bold">N (بارد)</text>
                        </g>

                        {/* Wire: L (Phase) from (110, 120) up and right directly to C (415, 50) */}
                        <path d="M 110 120 L 210 120 L 210 50 L 415 50" fill="none" stroke="#ef4444" strokeWidth="3" />
                        <text x="295" y="40" textAnchor="middle" fill="#fca5a5" fontSize="10.5" fontWeight="bold">
                          الخط الحار (L) يتصل مباشرة بالمشترك (C)
                        </text>

                        {/* Wire: N (Neutral) from (110, 180) straight to Terminal R (350, 195) */}
                        <path d="M 110 180 L 220 180 L 220 195 L 350 195" fill="none" stroke="#38bdf8" strokeWidth="3" />
                        <text x="215" y="168" textAnchor="middle" fill="#7dd3fc" fontSize="10.5" fontWeight="bold">
                          الخط البارد (N) يتصل بطرف التشغيل (R)
                        </text>

                        {/* Motor Stator Body (Center) */}
                        <g transform="translate(305, 25)">
                          <circle cx="110" cy="105" r="95" fill="url(#statorGrad)" stroke="#64748b" strokeWidth="2.5" />

                          {/* Coil: Run Winding (between C=(110,25) and R=(45,170)) - Left side, thicker blue wire */}
                          <path
                            d="M 101 25 C 65 30, 52 58, 60 72 C 40 85, 40 105, 55 115 C 35 128, 38 148, 52 158 L 45 170"
                            fill="none"
                            stroke="#3b82f6"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                          />
                          {/* Run Winding Label positioned cleanly on left outside stator */}
                          <line x1="42" y1="100" x2="-10" y2="100" stroke="#3b82f6" strokeWidth="1.2" strokeDasharray="3 2" />
                          <rect x="-125" y="80" width="115" height="36" rx="5" fill="#0f172a" stroke="#3b82f6" strokeWidth="1" />
                          <text x="-67" y="95" textAnchor="middle" fill="#60a5fa" fontSize="10" fontWeight="bold">ملف التشغيل (Run)</text>
                          <text x="-67" y="109" textAnchor="middle" fill="#cbd5e1" fontSize="9">مقاومة أقل · سلك غليظ</text>

                          {/* Coil: Start Winding (between C=(110,25) and S=(175,170)) - Right side, thinner amber wire */}
                          <path
                            d="M 119 25 C 155 30, 168 58, 160 72 C 180 85, 180 105, 165 115 C 185 128, 182 148, 168 158 L 175 170"
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                          {/* Start Winding Label positioned cleanly on upper-right */}
                          <line x1="176" y1="95" x2="225" y2="65" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="3 2" />
                          <rect x="225" y="45" width="120" height="36" rx="5" fill="#0f172a" stroke="#f59e0b" strokeWidth="1" />
                          <text x="285" y="60" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="bold">ملف البدء (Start)</text>
                          <text x="285" y="74" textAnchor="middle" fill="#cbd5e1" fontSize="9">مقاومة أكبر · سلك رفيع</text>

                          {/* Inner Rotor */}
                          <circle cx="110" cy="108" r="34" fill="#334155" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="3 3" />
                          <text x="110" y="104" textAnchor="middle" fill="#f1f5f9" fontSize="11" fontWeight="bold">العضو الدوار</text>
                          <text x="110" y="119" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">(Rotor)</text>
                          <path d="M 128 92 A 22 22 0 0 1 128 124" fill="none" stroke="#22c55e" strokeWidth="2" markerEnd="url(#arrowBlue)" />

                          {/* Terminals C, R, S */}
                          {/* Common Terminal (C) at top (110, 25) */}
                          <circle cx="110" cy="25" r="9" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
                          <text x="110" y="29" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">C</text>
                          <text x="110" y="8" textAnchor="middle" fill="#fca5a5" fontSize="9.5" fontWeight="bold">المشترك</text>

                          {/* Run Terminal (R) at bottom-left (45, 170) */}
                          <circle cx="45" cy="170" r="9" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
                          <text x="45" y="174" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">R</text>
                          <text x="26" y="192" textAnchor="middle" fill="#93c5fd" fontSize="9.5" fontWeight="bold">تشغيل</text>

                          {/* Start Terminal (S) at bottom-right (175, 170) */}
                          <circle cx="175" cy="170" r="9" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                          <text x="175" y="174" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">S</text>
                          <text x="175" y="192" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="bold">بدء</text>
                        </g>

                        {/* Capacitor Connections (Bridging R and S cleanly with zero crossing) */}
                        {/* Wire from S (480, 195) straight right to Capacitor Left Terminal (565, 195) */}
                        <path d="M 480 195 L 565 195" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
                        {/* Wire from R (350, 195) down under motor to (725, 250) and up to Capacitor Right Terminal (685, 195) */}
                        <path d="M 350 195 L 350 250 L 725 250 L 725 195 L 685 195" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                        <text x="535" y="264" textAnchor="middle" fill="#7dd3fc" fontSize="9.5">
                          المكثف يربط على التوالي بين طرف التشغيل (R) وطرف البدء (S)
                        </text>

                        {/* Capacitors Box / Representation */}
                        {diagramMotorType === 'psc' ? (
                          <g transform="translate(565, 165)">
                            <rect x="0" y="0" width="120" height="58" rx="6" fill="#0369a1" stroke="#38bdf8" strokeWidth="1.5" />
                            <text x="60" y="18" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">مكثف التشغيل الدائم</text>
                            <line x1="0" y1="30" x2="48" y2="30" stroke="#f59e0b" strokeWidth="2" />
                            <line x1="48" y1="22" x2="48" y2="38" stroke="#ffffff" strokeWidth="2.5" />
                            <line x1="56" y1="22" x2="56" y2="38" stroke="#ffffff" strokeWidth="2.5" />
                            <line x1="56" y1="30" x2="120" y2="30" stroke="#38bdf8" strokeWidth="2" />
                            <text x="60" y="50" textAnchor="middle" fill="#bae6fd" fontSize="9" fontFamily="monospace">Run Cap (450V)</text>
                          </g>
                        ) : diagramMotorType === 'csir' ? (
                          <g transform="translate(555, 160)">
                            <rect x="0" y="0" width="135" height="68" rx="6" fill="#854d0e" stroke="#fbbf24" strokeWidth="1.5" />
                            <text x="67" y="17" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="bold">مكثف بدء (Start)</text>
                            <text x="67" y="30" textAnchor="middle" fill="#fde68a" fontSize="8.5">يفصل عند 75% من السرعة</text>
                            <path d="M 35 48 L 58 48 L 78 39" fill="none" stroke="#ffffff" strokeWidth="2" />
                            <circle cx="35" cy="48" r="2.5" fill="#ffffff" />
                            <circle cx="82" cy="48" r="2.5" fill="#ffffff" />
                            <text x="67" y="61" textAnchor="middle" fill="#fde68a" fontSize="8.5">مفتاح طرد مركزي</text>
                          </g>
                        ) : (
                          <g transform="translate(555, 138)">
                            <rect x="0" y="0" width="135" height="96" rx="6" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
                            <rect x="8" y="8" width="119" height="36" rx="4" fill="#0369a1" stroke="#38bdf8" />
                            <text x="67" y="25" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="bold">مكثف تشغيل (دائم)</text>
                            <text x="67" y="38" textAnchor="middle" fill="#bae6fd" fontSize="8" fontFamily="monospace">Run Capacitor</text>
                            <rect x="8" y="50" width="119" height="38" rx="4" fill="#854d0e" stroke="#fbbf24" />
                            <text x="67" y="66" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">مكثف بدء + مفتاح طرد</text>
                            <text x="67" y="80" textAnchor="middle" fill="#fde68a" fontSize="8">بالتوازي لحظياً عند الإقلاع</text>
                          </g>
                        )}
                      </svg>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between text-[11px] text-slate-300 gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                        <span className="font-semibold text-emerald-400">قاعدة التوصيل:</span>
                        <span>الخط الحار (L) مع (C)، الخط البارد (N) مع (R)، والمكثف يربط بين (R) و (S).</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                        <span>عكس الدوران: اعكس ربط طرفي ملف البدء بالنسبة لملف التشغيل.</span>
                      </div>
                    </div>
                  </div>

                  {/* Core Educational Section: أيهما أكبر مقاومة ولماذا؟ */}
                  <div className="p-4 sm:p-5 rounded-xl border border-amber-300 dark:border-amber-900/60 bg-gradient-to-br from-amber-50 to-orange-50/50 dark:from-amber-950/30 dark:to-slate-900 shadow-xs space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
                        ؟
                      </div>
                      <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                        السؤال الجوهري: أيهما أكبر مقاومة، ملف الإقلاع (البدء) أم ملف التشغيل؟ ولماذا؟
                      </h4>
                    </div>

                    <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed space-y-2">
                      <p className="font-bold text-amber-800 dark:text-amber-300 text-sm">
                        الإجابة الحاسمة: ملف البدء / الإقلاع (Start Winding - S) هو دائماً الأكبر مقاومة{' '}
                        <span dir="ltr" className="font-mono font-bold mx-1">(R_S &gt; R_R)</span>.
                      </p>
                      <p>
                        تكون مقاومة ملف الإقلاع عادة من <strong>1.5 إلى 3 أضعاف</strong> مقاومة ملف التشغيل (مثلاً: إذا كان ملف التشغيل 8 أوم، فملف البدء يكون حوالي 18 إلى 24 أوم).
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60">
                          <div className="font-bold text-amber-700 dark:text-amber-400 text-xs mb-1">
                            1. سبب سُمك وقطر السلك (قانون المقاومة):
                          </div>
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-normal">
                            المقاومة تتناسب عكسياً مع مساحة المقطع (قانون R = ρ · L / A). ملف التشغيل يمر به كامل تيار المحرك المستمر فيُلف بسلك <strong>نحاسي غليظ (سميك)</strong> ذو مساحة مقطع كبيرة لتقليل السخونة، فتكون مقاومته صغيرة. بينما ملف البدء يعمل مؤقتاً أو يمر به تيار محدود عبر المكثف، فيُلف بسلك <strong>رفيع بمساحة مقطع صغيرة</strong> فتكون مقاومته مرتفعة.
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/60">
                          <div className="font-bold text-amber-700 dark:text-amber-400 text-xs mb-1">
                            2. إزاحة الطور وعزم الانطلاق (Phase Shift):
                          </div>
                          <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-normal">
                            لكي يبدأ المحرك الدوران يحتاج إلى مجال مغناطيسي دوار (Rotating Field). لتحقيق ذلك، يجب أن يتقدم تيار ملف البدء على تيار ملف التشغيل بزاوية 90°. وجود مقاومة أعلى مع سعة المكثف (RC Circuit) في ملف البدء يتيح تقديم تيار البدء وصنع العزم المطلوب.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Comprehensive Technical Comparison Table */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                    <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        جدول المقارنة الفنية والفرق بين ملف التشغيل (Run) وملف البدء/الإقلاع (Start)
                      </span>
                      <span className="text-[10.5px] text-slate-500 font-mono">IEC / NEMA Single Phase Motor Standard</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-right">
                        <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                          <tr>
                            <th className="py-2 px-3 font-bold">وجه المقارنة</th>
                            <th className="py-2 px-3 font-bold text-sky-700 dark:text-sky-300">ملف التشغيل (Run Winding - R)</th>
                            <th className="py-2 px-3 font-bold text-amber-700 dark:text-amber-300">ملف البدء / الإقلاع (Start Winding - S)</th>
                            <th className="py-2 px-3 font-bold text-slate-500">الأهمية التطبيقية</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11.5px]">
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">المقاومة الكهربائية (Ω)</td>
                            <td className="py-2 px-3 font-semibold text-sky-700 dark:text-sky-400">أقل مقاومة دائماً (مثلاً 2Ω إلى 15Ω)</td>
                            <td className="py-2 px-3 font-semibold text-amber-700 dark:text-amber-400">أكبر مقاومة دائماً (1.5 إلى 3 أضعاف R)</td>
                            <td className="py-2 px-3 text-slate-500">القاعدة الأساسية لتمييز الأطراف بالأوميتر</td>
                          </tr>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">قطر وسُمك السلك</td>
                            <td className="py-2 px-3">سلك نحاسي سميك (مقطع عرضي كبير)</td>
                            <td className="py-2 px-3">سلك نحاسي رفيع (مقطع عرضي صغير)</td>
                            <td className="py-2 px-3 text-slate-500">لتفادي احتراق ملف التشغيل تحت الحمل الدائم</td>
                          </tr>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">التيار المار بالملف</td>
                            <td className="py-2 px-3">يمر به تيار الحمل الكامل (Full Load Current)</td>
                            <td className="py-2 px-3">تيار مقيّد بممانعة المكثف أو تيار بدء لحظي</td>
                            <td className="py-2 px-3 text-slate-500">حماية العزل من الإجهاد الحراري</td>
                          </tr>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">زمن البقاء بالدائرة</td>
                            <td className="py-2 px-3">يعمل بشكل مستمر 100% طوال فترة تشغيل المحرك</td>
                            <td className="py-2 px-3">لحظي (يفصل عند 75% سرعة) أو مستمر عبر مكثف دائم</td>
                            <td className="py-2 px-3 text-slate-500">لو ظل ملف بدء CSIR بالدائرة لاحترق خلال ثوانٍ</td>
                          </tr>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">الموقع في مجاري الستاتور</td>
                            <td className="py-2 px-3">يستقر في قاع المجاري (الطبقة السفلية العميقة)</td>
                            <td className="py-2 px-3">يوضع في أعلى المجاري (فوق ملف التشغيل)</td>
                            <td className="py-2 px-3 text-slate-500">يسهل تبديد حرارة ملف التشغيل مع جسم المحرك</td>
                          </tr>
                          <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-slate-200">طريقة التوصيل الكهربائي</td>
                            <td className="py-2 px-3">مباشرة بالتوازي بين خطي التغذية L و N</td>
                            <td className="py-2 px-3">بالتوالي مع مكثف الإقلاع/التشغيل</td>
                            <td className="py-2 px-3 text-slate-500">لو وُصل ملف البدء بالكهرباء مباشرة لاحترق سريعاً</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Step-by-Step Multimeter Practical Guide */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          طريقة فحص وتحديد الأطراف (C - R - S) خطوة بخطوة بالملتيميتر
                        </h4>
                      </div>
                      <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 list-decimal list-inside pr-1">
                        <li>
                          <strong>اضبط الملتيميتر على قياس المقاومة (أوم Ω):</strong> تأكد من تصفير الجهاز وفصل المحرك تماماً عن الكهرباء وتفريغ المكثفات.
                        </li>
                        <li>
                          <strong>قس المقاومة بين كل طرفين (3 قراءات):</strong>
                          <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-800/60 p-2 rounded mt-1 text-slate-700 dark:text-slate-300">
                            1 مع 2 = R12 &nbsp;|&nbsp; 2 مع 3 = R23 &nbsp;|&nbsp; 1 مع 3 = R13
                          </div>
                        </li>
                        <li>
                          <strong>تحديد الطرف المشترك (C - Common):</strong>
                          ابحث عن <strong>أعلى قراءة مقاومة على الإطلاق (R_Max)</strong>. الطرف الثالث الذي لم يُقس هو نقطة المشترك (C)! لأن أعلى مقاومة هي مجموع الملفين على التوالي (R_Run + R_Start).
                        </li>
                        <li>
                          <strong>تحديد طرف التشغيل (R) وطرف البدء (S):</strong>
                          ضع مجس الأوميتر على (C) المقاسة، وقس مع الطرفين المتبقيين:
                          <ul className="list-disc list-inside pr-3 mt-1 space-y-1">
                            <li>الطرف ذو المقاومة <strong>الأقل</strong> مع C هو <span className="font-bold text-sky-600">طرف التشغيل (Run - R)</span>.</li>
                            <li>الطرف ذو المقاومة <strong>الأكبر</strong> مع C هو <span className="font-bold text-amber-600">طرف البدء (Start - S)</span>.</li>
                          </ul>
                        </li>
                        <li>
                          <strong>القاعدة الذهبية لفحص سلامة المحرك:</strong>
                          <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
                            R_CR + R_CS = R_RS
                          </span>
                          إذا كان المجموع يختلف بأكثر من 15%، فالملف محترق أو يوجد قصر داخلي بين الطبقات!
                        </li>
                      </ol>
                    </div>

                    {/* Interactive C-R-S Terminal Analyzer Simulator */}
                    <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-sky-600" />
                          <h4 className="text-xs font-bold text-sky-950 dark:text-sky-200">
                            محاكي فحص وتشخيص أطراف المحرك (C - R - S Finder)
                          </h4>
                        </div>
                        <span className="text-[10.5px] text-sky-700 dark:text-sky-300 font-medium">أدخل قراءات الأوميتر</span>
                      </div>

                      {/* Quick Presets */}
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">نماذج قياس واقعية جاهزة:</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setTestR12(26);
                              setTestR23(8);
                              setTestR13(18);
                            }}
                            className="py-1 px-1.5 text-[10px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-sky-100 text-slate-700 dark:text-slate-300 font-medium truncate cursor-pointer"
                          >
                            ضاغط مكيف (26Ω)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTestR12(14);
                              setTestR23(5);
                              setTestR13(9);
                            }}
                            className="py-1 px-1.5 text-[10px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-sky-100 text-slate-700 dark:text-slate-300 font-medium truncate cursor-pointer"
                          >
                            مضخة مياه (14Ω)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTestR12(450);
                              setTestR23(200);
                              setTestR13(250);
                            }}
                            className="py-1 px-1.5 text-[10px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-sky-100 text-slate-700 dark:text-slate-300 font-medium truncate cursor-pointer"
                          >
                            مروحة سقف (450Ω)
                          </button>
                        </div>
                      </div>

                      {/* Inputs */}
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10.5px] text-slate-600 dark:text-slate-400 mb-1">
                            الطرف 1 مع 2 (Ω)
                          </label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.5}
                            fallback={26}
                            value={testR12}
                            onChange={setTestR12}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] text-slate-600 dark:text-slate-400 mb-1">
                            الطرف 2 مع 3 (Ω)
                          </label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.5}
                            fallback={8}
                            value={testR23}
                            onChange={setTestR23}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] text-slate-600 dark:text-slate-400 mb-1">
                            الطرف 1 مع 3 (Ω)
                          </label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.5}
                            fallback={18}
                            value={testR13}
                            onChange={setTestR13}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                      </div>

                      {/* Results Box */}
                      {terminalAnalysis.valid ? (
                        <div className="p-3 rounded-lg border border-sky-300 dark:border-sky-800 bg-white dark:bg-slate-900 space-y-2.5">
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="p-2 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                              <div className="text-[10px] text-slate-500">المشترك (Common)</div>
                              <div className="text-base font-bold font-mono text-red-600 dark:text-red-400 mt-0.5">
                                الطرف {terminalAnalysis.commonTerm} (C)
                              </div>
                            </div>
                            <div className="p-2 rounded bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800">
                              <div className="text-[10px] text-sky-700 dark:text-sky-300">التشغيل (Run)</div>
                              <div className="text-base font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                                الطرف {terminalAnalysis.runTerm} (R)
                              </div>
                              <div className="text-[9.5px] font-mono text-slate-500">
                                {terminalAnalysis.rCommonRun.toFixed(1)} Ω مع C
                              </div>
                            </div>
                            <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800">
                              <div className="text-[10px] text-amber-700 dark:text-amber-300">البدء (Start)</div>
                              <div className="text-base font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                                الطرف {terminalAnalysis.startTerm} (S)
                              </div>
                              <div className="text-[9.5px] font-mono text-slate-500">
                                {terminalAnalysis.rCommonStart.toFixed(1)} Ω مع C
                              </div>
                            </div>
                          </div>

                          {/* Health condition check */}
                          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-500">فحص المعادلة (R_R + R_S = R_RS):</span>
                              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                                {terminalAnalysis.rCommonRun.toFixed(1)} + {terminalAnalysis.rCommonStart.toFixed(1)} = {terminalAnalysis.sum.toFixed(1)} Ω
                                <span className="text-slate-400 text-[10px] mx-1">(المقاس: {terminalAnalysis.maxR.toFixed(1)} Ω)</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {terminalAnalysis.isSumHealthy ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                                  <Check className="w-3.5 h-3.5" /> الملفات سليمة ومطابقة هندسياً (فارق {terminalAnalysis.diffPct.toFixed(1)}%)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-bold">
                                  <AlertTriangle className="w-3.5 h-3.5" /> تحذير: فارق غير متطابق ({terminalAnalysis.diffPct.toFixed(1)}%) - يشير لوجود قصر داخلي!
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Practical Wiring Instructions */}
                          <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-900 dark:text-emerald-200">
                            <strong>التوصيل المباشر:</strong> اربط الخط الحار L بالطرف رقم ({terminalAnalysis.commonTerm} - C)، والبارد N بالطرف رقم ({terminalAnalysis.runTerm} - R)، وضع المكثف بين الطرفين ({terminalAnalysis.runTerm} - R) و ({terminalAnalysis.startTerm} - S).
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-amber-600 dark:text-amber-400 p-2">
                          {terminalAnalysis.message}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === TAB 5: VFD INVERTERS, SERVO, STEPPER & INDUCTORS === */}
          {activeTab === 'drives_vfd' && (
            <div className="space-y-5">
              {/* Section 1: VFD Inverter Sizing & Inductor Line Choke */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-5 space-y-3.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                    1. حسابات الإنفرتر الصناعي (VFD) والملف الخانق (Choke)
                  </h3>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      قدرة المحرك / الإنفرتر (kW):
                    </label>
                    <SmartNumberInput
                      min={0.25}
                      max={315}
                      step={0.5}
                      fallback={4}
                      value={vfdPowerKw}
                      onChange={setVfdPowerKw}
                      className="w-full h-8"
                      inputClassName="text-sm font-bold px-2"
                    />
                    <div className="grid grid-cols-5 gap-1 mt-2">
                      {[1.5, 2.2, 4, 7.5, 11, 15, 22, 37, 55, 75].map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => setVfdPowerKw(kw)}
                          className={`py-1 rounded text-[10px] font-mono border cursor-pointer ${
                            vfdPowerKw === kw
                              ? 'bg-amber-600 text-white border-amber-600 font-bold'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {kw}kW
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نوع دخل الإنفرتر</label>
                      <select
                        value={vfdInputPhase}
                        onChange={(e) => setVfdInputPhase(e.target.value as '1ph_220' | '3ph_380')}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="3ph_380">3 فاز 380V ← 3 فاز 380V</option>
                        <option value="1ph_220">1 فاز 220V ← 3 فاز 220V</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طبيعة الحمل (Duty)</label>
                      <select
                        value={vfdDuty}
                        onChange={(e) => setVfdDuty(e.target.value as 'normal' | 'heavy')}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="heavy">عزم ثقيل Heavy (150% - كسارات/مصاعد)</option>
                        <option value="normal">عزم عادي Normal (120% - مراوح/مضخات)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">التردد المطلوب (Hz)</label>
                      <SmartNumberInput
                        min={5}
                        max={120}
                        step={5}
                        fallback={50}
                        value={vfdTargetHz}
                        onChange={setVfdTargetHz}
                        className="w-full h-7"
                        inputClassName="text-xs px-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">أقطاب المحرك</label>
                      <select
                        value={vfdPoles}
                        onChange={(e) => setVfdPoles(Number(e.target.value) as 2 | 4 | 6)}
                        className="w-full px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value={2}>2P (3000)</option>
                        <option value={4}>4P (1500)</option>
                        <option value={6}>6P (1000)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">محاثة الملف (mH)</label>
                      <SmartNumberInput
                        min={0.5}
                        max={200}
                        step={0.5}
                        fallback={10}
                        value={vfdInductanceMh}
                        onChange={setVfdInductanceMh}
                        className="w-full h-7"
                        inputClassName="text-xs px-1"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300">حجم الإنفرتر الموصى به</div>
                      <div className="text-xl font-bold font-mono text-indigo-800 dark:text-indigo-200 mt-0.5">
                        {vfdDriveCalc.recVfdKw} kW
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        DC Bus: {vfdDriveCalc.dcBusVolts} V
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                      <div className="text-[11px] text-sky-700 dark:text-sky-300">تيار الخرج / الدخل</div>
                      <div className="text-lg font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                        {vfdDriveCalc.outputAmps.toFixed(1)} A
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        دخل المصدر: {vfdDriveCalc.inputAmps.toFixed(1)} A
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300">السرعة والجهد V/f</div>
                      <div className="text-lg font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {vfdDriveCalc.estShaftRpm} RPM
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {vfdTargetHz}Hz · {vfdDriveCalc.outVolts}V AC
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300">مقاومة الكبح (Braking)</div>
                      <div className="text-lg font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                        {vfdDriveCalc.brakeOhm} Ω
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        استطاعة ≥ {vfdDriveCalc.brakeWatts} W
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500">قاطع وكابل تغذية الإنفرتر</div>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                        {vfdDriveCalc.inputBreaker} A · {vfdDriveCalc.inputCable.label}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">الممانعة الحثية للملف XL (50Hz)</div>
                      <div className="font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                        {vfdDriveCalc.xlLineOhm.toFixed(2)} Ω ({vfdInductanceMh} mH)
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">هبوط الجهد عبر الملف / عند {vfdTargetHz}Hz</div>
                      <div className="font-mono font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                        ΔV {vfdDriveCalc.chokeDropV.toFixed(1)} V · XL={vfdDriveCalc.xlAtFreqOhm.toFixed(2)} Ω
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Servo Drive & Stepper Motor Motion Calculators */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Servo Calculator */}
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                    2. حاسبة محرك ودرايف السيرفو (AC Servo Torque & Amps)
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">قدرة السيرفو (kW)</label>
                      <SmartNumberInput
                        min={0.1}
                        max={30}
                        step={0.25}
                        fallback={1.5}
                        value={servoKw}
                        onChange={setServoKw}
                        className="w-full h-8"
                        inputClassName="text-xs font-bold px-2"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">السرعة الاسمية (RPM)</label>
                      <SmartNumberInput
                        min={100}
                        max={5000}
                        step={100}
                        fallback={1500}
                        value={servoRpm}
                        onChange={setServoRpm}
                        className="w-full h-8"
                        inputClassName="text-xs font-bold px-2"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300">العزم الاسمي (Torque)</div>
                      <div className="text-lg font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {motionCalc.servoTorqueNm.toFixed(2)} N·m
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        عزم الذروة (×3): {(motionCalc.servoTorqueNm * 3).toFixed(1)} N·m
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                      <div className="text-[11px] text-sky-700 dark:text-sky-300">تيار درايف السيرفو (220V)</div>
                      <div className="text-lg font-bold font-mono text-sky-800 dark:text-sky-200 mt-0.5">
                        {motionCalc.servoInputAmps.toFixed(1)} A
                      </div>
                      <div className="text-[10px] text-slate-500">حلقة مغلقة مع إنكودر (ENC)</div>
                    </div>
                  </div>
                </div>

                {/* Stepper Motion Calculator */}
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                    3. حاسبة المحرك الخطوي ستيب باي ستيب (Stepper Microstepping)
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">زاوية الخطوة</label>
                      <select
                        value={stpAngleDeg}
                        onChange={(e) => setStpAngleDeg(Number(e.target.value) as 1.8 | 0.9)}
                        className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value={1.8}>1.8° (200 خطوة)</option>
                        <option value={0.9}>0.9° (400 خطوة)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">تقسيم Microstep</label>
                      <select
                        value={stpMicrostep}
                        onChange={(e) => setStpMicrostep(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        {[1, 2, 4, 8, 16, 32].map((m) => (
                          <option key={m} value={m}>1/{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">تردد النبضات (Hz)</label>
                      <SmartNumberInput
                        min={10}
                        max={50000}
                        step={100}
                        fallback={1600}
                        value={stpPulseHz}
                        onChange={setStpPulseHz}
                        className="w-full h-7"
                        inputClassName="text-xs px-1"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2.5 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800">
                      <div className="text-[10.5px] text-violet-700 dark:text-violet-300">نبضة لكل دورة</div>
                      <div className="text-base font-bold font-mono text-violet-800 dark:text-violet-200 mt-0.5">
                        {motionCalc.pulsesPerRev}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[10.5px] text-amber-700 dark:text-amber-300">دقة الزاوية/نبضة</div>
                      <div className="text-base font-bold font-mono text-amber-800 dark:text-amber-200 mt-0.5">
                        {motionCalc.degPerPulse.toFixed(3)}°
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[10.5px] text-emerald-700 dark:text-emerald-300">سرعة الدوران</div>
                      <div className="text-base font-bold font-mono text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {motionCalc.stepperRpm.toFixed(1)} RPM
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function cClamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
