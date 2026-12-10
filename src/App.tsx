import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  MousePointer,
  Spline,
  Hand,
  Undo2,
  Redo2,
  RotateCw,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid3X3,
  Sun,
  Moon,
  Download,
  Box,
  Layers,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  PanelRight,
} from 'lucide-react';
import { COMPONENT_CATALOG, getNextTag } from './data/componentCatalog';
import { CIRCUIT_TEMPLATES } from './data/templates';
import { soundEngine } from './engine/audioEngine';
import { createInitialSimulationState, stepSimulation } from './engine/simulator';
import { LibraryPanel } from './components/LibraryPanel';
import { PropertiesPanel } from './components/PropertiesPanel';
import { ComponentVisualStyle, EditorTool, SchematicCanvas } from './components/SchematicCanvas';
import { ThreePanelView } from './components/ThreePanelView';
import { BomModal, ExportModal, GuideModal, TemplatesModal } from './components/Modals';
import { HvacCalculatorModal } from './components/HvacCalculatorModal';
import { SchematicSymbol } from './components/SchematicSymbol';
import {
  CircuitComponent,
  CircuitProject,
  CircuitTemplate,
  CircuitWire,
  ComponentType,
  SimulationState,
  WirePoint,
  WireType,
} from './types/circuit';
import { computeSchematicBounds, buildExportSvgString } from './utils/exportSchematic';
import { snapToGrid } from './utils/geometry';

const STORAGE_KEY = 'abdulqaher_saved_projects_v1';

