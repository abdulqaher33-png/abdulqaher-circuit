import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Search,
  X,
  Scale,
  Ruler,
  Thermometer,
  Gauge,
  Zap,
  Wind,
  Clock,
  Compass,
  HardDrive,
  Flame,
  Wrench,
  Square,
  Box,
  Activity,
} from 'lucide-react';

interface UnitConverterModalProps {
  open: boolean;
  onClose: () => void;
}

interface UnitDef {
  id: string;
  symbol: string;
  nameAr: string;
  /** Factor to convert 1 unit -> base unit (for linear units) */
  factor?: number;
  /** Custom non-linear conversion to base unit (e.g., Temperature -> Kelvin) */
  toBase?: (val: number) => number;
  /** Custom non-linear conversion from base unit */
  fromBase?: (base: number) => number;
}

interface UnitCategory {
  id: string;
  nameAr: string;
  group: 'عامة وهندسية' | 'تكييف وضغط وحرارة' | 'كهرباء وميكانيكا';
  icon: React.ReactNode;
  defaultFrom: string;
  defaultTo: string;
  noteAr?: string;
  units: UnitDef[];
}

const AWG_REFERENCE = [
  { awg: 'AWG 18', mm2: '0.82 mm²' },
  { awg: 'AWG 16', mm2: '1.31 mm²' },
  { awg: 'AWG 14', mm2: '2.08 mm²' },
  { awg: 'AWG 12', mm2: '3.31 mm²' },
  { awg: 'AWG 10', mm2: '5.26 mm²' },
  { awg: 'AWG 8', mm2: '8.37 mm²' },
  { awg: 'AWG 6', mm2: '13.3 mm²' },
  { awg: 'AWG 4', mm2: '21.2 mm²' },
  { awg: 'AWG 2', mm2: '33.6 mm²' },
  { awg: 'AWG 1/0', mm2: '53.5 mm²' },
];

const CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    nameAr: 'الطول والمسافة',
    group: 'عامة وهندسية',
    icon: <Ruler className="w-4 h-4" />,
    defaultFrom: 'm',
    defaultTo: 'in',
    units: [
      { id: 'um', symbol: 'μm', nameAr: 'ميكرومتر', factor: 1e-6 },
      { id: 'mm', symbol: 'mm', nameAr: 'مليمتر', factor: 0.001 },
      { id: 'cm', symbol: 'cm', nameAr: 'سنتيمتر', factor: 0.01 },
      { id: 'm', symbol: 'm', nameAr: 'متر', factor: 1 },
      { id: 'km', symbol: 'km', nameAr: 'كيلومتر', factor: 1000 },
      { id: 'in', symbol: 'in', nameAr: 'بوصة (إنش)', factor: 0.0254 },
      { id: 'ft', symbol: 'ft', nameAr: 'قدم', factor: 0.3048 },
      { id: 'yd', symbol: 'yd', nameAr: 'ياردة', factor: 0.9144 },
      { id: 'mi', symbol: 'mi', nameAr: 'ميل', factor: 1609.344 },
      { id: 'nmi', symbol: 'nmi', nameAr: 'ميل بحري', factor: 1852 },
    ],
  },
  {
    id: 'area',
    nameAr: 'المساحة ومقطع السلك',
    group: 'عامة وهندسية',
    icon: <Square className="w-4 h-4" />,
    defaultFrom: 'mm2',
    defaultTo: 'in2',
    noteAr: 'لتحويل مقاطع الكابلات المترية (mm²) إلى إنش مربع أو المساحات المعمارية.',
    units: [
      { id: 'mm2', symbol: 'mm²', nameAr: 'مليمتر مربع', factor: 1e-6 },
      { id: 'cm2', symbol: 'cm²', nameAr: 'سنتيمتر مربع', factor: 1e-4 },
      { id: 'm2', symbol: 'm²', nameAr: 'متر مربع', factor: 1 },
      { id: 'ha', symbol: 'ha', nameAr: 'هكتار', factor: 10000 },
      { id: 'km2', symbol: 'km²', nameAr: 'كيلومتر مربع', factor: 1e6 },
      { id: 'in2', symbol: 'in²', nameAr: 'إنش مربع', factor: 0.00064516 },
      { id: 'ft2', symbol: 'ft²', nameAr: 'قدم مربع', factor: 0.09290304 },
      { id: 'yd2', symbol: 'yd²', nameAr: 'ياردة مربعة', factor: 0.83612736 },
      { id: 'acre', symbol: 'acre', nameAr: 'إيكر (فدان إنجليزي)', factor: 4046.8564224 },
    ],
  },
  {
    id: 'volume',
    nameAr: 'الحجم والسعة',
    group: 'عامة وهندسية',
    icon: <Box className="w-4 h-4" />,
    defaultFrom: 'L',
    defaultTo: 'gal_us',
    units: [
      { id: 'mL', symbol: 'mL', nameAr: 'مليلتر (cm³)', factor: 0.001 },
      { id: 'L', symbol: 'L', nameAr: 'لتر', factor: 1 },
      { id: 'm3', symbol: 'm³', nameAr: 'متر مكعب', factor: 1000 },
      { id: 'in3', symbol: 'in³', nameAr: 'إنش مكعب', factor: 0.016387064 },
      { id: 'ft3', symbol: 'ft³', nameAr: 'قدم مكعب', factor: 28.316846592 },
      { id: 'gal_us', symbol: 'gal (US)', nameAr: 'جالون أمريكي', factor: 3.785411784 },
      { id: 'gal_uk', symbol: 'gal (UK)', nameAr: 'جالون إمبراطوري', factor: 4.54609 },
      { id: 'bbl', symbol: 'bbl', nameAr: 'برميل قياسي', factor: 158.987294928 },
    ],
  },
  {
    id: 'mass',
    nameAr: 'الكتلة والوزن',
    group: 'عامة وهندسية',
    icon: <Scale className="w-4 h-4" />,
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', symbol: 'mg', nameAr: 'ملليغرام', factor: 1e-6 },
      { id: 'g', symbol: 'g', nameAr: 'غرام', factor: 0.001 },
      { id: 'kg', symbol: 'kg', nameAr: 'كيلوغرام', factor: 1 },
      { id: 't', symbol: 't', nameAr: 'طن متري', factor: 1000 },
      { id: 'oz', symbol: 'oz', nameAr: 'أونصة', factor: 0.028349523125 },
      { id: 'lb', symbol: 'lb', nameAr: 'باوند (رطل)', factor: 0.45359237 },
    ],
  },
  {
    id: 'temperature',
    nameAr: 'درجة الحرارة',
    group: 'تكييف وضغط وحرارة',
    icon: <Thermometer className="w-4 h-4" />,
    defaultFrom: 'C',
    defaultTo: 'F',
    units: [
      {
        id: 'C',
        symbol: '°C',
        nameAr: 'درجة مئوية (سيلسيوس)',
        toBase: (v) => v + 273.15,
        fromBase: (k) => k - 273.15,
      },
      {
        id: 'F',
        symbol: '°F',
        nameAr: 'فهرنهايت',
        toBase: (v) => ((v - 32) * 5) / 9 + 273.15,
        fromBase: (k) => ((k - 273.15) * 9) / 5 + 32,
      },
      {
        id: 'K',
        symbol: 'K',
        nameAr: 'كلفن',
        toBase: (v) => v,
        fromBase: (k) => k,
      },
      {
        id: 'R',
        symbol: '°R',
        nameAr: 'رانكين',
        toBase: (v) => (v * 5) / 9,
        fromBase: (k) => (k * 9) / 5,
      },
    ],
  },
  {
    id: 'pressure',
    nameAr: 'الضغط',
    group: 'تكييف وضغط وحرارة',
    icon: <Gauge className="w-4 h-4" />,
    defaultFrom: 'bar',
    defaultTo: 'psi',
    noteAr: 'مثالي لعدادات الفريون، أنظمة النيوماتيك (الهواء)، ومضخات الهيدروليك.',
    units: [
      { id: 'Pa', symbol: 'Pa', nameAr: 'باسكال', factor: 1 },
      { id: 'kPa', symbol: 'kPa', nameAr: 'كيلوباسكال', factor: 1000 },
      { id: 'MPa', symbol: 'MPa', nameAr: 'ميجاباسكال', factor: 1e6 },
      { id: 'mbar', symbol: 'mbar', nameAr: 'ملي بار', factor: 100 },
      { id: 'bar', symbol: 'bar', nameAr: 'بار', factor: 100000 },
      { id: 'psi', symbol: 'psi', nameAr: 'رطل/إنش² (PSI)', factor: 6894.757293168 },
      { id: 'atm', symbol: 'atm', nameAr: 'ضغط جوي قياسي', factor: 101325 },
      { id: 'kgf_cm2', symbol: 'kgf/cm²', nameAr: 'كجم قوة/سم²', factor: 98066.5 },
      { id: 'mmHg', symbol: 'mmHg', nameAr: 'مليمتر زئبق', factor: 133.322387415 },
      { id: 'inH2O', symbol: 'inH₂O', nameAr: 'بوصة ماء', factor: 249.08891 },
    ],
  },
  {
    id: 'power',
    nameAr: 'القدرة والتبريد',
    group: 'تكييف وضغط وحرارة',
    icon: <Zap className="w-4 h-4" />,
    defaultFrom: 'TR',
    defaultTo: 'BTUh',
    noteAr: '1 طن تبريد = 12,000 BTU/h ≈ 3.517 kW (قدرة تبريدية).',
    units: [
      { id: 'W', symbol: 'W', nameAr: 'واط', factor: 1 },
      { id: 'kW', symbol: 'kW', nameAr: 'كيلوواط', factor: 1000 },
      { id: 'MW', symbol: 'MW', nameAr: 'ميجاواط', factor: 1e6 },
      { id: 'HP', symbol: 'HP', nameAr: 'حصان ميكانيكي (745.7W)', factor: 745.699871582 },
      { id: 'PS', symbol: 'PS', nameAr: 'حصان متري (735.5W)', factor: 735.49875 },
      { id: 'BTUh', symbol: 'BTU/h', nameAr: 'وحدة حرارية/ساعة', factor: 0.29307107017 },
      { id: 'TR', symbol: 'TR', nameAr: 'طن تبريد (Ton)', factor: 3516.852842 },
      { id: 'kcal_h', symbol: 'kcal/h', nameAr: 'كيلو كالوري/ساعة', factor: 1.163 },
      { id: 'ft_lbf_s', symbol: 'ft·lbf/s', nameAr: 'قدم·رطل/ثانية', factor: 1.355817948 },
    ],
  },
  {
    id: 'energy',
    nameAr: 'الطاقة والشغل',
    group: 'تكييف وضغط وحرارة',
    icon: <Flame className="w-4 h-4" />,
    defaultFrom: 'kWh',
    defaultTo: 'kJ',
    units: [
      { id: 'J', symbol: 'J', nameAr: 'جول', factor: 1 },
      { id: 'kJ', symbol: 'kJ', nameAr: 'كيلوجول', factor: 1000 },
      { id: 'MJ', symbol: 'MJ', nameAr: 'ميجاجول', factor: 1e6 },
      { id: 'Wh', symbol: 'Wh', nameAr: 'واط·ساعة', factor: 3600 },
      { id: 'kWh', symbol: 'kWh', nameAr: 'كيلوواط·ساعة', factor: 3600000 },
      { id: 'cal', symbol: 'cal', nameAr: 'سعرة حرارية', factor: 4.184 },
      { id: 'kcal', symbol: 'kcal', nameAr: 'كيلوكالوري', factor: 4184 },
      { id: 'BTU', symbol: 'BTU', nameAr: 'وحدة حرارية بريطانية', factor: 1055.05585262 },
    ],
  },
  {
    id: 'flow',
    nameAr: 'التدفق (هواء وسوائل)',
    group: 'تكييف وضغط وحرارة',
    icon: <Wind className="w-4 h-4" />,
    defaultFrom: 'CFM',
    defaultTo: 'm3_h',
    units: [
      { id: 'L_s', symbol: 'L/s', nameAr: 'لتر/ثانية', factor: 1 },
      { id: 'L_min', symbol: 'L/min', nameAr: 'لتر/دقيقة (LPM)', factor: 1 / 60 },
      { id: 'm3_h', symbol: 'm³/h', nameAr: 'متر مكعب/ساعة', factor: 1000 / 3600 },
      { id: 'm3_s', symbol: 'm³/s', nameAr: 'متر مكعب/ثانية', factor: 1000 },
      { id: 'CFM', symbol: 'CFM', nameAr: 'قدم مكعب/دقيقة', factor: 0.4719474432 },
      { id: 'GPM', symbol: 'GPM', nameAr: 'جالون أمريكي/دقيقة', factor: 3.785411784 / 60 },
    ],
  },
  {
    id: 'speed',
    nameAr: 'السرعة',
    group: 'عامة وهندسية',
    icon: <Activity className="w-4 h-4" />,
    defaultFrom: 'km_h',
    defaultTo: 'm_s',
    units: [
      { id: 'm_s', symbol: 'm/s', nameAr: 'متر/ثانية', factor: 1 },
      { id: 'km_h', symbol: 'km/h', nameAr: 'كيلومتر/ساعة', factor: 1 / 3.6 },
      { id: 'fpm', symbol: 'ft/min', nameAr: 'قدم/دقيقة (FPM)', factor: 0.3048 / 60 },
      { id: 'mph', symbol: 'mph', nameAr: 'ميل/ساعة', factor: 1609.344 / 3600 },
      { id: 'knot', symbol: 'kn', nameAr: 'عقدة بحرية', factor: 1852 / 3600 },
    ],
  },
  {
    id: 'force',
    nameAr: 'القوة',
    group: 'كهرباء وميكانيكا',
    icon: <Wrench className="w-4 h-4" />,
    defaultFrom: 'kN',
    defaultTo: 'kgf',
    units: [
      { id: 'dyn', symbol: 'dyn', nameAr: 'داين', factor: 1e-5 },
      { id: 'N', symbol: 'N', nameAr: 'نيوتن', factor: 1 },
      { id: 'kN', symbol: 'kN', nameAr: 'كيلونيوتن', factor: 1000 },
      { id: 'kgf', symbol: 'kgf', nameAr: 'كيلوغرام قوة', factor: 9.80665 },
      { id: 'lbf', symbol: 'lbf', nameAr: 'باوند قوة', factor: 4.44822161526 },
    ],
  },
  {
    id: 'torque',
    nameAr: 'العزم',
    group: 'كهرباء وميكانيكا',
    icon: <Wrench className="w-4 h-4" />,
    defaultFrom: 'Nm',
    defaultTo: 'lbfft',
    units: [
      { id: 'Nm', symbol: 'N·m', nameAr: 'نيوتن·متر', factor: 1 },
      { id: 'kNm', symbol: 'kN·m', nameAr: 'كيلونيوتن·متر', factor: 1000 },
      { id: 'kgfm', symbol: 'kgf·m', nameAr: 'كيلوغرام·متر', factor: 9.80665 },
      { id: 'lbfft', symbol: 'lbf·ft', nameAr: 'رطل·قدم', factor: 1.3558179483 },
      { id: 'lbfin', symbol: 'lbf·in', nameAr: 'رطل·بوصة', factor: 0.112984829 },
    ],
  },
  {
    id: 'voltage',
    nameAr: 'الجهد الكهربائي',
    group: 'كهرباء وميكانيكا',
    icon: <Zap className="w-4 h-4" />,
    defaultFrom: 'kV',
    defaultTo: 'V',
    units: [
      { id: 'uV', symbol: 'μV', nameAr: 'ميكروفولت', factor: 1e-6 },
      { id: 'mV', symbol: 'mV', nameAr: 'ملليفولت', factor: 0.001 },
      { id: 'V', symbol: 'V', nameAr: 'فولت', factor: 1 },
      { id: 'kV', symbol: 'kV', nameAr: 'كيلوفولت', factor: 1000 },
      { id: 'MV', symbol: 'MV', nameAr: 'ميجافولت', factor: 1e6 },
    ],
  },
  {
    id: 'current',
    nameAr: 'شدة التيار الكهربائي',
    group: 'كهرباء وميكانيكا',
    icon: <Zap className="w-4 h-4" />,
    defaultFrom: 'A',
    defaultTo: 'mA',
    units: [
      { id: 'uA', symbol: 'μA', nameAr: 'ميكروأمبير', factor: 1e-6 },
      { id: 'mA', symbol: 'mA', nameAr: 'مللي أمبير', factor: 0.001 },
      { id: 'A', symbol: 'A', nameAr: 'أمبير', factor: 1 },
      { id: 'kA', symbol: 'kA', nameAr: 'كيلوأمبير', factor: 1000 },
    ],
  },
  {
    id: 'resistance',
    nameAr: 'المقاومة الكهربائية',
    group: 'كهرباء وميكانيكا',
    icon: <Zap className="w-4 h-4" />,
    defaultFrom: 'kOhm',
    defaultTo: 'Ohm',
    units: [
      { id: 'mOhm', symbol: 'mΩ', nameAr: 'مللي أوم', factor: 0.001 },
      { id: 'Ohm', symbol: 'Ω', nameAr: 'أوم', factor: 1 },
      { id: 'kOhm', symbol: 'kΩ', nameAr: 'كيلو أوم', factor: 1000 },
      { id: 'MOhm', symbol: 'MΩ', nameAr: 'ميجا أوم', factor: 1e6 },
    ],
  },
  {
    id: 'capacitance',
    nameAr: 'السعة الكهربائية (المكثفات)',
    group: 'كهرباء وميكانيكا',
    icon: <Zap className="w-4 h-4" />,
    defaultFrom: 'uF',
    defaultTo: 'nF',
    units: [
      { id: 'pF', symbol: 'pF', nameAr: 'بيكو فاراد', factor: 1e-12 },
      { id: 'nF', symbol: 'nF', nameAr: 'نانو فاراد', factor: 1e-9 },
      { id: 'uF', symbol: 'μF', nameAr: 'ميكرو فاراد', factor: 1e-6 },
      { id: 'mF', symbol: 'mF', nameAr: 'مللي فاراد', factor: 0.001 },
      { id: 'F', symbol: 'F', nameAr: 'فاراد', factor: 1 },
    ],
  },
  {
    id: 'frequency',
    nameAr: 'التردد والدوران',
    group: 'كهرباء وميكانيكا',
    icon: <Activity className="w-4 h-4" />,
    defaultFrom: 'Hz',
    defaultTo: 'RPM',
    units: [
      { id: 'Hz', symbol: 'Hz', nameAr: 'هرتز (دورة/ثانية)', factor: 1 },
      { id: 'kHz', symbol: 'kHz', nameAr: 'كيلوهرتز', factor: 1000 },
      { id: 'MHz', symbol: 'MHz', nameAr: 'ميجاهرتز', factor: 1e6 },
      { id: 'RPM', symbol: 'RPM', nameAr: 'دورة/دقيقة (RPM)', factor: 1 / 60 },
      { id: 'rad_s', symbol: 'rad/s', nameAr: 'راديان/ثانية', factor: 1 / (2 * Math.PI) },
    ],
  },
  {
    id: 'time',
    nameAr: 'الزمن والوقت',
    group: 'عامة وهندسية',
    icon: <Clock className="w-4 h-4" />,
    defaultFrom: 'h',
    defaultTo: 's',
    units: [
      { id: 'ms', symbol: 'ms', nameAr: 'مللي ثانية', factor: 0.001 },
      { id: 's', symbol: 's', nameAr: 'ثانية', factor: 1 },
      { id: 'min', symbol: 'min', nameAr: 'دقيقة', factor: 60 },
      { id: 'h', symbol: 'h', nameAr: 'ساعة', factor: 3600 },
      { id: 'day', symbol: 'day', nameAr: 'يوم', factor: 86400 },
      { id: 'week', symbol: 'wk', nameAr: 'أسبوع', factor: 604800 },
      { id: 'year', symbol: 'yr', nameAr: 'سنة (365.25 يوم)', factor: 31557600 },
    ],
  },
  {
    id: 'angle',
    nameAr: 'الزوايا',
    group: 'عامة وهندسية',
    icon: <Compass className="w-4 h-4" />,
    defaultFrom: 'deg',
    defaultTo: 'rad',
    units: [
      { id: 'deg', symbol: '°', nameAr: 'درجة', factor: 1 },
      { id: 'rad', symbol: 'rad', nameAr: 'راديان', factor: 180 / Math.PI },
      { id: 'grad', symbol: 'grad', nameAr: 'جراديان', factor: 0.9 },
      { id: 'rev', symbol: 'rev', nameAr: 'دورة كاملة', factor: 360 },
    ],
  },
  {
    id: 'data',
    nameAr: 'حجم البيانات الرقمية',
    group: 'عامة وهندسية',
    icon: <HardDrive className="w-4 h-4" />,
    defaultFrom: 'MB',
    defaultTo: 'KB',
    noteAr: 'مبني على النظام الثنائي القياسي (1 KB = 1024 B).',
    units: [
      { id: 'bit', symbol: 'bit', nameAr: 'بت', factor: 0.125 },
      { id: 'B', symbol: 'B', nameAr: 'بايت', factor: 1 },
      { id: 'KB', symbol: 'KB', nameAr: 'كيلوبايت', factor: 1024 },
      { id: 'MB', symbol: 'MB', nameAr: 'ميجابايت', factor: 1024 ** 2 },
      { id: 'GB', symbol: 'GB', nameAr: 'جيجابايت', factor: 1024 ** 3 },
      { id: 'TB', symbol: 'TB', nameAr: 'تيرابايت', factor: 1024 ** 4 },
    ],
  },
];

