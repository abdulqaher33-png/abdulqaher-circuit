import { COMPONENT_CATALOG, getTerminalWorldPos } from '../data/componentCatalog';
import { CircuitComponent, CircuitWire, ComponentType, WirePoint } from '../types/circuit';

export const GRID_SIZE = 20;

export function snapToGrid(val: number, enabled = true): number {
  if (!enabled) return Math.round(val);
  return Math.round(val / GRID_SIZE) * GRID_SIZE;
}

export function getComponentBoundingBox(
  type: ComponentType,
  rotation: 0 | 90 | 180 | 270 = 0
): { width: number; height: number; halfWidth: number; halfHeight: number } {
  const def = COMPONENT_CATALOG[type];
  const w = def?.width ?? 100;
  const h = def?.height ?? 80;
  const isRotated = rotation === 90 || rotation === 270;
  const width = isRotated ? h : w;
  const height = isRotated ? w : h;
  return {
    width,
    height,
    halfWidth: width / 2,
    halfHeight: height / 2,
  };
}

export function checkComponentOverlap(
  posA: { x: number; y: number },
  typeA: ComponentType,
  rotA: 0 | 90 | 180 | 270 = 0,
  posB: { x: number; y: number },
  typeB: ComponentType,
  rotB: 0 | 90 | 180 | 270 = 0,
  margin = 35
): boolean {
  const boxA = getComponentBoundingBox(typeA, rotA);
  const boxB = getComponentBoundingBox(typeB, rotB);
  const minDistX = boxA.halfWidth + boxB.halfWidth + margin;
  const minDistY = boxA.halfHeight + boxB.halfHeight + margin;
  return (
    Math.abs(posA.x - posB.x) < minDistX &&
    Math.abs(posA.y - posB.y) < minDistY
  );
}

export function findNonOverlappingPosition(
  type: ComponentType,
  preferredX: number,
  preferredY: number,
  existingComponents: CircuitComponent[],
  options?: {
    rotation?: 0 | 90 | 180 | 270;
    margin?: number;
    snapEnabled?: boolean;
    excludeId?: string;
  }
): { x: number; y: number } {
  const rotation = options?.rotation ?? 0;
  const margin = options?.margin ?? 35;
  const snap = options?.snapEnabled ?? true;
  const excludeId = options?.excludeId;

  const relevant = excludeId
    ? existingComponents.filter((c) => c.id !== excludeId)
    : existingComponents;

  const startX = snapToGrid(preferredX, snap);
  const startY = snapToGrid(preferredY, snap);

  if (relevant.length === 0) {
    return { x: startX, y: startY };
  }

  const isFree = (x: number, y: number): boolean => {
    return !relevant.some((other) =>
      checkComponentOverlap(
        { x, y },
        type,
        rotation,
        { x: other.x, y: other.y },
        other.type,
        other.rotation,
        margin
      )
    );
  };

  // 1. Try starting location
  if (isFree(startX, startY)) {
    return { x: startX, y: startY };
  }

  const box = getComponentBoundingBox(type, rotation);
  const stepX = snapToGrid(Math.max(80, box.width + margin), snap);
  const stepY = snapToGrid(Math.max(80, box.height + margin), snap);

  // 2. Systematic search in standard CAD schematic flow:
  // First: horizontally in same row (positive and negative)
  // Second: vertically in next rows below and above
  // Third: spiral rings around preferred center
  const maxRings = 10;
  for (let ring = 1; ring <= maxRings; ring++) {
    const candidates: [number, number][] = [
      // Standard rightward / leftward row continuation
      [ring * stepX, 0],
      [-ring * stepX, 0],
      // Standard downward / upward column continuation
      [0, ring * stepY],
      [0, -ring * stepY],
      // Quadrants
      [ring * stepX, ring * stepY],
      [-ring * stepX, ring * stepY],
      [ring * stepX, -ring * stepY],
      [-ring * stepX, -ring * stepY],
    ];

    // Intermediate points for larger rings
    for (let i = 1; i < ring; i++) {
      candidates.push([i * stepX, ring * stepY]);
      candidates.push([-i * stepX, ring * stepY]);
      candidates.push([ring * stepX, i * stepY]);
      candidates.push([-ring * stepX, i * stepY]);
      candidates.push([i * stepX, -ring * stepY]);
      candidates.push([-i * stepX, -ring * stepY]);
      candidates.push([ring * stepX, -i * stepY]);
      candidates.push([-ring * stepX, -i * stepY]);
    }

    for (const [dx, dy] of candidates) {
      const cx = snapToGrid(startX + dx, snap);
      const cy = snapToGrid(startY + dy, snap);
      if (isFree(cx, cy)) {
        return { x: cx, y: cy };
      }
    }
  }

  // Fallback offset
  return {
    x: snapToGrid(startX + stepX, snap),
    y: snapToGrid(startY + stepY, snap),
  };
}

