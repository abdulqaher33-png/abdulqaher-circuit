import {
  CableInstallationMethod,
  CircuitComponent,
  CircuitWire,
  ConductorMaterial,
  Potential,
  WireSimRuntime,
} from '../types/circuit';

export const STANDARD_WIRE_SECTIONS_MM2 = [
  0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240,
] as const;

export const WIRE_MATERIAL_CONSTANTS: Record<
  ConductorMaterial,
  {
    nameAr: string;
    symbol: string;
    rho20: number; // Ω·mm²/m at 20°C
    alpha20: number; // /°C
    ampacityFactor: number;
  }
> = {
  copper: {
    nameAr: 'نحاس (Copper)',
    symbol: 'Cu',
    rho20: 0.01724,
    alpha20: 0.00393,
    ampacityFactor: 1.0,
  },
  aluminum: {
    nameAr: 'ألمنيوم (Aluminum)',
    symbol: 'Al',
    rho20: 0.02826,
    alpha20: 0.00403,
    ampacityFactor: 0.78,
  },
};

// IEC 60364-5-52 base continuous ampacity (A) for Copper PVC 70°C at 30°C ambient (conduit / B1-B2)
const BASE_COPPER_AMPACITY: Array<[number, number]> = [
  [0.75, 10],
  [1, 12],
  [1.5, 16],
  [2.5, 22],
  [4, 30],
  [6, 38],
  [10, 52],
  [16, 70],
  [25, 92],
  [35, 114],
  [50, 140],
  [70, 178],
  [95, 216],
  [120, 250],
  [150, 288],
  [185, 330],
  [240, 388],
];

export const INSTALL_METHOD_FACTOR: Record<CableInstallationMethod, number> = {
  conduit: 1.0,
  tray: 1.12,
  free_air: 1.25,
};

export const INSTALL_METHOD_LABEL_AR: Record<CableInstallationMethod, string> = {
  conduit: 'داخل ماسورة (Conduit)',
  tray: 'حامل كابلات (Cable Tray)',
  free_air: 'في الهواء الطلق (Free Air)',
};

export function areaToDiameterMm(mm2: number): number {
  const safeA = Math.max(0.1, mm2);
  return Number((2 * Math.sqrt(safeA / Math.PI)).toFixed(2));
}

export function getBaseCopperAmpacity(mm2: number): number {
  const safeA = Math.max(0.5, mm2);
  for (let i = 0; i < BASE_COPPER_AMPACITY.length; i++) {
    const [a, iz] = BASE_COPPER_AMPACITY[i];
    if (safeA <= a + 1e-6) {
      if (i === 0) return iz * (safeA / a);
      const [a0, iz0] = BASE_COPPER_AMPACITY[i - 1];
      const t = (safeA - a0) / (a - a0);
      return iz0 + (iz - iz0) * t;
    }
  }
  const [aLast, izLast] = BASE_COPPER_AMPACITY[BASE_COPPER_AMPACITY.length - 1];
  return izLast * Math.pow(safeA / aLast, 0.72);
}

export function computeWireAmpacity(
  mm2: number,
  material: ConductorMaterial = 'copper',
  ambientTempC = 30,
  insulationMaxTempC = 70,
  installMethod: CableInstallationMethod = 'conduit'
): number {
  const mat = WIRE_MATERIAL_CONSTANTS[material] ?? WIRE_MATERIAL_CONSTANTS.copper;
  const baseIz = getBaseCopperAmpacity(mm2) * mat.ampacityFactor;
  const maxT = Math.max(45, insulationMaxTempC);
  const ta = Math.min(maxT - 3, Math.max(-10, ambientTempC));
  const tempFactor = Math.sqrt(Math.max(0.1, (maxT - ta) / (70 - 30)));
  const instFactor = INSTALL_METHOD_FACTOR[installMethod] ?? 1.0;
  return Number(Math.max(1, baseIz * tempFactor * instFactor).toFixed(1));
}

