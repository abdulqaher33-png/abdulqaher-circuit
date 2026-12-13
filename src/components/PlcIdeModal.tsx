import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Square,
  Cpu,
  Layers,
  Code2,
  Workflow,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Download,
  Terminal,
  Activity,
  ArrowRight,
  ArrowLeft,
  Settings2,
} from 'lucide-react';
import {
  PlcBrandId,
  PlcLanguage,
  PlcProgram,
  LadderRung,
  LadderContact,
  FbdBlock,
  LadderContactKind,
  LadderCoilKind,
  FbdBlockType,
} from '../types/plc';
import { CircuitComponent, SimulationState } from '../types/circuit';
import {
  PLC_BRAND_INFO,
  PLC_PROGRAM_PRESETS,
  getDefaultPlcProgram,
  getPlcBrandOutLabels,
  clonePlcProgram,
  validatePlcStCode,
  inferBrandFromType,
  normalizePlcAddress,
} from '../engine/plcEngine';

interface PlcIdeModalProps {
  isOpen: boolean;
  onClose: () => void;
  components: CircuitComponent[];
  initialCompId?: string;
  simState: SimulationState;
  onUpdatePlcProgram: (compId: string, prog: PlcProgram, brand?: PlcBrandId) => void;
  onToggleHmiBit?: (bit: string) => void;
  onTogglePlcRunMode?: (compId: string) => void;
}

const CONTACT_KIND_LABELS: Record<LadderContactKind, string> = {
  NO: 'مفتوح عادي (NO)',
  NC: 'مغلق عادي (NC)',
  P_EDGE: 'جبهة صاعدة (P_Trig)',
  TIMER_Q: 'مخرج مؤقت (T.Q)',
  CTR_Q: 'مخرج عداد (C.Q)',
  GT_AI: 'تناظري أكبر (AI > Val)',
  LT_AI: 'تناظري أصغر (AI < Val)',
};

const COIL_KIND_LABELS: Record<LadderCoilKind, string> = {
  COIL: 'ملف عادي (= Coil)',
  SET: 'تثبيت تشغيل (Set)',
  RESET: 'إعادة ضبط (Reset)',
  TON: 'تايمر تشغيل (TON)',
  TOF: 'تايمر إيقاف (TOF)',
  CTU: 'عداد تصاعدي (CTU)',
  CTR_RESET: 'تصفير عداد (C_Rst)',
};

const FBD_BLOCK_TYPES: FbdBlockType[] = ['AND', 'OR', 'XOR', 'NOT', 'SR', 'TON', 'TOF', 'CTU'];

