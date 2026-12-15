import React, { useMemo, useState } from 'react';
import {
  Ruler,
  Box,
  Boxes,
  Building2,
  HardHat,
  Scale,
  Calculator,
  X,
  RotateCcw,
  Info,
  Check,
  Truck,
  Paintbrush,
  Grid3x3,
  Layers,
  ChevronDown,
  Cog,
  Gauge,
  Wrench,
  Disc,
  Search,
} from 'lucide-react';
import { SmartNumberInput } from './SmartNumberInput';
import {
  BEARINGS_CATALOG,
  BEARING_CATEGORY_LABELS,
  BearingSpec,
  explainIsoBoreRule,
  parseBearingQuery,
} from '../data/bearingsCatalog';

interface EngineerGeometryCalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

type MainTab = '2d_shapes' | '3d_solids' | 'mechanical' | 'bearings' | 'civil_arch' | 'cheat_sheet';

// --- 2D Shape Types ---
type Shape2D =
  | 'rectangle'
  | 'triangle'
  | 'circle'
  | 'ring'
  | 'trapezoid'
  | 'parallelogram'
  | 'rhombus'
  | 'ellipse'
  | 'regular_polygon'
  | 'sector'
  | 'segment';

// --- 3D Solid Types ---
type Solid3D =
  | 'box'
  | 'cylinder'
  | 'hollow_cylinder'
  | 'cone'
  | 'frustum'
  | 'sphere'
  | 'hemisphere'
  | 'pyramid'
  | 'torus';

// --- Materials and Densities (kg/m³) ---
interface MaterialDensity {
  id: string;
  name: string;
  category: 'metals' | 'construction' | 'fluids' | 'other';
  density: number; // kg/m³
}

const MATERIAL_DENSITIES: MaterialDensity[] = [
  { id: 'steel', name: 'حديد صلب إنشائي (Steel)', category: 'metals', density: 7850 },
  { id: 'cast_iron', name: 'حديد زهر (Cast Iron)', category: 'metals', density: 7200 },
  { id: 'aluminum', name: 'ألمنيوم (Aluminum)', category: 'metals', density: 2700 },
  { id: 'copper', name: 'نحاس أحمر نقي (Copper)', category: 'metals', density: 8940 },
  { id: 'brass', name: 'نحاس أصفر (Brass)', category: 'metals', density: 8500 },
  { id: 'lead', name: 'رصاص (Lead)', category: 'metals', density: 11340 },
  { id: 'reinf_concrete', name: 'خرسانة مسلحة (Reinforced Concrete)', category: 'construction', density: 2450 },
  { id: 'plain_concrete', name: 'خرسانة عادية (Plain Concrete)', category: 'construction', density: 2300 },
  { id: 'brickwork', name: 'بناء طوب أحمر / طابوق (Brickwork)', category: 'construction', density: 1900 },
  { id: 'sand', name: 'رمل جاف مضغوط (Sand)', category: 'construction', density: 1600 },
  { id: 'gravel', name: 'حصى / سن / جرافيل (Gravel)', category: 'construction', density: 1700 },
  { id: 'hardwood', name: 'خشب زان / بلوط صلب (Hardwood)', category: 'other', density: 750 },
  { id: 'softwood', name: 'خشب سويدي / صنوبر (Softwood)', category: 'other', density: 550 },
  { id: 'water', name: 'ماء نقي عذب (Water 20°C)', category: 'fluids', density: 1000 },
  { id: 'diesel', name: 'سولار / ديزل (Diesel)', category: 'fluids', density: 835 },
  { id: 'hydraulic_oil', name: 'زيت هيدروليك صناعي (Hydraulic Oil)', category: 'fluids', density: 890 },
];