export function computeResistivityAtTemp(
  material: ConductorMaterial = 'copper',
  tempC = 20
): number {
  const mat = WIRE_MATERIAL_CONSTANTS[material] ?? WIRE_MATERIAL_CONSTANTS.copper;
  const factor = Math.max(0.4, 1 + mat.alpha20 * (tempC - 20));
  return Number((mat.rho20 * factor).toFixed(5));
}

export function computeWireResistance(
  material: ConductorMaterial,
  tempC: number,
  lengthMeters: number,
  crossSectionMm2: number
): number {
  const rho = computeResistivityAtTemp(material, tempC);
  const safeL = Math.max(0.2, lengthMeters);
  const safeA = Math.max(0.2, crossSectionMm2);
  return (rho * safeL) / safeA;
}

export function pickStandardSectionForAmps(amps: number, material: ConductorMaterial = 'copper'): number {
  const needed = Math.max(0, amps);
  for (const s of STANDARD_WIRE_SECTIONS_MM2) {
    if (s < 1.5) continue;
    if (computeWireAmpacity(s, material, 30, 70, 'conduit') >= needed * 1.15) {
      return s;
    }
  }
  return STANDARD_WIRE_SECTIONS_MM2[STANDARD_WIRE_SECTIONS_MM2.length - 1];
}

export interface WireSpecResolved {
  crossSectionMm2: number;
  lengthMeters: number;
  material: ConductorMaterial;
  ambientTempC: number;
  insulationMaxTempC: number;
  installMethod: CableInstallationMethod;
}

function estimateEndpointCurrentAmps(comp: CircuitComponent | undefined): number {
  if (!comp) return 0;
  if (typeof comp.props.tripCurrent === 'number' && comp.props.tripCurrent > 0) {
    return comp.props.tripCurrent * 0.85;
  }
  if (typeof comp.props.ratedAmps === 'number' && comp.props.ratedAmps > 0) {
    return comp.props.ratedAmps;
  }
  if (typeof comp.props.ratedPowerKw === 'number' && comp.props.ratedPowerKw > 0) {
    const is3ph =
      comp.type === 'motor_3ph' ||
      comp.type === 'motor_3ph_sd' ||
      comp.type === 'vfd_inverter' ||
      comp.type === 'compressor_3ph' ||
      comp.type === 'heater_3ph' ||
      comp.type === 'servo_drive' ||
      comp.type === 'servo_motor';
    return is3ph
      ? (comp.props.ratedPowerKw * 1000) / (Math.sqrt(3) * 380 * 0.85)
      : (comp.props.ratedPowerKw * 1000) / (220 * 0.88);
  }
  if (comp.type === 'diesel_pump') return 22;
  return 0;
}

export function inferDefaultWireSpec(
  wire: CircuitWire,
  compById: Map<string, CircuitComponent>
): WireSpecResolved {
  const c1 = compById.get(wire.fromComponentId);
  const c2 = compById.get(wire.toComponentId);
  const isPowerLine =
    wire.wireType === 'L1' || wire.wireType === 'L2' || wire.wireType === 'L3';
  const isControlOrNeutral = wire.wireType === 'control' || wire.wireType === 'N';

  let defaultSection = 1.5;
  let defaultLength = 6;

  if (wire.wireType === 'PE') {
    defaultSection = 2.5;
    defaultLength = 10;
  } else if (isPowerLine) {
    const estA = Math.max(estimateEndpointCurrentAmps(c1), estimateEndpointCurrentAmps(c2));
    defaultSection = estA > 0 ? pickStandardSectionForAmps(estA, wire.material ?? 'copper') : 4;
    if (defaultSection < 2.5) defaultSection = 2.5;
    defaultLength = 15;
  } else if (isControlOrNeutral) {
    const estA = Math.max(estimateEndpointCurrentAmps(c1), estimateEndpointCurrentAmps(c2));
    const isDcPower =
      c1?.type === 'supply_dc24' ||
      c2?.type === 'supply_dc24' ||
      c1?.type === 'supply_dc48' ||
      c2?.type === 'supply_dc48' ||
      c1?.type === 'diesel_pump' ||
      c2?.type === 'diesel_pump';
    if (isDcPower || estA >= 16) {
      defaultSection = Math.max(2.5, pickStandardSectionForAmps(Math.min(estA || 18, 25), wire.material ?? 'copper'));
      defaultLength = 8;
    } else {
      defaultSection = 1.5;
      defaultLength = 6;
    }
  }

  return {
    crossSectionMm2: wire.crossSectionMm2 ?? defaultSection,
    lengthMeters: wire.lengthMeters ?? defaultLength,
    material: wire.material ?? 'copper',
    ambientTempC: wire.ambientTempC ?? 30,
    insulationMaxTempC: wire.insulationMaxTempC ?? 70,
    installMethod: wire.installMethod ?? 'conduit',
  };
}