export const PlcIdeModal: React.FC<PlcIdeModalProps> = ({
  isOpen,
  onClose,
  components,
  initialCompId,
  simState,
  onUpdatePlcProgram,
  onToggleHmiBit,
  onTogglePlcRunMode,
}) => {
  // Find all PLC components or programming PC
  const plcComps = components.filter(
    (c) =>
      c.type === 'plc_cpu' ||
      c.type === 'plc_s7_1200_ext' ||
      c.type === 'plc_logo' ||
      c.type === 'plc_schneider' ||
      c.type === 'plc_delta' ||
      c.type === 'plc_ab' ||
      c.type === 'plc_eaton' ||
      c.type === 'programming_pc'
  );

  const [selectedCompId, setSelectedCompId] = useState<string>('');

  useEffect(() => {
    if (initialCompId && plcComps.some((c) => c.id === initialCompId)) {
      setSelectedCompId(initialCompId);
    } else if (plcComps.length > 0 && !plcComps.some((c) => c.id === selectedCompId)) {
      setSelectedCompId(plcComps[0].id);
    }
  }, [initialCompId, plcComps, selectedCompId]);

  const activeComp = plcComps.find((c) => c.id === selectedCompId) ?? plcComps[0];
  const brandId = activeComp
    ? inferBrandFromType(activeComp.type, activeComp.props.plcBrand)
    : 'siemens_s7_1200';
  const brandInfo = PLC_BRAND_INFO[brandId];
  const outLabels = getPlcBrandOutLabels(brandId, activeComp?.type);

  // Local draft of the PLC program
  const [draftProg, setDraftProg] = useState<PlcProgram>(() => {
    if (activeComp?.props.plcProgram) {
      return clonePlcProgram(activeComp.props.plcProgram);
    }
    return getDefaultPlcProgram('conveyor_sorter');
  });

  // Track active language tab
  const activeLang = draftProg.activeLanguage;

  // Sync draft when switching selected PLC
  useEffect(() => {
    if (activeComp) {
      if (activeComp.props.plcProgram) {
        setDraftProg(clonePlcProgram(activeComp.props.plcProgram));
      } else {
        setDraftProg(getDefaultPlcProgram('conveyor_sorter'));
      }
    }
  }, [activeComp?.id]);

  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  if (!isOpen || !activeComp) return null;

  const compRuntime = simState.components[activeComp.id];
  const plcMem = compRuntime?.plcMemory;
  const isPowered = simState.running && Boolean(compRuntime?.energized);
  const isRunning =
    isPowered && activeComp.props.runMode !== false && activeComp.props.runMode !== 'stop';

  const handleApplyProgram = (newProg: PlcProgram) => {
    setDraftProg(newProg);
    onUpdatePlcProgram(activeComp.id, newProg, brandId);
    setSaveSuccessNotice('تم حفظ وتحميل البرنامج إلى الـ PLC بنجاح!');
    setTimeout(() => setSaveSuccessNotice(null), 2500);
  };

  const handleSetLanguage = (lang: PlcLanguage) => {
    const updated = { ...draftProg, activeLanguage: lang };
    handleApplyProgram(updated);
  };

  const handleLoadPreset = (presetId: string) => {
    const found = PLC_PROGRAM_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const cloned = clonePlcProgram(found.program);
    handleApplyProgram(cloned);
  };

  // --- LADDER (LAD) MUTATIONS ---
  const handleAddRung = () => {
    const outIdx = Math.min(outLabels.length - 1, draftProg.rungs.length);
    const newRung: LadderRung = {
      id: `r_${Date.now()}`,
      comment: `السطر ${draftProg.rungs.length + 1}`,
      contacts: [{ id: `c_${Date.now()}_1`, kind: 'NO', operand: brandInfo.inLabels[0] ?? 'I0.0' }],
      coil: { kind: 'COIL', operand: outLabels[outIdx] ?? `Q0.${outIdx}` },
    };
    handleApplyProgram({ ...draftProg, rungs: [...draftProg.rungs, newRung] });
  };

  const handleDeleteRung = (rungId: string) => {
    handleApplyProgram({ ...draftProg, rungs: draftProg.rungs.filter((r) => r.id !== rungId) });
  };

  const handleAddContact = (rungId: string, isOrBranch = false) => {
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== rungId) return r;
      const newContact: LadderContact = {
        id: `c_${Date.now()}`,
        kind: 'NO',
        operand: isOrBranch ? 'M0' : brandInfo.inLabels[1] ?? 'I0.1',
      };
      if (isOrBranch) {
        return { ...r, orBranch: [...(r.orBranch ?? []), newContact] };
      }
      return { ...r, contacts: [...r.contacts, newContact] };
    });
    handleApplyProgram({ ...draftProg, rungs: updated });
  };

  const handleUpdateContact = (
    rungId: string,
    contactId: string,
    patch: Partial<LadderContact>,
    isOrBranch = false
  ) => {
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== rungId) return r;
      if (isOrBranch) {
        return {
          ...r,
          orBranch: (r.orBranch ?? []).map((c) => (c.id === contactId ? { ...c, ...patch } : c)),
        };
      }
      return {
        ...r,
        contacts: r.contacts.map((c) => (c.id === contactId ? { ...c, ...patch } : c)),
      };
    });
    handleApplyProgram({ ...draftProg, rungs: updated });
  };

  const handleDeleteContact = (rungId: string, contactId: string, isOrBranch = false) => {
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== rungId) return r;
      if (isOrBranch) {
        return { ...r, orBranch: (r.orBranch ?? []).filter((c) => c.id !== contactId) };
      }
      return { ...r, contacts: r.contacts.filter((c) => c.id !== contactId) };
    });
    handleApplyProgram({ ...draftProg, rungs: updated });
  };

  const handleUpdateCoil = (rungId: string, patch: Partial<LadderRung['coil']>) => {
    const updated = draftProg.rungs.map((r) => {
      if (r.id !== rungId) return r;
      return { ...r, coil: { ...r.coil, ...patch } };
    });
    handleApplyProgram({ ...draftProg, rungs: updated });
  };

  // --- FBD MUTATIONS ---
  const handleAddFbdBlock = (type: FbdBlockType = 'AND') => {
    const nextNum = draftProg.fbdBlocks.length + 1;
    const outIdx = Math.min(3, nextNum - 1);
    const newBlock: FbdBlock = {
      id: `B${nextNum}`,
      type,
      in1: brandInfo.inLabels[0] ?? 'I0.0',
      in2: type === 'NOT' ? undefined : brandInfo.inLabels[1] ?? 'I0.1',
      outputTag: brandInfo.outLabels[outIdx] ?? `Q0.${outIdx}`,
      preset: type === 'TON' || type === 'TOF' ? 3 : type === 'CTU' ? 5 : undefined,
      label: `Block ${nextNum}`,
    };
    handleApplyProgram({ ...draftProg, fbdBlocks: [...draftProg.fbdBlocks, newBlock] });
  };

  const handleDeleteFbdBlock = (blockId: string) => {
    handleApplyProgram({
      ...draftProg,
      fbdBlocks: draftProg.fbdBlocks.filter((b) => b.id !== blockId),
    });
  };

  const handleUpdateFbdBlock = (blockId: string, patch: Partial<FbdBlock>) => {
    const updated = draftProg.fbdBlocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b));
    handleApplyProgram({ ...draftProg, fbdBlocks: updated });
  };

  // --- ST CODE VALIDATION ---
  const stValidation = validatePlcStCode(draftProg.stCode);

  const handleInsertSnippet = (snippet: string) => {
    const nextCode = draftProg.stCode ? `${draftProg.stCode}\n${snippet}` : snippet;
    setDraftProg({ ...draftProg, stCode: nextCode });
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-6xl h-[92vh] flex flex-col bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden text-slate-100">
        {/* TOP HEADER */}
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm md:text-base font-bold text-white">
                  محرر وبرمجة الـ PLC الصناعي (Industrial PLC IDE)
                </h2>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-mono font-bold"
                  style={{
                    backgroundColor: `${brandInfo.accentHex}25`,
                    color: brandInfo.accentHex,
                    border: `1px solid ${brandInfo.accentHex}50`,
                  }}
                >
                  {brandInfo.modelCode}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                برمجة باللغات القياسية الثلاث: مخطط السلم (LAD)، الكتل الوظيفية (FBD)، والنص المهيكل (ST / IL)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* PLC selector dropdown */}
            {plcComps.length > 1 && (
              <select
                value={selectedCompId}
                onChange={(e) => setSelectedCompId(e.target.value)}
                className="px-2.5 py-1 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
              >
                {plcComps.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tag} ({c.label})
                  </option>
                ))}
              </select>
            )}

            {/* Presets dropdown */}
            <select
              onChange={(e) => {
                if (e.target.value) handleLoadPreset(e.target.value);
              }}
              defaultValue=""
              className="px-2.5 py-1 text-xs bg-slate-800 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="" disabled>
                قوالب برامج جاهزة...
              </option>
              {PLC_PROGRAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titleAr}
                </option>
              ))}
            </select>

            {/* RUN/STOP Switch */}
            <button
              type="button"
              onClick={() => onTogglePlcRunMode?.(activeComp.id)}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border transition-all ${
                isRunning
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
              }`}
            >
              {isRunning ? <Play className="w-3.5 h-3.5 fill-current" /> : <Square className="w-3.5 h-3.5" />}
              {isRunning ? 'RUNNING' : 'STOP MODE'}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LANGUAGE TABS */}
        <div className="px-4 py-2 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSetLanguage('lad')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeLang === 'lad'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              مخطط السلم (LAD / Ladder)
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-mono">
                {draftProg.rungs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSetLanguage('fbd')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeLang === 'fbd'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              مخطط الكتل الوظيفية (FBD)
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/30 font-mono">
                {draftProg.fbdBlocks.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSetLanguage('st')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                activeLang === 'st'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              النص المهيكل وقائمة الأوامر (ST / IL)
              <span
                className={`w-2 h-2 rounded-full ${
                  stValidation.ok ? 'bg-emerald-400' : 'bg-rose-500'
                }`}
              />
            </button>
          </div>

          {saveSuccessNotice && (
            <div className="text-xs text-emerald-400 flex items-center gap-1.5 animate-in fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {saveSuccessNotice}
            </div>
          )}
        </div>

        {/* WORKSPACE CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-900">
          {/* TAB 1: LADDER DIAGRAM (LAD) */}
          {activeLang === 'lad' && (
            <div className="space-y-4 max-w-5xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-300">
                    خطوات ومسارات السلم الكهربائي (Ladder Rungs)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    أضف التلامسات المتسلسلة (AND) أو تفرعات التوازي (OR Latch) وحدد نوع الملفات والمؤقتات والعدادات.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddRung}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  إضافة سطر جديد (Add Rung)
                </button>
              </div>

              {draftProg.rungs.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-700 rounded-xl text-slate-400 space-y-2">
                  <Workflow className="w-8 h-8 mx-auto text-slate-500" />
                  <p className="text-xs">لا يوجد أسطر ladder حالياً.</p>
                  <button
                    type="button"
                    onClick={handleAddRung}
                    className="px-3 py-1 text-xs bg-sky-600 text-white rounded-lg"
                  >
                    إضافة السطر الأول
                  </button>
                </div>
              ) : (
                draftProg.rungs.map((rung, rIdx) => {
                  const isEnergized = simState.running && Boolean(plcMem?.rungEnergized?.[rung.id]);
                  return (
                    <div
                      key={rung.id}
                      className={`relative rounded-xl border transition-all ${
                        isEnergized
                          ? 'border-emerald-500/70 bg-emerald-950/20 shadow-[0_0_15px_rgba(16,185,129,0.12)]'
                          : 'border-slate-800 bg-slate-950/50'
                      }`}
                    >
                      {/* Rung Top Info Bar */}
                      <div className="px-3 py-1.5 border-b border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sky-400">
                            RUNG {rIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={rung.comment ?? ''}
                            onChange={(e) => {
                              const updated = draftProg.rungs.map((r) =>
                                r.id === rung.id ? { ...r, comment: e.target.value } : r
                              );
                              handleApplyProgram({ ...draftProg, rungs: updated });
                            }}
                            placeholder="وصف أو وظيفة السطر..."
                            className="bg-transparent text-slate-300 placeholder-slate-600 focus:outline-none focus:text-white text-xs w-64"
                          />
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAddContact(rung.id, false)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 transition-colors"
                          >
                            + تلامس توالي (AND)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddContact(rung.id, true)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 transition-colors"
                          >
                            + تفرع توازي (OR Latch)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRung(rung.id)}
                            className="p-1 rounded text-rose-400 hover:bg-rose-950/40 transition-colors"
                            title="حذف السطر"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Visual Ladder Rails & Contacts */}
                      <div className="p-4 flex items-center gap-3 overflow-x-auto">
                        {/* Left Power Rail (L+ / 24V) */}
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-3.5 h-20 rounded-sm flex items-center justify-center font-mono text-[9px] font-bold ${
                              isEnergized
                                ? 'bg-emerald-500 text-black shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            L+
                          </div>
                        </div>

                        {/* Series Contacts Chain */}
                        <div className="flex-1 flex flex-col gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            {rung.contacts.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs shadow-sm"
                              >
                                <select
                                  value={c.kind}
                                  onChange={(e) =>
                                    handleUpdateContact(
                                      rung.id,
                                      c.id,
                                      { kind: e.target.value as LadderContactKind },
                                      false
                                    )
                                  }
                                  className="bg-slate-800 text-slate-200 rounded px-1.5 py-0.5 text-[10px] border border-slate-600 focus:outline-none"
                                >
                                  {Object.entries(CONTACT_KIND_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  value={c.operand}
                                  onChange={(e) =>
                                    handleUpdateContact(rung.id, c.id, { operand: e.target.value }, false)
                                  }
                                  className="w-16 font-mono text-center font-bold bg-slate-800 text-amber-300 rounded px-1 py-0.5 text-xs border border-slate-600"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeleteContact(rung.id, c.id, false)}
                                  className="text-slate-500 hover:text-rose-400 p-0.5"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>

                          {/* Parallel OR Branch */}
                          {rung.orBranch && rung.orBranch.length > 0 && (
                            <div className="flex items-center gap-2 border-t border-dashed border-slate-700 pt-2 pl-4">
                              <span className="text-[10px] text-slate-500 font-mono">OR [ | ]</span>
                              {rung.orBranch.map((c) => (
                                <div
                                  key={c.id}
                                  className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs shadow-sm"
                                >
                                  <select
                                    value={c.kind}
                                    onChange={(e) =>
                                      handleUpdateContact(
                                        rung.id,
                                        c.id,
                                        { kind: e.target.value as LadderContactKind },
                                        true
                                      )
                                    }
                                    className="bg-slate-800 text-slate-200 rounded px-1.5 py-0.5 text-[10px] border border-slate-600 focus:outline-none"
                                  >
                                    {Object.entries(CONTACT_KIND_LABELS).map(([k, label]) => (
                                      <option key={k} value={k}>
                                        {label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    value={c.operand}
                                    onChange={(e) =>
                                      handleUpdateContact(
                                        rung.id,
                                        c.id,
                                        { operand: e.target.value },
                                        true
                                      )
                                    }
                                    className="w-16 font-mono text-center font-bold bg-slate-800 text-amber-300 rounded px-1 py-0.5 text-xs border border-slate-600"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteContact(rung.id, c.id, true)}
                                    className="text-slate-500 hover:text-rose-400 p-0.5"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Central Power Flow Wire */}
                        <div
                          className={`h-0.5 w-8 transition-colors ${
                            isEnergized ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : 'bg-slate-700'
                          }`}
                        />

                        {/* Coil Output Block */}
                        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs shrink-0">
                          <select
                            value={rung.coil.kind}
                            onChange={(e) =>
                              handleUpdateCoil(rung.id, {
                                kind: e.target.value as LadderCoilKind,
                              })
                            }
                            className="bg-slate-800 text-slate-200 rounded px-1.5 py-0.5 text-[10px] border border-slate-600 focus:outline-none"
                          >
                            {Object.entries(COIL_KIND_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={rung.coil.operand}
                            onChange={(e) => handleUpdateCoil(rung.id, { operand: e.target.value })}
                            className="w-16 font-mono text-center font-bold bg-slate-800 text-sky-400 rounded px-1 py-0.5 text-xs border border-slate-600"
                          />
                          {(rung.coil.kind === 'TON' ||
                            rung.coil.kind === 'TOF' ||
                            rung.coil.kind === 'CTU') && (
                            <div className="flex items-center gap-1 text-[10px]">
                              <span className="text-slate-400">
                                {rung.coil.kind === 'CTU' ? 'PV=' : 'PT='}
                              </span>
                              <input
                                type="number"
                                min={0.1}
                                step={0.5}
                                value={rung.coil.preset ?? (rung.coil.kind === 'CTU' ? 5 : 3)}
                                onChange={(e) =>
                                  handleUpdateCoil(rung.id, { preset: Number(e.target.value) })
                                }
                                className="w-12 text-center bg-slate-800 text-slate-100 rounded border border-slate-600 text-xs px-1"
                              />
                              <span className="text-slate-500">
                                {rung.coil.kind === 'CTU' ? 'عدد' : 'ث'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Right Neutral Rail (M / 0V) */}
                        <div className="flex flex-col items-center">
                          <div className="w-3.5 h-20 rounded-sm bg-slate-700 flex items-center justify-center font-mono text-[9px] font-bold text-slate-300">
                            0V
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: FUNCTION BLOCK DIAGRAM (FBD) */}
          {activeLang === 'fbd' && (
            <div className="space-y-4 max-w-5xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-slate-300">
                    مخطط الكتل المنطقية والوظيفية (Function Blocks)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    اربط البوابات المنطقية AND, OR, XOR, NOT ومؤقتات TON وعدادات CTU بتسلسل انسيابي مباشر.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {FBD_BLOCK_TYPES.slice(0, 4).map((bType) => (
                    <button
                      key={bType}
                      type="button"
                      onClick={() => handleAddFbdBlock(bType)}
                      className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg transition-colors font-mono"
                    >
                      + {bType}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddFbdBlock('TON')}
                    className="px-2.5 py-1 text-xs bg-sky-600 hover:bg-sky-500 text-white rounded-lg transition-colors font-medium"
                  >
                    + مؤقت TON
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddFbdBlock('CTU')}
                    className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors font-medium"
                  >
                    + عداد CTU
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {draftProg.fbdBlocks.map((block, idx) => {
                  const outHigh = simState.running && Boolean(plcMem?.blockOut?.[block.id]);
                  return (
                    <div
                      key={block.id}
                      className={`p-3 rounded-xl border transition-all ${
                        outHigh
                          ? 'border-emerald-500/70 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                          : 'border-slate-800 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-xs text-sky-400">
                            {block.id}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono font-bold text-amber-300">
                            {block.type}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteFbdBlock(block.id)}
                          className="text-slate-500 hover:text-rose-400 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-2 text-xs">
                        {/* Input 1 */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[10px] text-slate-400">المدخل 1 (IN1):</label>
                          <input
                            type="text"
                            value={block.in1}
                            onChange={(e) => handleUpdateFbdBlock(block.id, { in1: e.target.value })}
                            className="w-24 bg-slate-800 text-center font-mono font-bold text-slate-100 rounded border border-slate-700 px-1 py-0.5 text-xs"
                          />
                        </div>

                        {/* Input 2 */}
                        {block.type !== 'NOT' && (
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[10px] text-slate-400">
                              {block.type === 'SR' || block.type === 'CTU'
                                ? 'إعادة ضبط (Reset):'
                                : 'المدخل 2 (IN2):'}
                            </label>
                            <input
                              type="text"
                              value={block.in2 ?? ''}
                              onChange={(e) => handleUpdateFbdBlock(block.id, { in2: e.target.value })}
                              className="w-24 bg-slate-800 text-center font-mono font-bold text-slate-100 rounded border border-slate-700 px-1 py-0.5 text-xs"
                            />
                          </div>
                        )}

                        {/* Preset Time / Count */}
                        {(block.type === 'TON' || block.type === 'TOF' || block.type === 'CTU') && (
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[10px] text-slate-400">
                              {block.type === 'CTU' ? 'العدد المضبوط (PV):' : 'المدة الزمنية (PT):'}
                            </label>
                            <input
                              type="number"
                              min={0.1}
                              step={0.5}
                              value={block.preset ?? (block.type === 'CTU' ? 5 : 3)}
                              onChange={(e) =>
                                handleUpdateFbdBlock(block.id, { preset: Number(e.target.value) })
                              }
                              className="w-24 bg-slate-800 text-center font-mono text-slate-100 rounded border border-slate-700 px-1 py-0.5 text-xs"
                            />
                          </div>
                        )}

                        {/* Output Tag Destination */}
                        <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
                          <label className="text-[10px] text-slate-400">ربط المخرج (Output):</label>
                          <input
                            type="text"
                            value={block.outputTag ?? ''}
                            onChange={(e) =>
                              handleUpdateFbdBlock(block.id, { outputTag: e.target.value })
                            }
                            placeholder="Q0.0 أو M0..."
                            className="w-24 bg-slate-800 text-center font-mono font-bold text-sky-400 rounded border border-slate-700 px-1 py-0.5 text-xs placeholder-slate-600"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: STRUCTURED TEXT & INSTRUCTION LIST (ST / IL) */}
          {activeLang === 'st' && (
            <div className="space-y-3 max-w-5xl mx-auto h-full flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold text-slate-300">
                      محرر النص البرمجي IEC 61131-3 (ST & IL Editor)
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        stValidation.ok
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {stValidation.detectedDialect} Dialect
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    اكتب شروط المنطق بجمل IF..THEN أو بعبارات Boolean مباشرة (مثل Q0.0 := I0.0 AND I0.1;)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyProgram(draftProg)}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors font-medium shadow-md"
                  >
                    <Download className="w-3.5 h-3.5" />
                    تحميل الكود إلى الـ PLC
                  </button>
                </div>
              </div>

              {/* Quick Snippets Chips */}
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span className="text-slate-500 text-[10px]">إدراج سريع:</span>
                <button
                  type="button"
                  onClick={() =>
                    handleInsertSnippet('// شرط تشغيل\nIF I0.0 AND NOT I0.1 THEN\n  Q0.0 := TRUE;\nEND_IF;')
                  }
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px]"
                >
                  IF..THEN
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertSnippet('Q0.0 := (I0.0 OR M0) AND I0.1;')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px]"
                >
                  Latch Equation
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertSnippet('TON(T0, IN := I0.0, PT := 3.0);\nQ0.1 := T0.Q;')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px]"
                >
                  TON Timer
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertSnippet('CTU(C0, CU := I0.2, R := I0.3, PV := 5);\nQ0.2 := C0.Q;')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px]"
                >
                  CTU Counter
                </button>
                <button
                  type="button"
                  onClick={() => handleInsertSnippet('LD I0.0\nAND I0.1\n= Q0.0')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[10px]"
                >
                  IL Syntax
                </button>
              </div>

              {/* Editor Textarea with Line Numbers */}
              <div className="flex-1 min-h-[280px] bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col font-mono text-xs">
                <textarea
                  value={draftProg.stCode}
                  onChange={(e) => {
                    setDraftProg({ ...draftProg, stCode: e.target.value });
                  }}
                  placeholder="// اكتب كود الـ PLC هنا..."
                  dir="ltr"
                  spellCheck={false}
                  className="flex-1 w-full p-3 bg-transparent text-slate-100 placeholder-slate-700 focus:outline-none resize-none leading-relaxed"
                />
              </div>

              {/* Syntax validation banner */}
              {!stValidation.ok ? (
                <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>خطأ في الكود: {stValidation.error}</span>
                </div>
              ) : (
                <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-800/60 text-emerald-300 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>صيغة الكود البرمجي صحيحة وخالية من الأخطاء النحوية.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM LIVE DIAGNOSTICS & I/O WATCH BAR */}
        <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 shrink-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Digital Inputs */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-400 font-mono">INPUTS:</span>
              {brandInfo.inLabels.map((lbl, idx) => {
                const isHigh = isPowered && Boolean(plcMem?.inputs[`I${idx}`]);
                return (
                  <div
                    key={lbl}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition-all ${
                      isHigh
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isHigh ? 'bg-emerald-400 shadow-[0_0_4px_#10b981]' : 'bg-slate-600'
                      }`}
                    />
                    {lbl}
                  </div>
                );
              })}
            </div>

            {/* Digital Outputs */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-slate-400 font-mono">OUTPUTS:</span>
              {outLabels.map((lbl, idx) => {
                const isHigh = isRunning && Boolean(plcMem?.outputs[`Q${idx}`]);
                return (
                  <div
                    key={lbl}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 transition-all ${
                      isHigh
                        ? 'bg-sky-500/20 text-sky-400 border border-sky-400/50'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isHigh ? 'bg-sky-400 shadow-[0_0_4px_#38bdf8]' : 'bg-slate-600'
                      }`}
                    />
                    {lbl}
                  </div>
                );
              })}
            </div>

            {/* HMI / Memory Bits Test Toggles */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-slate-400 font-mono">HMI/M BITS:</span>
              {['M0', 'M1', 'M2'].map((mKey) => {
                const isSet = Boolean(simState.interactive?.hmiBits?.[mKey]);
                return (
                  <button
                    key={mKey}
                    type="button"
                    onClick={() => onToggleHmiBit?.(mKey)}
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border transition-all ${
                      isSet
                        ? 'bg-purple-500/20 text-purple-300 border-purple-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {mKey} {isSet ? 'ON' : 'OFF'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