export const EngineerGeometryCalculatorModal: React.FC<EngineerGeometryCalculatorModalProps> = ({
  open,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<MainTab>('2d_shapes');

  // ==========================================
  // TAB 1: 2D GEOMETRY STATE
  // ==========================================
  const [shape2D, setShape2D] = useState<Shape2D>('rectangle');
  // Dimensions (standardized in meters for internal math)
  const [rectLength, setRectLength] = useState<number>(5);
  const [rectWidth, setRectWidth] = useState<number>(3);

  // Triangle: mode
  const [triMode, setTriMode] = useState<'base_height' | 'heron' | 'equilateral'>('base_height');
  const [triBase, setTriBase] = useState<number>(4);
  const [triHeight, setTriHeight] = useState<number>(3);
  const [triA, setTriA] = useState<number>(3);
  const [triB, setTriB] = useState<number>(4);
  const [triC, setTriC] = useState<number>(5);

  // Circle & Ring
  const [circRadius, setCircRadius] = useState<number>(2.5);
  const [ringR1, setRingR1] = useState<number>(3); // Outer
  const [ringR2, setRingR2] = useState<number>(2); // Inner

  // Trapezoid
  const [trapA, setTrapA] = useState<number>(6); // Top base
  const [trapB, setTrapB] = useState<number>(10); // Bottom base
  const [trapH, setTrapH] = useState<number>(4); // Height
  const [trapLeg1, setTrapLeg1] = useState<number>(4.5);
  const [trapLeg2, setTrapLeg2] = useState<number>(4.5);

  // Parallelogram
  const [paraBase, setParaBase] = useState<number>(6);
  const [paraHeight, setParaHeight] = useState<number>(4);
  const [paraSide, setParaSide] = useState<number>(5);

  // Ellipse
  const [ellipseA, setEllipseA] = useState<number>(5); // Semi-major
  const [ellipseB, setEllipseB] = useState<number>(3); // Semi-minor

  // Regular Polygon
  const [polySides, setPolySides] = useState<number>(6);
  const [polySideLen, setPolySideLen] = useState<number>(2);

  // Sector
  const [sectorR, setSectorR] = useState<number>(4);
  const [sectorAngleDeg, setSectorAngleDeg] = useState<number>(60);

  // Rhombus
  const [rhombD1, setRhombD1] = useState<number>(6);
  const [rhombD2, setRhombD2] = useState<number>(4);

  // Circular Segment
  const [segR, setSegR] = useState<number>(3);
  const [segH, setSegH] = useState<number>(1);

  // 2D Calculations Memo
  const calc2D = useMemo(() => {
    let area = 0;
    let perimeter = 0;
    let formula = '';
    let extraNotes = '';

    if (shape2D === 'rectangle') {
      const l = Math.max(0, rectLength);
      const w = Math.max(0, rectWidth);
      area = l * w;
      perimeter = 2 * (l + w);
      const diag = Math.sqrt(l * l + w * w);
      formula = 'A = L × W  |  P = 2 × (L + W)';
      extraNotes = `طول القطر (Diagonal): ${diag.toFixed(3)} م`;
    } else if (shape2D === 'triangle') {
      if (triMode === 'base_height') {
        const b = Math.max(0, triBase);
        const h = Math.max(0, triHeight);
        area = 0.5 * b * h;
        // Approximate perimeter for right-angled or isosceles
        const hyp = Math.sqrt((b / 2) * (b / 2) + h * h);
        perimeter = b + 2 * hyp;
        formula = 'A = 0.5 × Base × Height';
        extraNotes = `المحيط التقريبي لمثلث متساوي الساقين: ${perimeter.toFixed(3)} م`;
      } else if (triMode === 'equilateral') {
        const s = Math.max(0, triBase);
        area = (Math.sqrt(3) / 4) * s * s;
        perimeter = 3 * s;
        const h = (Math.sqrt(3) / 2) * s;
        formula = 'A = (√3 / 4) × s²  |  P = 3 × s';
        extraNotes = `الارتفاع (Height): ${h.toFixed(3)} م`;
      } else {
        // Heron's formula
        const a = Math.max(0.001, triA);
        const b = Math.max(0.001, triB);
        const c = Math.max(0.001, triC);
        perimeter = a + b + c;
        const s = perimeter / 2;
        const radicand = s * (s - a) * (s - b) * (s - c);
        if (radicand > 0 && a + b > c && a + c > b && b + c > a) {
          area = Math.sqrt(radicand);
          formula = 'صيغة هيرون: A = √[s(s-a)(s-b)(s-c)] حيث s = (a+b+c)/2';
          extraNotes = `نصف المحيط (Semi-perimeter): ${s.toFixed(3)} م`;
        } else {
          area = 0;
          formula = 'أطوال أضلاع غير صالحة لهندسة المثلث (مجموع أي ضلعين يجب أن يكون أكبر من الثالث)';
        }
      }
    } else if (shape2D === 'circle') {
      const r = Math.max(0, circRadius);
      area = Math.PI * r * r;
      perimeter = 2 * Math.PI * r;
      const d = 2 * r;
      formula = 'A = π × r²  |  P = 2 × π × r';
      extraNotes = `القطر (Diameter): ${d.toFixed(3)} م`;
    } else if (shape2D === 'ring') {
      const r1 = Math.max(0, ringR1); // outer
      const r2 = Math.min(r1, Math.max(0, ringR2)); // inner
      area = Math.PI * (r1 * r1 - r2 * r2);
      perimeter = 2 * Math.PI * (r1 + r2); // both boundaries
      formula = 'A = π × (R_outer² - R_inner²)  |  P = 2π(R_out + R_in)';
      extraNotes = `سماكة الجدار / الفلانشة: ${(r1 - r2).toFixed(3)} م`;
    } else if (shape2D === 'trapezoid') {
      const a = Math.max(0, trapA);
      const b = Math.max(0, trapB);
      const h = Math.max(0, trapH);
      area = 0.5 * (a + b) * h;
      perimeter = a + b + trapLeg1 + trapLeg2;
      formula = 'A = 0.5 × (a + b) × h  |  P = a + b + c + d';
      extraNotes = `طول الخط المتوسط (Median): ${((a + b) / 2).toFixed(3)} م`;
    } else if (shape2D === 'parallelogram') {
      const b = Math.max(0, paraBase);
      const h = Math.max(0, paraHeight);
      const s = Math.max(0, paraSide);
      area = b * h;
      perimeter = 2 * (b + s);
      formula = 'A = Base × Height  |  P = 2 × (Base + Side)';
    } else if (shape2D === 'ellipse') {
      const a = Math.max(0, ellipseA);
      const b = Math.max(0, ellipseB);
      area = Math.PI * a * b;
      // Ramanujan approximation for ellipse perimeter
      const h = (a - b) * (a - b) / ((a + b) * (a + b) || 1);
      perimeter = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
      formula = 'A = π × a × b  |  P ≈ صيغة رامانوجان الدقيقة';
      extraNotes = `القطر الأكبر: ${(2 * a).toFixed(2)} م · القطر الأصغر: ${(2 * b).toFixed(2)} م`;
    } else if (shape2D === 'regular_polygon') {
      const n = Math.max(3, Math.round(polySides));
      const s = Math.max(0, polySideLen);
      perimeter = n * s;
      const apothem = s / (2 * Math.tan(Math.PI / n));
      area = (n * s * apothem) / 2;
      formula = 'A = (n × s × apothem) / 2  |  P = n × s';
      extraNotes = `طول العامد (Apothem): ${apothem.toFixed(3)} م`;
    } else if (shape2D === 'sector') {
      const r = Math.max(0, sectorR);
      const deg = Math.max(0, Math.min(360, sectorAngleDeg));
      const rad = (deg * Math.PI) / 180;
      area = 0.5 * r * r * rad;
      const arcLen = r * rad;
      perimeter = arcLen + 2 * r;
      formula = 'A = 0.5 × r² × θ(rad)  |  Arc = r × θ  |  P = Arc + 2r';
      extraNotes = `طول القوس الخارجي (Arc Length): ${arcLen.toFixed(3)} م`;
    } else if (shape2D === 'rhombus') {
      const d1 = Math.max(0, rhombD1);
      const d2 = Math.max(0, rhombD2);
      area = 0.5 * d1 * d2;
      const side = Math.sqrt((d1 / 2) * (d1 / 2) + (d2 / 2) * (d2 / 2));
      perimeter = 4 * side;
      formula = 'A = (d₁ × d₂) / 2  |  P = 4 × √[(d₁/2)² + (d₂/2)²]';
      extraNotes = `طول الضلع الواحد: ${side.toFixed(3)} م`;
    } else if (shape2D === 'segment') {
      const r = Math.max(0.01, segR);
      const h = Math.max(0, Math.min(2 * r, segH));
      const theta = 2 * Math.acos(Math.max(-1, Math.min(1, (r - h) / r)));
      area = 0.5 * r * r * (theta - Math.sin(theta));
      const chord = 2 * Math.sqrt(Math.max(0, 2 * r * h - h * h));
      const arc = r * theta;
      perimeter = chord + arc;
      formula = 'A = 0.5 × r² × (θ - sinθ)  |  Chord c = 2√(2rh - h²)';
      extraNotes = `طول الوتر: ${chord.toFixed(3)} م · طول القوس: ${arc.toFixed(3)} م · الزاوية: ${((theta * 180) / Math.PI).toFixed(1)}°`;
    }

    return {
      areaM2: area,
      areaCm2: area * 10000,
      areaMm2: area * 1e6,
      perimeterM: perimeter,
      perimeterCm: perimeter * 100,
      perimeterMm: perimeter * 1000,
      formula,
      extraNotes,
    };
  }, [
    shape2D,
    rectLength,
    rectWidth,
    triMode,
    triBase,
    triHeight,
    triA,
    triB,
    triC,
    circRadius,
    ringR1,
    ringR2,
    trapA,
    trapB,
    trapH,
    trapLeg1,
    trapLeg2,
    paraBase,
    paraHeight,
    paraSide,
    ellipseA,
    ellipseB,
    polySides,
    polySideLen,
    sectorR,
    sectorAngleDeg,
    rhombD1,
    rhombD2,
    segR,
    segH,
  ]);

  // ==========================================
  // TAB 2: 3D SOLIDS & WEIGHT STATE
  // ==========================================
  const [solid3D, setSolid3D] = useState<Solid3D>('box');
  const [selectedMatId, setSelectedMatId] = useState<string>('steel');
  const [customDensity, setCustomDensity] = useState<number>(7850);

  // 3D Inputs (meters)
  const [boxL, setBoxL] = useState<number>(2);
  const [boxW, setBoxW] = useState<number>(1.2);
  const [boxH, setBoxH] = useState<number>(0.8);

  const [cylR, setCylR] = useState<number>(0.5);
  const [cylH, setCylH] = useState<number>(2.0);

  const [hollowCylR1, setHollowCylR1] = useState<number>(0.3); // outer
  const [hollowCylR2, setHollowCylR2] = useState<number>(0.26); // inner
  const [hollowCylH, setHollowCylH] = useState<number>(3.0);

  const [coneR, setConeR] = useState<number>(1.0);
  const [coneH, setConeH] = useState<number>(2.5);

  const [frustumR1, setFrustumR1] = useState<number>(1.5); // base
  const [frustumR2, setFrustumR2] = useState<number>(0.8); // top
  const [frustumH, setFrustumH] = useState<number>(2.0);

  const [sphereR, setSphereR] = useState<number>(1.0);

  const [pyramidBase, setPyramidBase] = useState<number>(3.0);
  const [pyramidH, setPyramidH] = useState<number>(4.0);

  const [torusMajorR, setTorusMajorR] = useState<number>(1.2); // R from center of hole to tube center
  const [torusMinorR, setTorusMinorR] = useState<number>(0.2); // r tube radius

  const currentDensity = useMemo(() => {
    if (selectedMatId === 'custom') return customDensity;
    const found = MATERIAL_DENSITIES.find((m) => m.id === selectedMatId);
    return found ? found.density : 7850;
  }, [selectedMatId, customDensity]);

  const calc3D = useMemo(() => {
    let volume = 0;
    let surfaceArea = 0;
    let lateralArea = 0;
    let formula = '';
    let extraNotes = '';

    if (solid3D === 'box') {
      const l = Math.max(0, boxL);
      const w = Math.max(0, boxW);
      const h = Math.max(0, boxH);
      volume = l * w * h;
      surfaceArea = 2 * (l * w + l * h + w * h);
      lateralArea = 2 * h * (l + w);
      formula = 'V = L × W × H  |  Area_total = 2(LW + LH + WH)';
      const diag = Math.sqrt(l * l + w * w + h * h);
      extraNotes = `القطر الفراغي الأكبر (Space Diagonal): ${diag.toFixed(3)} م`;
    } else if (solid3D === 'cylinder') {
      const r = Math.max(0, cylR);
      const h = Math.max(0, cylH);
      volume = Math.PI * r * r * h;
      lateralArea = 2 * Math.PI * r * h;
      surfaceArea = lateralArea + 2 * Math.PI * r * r;
      formula = 'V = π × r² × h  |  Area_lateral = 2πrh  |  Area_total = 2πr(r+h)';
    } else if (solid3D === 'hollow_cylinder') {
      const r1 = Math.max(0, hollowCylR1);
      const r2 = Math.min(r1, Math.max(0, hollowCylR2));
      const h = Math.max(0, hollowCylH);
      volume = Math.PI * (r1 * r1 - r2 * r2) * h;
      lateralArea = 2 * Math.PI * (r1 + r2) * h;
      surfaceArea = lateralArea + 2 * Math.PI * (r1 * r1 - r2 * r2);
      formula = 'V = π × (R_out² - R_in²) × h  |  سماكة الجدار = R_out - R_in';
      extraNotes = `سماكة جدار الماسورة: ${((r1 - r2) * 1000).toFixed(1)} مم · السعة الداخلية: ${(Math.PI * r2 * r2 * h * 1000).toFixed(1)} لتر`;
    } else if (solid3D === 'cone') {
      const r = Math.max(0, coneR);
      const h = Math.max(0, coneH);
      volume = (1 / 3) * Math.PI * r * r * h;
      const slant = Math.sqrt(r * r + h * h);
      lateralArea = Math.PI * r * slant;
      surfaceArea = lateralArea + Math.PI * r * r;
      formula = 'V = (1/3) × π × r² × h  |  الراسم s = √(r² + h²)';
      extraNotes = `طول الراسم المائل (Slant Height s): ${slant.toFixed(3)} م`;
    } else if (solid3D === 'frustum') {
      const r1 = Math.max(0, frustumR1);
      const r2 = Math.max(0, frustumR2);
      const h = Math.max(0, frustumH);
      volume = (1 / 3) * Math.PI * h * (r1 * r1 + r1 * r2 + r2 * r2);
      const slant = Math.sqrt((r1 - r2) * (r1 - r2) + h * h);
      lateralArea = Math.PI * (r1 + r2) * slant;
      surfaceArea = lateralArea + Math.PI * (r1 * r1 + r2 * r2);
      formula = 'V = (1/3) × π × h × (R² + Rr + r²)';
      extraNotes = `الراسم المائل: ${slant.toFixed(3)} م`;
    } else if (solid3D === 'sphere') {
      const r = Math.max(0, sphereR);
      volume = (4 / 3) * Math.PI * Math.pow(r, 3);
      surfaceArea = 4 * Math.PI * r * r;
      lateralArea = surfaceArea;
      formula = 'V = (4/3) × π × r³  |  Area = 4 × π × r²';
      extraNotes = `قطر الكرة: ${(2 * r).toFixed(3)} م · مساحة المقطع العرضي: ${(Math.PI * r * r).toFixed(3)} م²`;
    } else if (solid3D === 'hemisphere') {
      const r = Math.max(0, sphereR);
      volume = (2 / 3) * Math.PI * Math.pow(r, 3);
      lateralArea = 2 * Math.PI * r * r;
      surfaceArea = 3 * Math.PI * r * r; // base + dome
      formula = 'V = (2/3) × π × r³  |  Area_total = 3 × π × r²';
      extraNotes = `مساحة السطح المنحني: ${lateralArea.toFixed(3)} م² · مساحة القاعدة: ${(Math.PI * r * r).toFixed(3)} م²`;
    } else if (solid3D === 'pyramid') {
      const b = Math.max(0, pyramidBase);
      const h = Math.max(0, pyramidH);
      const baseArea = b * b;
      volume = (1 / 3) * baseArea * h;
      const slant = Math.sqrt((b / 2) * (b / 2) + h * h);
      lateralArea = 4 * (0.5 * b * slant);
      surfaceArea = baseArea + lateralArea;
      formula = 'V = (1/3) × BaseArea × h  |  Base = s²';
      extraNotes = `ارتفاع الوجه الجانبي المائل: ${slant.toFixed(3)} م`;
    } else if (solid3D === 'torus') {
      const R = Math.max(0, torusMajorR);
      const r = Math.min(R, Math.max(0, torusMinorR));
      volume = 2 * Math.PI * Math.PI * R * r * r;
      surfaceArea = 4 * Math.PI * Math.PI * R * r;
      lateralArea = surfaceArea;
      formula = 'V = 2π² × R × r²  |  Area = 4π² × R × r';
      extraNotes = `القطر الخارجي: ${(2 * (R + r)).toFixed(3)} م · قطر الفتحة الداخلية: ${(2 * (R - r)).toFixed(3)} م`;
    }

    const massKg = volume * currentDensity;
    const massTon = massKg / 1000;
    const weightKn = (massKg * 9.80665) / 1000;

    return {
      volumeM3: volume,
      volumeLiters: volume * 1000,
      surfaceAreaM2: surfaceArea,
      lateralAreaM2: lateralArea,
      formula,
      extraNotes,
      massKg,
      massTon,
      weightKn,
    };
  }, [
    solid3D,
    currentDensity,
    boxL,
    boxW,
    boxH,
    cylR,
    cylH,
    hollowCylR1,
    hollowCylR2,
    hollowCylH,
    coneR,
    coneH,
    frustumR1,
    frustumR2,
    frustumH,
    sphereR,
    pyramidBase,
    pyramidH,
    torusMajorR,
    torusMinorR,
  ]);

  // ==========================================
  // TAB 3: CIVIL & ARCHITECTURAL ESTIMATOR STATE
  // ==========================================
  type CivilSubTab = 'concrete_rebar' | 'blockwork' | 'tiling_paint' | 'earthwork';
  const [civilSubTab, setCivilSubTab] = useState<CivilSubTab>('concrete_rebar');

  // 1. Concrete & Rebar Inputs
  const [concType, setConcType] = useState<'slab' | 'beam' | 'column' | 'footing'>('slab');
  const [concL, setConcL] = useState<number>(10);
  const [concW, setConcW] = useState<number>(8);
  const [concThickness, setConcThickness] = useState<number>(0.2); // meters
  const [concCount, setConcCount] = useState<number>(1);
  const [concMixGrade, setConcMixGrade] = useState<'m20' | 'm25' | 'm30'>('m25');

  const concreteCalc = useMemo(() => {
    const rawVol = concL * concW * concThickness * concCount;
    const wasteVol = rawVol * 1.05; // 5% standard pouring wastage

    // Standard rebar density (kg per m³ of concrete)
    // Slabs: ~80-100 kg/m³, Beams: ~120-140 kg/m³, Columns: ~150-180 kg/m³, Footings: ~70-90 kg/m³
    const rebarDensities = {
      slab: 90,
      beam: 130,
      column: 165,
      footing: 80,
    };
    const rebarRate = rebarDensities[concType];
    const totalRebarKg = rawVol * rebarRate;
    const totalRebarTon = totalRebarKg / 1000;

    // Mix constituent rates per m³ dry volume (dry volume ≈ 1.54 × wet volume)
    // M25: 1 : 1 : 2 => Cement 350 kg (7 bags), Sand 0.45 m³, Gravel 0.9 m³, Water 175 L
    // M20: 1 : 1.5 : 3 => Cement 300 kg (6 bags), Sand 0.48 m³, Gravel 0.88 m³, Water 165 L
    // M30: 1 : 0.75 : 1.5 => Cement 400 kg (8 bags), Sand 0.42 m³, Gravel 0.85 m³, Water 185 L
    const mixSpecs = {
      m20: { cementBags: 6, sandM3: 0.48, gravelM3: 0.88, waterL: 165 },
      m25: { cementBags: 7, sandM3: 0.45, gravelM3: 0.90, waterL: 175 },
      m30: { cementBags: 8, sandM3: 0.42, gravelM3: 0.85, waterL: 185 },
    };
    const spec = mixSpecs[concMixGrade];

    const cementBags = Math.ceil(wasteVol * spec.cementBags);
    const sandM3 = wasteVol * spec.sandM3;
    const gravelM3 = wasteVol * spec.gravelM3;
    const waterLiters = wasteVol * spec.waterL;

    return {
      rawVol,
      wasteVol,
      totalRebarKg,
      totalRebarTon,
      cementBags,
      sandM3,
      gravelM3,
      waterLiters,
      rebarRate,
    };
  }, [concType, concL, concW, concThickness, concCount, concMixGrade]);

  // 2. Blockwork & Brick Calculator Inputs
  const [wallLength, setWallLength] = useState<number>(12);
  const [wallHeight, setWallHeight] = useState<number>(3);
  const [openingsArea, setOpeningsArea] = useState<number>(4.5); // doors and windows m²
  const [blockType, setBlockType] = useState<'block_20' | 'block_15' | 'block_10' | 'red_brick'>('block_20');

  const blockCalc = useMemo(() => {
    const grossArea = wallLength * wallHeight;
    const netArea = Math.max(0, grossArea - openingsArea);

    // Block dimensions including mortar joints (0.015m / 1.5cm)
    // Standard concrete block: 40cm L x 20cm H x thickness
    // Effective area per block with mortar: 0.415 x 0.215 ≈ 0.0892 m² => ~12.5 blocks/m²
    // Red brick: 25cm L x 12cm W x 6cm H => with mortar 0.26 x 0.075 ≈ 0.0195 m² => ~50 bricks/m²
    let blocksPerM2 = 12.5;
    let mortarPerM2M3 = 0.022; // m³ mortar per m² of 20cm wall

    if (blockType === 'block_20') {
      blocksPerM2 = 12.5;
      mortarPerM2M3 = 0.022;
    } else if (blockType === 'block_15') {
      blocksPerM2 = 12.5;
      mortarPerM2M3 = 0.017;
    } else if (blockType === 'block_10') {
      blocksPerM2 = 12.5;
      mortarPerM2M3 = 0.012;
    } else if (blockType === 'red_brick') {
      blocksPerM2 = 52;
      mortarPerM2M3 = 0.035;
    }

    const netBlocks = netArea * blocksPerM2;
    const totalBlocks = Math.ceil(netBlocks * 1.05); // 5% breakage/wastage
    const totalMortarM3 = netArea * mortarPerM2M3 * 1.1; // 10% wastage

    // Cement & sand for masonry mortar (1:3 or 1:4 mix)
    // 1 m³ mortar requires ~7.5 bags of cement (375 kg) and ~1.05 m³ sand
    const mortarCementBags = Math.ceil(totalMortarM3 * 7.5);
    const mortarSandM3 = totalMortarM3 * 1.05;

    return {
      grossArea,
      netArea,
      netBlocks: Math.round(netBlocks),
      totalBlocks,
      totalMortarM3,
      mortarCementBags,
      mortarSandM3,
    };
  }, [wallLength, wallHeight, openingsArea, blockType]);

  // 3. Tiling & Paint Inputs
  const [tileAreaM2, setTileAreaM2] = useState<number>(65);
  const [tileSize, setTileSize] = useState<'60x60' | '80x80' | '30x60' | '120x60' | '40x40'>('60x60');
  const [tileWastagePct, setTileWastagePct] = useState<number>(8); // 8% standard
  const [tileBoxArea, setTileBoxArea] = useState<number>(1.44); // m² per box
  // Paint
  const [paintWallAreaM2, setPaintWallAreaM2] = useState<number>(140);
  const [paintCoats, setPaintCoats] = useState<number>(2);
  const [paintCoveragePerLiter, setPaintCoveragePerLiter] = useState<number>(10); // 10 m²/L

  const finishCalc = useMemo(() => {
    const tileSizes = {
      '60x60': 0.6 * 0.6,
      '80x80': 0.8 * 0.8,
      '30x60': 0.3 * 0.6,
      '120x60': 1.2 * 0.6,
      '40x40': 0.4 * 0.4,
    };
    const singleTileArea = tileSizes[tileSize];
    const grossTileArea = tileAreaM2 * (1 + tileWastagePct / 100);
    const totalTiles = Math.ceil(grossTileArea / singleTileArea);
    const totalBoxes = Math.ceil(grossTileArea / Math.max(0.1, tileBoxArea));
    const adhesiveBags = Math.ceil(grossTileArea * 0.25); // ~5 kg/m² -> 20kg bag covers 4 m²
    const groutKg = Math.ceil(grossTileArea * 0.35); // ~350g/m²

    // Paint
    const totalPaintArea = paintWallAreaM2 * paintCoats;
    const paintLiters = totalPaintArea / Math.max(1, paintCoveragePerLiter);
    const paintGallons = paintLiters / 3.785;
    const paintBuckets18L = Math.ceil(paintLiters / 18);

    return {
      grossTileArea,
      totalTiles,
      totalBoxes,
      adhesiveBags,
      groutKg,
      paintLiters,
      paintGallons,
      paintBuckets18L,
    };
  }, [
    tileAreaM2,
    tileSize,
    tileWastagePct,
    tileBoxArea,
    paintWallAreaM2,
    paintCoats,
    paintCoveragePerLiter,
  ]);

  // 4. Earthwork & Excavation Inputs
  const [excavL, setExcavL] = useState<number>(15);
  const [excavW, setExcavW] = useState<number>(10);
  const [excavDepth, setExcavDepth] = useState<number>(2.5);
  const [soilSwellFactor, setSoilSwellFactor] = useState<number>(1.25); // 25% swell for ordinary soil
  const [truckCapacityM3, setTruckCapacityM3] = useState<number>(16); // 16 m³ tipper truck

  const earthCalc = useMemo(() => {
    const bankVolume = excavL * excavW * excavDepth;
    const looseVolume = bankVolume * soilSwellFactor;
    const truckTrips = Math.ceil(looseVolume / Math.max(1, truckCapacityM3));

    return {
      bankVolume,
      looseVolume,
      truckTrips,
    };
  }, [excavL, excavW, excavDepth, soilSwellFactor, truckCapacityM3]);

  // ==========================================
  // TAB 3: MECHANICAL ENGINEERING STATE
  // ==========================================
  type MechSubTab = 'torque_rpm' | 'gear_pulley' | 'hydraulic_stress' | 'steel_profiles';
  const [mechSubTab, setMechSubTab] = useState<MechSubTab>('torque_rpm');

  // 3.1 Torque, Power & RPM
  const [mechPowerKw, setMechPowerKw] = useState<number>(7.5);
  const [mechRpm, setMechRpm] = useState<number>(1450);
  const [mechEffPct, setMechEffPct] = useState<number>(92);
  const [mechRadiusMm, setMechRadiusMm] = useState<number>(120);

  const mechTorqueCalc = useMemo(() => {
    const eff = Math.max(0.1, Math.min(1, mechEffPct / 100));
    const rpm = Math.max(1, mechRpm);
    const omega = (2 * Math.PI * rpm) / 60;
    const torqueNm = (9549.3 * mechPowerKw * eff) / rpm;
    const radiusM = Math.max(0.001, mechRadiusMm / 1000);
    const tangentialForceN = torqueNm / radiusM;
    const hp = mechPowerKw * 1.34102;
    return { omega, torqueNm, tangentialForceN, hp };
  }, [mechPowerKw, mechRpm, mechEffPct, mechRadiusMm]);

  // 3.2 Gear & Pulley Ratio
  const [gearN1Rpm, setGearN1Rpm] = useState<number>(1450);
  const [gearD1, setGearD1] = useState<number>(120); // mm or teeth Z1
  const [gearD2, setGearD2] = useState<number>(360); // mm or teeth Z2
  const [gearInputTorque, setGearInputTorque] = useState<number>(50);

  const mechGearCalc = useMemo(() => {
    const ratio = gearD2 / Math.max(0.1, gearD1);
    const outRpm = gearN1Rpm / Math.max(0.01, ratio);
    const outTorque = gearInputTorque * ratio * 0.96; // 96% gear/belt mesh efficiency
    const beltSpeedMs = (Math.PI * (gearD1 / 1000) * gearN1Rpm) / 60;
    return { ratio, outRpm, outTorque, beltSpeedMs };
  }, [gearN1Rpm, gearD1, gearD2, gearInputTorque]);

  // 3.3 Hydraulic Cylinder & Stress
  const [hydBoreMm, setHydBoreMm] = useState<number>(100);
  const [hydRodMm, setHydRodMm] = useState<number>(50);
  const [hydPressBar, setHydPressBar] = useState<number>(180);
  const [hydFlowLpm, setHydFlowLpm] = useState<number>(30);
  const [hydStrokeMm, setHydStrokeMm] = useState<number>(500);

  const mechHydCalc = useMemo(() => {
    const boreAreaMm2 = Math.PI * Math.pow(hydBoreMm / 2, 2);
    const rodAreaMm2 = Math.PI * Math.pow(hydRodMm / 2, 2);
    const annularAreaMm2 = Math.max(1, boreAreaMm2 - rodAreaMm2);
    // 1 bar = 0.1 MPa = 0.1 N/mm²
    const pressMpa = hydPressBar * 0.1;
    const pushForceN = pressMpa * boreAreaMm2;
    const pullForceN = pressMpa * annularAreaMm2;
    const pushTons = pushForceN / 9806.65;
    const pullTons = pullForceN / 9806.65;
    // Speed (mm/s) = Flow (mm³/s) / Area (mm²); 1 L/min = 16666.67 mm³/s
    const flowMm3s = (hydFlowLpm * 1e6) / 60;
    const extendSpeedMmS = flowMm3s / boreAreaMm2;
    const retractSpeedMmS = flowMm3s / annularAreaMm2;
    const extendTimeS = hydStrokeMm / Math.max(0.1, extendSpeedMmS);
    const hydPowerKw = (hydPressBar * hydFlowLpm) / 600;
    return {
      boreAreaCm2: boreAreaMm2 / 100,
      annularAreaCm2: annularAreaMm2 / 100,
      pushTons,
      pullTons,
      pushKn: pushForceN / 1000,
      pullKn: pullForceN / 1000,
      extendSpeedMmS,
      retractSpeedMmS,
      extendTimeS,
      hydPowerKw,
    };
  }, [hydBoreMm, hydRodMm, hydPressBar, hydFlowLpm, hydStrokeMm]);

  // 3.4 Structural Steel Profiles
  type ProfileKind = 'ibeam' | 'rect_tube' | 'round_bar' | 'pipe';
  const [profKind, setProfKind] = useState<ProfileKind>('ibeam');
  const [profH, setProfH] = useState<number>(200); // mm height or OD
  const [profB, setProfB] = useState<number>(100); // mm flange width or width
  const [profTw, setProfTw] = useState<number>(5.6); // web thickness or wall thickness
  const [profTf, setProfTf] = useState<number>(8.5); // flange thickness
  const [profLenM, setProfLenM] = useState<number>(6);

  const mechProfileCalc = useMemo(() => {
    let areaMm2 = 0;
    let ixMm4 = 0;
    const h = Math.max(1, profH);
    const b = Math.max(1, profB);
    const tw = Math.max(0.5, profTw);
    const tf = Math.max(0.5, profTf);

    if (profKind === 'ibeam') {
      const hInner = Math.max(0, h - 2 * tf);
      areaMm2 = 2 * b * tf + hInner * tw;
      ixMm4 = (b * Math.pow(h, 3) - (b - tw) * Math.pow(hInner, 3)) / 12;
    } else if (profKind === 'rect_tube') {
      const hIn = Math.max(0, h - 2 * tw);
      const bIn = Math.max(0, b - 2 * tw);
      areaMm2 = b * h - bIn * hIn;
      ixMm4 = (b * Math.pow(h, 3) - bIn * Math.pow(hIn, 3)) / 12;
    } else if (profKind === 'round_bar') {
      areaMm2 = (Math.PI * h * h) / 4;
      ixMm4 = (Math.PI * Math.pow(h, 4)) / 64;
    } else {
      const dIn = Math.max(0, h - 2 * tw);
      areaMm2 = (Math.PI * (h * h - dIn * dIn)) / 4;
      ixMm4 = (Math.PI * (Math.pow(h, 4) - Math.pow(dIn, 4))) / 64;
    }

    const areaCm2 = areaMm2 / 100;
    const ixCm4 = ixMm4 / 10000;
    const wxCm3 = (ixMm4 / (h / 2)) / 1000;
    const weightPerM = (areaMm2 * 1e-6) * 7850; // Steel 7850 kg/m³
    const totalWeightKg = weightPerM * profLenM;
    return { areaCm2, ixCm4, wxCm3, weightPerM, totalWeightKg };
  }, [profKind, profH, profB, profTw, profTf, profLenM]);

  // ==========================================
  // TAB 4: BEARINGS FINDER & LOOKUP STATE
  // ==========================================
  const [bearingMode, setBearingMode] = useState<'by_dims' | 'by_code'>('by_dims');
  const [bInnerD, setBInnerD] = useState<number>(25);
  const [bOuterD, setBOuterD] = useState<number>(52);
  const [bWidthB, setBWidthB] = useState<number>(15);
  const [useInnerD, setUseInnerD] = useState<boolean>(true);
  const [useOuterD, setUseOuterD] = useState<boolean>(true);
  const [useWidthB, setUseWidthB] = useState<boolean>(true);
  const [bToleranceMm, setBToleranceMm] = useState<number>(0);
  const [bCodeQuery, setBCodeQuery] = useState<string>('6205-2RS-C3');
  const [selectedBearingCode, setSelectedBearingCode] = useState<string>('6205');

  const parsedBearingQuery = useMemo(() => parseBearingQuery(bCodeQuery), [bCodeQuery]);

  const bearingMatches = useMemo(() => {
    if (bearingMode === 'by_code') {
      const q = parsedBearingQuery.baseCode;
      const raw = bCodeQuery.trim().toUpperCase();
      if (!raw) return BEARINGS_CATALOG.slice(0, 24);
      const scored = BEARINGS_CATALOG.map((b) => {
        const codeUp = b.code.toUpperCase();
        let score = 999;
        if (codeUp === q || codeUp === raw) score = 0;
        else if (q && codeUp.startsWith(q)) score = 1;
        else if (q && codeUp.includes(q)) score = 2;
        else if (b.typeAr.includes(bCodeQuery.trim()) || b.seriesLabel.toUpperCase().includes(raw)) score = 3;
        return { bearing: b, score, diffMm: 0 };
      })
        .filter((x) => x.score < 999)
        .sort((a, b) => a.score - b.score || a.bearing.d - b.bearing.d);
      return scored.map((s) => s.bearing);
    }

    // By Dimensions (d, D, B)
    const tol = Math.max(0, bToleranceMm);
    const matches = BEARINGS_CATALOG.map((b) => {
      const dd = useInnerD ? Math.abs(b.d - bInnerD) : 0;
      const dD = useOuterD ? Math.abs(b.D - bOuterD) : 0;
      const dB = useWidthB ? Math.abs(b.B - bWidthB) : 0;
      const inTol =
        (!useInnerD || dd <= tol + 0.001) &&
        (!useOuterD || dD <= tol + 0.001) &&
        (!useWidthB || dB <= tol + 0.001);
      const totalDiff = dd + dD + dB;
      return { bearing: b, inTol, totalDiff };
    })
      .filter((x) => x.inTol)
      .sort((a, b) => a.totalDiff - b.totalDiff || a.bearing.d - b.bearing.d);

    return matches.map((m) => m.bearing);
  }, [
    bearingMode,
    parsedBearingQuery,
    bCodeQuery,
    bInnerD,
    bOuterD,
    bWidthB,
    useInnerD,
    useOuterD,
    useWidthB,
    bToleranceMm,
  ]);

  const nearestBearingsFallback = useMemo(() => {
    if (bearingMode !== 'by_dims' || bearingMatches.length > 0) return [];
    return BEARINGS_CATALOG.map((b) => {
      const dd = useInnerD ? Math.abs(b.d - bInnerD) * 3 : 0;
      const dD = useOuterD ? Math.abs(b.D - bOuterD) : 0;
      const dB = useWidthB ? Math.abs(b.B - bWidthB) : 0;
      return { bearing: b, dist: dd + dD + dB };
    })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6)
      .map((x) => x.bearing);
  }, [bearingMode, bearingMatches, bInnerD, bOuterD, bWidthB, useInnerD, useOuterD, useWidthB]);

  const activeBearing: BearingSpec | null = useMemo(() => {
    if (bearingMatches.length > 0) {
      const stillInList = bearingMatches.find((b) => b.code === selectedBearingCode);
      return stillInList ?? bearingMatches[0];
    }
    return BEARINGS_CATALOG.find((b) => b.code === selectedBearingCode) ?? nearestBearingsFallback[0] ?? null;
  }, [bearingMatches, selectedBearingCode, nearestBearingsFallback]);

  const activeBoreExplanation = useMemo(
    () => (activeBearing ? explainIsoBoreRule(activeBearing.code) : null),
    [activeBearing]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[94dvh] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Ruler className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                حاسبة المهندس الشاملة (ميكانيك · بيرنجات · عمارة · مدني)
              </h2>
              <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                المساحات والأحجام والأوزان · دليل وحاسبة البيرنجات (d-D-B) · العزوم والتروس · حصر الكميات الإنشائية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="no-scrollbar flex items-center gap-1 px-3 sm:px-4 pt-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 overflow-x-auto shrink-0">
          {[
            { id: '2d_shapes' as MainTab, label: 'الأشكال المستوية (2D)', icon: Ruler },
            { id: '3d_solids' as MainTab, label: 'المجسمات والأحجام (3D)', icon: Boxes },
            { id: 'mechanical' as MainTab, label: 'الهندسة الميكانيكية (عزم/تروس/مقاطع)', icon: Cog },
            { id: 'bearings' as MainTab, label: 'البيرنجات والرولمان بلي (d-D-B)', icon: Disc },
            { id: 'civil_arch' as MainTab, label: 'المدني والمعماري (الكميات)', icon: Building2 },
            { id: 'cheat_sheet' as MainTab, label: 'الجداول المرجعية', icon: Calculator },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-indigo-600 text-indigo-700 dark:text-indigo-400 bg-white dark:bg-slate-900'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 sm:space-y-5">
          {/* ========================================================= */}
          {/* TAB 1: 2D SHAPES (AREAS & PERIMETERS)                     */}
          {/* ========================================================= */}
          {activeTab === '2d_shapes' && (
            <div className="space-y-4">
              {/* Shape Select Bar */}
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                {[
                  { id: 'rectangle' as Shape2D, label: 'مستطيل ومربع' },
                  { id: 'triangle' as Shape2D, label: 'مثلث (كافة الأنواع)' },
                  { id: 'circle' as Shape2D, label: 'دائرة' },
                  { id: 'ring' as Shape2D, label: 'حلقة / فلانشة دائرية' },
                  { id: 'trapezoid' as Shape2D, label: 'شبه منحرف' },
                  { id: 'parallelogram' as Shape2D, label: 'متوازي أضلاع' },
                  { id: 'rhombus' as Shape2D, label: 'معيّن (Rhombus)' },
                  { id: 'ellipse' as Shape2D, label: 'قطع ناقص (بيضوي)' },
                  { id: 'regular_polygon' as Shape2D, label: 'مضلع منتظم (سداسي...)' },
                  { id: 'sector' as Shape2D, label: 'قطاع وقوس دائري' },
                  { id: 'segment' as Shape2D, label: 'قطعة دائرية (وتر)' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setShape2D(s.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      shape2D === s.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Inputs & Controls */}
                <div className="lg:col-span-5 space-y-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                    أبعاد الشكل (بوحدة المتر m)
                  </h3>

                  {shape2D === 'rectangle' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          الطول (Length L):
                        </label>
                        <SmartNumberInput
                          min={0.01}
                          max={10000}
                          step={0.5}
                          fallback={5}
                          value={rectLength}
                          onChange={setRectLength}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          العرض (Width W):
                        </label>
                        <SmartNumberInput
                          min={0.01}
                          max={10000}
                          step={0.5}
                          fallback={3}
                          value={rectWidth}
                          onChange={setRectWidth}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'triangle' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طريقة الحساب:</label>
                        <select
                          value={triMode}
                          onChange={(e) => setTriMode(e.target.value as any)}
                          className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="base_height">قاعدة وارتفاع (0.5 × b × h)</option>
                          <option value="equilateral">مثلث متساوي الأضلاع</option>
                          <option value="heron">أطوال الأضلاع الثلاثة (صيغة هيرون a, b, c)</option>
                        </select>
                      </div>

                      {triMode === 'base_height' && (
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القاعدة (b)</label>
                            <SmartNumberInput
                              min={0.01}
                              max={10000}
                              step={0.5}
                              fallback={4}
                              value={triBase}
                              onChange={setTriBase}
                              className="w-full h-8"
                              inputClassName="text-sm font-bold font-mono px-2"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع (h)</label>
                            <SmartNumberInput
                              min={0.01}
                              max={10000}
                              step={0.5}
                              fallback={3}
                              value={triHeight}
                              onChange={setTriHeight}
                              className="w-full h-8"
                              inputClassName="text-sm font-bold font-mono px-2"
                            />
                          </div>
                        </div>
                      )}

                      {triMode === 'equilateral' && (
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول الضلع (s)</label>
                          <SmartNumberInput
                            min={0.01}
                            max={10000}
                            step={0.5}
                            fallback={4}
                            value={triBase}
                            onChange={setTriBase}
                            className="w-full h-8"
                            inputClassName="text-sm font-bold font-mono px-2"
                          />
                        </div>
                      )}

                      {triMode === 'heron' && (
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ضلع A</label>
                            <SmartNumberInput
                              min={0.01}
                              max={10000}
                              step={0.5}
                              fallback={3}
                              value={triA}
                              onChange={setTriA}
                              className="w-full h-7"
                              inputClassName="text-xs font-mono font-bold px-1"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ضلع B</label>
                            <SmartNumberInput
                              min={0.01}
                              max={10000}
                              step={0.5}
                              fallback={4}
                              value={triB}
                              onChange={setTriB}
                              className="w-full h-7"
                              inputClassName="text-xs font-mono font-bold px-1"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ضلع C</label>
                            <SmartNumberInput
                              min={0.01}
                              max={10000}
                              step={0.5}
                              fallback={5}
                              value={triC}
                              onChange={setTriC}
                              className="w-full h-7"
                              inputClassName="text-xs font-mono font-bold px-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {shape2D === 'circle' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          نصف القطر (Radius r):
                        </label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.25}
                          fallback={2.5}
                          value={circRadius}
                          onChange={setCircRadius}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        القطر الموازي (2r) = {(circRadius * 2).toFixed(3)} م
                      </div>
                    </div>
                  )}

                  {shape2D === 'ring' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر الخارجي (R)</label>
                        <SmartNumberInput
                          min={0.02}
                          max={5000}
                          step={0.25}
                          fallback={3}
                          value={ringR1}
                          onChange={setRingR1}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر الداخلي (r)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.25}
                          fallback={2}
                          value={ringR2}
                          onChange={setRingR2}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'trapezoid' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القاعدة الصغرى (a)</label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.5}
                            fallback={6}
                            value={trapA}
                            onChange={setTrapA}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القاعدة الكبرى (b)</label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.5}
                            fallback={10}
                            value={trapB}
                            onChange={setTrapB}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع العمودي (h)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={4}
                          value={trapH}
                          onChange={setTrapH}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'parallelogram' && (
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القاعدة (b)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={6}
                          value={paraBase}
                          onChange={setParaBase}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع (h)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={4}
                          value={paraHeight}
                          onChange={setParaHeight}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الضلع المائل (s)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={5}
                          value={paraSide}
                          onChange={setParaSide}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'ellipse' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف المحور الأكبر (a)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.25}
                          fallback={5}
                          value={ellipseA}
                          onChange={setEllipseA}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف المحور الأصغر (b)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.25}
                          fallback={3}
                          value={ellipseB}
                          onChange={setEllipseB}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'regular_polygon' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عدد الأضلاع (n)</label>
                        <SmartNumberInput
                          min={3}
                          max={100}
                          step={1}
                          fallback={6}
                          value={polySides}
                          onChange={setPolySides}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول الضلع (s)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.25}
                          fallback={2}
                          value={polySideLen}
                          onChange={setPolySideLen}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'sector' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر (r)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.25}
                          fallback={4}
                          value={sectorR}
                          onChange={setSectorR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الزاوية بالدرجات (°)</label>
                        <SmartNumberInput
                          min={1}
                          max={360}
                          step={5}
                          fallback={60}
                          value={sectorAngleDeg}
                          onChange={setSectorAngleDeg}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'rhombus' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القطر الأول (d₁)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={6}
                          value={rhombD1}
                          onChange={setRhombD1}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القطر الثاني (d₂)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={4}
                          value={rhombD2}
                          onChange={setRhombD2}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {shape2D === 'segment' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر الدائرة (r)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.25}
                          fallback={3}
                          value={segR}
                          onChange={setSegR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ارتفاع القطعة (h)</label>
                        <SmartNumberInput
                          min={0.05}
                          max={segR * 2}
                          step={0.1}
                          fallback={1}
                          value={segH}
                          onChange={setSegH}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Outputs & Visual Representation */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                        المساحة الإجمالية (Area)
                      </div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                        {calc2D.areaM2.toFixed(3)} m²
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {Math.round(calc2D.areaCm2).toLocaleString()} cm²
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                        المحيط الخارجي (Perimeter)
                      </div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {calc2D.perimeterM.toFixed(3)} m
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {Math.round(calc2D.perimeterCm).toLocaleString()} cm
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col justify-center">
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                        القانون والصيغة المطبقة
                      </div>
                      <div className="text-[11px] font-mono text-slate-800 dark:text-slate-200 mt-1 break-words">
                        {calc2D.formula}
                      </div>
                    </div>
                  </div>

                  {calc2D.extraNotes && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{calc2D.extraNotes}</span>
                    </div>
                  )}

                  {/* Clean SVG Diagram */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center justify-center min-h-[180px]">
                    <div className="text-[11px] text-slate-400 mb-2">رسم تخطيطي توضيحي للشكل والأبعاد</div>
                    <svg viewBox="0 0 320 160" className="w-full max-w-xs h-36">
                      {shape2D === 'rectangle' && (
                        <g>
                          <rect x="40" y="30" width="240" height="100" fill="#6366f1" fillOpacity="0.15" stroke="#4f46e5" strokeWidth="2.5" rx="4" />
                          <text x="160" y="22" textAnchor="middle" fill="#4f46e5" fontSize="12" fontWeight="bold">L = {rectLength} m</text>
                          <text x="290" y="85" textAnchor="middle" fill="#4f46e5" fontSize="12" fontWeight="bold">W = {rectWidth} m</text>
                          <line x1="40" y1="130" x2="280" y2="30" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="4 4" />
                        </g>
                      )}
                      {shape2D === 'triangle' && (
                        <g>
                          <polygon points="160,25 60,135 260,135" fill="#10b981" fillOpacity="0.15" stroke="#059669" strokeWidth="2.5" />
                          <line x1="160" y1="25" x2="160" y2="135" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />
                          <text x="160" y="152" textAnchor="middle" fill="#059669" fontSize="11" fontWeight="bold">القاعدة Base</text>
                          <text x="175" y="85" fill="#475569" fontSize="11">h</text>
                        </g>
                      )}
                      {shape2D === 'circle' && (
                        <g>
                          <circle cx="160" cy="80" r="60" fill="#3b82f6" fillOpacity="0.15" stroke="#2563eb" strokeWidth="2.5" />
                          <line x1="160" y1="80" x2="220" y2="80" stroke="#2563eb" strokeWidth="2" />
                          <circle cx="160" cy="80" r="3" fill="#2563eb" />
                          <text x="190" y="74" textAnchor="middle" fill="#2563eb" fontSize="11" fontWeight="bold">r = {circRadius} m</text>
                        </g>
                      )}
                      {shape2D === 'ring' && (
                        <g>
                          <circle cx="160" cy="80" r="65" fill="#f59e0b" fillOpacity="0.1" stroke="#d97706" strokeWidth="2.5" />
                          <circle cx="160" cy="80" r="40" className="fill-white dark:fill-slate-900" stroke="#d97706" strokeWidth="2" strokeDasharray="3 3" />
                          <text x="160" y="84" textAnchor="middle" fill="#d97706" fontSize="10" fontWeight="bold">حلقة مفرغة</text>
                        </g>
                      )}
                      {shape2D === 'trapezoid' && (
                        <g>
                          <polygon points="100,35 220,35 270,135 50,135" fill="#8b5cf6" fillOpacity="0.15" stroke="#7c3aed" strokeWidth="2.5" />
                          <text x="160" y="27" textAnchor="middle" fill="#7c3aed" fontSize="11">a = {trapA} m</text>
                          <text x="160" y="150" textAnchor="middle" fill="#7c3aed" fontSize="11">b = {trapB} m</text>
                          <line x1="100" y1="35" x2="100" y2="135" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />
                          <text x="115" y="90" fill="#64748b" fontSize="10">h</text>
                        </g>
                      )}
                      {shape2D === 'parallelogram' && (
                        <g>
                          <polygon points="90,35 270,35 230,135 50,135" fill="#ec4899" fillOpacity="0.15" stroke="#db2777" strokeWidth="2.5" />
                          <text x="140" y="150" textAnchor="middle" fill="#db2777" fontSize="11">Base = {paraBase} m</text>
                          <line x1="90" y1="35" x2="90" y2="135" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />
                          <text x="105" y="90" fill="#64748b" fontSize="10">h</text>
                        </g>
                      )}
                      {shape2D === 'ellipse' && (
                        <g>
                          <ellipse cx="160" cy="80" rx="90" ry="50" fill="#06b6d4" fillOpacity="0.15" stroke="#0891b2" strokeWidth="2.5" />
                          <line x1="160" y1="80" x2="250" y2="80" stroke="#0891b2" strokeWidth="2" />
                          <line x1="160" y1="80" x2="160" y2="30" stroke="#0891b2" strokeWidth="2" />
                          <text x="205" y="75" textAnchor="middle" fill="#0891b2" fontSize="10" fontWeight="bold">a = {ellipseA}</text>
                          <text x="175" y="55" textAnchor="middle" fill="#0891b2" fontSize="10" fontWeight="bold">b = {ellipseB}</text>
                        </g>
                      )}
                      {shape2D === 'regular_polygon' && (
                        <g>
                          <circle cx="160" cy="80" r="55" fill="none" stroke="#cbd5e1" strokeDasharray="3 3" />
                          <polygon points="160,25 208,52 208,108 160,135 112,108 112,52" fill="#14b8a6" fillOpacity="0.15" stroke="#0d9488" strokeWidth="2.5" />
                          <text x="160" y="85" textAnchor="middle" fill="#0d9488" fontSize="11" fontWeight="bold">{polySides} أضلاع</text>
                        </g>
                      )}
                      {shape2D === 'sector' && (
                        <g>
                          <path d="M 160 80 L 220 80 A 60 60 0 0 0 190 28 Z" fill="#f97316" fillOpacity="0.2" stroke="#ea580c" strokeWidth="2" />
                          <text x="175" y="70" fill="#ea580c" fontSize="10" fontWeight="bold">{sectorAngleDeg}°</text>
                          <text x="195" y="95" fill="#ea580c" fontSize="10">r = {sectorR} m</text>
                        </g>
                      )}
                      {shape2D === 'rhombus' && (
                        <g>
                          <polygon points="160,22 250,80 160,138 70,80" fill="#6366f1" fillOpacity="0.16" stroke="#4f46e5" strokeWidth="2.5" />
                          <line x1="70" y1="80" x2="250" y2="80" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
                          <line x1="160" y1="22" x2="160" y2="138" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
                          <text x="205" y="74" fill="#4f46e5" fontSize="10" fontWeight="bold">d₁ = {rhombD1}</text>
                          <text x="168" y="50" fill="#4f46e5" fontSize="10" fontWeight="bold">d₂ = {rhombD2}</text>
                        </g>
                      )}
                      {shape2D === 'segment' && (
                        <g>
                          <circle cx="160" cy="85" r="56" fill="none" stroke="#cbd5e1" strokeDasharray="3 3" />
                          <path d="M 112 55 A 56 56 0 0 1 208 55 Z" fill="#0ea5e9" fillOpacity="0.25" stroke="#0284c7" strokeWidth="2.5" />
                          <line x1="160" y1="29" x2="160" y2="55" stroke="#0284c7" strokeWidth="1.5" />
                          <text x="160" y="72" textAnchor="middle" fill="#0284c7" fontSize="10" fontWeight="bold">h = {segH} | r = {segR}</text>
                        </g>
                      )}
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: 3D SOLIDS (VOLUMES, AREAS & MATERIAL WEIGHTS)       */}
          {/* ========================================================= */}
          {activeTab === '3d_solids' && (
            <div className="space-y-4">
              {/* Solid Select Bar */}
              <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                {[
                  { id: 'box' as Solid3D, label: 'متوازي مستطيلات ومكعب' },
                  { id: 'cylinder' as Solid3D, label: 'أسطوانة مصمتة' },
                  { id: 'hollow_cylinder' as Solid3D, label: 'أنبوب / ماسورة مجوفة' },
                  { id: 'cone' as Solid3D, label: 'مخروط' },
                  { id: 'frustum' as Solid3D, label: 'مخروط ناقص' },
                  { id: 'sphere' as Solid3D, label: 'كرة كاملة' },
                  { id: 'hemisphere' as Solid3D, label: 'نصف كرة' },
                  { id: 'pyramid' as Solid3D, label: 'هرم رباعي' },
                  { id: 'torus' as Solid3D, label: 'طوروس (حلقة O-Ring)' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSolid3D(s.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      solid3D === s.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Inputs & Material Selection */}
                <div className="lg:col-span-5 space-y-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                  <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                    أبعاد المجسم (بوحدة المتر m)
                  </h3>

                  {solid3D === 'box' && (
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الطول (L)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.5}
                          fallback={2}
                          value={boxL}
                          onChange={setBoxL}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">العرض (W)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.5}
                          fallback={1.2}
                          value={boxW}
                          onChange={setBoxW}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع (H)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.5}
                          fallback={0.8}
                          value={boxH}
                          onChange={setBoxH}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                    </div>
                  )}

                  {solid3D === 'cylinder' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر (r)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.1}
                          fallback={0.5}
                          value={cylR}
                          onChange={setCylR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع (h)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.5}
                          fallback={2}
                          value={cylH}
                          onChange={setCylH}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {solid3D === 'hollow_cylinder' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر الخارجي (R)</label>
                          <SmartNumberInput
                            min={0.02}
                            max={5000}
                            step={0.05}
                            fallback={0.3}
                            value={hollowCylR1}
                            onChange={setHollowCylR1}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر الداخلي (r)</label>
                          <SmartNumberInput
                            min={0.01}
                            max={5000}
                            step={0.05}
                            fallback={0.26}
                            value={hollowCylR2}
                            onChange={setHollowCylR2}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول الماسورة (h)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={3}
                          value={hollowCylH}
                          onChange={setHollowCylH}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>
                  )}

                  {solid3D === 'cone' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر القاعدة (r)</label>
                        <SmartNumberInput
                          min={0.05}
                          max={5000}
                          step={0.25}
                          fallback={1}
                          value={coneR}
                          onChange={setConeR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع العمودي (h)</label>
                        <SmartNumberInput
                          min={0.05}
                          max={5000}
                          step={0.5}
                          fallback={2.5}
                          value={coneH}
                          onChange={setConeH}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {solid3D === 'frustum' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر القاعدة الكبرى (R)</label>
                          <SmartNumberInput
                            min={0.1}
                            max={5000}
                            step={0.25}
                            fallback={1.5}
                            value={frustumR1}
                            onChange={setFrustumR1}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر القاعدة الصغرى (r)</label>
                          <SmartNumberInput
                            min={0.05}
                            max={5000}
                            step={0.25}
                            fallback={0.8}
                            value={frustumR2}
                            onChange={setFrustumR2}
                            className="w-full h-7"
                            inputClassName="text-xs font-mono font-bold px-1"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع (h)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={2}
                          value={frustumH}
                          onChange={setFrustumH}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>
                  )}

                  {(solid3D === 'sphere' || solid3D === 'hemisphere') && (
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        نصف قطر الكرة (Radius r):
                      </label>
                      <SmartNumberInput
                        min={0.05}
                        max={5000}
                        step={0.25}
                        fallback={1}
                        value={sphereR}
                        onChange={setSphereR}
                        className="w-full h-8"
                        inputClassName="text-sm font-bold font-mono px-2"
                      />
                    </div>
                  )}

                  {solid3D === 'pyramid' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول ضلع القاعدة المربعة (s)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={3}
                          value={pyramidBase}
                          onChange={setPyramidBase}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الارتفاع العمودي (h)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.5}
                          fallback={4}
                          value={pyramidH}
                          onChange={setPyramidH}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {solid3D === 'torus' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف القطر الأكبر للحلقة (R)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={5000}
                          step={0.2}
                          fallback={1.2}
                          value={torusMajorR}
                          onChange={setTorusMajorR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر مقطع الأنبوب (r)</label>
                        <SmartNumberInput
                          min={0.01}
                          max={5000}
                          step={0.05}
                          fallback={0.2}
                          value={torusMinorR}
                          onChange={setTorusMinorR}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  )}

                  {/* Material & Density Picker */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                      <Scale className="w-3.5 h-3.5 text-indigo-600" />
                      <span>حاسبة وزن وكتلة القطعة (نوع المادة):</span>
                    </div>
                    <select
                      value={selectedMatId}
                      onChange={(e) => setSelectedMatId(e.target.value)}
                      className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <optgroup label="المعادن">
                        {MATERIAL_DENSITIES.filter((m) => m.category === 'metals').map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.density} kg/m³)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="المواد الإنشائية">
                        {MATERIAL_DENSITIES.filter((m) => m.category === 'construction').map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.density} kg/m³)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="السوائل والزيوت">
                        {MATERIAL_DENSITIES.filter((m) => m.category === 'fluids').map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.density} kg/m³)
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="مواد أخرى">
                        {MATERIAL_DENSITIES.filter((m) => m.category === 'other').map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.density} kg/m³)
                          </option>
                        ))}
                      </optgroup>
                      <option value="custom">كثافة مخصصة (Custom Density)...</option>
                    </select>

                    {selectedMatId === 'custom' && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-[11px] text-slate-500 whitespace-nowrap">الكثافة (kg/m³):</span>
                        <SmartNumberInput
                          min={1}
                          max={30000}
                          step={50}
                          fallback={7850}
                          value={customDensity}
                          onChange={setCustomDensity}
                          className="w-36 h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* 3D Outputs */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">
                        الحجم الفعلي (Volume)
                      </div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                        {calc3D.volumeM3.toFixed(3)} m³
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {Math.round(calc3D.volumeLiters).toLocaleString()} لتر (Liters)
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                        الكتلة الإجمالية (Mass)
                      </div>
                      <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                        {calc3D.massKg >= 1000
                          ? `${calc3D.massTon.toFixed(3)} طن`
                          : `${calc3D.massKg.toFixed(1)} kg`}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {Math.round(calc3D.massKg).toLocaleString()} كجم · ({calc3D.weightKn.toFixed(2)} kN)
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                        المساحة السطحية الكلية
                      </div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {calc3D.surfaceAreaM2.toFixed(3)} m²
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        جانبية: {calc3D.lateralAreaM2.toFixed(3)} m²
                      </div>
                    </div>
                  </div>

                  {calc3D.extraNotes && (
                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{calc3D.extraNotes}</span>
                    </div>
                  )}

                  {/* Mechanical & Civil Weight Summary Table */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                      <span>مقارنة سريعة لوزن هذا المجسم بمختلف المواد الشائعة:</span>
                      <span className="text-[10.5px] text-slate-500 font-mono font-normal">الحجم = {calc3D.volumeM3.toFixed(3)} m³</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                      <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div className="text-[10px] text-slate-500 font-sans">حديد صلب (7850)</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                          {((calc3D.volumeM3 * 7850) / 1000).toFixed(2)} طن
                        </div>
                      </div>
                      <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div className="text-[10px] text-slate-500 font-sans">خرسانة مسلحة (2450)</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                          {((calc3D.volumeM3 * 2450) / 1000).toFixed(2)} طن
                        </div>
                      </div>
                      <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div className="text-[10px] text-slate-500 font-sans">ألمنيوم (2700)</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                          {((calc3D.volumeM3 * 2700) / 1000).toFixed(2)} طن
                        </div>
                      </div>
                      <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                        <div className="text-[10px] text-slate-500 font-sans">ماء / سوائل (1000)</div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                          {((calc3D.volumeM3 * 1000) / 1000).toFixed(2)} طن
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3D Solid SVG Diagram & Formula */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        القوانين الهندسية للمجسم:
                      </div>
                      <div dir="ltr" className="text-xs font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/70 p-2 rounded border border-slate-200 dark:border-slate-700">
                        {calc3D.formula}
                      </div>
                    </div>
                    <svg viewBox="0 0 220 130" className="w-44 h-28 shrink-0">
                      {solid3D === 'box' && (
                        <g fill="#6366f1" fillOpacity="0.14" stroke="#4f46e5" strokeWidth="2">
                          <polygon points="40,45 130,45 130,105 40,105" />
                          <polygon points="40,45 75,20 165,20 130,45" />
                          <polygon points="130,45 165,20 165,80 130,105" />
                        </g>
                      )}
                      {solid3D === 'cylinder' && (
                        <g stroke="#0284c7" strokeWidth="2">
                          <path d="M 60 35 L 60 95 A 50 14 0 0 0 160 95 L 160 35" fill="#0ea5e9" fillOpacity="0.14" />
                          <ellipse cx="110" cy="35" rx="50" ry="14" fill="#0ea5e9" fillOpacity="0.22" />
                        </g>
                      )}
                      {solid3D === 'hollow_cylinder' && (
                        <g stroke="#d97706" strokeWidth="2">
                          <path d="M 55 35 L 55 95 A 55 15 0 0 0 165 95 L 165 35" fill="#f59e0b" fillOpacity="0.14" />
                          <ellipse cx="110" cy="35" rx="55" ry="15" fill="#f59e0b" fillOpacity="0.2" />
                          <ellipse cx="110" cy="35" rx="30" ry="8" className="fill-white dark:fill-slate-900" />
                        </g>
                      )}
                      {solid3D === 'cone' && (
                        <g stroke="#059669" strokeWidth="2">
                          <path d="M 110 20 L 60 100 A 50 13 0 0 0 160 100 Z" fill="#10b981" fillOpacity="0.15" />
                          <ellipse cx="110" cy="100" rx="50" ry="13" fill="#10b981" fillOpacity="0.2" strokeDasharray="3 2" />
                        </g>
                      )}
                      {solid3D === 'frustum' && (
                        <g stroke="#7c3aed" strokeWidth="2">
                          <path d="M 80 35 L 55 100 A 55 13 0 0 0 165 100 L 140 35" fill="#8b5cf6" fillOpacity="0.15" />
                          <ellipse cx="110" cy="35" rx="30" ry="8" fill="#8b5cf6" fillOpacity="0.22" />
                          <ellipse cx="110" cy="100" rx="55" ry="13" fill="none" strokeDasharray="3 2" />
                        </g>
                      )}
                      {solid3D === 'sphere' && (
                        <g stroke="#2563eb" strokeWidth="2">
                          <circle cx="110" cy="65" r="46" fill="#3b82f6" fillOpacity="0.15" />
                          <ellipse cx="110" cy="65" rx="46" ry="14" fill="none" strokeDasharray="3 3" />
                        </g>
                      )}
                      {solid3D === 'hemisphere' && (
                        <g stroke="#0891b2" strokeWidth="2">
                          <path d="M 60 85 A 50 50 0 0 1 160 85" fill="#06b6d4" fillOpacity="0.18" />
                          <ellipse cx="110" cy="85" rx="50" ry="13" fill="#06b6d4" fillOpacity="0.25" />
                        </g>
                      )}
                      {solid3D === 'pyramid' && (
                        <g stroke="#db2777" strokeWidth="2" fill="#ec4899" fillOpacity="0.14">
                          <polygon points="110,18 55,98 135,112" />
                          <polygon points="110,18 135,112 170,86" />
                          <line x1="110" y1="18" x2="90" y2="75" strokeDasharray="3 3" />
                        </g>
                      )}
                      {solid3D === 'torus' && (
                        <g stroke="#ea580c" strokeWidth="2">
                          <ellipse cx="110" cy="65" rx="68" ry="34" fill="#f97316" fillOpacity="0.16" />
                          <ellipse cx="110" cy="65" rx="30" ry="13" className="fill-white dark:fill-slate-900" />
                        </g>
                      )}
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: MECHANICAL ENGINEERING CALCULATOR                  */}
          {/* ========================================================= */}
          {activeTab === 'mechanical' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'torque_rpm' as MechSubTab, label: 'العزم والقدرة والسرعة (T - kW - RPM)', icon: Gauge },
                  { id: 'gear_pulley' as MechSubTab, label: 'نسب التروس والبكرات والسيور', icon: Cog },
                  { id: 'hydraulic_stress' as MechSubTab, label: 'الأسطوانات الهيدروليكية والقوى', icon: Wrench },
                  { id: 'steel_profiles' as MechSubTab, label: 'خصائص مقاطع الحديد (I-Beam / مواسير)', icon: Layers },
                ].map((st) => {
                  const Icon = st.icon;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setMechSubTab(st.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                        mechSubTab === st.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {st.label}
                    </button>
                  );
                })}
              </div>

              {/* 3.1 Torque & Power */}
              {mechSubTab === 'torque_rpm' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      بيانات المحرك الميكانيكي والعمود الدوار
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">القدرة (kW)</label>
                        <SmartNumberInput
                          min={0.05}
                          max={5000}
                          step={0.5}
                          fallback={7.5}
                          value={mechPowerKw}
                          onChange={setMechPowerKw}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">السرعة الدورانية (RPM)</label>
                        <SmartNumberInput
                          min={1}
                          max={30000}
                          step={50}
                          fallback={1450}
                          value={mechRpm}
                          onChange={setMechRpm}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الكفاءة الميكانيكية (%)</label>
                        <SmartNumberInput
                          min={10}
                          max={100}
                          step={1}
                          fallback={92}
                          value={mechEffPct}
                          onChange={setMechEffPct}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نصف قطر البكرة/الترس (mm)</label>
                        <SmartNumberInput
                          min={5}
                          max={5000}
                          step={10}
                          fallback={120}
                          value={mechRadiusMm}
                          onChange={setMechRadiusMm}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">عزم الدوران الناتج (Torque)</div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                        {mechTorqueCalc.torqueNm.toFixed(1)} N·m
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">{(mechTorqueCalc.torqueNm / 9.81).toFixed(2)} kgf·m</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">القوة المماسية على المحيط</div>
                      <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                        {Math.round(mechTorqueCalc.tangentialForceN)} N
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {(mechTorqueCalc.tangentialForceN / 9.81).toFixed(1)} kgf
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">السرعة الزاوية والقدرة</div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {mechTorqueCalc.omega.toFixed(1)} rad/s
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">{mechTorqueCalc.hp.toFixed(2)} HP</div>
                    </div>

                    <div className="col-span-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 font-mono" dir="ltr">
                      T (N·m) = (9549.3 × P_kW × η) / RPM &nbsp;|&nbsp; F_tan = T / r
                    </div>
                  </div>
                </div>
              )}

              {/* 3.2 Gear & Pulley */}
              {mechSubTab === 'gear_pulley' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      أقطار البكرات أو عدد أسنان التروس
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">قطر القائد D1 / أسنان Z1</label>
                        <SmartNumberInput
                          min={1}
                          max={5000}
                          step={10}
                          fallback={120}
                          value={gearD1}
                          onChange={setGearD1}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">قطر المنقاد D2 / أسنان Z2</label>
                        <SmartNumberInput
                          min={1}
                          max={5000}
                          step={10}
                          fallback={360}
                          value={gearD2}
                          onChange={setGearD2}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">سرعة الدخل N1 (RPM)</label>
                        <SmartNumberInput
                          min={1}
                          max={30000}
                          step={50}
                          fallback={1450}
                          value={gearN1Rpm}
                          onChange={setGearN1Rpm}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عزم الدخل (N·m)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={50000}
                          step={5}
                          fallback={50}
                          value={gearInputTorque}
                          onChange={setGearInputTorque}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">نسبة التخفيض / النقل (Ratio)</div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1" dir="ltr">
                        {mechGearCalc.ratio.toFixed(2)} : 1
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">سرعة الخرج (Output RPM)</div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {mechGearCalc.outRpm.toFixed(1)} RPM
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">عزم الخرج المتضاعف</div>
                      <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                        {mechGearCalc.outTorque.toFixed(1)} N·m
                      </div>
                    </div>

                    <div className="col-span-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs flex justify-between items-center">
                      <span>السرعة الخطية للسير (عند استخدام قطر D1 بالملليمتر):</span>
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {mechGearCalc.beltSpeedMs.toFixed(2)} m/s
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* 3.3 Hydraulic Cylinder & Forces */}
              {mechSubTab === 'hydraulic_stress' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      أبعاد البستم الهيدروليكي والضغط
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">قطر البستم الداخلي (mm)</label>
                        <SmartNumberInput
                          min={10}
                          max={1000}
                          step={5}
                          fallback={100}
                          value={hydBoreMm}
                          onChange={setHydBoreMm}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">قطر ذراع البستم Rod (mm)</label>
                        <SmartNumberInput
                          min={5}
                          max={hydBoreMm - 2}
                          step={5}
                          fallback={50}
                          value={hydRodMm}
                          onChange={setHydRodMm}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الضغط (Bar)</label>
                        <SmartNumberInput
                          min={1}
                          max={700}
                          step={10}
                          fallback={180}
                          value={hydPressBar}
                          onChange={setHydPressBar}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">التدفق (L/min)</label>
                        <SmartNumberInput
                          min={1}
                          max={1000}
                          step={5}
                          fallback={30}
                          value={hydFlowLpm}
                          onChange={setHydFlowLpm}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الشوط (mm)</label>
                        <SmartNumberInput
                          min={10}
                          max={5000}
                          step={50}
                          fallback={500}
                          value={hydStrokeMm}
                          onChange={setHydStrokeMm}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">قوة الدفع (Push Force)</div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                        {mechHydCalc.pushTons.toFixed(2)} طن
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">{mechHydCalc.pushKn.toFixed(1)} kN</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">قوة السحب (Pull Force)</div>
                      <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                        {mechHydCalc.pullTons.toFixed(2)} طن
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">{mechHydCalc.pullKn.toFixed(1)} kN</div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">القدرة الهيدروليكية</div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {mechHydCalc.hydPowerKw.toFixed(1)} kW
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">زمن الشوط: {mechHydCalc.extendTimeS.toFixed(1)} ث</div>
                    </div>

                    <div className="col-span-full p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs grid grid-cols-2 gap-2">
                      <div>
                        سرعة التمدد: <strong className="font-mono text-indigo-600">{mechHydCalc.extendSpeedMmS.toFixed(1)} mm/s</strong>
                      </div>
                      <div>
                        سرعة الرجوع: <strong className="font-mono text-amber-600">{mechHydCalc.retractSpeedMmS.toFixed(1)} mm/s</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3.4 Structural Steel Profiles */}
              {mechSubTab === 'steel_profiles' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">شكل مقطع الحديد</label>
                      <select
                        value={profKind}
                        onChange={(e) => setProfKind(e.target.value as ProfileKind)}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="ibeam">كمرة حرف I / H (IPE / HEA / I-Beam)</option>
                        <option value="rect_tube">تيوب مربع أو مستطيل مجوف (RHS / SHS)</option>
                        <option value="pipe">ماسورة دائرية مجوفة (Pipe)</option>
                        <option value="round_bar">شافت / عمود دائري مصمت (Solid Shaft)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                          {profKind === 'pipe' || profKind === 'round_bar' ? 'القطر الخارجي (mm)' : 'الارتفاع H (mm)'}
                        </label>
                        <SmartNumberInput
                          min={5}
                          max={2000}
                          step={10}
                          fallback={200}
                          value={profH}
                          onChange={setProfH}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      {(profKind === 'ibeam' || profKind === 'rect_tube') && (
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">العرض B (mm)</label>
                          <SmartNumberInput
                            min={5}
                            max={1000}
                            step={5}
                            fallback={100}
                            value={profB}
                            onChange={setProfB}
                            className="w-full h-7"
                            inputClassName="text-xs font-bold font-mono px-1"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {profKind !== 'round_bar' && (
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                            {profKind === 'ibeam' ? 'سُمك العصب tw' : 'السماكة t (mm)'}
                          </label>
                          <SmartNumberInput
                            min={1}
                            max={100}
                            step={0.5}
                            fallback={5.6}
                            value={profTw}
                            onChange={setProfTw}
                            className="w-full h-7"
                            inputClassName="text-xs font-bold font-mono px-1"
                          />
                        </div>
                      )}
                      {profKind === 'ibeam' && (
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">سُمك الشفة tf</label>
                          <SmartNumberInput
                            min={1}
                            max={100}
                            step={0.5}
                            fallback={8.5}
                            value={profTf}
                            onChange={setProfTf}
                            className="w-full h-7"
                            inputClassName="text-xs font-bold font-mono px-1"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الطول الكلي (m)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={200}
                          step={1}
                          fallback={6}
                          value={profLenM}
                          onChange={setProfLenM}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start">
                    <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                      <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">وزن المتر الطولي</div>
                      <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                        {mechProfileCalc.weightPerM.toFixed(2)} kg/m
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">الإجمالي لـ {profLenM}م: {mechProfileCalc.totalWeightKg.toFixed(1)} kg</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">مساحة المقطع (Area)</div>
                      <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                        {mechProfileCalc.areaCm2.toFixed(2)} cm²
                      </div>
                    </div>

                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">عزم القصور الذاتي (Ix)</div>
                      <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                        {Math.round(mechProfileCalc.ixCm4)} cm⁴
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">معامل المقطع Wx: {mechProfileCalc.wxCm3.toFixed(1)} cm³</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: BEARINGS FINDER & SPECIFICATIONS (d-D-B / CODE)    */}
          {/* ========================================================= */}
          {activeTab === 'bearings' && (
            <div className="space-y-4">
              {/* Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBearingMode('by_dims')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      bearingMode === 'by_dims'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    تحديد رقم البيرنج عبر الأبعاد (الداخلي d · الخارجي D · السماكة B)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBearingMode('by_code')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      bearingMode === 'by_code'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" />
                    البحث برقم البيرنج لإظهار التفاصيل (مثل 6205-2RS)
                  </button>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {BEARINGS_CATALOG.length} مقاس قياسي (ISO)
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Column: Search Controls & Match List */}
                <div className="lg:col-span-5 space-y-3.5">
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3.5">
                    {bearingMode === 'by_dims' ? (
                      <>
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            أدخل أبعاد البيرنج بالملليمتر (mm)
                          </h3>
                          <span className="text-[10.5px] text-slate-500">يمكنك تعطيل أي بُعد لتوسيع البحث</span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="space-y-1">
                            <label className="flex items-center gap-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={useInnerD}
                                onChange={(e) => setUseInnerD(e.target.checked)}
                                className="accent-indigo-600"
                              />
                              الداخلي d (mm)
                            </label>
                            <SmartNumberInput
                              min={1}
                              max={500}
                              step={1}
                              fallback={25}
                              value={bInnerD}
                              onChange={(v) => {
                                setUseInnerD(true);
                                setBInnerD(v);
                              }}
                              className="w-full h-8"
                              inputClassName={`text-sm font-bold font-mono px-1.5 ${!useInnerD ? 'opacity-45' : ''}`}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={useOuterD}
                                onChange={(e) => setUseOuterD(e.target.checked)}
                                className="accent-indigo-600"
                              />
                              الخارجي D (mm)
                            </label>
                            <SmartNumberInput
                              min={5}
                              max={800}
                              step={1}
                              fallback={52}
                              value={bOuterD}
                              onChange={(v) => {
                                setUseOuterD(true);
                                setBOuterD(v);
                              }}
                              className="w-full h-8"
                              inputClassName={`text-sm font-bold font-mono px-1.5 ${!useOuterD ? 'opacity-45' : ''}`}
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={useWidthB}
                                onChange={(e) => setUseWidthB(e.target.checked)}
                                className="accent-indigo-600"
                              />
                              السماكة B (mm)
                            </label>
                            <SmartNumberInput
                              min={1}
                              max={300}
                              step={0.5}
                              fallback={15}
                              value={bWidthB}
                              onChange={(v) => {
                                setUseWidthB(true);
                                setBWidthB(v);
                              }}
                              className="w-full h-8"
                              inputClassName={`text-sm font-bold font-mono px-1.5 ${!useWidthB ? 'opacity-45' : ''}`}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] text-slate-600 dark:text-slate-400">سماحية القياس (Tolerance):</span>
                          <div className="flex gap-1">
                            {[
                              { val: 0, label: 'تطابق تام (0)' },
                              { val: 0.5, label: '±0.5 mm' },
                              { val: 2, label: '±2 mm' },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => setBToleranceMm(opt.val)}
                                className={`px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                                  bToleranceMm === opt.val
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10.5px] text-slate-500 mb-1.5">أمثلة مقاسات سريعة:</div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              { label: '25×52×15', d: 25, D: 52, B: 15 },
                              { label: '25×62×17', d: 25, D: 62, B: 17 },
                              { label: '20×47×14', d: 20, D: 47, B: 14 },
                              { label: '30×62×16', d: 30, D: 62, B: 16 },
                              { label: '8×22×7', d: 8, D: 22, B: 7 },
                              { label: '50×90×23', d: 50, D: 90, B: 23 },
                            ].map((p) => (
                              <button
                                key={p.label}
                                type="button"
                                onClick={() => {
                                  setUseInnerD(true);
                                  setUseOuterD(true);
                                  setUseWidthB(true);
                                  setBInnerD(p.d);
                                  setBOuterD(p.D);
                                  setBWidthB(p.B);
                                  setBToleranceMm(0);
                                }}
                                className="py-1 px-1.5 rounded text-[10px] font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer"
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                          اكتب رقم البيرنج (يدعم اللواحق مثل 2RS و ZZ و C3)
                        </h3>
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                          <input
                            type="text"
                            dir="ltr"
                            value={bCodeQuery}
                            onChange={(e) => setBCodeQuery(e.target.value)}
                            placeholder="مثال: 6205-2RS-C3 أو 6308ZZ أو 30206 أو NU205"
                            className="w-full pr-9 pl-3 py-2 text-sm font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {['6205-2RS-C3', '6308ZZ', '608-2RS', '6004', '30206', '22210', 'NU206', 'UC205'].map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setBCodeQuery(c)}
                              className="py-1 px-1 rounded text-[10px] font-mono border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer truncate"
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Matches List */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                    <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {bearingMatches.length > 0
                          ? `النتائج المطابقة (${bearingMatches.length})`
                          : 'لا يوجد تطابق تام — أقرب المقاسات القياسية'}
                      </span>
                      <span className="text-[10.5px] text-slate-500">اختر لعرض التفاصيل</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {(bearingMatches.length > 0 ? bearingMatches : nearestBearingsFallback).map((b) => {
                        const isSelected = activeBearing?.code === b.code;
                        return (
                          <button
                            key={b.code}
                            type="button"
                            onClick={() => {
                              setSelectedBearingCode(b.code);
                              if (bearingMode === 'by_dims') {
                                setBCodeQuery(b.code);
                              }
                            }}
                            className={`w-full px-3.5 py-2 text-right flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-50 dark:bg-indigo-950/50 border-r-4 border-indigo-600'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span dir="ltr" className="text-sm font-mono font-extrabold text-indigo-700 dark:text-indigo-300">
                                  {b.code}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                                  {b.seriesLabel}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {b.typeAr}
                              </div>
                            </div>
                            <div dir="ltr" className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 shrink-0">
                              {b.d} × {b.D} × {b.B} mm
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Full Bearing Specification Card & Blueprint SVG */}
                <div className="lg:col-span-7 space-y-3.5">
                  {activeBearing ? (
                    <>
                      {/* Primary Identity Banner */}
                      <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/80 to-white dark:from-indigo-950/30 dark:to-slate-900 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              {BEARING_CATEGORY_LABELS[activeBearing.category]}
                            </div>
                            <div className="flex items-baseline gap-2.5 mt-0.5">
                              <span dir="ltr" className="text-3xl font-black font-mono text-slate-900 dark:text-white tracking-tight">
                                {activeBearing.code}
                              </span>
                              {bearingMode === 'by_code' && parsedBearingQuery.suffixes.length > 0 && (
                                <span dir="ltr" className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">
                                  {parsedBearingQuery.normalizedInput}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                              {activeBearing.typeAr}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setBearingMode('by_dims');
                                setUseInnerD(true);
                                setUseOuterD(true);
                                setUseWidthB(true);
                                setBInnerD(activeBearing.d);
                                setBOuterD(activeBearing.D);
                                setBWidthB(activeBearing.B);
                              }}
                              className="px-2.5 py-1 rounded text-[11px] font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-500 cursor-pointer"
                            >
                              تعبئة الأبعاد في البحث
                            </button>
                          </div>
                        </div>

                        {/* Primary Dimensions KPIs (d, D, B) */}
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-center">
                            <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">القطر الداخلي (d)</div>
                            <div dir="ltr" className="text-2xl font-black font-mono text-sky-900 dark:text-sky-100 mt-0.5">
                              {activeBearing.d} mm
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">Bore / Shaft Dia</div>
                          </div>
                          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-center">
                            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">القطر الخارجي (D)</div>
                            <div dir="ltr" className="text-2xl font-black font-mono text-amber-900 dark:text-amber-100 mt-0.5">
                              {activeBearing.D} mm
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">Outer Housing OD</div>
                          </div>
                          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-center">
                            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">السماكة / العرض (B)</div>
                            <div dir="ltr" className="text-2xl font-black font-mono text-emerald-900 dark:text-emerald-100 mt-0.5">
                              {activeBearing.B} mm
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono">Width / Thickness</div>
                          </div>
                        </div>

                        {/* Secondary Technical Specs */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-500">التحمل الديناميكي (C)</div>
                            <div dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                              {activeBearing.dynamicLoadKn} kN
                            </div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-500">التحمل الساكن (C₀)</div>
                            <div dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                              {activeBearing.staticLoadKn} kN
                            </div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-500">أقصى سرعة (شحم)</div>
                            <div dir="ltr" className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                              {activeBearing.maxRpmGrease.toLocaleString()} RPM
                            </div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                            <div className="text-[10px] text-slate-500">الوزن التقريبي</div>
                            <div dir="ltr" className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                              {activeBearing.massKg >= 0.1
                                ? `${activeBearing.massKg.toFixed(2)} kg`
                                : `${Math.round(activeBearing.massKg * 1000)} g`}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Scaled Cross-Section & Front View Blueprint SVG */}
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-white">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-indigo-300">
                            المخطط الهندسي لأبعاد البيرنج ({activeBearing.code})
                          </span>
                          <span dir="ltr" className="text-[11px] font-mono text-slate-400">
                            d={activeBearing.d}mm · D={activeBearing.D}mm · B={activeBearing.B}mm
                          </span>
                        </div>
                        {(() => {
                          const ratio = Math.max(0.22, Math.min(0.75, activeBearing.d / activeBearing.D));
                          const outerR = 64;
                          const innerR = outerR * ratio;
                          const ballR = Math.max(4, (outerR - innerR) * 0.28);
                          const pitchR = (outerR + innerR) / 2;
                          const widthPx = Math.max(24, Math.min(82, (activeBearing.B / activeBearing.D) * outerR * 2.1));
                          const ballCount = 10;
                          return (
                            <svg viewBox="0 0 540 165" className="w-full h-36 select-none">
                              {/* Front View (Left) */}
                              <g transform="translate(135, 82)">
                                <circle r={outerR} fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" />
                                <circle r={outerR - 7} fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                                <circle r={innerR + 7} fill="#0f172a" stroke="#64748b" strokeWidth="1" />
                                <circle r={innerR} fill="#020617" stroke="#38bdf8" strokeWidth="2.5" />
                                {Array.from({ length: ballCount }).map((_, idx) => {
                                  const a = (idx * 2 * Math.PI) / ballCount;
                                  return (
                                    <circle
                                      key={idx}
                                      cx={Math.cos(a) * pitchR}
                                      cy={Math.sin(a) * pitchR}
                                      r={ballR}
                                      fill="#cbd5e1"
                                      stroke="#475569"
                                      strokeWidth="1"
                                    />
                                  );
                                })}
                                {/* Inner d dimension line */}
                                <line x1={-innerR} y1="0" x2={innerR} y2="0" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
                                <text x="0" y="-5" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="bold" fontFamily="monospace">
                                  d={activeBearing.d}
                                </text>
                                {/* Outer D dimension line */}
                                <line x1={outerR + 12} y1={-outerR} x2={outerR + 12} y2={outerR} stroke="#fbbf24" strokeWidth="1.5" />
                                <line x1={0} y1={-outerR} x2={outerR + 16} y2={-outerR} stroke="#fbbf24" strokeWidth="1" strokeDasharray="2 2" />
                                <line x1={0} y1={outerR} x2={outerR + 16} y2={outerR} stroke="#fbbf24" strokeWidth="1" strokeDasharray="2 2" />
                                <text x={outerR + 18} y="4" textAnchor="start" fill="#fbbf24" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
                                  D={activeBearing.D}mm
                                </text>
                              </g>

                              {/* Cross-Section View (Right) */}
                              <g transform="translate(390, 82)">
                                {/* Center Shaft Axis */}
                                <line x1={-widthPx / 2 - 24} y1="0" x2={widthPx / 2 + 24} y2="0" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="6 3" />
                                {/* Upper & Lower Outer Race */}
                                <rect x={-widthPx / 2} y={-outerR} width={widthPx} height={(outerR - innerR) * 0.28} fill="#334155" stroke="#f59e0b" strokeWidth="1.8" />
                                <rect x={-widthPx / 2} y={outerR - (outerR - innerR) * 0.28} width={widthPx} height={(outerR - innerR) * 0.28} fill="#334155" stroke="#f59e0b" strokeWidth="1.8" />
                                {/* Upper & Lower Inner Race */}
                                <rect x={-widthPx / 2} y={-innerR - (outerR - innerR) * 0.28} width={widthPx} height={(outerR - innerR) * 0.28} fill="#334155" stroke="#38bdf8" strokeWidth="1.8" />
                                <rect x={-widthPx / 2} y={innerR} width={widthPx} height={(outerR - innerR) * 0.28} fill="#334155" stroke="#38bdf8" strokeWidth="1.8" />
                                {/* Rolling Elements */}
                                {activeBearing.rollingType === 'cylindrical' || activeBearing.rollingType === 'tapered' ? (
                                  <>
                                    <rect x={-widthPx * 0.34} y={-pitchR - ballR * 0.9} width={widthPx * 0.68} height={ballR * 1.8} rx="2" fill="#e2e8f0" stroke="#475569" />
                                    <rect x={-widthPx * 0.34} y={pitchR - ballR * 0.9} width={widthPx * 0.68} height={ballR * 1.8} rx="2" fill="#e2e8f0" stroke="#475569" />
                                  </>
                                ) : (
                                  <>
                                    <circle cx="0" cy={-pitchR} r={ballR} fill="#e2e8f0" stroke="#475569" />
                                    <circle cx="0" cy={pitchR} r={ballR} fill="#e2e8f0" stroke="#475569" />
                                  </>
                                )}
                                {/* Width B dimension */}
                                <line x1={-widthPx / 2} y1={-outerR - 12} x2={widthPx / 2} y2={-outerR - 12} stroke="#34d399" strokeWidth="1.8" />
                                <line x1={-widthPx / 2} y1={-outerR} x2={-widthPx / 2} y2={-outerR - 16} stroke="#34d399" strokeWidth="1" />
                                <line x1={widthPx / 2} y1={-outerR} x2={widthPx / 2} y2={-outerR - 16} stroke="#34d399" strokeWidth="1" />
                                <text x="0" y={-outerR - 16} textAnchor="middle" fill="#34d399" fontSize="10.5" fontWeight="bold" fontFamily="monospace">
                                  B = {activeBearing.B} mm
                                </text>
                              </g>
                            </svg>
                          );
                        })()}
                      </div>

                      {/* ISO Bore Rule + Suffix Decoder Explanations */}
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 text-xs">
                        {activeBoreExplanation && (
                          <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-semibold">
                            <Info className="w-4 h-4 shrink-0" />
                            <span>{activeBoreExplanation}</span>
                          </div>
                        )}
                        {bearingMode === 'by_code' && parsedBearingQuery.suffixes.length > 0 ? (
                          <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <div className="font-bold text-slate-800 dark:text-slate-100">تفسير رموز ولواحق الرقم المدخل:</div>
                            {parsedBearingQuery.suffixes.map((s) => (
                              <div key={s.token} className="flex items-start gap-2 text-[11.5px]">
                                <span dir="ltr" className="font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 shrink-0">
                                  {s.token}
                                </span>
                                <span className="text-slate-600 dark:text-slate-300">{s.meaningAr}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            رموز الحماية الشائعة: <strong className="font-mono">ZZ / 2Z</strong> غطاء معدني مزدوج ·{' '}
                            <strong className="font-mono">2RS / DDU</strong> مانع تسرب مطاطي مزدوج ·{' '}
                            <strong className="font-mono">C3</strong> خلوص حراري أوسع لمحركات الكهرباء.
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                      أدخل أبعاد البيرنج أو رقمه لعرض التفاصيل الهندسية.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: CIVIL & ARCHITECTURAL QUANTITIES ESTIMATOR          */}
          {/* ========================================================= */}
          {activeTab === 'civil_arch' && (
            <div className="space-y-4">
              {/* Subtabs */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'concrete_rebar' as CivilSubTab, label: 'الخرسانة المسلحة وتقدير حديد التسليح', icon: HardHat },
                  { id: 'blockwork' as CivilSubTab, label: 'حوائط الطابوق / البلوك والمونة', icon: Grid3x3 },
                  { id: 'tiling_paint' as CivilSubTab, label: 'تشطيبات البلاط والدهانات', icon: Paintbrush },
                  { id: 'earthwork' as CivilSubTab, label: 'أعمال الحفر والردم والانتفاش', icon: Truck },
                ].map((st) => {
                  const Icon = st.icon;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setCivilSubTab(st.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                        civilSubTab === st.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {st.label}
                    </button>
                  );
                })}
              </div>

              {/* Subtab 1: Concrete & Rebar */}
              {civilSubTab === 'concrete_rebar' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      بيانات العنصر الخرساني
                    </h3>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نوع العنصر الإنشائي</label>
                      <select
                        value={concType}
                        onChange={(e) => setConcType(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="slab">سقف / بلاطة خرسانية (Slab) - تسليح ~90 kg/m³</option>
                        <option value="beam">كمرة / جسر خرساني (Beam) - تسليح ~130 kg/m³</option>
                        <option value="column">أعمدة خرسانية (Columns) - تسليح ~165 kg/m³</option>
                        <option value="footing">قواعد / أساسات (Footings) - تسليح ~80 kg/m³</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">الطول (m)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={500}
                          step={0.5}
                          fallback={10}
                          value={concL}
                          onChange={setConcL}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">العرض (m)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={500}
                          step={0.5}
                          fallback={8}
                          value={concW}
                          onChange={setConcW}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">السُمك (m)</label>
                        <SmartNumberInput
                          min={0.05}
                          max={5}
                          step={0.05}
                          fallback={0.2}
                          value={concThickness}
                          onChange={setConcThickness}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عدد العناصر المماثلة</label>
                        <SmartNumberInput
                          min={1}
                          max={200}
                          step={1}
                          fallback={1}
                          value={concCount}
                          onChange={setConcCount}
                          className="w-full h-7"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عيار الخلطة (Mix Grade)</label>
                        <select
                          value={concMixGrade}
                          onChange={(e) => setConcMixGrade(e.target.value as any)}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="m20">M20 (300 كجم أسمنت/م³)</option>
                          <option value="m25">M25 (350 كجم أسمنت/م³ - قياسي)</option>
                          <option value="m30">M30 (400 كجم أسمنت/م³ - عالي القوة)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                        <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">حجم الخرسانة (مع 5% هالك)</div>
                        <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                          {concreteCalc.wasteVol.toFixed(2)} m³
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">الصافي الهندسي: {concreteCalc.rawVol.toFixed(2)} m³</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                        <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">حديد التسليح التقديري</div>
                        <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                          {concreteCalc.totalRebarTon.toFixed(2)} طن
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {Math.round(concreteCalc.totalRebarKg)} kg ({concreteCalc.rebarRate} kg/m³)
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">أكياس الأسمنت المطلوبة</div>
                        <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                          {concreteCalc.cementBags} كيس
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {((concreteCalc.cementBags * 50) / 1000).toFixed(2)} طن أسمنت
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">الرمل المطلوب</div>
                        <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                          {concreteCalc.sandM3.toFixed(1)} m³
                        </div>
                        <div className="text-[10px] text-slate-400">رمل ناعم نظيف</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">السن / الحصى المطلوب</div>
                        <div className="text-base font-bold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                          {concreteCalc.gravelM3.toFixed(1)} m³
                        </div>
                        <div className="text-[10px] text-slate-400">تدرج مقاس 1 و 2</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">مياه الخلط</div>
                        <div className="text-base font-bold font-mono text-sky-600 mt-0.5">
                          {Math.round(concreteCalc.waterLiters)} لتر
                        </div>
                        <div className="text-[10px] text-slate-400">ماء صالح للشرب</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 2: Blockwork */}
              {civilSubTab === 'blockwork' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      أبعاد الحائط والفتحات
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول الحائط (m)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={500}
                          step={1}
                          fallback={12}
                          value={wallLength}
                          onChange={setWallLength}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">ارتفاع الحائط (m)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={50}
                          step={0.25}
                          fallback={3}
                          value={wallHeight}
                          onChange={setWallHeight}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        مساحة الفتحات للخصم (أبواب ونوافذ m²):
                      </label>
                      <SmartNumberInput
                        min={0}
                        max={1000}
                        step={0.5}
                        fallback={4.5}
                        value={openingsArea}
                        onChange={setOpeningsArea}
                        className="w-full h-8"
                        inputClassName="text-sm font-bold font-mono px-2"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نوع ومقاس البلوكة</label>
                      <select
                        value={blockType}
                        onChange={(e) => setBlockType(e.target.value as any)}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="block_20">بلوك إسمنتي 40 × 20 × 20 cm (جدران خارجية)</option>
                        <option value="block_15">بلوك إسمنتي 40 × 20 × 15 cm (قواطع وسطية)</option>
                        <option value="block_10">بلوك إسمنتي 40 × 20 × 10 cm (قواطع خفيفة حمامات)</option>
                        <option value="red_brick">طوب أحمر مصمت 25 × 12 × 6 cm (بناء طوبة كاملة)</option>
                      </select>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                        <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">عدد الطابوق الإجمالي (مع 5% هالك)</div>
                        <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                          {blockCalc.totalBlocks} حبة
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">الصافي: {blockCalc.netBlocks} حبة</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">صافي مساحة البناء</div>
                        <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                          {blockCalc.netArea.toFixed(1)} m²
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">الإجمالي بدون خصم: {blockCalc.grossArea.toFixed(1)} m²</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                        <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">أسمنت مونة البناء</div>
                        <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                          {blockCalc.mortarCementBags} كيس
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">حجم المونة: {blockCalc.totalMortarM3.toFixed(2)} m³</div>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                      <span>رمل المونة المطلوب للبناء:</span>
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                        {blockCalc.mortarSandM3.toFixed(2)} m³
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 3: Tiling & Paint */}
              {civilSubTab === 'tiling_paint' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                      1. حاسبة بلاط الأرضيات والكراتين
                    </h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">مساحة التبليط (m²)</label>
                        <SmartNumberInput
                          min={1}
                          max={5000}
                          step={5}
                          fallback={65}
                          value={tileAreaM2}
                          onChange={setTileAreaM2}
                          className="w-full h-8"
                          inputClassName="text-sm font-bold font-mono px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">مقاس البلاطة</label>
                        <select
                          value={tileSize}
                          onChange={(e) => setTileSize(e.target.value as any)}
                          className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value="60x60">60 × 60 cm (0.36 m²)</option>
                          <option value="80x80">80 × 80 cm (0.64 m²)</option>
                          <option value="30x60">30 × 60 cm (0.18 m²)</option>
                          <option value="120x60">120 × 60 cm (0.72 m²)</option>
                          <option value="40x40">40 × 40 cm (0.16 m²)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">نسبة الهالك (%)</label>
                        <select
                          value={tileWastagePct}
                          onChange={(e) => setTileWastagePct(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value={5}>5% (غرف مستقيمة بسيطة)</option>
                          <option value={8}>8% (قياسي ومعتاد)</option>
                          <option value={12}>12% (قص وتداخلات وزوايا كثيرة)</option>
                          <option value={15}>15% (تركيب مائل 45° دياجونال)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">مساحة الكرتون (m²)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={5}
                          step={0.1}
                          fallback={1.44}
                          value={tileBoxArea}
                          onChange={setTileBoxArea}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">مساحة الشراء المطلوبة:</span>
                        <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                          {finishCalc.grossTileArea.toFixed(1)} m²
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">عدد كراتين البلاط:</span>
                        <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 text-sm">
                          {finishCalc.totalBoxes} كرتون
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">عدد البلاطات الفردية:</span>
                        <span className="font-mono font-bold">{finishCalc.totalTiles} بلاطة</span>
                      </div>
                      <div className="flex justify-between items-center text-xs pt-1 border-t border-indigo-200 dark:border-indigo-800/80">
                        <span className="text-slate-600 dark:text-slate-300">غراء البلاط (أكياس 20kg):</span>
                        <span className="font-mono font-bold">{finishCalc.adhesiveBags} كيس</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">روبة الفواصل (Grout):</span>
                        <span className="font-mono font-bold">{finishCalc.groutKg} كجم</span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-amber-700 dark:text-amber-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                      2. حاسبة دهان الحوائط والأسقف
                    </h3>
                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        مساحة الجدران للدهان (m²):
                      </label>
                      <SmartNumberInput
                        min={1}
                        max={10000}
                        step={10}
                        fallback={140}
                        value={paintWallAreaM2}
                        onChange={setPaintWallAreaM2}
                        className="w-full h-8"
                        inputClassName="text-sm font-bold font-mono px-2"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عدد أوجه الدهان</label>
                        <select
                          value={paintCoats}
                          onChange={(e) => setPaintCoats(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <option value={1}>وجه واحد (تجديد سريع)</option>
                          <option value={2}>وجهان (معياري ممتاز)</option>
                          <option value={3}>3 أوجه (تأسيس كامل جديد)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">تغطية اللتر (m²/L)</label>
                        <SmartNumberInput
                          min={4}
                          max={20}
                          step={1}
                          fallback={10}
                          value={paintCoveragePerLiter}
                          onChange={setPaintCoveragePerLiter}
                          className="w-full h-7"
                          inputClassName="text-xs font-mono font-bold px-1"
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">إجمالي لترات الدهان:</span>
                        <span className="font-mono font-bold text-amber-800 dark:text-amber-200 text-sm">
                          {finishCalc.paintLiters.toFixed(1)} لتر
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">بالجالون الأمريكي (3.785 L):</span>
                        <span className="font-mono font-bold">{finishCalc.paintGallons.toFixed(1)} جالون</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 dark:text-slate-300">بالبراميل الكبيرة (بستلة 18L):</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {finishCalc.paintBuckets18L} برميل (بستلة)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 4: Earthwork */}
              {civilSubTab === 'earthwork' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-5 space-y-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2">
                      أبعاد الحفرية ونوع التربة
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">طول الحفر (m)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={2000}
                          step={1}
                          fallback={15}
                          value={excavL}
                          onChange={setExcavL}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عرض الحفر (m)</label>
                        <SmartNumberInput
                          min={0.5}
                          max={2000}
                          step={1}
                          fallback={10}
                          value={excavW}
                          onChange={setExcavW}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">عمق الحفر (m)</label>
                        <SmartNumberInput
                          min={0.1}
                          max={50}
                          step={0.25}
                          fallback={2.5}
                          value={excavDepth}
                          onChange={setExcavDepth}
                          className="w-full h-8"
                          inputClassName="text-xs font-bold font-mono px-1"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        نوع التربة ومعامل الانتفاش (Swell Factor):
                      </label>
                      <select
                        value={soilSwellFactor}
                        onChange={(e) => setSoilSwellFactor(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value={1.15}>تربة رملية جافة (انتفاش 15% - Factor 1.15)</option>
                        <option value={1.25}>تربة عادية متماسكة / طينية (انتفاش 25% - Factor 1.25)</option>
                        <option value={1.4}>تربة صخرية مكسرة (انتفاش 40% - Factor 1.40)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                        حمولة قلاب / شاحنة النقل (m³):
                      </label>
                      <select
                        value={truckCapacityM3}
                        onChange={(e) => setTruckCapacityM3(Number(e.target.value))}
                        className="w-full px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value={16}>قلاب متوسط (سكسويل 16 m³)</option>
                        <option value={20}>قلاب كبير (تريلا 20 m³)</option>
                        <option value={24}>تريلا عملاقة (24 m³)</option>
                        <option value={8}>قلاب صغير (لوري 8 m³)</option>
                      </select>
                    </div>
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                        <div className="text-[11px] text-indigo-700 dark:text-indigo-300 font-semibold">حجم الحفر الهندسي في الموقع</div>
                        <div className="text-2xl font-bold font-mono text-indigo-900 dark:text-indigo-100 mt-1">
                          {earthCalc.bankVolume.toFixed(1)} m³
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">Bank Measure</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                        <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">الحجم بعد الانتفاش (نقل)</div>
                        <div className="text-2xl font-bold font-mono text-amber-900 dark:text-amber-100 mt-1">
                          {earthCalc.looseVolume.toFixed(1)} m³
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">Loose Volume (مفرد)</div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">عدد نقلات الشاحنات المطلوبة</div>
                        <div className="text-2xl font-bold font-mono text-emerald-900 dark:text-emerald-100 mt-1">
                          {earthCalc.truckTrips} نقلة
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">سعة {truckCapacityM3} م³ للقلاب</div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-slate-100">ملاحظات هندسية لإدارة أعمال الموقع:</div>
                      <div>• التربة تتمدد بالهواء عند حفرها بنسبة 15% إلى 40%، مما يزيد عدد رحلات الإخلاء عن الحجم المحفور.</div>
                      <div>• في حال أعمال الردم (Backfill)، يتم حساب معامل الدك (Compaction Factor ≈ 0.85).</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: QUICK REFERENCE CHEAT SHEET                        */}
          {/* ========================================================= */}
          {activeTab === 'cheat_sheet' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Rebar Weight Table */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                    <span>جدول أوزان أسياخ حديد التسليح (قانون D² / 162)</span>
                    <span className="text-[10px] text-slate-500">وزن المتر الطولي (kg/m)</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500">
                        <tr>
                          <th className="py-1.5 px-2">قطر السيخ (Φ)</th>
                          <th className="py-1.5 px-2">وزن المتر الطولي</th>
                          <th className="py-1.5 px-2">وزن سيخ كامل 12م</th>
                          <th className="py-1.5 px-2">عدد الأسياخ في الطن</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
                        {[
                          { dia: 'Φ 8 مم', wPerM: 0.395, bar12: 4.74, countInTon: 211 },
                          { dia: 'Φ 10 مم', wPerM: 0.617, bar12: 7.4, countInTon: 135 },
                          { dia: 'Φ 12 مم', wPerM: 0.888, bar12: 10.66, countInTon: 94 },
                          { dia: 'Φ 14 مم', wPerM: 1.208, bar12: 14.5, countInTon: 69 },
                          { dia: 'Φ 16 مم', wPerM: 1.578, bar12: 18.94, countInTon: 53 },
                          { dia: 'Φ 18 مم', wPerM: 2.0, bar12: 24.0, countInTon: 42 },
                          { dia: 'Φ 20 مم', wPerM: 2.466, bar12: 29.59, countInTon: 34 },
                          { dia: 'Φ 25 مم', wPerM: 3.853, bar12: 46.24, countInTon: 22 },
                          { dia: 'Φ 32 مم', wPerM: 6.313, bar12: 75.76, countInTon: 13 },
                        ].map((row) => (
                          <tr key={row.dia} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-1.5 px-2 font-sans font-bold text-slate-800 dark:text-slate-200">{row.dia}</td>
                            <td className="py-1.5 px-2 text-indigo-600 dark:text-indigo-400 font-bold">{row.wPerM} kg</td>
                            <td className="py-1.5 px-2">{row.bar12} kg</td>
                            <td className="py-1.5 px-2 text-emerald-600 font-bold">{row.countInTon} سيخ</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Material Densities Quick Reference */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                    <span>جدول الكثافات النوعية للمواد الهندسية (Densities)</span>
                    <span className="text-[10px] text-slate-500">kg/m³</span>
                  </div>
                  <div className="overflow-x-auto max-h-72 overflow-y-auto">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 sticky top-0">
                        <tr>
                          <th className="py-1.5 px-2">المادة</th>
                          <th className="py-1.5 px-2">الكثافة (kg/m³)</th>
                          <th className="py-1.5 px-2">الوزن النوعي (kN/m³)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                        {MATERIAL_DENSITIES.map((mat) => (
                          <tr key={mat.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-1.5 px-2 text-slate-800 dark:text-slate-200 font-medium">{mat.name}</td>
                            <td className="py-1.5 px-2 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              {mat.density.toLocaleString()}
                            </td>
                            <td className="py-1.5 px-2 font-mono text-slate-500">
                              {((mat.density * 9.81) / 1000).toFixed(2)} kN/m³
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
