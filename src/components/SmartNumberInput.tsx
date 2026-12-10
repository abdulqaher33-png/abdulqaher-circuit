import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

interface SmartNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  fallback?: number;
  showSteppers?: boolean;
}

function normalizeArabicDigits(raw: string): string {
  // Convert Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits and Arabic decimal comma (٫)
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, '.');
}

function cleanFloat(num: number): number {
  return Number(num.toFixed(6));
}

export const SmartNumberInput: React.FC<SmartNumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  className = '',
  inputClassName = '',
  placeholder,
  fallback,
  showSteppers = true,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  const clampVal = (num: number): number => {
    let v = cleanFloat(num);
    if (typeof min === 'number') v = Math.max(min, v);
    if (typeof max === 'number') v = Math.min(max, v);
    return v;
  };

  const getCurrentBase = (): number => {
    const normalized = normalizeArabicDigits(draft).trim();
    const parsed = Number(normalized);
    if (normalized !== '' && normalized !== '-' && normalized !== '.' && Number.isFinite(parsed)) {
      return parsed;
    }
    return value;
  };

  const commitDraft = () => {
    const normalized = normalizeArabicDigits(draft).trim();
    if (normalized === '' || normalized === '-' || normalized === '.') {
      const fb = fallback !== undefined ? clampVal(fallback) : value;
      setDraft(String(fb));
      onChange(fb);
      return;
    }
    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      const clamped = clampVal(parsed);
      setDraft(String(clamped));
      onChange(clamped);
    } else {
      setDraft(String(value));
    }
  };

  const handleStep = (direction: 1 | -1) => {
    if (disabled) return;
    const base = getCurrentBase();
    const next = clampVal(base + direction * step);
    setDraft(String(next));
    onChange(next);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = normalizeArabicDigits(e.target.value);
    // Allow intermediate typing states like "", "-", ".", "-0."
    if (!/^-?\d*\.?\d*$/.test(raw)) return;
    setDraft(raw);

    if (raw !== '' && raw !== '-' && raw !== '.' && !raw.endsWith('.')) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        const withinMin = typeof min !== 'number' || parsed >= min;
        const withinMax = typeof max !== 'number' || parsed <= max;
        if (withinMin && withinMax) {
          onChange(parsed);
        }
      }
    }
  };

  const selectAllText = () => {
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    });
  };

  const atMin = typeof min === 'number' && value <= min;
  const atMax = typeof max === 'number' && value >= max;

  const inputEl = (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      dir="ltr"
      disabled={disabled}
      value={draft}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        commitDraft();
      }}
      onChange={handleChange}
      onDoubleClick={(e) => {
        e.stopPropagation();
        selectAllText();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitDraft();
          inputRef.current?.blur();
        } else if (e.key === 'Escape') {
          setDraft(String(value));
          inputRef.current?.blur();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          handleStep(1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          handleStep(-1);
        }
      }}
      className={
        showSteppers
          ? `min-w-0 flex-1 bg-transparent text-center font-mono text-slate-900 dark:text-slate-100 focus:outline-none select-text touch-auto disabled:opacity-60 ${inputClassName}`
          : `select-text touch-auto ${className} ${inputClassName}`
      }
    />
  );

  if (!showSteppers) {
    return inputEl;
  }

  return (
    <div
      dir="ltr"
      className={`inline-flex items-stretch rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden focus-within:ring-2 focus-within:ring-sky-500/35 focus-within:border-sky-500 ${
        disabled ? 'opacity-60' : ''
      } ${className}`}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled || atMin}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => handleStep(-1)}
        title={`إنقاص القيمة (-${step})`}
        aria-label="إنقاص القيمة"
        className="w-6 shrink-0 flex items-center justify-center border-r border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 active:bg-rose-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer select-none"
      >
        <Minus className="w-3 h-3" />
      </button>
      {inputEl}
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled || atMax}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => handleStep(1)}
        title={`زيادة القيمة (+${step})`}
        aria-label="زيادة القيمة"
        className="w-6 shrink-0 flex items-center justify-center border-l border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400 active:bg-emerald-100 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer select-none"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
};