export function getNominalCircuitContext(
  wire: CircuitWire,
  livePot?: Potential | 'energized'
): { nominalVolts: number; loopFactor: number } {
  if (livePot === 'L1' || livePot === 'L2' || livePot === 'L3') {
    if (wire.wireType === 'L1' || wire.wireType === 'L2' || wire.wireType === 'L3') {
      return { nominalVolts: 380, loopFactor: Math.sqrt(3) };
    }
    return { nominalVolts: 220, loopFactor: 2 };
  }
  if (livePot === 'P48' || livePot === 'N48') return { nominalVolts: 48, loopFactor: 2 };
  if (livePot === 'P24' || livePot === 'N24') return { nominalVolts: 24, loopFactor: 2 };
  if (livePot === 'P12' || livePot === 'N12') return { nominalVolts: 12, loopFactor: 2 };

  if (wire.wireType === 'L1' || wire.wireType === 'L2' || wire.wireType === 'L3') {
    return { nominalVolts: 380, loopFactor: Math.sqrt(3) };
  }
  return { nominalVolts: 220, loopFactor: 2 };
}

export function recommendWireSection(params: {
  currentAmps: number;
  lengthMeters: number;
  material: ConductorMaterial;
  ambientTempC: number;
  insulationMaxTempC: number;
  installMethod: CableInstallationMethod;
  nominalVolts: number;
  loopFactor: number;
  maxVoltageDropPct?: number;
}): {
  recommendedMm2: number;
  recommendedDiameterMm: number;
} {
  const {
    currentAmps,
    lengthMeters,
    material,
    ambientTempC,
    insulationMaxTempC,
    installMethod,
    nominalVolts,
    loopFactor,
    maxVoltageDropPct = nominalVolts <= 48 ? 5.0 : 3.0,
  } = params;

  const I = Math.max(0.1, currentAmps);
  const designTempC = Math.max(ambientTempC + 15, Math.min(insulationMaxTempC, 65));
  const rhoDesign = computeResistivityAtTemp(material, designTempC);
  const maxDropVolts = Math.max(0.2, (nominalVolts * maxVoltageDropPct) / 100);

  for (const s of STANDARD_WIRE_SECTIONS_MM2) {
    const iz = computeWireAmpacity(s, material, ambientTempC, insulationMaxTempC, installMethod);
    const r = (rhoDesign * Math.max(0.2, lengthMeters)) / s;
    const dv = loopFactor * I * r;
    if (iz >= I && dv <= maxDropVolts) {
      return {
        recommendedMm2: s,
        recommendedDiameterMm: areaToDiameterMm(s),
      };
    }
  }

  const maxS = STANDARD_WIRE_SECTIONS_MM2[STANDARD_WIRE_SECTIONS_MM2.length - 1];
  return {
    recommendedMm2: maxS,
    recommendedDiameterMm: areaToDiameterMm(maxS),
  };
}

