import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  RotateCw,
  Sparkles,
  X,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Loader2,
  Image as ImageIcon,
  SwitchCamera,
  Trash2,
} from 'lucide-react';
import type { AnalyzedSchematicResult } from '../data/schematicCatalogMeta';
import { SCHEMATIC_CATALOG_META } from '../data/schematicCatalogMeta';

export interface TracingBackgroundPayload {
  dataUrl: string;
  width: number;
  height: number;
}

interface PhotoScanModalProps {
  open: boolean;
  onClose: () => void;
  onApplyAnalyzed: (
    result: AnalyzedSchematicResult,
    tracingBg: TracingBackgroundPayload | null
  ) => void;
  onUseTracingOnly: (tracingBg: TracingBackgroundPayload) => void;
}

interface PreparedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
}

const MAX_DIMENSION = 1600;

async function prepareImageBlob(
  source: Blob | HTMLVideoElement,
  rotateDegrees = 0
): Promise<PreparedImage> {
  let srcWidth = 0;
  let srcHeight = 0;
  let drawSource: CanvasImageSource;
  let cleanupUrl: string | null = null;

  if (source instanceof HTMLVideoElement) {
    srcWidth = source.videoWidth || 1280;
    srcHeight = source.videoHeight || 720;
    drawSource = source;
  } else {
    cleanupUrl = URL.createObjectURL(source);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة المحدد.'));
      el.src = cleanupUrl!;
    });
    srcWidth = img.naturalWidth || img.width;
    srcHeight = img.naturalHeight || img.height;
    drawSource = img;
  }

  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(srcWidth, srcHeight));
    const targetW = Math.max(1, Math.round(srcWidth * scale));
    const targetH = Math.max(1, Math.round(srcHeight * scale));
    const swapped = rotateDegrees === 90 || rotateDegrees === 270;

    const canvas = document.createElement('canvas');
    canvas.width = swapped ? targetH : targetW;
    canvas.height = swapped ? targetW : targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('متصفحك لا يدعم معالجة الصور.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotateDegrees * Math.PI) / 180);
    ctx.drawImage(drawSource, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
    return {
      dataUrl,
      base64,
      mimeType: 'image/jpeg',
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    if (cleanupUrl) URL.revokeObjectURL(cleanupUrl);
  }
}

async function rotateDataUrl90(dataUrl: string): Promise<PreparedImage> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('تعذر تدوير الصورة.'));
    el.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('متصفحك لا يدعم معالجة الصور.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

  const nextUrl = canvas.toDataURL('image/jpeg', 0.86);
  return {
    dataUrl: nextUrl,
    base64: nextUrl.slice(nextUrl.indexOf(',') + 1),
    mimeType: 'image/jpeg',
    width: canvas.width,
    height: canvas.height,
  };
}

const QUICK_HINTS = [
  { label: 'تحكم صناعي / محركات', value: 'دائرة تحكم صناعي وتشغيل محرك كهربائي' },
  { label: 'تكييف وتبريد', value: 'دائرة كهرباء مكيف أو ثلاجة تبريد' },
  { label: 'نيوماتيك (هواء)', value: 'مخطط نيوماتيك صمامات وأسطوانات هواء مضغوط' },
  { label: 'هيدروليك (زيت)', value: 'مخطط هيدروليك مضخة وصمامات وأسطوانة زيت' },
];

