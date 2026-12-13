import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { soundEngine } from '../engine/audioEngine';
import { CircuitComponent, SimulationState } from '../types/circuit';

export type VideoQualityPreset = '720p' | '1080p';

export interface RecorderLiveSnapshot {
  projectName: string;
  viewMode: '2d' | '3d' | 'plc';
  darkMode: boolean;
  simState: SimulationState;
  selectedComponent: CircuitComponent | null;
}

export interface RecordedSimulationVideo {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'webm' | 'mp4';
  durationMs: number;
  hasMicAudio: boolean;
  hasSimAudio: boolean;
}

export interface StartRecordingOptions {
  micStream: MediaStream | null;
  includeSimAudio: boolean;
  quality: VideoQualityPreset;
  getSnapshot: () => RecorderLiveSnapshot;
  onError?: (msg: string) => void;
}

export interface ActiveSimulationRecorder {
  stop: () => Promise<RecordedSimulationVideo>;
  setMicMuted: (muted: boolean) => void;
  getMicLevel: () => number;
  getElapsedMs: () => number;
}

function pickSupportedMimeType(hasAudio: boolean): { mimeType: string; extension: 'webm' | 'mp4' } {
  const candidates = hasAudio
    ? [
        { mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm' as const },
        { mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm' as const },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4' as const },
        { mimeType: 'video/mp4', extension: 'mp4' as const },
        { mimeType: 'video/webm', extension: 'webm' as const },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp9', extension: 'webm' as const },
        { mimeType: 'video/webm;codecs=vp8', extension: 'webm' as const },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4' as const },
        { mimeType: 'video/mp4', extension: 'mp4' as const },
        { mimeType: 'video/webm', extension: 'webm' as const },
      ];

  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    }
  }
  return { mimeType: '', extension: 'webm' };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function inlineSvgForFrame(svgEl: SVGSVGElement, darkMode: boolean, frameIdx: number): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const w = Math.max(1, svgEl.clientWidth || svgEl.getBoundingClientRect().width || 1200);
  const h = Math.max(1, svgEl.clientHeight || svgEl.getBoundingClientRect().height || 720);

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  clone.setAttribute('viewBox', `0 0 ${w} ${h}`);
  clone.setAttribute(
    'style',
    `color: ${darkMode ? '#f1f5f9' : '#0f172a'}; font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif;`
  );

  // Inline pattern stroke colors so Tailwind classes aren't needed outside DOM
  const minorPath = clone.querySelector('#minorGrid path');
  if (minorPath) {
    minorPath.setAttribute('stroke', darkMode ? 'rgba(30,41,59,0.75)' : 'rgba(226,232,240,0.85)');
  }
  const majorPath = clone.querySelector('#majorGrid path');
  if (majorPath) {
    majorPath.setAttribute('stroke', darkMode ? '#1e293b' : 'rgba(203,213,225,0.85)');
  }

  // Ensure component groups have explicit text color for currentColor symbols
  const compGroups = clone.querySelectorAll('g');
  compGroups.forEach((g) => {
    const cls = g.getAttribute('class') || '';
    if (cls.includes('text-slate-900')) {
      g.setAttribute('color', darkMode ? '#f1f5f9' : '#0f172a');
    }
  });

  // Animate energized wire flow dashes frame by frame
  const flowPaths = clone.querySelectorAll('.animate-wire-flow');
  const dashOffset = -((frameIdx * 2.5) % 24);
  flowPaths.forEach((p) => {
    p.setAttribute('stroke-dasharray', '6 6');
    p.setAttribute('stroke-dashoffset', String(dashOffset));
  });

  return new XMLSerializer().serializeToString(clone);
}

export async function queryMicrophonePermission(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  try {
    if (!navigator.permissions || typeof navigator.permissions.query !== 'function') {
      return 'unknown';
    }
    const status = await navigator.permissions.query({
      name: 'microphone' as PermissionName,
    });
    if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
      return status.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function requestExternalMicStream(): Promise<MediaStream> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('المتصفح لا يدعم تسجيل الصوت من الميكروفون.');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
      throw err;
    }
    return navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
  }
}

