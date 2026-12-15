export type BearingCategory =
  | 'deep_groove_600'
  | 'deep_groove_6000'
  | 'deep_groove_6200'
  | 'deep_groove_6300'
  | 'deep_groove_6400'
  | 'thin_section'
  | 'tapered_roller'
  | 'spherical_roller'
  | 'cylindrical_roller'
  | 'angular_double'
  | 'thrust_ball'
  | 'pillow_uc';

export interface BearingSpec {
  code: string;
  category: BearingCategory;
  typeAr: string;
  seriesLabel: string;
  d: number; // Inner bore diameter (mm)
  D: number; // Outer diameter (mm)
  B: number; // Width / thickness (mm)
  dynamicLoadKn: number; // Basic dynamic load rating C (kN)
  staticLoadKn: number; // Basic static load rating C0 (kN)
  maxRpmGrease: number;
  massKg: number;
  rollingType: 'ball' | 'tapered' | 'spherical' | 'cylindrical' | 'thrust';
}

export interface DecodedSuffix {
  token: string;
  meaningAr: string;
}

export const BEARING_CATEGORY_LABELS: Record<BearingCategory, string> = {
  deep_groove_600: 'بيرنج كروي مصغر (سلسلة 600)',
  deep_groove_6000: 'بيرنج كروي عميق خفيف جداً (سلسلة 6000)',
  deep_groove_6200: 'بيرنج كروي عميق خفيف (سلسلة 6200)',
  deep_groove_6300: 'بيرنج كروي عميق متوسط (سلسلة 6300)',
  deep_groove_6400: 'بيرنج كروي عميق ثقيل (سلسلة 6400)',
  thin_section: 'بيرنج قطاع نحيف (سلسلة 6800 / 6900 / 16000)',
  tapered_roller: 'بيرنج بكر مخروطي (سلسلة 30200 / 32200)',
  spherical_roller: 'بيرنج بكر برميلي ذاتي المحاذاة (22200 / 22300)',
  cylindrical_roller: 'بيرنج بكر أسطواني (NU 200 / NU 300)',
  angular_double: 'بيرنج مزدوج مائل التلامس (3200 / 3300)',
  thrust_ball: 'بيرنج دفع محوري كروي (51100 / 51200)',
  pillow_uc: 'بيرنج كرسي/محور بمسامير تثبيت (UC 200)',
};

