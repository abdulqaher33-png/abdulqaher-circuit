import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { RealisticComponent2D } from '../components/RealisticComponent2D';
import { SchematicSymbol } from '../components/SchematicSymbol';
import { CircuitComponent, CircuitProject, CircuitWire, WireType } from '../types/circuit';
import { getWirePoints, pointsToSvgPath } from './geometry';

export interface ExportResult {
  fileName: string;
  isNative: boolean;
  savedUri?: string;
  savedPathLabel?: string;
}

interface CapacitorFilesystemPlugin {
  writeFile: (options: {
    path: string;
    data: string;
    directory?: 'DOCUMENTS' | 'DATA' | 'LIBRARY' | 'CACHE' | 'EXTERNAL' | 'EXTERNAL_STORAGE';
    encoding?: 'utf8' | 'ascii' | 'utf16';
    recursive?: boolean;
  }) => Promise<{ uri: string }>;
  getUri?: (options: {
    path: string;
    directory?: 'DOCUMENTS' | 'DATA' | 'LIBRARY' | 'CACHE' | 'EXTERNAL' | 'EXTERNAL_STORAGE';
  }) => Promise<{ uri: string }>;
  requestPermissions?: () => Promise<{ publicStorage?: string }>;
}

interface CapacitorSharePlugin {
  share: (options: {
    title?: string;
    text?: string;
    url?: string;
    files?: string[];
    dialogTitle?: string;
  }) => Promise<{ activityType?: string }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    Filesystem?: CapacitorFilesystemPlugin;
    Share?: CapacitorSharePlugin;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isCapacitorNativePlatform(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return Boolean(cap.isNativePlatform());
  }
  const platform = cap.getPlatform?.();
  return platform === 'android' || platform === 'ios';
}

export function canShareNativeFiles(): boolean {
  const cap = getCapacitor();
  return Boolean(isCapacitorNativePlatform() && cap?.Plugins?.Share?.share);
}

const EXPORT_WIRE_COLORS: Record<WireType, string> = {
  L1: '#b45309',
  L2: '#0284c7',
  L3: '#7c3aed',
  N: '#2563eb',
  PE: '#16a34a',
  control: '#1e293b',
  pneumatic: '#0891b2',
  hydraulic: '#c2410c',
};

const EXPORT_WIRE_LABELS: Record<WireType, string> = {
  L1: 'طور L1',
  L2: 'طور L2',
  L3: 'طور L3',
  N: 'محايد N',
  PE: 'أرضي PE',
  control: 'تحكم',
  pneumatic: 'هواء مضغوط',
  hydraulic: 'هيدروليك',
};

