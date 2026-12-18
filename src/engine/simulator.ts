import {
  CircuitComponent,
  CircuitWire,
  ComponentSimRuntime,
  ComponentType,
  Potential,
  SimulationState,
  WireSimRuntime,
} from '../types/circuit';
import type { PlcRuntimeMemory } from '../types/plc';
import { executePlcScan, getDefaultPlcProgram } from './plcEngine';
import { evaluateWireThermalStep, inferDefaultWireSpec } from './wirePhysics';

const PLC_COMPONENT_TYPES = new Set<ComponentType>([
  'plc_cpu',
  'plc_s7_1200_ext',
  'plc_logo',
  'plc_schneider',
  'plc_delta',
  'plc_ab',
  'plc_eaton',
]);

export function isPlcComponentType(type: ComponentType): boolean {
  return PLC_COMPONENT_TYPES.has(type);
}

export function getPlcIoTerminals(type: ComponentType): { ins: string[]; outs: string[] } {
  switch (type) {
    case 'plc_s7_1200_ext':
      return {
        ins: ['I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5'],
        outs: ['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3', 'Q0.4', 'Q0.5', 'Q0.6', 'Q0.7', 'Q1.0', 'Q1.1', 'Q1.2', 'Q1.3'],
      };
    case 'plc_logo':
    case 'plc_eaton':
      return { ins: ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'], outs: ['Q1', 'Q2', 'Q3', 'Q4'] };
    case 'plc_delta':
      return { ins: ['X0', 'X1', 'X2', 'X3', 'X4', 'X5'], outs: ['Y0', 'Y1', 'Y2', 'Y3'] };
    case 'plc_ab':
      return { ins: ['IN0', 'IN1', 'IN2', 'IN3', 'IN4', 'IN5'], outs: ['OUT0', 'OUT1', 'OUT2', 'OUT3'] };
    default:
      return { ins: ['I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5'], outs: ['Q0.0', 'Q0.1', 'Q0.2', 'Q0.3'] };
  }
}

const LIVE_AC: Potential[] = ['L1', 'L2', 'L3'];

interface MeasuredVoltage {
  volts: number;
  kind: 'AC' | 'DC' | 'none';
}

interface Phasor {
  re: number;
  im: number;
}

const PHASE_UNIT_PHASOR: Record<Potential, Phasor> = {
  L1: { re: 1, im: 0 },
  L2: { re: -0.5, im: -0.8660254 }, // -120 deg
  L3: { re: -0.5, im: 0.8660254 }, // +120 deg
  N: { re: 0, im: 0 },
  PE: { re: 0, im: 0 },
  P48: { re: 1, im: 0 },
  N48: { re: 0, im: 0 },
  P24: { re: 1, im: 0 },
  N24: { re: 0, im: 0 },
  P12: { re: 1, im: 0 },
  N12: { re: 0, im: 0 },
  AIR_P: { re: 0, im: 0 },
  AIR_E: { re: 0, im: 0 },
  HYD_P: { re: 0, im: 0 },
  HYD_T: { re: 0, im: 0 },
  WATER_P: { re: 0, im: 0 },
};

const FLUID_PORT_MAP: Partial<Record<ComponentType, Set<string>>> = {
  air_compressor: new Set(['P']),
  air_tank: new Set(['IN', 'OUT']),
  frl_unit: new Set(['IN', 'OUT']),
  hydraulic_pump: new Set(['T', 'P']),
  hydraulic_tank: new Set(['OUT', 'RET']),
  hydraulic_accumulator: new Set(['P']),
  valve_3_2_sol: new Set(['P', 'A', 'R']),
  valve_5_2_sol: new Set(['P', 'A', 'B', 'R']),
  valve_5_2_dbl: new Set(['P', 'A', 'B', 'R']),
  valve_4_3_hyd: new Set(['P', 'A', 'B', 'T']),
  valve_manual: new Set(['P', 'A', 'B', 'R']),
  flow_control_valve: new Set(['IN', 'OUT']),
  check_valve: new Set(['IN', 'OUT']),
  pressure_relief_valve: new Set(['P', 'T']),
  hydraulic_return_filter: new Set(['IN', 'OUT']),
  pressure_switch: new Set(['P']),
  pressure_gauge: new Set(['P']),
  cylinder_single: new Set(['A']),
  cylinder_double: new Set(['A', 'B']),
  hydraulic_tilt_cyl: new Set(['A', 'B']),
  hydraulic_sideshift_cyl: new Set(['A', 'B']),
  forklift_mast_forks: new Set(['LA', 'LB', 'SA', 'SB', 'TA', 'TB']),
  hydraulic_motor: new Set(['A', 'B']),
  water_tank: new Set(['OUT']),
  water_pump: new Set(['IN', 'OUT']),
  fire_hose: new Set(['IN']),
  burner_flame: new Set(['FUEL_IN', 'AIR_IN']),
  diesel_pump: new Set(['IN_FUEL', 'OUT_FUEL']),
  air_blower: new Set(['AIR_OUT']),
  fuel_tank: new Set(['SUPPLY', 'RETURN']),
};

function isFluidTerminal(type: ComponentType, termId: string): boolean {
  return Boolean(FLUID_PORT_MAP[type]?.has(termId));
}

function termKey(compId: string, termId: string): string {
  return `${compId}:${termId}`;
}

class UnionFind {
  private parent: Map<string, string> = new Map();

  add(k: string) {
    if (!this.parent.has(k)) {
      this.parent.set(k, k);
    }
  }

  find(k: string): string {
    this.add(k);
    let root = k;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = k;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) {
      this.parent.set(rb, ra);
    }
  }
}

export function measureVoltage(potsA: Potential[], potsB: Potential[]): MeasuredVoltage {
  if (potsA.length === 0 || potsB.length === 0) {
    return { volts: 0, kind: 'none' };
  }
  // Prioritize checking 380V phase-to-phase, then 220V phase-to-neutral, then 24V DC
  for (const a of potsA) {
    for (const b of potsB) {
      if (a === b || a === 'PE' || b === 'PE') continue;
      if (LIVE_AC.includes(a) && LIVE_AC.includes(b)) {
        return { volts: 380, kind: 'AC' };
      }
    }
  }
  for (const a of potsA) {
    for (const b of potsB) {
      if (a === b || a === 'PE' || b === 'PE') continue;
      if ((LIVE_AC.includes(a) && b === 'N') || (LIVE_AC.includes(b) && a === 'N')) {
        return { volts: 220, kind: 'AC' };
      }
    }
  }
  for (const a of potsA) {
    for (const b of potsB) {
      if ((a === 'P48' && b === 'N48') || (a === 'N48' && b === 'P48')) {
        return { volts: 48, kind: 'DC' };
      }
      if ((a === 'P24' && b === 'N24') || (a === 'N24' && b === 'P24')) {
        return { volts: 24, kind: 'DC' };
      }
      if ((a === 'P12' && b === 'N12') || (a === 'N12' && b === 'P12')) {
        return { volts: 12, kind: 'DC' };
      }
    }
  }
  return { volts: 0, kind: 'none' };
}

function checkVoltageRating(
  measured: MeasuredVoltage,
  rated?: '220V AC' | '380V AC' | '48V DC' | '24V DC' | '12V DC',
  strictAcDc: boolean = true
): { ok: boolean; fault?: string } {
  if (measured.volts === 0) return { ok: false };
  const target = rated ?? '220V AC';

  if (!strictAcDc && !rated) {
    // Universal indicator/buzzer without explicit rating accepts 220V AC or 48V/24V/12V DC
    if (measured.volts === 380) {
      return { ok: false, fault: 'جهد مرتفع (380V — يحتاج 220V أو 48V أو 24V أو 12V)' };
    }
    return { ok: true };
  }

  if (target === '220V AC') {
    if (measured.kind === 'AC' && measured.volts === 220) return { ok: true };
    if (measured.kind === 'AC' && measured.volts === 380) {
      return { ok: false, fault: 'جهد زائد (380V على ملف 220V)' };
    }
    if (measured.kind === 'DC') {
      return { ok: false, fault: 'تغذية DC لا تكفي لملف 220V AC' };
    }
  } else if (target === '380V AC') {
    if (measured.kind === 'AC' && measured.volts === 380) return { ok: true };
    return { ok: false, fault: `جهد غير كافٍ (${measured.volts}V — يتطلب 380V AC)` };
  } else if (target === '48V DC') {
    if (measured.kind === 'DC' && measured.volts === 48) return { ok: true };
    if (measured.kind === 'AC') {
      return { ok: false, fault: `جهد AC (${measured.volts}V) على ملف 48V DC!` };
    }
    if (measured.kind === 'DC' && measured.volts < 48) {
      return { ok: false, fault: `جهد ${measured.volts}V DC غير كافٍ لنظام 48V DC!` };
    }
  } else if (target === '24V DC') {
    if (measured.kind === 'DC' && measured.volts === 24) return { ok: true };
    if (measured.kind === 'AC') {
      return { ok: false, fault: `جهد AC (${measured.volts}V) على ملف 24V DC!` };
    }
    if (measured.kind === 'DC' && measured.volts > 24) {
      return { ok: false, fault: `جهد زائد (${measured.volts}V) على ملف 24V DC!` };
    }
    if (measured.kind === 'DC' && measured.volts === 12) {
      return { ok: false, fault: 'جهد 12V DC غير كافٍ لملف 24V DC!' };
    }
  } else if (target === '12V DC') {
    if (measured.kind === 'DC' && measured.volts === 12) return { ok: true };
    if (measured.kind === 'AC') {
      return { ok: false, fault: `جهد AC (${measured.volts}V) على ملف 12V DC!` };
    }
    if (measured.kind === 'DC' && measured.volts > 12) {
      return { ok: false, fault: `جهد زائد (${measured.volts}V) على ملف 12V DC!` };
    }
  }
  return { ok: false };
}

function hasAnyLive(pots: Potential[]): boolean {
  return pots.some((p) => LIVE_AC.includes(p) || p === 'P48' || p === 'P24' || p === 'P12');
}

function getPhase(pots: Potential[]): Potential | null {
  for (const p of pots) {
    if (LIVE_AC.includes(p)) return p;
  }
  return null;
}

function getHotPotential(pots: Potential[]): Potential | null {
  for (const p of pots) {
    if (LIVE_AC.includes(p) || p === 'P48' || p === 'P24' || p === 'P12') return p;
  }
  return null;
}

function isCyclicForward(p1: Potential, p2: Potential, p3: Potential): boolean {
  const key = `${p1}-${p2}-${p3}`;
  return key === 'L1-L2-L3' || key === 'L2-L3-L1' || key === 'L3-L1-L2';
}

function detectShortInSet(pots: Set<Potential>): string | null {
  const arr = Array.from(pots).filter(
    (p) => p !== 'PE' && p !== 'AIR_P' && p !== 'AIR_E' && p !== 'HYD_P' && p !== 'HYD_T' && p !== 'WATER_P'
  );
  if (arr.length <= 1) return null;
  const lives = arr.filter((p) => LIVE_AC.includes(p));
  if (lives.length >= 2) {
    return `قصر بين الأطوار (${lives.join(' - ')})`;
  }
  if (lives.length >= 1 && arr.includes('N')) {
    return `قصر كهربائي (${lives[0]} مع التعادل N)`;
  }
  if (arr.includes('P48') && arr.includes('N48')) {
    return `قصر في بطارية 48V DC (+48V مع -0V)`;
  }
  if (arr.includes('P24') && arr.includes('N24')) {
    return `قصر في تغذية 24V DC (+24V مع 0V)`;
  }
  if (arr.includes('P12') && arr.includes('N12')) {
    return `قصر في تغذية 12V DC (+12V مع 0V)`;
  }
  return null;
}

export function computeMotorNominalSpecs(type: ComponentType, ratedPowerKw: number) {
  const is3ph =
    type === 'motor_3ph' ||
    type === 'motor_3ph_sd' ||
    type === 'compressor_3ph' ||
    type === 'mechanical_gearbox' ||
    type === 'vfd_inverter';
  const isServo = type === 'servo_drive' || type === 'servo_motor';
  const kw = Math.max(0.08, ratedPowerKw);
  const eta = isServo
    ? 0.91
    : is3ph
    ? Math.min(0.92, 0.78 + 0.13 * (1 - Math.exp(-kw / 7.5)))
    : Math.min(0.84, 0.72 + 0.1 * (1 - Math.exp(-kw / 2.2)));
  const ratedCosPhi =
    type === 'compressor_inverter' || type === 'vfd_inverter' || isServo
      ? 0.95
      : is3ph
      ? Math.min(0.88, 0.78 + 0.08 * Math.min(1, kw / 15))
      : 0.84;
  const voltage = is3ph ? 380 : 220;
  const nominalAmps = is3ph
    ? (kw * 1000) / (Math.sqrt(3) * voltage * eta * ratedCosPhi)
    : (kw * 1000) / (voltage * eta * ratedCosPhi);
  const ratedRpm =
    type === 'compressor_1ph' || type === 'compressor_3ph'
      ? 2900
      : type === 'compressor_inverter'
      ? 3600
      : type === 'condenser_fan' || type === 'evaporator_fan'
      ? 1400
      : type === 'servo_motor' || type === 'servo_drive'
      ? 1500
      : 1440;

  return {
    eta: Number(eta.toFixed(2)),
    ratedCosPhi: Number(ratedCosPhi.toFixed(2)),
    nominalAmps: Number(nominalAmps.toFixed(1)),
    ratedRpm,
    voltage,
  };
}

export function computeHeaterNominalAmps(type: ComponentType, ratedPowerKw: number): number {
  const kw = Math.max(0.5, ratedPowerKw);
  if (type === 'heater_3ph') {
    return Number(((kw * 1000) / (Math.sqrt(3) * 380)).toFixed(1));
  }
  return Number(((kw * 1000) / 220).toFixed(1));
}

function makeDefaultRuntime(): ComponentSimRuntime {
  return {
    energized: false,
    active: false,
    elapsedSeconds: 0,
    count: 0,
    prevPulseHigh: false,
    temperature: 25,
    currentAmps: 0,
    voltageReadout: 0,
    appliedVoltage: 0,
    rpm: 0,
    powerFactor: 0,
    activePowerKw: 0,
    thermalLoadPct: 0,
    startElapsed: 0,
    hysteresisLatched: false,
    direction: 'none',
    windingMode: 'none',
  };
}

export function createInitialSimulationState(
  components: CircuitComponent[],
  wires: CircuitWire[] = []
): SimulationState {
  const switches: Record<string, boolean> = {};
  const selectorPositions: Record<string, 0 | 1 | 2> = {};
  const plcAnalogInputs: Record<string, number> = {};
  const compRuntime: Record<string, ComponentSimRuntime> = {};
  const compById = new Map<string, CircuitComponent>(components.map((c) => [c.id, c]));

  for (const c of components) {
    if (c.type === 'mcb_3p' || c.type === 'mcb_1p') {
      switches[c.id] = c.props.initialOn ?? true;
    } else if (
      c.type === 'limit_switch_no' ||
      c.type === 'limit_switch_nc' ||
      c.type === 'proximity_sensor' ||
      c.type === 'float_switch' ||
      c.type === 'thermostat' ||
      c.type === 'hp_lp_switch' ||
      c.type === 'bimetal_thermostat' ||
      c.type === 'defrost_timer' ||
      c.type === 'pressure_switch' ||
      c.type === 'valve_manual' ||
      c.type === 'valve_3_2_sol' ||
      c.type === 'valve_5_2_sol' ||
      c.type === 'valve_5_2_dbl' ||
      c.type === 'fire_hose'
    ) {
      switches[c.id] = c.props.initialOn ?? false;
    }
    if (c.type === 'selector_switch' || c.type === 'valve_4_3_hyd') {
      selectorPositions[c.id] = c.props.initialPos ?? 0;
    }
    const rt = makeDefaultRuntime();
    if (c.type === 'defrost_heater' || c.type === 'bimetal_thermostat') {
      rt.temperature = -6;
    } else if (c.type === 'ac_split_unit') {
      rt.temperature = 30;
    } else if (c.type === 'fridge_unit') {
      rt.temperature = 8;
    } else if (c.type === 'defrost_timer') {
      rt.defrostMode = 'cool';
    } else if (c.type === 'hydraulic_tank') {
      rt.temperature = 38;
      rt.fluidMedium = 'oil';
    } else if (c.type === 'air_tank') {
      rt.pressureBar = 0;
      rt.fluidMedium = 'air';
    } else if (c.type === 'valve_5_2_dbl' || c.type === 'valve_5_2_sol' || c.type === 'valve_3_2_sol' || c.type === 'valve_manual') {
      rt.valveSpoolPos = 'b';
    } else if (c.type === 'valve_4_3_hyd') {
      rt.valveSpoolPos = (c.props.initialPos ?? 0) === 1 ? 'a' : (c.props.initialPos ?? 0) === 2 ? 'b' : 'center';
    } else if (c.type === 'hydraulic_tilt_cyl' || c.type === 'hydraulic_sideshift_cyl') {
      rt.strokePct = 50;
      rt.fluidMedium = 'oil';
    } else if (c.type === 'forklift_mast_forks') {
      rt.strokePct = 0;
      rt.sideShiftPct = 50;
      rt.tiltPct = 50;
      rt.fluidMedium = 'oil';
    } else if (c.type === 'time_clock') {
      rt.clockTimeSec = 8 * 3600;
    } else if (c.type === 'hour_meter') {
      rt.clockTimeSec = 10 * 3600 + 10 * 60;
    } else if (c.type === 'digital_display') {
      rt.displayValueStr = '0';
    } else if (c.type === 'water_tank') {
      rt.pressureBar = c.props.initialPressureBar ?? 7.2;
      rt.fluidMedium = 'water';
      rt.active = true;
    } else if (c.type === 'pressure_switch' && typeof c.props.initialPressureBar === 'number') {
      rt.pressureBar = c.props.initialPressureBar;
      rt.hysteresisLatched = c.props.initialPressureBar >= (c.props.setPressureBar ?? 7);
    }
    if (typeof c.props.initialAnalog === 'number') {
      plcAnalogInputs[c.id] = c.props.initialAnalog;
    }
    compRuntime[c.id] = rt;
  }

  const wiresRuntime: Record<string, WireSimRuntime> = {};
  for (const w of wires) {
    if (w.wireType === 'pneumatic' || w.wireType === 'hydraulic') continue;
    const cf = compById.get(w.fromComponentId);
    const ct = compById.get(w.toComponentId);
    if (cf && ct && isFluidTerminal(cf.type, w.fromTerminalId) && isFluidTerminal(ct.type, w.toTerminalId)) {
      continue;
    }
    const spec = inferDefaultWireSpec(w, compById);
    wiresRuntime[w.id] = evaluateWireThermalStep({
      wire: w,
      spec,
      currentAmps: 0,
      dt: 0,
    });
  }

  return {
    running: false,
    simTimeSeconds: 0,
    terminalPotentials: {},
    energizedWires: {},
    shortCircuits: [],
    components: compRuntime,
    wiresRuntime,
    interactive: {
      pressedButtons: {},
      switches,
      selectorPositions,
      trippedManual: {},
      trippedAuto: {},
      plcAnalogInputs,
    },
  };
}

