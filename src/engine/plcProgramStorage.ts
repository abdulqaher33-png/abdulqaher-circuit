import { PlcProgram, PlcTag, PlcTagType } from '../types/plc';
import { clonePlcProgram, getDefaultPlcProgram } from './plcEngine';

const STORAGE_PREFIX = 'abdulqaher_plc_editor_v1_';

export const DEFAULT_PLC_TAGS: PlcTag[] = [
  { id: 'tag_start', name: 'START_PB', address: 'I0.0', type: 'Bool', comment: 'مفتاح التشغيل الأخضر (Start NO)' },
  { id: 'tag_stop', name: 'STOP_PB', address: 'I0.1', type: 'Bool', comment: 'مفتاح الإيقاف الأحمر (Stop NC)' },
  { id: 'tag_sensor', name: 'PART_SENSOR', address: 'I0.2', type: 'Bool', comment: 'حساس كشف القطعة (Proximity Sensor)' },
  { id: 'tag_reset', name: 'RESET_PB', address: 'I0.3', type: 'Bool', comment: 'زر إعادة التصفير (Reset)' },
  { id: 'tag_aux_m10', name: 'AUX_FLAG', address: 'M10.0', type: 'Bool', comment: 'راية مساعدة في الذاكرة (Marker M10.0)' },
  { id: 'tag_hmi_m0', name: 'HMI_RUN', address: 'M0.0', type: 'Bool', comment: 'أمر تشغيل من شاشة اللمس HMI' },
  { id: 'tag_motor', name: 'MOTOR_KM1', address: 'Q0.0', type: 'Bool', comment: 'كونتاكتور المحرك الرئيسي (Q0.0)' },
  { id: 'tag_valve', name: 'VALVE_SOL', address: 'Q0.1', type: 'Bool', comment: 'صمام التشغيل / لمبة التوقف (Q0.1)' },
  { id: 'tag_lamp', name: 'ALARM_LAMP', address: 'Q0.2', type: 'Bool', comment: 'لمبة الإشارة / الدلتا (Q0.2)' },
  { id: 'tag_ton', name: 'DELAY_TIMER', address: 'T0', type: 'Timer', comment: 'مؤقت زمني رئيسي (TON/TOF T0)' },
  { id: 'tag_ctr', name: 'PROD_COUNTER', address: 'C0', type: 'Counter', comment: 'عداد الإنتاج والدفعات (CTU C0)' },
];

export function clonePlcTags(tags?: PlcTag[]): PlcTag[] {
  const src = tags && tags.length > 0 ? tags : DEFAULT_PLC_TAGS;
  return JSON.parse(JSON.stringify(src)) as PlcTag[];
}

export interface StoredPlcWorkspace {
  program: PlcProgram;
  tags: PlcTag[];
  savedAt: string;
}

export function loadPlcEditorStorage(plcId: string): StoredPlcWorkspace | null {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${plcId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPlcWorkspace>;
    if (!parsed || !parsed.program || !Array.isArray(parsed.program.rungs)) {
      return null;
    }
    const tags = Array.isArray(parsed.tags) ? normalizeImportedTags(parsed.tags) : clonePlcTags();
    return {
      program: clonePlcProgram(parsed.program),
      tags,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function savePlcEditorStorage(plcId: string, program: PlcProgram, tags: PlcTag[]): void {
  try {
    const payload: StoredPlcWorkspace = {
      program: clonePlcProgram({ ...program, tags }),
      tags: clonePlcTags(tags),
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(`${STORAGE_PREFIX}${plcId}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetPlcEditorStorage(plcId: string): { program: PlcProgram; tags: PlcTag[] } {
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${plcId}`);
  } catch {
    // Ignore
  }
  return {
    program: getDefaultPlcProgram('latch_motor'),
    tags: clonePlcTags(DEFAULT_PLC_TAGS),
  };
}

function normalizeTagType(raw: unknown): PlcTagType {
  if (raw === 'Timer' || raw === 'Time') return 'Timer';
  if (raw === 'Counter' || raw === 'Int') return 'Counter';
  return 'Bool';
}

function normalizeImportedTags(list: unknown[]): PlcTag[] {
  const seenNames = new Set<string>();
  const out: PlcTag[] = [];
  list.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const name = String(obj.name ?? '').trim();
    const address = String(obj.address ?? '').trim();
    if (!name || !address) return;
    const key = name.toUpperCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);
    out.push({
      id: typeof obj.id === 'string' && obj.id ? obj.id : `tag_imp_${idx}_${Date.now()}`,
      name,
      address,
      type: normalizeTagType(obj.type),
      comment: String(obj.comment ?? ''),
    });
  });
  return out;
}

export function exportPlcProjectJson(
  projectName: string,
  program: PlcProgram,
  tags: PlcTag[]
): string {
  return JSON.stringify(
    {
      format: 'abdulqaher-plc-program',
      version: 1,
      projectName,
      exportedAt: new Date().toISOString(),
      tags,
      program: {
        activeLanguage: program.activeLanguage,
        brand: program.brand,
        rungs: program.rungs,
        fbdBlocks: program.fbdBlocks,
        stCode: program.stCode,
      },
    },
    null,
    2
  );
}

export function parseImportedPlcJson(jsonText: string):
  | { ok: true; program: PlcProgram; tags: PlcTag[] }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'صيغة ملف JSON غير صالحة.' };
    }
    const rawProg = (parsed.program ?? parsed) as Record<string, unknown>;
    if (!rawProg || !Array.isArray(rawProg.rungs)) {
      return { ok: false, error: 'الملف لا يحتوي على شبكات برنامج PLC صالحة (rungs).' };
    }
    const program: PlcProgram = {
      activeLanguage:
        rawProg.activeLanguage === 'fbd' || rawProg.activeLanguage === 'st'
          ? rawProg.activeLanguage
          : 'lad',
      brand: typeof rawProg.brand === 'string' ? (rawProg.brand as PlcProgram['brand']) : undefined,
      rungs: rawProg.rungs as PlcProgram['rungs'],
      fbdBlocks: Array.isArray(rawProg.fbdBlocks)
        ? (rawProg.fbdBlocks as PlcProgram['fbdBlocks'])
        : [],
      stCode: typeof rawProg.stCode === 'string' ? rawProg.stCode : '',
    };
    const rawTags = Array.isArray(parsed.tags)
      ? parsed.tags
      : Array.isArray(rawProg.tags)
      ? rawProg.tags
      : null;
    const tags = rawTags ? normalizeImportedTags(rawTags) : clonePlcTags(DEFAULT_PLC_TAGS);
    return { ok: true, program, tags };
  } catch {
    return { ok: false, error: 'تعذر قراءة ملف JSON — تأكد من سلامة تنسيق الملف.' };
  }
}
