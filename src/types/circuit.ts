import type { PlcBrandId, PlcProgram, PlcRuntimeMemory } from './plc';

export type ComponentCategory =
  | 'power'
  | 'protection'
  | 'contactors'
  | 'timers'
  | 'motors_loads'
  | 'hvac_refrigeration'
  | 'pneumatics'
  | 'hydraulics'
  | 'mechatronics_plc'
  | 'switches_sensors'
  | 'counters_meters';

export type ComponentType =
  | 'supply_3ph'
  | 'supply_1ph'
  | 'supply_dc48'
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
  | 'vfd_inverter'
  | 'servo_drive'
  | 'servo_motor'
  | 'stepper_driver'
  | 'stepper_motor'
  | 'inductor_coil'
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
  // Pneumatics & Hydraulics
  | 'air_compressor'
  | 'air_tank'
  | 'frl_unit'
  | 'hydraulic_pump'
  | 'hydraulic_tank'
  | 'hydraulic_accumulator'
  | 'valve_3_2_sol'
  | 'valve_5_2_sol'
  | 'valve_5_2_dbl'
  | 'valve_4_3_hyd'
  | 'valve_manual'
  | 'flow_control_valve'
  | 'check_valve'
  | 'pressure_relief_valve'
  | 'hydraulic_return_filter'
  | 'pressure_switch'
  | 'pressure_gauge'
  | 'cylinder_single'
  | 'cylinder_double'
  | 'hydraulic_motor'
  | 'water_tank'
  | 'water_pump'
  | 'fire_hose'
  // Mechatronics, PLC, SCADA Screens, Clocks & Computer
  | 'plc_cpu'
  | 'plc_s7_1200_ext'
  | 'plc_logo'
  | 'plc_schneider'
  | 'plc_delta'
  | 'plc_ab'
  | 'plc_eaton'
  | 'hmi_touch'
  | 'digital_display'
  | 'time_clock'
  | 'hour_meter'
  | 'programming_pc'
  | 'burner_flame'
  | 'flame_sensor'
  | 'load_cell'
  | 'diesel_pump'
  | 'air_blower'
  | 'fuel_tank'
  | 'electric_hoist'
  | 'forklift_controller_48v'
  | 'hydraulic_tilt_cyl'
  | 'hydraulic_sideshift_cyl'
  | 'forklift_mast_forks'
  | 'mechanical_gearbox'
  // Switches, Sensors & Meters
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

export type WireType = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'control' | 'pneumatic' | 'hydraulic';

export type Potential =
  | 'L1'
  | 'L2'
  | 'L3'
  | 'N'
  | 'PE'
  | 'P48'
  | 'N48'
  | 'P24'
  | 'N24'
  | 'P12'
  | 'N12'
  | 'AIR_P'
  | 'AIR_E'
  | 'HYD_P'
  | 'HYD_T'
  | 'WATER_P';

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
  coilVoltage?: '220V AC' | '380V AC' | '48V DC' | '24V DC' | '12V DC';
  delaySeconds?: number;
  presetCount?: number;
  tripCurrent?: number;
  ratedAmps?: number; // AC-3 current rating for contactors
  ratedPowerKw?: number;
  setpointTemp?: number;
  lampColor?: 'green' | 'red' | 'amber' | 'blue';
  initialOn?: boolean;
  initialPos?: 0 | 1 | 2;
  loadFactor?: number; // 0.5 to 2.0 for motor/compressor/cylinder load simulation
  capacitanceUf?: number; // for run/start capacitors
  coolSeconds?: number; // for defrost timer cooling phase
  defrostSeconds?: number; // for defrost timer defrost phase
  // Pneumatics & Hydraulics properties
  maxPressureBar?: number;
  setPressureBar?: number;
  flowLpm?: number;
  flowPct?: number; // 10..100% throttle setting
  boreMm?: number; // Cylinder piston bore diameter (mm)
  rodMm?: number; // Cylinder piston rod diameter (mm)
  strokeMm?: number; // Cylinder stroke length (mm)
  crackingBar?: number; // Check valve cracking pressure
  medium?: 'air' | 'oil';
  standaloneSource?: boolean; // Allow air/hydraulic source without electrical feed
  switchMode?: 'nc_high' | 'no_high'; // Pressure switch contact logic
  linkedCylinderTag?: string; // Auto-trigger limit switch/proximity sensor from cylinder stroke
  linkedMotorTag?: string; // Mechanical shaft coupling for centrifugal water pumps (e.g., M1, M2, DSL1)
  initialPressureBar?: number; // Initial static/standby fluid pressure in bar
  triggerAt?: 'extended' | 'retracted';
  // Mechatronics, PLC, Screens, Clocks & Boiler properties
  runMode?: boolean | 'run' | 'stop';
  flameOn?: boolean;
  detected?: boolean;
  gearRatio?: number;
  plcBrand?: PlcBrandId;
  plcProgram?: PlcProgram;
  clockStartHour?: number; // 0..23 for time_clock
  clockStopHour?: number; // 0..23 for time_clock
  clockSpeedMultiplier?: number; // 1x or 3600x accelerated test clock
  displayUnit?: 'V' | 'A' | 'bar' | 'RPM' | '°C' | 'CNT' | 'Hz' | 'kW' | 'g' | 'kg';
  initialHours?: number;
  initialAnalog?: number;
  analogLabel?: string;
  analogUnit?: string;
  analogMin?: number;
  analogMax?: number;
  capacityKg?: number;
  // VFD, Servo, Stepper & Inductor Coil properties
  vfdFreqHz?: number; // Target frequency Hz (5..120)
  accelSec?: number; // Ramp up seconds
  decelSec?: number; // Ramp down seconds
  vfdInputPhase?: '3ph' | '1ph'; // 3-phase 380V or 1-phase 220V input VFD
  targetRpm?: number; // Servo target RPM
  microsteps?: number; // Stepper microstepping (1, 2, 4, 8, 16, 32)
  pulseFreqHz?: number; // Stepper pulse frequency Hz
  stepAngleDeg?: number; // Stepper full step angle (1.8 or 0.9 deg)
  inductanceMh?: number; // Inductor / Choke coil inductance in mH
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