export const PhotoScanModal: React.FC<PhotoScanModalProps> = ({
  open,
  onClose,
  onApplyAnalyzed,
  onUseTracingOnly,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraFileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [prepared, setPrepared] = useState<PreparedImage | null>(null);
  const [hintAr, setHintAr] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzedSchematicResult | null>(null);
  const [keepTracingBg, setKeepTracingBg] = useState(true);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopCameraStream();
    }
  }, [open, stopCameraStream]);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startLiveCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      setCameraError(null);
      setAnalyzeError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('المتصفح لا يدعم تشغيل الكاميرا الحية مباشرة — استخدم زر "كاميرا الجهاز" بالأسفل.');
        return;
      }

      stopCameraStream();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        setCameraError(
          'تعذر الوصول المباشر للكاميرا (قد تكون الصلاحية مرفوضة أو لا توجد كاميرا). يمكنك استخدام زر "كاميرا الجهاز" أو رفع صورة.'
        );
      }
    },
    [facingMode, stopCameraStream]
  );

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      const img = await prepareImageBlob(video);
      setPrepared(img);
      setResult(null);
      setAnalyzeError(null);
      stopCameraStream();
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'فشل التقاط الإطار.');
    }
  };

  const handleToggleCameraFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraActive) {
      void startLiveCamera(next);
    }
  };

  const handleSelectedFile = useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        setAnalyzeError('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP).');
        return;
      }
      setAnalyzeError(null);
      setCameraError(null);
      stopCameraStream();
      try {
        const img = await prepareImageBlob(file);
        setPrepared(img);
        setResult(null);
      } catch (err) {
        setAnalyzeError(err instanceof Error ? err.message : 'تعذر قراءة الصورة.');
      }
    },
    [stopCameraStream]
  );

  // Support Ctrl+V image paste while modal is open
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void handleSelectedFile(blob);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open, handleSelectedFile]);

  const handleRotatePreview = async () => {
    if (!prepared) return;
    try {
      const rotated = await rotateDataUrl90(prepared.dataUrl);
      setPrepared(rotated);
      setResult(null);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'تعذر تدوير الصورة.');
    }
  };

  const handleAnalyze = async () => {
    if (!prepared || analyzing) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch('/api/schematic/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: prepared.base64,
          mimeType: prepared.mimeType,
          hintAr: hintAr.trim(),
        }),
      });
      const data = (await res.json()) as AnalyzedSchematicResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'فشل تحليل المخطط من الصورة.');
      }
      setResult(data);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'تعذر الاتصال بخادم التحليل البصري.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Modal Header */}
        <div className="shrink-0 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                تصوير ومسح مخطط أو رسمة للتعديل والمحاكاة
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                صوّر مخططاً ورقياً أو ارفع لقطة شاشة لتحويلها إلى قطع وتوصيلات قابلة للمحاكاة فوراً
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Right Column (RTL first): Capture / Upload / Preview */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Capture Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => (cameraActive ? stopCameraStream() : void startLiveCamera())}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  cameraActive
                    ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
                    : 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700'
                }`}
              >
                <Camera className="w-4 h-4" />
                {cameraActive ? 'إغلاق الكاميرا' : 'كاميرا مباشرة'}
              </button>

              <button
                type="button"
                onClick={() => cameraFileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                كاميرا الجهاز
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                اختيار صورة
              </button>

              <input
                ref={cameraFileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  void handleSelectedFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                className="hidden"
                onChange={(e) => {
                  void handleSelectedFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            {cameraError && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Viewport: Live Camera OR Prepared Image OR Dropzone */}
            {cameraActive ? (
              <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-700 aspect-[4/3] flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleCameraFacing}
                    title="تبديل الكاميرا الأمامية/الخلفية"
                    className="p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-600 cursor-pointer"
                  >
                    <SwitchCamera className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCaptureFrame()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    التقاط الصورة الآن
                  </button>
                </div>
              </div>
            ) : prepared ? (
              <div className="relative rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700">
                <img
                  src={prepared.dataUrl}
                  alt="معاينة المخطط الملتقط"
                  className="w-full max-h-[340px] object-contain mx-auto"
                />
                <div className="p-2 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                    {prepared.width} × {prepared.height} px
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleRotatePreview()}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      تدوير 90°
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrepared(null);
                        setResult(null);
                        setAnalyzeError(null);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      مسح
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  void handleSelectedFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[240px] ${
                  dragOver
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/30'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 hover:border-sky-400'
                }`}
              >
                <ImageIcon className="w-10 h-10 text-slate-400 mb-3" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  اسحب صورة المخطط إلى هنا أو انقر لاختيار ملف
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                  يدعم الرسمات اليدوية على الورق، صور اللوحات، أو لقطات المخططات (JPG / PNG / WebP) · يدعم أيضاً اللصق Ctrl+V
                </p>
              </div>
            )}

            {/* Context Hint */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                وصف مختصر يساعد في دقة القراءة (اختياري):
              </label>
              <input
                type="text"
                value={hintAr}
                onChange={(e) => setHintAr(e.target.value)}
                maxLength={300}
                placeholder="مثال: دائرة عكس حركة محرك 3 فاز، أو أسطوانة هواء بصمام 5/2..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_HINTS.map((qh) => (
                  <button
                    key={qh.label}
                    type="button"
                    onClick={() => setHintAr(qh.value)}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:border-sky-500 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {qh.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Left Column: Analysis Execution & Result Preview */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-3 flex-1 flex flex-col">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  التحويل إلى مخطط تفاعلي
                </h3>
              </div>

              {/* Analyze & Tracing Buttons */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!prepared || analyzing}
                  onClick={() => void handleAnalyze()}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري قراءة الرموز والتوصيلات...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      تحليل الصورة وبناء الدائرة تلقائياً
                    </>
                  )}
                </button>

                {prepared && (
                  <button
                    type="button"
                    onClick={() => {
                      onUseTracingOnly({
                        dataUrl: prepared.dataUrl,
                        width: prepared.width,
                        height: prepared.height,
                      });
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    استخدام الصورة كخلفية للتتبع اليدوي فقط
                  </button>
                )}
              </div>

              {analyzeError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{analyzeError}</span>
                </div>
              )}

              {/* Results Summary */}
              {result ? (
                <div className="flex-1 flex flex-col gap-2.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-start gap-2 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold">{result.titleAr}</div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                        {result.summaryAr}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div className="text-base font-bold font-mono text-sky-600 dark:text-sky-400">
                        {result.components.length}
                      </div>
                      <div className="text-[10px] text-slate-500">قطعة مستخرجة</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {result.wires.length}
                      </div>
                      <div className="text-[10px] text-slate-500">توصيلة / خط</div>
                    </div>
                  </div>

                  <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
                    {result.components.map((c) => (
                      <div key={c.id} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {SCHEMATIC_CATALOG_META[c.type]?.nameAr ?? c.label}
                        </span>
                        <span className="font-mono font-bold text-sky-700 dark:text-sky-300 shrink-0">
                          {c.tag}
                        </span>
                      </div>
                    ))}
                  </div>

                  {result.warnings.length > 0 && (
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
                      {result.warnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={keepTracingBg}
                      onChange={(e) => setKeepTracingBg(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    إبقاء الصورة كخلفية شفافة أسفل المخطط للمراجعة والتعديل
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyAnalyzed(
                        result,
                        keepTracingBg && prepared
                          ? {
                              dataUrl: prepared.dataUrl,
                              width: prepared.width,
                              height: prepared.height,
                            }
                          : null
                      );
                      onClose();
                    }}
                    className="mt-auto w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    اعتماد المخطط على اللوحة والبدء بالمحاكاة
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-center text-[11px] text-slate-500 dark:text-slate-400 space-y-2 py-4">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    نصائح للحصول على أفضل نتيجة:
                  </p>
                  <ul className="list-disc pr-4 space-y-1">
                    <li>اجعل الصورة عمودية وبإضاءة متساوية دون ظلال قوية.</li>
                    <li>يمكنك تصوير مخطط كهربائي أو نيوماتيك أو هيدروليك أو تكييف.</li>
                    <li>بعد التحويل يمكنك تحريك القطع وتعديل القيم وتشغيل المحاكاة مباشرة.</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
