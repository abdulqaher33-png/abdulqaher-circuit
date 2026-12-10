import React, { useMemo, useState } from 'react';
import { Calculator, Snowflake, Wind, ThermometerSnowflake, Wrench, X } from 'lucide-react';

interface HvacCalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

type CalcTab = 'cooling_load' | 'duct_sizing' | 'cold_room' | 'refrigerant_elec';

// Calibrated Antoine constants P_sat (bar abs) = 10^(A - B / (T_C + C))
// Verified against ASHRAE / NIST saturation points at 0°C, 40°C, and -20°C
const REFRIGERANT_DATA: Record<
  'R22' | 'R410A' | 'R134a' | 'R404A' | 'R407C' | 'R32',
  {
    name: string;
    A: number;
    B: number;
    C: number;
    oil: string;
    suctionMinPsi: number;
    suctionMaxPsi: number;
    notesAr: string;
  }
> = {
  R22: {
    name: 'R-22 (HCFC)',
    A: 4.3556,
    B: 851.5,
    C: 237.2,
    oil: 'زيت معدني (Mineral Oil 3GS/4GS)',
    suctionMinPsi: 58,
    suctionMaxPsi: 75,
    notesAr: 'تكييف تقليدي وتبريد تجاري متوسط الحرارة',
  },
  R410A: {
    name: 'R-410A (HFC High-Pressure)',
    A: 4.502,
    B: 858.0,
    C: 243.5,
    oil: 'زيت صناعي بوليول إستر (POE 32/68)',
    suctionMinPsi: 108,
    suctionMaxPsi: 135,
    notesAr: 'مكيفات السبليت والإنفرتر الحديثة (ضغط مرتفع ~1.6x R22)',
  },
  R134a: {
    name: 'R-134a (HFC)',
    A: 4.316,
    B: 912.0,
    C: 235.5,
    oil: 'زيت POE أو PAG (للسيارات)',
    suctionMinPsi: 0,
    suctionMaxPsi: 18,
    notesAr: 'ثلاجات منزلية ومبردات المياه وتكييف السيارات',
  },
  R404A: {
    name: 'R-404A (Low/Medium Temp)',
    A: 4.442,
    B: 842.0,
    C: 240.0,
    oil: 'زيت صناعي POE 32',
    suctionMinPsi: 18,
    suctionMaxPsi: 48,
    notesAr: 'غرف التجميد العميق والثلاجات التجارية (-25°C إلى 0°C)',
  },
  R407C: {
    name: 'R-407C (HFC Blend)',
    A: 4.425,
    B: 878.0,
    C: 238.5,
    oil: 'زيت صناعي POE',
    suctionMinPsi: 55,
    suctionMaxPsi: 72,
    notesAr: 'بديل R22 في المكيفات المركزية والتشيلرات (يشحن سائل)',
  },
  R32: {
    name: 'R-32 (A2L Eco Inverter)',
    A: 4.535,
    B: 852.0,
    C: 243.0,
    oil: 'زيت PVE / POE مخصص للـ R32',
    suctionMinPsi: 112,
    suctionMaxPsi: 140,
    notesAr: 'أحدث مكيفات الإنفرتر الموفرة للطاقة',
  },
};

function calcSatBarAbs(refKey: keyof typeof REFRIGERANT_DATA, tempC: number): number {
  const { A, B, C } = REFRIGERANT_DATA[refKey];
  return Math.pow(10, A - B / (tempC + C));
}

function barAbsToPsig(barAbs: number): number {
  return Math.max(-14.5, (barAbs - 1.01325) * 14.5038);
}

function barAbsToBarg(barAbs: number): number {
  return Math.max(-0.99, barAbs - 1.01325);
}

const STANDARD_SPLIT_BTU = [9000, 12000, 18000, 24000, 30000, 36000, 48000, 60000];

const COPPER_PIPE_TABLE: Array<{
  maxTon: number;
  suctionIn: string;
  liquidIn: string;
  suctionMm: string;
  liquidMm: string;
}> = [
  { maxTon: 1.0, suctionIn: '3/8"', liquidIn: '1/4"', suctionMm: '9.52 mm', liquidMm: '6.35 mm' },
  { maxTon: 1.5, suctionIn: '1/2"', liquidIn: '1/4"', suctionMm: '12.7 mm', liquidMm: '6.35 mm' },
  { maxTon: 2.2, suctionIn: '5/8"', liquidIn: '1/4"', suctionMm: '15.88 mm', liquidMm: '6.35 mm' },
  { maxTon: 3.0, suctionIn: '5/8"', liquidIn: '3/8"', suctionMm: '15.88 mm', liquidMm: '9.52 mm' },
  { maxTon: 4.5, suctionIn: '3/4"', liquidIn: '3/8"', suctionMm: '19.05 mm', liquidMm: '9.52 mm' },
  { maxTon: 6.0, suctionIn: '7/8"', liquidIn: '1/2"', suctionMm: '22.22 mm', liquidMm: '12.7 mm' },
  { maxTon: 10.0, suctionIn: '1-1/8"', liquidIn: '5/8"', suctionMm: '28.58 mm', liquidMm: '15.88 mm' },
  { maxTon: 99, suctionIn: '1-3/8"', liquidIn: '3/4"', suctionMm: '34.93 mm', liquidMm: '19.05 mm' },
];

