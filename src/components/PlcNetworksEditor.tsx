import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Plus,
  Trash2,
  Workflow,
} from 'lucide-react';
import {
  LadderCoilKind,
  LadderContact,
  LadderContactKind,
  LadderRung,
  PlcDiagnosticMessage,
  PlcProgram,
  PlcRuntimeMemory,
  PlcTag,
} from '../types/plc';
import {
  extractBaseKey,
  normalizePlcAddress,
  resolveOperandAddress,
} from '../engine/plcEngine';

export type SelectedLadderNode =
  | { rungId: string; section: 'main' | 'or'; contactId: string }
  | { rungId: string; section: 'coil' };

export const CONTACT_LABELS: Record<LadderContactKind, string> = {
  NO: 'تلامس مفتوح NO (—| |—)',
  NC: 'تلامس مغلق NC (—|/|—)',
  P_EDGE: 'جبهة صاعدة P_Trig (—|P|—)',
  TIMER_Q: 'تلامس مؤقت T.Q (—|T|—)',
  CTR_Q: 'تلامس عداد C.Q (—|C|—)',
  GT_AI: 'مقارنة أكبر AI ≥',
  LT_AI: 'مقارنة أصغر AI ≤',
};

export const COIL_LABELS: Record<LadderCoilKind, string> = {
  COIL: 'ملف خرج —( )—',
  SET: 'تثبيت —(S)—',
  RESET: 'إلغاء تثبيت —(R)—',
  TON: 'مؤقت تأخير تشغيل [TON]',
  TOF: 'مؤقت تأخير إيقاف [TOF]',
  CTU: 'عداد تصاعدي [CTU]',
  CTR_RESET: 'تصفير العداد [C_RST]',
};

function ClassicContactSvg({
  kind,
  wireInHot,
  wireOutHot,
  classicSheet,
}: {
  kind: LadderContactKind;
  wireInHot: boolean;
  wireOutHot: boolean;
  classicSheet: boolean;
}) {
  const passColor = classicSheet ? '#dc2626' : '#10b981';
  const deadColor = classicSheet ? '#334155' : '#64748b';
  const leftStroke = wireInHot ? passColor : deadColor;
  const rightStroke = wireOutHot ? passColor : deadColor;
  const plateStroke = wireOutHot
    ? passColor
    : wireInHot
    ? classicSheet
      ? '#0f172a'
      : '#cbd5e1'
    : deadColor;

  return (
    <svg viewBox="0 0 64 30" className="w-16 h-7 shrink-0">
      <line x1={0} y1={15} x2={21} y2={15} stroke={leftStroke} strokeWidth={2.4} />
      <line x1={43} y1={15} x2={64} y2={15} stroke={rightStroke} strokeWidth={2.4} />
      <line x1={21} y1={4} x2={21} y2={26} stroke={plateStroke} strokeWidth={2.6} />
      <line x1={43} y1={4} x2={43} y2={26} stroke={plateStroke} strokeWidth={2.6} />
      {kind === 'NC' && (
        <line
          x1={16}
          y1={25}
          x2={48}
          y2={5}
          stroke={wireOutHot ? passColor : '#d97706'}
          strokeWidth={2.2}
        />
      )}
      {kind === 'P_EDGE' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0284c7">
          P
        </text>
      )}
      {kind === 'TIMER_Q' && (
        <text x={32} y={19} textAnchor="middle" fontSize={10} fontWeight={800} fill="#7c3aed">
          T
        </text>
      )}
      {kind === 'CTR_Q' && (
        <text x={32} y={19} textAnchor="middle" fontSize={10} fontWeight={800} fill="#d97706">
          C
        </text>
      )}
      {kind === 'GT_AI' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#059669">
          ≥
        </text>
      )}
      {kind === 'LT_AI' && (
        <text x={32} y={19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0284c7">
          ≤
        </text>
      )}
    </svg>
  );
}

