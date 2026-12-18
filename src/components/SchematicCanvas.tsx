import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Edit3, X, Check, RotateCcw, Trash2 } from 'lucide-react';
import { COMPONENT_CATALOG, getTerminalWorldPos, rotateOffset } from '../data/componentCatalog';
import {
  CircuitComponent,
  CircuitWire,
  ComponentType,
  Potential,
  SimulationState,
  WirePoint,
  WireType,
} from '../types/circuit';
import {
  buildOrthogonalPoints,
  getWirePoints,
  moveWireVertex,
  pointsToSvgPath,
  shiftWireSegment,
  snapToGrid,
  waypointsFromPoints,
} from '../utils/geometry';
import { RealisticComponent2D } from './RealisticComponent2D';
import { SchematicSymbol } from './SchematicSymbol';
import { areaToDiameterMm, inferDefaultWireSpec } from '../engine/wirePhysics';

export type EditorTool = 'select' | 'wire' | 'pan';
export type ComponentVisualStyle = 'realistic' | 'iec';

export interface TracingBackground {
  dataUrl: string;
  width: number;
  height: number;
  opacity: number;
  scale: number;
  offsetX: number;
  offsetY: number;
}

interface WiringDraft {
  fromComponentId: string;
  fromTerminalId: string;
  waypoints: WirePoint[];
  startedByDrag?: boolean;
  dragMoved?: boolean;
}

interface SchematicCanvasProps {
  components: CircuitComponent[];
  wires: CircuitWire[];
  simState: SimulationState;
  tracingBg?: TracingBackground | null;
  tool: EditorTool;
  componentStyle: ComponentVisualStyle;
  activeWireType: WireType;
  activeWireColor?: string;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  snapEnabled: boolean;
  zoom: number;
  pan: WirePoint;
  onZoomChange: (z: number) => void;
  onPanChange: (p: WirePoint) => void;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onMoveComponent: (id: string, x: number, y: number) => void;
  onCommitComponentMove: () => void;
  onRotateComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onDeleteSelected: () => void;
  onDropNewComponent: (type: ComponentType, x: number, y: number) => void;
  onAddWire: (
    fromCompId: string,
    fromTermId: string,
    toCompId: string,
    toTermId: string,
    waypoints: WirePoint[]
  ) => void;
  onUpdateWireWaypoints?: (wireId: string, waypoints: WirePoint[] | undefined) => void;
  onCommitWireEdit?: () => void;
  onInteractivePress: (compId: string, pressed: boolean) => void;
  onInteractiveToggle: (compId: string) => void;
  onSetSelectorPosition?: (compId: string, pos: 0 | 1 | 2) => void;
  onUpdateComponent?: (id: string, patch: Partial<CircuitComponent>) => void;
  onOpenPlcIde?: (compId: string) => void;
}

const WIRE_COLORS: Record<WireType, string> = {
  L1: '#9a3412',
  L2: '#0284c7',
  L3: '#7c3aed',
  N: '#2563eb',
  PE: '#16a34a',
  control: '#dc2626',
  pneumatic: '#06b6d4',
  hydraulic: '#ea580c',
};

const POTENTIAL_COLORS: Record<Potential, string> = {
  L1: '#d97706',
  L2: '#0284c7',
  L3: '#7c3aed',
  N: '#2563eb',
  PE: '#16a34a',
  P48: '#ea580c',
  N48: '#1e293b',
  P24: '#dc2626',
  N24: '#2563eb',
  P12: '#ea580c',
  N12: '#0284c7',
  AIR_P: '#06b6d4',
  AIR_E: '#67e8f9',
  HYD_P: '#f97316',
  HYD_T: '#b45309',
  WATER_P: '#0284c7',
};

const INTERACTIVE_TYPES = new Set<ComponentType>([
  'pushbutton_no',
  'pushbutton_nc',
  'estop_nc',
  'mcb_3p',
  'mcb_1p',
  'fuse',
  'selector_switch',
  'limit_switch_no',
  'limit_switch_nc',
  'proximity_sensor',
  'float_switch',
  'thermostat',
  'overload_power',
  'hp_lp_switch',
  'defrost_timer',
  'bimetal_thermostat',
  'pressure_switch',
  'valve_manual',
  'valve_3_2_sol',
  'valve_5_2_sol',
  'valve_5_2_dbl',
  'valve_4_3_hyd',
  'fire_hose',
  'vfd_inverter',
  'servo_drive',
  'stepper_driver',
]);