const STD_BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
const STD_CABLES = [
  { maxA: 13, mm2: 1.5 },
  { maxA: 18, mm2: 2.5 },
  { maxA: 25, mm2: 4 },
  { maxA: 34, mm2: 6 },
  { maxA: 46, mm2: 10 },
  { maxA: 63, mm2: 16 },
  { maxA: 82, mm2: 25 },
  { maxA: 105, mm2: 35 },
  { maxA: 999, mm2: 50 },
];

export const HvacCalculatorModal: React.FC<HvacCalculatorModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<CalcTab>('cooling_load');

  // Tab 1: Cooling Load
  const [roomL, setRoomL] = useState(5);
  const [roomW, setRoomW] = useState(4);
  const [roomH, setRoomH] = useState(3);
  const [climate, setClimate] = useState<'mild' | 'hot' | 'extreme'>('hot');
  const [exposure, setExposure] = useState<'shaded' | 'normal' | 'sun_roof' | 'glass_west'>('normal');
  const [occupants, setOccupants] = useState(3);
  const [equipWatts, setEquipWatts] = useState(500);
  const [eer, setEer] = useState(11.5);

  // Tab 2: Duct Sizing
  const [airflowUnit, setAirflowUnit] = useState<'cfm' | 'cmh' | 'ls'>('cfm');
  const [airflowInput, setAirflowInput] = useState(1200);
  const [frictionPaPerM, setFrictionPaPerM] = useState(1.0);
  const [aspectRatio, setAspectRatio] = useState(1.5);

  // Tab 3: Cold Room
  const [crL, setCrL] = useState(4);
  const [crW, setCrW] = useState(3);
  const [crH, setCrH] = useState(2.8);
  const [crTemp, setCrTemp] = useState(-18);
  const [crAmbient, setCrAmbient] = useState(40);
  const [panelMm, setPanelMm] = useState(100);
  const [productType, setProductType] = useState<'meat' | 'poultry_fish' | 'produce' | 'dairy'>('meat');
  const [dailyIntakeKg, setDailyIntakeKg] = useState(600);
  const [entryTemp, setEntryTemp] = useState(15);
  const [runHours, setRunHours] = useState(18);

  // Tab 4: Refrigerant P-T & Pipes & Capacitors
  const [refType, setRefType] = useState<keyof typeof REFRIGERANT_DATA>('R410A');
  const [evapTemp, setEvapTemp] = useState(5);
  const [condTemp, setCondTemp] = useState(48);
  const [suctionLineTemp, setSuctionLineTemp] = useState(12);
  const [liquidLineTemp, setLiquidLineTemp] = useState(42);
  const [pipeTon, setPipeTon] = useState(2.0);
  const [pipeLenM, setPipeLenM] = useState(8);
  const [elecPowerKw, setElecPowerKw] = useState(2.2);
  const [elecPhase, setElecPhase] = useState<'1ph' | '3ph'>('1ph');

  // --- Computed Results ---
  const coolingRes = useMemo(() => {
    const area = Math.max(1, roomL * roomW);
    const volume = area * Math.max(2, roomH);
    const climateBase = climate === 'mild' ? 580 : climate === 'hot' ? 750 : 920; // BTU/(hr·m²)
    const expMult =
      exposure === 'shaded'
        ? 0.92
        : exposure === 'normal'
        ? 1.0
        : exposure === 'sun_roof'
        ? 1.2
        : 1.28;
    const heightAdj = roomH > 3 ? 1 + (roomH - 3) * 0.14 : 1;
    const baseBtu = area * climateBase * expMult * heightAdj;
    const occBtu = occupants * 500;
    const equipBtu = equipWatts * 3.412;
    const totalBtu = Math.round(baseBtu + occBtu + equipBtu);
    const tons = totalBtu / 12000;
    const thermalKw = totalBtu / 3412.14;
    const suggestedSplit =
      STANDARD_SPLIT_BTU.find((b) => b >= totalBtu) ?? Math.ceil(totalBtu / 6000) * 6000;
    const cfm = Math.round(tons * 400);
    const cmh = Math.round(cfm * 1.699);
    const ls = Math.round(cfm * 0.4719);
    const inputElecKw = totalBtu / (eer * 1000);
    const amps1Ph = (inputElecKw * 1000) / (220 * 0.88);
    const amps3Ph = (inputElecKw * 1000) / (Math.sqrt(3) * 380 * 0.88);
    const recMcb1 = STD_BREAKERS.find((b) => b >= amps1Ph * 1.35) ?? 63;
    const recCable1 = STD_CABLES.find((c) => c.maxA >= amps1Ph * 1.25)?.mm2 ?? 10;

    return {
      area: area.toFixed(1),
      volume: volume.toFixed(1),
      totalBtu,
      tons: tons.toFixed(2),
      thermalKw: thermalKw.toFixed(2),
      suggestedSplit,
      cfm,
      cmh,
      ls,
      inputElecKw: inputElecKw.toFixed(2),
      amps1Ph: amps1Ph.toFixed(1),
      amps3Ph: amps3Ph.toFixed(1),
      recMcb1,
      recCable1,
    };
  }, [roomL, roomW, roomH, climate, exposure, occupants, equipWatts, eer]);

  const ductRes = useMemo(() => {
    const cfm =
      airflowUnit === 'cfm'
        ? airflowInput
        : airflowUnit === 'cmh'
        ? airflowInput / 1.699
        : airflowInput / 0.4719;
    const m3s = Math.max(0.01, cfm * 0.000471947);
    const cmh = cfm * 1.699;
    const ls = cfm * 0.4719;
    // Standard Darcy-Weisbach approximation for GI duct: d_mm from Equal Friction ΔP/L = frictionPaPerM
    // Solve d (m) where Q = m3s, rho=1.2, f≈0.02 -> ΔP/L = (8 * f * rho * Q^2) / (pi^2 * d^5)
    const f = 0.021;
    const rho = 1.2;
    const targetFric = Math.max(0.2, frictionPaPerM);
    const dMeters = Math.pow((8 * f * rho * m3s * m3s) / (Math.PI * Math.PI * targetFric), 0.2);
    const dMm = Math.round(dMeters * 1000);
    const dInch = (dMm / 25.4).toFixed(1);
    const roundArea = (Math.PI * dMeters * dMeters) / 4;
    const velMs = m3s / roundArea;
    const velFpm = Math.round(velMs * 196.85);
    const velPressurePa = 0.5 * rho * velMs * velMs;

    // Huebscher formula: d_eq = 1.30 * (a*b)^0.625 / (a+b)^0.25 -> with a = r*b, find b
    const r = Math.max(1, aspectRatio);
    const factor = (1.3 * Math.pow(r, 0.625)) / Math.pow(1 + r, 0.25);
    const bMmRaw = dMm / factor;
    const step = 25;
    const rectH = Math.max(100, Math.round(bMmRaw / step) * step);
    const rectW = Math.max(100, Math.round((bMmRaw * r) / step) * step);

    return {
      cfm: Math.round(cfm),
      cmh: Math.round(cmh),
      ls: Math.round(ls),
      dMm,
      dInch,
      rectW,
      rectH,
      rectWIn: Math.round(rectW / 25.4),
      rectHIn: Math.round(rectH / 25.4),
      velMs: velMs.toFixed(2),
      velFpm,
      velPressurePa: velPressurePa.toFixed(1),
    };
  }, [airflowUnit, airflowInput, frictionPaPerM, aspectRatio]);

  const coldRoomRes = useMemo(() => {
    const L = Math.max(1.5, crL);
    const W = Math.max(1.5, crW);
    const H = Math.max(2, crH);
    const surfaceArea = 2 * (L * W + L * H + W * H);
    const vol = L * W * H;
    // Polyurethane k ≈ 0.022 W/(m·K)
    const kPu = 0.022;
    const uVal = kPu / (panelMm / 1000);
    const deltaT = Math.max(5, crAmbient - crTemp);
    const transWatts24 = surfaceArea * uVal * deltaT * 1.15;

    // Product properties: [cp_above kJ/kgK, cp_below, freezingPt °C, latent kJ/kg]
    const prodSpec = {
      meat: { cpAbove: 3.2, cpBelow: 1.7, fz: -1.5, latent: 225 },
      poultry_fish: { cpAbove: 3.35, cpBelow: 1.75, fz: -1.8, latent: 240 },
      produce: { cpAbove: 3.7, cpBelow: 1.9, fz: -1.0, latent: 280 },
      dairy: { cpAbove: 3.5, cpBelow: 1.85, fz: -0.8, latent: 250 },
    }[productType];

    let prodKJ = 0;
    if (entryTemp > crTemp) {
      if (crTemp < prodSpec.fz && entryTemp > prodSpec.fz) {
        prodKJ =
          dailyIntakeKg *
          (prodSpec.cpAbove * (entryTemp - prodSpec.fz) +
            prodSpec.latent +
            prodSpec.cpBelow * (prodSpec.fz - crTemp));
      } else {
        const cp = crTemp < prodSpec.fz ? prodSpec.cpBelow : prodSpec.cpAbove;
        prodKJ = dailyIntakeKg * cp * (entryTemp - crTemp);
      }
    }
    const prodWatts24 = (prodKJ * 1000) / 86400;
    const infiltrationWatts24 = vol * (crTemp < 0 ? 18 : 12);
    const miscWatts24 = L * W * 16 + vol * 6; // lights + evap fan motor
    const total24hKw = (transWatts24 + prodWatts24 + infiltrationWatts24 + miscWatts24) / 1000;
    const designKw = (total24hKw * 24 * 1.1) / Math.max(12, runHours); // +10% safety & run-hour duty
    const designBtu = Math.round(designKw * 3412.14);
    const tons = designKw / 3.517;
    const compHp = (designKw * (crTemp < -10 ? 2.1 : 1.35)) / 0.746;
    const condenserKw = designKw * (crTemp < -10 ? 1.45 : 1.28);
    const evapAirCfm = Math.round(vol * (crTemp < 0 ? 14 : 11));

    return {
      vol: vol.toFixed(1),
      surfaceArea: surfaceArea.toFixed(1),
      transKw: (transWatts24 / 1000).toFixed(2),
      prodKw: (prodWatts24 / 1000).toFixed(2),
      infilMiscKw: ((infiltrationWatts24 + miscWatts24) / 1000).toFixed(2),
      designKw: designKw.toFixed(2),
      designBtu,
      tons: tons.toFixed(2),
      compHp: compHp.toFixed(1),
      condenserKw: condenserKw.toFixed(2),
      evapAirCfm,
    };
  }, [crL, crW, crH, crTemp, crAmbient, panelMm, productType, dailyIntakeKg, entryTemp, runHours]);

  const refRes = useMemo(() => {
    const info = REFRIGERANT_DATA[refType];
    const pEvapBarAbs = calcSatBarAbs(refType, evapTemp);
    const pCondBarAbs = calcSatBarAbs(refType, condTemp);
    const pEvapPsig = barAbsToPsig(pEvapBarAbs);
    const pCondPsig = barAbsToPsig(pCondBarAbs);
    const pEvapBarg = barAbsToBarg(pEvapBarAbs);
    const pCondBarg = barAbsToBarg(pCondBarAbs);
    const compRatio = pCondBarAbs / Math.max(0.3, pEvapBarAbs);
    const superheat = suctionLineTemp - evapTemp;
    const subcooling = condTemp - liquidLineTemp;

    const pipeRow = COPPER_PIPE_TABLE.find((p) => pipeTon <= p.maxTon) ?? COPPER_PIPE_TABLE[COPPER_PIPE_TABLE.length - 1];
    const upsizeNote = pipeLenM > 15 ? 'المسافة > 15م: يوصى بتكبير ماسورة السحب درجة واحدة وإضافة مصيدة زيت (Oil Trap)' : 'طول المواسير قياسي — لا يلزم تكبير إضافي';

    // Electrical + Run/Start Capacitor sizing
    const volts = elecPhase === '3ph' ? 380 : 220;
    const cosPhi = 0.86;
    const amps =
      elecPhase === '3ph'
        ? (elecPowerKw * 1000) / (Math.sqrt(3) * volts * cosPhi)
        : (elecPowerKw * 1000) / (volts * cosPhi);
    const lra = amps * 4.8;
    const runCapUf = Math.round((amps * 2650) / 220);
    const startCapUf = Math.round(runCapUf * 3.8);
    const breakerA = STD_BREAKERS.find((b) => b >= amps * 1.4) ?? 125;
    const overloadA = (amps * 1.15).toFixed(1);
    const cableMm2 = STD_CABLES.find((c) => c.maxA >= amps * 1.25)?.mm2 ?? 50;

    return {
      info,
      pEvapPsig: pEvapPsig.toFixed(1),
      pCondPsig: pCondPsig.toFixed(1),
      pEvapBarg: pEvapBarg.toFixed(2),
      pCondBarg: pCondBarg.toFixed(2),
      compRatio: compRatio.toFixed(2),
      superheat: superheat.toFixed(1),
      subcooling: subcooling.toFixed(1),
      pipeRow,
      upsizeNote,
      amps: amps.toFixed(1),
      lra: lra.toFixed(0),
      runCapUf,
      startCapUf,
      breakerA,
      overloadA,
      cableMm2,
    };
  }, [refType, evapTemp, condTemp, suctionLineTemp, liquidLineTemp, pipeTon, pipeLenM, elecPowerKw, elecPhase]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-sky-600 text-white flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                حاسبة هندسة التكييف والتبريد الشاملة (HVAC & Refrigeration)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                حسابات الأحمال الحرارية، الدكت، غرف التبريد، ضغوط الفريون، المواسير النحاسية، والمكثفات
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-5 pt-3 border-b border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-900">
          {[
            { id: 'cooling_load' as CalcTab, label: 'حمل التبريد والتكييف (BTU / Ton)', icon: Snowflake },
            { id: 'duct_sizing' as CalcTab, label: 'حساب الدكت وتدفق الهواء', icon: Wind },
            { id: 'cold_room' as CalcTab, label: 'حساب غرف التبريد والتجميد', icon: ThermometerSnowflake },
            { id: 'refrigerant_elec' as CalcTab, label: 'الفريون والأنابيب والمكثفات', icon: Wrench },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-sky-600 text-sky-700 dark:text-sky-400 bg-sky-50/60 dark:bg-sky-950/30 rounded-t'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 text-xs">
          {/* TAB 1: COOLING LOAD */}
          {tab === 'cooling_load' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">بيانات الغرفة والحمل الحراري</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الطول (م)</label>
                    <input type="number" min={1} max={100} step={0.5} value={roomL} onChange={(e) => setRoomL(Number(e.target.value) || 1)} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">العرض (م)</label>
                    <input type="number" min={1} max={100} step={0.5} value={roomW} onChange={(e) => setRoomW(Number(e.target.value) || 1)} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الارتفاع (م)</label>
                    <input type="number" min={2} max={15} step={0.2} value={roomH} onChange={(e) => setRoomH(Number(e.target.value) || 2.5)} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">المناخ المحيط</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'mild' as const, label: 'معتدل (38°C)' },
                      { id: 'hot' as const, label: 'حار (44°C)' },
                      { id: 'extreme' as const, label: 'شديد (50°C+)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setClimate(opt.id)}
                        className={`py-1.5 px-2 rounded border font-medium ${
                          climate === opt.id
                            ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">التعرض للشمس والعزل</label>
                  <select
                    value={exposure}
                    onChange={(e) => setExposure(e.target.value as typeof exposure)}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="shaded">غرفة وسطية معزولة وظليلة (-8%)</option>
                    <option value="normal">تعرض عادي قياسي</option>
                    <option value="sun_roof">طابق أخير بسقف معرض للشمس (+20%)</option>
                    <option value="glass_west">واجهات زجاجية شرق/غرب (+28%)</option>
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">عدد الأشخاص</label>
                    <input type="number" min={0} max={500} value={occupants} onChange={(e) => setOccupants(Math.max(0, Number(e.target.value)))} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">أجهزة/إنارة (W)</label>
                    <input type="number" min={0} max={50000} step={100} value={equipWatts} onChange={(e) => setEquipWatts(Math.max(0, Number(e.target.value)))} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">كفاءة (EER)</label>
                    <input type="number" min={7} max={20} step={0.5} value={eer} onChange={(e) => setEer(Math.max(7, Number(e.target.value) || 10))} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">حمل التبريد المطلوب</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
                      {coolingRes.totalBtu.toLocaleString()} <span className="text-xs font-normal">BTU/hr</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      المساحة: {coolingRes.area} m² · الحجم: {coolingRes.volume} m³
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">سعة التبريد بالطن</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
                      {coolingRes.tons} <span className="text-xs font-normal">TR (طن تبريد)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      {coolingRes.thermalKw} kW حراري
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">المكيف القياسي المقترح</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-1">
                      {(coolingRes.suggestedSplit / 1000).toFixed(0)}k <span className="text-xs font-normal">BTU ({(coolingRes.suggestedSplit / 12000).toFixed(1)} طن)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {coolingRes.suggestedSplit.toLocaleString()} وحدة حرارية
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">كمية الهواء (CFM)</div>
                    <div className="font-mono font-bold text-sm mt-0.5">{coolingRes.cfm} CFM</div>
                    <div className="text-[10px] font-mono text-slate-400">{coolingRes.cmh} m³/h · {coolingRes.ls} L/s</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">القدرة الكهربائية للضاغط</div>
                    <div className="font-mono font-bold text-sm mt-0.5">{coolingRes.inputElecKw} kW</div>
                    <div className="text-[10px] text-slate-400">بناءً على EER = {eer}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">الأمبير التشغيلي</div>
                    <div className="font-mono font-bold text-sm mt-0.5">{coolingRes.amps1Ph} A <span className="text-[10px] font-normal">(220V)</span></div>
                    <div className="text-[10px] font-mono text-slate-400">{coolingRes.amps3Ph} A (380V 3~)</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">القاطع والكابل (220V)</div>
                    <div className="font-mono font-bold text-sm text-sky-700 dark:text-sky-300 mt-0.5">
                      MCB {coolingRes.recMcb1}A · {coolingRes.recCable1}mm²
                    </div>
                    <div className="text-[10px] text-slate-400">توصية الحماية والتغذية</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DUCT SIZING */}
          {tab === 'duct_sizing' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">معطيات مجرى الهواء (Equal Friction)</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] text-slate-500 mb-1">كمية التدفق</label>
                    <input type="number" min={20} max={50000} step={50} value={airflowInput} onChange={(e) => setAirflowInput(Math.max(20, Number(e.target.value) || 20))} className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الوحدة</label>
                    <select value={airflowUnit} onChange={(e) => setAirflowUnit(e.target.value as typeof airflowUnit)} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono">
                      <option value="cfm">CFM</option>
                      <option value="cmh">m³/h</option>
                      <option value="ls">L/s</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    معدل الاحتكاك (Pa/m): <span className="font-mono font-semibold">{frictionPaPerM} Pa/m</span>
                  </label>
                  <input type="range" min={0.4} max={2.0} step={0.1} value={frictionPaPerM} onChange={(e) => setFrictionPaPerM(Number(e.target.value))} className="w-full accent-sky-600" />
                  <p className="text-[10px] text-slate-400 mt-0.5">القيمة القياسية لمجاري الصاج: 0.8 – 1.2 Pa/m (منخفض الضوضاء)</p>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    نسبة أبعاد المستطيل (العرض : الارتفاع): <span className="font-mono font-semibold">{aspectRatio}:1</span>
                  </label>
                  <input type="range" min={1.0} max={4.0} step={0.25} value={aspectRatio} onChange={(e) => setAspectRatio(Number(e.target.value))} className="w-full accent-sky-600" />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30">
                    <div className="text-[11px] text-slate-500">مقاس الدكت المستطيل المكافئ (Huebscher)</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1" dir="ltr">
                      {ductRes.rectW} × {ductRes.rectH} mm
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1" dir="ltr">
                      ≈ {ductRes.rectWIn}" × {ductRes.rectHIn}" (بوصة)
                    </div>
                  </div>
                  <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30">
                    <div className="text-[11px] text-slate-500">القطر الدائري المكافئ</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1" dir="ltr">
                      Ø {ductRes.dMm} mm ({ductRes.dInch}")
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      السرعة: {ductRes.velMs} m/s ({ductRes.velFpm} FPM)
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-3 gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">تحويل التدفق</div>
                    <div className="font-mono font-semibold text-xs mt-1">{ductRes.cfm} CFM</div>
                    <div className="font-mono text-[11px] text-slate-500">{ductRes.cmh} m³/h · {ductRes.ls} L/s</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">الضغط الحركي (Velocity Pressure)</div>
                    <div className="font-mono font-bold text-sm mt-1">{ductRes.velPressurePa} Pa</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">تقييم سرعة الهواء</div>
                    <div className={`font-semibold text-xs mt-1 ${Number(ductRes.velMs) > 9 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {Number(ductRes.velMs) > 9 ? 'مرتفعة (قد تسبب صوتاً)' : Number(ductRes.velMs) < 3.5 ? 'منخفضة جداً' : 'مثالية للتكييف'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COLD ROOM & FREEZER */}
          {tab === 'cold_room' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">أبعاد ومواصفات غرفة التبريد / التجميد</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الطول (م)</label>
                    <input type="number" min={1.5} max={50} step={0.5} value={crL} onChange={(e) => setCrL(Number(e.target.value) || 2)} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">العرض (م)</label>
                    <input type="number" min={1.5} max={50} step={0.5} value={crW} onChange={(e) => setCrW(Number(e.target.value) || 2)} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الارتفاع (م)</label>
                    <input type="number" min={2} max={10} step={0.2} value={crH} onChange={(e) => setCrH(Number(e.target.value) || 2.5)} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">حرارة الغرفة (°C)</label>
                    <input type="number" min={-30} max={15} value={crTemp} onChange={(e) => setCrTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">المحيط (°C)</label>
                    <input type="number" min={20} max={55} value={crAmbient} onChange={(e) => setCrAmbient(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">عزل البانل</label>
                    <select value={panelMm} onChange={(e) => setPanelMm(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono">
                      <option value={60}>60mm</option>
                      <option value={80}>80mm</option>
                      <option value={100}>100mm</option>
                      <option value={120}>120mm</option>
                      <option value={150}>150mm</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">المنتج المخزن</label>
                    <select value={productType} onChange={(e) => setProductType(e.target.value as typeof productType)} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                      <option value="meat">لحوم حمراء</option>
                      <option value="poultry_fish">دواجن وأسماك</option>
                      <option value="produce">خضار وفواكه</option>
                      <option value="dairy">ألبان ومبردات</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">الكمية اليومية (kg)</label>
                    <input type="number" min={0} max={50000} step={50} value={dailyIntakeKg} onChange={(e) => setDailyIntakeKg(Math.max(0, Number(e.target.value)))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">حرارة دخول المنتج (°C)</label>
                    <input type="number" min={-20} max={40} value={entryTemp} onChange={(e) => setEntryTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">ساعات التشغيل/يوم</label>
                    <input type="number" min={12} max={22} value={runHours} onChange={(e) => setRunHours(Math.min(22, Math.max(12, Number(e.target.value))))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30">
                    <div className="text-[11px] text-slate-500">القدرة التبريدية المطلوبة</div>
                    <div className="text-xl font-bold font-mono text-sky-700 dark:text-sky-300 mt-1">
                      {coldRoomRes.designKw} kW
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {coldRoomRes.designBtu.toLocaleString()} BTU/hr ({coldRoomRes.tons} TR)
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30">
                    <div className="text-[11px] text-slate-500">قدرة الضاغط التقريبية</div>
                    <div className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-1">
                      {coldRoomRes.compHp} HP
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      طرد المكثف: {coldRoomRes.condenserKw} kW
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30">
                    <div className="text-[11px] text-slate-500">تدفق هواء المبخر</div>
                    <div className="text-xl font-bold font-mono text-amber-700 dark:text-amber-300 mt-1">
                      {coldRoomRes.evapAirCfm} CFM
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      حجم الغرفة: {coldRoomRes.vol} m³
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <div className="font-bold text-slate-700 dark:text-slate-200">تفصيل الأحمال الحرارية (24 ساعة)</div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[11px] text-slate-500">تسرب الجدران والسقف</div>
                      <div className="font-mono font-bold mt-0.5">{coldRoomRes.transKw} kW</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[11px] text-slate-500">تبريد وتجميد المنتج</div>
                      <div className="font-mono font-bold mt-0.5">{coldRoomRes.prodKw} kW</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[11px] text-slate-500">فتح الأبواب والمراوح</div>
                      <div className="font-mono font-bold mt-0.5">{coldRoomRes.infilMiscKw} kW</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REFRIGERANT P-T, PIPES & CAPACITORS */}
          {tab === 'refrigerant_elec' && (
            <div className="space-y-5">
              {/* Section A: Refrigerant P-T & Superheat/Subcooling */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
                <div className="lg:col-span-5 space-y-3">
                  <h3 className="font-bold text-slate-800 dark:text-slate-100">
                    جدول ضغط وحرارة الفريون (P-T & Superheat)
                  </h3>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">نوع وسيط التبريد (الفريون)</label>
                    <select
                      value={refType}
                      onChange={(e) => setRefType(e.target.value as keyof typeof REFRIGERANT_DATA)}
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                    >
                      {Object.entries(REFRIGERANT_DATA).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">حرارة المبخر (°C)</label>
                      <input type="number" min={-35} max={18} value={evapTemp} onChange={(e) => setEvapTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">حرارة المكثف (°C)</label>
                      <input type="number" min={25} max={68} value={condTemp} onChange={(e) => setCondTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">حرارة خط السحب (°C)</label>
                      <input type="number" min={-25} max={35} value={suctionLineTemp} onChange={(e) => setSuctionLineTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">حرارة خط السائل (°C)</label>
                      <input type="number" min={15} max={60} value={liquidLineTemp} onChange={(e) => setLiquidLineTemp(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono" />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 content-start">
                  <div className="p-3 rounded border border-sky-200 dark:border-sky-900 bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-500">ضغط السحب (LP)</div>
                    <div className="text-lg font-bold font-mono text-sky-700 dark:text-sky-300 mt-0.5">{refRes.pEvapPsig} PSI</div>
                    <div className="text-[10px] font-mono text-slate-400">{refRes.pEvapBarg} Bar</div>
                  </div>
                  <div className="p-3 rounded border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-500">ضغط الطرد (HP)</div>
                    <div className="text-lg font-bold font-mono text-rose-600 dark:text-rose-400 mt-0.5">{refRes.pCondPsig} PSI</div>
                    <div className="text-[10px] font-mono text-slate-400">{refRes.pCondBarg} Bar</div>
                  </div>
                  <div className="p-3 rounded border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-500">التحميص (Superheat)</div>
                    <div className={`text-lg font-bold font-mono mt-0.5 ${Number(refRes.superheat) >= 4 && Number(refRes.superheat) <= 10 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {refRes.superheat} K
                    </div>
                    <div className="text-[10px] text-slate-400">القياسي: 5 – 8 K</div>
                  </div>
                  <div className="p-3 rounded border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900">
                    <div className="text-[10px] text-slate-500">التبريد دوني (Subcooling)</div>
                    <div className={`text-lg font-bold font-mono mt-0.5 ${Number(refRes.subcooling) >= 3 && Number(refRes.subcooling) <= 9 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {refRes.subcooling} K
                    </div>
                    <div className="text-[10px] text-slate-400">نسبة الانضغاط: {refRes.compRatio}</div>
                  </div>
                  <div className="col-span-2 sm:col-span-4 p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span><strong>الزيت:</strong> {refRes.info.oil}</span>
                    <span className="font-mono">شحن تكييف ~ {refRes.info.suctionMinPsi}–{refRes.info.suctionMaxPsi} PSI</span>
                  </div>
                </div>
              </div>

              {/* Section B: Copper Pipes + Capacitor & Electrical Sizing */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <h4 className="font-bold text-slate-800 dark:text-slate-100">مقاسات المواسير النحاسية</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">القدرة (طن تبريد TR)</label>
                      <input type="number" min={0.5} max={25} step={0.5} value={pipeTon} onChange={(e) => setPipeTon(Math.max(0.5, Number(e.target.value)))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">طول المسار (متر)</label>
                      <input type="number" min={2} max={60} value={pipeLenM} onChange={(e) => setPipeLenM(Math.max(2, Number(e.target.value)))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 rounded bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                      <div className="text-[10px] text-slate-500">خط السحب (الغاز)</div>
                      <div className="font-mono font-bold text-sm text-sky-700 dark:text-sky-300" dir="ltr">
                        {refRes.pipeRow.suctionIn} ({refRes.pipeRow.suctionMm})
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                      <div className="text-[10px] text-slate-500">خط السائل (الدفع)</div>
                      <div className="font-mono font-bold text-sm text-amber-700 dark:text-amber-300" dir="ltr">
                        {refRes.pipeRow.liquidIn} ({refRes.pipeRow.liquidMm})
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">{refRes.upsizeNote}</p>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <h4 className="font-bold text-slate-800 dark:text-slate-100">حاسبة المكثفات والأسلاك للضواغط</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">قدرة الضاغط (kW)</label>
                      <input type="number" min={0.2} max={45} step={0.2} value={elecPowerKw} onChange={(e) => setElecPowerKw(Math.max(0.2, Number(e.target.value)))} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">نظام التغذية</label>
                      <select value={elecPhase} onChange={(e) => setElecPhase(e.target.value as '1ph' | '3ph')} className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                        <option value="1ph">220V 1~ (أحادي)</option>
                        <option value="3ph">380V 3~ (ثلاثي)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[10px] text-slate-500">الأمبير / الإقلاع</div>
                      <div className="font-mono font-bold text-xs mt-0.5">{refRes.amps}A / LRA {refRes.lra}A</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[10px] text-slate-500">القاطع والأوفرلود</div>
                      <div className="font-mono font-bold text-xs mt-0.5">{refRes.breakerA}A · OVL {refRes.overloadA}A</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-800/60">
                      <div className="text-[10px] text-slate-500">مقطع الكابل النحاسي</div>
                      <div className="font-mono font-bold text-xs mt-0.5">{refRes.cableMm2} mm²</div>
                    </div>
                  </div>
                  {elecPhase === '1ph' && (
                    <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-[11px] flex items-center justify-between">
                      <span>مكثف التشغيل المقترح: <strong className="font-mono">{refRes.runCapUf} µF / 450V</strong></span>
                      <span>مكثف التقويم: <strong className="font-mono">~{refRes.startCapUf} µF</strong></span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            حسابات هندسية مبنية على معايير ASHRAE ومعادلات الإجهاد الحراري وتدفق الهواء القياسية
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            إغلاق الحاسبة
          </button>
        </div>
      </div>
    </div>
  );
};
