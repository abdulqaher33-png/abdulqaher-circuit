import {
  CircuitComponent,
  CircuitWire,
  ComponentSimRuntime,
  ComponentType,
  Potential,
  SimulationState,
} from '../types/circuit';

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
  P24: { re: 1, im: 0 },
  N24: { re: 0, im: 0 },
  P12: { re: 1, im: 0 },
  N12: { re: 0, im: 0 },
};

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
  rated?: '220V AC' | '380V AC' | '24V DC' | '12V DC',
  strictAcDc: boolean = true
): { ok: boolean; fault?: string } {
  if (measured.volts === 0) return { ok: false };
  const target = rated ?? '220V AC';

  if (!strictAcDc && !rated) {
    // Universal indicator/buzzer without explicit rating accepts 220V AC or 24V/12V DC
    if (measured.volts === 380) {
      return { ok: false, fault: 'جهد مرتفع (380V — يحتاج 220V أو 24V أو 12V)' };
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
  } else if (target === '24V DC') {
    if (measured.kind === 'DC' && measured.volts === 24) return { ok: true };
    if (measured.kind === 'AC') {
      return { ok: false, fault: `جهد AC (${measured.volts}V) على ملف 24V DC!` };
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
  return pots.some((p) => LIVE_AC.includes(p) || p === 'P24' || p === 'P12');
}

function getPhase(pots: Potential[]): Potential | null {
  for (const p of pots) {
    if (LIVE_AC.includes(p)) return p;
  }
  return null;
}

function getHotPotential(pots: Potential[]): Potential | null {
  for (const p of pots) {
    if (LIVE_AC.includes(p) || p === 'P24' || p === 'P12') return p;
  }
  return null;
}

function isCyclicForward(p1: Potential, p2: Potential, p3: Potential): boolean {
  const key = `${p1}-${p2}-${p3}`;
  return key === 'L1-L2-L3' || key === 'L2-L3-L1' || key === 'L3-L1-L2';
}

function detectShortInSet(pots: Set<Potential>): string | null {
  const arr = Array.from(pots).filter((p) => p !== 'PE');
  if (arr.length <= 1) return null;
  const lives = arr.filter((p) => LIVE_AC.includes(p));
  if (lives.length >= 2) {
    return `قصر بين الأطوار (${lives.join(' - ')})`;
  }
  if (lives.length >= 1 && arr.includes('N')) {
    return `قصر كهربائي (${lives[0]} مع التعادل N)`;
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
  const is3ph = type === 'motor_3ph' || type === 'motor_3ph_sd' || type === 'compressor_3ph';
  const kw = Math.max(0.08, ratedPowerKw);
  const eta = is3ph
    ? Math.min(0.92, 0.78 + 0.13 * (1 - Math.exp(-kw / 7.5)))
    : Math.min(0.84, 0.72 + 0.1 * (1 - Math.exp(-kw / 2.2)));
  const ratedCosPhi =
    type === 'compressor_inverter'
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

export function createInitialSimulationState(components: CircuitComponent[]): SimulationState {
  const switches: Record<string, boolean> = {};
  const selectorPositions: Record<string, 0 | 1 | 2> = {};
  const compRuntime: Record<string, ComponentSimRuntime> = {};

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
      c.type === 'defrost_timer'
    ) {
      switches[c.id] = false;
    }
    if (c.type === 'selector_switch') {
      selectorPositions[c.id] = 0;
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
    }
    compRuntime[c.id] = rt;
  }

  return {
    running: false,
    simTimeSeconds: 0,
    terminalPotentials: {},
    energizedWires: {},
    shortCircuits: [],
    components: compRuntime,
    interactive: {
      pressedButtons: {},
      switches,
      selectorPositions,
      trippedManual: {},
      trippedAuto: {},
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

  // Update thermostat & bimetal hysteresis latches before solving
  const thermostatClosed: Record<string, boolean> = {};
  const bimetalClosed: Record<string, boolean> = {};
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

  const solveGraph = () => {
    const uf = new UnionFind();
    const conductiveEdges: [string, string][] = [];

    const connectNodes = (a: string, b: string) => {
      uf.union(a, b);
      conductiveEdges.push([a, b]);
    };

    for (const w of wires) {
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
          if (interactive.switches[c.id]) {
            connectNodes(termKey(c.id, '13'), termKey(c.id, '14'));
          }
          break;
        }
        case 'limit_switch_nc': {
          if (!interactive.switches[c.id]) {
            connectNodes(termKey(c.id, '21'), termKey(c.id, '22'));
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
      if (c.type === 'proximity_sensor' && interactive.switches[c.id]) {
        const pL = Array.from(rootPots.get(uf.find(termKey(c.id, 'L'))) ?? []);
        const pN = Array.from(rootPots.get(uf.find(termKey(c.id, 'N'))) ?? []);
        const measured = measureVoltage(pL, pN);
        if (measured.volts > 0) {
          connectNodes(termKey(c.id, 'L'), termKey(c.id, 'OUT'));
          proxChanged = true;
        }
      }
    }
    if (proxChanged) {
      rootPots = collectPotentials();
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

        if (pU && pV && pW && pU !== pV && pV !== pW && pU !== pW) {
          rt.energized = true;
          rt.active = true;
          rt.appliedVoltage = 380;
          rt.direction = isCyclicForward(pU, pV, pW) ? 'cw' : 'ccw';
          const jammed = load > 1.85;
          const targetRpm = jammed ? 0 : 1500 * (1 - 0.04 * load);
          const tauAcc = 0.35 + 0.055 * kw;
          const alpha = 1 - Math.exp(-dt / tauAcc);
          const nextRpm = prevRpm + (targetRpm - prevRpm) * alpha;
          rt.rpm = nextRpm < 2 ? 0 : Math.round(nextRpm);

          const cosPhi = Number(
            Math.min(0.88, 0.42 + (specs.ratedCosPhi - 0.42) * Math.min(1.2, Math.max(0.25, load))).toFixed(2)
          );
          const slip = Math.max(0.03, (1500 - rt.rpm) / 1500);
          const iSteady = specs.nominalAmps * Math.max(0.38, load * (specs.ratedCosPhi / cosPhi));
          const iInstant = iSteady + (specs.nominalAmps * 5.6 - iSteady) * Math.pow(slip, 1.35);

          rt.currentAmps = Number(iInstant.toFixed(1));
          rt.powerFactor = cosPhi;
          rt.activePowerKw = Number(((Math.sqrt(3) * 380 * rt.currentAmps * cosPhi) / 1000).toFixed(2));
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
        rt.active = powered && Boolean(interactive.switches[c.id]);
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
      case 'limit_switch_no':
      case 'float_switch': {
        rt.active = Boolean(interactive.switches[c.id]);
        break;
      }
      case 'limit_switch_nc': {
        rt.active = !interactive.switches[c.id];
        break;
      }
      case 'selector_switch': {
        const pos = interactive.selectorPositions[c.id] ?? 0;
        rt.active = pos !== 0;
        rt.energized = hasAnyLive(getTermPots(c.id, 'COM'));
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
    } else if (c.type === 'supply_dc24') {
      const k = termKey(c.id, 'P24');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
    } else if (c.type === 'supply_dc12') {
      const k = termKey(c.id, 'P12');
      distFromSupply.set(k, 0);
      bfsQueue.push(k);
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

  for (const node of activeNodes) {
    const p = nodePhasors.get(node);
    if (!p || (Math.abs(p.re) < 1e-6 && Math.abs(p.im) < 1e-6)) continue;
    const d = distFromSupply.get(node)!;
    if (d === 0) continue;
    const parents = (adj.get(node) ?? []).filter((nb) => (distFromSupply.get(nb) ?? Infinity) < d);
    if (parents.length === 0) continue;
    const shareRe = p.re / parents.length;
    const shareIm = p.im / parents.length;
    for (const par of parents) {
      const cur = nodePhasors.get(par) ?? { re: 0, im: 0 };
      nodePhasors.set(par, { re: cur.re + shareRe, im: cur.im + shareIm });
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
          const heatRate = (ratio * ratio - 1) * 20;
          thermal = Math.min(105, thermal + heatRate * dt);
        } else {
          thermal = Math.max(0, thermal - 8 * dt);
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
    }
  }

  // Build terminalPotentials map and energizedWires map
  const terminalPotentials: Record<string, Potential[]> = {};
  const energizedWires: Record<string, Potential | 'energized'> = {};
  for (const w of wires) {
    const k1 = termKey(w.fromComponentId, w.fromTerminalId);
    const k2 = termKey(w.toComponentId, w.toTerminalId);
    const p1 = Array.from(finalRootPotentials.get(finalUf.find(k1)) ?? []);
    const p2 = Array.from(finalRootPotentials.get(finalUf.find(k2)) ?? []);
    terminalPotentials[k1] = p1;
    terminalPotentials[k2] = p2;

    const live = p1.find((p) => LIVE_AC.includes(p) || p === 'P24' || p === 'P12');
    if (live) {
      energizedWires[w.id] = live;
    } else if (p1.includes('N') || p1.includes('N24') || p1.includes('N12')) {
      energizedWires[w.id] = p1.includes('N') ? 'N' : p1.includes('N24') ? 'N24' : 'N12';
    }
  }

  return {
    running: true,
    simTimeSeconds: prev.simTimeSeconds + dt,
    terminalPotentials,
    energizedWires,
    shortCircuits,
    components: nextCompRuntime,
    interactive,
  };
}
