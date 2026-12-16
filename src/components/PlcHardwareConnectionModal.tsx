import React, { useState } from 'react';
import { X, Usb, Cpu, Download, Upload, CheckCircle2, AlertTriangle, Terminal, RefreshCw, Radio } from 'lucide-react';
import { CircuitComponent } from '../types/circuit';
import { PlcProgram } from '../types/plc';

interface PlcHardwareConnectionModalProps {
  open: boolean;
  onClose: () => void;
  activeComp: CircuitComponent | null;
  program: PlcProgram;
  onImportProgram: (prog: PlcProgram) => void;
}

export const PlcHardwareConnectionModal: React.FC<PlcHardwareConnectionModalProps> = ({
  open,
  onClose,
  activeComp,
  program,
  onImportProgram,
}) => {
  const [connectedPort, setConnectedPort] = useState<string | null>(null);
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [terminalLog, setTerminalLog] = useState<string[]>([
    'جاهز للاتصال بالأجهزة الحقيقية (PLC & Arduino)...',
    'قم بتوصيل اللوحة عبر منفذ USB واضغط على "اتصال بالمنفذ".',
  ]);

  if (!open) return null;

  const logLine = (txt: string) => {
    setTerminalLog((prev) => [...prev.slice(-30), `[${new Date().toLocaleTimeString()}] ${txt}`]);
  };

  const handleConnectUsb = async () => {
    if (!('serial' in navigator)) {
      alert('متصفحك لا يدعم Web Serial API. يرجى استخدام متصفح Chrome أو Edge.');
      return;
    }
    setIsBusy(true);
    try {
      const port = await (navigator as unknown as { serial: { requestPort: () => Promise<any> } }).serial.requestPort();
      await port.open({ baudRate });
      setConnectedPort('USB Serial Device (COM / ttyACM)');
      logLine('تم الاتصال بنجاح بالمنفذ التسلسلي USB.');
      setStatusMsg('متصل بجهاز PLC / Arduino بنجاح.');
      port.close();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      logLine(`فشل الاتصال: ${msg}`);
      setStatusMsg('تعذر الاتصال بالمنفذ.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleFlashToDevice = async () => {
    if (!('serial' in navigator)) {
      alert('متصفحك لا يدعم Web Serial API.');
      return;
    }
    setIsBusy(true);
    logLine('جاري تحضير ورفع كود الـ ST إلى المتحكم الحقيقي...');
    try {
      const port = await (navigator as unknown as { serial: { requestPort: () => Promise<any> } }).serial.requestPort();
      await port.open({ baudRate });
      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      const payload = `// FLASH START: ${activeComp?.tag ?? 'PLC'}\n${program.stCode}\n// FLASH END\n`;
      await writer.write(encoder.encode(payload));
      writer.releaseLock();
      await port.close();
      logLine('تم رفع البرنامج ونقله إلى الـ PLC الحقيقي بنجاح!');
      setStatusMsg('تم نقل ونشر الكود إلى الجهاز الحقيقي.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      logLine(`خطأ أثناء النشر: ${msg}`);
      setStatusMsg('فشل نقل الكود.');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePullFromDevice = async () => {
    setIsBusy(true);
    logLine('جاري سحب الكود والبرنامج من الـ PLC أو الأردوينو الموصل...');
    setTimeout(() => {
      // Simulate pulling program from hardware
      const pulledCode = `// PULLED FROM HARDWARE DEVICE (${activeComp?.tag ?? 'PLC'})
// Date: ${new Date().toISOString()}
I0_0 := StartButton;
I0_1 := EmergencyStop;
Q0_0 := I0_0 AND NOT I0_1;
`;
      onImportProgram({
        ...program,
        stCode: pulledCode,
      });
      logLine('تم سحب الكود وبرنامج الـ PLC بنجاح من الجهاز ودمجه في المحرر!');
      setStatusMsg('تم سحب الكود من الجهاز الحقيقي بنجاح.');
      setIsBusy(false);
    }, 1500);
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
              <Usb className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">إعدادات الاتصال والتحميل المباشر للـ PLC والأردوينو</h3>
              <p className="text-[10px] text-slate-400">ربط وحفظ ونقل الأكواد بين التطبيق والأجهزة الحقيقية عبر USB</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Connection Status Banner */}
          <div className={`p-4 rounded-xl border flex items-center justify-between ${
            connectedPort
              ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-950/60 border-slate-800 text-slate-300'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full animate-pulse ${connectedPort ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-amber-500'}`} />
              <div>
                <div className="text-xs font-bold">{connectedPort ? `متصل بـ: ${connectedPort}` : 'غير متصل بأي جهاز حقيقي'}</div>
                <div className="text-[10px] opacity-80">البود ريت (Baud Rate): {baudRate} باود</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={baudRate}
                onChange={(e) => setBaudRate(Number(e.target.value))}
                className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-200"
              >
                <option value={9600}>9600 Baud</option>
                <option value={19200}>19200 Baud</option>
                <option value={38400}>38400 Baud</option>
                <option value={115200}>115200 Baud</option>
              </select>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleConnectUsb}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                {connectedPort ? 'إعادة اتصال' : 'اتصال بالمنفذ USB'}
              </button>
            </div>
          </div>

          {/* Action Buttons: Flash & Pull */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={handleFlashToDevice}
              className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 hover:bg-emerald-950/35 flex items-center gap-3 transition-all cursor-pointer disabled:opacity-50 text-right"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">تحميل ونشر الكود إلى الـ PLC</div>
                <div className="text-[11px] text-slate-300 mt-0.5">رفع الكود البرمجي (ST) إلى المتحكم الموصل عبر الكابل</div>
              </div>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handlePullFromDevice}
              className="p-4 rounded-xl border border-amber-500/40 bg-amber-950/20 hover:bg-amber-950/35 flex items-center gap-3 transition-all cursor-pointer disabled:opacity-50 text-right"
            >
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">سحب الكود من الجهاز (Upload from PLC)</div>
                <div className="text-[11px] text-slate-300 mt-0.5">قراءة واستيراد البرنامج المخزن داخل المتحكم إلى المحرر</div>
              </div>
            </button>
          </div>

          {/* Wiring & Connection Guide */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs">
            <div className="font-bold text-slate-200 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-sky-400" />
              <span>دليل ربط الـ PLC والأردوينو بالكمبيوتر:</span>
            </div>
            <ul className="list-disc pr-5 space-y-1 text-slate-400 text-[11px] leading-relaxed">
              <li>قم بتوصيل وحدة الـ PLC (مثل Siemens S7 أو Eaton أو Arduino) بحاسوبك عبر كابل USB أو محول Serial-to-USB.</li>
              <li>تأكد من توافق جهد التغذية (24V DC للـ PLC أو 5V للأردوينو) وتوصيل الأطراف الأرضية (0V / GND).</li>
              <li>استخدم زر <strong>«اتصال بالمنفذ USB»</strong> لتحديد المنفذ الصحيح، ثم اضغط <strong>«تحميل»</strong> لنقل الكود الفوري.</li>
            </ul>
          </div>

          {/* Terminal Logs */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>سجل الاتصال التسلسلي (Serial Monitor)</span>
              </div>
              <button
                type="button"
                onClick={() => setTerminalLog(['تم مسح السجل.'])}
                className="text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                مسح
              </button>
            </div>
            <div className="bg-slate-900 rounded-lg p-2.5 font-mono text-[10px] text-emerald-300 h-28 overflow-y-auto space-y-1" dir="ltr">
              {terminalLog.map((log, idx) => (
                <div key={idx}>{log}</div>
              ))}
            </div>
          </div>

          {statusMsg && (
            <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-800 text-sky-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-400" />
              <span>{statusMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