export function evaluateWireThermalStep(params: {
  wire: CircuitWire;
  spec: WireSpecResolved;
  currentAmps: number;
  prevTempC?: number;
  dt: number;
  livePot?: Potential | 'energized';
}): WireSimRuntime {
  const { wire, spec, currentAmps, prevTempC, dt, livePot } = params;
  const mat = WIRE_MATERIAL_CONSTANTS[spec.material] ?? WIRE_MATERIAL_CONSTANTS.copper;
  const ampacity = computeWireAmpacity(
    spec.crossSectionMm2,
    spec.material,
    spec.ambientTempC,
    spec.insulationMaxTempC,
    spec.installMethod
  );

  const loadRatio = Math.max(0, currentAmps) / Math.max(0.5, ampacity);
  // Steady-state IEC thermal rise: at I = Iz, wire reaches insulationMaxTempC; scales as I^1.85
  const eqTemp = Math.min(
    260,
    spec.ambientTempC + (spec.insulationMaxTempC - spec.ambientTempC) * Math.pow(loadRatio, 1.85)
  );
  const startT = prevTempC ?? spec.ambientTempC;
  const tau = eqTemp >= startT ? 4.2 : 6.8;
  const nextTemp =
    dt > 0 ? startT + (eqTemp - startT) * (1 - Math.exp(-dt / tau)) : startT;

  const rhoT = computeResistivityAtTemp(spec.material, nextTemp);
  const resistanceOhm = computeWireResistance(
    spec.material,
    nextTemp,
    spec.lengthMeters,
    spec.crossSectionMm2
  );
  const { nominalVolts, loopFactor } = getNominalCircuitContext(wire, livePot);
  const voltageDropVolts = loopFactor * currentAmps * resistanceOhm;
  const voltageDropPct = nominalVolts > 0 ? (voltageDropVolts / nominalVolts) * 100 : 0;
  const powerLossWatts = currentAmps * currentAmps * resistanceOhm;

  // For recommendation, use current flowing if active, otherwise minimum 1.5mm2 baseline
  const designCurrent = currentAmps > 0.05 ? currentAmps : spec.crossSectionMm2 <= 1.5 ? 2 : 10;
  const rec = recommendWireSection({
    currentAmps: designCurrent,
    lengthMeters: spec.lengthMeters,
    material: spec.material,
    ambientTempC: spec.ambientTempC,
    insulationMaxTempC: spec.insulationMaxTempC,
    installMethod: spec.installMethod,
    nominalVolts,
    loopFactor,
  });

  const loadPct = (currentAmps / Math.max(0.5, ampacity)) * 100;
  let status: WireSimRuntime['status'] = 'normal';
  if (nextTemp >= spec.insulationMaxTempC + 20 || loadPct >= 135) {
    status = 'critical';
  } else if (nextTemp >= spec.insulationMaxTempC || loadPct > 100) {
    status = 'overload';
  } else if (nextTemp >= Math.max(52, spec.insulationMaxTempC - 14) || loadPct >= 85 || voltageDropPct > 3.5) {
    status = 'warm';
  }

  return {
    currentAmps: Number(currentAmps.toFixed(2)),
    crossSectionMm2: spec.crossSectionMm2,
    diameterMm: areaToDiameterMm(spec.crossSectionMm2),
    lengthMeters: spec.lengthMeters,
    material: spec.material,
    resistivity20OhmMm2PerM: mat.rho20,
    resistivityAtTemp: rhoT,
    alphaPerC: mat.alpha20,
    resistanceOhm: Number(resistanceOhm.toFixed(4)),
    powerLossWatts: Number(powerLossWatts.toFixed(2)),
    voltageDropVolts: Number(voltageDropVolts.toFixed(2)),
    voltageDropPct: Number(voltageDropPct.toFixed(2)),
    temperatureC: Number(nextTemp.toFixed(1)),
    ambientTempC: spec.ambientTempC,
    insulationMaxTempC: spec.insulationMaxTempC,
    ampacityAmps: ampacity,
    recommendedMm2: currentAmps > 0.05 ? rec.recommendedMm2 : spec.crossSectionMm2,
    recommendedDiameterMm:
      currentAmps > 0.05
        ? rec.recommendedDiameterMm
        : areaToDiameterMm(spec.crossSectionMm2),
    loadPct: Number(loadPct.toFixed(0)),
    status,
  };
}