export type ConductorMaterial = 'copper' | 'aluminum';
export type CableInstallationMethod = 'conduit' | 'tray' | 'free_air';

export interface CircuitWire {
  id: string;
  fromComponentId: string;
  fromTerminalId: string;
  toComponentId: string;
  toTerminalId: string;
  wireType: WireType;
  color?: string;
  waypoints?: WirePoint[];
  // Physical & Electrical Cable Simulation Specs
  crossSectionMm2?: number; // Cross-sectional area A (mm²)
  lengthMeters?: number; // Physical run length L (m)
  material?: ConductorMaterial; // Conductor material ('copper' | 'aluminum')
  ambientTempC?: number; // Ambient temperature Ta (°C)
  insulationMaxTempC?: number; // Insulation max rating (PVC 70°C | XLPE 90°C)
  installMethod?: CableInstallationMethod; // Installation method (IEC 60364-5-52)
}

export interface WireSimRuntime {
  currentAmps: number;
  crossSectionMm2: number;
  diameterMm: number;
  lengthMeters: number;
  material: ConductorMaterial;
  resistivity20OhmMm2PerM: number;
  resistivityAtTemp: number;
  alphaPerC: number;
  resistanceOhm: number;
  powerLossWatts: number;
  voltageDropVolts: number;
  voltageDropPct: number;
  temperatureC: number;
  ambientTempC: number;
  insulationMaxTempC: number;
  ampacityAmps: number;
  recommendedMm2: number;
  recommendedDiameterMm: number;
  loadPct: number;
  status: 'normal' | 'warm' | 'overload' | 'critical';
}

export interface InteractiveStates {
  // User-actuated states during simulation
  pressedButtons: Record<string, boolean>; // pushbutton_no, pushbutton_nc, estop_nc
  switches: Record<string, boolean>; // mcb_3p, mcb_1p, limit_switch, proximity_sensor, float_switch, thermostat, hp_lp_switch, manual valves/overrides
  selectorPositions: Record<string, 0 | 1 | 2>; // selector_switch or 4/3 valve manual override: 0=center/off, 1=pos1/A, 2=pos2/B
  trippedManual: Record<string, boolean>; // manual test trip on overload or fuse
  trippedAuto: Record<string, boolean>; // automatic magnetic/thermal trip on breakers or fuses
  hmiBits?: Record<string, boolean>; // Virtual HMI/SCADA M0..M3 bits
  plcForcedInputs?: Record<string, Record<string, boolean>>; // Virtual I0..I5 test toggles inside PLC Ladder Lab
  plcAnalogInputs?: Record<string, number>; // Live AI0 analog values (e.g. Load Cell weight)
}

export interface ComponentSimRuntime {
  energized: boolean;
  active: boolean; // For timers (after delay), counters (count >= preset), sensors, switches
  elapsedSeconds: number;
  count: number;
  prevPulseHigh: boolean;
  temperature: number; // °C for heaters / ambient / cooling units / hydraulic oil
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
  // Pneumatics & Hydraulics live telemetry
  pressureBar?: number; // Primary port pressure (bar)
  pressureBarB?: number; // Secondary port B pressure (bar)
  flowLpm?: number; // Live flow rate (L/min)
  strokePct?: number; // Cylinder extension 0..100% (or Forklift Lift height 0..100%)
  sideShiftPct?: number; // Forklift carriage side-shift 0..100% (50 = centered 0mm)
  tiltPct?: number; // Forklift mast tilt 0..100% (50 = upright 0 deg, 0 = -10 deg back, 100 = +6 deg fwd)
  liftPressureBar?: number;
  shiftPressureBar?: number;
  tiltPressureBar?: number;
  forceKn?: number; // Thrust/pull force (kN)
  valveSpoolPos?: 'center' | 'a' | 'b'; // Active directional valve position
  fluidMedium?: 'air' | 'oil' | 'water' | 'none';
  plcMemory?: PlcRuntimeMemory;
  clockTimeSec?: number;
  displayValueStr?: string;
  // Drive & Motion telemetry
  outputFreqHz?: number;
  dcBusVolts?: number;
  torqueNm?: number;
  stepCount?: number;
  positionDeg?: number;
  reactanceOhm?: number;
  fault?: string;
}

export interface SimulationState {
  running: boolean;
  simTimeSeconds: number;
  terminalPotentials: Record<string, Potential[]>; // key: `${compId}:${termId}`
  energizedWires: Record<string, Potential | 'energized'>;
  wiresRuntime?: Record<string, WireSimRuntime>;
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