export function buildOrthogonalPoints(
  start: WirePoint,
  end: WirePoint,
  waypoints?: WirePoint[]
): WirePoint[] {
  const pts: WirePoint[] = [start];

  if (waypoints && waypoints.length > 0) {
    const raw = [start, ...waypoints, end];
    for (let i = 1; i < raw.length; i++) {
      const prev = pts[pts.length - 1];
      const curr = raw[i];
      if (prev.x !== curr.x && prev.y !== curr.y) {
        pts.push({ x: curr.x, y: prev.y });
      }
      if (curr.x !== prev.x || curr.y !== prev.y) {
        pts.push(curr);
      }
    }
    return pts;
  }

  if (start.x === end.x || start.y === end.y) {
    pts.push(end);
    return pts;
  }

  const midY = snapToGrid((start.y + end.y) / 2);
  if (midY === start.y || midY === end.y) {
    pts.push({ x: end.x, y: start.y });
    pts.push(end);
  } else {
    pts.push({ x: start.x, y: midY });
    pts.push({ x: end.x, y: midY });
    pts.push(end);
  }
  return pts;
}

export function getWirePoints(
  wire: CircuitWire,
  componentsMap: Map<string, CircuitComponent>
): WirePoint[] {
  const c1 = componentsMap.get(wire.fromComponentId);
  const c2 = componentsMap.get(wire.toComponentId);
  if (!c1 || !c2) return [];
  const p1 = getTerminalWorldPos(c1, wire.fromTerminalId);
  const p2 = getTerminalWorldPos(c2, wire.toTerminalId);
  if (!p1 || !p2) return [];
  return buildOrthogonalPoints(p1, p2, wire.waypoints);
}

export function pointsToSvgPath(pts: WirePoint[]): string {
  if (pts.length === 0) return '';
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

export function simplifyOrthogonalPoints(rawPts: WirePoint[]): WirePoint[] {
  if (rawPts.length <= 2) return rawPts.map((p) => ({ ...p }));
  let pts = rawPts.map((p) => ({ ...p }));

  let changed = true;
  while (changed && pts.length > 2) {
    changed = false;

    // 1. Remove consecutive duplicate points
    const deduped: WirePoint[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const prev = deduped[deduped.length - 1];
      const curr = pts[i];
      if (Math.abs(prev.x - curr.x) > 0.01 || Math.abs(prev.y - curr.y) > 0.01) {
        deduped.push(curr);
      } else {
        changed = true;
      }
    }
    pts = deduped;
    if (pts.length <= 2) break;

    // 2. Remove intermediate collinear points (keep endpoints 0 and length-1)
    const collapsed: WirePoint[] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = collapsed[collapsed.length - 1];
      const b = pts[i];
      const c = pts[i + 1];
      const sameX = Math.abs(a.x - b.x) < 0.01 && Math.abs(b.x - c.x) < 0.01;
      const sameY = Math.abs(a.y - b.y) < 0.01 && Math.abs(b.y - c.y) < 0.01;
      if (sameX || sameY) {
        changed = true;
      } else {
        collapsed.push(b);
      }
    }
    collapsed.push(pts[pts.length - 1]);
    pts = collapsed;
  }

  return pts;
}