function convertUnit(value: number, from: UnitDef, to: UnitDef): number {
  if (!Number.isFinite(value)) return NaN;
  if (from.id === to.id) return value;

  const baseVal =
    from.toBase !== undefined ? from.toBase(value) : value * (from.factor ?? 1);

  return to.fromBase !== undefined ? to.fromBase(baseVal) : baseVal / (to.factor ?? 1);
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e9 || (abs > 0 && abs < 1e-6)) {
    return n.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const rounded = Number(n.toPrecision(8));
  return rounded.toLocaleString('en-US', { maximumFractionDigits: 8 });
}

export const UnitConverterModal: React.FC<UnitConverterModalProps> = ({ open, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCatId, setActiveCatId] = useState<string>('pressure');
  const [inputText, setInputText] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('bar');
  const [toUnitId, setToUnitId] = useState<string>('psi');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (cat) =>
        cat.nameAr.toLowerCase().includes(q) ||
        cat.units.some(
          (u) =>
            u.nameAr.toLowerCase().includes(q) ||
            u.symbol.toLowerCase().includes(q) ||
            u.id.toLowerCase().includes(q)
        )
    );
  }, [searchQuery]);

  const activeCategory = useMemo(
    () =>
      CATEGORIES.find((c) => c.id === activeCatId) ??
      filteredCategories[0] ??
      CATEGORIES[0],
    [activeCatId, filteredCategories]
  );

  const fromUnit = useMemo(
    () =>
      activeCategory.units.find((u) => u.id === fromUnitId) ??
      activeCategory.units[0],
    [activeCategory, fromUnitId]
  );

  const toUnit = useMemo(
    () =>
      activeCategory.units.find((u) => u.id === toUnitId) ??
      activeCategory.units[1] ??
      activeCategory.units[0],
    [activeCategory, toUnitId]
  );

  const numericValue = useMemo(() => {
    const parsed = parseFloat(inputText);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [inputText]);

  const primaryResult = useMemo(
    () => convertUnit(numericValue, fromUnit, toUnit),
    [numericValue, fromUnit, toUnit]
  );

  const unitOneReference = useMemo(
    () => convertUnit(1, fromUnit, toUnit),
    [fromUnit, toUnit]
  );

  const allConverted = useMemo(
    () =>
      activeCategory.units.map((u) => ({
        unit: u,
        value: convertUnit(numericValue, fromUnit, u),
      })),
    [activeCategory, numericValue, fromUnit]
  );

  if (!open) return null;

  const selectCategory = (cat: UnitCategory) => {
    setActiveCatId(cat.id);
    setFromUnitId(cat.defaultFrom);
    setToUnitId(cat.defaultTo);
  };

  const handleSwap = () => {
    const prevFrom = fromUnit.id;
    const prevTo = toUnit.id;
    setFromUnitId(prevTo);
    setToUnitId(prevFrom);
  };

  const handleCopy = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-5xl max-h-[92dvh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                حاسبة التحويل الشاملة لوحدات القياس
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                تحويل فوري ودقيق لجميع الوحدات الهندسية والكهربائية والميكانيكية والعامة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Categories Sidebar */}
          <div className="md:w-64 shrink-0 border-b md:border-b-0 md:border-l border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 flex flex-col max-h-52 md:max-h-none">
            <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن وحدة أو فئة (psi, بار, واط...)"
                  className="w-full pr-8 pl-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="p-2 overflow-y-auto flex md:flex-col gap-1.5 md:gap-1 flex-wrap md:flex-nowrap">
              {filteredCategories.length === 0 ? (
                <div className="p-3 text-xs text-slate-400 text-center w-full">
                  لا توجد فئة مطابقة للبحث.
                </div>
              ) : (
                filteredCategories.map((cat) => {
                  const isActive = activeCategory.id === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => selectCategory(cat)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-right shrink-0 md:w-full cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <span className={isActive ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}>
                        {cat.icon}
                      </span>
                      <span className="truncate">{cat.nameAr}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Converter Workspace */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* Active Category Title & Note */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-indigo-600 dark:text-indigo-400">{activeCategory.icon}</span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeCategory.nameAr}
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {activeCategory.units.length} وحدة قياس متاحة
              </span>
            </div>

            {activeCategory.noteAr && (
              <div className="px-3.5 py-2 rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-xs text-indigo-800 dark:text-indigo-300">
                {activeCategory.noteAr}
              </div>
            )}

            {/* Primary Dual Conversion Box */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                {/* FROM */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    القيمة والوحدة (من):
                  </label>
                  <input
                    type="number"
                    step="any"
                    dir="ltr"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    className="w-full px-3 py-2 text-base font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    placeholder="أدخل القيمة"
                  />
                  <select
                    value={fromUnit.id}
                    onChange={(e) => setFromUnitId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  >
                    {activeCategory.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nameAr} ({u.symbol})
                      </option>
                    ))}
                  </select>
                </div>

                {/* SWAP */}
                <div className="flex justify-center pb-1">
                  <button
                    type="button"
                    onClick={handleSwap}
                    title="تبديل الوحدتين"
                    className="w-10 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-400 text-indigo-600 dark:text-indigo-400 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>

                {/* TO */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    النتيجة المحوّلة (إلى):
                  </label>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900">
                    <span
                      dir="ltr"
                      className="flex-1 text-base font-mono tabular-nums font-bold text-indigo-700 dark:text-indigo-300 truncate"
                    >
                      {formatNumber(primaryResult)}
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      {toUnit.symbol}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy('main', formatNumber(primaryResult).replace(/,/g, ''))}
                      title="نسخ النتيجة"
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-600 cursor-pointer shrink-0"
                    >
                      {copiedId === 'main' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <select
                    value={toUnit.id}
                    onChange={(e) => setToUnitId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  >
                    {activeCategory.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.nameAr} ({u.symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Exact Relation Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <span dir="ltr" className="font-mono">
                  1 {fromUnit.symbol} = {formatNumber(unitOneReference)} {toUnit.symbol}
                </span>
                <div className="flex items-center gap-1.5">
                  {['1', '10', '100', '1000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInputText(preset)}
                      className={`px-2 py-0.5 rounded border text-[11px] font-mono cursor-pointer transition-colors ${
                        inputText === preset
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* All Units Live Comparison Grid */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                التحويل الفوري إلى جميع وحدات {activeCategory.nameAr}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {allConverted.map(({ unit, value }) => {
                  const isTarget = unit.id === toUnit.id;
                  const isSource = unit.id === fromUnit.id;
                  const cleanStr = formatNumber(value).replace(/,/g, '');
                  return (
                    <div
                      key={unit.id}
                      onClick={() => setToUnitId(unit.id)}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isTarget
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                          : isSource
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {unit.nameAr}
                        </div>
                        <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">
                          {unit.symbol}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          dir="ltr"
                          className="text-xs sm:text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100"
                        >
                          {formatNumber(value)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopy(unit.id, cleanStr);
                          }}
                          title="نسخ"
                          className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-600 cursor-pointer"
                        >
                          {copiedId === unit.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Extra AWG Reference Table inside Area category */}
            {activeCategory.id === 'area' && (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  جدول مرجعي سريع: مقاطع الأسلاك الأمريكية (AWG) مقابل المليمتر المربع (mm²)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {AWG_REFERENCE.map((item) => (
                    <div
                      key={item.awg}
                      className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-[11px] font-mono"
                    >
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {item.awg}
                      </span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                        {item.mm2}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