export function computeSchematicBounds(
  components: CircuitComponent[],
  wires: CircuitWire[]
): { minX: number; minY: number; width: number; height: number } {
  if (components.length === 0) {
    return { minX: 0, minY: 0, width: 1000, height: 700 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const compMap = new Map<string, CircuitComponent>();
  for (const c of components) {
    compMap.set(c.id, c);
    const def = COMPONENT_CATALOG[c.type];
    const isRot = c.rotation === 90 || c.rotation === 270;
    const baseW = isRot ? def.height : def.width;
    const baseH = isRot ? def.width : def.height;
    const leftPad = baseW / 2 + 45;
    const rightPad = Math.max(baseW / 2, def.width / 2) + 135;
    const vertPad = baseH / 2 + 40;
    minX = Math.min(minX, c.x - leftPad);
    minY = Math.min(minY, c.y - vertPad);
    maxX = Math.max(maxX, c.x + rightPad);
    maxY = Math.max(maxY, c.y + vertPad);
  }

  for (const w of wires) {
    const pts = getWirePoints(w, compMap);
    for (const p of pts) {
      minX = Math.min(minX, p.x - 24);
      minY = Math.min(minY, p.y - 24);
      maxX = Math.max(maxX, p.x + 24);
      maxY = Math.max(maxY, p.y + 24);
    }
  }

  const pad = 48;
  const width = Math.max(900, maxX - minX + pad * 2);
  const height = Math.max(620, maxY - minY + pad * 2 + 86);
  return {
    minX: Math.floor(minX - pad),
    minY: Math.floor(minY - pad),
    width: Math.ceil(width),
    height: Math.ceil(height),
  };
}

export function buildExportSvgString(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
): string {
  const bounds = computeSchematicBounds(components, wires);
  const compMap = new Map<string, CircuitComponent>();
  for (const c of components) compMap.set(c.id, c);

  const wiresMarkup = wires
    .map((w) => {
      const pts = getWirePoints(w, compMap);
      if (pts.length < 2) return '';
      const d = pointsToSvgPath(pts);
      const color = (w.color || EXPORT_WIRE_COLORS[w.wireType]) ?? '#1e293b';
      const dash = w.wireType === 'PE' ? 'stroke-dasharray="6 4"' : '';
      const pStart = pts[0];
      const pEnd = pts[pts.length - 1];
      return `<g>
        <path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" ${dash} stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${pStart.x}" cy="${pStart.y}" r="2.8" fill="${color}" stroke="#ffffff" stroke-width="0.9" />
        <circle cx="${pEnd.x}" cy="${pEnd.y}" r="2.8" fill="${color}" stroke="#ffffff" stroke-width="0.9" />
      </g>`;
    })
    .join('\n');

  const componentsMarkup = components
    .map((c) => {
      const symbolHtml = renderToStaticMarkup(
        componentStyle === 'realistic'
          ? React.createElement(RealisticComponent2D, { component: c, isExport: true })
          : React.createElement(SchematicSymbol, { component: c, isExport: true })
      );
      return `<g transform="translate(${c.x}, ${c.y})" style="color: #0f172a;">${symbolHtml}</g>`;
    })
    .join('\n');

  const usedTypes = Array.from(new Set(wires.map((w) => w.wireType)));
  const legendTypes = usedTypes.length > 0 ? usedTypes.slice(0, 5) : (['L1', 'N', 'PE', 'control'] as WireType[]);
  const legW = Math.min(360, Math.max(190, legendTypes.length * 74 + 24));
  const legH = 42;
  const legX = bounds.minX + 20;
  const legY = bounds.minY + bounds.height - legH - 18;
  const legendItemsMarkup = legendTypes
    .map((wt, idx) => {
      const ix = legX + 16 + idx * 72;
      const iy = legY + 26;
      const color = EXPORT_WIRE_COLORS[wt];
      return `<g>
        <line x1="${ix}" y1="${iy}" x2="${ix + 16}" y2="${iy}" stroke="${color}" stroke-width="2.6" ${wt === 'PE' ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round" />
        <text x="${ix + 21}" y="${iy + 3.5}" font-family="IBM Plex Sans Arabic, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="600" fill="#0f172a">${EXPORT_WIRE_LABELS[wt]}</text>
      </g>`;
    })
    .join('\n');

  const tbW = 460;
  const tbH = 58;
  const tbX = bounds.minX + bounds.width - tbW - 18;
  const tbY = bounds.minY + bounds.height - tbH - 18;
  const dateStr = new Date().toISOString().slice(0, 10);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}" shape-rendering="geometricPrecision" style="color: #0f172a; background-color: #ffffff;">
  <defs>
    <pattern id="expGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" stroke-width="0.7" stroke-opacity="0.7" />
    </pattern>
    <style>
      text { font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif; }
    </style>
  </defs>
  <rect x="${bounds.minX}" y="${bounds.minY}" width="${bounds.width}" height="${bounds.height}" fill="#ffffff" />
  <rect x="${bounds.minX + 12}" y="${bounds.minY + 12}" width="${bounds.width - 24}" height="${bounds.height - 24}" fill="url(#expGrid)" stroke="#64748b" stroke-width="1.6" />

  ${wiresMarkup}
  ${componentsMarkup}

  <!-- Wire Type Legend -->
  <g>
    <rect x="${legX}" y="${legY}" width="${legW}" height="${legH}" rx="4" fill="#f8fafc" stroke="#94a3b8" stroke-width="1" />
    <text x="${legX + 12}" y="${legY + 13}" font-size="8.5" font-weight="700" fill="#475569">دليل ألوان الخطوط:</text>
    ${legendItemsMarkup}
  </g>

  <!-- Engineering Title Block -->
  <g>
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="#f8fafc" stroke="#0f172a" stroke-width="1.5" />
    <line x1="${tbX + 180}" y1="${tbY}" x2="${tbX + 180}" y2="${tbY + tbH}" stroke="#64748b" stroke-width="1" />
    <line x1="${tbX}" y1="${tbY + 29}" x2="${tbX + tbW}" y2="${tbY + 29}" stroke="#94a3b8" stroke-width="1" />
    <text x="${tbX + tbW - 12}" y="${tbY + 19}" text-anchor="end" font-family="IBM Plex Sans Arabic, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#0f172a">دائرة عبدالقاهر — ${escapeXml(projectName)}</text>
    <text x="${tbX + tbW - 12}" y="${tbY + 47}" text-anchor="end" font-family="IBM Plex Sans Arabic, Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="#334155">المصمم: ${escapeXml(authorName || 'غير محدد')}</text>
    <text x="${tbX + 12}" y="${tbY + 19}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#0f172a">DATE: ${dateStr}</text>
    <text x="${tbX + 12}" y="${tbY + 47}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" fill="#334155">ITEMS: ${components.length} · WIRES: ${wires.length}</text>
  </g>
</svg>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sanitizeFilename(name: string): string {
  const cleaned = (name.trim() || 'abdulqaher-circuit')
    .replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'abdulqaher-circuit';
}

export function buildDatedFilename(projectName: string, extension: string): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  const cleanExt = extension.replace(/^\.+/, '');
  return `${sanitizeFilename(projectName)}_${dateStr}.${cleanExt}`;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return uint8ArrayToBase64(bytes);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function dataUrlToBase64Payload(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(dataUrlToBase64Payload(reader.result));
      } else {
        reject(new Error('تعذر تحويل الملف إلى صيغة Base64'));
      }
    };
    reader.onerror = () => reject(new Error('فشل قراءة بيانات الملف للتحويل'));
    reader.readAsDataURL(blob);
  });
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation slightly so Electron / Chromium / WebKit finish starting the download stream
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

