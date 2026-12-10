import { WireType } from '../types/circuit';

export interface DistinctWireOption {
  id: string;
  label: string;
  color: string;
  wireType: WireType;
  desc: string;
  dotClass: string;
}

export const DISTINCT_WIRE_OPTIONS: DistinctWireOption[] = [
  {
    id: 'red',
    label: 'أحمر (+24V / تحكم)',
    color: '#dc2626',
    wireType: 'control',
    desc: 'تغذية موجبة +24V DC أو خط إشارة تحكم حار',
    dotClass: 'bg-red-600',
  },
  {
    id: 'blue',
    label: 'أزرق (N / محايد)',
    color: '#2563eb',
    wireType: 'N',
    desc: 'خط التعادل (Neutral) أو سالب الدائرة',
    dotClass: 'bg-blue-600',
  },
  {
    id: 'black',
    label: 'أسود (0V / فاز)',
    color: '#1e293b',
    wireType: 'control',
    desc: 'خط سالب 0V DC أو خط طور أسود رئيسي',
    dotClass: 'bg-slate-900',
  },
  {
    id: 'brown',
    label: 'بني (L1)',
    color: '#9a3412',
    wireType: 'L1',
    desc: 'خط الطور الأول L1 ثلاثي الأطوار',
    dotClass: 'bg-amber-800',
  },
  {
    id: 'sky',
    label: 'سماوي (L2)',
    color: '#0284c7',
    wireType: 'L2',
    desc: 'خط الطور الثاني L2 ثلاثي الأطوار',
    dotClass: 'bg-sky-600',
  },
  {
    id: 'violet',
    label: 'بنفسجي (L3)',
    color: '#7c3aed',
    wireType: 'L3',
    desc: 'خط الطور الثالث L3 ثلاثي الأطوار',
    dotClass: 'bg-violet-600',
  },
  {
    id: 'green',
    label: 'أخضر (PE / أرضي)',
    color: '#16a34a',
    wireType: 'PE',
    desc: 'خط التأريض والحماية الأرضية PE',
    dotClass: 'bg-green-600',
  },
  {
    id: 'cyan',
    label: 'تركواز (نيوماتيك هواء)',
    color: '#06b6d4',
    wireType: 'pneumatic',
    desc: 'خرطوم هواء مضغوط نيوماتيك',
    dotClass: 'bg-cyan-500',
  },
  {
    id: 'orange',
    label: 'برتقالي (هيدروليك زيت)',
    color: '#ea580c',
    wireType: 'hydraulic',
    desc: 'خرطوم هيدروليك لضغط الزيت',
    dotClass: 'bg-orange-600',
  },
  {
    id: 'yellow',
    label: 'أصفر (سلامة وإنترلوك)',
    color: '#eab308',
    wireType: 'control',
    desc: 'دوائر السلامة، الطوارئ والإنترلوك الميكانيكي',
    dotClass: 'bg-yellow-500',
  },
  {
    id: 'gray',
    label: 'رمادي (تحكم عام)',
    color: '#64748b',
    wireType: 'control',
    desc: 'خطوط إشارة وربط تلامسات التايمر والريلاي',
    dotClass: 'bg-slate-500',
  },
  {
    id: 'pink',
    label: 'وردي (حساسات خاصة)',
    color: '#db2777',
    wireType: 'control',
    desc: 'تغذية وإشارة الحساسات الإلكترونية الخاصة',
    dotClass: 'bg-pink-600',
  },
];

export const DEFAULT_WIRE_COLORS: Record<WireType, string> = {
  L1: '#9a3412',
  L2: '#0284c7',
  L3: '#7c3aed',
  N: '#2563eb',
  PE: '#16a34a',
  control: '#dc2626',
  pneumatic: '#06b6d4',
  hydraulic: '#ea580c',
};