export function waypointsFromPoints(pts: WirePoint[]): WirePoint[] | undefined {
  if (pts.length <= 2) return undefined;
  return pts.slice(1, -1).map((p) => ({ x: p.x, y: p.y }));
}

export function shiftWireSegment(
  origPts: WirePoint[],
  segIdx: number,
  targetWorld: WirePoint,
  snapEnabled = true
): WirePoint[] {
  if (origPts.length < 2 || segIdx < 0 || segIdx >= origPts.length - 1) {
    return origPts.map((p) => ({ ...p }));
  }

  const a = origPts[segIdx];
  const b = origPts[segIdx + 1];
  const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
  const result: WirePoint[] = origPts.slice(0, segIdx + 1).map((p) => ({ ...p }));

  if (isHoriz) {
    const targetY = snapToGrid(targetWorld.y, snapEnabled);
    if (segIdx === 0) {
      result.push({ x: a.x, y: targetY });
    } else {
      result[segIdx] = { x: a.x, y: targetY };
    }

    if (segIdx + 1 === origPts.length - 1) {
      result.push({ x: b.x, y: targetY });
      result.push({ ...b });
    } else {
      result.push({ x: b.x, y: targetY });
      for (let i = segIdx + 2; i < origPts.length; i++) {
        result.push({ ...origPts[i] });
      }
    }
  } else {
    const targetX = snapToGrid(targetWorld.x, snapEnabled);
    if (segIdx === 0) {
      result.push({ x: targetX, y: a.y });
    } else {
      result[segIdx] = { x: targetX, y: a.y };
    }

    if (segIdx + 1 === origPts.length - 1) {
      result.push({ x: targetX, y: b.y });
      result.push({ ...b });
    } else {
      result.push({ x: targetX, y: b.y });
      for (let i = segIdx + 2; i < origPts.length; i++) {
        result.push({ ...origPts[i] });
      }
    }
  }

  return simplifyOrthogonalPoints(result);
}

export function moveWireVertex(
  origPts: WirePoint[],
  vertexIdx: number,
  targetWorld: WirePoint,
  snapEnabled = true
): WirePoint[] {
  if (origPts.length < 3 || vertexIdx <= 0 || vertexIdx >= origPts.length - 1) {
    return origPts.map((p) => ({ ...p }));
  }

  const tx = snapToGrid(targetWorld.x, snapEnabled);
  const ty = snapToGrid(targetWorld.y, snapEnabled);
  const prev = origPts[vertexIdx - 1];
  const curr = origPts[vertexIdx];
  const next = origPts[vertexIdx + 1];

  const prevIsVert = Math.abs(prev.x - curr.x) <= Math.abs(prev.y - curr.y);
  const nextIsHoriz = Math.abs(curr.y - next.y) <= Math.abs(curr.x - next.x);

  const result: WirePoint[] = origPts.slice(0, vertexIdx).map((p) => ({ ...p }));

  if (vertexIdx - 1 === 0) {
    result.push(prevIsVert ? { x: tx, y: prev.y } : { x: prev.x, y: ty });
  } else {
    result[vertexIdx - 1] = prevIsVert ? { x: tx, y: prev.y } : { x: prev.x, y: ty };
  }

  result.push({ x: tx, y: ty });

  if (vertexIdx + 1 === origPts.length - 1) {
    result.push(nextIsHoriz ? { x: next.x, y: ty } : { x: tx, y: next.y });
    result.push({ ...next });
  } else {
    result.push(nextIsHoriz ? { x: next.x, y: ty } : { x: tx, y: next.y });
    for (let i = vertexIdx + 2; i < origPts.length; i++) {
      result.push({ ...origPts[i] });
    }
  }

  return simplifyOrthogonalPoints(result);
}

