import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Lock,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  RecordedSimulationVideo,
  VideoQualityPreset,
  queryMicrophonePermission,
  requestExternalMicStream,
  triggerVideoDownload,
} from '../utils/simulationRecorder';

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface VideoRecordModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  simRunning: boolean;
  recordedVideo: RecordedSimulationVideo | null;
  onClearRecordedVideo: () => void;
  onStartRecording: (opts: {
    recordMic: boolean;
    includeSimAudio: boolean;
    quality: VideoQualityPreset;
  }) => Promise<void>;
  errorMsg: string | null;
}

export const VideoRecordModal: React.FC<VideoRecordModalProps> = ({
  open,
  onClose,
  projectName,
  simRunning,
  recordedVideo,
  onClearRecordedVideo,
  onStartRecording,
  errorMsg,
}) => {
  const [includeSimAudio, setIncludeSimAudio] = useState(true);
  const [quality, setQuality] = useState<VideoQualityPreset>('720p');
  const [starting, setStarting] = useState(false);
  const [micPermState, setMicPermState] = useState<'granted' | 'denied' | 'prompt' | 'unknown'>('unknown');
  const [micCheckMsg, setMicCheckMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMicCheckMsg(null);
    void queryMicrophonePermission().then((st) => setMicPermState(st));
  }, [open]);

  if (!open) return null;

  const handleRequestMicNow = async () => {
    setMicCheckMsg(null);
    try {
      const stream = await requestExternalMicStream();
      stream.getTracks().forEach((t) => t.stop());
      setMicPermState('granted');
    } catch (err) {
      const errName = err instanceof Error ? err.name : '';
      setMicPermState('denied');
      setMicCheckMsg(
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'تم رفض إذن الميكروفون من المتصفح. افتح أذونات الموقع (أيقونة القفل بجانب الرابط) واسمح بالميكروفون ثم أعد المحاولة.'
          : 'تعذر تفعيل الميكروفون حالياً. تأكد من توصيل الميكروفون ومنح الصلاحية.'
      );
    }
  };

  const handleBegin = async () => {
    setStarting(true);
    try {
      await onStartRecording({ recordMic: true, includeSimAudio, quality });
      const st = await queryMicrophonePermission();
      setMicPermState(st);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        dir="rtl"
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
              <Film className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {recordedVideo ? 'معاينة وتصدير فيديو المحاكاة' : 'تسجيل فيديو المحاكاة مع الشرح الصوتي'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {projectName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 leading-relaxed">
              {errorMsg}
            </div>
          )}

          {recordedVideo ? (
            <>
              <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video flex items-center justify-center">
                <video
                  src={recordedVideo.url}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Clean unboxed tabular metadata */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 px-1">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span>المدة: {formatDuration(recordedVideo.durationMs)}</span>
                  <span aria-hidden="true">·</span>
                  <span>الحجم: {formatFileSize(recordedVideo.blob.size)}</span>
                  <span aria-hidden="true">·</span>
                  <span>الصيغة: {recordedVideo.extension.toUpperCase()}</span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  الصوت:{' '}
                  {recordedVideo.hasMicAudio && recordedVideo.hasSimAudio
                    ? 'الميكروفون + أصوات المحاكاة'
                    : recordedVideo.hasMicAudio
                    ? 'صوت المستخدم (الميكروفون)'
                    : recordedVideo.hasSimAudio
                    ? 'أصوات المحاكاة فقط'
                    : 'صامت'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClearRecordedVideo}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  تسجيل فيديو جديد
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    إغلاق
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerVideoDownload(
                        recordedVideo.blob,
                        projectName,
                        recordedVideo.extension
                      )
                    }
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    تنزيل الفيديو ({recordedVideo.extension.toUpperCase()})
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                سجّل حركة التيار والقطع الكهربائية والهوائية والهيدروليكية في المخطط (2D أو 3D) مع شرحك الصوتي عبر الميكروفون. يستمر التسجيل تلقائياً حتى تضغط على{' '}
                <strong className="text-slate-900 dark:text-slate-100">إيقاف المحاكاة</strong>.
              </p>

              {/* Audio & Video Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/40 dark:bg-red-950/20">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mic className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap text-xs font-semibold text-slate-900 dark:text-slate-100">
                        <span>تسجيل الصوت الخارجي (الميكروفون)</span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">
                          <Lock className="w-2.5 h-2.5" />
                          إجباري
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        مفعّل تلقائياً وإجبارياً لشرح الدائرة أثناء تسجيل الفيديو
                      </div>
                    </div>
                  </div>
                  {micPermState === 'granted' ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      مفعّل
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleRequestMicNow()}
                      className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      السماح للميكروفون
                    </button>
                  )}
                </div>
                {micCheckMsg && (
                  <div className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-[11px] text-amber-800 dark:text-amber-200">
                    {micCheckMsg}
                  </div>
                )}

                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 cursor-pointer transition-colors">
                  <div className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        تضمين أصوات المحاكاة
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        دمج صوت الكونتاكتور والمحركات والصفارات مع الشرح الصوتي
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeSimAudio}
                    onChange={(e) => setIncludeSimAudio(e.target.checked)}
                    className="w-4 h-4 accent-sky-600 shrink-0"
                  />
                </label>

                <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      دقة تصدير الفيديو
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      معدل 24 إطار/ثانية مع وضوح الأسماء والرموز
                    </div>
                  </div>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                    {(
                      [
                        { id: '720p', label: 'HD 720p' },
                        { id: '1080p', label: 'Full HD 1080p' },
                      ] as const
                    ).map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setQuality(q.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          quality === q.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => void handleBegin()}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {starting
                    ? 'جاري تجهيز الصوت والفيديو...'
                    : simRunning
                    ? 'بدء التسجيل الآن'
                    : 'بدء المحاكاة والتسجيل'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface RecordingStatusBarProps {
  elapsedMs: number;
  hasMic: boolean;
  micMuted: boolean;
  micLevel: number;
  onToggleMute: () => void;
  onStopRecording: () => void;
}

export const RecordingStatusBar: React.FC<RecordingStatusBarProps> = ({
  elapsedMs,
  hasMic,
  micMuted,
  micLevel,
  onToggleMute,
  onStopRecording,
}) => {
  const bars = [0.2, 0.4, 0.6, 0.8, 0.95];

  return (
    <div
      dir="rtl"
      className="no-print fixed top-14 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 rounded-xl bg-slate-900/95 text-white border border-red-500/70 shadow-2xl max-w-[calc(100%-1rem)]"
    >
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
        <span className="text-xs font-semibold whitespace-nowrap">جاري تسجيل المحاكاة</span>
        <span className="font-mono tabular-nums text-xs text-red-300 font-bold">
          {formatDuration(elapsedMs)}
        </span>
      </div>

      {hasMic && (
        <>
          <div className="h-4 w-px bg-slate-700 shrink-0" />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              title={micMuted ? 'إلغاء كتم الميكروفون' : 'كتم الميكروفون مؤقتاً'}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                micMuted
                  ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  : 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/35'
              }`}
            >
              {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{micMuted ? 'مكتوم' : 'الميكروفون'}</span>
            </button>

            {!micMuted && (
              <div className="flex items-end gap-0.5 h-4 px-1" aria-hidden="true">
                {bars.map((threshold, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-xs transition-all duration-75 ${
                      micLevel >= threshold ? 'bg-emerald-400' : 'bg-slate-700'
                    }`}
                    style={{ height: `${35 + i * 15}%` }}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <div className="h-4 w-px bg-slate-700 shrink-0" />

      <button
        type="button"
        onClick={onStopRecording}
        title="إنهاء التسجيل ومعاينة الفيديو (أو اضغط إيقاف المحاكاة)"
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
      >
        <Square className="w-3 h-3 fill-current" />
        <span>إنهاء وحفظ الفيديو</span>
      </button>
    </div>
  );
};