interface HistorySnapshot {
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export default function App() {
  const initialTemplate = CIRCUIT_TEMPLATES[0];

  const [projectName, setProjectName] = useState<string>(initialTemplate.titleAr);
  const [authorName, setAuthorName] = useState<string>('عبدالقاهر');
  const [components, setComponents] = useState<CircuitComponent[]>(() =>
    structuredClone(initialTemplate.components)
  );
  const [wires, setWires] = useState<CircuitWire[]>(() =>
    structuredClone(initialTemplate.wires)
  );

  // Undo / Redo history
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  const pushHistory = useCallback(
    (currComps: CircuitComponent[], currWires: CircuitWire[]) => {
      setHistory((prev) => [
        ...prev.slice(-39),
        { components: structuredClone(currComps), wires: structuredClone(currWires) },
      ]);
      setRedoStack([]);
    },
    []
  );

  // Selection & Editor Tool State
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [componentStyle, setComponentStyle] = useState<ComponentVisualStyle>('realistic');
  const [tool, setTool] = useState<EditorTool>('select');
  const [activeWireType, setActiveWireType] = useState<WireType>('control');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(0.92);
  const [pan, setPan] = useState<WirePoint>({ x: 40, y: 20 });
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [libraryOpen, setLibraryOpen] = useState<boolean>(true);
  const [propertiesOpen, setPropertiesOpen] = useState<boolean>(true);

  // Modals
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [bomOpen, setBomOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [hvacCalcOpen, setHvacCalcOpen] = useState(false);

  // Saved Projects
  const [savedProjects, setSavedProjects] = useState<CircuitProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CircuitProject[]) : [];
    } catch {
      return [];
    }
  });

  // Simulation State & Sound Toggle
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('abdulqaher_sound_enabled_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState(initialTemplate.components)
  );

  const componentsRef = useRef(components);
  componentsRef.current = components;
  const wiresRef = useRef(wires);
  wiresRef.current = wires;

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    try {
      localStorage.setItem('abdulqaher_sound_enabled_v1', String(soundEnabled));
    } catch {
      // ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    soundEngine.syncSimulation(components, simState);
  }, [components, simState]);

  useEffect(() => {
    return () => {
      soundEngine.dispose();
    };
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Simulation Ticker (50ms)
  useEffect(() => {
    if (!simState.running) return;
    const interval = setInterval(() => {
      setSimState((prev) => {
        if (!prev.running) return prev;
        return stepSimulation(componentsRef.current, wiresRef.current, prev, 0.05);
      });
    }, 50);
    return () => clearInterval(interval);
  }, [simState.running]);

  const startSimulation = () => {
    soundEngine.unlock();
    soundEngine.playSwitchSnap(false);
    const fresh = createInitialSimulationState(components);
    const firstTick = stepSimulation(components, wires, { ...fresh, running: true }, 0.01);
    setSimState(firstTick);
    setSelectedWireId(null);
  };

  const stopSimulation = () => {
    soundEngine.playSwitchSnap(false);
    setSimState(createInitialSimulationState(components));
  };

  const resetSimulation = () => {
    soundEngine.unlock();
    soundEngine.playSwitchSnap(false);
    const fresh = createInitialSimulationState(components);
    if (simState.running) {
      setSimState(stepSimulation(components, wires, { ...fresh, running: true }, 0.01));
    } else {
      setSimState(fresh);
    }
  };

  // Interactive handlers during simulation
  const handleInteractivePress = (compId: string, pressed: boolean) => {
    soundEngine.unlock();
    setSimState((prev) => {
      const next: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          pressedButtons: {
            ...prev.interactive.pressedButtons,
            [compId]: pressed,
          },
        },
      };
      // Instant evaluate so quick click latches reliably
      return prev.running ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.02) : next;
    });
  };

  const handleInteractiveToggle = (compId: string) => {
    soundEngine.unlock();
    const comp = components.find((c) => c.id === compId);
    if (!comp) return;

    setSimState((prev) => {
      let nextInteractive = { ...prev.interactive };
      if (comp.type === 'selector_switch') {
        const curr = prev.interactive.selectorPositions[compId] ?? 0;
        const nextPos = ((curr + 1) % 3) as 0 | 1 | 2;
        nextInteractive = {
          ...nextInteractive,
          selectorPositions: {
            ...nextInteractive.selectorPositions,
            [compId]: nextPos,
          },
        };
      } else if (comp.type === 'estop_nc') {
        nextInteractive = {
          ...nextInteractive,
          pressedButtons: {
            ...nextInteractive.pressedButtons,
            [compId]: !prev.interactive.pressedButtons[compId],
          },
        };
      } else if (comp.type === 'overload_power') {
        nextInteractive = {
          ...nextInteractive,
          trippedManual: {
            ...nextInteractive.trippedManual,
            [compId]: !prev.interactive.trippedManual[compId],
          },
        };
      } else if (comp.type === 'fuse') {
        const wasTripped =
          Boolean(prev.interactive.trippedManual[compId]) ||
          Boolean(prev.interactive.trippedAuto?.[compId]);
        nextInteractive = {
          ...nextInteractive,
          trippedManual: {
            ...nextInteractive.trippedManual,
            [compId]: !wasTripped,
          },
          trippedAuto: {
            ...(nextInteractive.trippedAuto ?? {}),
            [compId]: false,
          },
        };
      } else if (comp.type === 'mcb_3p' || comp.type === 'mcb_1p') {
        const autoTripped = Boolean(prev.interactive.trippedAuto?.[compId]);
        if (autoTripped) {
          nextInteractive = {
            ...nextInteractive,
            trippedAuto: {
              ...(nextInteractive.trippedAuto ?? {}),
              [compId]: false,
            },
            switches: {
              ...nextInteractive.switches,
              [compId]: true,
            },
          };
        } else {
          const currentVal = prev.interactive.switches[compId] !== false;
          nextInteractive = {
            ...nextInteractive,
            switches: {
              ...nextInteractive.switches,
              [compId]: !currentVal,
            },
          };
        }
      } else {
        const currentVal = Boolean(prev.interactive.switches[compId]);
        nextInteractive = {
          ...nextInteractive,
          switches: {
            ...nextInteractive.switches,
            [compId]: !currentVal,
          },
        };
      }
      const nextState = { ...prev, interactive: nextInteractive };
      return prev.running
        ? stepSimulation(componentsRef.current, wiresRef.current, nextState, 0.01)
        : nextState;
    });
  };

  const handleResetOverload = (compId: string) => {
    setSimState((prev) => {
      const next: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          trippedManual: { ...prev.interactive.trippedManual, [compId]: false },
          trippedAuto: { ...(prev.interactive.trippedAuto ?? {}), [compId]: false },
          switches:
            prev.interactive.switches[compId] === false
              ? prev.interactive.switches
              : { ...prev.interactive.switches, [compId]: true },
        },
        components: {
          ...prev.components,
          [compId]: {
            ...(prev.components[compId] ?? {}),
            fault: undefined,
            elapsedSeconds: 0,
            thermalLoadPct: 0,
            active: false,
          },
        },
      };
      return prev.running ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.01) : next;
    });
  };

  const handleTriggerOverload = (compId: string) => {
    setSimState((prev) => {
      const next: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          trippedManual: { ...prev.interactive.trippedManual, [compId]: true },
        },
      };
      return prev.running ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.01) : next;
    });
  };

  // Editing operations
  const addComponentAt = (type: ComponentType, x: number, y: number) => {
    if (simState.running) return;
    const def = COMPONENT_CATALOG[type];
    pushHistory(components, wires);
    const newComp: CircuitComponent = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      tag: getNextTag(components, def.defaultTagPrefix),
      label: def.nameAr.split(' (')[0],
      x: snapToGrid(x, snapEnabled),
      y: snapToGrid(y, snapEnabled),
      rotation: 0,
      props: { ...def.defaultProps },
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedComponentId(newComp.id);
    setSelectedWireId(null);
  };

  const handleAddFromLibrary = (type: ComponentType) => {
    if (simState.running) return;
    // Place near center of current viewport avoiding direct overlap
    const baseCx = snapToGrid((360 - pan.x) / zoom, snapEnabled);
    const baseCy = snapToGrid((280 - pan.y) / zoom, snapEnabled);
    let cx = baseCx;
    let cy = baseCy;
    for (let step = 0; step < 12; step++) {
      const candidateX = baseCx + (step % 4) * 40;
      const candidateY = baseCy + Math.floor(step / 4) * 40;
      const collides = components.some(
        (c) => Math.abs(c.x - candidateX) < 30 && Math.abs(c.y - candidateY) < 30
      );
      if (!collides) {
        cx = candidateX;
        cy = candidateY;
        break;
      }
    }
    addComponentAt(type, cx, cy);
  };

  const moveSnapshotRef = useRef<HistorySnapshot | null>(null);
  const handleMoveComponent = (id: string, x: number, y: number) => {
    if (!moveSnapshotRef.current) {
      moveSnapshotRef.current = {
        components: structuredClone(components),
        wires: structuredClone(wires),
      };
    }
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, x, y } : c)));
  };

  const handleCommitMove = () => {
    if (moveSnapshotRef.current) {
      const snap = moveSnapshotRef.current;
      setHistory((prev) => [...prev.slice(-39), snap]);
      setRedoStack([]);
      moveSnapshotRef.current = null;
    }
  };

  const handleUpdateComponent = (id: string, patch: Partial<CircuitComponent>) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleRotateComponent = useCallback(
    (id: string) => {
      if (simState.running) return;
      pushHistory(components, wires);
      setComponents((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, rotation: ((c.rotation + 90) % 360) as 0 | 90 | 180 | 270 } : c
        )
      );
    },
    [components, wires, simState.running, pushHistory]
  );

  const handleDeleteSelected = useCallback(() => {
    if (simState.running) return;
    if (selectedComponentId) {
      pushHistory(components, wires);
      setComponents((prev) => prev.filter((c) => c.id !== selectedComponentId));
      setWires((prev) =>
        prev.filter(
          (w) => w.fromComponentId !== selectedComponentId && w.toComponentId !== selectedComponentId
        )
      );
      setSelectedComponentId(null);
    } else if (selectedWireId) {
      pushHistory(components, wires);
      setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
      setSelectedWireId(null);
    }
  }, [selectedComponentId, selectedWireId, components, wires, simState.running, pushHistory]);

  const handleDuplicateComponent = useCallback(
    (id: string) => {
      if (simState.running) return;
      const orig = components.find((c) => c.id === id);
      if (!orig) return;
      const def = COMPONENT_CATALOG[orig.type];
      pushHistory(components, wires);
      const copy: CircuitComponent = {
        ...structuredClone(orig),
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tag: getNextTag(components, def.defaultTagPrefix),
        x: orig.x + 40,
        y: orig.y + 40,
      };
      setComponents((prev) => [...prev, copy]);
      setSelectedComponentId(copy.id);
      setSelectedWireId(null);
    },
    [components, wires, simState.running, pushHistory]
  );

  const handleAddWire = (
    fromComponentId: string,
    fromTerminalId: string,
    toComponentId: string,
    toTerminalId: string,
    waypoints: WirePoint[]
  ) => {
    if (simState.running) return;
    // Prevent exact duplicate wire between same two terminals
    const alreadyExists = wires.some(
      (w) =>
        (w.fromComponentId === fromComponentId &&
          w.fromTerminalId === fromTerminalId &&
          w.toComponentId === toComponentId &&
          w.toTerminalId === toTerminalId) ||
        (w.fromComponentId === toComponentId &&
          w.fromTerminalId === toTerminalId &&
          w.toComponentId === fromComponentId &&
          w.toTerminalId === fromTerminalId)
    );
    if (alreadyExists) return;

    let chosenType = activeWireType;
    if (activeWireType === 'control') {
      if (fromTerminalId === 'L1' || toTerminalId === 'L1') chosenType = 'L1';
      else if (fromTerminalId === 'L2' || toTerminalId === 'L2') chosenType = 'L2';
      else if (fromTerminalId === 'L3' || toTerminalId === 'L3') chosenType = 'L3';
      else if (fromTerminalId === 'N' || toTerminalId === 'N') chosenType = 'N';
      else if (fromTerminalId === 'PE' || toTerminalId === 'PE') chosenType = 'PE';
    }

    pushHistory(components, wires);
    const newWire: CircuitWire = {
      id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromComponentId,
      fromTerminalId,
      toComponentId,
      toTerminalId,
      wireType: chosenType,
      waypoints: waypoints.length > 0 ? waypoints : undefined,
    };
    setWires((prev) => [...prev, newWire]);
  };

  const handleUndo = useCallback(() => {
    if (simState.running || history.length === 0) return;
    const last = history[history.length - 1];
    setRedoStack((r) => [...r, { components: structuredClone(components), wires: structuredClone(wires) }]);
    setHistory((h) => h.slice(0, -1));
    setComponents(last.components);
    setWires(last.wires);
    setSelectedComponentId(null);
    setSelectedWireId(null);
  }, [history, components, wires, simState.running]);

  const handleRedo = useCallback(() => {
    if (simState.running || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory((h) => [...h, { components: structuredClone(components), wires: structuredClone(wires) }]);
    setRedoStack((r) => r.slice(0, -1));
    setComponents(next.components);
    setWires(next.wires);
  }, [redoStack, components, wires, simState.running]);

  // Keyboard shortcuts (Undo/Redo, Delete, Rotate, Duplicate, Arrow-key nudge)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedComponentId && !simState.running) {
        e.preventDefault();
        handleDuplicateComponent(selectedComponentId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !simState.running) {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key.toLowerCase() === 'r' && selectedComponentId && !simState.running) {
        e.preventDefault();
        handleRotateComponent(selectedComponentId);
      } else if (
        selectedComponentId &&
        !simState.running &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 20;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        pushHistory(components, wires);
        setComponents((prev) =>
          prev.map((c) => (c.id === selectedComponentId ? { ...c, x: c.x + dx, y: c.y + dy } : c))
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteSelected,
    handleRotateComponent,
    handleDuplicateComponent,
    selectedComponentId,
    simState.running,
    components,
    wires,
    pushHistory,
  ]);

  // Fit Schematic to Viewport
  const handleFitView = () => {
    if (components.length === 0) {
      setZoom(1);
      setPan({ x: 80, y: 60 });
      return;
    }
    const b = computeSchematicBounds(components, wires);
    const vw = Math.max(400, window.innerWidth - 580);
    const vh = Math.max(320, window.innerHeight - 130);
    const nextZoom = Math.min(1.4, Math.max(0.45, Math.min(vw / b.width, vh / b.height) * 0.92));
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round((vw - b.width * nextZoom) / 2 - b.minX * nextZoom),
      y: Math.round((vh - b.height * nextZoom) / 2 - b.minY * nextZoom),
    });
  };

  // Load Template / Blank / Saved Project
  const loadCircuit = (name: string, author: string, comps: CircuitComponent[], ws: CircuitWire[]) => {
    const clonedComps = structuredClone(comps);
    const clonedWires = structuredClone(ws);
    setProjectName(name);
    setAuthorName(author);
    setComponents(clonedComps);
    setWires(clonedWires);
    setHistory([]);
    setRedoStack([]);
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setSimState(createInitialSimulationState(clonedComps));
    setTimeout(() => {
      const b = computeSchematicBounds(clonedComps, clonedWires);
      const vw = Math.max(400, window.innerWidth - 580);
      const vh = Math.max(320, window.innerHeight - 130);
      const z = Math.min(1.15, Math.max(0.5, Math.min(vw / b.width, vh / b.height) * 0.9));
      setZoom(Number(z.toFixed(2)));
      setPan({
        x: Math.round((vw - b.width * z) / 2 - b.minX * z),
        y: Math.round((vh - b.height * z) / 2 - b.minY * z),
      });
    }, 20);
  };

  const handleSaveProjectLocal = () => {
    const proj: CircuitProject = {
      id: `proj_${Date.now()}`,
      name: projectName.trim() || 'مخطط بدون اسم',
      author: authorName.trim() || 'عبدالقاهر',
      updatedAt: new Date().toISOString(),
      components: structuredClone(components),
      wires: structuredClone(wires),
    };
    const next = [proj, ...savedProjects.filter((p) => p.name !== proj.name)].slice(0, 15);
    setSavedProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  };

  const handleDeleteSavedProject = (id: string) => {
    const next = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const selectedComponent = useMemo(
    () => components.find((c) => c.id === selectedComponentId) ?? null,
    [components, selectedComponentId]
  );

  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) ?? null,
    [wires, selectedWireId]
  );

  // Printable SVG markup
  const printSvgHtml = useMemo(() => {
    return buildExportSvgString(projectName, authorName, components, wires, componentStyle);
  }, [projectName, authorName, components, wires, componentStyle]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 clean text links) — Zone 3 (1 primary CTA) */}
      <header className="no-print h-14 shrink-0 px-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => e.preventDefault()}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          دائرة عبدالقاهر
        </a>

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            الدوائر الجاهزة
          </button>
          <button
            type="button"
            onClick={() => setHvacCalcOpen(true)}
            className="text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 font-semibold"
          >
            حاسبة التكييف والتبريد
          </button>
          <button
            type="button"
            onClick={() => setBomOpen(true)}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            جدول القطع
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            دليل الرموز
          </button>
          <button
            type="button"
            onClick={() => loadCircuit('مخطط كهربائي جديد', authorName, [], [])}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            مخطط جديد
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير المخطط
          </button>
        </div>
      </header>

      {/* Secondary Workspace CAD Toolbar */}
      <div className="no-print h-11 shrink-0 px-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between gap-4 overflow-x-auto">
        {/* Simulation Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!simState.running ? (
            <button
              type="button"
              onClick={startSimulation}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              تشغيل المحاكاة
            </button>
          ) : (
            <button
              type="button"
              onClick={stopSimulation}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              إيقاف المحاكاة
            </button>
          )}

          <button
            type="button"
            onClick={resetSimulation}
            title="إعادة ضبط المؤقتات والعدادات"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            إعادة ضبط
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'كتم أصوات المحاكاة' : 'تفعيل أصوات المحاكاة'}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {soundEnabled ? 'الصوت' : 'صامت'}
          </button>

          <span
            className={`text-xs font-medium px-2 whitespace-nowrap shrink-0 ${
              simState.running
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {simState.running ? '● المحاكاة نشطة' : '○ وضع التصميم'}
          </span>
        </div>

        {/* Drawing Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTool('select')}
              disabled={simState.running}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tool === 'select'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              } disabled:opacity-40`}
            >
              <MousePointer className="w-3.5 h-3.5" />
              تحديد
            </button>
            <button
              type="button"
              onClick={() => setTool('wire')}
              disabled={simState.running}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tool === 'wire'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              } disabled:opacity-40`}
            >
              <Spline className="w-3.5 h-3.5" />
              سلك
            </button>
            <button
              type="button"
              onClick={() => setTool('pan')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tool === 'pan'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              تحريك
            </button>
          </div>

          <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Wire Type Color Selector */}
          <div className="flex items-center gap-1 text-[11px] shrink-0">
            <span className="text-slate-500 dark:text-slate-400 ml-1 whitespace-nowrap">خط السلك:</span>
            {(
              [
                { id: 'L1', label: 'L1', dot: 'bg-amber-600' },
                { id: 'L2', label: 'L2', dot: 'bg-sky-600' },
                { id: 'L3', label: 'L3', dot: 'bg-violet-600' },
                { id: 'N', label: 'N', dot: 'bg-blue-600' },
                { id: 'PE', label: 'PE', dot: 'bg-green-600' },
                { id: 'control', label: 'تحكم', dot: 'bg-slate-600' },
              ] as const
            ).map((wt) => (
              <button
                key={wt.id}
                type="button"
                onClick={() => setActiveWireType(wt.id)}
                className={`flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                  activeWireType === wt.id
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${wt.dot}`} />
                {wt.label}
              </button>
            ))}
          </div>

          <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={simState.running || history.length === 0}
            title="تراجع (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={simState.running || redoStack.length === 0}
            title="إعادة (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => selectedComponentId && handleRotateComponent(selectedComponentId)}
            disabled={simState.running || !selectedComponentId}
            title="تدوير 90° (R)"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleDeleteSelected}
            disabled={simState.running || (!selectedComponentId && !selectedWireId)}
            title="حذف المحدد (Delete)"
            className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-950/40 disabled:opacity-35 text-red-600 dark:text-red-400"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* View Mode & Hardware Style Switchers */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 rounded bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '2d'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              لوحة 2D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === '3d'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              مجسم 3D واقعي
            </button>
          </div>

          {viewMode === '2d' && (
            <div className="flex items-center p-0.5 rounded bg-slate-200/70 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setComponentStyle('realistic')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  componentStyle === 'realistic'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                شكل واقعي
              </button>
              <button
                type="button"
                onClick={() => setComponentStyle('iec')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  componentStyle === 'iec'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                رموز IEC
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
            disabled={viewMode === '3d'}
            title="تصغير"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums px-1 text-slate-600 dark:text-slate-300 w-11 text-center">
            {viewMode === '3d' ? '3D' : `${Math.round(zoom * 100)}%`}
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))}
            disabled={viewMode === '3d'}
            title="تكبير"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            disabled={viewMode === '3d'}
            title="ملاءمة المخطط للشاشة"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            disabled={viewMode === '3d'}
            title="المحاذاة للشبكة"
            className={`p-1.5 rounded transition-colors disabled:opacity-35 ${
              snapEnabled
                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            title={darkMode ? 'الوضع النهاري' : 'الوضع الليلي الهندسي'}
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {viewMode === '2d' && (
            <>
              <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />
              <button
                type="button"
                onClick={() => setLibraryOpen((o) => !o)}
                title={libraryOpen ? 'طيّ مكتبة القطع (إخفاء)' : 'توسيع مكتبة القطع (إظهار)'}
                className={`p-1.5 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer ${
                  libraryOpen
                    ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <PanelRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPropertiesOpen((o) => !o)}
                title={propertiesOpen ? 'طيّ لوحة الخصائص (إخفاء)' : 'توسيع لوحة الخصائص (إظهار)'}
                className={`p-1.5 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer ${
                  propertiesOpen
                    ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main CAD Workspace (2D 3-Pane Editor OR Unobstructed 3D Cabinet Viewport) */}
      <main className="no-print flex-1 flex overflow-hidden relative">
        {viewMode === '3d' ? (
          <ThreePanelView
            components={components}
            wires={wires}
            simState={simState}
            selectedComponentId={selectedComponentId}
            darkMode={darkMode}
            onSelectComponent={(id) => setSelectedComponentId(id)}
            onInteractivePress={handleInteractivePress}
            onInteractiveToggle={handleInteractiveToggle}
          />
        ) : (
          <>
            {/* Library Panel (Right sidebar in RTL) */}
            <div
              className={`relative shrink-0 flex transition-all duration-300 ease-in-out ${
                libraryOpen ? 'w-72' : 'w-0'
              }`}
            >
              <div
                className={`w-72 h-full flex flex-col overflow-hidden transition-opacity duration-200 ${
                  libraryOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <LibraryPanel
                  onAddComponent={handleAddFromLibrary}
                  simRunning={simState.running}
                  componentStyle={componentStyle}
                  onCollapse={() => setLibraryOpen(false)}
                />
              </div>

              {/* Edge Arrow Collapse Button (Visible when Library is OPEN) */}
              {libraryOpen && (
                <button
                  type="button"
                  onClick={() => setLibraryOpen(false)}
                  title="طيّ مكتبة القطع (سهم بطرف القائمة)"
                  className="absolute top-1/2 -translate-y-1/2 left-0 -translate-x-1/2 z-30 w-5 h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:w-6 hover:text-sky-600 dark:hover:text-sky-400 group cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 group-hover:scale-125 transition-transform" />
                </button>
              )}
            </div>

            {/* Edge Arrow Expand Button (Visible when Library is COLLAPSED) */}
            {!libraryOpen && (
              <button
                type="button"
                onClick={() => setLibraryOpen(true)}
                title="توسيع مكتبة القطع (سهم بطرف القائمة)"
                className="absolute top-1/2 -translate-y-1/2 right-0 z-30 h-24 w-7 bg-white dark:bg-slate-900 border-l border-y border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex flex-col items-center justify-center gap-1.5 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all hover:w-8 group cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-sky-600 dark:text-sky-400 group-hover:scale-125 transition-transform" />
                <span className="[writing-mode:vertical-rl] text-[10px] font-medium tracking-wider text-slate-600 dark:text-slate-300 group-hover:text-sky-600">
                  مكتبة القطع
                </span>
              </button>
            )}

            <SchematicCanvas
              components={components}
              wires={wires}
              simState={simState}
              tool={tool}
              componentStyle={componentStyle}
              activeWireType={activeWireType}
              selectedComponentId={selectedComponentId}
              selectedWireId={selectedWireId}
              snapEnabled={snapEnabled}
              zoom={zoom}
              pan={pan}
              onZoomChange={setZoom}
              onPanChange={setPan}
              onSelectComponent={(id) => {
                setSelectedComponentId(id);
                if (id) setSelectedWireId(null);
              }}
              onSelectWire={(id) => {
                setSelectedWireId(id);
                if (id) setSelectedComponentId(null);
              }}
              onMoveComponent={handleMoveComponent}
              onCommitComponentMove={handleCommitMove}
              onRotateComponent={handleRotateComponent}
              onDuplicateComponent={handleDuplicateComponent}
              onDeleteSelected={handleDeleteSelected}
              onDropNewComponent={addComponentAt}
              onAddWire={handleAddWire}
              onInteractivePress={handleInteractivePress}
              onInteractiveToggle={handleInteractiveToggle}
              onUpdateComponent={handleUpdateComponent}
            />

            {/* Properties Panel (Left sidebar in RTL) */}
            <div
              className={`relative shrink-0 flex transition-all duration-300 ease-in-out ${
                propertiesOpen ? 'w-80' : 'w-0'
              }`}
            >
              <div
                className={`w-80 h-full flex flex-col overflow-hidden transition-opacity duration-200 ${
                  propertiesOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <PropertiesPanel
                  projectName={projectName}
                  authorName={authorName}
                  onProjectMetaChange={(n, a) => {
                    setProjectName(n);
                    setAuthorName(a);
                  }}
                  selectedComponent={selectedComponent}
                  selectedWire={selectedWire}
                  onUpdateComponent={handleUpdateComponent}
                  onRotateComponent={handleRotateComponent}
                  onDeleteSelected={handleDeleteSelected}
                  simState={simState}
                  onResetOverload={handleResetOverload}
                  onTriggerOverload={handleTriggerOverload}
                  savedProjects={savedProjects}
                  onSaveProjectLocal={handleSaveProjectLocal}
                  onLoadProjectLocal={(proj) =>
                    loadCircuit(proj.name, proj.author, proj.components, proj.wires)
                  }
                  onDeleteSavedProject={handleDeleteSavedProject}
                  components={components}
                  wires={wires}
                  onCollapse={() => setPropertiesOpen(false)}
                />
              </div>

              {/* Edge Arrow Collapse Button (Visible when Properties is OPEN) */}
              {propertiesOpen && (
                <button
                  type="button"
                  onClick={() => setPropertiesOpen(false)}
                  title="طيّ لوحة الخصائص (سهم بطرف القائمة)"
                  className="absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 z-30 w-5 h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-r-md shadow-md flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:w-6 hover:text-sky-600 dark:hover:text-sky-400 group cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 group-hover:scale-125 transition-transform" />
                </button>
              )}
            </div>

            {/* Edge Arrow Expand Button (Visible when Properties is COLLAPSED) */}
            {!propertiesOpen && (
              <button
                type="button"
                onClick={() => setPropertiesOpen(true)}
                title="توسيع لوحة الخصائص (سهم بطرف القائمة)"
                className="absolute top-1/2 -translate-y-1/2 left-0 z-30 h-24 w-7 bg-white dark:bg-slate-900 border-r border-y border-slate-300 dark:border-slate-700 rounded-r-md shadow-md flex flex-col items-center justify-center gap-1.5 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all hover:w-8 group cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-sky-600 dark:text-sky-400 group-hover:scale-125 transition-transform" />
                <span className="[writing-mode:vertical-rl] text-[10px] font-medium tracking-wider text-slate-600 dark:text-slate-300 group-hover:text-sky-600">
                  الخصائص
                </span>
              </button>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <TemplatesModal
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onSelectTemplate={(tpl: CircuitTemplate) =>
          loadCircuit(tpl.titleAr, authorName, tpl.components, tpl.wires)
        }
        onNewBlank={() => loadCircuit('مخطط كهربائي جديد', authorName, [], [])}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        projectName={projectName}
        authorName={authorName}
        components={components}
        wires={wires}
        componentStyle={componentStyle}
        onImportProject={(proj) =>
          loadCircuit(proj.name, proj.author || authorName, proj.components, proj.wires)
        }
      />

      <BomModal
        open={bomOpen}
        onClose={() => setBomOpen(false)}
        projectName={projectName}
        components={components}
      />

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <HvacCalculatorModal open={hvacCalcOpen} onClose={() => setHvacCalcOpen(false)} />

      {/* Hidden Printable Engineering Sheet (used by window.print() for PDF/Paper export) */}
      <section className="hidden print:block p-6 bg-white text-slate-900">
        <div className="mb-4 flex items-center justify-between border-b border-slate-300 pb-3">
          <div>
            <h1 className="text-xl font-bold">دائرة عبدالقاهر — {projectName}</h1>
            <p className="text-xs text-slate-600 mt-1">
              المصمم: {authorName} · التاريخ: {new Date().toLocaleDateString('ar-EG')}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600">
            القطع: {components.length} · الأسلاك: {wires.length}
          </div>
        </div>
        <div
          className="w-full border border-slate-300 rounded overflow-hidden [&_svg]:w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: printSvgHtml }}
        />
        {components.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-bold mb-2">جدول القطع الكهربائية (BOM)</h2>
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 py-1.5 px-2 text-right">#</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-right">الرمز</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-right">القطعة</th>
                  <th className="border border-slate-300 py-1.5 px-2 text-right">الوصف</th>
                </tr>
              </thead>
              <tbody>
                {components.map((c, idx) => (
                  <tr key={c.id}>
                    <td className="border border-slate-300 py-1 px-2 font-mono">{idx + 1}</td>
                    <td className="border border-slate-300 py-1 px-2 font-mono font-bold">{c.tag}</td>
                    <td className="border border-slate-300 py-1 px-2">
                      {COMPONENT_CATALOG[c.type].nameAr}
                    </td>
                    <td className="border border-slate-300 py-1 px-2">{c.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// Keep SchematicSymbol tree-shaken cleanly even if unused directly here
void SchematicSymbol;
