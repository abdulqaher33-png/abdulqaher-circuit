import React, { useState, useEffect } from 'react';
import { Key, ShieldCheck, Smartphone, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react';
import { AppLogo } from './AppLogo';

interface LicenseModalProps {
  onActivated: () => void;
}

const STORAGE_KEY_LICENSE = 'abdulqaher_circuit_license_v1';
const HARDCODED_DEV_DEVICE_ID = 'WEB_BROWSER_DEV_UID_777';

export function getLocalDeviceId(): string {
  try {
    let uid = localStorage.getItem('abdulqaher_device_uuid_v1');
    if (!uid) {
      uid = 'DEV_' + Math.random().toString(36).substring(2, 10).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
      localStorage.setItem('abdulqaher_device_uuid_v1', uid);
    }
    return uid;
  } catch {
    return HARDCODED_DEV_DEVICE_ID;
  }
}

/**
 * 🔐 دالة توليد كود التفعيل للعملاء (Customer License Key Generator)
 * تستخدم هذه الدالة (أنت فقط كمالك للتطبيق) لتوليد كود تفعيل صالح لجهاز عميل معين:
 * @param deviceId معرّف الجهاز الخاص بالعميل (مثال: من شاشة التطبيق أو ADB)
 * @param expireDateString تاريخ انتهاء الصلاحية بصيغة YYYY-MM-DD (مثال: '2028-12-31')
 */
export function generateClientLicenseKey(deviceId: string, expireDateString: string): string {
  const secretSalt = 'AbdulqaherCircuitSecureSalt2028$$';
  const raw = `${deviceId}|${expireDateString}|${secretSalt}`;
  // Simple robust djb2 / hash simulation in JS
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 33) ^ raw.charCodeAt(i);
  }
  const checksum = Math.abs(hash).toString(36).toUpperCase();
  const cleanId = deviceId.replace(/[^A-Z0-9]/gi, '').substring(0, 8).toUpperCase();
  const cleanDate = expireDateString.replace(/-/g, '');
  return `AQ-${cleanId}-${cleanDate}-${checksum}`;
}

export function verifyClientLicenseKey(inputKey: string, deviceId: string): { valid: boolean; expiresAt?: string; message?: string } {
  const parts = inputKey.trim().toUpperCase().split('-');
  if (parts.length < 4 || parts[0] !== 'AQ') {
    return { valid: false, message: 'صيغة كود التفعيل غير صحيحة.' };
  }

  const datePart = parts[2]; // YYYYMMDD
  if (datePart.length !== 8) {
    return { valid: false, message: 'تاريخ انتهاء الصلاحية في الكود غير صالح.' };
  }

  const year = datePart.substring(0, 4);
  const month = datePart.substring(4, 6);
  const day = datePart.substring(6, 8);
  const expireIso = `${year}-${month}-${day}`;

  const expTime = new Date(expireIso).getTime();
  if (isNaN(expTime) || Date.now() > expTime + 24 * 3600 * 1000) {
    return { valid: false, message: 'انتهت صلاحية ترخيص هذا التطبيق. يرجى تجديد الترخيص.' };
  }

  const expectedKey = generateClientLicenseKey(deviceId, expireIso);
  if (inputKey.trim().toUpperCase() !== expectedKey) {
    return { valid: false, message: 'كود التفعيل غير مطابق لمعرّف هذا الجهاز.' };
  }

  return { valid: true, expiresAt: expireIso };
}

export const LicenseActivationModal: React.FC<LicenseModalProps> = ({ onActivated }) => {
  const [deviceId, setDeviceId] = useState<string>('');
  const [licenseKeyInput, setLicenseKeyInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const uid = getLocalDeviceId();
    setDeviceId(uid);
    // Check if already activated and valid
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LICENSE);
      if (saved) {
        const check = verifyClientLicenseKey(saved, uid);
        if (check.valid) {
          onActivated();
        }
      }
    } catch {
      // ignore
    }
  }, [onActivated]);

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const result = verifyClientLicenseKey(licenseKeyInput, deviceId);
    if (!result.valid) {
      setErrorMsg(result.message || 'كود التفعيل غير صالح.');
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY_LICENSE, licenseKeyInput.trim().toUpperCase());
      onActivated();
    } catch {
      setErrorMsg('تعذر حفظ ملف الترخيص محلياً.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-6 space-y-5 text-right" dir="rtl">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">تفعيل ترخيص تطبيق دائرة عبدالقاهر</h2>
            <p className="text-xs text-slate-400 mt-0.5">النسخة الرسمية مرخصة وآمنة للعمل دون إنترنت</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-sky-400" />
              <span>معرّف جهازك الفريد (Device ID):</span>
            </div>
            <div className="flex items-center justify-between gap-2 p-2 rounded bg-slate-900 border border-slate-700 font-mono text-xs text-sky-300">
              <span className="truncate">{deviceId}</span>
              <button
                type="button"
                onClick={handleCopyDeviceId}
                title="نسخ المعرّف لإرساله للمطور"
                className="p-1 rounded hover:bg-slate-800 text-slate-300 transition-colors flex items-center gap-1 text-[11px]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              يرجى إرسال هذا المعرّف إلى المطور (abdulqaher33@gmail.com) للحصول على كود التفعيل الخاص بجهازك.
            </p>
          </div>

          <form onSubmit={handleActivate} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-400" />
                <span>أدخل كود التفعيل الرسمي:</span>
              </label>
              <input
                type="text"
                value={licenseKeyInput}
                onChange={(e) => setLicenseKeyInput(e.target.value)}
                placeholder="AQ-XXXXXXXX-YYYYMMDD-XXXX"
                className="w-full px-3 py-2.5 text-xs font-mono uppercase rounded-xl border border-slate-700 bg-slate-950 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
                required
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-800 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-linear-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-white font-bold text-xs shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تحقق وتفعيل الترخيص</span>
            </button>
          </form>
        </div>

        <div className="text-center pt-1 border-t border-slate-800 text-[10px] text-slate-500 font-mono">
          Abdulqaher Circuit Simulator © 2028 · Secure Offline License
        </div>
      </div>
    </div>
  );
};
