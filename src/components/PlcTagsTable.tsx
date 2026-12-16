import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Plus,
  Table,
  Trash2,
  X,
} from 'lucide-react';
import { PlcRuntimeMemory, PlcTag, PlcTagType } from '../types/plc';
import { extractBaseKey, normalizePlcAddress } from '../engine/plcEngine';

interface PlcTagsTableProps {
  tags: PlcTag[];
  onChangeTags: (nextTags: PlcTag[]) => void;
  plcMem?: PlcRuntimeMemory;
  isSimulationMode: boolean;
  onToggleSimBit?: (address: string) => void;
}

export function isTagToggleable(tag: PlcTag): boolean {
  if (tag.type !== 'Bool') return false;
  const norm = normalizePlcAddress(tag.address);
  return /^I(\d+|\d+\.\d+)$/.test(norm) || /^M(\d+|\d+\.\d+)$/.test(norm);
}

export function resolveLiveTagDisplay(
  tag: PlcTag,
  plcMem?: PlcRuntimeMemory
): { text: string; active: boolean } {
  if (!plcMem) return { text: '—', active: false };
  const norm = normalizePlcAddress(tag.address);
  if (/^I(\d+|\d+\.\d+)$/.test(norm)) {
    const v = Boolean(plcMem.inputs[norm]);
    return { text: v ? 'ON (1)' : 'OFF (0)', active: v };
  }
  if (/^Q(\d+|\d+\.\d+)$/.test(norm)) {
    const v = Boolean(plcMem.outputs[norm]);
    return { text: v ? 'ON (1)' : 'OFF (0)', active: v };
  }
  if (/^M(\d+|\d+\.\d+)$/.test(norm)) {
    const v = Boolean(plcMem.markers[norm]);
    return { text: v ? 'ON (1)' : 'OFF (0)', active: v };
  }
  if (/^T\d+/.test(norm) || tag.type === 'Timer') {
    const t = plcMem.timers[extractBaseKey(norm)];
    if (!t) return { text: '0.0s', active: false };
    return { text: t.q ? `Q=1 (${t.et.toFixed(1)}s)` : `${t.et.toFixed(1)}s`, active: t.q };
  }
  if (/^C\d+/.test(norm) || tag.type === 'Counter') {
    const c = plcMem.counters[extractBaseKey(norm)];
    if (!c) return { text: 'CV=0', active: false };
    return { text: c.q ? `Q=1 (CV=${c.cv})` : `CV=${c.cv}`, active: c.q };
  }
  if (/AI0|IW64/i.test(norm)) {
    return { text: `${plcMem.words?.AI0 ?? 0}`, active: (plcMem.words?.AI0 ?? 0) > 0 };
  }
  return { text: 'OFF (0)', active: false };
}