export function stepSimulation(
  components: CircuitComponent[],
  wires: CircuitWire[],
  prev: SimulationState,
  dt: number
): SimulationState {
  const prevInteractive = prev.interactive;
  const trippedAuto: Record<string, boolean> = { ...(prevInteractive.trippedAuto ?? {}) };
  const interactive = {
    ...prevInteractive,
    trippedAuto,
  };
  const prevCompRuntime = prev.components;

  const nextCompRuntime: Record<string, ComponentSimRuntime> = {};
  for (const c of components) {
    const prevRt = prevCompRuntime[c.id];
    nextCompRuntime[c.id] = {
      ...makeDefaultRuntime(),
      ...prevRt,
      fault: prevRt?.fault && trippedAuto[c.id] ? prevRt.fault : undefined,
    };
  }

  // Max heater temperature & evaporator/room temperature for thermal sensing
  let maxHeaterTemp = 25;
  let evapTemp = -6;
  let hasDefrostHeat = false;
  for (const c of components) {
    if (c.type === 'heater_1ph' || c.type === 'heater_3ph') {
      const t = nextCompRuntime[c.id]?.temperature ?? 25;
      if (t > maxHeaterTemp) maxHeaterTemp = t;
    } else if (c.type === 'defrost_heater') {
      evapTemp = nextCompRuntime[c.id]?.temperature ?? -6;
      hasDefrostHeat = true;
    }
  }
  if (!hasDefrostHeat) {
    for (const c of components) {
      if (c.type === 'compressor_1ph' || c.type === 'compressor_3ph' || c.type === 'fridge_unit') {
        evapTemp = nextCompRuntime[c.id]?.temperature ?? -6;
        break;
      }
    }
  }

  // Update thermostat, bimetal, pressure switch & cylinder-coupled limit switches before solving
  const thermostatClosed: Record<string, boolean> = {};
  const bimetalClosed: Record<string, boolean> = {};
  const pressureSwitchClosed: Record<string, boolean> = {};
  const cylinderStrokeByTag: Record<string, number> = {};
  for (const c of components) {
    if (
      c.type === 'cylinder_single' ||
      c.type === 'cylinder_double' ||
      c.type === 'hydraulic_tilt_cyl' ||
      c.type === 'hydraulic_sideshift_cyl' ||
      c.type === 'forklift_mast_forks'
    ) {
      cylinderStrokeByTag[c.tag.trim().toUpperCase()] = prevCompRuntime[c.id]?.strokePct ?? 0;
    }
  }
  const effectiveSwitchState: Record<string, boolean> = {};
  for (const c of components) {
    const manual = Boolean(interactive.switches[c.id]);
    const linked = c.props.linkedCylinderTag?.trim().toUpperCase();
    if (
      linked &&
      linked in cylinderStrokeByTag &&
      (c.type === 'limit_switch_no' || c.type === 'limit_switch_nc' || c.type === 'proximity_sensor')
    ) {
      const stroke = cylinderStrokeByTag[linked];
      const autoTrig = c.props.triggerAt === 'retracted' ? stroke <= 5 : stroke >= 95;
      effectiveSwitchState[c.id] = autoTrig || manual;
    } else {
      effectiveSwitchState[c.id] = manual;
    }
  }

  for (const c of components) {
    if (c.type === 'thermostat') {
      const setpoint = c.props.setpointTemp ?? 75;
      const wasLatched = Boolean(prevCompRuntime[c.id]?.hysteresisLatched);
      const nowLatched =
        maxHeaterTemp >= setpoint ? true : maxHeaterTemp <= setpoint - 4 ? false : wasLatched;
      nextCompRuntime[c.id].hysteresisLatched = nowLatched;
      const manualOpen = Boolean(interactive.switches[c.id]);
      thermostatClosed[c.id] = !manualOpen && !nowLatched;
    } else if (c.type === 'bimetal_thermostat') {
      const setpoint = c.props.setpointTemp ?? 10;
      const wasLatched = Boolean(prevCompRuntime[c.id]?.hysteresisLatched);
      const nowLatched =
        evapTemp >= setpoint ? true : evapTemp <= setpoint - 8 ? false : wasLatched;
      nextCompRuntime[c.id].hysteresisLatched = nowLatched;
      const manualOpen = Boolean(interactive.switches[c.id]);
      bimetalClosed[c.id] = !manualOpen && !nowLatched;
    } else if (c.type === 'pressure_switch') {
      const pSense = prevCompRuntime[c.id]?.pressureBar ?? 0;
      const setP = Math.max(0.5, c.props.setPressureBar ?? 7);
      const hyst = setP > 30 ? Math.max(6, setP * 0.14) : Math.max(1.0, setP * 0.2);
      const wasLatched = Boolean(prevCompRuntime[c.id]?.hysteresisLatched);
      const highLatched = pSense >= setP ? true : pSense <= setP - hyst ? false : wasLatched;
      nextCompRuntime[c.id].hysteresisLatched = highLatched;
      const manualOverride = Boolean(interactive.switches[c.id]);
      const baseClosed = c.props.switchMode === 'no_high' ? highLatched : !highLatched;
      pressureSwitchClosed[c.id] = baseClosed !== manualOverride;
    } else if (c.type === 'defrost_timer') {
      const curToggle = Boolean(interactive.switches[c.id]);
      const prevToggle = Boolean(prevCompRuntime[c.id]?.hysteresisLatched);
      const prevMode = prevCompRuntime[c.id]?.defrostMode ?? 'cool';
      if (curToggle !== prevToggle) {
        nextCompRuntime[c.id].defrostMode = prevMode === 'cool' ? 'defrost' : 'cool';
        nextCompRuntime[c.id].elapsedSeconds = 0;
      } else {
        nextCompRuntime[c.id].defrostMode = prevMode;
      }
      nextCompRuntime[c.id].hysteresisLatched = curToggle;
    }
  }

  // Gather tag-based active states from previous tick as initial guess
  const tagEnergized: Record<string, boolean> = {};
  const tagTimerActive: Record<string, boolean> = {};
  const tagCounterActive: Record<string, boolean> = {};
  const tagOverloadTripped: Record<string, boolean> = {};

  for (const c of components) {
    const tag = c.tag.trim().toUpperCase();
    const rt = nextCompRuntime[c.id];
    if (c.type === 'contactor_coil' || c.type === 'relay_coil') {
      tagEnergized[tag] = Boolean(rt.energized);
    } else if (c.type === 'timer_on' || c.type === 'timer_off') {
      tagTimerActive[tag] = Boolean(rt.active);
    } else if (c.type === 'counter') {
      tagCounterActive[tag] = Boolean(rt.active);
    } else if (c.type === 'overload_power') {
      const manualTrip = Boolean(interactive.trippedManual[c.id]);
      const autoTrip = prevCompRuntime[c.id]?.fault === 'overload_tripped';
      tagOverloadTripped[tag] = manualTrip || autoTrip;
    }
  }

  const isTagActive = (tag: string) =>
    Boolean(tagEnergized[tag] || tagTimerActive[tag] || tagCounterActive[tag]);

  let finalUf = new UnionFind();
  let finalRootPotentials: Map<string, Set<Potential>> = new Map();
  let finalConductiveEdges: [string, string][] = [];

  const compTypeById = new Map<string, ComponentType>();
  for (const c of components) compTypeById.set(c.id, c.type);

  const wiredElectricKeys = new Set<string>();
  for (const w of wires) {
    wiredElectricKeys.add(termKey(w.fromComponentId, w.fromTerminalId));
    wiredElectricKeys.add(termKey(w.toComponentId, w.toTerminalId));
  }

  const plcScanResults = new Map<string, PlcRuntimeMemory>();
  const timeClockState = new Map<string, { powered: boolean; active: boolean; clockSec: number }>();
  const vfdStateMap = new Map<
    string,
    { powered: boolean; running: boolean; dir: 'cw' | 'ccw' | 'none'; freqHz: number; inputAmpsScale: number; fault?: string }
  >();
  const servoStateMap = new Map<
    string,
    { powered: boolean; enabled: boolean; dir: 'cw' | 'ccw'; targetRpm: number; fault?: string }
  >();
  const stepperStateMap = new Map<
    string,
    { powered: boolean; enabled: boolean; pulsing: boolean; dir: 'cw' | 'ccw'; microsteps: number; pulseFreqHz: number; volts: number }
  >();

  const solveGraph = () => {
    const uf = new UnionFind();
    const conductiveEdges: [string, string][] = [];

    const connectNodes = (a: string, b: string) => {
      uf.union(a, b);
      conductiveEdges.push([a, b]);
    };

    for (const w of wires) {
      const tFrom = compTypeById.get(w.fromComponentId);
      const tTo = compTypeById.get(w.toComponentId);
      if (
        (tFrom && isFluidTerminal(tFrom, w.fromTerminalId)) ||
        (tTo && isFluidTerminal(tTo, w.toTerminalId))
      ) {
        continue;
      }
      connectNodes(
        termKey(w.fromComponentId, w.fromTerminalId),
        termKey(w.toComponentId, w.toTerminalId)
      );
    }

    for (const c of components) {
      const tag = c.tag.trim().toUpperCase();
      switch (c.type) {
        case 'mcb_3p': {
          const on = interactive.switches[c.id] !== false && !trippedAuto[c.id];
          if (on) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
            connectNodes(termKey(c.id, '3'), termKey(c.id, '4'));
            connectNodes(termKey(c.id, '5'), termKey(c.id, '6'));
          }
          break;
        }
        case 'mcb_1p': {
          const on = interactive.switches[c.id] !== false && !trippedAuto[c.id];
          if (on) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'fuse': {
          if (!interactive.trippedManual[c.id] && !trippedAuto[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'overload_power': {
          connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          connectNodes(termKey(c.id, '3'), termKey(c.id, '4'));
          connectNodes(termKey(c.id, '5'), termKey(c.id, '6'));
          break;
        }
        case 'overload_nc': {
          if (!tagOverloadTripped[tag]) {
            connectNodes(termKey(c.id, '95'), termKey(c.id, '96'));
          }
          break;
        }
        case 'overload_no': {
          if (tagOverloadTripped[tag]) {
            connectNodes(termKey(c.id, '97'), termKey(c.id, '98'));
          }
          break;
        }
        case 'contactor_poles': {
          if (tagEnergized[tag]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
            connectNodes(termKey(c.id, '3'), termKey(c.id, '4'));
            connectNodes(termKey(c.id, '5'), termKey(c.id, '6'));
          }
          break;
        }
        case 'aux_no': {
          if (isTagActive(tag)) {
            connectNodes(termKey(c.id, '13'), termKey(c.id, '14'));
          }
          break;
        }
        case 'aux_nc': {
          if (!isTagActive(tag)) {
            connectNodes(termKey(c.id, '21'), termKey(c.id, '22'));
          }
          break;
        }
        case 'timer_no': {
          if (tagTimerActive[tag]) {
            connectNodes(termKey(c.id, '67'), termKey(c.id, '68'));
          }
          break;
        }
        case 'timer_nc': {
          if (!tagTimerActive[tag]) {
            connectNodes(termKey(c.id, '55'), termKey(c.id, '56'));
          }
          break;
        }
        case 'pushbutton_no': {
          if (interactive.pressedButtons[c.id]) {
            connectNodes(termKey(c.id, '3'), termKey(c.id, '4'));
          }
          break;
        }
        case 'pushbutton_nc':
        case 'estop_nc': {
          if (!interactive.pressedButtons[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'selector_switch': {
          const pos = interactive.selectorPositions[c.id] ?? 0;
          if (pos === 1) {
            connectNodes(termKey(c.id, 'COM'), termKey(c.id, 'P1'));
          } else if (pos === 2) {
            connectNodes(termKey(c.id, 'COM'), termKey(c.id, 'P2'));
          }
          break;
        }
        case 'limit_switch_no': {
          if (effectiveSwitchState[c.id]) {
            connectNodes(termKey(c.id, '13'), termKey(c.id, '14'));
          }
          break;
        }
        case 'limit_switch_nc': {
          if (!effectiveSwitchState[c.id]) {
            connectNodes(termKey(c.id, '21'), termKey(c.id, '22'));
          }
          break;
        }
        case 'pressure_switch': {
          if (pressureSwitchClosed[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'float_switch': {
          if (interactive.switches[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'thermostat': {
          if (thermostatClosed[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'bimetal_thermostat': {
          if (bimetalClosed[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'hp_lp_switch': {
          if (!interactive.switches[c.id]) {
            connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          }
          break;
        }
        case 'defrost_timer': {
          const mode = nextCompRuntime[c.id]?.defrostMode ?? 'cool';
          if (mode === 'defrost') {
            connectNodes(termKey(c.id, '3'), termKey(c.id, '2'));
          } else {
            connectNodes(termKey(c.id, '3'), termKey(c.id, '4'));
          }
          break;
        }
        case 'ammeter': {
          connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          break;
        }
        case 'inductor_coil': {
          connectNodes(termKey(c.id, '1'), termKey(c.id, '2'));
          break;
        }
      }
    }

    const collectPotentials = () => {
      const rootPots = new Map<string, Set<Potential>>();
      const addPot = (compId: string, termId: string, pot: Potential) => {
        const r = uf.find(termKey(compId, termId));
        if (!rootPots.has(r)) rootPots.set(r, new Set());
        rootPots.get(r)!.add(pot);
      };

      for (const c of components) {
        if (c.type === 'supply_3ph') {
          addPot(c.id, 'L1', 'L1');
          addPot(c.id, 'L2', 'L2');
          addPot(c.id, 'L3', 'L3');
          addPot(c.id, 'N', 'N');
          addPot(c.id, 'PE', 'PE');
        } else if (c.type === 'supply_1ph') {
          addPot(c.id, 'L', 'L1');
          addPot(c.id, 'N', 'N');
          addPot(c.id, 'PE', 'PE');
        } else if (c.type === 'supply_dc48') {
          addPot(c.id, 'P48', 'P48');
          addPot(c.id, 'N48', 'N48');
        } else if (c.type === 'supply_dc24') {
          addPot(c.id, 'P24', 'P24');
          addPot(c.id, 'N24', 'N24');
        } else if (c.type === 'supply_dc12') {
          addPot(c.id, 'P12', 'P12');
          addPot(c.id, 'N12', 'N12');
        }
      }
      return rootPots;
    };

    let rootPots = collectPotentials();

    let proxChanged = false;
    for (const c of components) {
      if (c.type === 'proximity_sensor' && effectiveSwitchState[c.id]) {
        const pL = Array.from(rootPots.get(uf.find(termKey(c.id, 'L'))) ?? []);
        const pN = Array.from(rootPots.get(uf.find(termKey(c.id, 'N'))) ?? []);
        const measured = measureVoltage(pL, pN);
        if (measured.volts > 0) {
          connectNodes(termKey(c.id, 'L'), termKey(c.id, 'OUT'));
          proxChanged = true;
        }
      } else if (c.type === 'forklift_controller_48v') {
        const pPlus = Array.from(rootPots.get(uf.find(termKey(c.id, 'B+'))) ?? []);
        const pMinus = Array.from(rootPots.get(uf.find(termKey(c.id, 'B-'))) ?? []);
        const pKey = Array.from(rootPots.get(uf.find(termKey(c.id, 'KEY'))) ?? []);
        const pSeat = Array.from(rootPots.get(uf.find(termKey(c.id, 'DEADMAN'))) ?? []);
        const pEstop = Array.from(rootPots.get(uf.find(termKey(c.id, 'ESTOP'))) ?? []);
        const estopWired = wires.some(
          (w) =>
            (w.fromComponentId === c.id && w.fromTerminalId === 'ESTOP') ||
            (w.toComponentId === c.id && w.toTerminalId === 'ESTOP')
        );
        const estopOk = !estopWired || hasAnyLive(pEstop);
        const power = measureVoltage(pPlus, pMinus);
        if (power.volts === 48 && hasAnyLive(pKey) && hasAnyLive(pSeat) && estopOk) {
          connectNodes(termKey(c.id, 'B+'), termKey(c.id, 'PUMP_OUT'));
          connectNodes(termKey(c.id, 'B+'), termKey(c.id, 'LIFT_VALVE'));
          proxChanged = true;
        }
      } else if (c.type === 'time_clock') {
        const pL = Array.from(rootPots.get(uf.find(termKey(c.id, 'L'))) ?? []);
        const pN = Array.from(rootPots.get(uf.find(termKey(c.id, 'N'))) ?? []);
        const power = measureVoltage(pL, pN);
        const powered = power.volts > 0 || (hasAnyLive(pL) && pN.length > 0);
        const prevClock = prevCompRuntime[c.id]?.clockTimeSec ?? 8 * 3600;
        const speed = Math.max(1, c.props.clockSpeedMultiplier ?? 3600);
        const clockSec = powered ? (prevClock + dt * speed) % 86400 : prevClock;
        const hour = clockSec / 3600;
        const startHr = c.props.clockStartHour ?? 8;
        const stopHr = c.props.clockStopHour ?? 17;
        const inSchedule = startHr <= stopHr ? hour >= startHr && hour < stopHr : hour >= startHr || hour < stopHr;
        const manualInvert = Boolean(interactive.switches[c.id]);
        const active = powered && (manualInvert ? !inSchedule : inSchedule);
        timeClockState.set(c.id, { powered, active, clockSec });
        if (powered) {
          connectNodes(termKey(c.id, 'COM'), termKey(c.id, active ? 'NO' : 'NC'));
          proxChanged = true;
        }
      }
    }
    if (proxChanged) {
      rootPots = collectPotentials();
      proxChanged = false;
    }

    for (const c of components) {
      if (isPlcComponentType(c.type)) {
        const pL = Array.from(rootPots.get(uf.find(termKey(c.id, 'L+'))) ?? []);
        const pM = Array.from(rootPots.get(uf.find(termKey(c.id, 'M'))) ?? []);
        const power = measureVoltage(pL, pM);
        const powered =
          power.volts > 10 || (hasAnyLive(pL) && pM.some((p) => p === 'N' || p === 'N24' || p === 'N12' || p === 'N48'));
        const { ins, outs } = getPlcIoTerminals(c.type);
        const inputs: Record<string, boolean> = {};
        ins.forEach((tId, idx) => {
          const pots = Array.from(rootPots.get(uf.find(termKey(c.id, tId))) ?? []);
          inputs[`I${idx}`] = hasAnyLive(pots) || Boolean(interactive.plcForcedInputs?.[c.id]?.[`I${idx}`]);
        });
        const isRun = c.props.runMode !== false && c.props.runMode !== 'stop';
        const prevMem = prevCompRuntime[c.id]?.plcMemory;
        const program = c.props.plcProgram ?? getDefaultPlcProgram('conveyor_sorter');
        const analogVal = interactive.plcAnalogInputs?.[c.id] ?? c.props.initialAnalog ?? 0;
        const nextMem =
          powered && isRun
            ? executePlcScan(program, inputs, prevMem, dt, analogVal, interactive.hmiBits)
            : executePlcScan(
                { activeLanguage: 'st', rungs: [], fbdBlocks: [], stCode: '' },
                powered ? inputs : {},
                prevMem,
                0,
                analogVal,
                interactive.hmiBits
              );
        if (!powered || !isRun) {
          nextMem.outputs = {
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
          };
          nextMem.rungEnergized = {};
        }
        plcScanResults.set(c.id, nextMem);
        if (powered && isRun) {
          const outSrc = wiredElectricKeys.has(termKey(c.id, '1L'))
            ? termKey(c.id, '1L')
            : termKey(c.id, 'L+');
          outs.forEach((qId, idx) => {
            if (nextMem.outputs[`Q${idx}`]) {
              connectNodes(outSrc, termKey(c.id, qId));
              proxChanged = true;
            }
          });
        }
      }
    }
    if (proxChanged) {
      rootPots = collectPotentials();
      proxChanged = false;
    }

    const addRootPot = (compId: string, termId: string, pot: Potential) => {
      const r = uf.find(termKey(compId, termId));
      if (!rootPots.has(r)) rootPots.set(r, new Set());
      rootPots.get(r)!.add(pot);
    };

    // Synthesize VFD, Servo Drive, and Stepper Driver outputs
    for (const c of components) {
      if (c.type === 'vfd_inverter') {
        const p1 = Array.from(rootPots.get(uf.find(termKey(c.id, 'L1'))) ?? []);
        const p2 = Array.from(rootPots.get(uf.find(termKey(c.id, 'L2'))) ?? []);
        const p3 = Array.from(rootPots.get(uf.find(termKey(c.id, 'L3'))) ?? []);
        const ph1 = getPhase(p1);
        const ph2 = getPhase(p2);
        const ph3 = getPhase(p3);
        const has3Ph = Boolean(ph1 && ph2 && ph3 && ph1 !== ph2 && ph2 !== ph3 && ph1 !== ph3);
        const m12 = measureVoltage(p1, p2);
        const has1Ph = m12.kind === 'AC' && m12.volts === 220;
        const powered = has3Ph || has1Ph;

        const pFwd = Array.from(rootPots.get(uf.find(termKey(c.id, 'FWD'))) ?? []);
        const pRev = Array.from(rootPots.get(uf.find(termKey(c.id, 'REV'))) ?? []);
        const fwdWired = wiredElectricKeys.has(termKey(c.id, 'FWD'));
        const revWired = wiredElectricKeys.has(termKey(c.id, 'REV'));
        const localRun = Boolean(interactive.switches[c.id]);

        const fwdOn = hasAnyLive(pFwd) || (!fwdWired && !revWired && localRun);
        const revOn = !fwdOn && hasAnyLive(pRev);
        const cmdDir: 'cw' | 'ccw' | 'none' = fwdOn ? 'cw' : revOn ? 'ccw' : 'none';

        const prevFreq = prevCompRuntime[c.id]?.outputFreqHz ?? 0;
        const prevDir = prevCompRuntime[c.id]?.direction ?? 'none';
        const targetHz = Math.min(120, Math.max(5, c.props.vfdFreqHz ?? 50));
        const accel = Math.max(0.4, c.props.accelSec ?? 3);
        const decel = Math.max(0.4, c.props.decelSec ?? 3);

        let nextFreq = 0;
        let outDir: 'cw' | 'ccw' | 'none' = cmdDir;
        if (!powered) {
          nextFreq = 0;
          outDir = 'none';
        } else if (cmdDir !== 'none') {
          const stepUp = (targetHz / accel) * dt;
          nextFreq = Math.min(targetHz, prevFreq + stepUp);
        } else if (prevFreq > 0.5) {
          const stepDown = (targetHz / decel) * dt;
          nextFreq = Math.max(0, prevFreq - stepDown);
          outDir = prevDir;
        }

        const activeOut = powered && nextFreq > 0.4 && outDir !== 'none';
        vfdStateMap.set(c.id, {
          powered,
          running: activeOut,
          dir: activeOut ? outDir : 'none',
          freqHz: Number(nextFreq.toFixed(1)),
          inputAmpsScale: has3Ph ? 1 : 1.73,
        });

        if (activeOut) {
          addRootPot(c.id, 'U', 'L1');
          addRootPot(c.id, 'V', outDir === 'ccw' ? 'L3' : 'L2');
          addRootPot(c.id, 'W', outDir === 'ccw' ? 'L2' : 'L3');
        }
      } else if (c.type === 'servo_drive') {
        const p1 = Array.from(rootPots.get(uf.find(termKey(c.id, 'L1'))) ?? []);
        const pN = Array.from(rootPots.get(uf.find(termKey(c.id, 'N'))) ?? []);
        const p3 = Array.from(rootPots.get(uf.find(termKey(c.id, 'L3'))) ?? []);
        const m1 = measureVoltage(p1, pN);
        const m3 = measureVoltage(p1, p3);
        const powered = (m1.kind === 'AC' && m1.volts > 0) || (m3.kind === 'AC' && m3.volts === 380);

        const sonWired = wiredElectricKeys.has(termKey(c.id, 'SON'));
        const pSon = Array.from(rootPots.get(uf.find(termKey(c.id, 'SON'))) ?? []);
        const enabled = powered && (sonWired ? hasAnyLive(pSon) : Boolean(interactive.switches[c.id]));

        const pDir = Array.from(rootPots.get(uf.find(termKey(c.id, 'DIR'))) ?? []);
        const dir: 'cw' | 'ccw' = hasAnyLive(pDir) ? 'ccw' : 'cw';
        const targetRpm = Math.min(3500, Math.max(50, c.props.targetRpm ?? 1500));

        servoStateMap.set(c.id, { powered, enabled, dir, targetRpm });
        if (enabled) {
          addRootPot(c.id, 'U', 'L1');
          addRootPot(c.id, 'V', dir === 'ccw' ? 'L3' : 'L2');
          addRootPot(c.id, 'W', dir === 'ccw' ? 'L2' : 'L3');
          addRootPot(c.id, 'ENC', 'P24');
        }
      } else if (c.type === 'stepper_driver') {
        const pPlus = Array.from(rootPots.get(uf.find(termKey(c.id, 'V+'))) ?? []);
        const pGnd = Array.from(rootPots.get(uf.find(termKey(c.id, 'GND'))) ?? []);
        const power = measureVoltage(pPlus, pGnd);
        const powered = power.kind === 'DC' && power.volts >= 12;

        const enaWired = wiredElectricKeys.has(termKey(c.id, 'ENA+'));
        const pEna = Array.from(rootPots.get(uf.find(termKey(c.id, 'ENA+'))) ?? []);
        const enabled = powered && (!enaWired || hasAnyLive(pEna));

        const pulWired = wiredElectricKeys.has(termKey(c.id, 'PUL+'));
        const pPul = Array.from(rootPots.get(uf.find(termKey(c.id, 'PUL+'))) ?? []);
        const pulsing = enabled && (pulWired ? hasAnyLive(pPul) : Boolean(interactive.switches[c.id]));

        const pDir = Array.from(rootPots.get(uf.find(termKey(c.id, 'DIR+'))) ?? []);
        const dir: 'cw' | 'ccw' = hasAnyLive(pDir) ? 'ccw' : 'cw';
        const microsteps = Math.max(1, c.props.microsteps ?? 8);
        const pulseFreqHz = Math.max(50, c.props.pulseFreqHz ?? 1600);

        stepperStateMap.set(c.id, {
          powered,
          enabled,
          pulsing,
          dir,
          microsteps,
          pulseFreqHz,
          volts: power.volts,
        });

        if (enabled) {
          addRootPot(c.id, 'A+', 'P24');
          addRootPot(c.id, 'A-', 'N24');
          addRootPot(c.id, 'B+', 'P24');
          addRootPot(c.id, 'B-', 'N24');
        }
      }
    }

    return { uf, rootPots, conductiveEdges };
  };

  // Iterative settling loop for coils/contacts (up to 8 passes)
  for (let pass = 0; pass < 8; pass++) {
    const { uf, rootPots, conductiveEdges } = solveGraph();
    finalUf = uf;
    finalRootPotentials = rootPots;
    finalConductiveEdges = conductiveEdges;

    let changed = false;
    const newTagEnergized: Record<string, boolean> = {};

    for (const c of components) {
      if (c.type === 'contactor_coil' || c.type === 'relay_coil') {
        const tag = c.tag.trim().toUpperCase();
        const pA1 = Array.from(rootPots.get(uf.find(termKey(c.id, 'A1'))) ?? []);
        const pA2 = Array.from(rootPots.get(uf.find(termKey(c.id, 'A2'))) ?? []);
        const measured = measureVoltage(pA1, pA2);
        const ok = checkVoltageRating(measured, c.props.coilVoltage, true).ok;
        if (ok) {
          newTagEnergized[tag] = true;
        } else if (!(tag in newTagEnergized)) {
          newTagEnergized[tag] = false;
        }
      }
    }

    for (const tag of Object.keys(newTagEnergized)) {
      if (Boolean(tagEnergized[tag]) !== Boolean(newTagEnergized[tag])) {
        changed = true;
      }
      tagEnergized[tag] = newTagEnergized[tag];
    }

    if (!changed) break;
  }

  // Detect short circuits & trip any upstream MCB / Fuse protecting the shorted bus
  const detectedShorts = new Set<string>();
  const shortedRoots = new Set<string>();
  for (const [root, pots] of finalRootPotentials.entries()) {
    const msg = detectShortInSet(pots);
    if (msg) {
      detectedShorts.add(msg);
      shortedRoots.add(root);
    }
  }

  let trippedByShort = false;
  if (shortedRoots.size > 0) {
    for (const c of components) {
      if (c.type === 'mcb_3p' && interactive.switches[c.id] !== false && !trippedAuto[c.id]) {
        const outRoots = [
          finalUf.find(termKey(c.id, '2')),
          finalUf.find(termKey(c.id, '4')),
          finalUf.find(termKey(c.id, '6')),
        ];
        if (outRoots.some((r) => shortedRoots.has(r))) {
          trippedAuto[c.id] = true;
          nextCompRuntime[c.id].fault = 'فصل مغناطيسي — تيار قصر';
          trippedByShort = true;
        }
      } else if (c.type === 'mcb_1p' && interactive.switches[c.id] !== false && !trippedAuto[c.id]) {
        if (shortedRoots.has(finalUf.find(termKey(c.id, '2')))) {
          trippedAuto[c.id] = true;
          nextCompRuntime[c.id].fault = 'فصل مغناطيسي — تيار قصر';
          trippedByShort = true;
        }
      } else if (c.type === 'fuse' && !interactive.trippedManual[c.id] && !trippedAuto[c.id]) {
        if (shortedRoots.has(finalUf.find(termKey(c.id, '2')))) {
          trippedAuto[c.id] = true;
          nextCompRuntime[c.id].fault = 'انصهار الفيوز — تيار قصر';
          trippedByShort = true;
        }
      }
    }
  }

  if (trippedByShort) {
    const { uf, rootPots, conductiveEdges } = solveGraph();
    finalUf = uf;
    finalRootPotentials = rootPots;
    finalConductiveEdges = conductiveEdges;
    detectedShorts.clear();
    for (const pots of finalRootPotentials.values()) {
      const msg = detectShortInSet(pots);
      if (msg) detectedShorts.add(msg);
    }
  }

  const shortCircuits = Array.from(detectedShorts);

  const getTermPots = (compId: string, termId: string): Potential[] => {
    const root = finalUf.find(termKey(compId, termId));
    return Array.from(finalRootPotentials.get(root) ?? []);
  };

  // Update Timers & Counters
  let timeDepChanged = false;
  for (const c of components) {
    const tag = c.tag.trim().toUpperCase();
    const rt = nextCompRuntime[c.id];

    if (c.type === 'timer_on') {
      const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
      const check = checkVoltageRating(measured, c.props.coilVoltage, true);
      rt.appliedVoltage = measured.volts;
      if (check.fault) rt.fault = check.fault;
      const energized = check.ok;
      const delay = Math.max(0.2, c.props.delaySeconds ?? 4);
      rt.energized = energized;
      if (energized) {
        rt.elapsedSeconds = Math.min(delay, rt.elapsedSeconds + dt);
        const nowActive = rt.elapsedSeconds >= delay;
        if (nowActive !== rt.active) timeDepChanged = true;
        rt.active = nowActive;
      } else {
        if (rt.active) timeDepChanged = true;
        rt.elapsedSeconds = 0;
        rt.active = false;
      }
      tagTimerActive[tag] = rt.active;
    } else if (c.type === 'timer_off') {
      const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
      const check = checkVoltageRating(measured, c.props.coilVoltage, true);
      rt.appliedVoltage = measured.volts;
      if (check.fault) rt.fault = check.fault;
      const energized = check.ok;
      const delay = Math.max(0.2, c.props.delaySeconds ?? 4);
      const wasEnergized = prevCompRuntime[c.id]?.energized ?? false;
      rt.energized = energized;
      if (energized) {
        rt.elapsedSeconds = 0;
        if (!rt.active) timeDepChanged = true;
        rt.active = true;
      } else {
        if (wasEnergized || rt.active) {
          rt.elapsedSeconds += dt;
          const nowActive = rt.elapsedSeconds < delay;
          if (nowActive !== rt.active) timeDepChanged = true;
          rt.active = nowActive;
          if (!nowActive) rt.elapsedSeconds = delay;
        }
      }
      tagTimerActive[tag] = rt.active;
    } else if (c.type === 'counter') {
      const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
      const check = checkVoltageRating(measured, c.props.coilVoltage, true);
      rt.appliedVoltage = measured.volts;
      if (check.fault) rt.fault = check.fault;
      const energized = check.ok;
      const resetHigh = hasAnyLive(getTermPots(c.id, 'R'));
      const pulseHigh = hasAnyLive(getTermPots(c.id, 'CP'));
      const preset = Math.max(1, c.props.presetCount ?? 5);

      rt.energized = energized;
      if (resetHigh) {
        rt.count = 0;
      } else if (energized && pulseHigh && !rt.prevPulseHigh) {
        rt.count += 1;
      }
      rt.prevPulseHigh = pulseHigh;
      const nowActive = energized && rt.count >= preset;
      if (nowActive !== rt.active) timeDepChanged = true;
      rt.active = nowActive;
      tagCounterActive[tag] = rt.active;
    } else if (c.type === 'defrost_timer') {
      const measured = measureVoltage(getTermPots(c.id, '3'), getTermPots(c.id, '1'));
      const timerPowered = measured.volts > 0 || hasAnyLive(getTermPots(c.id, '3'));
      rt.appliedVoltage = measured.volts || (timerPowered ? 220 : 0);
      rt.energized = timerPowered;
      const mode = rt.defrostMode ?? 'cool';
      const coolSec = Math.max(2, c.props.coolSeconds ?? 10);
      const defSec = Math.max(2, c.props.defrostSeconds ?? 5);
      if (timerPowered) {
        rt.elapsedSeconds += dt;
        if (mode === 'cool' && rt.elapsedSeconds >= coolSec) {
          rt.defrostMode = 'defrost';
          rt.elapsedSeconds = 0;
          timeDepChanged = true;
        } else if (mode === 'defrost' && rt.elapsedSeconds >= defSec) {
          rt.defrostMode = 'cool';
          rt.elapsedSeconds = 0;
          timeDepChanged = true;
        }
      }
      rt.active = (rt.defrostMode ?? 'cool') === 'defrost';
    }
  }

  // Re-settle if any timer/counter switched this tick
  if (timeDepChanged) {
    for (let pass = 0; pass < 4; pass++) {
      const { uf, rootPots, conductiveEdges } = solveGraph();
      finalUf = uf;
      finalRootPotentials = rootPots;
      finalConductiveEdges = conductiveEdges;
      for (const c of components) {
        if (c.type === 'contactor_coil' || c.type === 'relay_coil') {
          const tag = c.tag.trim().toUpperCase();
          const pA1 = Array.from(rootPots.get(uf.find(termKey(c.id, 'A1'))) ?? []);
          const pA2 = Array.from(rootPots.get(uf.find(termKey(c.id, 'A2'))) ?? []);
          const measured = measureVoltage(pA1, pA2);
          tagEnergized[tag] = checkVoltageRating(measured, c.props.coilVoltage, true).ok;
        }
      }
    }
  }

  // Load current injection descriptors for true KCL upstream branch propagation
  interface LoadInjection {
    terminal: string;
    phasor: Phasor;
  }
  const loadInjections: LoadInjection[] = [];

  const addInjection = (compId: string, termId: string, pot: Potential | null, amps: number, scaleSign = 1) => {
    if (!pot || amps <= 0) return;
    const u = PHASE_UNIT_PHASOR[pot];
    if (!u) return;
    loadInjections.push({
      terminal: termKey(compId, termId),
      phasor: { re: u.re * amps * scaleSign, im: u.im * amps * scaleSign },
    });
  };

  // Evaluate component states & physical loads
  for (const c of components) {
    const tag = c.tag.trim().toUpperCase();
    const rt = nextCompRuntime[c.id];
    const prevRt = prevCompRuntime[c.id];

    switch (c.type) {
      case 'contactor_coil':
      case 'relay_coil': {
        const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
        const check = checkVoltageRating(measured, c.props.coilVoltage, true);
        rt.appliedVoltage = measured.volts;
        rt.energized = check.ok;
        rt.active = check.ok;
        if (check.fault) rt.fault = check.fault;
        if (check.ok) {
          rt.startElapsed = (prevRt?.energized ? prevRt.startElapsed ?? 0 : 0) + dt;
          // Realistic contactor coil holding current (~0.09A AC / 0.15A DC) with 60ms magnetic inrush (~0.45A)
          const holdAmps = measured.kind === 'DC' ? 0.15 : 0.09;
          const coilAmps = rt.startElapsed < 0.08 ? 0.45 : holdAmps;
          rt.currentAmps = Number(coilAmps.toFixed(2));
          rt.powerFactor = measured.kind === 'DC' ? 1 : 0.35;
          rt.activePowerKw = Number(((measured.volts * coilAmps * rt.powerFactor) / 1000).toFixed(3));
          const pA1 = getHotPotential(getTermPots(c.id, 'A1')) ?? getHotPotential(getTermPots(c.id, 'A2'));
          const hotTerm = getHotPotential(getTermPots(c.id, 'A1')) ? 'A1' : 'A2';
          addInjection(c.id, hotTerm, pA1, coilAmps);
        } else {
          rt.startElapsed = 0;
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'timer_on':
      case 'timer_off':
      case 'counter': {
        if (rt.energized) {
          const coilAmps = 0.04;
          rt.currentAmps = coilAmps;
          rt.powerFactor = 0.8;
          const v = rt.appliedVoltage ?? 220;
          rt.activePowerKw = Number(((v * coilAmps * 0.8) / 1000).toFixed(3));
          const pA1 = getHotPotential(getTermPots(c.id, 'A1')) ?? getHotPotential(getTermPots(c.id, 'A2'));
          const hotTerm = getHotPotential(getTermPots(c.id, 'A1')) ? 'A1' : 'A2';
          addInjection(c.id, hotTerm, pA1, coilAmps);
        } else {
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'contactor_poles': {
        rt.energized = Boolean(tagEnergized[tag]);
        rt.active = rt.energized;
        break;
      }
      case 'aux_no': {
        rt.active = isTagActive(tag);
        rt.energized = rt.active;
        break;
      }
      case 'aux_nc': {
        rt.active = !isTagActive(tag);
        rt.energized = isTagActive(tag);
        break;
      }
      case 'timer_no': {
        rt.active = Boolean(tagTimerActive[tag]);
        rt.energized = rt.active;
        break;
      }
      case 'timer_nc': {
        rt.active = !tagTimerActive[tag];
        rt.energized = Boolean(tagTimerActive[tag]);
        break;
      }
      case 'overload_nc': {
        rt.active = !tagOverloadTripped[tag];
        rt.energized = Boolean(tagOverloadTripped[tag]);
        break;
      }
      case 'overload_no': {
        rt.active = Boolean(tagOverloadTripped[tag]);
        rt.energized = rt.active;
        break;
      }

      case 'motor_3ph': {
        const pU = getPhase(getTermPots(c.id, 'U1'));
        const pV = getPhase(getTermPots(c.id, 'V1'));
        const pW = getPhase(getTermPots(c.id, 'W1'));
        const kw = c.props.ratedPowerKw ?? 4;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('motor_3ph', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        // Check if motor is fed by a VFD inverter for variable-frequency speed & soft-start
        const rU = finalUf.find(termKey(c.id, 'U1'));
        const rV = finalUf.find(termKey(c.id, 'V1'));
        const rW = finalUf.find(termKey(c.id, 'W1'));
        let drivingVfdFreq: number | null = null;
        for (const vfd of components) {
          if (vfd.type !== 'vfd_inverter') continue;
          const vSt = vfdStateMap.get(vfd.id);
          if (!vSt?.running) continue;
          const vu = finalUf.find(termKey(vfd.id, 'U'));
          const vv = finalUf.find(termKey(vfd.id, 'V'));
          const vw = finalUf.find(termKey(vfd.id, 'W'));
          const roots = new Set([vu, vv, vw]);
          if (roots.has(rU) && roots.has(rV) && roots.has(rW)) {
            drivingVfdFreq = vSt.freqHz;
            break;
          }
        }

        if (pU && pV && pW && pU !== pV && pV !== pW && pU !== pW) {
          rt.energized = true;
          rt.active = true;
          const freqHz = drivingVfdFreq ?? 50;
          const vRatio = Math.min(1, freqHz / 50);
          rt.appliedVoltage = Math.round(380 * vRatio);
          rt.outputFreqHz = Number(freqHz.toFixed(1));
          rt.direction = isCyclicForward(pU, pV, pW) ? 'cw' : 'ccw';
          const jammed = load > 1.85;
          const syncRpm = 1500 * (freqHz / 50);
          const targetRpm = jammed ? 0 : syncRpm * (1 - 0.04 * load);
          const tauAcc = drivingVfdFreq !== null ? 0.12 : 0.35 + 0.055 * kw;
          const alpha = 1 - Math.exp(-dt / tauAcc);
          const nextRpm = prevRpm + (targetRpm - prevRpm) * alpha;
          rt.rpm = nextRpm < 2 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.9, 0.42 + (specs.ratedCosPhi - 0.42) * Math.min(1.2, Math.max(0.25, load))).toFixed(2)
          );
          const slip = Math.max(0.03, Math.abs(syncRpm - rt.rpm) / Math.max(150, syncRpm));
          const iSteady = specs.nominalAmps * Math.max(0.38, load * (specs.ratedCosPhi / cosPhi));
          const startMult = drivingVfdFreq !== null ? 1.35 : 5.6;
          const iInstant = iSteady + (specs.nominalAmps * startMult - iSteady) * Math.pow(slip, 1.35);

          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(
            ((Math.sqrt(3) * Math.max(40, rt.appliedVoltage) * rt.currentAmps * cosPhi) / 1000).toFixed(2)
          );
          if (jammed) rt.fault = 'إعاقة ميكانيكية (تيار بدء عالٍ)';

          addInjection(c.id, 'U1', pU, rt.currentAmps);
          addInjection(c.id, 'V1', pV, rt.currentAmps);
          addInjection(c.id, 'W1', pW, rt.currentAmps);
        } else if (pU || pV || pW) {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 220;
          rt.direction = 'none';
          rt.fault = 'فقدان طور (Phase Loss)';
          const tauCoast = 1.0 + 0.07 * kw;
          const nextRpm = prevRpm * Math.exp(-dt / tauCoast);
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);

          const distinctPhases = [pU, pV, pW].filter((x, i, a): x is Potential => Boolean(x) && a.indexOf(x) === i);
          if (distinctPhases.length >= 2) {
            rt.currentAmps = Number((specs.nominalAmps * 1.73 * Math.max(0.8, load)).toFixed(1));
            rt.powerFactor = 0.55;
            rt.activePowerKw = Number(((380 * rt.currentAmps * 0.55) / 1000).toFixed(2));
            if (pU) addInjection(c.id, 'U1', pU, rt.currentAmps);
            if (pV) addInjection(c.id, 'V1', pV, rt.currentAmps);
            if (pW) addInjection(c.id, 'W1', pW, rt.currentAmps);
          } else {
            rt.currentAmps = 0;
            rt.powerFactor = 0;
            rt.activePowerKw = 0;
          }
        } else {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 0;
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          const tauCoast = 1.1 + 0.07 * kw;
          const nextRpm = prevRpm * Math.exp(-dt / tauCoast);
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);
        }
        break;
      }

      case 'mechanical_gearbox': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const kw = c.props.ratedPowerKw ?? 5.5;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('mechanical_gearbox', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        if (pU && pV && pW && pU !== pV && pV !== pW && pU !== pW) {
          rt.energized = true;
          rt.active = true;
          rt.appliedVoltage = 380;
          rt.direction = isCyclicForward(pU, pV, pW) ? 'cw' : 'ccw';
          const jammed = load > 1.85;
          const targetRpm = jammed ? 0 : 1480 * (1 - 0.03 * load);
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / 0.45));
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.88, 0.45 + (specs.ratedCosPhi - 0.45) * Math.min(1.2, Math.max(0.25, load))).toFixed(2)
          );
          const slip = Math.max(0.03, (1500 - rt.rpm) / 1500);
          const iSteady = specs.nominalAmps * Math.max(0.4, load * (specs.ratedCosPhi / cosPhi));
          const iInstant = iSteady + (specs.nominalAmps * 5.2 - iSteady) * Math.pow(slip, 1.35);

          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(((Math.sqrt(3) * 380 * rt.currentAmps * cosPhi) / 1000).toFixed(2));
          if (jammed) rt.fault = 'إعاقة ميكانيكية في التروس (تيار بدء عالٍ)';

          addInjection(c.id, 'U', pU, rt.currentAmps);
          addInjection(c.id, 'V', pV, rt.currentAmps);
          addInjection(c.id, 'W', pW, rt.currentAmps);
        } else if (pU || pV || pW) {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 220;
          rt.direction = 'none';
          rt.fault = 'فقدان طور في محرك صندوق التروس';
          const nextRpm = prevRpm * Math.exp(-dt / 0.8);
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);

          const distinctPhases = [pU, pV, pW].filter((x, i, a): x is Potential => Boolean(x) && a.indexOf(x) === i);
          if (distinctPhases.length >= 2) {
            rt.currentAmps = Number((specs.nominalAmps * 1.73 * Math.max(0.8, load)).toFixed(1));
            rt.powerFactor = 0.55;
            rt.activePowerKw = Number(((380 * rt.currentAmps * 0.55) / 1000).toFixed(2));
            if (pU) addInjection(c.id, 'U', pU, rt.currentAmps);
            if (pV) addInjection(c.id, 'V', pV, rt.currentAmps);
            if (pW) addInjection(c.id, 'W', pW, rt.currentAmps);
          } else {
            rt.currentAmps = 0;
            rt.powerFactor = 0;
            rt.activePowerKw = 0;
          }
        } else {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 0;
          rt.direction = 'none';
          const nextRpm = prevRpm * Math.exp(-dt / 0.9);
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'motor_3ph_sd': {
        const pU1 = getPhase(getTermPots(c.id, 'U1'));
        const pV1 = getPhase(getTermPots(c.id, 'V1'));
        const pW1 = getPhase(getTermPots(c.id, 'W1'));
        const rU2 = finalUf.find(termKey(c.id, 'U2'));
        const rV2 = finalUf.find(termKey(c.id, 'V2'));
        const rW2 = finalUf.find(termKey(c.id, 'W2'));
        const pU2 = getPhase(getTermPots(c.id, 'U2'));
        const pV2 = getPhase(getTermPots(c.id, 'V2'));
        const pW2 = getPhase(getTermPots(c.id, 'W2'));

        const kw = c.props.ratedPowerKw ?? 11;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('motor_3ph_sd', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        if (pU1 && pV1 && pW1 && pU1 !== pV1 && pV1 !== pW1 && pU1 !== pW1) {
          const isStar = rU2 === rV2 && rV2 === rW2 && !pU2;
          const isDelta = Boolean(pU2 && pV2 && pW2 && pU2 !== pU1 && pV2 !== pV1 && pW2 !== pW1);

          if (isStar || isDelta) {
            rt.energized = true;
            rt.active = true;
            rt.appliedVoltage = 380;
            rt.windingMode = isStar ? 'star' : 'delta';
            rt.direction = isCyclicForward(pU1, pV1, pW1) ? 'cw' : 'ccw';

            const jammed = load > 1.85;
            const targetRpm = jammed
              ? 0
              : isStar
              ? 1500 * (1 - Math.min(0.28, 0.04 * load * 2.1))
              : 1500 * (1 - 0.04 * load);
            const tauAcc = (0.38 + 0.055 * kw) * (isStar ? 2.2 : 1.0);
            const alpha = 1 - Math.exp(-dt / tauAcc);
            const nextRpm = prevRpm + (targetRpm - prevRpm) * alpha;
            rt.rpm = nextRpm < 2 ? 0 : Math.round(nextRpm);

            const cosPhi = Number(
              Math.min(0.88, 0.42 + (specs.ratedCosPhi - 0.42) * Math.min(1.2, Math.max(0.25, load))).toFixed(2)
            );
            const slip = Math.max(0.03, (1500 - rt.rpm) / 1500);
            const iSteady = specs.nominalAmps * Math.max(0.38, load * (specs.ratedCosPhi / cosPhi));
            const iDeltaLine = iSteady + (specs.nominalAmps * 5.6 - iSteady) * Math.pow(slip, 1.35);
            const iLine = isStar ? iDeltaLine / 3 : iDeltaLine;

            rt.currentAmps = Number(iLine.toFixed(1));
            rt.powerFactor = cosPhi;
            rt.activePowerKw = Number(((Math.sqrt(3) * 380 * iLine * cosPhi) / 1000).toFixed(2));
            if (jammed) rt.fault = 'إعاقة ميكانيكية (تيار بدء عالٍ)';

            if (isStar) {
              addInjection(c.id, 'U1', pU1, iLine);
              addInjection(c.id, 'V1', pV1, iLine);
              addInjection(c.id, 'W1', pW1, iLine);
            } else {
              // Delta splits winding current I_line / sqrt(3) across U1-U2, V1-V2, W1-W2
              const iPhase = iLine / Math.sqrt(3);
              const uDiff = {
                re: PHASE_UNIT_PHASOR[pU1].re - PHASE_UNIT_PHASOR[pU2!].re,
                im: PHASE_UNIT_PHASOR[pU1].im - PHASE_UNIT_PHASOR[pU2!].im,
              };
              const uMag = Math.hypot(uDiff.re, uDiff.im) || 1;
              loadInjections.push({ terminal: termKey(c.id, 'U1'), phasor: { re: (uDiff.re / uMag) * iPhase, im: (uDiff.im / uMag) * iPhase } });
              loadInjections.push({ terminal: termKey(c.id, 'U2'), phasor: { re: (-uDiff.re / uMag) * iPhase, im: (-uDiff.im / uMag) * iPhase } });

              const vDiff = {
                re: PHASE_UNIT_PHASOR[pV1].re - PHASE_UNIT_PHASOR[pV2!].re,
                im: PHASE_UNIT_PHASOR[pV1].im - PHASE_UNIT_PHASOR[pV2!].im,
              };
              const vMag = Math.hypot(vDiff.re, vDiff.im) || 1;
              loadInjections.push({ terminal: termKey(c.id, 'V1'), phasor: { re: (vDiff.re / vMag) * iPhase, im: (vDiff.im / vMag) * iPhase } });
              loadInjections.push({ terminal: termKey(c.id, 'V2'), phasor: { re: (-vDiff.re / vMag) * iPhase, im: (-vDiff.im / vMag) * iPhase } });

              const wDiff = {
                re: PHASE_UNIT_PHASOR[pW1].re - PHASE_UNIT_PHASOR[pW2!].re,
                im: PHASE_UNIT_PHASOR[pW1].im - PHASE_UNIT_PHASOR[pW2!].im,
              };
              const wMag = Math.hypot(wDiff.re, wDiff.im) || 1;
              loadInjections.push({ terminal: termKey(c.id, 'W1'), phasor: { re: (wDiff.re / wMag) * iPhase, im: (wDiff.im / wMag) * iPhase } });
              loadInjections.push({ terminal: termKey(c.id, 'W2'), phasor: { re: (-wDiff.re / wMag) * iPhase, im: (-wDiff.im / wMag) * iPhase } });
            }
          } else {
            rt.energized = false;
            rt.active = false;
            rt.windingMode = 'none';
            rt.direction = 'none';
            rt.appliedVoltage = 380;
            rt.currentAmps = 0;
            rt.powerFactor = 0;
            rt.activePowerKw = 0;
            const nextRpm = prevRpm * Math.exp(-dt / (1.1 + 0.07 * kw));
            rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);
          }
        } else {
          rt.energized = false;
          rt.active = false;
          rt.windingMode = 'none';
          rt.direction = 'none';
          rt.appliedVoltage = 0;
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          const nextRpm = prevRpm * Math.exp(-dt / (1.1 + 0.07 * kw));
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);
        }
        break;
      }

      case 'motor_1ph': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const kw = c.props.ratedPowerKw ?? 1.5;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('motor_1ph', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = check.ok;

        if (check.ok) {
          rt.direction = 'cw';
          const jammed = load > 1.85;
          const targetRpm = jammed ? 0 : 1500 * (1 - 0.04 * load);
          const tauAcc = 0.32 + 0.06 * kw;
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / tauAcc));
          rt.rpm = nextRpm < 2 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.86, 0.45 + (specs.ratedCosPhi - 0.45) * Math.min(1.2, Math.max(0.25, load))).toFixed(2)
          );
          const slip = Math.max(0.03, (1500 - rt.rpm) / 1500);
          const iSteady = specs.nominalAmps * Math.max(0.4, load * (specs.ratedCosPhi / cosPhi));
          const iInstant = iSteady + (specs.nominalAmps * 4.5 - iSteady) * Math.pow(slip, 1.35);

          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(((220 * rt.currentAmps * cosPhi) / 1000).toFixed(2));
          if (jammed) rt.fault = 'إعاقة ميكانيكية للمحرك';

          const pL = getHotPotential(getTermPots(c.id, 'L')) ?? getHotPotential(getTermPots(c.id, 'N'));
          const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
          addInjection(c.id, hotTerm, pL, rt.currentAmps);
        } else {
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          const nextRpm = prevRpm * Math.exp(-dt / (0.9 + 0.06 * kw));
          rt.rpm = nextRpm < 4 ? 0 : Math.round(nextRpm);
        }
        break;
      }

      case 'heater_1ph': {
        const measured = measureVoltage(getTermPots(c.id, '1'), getTermPots(c.id, '2'));
        const kw = c.props.ratedPowerKw ?? 2.5;
        rt.appliedVoltage = measured.volts;
        const powered = measured.volts > 0 && measured.kind === 'AC';
        rt.energized = powered;
        rt.active = powered;
        if (powered) {
          const vScale = measured.volts / 220;
          const actualKw = kw * vScale * vScale;
          const amps = (actualKw * 1000) / measured.volts;
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 1.0;
          rt.activePowerKw = Number(actualKw.toFixed(2));
          const dT = (actualKw * 4.5 - (rt.temperature - 25) * 0.13) * dt;
          rt.temperature = Math.min(260, Math.max(25, rt.temperature + dT));
          if (measured.volts === 380) rt.fault = 'جهد زائد (380V على سخان 220V)';
          const hotTerm = getHotPotential(getTermPots(c.id, '1')) ? '1' : '2';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else {
          rt.temperature = Math.max(25, rt.temperature - (rt.temperature - 25) * 0.13 * dt);
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'heater_3ph': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const powered = Boolean(pU && pV && pW && pU !== pV && pV !== pW && pU !== pW);
        const kw = c.props.ratedPowerKw ?? 6;
        rt.energized = powered;
        rt.active = powered;
        rt.appliedVoltage = powered ? 380 : pU || pV || pW ? 220 : 0;
        if (powered) {
          const amps = (kw * 1000) / (Math.sqrt(3) * 380);
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 1.0;
          rt.activePowerKw = Number(kw.toFixed(2));
          const dT = (kw * 3.8 - (rt.temperature - 25) * 0.12) * dt;
          rt.temperature = Math.min(300, Math.max(25, rt.temperature + dT));
          addInjection(c.id, 'U', pU, rt.currentAmps);
          addInjection(c.id, 'V', pV, rt.currentAmps);
          addInjection(c.id, 'W', pW, rt.currentAmps);
        } else {
          rt.temperature = Math.max(25, rt.temperature - (rt.temperature - 25) * 0.12 * dt);
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'vfd_inverter': {
        const st = vfdStateMap.get(c.id);
        const kw = c.props.ratedPowerKw ?? 4;
        const specs = computeMotorNominalSpecs('vfd_inverter', kw);
        const p1 = getTermPots(c.id, 'L1');
        const p2 = getTermPots(c.id, 'L2');
        const p3 = getTermPots(c.id, 'L3');
        const ph1 = getPhase(p1);
        const ph2 = getPhase(p2);
        const ph3 = getPhase(p3);
        const has3Ph = Boolean(ph1 && ph2 && ph3 && ph1 !== ph2 && ph2 !== ph3 && ph1 !== ph3);
        const m12 = measureVoltage(p1, p2);

        rt.energized = Boolean(st?.powered);
        rt.active = Boolean(st?.running);
        rt.direction = st?.dir ?? 'none';
        rt.outputFreqHz = st?.freqHz ?? 0;
        rt.appliedVoltage = has3Ph ? 380 : m12.volts;
        rt.dcBusVolts = st?.powered ? Math.round((has3Ph ? 380 : 220) * 1.414) : 0;

        if (st?.running) {
          const targetHz = Math.max(5, c.props.vfdFreqHz ?? 50);
          const fRatio = Math.min(1.5, st.freqHz / 50);
          const outAmps = specs.nominalAmps * Math.max(0.3, fRatio * 0.85);
          const inAmps = outAmps * st.inputAmpsScale;
          rt.currentAmps = Number(inAmps.toFixed(1));
          rt.powerFactor = 0.95;
          rt.activePowerKw = Number(((kw * Math.min(1.2, fRatio) * 0.9)).toFixed(2));
          rt.rpm = Math.round(1440 * (st.freqHz / 50));
          if (has3Ph) {
            addInjection(c.id, 'L1', ph1, rt.currentAmps);
            addInjection(c.id, 'L2', ph2, rt.currentAmps);
            addInjection(c.id, 'L3', ph3, rt.currentAmps);
          } else if (ph1) {
            addInjection(c.id, 'L1', ph1, rt.currentAmps);
          }
        } else {
          rt.currentAmps = st?.powered ? 0.15 : 0;
          rt.powerFactor = st?.powered ? 0.9 : 0;
          rt.activePowerKw = 0;
          rt.rpm = 0;
          if (st?.powered && ph1) {
            addInjection(c.id, 'L1', ph1, 0.15);
          }
        }
        break;
      }

      case 'servo_drive': {
        const st = servoStateMap.get(c.id);
        const kw = c.props.ratedPowerKw ?? 1.5;
        const specs = computeMotorNominalSpecs('servo_drive', kw);
        const p1 = getTermPots(c.id, 'L1');
        const pN = getTermPots(c.id, 'N');
        const p3 = getTermPots(c.id, 'L3');
        const m1 = measureVoltage(p1, pN);
        const m3 = measureVoltage(p1, p3);
        const ph1 = getPhase(p1);
        const ph3 = getPhase(p3);

        rt.energized = Boolean(st?.powered);
        rt.active = Boolean(st?.enabled);
        rt.direction = st?.enabled ? st.dir : 'none';
        rt.appliedVoltage = m3.volts === 380 ? 380 : m1.volts;
        rt.dcBusVolts = st?.powered ? Math.round((m3.volts === 380 ? 380 : 220) * 1.414) : 0;

        if (st?.enabled) {
          const rpm = st.targetRpm;
          const speedRatio = rpm / 1500;
          const amps = specs.nominalAmps * Math.max(0.25, speedRatio * 0.8);
          rt.rpm = rpm;
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 0.95;
          rt.activePowerKw = Number((kw * Math.min(1.2, speedRatio) * 0.85).toFixed(2));
          rt.torqueNm = Number(((rt.activePowerKw * 9550) / Math.max(50, rpm)).toFixed(2));
          if (ph1) addInjection(c.id, 'L1', ph1, rt.currentAmps);
          if (m3.volts === 380 && ph3) addInjection(c.id, 'L3', ph3, rt.currentAmps);
        } else {
          rt.rpm = 0;
          rt.currentAmps = st?.powered ? 0.12 : 0;
          rt.activePowerKw = 0;
          rt.torqueNm = 0;
        }
        break;
      }

      case 'servo_motor': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const encPots = getTermPots(c.id, 'ENC');
        const kw = c.props.ratedPowerKw ?? 1.5;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('servo_motor', kw);
        const prevRpm = prevRt?.rpm ?? 0;
        const prevPos = prevRt?.positionDeg ?? 0;

        const rU = finalUf.find(termKey(c.id, 'U'));
        let driveTargetRpm = 1500;
        let driveDir: 'cw' | 'ccw' = 'cw';
        for (const sd of components) {
          if (sd.type !== 'servo_drive') continue;
          const st = servoStateMap.get(sd.id);
          if (st?.enabled && finalUf.find(termKey(sd.id, 'U')) === rU) {
            driveTargetRpm = st.targetRpm;
            driveDir = st.dir;
            break;
          }
        }

        const has3Ph = Boolean(pU && pV && pW && pU !== pV && pV !== pW && pU !== pW);
        const hasEnc = encPots.includes('P24');

        if (has3Ph && hasEnc) {
          rt.energized = true;
          rt.active = true;
          rt.appliedVoltage = 220;
          rt.direction = isCyclicForward(pU!, pV!, pW!) ? driveDir : 'ccw';
          const jammed = load > 1.85;
          const target = jammed ? 0 : driveTargetRpm;
          const nextRpm = prevRpm + (target - prevRpm) * (1 - Math.exp(-dt / 0.08));
          rt.rpm = Math.round(nextRpm);
          const sign = rt.direction === 'ccw' ? -1 : 1;
          rt.positionDeg = Number((((prevPos + sign * rt.rpm * 6 * dt) % 360 + 360) % 360).toFixed(1));
          const amps = specs.nominalAmps * Math.max(0.25, (rt.rpm / 1500) * load);
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 0.95;
          rt.activePowerKw = Number(((kw * (rt.rpm / 1500) * load)).toFixed(2));
          rt.torqueNm = Number(((rt.activePowerKw * 9550) / Math.max(50, rt.rpm)).toFixed(2));
          if (jammed) rt.fault = 'حمل زائد على محور السيرفو (Servo Overload)';
          addInjection(c.id, 'U', pU, rt.currentAmps);
          addInjection(c.id, 'V', pV, rt.currentAmps);
          addInjection(c.id, 'W', pW, rt.currentAmps);
        } else if (has3Ph && !hasEnc) {
          rt.energized = true;
          rt.active = false;
          rt.rpm = 0;
          rt.currentAmps = 0;
          rt.fault = 'انقطاع إشارة الإنكودر (ENC) عن درايف السيرفو';
        } else {
          rt.energized = false;
          rt.active = false;
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
          rt.torqueNm = 0;
          const nextRpm = prevRpm * Math.exp(-dt / 0.2);
          rt.rpm = nextRpm < 5 ? 0 : Math.round(nextRpm);
          rt.positionDeg = prevPos;
        }
        break;
      }

      case 'stepper_driver': {
        const st = stepperStateMap.get(c.id);
        const ratedAmps = c.props.ratedAmps ?? 3.5;
        rt.energized = Boolean(st?.powered);
        rt.active = Boolean(st?.pulsing);
        rt.appliedVoltage = st?.volts ?? 0;
        rt.direction = st?.pulsing ? st.dir : 'none';
        rt.outputFreqHz = st?.pulsing ? st.pulseFreqHz : 0;

        if (st?.enabled) {
          rt.currentAmps = Number((st.pulsing ? ratedAmps : ratedAmps * 0.45).toFixed(2));
          rt.powerFactor = 1;
          rt.activePowerKw = Number(((rt.appliedVoltage * rt.currentAmps) / 1000).toFixed(3));
          const hotV = getHotPotential(getTermPots(c.id, 'V+'));
          if (hotV) addInjection(c.id, 'V+', hotV, rt.currentAmps);
        } else {
          rt.currentAmps = st?.powered ? 0.05 : 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'stepper_motor': {
        const pAp = getTermPots(c.id, 'A+');
        const pAm = getTermPots(c.id, 'A-');
        const pBp = getTermPots(c.id, 'B+');
        const pBm = getTermPots(c.id, 'B-');
        const coilAOk = pAp.includes('P24') && pAm.includes('N24');
        const coilBOk = pBp.includes('P24') && pBm.includes('N24');

        const rAp = finalUf.find(termKey(c.id, 'A+'));
        let drv: { powered: boolean; enabled: boolean; pulsing: boolean; dir: 'cw' | 'ccw'; microsteps: number; pulseFreqHz: number; volts: number } | null = null;
        for (const sd of components) {
          if (sd.type !== 'stepper_driver') continue;
          const st = stepperStateMap.get(sd.id);
          if (st?.enabled && finalUf.find(termKey(sd.id, 'A+')) === rAp) {
            drv = st;
            break;
          }
        }

        const stepAngle = Math.max(0.45, c.props.stepAngleDeg ?? 1.8);
        const ratedAmps = c.props.ratedAmps ?? 3.5;
        const prevSteps = prevRt?.stepCount ?? 0;
        const prevPos = prevRt?.positionDeg ?? 0;

        if (coilAOk && coilBOk && drv?.enabled) {
          rt.energized = true;
          rt.appliedVoltage = drv.volts;
          rt.currentAmps = Number((drv.pulsing ? ratedAmps : ratedAmps * 0.45).toFixed(2));
          if (drv.pulsing) {
            rt.active = true;
            rt.direction = drv.dir;
            const stepsPerRev = (360 / stepAngle) * drv.microsteps;
            const rpm = (drv.pulseFreqHz * 60) / stepsPerRev;
            rt.rpm = Math.round(rpm);
            const deltaSteps = Math.round(drv.pulseFreqHz * dt);
            const sign = drv.dir === 'ccw' ? -1 : 1;
            rt.stepCount = prevSteps + sign * deltaSteps;
            const degDelta = (deltaSteps / stepsPerRev) * 360 * sign;
            rt.positionDeg = Number((((prevPos + degDelta) % 360 + 360) % 360).toFixed(1));
          } else {
            // Holding torque active
            rt.active = false;
            rt.direction = 'none';
            rt.rpm = 0;
            rt.stepCount = prevSteps;
            rt.positionDeg = prevPos;
          }
        } else {
          rt.energized = false;
          rt.active = false;
          rt.direction = 'none';
          rt.rpm = 0;
          rt.currentAmps = 0;
          rt.stepCount = prevSteps;
          rt.positionDeg = prevPos;
          if ((coilAOk && !coilBOk) || (!coilAOk && coilBOk)) {
            rt.fault = 'أحد ملفي المحرك الخطوي (A أو B) غير متصل!';
          }
        }
        break;
      }

      case 'inductor_coil': {
        const p1 = getTermPots(c.id, '1');
        const p2 = getTermPots(c.id, '2');
        const mH = Math.max(0.1, c.props.inductanceMh ?? 10);
        const xl = 2 * Math.PI * 50 * (mH / 1000);
        rt.reactanceOhm = Number(xl.toFixed(2));
        rt.energized = hasAnyLive(p1) || hasAnyLive(p2);
        rt.active = rt.energized;
        break;
      }

      case 'pilot_lamp':
      case 'buzzer': {
        const measured = measureVoltage(getTermPots(c.id, 'X1'), getTermPots(c.id, 'X2'));
        const check = checkVoltageRating(measured, c.props.coilVoltage, false);
        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = check.ok;
        if (check.ok) {
          const lampAmps = c.type === 'buzzer' ? 0.05 : 0.03;
          rt.currentAmps = lampAmps;
          rt.powerFactor = 1;
          rt.activePowerKw = Number(((measured.volts * lampAmps) / 1000).toFixed(3));
          const hotTerm = getHotPotential(getTermPots(c.id, 'X1')) ? 'X1' : 'X2';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), lampAmps);
        } else {
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'compressor_1ph': {
        const potsC = getTermPots(c.id, 'C');
        const potsR = getTermPots(c.id, 'R');
        const potsS = getTermPots(c.id, 'S');
        const measured = measureVoltage(potsC, potsR);
        const check = checkVoltageRating(measured, '220V AC', true);
        const kw = c.props.ratedPowerKw ?? 1.5;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('compressor_1ph', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;

        // Check if Start winding S has phase-shifted drive via Run/Start Capacitor or PTC Relay
        const rootS = finalUf.find(termKey(c.id, 'S'));
        const rootR = finalUf.find(termKey(c.id, 'R'));
        let hasCapAssist = false;
        let hasPtcBoost = false;
        let capCosBoost = 0;

        if (potsS.length > 0 && rootS !== rootR) {
          hasCapAssist = true;
        }
        for (const aux of components) {
          if (aux.type === 'run_capacitor' || aux.type === 'start_capacitor') {
            const r1 = finalUf.find(termKey(aux.id, '1'));
            const r2 = finalUf.find(termKey(aux.id, '2'));
            const otherRoot = r1 === rootS ? r2 : r2 === rootS ? r1 : null;
            if (otherRoot) {
              const otherPots = Array.from(finalRootPotentials.get(otherRoot) ?? []);
              if (measureVoltage(potsC, otherPots).volts > 0) {
                hasCapAssist = true;
                if (aux.type === 'run_capacitor') capCosBoost = 0.09;
              }
            }
          } else if (aux.type === 'ptc_relay') {
            const r1 = finalUf.find(termKey(aux.id, '1'));
            const r2 = finalUf.find(termKey(aux.id, '2'));
            const otherRoot = r1 === rootS ? r2 : r2 === rootS ? r1 : null;
            if (otherRoot) {
              const otherPots = Array.from(finalRootPotentials.get(otherRoot) ?? []);
              const ptcRt = nextCompRuntime[aux.id];
              const ptcPrev = prevCompRuntime[aux.id];
              const ptcPowered = measureVoltage(potsC, otherPots).volts > 0 && check.ok;
              if (ptcPowered) {
                const se = (ptcPrev?.energized ? ptcPrev.startElapsed ?? 0 : 0) + dt;
                ptcRt.startElapsed = se;
                ptcRt.energized = true;
                if (se < 0.9) {
                  ptcRt.active = true;
                  hasPtcBoost = true;
                } else {
                  ptcRt.active = false;
                }
              } else {
                ptcRt.energized = false;
                ptcRt.active = false;
                ptcRt.startElapsed = 0;
              }
            }
          }
        }

        const canStart = hasCapAssist || hasPtcBoost || prevRpm > 650;
        if (check.ok && canStart) {
          rt.energized = true;
          rt.active = true;
          rt.direction = 'cw';
          const jammed = load > 1.85;
          const targetRpm = jammed ? 0 : 3000 * (1 - 0.035 * load);
          const tauAcc = 0.28 + 0.04 * kw;
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / tauAcc));
          rt.rpm = nextRpm < 5 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.95, 0.52 + capCosBoost + (specs.ratedCosPhi - 0.52) * Math.min(1.15, Math.max(0.3, load))).toFixed(2)
          );
          const slip = Math.max(0.03, (3000 - rt.rpm) / 3000);
          const iSteady = specs.nominalAmps * Math.max(0.42, load * (specs.ratedCosPhi / cosPhi));
          const iInstant = iSteady + (specs.nominalAmps * 4.8 - iSteady) * Math.pow(slip, 1.35);

          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(((220 * rt.currentAmps * cosPhi) / 1000).toFixed(2));
          if (jammed) {
            rt.fault = 'إعاقة ميكانيكية للضاغط (LRA)';
          } else {
            rt.temperature = Math.max(-16, rt.temperature - (1.8 / Math.max(0.6, load)) * dt);
          }

          const hotC = getHotPotential(potsC);
          const hotR = getHotPotential(potsR);
          if (hotC) addInjection(c.id, 'C', hotC, rt.currentAmps);
          else if (hotR) addInjection(c.id, 'R', hotR, rt.currentAmps);
        } else if (check.ok && !canStart) {
          // Locked-rotor stall because start winding (S) has no capacitor/PTC starter
          rt.energized = true;
          rt.active = false;
          rt.direction = 'none';
          rt.rpm = 0;
          rt.currentAmps = Number((specs.nominalAmps * 4.5).toFixed(1));
          rt.powerFactor = 0.48;
          rt.activePowerKw = Number(((220 * rt.currentAmps * 0.48) / 1000).toFixed(2));
          rt.fault = 'فشل إقلاع الضاغط — مكثف أو ريلاي التقويم (S) غير موصل';
          const hotC = getHotPotential(potsC);
          const hotR = getHotPotential(potsR);
          if (hotC) addInjection(c.id, 'C', hotC, rt.currentAmps);
          else if (hotR) addInjection(c.id, 'R', hotR, rt.currentAmps);
        } else {
          rt.energized = false;
          rt.active = false;
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = prevRpm * Math.exp(-dt / 0.5) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.5));
          rt.temperature = Math.min(24, rt.temperature + (24 - rt.temperature) * 0.08 * dt);
        }
        break;
      }

      case 'compressor_3ph': {
        const pU = getPhase(getTermPots(c.id, 'U1'));
        const pV = getPhase(getTermPots(c.id, 'V1'));
        const pW = getPhase(getTermPots(c.id, 'W1'));
        const kw = c.props.ratedPowerKw ?? 5.5;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('compressor_3ph', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        if (pU && pV && pW && pU !== pV && pV !== pW && pU !== pW) {
          const forward = isCyclicForward(pU, pV, pW);
          rt.energized = true;
          rt.active = forward;
          rt.appliedVoltage = 380;
          rt.direction = forward ? 'cw' : 'ccw';
          const jammed = load > 1.85;
          const targetRpm = jammed ? 0 : 3000 * (1 - 0.035 * load);
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / (0.3 + 0.04 * kw)));
          rt.rpm = nextRpm < 5 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.9, 0.5 + (specs.ratedCosPhi - 0.5) * Math.min(1.2, Math.max(0.3, load))).toFixed(2)
          );
          const slip = Math.max(0.03, (3000 - rt.rpm) / 3000);
          const iSteady = specs.nominalAmps * Math.max(0.4, load * (specs.ratedCosPhi / cosPhi));
          const iInstant = forward
            ? iSteady + (specs.nominalAmps * 5.4 - iSteady) * Math.pow(slip, 1.35)
            : specs.nominalAmps * 0.72;
          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(((Math.sqrt(3) * 380 * rt.currentAmps * cosPhi) / 1000).toFixed(2));
          if (!forward) {
            rt.fault = 'عكس أطوار الضاغط (Scroll Reverse) — اعكس فازين';
          } else if (jammed) {
            rt.fault = 'إعاقة ميكانيكية للضاغط السكرول';
          } else {
            rt.temperature = Math.max(-18, rt.temperature - 2.2 * dt);
          }

          addInjection(c.id, 'U1', pU, rt.currentAmps);
          addInjection(c.id, 'V1', pV, rt.currentAmps);
          addInjection(c.id, 'W1', pW, rt.currentAmps);
        } else if (pU || pV || pW) {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 220;
          rt.direction = 'none';
          rt.fault = 'فقدان طور في الضاغط (Phase Loss)';
          rt.rpm = prevRpm * Math.exp(-dt / 0.6) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.6));
          rt.currentAmps = Number((specs.nominalAmps * 1.75).toFixed(1));
          if (pU) addInjection(c.id, 'U1', pU, rt.currentAmps);
          if (pV) addInjection(c.id, 'V1', pV, rt.currentAmps);
          if (pW) addInjection(c.id, 'W1', pW, rt.currentAmps);
        } else {
          rt.energized = false;
          rt.active = false;
          rt.appliedVoltage = 0;
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = prevRpm * Math.exp(-dt / 0.6) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.6));
          rt.temperature = Math.min(25, rt.temperature + (25 - rt.temperature) * 0.08 * dt);
        }
        break;
      }

      case 'compressor_inverter': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const sigConnected = wires.some(
          (w) =>
            (w.fromComponentId === c.id && w.fromTerminalId === 'SIG') ||
            (w.toComponentId === c.id && w.toTerminalId === 'SIG')
        );
        const sigOk = !sigConnected || hasAnyLive(getTermPots(c.id, 'SIG'));
        const kw = c.props.ratedPowerKw ?? 2.0;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('compressor_inverter', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        const activeRun = check.ok && sigOk;
        rt.energized = check.ok;
        rt.active = activeRun;

        if (activeRun) {
          rt.direction = 'cw';
          const targetRpm = Math.min(4500, Math.max(1200, Math.round(2800 * load)));
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / 0.85));
          rt.rpm = Math.round(nextRpm);
          const speedRatio = rt.rpm / 3600;
          const amps = specs.nominalAmps * Math.max(0.25, speedRatio * load);
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 0.96;
          rt.activePowerKw = Number(((220 * rt.currentAmps * 0.96) / 1000).toFixed(2));
          rt.temperature = Math.max(-18, rt.temperature - 2.0 * speedRatio * dt);
          const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else {
          rt.direction = 'none';
          rt.currentAmps = check.ok ? 0.05 : 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = prevRpm * Math.exp(-dt / 0.7) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.7));
          rt.temperature = Math.min(25, rt.temperature + (25 - rt.temperature) * 0.08 * dt);
        }
        break;
      }

      case 'condenser_fan':
      case 'evaporator_fan': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const kw = c.props.ratedPowerKw ?? (c.type === 'condenser_fan' ? 0.25 : 0.15);
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs(c.type, kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = check.ok;

        if (check.ok) {
          rt.direction = 'cw';
          const targetRpm = specs.ratedRpm * (1 - 0.04 * load);
          const nextRpm = prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / 0.35));
          rt.rpm = nextRpm < 5 ? 0 : Math.round(nextRpm);
          const amps = specs.nominalAmps * Math.max(0.45, load);
          rt.currentAmps = Number(amps.toFixed(2));
          rt.powerFactor = 0.85;
          rt.activePowerKw = Number(((220 * rt.currentAmps * 0.85) / 1000).toFixed(3));
          const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else {
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = prevRpm * Math.exp(-dt / 0.9) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.9));
        }
        break;
      }

      case 'run_capacitor':
      case 'start_capacitor': {
        const pots1 = getTermPots(c.id, '1');
        const pots2 = getTermPots(c.id, '2');
        const ufVal = c.props.capacitanceUf ?? (c.type === 'run_capacitor' ? 35 : 120);
        const vMeas = measureVoltage(pots1, pots2);
        const anyHot = hasAnyLive(pots1) || hasAnyLive(pots2);
        rt.energized = anyHot;
        rt.active = anyHot;
        rt.appliedVoltage = vMeas.volts || (anyHot ? 220 : 0);
        // Capacitive reactive current estimate when voltage across capacitor is present
        const capAmps = vMeas.volts > 0 ? vMeas.volts * 2 * Math.PI * 50 * (ufVal * 1e-6) : 0;
        rt.currentAmps = Number(capAmps.toFixed(2));
        break;
      }

      case 'ptc_relay': {
        const pots1 = getTermPots(c.id, '1');
        const pots2 = getTermPots(c.id, '2');
        if (!hasAnyLive(pots1) && !hasAnyLive(pots2)) {
          rt.energized = false;
          rt.active = false;
          rt.startElapsed = 0;
        }
        break;
      }

      case 'defrost_heater': {
        const measured = measureVoltage(getTermPots(c.id, '1'), getTermPots(c.id, '2'));
        const kw = c.props.ratedPowerKw ?? 0.4;
        rt.appliedVoltage = measured.volts;
        const powered = measured.volts > 0 && measured.kind === 'AC';
        rt.energized = powered;
        rt.active = powered;
        if (powered) {
          const amps = (kw * 1000) / measured.volts;
          rt.currentAmps = Number(amps.toFixed(2));
          rt.powerFactor = 1.0;
          rt.activePowerKw = Number(kw.toFixed(2));
          rt.temperature = Math.min(45, rt.temperature + 4.2 * dt);
          const hotTerm = getHotPotential(getTermPots(c.id, '1')) ? '1' : '2';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else {
          // Cools back toward evaporator frost temp when compressor runs, otherwise ambient
          const compCooling = components.some(
            (x) =>
              (x.type === 'compressor_1ph' || x.type === 'compressor_3ph') &&
              nextCompRuntime[x.id]?.active
          );
          const targetT = compCooling ? -10 : 12;
          rt.temperature = rt.temperature + (targetT - rt.temperature) * 0.14 * dt;
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'bimetal_thermostat': {
        rt.temperature = Math.round(evapTemp);
        rt.active = Boolean(bimetalClosed[c.id]);
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        break;
      }

      case 'hp_lp_switch': {
        const tripped = Boolean(interactive.switches[c.id]);
        rt.active = !tripped;
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        if (tripped) rt.fault = 'فصل حماية ضغط الفريون (HP/LP)';
        break;
      }

      case 'solenoid_valve':
      case 'four_way_valve': {
        const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
        const check = checkVoltageRating(measured, c.props.coilVoltage, true);
        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = check.ok;
        if (check.ok) {
          const amps = measured.kind === 'DC' ? 0.35 : 0.08;
          rt.currentAmps = amps;
          rt.powerFactor = measured.kind === 'DC' ? 1 : 0.45;
          rt.activePowerKw = Number(((measured.volts * amps * rt.powerFactor) / 1000).toFixed(3));
          const hotTerm = getHotPotential(getTermPots(c.id, 'A1')) ? 'A1' : 'A2';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), amps);
        } else {
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'ac_split_unit': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const cmdWired = wires.some(
          (w) =>
            (w.fromComponentId === c.id && w.fromTerminalId === 'C') ||
            (w.toComponentId === c.id && w.toTerminalId === 'C')
        );
        const cmdOn = !cmdWired || hasAnyLive(getTermPots(c.id, 'C'));
        const kw = c.props.ratedPowerKw ?? 2.2;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('ac_split_unit', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        const runningAc = check.ok && cmdOn;
        rt.energized = check.ok;
        rt.active = runningAc;

        if (runningAc) {
          rt.direction = 'cw';
          const nextRpm = prevRpm + (1420 - prevRpm) * (1 - Math.exp(-dt / 0.45));
          rt.rpm = Math.round(nextRpm);
          const amps = specs.nominalAmps * Math.max(0.4, load);
          rt.currentAmps = Number(amps.toFixed(1));
          rt.powerFactor = 0.88;
          rt.activePowerKw = Number(((220 * rt.currentAmps * 0.88) / 1000).toFixed(2));
          rt.temperature = Math.max(16, rt.temperature - 1.15 * dt);
          const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else {
          rt.direction = 'none';
          rt.currentAmps = check.ok ? 0.12 : 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = prevRpm * Math.exp(-dt / 0.6) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.6));
          rt.temperature = Math.min(30, rt.temperature + (30 - rt.temperature) * 0.06 * dt);
        }
        break;
      }

      case 'fridge_unit': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const defrostSig = hasAnyLive(getTermPots(c.id, 'DF'));
        const kw = c.props.ratedPowerKw ?? 0.35;
        const load = c.props.loadFactor ?? 1;
        const specs = computeMotorNominalSpecs('fridge_unit', kw);
        const prevRpm = prevRt?.rpm ?? 0;

        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = check.ok && !defrostSig;
        rt.defrostMode = defrostSig ? 'defrost' : 'cool';

        if (check.ok && !defrostSig) {
          rt.direction = 'cw';
          const nextRpm = prevRpm + (2850 - prevRpm) * (1 - Math.exp(-dt / 0.35));
          rt.rpm = Math.round(nextRpm);
          const amps = specs.nominalAmps * Math.max(0.45, load);
          rt.currentAmps = Number(amps.toFixed(2));
          rt.powerFactor = 0.85;
          rt.activePowerKw = Number(((220 * rt.currentAmps * 0.85) / 1000).toFixed(3));
          rt.temperature = Math.max(-4, rt.temperature - 0.9 * dt);
          const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
        } else if (defrostSig) {
          rt.direction = 'none';
          rt.rpm = 0;
          rt.currentAmps = 1.6;
          rt.powerFactor = 1.0;
          rt.activePowerKw = 0.35;
          rt.temperature = Math.min(10, rt.temperature + 1.5 * dt);
          addInjection(c.id, 'DF', getHotPotential(getTermPots(c.id, 'DF')), 1.6);
        } else {
          rt.direction = 'none';
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
          rt.rpm = 0;
          rt.temperature = Math.min(16, rt.temperature + (16 - rt.temperature) * 0.06 * dt);
        }
        break;
      }

      case 'proximity_sensor': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        rt.appliedVoltage = measured.volts;
        const powered = measured.volts > 0;
        rt.energized = powered;
        rt.active = powered && Boolean(effectiveSwitchState[c.id]);
        if (powered) {
          const sAmps = 0.02;
          addInjection(c.id, 'L', getHotPotential(getTermPots(c.id, 'L')), sAmps);
        }
        break;
      }

      case 'thermostat': {
        rt.temperature = Math.round(maxHeaterTemp);
        rt.active = Boolean(thermostatClosed[c.id]);
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        break;
      }

      case 'voltmeter': {
        const measured = measureVoltage(getTermPots(c.id, 'V1'), getTermPots(c.id, 'V2'));
        rt.voltageReadout = measured.volts;
        rt.appliedVoltage = measured.volts;
        rt.energized = measured.volts > 0;
        break;
      }

      case 'mcb_3p':
      case 'mcb_1p': {
        const isClosed = interactive.switches[c.id] !== false && !trippedAuto[c.id];
        rt.active = isClosed;
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        break;
      }

      case 'fuse': {
        const intact = !interactive.trippedManual[c.id] && !trippedAuto[c.id];
        rt.active = intact;
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        break;
      }

      case 'pushbutton_no': {
        rt.active = Boolean(interactive.pressedButtons[c.id]);
        rt.energized = hasAnyLive(getTermPots(c.id, '3'));
        break;
      }
      case 'pushbutton_nc':
      case 'estop_nc': {
        rt.active = !interactive.pressedButtons[c.id];
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        break;
      }
      case 'limit_switch_no': {
        rt.active = Boolean(effectiveSwitchState[c.id]);
        break;
      }
      case 'float_switch': {
        rt.active = Boolean(interactive.switches[c.id]);
        break;
      }
      case 'limit_switch_nc': {
        rt.active = !effectiveSwitchState[c.id];
        break;
      }
      case 'selector_switch': {
        const pos = interactive.selectorPositions[c.id] ?? 0;
        rt.active = pos !== 0;
        rt.energized = hasAnyLive(getTermPots(c.id, 'COM'));
        break;
      }

      // === PNEUMATIC & HYDRAULIC ELECTRICAL COILS / DRIVES ===
      case 'air_compressor': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const check = checkVoltageRating(measured, '220V AC', true);
        const kw = c.props.ratedPowerKw ?? 2.2;
        const specs = computeMotorNominalSpecs('motor_1ph', kw);
        const running = check.ok || Boolean(c.props.standaloneSource);
        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = running;
        rt.fluidMedium = 'air';
        const prevRpm = prevRt?.rpm ?? 0;
        if (running) {
          rt.direction = 'cw';
          const nextRpm = prevRpm + (2850 - prevRpm) * (1 - Math.exp(-dt / 0.35));
          rt.rpm = Math.round(nextRpm);
          if (check.ok) {
            rt.currentAmps = Number(specs.nominalAmps.toFixed(1));
            rt.powerFactor = 0.85;
            rt.activePowerKw = Number(((220 * rt.currentAmps * 0.85) / 1000).toFixed(2));
            const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
            addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
          } else {
            rt.currentAmps = 0;
            rt.activePowerKw = 0;
          }
        } else {
          rt.direction = 'none';
          rt.rpm = prevRpm * Math.exp(-dt / 0.6) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.6));
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'hydraulic_pump': {
        const measured = measureVoltage(getTermPots(c.id, 'L'), getTermPots(c.id, 'N'));
        const isDc48 = measured.kind === 'DC' && measured.volts === 48;
        const check = checkVoltageRating(measured, isDc48 ? '48V DC' : (c.props.coilVoltage ?? '220V AC'), true);
        const kw = c.props.ratedPowerKw ?? 5.5;
        const specs = computeMotorNominalSpecs('motor_1ph', kw);
        const running = check.ok || Boolean(c.props.standaloneSource);
        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        rt.active = running;
        rt.fluidMedium = 'oil';
        const prevRpm = prevRt?.rpm ?? 0;
        if (running) {
          rt.direction = 'cw';
          const nextRpm = prevRpm + (1450 - prevRpm) * (1 - Math.exp(-dt / 0.3));
          rt.rpm = Math.round(nextRpm);
          if (check.ok) {
            if (isDc48) {
              const dcAmps = (kw * 1000) / (48 * 0.88);
              rt.currentAmps = Number(dcAmps.toFixed(1));
              rt.powerFactor = 1.0;
              rt.activePowerKw = Number(((48 * rt.currentAmps) / 1000).toFixed(2));
            } else {
              rt.currentAmps = Number(specs.nominalAmps.toFixed(1));
              rt.powerFactor = 0.86;
              rt.activePowerKw = Number(((220 * rt.currentAmps * 0.86) / 1000).toFixed(2));
            }
            const hotTerm = getHotPotential(getTermPots(c.id, 'L')) ? 'L' : 'N';
            addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), rt.currentAmps);
          } else {
            rt.currentAmps = 0;
            rt.activePowerKw = 0;
          }
        } else {
          rt.direction = 'none';
          rt.rpm = prevRpm * Math.exp(-dt / 0.5) < 5 ? 0 : Math.round(prevRpm * Math.exp(-dt / 0.5));
          rt.currentAmps = 0;
          rt.powerFactor = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'diesel_pump': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const acRunning = Boolean(pU && pV && pW && pU !== pV && pV !== pW && pU !== pW);
        const dcCheck = measureVoltage(getTermPots(c.id, 'U'), getTermPots(c.id, 'W'));
        const dcRunning = dcCheck.kind === 'DC' && dcCheck.volts >= 12;
        const running = acRunning || dcRunning;
        rt.energized = running;
        rt.active = running;
        rt.appliedVoltage = acRunning ? 380 : dcRunning ? dcCheck.volts : 0;
        rt.rpm = running ? 1450 : 0;
        rt.currentAmps = acRunning ? 4.2 : dcRunning ? 18.5 : 0;
        rt.fluidMedium = 'oil';
        break;
      }

      case 'valve_3_2_sol':
      case 'valve_5_2_sol': {
        const measured = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
        const check = checkVoltageRating(measured, c.props.coilVoltage ?? '24V DC', true);
        const manualOn = Boolean(interactive.switches[c.id]);
        rt.appliedVoltage = measured.volts;
        if (check.fault) rt.fault = check.fault;
        rt.energized = check.ok;
        const shifted = check.ok || manualOn;
        rt.active = shifted;
        rt.valveSpoolPos = shifted ? 'a' : 'b';
        if (check.ok) {
          const amps = measured.kind === 'DC' ? 0.32 : 0.09;
          rt.currentAmps = amps;
          rt.powerFactor = measured.kind === 'DC' ? 1 : 0.45;
          rt.activePowerKw = Number(((measured.volts * amps * rt.powerFactor) / 1000).toFixed(3));
          const hotTerm = getHotPotential(getTermPots(c.id, 'A1')) ? 'A1' : 'A2';
          addInjection(c.id, hotTerm, getHotPotential(getTermPots(c.id, hotTerm)), amps);
        } else {
          rt.currentAmps = 0;
          rt.activePowerKw = 0;
        }
        break;
      }

      case 'valve_5_2_dbl': {
        const m1 = measureVoltage(getTermPots(c.id, 'Y1A'), getTermPots(c.id, 'Y1B'));
        const m2 = measureVoltage(getTermPots(c.id, 'Y2A'), getTermPots(c.id, 'Y2B'));
        const c1 = checkVoltageRating(m1, c.props.coilVoltage ?? '24V DC', true);
        const c2 = checkVoltageRating(m2, c.props.coilVoltage ?? '24V DC', true);
        rt.appliedVoltage = Math.max(m1.volts, m2.volts);
        if (c1.fault) rt.fault = c1.fault;
        else if (c2.fault) rt.fault = c2.fault;
        rt.energized = c1.ok || c2.ok;

        const prevManual = Boolean(prevRt?.hysteresisLatched);
        const curManual = Boolean(interactive.switches[c.id]);
        let spool: 'a' | 'b' = prevRt?.valveSpoolPos === 'a' ? 'a' : 'b';
        if (curManual !== prevManual) {
          spool = spool === 'a' ? 'b' : 'a';
        }
        rt.hysteresisLatched = curManual;

        if (c1.ok && !c2.ok) spool = 'a';
        else if (c2.ok && !c1.ok) spool = 'b';
        else if (c1.ok && c2.ok) rt.fault = 'إشارة متعارضة على Y1 و Y2 معاً';

        rt.valveSpoolPos = spool;
        rt.active = spool === 'a';

        let totalAmps = 0;
        if (c1.ok) {
          const a = m1.kind === 'DC' ? 0.32 : 0.09;
          totalAmps += a;
          const ht = getHotPotential(getTermPots(c.id, 'Y1A')) ? 'Y1A' : 'Y1B';
          addInjection(c.id, ht, getHotPotential(getTermPots(c.id, ht)), a);
        }
        if (c2.ok) {
          const a = m2.kind === 'DC' ? 0.32 : 0.09;
          totalAmps += a;
          const ht = getHotPotential(getTermPots(c.id, 'Y2A')) ? 'Y2A' : 'Y2B';
          addInjection(c.id, ht, getHotPotential(getTermPots(c.id, ht)), a);
        }
        rt.currentAmps = Number(totalAmps.toFixed(2));
        rt.activePowerKw = Number(((rt.appliedVoltage * totalAmps) / 1000).toFixed(3));
        break;
      }

      case 'valve_4_3_hyd': {
        const m1 = measureVoltage(getTermPots(c.id, 'Y1A'), getTermPots(c.id, 'Y1B'));
        const m2 = measureVoltage(getTermPots(c.id, 'Y2A'), getTermPots(c.id, 'Y2B'));
        const c1 = checkVoltageRating(m1, c.props.coilVoltage ?? '24V DC', true);
        const c2 = checkVoltageRating(m2, c.props.coilVoltage ?? '24V DC', true);
        rt.appliedVoltage = Math.max(m1.volts, m2.volts);
        if (c1.fault) rt.fault = c1.fault;
        else if (c2.fault) rt.fault = c2.fault;
        rt.energized = c1.ok || c2.ok;

        const manualPos = interactive.selectorPositions[c.id] ?? 0;
        let spool: 'center' | 'a' | 'b' = 'center';
        if (c1.ok && !c2.ok) spool = 'a';
        else if (c2.ok && !c1.ok) spool = 'b';
        else if (c1.ok && c2.ok) {
          spool = 'center';
          rt.fault = 'إشارة متعارضة على Y1 و Y2 (ثبات بالمركز)';
        } else if (manualPos === 1) spool = 'a';
        else if (manualPos === 2) spool = 'b';

        rt.valveSpoolPos = spool;
        rt.active = spool !== 'center';

        let totalAmps = 0;
        if (c1.ok) {
          const a = m1.kind === 'DC' ? 0.45 : 0.12;
          totalAmps += a;
          const ht = getHotPotential(getTermPots(c.id, 'Y1A')) ? 'Y1A' : 'Y1B';
          addInjection(c.id, ht, getHotPotential(getTermPots(c.id, ht)), a);
        }
        if (c2.ok) {
          const a = m2.kind === 'DC' ? 0.45 : 0.12;
          totalAmps += a;
          const ht = getHotPotential(getTermPots(c.id, 'Y2A')) ? 'Y2A' : 'Y2B';
          addInjection(c.id, ht, getHotPotential(getTermPots(c.id, ht)), a);
        }
        rt.currentAmps = Number(totalAmps.toFixed(2));
        rt.activePowerKw = Number(((rt.appliedVoltage * totalAmps) / 1000).toFixed(3));
        break;
      }

      case 'valve_manual': {
        const shifted = Boolean(interactive.switches[c.id]);
        rt.valveSpoolPos = shifted ? 'a' : 'b';
        rt.active = shifted;
        break;
      }
    }
  }

  // Propagate true branch currents upstream via shortest-hop DAG to supply terminals
  const adj = new Map<string, string[]>();
  for (const [a, b] of finalConductiveEdges) {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a)!.push(b);
    adj.get(b)!.push(a);
  }

  const distFromSupply = new Map<string, number>();
  const bfsQueue: string[] = [];
  for (const c of components) {
    if (c.type === 'supply_3ph') {
      for (const t of ['L1', 'L2', 'L3']) {
        const k = termKey(c.id, t);
        distFromSupply.set(k, 0);
        bfsQueue.push(k);
      }
    } else if (c.type === 'supply_1ph') {
      const k = termKey(c.id, 'L');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
    } else if (c.type === 'supply_dc48') {
      const k = termKey(c.id, 'P48');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
    } else if (c.type === 'supply_dc24') {
      const k = termKey(c.id, 'P24');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
    } else if (c.type === 'supply_dc12') {
      const k = termKey(c.id, 'P12');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
    } else if (c.type === 'vfd_inverter' || c.type === 'servo_drive') {
      for (const t of ['U', 'V', 'W']) {
        const k = termKey(c.id, t);
        distFromSupply.set(k, 0);
        bfsQueue.push(k);
      }
    } else if (c.type === 'stepper_driver') {
      for (const t of ['A+', 'B+']) {
        const k = termKey(c.id, t);
        distFromSupply.set(k, 0);
        bfsQueue.push(k);
      }
    }
  }

  let qHead = 0;
  while (qHead < bfsQueue.length) {
    const curr = bfsQueue[qHead++];
    const d = distFromSupply.get(curr)!;
    for (const nb of adj.get(curr) ?? []) {
      if (!distFromSupply.has(nb)) {
        distFromSupply.set(nb, d + 1);
        bfsQueue.push(nb);
      }
    }
  }

  const nodePhasors = new Map<string, Phasor>();
  for (const inj of loadInjections) {
    if (!distFromSupply.has(inj.terminal)) continue;
    const prevP = nodePhasors.get(inj.terminal) ?? { re: 0, im: 0 };
    nodePhasors.set(inj.terminal, { re: prevP.re + inj.phasor.re, im: prevP.im + inj.phasor.im });
  }

  // Sweep nodes in descending distance order to conserve branch current upstream
  const activeNodes = Array.from(distFromSupply.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);

  const parentCountMap = new Map<string, number>();
  for (const node of activeNodes) {
    const p = nodePhasors.get(node);
    const d = distFromSupply.get(node)!;
    if (d === 0) continue;
    const parents = (adj.get(node) ?? []).filter((nb) => (distFromSupply.get(nb) ?? Infinity) < d);
    parentCountMap.set(node, Math.max(1, parents.length));
    if (!p || (Math.abs(p.re) < 1e-6 && Math.abs(p.im) < 1e-6)) continue;
    if (parents.length === 0) continue;
    const shareRe = p.re / parents.length;
    const shareIm = p.im / parents.length;
    for (const par of parents) {
      const cur = nodePhasors.get(par) ?? { re: 0, im: 0 };
      nodePhasors.set(par, { re: cur.re + shareRe, im: cur.im + shareIm });
    }
  }

  // Neutral / DC-return branch propagation so N / N24 / N12 / N48 wires report realistic current & heat
  const distFromReturn = new Map<string, number>();
  const retQueue: string[] = [];
  for (const c of components) {
    const retTerm =
      c.type === 'supply_3ph' || c.type === 'supply_1ph'
        ? 'N'
        : c.type === 'supply_dc48'
        ? 'N48'
        : c.type === 'supply_dc24'
        ? 'N24'
        : c.type === 'supply_dc12'
        ? 'N12'
        : null;
    if (retTerm) {
      const k = termKey(c.id, retTerm);
      distFromReturn.set(k, 0);
      retQueue.push(k);
    }
  }
  let rHead = 0;
  while (rHead < retQueue.length) {
    const curr = retQueue[rHead++];
    const d = distFromReturn.get(curr)!;
    for (const nb of adj.get(curr) ?? []) {
      if (!distFromReturn.has(nb)) {
        distFromReturn.set(nb, d + 1);
        retQueue.push(nb);
      }
    }
  }

  const returnPhasors = new Map<string, Phasor>();
  const returnParentCount = new Map<string, number>();
  const RETURN_TERM_CANDIDATES = ['A2', 'X2', 'N', 'B-', 'V-', '0V', 'M', 'A-', 'Y1B', 'Y2B', '2'];
  const HOT_TERM_CANDIDATES = ['A1', 'X1', 'L', 'L1', 'B+', 'V+', '24V', 'C', 'R', 'Y1A', 'Y2A', '1'];

  for (const c of components) {
    if (
      c.type === 'motor_3ph' ||
      c.type === 'motor_3ph_sd' ||
      c.type === 'compressor_3ph' ||
      c.type === 'heater_3ph' ||
      c.type === 'vfd_inverter' ||
      c.type === 'servo_drive' ||
      c.type === 'servo_motor' ||
      c.type === 'mcb_3p' ||
      c.type === 'mcb_1p' ||
      c.type === 'fuse' ||
      c.type === 'overload_power' ||
      c.type === 'ammeter'
    ) {
      continue;
    }
    const rt = nextCompRuntime[c.id];
    if (!rt || rt.currentAmps <= 0.01) continue;
    let retKeyFound: string | null = null;
    for (const tid of RETURN_TERM_CANDIDATES) {
      const tk = termKey(c.id, tid);
      if (distFromReturn.has(tk)) {
        retKeyFound = tk;
        break;
      }
    }
    if (!retKeyFound) continue;
    let hotPot: Potential | null = null;
    for (const hid of HOT_TERM_CANDIDATES) {
      const hp = getHotPotential(getTermPots(c.id, hid));
      if (hp) {
        hotPot = hp;
        break;
      }
    }
    const u = (hotPot && PHASE_UNIT_PHASOR[hotPot]) || { re: 1, im: 0 };
    const prevP = returnPhasors.get(retKeyFound) ?? { re: 0, im: 0 };
    returnPhasors.set(retKeyFound, {
      re: prevP.re + u.re * rt.currentAmps,
      im: prevP.im + u.im * rt.currentAmps,
    });
  }

  const activeReturnNodes = Array.from(distFromReturn.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);

  for (const node of activeReturnNodes) {
    const p = returnPhasors.get(node);
    const d = distFromReturn.get(node)!;
    if (d === 0) continue;
    const parents = (adj.get(node) ?? []).filter((nb) => (distFromReturn.get(nb) ?? Infinity) < d);
    returnParentCount.set(node, Math.max(1, parents.length));
    if (!p || (Math.abs(p.re) < 1e-6 && Math.abs(p.im) < 1e-6)) continue;
    if (parents.length === 0) continue;
    const shareRe = p.re / parents.length;
    const shareIm = p.im / parents.length;
    for (const par of parents) {
      const cur = returnPhasors.get(par) ?? { re: 0, im: 0 };
      returnPhasors.set(par, { re: cur.re + shareRe, im: cur.im + shareIm });
    }
  }

  // Star-Delta star-shorting net current map so Y contactor wires reflect active star current
  const starBridgeCurrentByRoot = new Map<string, number>();
  for (const c of components) {
    if (c.type !== 'motor_3ph_sd') continue;
    const rt = nextCompRuntime[c.id];
    if (rt?.active && rt.windingMode === 'star' && rt.currentAmps > 0) {
      const rootStar = finalUf.find(termKey(c.id, 'U2'));
      starBridgeCurrentByRoot.set(
        rootStar,
        Math.max(starBridgeCurrentByRoot.get(rootStar) ?? 0, rt.currentAmps)
      );
    }
  }

  const getTermAmps = (compId: string, termId: string): number => {
    const p = nodePhasors.get(termKey(compId, termId));
    return p ? Math.hypot(p.re, p.im) : 0;
  };

  // Evaluate ammeters, thermal overload I^2t, and MCB/Fuse overcurrent tripping
  for (const c of components) {
    const rt = nextCompRuntime[c.id];

    if (c.type === 'ammeter') {
      const a1 = getTermAmps(c.id, '1');
      const a2 = getTermAmps(c.id, '2');
      const amps = Math.max(a1, a2);
      rt.energized = hasAnyLive(getTermPots(c.id, '1'));
      rt.currentAmps = Number(amps.toFixed(1));
    } else if (c.type === 'inductor_coil') {
      const a1 = getTermAmps(c.id, '1');
      const a2 = getTermAmps(c.id, '2');
      rt.currentAmps = Number(Math.max(a1, a2).toFixed(1));
    } else if (c.type === 'overload_power') {
      const maxPoleAmps = Math.max(
        getTermAmps(c.id, '2'),
        getTermAmps(c.id, '4'),
        getTermAmps(c.id, '6')
      );
      rt.currentAmps = Number(maxPoleAmps.toFixed(1));
      rt.energized = hasAnyLive(getTermPots(c.id, '2'));
      const tripCurrent = Math.max(1, c.props.tripCurrent ?? 10);
      const manualTrip = Boolean(interactive.trippedManual[c.id]);
      const prevAutoTrip = prevCompRuntime[c.id]?.fault === 'overload_tripped';
      let thermal = rt.thermalLoadPct ?? 0;

      if (manualTrip || prevAutoTrip) {
        rt.fault = 'overload_tripped';
        rt.active = true;
        rt.thermalLoadPct = Math.max(100, Math.round(thermal));
      } else {
        if (maxPoleAmps > tripCurrent * 1.05) {
          const ratio = maxPoleAmps / tripCurrent;
          const excess = ratio - 1.0;
          // Realistic IEC 60947-4-1 Class 10 thermal characteristic:
          // Rides through normal motor starting inrushes (~5-6x for 1-2s) without false tripping on restart cycles,
          // while reliably tripping under locked rotor (~4-5s) or sustained thermal overload (15-30s).
          const heatRate = Math.min(22, excess * (1.8 + 3.2 * Math.min(3.5, excess)));
          thermal = Math.min(105, thermal + heatRate * dt);
        } else {
          // Natural cooling of bimetal strip: accelerated when motor is stopped (0A), steady when operating within rated current
          const coolRate = maxPoleAmps < 0.5 ? 16 : 8;
          thermal = Math.max(0, thermal - coolRate * dt);
        }
        rt.thermalLoadPct = Math.round(thermal);
        if (thermal >= 100) {
          rt.fault = 'overload_tripped';
          rt.active = true;
        } else {
          rt.active = false;
        }
      }
    } else if (c.type === 'mcb_3p' || c.type === 'mcb_1p' || c.type === 'fuse') {
      const poles = c.type === 'mcb_3p' ? ['2', '4', '6'] : ['2'];
      const maxPoleAmps = Math.max(...poles.map((p) => getTermAmps(c.id, p)));
      rt.currentAmps = Number(maxPoleAmps.toFixed(1));
      const ratedIn = Math.max(1, c.props.tripCurrent ?? (c.type === 'mcb_3p' ? 25 : c.type === 'mcb_1p' ? 10 : 6));
      let thermal = rt.thermalLoadPct ?? 0;

      if (!trippedAuto[c.id] && !interactive.trippedManual[c.id]) {
        // Magnetic instantaneous trip (> 8 * In)
        if (maxPoleAmps > ratedIn * 8) {
          trippedAuto[c.id] = true;
          rt.fault = 'فصل مغناطيسي — تيار عالٍ جداً';
          rt.active = false;
          rt.thermalLoadPct = 100;
        } else if (maxPoleAmps > ratedIn * 1.35) {
          // IEC thermal curve (> 1.35 * In)
          const ratio = maxPoleAmps / (ratedIn * 1.13);
          thermal = Math.min(105, thermal + (ratio * ratio - 1) * 14 * dt);
          rt.thermalLoadPct = Math.round(thermal);
          if (thermal >= 100) {
            trippedAuto[c.id] = true;
            rt.fault = 'فصل حراري — تجاوز التيار المقنن';
            rt.active = false;
          }
        } else {
          thermal = Math.max(0, thermal - 10 * dt);
          rt.thermalLoadPct = Math.round(thermal);
        }
      }
    } else if (c.type === 'contactor_poles') {
      const maxPoleAmps = Math.max(
        getTermAmps(c.id, '2'),
        getTermAmps(c.id, '4'),
        getTermAmps(c.id, '6')
      );
      rt.currentAmps = Number(maxPoleAmps.toFixed(1));
      const ratedAc3 = Math.max(6, c.props.ratedAmps ?? 25);
      let thermal = rt.thermalLoadPct ?? 0;
      if (maxPoleAmps > ratedAc3 * 1.25) {
        const ratio = maxPoleAmps / ratedAc3;
        thermal = Math.min(100, thermal + (ratio * ratio - 1) * 10 * dt);
        rt.thermalLoadPct = Math.round(thermal);
        if (thermal >= 100) {
          rt.fault = `تيار زائد (${rt.currentAmps}A) على كونتاكتور مقنن ${ratedAc3}A!`;
        }
      } else {
        thermal = Math.max(0, thermal - 12 * dt);
        rt.thermalLoadPct = Math.round(thermal);
      }
    }
  }

  // === FLUID NETWORK SOLVER (PNEUMATICS, HYDRAULICS & FIRE WATER) ===
  interface FluidNodeState {
    p: number;
    medium: 'air' | 'oil' | 'water' | 'none';
    flow: number;
    isDrain: boolean;
  }
  const fluidNodes = new Map<string, FluidNodeState>();
  const getFluidNode = (k: string): FluidNodeState => {
    let n = fluidNodes.get(k);
    if (!n) {
      n = { p: 0, medium: 'none', flow: 1, isDrain: false };
      fluidNodes.set(k, n);
    }
    return n;
  };

  const wiredFluidTerms = new Set<string>();
  const fluidWires: CircuitWire[] = [];
  for (const w of wires) {
    const tf = compTypeById.get(w.fromComponentId);
    const tt = compTypeById.get(w.toComponentId);
    if (tf && tt && isFluidTerminal(tf, w.fromTerminalId) && isFluidTerminal(tt, w.toTerminalId)) {
      fluidWires.push(w);
      wiredFluidTerms.add(termKey(w.fromComponentId, w.fromTerminalId));
      wiredFluidTerms.add(termKey(w.toComponentId, w.toTerminalId));
    }
  }

  // Update compressor & pump pressure build-up before graph relaxation
  const airCompPressures = new Map<string, number>();
  const airTankPressures = new Map<string, number>();
  const hydPumpPressures = new Map<string, number>();
  const accPressures = new Map<string, number>();

  for (const c of components) {
    const rt = nextCompRuntime[c.id];
    const prevRt = prevCompRuntime[c.id];
    if (c.type === 'air_compressor') {
      const maxP = Math.max(2, c.props.maxPressureBar ?? 8);
      const prevP = prevRt?.pressureBar ?? 0;
      const nextP = rt.active ? Math.min(maxP, prevP + 3.2 * dt) : Math.max(0, prevP - 0.6 * dt);
      airCompPressures.set(c.id, nextP);
    } else if (c.type === 'air_tank') {
      const inWired = wiredFluidTerms.has(termKey(c.id, 'IN'));
      const stand = !inWired || Boolean(c.props.standaloneSource);
      const setP = Math.max(1, c.props.setPressureBar ?? 6);
      const prevP = prevRt?.pressureBar ?? (stand ? setP : 1.5);
      airTankPressures.set(c.id, stand ? setP : prevP);
    } else if (c.type === 'hydraulic_pump') {
      const maxP = Math.max(20, c.props.maxPressureBar ?? 160);
      const prevP = prevRt?.pressureBar ?? 0;
      const nextP = rt.active ? Math.min(maxP, prevP + 90 * dt) : Math.max(0, prevP - 45 * dt);
      hydPumpPressures.set(c.id, nextP);
    } else if (c.type === 'hydraulic_accumulator') {
      accPressures.set(c.id, prevRt?.pressureBar ?? 0);
    }
  }

  // Fire-fighting water header dynamics (coupled to water_tank, water_pump, and interactive fire_hose valves)
  const waterTanks = components.filter((c) => c.type === 'water_tank');
  const waterPumps = components.filter((c) => c.type === 'water_pump');
  const fireHoses = components.filter((c) => c.type === 'fire_hose');
  const activeWaterPumpById = new Map<string, boolean>();
  let waterBuildRate = 0;
  let waterCapP = 0;
  let anyWaterPumpRunning = false;

  for (const wp of waterPumps) {
    const linkedTag = (wp.props.linkedMotorTag ?? 'M1').trim().toUpperCase();
    const driver = components.find((m) => m.tag.trim().toUpperCase() === linkedTag);
    const driverActive = driver ? Boolean(nextCompRuntime[driver.id]?.active) : false;
    activeWaterPumpById.set(wp.id, driverActive);
    if (driverActive) {
      anyWaterPumpRunning = true;
      const maxP = wp.props.maxPressureBar ?? 8.6;
      const flowLpm = wp.props.flowLpm ?? 2800;
      waterCapP = Math.max(waterCapP, maxP);
      waterBuildRate += flowLpm >= 500 ? 2.9 : 0.85;
    }
  }

  const prevWaterRef =
    waterTanks.length > 0
      ? prevCompRuntime[waterTanks[0].id]?.pressureBar ?? (waterTanks[0].props.initialPressureBar ?? 7.2)
      : fireHoses.length > 0
      ? prevCompRuntime[fireHoses[0].id]?.pressureBar ?? 7.2
      : 0;
  const openHoseCount = fireHoses.filter((h) => Boolean(interactive.switches[h.id])).length;
  const waterDrainRate = openHoseCount > 0 ? 1.65 + (openHoseCount - 1) * 0.85 : 0.02;
  let nextWaterManifoldP = prevWaterRef;
  if (anyWaterPumpRunning) {
    if (prevWaterRef <= waterCapP) {
      nextWaterManifoldP = Math.max(0, Math.min(waterCapP, prevWaterRef + (waterBuildRate - waterDrainRate) * dt));
    } else {
      nextWaterManifoldP = Math.max(waterCapP, prevWaterRef - waterDrainRate * dt);
    }
  } else {
    nextWaterManifoldP = Math.max(0, prevWaterRef - waterDrainRate * dt);
  }

  const seedFluidSources = (reliefCaps?: Map<string, number>) => {
    fluidNodes.clear();

    for (const c of components) {
      const rt = nextCompRuntime[c.id];
      if (c.type === 'air_compressor') {
        const cap = reliefCaps?.get(termKey(c.id, 'P'));
        const pRaw = airCompPressures.get(c.id) ?? 0;
        const p = cap !== undefined ? Math.min(pRaw, cap) : pRaw;
        fluidNodes.set(termKey(c.id, 'P'), { p, medium: 'air', flow: rt.active ? 1 : 0.3, isDrain: false });
      } else if (c.type === 'air_tank') {
        const cap = reliefCaps?.get(termKey(c.id, 'OUT'));
        const pRaw = airTankPressures.get(c.id) ?? 0;
        const p = cap !== undefined ? Math.min(pRaw, cap) : pRaw;
        fluidNodes.set(termKey(c.id, 'OUT'), { p, medium: 'air', flow: 1, isDrain: false });
      } else if (c.type === 'frl_unit') {
        const inWired = wiredFluidTerms.has(termKey(c.id, 'IN'));
        if (!inWired || c.props.standaloneSource) {
          const setP = Math.max(0.5, c.props.setPressureBar ?? 6);
          const cap = reliefCaps?.get(termKey(c.id, 'OUT'));
          fluidNodes.set(termKey(c.id, 'OUT'), {
            p: cap !== undefined ? Math.min(setP, cap) : setP,
            medium: 'air',
            flow: 1,
            isDrain: false,
          });
        }
      } else if (c.type === 'hydraulic_tank') {
        fluidNodes.set(termKey(c.id, 'OUT'), { p: 0.2, medium: 'oil', flow: 1, isDrain: false });
        fluidNodes.set(termKey(c.id, 'RET'), { p: 0, medium: 'oil', flow: 1, isDrain: true });
      } else if (c.type === 'fuel_tank') {
        fluidNodes.set(termKey(c.id, 'SUPPLY'), { p: 0.4, medium: 'oil', flow: 1, isDrain: false });
        fluidNodes.set(termKey(c.id, 'RETURN'), { p: 0, medium: 'oil', flow: 1, isDrain: true });
      } else if (c.type === 'diesel_pump') {
        if (rt.active) {
          const pOut = c.props.maxPressureBar ?? (rt.appliedVoltage && rt.appliedVoltage <= 48 ? 8.5 : 25);
          fluidNodes.set(termKey(c.id, 'OUT_FUEL'), { p: pOut, medium: 'oil', flow: 1, isDrain: false });
        }
      } else if (c.type === 'water_tank') {
        fluidNodes.set(termKey(c.id, 'OUT'), { p: 0.5, medium: 'water', flow: 1, isDrain: false });
      } else if (c.type === 'fire_hose') {
        if (!anyWaterPumpRunning && nextWaterManifoldP > 0.3) {
          fluidNodes.set(termKey(c.id, 'IN'), {
            p: nextWaterManifoldP,
            medium: 'water',
            flow: openHoseCount > 0 ? 0.6 : 0.2,
            isDrain: false,
          });
        }
      } else if (c.type === 'hydraulic_pump') {
        const tWired = wiredFluidTerms.has(termKey(c.id, 'T'));
        const cap = reliefCaps?.get(termKey(c.id, 'P'));
        const pRaw = hydPumpPressures.get(c.id) ?? 0;
        const p = cap !== undefined ? Math.min(pRaw, cap) : pRaw;
        if (!tWired) {
          fluidNodes.set(termKey(c.id, 'P'), {
            p,
            medium: 'oil',
            flow: Math.max(0.2, (c.props.flowLpm ?? 25) / 25),
            isDrain: false,
          });
        }
      } else if (c.type === 'hydraulic_accumulator') {
        const accP = accPressures.get(c.id) ?? 0;
        if (accP > 0.5) {
          fluidNodes.set(termKey(c.id, 'P'), { p: accP, medium: 'oil', flow: 1, isDrain: false });
        }
      } else if (
        c.type === 'valve_3_2_sol' ||
        c.type === 'valve_5_2_sol' ||
        c.type === 'valve_5_2_dbl' ||
        c.type === 'valve_manual'
      ) {
        fluidNodes.set(termKey(c.id, 'R'), { p: 0, medium: 'air', flow: 1, isDrain: true });
      } else if (c.type === 'valve_4_3_hyd') {
        fluidNodes.set(termKey(c.id, 'T'), { p: 0, medium: 'oil', flow: 1, isDrain: true });
      }
    }

    const connectFluidPair = (k1: string, k2: string, flowScale = 1) => {
      const a = getFluidNode(k1);
      const b = getFluidNode(k2);
      if (a.isDrain || b.isDrain) {
        const med = a.medium !== 'none' ? a.medium : b.medium;
        a.p = 0;
        b.p = 0;
        a.isDrain = true;
        b.isDrain = true;
        if (med !== 'none') {
          a.medium = med;
          b.medium = med;
        }
        return;
      }
      const pMax = Math.max(a.p, b.p);
      const med = a.p >= b.p ? (a.medium !== 'none' ? a.medium : b.medium) : b.medium !== 'none' ? b.medium : a.medium;
      if (flowScale < 0.999) {
        if (a.p >= b.p) {
          b.flow = Math.min(b.flow, a.flow * flowScale);
        } else {
          a.flow = Math.min(a.flow, b.flow * flowScale);
        }
      } else {
        const flw = Math.min(a.flow, b.flow);
        a.flow = flw;
        b.flow = flw;
      }
      a.p = pMax;
      b.p = pMax;
      a.medium = med;
      b.medium = med;
    };

    for (let iter = 0; iter < 8; iter++) {
      for (const w of fluidWires) {
        connectFluidPair(termKey(w.fromComponentId, w.fromTerminalId), termKey(w.toComponentId, w.toTerminalId));
      }

      for (const c of components) {
        const rt = nextCompRuntime[c.id];
        if (c.type === 'hydraulic_pump') {
          const tWired = wiredFluidTerms.has(termKey(c.id, 'T'));
          if (tWired) {
            const suct = getFluidNode(termKey(c.id, 'T'));
            if (suct.medium === 'oil') {
              const cap = reliefCaps?.get(termKey(c.id, 'P'));
              const pRaw = hydPumpPressures.get(c.id) ?? 0;
              const p = cap !== undefined ? Math.min(pRaw, cap) : pRaw;
              const nP = getFluidNode(termKey(c.id, 'P'));
              nP.p = Math.max(nP.p, p);
              nP.medium = 'oil';
              nP.flow = Math.max(0.2, (c.props.flowLpm ?? 25) / 25);
            }
          }
        } else if (c.type === 'water_pump') {
          const isPumpRunning = Boolean(activeWaterPumpById.get(c.id));
          if (isPumpRunning) {
            const inWired = wiredFluidTerms.has(termKey(c.id, 'IN'));
            const suct = getFluidNode(termKey(c.id, 'IN'));
            if (!inWired || suct.medium === 'water') {
              const maxP = c.props.maxPressureBar ?? 8.6;
              const nOut = getFluidNode(termKey(c.id, 'OUT'));
              nOut.p = Math.max(nOut.p, Math.min(maxP + 0.3, nextWaterManifoldP + 0.3));
              nOut.medium = 'water';
              nOut.flow = Math.max(0.3, (c.props.flowLpm ?? 2800) / 1500);
            }
          }
        } else if (c.type === 'frl_unit') {
          const inWired = wiredFluidTerms.has(termKey(c.id, 'IN'));
          if (inWired && !c.props.standaloneSource) {
            const nIn = getFluidNode(termKey(c.id, 'IN'));
            const nOut = getFluidNode(termKey(c.id, 'OUT'));
            const setP = Math.max(0.5, c.props.setPressureBar ?? 6);
            const cap = reliefCaps?.get(termKey(c.id, 'OUT'));
            let pReg = Math.min(nIn.p, setP);
            if (cap !== undefined) pReg = Math.min(pReg, cap);
            nOut.p = pReg;
            nOut.medium = nIn.medium !== 'none' ? nIn.medium : 'air';
            nOut.flow = nIn.flow;
          }
        } else if (c.type === 'check_valve') {
          const nIn = getFluidNode(termKey(c.id, 'IN'));
          const nOut = getFluidNode(termKey(c.id, 'OUT'));
          const crack = Math.max(0, c.props.crackingBar ?? 0.5);
          if (!nIn.isDrain && nIn.p >= nOut.p + crack) {
            nOut.p = nIn.p - crack;
            nOut.medium = nIn.medium;
            nOut.flow = nIn.flow;
            nOut.isDrain = false;
          }
        } else if (c.type === 'flow_control_valve') {
          const factor = Math.max(0.1, Math.min(1, (c.props.flowPct ?? 50) / 100));
          connectFluidPair(termKey(c.id, 'IN'), termKey(c.id, 'OUT'), factor);
        } else if (c.type === 'hydraulic_return_filter') {
          connectFluidPair(termKey(c.id, 'IN'), termKey(c.id, 'OUT'), 0.96);
        } else if (c.type === 'valve_3_2_sol') {
          if (rt.valveSpoolPos === 'a') {
            connectFluidPair(termKey(c.id, 'P'), termKey(c.id, 'A'));
          } else {
            connectFluidPair(termKey(c.id, 'A'), termKey(c.id, 'R'));
          }
        } else if (c.type === 'valve_5_2_sol' || c.type === 'valve_5_2_dbl' || c.type === 'valve_manual') {
          if (rt.valveSpoolPos === 'a') {
            connectFluidPair(termKey(c.id, 'P'), termKey(c.id, 'A'));
            connectFluidPair(termKey(c.id, 'B'), termKey(c.id, 'R'));
          } else {
            connectFluidPair(termKey(c.id, 'P'), termKey(c.id, 'B'));
            connectFluidPair(termKey(c.id, 'A'), termKey(c.id, 'R'));
          }
        } else if (c.type === 'valve_4_3_hyd') {
          if (rt.valveSpoolPos === 'a') {
            connectFluidPair(termKey(c.id, 'P'), termKey(c.id, 'A'));
            connectFluidPair(termKey(c.id, 'B'), termKey(c.id, 'T'));
          } else if (rt.valveSpoolPos === 'b') {
            connectFluidPair(termKey(c.id, 'P'), termKey(c.id, 'B'));
            connectFluidPair(termKey(c.id, 'A'), termKey(c.id, 'T'));
          }
        }
      }
    }
  };

  // First fluid pass: check if any pressure relief valves cap a pressure net
  seedFluidSources();
  const reliefCaps = new Map<string, number>();
  let anyReliefActive = false;
  for (const c of components) {
    if (c.type === 'pressure_relief_valve') {
      const setP = Math.max(1, c.props.setPressureBar ?? 140);
      const nP = getFluidNode(termKey(c.id, 'P'));
      if (nP.p >= setP) {
        anyReliefActive = true;
        // Propagate relief pressure cap across upstream fluid wires to sources
        const visited = new Set<string>([termKey(c.id, 'P')]);
        const q = [termKey(c.id, 'P')];
        while (q.length > 0) {
          const cur = q.shift()!;
          const existingCap = reliefCaps.get(cur);
          reliefCaps.set(cur, existingCap !== undefined ? Math.min(existingCap, setP) : setP);
          for (const w of fluidWires) {
            const ka = termKey(w.fromComponentId, w.fromTerminalId);
            const kb = termKey(w.toComponentId, w.toTerminalId);
            if (ka === cur && !visited.has(kb)) {
              visited.add(kb);
              q.push(kb);
            } else if (kb === cur && !visited.has(ka)) {
              visited.add(ka);
              q.push(ka);
            }
          }
        }
      }
    }
  }
  if (anyReliefActive) {
    seedFluidSources(reliefCaps);
  }

  // Update live telemetry & kinematics for all pneumatic & hydraulic components
  let anyCylinderMoving = false;
  for (const c of components) {
    const rt = nextCompRuntime[c.id];
    const prevRt = prevCompRuntime[c.id];

    switch (c.type) {
      case 'air_compressor': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        const p = airCompPressures.get(c.id) ?? 0;
        const cap = reliefCaps.get(termKey(c.id, 'P'));
        rt.pressureBar = Number((cap !== undefined ? Math.min(p, cap) : p).toFixed(1));
        rt.fluidMedium = nP.medium !== 'none' ? nP.medium : 'air';
        break;
      }
      case 'air_tank': {
        const inWired = wiredFluidTerms.has(termKey(c.id, 'IN'));
        const stand = !inWired || Boolean(c.props.standaloneSource);
        const setP = Math.max(1, c.props.setPressureBar ?? 6);
        let tankP = airTankPressures.get(c.id) ?? 0;
        if (!stand) {
          const nIn = getFluidNode(termKey(c.id, 'IN'));
          if (nIn.p > tankP) {
            tankP = Math.min(c.props.maxPressureBar ?? 10, Math.min(nIn.p, tankP + 2.8 * dt));
          }
        } else {
          tankP = setP;
        }
        rt.pressureBar = Number(tankP.toFixed(1));
        rt.active = tankP > 0.5;
        rt.fluidMedium = 'air';
        break;
      }
      case 'frl_unit': {
        const nOut = getFluidNode(termKey(c.id, 'OUT'));
        rt.pressureBar = Number(nOut.p.toFixed(1));
        rt.active = nOut.p > 0.4;
        rt.fluidMedium = nOut.medium !== 'none' ? nOut.medium : 'air';
        break;
      }
      case 'hydraulic_tank': {
        rt.pressureBar = 0;
        rt.fluidMedium = 'oil';
        const pumpActive = components.some(
          (x) => x.type === 'hydraulic_pump' && nextCompRuntime[x.id]?.active
        );
        rt.active = pumpActive;
        rt.temperature = pumpActive
          ? Math.min(58, (prevRt?.temperature ?? 38) + 0.45 * dt)
          : Math.max(30, (prevRt?.temperature ?? 38) - 0.25 * dt);
        break;
      }
      case 'hydraulic_pump': {
        const tWired = wiredFluidTerms.has(termKey(c.id, 'T'));
        const suct = getFluidNode(termKey(c.id, 'T'));
        if (tWired && suct.medium !== 'oil') {
          rt.fault = 'خط السحب T غير موصول بخزان الزيت';
          rt.pressureBar = 0;
        } else {
          const nP = getFluidNode(termKey(c.id, 'P'));
          rt.pressureBar = Number(nP.p.toFixed(1));
        }
        rt.flowLpm = rt.active ? c.props.flowLpm ?? 25 : 0;
        rt.fluidMedium = 'oil';
        break;
      }
      case 'hydraulic_accumulator': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        const maxP = c.props.maxPressureBar ?? 200;
        let accP = prevRt?.pressureBar ?? 0;
        if (nP.p >= accP) {
          accP = Math.min(maxP, accP + (nP.p - accP) * Math.min(1, 3.2 * dt));
        } else {
          accP = Math.max(0, accP - 6 * dt);
        }
        rt.pressureBar = Number(accP.toFixed(1));
        rt.active = accP > 5;
        rt.fluidMedium = 'oil';
        break;
      }
      case 'valve_3_2_sol':
      case 'valve_5_2_sol':
      case 'valve_5_2_dbl':
      case 'valve_manual':
      case 'valve_4_3_hyd': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        rt.pressureBar = Number(nP.p.toFixed(1));
        rt.fluidMedium = nP.medium !== 'none' ? nP.medium : c.type === 'valve_4_3_hyd' ? 'oil' : 'air';
        break;
      }
      case 'flow_control_valve': {
        const nOut = getFluidNode(termKey(c.id, 'OUT'));
        rt.pressureBar = Number(nOut.p.toFixed(1));
        rt.flowLpm = Math.round((c.props.flowPct ?? 50));
        rt.active = nOut.p > 0.3;
        rt.fluidMedium = nOut.medium;
        break;
      }
      case 'check_valve': {
        const nOut = getFluidNode(termKey(c.id, 'OUT'));
        const nIn = getFluidNode(termKey(c.id, 'IN'));
        rt.pressureBar = Number(Math.max(nIn.p, nOut.p).toFixed(1));
        rt.active = nIn.p >= nOut.p + (c.props.crackingBar ?? 0.5) && nIn.p > 0.5;
        rt.fluidMedium = nIn.medium !== 'none' ? nIn.medium : nOut.medium;
        break;
      }
      case 'pressure_relief_valve': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        const setP = Math.max(1, c.props.setPressureBar ?? 140);
        rt.pressureBar = Number(nP.p.toFixed(1));
        rt.active = nP.p >= setP - 0.2;
        rt.fluidMedium = nP.medium;
        break;
      }
      case 'hydraulic_return_filter': {
        const nIn = getFluidNode(termKey(c.id, 'IN'));
        const nOut = getFluidNode(termKey(c.id, 'OUT'));
        const pumpRunning = components.some(
          (x) => x.type === 'hydraulic_pump' && nextCompRuntime[x.id]?.active
        );
        rt.pressureBar = Number(Math.max(nIn.p, nOut.p).toFixed(1));
        rt.active = pumpRunning && (nIn.medium === 'oil' || nOut.medium === 'oil' || nIn.isDrain || nOut.isDrain);
        rt.fluidMedium = 'oil';
        break;
      }
      case 'pressure_gauge': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        rt.pressureBar = Number(nP.p.toFixed(1));
        rt.active = nP.p > 0.2;
        rt.fluidMedium = nP.medium;
        break;
      }
      case 'pressure_switch': {
        const nP = getFluidNode(termKey(c.id, 'P'));
        rt.pressureBar = Number(nP.p.toFixed(1));
        rt.active = Boolean(pressureSwitchClosed[c.id]);
        rt.energized = hasAnyLive(getTermPots(c.id, '1'));
        rt.fluidMedium = nP.medium;
        break;
      }
      case 'water_tank': {
        rt.pressureBar = Number(nextWaterManifoldP.toFixed(1));
        rt.active = true;
        rt.fluidMedium = 'water';
        break;
      }
      case 'water_pump': {
        const isPumpRunning = Boolean(activeWaterPumpById.get(c.id));
        const nIn = getFluidNode(termKey(c.id, 'IN'));
        const nOut = getFluidNode(termKey(c.id, 'OUT'));
        rt.energized = isPumpRunning;
        rt.active = isPumpRunning;
        rt.pressureBar = Number((isPumpRunning ? Math.min(c.props.maxPressureBar ?? 8.6, nOut.p) : nIn.p).toFixed(1));
        rt.flowLpm = isPumpRunning ? (c.props.flowLpm ?? 2800) : 0;
        rt.fluidMedium = 'water';
        break;
      }
      case 'fire_hose': {
        const nIn = getFluidNode(termKey(c.id, 'IN'));
        const isOpen = Boolean(interactive.switches[c.id]);
        rt.pressureBar = Number(nIn.p.toFixed(1));
        rt.active = isOpen && nIn.p > 0.6;
        rt.flowLpm = rt.active ? Math.round((c.props.flowLpm ?? 1500) * Math.min(1, nIn.p / 7.5)) : 0;
        rt.fluidMedium = nIn.medium !== 'none' ? nIn.medium : 'water';
        break;
      }
      case 'diesel_pump': {
        const nOut = getFluidNode(termKey(c.id, 'OUT_FUEL'));
        const nIn = getFluidNode(termKey(c.id, 'IN_FUEL'));
        rt.pressureBar = rt.active ? Number(Math.max(nOut.p, rt.appliedVoltage && rt.appliedVoltage <= 48 ? 8.5 : 25).toFixed(1)) : Number(nIn.p.toFixed(1));
        rt.fluidMedium = 'oil';
        break;
      }
      case 'cylinder_single': {
        const nA = getFluidNode(termKey(c.id, 'A'));
        const pA = nA.p;
        const bore = Math.max(10, c.props.boreMm ?? 40);
        const load = Math.max(0.4, c.props.loadFactor ?? 1);
        const prevStroke = prevRt?.strokePct ?? 0;
        const speed = ((nA.medium === 'oil' ? 45 : 95) * Math.max(0.15, nA.flow)) / load;
        const stroke =
          pA > 1.2 && !nA.isDrain
            ? Math.min(100, prevStroke + speed * dt)
            : Math.max(0, prevStroke - 70 * dt);
        if (Math.abs(stroke - prevStroke) > 0.2) anyCylinderMoving = true;
        const areaM2 = Math.PI * Math.pow(bore / 2000, 2);
        const forceKn = (pA * 1e5 * areaM2) / 1000;
        rt.pressureBar = Number(pA.toFixed(1));
        rt.strokePct = Number(stroke.toFixed(1));
        rt.forceKn = Number(forceKn.toFixed(2));
        rt.active = pA > 1.2 && !nA.isDrain;
        rt.fluidMedium = nA.medium;
        break;
      }
      case 'cylinder_double':
      case 'hydraulic_tilt_cyl':
      case 'hydraulic_sideshift_cyl': {
        const nA = getFluidNode(termKey(c.id, 'A'));
        const nB = getFluidNode(termKey(c.id, 'B'));
        const pA = nA.p;
        const pB = nB.p;
        const bore = Math.max(10, c.props.boreMm ?? 50);
        const rod = Math.min(bore - 4, Math.max(6, c.props.rodMm ?? 20));
        const load = Math.max(0.4, c.props.loadFactor ?? 1);
        const defaultCenter =
          c.type === 'hydraulic_tilt_cyl' || c.type === 'hydraulic_sideshift_cyl' ? 50 : 0;
        const prevStroke = prevRt?.strokePct ?? defaultCenter;
        const med = nA.medium !== 'none' ? nA.medium : nB.medium;
        const flowScale = Math.max(0.15, pA > pB ? nA.flow : nB.flow);
        const speed = ((med === 'oil' ? 45 : 95) * flowScale) / load;
        let stroke = prevStroke;
        if (pA > pB + 0.5 && !nA.isDrain) {
          stroke = Math.min(100, prevStroke + speed * dt);
        } else if (pB > pA + 0.5 && !nB.isDrain) {
          stroke = Math.max(0, prevStroke - speed * dt);
        }
        if (Math.abs(stroke - prevStroke) > 0.2) anyCylinderMoving = true;
        const areaExt = Math.PI * Math.pow(bore / 2000, 2);
        const areaRet = Math.max(0.0001, areaExt - Math.PI * Math.pow(rod / 2000, 2));
        const forceKn =
          pA >= pB ? (pA * 1e5 * areaExt) / 1000 : (pB * 1e5 * areaRet) / 1000;
        rt.pressureBar = Number(pA.toFixed(1));
        rt.pressureBarB = Number(pB.toFixed(1));
        rt.strokePct = Number(stroke.toFixed(1));
        rt.forceKn = Number(forceKn.toFixed(2));
        rt.active = (pA > 0.5 && !nA.isDrain) || (pB > 0.5 && !nB.isDrain);
        rt.fluidMedium = med;
        break;
      }
      case 'forklift_mast_forks': {
        const load = Math.max(0.4, c.props.loadFactor ?? 1);
        const solveAxis = (
          portA: string,
          portB: string,
          prevPct: number,
          axisSpeed: number
        ) => {
          const nA = getFluidNode(termKey(c.id, portA));
          const nB = getFluidNode(termKey(c.id, portB));
          const pA = nA.p;
          const pB = nB.p;
          let nextPct = prevPct;
          const flowScale = Math.max(0.2, pA > pB ? nA.flow : nB.flow);
          const v = (axisSpeed * flowScale) / load;
          if (pA > pB + 0.5 && !nA.isDrain) {
            nextPct = Math.min(100, prevPct + v * dt);
          } else if (pB > pA + 0.5 && !nB.isDrain) {
            nextPct = Math.max(0, prevPct - v * dt);
          }
          const moving = Math.abs(nextPct - prevPct) > 0.05;
          const activeP = Math.max(pA, pB);
          return {
            pct: Number(nextPct.toFixed(1)),
            moving,
            activeP: Number(activeP.toFixed(1)),
            pressurized: (pA > 0.5 && !nA.isDrain) || (pB > 0.5 && !nB.isDrain),
          };
        };

        const liftWired =
          wiredFluidTerms.has(termKey(c.id, 'LA')) ||
          wiredFluidTerms.has(termKey(c.id, 'LB'));
        const shiftWired =
          wiredFluidTerms.has(termKey(c.id, 'SA')) ||
          wiredFluidTerms.has(termKey(c.id, 'SB'));
        const tiltWired =
          wiredFluidTerms.has(termKey(c.id, 'TA')) ||
          wiredFluidTerms.has(termKey(c.id, 'TB'));

        const liftRes = solveAxis('LA', 'LB', prevRt?.strokePct ?? 0, 32);
        const shiftRes = solveAxis('SA', 'SB', prevRt?.sideShiftPct ?? 50, 42);
        const tiltRes = solveAxis('TA', 'TB', prevRt?.tiltPct ?? 50, 42);

        // Optional fallback to sibling cylinders if direct ports aren't wired
        let liftPct = liftRes.pct;
        let shiftPct = shiftRes.pct;
        let tiltPct = tiltRes.pct;
        if (!liftWired) {
          const sibLift = components.find(
            (x) => x.id !== c.id && (x.type === 'cylinder_double' || x.type === 'cylinder_single')
          );
          if (sibLift && nextCompRuntime[sibLift.id]) {
            liftPct = nextCompRuntime[sibLift.id].strokePct ?? liftPct;
          }
        }
        if (!shiftWired) {
          const sibShift = components.find((x) => x.id !== c.id && x.type === 'hydraulic_sideshift_cyl');
          if (sibShift && nextCompRuntime[sibShift.id]) {
            shiftPct = nextCompRuntime[sibShift.id].strokePct ?? shiftPct;
          }
        }
        if (!tiltWired) {
          const sibTilt = components.find((x) => x.id !== c.id && x.type === 'hydraulic_tilt_cyl');
          if (sibTilt && nextCompRuntime[sibTilt.id]) {
            tiltPct = nextCompRuntime[sibTilt.id].strokePct ?? tiltPct;
          }
        }

        if (liftRes.moving || shiftRes.moving || tiltRes.moving) {
          anyCylinderMoving = true;
        }
        const bore = Math.max(10, c.props.boreMm ?? 80);
        const areaExt = Math.PI * Math.pow(bore / 2000, 2);
        const maxP = Math.max(liftRes.activeP, shiftRes.activeP, tiltRes.activeP);
        rt.strokePct = liftPct;
        rt.sideShiftPct = shiftPct;
        rt.tiltPct = tiltPct;
        rt.liftPressureBar = liftRes.activeP;
        rt.shiftPressureBar = shiftRes.activeP;
        rt.tiltPressureBar = tiltRes.activeP;
        rt.pressureBar = maxP;
        rt.forceKn = Number(((liftRes.activeP * 1e5 * areaExt) / 1000).toFixed(2));
        rt.active = liftRes.pressurized || shiftRes.pressurized || tiltRes.pressurized;
        rt.energized = rt.active;
        rt.fluidMedium = 'oil';
        break;
      }
      case 'hydraulic_motor': {
        const nA = getFluidNode(termKey(c.id, 'A'));
        const nB = getFluidNode(termKey(c.id, 'B'));
        const dp = nA.p - nB.p;
        const prevRpm = prevRt?.rpm ?? 0;
        const load = Math.max(0.4, c.props.loadFactor ?? 1);
        const maxRpm = 1600 / load;
        if (Math.abs(dp) > 3) {
          rt.direction = dp > 0 ? 'cw' : 'ccw';
          const flowScale = Math.max(0.2, dp > 0 ? nA.flow : nB.flow);
          const targetRpm = maxRpm * Math.min(1, Math.abs(dp) / 110) * flowScale;
          rt.rpm = Math.round(prevRpm + (targetRpm - prevRpm) * (1 - Math.exp(-dt / 0.25)));
          rt.active = true;
        } else {
          rt.direction = 'none';
          const nextRpm = prevRpm * Math.exp(-dt / 0.35);
          rt.rpm = nextRpm < 5 ? 0 : Math.round(nextRpm);
          rt.active = false;
        }
        rt.pressureBar = Number(Math.max(nA.p, nB.p).toFixed(1));
        rt.fluidMedium = 'oil';
        break;
      }

      case 'plc_cpu':
      case 'plc_s7_1200_ext':
      case 'plc_logo':
      case 'plc_schneider':
      case 'plc_delta':
      case 'plc_ab':
      case 'plc_eaton': {
        const pL = getTermPots(c.id, 'L+');
        const pM = getTermPots(c.id, 'M');
        const power = measureVoltage(pL, pM);
        const powered =
          power.volts > 10 ||
          (hasAnyLive(pL) && pM.some((p) => p === 'N' || p === 'N24' || p === 'N12' || p === 'N48'));
        rt.appliedVoltage = power.volts;
        rt.energized = powered;
        rt.active = powered && c.props.runMode !== false && c.props.runMode !== 'stop';
        rt.plcMemory = plcScanResults.get(c.id);
        if (powered) {
          addInjection(c.id, 'L+', getHotPotential(pL), rt.active ? 0.25 : 0.08);
        }
        break;
      }

      case 'hmi_touch': {
        const p24 = getTermPots(c.id, '24V+');
        const p0 = getTermPots(c.id, '0V');
        const power = measureVoltage(p24, p0);
        const powered = power.volts > 0 || (hasAnyLive(p24) && p0.length > 0);
        rt.appliedVoltage = power.volts;
        rt.energized = powered;
        rt.active = powered;
        break;
      }

      case 'programming_pc': {
        const ethWired = wiredElectricKeys.has(termKey(c.id, 'ETH')) || wiredElectricKeys.has(termKey(c.id, 'USB'));
        const anyPlcActive = Array.from(plcScanResults.values()).some((m) => m.scanCount > 0);
        rt.energized = true;
        rt.active = ethWired || anyPlcActive;
        break;
      }

      case 'time_clock': {
        const st = timeClockState.get(c.id);
        rt.energized = Boolean(st?.powered);
        rt.active = Boolean(st?.active);
        rt.clockTimeSec = st?.clockSec ?? prevRt?.clockTimeSec ?? 8 * 3600;
        break;
      }

      case 'hour_meter': {
        const m = measureVoltage(getTermPots(c.id, 'A1'), getTermPots(c.id, 'A2'));
        const powered = m.volts > 0;
        rt.appliedVoltage = m.volts;
        rt.energized = powered;
        rt.active = powered;
        const prevSec = prevRt?.elapsedSeconds ?? 0;
        const prevClk = prevRt?.clockTimeSec ?? 10 * 3600 + 10 * 60;
        rt.elapsedSeconds = powered ? Number((prevSec + dt).toFixed(2)) : prevSec;
        rt.clockTimeSec = powered ? (prevClk + dt) % 86400 : prevClk;
        break;
      }

      case 'digital_display': {
        const pL = getTermPots(c.id, 'L');
        const pN = getTermPots(c.id, 'N');
        const power = measureVoltage(pL, pN);
        const powered = power.volts > 0 || (hasAnyLive(pL) && pN.length > 0);
        const inMeas = measureVoltage(getTermPots(c.id, 'IN+'), getTermPots(c.id, 'IN-'));
        rt.energized = powered;
        rt.active = powered;
        const unit = c.props.displayUnit ?? 'V';
        if (!powered) {
          rt.voltageReadout = 0;
          rt.displayValueStr = '---';
        } else if (unit === 'V') {
          const val = inMeas.volts > 0 ? inMeas.volts : power.volts;
          rt.voltageReadout = val;
          rt.displayValueStr = `${val.toFixed(0)}V`;
        } else if (unit === 'A') {
          let totalAmps = 0;
          for (const other of components) {
            if (other.id !== c.id) totalAmps = Math.max(totalAmps, nextCompRuntime[other.id]?.currentAmps ?? 0);
          }
          rt.voltageReadout = Number(totalAmps.toFixed(1));
          rt.displayValueStr = `${totalAmps.toFixed(1)}A`;
        } else if (unit === 'bar') {
          let maxP = 0;
          for (const other of components) {
            maxP = Math.max(maxP, nextCompRuntime[other.id]?.pressureBar ?? 0);
          }
          rt.voltageReadout = Number(maxP.toFixed(1));
          rt.displayValueStr = `${maxP.toFixed(1)}b`;
        } else if (unit === 'RPM') {
          let maxRpm = 0;
          for (const other of components) {
            maxRpm = Math.max(maxRpm, nextCompRuntime[other.id]?.rpm ?? 0);
          }
          rt.voltageReadout = maxRpm;
          rt.displayValueStr = `${Math.round(maxRpm)}`;
        } else if (unit === '°C') {
          let maxT = 25;
          for (const other of components) {
            const t = nextCompRuntime[other.id]?.temperature;
            if (typeof t === 'number' && t !== 25) maxT = Math.max(maxT, t);
          }
          rt.voltageReadout = Number(maxT.toFixed(0));
          rt.displayValueStr = `${Math.round(maxT)}°C`;
        } else if (unit === 'g' || unit === 'kg') {
          let aiVal = 0;
          for (const m of plcScanResults.values()) {
            if (typeof m.words.AI0 === 'number') aiVal = m.words.AI0;
          }
          if (aiVal === 0 && interactive.plcAnalogInputs) {
            const vals = Object.values(interactive.plcAnalogInputs);
            if (vals.length > 0 && typeof vals[0] === 'number') aiVal = vals[0];
          }
          if (aiVal === 0) {
            const lc = components.find((comp) => comp.type === 'load_cell');
            if (lc && typeof lc.props.initialAnalog === 'number') aiVal = lc.props.initialAnalog;
          }
          rt.voltageReadout = aiVal;
          rt.displayValueStr = `${Math.round(aiVal)}${unit}`;
        } else {
          let cnt = 0;
          for (const m of plcScanResults.values()) {
            cnt = Math.max(cnt, m.counters.C0?.cv ?? m.words.MW0 ?? 0);
          }
          for (const other of components) {
            if (other.type === 'counter') cnt = Math.max(cnt, nextCompRuntime[other.id]?.count ?? 0);
          }
          rt.voltageReadout = cnt;
          rt.displayValueStr = `${cnt}`;
        }
        break;
      }

      case 'burner_flame': {
        const pL = getTermPots(c.id, 'L');
        const pN = getTermPots(c.id, 'N');
        const hasAc = pL.length > 0 && pN.length > 0;
        rt.energized = hasAc;
        rt.active = hasAc;
        break;
      }

      case 'flame_sensor': {
        const pV = getTermPots(c.id, 'V+');
        const pG = getTermPots(c.id, 'GND');
        const pSig = getTermPots(c.id, 'SIG');
        rt.energized = pV.length > 0 || pSig.length > 0;
        rt.active = rt.energized;
        break;
      }

      case 'load_cell': {
        const pE1 = getTermPots(c.id, 'EXC+');
        const pE2 = getTermPots(c.id, 'EXC-');
        const powered = pE1.length > 0 && pE2.length > 0;
        rt.energized = powered;
        rt.active = powered;
        if (powered) {
          const hot = getHotPotential(pE1);
          if (hot) addInjection(c.id, 'EXC+', hot, 0.02);
        }
        break;
      }

      case 'air_blower': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const running = Boolean(pU && pV && pW && pU !== pV && pV !== pW && pU !== pW);
        rt.energized = running;
        rt.active = running;
        rt.rpm = running ? 2850 : 0;
        rt.currentAmps = running ? 5.8 : 0;
        break;
      }

      case 'electric_hoist': {
        const pU = getPhase(getTermPots(c.id, 'U'));
        const pV = getPhase(getTermPots(c.id, 'V'));
        const pW = getPhase(getTermPots(c.id, 'W'));
        const running = Boolean(pU && pV && pW && pU !== pV && pV !== pW && pU !== pW);
        rt.energized = running;
        rt.active = running;
        rt.rpm = running ? 960 : 0;
        rt.currentAmps = running ? 12.5 : 0;
        break;
      }

      case 'forklift_controller_48v': {
        const pPlus = getTermPots(c.id, 'B+');
        const pMinus = getTermPots(c.id, 'B-');
        const pKey = getTermPots(c.id, 'KEY');
        const pSeat = getTermPots(c.id, 'DEADMAN');
        const pEstop = getTermPots(c.id, 'ESTOP');
        const estopWired = wires.some(
          (w) =>
            (w.fromComponentId === c.id && w.fromTerminalId === 'ESTOP') ||
            (w.toComponentId === c.id && w.toTerminalId === 'ESTOP')
        );
        const estopOk = !estopWired || hasAnyLive(pEstop);
        const power = measureVoltage(pPlus, pMinus);
        const has48v = power.volts === 48 || (pPlus.includes('P48') && pMinus.includes('N48'));
        rt.appliedVoltage = power.volts;
        rt.energized = Boolean(has48v);
        rt.active = Boolean(has48v && hasAnyLive(pKey) && hasAnyLive(pSeat) && estopOk);
        if (has48v) {
          addInjection(c.id, 'B+', getHotPotential(pPlus), rt.active ? 0.6 : 0.12);
        }
        break;
      }
    }
  }

  // Slight air tank consumption when actuators move and tank is compressor-fed
  if (anyCylinderMoving) {
    for (const c of components) {
      if (c.type === 'air_tank' && wiredFluidTerms.has(termKey(c.id, 'IN')) && !c.props.standaloneSource) {
        const rt = nextCompRuntime[c.id];
        rt.pressureBar = Number(Math.max(0, (rt.pressureBar ?? 0) - 0.35 * dt).toFixed(1));
      }
    }
  }

  // Build terminalPotentials map and energizedWires map
  const terminalPotentials: Record<string, Potential[]> = {};
  const energizedWires: Record<string, Potential | 'energized'> = {};
  for (const w of wires) {
    const k1 = termKey(w.fromComponentId, w.fromTerminalId);
    const k2 = termKey(w.toComponentId, w.toTerminalId);
    const tf = compTypeById.get(w.fromComponentId);
    const tt = compTypeById.get(w.toComponentId);

    if (tf && tt && isFluidTerminal(tf, w.fromTerminalId) && isFluidTerminal(tt, w.toTerminalId)) {
      const n1 = getFluidNode(k1);
      const n2 = getFluidNode(k2);
      const pWire = Math.max(n1.p, n2.p);
      const med = n1.medium !== 'none' ? n1.medium : n2.medium;
      const pot: Potential | undefined =
        pWire > 0.3
          ? med === 'water'
            ? 'WATER_P'
            : med === 'oil'
            ? 'HYD_P'
            : 'AIR_P'
          : n1.isDrain || n2.isDrain
          ? med === 'oil'
            ? 'HYD_T'
            : 'AIR_E'
          : undefined;
      if (pot) {
        terminalPotentials[k1] = [pot];
        terminalPotentials[k2] = [pot];
        energizedWires[w.id] = pot;
      } else {
        terminalPotentials[k1] = [];
        terminalPotentials[k2] = [];
      }
      continue;
    }

    const p1 = Array.from(finalRootPotentials.get(finalUf.find(k1)) ?? []);
    const p2 = Array.from(finalRootPotentials.get(finalUf.find(k2)) ?? []);
    terminalPotentials[k1] = p1;
    terminalPotentials[k2] = p2;

    const live = p1.find((p) => LIVE_AC.includes(p) || p === 'P48' || p === 'P24' || p === 'P12');
    if (live) {
      energizedWires[w.id] = live;
    } else if (p1.includes('N') || p1.includes('N48') || p1.includes('N24') || p1.includes('N12')) {
      energizedWires[w.id] = p1.includes('N')
        ? 'N'
        : p1.includes('N48')
        ? 'N48'
        : p1.includes('N24')
        ? 'N24'
        : 'N12';
    }
  }

  // Evaluate per-wire electrical/thermal physics (current, R(T), resistivity, ΔV, heating, recommended size)
  const compById = new Map<string, CircuitComponent>(components.map((c) => [c.id, c]));
  const wiresRuntime: Record<string, WireSimRuntime> = {};
  for (const w of wires) {
    if (w.wireType === 'pneumatic' || w.wireType === 'hydraulic') continue;
    const tf = compTypeById.get(w.fromComponentId);
    const tt = compTypeById.get(w.toComponentId);
    if (tf && tt && isFluidTerminal(tf, w.fromTerminalId) && isFluidTerminal(tt, w.toTerminalId)) {
      continue;
    }

    const k1 = termKey(w.fromComponentId, w.fromTerminalId);
    const k2 = termKey(w.toComponentId, w.toTerminalId);
    let wireAmps = 0;

    if (distFromSupply.has(k1) && distFromSupply.has(k2)) {
      const d1 = distFromSupply.get(k1)!;
      const d2 = distFromSupply.get(k2)!;
      if (d1 !== d2) {
        const child = d1 > d2 ? k1 : k2;
        const cp = nodePhasors.get(child);
        const pc = parentCountMap.get(child) ?? 1;
        wireAmps = cp ? Math.hypot(cp.re, cp.im) / pc : 0;
      } else {
        const p1 = nodePhasors.get(k1);
        const p2 = nodePhasors.get(k2);
        wireAmps = Math.min(
          p1 ? Math.hypot(p1.re, p1.im) : 0,
          p2 ? Math.hypot(p2.re, p2.im) : 0
        ) * 0.5;
      }
    } else if (distFromReturn.has(k1) && distFromReturn.has(k2)) {
      const d1 = distFromReturn.get(k1)!;
      const d2 = distFromReturn.get(k2)!;
      if (d1 !== d2) {
        const child = d1 > d2 ? k1 : k2;
        const cp = returnPhasors.get(child);
        const pc = returnParentCount.get(child) ?? 1;
        wireAmps = cp ? Math.hypot(cp.re, cp.im) / pc : 0;
      }
    } else if (starBridgeCurrentByRoot.size > 0) {
      const r1 = finalUf.find(k1);
      wireAmps = starBridgeCurrentByRoot.get(r1) ?? 0;
    }

    const spec = inferDefaultWireSpec(w, compById);
    wiresRuntime[w.id] = evaluateWireThermalStep({
      wire: w,
      spec,
      currentAmps: wireAmps,
      prevTempC: prev.wiresRuntime?.[w.id]?.temperatureC,
      dt,
      livePot: energizedWires[w.id],
    });
  }

  return {
    running: true,
    simTimeSeconds: prev.simTimeSeconds + dt,
    terminalPotentials,
    energizedWires,
    shortCircuits,
    components: nextCompRuntime,
    wiresRuntime,
    interactive,
  };
}