// Comprehensive ISO Standard Bearing Dimension Database (d x D x B in mm)
export const BEARINGS_CATALOG: BearingSpec[] = [
  // === 600 Miniature Series ===
  { code: '607', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '60x', d: 7, D: 19, B: 6, dynamicLoadKn: 2.34, staticLoadKn: 0.95, maxRpmGrease: 36000, massKg: 0.008, rollingType: 'ball' },
  { code: '608', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر (قياسي)', seriesLabel: '60x', d: 8, D: 22, B: 7, dynamicLoadKn: 3.45, staticLoadKn: 1.37, maxRpmGrease: 34000, massKg: 0.012, rollingType: 'ball' },
  { code: '609', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '60x', d: 9, D: 24, B: 7, dynamicLoadKn: 3.9, staticLoadKn: 1.66, maxRpmGrease: 32000, massKg: 0.014, rollingType: 'ball' },
  { code: '623', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 3, D: 10, B: 4, dynamicLoadKn: 0.54, staticLoadKn: 0.18, maxRpmGrease: 60000, massKg: 0.002, rollingType: 'ball' },
  { code: '624', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 4, D: 13, B: 5, dynamicLoadKn: 0.94, staticLoadKn: 0.29, maxRpmGrease: 53000, massKg: 0.003, rollingType: 'ball' },
  { code: '625', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 5, D: 16, B: 5, dynamicLoadKn: 1.14, staticLoadKn: 0.38, maxRpmGrease: 48000, massKg: 0.005, rollingType: 'ball' },
  { code: '626', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 6, D: 19, B: 6, dynamicLoadKn: 2.34, staticLoadKn: 0.95, maxRpmGrease: 40000, massKg: 0.008, rollingType: 'ball' },
  { code: '627', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 7, D: 22, B: 7, dynamicLoadKn: 3.45, staticLoadKn: 1.37, maxRpmGrease: 36000, massKg: 0.013, rollingType: 'ball' },
  { code: '628', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 8, D: 24, B: 8, dynamicLoadKn: 3.9, staticLoadKn: 1.66, maxRpmGrease: 34000, massKg: 0.017, rollingType: 'ball' },
  { code: '629', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '62x', d: 9, D: 26, B: 8, dynamicLoadKn: 4.75, staticLoadKn: 1.96, maxRpmGrease: 30000, massKg: 0.02, rollingType: 'ball' },
  { code: '635', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '63x', d: 5, D: 19, B: 6, dynamicLoadKn: 2.34, staticLoadKn: 0.95, maxRpmGrease: 40000, massKg: 0.009, rollingType: 'ball' },
  { code: '688', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي نحيف مصغر', seriesLabel: '68x', d: 8, D: 16, B: 5, dynamicLoadKn: 1.25, staticLoadKn: 0.59, maxRpmGrease: 43000, massKg: 0.004, rollingType: 'ball' },
  { code: '698', category: 'deep_groove_600', typeAr: 'رولمان بلي كروي مصغر', seriesLabel: '69x', d: 8, D: 19, B: 6, dynamicLoadKn: 2.24, staticLoadKn: 0.91, maxRpmGrease: 38000, massKg: 0.007, rollingType: 'ball' },

  // === 6000 Series (Extra-Light Deep Groove) ===
  { code: '6000', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 10, D: 26, B: 8, dynamicLoadKn: 4.75, staticLoadKn: 1.96, maxRpmGrease: 30000, massKg: 0.019, rollingType: 'ball' },
  { code: '6001', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 12, D: 28, B: 8, dynamicLoadKn: 5.4, staticLoadKn: 2.36, maxRpmGrease: 26000, massKg: 0.022, rollingType: 'ball' },
  { code: '6002', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 15, D: 32, B: 9, dynamicLoadKn: 5.85, staticLoadKn: 2.85, maxRpmGrease: 22000, massKg: 0.03, rollingType: 'ball' },
  { code: '6003', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 17, D: 35, B: 10, dynamicLoadKn: 6.37, staticLoadKn: 3.25, maxRpmGrease: 20000, massKg: 0.039, rollingType: 'ball' },
  { code: '6004', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 20, D: 42, B: 12, dynamicLoadKn: 9.95, staticLoadKn: 5.0, maxRpmGrease: 17000, massKg: 0.069, rollingType: 'ball' },
  { code: '6005', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 25, D: 47, B: 12, dynamicLoadKn: 11.9, staticLoadKn: 6.55, maxRpmGrease: 15000, massKg: 0.08, rollingType: 'ball' },
  { code: '6006', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 30, D: 55, B: 13, dynamicLoadKn: 13.8, staticLoadKn: 8.3, maxRpmGrease: 12000, massKg: 0.116, rollingType: 'ball' },
  { code: '6007', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 35, D: 62, B: 14, dynamicLoadKn: 16.8, staticLoadKn: 10.2, maxRpmGrease: 10500, massKg: 0.155, rollingType: 'ball' },
  { code: '6008', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 40, D: 68, B: 15, dynamicLoadKn: 17.8, staticLoadKn: 11.6, maxRpmGrease: 9500, massKg: 0.19, rollingType: 'ball' },
  { code: '6009', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 45, D: 75, B: 16, dynamicLoadKn: 22.1, staticLoadKn: 14.6, maxRpmGrease: 8500, massKg: 0.245, rollingType: 'ball' },
  { code: '6010', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 50, D: 80, B: 16, dynamicLoadKn: 22.9, staticLoadKn: 16.0, maxRpmGrease: 8000, massKg: 0.26, rollingType: 'ball' },
  { code: '6011', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 55, D: 90, B: 18, dynamicLoadKn: 29.6, staticLoadKn: 21.2, maxRpmGrease: 7200, massKg: 0.385, rollingType: 'ball' },
  { code: '6012', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 60, D: 95, B: 18, dynamicLoadKn: 30.7, staticLoadKn: 23.2, maxRpmGrease: 6700, massKg: 0.415, rollingType: 'ball' },
  { code: '6013', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 65, D: 100, B: 18, dynamicLoadKn: 31.9, staticLoadKn: 25.0, maxRpmGrease: 6300, massKg: 0.435, rollingType: 'ball' },
  { code: '6014', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 70, D: 110, B: 20, dynamicLoadKn: 39.7, staticLoadKn: 31.0, maxRpmGrease: 5800, massKg: 0.60, rollingType: 'ball' },
  { code: '6015', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 75, D: 115, B: 20, dynamicLoadKn: 41.6, staticLoadKn: 33.5, maxRpmGrease: 5400, massKg: 0.64, rollingType: 'ball' },
  { code: '6016', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 80, D: 125, B: 22, dynamicLoadKn: 49.4, staticLoadKn: 40.0, maxRpmGrease: 5000, massKg: 0.85, rollingType: 'ball' },
  { code: '6017', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 85, D: 130, B: 22, dynamicLoadKn: 52.0, staticLoadKn: 43.0, maxRpmGrease: 4800, massKg: 0.89, rollingType: 'ball' },
  { code: '6018', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 90, D: 140, B: 24, dynamicLoadKn: 60.5, staticLoadKn: 50.0, maxRpmGrease: 4500, massKg: 1.15, rollingType: 'ball' },
  { code: '6020', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 100, D: 150, B: 24, dynamicLoadKn: 63.7, staticLoadKn: 54.0, maxRpmGrease: 4100, massKg: 1.25, rollingType: 'ball' },
  { code: '6022', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 110, D: 170, B: 28, dynamicLoadKn: 85.2, staticLoadKn: 73.5, maxRpmGrease: 3700, massKg: 1.96, rollingType: 'ball' },
  { code: '6024', category: 'deep_groove_6000', typeAr: 'رولمان بلي كروي عميق (خفيف جداً)', seriesLabel: '60xx', d: 120, D: 180, B: 28, dynamicLoadKn: 88.4, staticLoadKn: 80.0, maxRpmGrease: 3400, massKg: 2.07, rollingType: 'ball' },

  // === 6200 Series (Light Deep Groove) ===
  { code: '6200', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 10, D: 30, B: 9, dynamicLoadKn: 5.4, staticLoadKn: 2.36, maxRpmGrease: 25000, massKg: 0.032, rollingType: 'ball' },
  { code: '6201', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 12, D: 32, B: 10, dynamicLoadKn: 7.28, staticLoadKn: 3.1, maxRpmGrease: 22000, massKg: 0.037, rollingType: 'ball' },
  { code: '6202', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 15, D: 35, B: 11, dynamicLoadKn: 8.06, staticLoadKn: 3.75, maxRpmGrease: 19000, massKg: 0.045, rollingType: 'ball' },
  { code: '6203', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 17, D: 40, B: 12, dynamicLoadKn: 9.95, staticLoadKn: 4.75, maxRpmGrease: 17000, massKg: 0.065, rollingType: 'ball' },
  { code: '6204', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 20, D: 47, B: 14, dynamicLoadKn: 13.5, staticLoadKn: 6.55, maxRpmGrease: 15000, massKg: 0.106, rollingType: 'ball' },
  { code: '6205', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 25, D: 52, B: 15, dynamicLoadKn: 14.8, staticLoadKn: 7.8, maxRpmGrease: 13000, massKg: 0.128, rollingType: 'ball' },
  { code: '6206', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 30, D: 62, B: 16, dynamicLoadKn: 20.3, staticLoadKn: 11.2, maxRpmGrease: 11000, massKg: 0.199, rollingType: 'ball' },
  { code: '6207', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 35, D: 72, B: 17, dynamicLoadKn: 27.0, staticLoadKn: 15.3, maxRpmGrease: 9500, massKg: 0.288, rollingType: 'ball' },
  { code: '6208', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 40, D: 80, B: 18, dynamicLoadKn: 30.7, staticLoadKn: 19.0, maxRpmGrease: 8500, massKg: 0.366, rollingType: 'ball' },
  { code: '6209', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 45, D: 85, B: 19, dynamicLoadKn: 35.1, staticLoadKn: 21.6, maxRpmGrease: 7800, massKg: 0.407, rollingType: 'ball' },
  { code: '6210', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 50, D: 90, B: 20, dynamicLoadKn: 37.1, staticLoadKn: 23.2, maxRpmGrease: 7200, massKg: 0.463, rollingType: 'ball' },
  { code: '6211', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 55, D: 100, B: 21, dynamicLoadKn: 46.2, staticLoadKn: 29.0, maxRpmGrease: 6500, massKg: 0.607, rollingType: 'ball' },
  { code: '6212', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 60, D: 110, B: 22, dynamicLoadKn: 55.3, staticLoadKn: 36.0, maxRpmGrease: 6000, massKg: 0.783, rollingType: 'ball' },
  { code: '6213', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 65, D: 120, B: 23, dynamicLoadKn: 58.5, staticLoadKn: 40.5, maxRpmGrease: 5500, massKg: 0.99, rollingType: 'ball' },
  { code: '6214', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 70, D: 125, B: 24, dynamicLoadKn: 63.7, staticLoadKn: 45.0, maxRpmGrease: 5200, massKg: 1.07, rollingType: 'ball' },
  { code: '6215', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 75, D: 130, B: 25, dynamicLoadKn: 68.9, staticLoadKn: 49.0, maxRpmGrease: 4900, massKg: 1.18, rollingType: 'ball' },
  { code: '6216', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 80, D: 140, B: 26, dynamicLoadKn: 72.8, staticLoadKn: 55.0, maxRpmGrease: 4500, massKg: 1.4, rollingType: 'ball' },
  { code: '6217', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 85, D: 150, B: 28, dynamicLoadKn: 87.1, staticLoadKn: 64.0, maxRpmGrease: 4200, massKg: 1.79, rollingType: 'ball' },
  { code: '6218', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 90, D: 160, B: 30, dynamicLoadKn: 101, staticLoadKn: 73.5, maxRpmGrease: 4000, massKg: 2.15, rollingType: 'ball' },
  { code: '6220', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 100, D: 180, B: 34, dynamicLoadKn: 127, staticLoadKn: 93.0, maxRpmGrease: 3600, massKg: 3.14, rollingType: 'ball' },
  { code: '6222', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 110, D: 200, B: 38, dynamicLoadKn: 151, staticLoadKn: 118, maxRpmGrease: 3200, massKg: 4.36, rollingType: 'ball' },
  { code: '6224', category: 'deep_groove_6200', typeAr: 'رولمان بلي كروي عميق (خفيف)', seriesLabel: '62xx', d: 120, D: 215, B: 40, dynamicLoadKn: 146, staticLoadKn: 118, maxRpmGrease: 3000, massKg: 5.15, rollingType: 'ball' },

  // === 6300 Series (Medium Deep Groove) ===
  { code: '6300', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 10, D: 35, B: 11, dynamicLoadKn: 8.52, staticLoadKn: 3.4, maxRpmGrease: 22000, massKg: 0.053, rollingType: 'ball' },
  { code: '6301', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 12, D: 37, B: 12, dynamicLoadKn: 10.1, staticLoadKn: 4.15, maxRpmGrease: 20000, massKg: 0.06, rollingType: 'ball' },
  { code: '6302', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 15, D: 42, B: 13, dynamicLoadKn: 11.9, staticLoadKn: 5.4, maxRpmGrease: 17000, massKg: 0.082, rollingType: 'ball' },
  { code: '6303', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 17, D: 47, B: 14, dynamicLoadKn: 14.3, staticLoadKn: 6.55, maxRpmGrease: 15000, massKg: 0.115, rollingType: 'ball' },
  { code: '6304', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 20, D: 52, B: 15, dynamicLoadKn: 16.8, staticLoadKn: 7.8, maxRpmGrease: 14000, massKg: 0.144, rollingType: 'ball' },
  { code: '6305', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 25, D: 62, B: 17, dynamicLoadKn: 23.4, staticLoadKn: 11.6, maxRpmGrease: 11500, massKg: 0.232, rollingType: 'ball' },
  { code: '6306', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 30, D: 72, B: 19, dynamicLoadKn: 29.6, staticLoadKn: 16.0, maxRpmGrease: 10000, massKg: 0.346, rollingType: 'ball' },
  { code: '6307', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 35, D: 80, B: 21, dynamicLoadKn: 35.1, staticLoadKn: 19.0, maxRpmGrease: 8800, massKg: 0.457, rollingType: 'ball' },
  { code: '6308', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 40, D: 90, B: 23, dynamicLoadKn: 42.3, staticLoadKn: 24.0, maxRpmGrease: 7800, massKg: 0.633, rollingType: 'ball' },
  { code: '6309', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 45, D: 100, B: 25, dynamicLoadKn: 55.3, staticLoadKn: 31.5, maxRpmGrease: 7000, massKg: 0.833, rollingType: 'ball' },
  { code: '6310', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 50, D: 110, B: 27, dynamicLoadKn: 65.0, staticLoadKn: 38.0, maxRpmGrease: 6400, massKg: 1.07, rollingType: 'ball' },
  { code: '6311', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 55, D: 120, B: 29, dynamicLoadKn: 74.1, staticLoadKn: 45.0, maxRpmGrease: 5800, massKg: 1.37, rollingType: 'ball' },
  { code: '6312', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 60, D: 130, B: 31, dynamicLoadKn: 85.2, staticLoadKn: 52.0, maxRpmGrease: 5300, massKg: 1.7, rollingType: 'ball' },
  { code: '6313', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 65, D: 140, B: 33, dynamicLoadKn: 97.5, staticLoadKn: 60.0, maxRpmGrease: 5000, massKg: 2.08, rollingType: 'ball' },
  { code: '6314', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 70, D: 150, B: 35, dynamicLoadKn: 111, staticLoadKn: 68.0, maxRpmGrease: 4600, massKg: 2.52, rollingType: 'ball' },
  { code: '6315', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 75, D: 160, B: 37, dynamicLoadKn: 119, staticLoadKn: 76.5, maxRpmGrease: 4300, massKg: 3.02, rollingType: 'ball' },
  { code: '6316', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 80, D: 170, B: 39, dynamicLoadKn: 130, staticLoadKn: 86.5, maxRpmGrease: 4000, massKg: 3.59, rollingType: 'ball' },
  { code: '6317', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 85, D: 180, B: 41, dynamicLoadKn: 140, staticLoadKn: 96.5, maxRpmGrease: 3800, massKg: 4.23, rollingType: 'ball' },
  { code: '6318', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 90, D: 190, B: 43, dynamicLoadKn: 151, staticLoadKn: 108, maxRpmGrease: 3600, massKg: 4.91, rollingType: 'ball' },
  { code: '6320', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 100, D: 215, B: 47, dynamicLoadKn: 174, staticLoadKn: 140, maxRpmGrease: 3200, massKg: 7.0, rollingType: 'ball' },
  { code: '6322', category: 'deep_groove_6300', typeAr: 'رولمان بلي كروي عميق (متوسط)', seriesLabel: '63xx', d: 110, D: 240, B: 50, dynamicLoadKn: 203, staticLoadKn: 180, maxRpmGrease: 2800, massKg: 9.54, rollingType: 'ball' },

  // === 6400 Series (Heavy Deep Groove) ===
  { code: '6403', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 17, D: 62, B: 17, dynamicLoadKn: 22.9, staticLoadKn: 10.8, maxRpmGrease: 12000, massKg: 0.27, rollingType: 'ball' },
  { code: '6404', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 20, D: 72, B: 19, dynamicLoadKn: 30.7, staticLoadKn: 15.0, maxRpmGrease: 10500, massKg: 0.40, rollingType: 'ball' },
  { code: '6405', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 25, D: 80, B: 21, dynamicLoadKn: 35.8, staticLoadKn: 19.3, maxRpmGrease: 9200, massKg: 0.53, rollingType: 'ball' },
  { code: '6406', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 30, D: 90, B: 23, dynamicLoadKn: 43.6, staticLoadKn: 23.6, maxRpmGrease: 8000, massKg: 0.735, rollingType: 'ball' },
  { code: '6407', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 35, D: 100, B: 25, dynamicLoadKn: 55.3, staticLoadKn: 31.0, maxRpmGrease: 7200, massKg: 0.95, rollingType: 'ball' },
  { code: '6408', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 40, D: 110, B: 27, dynamicLoadKn: 63.7, staticLoadKn: 36.5, maxRpmGrease: 6500, massKg: 1.23, rollingType: 'ball' },
  { code: '6409', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 45, D: 120, B: 29, dynamicLoadKn: 76.1, staticLoadKn: 45.0, maxRpmGrease: 6000, massKg: 1.54, rollingType: 'ball' },
  { code: '6410', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 50, D: 130, B: 31, dynamicLoadKn: 87.1, staticLoadKn: 52.0, maxRpmGrease: 5400, massKg: 1.88, rollingType: 'ball' },
  { code: '6412', category: 'deep_groove_6400', typeAr: 'رولمان بلي كروي عميق (ثقيل)', seriesLabel: '64xx', d: 60, D: 150, B: 35, dynamicLoadKn: 108, staticLoadKn: 69.5, maxRpmGrease: 4600, massKg: 2.77, rollingType: 'ball' },

  // === Thin-Section 6800 / 6900 / 16000 ===
  { code: '6800', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 10, D: 19, B: 5, dynamicLoadKn: 1.72, staticLoadKn: 0.83, maxRpmGrease: 34000, massKg: 0.005, rollingType: 'ball' },
  { code: '6801', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 12, D: 21, B: 5, dynamicLoadKn: 1.74, staticLoadKn: 0.91, maxRpmGrease: 32000, massKg: 0.006, rollingType: 'ball' },
  { code: '6802', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 15, D: 24, B: 5, dynamicLoadKn: 1.9, staticLoadKn: 1.1, maxRpmGrease: 28000, massKg: 0.007, rollingType: 'ball' },
  { code: '6804', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 20, D: 32, B: 7, dynamicLoadKn: 4.03, staticLoadKn: 2.32, maxRpmGrease: 21000, massKg: 0.018, rollingType: 'ball' },
  { code: '6805', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 25, D: 37, B: 7, dynamicLoadKn: 4.36, staticLoadKn: 2.6, maxRpmGrease: 18000, massKg: 0.022, rollingType: 'ball' },
  { code: '6806', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف جداً', seriesLabel: '68xx', d: 30, D: 42, B: 7, dynamicLoadKn: 4.49, staticLoadKn: 2.9, maxRpmGrease: 16000, massKg: 0.027, rollingType: 'ball' },
  { code: '6900', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 10, D: 22, B: 6, dynamicLoadKn: 2.7, staticLoadKn: 1.27, maxRpmGrease: 32000, massKg: 0.01, rollingType: 'ball' },
  { code: '6901', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 12, D: 24, B: 6, dynamicLoadKn: 2.91, staticLoadKn: 1.46, maxRpmGrease: 29000, massKg: 0.011, rollingType: 'ball' },
  { code: '6902', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 15, D: 28, B: 7, dynamicLoadKn: 4.36, staticLoadKn: 2.24, maxRpmGrease: 25000, massKg: 0.016, rollingType: 'ball' },
  { code: '6904', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 20, D: 37, B: 9, dynamicLoadKn: 6.37, staticLoadKn: 3.65, maxRpmGrease: 19000, massKg: 0.036, rollingType: 'ball' },
  { code: '6905', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 25, D: 42, B: 9, dynamicLoadKn: 7.02, staticLoadKn: 4.3, maxRpmGrease: 16500, massKg: 0.042, rollingType: 'ball' },
  { code: '6906', category: 'thin_section', typeAr: 'رولمان بلي قطاع نحيف', seriesLabel: '69xx', d: 30, D: 47, B: 9, dynamicLoadKn: 7.28, staticLoadKn: 4.55, maxRpmGrease: 14500, massKg: 0.048, rollingType: 'ball' },
  { code: '16002', category: 'thin_section', typeAr: 'رولمان بلي ضيق السماكة', seriesLabel: '160xx', d: 15, D: 32, B: 8, dynamicLoadKn: 5.85, staticLoadKn: 2.85, maxRpmGrease: 22000, massKg: 0.025, rollingType: 'ball' },
  { code: '16004', category: 'thin_section', typeAr: 'رولمان بلي ضيق السماكة', seriesLabel: '160xx', d: 20, D: 42, B: 8, dynamicLoadKn: 7.28, staticLoadKn: 4.05, maxRpmGrease: 17000, massKg: 0.05, rollingType: 'ball' },
  { code: '16005', category: 'thin_section', typeAr: 'رولمان بلي ضيق السماكة', seriesLabel: '160xx', d: 25, D: 47, B: 8, dynamicLoadKn: 7.61, staticLoadKn: 4.55, maxRpmGrease: 15000, massKg: 0.06, rollingType: 'ball' },
  { code: '16006', category: 'thin_section', typeAr: 'رولمان بلي ضيق السماكة', seriesLabel: '160xx', d: 30, D: 55, B: 9, dynamicLoadKn: 11.2, staticLoadKn: 7.35, maxRpmGrease: 12000, massKg: 0.085, rollingType: 'ball' },

  // === Tapered Roller Bearings (30200 / 32200) ===
  { code: '30203', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 17, D: 40, B: 13.25, dynamicLoadKn: 20.5, staticLoadKn: 20.4, maxRpmGrease: 12000, massKg: 0.08, rollingType: 'tapered' },
  { code: '30204', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 20, D: 47, B: 15.25, dynamicLoadKn: 27.5, staticLoadKn: 28.0, maxRpmGrease: 10000, massKg: 0.125, rollingType: 'tapered' },
  { code: '30205', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 25, D: 52, B: 16.25, dynamicLoadKn: 30.8, staticLoadKn: 33.5, maxRpmGrease: 9000, massKg: 0.155, rollingType: 'tapered' },
  { code: '30206', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 30, D: 62, B: 17.25, dynamicLoadKn: 41.5, staticLoadKn: 44.0, maxRpmGrease: 7800, massKg: 0.24, rollingType: 'tapered' },
  { code: '30207', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 35, D: 72, B: 18.25, dynamicLoadKn: 51.2, staticLoadKn: 56.0, maxRpmGrease: 6700, massKg: 0.33, rollingType: 'tapered' },
  { code: '30208', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 40, D: 80, B: 19.75, dynamicLoadKn: 61.6, staticLoadKn: 68.0, maxRpmGrease: 6000, massKg: 0.43, rollingType: 'tapered' },
  { code: '30209', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 45, D: 85, B: 20.75, dynamicLoadKn: 67.1, staticLoadKn: 76.5, maxRpmGrease: 5600, massKg: 0.48, rollingType: 'tapered' },
  { code: '30210', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 50, D: 90, B: 21.75, dynamicLoadKn: 76.5, staticLoadKn: 91.5, maxRpmGrease: 5200, massKg: 0.55, rollingType: 'tapered' },
  { code: '30212', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي (Tapered Roller)', seriesLabel: '302xx', d: 60, D: 110, B: 23.75, dynamicLoadKn: 101, staticLoadKn: 118, maxRpmGrease: 4300, massKg: 0.90, rollingType: 'tapered' },
  { code: '32206', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي عريض (Heavy Taper)', seriesLabel: '322xx', d: 30, D: 62, B: 21.25, dynamicLoadKn: 51.2, staticLoadKn: 57.0, maxRpmGrease: 7500, massKg: 0.29, rollingType: 'tapered' },
  { code: '32208', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي عريض (Heavy Taper)', seriesLabel: '322xx', d: 40, D: 80, B: 24.75, dynamicLoadKn: 76.5, staticLoadKn: 90.0, maxRpmGrease: 5800, massKg: 0.53, rollingType: 'tapered' },
  { code: '32210', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي عريض (Heavy Taper)', seriesLabel: '322xx', d: 50, D: 90, B: 24.75, dynamicLoadKn: 84.2, staticLoadKn: 106, maxRpmGrease: 5000, massKg: 0.63, rollingType: 'tapered' },
  { code: '32212', category: 'tapered_roller', typeAr: 'بيرنج بكر مخروطي عريض (Heavy Taper)', seriesLabel: '322xx', d: 60, D: 110, B: 29.75, dynamicLoadKn: 130, staticLoadKn: 166, maxRpmGrease: 4100, massKg: 1.15, rollingType: 'tapered' },

  // === Spherical Roller Bearings (22200 / 22300) ===
  { code: '22205', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 25, D: 52, B: 18, dynamicLoadKn: 49.0, staticLoadKn: 44.0, maxRpmGrease: 13000, massKg: 0.18, rollingType: 'spherical' },
  { code: '22206', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 30, D: 62, B: 20, dynamicLoadKn: 64.0, staticLoadKn: 60.0, maxRpmGrease: 10500, massKg: 0.29, rollingType: 'spherical' },
  { code: '22208', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 40, D: 80, B: 23, dynamicLoadKn: 96.5, staticLoadKn: 90.0, maxRpmGrease: 8000, massKg: 0.53, rollingType: 'spherical' },
  { code: '22210', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 50, D: 90, B: 23, dynamicLoadKn: 104, staticLoadKn: 108, maxRpmGrease: 7000, massKg: 0.63, rollingType: 'spherical' },
  { code: '22212', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 60, D: 110, B: 28, dynamicLoadKn: 156, staticLoadKn: 166, maxRpmGrease: 5600, massKg: 1.15, rollingType: 'spherical' },
  { code: '22214', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 70, D: 125, B: 31, dynamicLoadKn: 208, staticLoadKn: 228, maxRpmGrease: 5000, massKg: 1.55, rollingType: 'spherical' },
  { code: '22216', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ذاتي المحاذاة', seriesLabel: '222xx', d: 80, D: 140, B: 33, dynamicLoadKn: 236, staticLoadKn: 270, maxRpmGrease: 4300, massKg: 2.1, rollingType: 'spherical' },
  { code: '22310', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ثقيل (Heavy Duty)', seriesLabel: '223xx', d: 50, D: 110, B: 40, dynamicLoadKn: 220, staticLoadKn: 224, maxRpmGrease: 5000, massKg: 1.9, rollingType: 'spherical' },
  { code: '22312', category: 'spherical_roller', typeAr: 'بيرنج بكر برميلي ثقيل (Heavy Duty)', seriesLabel: '223xx', d: 60, D: 130, B: 46, dynamicLoadKn: 310, staticLoadKn: 335, maxRpmGrease: 4200, massKg: 2.95, rollingType: 'spherical' },

  // === Cylindrical Roller Bearings (NU 200 / NU 300) ===
  { code: 'NU204', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني (Cylindrical)', seriesLabel: 'NU2xx', d: 20, D: 47, B: 14, dynamicLoadKn: 25.1, staticLoadKn: 22.0, maxRpmGrease: 15000, massKg: 0.11, rollingType: 'cylindrical' },
  { code: 'NU205', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني (Cylindrical)', seriesLabel: 'NU2xx', d: 25, D: 52, B: 15, dynamicLoadKn: 28.6, staticLoadKn: 27.0, maxRpmGrease: 13000, massKg: 0.135, rollingType: 'cylindrical' },
  { code: 'NU206', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني (Cylindrical)', seriesLabel: 'NU2xx', d: 30, D: 62, B: 16, dynamicLoadKn: 38.0, staticLoadKn: 36.5, maxRpmGrease: 11000, massKg: 0.21, rollingType: 'cylindrical' },
  { code: 'NU208', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني (Cylindrical)', seriesLabel: 'NU2xx', d: 40, D: 80, B: 18, dynamicLoadKn: 53.9, staticLoadKn: 53.0, maxRpmGrease: 8500, massKg: 0.39, rollingType: 'cylindrical' },
  { code: 'NU210', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني (Cylindrical)', seriesLabel: 'NU2xx', d: 50, D: 90, B: 20, dynamicLoadKn: 64.4, staticLoadKn: 69.5, maxRpmGrease: 7400, massKg: 0.50, rollingType: 'cylindrical' },
  { code: 'NU305', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني متوسط (Heavy)', seriesLabel: 'NU3xx', d: 25, D: 62, B: 17, dynamicLoadKn: 41.3, staticLoadKn: 36.5, maxRpmGrease: 11000, massKg: 0.24, rollingType: 'cylindrical' },
  { code: 'NU306', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني متوسط (Heavy)', seriesLabel: 'NU3xx', d: 30, D: 72, B: 19, dynamicLoadKn: 51.2, staticLoadKn: 48.0, maxRpmGrease: 9500, massKg: 0.37, rollingType: 'cylindrical' },
  { code: 'NU308', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني متوسط (Heavy)', seriesLabel: 'NU3xx', d: 40, D: 90, B: 23, dynamicLoadKn: 80.9, staticLoadKn: 78.0, maxRpmGrease: 7500, massKg: 0.66, rollingType: 'cylindrical' },
  { code: 'NU310', category: 'cylindrical_roller', typeAr: 'بيرنج بكر أسطواني متوسط (Heavy)', seriesLabel: 'NU3xx', d: 50, D: 110, B: 27, dynamicLoadKn: 110, staticLoadKn: 112, maxRpmGrease: 6200, massKg: 1.15, rollingType: 'cylindrical' },

  // === Double-Row Angular Contact (3200 / 3300) ===
  { code: '3204', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس', seriesLabel: '32xx', d: 20, D: 47, B: 20.6, dynamicLoadKn: 20.0, staticLoadKn: 12.7, maxRpmGrease: 11000, massKg: 0.16, rollingType: 'ball' },
  { code: '3205', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس', seriesLabel: '32xx', d: 25, D: 52, B: 20.6, dynamicLoadKn: 21.6, staticLoadKn: 14.3, maxRpmGrease: 10000, massKg: 0.18, rollingType: 'ball' },
  { code: '3206', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس', seriesLabel: '32xx', d: 30, D: 62, B: 23.8, dynamicLoadKn: 30.0, staticLoadKn: 20.4, maxRpmGrease: 8500, massKg: 0.29, rollingType: 'ball' },
  { code: '3208', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس', seriesLabel: '32xx', d: 40, D: 80, B: 30.2, dynamicLoadKn: 44.0, staticLoadKn: 32.5, maxRpmGrease: 6700, massKg: 0.61, rollingType: 'ball' },
  { code: '3304', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس ثقيل', seriesLabel: '33xx', d: 20, D: 52, B: 22.2, dynamicLoadKn: 23.6, staticLoadKn: 14.6, maxRpmGrease: 10500, massKg: 0.22, rollingType: 'ball' },
  { code: '3305', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس ثقيل', seriesLabel: '33xx', d: 25, D: 62, B: 25.4, dynamicLoadKn: 32.0, staticLoadKn: 20.4, maxRpmGrease: 9000, massKg: 0.35, rollingType: 'ball' },
  { code: '3306', category: 'angular_double', typeAr: 'بيرنج كروي مزدوج مائل التلامس ثقيل', seriesLabel: '33xx', d: 30, D: 72, B: 30.2, dynamicLoadKn: 41.5, staticLoadKn: 27.5, maxRpmGrease: 7800, massKg: 0.54, rollingType: 'ball' },

  // === Thrust Ball Bearings (51100 / 51200) ===
  { code: '51102', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي (Thrust)', seriesLabel: '511xx', d: 15, D: 28, B: 9, dynamicLoadKn: 9.36, staticLoadKn: 14.0, maxRpmGrease: 6700, massKg: 0.024, rollingType: 'thrust' },
  { code: '51104', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي (Thrust)', seriesLabel: '511xx', d: 20, D: 35, B: 10, dynamicLoadKn: 14.3, staticLoadKn: 24.5, maxRpmGrease: 5600, massKg: 0.038, rollingType: 'thrust' },
  { code: '51105', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي (Thrust)', seriesLabel: '511xx', d: 25, D: 42, B: 11, dynamicLoadKn: 15.9, staticLoadKn: 30.5, maxRpmGrease: 4800, massKg: 0.056, rollingType: 'thrust' },
  { code: '51106', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي (Thrust)', seriesLabel: '511xx', d: 30, D: 47, B: 11, dynamicLoadKn: 16.8, staticLoadKn: 33.5, maxRpmGrease: 4500, massKg: 0.068, rollingType: 'thrust' },
  { code: '51108', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي (Thrust)', seriesLabel: '511xx', d: 40, D: 60, B: 13, dynamicLoadKn: 23.4, staticLoadKn: 50.0, maxRpmGrease: 3800, massKg: 0.12, rollingType: 'thrust' },
  { code: '51204', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي ثقيل', seriesLabel: '512xx', d: 20, D: 40, B: 14, dynamicLoadKn: 22.5, staticLoadKn: 37.5, maxRpmGrease: 4800, massKg: 0.08, rollingType: 'thrust' },
  { code: '51205', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي ثقيل', seriesLabel: '512xx', d: 25, D: 47, B: 15, dynamicLoadKn: 27.6, staticLoadKn: 50.0, maxRpmGrease: 4200, massKg: 0.11, rollingType: 'thrust' },
  { code: '51206', category: 'thrust_ball', typeAr: 'بيرنج دفع محوري كروي ثقيل', seriesLabel: '512xx', d: 30, D: 52, B: 16, dynamicLoadKn: 25.5, staticLoadKn: 47.5, maxRpmGrease: 3900, massKg: 0.135, rollingType: 'thrust' },

  // === UC200 Insert Pillow-Block Bearings ===
  { code: 'UC204', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 20, D: 47, B: 31, dynamicLoadKn: 12.8, staticLoadKn: 6.65, maxRpmGrease: 6500, massKg: 0.16, rollingType: 'ball' },
  { code: 'UC205', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 25, D: 52, B: 34.1, dynamicLoadKn: 14.0, staticLoadKn: 7.85, maxRpmGrease: 5500, massKg: 0.20, rollingType: 'ball' },
  { code: 'UC206', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 30, D: 62, B: 38.1, dynamicLoadKn: 19.5, staticLoadKn: 11.3, maxRpmGrease: 4800, massKg: 0.31, rollingType: 'ball' },
  { code: 'UC207', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 35, D: 72, B: 42.9, dynamicLoadKn: 25.7, staticLoadKn: 15.3, maxRpmGrease: 4100, massKg: 0.48, rollingType: 'ball' },
  { code: 'UC208', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 40, D: 80, B: 49.2, dynamicLoadKn: 29.1, staticLoadKn: 17.8, maxRpmGrease: 3700, massKg: 0.64, rollingType: 'ball' },
  { code: 'UC209', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 45, D: 85, B: 49.2, dynamicLoadKn: 32.5, staticLoadKn: 20.4, maxRpmGrease: 3400, massKg: 0.69, rollingType: 'ball' },
  { code: 'UC210', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 50, D: 90, B: 51.6, dynamicLoadKn: 35.1, staticLoadKn: 23.3, maxRpmGrease: 3100, massKg: 0.80, rollingType: 'ball' },
  { code: 'UC212', category: 'pillow_uc', typeAr: 'بيرنج كرسي / محور بمسماري تثبيت', seriesLabel: 'UC2xx', d: 60, D: 110, B: 65.1, dynamicLoadKn: 52.5, staticLoadKn: 36.2, maxRpmGrease: 2600, massKg: 1.48, rollingType: 'ball' },
];

const SUFFIX_DICT: Array<{ pattern: RegExp; token: string; meaningAr: string }> = [
  { pattern: /2RS1|2RSH|2RS|DDU|LLU|EE/i, token: '2RS / DDU', meaningAr: 'مانع تسرب مطاطي مزدوج (محكم ضد الغبار والرطوبة ومُشحّم مدى الحياة)' },
  { pattern: /ZZ|2Z/i, token: 'ZZ / 2Z', meaningAr: 'غطاء معدني مزدوج (Dual Metal Shield) للسرعات العالية وحماية الشوائب' },
  { pattern: /(?<![0-9A-Z])RS1?(?![0-9])/i, token: 'RS', meaningAr: 'مانع تسرب مطاطي من جهة واحدة' },
  { pattern: /(?<![0-9A-Z])Z(?![A-Z0-9])/i, token: 'Z', meaningAr: 'غطاء معدني من جهة واحدة' },
  { pattern: /C2/i, token: 'C2', meaningAr: 'خلوص داخلي أقل من القياسي (للدقة وتقليل الاهتزاز)' },
  { pattern: /C3/i, token: 'C3', meaningAr: 'خلوص داخلي أكبر من القياسي (موصى به للمحركات الكهربائية والحرارة العالية)' },
  { pattern: /C4/i, token: 'C4', meaningAr: 'خلوص داخلي كبير جداً للتمدد الحراري الشديد' },
  { pattern: /NR/i, token: 'NR', meaningAr: 'مجرى دائري خارجي مع حلقة/تيلة تثبيت (Snap Ring + Groove)' },
  { pattern: /(?<![A-Z])N(?![A-Z0-9])/i, token: 'N', meaningAr: 'مجرى خارجي لحلقة التثبيت (Snap Ring Groove)' },
  { pattern: /(?<![A-Z])K(?![A-Z0-9])/i, token: 'K', meaningAr: 'فتحة داخلية مخروطية (Tapered Bore 1:12) للتركيب على جلبة سحب' },
  { pattern: /TN9|TN/i, token: 'TN9', meaningAr: 'قفص بولي أميد مقوى بالألياف الزجاجية (هادئ وخفيف)' },
  { pattern: /(?<![A-Z])M(?![A-Z0-9])/i, token: 'M', meaningAr: 'قفص نحاس أصفر مصمت (Brass Cage) للتحمل الشاق' },
  { pattern: /(?<![A-Z])E(?![A-Z0-9])/i, token: 'E', meaningAr: 'تصميم داخلي مطوّر بقدرة تحمل أحمال أعلى (Heavy Load)' },
];

export interface ParsedBearingQuery {
  normalizedInput: string;
  baseCode: string;
  suffixes: DecodedSuffix[];
}

export function parseBearingQuery(raw: string): ParsedBearingQuery {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/^(SKF|FAG|NSK|NTN|KOYO|TIMKEN|INA|NACHI)\s+/i, '');

  // Match base code like NU205, UC206, 51105, 22210, 30206, 6205, 608
  const match = cleaned.match(/^(NU|NJ|NUP|UC|UCP|UCF)?\s*([0-9]{3,5})(.*)$/);
  if (!match) {
    return { normalizedInput: cleaned, baseCode: cleaned.replace(/[^A-Z0-9]/g, ''), suffixes: [] };
  }

  const prefix = (match[1] ?? '').trim();
  const digits = match[2];
  const tail = (match[3] ?? '').trim();
  const baseCode = `${prefix}${digits}`;

  const suffixes: DecodedSuffix[] = [];
  if (tail) {
    for (const rule of SUFFIX_DICT) {
      if (rule.pattern.test(tail)) {
        suffixes.push({ token: rule.token, meaningAr: rule.meaningAr });
      }
    }
  }

  return { normalizedInput: cleaned, baseCode, suffixes };
}

export function explainIsoBoreRule(code: string): string | null {
  const m = code.match(/^(?:NU|UC)?(\d{4,5})$/);
  if (!m) return null;
  const digits = m[1];
  const last2 = Number(digits.slice(-2));
  if (last2 === 0) return 'الرقمان الأخيران 00 ⟵ قطر داخلي قياسي = 10 مم';
  if (last2 === 1) return 'الرقمان الأخيران 01 ⟵ قطر داخلي قياسي = 12 مم';
  if (last2 === 2) return 'الرقمان الأخيران 02 ⟵ قطر داخلي قياسي = 15 مم';
  if (last2 === 3) return 'الرقمان الأخيران 03 ⟵ قطر داخلي قياسي = 17 مم';
  if (last2 >= 4 && last2 <= 96) {
    return `قاعدة ISO: آخر رقمين (${digits.slice(-2)}) × 5 = ${last2 * 5} مم قطر داخلي`;
  }
  return null;
}