export const PlcTagsTable: React.FC<PlcTagsTableProps> = ({
  tags,
  onChangeTags,
  plcMem,
  isSimulationMode,
  onToggleSimBit,
}) => {
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('M10.0');
  const [newType, setNewType] = useState<PlcTagType>('Bool');
  const [newComment, setNewComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    address: string;
    type: PlcTagType;
    comment: string;
  }>({ name: '', address: '', type: 'Bool', comment: '' });

  const validateTagFields = (
    name: string,
    address: string,
    excludeId?: string
  ): string | null => {
    const trimmedName = name.trim();
    const trimmedAddr = address.trim();
    if (!trimmedName) {
      return 'يرجى إدخال اسم العلامة (Name) — الحقل لا يمكن أن يكون فارغاً.';
    }
    if (!trimmedAddr) {
      return 'يرجى إدخال عنوان العلامة (Address مثل I0.0 أو M10.0 أو Q0.0).';
    }
    const dupName = tags.find(
      (t) => t.id !== excludeId && t.name.trim().toUpperCase() === trimmedName.toUpperCase()
    );
    if (dupName) {
      return `اسم العلامة "${trimmedName}" مكرر ومستخدم مسبقاً. يرجى اختيار اسم فريد.`;
    }
    return null;
  };

  const handleAddTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const err = validateTagFields(newName, newAddress);
    if (err) {
      setErrorMsg(err);
      return;
    }
    const created: PlcTag = {
      id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      address: newAddress.trim().toUpperCase(),
      type: newType,
      comment: newComment.trim(),
    };
    onChangeTags([...tags, created]);
    setNewName('');
    setNewComment('');
    setErrorMsg(null);
  };

  const startEdit = (tag: PlcTag) => {
    setEditingId(tag.id);
    setEditDraft({
      name: tag.name,
      address: tag.address,
      type: tag.type,
      comment: tag.comment,
    });
    setErrorMsg(null);
  };

  const saveEdit = (tagId: string) => {
    const err = validateTagFields(editDraft.name, editDraft.address, tagId);
    if (err) {
      setErrorMsg(err);
      return;
    }
    onChangeTags(
      tags.map((t) =>
        t.id === tagId
          ? {
              ...t,
              name: editDraft.name.trim(),
              address: editDraft.address.trim().toUpperCase(),
              type: editDraft.type,
              comment: editDraft.comment.trim(),
            }
          : t
      )
    );
    setEditingId(null);
    setErrorMsg(null);
  };

  const handleDeleteTag = (tagId: string) => {
    onChangeTags(tags.filter((t) => t.id !== tagId));
    if (editingId === tagId) setEditingId(null);
    setErrorMsg(null);
  };

  const boolCount = tags.filter((t) => t.type === 'Bool').length;
  const timerCount = tags.filter((t) => t.type === 'Timer').length;
  const counterCount = tags.filter((t) => t.type === 'Counter').length;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4 overflow-y-auto scroll-smooth">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Table className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">جدول العلامات (PLC Tags Table)</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            إدارة المتغيرات والعناوين المنطقية (I0.0, M10.0, Q0.0, T0, C0) وربطها مباشرة بعناصر الشبكات.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="px-2 py-0.5 rounded bg-sky-950/70 border border-sky-700/50 text-sky-300">
            Bool: {boolCount}
          </span>
          <span className="px-2 py-0.5 rounded bg-purple-950/70 border border-purple-700/50 text-purple-300">
            Timer: {timerCount}
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-700/50 text-amber-300">
            Counter: {counterCount}
          </span>
        </div>
      </div>

      {/* Validation Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/70 text-rose-200 text-xs flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 rounded hover:bg-rose-900/60 text-rose-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add New Tag Form */}
      <form
        onSubmit={handleAddTag}
        className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center gap-2 text-xs"
      >
        <input
          type="text"
          placeholder="الاسم (مثلاً MOTOR_START)..."
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs w-44 focus:outline-none focus:border-sky-500"
        />
        <input
          type="text"
          dir="ltr"
          placeholder="العنوان (I0.0 / M10.0 / Q0.0)..."
          value={newAddress}
          onChange={(e) => {
            setNewAddress(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-mono text-xs w-36 text-center focus:outline-none focus:border-sky-500"
        />
        <select
          value={newType}
          onChange={(e) => setNewType(e.target.value as PlcTagType)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-purple-300 font-mono text-xs focus:outline-none focus:border-sky-500"
        >
          <option value="Bool">Bool</option>
          <option value="Timer">Timer</option>
          <option value="Counter">Counter</option>
        </select>
        <input
          type="text"
          placeholder="الوصف (Comment)..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs flex-1 min-w-[160px] focus:outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          إضافة علامة
        </button>
      </form>

      {/* Tags Data Table */}
      <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900/60 shadow-lg">
        <table className="w-full text-xs text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-800 text-slate-300 font-semibold border-b border-slate-700 text-[11px]">
              <th className="py-2.5 px-3 w-10 text-center">#</th>
              <th className="py-2.5 px-3">الاسم (Name)</th>
              <th className="py-2.5 px-3 w-32">العنوان (Address)</th>
              <th className="py-2.5 px-3 w-24">النوع (Type)</th>
              <th className="py-2.5 px-3 w-36">الحالة الحية / تبديل</th>
              <th className="py-2.5 px-3">الوصف (Comment)</th>
              <th className="py-2.5 px-3 w-28 text-center">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {tags.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  لا توجد علامات مسجلة حالياً. أضف علامة جديدة من النموذج أعلاه.
                </td>
              </tr>
            ) : (
              tags.map((tag, idx) => {
                const isEditing = editingId === tag.id;
                const live = resolveLiveTagDisplay(tag, plcMem);
                const canToggle = isSimulationMode && isTagToggleable(tag) && Boolean(onToggleSimBit);

                return (
                  <tr key={tag.id} className="hover:bg-slate-800/45 transition-colors">
                    <td className="py-2 px-3 text-center text-slate-500 font-mono">{idx + 1}</td>

                    {/* Name */}
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.name}
                          onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-sky-500 text-white font-mono text-xs"
                        />
                      ) : (
                        <span className="font-bold font-mono text-sky-300">{tag.name}</span>
                      )}
                    </td>

                    {/* Address */}
                    <td className="py-2 px-3" dir="ltr">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.address}
                          onChange={(e) => setEditDraft({ ...editDraft, address: e.target.value })}
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-sky-500 text-amber-300 font-mono text-xs text-center"
                        />
                      ) : (
                        <span className="font-mono font-bold text-amber-300">{tag.address}</span>
                      )}
                    </td>

                    {/* Type */}
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <select
                          value={editDraft.type}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, type: e.target.value as PlcTagType })
                          }
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-sky-500 text-purple-300 font-mono text-xs"
                        >
                          <option value="Bool">Bool</option>
                          <option value="Timer">Timer</option>
                          <option value="Counter">Counter</option>
                        </select>
                      ) : (
                        <span
                          className={`font-mono px-2 py-0.5 rounded text-[10.5px] font-semibold ${
                            tag.type === 'Timer'
                              ? 'bg-purple-950/70 text-purple-300 border border-purple-700/50'
                              : tag.type === 'Counter'
                              ? 'bg-amber-950/70 text-amber-300 border border-amber-700/50'
                              : 'bg-sky-950/70 text-sky-300 border border-sky-700/50'
                          }`}
                        >
                          {tag.type}
                        </span>
                      )}
                    </td>

                    {/* Live Value / Interactive Toggle */}
                    <td className="py-2 px-3">
                      {canToggle ? (
                        <button
                          type="button"
                          onClick={() => onToggleSimBit && onToggleSimBit(tag.address)}
                          title="تبديل حالة العلامة لحظياً في وضع المحاكاة"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10.5px] font-mono font-bold border cursor-pointer transition-all ${
                            live.active
                              ? 'bg-emerald-500 text-black border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              live.active ? 'bg-black' : 'bg-slate-500'
                            }`}
                          />
                          {live.active ? 'ON' : 'OFF'}
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-mono font-bold border ${
                            isSimulationMode && live.active
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSimulationMode && live.active
                                ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                                : 'bg-slate-600'
                            }`}
                          />
                          {isSimulationMode ? live.text : 'Edit Mode'}
                        </span>
                      )}
                    </td>

                    {/* Comment */}
                    <td className="py-2 px-3">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.comment}
                          onChange={(e) => setEditDraft({ ...editDraft, comment: e.target.value })}
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-sky-500 text-slate-200 text-xs"
                        />
                      ) : (
                        <span className="text-slate-400 text-[11px]">{tag.comment || '—'}</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-center gap-1">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => saveEdit(tag.id)}
                              title="حفظ التعديلات"
                              className="p-1.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              title="إلغاء"
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(tag)}
                              title="تعديل العلامة"
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTag(tag.id)}
                              title="حذف العلامة"
                              className="p-1.5 rounded bg-rose-950/50 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