export function startSimulationRecording(options: StartRecordingOptions): ActiveSimulationRecorder {
  const { micStream, includeSimAudio, quality, getSnapshot, onError } = options;

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('المتصفح الحالي لا يدعم تصدير الفيديو (MediaRecorder غير متاح).');
  }

  const initialSnap = getSnapshot();
  const initialSource =
    initialSnap.viewMode === '3d'
      ? (document.querySelector('[data-three-canvas="true"]') as HTMLElement | null)
      : (document.querySelector('[data-schematic-svg="true"]') as HTMLElement | null);

  const srcRect = initialSource?.getBoundingClientRect();
  const rawW = srcRect && srcRect.width > 120 ? srcRect.width : 1280;
  const rawH = srcRect && srcRect.height > 120 ? srcRect.height : 720;
  const maxTargetW = quality === '1080p' ? 1920 : 1280;
  const maxTargetH = quality === '1080p' ? 1080 : 720;
  const scaleFactor = Math.min(maxTargetW / rawW, maxTargetH / rawH, 1.5);

  // Even dimensions required by hardware video encoders
  const outW = Math.max(480, Math.round((rawW * scaleFactor) / 2) * 2);
  const outH = Math.max(360, Math.round((rawH * scaleFactor) / 2) * 2);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة لوحة تصدير الفيديو.');
  }
  ctx.fillStyle = initialSnap.darkMode ? '#020617' : '#f8fafc';
  ctx.fillRect(0, 0, outW, outH);

  // Setup WebAudio Mixer for Microphone + Simulation Sounds
  let mixerCtx: AudioContext | null = null;
  let micGainNode: GainNode | null = null;
  let micAnalyser: AnalyserNode | null = null;
  let micDataArray: Uint8Array<ArrayBuffer> | null = null;
  let mixedAudioTracks: MediaStreamTrack[] = [];
  let hasSimAudio = false;

  if (micStream || includeSimAudio) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        mixerCtx = new AudioCtx();
        if (mixerCtx.state === 'suspended') {
          void mixerCtx.resume();
        }
        const dest = mixerCtx.createMediaStreamDestination();

        if (micStream && micStream.getAudioTracks().length > 0) {
          const micSource = mixerCtx.createMediaStreamSource(micStream);
          micGainNode = mixerCtx.createGain();
          micGainNode.gain.value = 1.0;

          micAnalyser = mixerCtx.createAnalyser();
          micAnalyser.fftSize = 256;
          micDataArray = new Uint8Array(new ArrayBuffer(micAnalyser.frequencyBinCount));

          micSource.connect(micGainNode);
          micGainNode.connect(micAnalyser);
          micGainNode.connect(dest);
        }

        if (includeSimAudio) {
          const simStream = soundEngine.getRecordingStream();
          if (simStream && simStream.getAudioTracks().length > 0) {
            const simSource = mixerCtx.createMediaStreamSource(simStream);
            const simGain = mixerCtx.createGain();
            simGain.gain.value = 0.55; // keep narration voice clear above machinery hum
            simSource.connect(simGain);
            simGain.connect(dest);
            hasSimAudio = true;
          }
        }

        mixedAudioTracks = dest.stream.getAudioTracks();
      }
    } catch {
      // Fallback: if WebAudio mixing fails, attach raw mic track if available
      if (micStream) {
        mixedAudioTracks = micStream.getAudioTracks();
      }
    }
  }

  const fps = 24;
  const videoStream = outCanvas.captureStream(fps);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...mixedAudioTracks,
  ]);

  const { mimeType, extension } = pickSupportedMimeType(mixedAudioTracks.length > 0);
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: quality === '1080p' ? 4_800_000 : 2_600_000,
    ...(mimeType ? { mimeType } : {}),
  };

  const mediaRecorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks: BlobPart[] = [];
  const startedAt = performance.now();

  mediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  mediaRecorder.onerror = () => {
    onError?.('حدث خطأ أثناء ترميز الفيديو.');
  };

  // Pointer activity tracking for clear explanation cursor & click pulse in video
  let lastPointer = { normX: -1, normY: -1, clickAt: 0, active: false };
  const getActiveContainerRect = (): DOMRect | null => {
    const snap = getSnapshot();
    const el =
      snap.viewMode === '3d'
        ? document.querySelector('[data-three-canvas="true"]')
        : document.querySelector('[data-schematic-svg="true"]');
    return el ? el.getBoundingClientRect() : null;
  };

  const onWindowPointerMove = (e: PointerEvent) => {
    const r = getActiveContainerRect();
    if (!r || r.width <= 0 || r.height <= 0) return;
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      lastPointer = {
        ...lastPointer,
        normX: (e.clientX - r.left) / r.width,
        normY: (e.clientY - r.top) / r.height,
        active: true,
      };
    } else {
      lastPointer.active = false;
    }
  };

  const onWindowPointerDown = (e: PointerEvent) => {
    const r = getActiveContainerRect();
    if (!r || r.width <= 0 || r.height <= 0) return;
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      lastPointer = {
        normX: (e.clientX - r.left) / r.width,
        normY: (e.clientY - r.top) / r.height,
        clickAt: performance.now(),
        active: true,
      };
    }
  };

  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  window.addEventListener('pointerdown', onWindowPointerDown, { passive: true });

  // Compositor frame loop
  let stopped = false;
  let frameIndex = 0;
  let decodingSvg = false;
  let lastSvgImg: HTMLImageElement | null = null;
  let timerId = 0;

  const drawOverlays = (snap: RecorderLiveSnapshot) => {
    // 1. Subtle pointer + click pulse so viewer follows presenter clicks
    if (lastPointer.active && lastPointer.normX >= 0 && lastPointer.normY >= 0) {
      const px = lastPointer.normX * outW;
      const py = lastPointer.normY * outH;
      const clickAge = performance.now() - lastPointer.clickAt;
      if (clickAge < 480) {
        const t = clickAge / 480;
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 8 + t * 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(2, 132, 199, ${1 - t})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2, 132, 199, 0.85)';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Top-right engineering header badge
    ctx.save();
    ctx.direction = 'rtl';
    ctx.font = 'bold 14px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    const titleText = `دائرة عبدالقاهر — ${snap.projectName}`;
    const simSec = snap.simState.simTimeSeconds.toFixed(1);
    const subText = snap.simState.running
      ? `● محاكاة نشطة  ·  ${simSec}s`
      : '○ معاينة المخطط';
    const titleW = ctx.measureText(titleText).width;
    ctx.font = '600 12px "IBM Plex Sans Arabic", "IBM Plex Mono", sans-serif';
    const subW = ctx.measureText(subText).width;
    const boxW = Math.min(outW - 32, Math.max(titleW, subW) + 32);
    const boxH = 52;
    const bx = outW - boxW - 14;
    const by = 14;

    drawRoundedRect(ctx, bx, by, boxW, boxH, 10);
    ctx.fillStyle = snap.darkMode ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.strokeStyle = snap.darkMode ? 'rgba(51, 65, 85, 0.9)' : 'rgba(203, 213, 225, 0.95)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = snap.darkMode ? '#f8fafc' : '#0f172a';
    ctx.font = 'bold 14px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    ctx.fillText(titleText, outW - 28, by + 22, boxW - 24);

    ctx.fillStyle = snap.simState.running ? '#10b981' : '#64748b';
    ctx.font = '600 12px "IBM Plex Sans Arabic", "IBM Plex Mono", sans-serif';
    ctx.fillText(subText, outW - 28, by + 41, boxW - 24);
    ctx.restore();

    // 3. Top-left clicked/selected component banner (so component name is super crisp in video)
    if (snap.selectedComponent) {
      const comp = snap.selectedComponent;
      const def = COMPONENT_CATALOG[comp.type];
      const rt = snap.simState.components[comp.id];
      const stateTxt = !snap.simState.running
        ? 'محدد'
        : rt?.fault
        ? 'عطل'
        : rt?.energized || rt?.active
        ? 'نشط'
        : 'متوقف';
      const metricTxt =
        rt && (rt.pressureBar ?? 0) > 0
          ? ` · ${rt.pressureBar?.toFixed(1)} bar`
          : rt && (rt.appliedVoltage ?? 0) > 0
          ? ` · ${rt.appliedVoltage}V`
          : '';
      const infoLine = `${comp.tag}  |  ${def.nameAr}`;
      const statusLine = `الحالة: ${stateTxt}${metricTxt}${
        comp.label && comp.label.trim() && comp.label.trim() !== def.nameAr.split(' (')[0]
          ? `  ·  ${comp.label}`
          : ''
      }`;

      ctx.save();
      ctx.direction = 'rtl';
      ctx.font = 'bold 13.5px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
      const w1 = ctx.measureText(infoLine).width;
      ctx.font = '600 11.5px "IBM Plex Sans Arabic", "IBM Plex Mono", sans-serif';
      const w2 = ctx.measureText(statusLine).width;
      const cardW = Math.min(outW / 2 - 20, Math.max(w1, w2) + 32);
      const cardH = 52;
      const cx = 14;
      const cy = 14;

      drawRoundedRect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fillStyle = snap.darkMode ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = snap.darkMode ? '#f8fafc' : '#0f172a';
      ctx.font = 'bold 13.5px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
      ctx.fillText(infoLine, cx + cardW - 14, cy + 22, cardW - 24);

      ctx.fillStyle = rt?.fault ? '#ef4444' : rt?.energized || rt?.active ? '#10b981' : '#64748b';
      ctx.font = '600 11.5px "IBM Plex Sans Arabic", "IBM Plex Mono", sans-serif';
      ctx.fillText(statusLine, cx + cardW - 14, cy + 41, cardW - 24);
      ctx.restore();
    }
  };

  const renderFrame = () => {
    if (stopped) return;
    frameIndex += 1;
    const snap = getSnapshot();

    if (snap.viewMode === '3d') {
      const threeCanvas = document.querySelector('[data-three-canvas="true"]') as HTMLCanvasElement | null;
      if (threeCanvas && threeCanvas.width > 0 && threeCanvas.height > 0) {
        ctx.fillStyle = snap.darkMode ? '#0b1120' : '#dbe3ee';
        ctx.fillRect(0, 0, outW, outH);
        // Preserve aspect ratio fit/cover cleanly
        const srcRatio = threeCanvas.width / threeCanvas.height;
        const dstRatio = outW / outH;
        let dw = outW;
        let dh = outH;
        let dx = 0;
        let dy = 0;
        if (Math.abs(srcRatio - dstRatio) > 0.02) {
          if (srcRatio > dstRatio) {
            dh = outW / srcRatio;
            dy = (outH - dh) / 2;
          } else {
            dw = outH * srcRatio;
            dx = (outW - dw) / 2;
          }
        }
        ctx.drawImage(threeCanvas, dx, dy, dw, dh);
      }
      drawOverlays(snap);
    } else {
      // 2D SVG live capture
      if (lastSvgImg) {
        ctx.fillStyle = snap.darkMode ? '#020617' : '#f8fafc';
        ctx.fillRect(0, 0, outW, outH);
        const iw = lastSvgImg.naturalWidth || outW;
        const ih = lastSvgImg.naturalHeight || outH;
        const ratio = Math.min(outW / iw, outH / ih);
        const dw = iw * ratio;
        const dh = ih * ratio;
        const dx = (outW - dw) / 2;
        const dy = (outH - dh) / 2;
        ctx.drawImage(lastSvgImg, dx, dy, dw, dh);
      }
      drawOverlays(snap);

      const svgEl = document.querySelector('[data-schematic-svg="true"]') as SVGSVGElement | null;
      if (svgEl && !decodingSvg) {
        decodingSvg = true;
        try {
          const svgStr = inlineSvgForFrame(svgEl, snap.darkMode, frameIndex);
          const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            URL.revokeObjectURL(url);
            lastSvgImg = img;
            decodingSvg = false;
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            decodingSvg = false;
          };
          img.src = url;
        } catch {
          decodingSvg = false;
        }
      }
    }
  };

  // Start capturing frames & MediaRecorder
  renderFrame();
  timerId = window.setInterval(renderFrame, Math.round(1000 / fps));
  mediaRecorder.start(500);

  return {
    setMicMuted: (muted: boolean) => {
      if (micStream) {
        micStream.getAudioTracks().forEach((t) => {
          t.enabled = !muted;
        });
      }
      if (micGainNode && mixerCtx) {
        micGainNode.gain.setTargetAtTime(muted ? 0 : 1.0, mixerCtx.currentTime, 0.02);
      }
    },
    getMicLevel: () => {
      if (!micAnalyser || !micDataArray) return 0;
      micAnalyser.getByteTimeDomainData(micDataArray);
      let sum = 0;
      for (let i = 0; i < micDataArray.length; i++) {
        const v = (micDataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / micDataArray.length);
      return Math.min(1, rms * 4.2);
    },
    getElapsedMs: () => Math.max(0, performance.now() - startedAt),
    stop: () =>
      new Promise<RecordedSimulationVideo>((resolve, reject) => {
        if (stopped) return;
        stopped = true;
        window.clearInterval(timerId);
        window.removeEventListener('pointermove', onWindowPointerMove);
        window.removeEventListener('pointerdown', onWindowPointerDown);

        const cleanupAudio = () => {
          if (micStream) {
            micStream.getTracks().forEach((t) => t.stop());
          }
          if (mixerCtx) {
            void mixerCtx.close().catch(() => {});
            mixerCtx = null;
          }
        };

        const finalize = () => {
          const finalMime = mediaRecorder.mimeType || mimeType || 'video/webm';
          const finalExt: 'webm' | 'mp4' = finalMime.includes('mp4') ? 'mp4' : extension;
          const blob = new Blob(chunks, { type: finalMime });
          const url = URL.createObjectURL(blob);
          const durationMs = Math.max(0, performance.now() - startedAt);
          cleanupAudio();
          resolve({
            blob,
            url,
            mimeType: finalMime,
            extension: finalExt,
            durationMs,
            hasMicAudio: Boolean(micStream && micStream.getAudioTracks().length > 0),
            hasSimAudio,
          });
        };

        if (mediaRecorder.state === 'inactive') {
          finalize();
          return;
        }

        mediaRecorder.onstop = finalize;
        mediaRecorder.onerror = () => {
          cleanupAudio();
          reject(new Error('تعذر إنهاء ملف الفيديو المسجل.'));
        };

        try {
          mediaRecorder.stop();
        } catch (err) {
          cleanupAudio();
          reject(err);
        }
      }),
  };
}

export function triggerVideoDownload(blob: Blob, projectName: string, extension: 'webm' | 'mp4') {
  const safeName = (projectName.trim() || 'abdulqaher-circuit').replace(/[\\/:*?"<>|]+/g, '-');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}-محاكاة.${extension}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