function formatReadableNativePath(uri: string, fallbackLabel: string): string {
  if (!uri) return fallbackLabel;
  try {
    const decoded = decodeURIComponent(uri);
    const stripped = decoded
      .replace(/^file:\/\/\/storage\/emulated\/\d+\//, 'التخزين الداخلي/')
      .replace(/^file:\/\//, '');
    return stripped || fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

async function saveViaCapacitorFilesystem(
  fileName: string,
  payload: { textContent?: string; base64Data?: string; blob?: Blob }
): Promise<{ savedUri: string; savedPathLabel: string }> {
  const cap = getCapacitor();
  const fs = cap?.Plugins?.Filesystem;
  if (!fs || typeof fs.writeFile !== 'function') {
    throw new Error(
      'وحدة حفظ الملفات (@capacitor/filesystem) غير مهيأة في هذه النسخة. يرجى إعادة بناء التطبيق مع إضافات Capacitor.'
    );
  }

  try {
    await fs.requestPermissions?.();
  } catch {
    // Some Android versions do not use runtime permissions for scoped storage
  }

  const isBinary = Boolean(payload.base64Data || (payload.blob && payload.textContent === undefined));
  const dataStr =
    payload.textContent !== undefined
      ? payload.textContent
      : payload.base64Data !== undefined
      ? dataUrlToBase64Payload(payload.base64Data)
      : payload.blob
      ? await blobToBase64(payload.blob)
      : '';

  if (!dataStr) {
    throw new Error('بيانات الملف المصدر فارغة.');
  }

  const candidateTargets: Array<{
    directory: 'EXTERNAL_STORAGE' | 'DOCUMENTS' | 'EXTERNAL' | 'DATA';
    path: string;
    label: string;
  }> = [
    {
      directory: 'EXTERNAL_STORAGE',
      path: `Download/AbdulqaherCircuit/${fileName}`,
      label: `Download/AbdulqaherCircuit/${fileName}`,
    },
    {
      directory: 'DOCUMENTS',
      path: `AbdulqaherCircuit/${fileName}`,
      label: `Documents/AbdulqaherCircuit/${fileName}`,
    },
    {
      directory: 'EXTERNAL',
      path: `exports/${fileName}`,
      label: `Android/data/com.abdulqaher.circuit/files/exports/${fileName}`,
    },
    {
      directory: 'DATA',
      path: `exports/${fileName}`,
      label: `مجلد التطبيق الداخلي/exports/${fileName}`,
    },
  ];

  const errors: string[] = [];
  for (const target of candidateTargets) {
    try {
      const writeResult = await fs.writeFile({
        path: target.path,
        data: dataStr,
        directory: target.directory,
        encoding: isBinary ? undefined : 'utf8',
        recursive: true,
      });

      let uri = writeResult?.uri || '';
      if (!uri && typeof fs.getUri === 'function') {
        try {
          const uriRes = await fs.getUri({ path: target.path, directory: target.directory });
          uri = uriRes?.uri || '';
        } catch {
          // Ignore getUri failure if write succeeded
        }
      }

      return {
        savedUri: uri,
        savedPathLabel: formatReadableNativePath(uri, target.label),
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${target.directory}: ${msg}`);
    }
  }

  throw new Error(`تعذر حفظ الملف على الجهاز (${errors[errors.length - 1] || 'Permission/IO error'})`);
}

export async function shareExportedFile(fileName: string, savedUri: string): Promise<void> {
  const cap = getCapacitor();
  const sharePlugin = cap?.Plugins?.Share;
  if (!sharePlugin || typeof sharePlugin.share !== 'function') {
    throw new Error('ميزة المشاركة (@capacitor/share) غير متوفرة في هذا الإصدار.');
  }
  if (!savedUri) {
    throw new Error('لا يوجد مسار ملف متاح للمشاركة.');
  }

  try {
    await sharePlugin.share({
      title: fileName,
      text: `دائرة عبدالقاهر — ${fileName}`,
      files: [savedUri],
      dialogTitle: 'فتح أو مشاركة الملف',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/cancel/i.test(msg)) {
      return;
    }
    // Fallback for platforms expecting `url` instead of `files`
    try {
      await sharePlugin.share({
        title: fileName,
        text: `دائرة عبدالقاهر — ${fileName}`,
        url: savedUri,
        dialogTitle: 'فتح أو مشاركة الملف',
      });
    } catch (fallbackErr) {
      const fallbackMsg = fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr);
      if (/cancel/i.test(fallbackMsg)) return;
      throw new Error(fallbackMsg || msg);
    }
  }
}

export async function saveExportedFile(
  fileName: string,
  blob: Blob,
  options?: { textContent?: string; base64Data?: string }
): Promise<ExportResult> {
  const isNative = isCapacitorNativePlatform();
  const cap = getCapacitor();
  const hasFilesystem =
    isNative &&
    (Boolean(cap?.Plugins?.Filesystem?.writeFile) ||
      (typeof window !== 'undefined' &&
        (window as unknown as { Capacitor?: { isPluginAvailable?: (n: string) => boolean } }).Capacitor?.isPluginAvailable?.('Filesystem')));

  if (isNative && hasFilesystem) {
    try {
      const nativeSaved = await saveViaCapacitorFilesystem(fileName, {
        textContent: options?.textContent,
        base64Data: options?.base64Data,
        blob,
      });
      return {
        fileName,
        isNative: true,
        savedUri: nativeSaved.savedUri,
        savedPathLabel: nativeSaved.savedPathLabel,
      };
    } catch (err) {
      console.warn('Native filesystem write failed, falling back to browser download/share:', err);
    }
  }

  triggerBrowserDownload(blob, fileName);
  return {
    fileName,
    isNative: false,
    savedPathLabel: `المتصفح / التنزيلات (${fileName})`,
  };
}

function loadImageFromSvg(svgStr: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const blobUrl = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(blobUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      // Fallback to base64 SVG data URI (more reliable on certain Android WebViews)
      const fallbackImg = new Image();
      fallbackImg.onload = () => resolve(fallbackImg);
      fallbackImg.onerror = () => reject(new Error('تعذر تحويل الرسم المتجهي SVG إلى صورة'));
      fallbackImg.src = `data:image/svg+xml;base64,${utf8ToBase64(svgStr)}`;
    };

    img.src = blobUrl;
  });
}

async function renderSvgToCanvas(
  svgStr: string,
  bounds: { width: number; height: number }
): Promise<HTMLCanvasElement> {
  const img = await loadImageFromSvg(svgStr);
  const isNative = isCapacitorNativePlatform();
  const maxDim = isNative ? 3800 : 7200;

  const candidateScales = [3, 2, 1.5, 1];
  for (const scale of candidateScales) {
    const w = Math.round(bounds.width * scale);
    const h = Math.round(bounds.height * scale);
    if ((w > maxDim || h > maxDim) && scale > 1) continue;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, bounds.width, bounds.height);
    return canvas;
  }

  throw new Error('تعذر تخصيص مساحة الرسم (Canvas) على الجهاز');
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`فشل ترميز الصورة بصيغة ${mimeType}`));
      },
      mimeType,
      quality
    );
  });
}

function renderBomPageCanvas(
  projectName: string,
  authorName: string,
  components: CircuitComponent[]
): HTMLCanvasElement {
  const width = 1240;
  const rowH = 44;
  const visibleRows = Math.min(components.length, 32);
  const height = Math.max(900, 220 + visibleRows * rowH + 80);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for BOM page');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`جدول القطع والمكونات (BOM) — ${projectName}`, width - 56, 74);

  ctx.fillStyle = '#475569';
  ctx.font = '16px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
  ctx.fillText(
    `دائرة عبدالقاهر · المصمم: ${authorName || 'غير محدد'} · التاريخ: ${new Date().toISOString().slice(0, 10)} · عدد القطع: ${components.length}`,
    width - 56,
    108
  );

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 128);
  ctx.lineTo(width - 56, 128);
  ctx.stroke();

  // Table header
  const tableTop = 152;
  const tableW = width - 112;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(56, tableTop, tableW, 42);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(56, tableTop, tableW, 42);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('#', width - 76, tableTop + 27);
  ctx.fillText('الرمز (Tag)', width - 150, tableTop + 27);
  ctx.fillText('القطعة', width - 320, tableTop + 27);
  ctx.fillText('الوصف', width - 660, tableTop + 27);
  ctx.fillText('المواصفات', width - 930, tableTop + 27);

  components.slice(0, visibleRows).forEach((c, idx) => {
    const y = tableTop + 42 + idx * rowH;
    const def = COMPONENT_CATALOG[c.type];
    if (idx % 2 === 1) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(56, y, tableW, rowH);
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(56, y, tableW, rowH);

    const specParts: string[] = [];
    if (c.props.ratedPowerKw) specParts.push(`${c.props.ratedPowerKw} kW`);
    if (c.props.ratedAmps) specParts.push(`${c.props.ratedAmps} A`);
    if (c.props.tripCurrent) specParts.push(`Trip ${c.props.tripCurrent} A`);
    if (c.props.delaySeconds) specParts.push(`${c.props.delaySeconds}s`);
    if (c.props.coilVoltage) specParts.push(c.props.coilVoltage);
    if (c.props.setPressureBar) specParts.push(`${c.props.setPressureBar} bar`);
    const specText = specParts.join(' · ') || 'قياسي';

    ctx.fillStyle = '#475569';
    ctx.font = '15px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(idx + 1), width - 76, y + 27);

    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 15px "IBM Plex Mono", monospace';
    ctx.fillText(c.tag || '-', width - 150, y + 27);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 15px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    ctx.fillText(def.nameAr.slice(0, 28), width - 320, y + 27);

    ctx.fillStyle = '#334155';
    ctx.font = '14px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    ctx.fillText((c.label || '—').slice(0, 24), width - 660, y + 27);

    ctx.fillStyle = '#334155';
    ctx.font = '13px "IBM Plex Mono", monospace';
    ctx.fillText(specText.slice(0, 24), width - 930, y + 27);
  });

  if (components.length > visibleRows) {
    ctx.fillStyle = '#64748b';
    ctx.font = '14px "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      `+ ${components.length - visibleRows} عناصر إضافية (يمكن تصدير ملف CSV لعرض الجدول كاملاً)`,
      width - 56,
      tableTop + 42 + visibleRows * rowH + 34
    );
  }

  return canvas;
}

interface PdfImagePage {
  jpegBytes: Uint8Array;
  imgWidth: number;
  imgHeight: number;
  pageWidthPt: number;
  pageHeightPt: number;
}

function buildMultiPagePdfBytes(pages: PdfImagePage[]): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let totalLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    totalLength += bytes.length;
  };
  const pushStr = (str: string) => {
    pushBytes(encoder.encode(str));
  };

  const totalObjs = 2 + pages.length * 3;
  const offsets = new Array<number>(totalObjs + 1).fill(0);

  // Header + binary marker
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Obj 1: Catalog
  offsets[1] = totalLength;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  const kidsRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ');
  offsets[2] = totalLength;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kidsRefs} ] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((p, idx) => {
    const pageObjId = 3 + idx * 3;
    const contentObjId = 4 + idx * 3;
    const imgObjId = 5 + idx * 3;

    const margin = 18;
    const availW = p.pageWidthPt - margin * 2;
    const availH = p.pageHeightPt - margin * 2;
    const ratio = Math.min(availW / p.imgWidth, availH / p.imgHeight);
    const drawW = p.imgWidth * ratio;
    const drawH = p.imgHeight * ratio;
    const offsetX = (p.pageWidthPt - drawW) / 2;
    const offsetY = (p.pageHeightPt - drawH) / 2;

    const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im${idx} Do\nQ\n`;

    // Page Object
    offsets[pageObjId] = totalLength;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.pageWidthPt.toFixed(2)} ${p.pageHeightPt.toFixed(2)}] /Resources << /XObject << /Im${idx} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Content Stream Object
    offsets[contentObjId] = totalLength;
    pushStr(
      `${contentObjId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
    );

    // Image XObject
    offsets[imgObjId] = totalLength;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgWidth} /Height ${p.imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefOffset = totalLength;
  pushStr(`xref\n0 ${totalObjs + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= totalObjs; i++) {
    const padOffset = String(offsets[i]).padStart(10, '0');
    pushStr(`${padOffset} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.length;
  }
  return output;
}

export async function downloadSvg(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
): Promise<ExportResult> {
  const svgStr = buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  const fileName = buildDatedFilename(projectName, 'svg');
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  return saveExportedFile(fileName, blob, { textContent: svgStr });
}

export async function downloadPng(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
): Promise<ExportResult> {
  const svgStr = buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  const bounds = computeSchematicBounds(components, wires);
  const canvas = await renderSvgToCanvas(svgStr, bounds);
  const pngBlob = await canvasToBlob(canvas, 'image/png');
  const fileName = buildDatedFilename(projectName, 'png');
  return saveExportedFile(fileName, pngBlob);
}

export async function downloadPdf(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
): Promise<ExportResult> {
  const svgStr = buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  const bounds = computeSchematicBounds(components, wires);
  const schematicCanvas = await renderSvgToCanvas(svgStr, bounds);
  const schematicJpegUrl = schematicCanvas.toDataURL('image/jpeg', 0.94);
  const schematicJpegBytes = base64ToUint8Array(schematicJpegUrl);

  const isLandscape = schematicCanvas.width >= schematicCanvas.height;
  const pages: PdfImagePage[] = [
    {
      jpegBytes: schematicJpegBytes,
      imgWidth: schematicCanvas.width,
      imgHeight: schematicCanvas.height,
      pageWidthPt: isLandscape ? 841.89 : 595.28,
      pageHeightPt: isLandscape ? 595.28 : 841.89,
    },
  ];

  if (components.length > 0) {
    const bomCanvas = renderBomPageCanvas(projectName, authorName, components);
    const bomJpegUrl = bomCanvas.toDataURL('image/jpeg', 0.92);
    pages.push({
      jpegBytes: base64ToUint8Array(bomJpegUrl),
      imgWidth: bomCanvas.width,
      imgHeight: bomCanvas.height,
      pageWidthPt: 595.28,
      pageHeightPt: 841.89,
    });
  }

  const pdfBytes = buildMultiPagePdfBytes(pages);
  const pdfBuffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const base64Data = uint8ArrayToBase64(pdfBytes);
  const fileName = buildDatedFilename(projectName, 'pdf');

  return saveExportedFile(fileName, pdfBlob, { base64Data });
}

export async function downloadProjectJson(project: CircuitProject): Promise<ExportResult> {
  const jsonStr = JSON.stringify(project, null, 2);
  const fileName = buildDatedFilename(project.name, 'abdulqaher.json');
  const blob = new Blob([jsonStr], {
    type: 'application/json;charset=utf-8',
  });
  return saveExportedFile(fileName, blob, { textContent: jsonStr });
}

export async function downloadPlcStCode(projectName: string, stCode: string): Promise<ExportResult> {
  const fileName = buildDatedFilename(projectName || 'plc-program', 'st');
  const blob = new Blob([stCode], { type: 'text/plain;charset=utf-8' });
  return saveExportedFile(fileName, blob, { textContent: stCode });
}

export async function downloadBomCsv(projectName: string, csvText: string): Promise<ExportResult> {
  const fileName = buildDatedFilename(`${projectName || 'project'}-bom`, 'csv');
  const withBom = csvText.startsWith('\uFEFF') ? csvText : '\uFEFF' + csvText;
  const blob = new Blob([withBom], { type: 'text/csv;charset=utf-8' });
  return saveExportedFile(fileName, blob, { textContent: withBom });
}
