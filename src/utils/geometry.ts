import { getTerminalWorldPos } from '../data/componentCatalog';
import { CircuitComponent, CircuitWire, WirePoint } from '../types/circuit';

export const GRID_SIZE = 20;

export function snapToGrid(val: number, enabled = true): number {
  if (!enabled) return Math.round(val);
  return Math.round(val / GRID_SIZE) * GRID_SIZE;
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
