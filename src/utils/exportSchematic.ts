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
    const hw = def.width / 2 + 55;
    const hh = def.height / 2 + 30;
    minX = Math.min(minX, c.x - hw);
    minY = Math.min(minY, c.y - hh);
    maxX = Math.max(maxX, c.x + hw);
    maxY = Math.max(maxY, c.y + hh);
  }

  for (const w of wires) {
    const pts = getWirePoints(w, compMap);
    for (const p of pts) {
      minX = Math.min(minX, p.x - 20);
      minY = Math.min(minY, p.y - 20);
      maxX = Math.max(maxX, p.x + 20);
      maxY = Math.max(maxY, p.y + 20);
    }
  }

  const pad = 50;
  const width = Math.max(820, maxX - minX + pad * 2);
  const height = Math.max(580, maxY - minY + pad * 2 + 76); // space for title block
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
      const color = EXPORT_WIRE_COLORS[w.wireType] ?? '#1e293b';
      const dash = w.wireType === 'PE' ? 'stroke-dasharray="5 4"' : '';
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" ${dash} stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join('\n');

  const componentsMarkup = components
    .map((c) => {
      const symbolHtml = renderToStaticMarkup(
        componentStyle === 'realistic'
          ? React.createElement(RealisticComponent2D, { component: c })
          : React.createElement(SchematicSymbol, { component: c, isExport: true })
      );
      return `<g transform="translate(${c.x}, ${c.y})">${symbolHtml}</g>`;
    })
    .join('\n');

  const tbW = 460;
  const tbH = 58;
  const tbX = bounds.minX + bounds.width - tbW - 18;
  const tbY = bounds.minY + bounds.height - tbH - 18;
  const dateStr = new Date().toISOString().slice(0, 10);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}">
  <defs>
    <pattern id="expGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" stroke-width="1" />
    </pattern>
  </defs>
  <rect x="${bounds.minX}" y="${bounds.minY}" width="${bounds.width}" height="${bounds.height}" fill="#ffffff" />
  <rect x="${bounds.minX + 12}" y="${bounds.minY + 12}" width="${bounds.width - 24}" height="${bounds.height - 24}" fill="url(#expGrid)" stroke="#cbd5e1" stroke-width="1.5" />

  ${wiresMarkup}
  ${componentsMarkup}

  <!-- Engineering Title Block -->
  <g>
    <rect x="${tbX}" y="${tbY}" width="${tbW}" height="${tbH}" fill="#f8fafc" stroke="#334155" stroke-width="1.4" />
    <line x1="${tbX + 180}" y1="${tbY}" x2="${tbX + 180}" y2="${tbY + tbH}" stroke="#94a3b8" stroke-width="1" />
    <line x1="${tbX}" y1="${tbY + 29}" x2="${tbX + tbW}" y2="${tbY + 29}" stroke="#cbd5e1" stroke-width="1" />
    <text x="${tbX + tbW - 12}" y="${tbY + 19}" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="13" font-weight="700" fill="#0f172a">دائرة عبدالقاهر — ${escapeXml(projectName)}</text>
    <text x="${tbX + tbW - 12}" y="${tbY + 47}" text-anchor="end" font-family="IBM Plex Sans Arabic, Arial, sans-serif" font-size="11" fill="#475569">المصمم: ${escapeXml(authorName || 'غير محدد')}</text>
    <text x="${tbX + 12}" y="${tbY + 19}" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#334155">DATE: ${dateStr}</text>
    <text x="${tbX + 12}" y="${tbY + 47}" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#475569">ITEMS: ${components.length} · WIRES: ${wires.length}</text>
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
  const scale = 2;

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
