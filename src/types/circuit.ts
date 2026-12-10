export type ComponentCategory =
  | 'power'
  | 'protection'
  | 'contactors'
  | 'timers'
  | 'motors_loads'
  | 'hvac_refrigeration'
  | 'switches_sensors'
  | 'counters_meters';

export type ComponentType =
  | 'supply_3ph'
  | 'supply_1ph'
  | 'supply_dc24'
  | 'supply_dc12'
  | 'mcb_3p'
  | 'mcb_1p'
  | 'fuse'
  | 'overload_power'
  | 'overload_nc'
  | 'overload_no'
  | 'contactor_coil'
  | 'contactor_poles'
  | 'relay_coil'
  | 'aux_no'
  | 'aux_nc'
  | 'timer_on'
  | 'timer_off'
  | 'timer_no'
  | 'timer_nc'
  | 'motor_3ph'
  | 'motor_3ph_sd'
  | 'motor_1ph'
  | 'heater_3ph'
  | 'heater_1ph'
  | 'pilot_lamp'
  | 'buzzer'
  | 'compressor_1ph'
  | 'compressor_3ph'
  | 'compressor_inverter'
  | 'condenser_fan'
  | 'evaporator_fan'
  | 'run_capacitor'
  | 'start_capacitor'
  | 'ptc_relay'
  | 'defrost_timer'
  | 'defrost_heater'
  | 'bimetal_thermostat'
  | 'hp_lp_switch'
  | 'solenoid_valve'
  | 'four_way_valve'
  | 'ac_split_unit'
  | 'fridge_unit'
  | 'pushbutton_no'
  | 'pushbutton_nc'
  | 'estop_nc'
  | 'selector_switch'
  | 'limit_switch_no'
  | 'limit_switch_nc'
  | 'proximity_sensor'
  | 'thermostat'
  | 'float_switch'
  | 'counter'
  | 'voltmeter'
  | 'ammeter';

export type WireType = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'control';

export type Potential = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'P24' | 'N24' | 'P12' | 'N12';

export interface TerminalDef {
  id: string;
  label: string;
  dx: number;
  dy: number;
}

export interface ComponentDefinition {
  type: ComponentType;
  nameAr: string;
  nameEn: string;
  category: ComponentCategory;
  defaultTagPrefix: string;
  width: number;
  height: number;
  terminals: TerminalDef[];
  descriptionAr: string;
  defaultProps: ComponentProps;
}

export interface ComponentProps {
  coilVoltage?: '220V AC' | '380V AC' | '24V DC' | '12V DC';
  delaySeconds?: number;
  presetCount?: number;
  tripCurrent?: number;
  ratedPowerKw?: number;
  setpointTemp?: number;
  lampColor?: 'green' | 'red' | 'amber' | 'blue';
  initialOn?: boolean;
  loadFactor?: number; // 0.5 to 2.0 for motor/compressor load simulation
  capacitanceUf?: number; // for run/start capacitors
  coolSeconds?: number; // for defrost timer cooling phase
  defrostSeconds?: number; // for defrost timer defrost phase
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  tag: string;
  label: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  props: ComponentProps;
}

export interface WirePoint {
  x: number;
  y: number;
}

export interface CircuitWire {
  id: string;
  fromComponentId: string;
  fromTerminalId: string;
  toComponentId: string;
  toTerminalId: string;
  wireType: WireType;
  waypoints?: WirePoint[];
}

export interface InteractiveStates {
  // User-actuated states during simulation
  pressedButtons: Record<string, boolean>; // pushbutton_no, pushbutton_nc, estop_nc
  switches: Record<string, boolean>; // mcb_3p, mcb_1p, limit_switch, proximity_sensor, float_switch, thermostat, hp_lp_switch, defrost_timer manual advance
  selectorPositions: Record<string, 0 | 1 | 2>; // selector_switch: 0=off, 1=pos1, 2=pos2
  trippedManual: Record<string, boolean>; // manual test trip on overload or fuse
  trippedAuto: Record<string, boolean>; // automatic magnetic/thermal trip on breakers or fuses
}

export interface ComponentSimRuntime {
  energized: boolean;
  active: boolean; // For timers (after delay), counters (count >= preset), sensors, switches
  elapsedSeconds: number;
  count: number;
  prevPulseHigh: boolean;
  temperature: number; // °C for heaters / ambient / cooling units
  currentAmps: number;
  voltageReadout: number;
  appliedVoltage?: number;
  rpm?: number;
  powerFactor?: number;
  activePowerKw?: number;
  thermalLoadPct?: number;
  startElapsed?: number;
  hysteresisLatched?: boolean;
  defrostMode?: 'cool' | 'defrost';
  direction?: 'cw' | 'ccw' | 'none';
  windingMode?: 'star' | 'delta' | 'none';
  fault?: string;
}

export interface SimulationState {
  running: boolean;
  simTimeSeconds: number;
  terminalPotentials: Record<string, Potential[]>; // key: `${compId}:${termId}`
  energizedWires: Record<string, Potential | 'energized'>;
  shortCircuits: string[]; // Human-readable fault messages
  components: Record<string, ComponentSimRuntime>;
  interactive: InteractiveStates;
}

export interface CircuitProject {
  id: string;
  name: string;
  author: string;
  updatedAt: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export interface CircuitTemplate {
  id: string;
  titleAr: string;
  subtitleAr: string;
  categoryAr: string;
  descriptionAr: string;
  components: CircuitComponent[];
  wires: CircuitWire[];
}