function ClassicCoilSvg({
  kind,
  energized,
  classicSheet,
}: {
  kind: LadderCoilKind;
  energized: boolean;
  classicSheet: boolean;
}) {
  const hotStroke = classicSheet ? '#dc2626' : '#38bdf8';
  const idleStroke = classicSheet ? '#1e293b' : '#94a3b8';
  const stroke = energized ? hotStroke : idleStroke;

  if (kind === 'TON' || kind === 'TOF' || kind === 'CTU' || kind === 'CTR_RESET') {
    return (
      <svg viewBox="0 0 70 32" className="w-[70px] h-8 shrink-0">
        <line x1={0} y1={16} x2={11} y2={16} stroke={stroke} strokeWidth={2.4} />
        <line x1={59} y1={16} x2={70} y2={16} stroke={stroke} strokeWidth={2.4} />
        <rect
          x={11}
          y={4}
          width={48}
          height={24}
          rx={3}
          fill={
            energized
              ? classicSheet
                ? 'rgba(220,38,38,0.12)'
                : 'rgba(56,189,248,0.18)'
              : classicSheet
              ? '#f8fafc'
              : '#0f172a'
          }
          stroke={stroke}
          strokeWidth={2}
        />
        <text x={35} y={20} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={stroke}>
          {kind === 'CTR_RESET' ? 'RST' : kind}
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 32" className="w-16 h-8 shrink-0">
      <line x1={0} y1={16} x2={18} y2={16} stroke={stroke} strokeWidth={2.4} />
      <line x1={46} y1={16} x2={64} y2={16} stroke={stroke} strokeWidth={2.4} />
      <circle
        cx={32}
        cy={16}
        r={12}
        fill={
          energized
            ? classicSheet
              ? 'rgba(220,38,38,0.16)'
              : 'rgba(16,185,129,0.2)'
            : 'transparent'
        }
        stroke={stroke}
        strokeWidth={2.2}
      />
      {kind === 'SET' && (
        <text x={32} y={20} textAnchor="middle" fontSize={11} fontWeight={800} fill="#10b981">
          S
        </text>
      )}
      {kind === 'RESET' && (
        <text x={32} y={20} textAnchor="middle" fontSize={11} fontWeight={800} fill="#ef4444">
          R
        </text>
      )}
    </svg>
  );
}

interface PlcNetworksEditorProps {
  plcId: string;
  program: PlcProgram;
  tags: PlcTag[];
  diagnostics: PlcDiagnosticMessage[];
  plcMem?: PlcRuntimeMemory;
  isSimulationActive: boolean;
  classicSheet: boolean;
  selectedRungId: string;
  selectedNode: SelectedLadderNode | null;
  quickOperands: string[];
  onSelectRung: (rungId: string) => void;
  onSelectNode: (node: SelectedLadderNode | null) => void;
  onUpdateProgram: (nextProg: PlcProgram, msg?: string) => void;
  onAddNetwork: () => void;
  onAddElementToRung: (rungId: string, kind: LadderContactKind, isOrBranch?: boolean) => void;
  onMoveRung: (index: number, dir: -1 | 1) => void;
}

export const PlcNetworksEditor: React.FC<PlcNetworksEditorProps> = ({
  plcId,
  program,
  tags,
  diagnostics,
  plcMem,
  isSimulationActive,
  classicSheet,
  selectedRungId,
  selectedNode,
  quickOperands,
  onSelectRung,
  onSelectNode,
  onUpdateProgram,
  onAddNetwork,
  onAddElementToRung,
  onMoveRung,
}) => {
  const targetRungId = program.rungs.some((r) => r.id === selectedRungId)
    ? selectedRungId
    : program.rungs[0]?.id ?? '';

  const findTagForOperand = (operand: string): PlcTag | undefined => {
    const clean = operand.trim();
    if (!clean) return undefined;
    const byName = tags.find((t) => t.name.toUpperCase() === clean.toUpperCase());
    if (byName) return byName;
    const norm = extractBaseKey(normalizePlcAddress(clean));
    return tags.find((t) => extractBaseKey(normalizePlcAddress(t.address)) === norm);
  };

  const isContactPassing = (c: LadderContact): boolean => {
    if (!isSimulationActive || !plcMem) return false;
    if (c.kind === 'GT_AI') return (plcMem.words?.AI0 ?? 0) >= (c.compareVal ?? 50);
    if (c.kind === 'LT_AI') return (plcMem.words?.AI0 ?? 0) <= (c.compareVal ?? 50);
    const norm = resolveOperandAddress(c.operand, tags);
    let raw = false;
    if (/^I(\d+|\d+\.\d+)$/.test(norm)) raw = Boolean(plcMem.inputs[norm]);
    else if (/^Q(\d+|\d+\.\d+)$/.test(norm)) raw = Boolean(plcMem.outputs[norm]);
    else if (/^M(\d+|\d+\.\d+)$/.test(norm)) raw = Boolean(plcMem.markers[norm]);
    else if (/^T\d+/.test(norm)) raw = Boolean(plcMem.timers[extractBaseKey(norm)]?.q);
    else if (/^C\d+/.test(norm)) raw = Boolean(plcMem.counters[extractBaseKey(norm)]?.q);
    if (c.kind === 'NC') return !raw;
    return raw;
  };

  const computeChainHotStates = (contacts: LadderContact[]): boolean[] => {
    const hot: boolean[] = [isSimulationActive];
    for (let i = 0; i < contacts.length; i++) {
      hot.push(hot[i] && isContactPassing(contacts[i]));
    }
    return hot;
  };

  const selectedRungObj: LadderRung | null = selectedNode
    ? program.rungs.find((r) => r.id === selectedNode.rungId) ?? null
    : null;
  const selectedContactObj: LadderContact | null =
    selectedRungObj && selectedNode && selectedNode.section !== 'coil'
      ? (selectedNode.section === 'main'
          ? selectedRungObj.contacts
          : selectedRungObj.orBranch ?? []
        ).find((c) => c.id === selectedNode.contactId) ?? null
      : null;

  const updateSelectedContact = (patch: Partial<LadderContact>) => {
    if (!selectedNode || selectedNode.section === 'coil') return;
    const updated = program.rungs.map((r) => {
      if (r.id !== selectedNode.rungId) return r;
      if (selectedNode.section === 'main') {
        return {
          ...r,
          contacts: r.contacts.map((c) =>
            c.id === selectedNode.contactId ? { ...c, ...patch } : c
          ),
        };
      }
      return {
        ...r,
        orBranch: (r.orBranch ?? []).map((c) =>
          c.id === selectedNode.contactId ? { ...c, ...patch } : c
        ),
      };
    });
    onUpdateProgram({ ...program, rungs: updated });
  };

  const deleteSelectedContact = () => {
    if (!selectedNode || selectedNode.section === 'coil') return;
    const updated = program.rungs.map((r) => {
      if (r.id !== selectedNode.rungId) return r;
      if (selectedNode.section === 'main') {
        return { ...r, contacts: r.contacts.filter((c) => c.id !== selectedNode.contactId) };
      }
      return {
        ...r,
        orBranch: (r.orBranch ?? []).filter((c) => c.id !== selectedNode.contactId),
      };
    });
    onSelectNode(null);
    onUpdateProgram({ ...program, rungs: updated });
  };

  const selectedMatchedTag = selectedNode
    ? selectedNode.section === 'coil' && selectedRungObj
      ? findTagForOperand(selectedRungObj.coil.operand)
      : selectedContactObj
      ? findTagForOperand(selectedContactObj.operand)
      : undefined
    : undefined;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto scroll-smooth">
      {/* SELECTED ELEMENT INSPECTOR BAR */}
      {selectedRungObj && selectedNode && (
        <div className="px-3 py-2 bg-slate-900/95 border-b border-sky-500/40 flex flex-wrap items-center gap-2 text-xs shrink-0">
          <span className="font-bold text-sky-300">
            {selectedNode.section === 'coil' ? 'تحرير ملف الخرج / الكتلة:' : 'تحرير نقطة التلامس:'}
          </span>

          {selectedNode.section === 'coil' ? (
            <>
              <select
                value={selectedRungObj.coil.kind}
                onChange={(e) => {
                  const updated = program.rungs.map((r) =>
                    r.id === selectedRungObj.id
                      ? { ...r, coil: { ...r.coil, kind: e.target.value as LadderCoilKind } }
                      : r
                  );
                  onUpdateProgram({ ...program, rungs: updated });
                }}
                className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-100"
              >
                {Object.entries(COIL_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>

              {/* Tag Picker Dropdown */}
              <select
                value={selectedMatchedTag?.id ?? ''}
                onChange={(e) => {
                  const chosen = tags.find((t) => t.id === e.target.value);
                  if (!chosen) return;
                  const updated = program.rungs.map((r) =>
                    r.id === selectedRungObj.id
                      ? {
                          ...r,
                          coil: {
                            ...r.coil,
                            operand: chosen.address,
                            tagName: chosen.name,
                          },
                        }
                      : r
                  );
                  onUpdateProgram({ ...program, rungs: updated });
                }}
                className="px-2 py-1 rounded bg-slate-800 border border-teal-600/60 text-xs text-teal-200 font-mono max-w-[200px]"
              >
                <option value="">-- اختر علامة (Tag) --</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.address}) · {t.type}
                  </option>
                ))}
              </select>

              <input
                type="text"
                dir="ltr"
                list={`plc-ops-${plcId}`}
                value={selectedRungObj.coil.operand}
                onChange={(e) => {
                  const matched = findTagForOperand(e.target.value);
                  const updated = program.rungs.map((r) =>
                    r.id === selectedRungObj.id
                      ? {
                          ...r,
                          coil: {
                            ...r.coil,
                            operand: e.target.value,
                            tagName: matched?.name,
                          },
                        }
                      : r
                  );
                  onUpdateProgram({ ...program, rungs: updated });
                }}
                placeholder="Q0.0 / M10.0 / T0"
                className="w-28 text-center font-mono font-bold text-xs bg-slate-800 text-sky-300 rounded border border-slate-700 px-2 py-1"
              />

              {(selectedRungObj.coil.kind === 'TON' ||
                selectedRungObj.coil.kind === 'TOF' ||
                selectedRungObj.coil.kind === 'CTU') && (
                <label className="flex items-center gap-1 text-[11px] text-slate-300">
                  <span>{selectedRungObj.coil.kind === 'CTU' ? 'الهدف (PV):' : 'الزمن (ث):'}</span>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={
                      selectedRungObj.coil.preset ??
                      (selectedRungObj.coil.kind === 'CTU' ? 5 : 3)
                    }
                    onChange={(e) => {
                      const updated = program.rungs.map((r) =>
                        r.id === selectedRungObj.id
                          ? { ...r, coil: { ...r.coil, preset: Number(e.target.value) } }
                          : r
                      );
                      onUpdateProgram({ ...program, rungs: updated });
                    }}
                    className="w-16 text-center font-mono text-xs bg-slate-800 text-slate-100 rounded border border-slate-700 px-1.5 py-1"
                  />
                </label>
              )}
            </>
          ) : selectedContactObj ? (
            <>
              <select
                value={selectedContactObj.kind}
                onChange={(e) =>
                  updateSelectedContact({ kind: e.target.value as LadderContactKind })
                }
                className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-100"
              >
                {Object.entries(CONTACT_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>

              {/* Tag Picker Dropdown */}
              <select
                value={selectedMatchedTag?.id ?? ''}
                onChange={(e) => {
                  const chosen = tags.find((t) => t.id === e.target.value);
                  if (!chosen) return;
                  updateSelectedContact({
                    operand: chosen.address,
                    tagName: chosen.name,
                    ...(chosen.type === 'Timer' && selectedContactObj.kind === 'NO'
                      ? { kind: 'TIMER_Q' }
                      : chosen.type === 'Counter' && selectedContactObj.kind === 'NO'
                      ? { kind: 'CTR_Q' }
                      : {}),
                  });
                }}
                className="px-2 py-1 rounded bg-slate-800 border border-teal-600/60 text-xs text-teal-200 font-mono max-w-[200px]"
              >
                <option value="">-- اختر علامة (Tag) --</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.address}) · {t.type}
                  </option>
                ))}
              </select>

              <input
                type="text"
                dir="ltr"
                list={`plc-ops-${plcId}`}
                value={selectedContactObj.operand}
                onChange={(e) => {
                  const matched = findTagForOperand(e.target.value);
                  updateSelectedContact({
                    operand: e.target.value,
                    tagName: matched?.name,
                  });
                }}
                placeholder="I0.0 / M10.0"
                className="w-28 text-center font-mono font-bold text-xs bg-slate-800 text-amber-300 rounded border border-slate-700 px-2 py-1"
              />

              {(selectedContactObj.kind === 'GT_AI' || selectedContactObj.kind === 'LT_AI') && (
                <label className="flex items-center gap-1 text-[11px] text-slate-300">
                  <span>القيمة:</span>
                  <input
                    type="number"
                    step={5}
                    value={selectedContactObj.compareVal ?? 50}
                    onChange={(e) =>
                      updateSelectedContact({ compareVal: Number(e.target.value) })
                    }
                    className="w-20 text-center font-mono text-xs bg-slate-800 text-emerald-300 rounded border border-slate-700 px-1.5 py-1"
                  />
                </label>
              )}

              <button
                type="button"
                onClick={() =>
                  updateSelectedContact({
                    kind: selectedContactObj.kind === 'NC' ? 'NO' : 'NC',
                  })
                }
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
              >
                قلب NO ↔ NC
              </button>
              <button
                type="button"
                onClick={deleteSelectedContact}
                className="px-2 py-1 rounded bg-rose-950/60 hover:bg-rose-900 border border-rose-700 text-[11px] text-rose-200 cursor-pointer"
              >
                حذف التلامس
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* NETWORKS CANVAS */}
      <div
        className={`flex-1 overflow-y-auto p-3 sm:p-4 ${
          classicSheet
            ? 'bg-slate-50 text-slate-900 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px]'
            : 'bg-slate-950/90 text-slate-100'
        }`}
      >
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className={`text-xs font-bold ${
                classicSheet ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              محرر الشبكات المنطقية (Networks Editor — اضغط على أي عنصر لربطه بعلامة أو تعديل نوعه، ومرتين لقلب NO ↔ NC)
            </div>
            <div className="flex items-center gap-2">
              {program.rungs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectRung('');
                    onSelectNode(null);
                    onUpdateProgram(
                      { ...program, rungs: [] },
                      'تم مسح جميع الشبكات للبدء من الصفر'
                    );
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                    classicSheet
                      ? 'bg-white border-slate-300 text-slate-700 hover:border-rose-400 hover:text-rose-700'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-rose-700 hover:text-rose-300'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  مسح الشبكات
                </button>
              )}
              <button
                type="button"
                onClick={onAddNetwork}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة شبكة (Network)
              </button>
            </div>
          </div>

          {program.rungs.length === 0 ? (
            <div
              className={`p-8 rounded-xl border border-dashed text-center space-y-2 ${
                classicSheet
                  ? 'border-slate-300 bg-white/80 text-slate-600'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              <Workflow className="w-8 h-8 mx-auto opacity-60" />
              <p className="text-xs">
                لا توجد شبكات بعد. اضغط على "إضافة شبكة" أو اختر دائرة كلاسيك كنترول من القائمة الجانبية.
              </p>
            </div>
          ) : (
            <div
              className={`rounded-xl border overflow-hidden shadow-sm ${
                classicSheet
                  ? 'border-slate-300 bg-white'
                  : 'border-slate-800 bg-slate-900/75'
              }`}
            >
              {program.rungs.map((rung, rIdx) => {
                const netNum = rIdx + 1;
                const isSelected = rung.id === targetRungId;
                const mainHot = computeChainHotStates(rung.contacts);
                const hasOr = Boolean(rung.orBranch && rung.orBranch.length > 0);
                const orHot = hasOr ? computeChainHotStates(rung.orBranch!) : [false];
                const mainOutHot = mainHot[mainHot.length - 1];
                const orOutHot = hasOr && orHot[orHot.length - 1];
                const coilHot = Boolean(
                  isSimulationActive && (mainOutHot || orOutHot || plcMem?.rungEnergized?.[rung.id])
                );
                const wireHotColor = classicSheet ? 'bg-red-600' : 'bg-emerald-400';
                const wireIdleColor = classicSheet ? 'bg-slate-400' : 'bg-slate-700';

                const netDiags = diagnostics.filter((d) => d.networkIndex === netNum);
                const hasNetIssue = netDiags.some((d) => d.severity === 'error' || d.severity === 'warning');
                const coilTag = findTagForOperand(rung.coil.operand);

                return (
                  <div
                    key={rung.id}
                    onClick={() => onSelectRung(rung.id)}
                    className={`border-b last:border-b-0 transition-colors cursor-pointer ${
                      classicSheet
                        ? isSelected
                          ? 'border-slate-200 bg-sky-50/45'
                          : 'border-slate-200 hover:bg-slate-50/70'
                        : isSelected
                        ? 'border-slate-800 bg-slate-900'
                        : 'border-slate-800 hover:bg-slate-900/60'
                    }`}
                  >
                    {/* Network Header */}
                    <div
                      className={`px-3 py-1.5 flex items-center justify-between gap-2 border-b flex-wrap ${
                        classicSheet
                          ? 'border-slate-100 bg-slate-50/80'
                          : 'border-slate-800/70 bg-slate-950/30'
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                        <span
                          className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded tabular-nums ${
                            coilHot
                              ? classicSheet
                                ? 'bg-red-600 text-white'
                                : 'bg-emerald-500 text-black'
                              : isSelected
                              ? 'bg-sky-600 text-white'
                              : classicSheet
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          Network {netNum}
                        </span>
                        <input
                          type="text"
                          value={rung.comment ?? ''}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            const updated = program.rungs.map((r) =>
                              r.id === rung.id ? { ...r, comment: e.target.value } : r
                            );
                            onUpdateProgram({ ...program, rungs: updated });
                          }}
                          placeholder={`عنوان / وصف Network ${netNum}...`}
                          className={`flex-1 bg-transparent text-xs focus:outline-none ${
                            classicSheet
                              ? 'text-slate-700 placeholder-slate-400 focus:text-slate-950'
                              : 'text-slate-300 placeholder-slate-600 focus:text-white'
                          }`}
                        />
                      </div>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {hasNetIssue && (
                          <span
                            title={netDiags.map((d) => d.message).join('\n')}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-600 dark:text-amber-300 text-[10px] font-semibold"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            تنبيه ({netDiags.length})
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onAddElementToRung(rung.id, 'NO', false)}
                          className="px-1.5 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold cursor-pointer"
                          title="إضافة نقطة تلامس مفتوحة NO لهذه الشبكة"
                        >
                          + NO
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddElementToRung(rung.id, 'NC', false)}
                          className="px-1.5 py-0.5 rounded bg-amber-600/20 hover:bg-amber-600/35 text-amber-700 dark:text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold cursor-pointer"
                          title="إضافة نقطة تلامس مغلقة NC لهذه الشبكة"
                        >
                          + NC
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveRung(rIdx, -1)}
                          disabled={rIdx === 0}
                          className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30 cursor-pointer"
                          title="تحريك للأعلى"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveRung(rIdx, 1)}
                          disabled={rIdx === program.rungs.length - 1}
                          className="p-1 rounded hover:bg-slate-500/20 disabled:opacity-30 cursor-pointer"
                          title="تحريك للأسفل"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedNode?.rungId === rung.id) onSelectNode(null);
                            onUpdateProgram({
                              ...program,
                              rungs: program.rungs.filter((r) => r.id !== rung.id),
                            });
                          }}
                          className="p-1 rounded hover:bg-rose-500/20 text-rose-500 cursor-pointer"
                          title="حذف الشبكة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* LADDER SCHEMATIC ROW */}
                    <div dir="ltr" className="px-3 py-2.5 flex items-stretch overflow-x-auto">
                      {/* +24V HOT BUS RAIL */}
                      <div
                        className={`w-2 shrink-0 rounded-xs flex flex-col items-center justify-center font-mono text-[7.5px] font-bold ${
                          isSimulationActive
                            ? classicSheet
                              ? 'bg-red-600 text-white'
                              : 'bg-emerald-500 text-black'
                            : classicSheet
                            ? 'bg-slate-700 text-white'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        <span className="-rotate-90 whitespace-nowrap">+24V</span>
                      </div>

                      {/* Contacts + Parallel OR Branch */}
                      <div className="flex-1 flex flex-col justify-center min-w-[260px]">
                        <div className="flex items-center">
                          <div
                            className={`h-0.5 w-4 shrink-0 ${
                              isSimulationActive ? wireHotColor : wireIdleColor
                            }`}
                          />
                          {rung.contacts.map((c, cIdx) => {
                            const wireInHot = mainHot[cIdx];
                            const wireOutHot = mainHot[cIdx + 1];
                            const nodeSelected =
                              selectedNode?.rungId === rung.id &&
                              selectedNode.section === 'main' &&
                              selectedNode.contactId === c.id;
                            const cTag = findTagForOperand(c.operand);

                            return (
                              <React.Fragment key={c.id}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectRung(rung.id);
                                    onSelectNode({
                                      rungId: rung.id,
                                      section: 'main',
                                      contactId: c.id,
                                    });
                                  }}
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    const updated = program.rungs.map((r) =>
                                      r.id === rung.id
                                        ? {
                                            ...r,
                                            contacts: r.contacts.map((x) =>
                                              x.id === c.id
                                                ? {
                                                    ...x,
                                                    kind: (x.kind === 'NC'
                                                      ? 'NO'
                                                      : 'NC') as LadderContactKind,
                                                  }
                                                : x
                                            ),
                                          }
                                        : r
                                    );
                                    onUpdateProgram({ ...program, rungs: updated });
                                  }}
                                  className={`group flex flex-col items-center px-0.5 py-0.5 rounded-md transition-all cursor-pointer ${
                                    nodeSelected
                                      ? 'ring-2 ring-sky-500 bg-sky-500/10'
                                      : 'hover:bg-sky-500/10'
                                  }`}
                                >
                                  {cTag && (
                                    <span className="text-[9px] font-mono text-teal-600 dark:text-teal-300 font-semibold leading-none max-w-[78px] truncate">
                                      "{cTag.name}"
                                    </span>
                                  )}
                                  <span
                                    className={`font-mono text-[11px] font-bold leading-tight ${
                                      wireOutHot
                                        ? classicSheet
                                          ? 'text-red-700'
                                          : 'text-emerald-300'
                                        : classicSheet
                                        ? 'text-slate-800'
                                        : 'text-amber-300'
                                    }`}
                                  >
                                    {c.kind === 'GT_AI'
                                      ? `${c.operand || 'AI0'}≥${c.compareVal ?? 50}`
                                      : c.kind === 'LT_AI'
                                      ? `${c.operand || 'AI0'}≤${c.compareVal ?? 50}`
                                      : c.operand || '???'}
                                  </span>
                                  <ClassicContactSvg
                                    kind={c.kind}
                                    wireInHot={wireInHot}
                                    wireOutHot={wireOutHot}
                                    classicSheet={classicSheet}
                                  />
                                  <span className="text-[9px] font-mono text-slate-400 leading-none">
                                    {c.kind}
                                  </span>
                                </button>
                                <div
                                  className={`h-0.5 flex-1 min-w-[14px] ${
                                    wireOutHot ? wireHotColor : wireIdleColor
                                  }`}
                                />
                              </React.Fragment>
                            );
                          })}
                        </div>

                        {hasOr && (
                          <div className="flex items-center mt-1.5 relative">
                            <div
                              className={`w-0.5 h-8 -mt-8 ml-3 shrink-0 ${
                                isSimulationActive ? wireHotColor : wireIdleColor
                              }`}
                            />
                            <div
                              className={`h-0.5 w-3 shrink-0 ${
                                isSimulationActive ? wireHotColor : wireIdleColor
                              }`}
                            />
                            {rung.orBranch!.map((c, cIdx) => {
                              const wireInHot = orHot[cIdx];
                              const wireOutHot = orHot[cIdx + 1];
                              const nodeSelected =
                                selectedNode?.rungId === rung.id &&
                                selectedNode.section === 'or' &&
                                selectedNode.contactId === c.id;
                              const cTag = findTagForOperand(c.operand);

                              return (
                                <React.Fragment key={c.id}>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectRung(rung.id);
                                      onSelectNode({
                                        rungId: rung.id,
                                        section: 'or',
                                        contactId: c.id,
                                      });
                                    }}
                                    onDoubleClick={(e) => {
                                      e.stopPropagation();
                                      const updated = program.rungs.map((r) =>
                                        r.id === rung.id
                                          ? {
                                              ...r,
                                              orBranch: (r.orBranch ?? []).map((x) =>
                                                x.id === c.id
                                                  ? {
                                                      ...x,
                                                      kind: (x.kind === 'NC'
                                                        ? 'NO'
                                                        : 'NC') as LadderContactKind,
                                                    }
                                                  : x
                                              ),
                                            }
                                          : r
                                      );
                                      onUpdateProgram({ ...program, rungs: updated });
                                    }}
                                    className={`flex flex-col items-center px-0.5 py-0.5 rounded-md transition-all cursor-pointer ${
                                      nodeSelected
                                        ? 'ring-2 ring-sky-500 bg-sky-500/10'
                                        : 'hover:bg-sky-500/10'
                                    }`}
                                  >
                                    {cTag && (
                                      <span className="text-[9px] font-mono text-teal-600 dark:text-teal-300 font-semibold leading-none max-w-[78px] truncate">
                                        "{cTag.name}"
                                      </span>
                                    )}
                                    <span
                                      className={`font-mono text-[11px] font-bold leading-tight ${
                                        wireOutHot
                                          ? classicSheet
                                            ? 'text-red-700'
                                            : 'text-emerald-300'
                                          : classicSheet
                                          ? 'text-slate-800'
                                          : 'text-amber-300'
                                      }`}
                                    >
                                      {c.kind === 'GT_AI'
                                        ? `${c.operand || 'AI0'}≥${c.compareVal ?? 50}`
                                        : c.kind === 'LT_AI'
                                        ? `${c.operand || 'AI0'}≤${c.compareVal ?? 50}`
                                        : c.operand || '???'}
                                    </span>
                                    <ClassicContactSvg
                                      kind={c.kind}
                                      wireInHot={wireInHot}
                                      wireOutHot={wireOutHot}
                                      classicSheet={classicSheet}
                                    />
                                    <span className="text-[9px] font-mono text-slate-400 leading-none">
                                      OR·{c.kind}
                                    </span>
                                  </button>
                                  <div
                                    className={`h-0.5 flex-1 min-w-[14px] ${
                                      wireOutHot ? wireHotColor : wireIdleColor
                                    }`}
                                  />
                                </React.Fragment>
                              );
                            })}
                            <div
                              className={`w-0.5 h-8 -mt-8 shrink-0 ${
                                orOutHot ? wireHotColor : wireIdleColor
                              }`}
                            />
                          </div>
                        )}
                      </div>

                      {/* Pre-coil Bus Wire + Output Coil */}
                      <div className="flex items-center">
                        <div
                          className={`h-0.5 w-6 shrink-0 ${
                            coilHot ? wireHotColor : wireIdleColor
                          }`}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRung(rung.id);
                            onSelectNode({ rungId: rung.id, section: 'coil' });
                          }}
                          className={`flex flex-col items-center px-1 py-0.5 rounded-md transition-all cursor-pointer ${
                            selectedNode?.rungId === rung.id &&
                            selectedNode.section === 'coil'
                              ? 'ring-2 ring-sky-500 bg-sky-500/10'
                              : 'hover:bg-sky-500/10'
                          }`}
                        >
                          {coilTag && (
                            <span className="text-[9px] font-mono text-teal-600 dark:text-teal-300 font-semibold leading-none max-w-[88px] truncate">
                              "{coilTag.name}"
                            </span>
                          )}
                          <span
                            className={`font-mono text-[11px] font-bold leading-tight ${
                              coilHot
                                ? classicSheet
                                  ? 'text-red-700'
                                  : 'text-sky-300'
                                : classicSheet
                                ? 'text-slate-900'
                                : 'text-sky-400'
                            }`}
                          >
                            {rung.coil.operand || '???'}
                            {(rung.coil.kind === 'TON' ||
                              rung.coil.kind === 'TOF' ||
                              rung.coil.kind === 'CTU') &&
                              ` (${rung.coil.preset ?? (rung.coil.kind === 'CTU' ? 5 : 3)}${
                                rung.coil.kind === 'CTU' ? '' : 's'
                              })`}
                          </span>
                          <ClassicCoilSvg
                            kind={rung.coil.kind}
                            energized={coilHot}
                            classicSheet={classicSheet}
                          />
                          {isSimulationActive &&
                            (rung.coil.kind === 'TON' || rung.coil.kind === 'TOF') &&
                            (() => {
                              const tid = extractBaseKey(
                                resolveOperandAddress(rung.coil.operand, tags)
                              );
                              const tState = plcMem?.timers[tid];
                              if (!tState) return null;
                              return (
                                <span
                                  className={`text-[9.5px] font-mono tabular-nums ${
                                    tState.q
                                      ? 'text-emerald-600 font-bold'
                                      : classicSheet
                                      ? 'text-sky-700'
                                      : 'text-sky-300'
                                  }`}
                                >
                                  {tState.et.toFixed(1)}s {tState.q ? 'Q=1' : ''}
                                </span>
                              );
                            })()}
                          {isSimulationActive &&
                            rung.coil.kind === 'CTU' &&
                            (() => {
                              const cid = extractBaseKey(
                                resolveOperandAddress(rung.coil.operand, tags)
                              );
                              const cState = plcMem?.counters[cid];
                              if (!cState) return null;
                              return (
                                <span
                                  className={`text-[9.5px] font-mono tabular-nums ${
                                    cState.q
                                      ? 'text-emerald-600 font-bold'
                                      : classicSheet
                                      ? 'text-amber-700'
                                      : 'text-amber-300'
                                  }`}
                                >
                                  CV={cState.cv} {cState.q ? 'Q=1' : ''}
                                </span>
                              );
                            })()}
                        </button>
                        <div
                          className={`h-0.5 w-4 shrink-0 ${
                            coilHot ? wireHotColor : wireIdleColor
                          }`}
                        />
                      </div>

                      {/* 0V NEUTRAL BUS RAIL */}
                      <div
                        className={`w-2 shrink-0 rounded-xs flex flex-col items-center justify-center font-mono text-[7.5px] font-bold ${
                          classicSheet
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        <span className="-rotate-90 whitespace-nowrap">0V</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <datalist id={`plc-ops-${plcId}`}>
            {quickOperands.map((op) => (
              <option key={op} value={op} />
            ))}
          </datalist>
        </div>
      </div>
    </div>
  );
};
