import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { RealisticComponent2D } from '../components/RealisticComponent2D';
import { SchematicSymbol } from '../components/SchematicSymbol';
import { CircuitComponent, CircuitProject, CircuitWire, WireType } from '../types/circuit';
import { getWirePoints, pointsToSvgPath } from './geometry';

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
    const rightPad = Math.max(baseW / 2, def.width / 2) + 135; // ensure Arabic tag & label fit cleanly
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
  const height = Math.max(620, maxY - minY + pad * 2 + 86); // space for title block & wire key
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

export function downloadSvg(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
) {
  const svgStr = buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(projectName)}.svg`);
}

export async function downloadPng(
  projectName: string,
  authorName: string,
  components: CircuitComponent[],
  wires: CircuitWire[],
  componentStyle: 'realistic' | 'iec' = 'iec'
): Promise<void> {
  const svgStr = buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  const bounds = computeSchematicBounds(components, wires);
  const scale = bounds.width * 3 <= 7600 && bounds.height * 3 <= 7600 ? 3 : 2;

  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = bounds.width * scale;
      canvas.height = bounds.height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          triggerDownload(pngBlob, `${sanitizeFilename(projectName)}.png`);
          resolve();
        } else {
          reject(new Error('Failed to encode PNG'));
        }
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to render SVG image'));
    };
    img.src = url;
  });
}

export function downloadProjectJson(project: CircuitProject) {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `${sanitizeFilename(project.name)}.abdulqaher.json`);
}

function sanitizeFilename(name: string): string {
  return (name.trim() || 'abdulqaher-circuit').replace(/[\\/:*?"<>|]+/g, '-');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