export const SchematicCanvas: React.FC<SchematicCanvasProps> = ({
  components,
  wires,
  simState,
  tracingBg,
  tool,
  componentStyle,
  activeWireType,
  activeWireColor,
  selectedComponentId,
  selectedWireId,
  snapEnabled,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onSelectComponent,
  onSelectWire,
  onMoveComponent,
  onCommitComponentMove,
  onRotateComponent,
  onDuplicateComponent,
  onDeleteSelected,
  onDropNewComponent,
  onAddWire,
  onUpdateWireWaypoints,
  onCommitWireEdit,
  onInteractivePress,
  onInteractiveToggle,
  onSetSelectorPosition,
  onUpdateComponent,
  onOpenPlcIde,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wiring, setWiring] = useState<WiringDraft | null>(null);
  const [cursorWorld, setCursorWorld] = useState<WirePoint>({ x: 0, y: 0 });
  const [hoveredTerminal, setHoveredTerminal] = useState<{ compId: string; termId: string } | null>(
    null
  );
  const [hoveredComponentId, setHoveredComponentId] = useState<string | null>(null);
  const [hoveredWireSeg, setHoveredWireSeg] = useState<{ wireId: string; segIdx: number } | null>(null);
  const [draggingCompId, setDraggingCompId] = useState<string | null>(null);
  const [draggingWireId, setDraggingWireId] = useState<string | null>(null);
  const [spacePanHeld, setSpacePanHeld] = useState(false);
  const [editingComp, setEditingComp] = useState<{ id: string; tag: string; label: string } | null>(null);

  // Synchronized refs for smooth 60fps pinch-to-zoom & two-finger pan
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;
  const onZoomChangeRef = useRef(onZoomChange);
  const onPanChangeRef = useRef(onPanChange);
  onPanChangeRef.current = onPanChange;

  // Two-finger pinch-to-zoom & pan gesture handler for touch screens
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let initialDist = 0;
    let initialZoom = 1;
    let initialPan = { x: 0, y: 0 };
    let initialMid = { x: 0, y: 0 };
    let isPinching = false;

    const onTouchStart = (e: TouchEvent) => {
      // Clear any sticky hover indicators on touch interaction
      setHoveredComponentId(null);
      setHoveredWireSeg(null);
      setHoveredTerminal(null);

      if (e.touches.length >= 2) {
        e.preventDefault();
        // Cancel any in-progress single-finger drag so pinch zoom stays smooth
        dragRef.current.mode = 'none';
        dragRef.current.compId = undefined;
        setDraggingCompId(null);
        setDraggingWireId(null);
        isPinching = true;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        initialDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        initialZoom = zoomRef.current;
        initialPan = { ...panRef.current };
        initialMid = {
          x: (t1.clientX + t2.clientX) / 2,
          y: (t1.clientY + t2.clientY) / 2,
        };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isPinching || e.touches.length !== 2 || initialDist <= 0) return;
      e.preventDefault();
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const curDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const scale = curDist / initialDist;
      const nextZoom = Math.min(2.5, Math.max(0.15, Number((initialZoom * scale).toFixed(2))));

      const rect = el.getBoundingClientRect();
      const worldX = (initialMid.x - rect.left - initialPan.x) / initialZoom;
      const worldY = (initialMid.y - rect.top - initialPan.y) / initialZoom;

      const curMidX = (t1.clientX + t2.clientX) / 2;
      const curMidY = (t1.clientY + t2.clientY) / 2;

      const nextPanX = curMidX - rect.left - worldX * nextZoom;
      const nextPanY = curMidY - rect.top - worldY * nextZoom;

      onZoomChangeRef.current(nextZoom);
      onPanChangeRef.current({ x: nextPanX, y: nextPanY });
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        isPinching = false;
        initialDist = 0;
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'component' | 'wire_drag' | 'wire_segment' | 'wire_vertex';
    compId?: string;
    wireId?: string;
    segIdx?: number;
    vertexIdx?: number;
    origPts?: WirePoint[];
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    mode: 'none',
    startClientX: 0,
    startClientY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const componentsMap = useMemo(() => {
    const m = new Map<string, CircuitComponent>();
    for (const c of components) m.set(c.id, c);
    return m;
  }, [components]);

  const handleSaveEdit = () => {
    if (!editingComp || !onUpdateComponent) return;
    const cleanTag = editingComp.tag.trim() || 'DEV';
    const cleanLabel = editingComp.label.trim();
    onUpdateComponent(editingComp.id, {
      tag: cleanTag,
      label: cleanLabel,
    });
    setEditingComp(null);
  };

  const suggestedTags = useMemo(() => {
    if (!editingComp) return [];
    const comp = componentsMap.get(editingComp.id);
    if (!comp) return [];
    const def = COMPONENT_CATALOG[comp.type];
    const prefix = def.defaultTagPrefix || 'DEV';
    return [`${prefix}1`, `${prefix}2`, `${prefix}3`, `${prefix}4`, `${prefix}5`];
  }, [editingComp, componentsMap]);

  // All terminal world positions for fast magnetic snap lookup while wiring
  const allTerminals = useMemo(() => {
    const list: Array<{ compId: string; termId: string; label: string; x: number; y: number }> = [];
    for (const c of components) {
      const def = COMPONENT_CATALOG[c.type];
      for (const t of def.terminals) {
        const r = rotateOffset(t.dx, t.dy, c.rotation);
        list.push({
          compId: c.id,
          termId: t.id,
          label: t.label,
          x: c.x + r.dx,
          y: c.y + r.dy,
        });
      }
    }
    return list;
  }, [components]);

  // Magnetic snap target during active wiring
  const snappedTargetTerminal = useMemo(() => {
    if (!wiring || simState.running) return null;
    let best: (typeof allTerminals)[number] | null = null;
    let bestDist = 22; // generous magnetic snap radius in world px
    for (const term of allTerminals) {
      if (term.compId === wiring.fromComponentId && term.termId === wiring.fromTerminalId) {
        continue;
      }
      const d = Math.hypot(term.x - cursorWorld.x, term.y - cursorWorld.y);
      if (d <= bestDist) {
        bestDist = d;
        best = term;
      }
    }
    return best;
  }, [wiring, allTerminals, cursorWorld, simState.running]);

  // Clear transient design states (wiring, dragging, inline editing) when simulation starts
  useEffect(() => {
    if (simState.running) {
      setWiring(null);
      setDraggingCompId(null);
      setDraggingWireId(null);
      setEditingComp(null);
      setSpacePanHeld(false);
      if (dragRef.current.mode !== 'pan') {
        dragRef.current.mode = 'none';
      }
    }
  }, [simState.running]);

  // Escape key cancels active wiring, Space key enables temporary pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        setWiring(null);
      } else if (e.key === 'Backspace' && wiring && wiring.waypoints.length > 0) {
        e.preventDefault();
        setWiring((prev) =>
          prev ? { ...prev, waypoints: prev.waypoints.slice(0, -1) } : null
        );
      } else if (e.code === 'Space' && !e.repeat && !simState.running) {
        setSpacePanHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePanHeld(false);
    };
    const onWindowBlur = () => setSpacePanHeld(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [simState.running, wiring]);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): WirePoint => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(2.2, Math.max(0.15, Number((zoom * factor).toFixed(2))));
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const worldX = (mouseX - pan.x) / zoom;
    const worldY = (mouseY - pan.y) / zoom;
    onZoomChange(nextZoom);
    onPanChange({
      x: mouseX - worldX * nextZoom,
      y: mouseY - worldY * nextZoom,
    });
  };

  const tryCaptureSvg = (pointerId: number) => {
    try {
      svgRef.current?.setPointerCapture(pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };

  const tryReleaseSvg = (pointerId: number) => {
    try {
      if (svgRef.current?.hasPointerCapture(pointerId)) {
        svgRef.current.releasePointerCapture(pointerId);
      }
    } catch {
      // ignore
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    if (e.pointerType !== 'mouse') {
      setHoveredComponentId(null);
      setHoveredWireSeg(null);
      setHoveredTerminal(null);
    }
    if (e.button === 2) {
      setWiring(null);
      return;
    }

    const w = clientToWorld(e.clientX, e.clientY);
    const snapped = { x: snapToGrid(w.x, snapEnabled), y: snapToGrid(w.y, snapEnabled) };

    if (wiring && !simState.running && e.button === 0 && !spacePanHeld) {
      // If clicking inside magnetic radius of another terminal, finish wire cleanly!
      if (snappedTargetTerminal) {
        onAddWire(
          wiring.fromComponentId,
          wiring.fromTerminalId,
          snappedTargetTerminal.compId,
          snappedTargetTerminal.termId,
          wiring.waypoints
        );
        setWiring(null);
        return;
      }
      // Otherwise add an elbow waypoint
      setWiring((prev) =>
        prev ? { ...prev, waypoints: [...prev.waypoints, snapped] } : null
      );
      return;
    }

    if (e.button === 1 || tool === 'pan' || spacePanHeld || e.button === 0) {
      if (e.button === 0 && !spacePanHeld && tool !== 'pan') {
        onSelectComponent(null);
        onSelectWire(null);
      }
      tryCaptureSvg(e.pointerId);
      dragRef.current = {
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pan.x,
        origY: pan.y,
        moved: false,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    const w = clientToWorld(e.clientX, e.clientY);
    const snapped = { x: snapToGrid(w.x, snapEnabled), y: snapToGrid(w.y, snapEnabled) };
    setCursorWorld(wiring ? w : snapped);

    const d = dragRef.current;
    if (d.mode === 'pan') {
      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      if (Math.hypot(dx, dy) > 4) d.moved = true;
      onPanChange({ x: d.origX + dx, y: d.origY + dy });
    } else if (d.mode === 'component' && d.compId && !simState.running) {
      const dx = (e.clientX - d.startClientX) / zoom;
      const dy = (e.clientY - d.startClientY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
      const nx = snapToGrid(d.origX + dx, snapEnabled);
      const ny = snapToGrid(d.origY + dy, snapEnabled);
      onMoveComponent(d.compId, nx, ny);
    } else if (d.mode === 'wire_drag' && wiring) {
      const dist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY);
      if (dist > 8 && !wiring.dragMoved) {
        setWiring((prev) => (prev ? { ...prev, dragMoved: true } : null));
      }
    } else if (
      d.mode === 'wire_segment' &&
      d.wireId &&
      d.segIdx !== undefined &&
      d.origPts &&
      !simState.running &&
      onUpdateWireWaypoints
    ) {
      const dist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY);
      if (dist > 3) d.moved = true;
      if (d.moved) {
        const useSnap = snapEnabled && !e.shiftKey;
        const nextPts = shiftWireSegment(d.origPts, d.segIdx, w, useSnap);
        onUpdateWireWaypoints(d.wireId, waypointsFromPoints(nextPts));
      }
    } else if (
      d.mode === 'wire_vertex' &&
      d.wireId &&
      d.vertexIdx !== undefined &&
      d.origPts &&
      !simState.running &&
      onUpdateWireWaypoints
    ) {
      const dist = Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY);
      if (dist > 3) d.moved = true;
      if (d.moved) {
        const useSnap = snapEnabled && !e.shiftKey;
        const nextPts = moveWireVertex(d.origPts, d.vertexIdx, w, useSnap);
        onUpdateWireWaypoints(d.wireId, waypointsFromPoints(nextPts));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    tryReleaseSvg(e.pointerId);
    if (dragRef.current.mode === 'pan') {
      if (!dragRef.current.moved && dragRef.current.compId) {
        const cid = dragRef.current.compId;
        onSelectComponent(cid);
        const comp = componentsMap.get(cid);
        if (simState.running && comp) {
          if (comp.type === 'pushbutton_no' || comp.type === 'pushbutton_nc') {
            onInteractivePress(cid, true);
            setTimeout(() => onInteractivePress(cid, false), 140);
          } else if (INTERACTIVE_TYPES.has(comp.type)) {
            onInteractiveToggle(cid);
          }
        }
      }
    } else if (dragRef.current.mode === 'component') {
      if (dragRef.current.moved) {
        onCommitComponentMove();
      }
      setDraggingCompId(null);
    } else if (dragRef.current.mode === 'wire_segment' || dragRef.current.mode === 'wire_vertex') {
      if (dragRef.current.moved) {
        onCommitWireEdit?.();
      }
      setDraggingWireId(null);
    } else if (dragRef.current.mode === 'wire_drag' && wiring) {
      if (wiring.dragMoved && snappedTargetTerminal) {
        onAddWire(
          wiring.fromComponentId,
          wiring.fromTerminalId,
          snappedTargetTerminal.compId,
          snappedTargetTerminal.termId,
          wiring.waypoints
        );
        setWiring(null);
      }
    }
    dragRef.current.mode = 'none';
    dragRef.current.compId = undefined;
    if (e.pointerType !== 'mouse') {
      setHoveredComponentId(null);
      setHoveredWireSeg(null);
      setHoveredTerminal(null);
    }
  };

  const handleTerminalPointerDown = (
    e: React.PointerEvent,
    compId: string,
    termId: string
  ) => {
    if (!e.isPrimary) return;
    e.stopPropagation();
    if (simState.running || e.button !== 0 || spacePanHeld) return;

    if (!wiring) {
      // Begin either drag-to-wire OR click-to-wire
      tryCaptureSvg(e.pointerId);
      dragRef.current = {
        mode: 'wire_drag',
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: 0,
        origY: 0,
        moved: false,
      };
      setWiring({
        fromComponentId: compId,
        fromTerminalId: termId,
        waypoints: [],
        startedByDrag: true,
        dragMoved: false,
      });
    } else {
      if (wiring.fromComponentId === compId && wiring.fromTerminalId === termId) {
        setWiring(null);
        return;
      }
      onAddWire(
        wiring.fromComponentId,
        wiring.fromTerminalId,
        compId,
        termId,
        wiring.waypoints
      );
      setWiring(null);
    }
  };

  const handleComponentPointerDown = (e: React.PointerEvent, comp: CircuitComponent) => {
    if (!e.isPrimary || e.button !== 0) return;

    if (simState.running) {
      e.stopPropagation();
      onSelectComponent(comp.id);
      if (tool === 'pan') {
        tryCaptureSvg(e.pointerId);
        dragRef.current = {
          mode: 'pan',
          compId: comp.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          origX: pan.x,
          origY: pan.y,
          moved: false,
        };
        return;
      }
      if (comp.type === 'pushbutton_no' || comp.type === 'pushbutton_nc') {
        onInteractivePress(comp.id, true);
      } else if (INTERACTIVE_TYPES.has(comp.type)) {
        onInteractiveToggle(comp.id);
      }
      return;
    }

    if (spacePanHeld || tool === 'pan') return;
    e.stopPropagation();

    // If user is in the middle of wiring and clicks a snapped terminal halo overlapping component box
    if (wiring && snappedTargetTerminal) {
      onAddWire(
        wiring.fromComponentId,
        wiring.fromTerminalId,
        snappedTargetTerminal.compId,
        snappedTargetTerminal.termId,
        wiring.waypoints
      );
      setWiring(null);
      return;
    }

    if (tool === 'wire') return;

    onSelectComponent(comp.id);
    setDraggingCompId(comp.id);
    tryCaptureSvg(e.pointerId);
    dragRef.current = {
      mode: 'component',
      compId: comp.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: comp.x,
      origY: comp.y,
      moved: false,
    };
  };

  const handleComponentPointerUp = (e: React.PointerEvent, comp: CircuitComponent) => {
    if (simState.running && (comp.type === 'pushbutton_no' || comp.type === 'pushbutton_nc')) {
      e.stopPropagation();
      onInteractivePress(comp.id, false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (simState.running) return;
    const type = e.dataTransfer.getData('application/abdulqaher-component') as ComponentType;
    if (!type || !COMPONENT_CATALOG[type]) return;
    const w = clientToWorld(e.clientX, e.clientY);
    onDropNewComponent(type, snapToGrid(w.x, snapEnabled), snapToGrid(w.y, snapEnabled));
  };

  // Draft wire preview path (snaps magnetically to nearby target terminal)
  const wiringPreviewPath = useMemo(() => {
    if (!wiring) return '';
    const startComp = componentsMap.get(wiring.fromComponentId);
    if (!startComp) return '';
    const startPos = getTerminalWorldPos(startComp, wiring.fromTerminalId);
    if (!startPos) return '';
    const endPos = snappedTargetTerminal
      ? { x: snappedTargetTerminal.x, y: snappedTargetTerminal.y }
      : { x: snapToGrid(cursorWorld.x, snapEnabled), y: snapToGrid(cursorWorld.y, snapEnabled) };
    const pts = buildOrthogonalPoints(startPos, endPos, wiring.waypoints);
    return pointsToSvgPath(pts);
  }, [wiring, componentsMap, snappedTargetTerminal, cursorWorld, snapEnabled]);

  const handleWireSegmentPointerDown = (
    e: React.PointerEvent,
    wireId: string,
    segIdx: number,
    pts: WirePoint[]
  ) => {
    if (!e.isPrimary || spacePanHeld || tool === 'pan' || wiring) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelectWire(wireId);
    if (simState.running) return;
    setDraggingWireId(wireId);
    tryCaptureSvg(e.pointerId);
    dragRef.current = {
      mode: 'wire_segment',
      wireId,
      segIdx,
      origPts: pts.map((p) => ({ ...p })),
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: 0,
      origY: 0,
      moved: false,
    };
  };

  const handleWireVertexPointerDown = (
    e: React.PointerEvent,
    wireId: string,
    vertexIdx: number,
    pts: WirePoint[]
  ) => {
    if (!e.isPrimary || simState.running || spacePanHeld || tool === 'pan' || wiring) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    onSelectWire(wireId);
    setDraggingWireId(wireId);
    tryCaptureSvg(e.pointerId);
    dragRef.current = {
      mode: 'wire_vertex',
      wireId,
      vertexIdx,
      origPts: pts.map((p) => ({ ...p })),
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: 0,
      origY: 0,
      moved: false,
    };
  };

  const selectedComp = selectedComponentId ? componentsMap.get(selectedComponentId) ?? null : null;
  const selectedWireObj = useMemo(
    () => (selectedWireId ? wires.find((w) => w.id === selectedWireId) ?? null : null),
    [selectedWireId, wires]
  );
  const selectedWirePts = useMemo(
    () => (selectedWireObj ? getWirePoints(selectedWireObj, componentsMap) : []),
    [selectedWireObj, componentsMap]
  );

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={handleDrop}
      onContextMenu={(e) => {
        e.preventDefault();
        if (wiring) setWiring(null);
      }}
      className="relative flex-1 h-full overflow-hidden bg-white dark:bg-slate-950 select-none touch-none"
    >
      <svg
        ref={svgRef}
        data-schematic-svg="true"
        className={`w-full h-full outline-none focus:outline-none ${
          tool === 'pan' || spacePanHeld
            ? 'cursor-grab active:cursor-grabbing'
            : tool === 'wire' || wiring
            ? 'cursor-crosshair'
            : 'cursor-default'
        }`}
        onWheel={handleWheel}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <defs>
          <pattern
            id="cleanSnapDots"
            width={20 * zoom}
            height={20 * zoom}
            patternUnits="userSpaceOnUse"
            x={pan.x % (20 * zoom)}
            y={pan.y % (20 * zoom)}
          >
            <circle
              cx={1}
              cy={1}
              r={Math.max(0.65, Math.min(1.15, 0.85 * zoom))}
              className="fill-slate-300/65 dark:fill-slate-700/55"
            />
          </pattern>
        </defs>

        {/* Subtle Snap & Grid Lines Background Pattern */}
        <rect width="100%" height="100%" fill="url(#cleanSnapDots)" />

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Optional Photo Tracing Background Layer */}
          {tracingBg && (
            <image
              href={tracingBg.dataUrl}
              x={tracingBg.offsetX}
              y={tracingBg.offsetY}
              width={tracingBg.width * tracingBg.scale}
              height={tracingBg.height * tracingBg.scale}
              opacity={tracingBg.opacity}
              preserveAspectRatio="xMidYMid meet"
              pointerEvents="none"
            />
          )}

          {/* Wires Layer */}
          {wires.map((w) => {
            const pts = getWirePoints(w, componentsMap);
            if (pts.length < 2) return null;
            const pathD = pointsToSvgPath(pts);
            const isSelected = selectedWireId === w.id;
            const isDraggingThisWire = draggingWireId === w.id;
            const livePot = simState.running ? simState.energizedWires[w.id] : undefined;
            const isFluidHose = w.wireType === 'pneumatic' || w.wireType === 'hydraulic';
            const isHydraulicPipe =
              w.wireType === 'hydraulic' || livePot === 'HYD_P' || livePot === 'HYD_T' || livePot === 'WATER_P';
            const isWaterPipe =
              livePot === 'WATER_P' || (w.wireType === 'hydraulic' && w.color === '#0284c7');
            const isLiveHot =
              livePot === 'L1' ||
              livePot === 'L2' ||
              livePot === 'L3' ||
              livePot === 'P48' ||
              livePot === 'P24' ||
              livePot === 'AIR_P' ||
              livePot === 'HYD_P' ||
              livePot === 'WATER_P';

            const baseStroke = simState.running
              ? livePot && livePot !== 'energized'
                ? livePot === 'WATER_P'
                  ? '#0ea5e9'
                  : livePot === 'HYD_P'
                  ? '#ea580c'
                  : livePot === 'HYD_T'
                  ? '#fbbf24'
                  : POTENTIAL_COLORS[livePot]
                : isWaterPipe
                ? '#0284c7'
                : isHydraulicPipe
                ? '#d97706'
                : '#64748b'
              : ((w.color || WIRE_COLORS[w.wireType]) ?? '#dc2626');

            const isWireHovered = hoveredWireSeg?.wireId === w.id;
            const canEditWires = !simState.running && !wiring && tool !== 'pan' && !spacePanHeld;
            const showHydArrows =
              simState.running && (livePot === 'HYD_P' || livePot === 'HYD_T' || livePot === 'WATER_P');
            const isDedicatedReturnLine =
              w.fromTerminalId === 'T' ||
              w.fromTerminalId === 'OUT' ||
              w.toTerminalId === 'RET' ||
              w.toTerminalId === 'IN';
            const reverseArrow = livePot === 'HYD_T' && !isDedicatedReturnLine;

            const wireRt = !isFluidHose ? simState.wiresRuntime?.[w.id] : undefined;
            const wireSpecArea =
              !isFluidHose
                ? wireRt?.crossSectionMm2 ??
                  w.crossSectionMm2 ??
                  inferDefaultWireSpec(w, componentsMap).crossSectionMm2
                : 0;
            const gaugeBoost = !isFluidHose
              ? Math.min(2.2, Math.max(0, Math.log10(Math.max(1, wireSpecArea)) * 1.15))
              : 0;
            const wireThermalStatus = simState.running ? wireRt?.status : undefined;
            const isOverheated =
              wireThermalStatus === 'overload' || wireThermalStatus === 'critical';

            // Longest segment midpoint for optional thermal / spec badge
            let badgeMid: WirePoint | null = null;
            if ((isOverheated || (isSelected && !isFluidHose)) && pts.length >= 2) {
              let bestLen = -1;
              for (let s = 0; s < pts.length - 1; s++) {
                const l = Math.hypot(pts[s + 1].x - pts[s].x, pts[s + 1].y - pts[s].y);
                if (l > bestLen) {
                  bestLen = l;
                  badgeMid = {
                    x: (pts[s].x + pts[s + 1].x) / 2,
                    y: (pts[s].y + pts[s + 1].y) / 2,
                  };
                }
              }
            }

            return (
              <g key={w.id}>
                {isOverheated && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={wireThermalStatus === 'critical' ? '#ef4444' : '#f97316'}
                    strokeWidth={(isSelected ? 10 : 8.2) + gaugeBoost}
                    strokeOpacity={wireThermalStatus === 'critical' ? 0.5 : 0.34}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
                {(isSelected || (isWireHovered && canEditWires)) && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth={(isSelected ? 8 : 6) + gaugeBoost}
                    strokeOpacity={isSelected ? 0.28 : 0.16}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
                {isHydraulicPipe && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={
                      livePot === 'WATER_P' || isWaterPipe
                        ? '#0c4a6e'
                        : livePot === 'HYD_P'
                        ? '#7c2d12'
                        : livePot === 'HYD_T'
                        ? '#78350f'
                        : '#475569'
                    }
                    strokeWidth={6.6}
                    strokeOpacity={simState.running && !livePot ? 0.45 : 0.92}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
                <path
                  d={pathD}
                  fill="none"
                  stroke={baseStroke}
                  strokeWidth={
                    isHydraulicPipe
                      ? 3.8
                      : isSelected || isDraggingThisWire
                      ? 3.0 + gaugeBoost
                      : isLiveHot
                      ? isFluidHose
                        ? 3.2
                        : 2.2 + gaugeBoost
                      : isFluidHose
                      ? 2.5
                      : 1.8 + gaugeBoost
                  }
                  strokeOpacity={simState.running && !livePot ? (isHydraulicPipe ? 0.55 : 0.38) : 1}
                  strokeDasharray={w.wireType === 'PE' ? '5 4' : undefined}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
                {simState.running && isLiveHot && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity={isHydraulicPipe ? 0.48 : 0.7}
                    strokeWidth={1.6}
                    className="animate-wire-flow"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
                {badgeMid && (isOverheated || (isSelected && !isFluidHose)) && (
                  <g transform={`translate(${badgeMid.x}, ${badgeMid.y - 12})`} pointerEvents="none">
                    {(() => {
                      const label =
                        simState.running && wireRt
                          ? isOverheated
                            ? `🔥 ${wireRt.temperatureC.toFixed(0)}°C · ${wireRt.currentAmps}A (${wireSpecArea}mm²)`
                            : `${wireSpecArea}mm² · Ø${areaToDiameterMm(wireSpecArea)} · ${wireRt.currentAmps}A · ${wireRt.temperatureC.toFixed(0)}°C`
                          : `${wireSpecArea}mm² · Ø${areaToDiameterMm(wireSpecArea)}mm`;
                      const boxW = Math.max(76, label.length * 5.6 + 14);
                      const bg =
                        wireThermalStatus === 'critical'
                          ? '#991b1b'
                          : wireThermalStatus === 'overload'
                          ? '#9a3412'
                          : '#0f172a';
                      const bd =
                        wireThermalStatus === 'critical'
                          ? '#f87171'
                          : wireThermalStatus === 'overload'
                          ? '#fb923c'
                          : '#38bdf8';
                      return (
                        <>
                          <rect
                            x={-boxW / 2}
                            y={-9}
                            width={boxW}
                            height={18}
                            rx={5}
                            fill={bg}
                            fillOpacity={0.93}
                            stroke={bd}
                            strokeWidth={1.1}
                          />
                          <text
                            x={0}
                            y={3}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize={9}
                            fontFamily="monospace"
                            fontWeight={700}
                          >
                            {label}
                          </text>
                        </>
                      );
                    })()}
                  </g>
                )}
                {showHydArrows &&
                  pts.slice(0, -1).map((a, sIdx) => {
                    const b = pts[sIdx + 1];
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const len = Math.hypot(dx, dy);
                    if (len < 24) return null;
                    const angDeg =
                      (Math.atan2(dy, dx) * 180) / Math.PI + (reverseArrow ? 180 : 0);
                    const count = len > 130 ? 2 : 1;
                    return Array.from({ length: count }).map((_, k) => {
                      const t = (k + 1) / (count + 1);
                      const ax = a.x + dx * t;
                      const ay = a.y + dy * t;
                      return (
                        <polygon
                          key={`${w.id}_arr_${sIdx}_${k}`}
                          points="-4,-3 4,0 -4,3 -1.8,0"
                          transform={`translate(${ax}, ${ay}) rotate(${angDeg})`}
                          fill="#ffffff"
                          fillOpacity={0.95}
                          stroke="#451a03"
                          strokeWidth={0.5}
                          pointerEvents="none"
                        />
                      );
                    });
                  })}

                {/* Per-segment invisible wider hit targets for direct segment dragging */}
                {pts.slice(0, -1).map((a, idx) => {
                  const b = pts[idx + 1];
                  const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
                  const segLen = Math.hypot(b.x - a.x, b.y - a.y);
                  const isSegHovered =
                    hoveredWireSeg?.wireId === w.id && hoveredWireSeg?.segIdx === idx;
                  const midX = (a.x + b.x) / 2;
                  const midY = (a.y + b.y) / 2;

                  return (
                    <g key={`${w.id}_seg_${idx}`}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="transparent"
                        strokeWidth={18}
                        strokeLinecap="round"
                        onPointerEnter={(e) => {
                          if (canEditWires && e.pointerType === 'mouse') {
                            setHoveredWireSeg({ wireId: w.id, segIdx: idx });
                          }
                        }}
                        onPointerLeave={() => {
                          setHoveredWireSeg((prev) =>
                            prev?.wireId === w.id && prev?.segIdx === idx ? null : prev
                          );
                        }}
                        onPointerDown={(e) => handleWireSegmentPointerDown(e, w.id, idx, pts)}
                        onClick={(e) => {
                          if (wiring || spacePanHeld || tool === 'pan') return;
                          e.stopPropagation();
                          onSelectWire(w.id);
                        }}
                        className={
                          !canEditWires
                            ? !wiring && tool !== 'pan' && !spacePanHeld
                              ? 'cursor-pointer'
                              : ''
                            : isHoriz
                            ? 'cursor-ns-resize'
                            : 'cursor-ew-resize'
                        }
                      />

                      {/* Segment midpoint grip handle when selected or hovered */}
                      {canEditWires &&
                        segLen >= 22 &&
                        (isSelected || isSegHovered) && (
                          <g
                            onPointerDown={(e) => handleWireSegmentPointerDown(e, w.id, idx, pts)}
                            onPointerEnter={(e) => {
                              if (e.pointerType === 'mouse') {
                                setHoveredWireSeg({ wireId: w.id, segIdx: idx });
                              }
                            }}
                            className={isHoriz ? 'cursor-ns-resize' : 'cursor-ew-resize'}
                          >
                            <rect
                              x={isHoriz ? midX - 9 : midX - 4}
                              y={isHoriz ? midY - 4 : midY - 9}
                              width={isHoriz ? 18 : 8}
                              height={isHoriz ? 8 : 18}
                              rx={4}
                              fill="#ffffff"
                              stroke="#0284c7"
                              strokeWidth={1.6}
                            />
                            {isHoriz ? (
                              <line
                                x1={midX - 4}
                                y1={midY}
                                x2={midX + 4}
                                y2={midY}
                                stroke="#0284c7"
                                strokeWidth={1.3}
                                strokeLinecap="round"
                              />
                            ) : (
                              <line
                                x1={midX}
                                y1={midY - 4}
                                x2={midX}
                                y2={midY + 4}
                                stroke="#0284c7"
                                strokeWidth={1.3}
                                strokeLinecap="round"
                              />
                            )}
                          </g>
                        )}
                    </g>
                  );
                })}

                {/* Corner vertex 2D drag handles when wire is selected */}
                {canEditWires &&
                  isSelected &&
                  pts.length > 2 &&
                  pts.slice(1, -1).map((pt, idx) => (
                    <circle
                      key={`${w.id}_v_${idx + 1}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={4.8}
                      fill="#0284c7"
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      onPointerDown={(e) => handleWireVertexPointerDown(e, w.id, idx + 1, pts)}
                      className="cursor-move"
                    />
                  ))}
              </g>
            );
          })}

          {/* Draft Wire Preview */}
          {wiring && wiringPreviewPath && (
            <path
              d={wiringPreviewPath}
              fill="none"
              stroke={snappedTargetTerminal ? '#10b981' : (activeWireColor || WIRE_COLORS[activeWireType] || '#0284c7')}
              strokeWidth={snappedTargetTerminal ? 2.8 : 2.2}
              strokeDasharray={snappedTargetTerminal ? undefined : '5 4'}
              strokeLinecap="round"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}

          {/* Components Layer */}
          {components.map((comp) => {
            const def = COMPONENT_CATALOG[comp.type];
            const isSelected = selectedComponentId === comp.id;
            const isHovered = hoveredComponentId === comp.id;
            const isDraggingThis = draggingCompId === comp.id;
            const isInteractive = simState.running && INTERACTIVE_TYPES.has(comp.type);
            const boxW = comp.rotation === 90 || comp.rotation === 270 ? def.height : def.width;
            const boxH = comp.rotation === 90 || comp.rotation === 270 ? def.width : def.height;
            const showTerminals =
              !simState.running &&
              !isDraggingThis &&
              (tool === 'wire' ||
                Boolean(wiring) ||
                isSelected ||
                isHovered ||
                hoveredTerminal?.compId === comp.id);

            return (
              <g
                key={comp.id}
                transform={`translate(${comp.x}, ${comp.y})`}
                onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                onPointerUp={(e) => handleComponentPointerUp(e, comp)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (
                    onOpenPlcIde &&
                    (comp.type === 'plc_cpu' ||
                      comp.type === 'plc_s7_1200_ext' ||
                      comp.type === 'plc_logo' ||
                      comp.type === 'plc_schneider' ||
                      comp.type === 'plc_delta' ||
                      comp.type === 'plc_ab' ||
                      comp.type === 'plc_eaton' ||
                      comp.type === 'programming_pc' ||
                      comp.type === 'hmi_touch')
                  ) {
                    onOpenPlcIde(comp.id);
                    return;
                  }
                  if (!simState.running) {
                    setEditingComp({ id: comp.id, tag: comp.tag, label: comp.label });
                  }
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === 'mouse') {
                    setHoveredComponentId(comp.id);
                  }
                }}
                onPointerLeave={(e) => {
                  setHoveredComponentId((prev) => (prev === comp.id ? null : prev));
                  handleComponentPointerUp(e, comp);
                }}
                className={`text-slate-900 dark:text-slate-100 ${
                  isInteractive
                    ? 'cursor-pointer'
                    : simState.running
                    ? 'cursor-default'
                    : tool === 'wire'
                    ? 'cursor-crosshair'
                    : isDraggingThis
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                }`}
              >
                {/* Hit area & clean selection outline (hidden while wiring or dragging) */}
                <rect
                  x={-boxW / 2 - 4}
                  y={-boxH / 2 - 4}
                  width={boxW + 8}
                  height={boxH + 8}
                  rx={6}
                  pointerEvents="all"
                  fill={
                    isSelected && !isDraggingThis && !wiring
                      ? 'rgba(2, 132, 199, 0.05)'
                      : 'transparent'
                  }
                  stroke={
                    isSelected && !isDraggingThis && !wiring
                      ? '#0284c7'
                      : isHovered && !simState.running && !isDraggingThis
                      ? 'rgba(14,165,233,0.3)'
                      : 'transparent'
                  }
                  strokeOpacity={isSelected ? 0.8 : 1}
                  strokeWidth={1.4}
                />

                {componentStyle === 'realistic' ? (
                  <RealisticComponent2D
                    component={comp}
                    runtime={simState.components[comp.id]}
                    interactive={simState.interactive}
                    simRunning={simState.running}
                  />
                ) : (
                  <SchematicSymbol
                    component={comp}
                    runtime={simState.components[comp.id]}
                    interactive={simState.interactive}
                    simRunning={simState.running}
                  />
                )}

                {/* Interactive Terminal Hit Targets (Design Mode — Clean: shown only when needed) */}
                {!simState.running &&
                  def.terminals.map((t) => {
                    const r = rotateOffset(t.dx, t.dy, comp.rotation);
                    const isHoveredTerm =
                      hoveredTerminal?.compId === comp.id && hoveredTerminal?.termId === t.id;
                    const isSnapTarget =
                      snappedTargetTerminal?.compId === comp.id &&
                      snappedTargetTerminal?.termId === t.id;
                    const isStart =
                      wiring?.fromComponentId === comp.id && wiring?.fromTerminalId === t.id;
                    return (
                      <g
                        key={t.id}
                        onPointerDown={(e) => handleTerminalPointerDown(e, comp.id, t.id)}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') {
                            setHoveredTerminal({ compId: comp.id, termId: t.id });
                          }
                        }}
                        onPointerLeave={() => setHoveredTerminal(null)}
                        className="cursor-crosshair"
                      >
                        <circle cx={r.dx} cy={r.dy} r={13} fill="transparent" />
                        {(isSnapTarget || isStart) && (
                          <circle
                            cx={r.dx}
                            cy={r.dy}
                            r={9}
                            fill={isSnapTarget ? 'rgba(16,185,129,0.22)' : 'rgba(2,132,199,0.2)'}
                            stroke={isSnapTarget ? '#10b981' : '#0284c7'}
                            strokeWidth={1.2}
                          />
                        )}
                        {(showTerminals || isSnapTarget || isStart || isHoveredTerm) && (
                          <circle
                            cx={r.dx}
                            cy={r.dy}
                            r={isSnapTarget || isHoveredTerm || isStart ? 5.2 : 3.6}
                            fill={
                              isSnapTarget
                                ? '#10b981'
                                : isStart
                                ? '#0284c7'
                                : isHoveredTerm
                                ? '#38bdf8'
                                : '#ffffff'
                            }
                            stroke={
                              isSnapTarget
                                ? '#047857'
                                : '#0284c7'
                            }
                            strokeWidth={1.5}
                          />
                        )}
                        {(isHoveredTerm || isSnapTarget) && (
                          <g pointerEvents="none">
                            <rect
                              x={r.dx - 18}
                              y={r.dy - 26}
                              width={36}
                              height={16}
                              rx={3}
                              fill={isSnapTarget ? '#065f46' : '#0f172a'}
                            />
                            <text
                              x={r.dx}
                              y={r.dy - 15}
                              textAnchor="middle"
                              fontSize={9}
                              fontFamily="IBM Plex Mono, monospace"
                              fontWeight={600}
                              fill="#ffffff"
                            >
                              {t.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Compact Active Wiring Touch Helper (Only visible while drawing a wire) */}
      {wiring && !simState.running && (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-emerald-400/70 dark:border-emerald-700 shadow-lg text-xs"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
            {snappedTargetTerminal
              ? `انقر لإكمال التوصيل (${snappedTargetTerminal.label})`
              : 'اضغط على الطرف الثاني للتوصيل'}
          </span>
          {wiring.waypoints.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setWiring((prev) =>
                  prev ? { ...prev, waypoints: prev.waypoints.slice(0, -1) } : null
                )
              }
              className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
            >
              تراجع خطوة
            </button>
          )}
          <button
            type="button"
            onClick={() => setWiring(null)}
            className="px-2 py-0.5 rounded-lg bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 font-medium cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      )}

      {/* Design Mode Component Name Banner & Quick Toolbar Above Selected Component */}
      {selectedComp && !draggingCompId && !wiring && !simState.running && tool !== 'wire' && (() => {
        const def = COMPONENT_CATALOG[selectedComp.type];
        const boxH = selectedComp.rotation === 90 || selectedComp.rotation === 270 ? def.width : def.height;
        const cw = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800);
        const ch = containerRef.current?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 600);
        const rawSx = selectedComp.x * zoom + pan.x;
        const marginX = Math.min(145, Math.max(80, cw / 2));
        const clampedSx = Math.max(marginX, Math.min(Math.max(marginX, cw - marginX), rawSx));
        const offsetTop = 72;
        const maxSy = Math.max(8, ch - 135);
        const sy = Math.max(8, Math.min(maxSy, (selectedComp.y - boxH / 2) * zoom + pan.y - offsetTop));
        const baseCatName = def.nameAr.split(' (')[0];
        const customLabel =
          selectedComp.label &&
          selectedComp.label.trim() &&
          selectedComp.label.trim() !== baseCatName &&
          selectedComp.label.trim() !== def.nameAr
            ? selectedComp.label.trim()
            : null;
        return (
          <div
            style={{ left: clampedSx, top: sy, transform: 'translateX(-50%)' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="no-print absolute z-30 flex flex-col items-stretch max-w-[min(92vw,22rem)] rounded-lg bg-white/95 dark:bg-slate-900/95 border border-sky-300 dark:border-sky-700 shadow-lg text-[11px] overflow-hidden"
          >
            {/* Component Name & Tag Header Strip */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-sky-50 dark:bg-sky-950/60 border-b border-sky-200/80 dark:border-sky-800/70">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-bold text-[10px] shrink-0">
                  {selectedComp.tag}
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {def.nameAr}
                </span>
                {customLabel && (
                  <span className="text-slate-500 dark:text-slate-400 truncate">
                    ({customLabel})
                  </span>
                )}
              </div>
            </div>

            {/* Design Mode Quick Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-0.5 sm:gap-1 px-1.5 py-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingComp({
                      id: selectedComp.id,
                      tag: selectedComp.tag,
                      label: selectedComp.label,
                    });
                  }}
                  title="تعديل الرمز الهندسي والاسم (نقر مزدوج أيضاً)"
                  className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-sky-50 dark:hover:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-medium whitespace-nowrap cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span className="hidden sm:inline">تعديل الرمز والاسم</span>
                  <span className="sm:hidden">تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRotateComponent(selectedComp.id);
                  }}
                  title="تدوير 90° (R)"
                  className="px-2 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap cursor-pointer"
                >
                  تدوير
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateComponent(selectedComp.id);
                  }}
                  title="تكرار القطعة (Ctrl+D)"
                  className="px-2 py-0.5 rounded hover:bg-sky-50 dark:hover:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-medium whitespace-nowrap cursor-pointer"
                >
                  تكرار
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSelected();
                  }}
                  title="حذف (Delete)"
                  className="px-2 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 font-medium whitespace-nowrap cursor-pointer"
                >
                  حذف
                </button>
            </div>
          </div>
        );
      })()}

      {/* Floating Wire Quick Toolbar & Route Reset Above Selected Wire */}
      {selectedWireObj && selectedWirePts.length >= 2 && !draggingWireId && !wiring && !simState.running && (() => {
        const midIdx = Math.floor(selectedWirePts.length / 2);
        const pA = selectedWirePts[Math.max(0, midIdx - 1)];
        const pB = selectedWirePts[midIdx];
        const worldMidX = (pA.x + pB.x) / 2;
        const worldMidY = Math.min(pA.y, pB.y);
        const cw = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800);
        const sx = Math.max(150, Math.min(Math.max(150, cw - 150), worldMidX * zoom + pan.x));
        const sy = Math.max(10, worldMidY * zoom + pan.y - 52);
        const hasCustomRoute = Boolean(selectedWireObj.waypoints && selectedWireObj.waypoints.length > 0);
        const wireHex = (selectedWireObj.color || WIRE_COLORS[selectedWireObj.wireType]) ?? '#dc2626';

        return (
          <div
            style={{ left: sx, top: sy, transform: 'translateX(-50%)' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="no-print absolute z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-sky-300 dark:border-sky-700 shadow-lg text-[11px]"
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300 dark:border-slate-600"
              style={{ backgroundColor: wireHex }}
            />
            <span className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
              اسحب السلك للإزاحة ↕ ↔
            </span>
            {hasCustomRoute && onUpdateWireWaypoints && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateWireWaypoints(selectedWireObj.id, undefined);
                  onCommitWireEdit?.();
                }}
                title="إعادة السلك إلى المسار التلقائي"
                className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-sky-50 dark:hover:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-medium whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                إعادة المسار
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteSelected();
              }}
              title="حذف السلك (Delete)"
              className="flex items-center gap-1 px-2 py-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 font-medium whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              حذف
            </button>
          </div>
        );
      })()}

      {/* Inline Tag and Label Editor Popover (Direct In-Schematic Editing) */}
      {!simState.running && editingComp && (() => {
        const comp = componentsMap.get(editingComp.id);
        if (!comp) return null;
        const cw = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 800);
        const ch = containerRef.current?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 600);
        const halfPopW = Math.min(cw * 0.46, 144);
        const sx = comp.x * zoom + pan.x;
        const sy = comp.y * zoom + pan.y - 75;
        return (
          <div
            style={{
              left: Math.max(halfPopW + 8, Math.min(Math.max(halfPopW + 8, cw - halfPopW - 8), sx)),
              top: Math.max(135, Math.min(Math.max(135, ch - 135), sy)),
              transform: 'translate(-50%, -50%)',
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onDoubleClick={(e) => e.stopPropagation()}
            className="no-print select-text touch-auto absolute z-50 w-[min(92vw,18rem)] rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-2xl p-3.5 space-y-3 text-xs animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                تعديل رمز واسم القطعة في المخطط
              </div>
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                الرمز الهندسي (Tag):
              </label>
              <input
                type="text"
                dir="ltr"
                autoFocus
                value={editingComp.tag}
                onChange={(e) =>
                  setEditingComp((prev) => (prev ? { ...prev, tag: e.target.value } : null))
                }
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  const el = e.currentTarget;
                  requestAnimationFrame(() => {
                    el.focus();
                    el.select();
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                  if (e.key === 'Escape') setEditingComp(null);
                }}
                className="select-text touch-auto w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                placeholder="مثال: KM1, QF1, C1, G1"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {suggestedTags.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setEditingComp((prev) => (prev ? { ...prev, tag: t } : null))
                    }
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                      editingComp.tag === t
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                الاسم / التسمية التوضيحية:
              </label>
              <input
                type="text"
                value={editingComp.label}
                onChange={(e) =>
                  setEditingComp((prev) => (prev ? { ...prev, label: e.target.value } : null))
                }
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  const el = e.currentTarget;
                  requestAnimationFrame(() => {
                    el.focus();
                    el.select();
                  });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                  if (e.key === 'Escape') setEditingComp(null);
                }}
                className="select-text touch-auto w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                placeholder="مثال: كنتاكتور الضاغط، قاطع رئيسي، مصدر 12V"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="px-2.5 py-1 rounded text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="flex items-center gap-1 px-3 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-xs cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                حفظ التعديل
              </button>
            </div>
          </div>
        );
      })()}

      {/* Top-of-Screen Zoom & Simulation Selected Component Header (Never obstructs the working schematic) */}
      <div className="no-print pointer-events-none absolute top-2 inset-x-2.5 z-20 flex items-start justify-between gap-2">
        <div className="max-w-[200px] sm:max-w-xs overflow-hidden flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/80 text-[10.5px] text-slate-600 dark:text-slate-300 shadow-xs shrink-0">
          <span className="font-mono tabular-nums whitespace-nowrap" dir="ltr">
            {Math.round(zoom * 100)}%
          </span>
          {!simState.running && selectedComp && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="font-mono font-bold text-sky-700 dark:text-sky-400 whitespace-nowrap">
                {selectedComp.tag}
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {COMPONENT_CATALOG[selectedComp.type].nameAr}
              </span>
            </>
          )}
        </div>

        {simState.running && selectedComp && (() => {
          const def = COMPONENT_CATALOG[selectedComp.type];
          const rt = simState.components[selectedComp.id];
          const baseCatName = def.nameAr.split(' (')[0];
          const customLabel =
            selectedComp.label &&
            selectedComp.label.trim() &&
            selectedComp.label.trim() !== baseCatName &&
            selectedComp.label.trim() !== def.nameAr
              ? selectedComp.label.trim()
              : null;
          const showLeverControls =
            onSetSelectorPosition &&
            (selectedComp.type === 'valve_4_3_hyd' || selectedComp.type === 'selector_switch');
          const pos = simState.interactive.selectorPositions[selectedComp.id] ?? 0;

          return (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 max-w-[min(86vw,34rem)] px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-sky-300 dark:border-sky-700 shadow-md text-[11px] mx-auto"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-bold text-[10px] shrink-0">
                  {selectedComp.tag}
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                  {def.nameAr}
                </span>
                {customLabel && (
                  <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate">
                    ({customLabel})
                  </span>
                )}
              </div>

              {rt && (
                <span
                  className={`font-mono text-[10px] font-semibold shrink-0 ${
                    rt.fault
                      ? 'text-red-600 dark:text-red-400'
                      : rt.energized || rt.active
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {rt.fault ? 'عطل' : rt.energized || rt.active ? 'نشط' : 'متوقف'}
                  {(rt.pressureBar ?? 0) > 0
                    ? ` · ${rt.pressureBar?.toFixed(1)} bar`
                    : (rt.rpm ?? 0) > 0
                    ? ` · ${rt.rpm} RPM`
                    : (rt.appliedVoltage ?? 0) > 0
                    ? ` · ${rt.appliedVoltage}V`
                    : ''}
                </span>
              )}

              {showLeverControls && (
                <div className="flex items-center gap-1 border-r border-slate-200 dark:border-slate-700 pr-2">
                  {(
                    [
                      { p: 1 as const, label: selectedComp.type === 'valve_4_3_hyd' ? 'تمدد (A)' : 'وضع 1' },
                      { p: 0 as const, label: selectedComp.type === 'valve_4_3_hyd' ? 'وسط ■' : 'إيقاف 0' },
                      { p: 2 as const, label: selectedComp.type === 'valve_4_3_hyd' ? 'رجوع (B)' : 'وضع 2' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.p}
                      type="button"
                      onClick={() => onSetSelectorPosition(selectedComp.id, item.p)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer border transition-colors ${
                        pos === item.p
                          ? 'bg-orange-600 border-orange-700 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => onSelectComponent(null)}
                title="إخفاء"
                className="p-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })()}

        <div className="hidden sm:block w-12 shrink-0" />
      </div>
    </div>
  );
};
