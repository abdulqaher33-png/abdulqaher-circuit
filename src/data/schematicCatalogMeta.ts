import type {
  CircuitComponent,
  CircuitWire,
  ComponentProps,
  ComponentType,
  WireType,
} from '../types/circuit.ts';

export interface CatalogMetaEntry {
  nameAr: string;
  hintEn: string;
  prefix: string;
  width: number;
  height: number;
  terminals: readonly string[];
  defaultProps?: Partial<ComponentProps>;
}

export const SCHEMATIC_CATALOG_META: Record<ComponentType, CatalogMetaEntry> = {
  supply_3ph: {
    nameAr: 'مصدر ثلاثي الطور (380V)',
    hintEn: '3-phase power supply L1,L2,L3,N,PE',
    prefix: 'X',
    width: 200,
    height: 80,
    terminals: ['L1', 'L2', 'L3', 'N', 'PE'],
  },
  supply_1ph: {
    nameAr: 'مصدر أحادي الطور (220V)',
    hintEn: '1-phase AC supply L,N,PE',
    prefix: 'X',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'PE'],
  },
  supply_dc24: {
    nameAr: 'محول تغذية 24V DC',
    hintEn: '24V DC power supply +24V/0V',
    prefix: 'G',
    width: 80,
    height: 80,
    terminals: ['P24', 'N24'],
  },
  supply_dc12: {
    nameAr: 'مصدر تغذية 12V DC',
    hintEn: '12V DC power supply +12V/0V',
    prefix: 'G',
    width: 80,
    height: 80,
    terminals: ['P12', 'N12'],
  },
  supply_dc48: {
    nameAr: 'حزمة بطاريات رافعة 48V DC',
    hintEn: '48V DC forklift traction battery pack +48V/0V',
    prefix: 'GB',
    width: 130,
    height: 80,
    terminals: ['P48', 'N48'],
  },
  mcb_3p: {
    nameAr: 'قاطع رئيسي ثلاثي (MCB 3P)',
    hintEn: '3-pole circuit breaker',
    prefix: 'Q',
    width: 120,
    height: 80,
    terminals: ['1', '3', '5', '2', '4', '6'],
    defaultProps: { initialOn: true, tripCurrent: 25 },
  },
  mcb_1p: {
    nameAr: 'قاطع أحادي (MCB 1P)',
    hintEn: '1-pole circuit breaker',
    prefix: 'Q',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { initialOn: true, tripCurrent: 10 },
  },
  fuse: {
    nameAr: 'فيوز حماية (Fuse)',
    hintEn: 'Protection fuse',
    prefix: 'F',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { tripCurrent: 6 },
  },
  overload_power: {
    nameAr: 'أوفرلود حراري (القدرة)',
    hintEn: 'Thermal overload relay power poles (same tag as overload_nc/no)',
    prefix: 'FR',
    width: 120,
    height: 80,
    terminals: ['1', '3', '5', '2', '4', '6'],
    defaultProps: { tripCurrent: 10 },
  },
  overload_nc: {
    nameAr: 'نقطة أوفرلود مغلقة (95-96)',
    hintEn: 'Overload NC contact 95-96 (same tag as overload_power)',
    prefix: 'FR',
    width: 80,
    height: 80,
    terminals: ['95', '96'],
  },
  overload_no: {
    nameAr: 'نقطة أوفرلود مفتوحة (97-98)',
    hintEn: 'Overload NO alarm contact 97-98 (same tag as overload_power)',
    prefix: 'FR',
    width: 80,
    height: 80,
    terminals: ['97', '98'],
  },
  contactor_coil: {
    nameAr: 'ملف كنتاكتور (A1-A2)',
    hintEn: 'Contactor coil A1-A2 (same tag as contactor_poles & aux)',
    prefix: 'KM',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC' },
  },
  contactor_poles: {
    nameAr: 'أقطاب قدرة الكنتاكتور (3P)',
    hintEn: '3-pole contactor main power contacts 1-2,3-4,5-6 (same tag as coil)',
    prefix: 'KM',
    width: 120,
    height: 80,
    terminals: ['1', '3', '5', '2', '4', '6'],
  },
  relay_coil: {
    nameAr: 'ملف ريلاي تحكم (KA)',
    hintEn: 'Control relay coil A1-A2 (same tag as aux contacts)',
    prefix: 'KA',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC' },
  },
  aux_no: {
    nameAr: 'نقطة مساعدة مفتوحة (NO 13-14)',
    hintEn: 'Auxiliary NO contact 13-14 (latch/interlock, same tag as coil)',
    prefix: 'KM',
    width: 80,
    height: 80,
    terminals: ['13', '14'],
  },
  aux_nc: {
    nameAr: 'نقطة مساعدة مغلقة (NC 21-22)',
    hintEn: 'Auxiliary NC contact 21-22 (interlock, same tag as coil)',
    prefix: 'KM',
    width: 80,
    height: 80,
    terminals: ['21', '22'],
  },
  timer_on: {
    nameAr: 'تايمر تأخير تشغيل (On-Delay)',
    hintEn: 'On-delay timer coil A1-A2 (same tag as timer_no/nc)',
    prefix: 'KT',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC', delaySeconds: 4 },
  },
  timer_off: {
    nameAr: 'تايمر تأخير إيقاف (Off-Delay)',
    hintEn: 'Off-delay timer coil A1-A2 (same tag as timer_no/nc)',
    prefix: 'KT',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC', delaySeconds: 4 },
  },
  timer_no: {
    nameAr: 'نقطة تايمر مفتوحة (67-68)',
    hintEn: 'Timer NO contact 67-68',
    prefix: 'KT',
    width: 80,
    height: 80,
    terminals: ['67', '68'],
  },
  timer_nc: {
    nameAr: 'نقطة تايمر مغلقة (55-56)',
    hintEn: 'Timer NC contact 55-56',
    prefix: 'KT',
    width: 80,
    height: 80,
    terminals: ['55', '56'],
  },
  motor_3ph: {
    nameAr: 'محرك ثلاثي الطور (3-Phase)',
    hintEn: '3-phase induction motor U1,V1,W1',
    prefix: 'M',
    width: 120,
    height: 80,
    terminals: ['U1', 'V1', 'W1'],
    defaultProps: { ratedPowerKw: 4, loadFactor: 1 },
  },
  motor_3ph_sd: {
    nameAr: 'محرك 6 أطراف (نجمة / مثلث)',
    hintEn: 'Star-Delta 6-terminal 3-phase motor',
    prefix: 'M',
    width: 120,
    height: 80,
    terminals: ['U1', 'V1', 'W1', 'W2', 'U2', 'V2'],
    defaultProps: { ratedPowerKw: 11, loadFactor: 1 },
  },
  motor_1ph: {
    nameAr: 'محرك أحادي الطور (220V)',
    hintEn: '1-phase AC motor L,N',
    prefix: 'M',
    width: 80,
    height: 80,
    terminals: ['L', 'N'],
    defaultProps: { ratedPowerKw: 1.5, loadFactor: 1 },
  },
  heater_3ph: {
    nameAr: 'سخان كهربائي ثلاثي الطور',
    hintEn: '3-phase heater U,V,W',
    prefix: 'E',
    width: 120,
    height: 80,
    terminals: ['U', 'V', 'W'],
    defaultProps: { ratedPowerKw: 6 },
  },
  heater_1ph: {
    nameAr: 'سخان كهربائي (220V)',
    hintEn: '1-phase heater 1,2',
    prefix: 'E',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { ratedPowerKw: 2.5 },
  },
  pilot_lamp: {
    nameAr: 'لمبة إشارة / بيان (Lamp)',
    hintEn: 'Pilot indicator lamp X1,X2',
    prefix: 'HL',
    width: 80,
    height: 80,
    terminals: ['X1', 'X2'],
    defaultProps: { lampColor: 'green' },
  },
  buzzer: {
    nameAr: 'جرس إنذار / صافرة',
    hintEn: 'Alarm buzzer/horn X1,X2',
    prefix: 'HA',
    width: 80,
    height: 80,
    terminals: ['X1', 'X2'],
  },
  vfd_inverter: {
    nameAr: 'إنفرتر / مغير سرعة (VFD Inverter)',
    hintEn: 'Variable Frequency Drive L1,L2,L3 -> U,V,W with FWD,REV,COM',
    prefix: 'VFD',
    width: 160,
    height: 120,
    terminals: ['L1', 'L2', 'L3', 'U', 'V', 'W', 'FWD', 'REV', 'COM'],
    defaultProps: { ratedPowerKw: 4, vfdFreqHz: 50, accelSec: 3, decelSec: 3, vfdInputPhase: '3ph' },
  },
  servo_drive: {
    nameAr: 'درايف سيرفو صناعي (AC Servo Drive)',
    hintEn: 'AC Servo Drive L1,N,L3 -> U,V,W,ENC with SON,DIR',
    prefix: 'SD',
    width: 160,
    height: 120,
    terminals: ['L1', 'N', 'L3', 'U', 'V', 'W', 'ENC', 'SON', 'DIR'],
    defaultProps: { ratedPowerKw: 1.5, targetRpm: 1500, coilVoltage: '220V AC' },
  },
  servo_motor: {
    nameAr: 'محرك سيرفو مع إنكودر (Servo Motor)',
    hintEn: 'AC Servo Motor U,V,W,ENC',
    prefix: 'SM',
    width: 160,
    height: 80,
    terminals: ['U', 'V', 'W', 'ENC'],
    defaultProps: { ratedPowerKw: 1.5, loadFactor: 1 },
  },
  stepper_driver: {
    nameAr: 'درايف محرك خطوي (Stepper Driver)',
    hintEn: 'Stepper Driver V+,GND,PUL+,DIR+,ENA+ -> A+,A-,B+,B-',
    prefix: 'STPD',
    width: 160,
    height: 120,
    terminals: ['V+', 'GND', 'PUL+', 'DIR+', 'ENA+', 'A+', 'A-', 'B+', 'B-'],
    defaultProps: { microsteps: 8, pulseFreqHz: 1600, ratedAmps: 3.5 },
  },
  stepper_motor: {
    nameAr: 'محرك خطوي (Stepper Motor NEMA)',
    hintEn: 'Bipolar Stepper Motor A+,A-,B+,B-',
    prefix: 'STP',
    width: 160,
    height: 80,
    terminals: ['A+', 'A-', 'B+', 'B-'],
    defaultProps: { stepAngleDeg: 1.8, ratedAmps: 3.5, loadFactor: 1 },
  },
  inductor_coil: {
    nameAr: 'ملف حثي / خانق تيار (Inductor Coil)',
    hintEn: 'Inductor / Line Reactor Choke Coil 1,2',
    prefix: 'L',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { inductanceMh: 10 },
  },
  compressor_1ph: {
    nameAr: 'ضاغط ترددي/روتاري (C-R-S 220V)',
    hintEn: '1-phase HVAC compressor C,R,S',
    prefix: 'COMP',
    width: 120,
    height: 80,
    terminals: ['C', 'R', 'S'],
    defaultProps: { ratedPowerKw: 1.5, loadFactor: 1 },
  },
  compressor_3ph: {
    nameAr: 'ضاغط سكرول ثلاثي الطور (Scroll 380V)',
    hintEn: '3-phase scroll compressor U1,V1,W1',
    prefix: 'COMP',
    width: 120,
    height: 80,
    terminals: ['U1', 'V1', 'W1'],
    defaultProps: { ratedPowerKw: 5.5, loadFactor: 1 },
  },
  compressor_inverter: {
    nameAr: 'ضاغط إنفرتر متغير السرعة (Inverter)',
    hintEn: 'Inverter compressor L,N,SIG',
    prefix: 'INV',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'SIG'],
    defaultProps: { ratedPowerKw: 2.0, loadFactor: 1 },
  },
  condenser_fan: {
    nameAr: 'مروحة المكثف الخارجية',
    hintEn: 'Condenser fan L,N',
    prefix: 'FM',
    width: 80,
    height: 80,
    terminals: ['L', 'N'],
    defaultProps: { ratedPowerKw: 0.25, loadFactor: 1 },
  },
  evaporator_fan: {
    nameAr: 'مروحة المبخر / البلاور',
    hintEn: 'Evaporator blower fan L,N',
    prefix: 'FE',
    width: 80,
    height: 80,
    terminals: ['L', 'N'],
    defaultProps: { ratedPowerKw: 0.15, loadFactor: 1 },
  },
  run_capacitor: {
    nameAr: 'مكثف تشغيل (Run Capacitor µF)',
    hintEn: 'Run capacitor 1,2',
    prefix: 'CR',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { capacitanceUf: 35 },
  },
  start_capacitor: {
    nameAr: 'مكثف تقويم (Start Capacitor µF)',
    hintEn: 'Start capacitor 1,2',
    prefix: 'CS',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { capacitanceUf: 120 },
  },
  ptc_relay: {
    nameAr: 'ريلاي تقويم ثلاجة (PTC Starter)',
    hintEn: 'PTC start relay 1(R),2(S)',
    prefix: 'KR',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  defrost_timer: {
    nameAr: 'تايمر إذابة الصقيع (Defrost Timer)',
    hintEn: 'Refrigerator defrost timer 3,1,4,2',
    prefix: 'TD',
    width: 120,
    height: 80,
    terminals: ['3', '1', '4', '2'],
    defaultProps: { coolSeconds: 10, defrostSeconds: 5 },
  },
  defrost_heater: {
    nameAr: 'سخان إذابة الصقيع',
    hintEn: 'Defrost heater 1,2',
    prefix: 'ED',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { ratedPowerKw: 0.4 },
  },
  bimetal_thermostat: {
    nameAr: 'ثرموديسك إذابة الصقيع (Bimetal)',
    hintEn: 'Defrost bimetal limit switch 1,2',
    prefix: 'BT',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { setpointTemp: 10 },
  },
  hp_lp_switch: {
    nameAr: 'قاطع الضغط العالي والمنخفض (HP/LP)',
    hintEn: 'HVAC HP/LP pressure switch 1,2',
    prefix: 'KP',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  solenoid_valve: {
    nameAr: 'صمام سولينويد خط السائل',
    hintEn: 'Refrigeration solenoid valve A1,A2',
    prefix: 'YV',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC' },
  },
  four_way_valve: {
    nameAr: 'صمام عاكس الدورة حار/بارد (4-Way)',
    hintEn: 'HVAC 4-way reversing valve A1,A2',
    prefix: 'VR',
    width: 80,
    height: 80,
    terminals: ['A1', 'A2'],
    defaultProps: { coilVoltage: '220V AC' },
  },
  ac_split_unit: {
    nameAr: 'وحدة مكيف سبليت متكاملة',
    hintEn: 'Split AC unit L,N,C',
    prefix: 'AC',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'C'],
    defaultProps: { ratedPowerKw: 2.2, loadFactor: 1 },
  },
  fridge_unit: {
    nameAr: 'وحدة ثلاجة نوفروست',
    hintEn: 'No-frost refrigerator unit L,N,DF',
    prefix: 'REF',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'DF'],
    defaultProps: { ratedPowerKw: 0.35, loadFactor: 1 },
  },
  air_compressor: {
    nameAr: 'ضاغط هواء صناعي (Air Compressor)',
    hintEn: 'Pneumatic air compressor electrical L,N and air port P',
    prefix: 'ACMP',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'P'],
    defaultProps: { ratedPowerKw: 2.2, maxPressureBar: 8, standaloneSource: false },
  },
  air_tank: {
    nameAr: 'خزان هواء مضغوط (Air Receiver)',
    hintEn: 'Pneumatic air tank IN,OUT',
    prefix: 'ATK',
    width: 120,
    height: 80,
    terminals: ['IN', 'OUT'],
    defaultProps: { maxPressureBar: 10, setPressureBar: 6, standaloneSource: false },
  },
  frl_unit: {
    nameAr: 'وحدة خدمة الهواء FRL',
    hintEn: 'Pneumatic filter/regulator/lubricator FRL IN,OUT',
    prefix: 'FRL',
    width: 120,
    height: 80,
    terminals: ['IN', 'OUT'],
    defaultProps: { setPressureBar: 6, standaloneSource: false },
  },
  hydraulic_pump: {
    nameAr: 'مضخة هيدروليك كهربائية',
    hintEn: 'Hydraulic pump electric L,N, suction T, pressure P',
    prefix: 'PMP',
    width: 120,
    height: 80,
    terminals: ['L', 'N', 'T', 'P'],
    defaultProps: { ratedPowerKw: 5.5, maxPressureBar: 160, flowLpm: 25, standaloneSource: false },
  },
  hydraulic_tank: {
    nameAr: 'خزان زيت هيدروليك',
    hintEn: 'Hydraulic oil reservoir OUT(suction),RET(return)',
    prefix: 'HTK',
    width: 120,
    height: 80,
    terminals: ['OUT', 'RET'],
  },
  hydraulic_accumulator: {
    nameAr: 'مُراكم ضغط هيدروليك',
    hintEn: 'Hydraulic accumulator P',
    prefix: 'ACC',
    width: 80,
    height: 80,
    terminals: ['P'],
    defaultProps: { maxPressureBar: 200, setPressureBar: 120 },
  },
  valve_3_2_sol: {
    nameAr: 'صمام نيوماتيك 3/2 بملف كهربائي',
    hintEn: '3/2 solenoid pneumatic valve coil A1,A2 and ports A,P,R',
    prefix: 'YV',
    width: 120,
    height: 80,
    terminals: ['A1', 'A2', 'A', 'P', 'R'],
    defaultProps: { coilVoltage: '24V DC', medium: 'air' },
  },
  valve_5_2_sol: {
    nameAr: 'صمام نيوماتيك 5/2 أحادي الملف',
    hintEn: '5/2 single-solenoid pneumatic valve coil A1,A2 and ports A,B,P,R',
    prefix: 'YV',
    width: 120,
    height: 80,
    terminals: ['A1', 'A2', 'A', 'B', 'P', 'R'],
    defaultProps: { coilVoltage: '24V DC', medium: 'air' },
  },
  valve_5_2_dbl: {
    nameAr: 'صمام نيوماتيك 5/2 مزدوج الملف',
    hintEn: '5/2 double-solenoid valve coils Y1A/Y1B, Y2A/Y2B and ports A,B,P,R',
    prefix: 'YV',
    width: 160,
    height: 80,
    terminals: ['Y1A', 'Y1B', 'A', 'B', 'P', 'R', 'Y2A', 'Y2B'],
    defaultProps: { coilVoltage: '24V DC', medium: 'air' },
  },
  valve_4_3_hyd: {
    nameAr: 'صمام هيدروليك 4/3 مزدوج الملف',
    hintEn: '4/3 hydraulic directional valve coils Y1A/Y1B, Y2A/Y2B and ports A,B,P,T',
    prefix: 'HV',
    width: 160,
    height: 80,
    terminals: ['Y1A', 'Y1B', 'A', 'B', 'P', 'T', 'Y2A', 'Y2B'],
    defaultProps: { coilVoltage: '24V DC', medium: 'oil' },
  },
  valve_manual: {
    nameAr: 'صمام توجيهي يدوي بالذراع (4/2)',
    hintEn: 'Manual lever directional valve ports A,B,P,R',
    prefix: 'HV',
    width: 120,
    height: 80,
    terminals: ['A', 'B', 'P', 'R'],
    defaultProps: { medium: 'air' },
  },
  flow_control_valve: {
    nameAr: 'صمام خانق للتحكم بالسرعة',
    hintEn: 'Flow control throttle valve IN,OUT',
    prefix: 'FC',
    width: 80,
    height: 80,
    terminals: ['OUT', 'IN'],
    defaultProps: { flowPct: 50 },
  },
  check_valve: {
    nameAr: 'صمام عدم رجوع (Check Valve)',
    hintEn: 'Check non-return valve IN,OUT',
    prefix: 'CV',
    width: 80,
    height: 80,
    terminals: ['OUT', 'IN'],
    defaultProps: { crackingBar: 0.5 },
  },
  pressure_relief_valve: {
    nameAr: 'صمام تنفيس / أمان الضغط',
    hintEn: 'Hydraulic pressure relief valve P,T',
    prefix: 'PRV',
    width: 80,
    height: 80,
    terminals: ['P', 'T'],
    defaultProps: { setPressureBar: 140 },
  },
  hydraulic_return_filter: {
    nameAr: 'فلتر زيت خط الراجع',
    hintEn: 'Hydraulic return oil filter IN,OUT',
    prefix: 'FLT',
    width: 80,
    height: 80,
    terminals: ['IN', 'OUT'],
    defaultProps: { medium: 'oil' },
  },
  pressure_switch: {
    nameAr: 'مفتاح / حساس ضغط كهربائي',
    hintEn: 'Pressure switch electric contacts 1,2 and pressure port P',
    prefix: 'PS',
    width: 80,
    height: 80,
    terminals: ['1', '2', 'P'],
    defaultProps: { setPressureBar: 7, switchMode: 'nc_high' },
  },
  pressure_gauge: {
    nameAr: 'ساعة قياس الضغط',
    hintEn: 'Pressure gauge P',
    prefix: 'PG',
    width: 80,
    height: 80,
    terminals: ['P'],
    defaultProps: { maxPressureBar: 16 },
  },
  cylinder_single: {
    nameAr: 'أسطوانة مفردة الفعل بنابض',
    hintEn: 'Single-acting cylinder A',
    prefix: 'CYL',
    width: 140,
    height: 80,
    terminals: ['A'],
    defaultProps: { boreMm: 40, strokeMm: 100, loadFactor: 1 },
  },
  cylinder_double: {
    nameAr: 'أسطوانة مزدوجة الفعل',
    hintEn: 'Double-acting cylinder A(extend),B(retract)',
    prefix: 'CYL',
    width: 160,
    height: 80,
    terminals: ['A', 'B'],
    defaultProps: { boreMm: 50, rodMm: 20, strokeMm: 150, loadFactor: 1 },
  },
  hydraulic_motor: {
    nameAr: 'محرك هيدروليكي ثنائي الاتجاه',
    hintEn: 'Hydraulic motor A,B',
    prefix: 'HM',
    width: 120,
    height: 80,
    terminals: ['A', 'B'],
    defaultProps: { maxPressureBar: 160, flowLpm: 25, loadFactor: 1 },
  },
  water_tank: {
    nameAr: 'خزان مياه الإطفاء',
    hintEn: 'Fire water reservoir OUT',
    prefix: 'WT',
    width: 120,
    height: 100,
    terminals: ['OUT'],
    defaultProps: { initialPressureBar: 7.2 },
  },
  water_pump: {
    nameAr: 'مضخة مياه طرد مركزي',
    hintEn: 'Centrifugal fire water pump IN,OUT',
    prefix: 'P',
    width: 120,
    height: 90,
    terminals: ['IN', 'OUT'],
    defaultProps: { maxPressureBar: 8.6, flowLpm: 2800, linkedMotorTag: 'M1' },
  },
  fire_hose: {
    nameAr: 'خرطوم إطفاء الماء وفوهة الرش',
    hintEn: 'Interactive fire hose & spray valve IN',
    prefix: 'HOSE',
    width: 130,
    height: 90,
    terminals: ['IN'],
    defaultProps: { initialOn: false, flowLpm: 1500 },
  },
  pushbutton_no: {
    nameAr: 'زر تشغيل ضاغط (NO)',
    hintEn: 'Start pushbutton NO 3-4',
    prefix: 'SB',
    width: 80,
    height: 80,
    terminals: ['3', '4'],
  },
  pushbutton_nc: {
    nameAr: 'زر إيقاف ضاغط (NC)',
    hintEn: 'Stop pushbutton NC 1-2',
    prefix: 'SB',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  estop_nc: {
    nameAr: 'زر طوارئ (Emergency Stop)',
    hintEn: 'Emergency stop NC 1-2',
    prefix: 'ES',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  selector_switch: {
    nameAr: 'مفتاح اختيار (Selector 1-0-2)',
    hintEn: '3-position selector switch COM,P1,P2',
    prefix: 'SA',
    width: 80,
    height: 80,
    terminals: ['COM', 'P1', 'P2'],
  },
  limit_switch_no: {
    nameAr: 'مفتاح نهاية شوط (Limit NO)',
    hintEn: 'Limit switch NO 13-14',
    prefix: 'SQ',
    width: 80,
    height: 80,
    terminals: ['13', '14'],
  },
  limit_switch_nc: {
    nameAr: 'مفتاح نهاية شوط (Limit NC)',
    hintEn: 'Limit switch NC 21-22',
    prefix: 'SQ',
    width: 80,
    height: 80,
    terminals: ['21', '22'],
  },
  proximity_sensor: {
    nameAr: 'حساس تقاربي / ضوئي (3-Wire)',
    hintEn: '3-wire proximity sensor L,N,OUT',
    prefix: 'B',
    width: 80,
    height: 80,
    terminals: ['L', 'N', 'OUT'],
  },
  thermostat: {
    nameAr: 'حساس حرارة / ثرموستات',
    hintEn: 'Thermostat switch 1,2',
    prefix: 'ST',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
    defaultProps: { setpointTemp: 75 },
  },
  float_switch: {
    nameAr: 'عوامة مستوى سائل',
    hintEn: 'Float level switch 1,2',
    prefix: 'SL',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  counter: {
    nameAr: 'عداد نبضات رقمي (Counter)',
    hintEn: 'Digital pulse counter A1,CP,A2,R',
    prefix: 'KC',
    width: 80,
    height: 80,
    terminals: ['A1', 'CP', 'A2', 'R'],
    defaultProps: { coilVoltage: '220V AC', presetCount: 5 },
  },
  voltmeter: {
    nameAr: 'فولتميتر قياس الجهد (V)',
    hintEn: 'Voltmeter V1,V2',
    prefix: 'PV',
    width: 80,
    height: 80,
    terminals: ['V1', 'V2'],
  },
  ammeter: {
    nameAr: 'أمبيرميتر قياس التيار (A)',
    hintEn: 'Ammeter 1,2',
    prefix: 'PA',
    width: 80,
    height: 80,
    terminals: ['1', '2'],
  },
  plc_cpu: {
    nameAr: 'PLC سيمنز S7-1200 (CPU 1214C)',
    hintEn: 'Siemens S7-1200 PLC CPU with I0.0..I0.5 and Q0.0..Q0.3',
    prefix: 'PLC',
    width: 180,
    height: 120,
    terminals: ['L+', 'M', 'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', '1L', 'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3'],
    defaultProps: { runMode: true, plcBrand: 'siemens_s7_1200' },
  },
  plc_s7_1200_ext: {
    nameAr: 'PLC سيمنز S7-1200 + توسعة 12 مخرج DO',
    hintEn: 'Siemens S7-1200 PLC CPU with 6DI and 12DO (Q0.0..Q1.3)',
    prefix: 'PLC',
    width: 340,
    height: 120,
    terminals: [
      'L+',
      'M',
      'I0.0',
      'I0.1',
      'I0.2',
      'I0.3',
      'I0.4',
      'I0.5',
      '1L',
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
    ],
    defaultProps: { runMode: true, plcBrand: 'siemens_s7_1200' },
  },
  plc_logo: {
    nameAr: 'PLC سيمنز LOGO! 8 (شاشة مدمجة)',
    hintEn: 'Siemens LOGO! 8 smart relay I1..I6 and Q1..Q4',
    prefix: 'LOGO',
    width: 160,
    height: 110,
    terminals: ['L+', 'M', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', '1L', 'Q1', 'Q2', 'Q3', 'Q4'],
    defaultProps: { runMode: true, plcBrand: 'siemens_logo_8' },
  },
  plc_schneider: {
    nameAr: 'PLC شنايدر موديكون M221',
    hintEn: 'Schneider Modicon M221 PLC I0.0..I0.5 and Q0.0..Q0.3',
    prefix: 'M221',
    width: 180,
    height: 120,
    terminals: ['L+', 'M', 'I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', '1L', 'Q0.0', 'Q0.1', 'Q0.2', 'Q0.3'],
    defaultProps: { runMode: true, plcBrand: 'schneider_m221' },
  },
  plc_delta: {
    nameAr: 'PLC دلتا DVP / ميتسوبيشي FX3U',
    hintEn: 'Delta DVP / Mitsubishi FX3U PLC X0..X5 and Y0..Y3',
    prefix: 'DVP',
    width: 170,
    height: 120,
    terminals: ['L+', 'M', 'X0', 'X1', 'X2', 'X3', 'X4', 'X5', '1L', 'Y0', 'Y1', 'Y2', 'Y3'],
    defaultProps: { runMode: true, plcBrand: 'delta_dvp_fx' },
  },
  plc_ab: {
    nameAr: 'PLC ألين برادلي Micro850',
    hintEn: 'Allen-Bradley Micro850 PLC IN0..IN5 and OUT0..OUT3',
    prefix: 'AB',
    width: 180,
    height: 120,
    terminals: ['L+', 'M', 'IN0', 'IN1', 'IN2', 'IN3', 'IN4', 'IN5', '1L', 'OUT0', 'OUT1', 'OUT2', 'OUT3'],
    defaultProps: { runMode: true, plcBrand: 'ab_micro850' },
  },
  plc_eaton: {
    nameAr: 'PLC إيتون إيزي (Eaton easyE4)',
    hintEn: 'Eaton easyE4 Smart Relay I1..I6 and Q1..Q4',
    prefix: 'EATON',
    width: 170,
    height: 120,
    terminals: ['L+', 'M', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', '1L', 'Q1', 'Q2', 'Q3', 'Q4'],
    defaultProps: { runMode: true, plcBrand: 'eaton_easy' },
  },
  hmi_touch: {
    nameAr: 'شاشة لمسية صناعية HMI',
    hintEn: 'Human Machine Interface touch panel',
    prefix: 'HMI',
    width: 150,
    height: 100,
    terminals: ['24V+', '0V', 'ETH'],
  },
  digital_display: {
    nameAr: 'شاشة عرض رقمية للوحة (Panel Display)',
    hintEn: 'Digital LED/OLED panel display L,N,IN+,IN-',
    prefix: 'DSP',
    width: 110,
    height: 80,
    terminals: ['L', 'N', 'IN+', 'IN-'],
    defaultProps: { displayUnit: 'V' },
  },
  time_clock: {
    nameAr: 'ساعة توقيت مبرمجة (Digital Time Switch)',
    hintEn: 'Programmable digital time clock L,N,COM,NO,NC',
    prefix: 'CLK',
    width: 100,
    height: 100,
    terminals: ['L', 'N', 'COM', 'NO', 'NC'],
    defaultProps: { clockStartHour: 8, clockStopHour: 17, clockSpeedMultiplier: 3600 },
  },
  hour_meter: {
    nameAr: 'ساعة تشغيل وعقارب تناظرية (Analog Clock)',
    hintEn: 'Panel analog clock & runtime hour meter A1,A2',
    prefix: 'HMTR',
    width: 90,
    height: 90,
    terminals: ['A1', 'A2'],
  },
  programming_pc: {
    nameAr: 'كمبيوتر برمجة و SCADA (Engineering PC)',
    hintEn: 'Engineering & SCADA PC workstation ETH,USB',
    prefix: 'PC',
    width: 130,
    height: 95,
    terminals: ['ETH', 'USB'],
  },
  burner_flame: {
    nameAr: 'شعلة احتراق الغلاية (Burner)',
    hintEn: 'Industrial boiler burner flame unit',
    prefix: 'BURN',
    width: 160,
    height: 110,
    terminals: ['L', 'N', 'IGN', 'FLAME_IN', 'FUEL_IN', 'AIR_IN'],
  },
  flame_sensor: {
    nameAr: 'حساس كشف اللهب (Flame Detector)',
    hintEn: 'Optical flame sensor detector',
    prefix: 'FS',
    width: 90,
    height: 70,
    terminals: ['V+', 'GND', 'SIG'],
  },
  load_cell: {
    nameAr: 'حساس خلية وزن صناعية (Load Cell)',
    hintEn: 'Strain gauge force/weight transducer +EXC, -EXC, +SIG, -SIG',
    prefix: 'LC',
    width: 100,
    height: 70,
    terminals: ['EXC+', 'EXC-', 'SIG+', 'SIG-'],
  },
  diesel_pump: {
    nameAr: 'مضخة وقود ديزل',
    hintEn: 'Diesel fuel feed pump motor',
    prefix: 'P_DSL',
    width: 120,
    height: 90,
    terminals: ['U', 'V', 'W', 'IN_FUEL', 'OUT_FUEL'],
  },
  air_blower: {
    nameAr: 'مروحة هواء الاحتراق (Blower)',
    hintEn: 'Combustion forced draft blower fan',
    prefix: 'BLOW',
    width: 110,
    height: 90,
    terminals: ['U', 'V', 'W', 'AIR_OUT'],
  },
  fuel_tank: {
    nameAr: 'خزان وقود ديزل رئيسي',
    hintEn: 'Fuel storage tank with level switches',
    prefix: 'TANK',
    width: 120,
    height: 100,
    terminals: ['SUPPLY', 'RETURN', 'LVL_HI', 'LVL_LO'],
  },
  electric_hoist: {
    nameAr: 'رافعة ونش كهربائية شوكية (Hoist)',
    hintEn: 'Electric hoist/crane motor with brake',
    prefix: 'HOIST',
    width: 160,
    height: 120,
    terminals: ['U', 'V', 'W', 'PE', 'BRK1', 'BRK2'],
  },
  forklift_controller_48v: {
    nameAr: 'كمبيوتر تحكم الرافعة 48V (Toyota SAS)',
    hintEn: 'Toyota 48V Forklift SAS controller ECU',
    prefix: 'ECU',
    width: 180,
    height: 120,
    terminals: ['B+', 'B-', 'KEY', 'PEDAL', 'DEADMAN', 'ESTOP', 'PUMP_OUT', 'LIFT_VALVE', 'TILT_FWD', 'TILT_REV'],
  },
  hydraulic_tilt_cyl: {
    nameAr: 'أسطوانة إمالة صاري الرافعة (Tilt Cyl)',
    hintEn: 'Forklift mast tilt hydraulic cylinder',
    prefix: 'CYL_T',
    width: 160,
    height: 80,
    terminals: ['A', 'B'],
  },
  hydraulic_sideshift_cyl: {
    nameAr: 'أسطوانة إزاحة جانبية للسكاكين (Side-Shift)',
    hintEn: 'Forklift side-shift hydraulic cylinder',
    prefix: 'CYL_S',
    width: 160,
    height: 80,
    terminals: ['A', 'B'],
  },
  forklift_mast_forks: {
    nameAr: 'صاري وسكاكين الرفع الشوكية (3 محاور)',
    hintEn: 'Toyota forklift 3-axis mast & forks assembly',
    prefix: 'FORK',
    width: 340,
    height: 290,
    terminals: ['LA', 'LB', 'SA', 'SB', 'TA', 'TB'],
  },
  mechanical_gearbox: {
    nameAr: 'صندوق تروس ميكانيكي حلزوني (تجميع ميكانزم)',
    hintEn: '3-phase helical gearbox assembly U,V,W',
    prefix: 'GBX',
    width: 180,
    height: 140,
    terminals: ['U', 'V', 'W'],
    defaultProps: { ratedPowerKw: 5.5, gearRatio: 7.5, loadFactor: 1 },
  },
};

export const VALID_COMPONENT_TYPES = Object.keys(SCHEMATIC_CATALOG_META) as ComponentType[];

export const VALID_WIRE_TYPES: readonly WireType[] = [
  'L1',
  'L2',
  'L3',
  'N',
  'PE',
  'control',
  'pneumatic',
  'hydraulic',
];

export interface AnalyzedSchematicResult {
  titleAr: string;
  domain: 'electrical' | 'hvac' | 'pneumatic' | 'hydraulic' | 'mixed';
  summaryAr: string;
  warnings: string[];
  components: CircuitComponent[];
  wires: CircuitWire[];
}

interface RawAnalyzedComponent {
  id?: unknown;
  type?: unknown;
  tag?: unknown;
  label?: unknown;
  x?: unknown;
  y?: unknown;
  rotation?: unknown;
  coilVoltage?: unknown;
  ratedPowerKw?: unknown;
  delaySeconds?: unknown;
  tripCurrent?: unknown;
  setPressureBar?: unknown;
  maxPressureBar?: unknown;
  lampColor?: unknown;
  linkedCylinderTag?: unknown;
  triggerAt?: unknown;
  standaloneSource?: unknown;
}

interface RawAnalyzedWire {
  fromComponentId?: unknown;
  fromTerminalId?: unknown;
  toComponentId?: unknown;
  toTerminalId?: unknown;
  wireType?: unknown;
}

function snap20(val: number): number {
  return Math.round(val / 20) * 20;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

const VALID_ROTATIONS = new Set([0, 90, 180, 270]);
const VALID_COIL_VOLTAGES = new Set(['220V AC', '380V AC', '24V DC', '12V DC']);
const VALID_LAMP_COLORS = new Set(['green', 'red', 'amber', 'blue']);

export function sanitizeAnalyzedSchematic(raw: unknown): AnalyzedSchematicResult {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawComps = Array.isArray(obj.components) ? (obj.components as RawAnalyzedComponent[]) : [];
  const rawWires = Array.isArray(obj.wires) ? (obj.wires as RawAnalyzedWire[]) : [];
  const rawWarnings = Array.isArray(obj.warnings) ? obj.warnings : [];

  const titleAr =
    typeof obj.titleAr === 'string' && obj.titleAr.trim()
      ? obj.titleAr.trim().slice(0, 80)
      : 'مخطط مستخرج من الصورة';

  const domain =
    obj.domain === 'electrical' ||
    obj.domain === 'hvac' ||
    obj.domain === 'pneumatic' ||
    obj.domain === 'hydraulic' ||
    obj.domain === 'mixed'
      ? obj.domain
      : 'mixed';

  const summaryAr =
    typeof obj.summaryAr === 'string' && obj.summaryAr.trim()
      ? obj.summaryAr.trim().slice(0, 600)
      : 'تم تحليل الصورة وتحويل العناصر والتوصيلات إلى مخطط تفاعلي.';

  const warnings: string[] = rawWarnings
    .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    .slice(0, 8)
    .map((w) => w.trim().slice(0, 200));

  const typeSet = new Set<string>(VALID_COMPONENT_TYPES);
  const wireTypeSet = new Set<string>(VALID_WIRE_TYPES);

  const idRemap = new Map<string, string>();
  const usedIds = new Set<string>();
  const components: CircuitComponent[] = [];
  const occupiedCenters: Array<{ x: number; y: number }> = [];

  rawComps.slice(0, 60).forEach((rc, idx) => {
    if (!rc || typeof rc !== 'object') return;
    const rawType = typeof rc.type === 'string' ? rc.type.trim() : '';
    if (!typeSet.has(rawType)) return;
    const compType = rawType as ComponentType;
    const meta = SCHEMATIC_CATALOG_META[compType];

    const origId = typeof rc.id === 'string' && rc.id.trim() ? rc.id.trim() : `c_${idx + 1}`;
    let finalId = `scan_${idx + 1}_${origId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'part'}`;
    while (usedIds.has(finalId)) {
      finalId = `${finalId}_x`;
    }
    usedIds.add(finalId);
    if (!idRemap.has(origId)) {
      idRemap.set(origId, finalId);
    }

    const rawTag = typeof rc.tag === 'string' && rc.tag.trim() ? rc.tag.trim().slice(0, 16) : `${meta.prefix}${idx + 1}`;
    const rawLabel =
      typeof rc.label === 'string' && rc.label.trim()
        ? rc.label.trim().slice(0, 50)
        : meta.nameAr.split(' (')[0];

    let x = typeof rc.x === 'number' && Number.isFinite(rc.x) ? snap20(clamp(rc.x, 80, 1800)) : 140 + (idx % 6) * 180;
    let y = typeof rc.y === 'number' && Number.isFinite(rc.y) ? snap20(clamp(rc.y, 80, 1200)) : 120 + Math.floor(idx / 6) * 160;

    // Prevent exact overlapping centers
    for (let attempt = 0; attempt < 16; attempt++) {
      const overlaps = occupiedCenters.some((pt) => Math.abs(pt.x - x) < 75 && Math.abs(pt.y - y) < 75);
      if (!overlaps) break;
      x = snap20(x + 100);
      if (x > 1600) {
        x = 140;
        y = snap20(y + 120);
      }
    }
    occupiedCenters.push({ x, y });

    const rotation =
      typeof rc.rotation === 'number' && VALID_ROTATIONS.has(rc.rotation)
        ? (rc.rotation as 0 | 90 | 180 | 270)
        : 0;

    const props: ComponentProps = { ...(meta.defaultProps ?? {}) };
    if (typeof rc.coilVoltage === 'string' && VALID_COIL_VOLTAGES.has(rc.coilVoltage)) {
      props.coilVoltage = rc.coilVoltage as ComponentProps['coilVoltage'];
    }
    if (typeof rc.ratedPowerKw === 'number' && Number.isFinite(rc.ratedPowerKw) && rc.ratedPowerKw > 0 && rc.ratedPowerKw <= 1000) {
      props.ratedPowerKw = Number(rc.ratedPowerKw.toFixed(2));
    }
    if (typeof rc.delaySeconds === 'number' && Number.isFinite(rc.delaySeconds) && rc.delaySeconds > 0 && rc.delaySeconds <= 3600) {
      props.delaySeconds = Number(rc.delaySeconds.toFixed(1));
    }
    if (typeof rc.tripCurrent === 'number' && Number.isFinite(rc.tripCurrent) && rc.tripCurrent > 0 && rc.tripCurrent <= 2000) {
      props.tripCurrent = Number(rc.tripCurrent.toFixed(1));
    }
    if (typeof rc.setPressureBar === 'number' && Number.isFinite(rc.setPressureBar) && rc.setPressureBar >= 0 && rc.setPressureBar <= 400) {
      props.setPressureBar = Number(rc.setPressureBar.toFixed(1));
    }
    if (typeof rc.maxPressureBar === 'number' && Number.isFinite(rc.maxPressureBar) && rc.maxPressureBar > 0 && rc.maxPressureBar <= 400) {
      props.maxPressureBar = Number(rc.maxPressureBar.toFixed(1));
    }
    if (typeof rc.lampColor === 'string' && VALID_LAMP_COLORS.has(rc.lampColor)) {
      props.lampColor = rc.lampColor as ComponentProps['lampColor'];
    }
    if (typeof rc.linkedCylinderTag === 'string' && rc.linkedCylinderTag.trim()) {
      props.linkedCylinderTag = rc.linkedCylinderTag.trim().slice(0, 16);
    }
    if (rc.triggerAt === 'extended' || rc.triggerAt === 'retracted') {
      props.triggerAt = rc.triggerAt;
    }
    if (typeof rc.standaloneSource === 'boolean') {
      props.standaloneSource = rc.standaloneSource;
    }

    components.push({
      id: finalId,
      type: compType,
      tag: rawTag,
      label: rawLabel,
      x,
      y,
      rotation,
      props,
    });
  });

  const compById = new Map(components.map((c) => [c.id, c]));
  const seenWirePairs = new Set<string>();
  const wires: CircuitWire[] = [];

  rawWires.slice(0, 180).forEach((rw, idx) => {
    if (!rw || typeof rw !== 'object') return;
    const rawFrom = typeof rw.fromComponentId === 'string' ? rw.fromComponentId.trim() : '';
    const rawTo = typeof rw.toComponentId === 'string' ? rw.toComponentId.trim() : '';
    const fromId = idRemap.get(rawFrom) ?? (compById.has(rawFrom) ? rawFrom : '');
    const toId = idRemap.get(rawTo) ?? (compById.has(rawTo) ? rawTo : '');
    if (!fromId || !toId) return;

    const fromComp = compById.get(fromId);
    const toComp = compById.get(toId);
    if (!fromComp || !toComp) return;

    const fromTerm = typeof rw.fromTerminalId === 'string' ? rw.fromTerminalId.trim() : '';
    const toTerm = typeof rw.toTerminalId === 'string' ? rw.toTerminalId.trim() : '';
    if (fromId === toId && fromTerm === toTerm) return;

    const fromMeta = SCHEMATIC_CATALOG_META[fromComp.type];
    const toMeta = SCHEMATIC_CATALOG_META[toComp.type];
    if (!fromMeta.terminals.includes(fromTerm) || !toMeta.terminals.includes(toTerm)) return;

    const keyA = `${fromId}:${fromTerm}->${toId}:${toTerm}`;
    const keyB = `${toId}:${toTerm}->${fromId}:${fromTerm}`;
    if (seenWirePairs.has(keyA) || seenWirePairs.has(keyB)) return;
    seenWirePairs.add(keyA);

    const wireType: WireType =
      typeof rw.wireType === 'string' && wireTypeSet.has(rw.wireType)
        ? (rw.wireType as WireType)
        : 'control';

    wires.push({
      id: `scan_w_${idx + 1}`,
      fromComponentId: fromId,
      fromTerminalId: fromTerm,
      toComponentId: toId,
      toTerminalId: toTerm,
      wireType,
    });
  });

  return {
    titleAr,
    domain,
    summaryAr,
    warnings,
    components,
    wires,
  };
}
