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
  Menu,
  X,
  Camera,
  Eye,
  EyeOff,
  Film,
  Cpu,
} from 'lucide-react';
import { COMPONENT_CATALOG, getNextTag } from './data/componentCatalog';
import type { AnalyzedSchematicResult } from './data/schematicCatalogMeta';
import { CIRCUIT_TEMPLATES } from './data/templates';
import { soundEngine } from './engine/audioEngine';
import { createInitialSimulationState, stepSimulation } from './engine/simulator';
import { LibraryPanel } from './components/LibraryPanel';
import { SideMenuPanel } from './components/SideMenuPanel';
import { PropertiesPanel, AppSettings, loadAppSettings } from './components/PropertiesPanel';
import { ForkliftCabinHUD } from './components/ForkliftCabinHUD';
import {
  ComponentVisualStyle,
  EditorTool,
  SchematicCanvas,
  TracingBackground,
} from './components/SchematicCanvas';
import { FloatingControlDock } from './components/FloatingControlDock';
import { ThreePanelView } from './components/ThreePanelView';
import { BomModal, ExportModal, GuideModal, TemplatesModal } from './components/Modals';
import { PlcIdeModal } from './components/PlcIdeModal';
import { PlcWorkspaceView } from './components/PlcWorkspaceView';
import { PlcHardwareConnectionModal } from './components/PlcHardwareConnectionModal';
import { GooglePlayPublishModal } from './components/GooglePlayPublishModal';
import { useMobileBackButton } from './hooks/useMobileBackButton';
import { getDefaultPlcProgram } from './engine/plcEngine';
import { PlcBrandId, PlcProgram } from './types/plc';
import { HvacCalculatorModal } from './components/HvacCalculatorModal';
import { ElectricianCalculatorModal } from './components/ElectricianCalculatorModal';
import { UnitConverterModal } from './components/UnitConverterModal';
import { EngineerGeometryCalculatorModal } from './components/EngineerGeometryCalculatorModal';
import { PhotoScanModal, TracingBackgroundPayload } from './components/PhotoScanModal';
import { RecordingStatusBar, VideoRecordModal } from './components/VideoRecordModal';
import { PWAInstallButton, OfflineIndicator } from './components/PWAInstallButton';
import { LicenseActivationModal, getLocalDeviceId, verifyClientLicenseKey } from './components/LicenseActivationModal';
import { SchematicSymbol } from './components/SchematicSymbol';
import { AppLogo } from './components/AppLogo';
import { AboutModal } from './components/AboutModal';
import {
  ActiveSimulationRecorder,
  RecordedSimulationVideo,
  VideoQualityPreset,
  requestExternalMicStream,
  startSimulationRecording,
} from './utils/simulationRecorder';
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
import {
  findNonOverlappingPosition,
  getWirePoints,
  shiftWireSegment,
  snapToGrid,
  waypointsFromPoints,
} from './utils/geometry';

const STORAGE_KEY = 'abdulqaher_saved_projects_v1';

interface HistorySnapshot {
  components: CircuitComponent[];
  wires: CircuitWire[];
}

export default function App() {
  const initialTemplate = CIRCUIT_TEMPLATES[0];

  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());
  const [projectName, setProjectName] = useState<string>(initialTemplate.titleAr);
  const [authorName, setAuthorName] = useState<string>(() => loadAppSettings().userName || 'عبدالقاهر');

  useEffect(() => {
    const sync = () => {
      const s = loadAppSettings();
      setAppSettings(s);
      if (s.userName) setAuthorName(s.userName);
    };
    window.addEventListener('abdulqaher:settings-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('abdulqaher:settings-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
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
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'plc'>('2d');
  const [componentStyle, setComponentStyle] = useState<ComponentVisualStyle>('realistic');
  const [tool, setTool] = useState<EditorTool>('select');
  const [activeWireType, setActiveWireType] = useState<WireType>('control');
  const [activeWireColor, setActiveWireColor] = useState<string>('#dc2626');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(0.92);
  const [pan, setPan] = useState<WirePoint>({ x: 40, y: 20 });
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [libraryOpen, setLibraryOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [menuOpen, setMenuOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [propertiesOpen, setPropertiesOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Modals
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [bomOpen, setBomOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [hvacCalcOpen, setHvacCalcOpen] = useState(false);
  const [elecCalcOpen, setElecCalcOpen] = useState(false);
  const [unitConverterOpen, setUnitConverterOpen] = useState(false);
  const [engineerCalcOpen, setEngineerCalcOpen] = useState(false);
  const [photoScanOpen, setPhotoScanOpen] = useState(false);
  const [tracingBg, setTracingBg] = useState<TracingBackground | null>(null);
  const [tracingVisible, setTracingVisible] = useState<boolean>(true);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState<boolean>(false);
  const [saveAsOpen, setSaveAsOpen] = useState<boolean>(false);
  const [saveAsName, setSaveAsName] = useState<string>('');
  const [aboutOpen, setAboutOpen] = useState<boolean>(false);
  const [plcIdeOpen, setPlcIdeOpen] = useState<boolean>(false);
  const [plcIdeCompId, setPlcIdeCompId] = useState<string | null>(null);
  const [hardwareModalOpen, setHardwareModalOpen] = useState<boolean>(false);
  const [googlePlayModalOpen, setGooglePlayModalOpen] = useState<boolean>(false);
  const [plcDropPromptComp, setPlcDropPromptComp] = useState<CircuitComponent | null>(null);
  const [videoModalOpen, setVideoModalOpen] = useState<boolean>(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordedVideo, setRecordedVideo] = useState<RecordedSimulationVideo | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recElapsedMs, setRecElapsedMs] = useState<number>(0);
  const [recHasMic, setRecHasMic] = useState<boolean>(false);
  const [recMicMuted, setRecMicMuted] = useState<boolean>(false);
  const [recMicLevel, setRecMicLevel] = useState<number>(0);
  const [autoSortingActive, setAutoSortingActive] = useState<boolean>(false);
  const autoSortWeightIndexRef = useRef<number>(0);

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
    createInitialSimulationState(initialTemplate.components, initialTemplate.wires)
  );

  const componentsRef = useRef(components);
  componentsRef.current = components;
  const wiresRef = useRef(wires);
  wiresRef.current = wires;
  const simStateRef = useRef(simState);
  simStateRef.current = simState;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;
  const projectNameRef = useRef(projectName);
  projectNameRef.current = projectName;
  const selectedCompIdRef = useRef(selectedComponentId);
  selectedCompIdRef.current = selectedComponentId;
  const activeRecorderRef = useRef<ActiveSimulationRecorder | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const recordedVideoUrlRef = useRef<string | null>(null);

  // Mobile Hardware Back Button & Back Gesture Handler
  const closeTopModal = useCallback((): boolean => {
    if (googlePlayModalOpen) {
      setGooglePlayModalOpen(false);
      return true;
    }
    if (plcDropPromptComp) {
      setPlcDropPromptComp(null);
      return true;
    }
    if (hardwareModalOpen) {
      setHardwareModalOpen(false);
      return true;
    }
    if (saveConfirmOpen) {
      setSaveConfirmOpen(false);
      return true;
    }
    if (saveAsOpen) {
      setSaveAsOpen(false);
      return true;
    }
    if (plcIdeOpen) {
      setPlcIdeOpen(false);
      return true;
    }
    if (videoModalOpen) {
      setVideoModalOpen(false);
      return true;
    }
    if (photoScanOpen) {
      setPhotoScanOpen(false);
      return true;
    }
    if (engineerCalcOpen) {
      setEngineerCalcOpen(false);
      return true;
    }
    if (elecCalcOpen) {
      setElecCalcOpen(false);
      return true;
    }
    if (hvacCalcOpen) {
      setHvacCalcOpen(false);
      return true;
    }
    if (unitConverterOpen) {
      setUnitConverterOpen(false);
      return true;
    }
    if (templatesOpen) {
      setTemplatesOpen(false);
      return true;
    }
    if (exportOpen) {
      setExportOpen(false);
      return true;
    }
    if (bomOpen) {
      setBomOpen(false);
      return true;
    }
    if (guideOpen) {
      setGuideOpen(false);
      return true;
    }
    if (aboutOpen) {
      setAboutOpen(false);
      return true;
    }
    return false;
  }, [
    plcDropPromptComp,
    hardwareModalOpen,
    saveConfirmOpen,
    saveAsOpen,
    plcIdeOpen,
    videoModalOpen,
    photoScanOpen,
    engineerCalcOpen,
    elecCalcOpen,
    hvacCalcOpen,
    unitConverterOpen,
    templatesOpen,
    exportOpen,
    bomOpen,
    guideOpen,
    aboutOpen,
    googlePlayModalOpen,
  ]);

  const plcBackStepRef = useRef<(() => boolean) | null>(null);
  const registerPlcBackStep = useCallback((fn: (() => boolean) | null) => {
    plcBackStepRef.current = fn;
  }, []);

  const { showPressAgainToast, showExitConfirm, confirmExit, cancelExit } = useMobileBackButton({
    closeTopModal,
    stepBackInView: () => {
      if (viewMode === 'plc' && plcBackStepRef.current) {
        return plcBackStepRef.current();
      }
      return false;
    },
    viewMode,
    setViewMode,
    isMobileDrawerOpen:
      typeof window !== 'undefined' && window.innerWidth < 1024
        ? Boolean(menuOpen || libraryOpen || propertiesOpen)
        : false,
    closeMobileDrawers: () => {
      setLibraryOpen(false);
      setPropertiesOpen(false);
      setMenuOpen(false);
    },
    hasSelection: Boolean(selectedComponentId || selectedWireId),
    clearSelection: () => {
      setSelectedComponentId(null);
      setSelectedWireId(null);
    },
  });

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
      if (recTimerRef.current !== null) {
        window.clearInterval(recTimerRef.current);
      }
      if (activeRecorderRef.current) {
        void activeRecorderRef.current.stop().catch(() => {});
        activeRecorderRef.current = null;
      }
      if (recordedVideoUrlRef.current) {
        URL.revokeObjectURL(recordedVideoUrlRef.current);
      }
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

  // Global double-click full-text highlight for all editable inputs and textareas
  useEffect(() => {
    const onDocDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target instanceof HTMLInputElement) {
        const excluded = ['range', 'checkbox', 'radio', 'file', 'button', 'submit', 'color'];
        if (excluded.includes(target.type) || target.disabled || target.readOnly) return;
        requestAnimationFrame(() => {
          target.focus();
          target.select();
        });
      } else if (target instanceof HTMLTextAreaElement && !target.disabled && !target.readOnly) {
        requestAnimationFrame(() => {
          target.focus();
          target.select();
        });
      }
    };
    document.addEventListener('dblclick', onDocDblClick, true);
    return () => document.removeEventListener('dblclick', onDocDblClick, true);
  }, []);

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

  // Auto Sorting Line Ticker (Speed 35 shackles/min)
  useEffect(() => {
    if (!autoSortingActive || !simState.running) return;
    const interval = setInterval(() => {
      const weights = [500, 549, 550, 600, 650, 651, 700, 800, 900, 1000, 1100, 1200, 1300, 1400];
      const w = weights[autoSortWeightIndexRef.current % weights.length];
      autoSortWeightIndexRef.current += 1;

      setSimState((prev) => {
        const plcComp = componentsRef.current.find(
          (c) => c.type === 'plc_s7_1200_ext' || c.props?.plcProgram
        );
        if (!plcComp) return prev;
        const prevAnalog = prev.interactive.plcAnalogInputs ?? {};
        const prevSwitches = prev.interactive.switches ?? {};
        const proxComp = componentsRef.current.find((c) => c.type === 'proximity_sensor');
        const proxId = proxComp?.tag || 'B1';

        return {
          ...prev,
          interactive: {
            ...prev.interactive,
            plcAnalogInputs: {
              ...prevAnalog,
              [plcComp.id]: w,
            },
            switches: {
              ...prevSwitches,
              [proxId]: true,
            },
          },
        };
      });

      setTimeout(() => {
        setSimState((prev) => {
          const proxComp = componentsRef.current.find((c) => c.type === 'proximity_sensor');
          const proxId = proxComp?.tag || 'B1';
          const prevSwitches = prev.interactive.switches ?? {};
          return {
            ...prev,
            interactive: {
              ...prev.interactive,
              switches: {
                ...prevSwitches,
                [proxId]: false,
              },
            },
          };
        });
      }, 400);
    }, 1700); // 35 items per minute (~1.7s per shackle)

    return () => clearInterval(interval);
  }, [autoSortingActive, simState.running]);

  const clearRecordedVideo = useCallback(() => {
    if (recordedVideoUrlRef.current) {
      URL.revokeObjectURL(recordedVideoUrlRef.current);
      recordedVideoUrlRef.current = null;
    }
    setRecordedVideo(null);
    setRecordError(null);
  }, []);

  const handleStopVideoRecording = useCallback(async () => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    const rec = activeRecorderRef.current;
    activeRecorderRef.current = null;
    setIsRecordingVideo(false);
    setRecMicLevel(0);
    if (!rec) return;

    try {
      const result = await rec.stop();
      if (recordedVideoUrlRef.current) {
        URL.revokeObjectURL(recordedVideoUrlRef.current);
      }
      recordedVideoUrlRef.current = result.url;
      setRecordedVideo(result);
      setRecordError(null);
      setVideoModalOpen(true);
    } catch {
      setRecordError('تعذر حفظ ملف الفيديو المسجل؛ يرجى المحاولة مرة أخرى.');
      setVideoModalOpen(true);
    }
  }, []);

  const startSimulation = () => {
    soundEngine.unlock();
    soundEngine.playSwitchSnap(false);
    const fresh = createInitialSimulationState(components, wires);
    const firstTick = stepSimulation(components, wires, { ...fresh, running: true }, 0.01);
    setSimState(firstTick);
  };

  const stopSimulation = () => {
    soundEngine.playSwitchSnap(false);
    setSimState(createInitialSimulationState(components, wires));
    if (activeRecorderRef.current) {
      void handleStopVideoRecording();
    }
  };

  const handleStartVideoRecording = async (opts: {
    recordMic: boolean;
    includeSimAudio: boolean;
    quality: VideoQualityPreset;
  }) => {
    setRecordError(null);
    clearRecordedVideo();

    soundEngine.unlock();

    let micStream: MediaStream | null = null;
    try {
      micStream = await requestExternalMicStream();
    } catch (err) {
      const errName = err instanceof Error ? err.name : '';
      const msg =
        errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
          ? 'تم رفض إذن الميكروفون من المتصفح أو إعدادات الموقع. اضغط على أيقونة القفل/الأذونات بجانب رابط الصفحة واختر "السماح" للميكروفون، حيث أن تشغيل الميكروفون إلزامي لتسجيل الفيديو.'
          : err instanceof Error && err.message
          ? err.message
          : 'تعذر الوصول إلى الميكروفون. تأكد من توصيل الميكروفون والسماح بالوصول إليه من المتصفح لأن تسجيل الصوت إجباري.';
      setRecordError(msg);
      return;
    }

    if (!simStateRef.current.running) {
      startSimulation();
      await new Promise((r) => window.setTimeout(r, 90));
    } else if (opts.includeSimAudio) {
      soundEngine.unlock();
    }

    try {
      const recorder = startSimulationRecording({
        micStream,
        includeSimAudio: opts.includeSimAudio && soundEnabled,
        quality: opts.quality,
        getSnapshot: () => {
          const selId = selectedCompIdRef.current;
          const selComp = selId
            ? componentsRef.current.find((c) => c.id === selId) ?? null
            : null;
          return {
            projectName: projectNameRef.current,
            viewMode: viewModeRef.current,
            darkMode: darkModeRef.current,
            simState: simStateRef.current,
            selectedComponent: selComp,
          };
        },
        onError: (msg) => setRecordError(msg),
      });

      activeRecorderRef.current = recorder;
      setRecHasMic(Boolean(micStream));
      setRecMicMuted(false);
      setRecElapsedMs(0);
      setIsRecordingVideo(true);
      setVideoModalOpen(false);

      if (recTimerRef.current !== null) {
        window.clearInterval(recTimerRef.current);
      }
      recTimerRef.current = window.setInterval(() => {
        if (!activeRecorderRef.current) return;
        setRecElapsedMs(activeRecorderRef.current.getElapsedMs());
        setRecMicLevel(activeRecorderRef.current.getMicLevel());
      }, 120);
    } catch (err) {
      if (micStream) {
        micStream.getTracks().forEach((t) => t.stop());
      }
      setRecordError(
        err instanceof Error ? err.message : 'تعذر بدء تسجيل الفيديو في هذا المتصفح.'
      );
    }
  };

  const handleToggleRecMicMute = () => {
    setRecMicMuted((prev) => {
      const next = !prev;
      activeRecorderRef.current?.setMicMuted(next);
      return next;
    });
  };

  const resetSimulation = () => {
    soundEngine.unlock();
    soundEngine.playSwitchSnap(false);
    const fresh = createInitialSimulationState(components, wires);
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
      if (comp.type === 'selector_switch' || comp.type === 'valve_4_3_hyd') {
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
        const isTripped =
          Boolean(prev.interactive.trippedManual[compId]) ||
          prev.components[compId]?.fault === 'overload_tripped';
        if (isTripped) {
          nextInteractive = {
            ...nextInteractive,
            trippedManual: {
              ...nextInteractive.trippedManual,
              [compId]: false,
            },
            trippedAuto: {
              ...(nextInteractive.trippedAuto ?? {}),
              [compId]: false,
            },
          };
          const nextComponents = {
            ...prev.components,
            [compId]: {
              ...(prev.components[compId] ?? {}),
              fault: undefined,
              thermalLoadPct: 0,
              active: false,
            },
          };
          const nextState = { ...prev, interactive: nextInteractive, components: nextComponents };
          return prev.running
            ? stepSimulation(componentsRef.current, wiresRef.current, nextState, 0.01)
            : nextState;
        } else {
          nextInteractive = {
            ...nextInteractive,
            trippedManual: {
              ...nextInteractive.trippedManual,
              [compId]: true,
            },
          };
        }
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

  const handleSetSelectorPosition = useCallback((compId: string, pos: 0 | 1 | 2) => {
    soundEngine.unlock();
    setSimState((prev) => {
      const nextState: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          selectorPositions: {
            ...prev.interactive.selectorPositions,
            [compId]: pos,
          },
        },
      };
      return prev.running
        ? stepSimulation(componentsRef.current, wiresRef.current, nextState, 0.01)
        : nextState;
    });
  }, []);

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
  const addComponentAt = (type: ComponentType, x: number, y: number, findFree = true) => {
    if (simState.running) return;
    const def = COMPONENT_CATALOG[type];
    pushHistory(components, wires);

    // Auto-spacing: calculate non-overlapping CAD position so components never stack
    const targetPos = findFree
      ? findNonOverlappingPosition(type, x, y, components, { snapEnabled, margin: 40 })
      : { x: snapToGrid(x, snapEnabled), y: snapToGrid(y, snapEnabled) };

    const newComp: CircuitComponent = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      tag: getNextTag(components, def.defaultTagPrefix),
      label: def.nameAr.split(' (')[0],
      x: targetPos.x,
      y: targetPos.y,
      rotation: 0,
      props: { ...def.defaultProps },
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedComponentId(newComp.id);
    setSelectedWireId(null);
    if (
      type === 'plc_cpu' ||
      type === 'plc_s7_1200_ext' ||
      type === 'plc_logo' ||
      type === 'plc_schneider' ||
      type === 'plc_delta' ||
      type === 'plc_ab' ||
      type === 'plc_eaton' ||
      type === 'programming_pc'
    ) {
      if (appSettings.promptOnPlcDrop !== false) {
        setPlcDropPromptComp(newComp);
      }
    }
    return newComp;
  };

  const getCanvasViewportSize = useCallback(
    (libOpen = libraryOpen, propOpen = propertiesOpen, navOpen = menuOpen) => {
      const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const h = typeof window !== 'undefined' ? window.innerHeight : 800;
      const isDesktop = w >= 1024;
      const reservedW = isDesktop
        ? (libOpen ? 288 : 0) + (navOpen ? 224 : 0) + (propOpen ? 320 : 0)
        : 0;
      return {
        vw: Math.max(280, w - reservedW),
        vh: Math.max(260, h - 108),
      };
    },
    [libraryOpen, propertiesOpen, menuOpen]
  );

  const handleAddFromLibrary = (type: ComponentType) => {
    if (simState.running) return;
    const { vw, vh } = getCanvasViewportSize();
    // Center of current viewport in world coordinates
    const baseCx = (vw / 2 - pan.x) / zoom;
    const baseCy = (vh / 2 - pan.y) / zoom;

    // Automatically find a neat, spacious non-overlapping position
    const freePos = findNonOverlappingPosition(type, baseCx, baseCy, components, {
      snapEnabled,
      margin: 40,
    });

    addComponentAt(type, freePos.x, freePos.y, false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setLibraryOpen(false);
    }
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

  const wireEditSnapshotRef = useRef<HistorySnapshot | null>(null);
  const handleUpdateWireWaypoints = useCallback(
    (wireId: string, waypoints: WirePoint[] | undefined) => {
      if (!wireEditSnapshotRef.current) {
        wireEditSnapshotRef.current = {
          components: structuredClone(components),
          wires: structuredClone(wires),
        };
      }
      setWires((prev) =>
        prev.map((w) => (w.id === wireId ? { ...w, waypoints } : w))
      );
    },
    [components, wires]
  );

  const handleCommitWireEdit = useCallback(() => {
    if (wireEditSnapshotRef.current) {
      const snap = wireEditSnapshotRef.current;
      setHistory((prev) => [...prev.slice(-39), snap]);
      setRedoStack([]);
      wireEditSnapshotRef.current = null;
    }
  }, []);

  const handleUpdateWire = useCallback(
    (wireId: string, patch: Partial<CircuitWire>) => {
      if (simState.running) return;
      pushHistory(components, wires);
      setWires((prev) => prev.map((w) => (w.id === wireId ? { ...w, ...patch } : w)));
    },
    [components, wires, simState.running, pushHistory]
  );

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

      // Find spacious non-overlapping position offset from original
      const targetX = orig.x + (def.width || 100) + 40;
      const targetY = orig.y;
      const freePos = findNonOverlappingPosition(orig.type, targetX, targetY, components, {
        rotation: orig.rotation,
        snapEnabled,
        margin: 40,
      });

      const copy: CircuitComponent = {
        ...structuredClone(orig),
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tag: getNextTag(components, def.defaultTagPrefix),
        x: freePos.x,
        y: freePos.y,
      };
      setComponents((prev) => [...prev, copy]);
      setSelectedComponentId(copy.id);
      setSelectedWireId(null);
    },
    [components, wires, simState.running, snapEnabled, pushHistory]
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
      const cFrom = components.find((c) => c.id === fromComponentId);
      const cTo = components.find((c) => c.id === toComponentId);
      const isFluidPort = (comp: CircuitComponent | undefined, termId: string): 'hydraulic' | 'pneumatic' | null => {
        if (!comp) return null;
        if (
          comp.type === 'hydraulic_tank' ||
          comp.type === 'hydraulic_accumulator' ||
          comp.type === 'pressure_relief_valve' ||
          comp.type === 'hydraulic_return_filter' ||
          comp.type === 'hydraulic_motor' ||
          comp.type === 'hydraulic_tilt_cyl' ||
          comp.type === 'hydraulic_sideshift_cyl' ||
          comp.type === 'forklift_mast_forks' ||
          (comp.type === 'hydraulic_pump' && (termId === 'P' || termId === 'T')) ||
          (comp.type === 'valve_4_3_hyd' && (termId === 'A' || termId === 'B' || termId === 'P' || termId === 'T'))
        ) {
          return 'hydraulic';
        }
        if (
          comp.props.medium === 'oil' &&
          (comp.type === 'flow_control_valve' ||
            comp.type === 'check_valve' ||
            comp.type === 'pressure_gauge' ||
            comp.type === 'cylinder_single' ||
            comp.type === 'cylinder_double' ||
            comp.type === 'pressure_switch')
        ) {
          return 'hydraulic';
        }
        if (
          comp.type === 'air_tank' ||
          comp.type === 'frl_unit' ||
          comp.type === 'flow_control_valve' ||
          comp.type === 'check_valve' ||
          comp.type === 'pressure_gauge' ||
          comp.type === 'cylinder_single' ||
          comp.type === 'cylinder_double' ||
          comp.type === 'valve_manual' ||
          (comp.type === 'air_compressor' && termId === 'P') ||
          (comp.type === 'pressure_switch' && termId === 'P') ||
          ((comp.type === 'valve_3_2_sol' || comp.type === 'valve_5_2_sol' || comp.type === 'valve_5_2_dbl') &&
            (termId === 'A' || termId === 'B' || termId === 'P' || termId === 'R'))
        ) {
          return 'pneumatic';
        }
        return null;
      };
      const f1 = isFluidPort(cFrom, fromTerminalId);
      const f2 = isFluidPort(cTo, toTerminalId);
      if (f1 === 'hydraulic' || f2 === 'hydraulic') chosenType = 'hydraulic';
      else if (f1 === 'pneumatic' || f2 === 'pneumatic') chosenType = 'pneumatic';
      else if (fromTerminalId === 'L1' || toTerminalId === 'L1') chosenType = 'L1';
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
      color: activeWireColor,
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

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (simState.running) {
          stopSimulation();
        } else {
          startSimulation();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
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
      } else if (
        selectedWireId &&
        !simState.running &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
      ) {
        const targetWire = wires.find((w) => w.id === selectedWireId);
        if (!targetWire) return;
        const compMap = new Map(components.map((c) => [c.id, c]));
        const pts = getWirePoints(targetWire, compMap);
        if (pts.length < 2) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 20;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        const wantHoriz = dy !== 0;

        let bestIdx = -1;
        let bestLen = -1;
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          const isHoriz = Math.abs(a.y - b.y) <= Math.abs(a.x - b.x);
          if (isHoriz === wantHoriz) {
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            if (len > bestLen) {
              bestLen = len;
              bestIdx = i;
            }
          }
        }
        if (bestIdx === -1) return;

        const segA = pts[bestIdx];
        const nextPts = shiftWireSegment(
          pts,
          bestIdx,
          { x: segA.x + dx, y: segA.y + dy },
          !e.shiftKey && snapEnabled
        );
        pushHistory(components, wires);
        setWires((prev) =>
          prev.map((w) =>
            w.id === selectedWireId ? { ...w, waypoints: waypointsFromPoints(nextPts) } : w
          )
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
    selectedWireId,
    snapEnabled,
    simState.running,
    components,
    wires,
    pushHistory,
  ]);

  // Fit Schematic to Viewport
  const handleFitView = useCallback(() => {
    if (components.length === 0) {
      setZoom(1);
      setPan({ x: 40, y: 40 });
      return;
    }
    const b = computeSchematicBounds(components, wires);
    const { vw, vh } = getCanvasViewportSize();
    const nextZoom = Math.min(1.4, Math.max(0.35, Math.min(vw / b.width, vh / b.height) * 0.9));
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round((vw - b.width * nextZoom) / 2 - b.minX * nextZoom),
      y: Math.round((vh - b.height * nextZoom) / 2 - b.minY * nextZoom),
    });
  }, [components, wires, getCanvasViewportSize]);

  // Fit initial template on first mount for any screen size (especially phones/tablets)
  const didInitialFitRef = useRef(false);
  useEffect(() => {
    if (didInitialFitRef.current) return;
    didInitialFitRef.current = true;
    const b = computeSchematicBounds(componentsRef.current, wiresRef.current);
    const { vw, vh } = getCanvasViewportSize();
    const z = Math.min(1.15, Math.max(0.35, Math.min(vw / b.width, vh / b.height) * 0.9));
    setZoom(Number(z.toFixed(2)));
    setPan({
      x: Math.round((vw - b.width * z) / 2 - b.minX * z),
      y: Math.round((vh - b.height * z) / 2 - b.minY * z),
    });
  }, [getCanvasViewportSize]);

  const handleNewDiagramClick = () => {
    if (components.length > 0 || wires.length > 0) {
      setSaveConfirmOpen(true);
    } else {
      loadCircuit('مخطط كهربائي جديد', authorName, [], []);
    }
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
    setSimState(createInitialSimulationState(clonedComps, clonedWires));
    setTimeout(() => {
      const b = computeSchematicBounds(clonedComps, clonedWires);
      const { vw, vh } = getCanvasViewportSize();
      const z = Math.min(1.15, Math.max(0.35, Math.min(vw / b.width, vh / b.height) * 0.9));
      setZoom(Number(z.toFixed(2)));
      setPan({
        x: Math.round((vw - b.width * z) / 2 - b.minX * z),
        y: Math.round((vh - b.height * z) / 2 - b.minY * z),
      });
    }, 20);
  };

  const handleApplyAnalyzedPhoto = (
    result: AnalyzedSchematicResult,
    bg: TracingBackgroundPayload | null
  ) => {
    loadCircuit(result.titleAr, authorName, result.components, result.wires);
    if (bg) {
      const b = computeSchematicBounds(result.components, result.wires);
      const scale = Math.min(b.width / Math.max(1, bg.width), b.height / Math.max(1, bg.height));
      setTracingBg({
        dataUrl: bg.dataUrl,
        width: bg.width,
        height: bg.height,
        opacity: 0.24,
        scale: Number(scale.toFixed(2)) || 0.75,
        offsetX: b.minX,
        offsetY: b.minY,
      });
      setTracingVisible(true);
    } else {
      setTracingBg(null);
    }
  };

  const handleUseTracingOnly = (bg: TracingBackgroundPayload) => {
    const targetWidth = 900;
    const scale = Math.min(1.5, Math.max(0.35, targetWidth / Math.max(1, bg.width)));
    setTracingBg({
      dataUrl: bg.dataUrl,
      width: bg.width,
      height: bg.height,
      opacity: 0.45,
      scale: Number(scale.toFixed(2)),
      offsetX: 80,
      offsetY: 60,
    });
    setTracingVisible(true);
    setViewMode('2d');
    const { vw, vh } = getCanvasViewportSize();
    const imgW = bg.width * scale;
    const imgH = bg.height * scale;
    const z = Math.min(1.1, Math.max(0.35, Math.min(vw / imgW, vh / imgH) * 0.85));
    setZoom(Number(z.toFixed(2)));
    setPan({
      x: Math.round((vw - imgW * z) / 2 - 80 * z),
      y: Math.round((vh - imgH * z) / 2 - 60 * z),
    });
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

  const handleSaveAsProjectLocal = (customName: string) => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    setProjectName(trimmed);
    const proj: CircuitProject = {
      id: `proj_${Date.now()}`,
      name: trimmed,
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
      // ignore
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

  const handleOpenPlcIde = useCallback(
    (compId?: string) => {
      let targetId = compId;
      if (!targetId && selectedComponent && (
        selectedComponent.type === 'plc_cpu' ||
        selectedComponent.type === 'plc_s7_1200_ext' ||
        selectedComponent.type === 'plc_logo' ||
        selectedComponent.type === 'plc_schneider' ||
        selectedComponent.type === 'plc_delta' ||
        selectedComponent.type === 'plc_ab' ||
        selectedComponent.type === 'plc_eaton' ||
        selectedComponent.type === 'programming_pc' ||
        selectedComponent.type === 'hmi_touch'
      )) {
        targetId = selectedComponent.id;
      }
      if (!targetId) {
        const plcComp = components.find(
          (c) =>
            c.type === 'plc_cpu' ||
            c.type === 'plc_s7_1200_ext' ||
            c.type === 'plc_logo' ||
            c.type === 'plc_schneider' ||
            c.type === 'plc_delta' ||
            c.type === 'plc_ab' ||
            c.type === 'plc_eaton' ||
            c.type === 'programming_pc'
        );
        if (plcComp) {
          targetId = plcComp.id;
        } else {
          const newPlc = addComponentAt('plc_cpu', 400, 260);
          if (newPlc) targetId = newPlc.id;
        }
      }
      if (targetId) {
        setPlcIdeCompId(targetId);
        setSelectedComponentId(targetId);
      }
      setViewMode('plc');
    },
    [components, selectedComponent, addComponentAt]
  );

  const handleUpdatePlcProgram = useCallback(
    (compId: string, prog: PlcProgram, brand?: PlcBrandId) => {
      setComponents((prev) =>
        prev.map((c) =>
          c.id === compId
            ? {
                ...c,
                props: {
                  ...c.props,
                  plcProgram: prog,
                  ...(brand ? { plcBrand: brand } : {}),
                },
              }
            : c
        )
      );
    },
    []
  );

  const handleToggleHmiBit = useCallback((bit: string) => {
    soundEngine.unlock();
    setSimState((prev) => {
      const curr = Boolean(prev.interactive.hmiBits?.[bit]);
      const nextInteractive = {
        ...prev.interactive,
        hmiBits: {
          ...prev.interactive.hmiBits,
          [bit]: !curr,
        },
      };
      const next = { ...prev, interactive: nextInteractive };
      return prev.running
        ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.02)
        : next;
    });
  }, []);

  const handleTogglePlcRunMode = useCallback((compId: string) => {
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id === compId) {
          const isRun = c.props.runMode !== false && c.props.runMode !== 'stop';
          return {
            ...c,
            props: {
              ...c.props,
              runMode: isRun ? 'stop' : 'run',
            },
          };
        }
        return c;
      })
    );
  }, []);

  const handleToggleForcedPlcInput = useCallback((plcId: string, channelKey: string) => {
    soundEngine.unlock();
    setSimState((prev) => {
      const prevMap = prev.interactive.plcForcedInputs ?? {};
      const plcMap = prevMap[plcId] ?? {};
      const nextPlcMap = { ...plcMap, [channelKey]: !plcMap[channelKey] };
      const next: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          plcForcedInputs: {
            ...prevMap,
            [plcId]: nextPlcMap,
          },
        },
      };
      return prev.running
        ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.02)
        : next;
    });
  }, []);

  const handleSetPlcAnalog = useCallback((plcId: string, value: number) => {
    setSimState((prev) => {
      const prevAnalog = prev.interactive.plcAnalogInputs ?? {};
      const next: SimulationState = {
        ...prev,
        interactive: {
          ...prev.interactive,
          plcAnalogInputs: {
            ...prevAnalog,
            [plcId]: value,
          },
        },
      };
      return prev.running
        ? stepSimulation(componentsRef.current, wiresRef.current, next, 0.02)
        : next;
    });
  }, []);

  const handleUpdateComponentBrand = useCallback((compId: string, brand: PlcBrandId) => {
    setComponents((prev) =>
      prev.map((c) =>
        c.id === compId
          ? {
              ...c,
              props: {
                ...c.props,
                plcBrand: brand,
              },
            }
          : c
      )
    );
  }, []);

  const handleAutoPowerPlc = useCallback(
    (plcId: string) => {
      const currComps = componentsRef.current;
      const currWires = wiresRef.current;
      const plcComp = currComps.find((c) => c.id === plcId);
      if (!plcComp) return;

      let psu = currComps.find((c) => c.type === 'supply_dc24');
      let nextComps = currComps;
      if (!psu) {
        const def = COMPONENT_CATALOG['supply_dc24'];
        const freePos = findNonOverlappingPosition(
          'supply_dc24',
          Math.max(100, plcComp.x - 180),
          Math.max(100, plcComp.y - 120),
          currComps,
          { snapEnabled, margin: 40 }
        );
        psu = {
          id: `c_psu_${Date.now()}`,
          type: 'supply_dc24',
          tag: getNextTag(currComps, def.defaultTagPrefix),
          label: def.nameAr.split(' (')[0],
          x: freePos.x,
          y: freePos.y,
          rotation: 0,
          props: { ...def.defaultProps },
        };
        nextComps = [...currComps, psu];
      }

      const addWireIfMissing = (
        list: CircuitWire[],
        fromCompId: string,
        fromTerm: string,
        toCompId: string,
        toTerm: string,
        color: string
      ): CircuitWire[] => {
        const exists = list.some(
          (w) =>
            (w.fromComponentId === fromCompId &&
              w.fromTerminalId === fromTerm &&
              w.toComponentId === toCompId &&
              w.toTerminalId === toTerm) ||
            (w.fromComponentId === toCompId &&
              w.fromTerminalId === toTerm &&
              w.toComponentId === fromCompId &&
              w.toTerminalId === fromTerm)
        );
        if (exists) return list;
        return [
          ...list,
          {
            id: `w_auto_${Date.now()}_${list.length}_${Math.random().toString(36).slice(2, 5)}`,
            fromComponentId: fromCompId,
            fromTerminalId: fromTerm,
            toComponentId: toCompId,
            toTerminalId: toTerm,
            color,
            wireType: 'control',
          },
        ];
      };

      let nextWires = addWireIfMissing(currWires, psu.id, 'P24', plcComp.id, 'L+', '#dc2626');
      nextWires = addWireIfMissing(nextWires, psu.id, 'P24', plcComp.id, '1L', '#dc2626');
      nextWires = addWireIfMissing(nextWires, psu.id, 'N24', plcComp.id, 'M', '#2563eb');

      pushHistory(currComps, currWires);
      setComponents(nextComps);
      setWires(nextWires);
      setSimState((prev) =>
        prev.running ? stepSimulation(nextComps, nextWires, prev, 0.02) : prev
      );
    },
    [pushHistory, snapEnabled]
  );

  const toggleLibraryDrawer = () => {
    setLibraryOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
        setPropertiesOpen(false);
        setMenuOpen(false);
      }
      return next;
    });
  };

  const toggleMenuDrawer = () => {
    setMenuOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
        setLibraryOpen(false);
        setPropertiesOpen(false);
      }
      return next;
    });
  };

  const togglePropertiesDrawer = () => {
    setPropertiesOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined' && window.innerWidth < 1024) {
        setLibraryOpen(false);
        setMenuOpen(false);
      }
      return next;
    });
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar: App Brand + Active Project & Connection Status on right + File/Export Actions on left */}
      <header className="no-print relative z-40 h-14 shrink-0 px-2.5 sm:px-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 lg:gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            title="دائرة عبدالقاهر — حول التطبيق"
            className="flex items-center gap-2 shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <AppLogo size="sm" />
          </button>

          <span className="hidden md:inline-block h-5 w-px bg-slate-200 dark:bg-slate-700" />

          <div className="hidden md:flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate max-w-[180px] lg:max-w-[240px]">
              {projectName}
            </span>
            {(() => {
              const isOnline = appSettings.hardwareConnected;
              const isSim = simState.running && !isOnline;
              return (
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border shrink-0 ${
                    isOnline
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-600'
                      : isSim
                      ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOnline
                        ? 'bg-emerald-500 animate-ping'
                        : isSim
                        ? 'bg-sky-500 animate-pulse'
                        : 'bg-slate-400'
                    }`}
                  />
                  {isOnline ? 'ONLINE' : isSim ? 'SIMULATION' : 'OFFLINE'}
                </span>
              );
            })()}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleNewDiagramClick}
            title="إنشاء مخطط جديد فارغ"
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/80 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 font-semibold cursor-pointer shadow-xs text-xs"
          >
            <span className="text-sm font-bold leading-none">+</span>
            <span className="hidden sm:inline">مخطط جديد</span>
          </button>
          <button
            type="button"
            onClick={handleSaveProjectLocal}
            title="حفظ المخطط الحالي"
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 font-semibold cursor-pointer text-xs"
          >
            حفظ
          </button>
          <button
            type="button"
            onClick={() => {
              setSaveAsName(projectName || 'مخطط جديد');
              setSaveAsOpen(true);
            }}
            title="حفظ المخطط باسم جديد"
            className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-300 dark:border-sky-700/80 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors whitespace-nowrap shrink-0 font-semibold cursor-pointer text-xs"
          >
            حفظ باسم
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">تصدير</span>
          </button>
          <PWAInstallButton />
        </div>
      </header>

      {/* Secondary Workspace CAD Toolbar */}
      <div className="no-print no-scrollbar min-h-11 shrink-0 px-2.5 sm:px-3 py-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between gap-3 sm:gap-4 overflow-x-auto">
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

          <button
            type="button"
            onClick={() => {
              if (isRecordingVideo) {
                void handleStopVideoRecording();
              } else {
                setRecordError(null);
                setVideoModalOpen(true);
              }
            }}
            title={
              isRecordingVideo
                ? 'إيقاف تسجيل الفيديو ومعاينته'
                : 'تسجيل فيديو المحاكاة مع الصوت الخارجي (الميكروفون) حتى إيقاف المحاكاة'
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isRecordingVideo
                ? 'border-red-500 bg-red-600 text-white hover:bg-red-700'
                : 'border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/35 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isRecordingVideo ? 'إيقاف وحفظ الفيديو' : 'تسجيل فيديو'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPhotoScanOpen(true)}
            disabled={simState.running}
            title="تصوير أو رفع صورة رسمة لتحويلها لمخطط قابل للمحاكاة"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تصوير رسمة</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenPlcIde()}
            title="فتح بيئة برمجة الـ PLC بجميع اللغات الثلاث (LAD سلمي / FBD كتل / ST نص مهيكل)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 transition-all whitespace-nowrap shrink-0 shadow-xs cursor-pointer group"
          >
            <Cpu className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 group-hover:scale-110 transition-transform" />
            <span className="hidden sm:inline">برمجة PLC</span>
            <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-sky-200 dark:bg-sky-800 text-sky-800 dark:text-sky-200 font-bold">
              LAD / FBD / ST
            </span>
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
                { id: 'pneumatic', label: 'هواء', dot: 'bg-cyan-500' },
                { id: 'hydraulic', label: 'هيدروليك', dot: 'bg-orange-600' },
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
            <button
              type="button"
              onClick={() => setViewMode('plc')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'plc'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              بيئة PLC واللادر
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-400/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            الدوائر الجاهزة
          </button>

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
            onClick={() => setZoom((z) => Math.max(0.15, Number((z - 0.1).toFixed(2))))}
            disabled={viewMode !== '2d'}
            title="تصغير"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums px-1 text-slate-600 dark:text-slate-300 w-11 text-center">
            {viewMode === '3d' ? '3D' : viewMode === 'plc' ? 'PLC' : `${Math.round(zoom * 100)}%`}
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))}
            disabled={viewMode !== '2d'}
            title="تكبير"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            disabled={viewMode !== '2d'}
            title="ملاءمة المخطط للشاشة"
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-35 text-slate-700 dark:text-slate-200"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            disabled={viewMode !== '2d'}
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
                onClick={toggleLibraryDrawer}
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
                onClick={toggleMenuDrawer}
                title={menuOpen ? 'طيّ القائمة والأدوات (إخفاء)' : 'توسيع القائمة والأدوات (إظهار)'}
                className={`p-1.5 rounded transition-colors text-xs flex items-center gap-1 cursor-pointer ${
                  menuOpen
                    ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePropertiesDrawer}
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

      {/* Main CAD Workspace (2D 3-Pane Editor OR 3D Cabinet Viewport OR PLC Ladder IDE) */}
      <main className="no-print flex-1 flex overflow-hidden relative">
        {viewMode === 'plc' ? (
          <PlcWorkspaceView
            projectName={projectName}
            authorName={authorName}
            onProjectMetaChange={(n, a) => {
              setProjectName(n);
              setAuthorName(a);
            }}
            onRegisterBackStep={registerPlcBackStep}
            components={components}
            wires={wires}
            simState={simState}
            initialCompId={plcIdeCompId || selectedComponent?.id}
            splitCanvas={{
              tool,
              componentStyle,
              activeWireType,
              activeWireColor,
              selectedComponentId,
              selectedWireId,
              snapEnabled,
              onToolChange: setTool,
              onChangeComponentStyle: setComponentStyle,
              onSelectComponent: (id) => {
                setSelectedComponentId(id);
                if (id) setSelectedWireId(null);
              },
              onSelectWire: (id) => {
                setSelectedWireId(id);
                if (id) setSelectedComponentId(null);
              },
              onMoveComponent: handleMoveComponent,
              onCommitComponentMove: handleCommitMove,
              onRotateComponent: handleRotateComponent,
              onDuplicateComponent: handleDuplicateComponent,
              onDeleteSelected: handleDeleteSelected,
              onDropNewComponent: addComponentAt,
              onAddWire: handleAddWire,
              onUpdateWireWaypoints: handleUpdateWireWaypoints,
              onCommitWireEdit: handleCommitWireEdit,
              onSetSelectorPosition: handleSetSelectorPosition,
              onUpdateComponent: handleUpdateComponent,
              onOpenPlcIde: handleOpenPlcIde,
            }}
            onStartSim={startSimulation}
            onStopSim={stopSimulation}
            onResetSim={resetSimulation}
            onUpdatePlcProgram={handleUpdatePlcProgram}
            onUpdateComponentBrand={handleUpdateComponentBrand}
            onTogglePlcRunMode={handleTogglePlcRunMode}
            onToggleHmiBit={handleToggleHmiBit}
            onToggleForcedInput={handleToggleForcedPlcInput}
            onSetPlcAnalog={handleSetPlcAnalog}
            onInteractivePress={handleInteractivePress}
            onInteractiveToggle={handleInteractiveToggle}
            onSelectTemplate={(tpl) =>
              loadCircuit(tpl.titleAr, authorName, tpl.components, tpl.wires)
            }
            onAddPlcComponent={(t) => addComponentAt(t, 440, 220)}
            onAutoPowerPlc={handleAutoPowerPlc}
            onSwitchTo2d={() => setViewMode('2d')}
            onOpenHardwareModal={() => setHardwareModalOpen(true)}
          />
        ) : viewMode === '3d' ? (
          <div className="relative flex-1 h-full overflow-hidden">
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
            <ForkliftCabinHUD
              components={components}
              simState={simState}
              viewMode="3d"
              onSetSelectorPosition={handleSetSelectorPosition}
              onInteractiveToggle={handleInteractiveToggle}
            />
            {/* Fixed On-Screen Primary Floating Action Dock */}
            <FloatingControlDock
              simRunning={simState.running}
              onStartSim={startSimulation}
              onStopSim={stopSimulation}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onDelete={handleDeleteSelected}
              canUndo={!simState.running && history.length > 0}
              canRedo={!simState.running && redoStack.length > 0}
              canDelete={!simState.running && Boolean(selectedComponentId || selectedWireId)}
              undoCount={history.length}
              redoCount={redoStack.length}
              selectedTag={selectedComponent?.tag}
              selectedLabel={selectedComponent?.label}
              isWireSelected={Boolean(selectedWireId)}
              tool={tool}
              onToolChange={(t) => setTool(t)}
              activeWireType={activeWireType}
              activeWireColor={activeWireColor}
              onSelectWireColor={(color, wType) => {
                setActiveWireColor(color);
                setActiveWireType(wType);
                if (selectedWireId) {
                  pushHistory(components, wires);
                  setWires((prev) =>
                    prev.map((w) => (w.id === selectedWireId ? { ...w, color, wireType: wType } : w))
                  );
                }
              }}
            />
          </div>
        ) : (
          <>
            {/* Mobile/Tablet Backdrop when a drawer is open (< lg) */}
            {(libraryOpen || menuOpen || propertiesOpen) && (
              <div
                onClick={() => {
                  setLibraryOpen(false);
                  setMenuOpen(false);
                  setPropertiesOpen(false);
                }}
                className="lg:hidden absolute inset-0 z-30 bg-slate-950/35"
              />
            )}

            {/* Library Panel (Right sidebar in RTL; overlay drawer on < lg, inline on lg+) */}
            <div
              className={`shrink-0 flex transition-all duration-300 ease-in-out ${
                libraryOpen
                  ? 'absolute inset-y-0 right-0 z-40 w-[min(86vw,18rem)] shadow-2xl lg:shadow-none lg:static lg:z-auto lg:w-72'
                  : 'relative w-0'
              }`}
            >
              <div
                className={`w-[min(86vw,18rem)] lg:w-72 h-full flex flex-col overflow-hidden transition-opacity duration-200 ${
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

              {/* Edge Arrow Collapse Button (Visible when Library is OPEN and Side Menu is collapsed) */}
              {libraryOpen && !menuOpen && (
                <button
                  type="button"
                  onClick={() => setLibraryOpen(false)}
                  title="طيّ مكتبة القطع (سهم بطرف القائمة)"
                  className="absolute top-1/3 -translate-y-1/2 left-0 -translate-x-1/2 z-40 w-6 h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:w-7 hover:text-sky-600 dark:hover:text-sky-400 group cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 group-hover:scale-125 transition-transform" />
                </button>
              )}
            </div>

            {/* Side Menu Panel (Directly beside LibraryPanel with matching collapse/expand mechanism) */}
            <div
              className={`shrink-0 flex transition-all duration-300 ease-in-out ${
                menuOpen
                  ? 'absolute inset-y-0 right-0 z-40 w-[min(86vw,16rem)] shadow-2xl lg:shadow-none lg:static lg:z-auto lg:w-56'
                  : 'relative w-0'
              }`}
            >
              <div
                className={`w-[min(86vw,16rem)] lg:w-56 h-full flex flex-col overflow-hidden transition-opacity duration-200 ${
                  menuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <SideMenuPanel
                  onCollapse={() => setMenuOpen(false)}
                  onOpenPhotoScan={() => setPhotoScanOpen(true)}
                  onOpenVideoRecord={() => {
                    setRecordError(null);
                    setVideoModalOpen(true);
                  }}
                  onOpenTemplates={() => setTemplatesOpen(true)}
                  onOpenElecCalc={() => setElecCalcOpen(true)}
                  onOpenHvacCalc={() => setHvacCalcOpen(true)}
                  onOpenUnitConverter={() => setUnitConverterOpen(true)}
                  onOpenEngineerCalc={() => setEngineerCalcOpen(true)}
                  onOpenBom={() => setBomOpen(true)}
                  onOpenGuide={() => setGuideOpen(true)}
                  onOpenAbout={() => setAboutOpen(true)}
                  onOpenPlcIde={handleOpenPlcIde}
                />
              </div>

              {/* Edge Arrow Collapse Button (Visible when Side Menu is OPEN) */}
              {menuOpen && (
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  title="طيّ القائمة الجانبية (سهم بطرف القائمة)"
                  className="absolute top-1/2 -translate-y-1/2 left-0 -translate-x-1/2 z-40 w-6 h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:w-7 hover:text-sky-600 dark:hover:text-sky-400 group cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 group-hover:scale-125 transition-transform" />
                </button>
              )}
            </div>

            <div className="relative flex-1 h-full flex overflow-hidden">
              {/* Edge Arrow Expand Tabs (Visible cleanly stacked on right canvas edge when Library or Menu is collapsed) */}
              {(!libraryOpen || !menuOpen) && (
                <div className="no-print absolute top-1/2 -translate-y-1/2 right-0 z-20 flex flex-col gap-2">
                  {!libraryOpen && (
                    <button
                      type="button"
                      onClick={toggleLibraryDrawer}
                      title="توسيع مكتبة القطع (سهم بطرف القائمة)"
                      className="h-24 w-7 bg-white dark:bg-slate-900 border-l border-y border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex flex-col items-center justify-center gap-1.5 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all hover:w-8 group cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-sky-600 dark:text-sky-400 group-hover:scale-125 transition-transform" />
                      <span className="[writing-mode:vertical-rl] text-[10px] font-medium tracking-wider text-slate-600 dark:text-slate-300 group-hover:text-sky-600">
                        مكتبة القطع
                      </span>
                    </button>
                  )}
                  {!menuOpen && (
                    <button
                      type="button"
                      onClick={toggleMenuDrawer}
                      title="توسيع القائمة والأدوات (سهم بطرف القائمة)"
                      className="h-24 w-7 bg-white dark:bg-slate-900 border-l border-y border-slate-300 dark:border-slate-700 rounded-l-md shadow-md flex flex-col items-center justify-center gap-1.5 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all hover:w-8 group cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-sky-600 dark:text-sky-400 group-hover:scale-125 transition-transform" />
                      <span className="[writing-mode:vertical-rl] text-[10px] font-medium tracking-wider text-slate-600 dark:text-slate-300 group-hover:text-sky-600">
                        القائمة
                      </span>
                    </button>
                  )}
                </div>
              )}
              <SchematicCanvas
                components={components}
                wires={wires}
                simState={simState}
                tracingBg={tracingVisible ? tracingBg : null}
                tool={tool}
                componentStyle={componentStyle}
                activeWireType={activeWireType}
                activeWireColor={activeWireColor}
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
                onUpdateWireWaypoints={handleUpdateWireWaypoints}
                onCommitWireEdit={handleCommitWireEdit}
                onInteractivePress={handleInteractivePress}
                onInteractiveToggle={handleInteractiveToggle}
                onSetSelectorPosition={handleSetSelectorPosition}
                onUpdateComponent={handleUpdateComponent}
                onOpenPlcIde={handleOpenPlcIde}
              />
              <ForkliftCabinHUD
                components={components}
                simState={simState}
                viewMode="2d"
                onSetSelectorPosition={handleSetSelectorPosition}
                onInteractiveToggle={handleInteractiveToggle}
              />

              {/* Auto Sorting Line & Load Cell Weight Slider Floating Control Bar */}
              {components.some((c) => c.type === 'load_cell') &&
                components.some((c) => c.type === 'plc_s7_1200_ext' || c.props?.plcProgram) &&
                (() => {
                const plcComp = components.find((c) => c.type === 'plc_s7_1200_ext' || c.props?.plcProgram);
                const plcId = plcComp?.id || '';
                const currentWeight = plcComp ? (simState.interactive.plcAnalogInputs?.[plcId] ?? plcComp.props.initialAnalog ?? 600) : 600;
                return (
                  <div className="no-print absolute top-2.5 left-3 z-20 flex flex-wrap items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-900/95 border border-sky-500/40 shadow-xl text-xs text-white">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${autoSortingActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                      <span className="font-bold">خط الفرز (35 معلق/دقيقة)</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAutoSortingActive((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg font-semibold text-xs transition-all cursor-pointer ${
                        autoSortingActive
                          ? 'bg-rose-600 hover:bg-rose-500 text-white shadow'
                          : 'bg-sky-600 hover:bg-sky-500 text-white shadow'
                      }`}
                    >
                      {autoSortingActive ? 'إيقاف الفرز التلقائي' : 'تشغيل تلقائي ⚡'}
                    </button>

                    <div className="flex items-center gap-2 border-r border-slate-700 pr-3">
                      <span className="text-slate-300 font-medium">سحاب خلية الوزن (AI0):</span>
                      <input
                        type="range"
                        min={400}
                        max={1500}
                        step={10}
                        value={currentWeight}
                        onChange={(e) => {
                          if (plcId) handleSetPlcAnalog(plcId, Number(e.target.value));
                        }}
                        className="w-28 accent-sky-500 cursor-pointer"
                      />
                      <span className="font-mono font-bold text-sky-400 min-w-12 text-right">{Math.round(currentWeight)}g</span>
                    </div>
                  </div>
                );
              })()}

              {/* Tracing Photo Underlay Floating Control Bar */}
              {tracingBg && (
                <div className="no-print absolute top-2.5 right-3 z-20 flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-300 dark:border-slate-700 shadow-md text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTracingVisible((v) => !v)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium cursor-pointer"
                  >
                    {tracingVisible ? <Eye className="w-3.5 h-3.5 text-sky-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    {tracingVisible ? 'الصورة المرجعية' : 'مخفية'}
                  </button>
                  <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <span>شفافية</span>
                    <input
                      type="range"
                      min={0.1}
                      max={0.85}
                      step={0.05}
                      value={tracingBg.opacity}
                      onChange={(e) =>
                        setTracingBg((prev) =>
                          prev ? { ...prev, opacity: Number(e.target.value) } : null
                        )
                      }
                      className="w-16 accent-sky-600"
                    />
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setTracingBg((prev) =>
                          prev ? { ...prev, scale: Math.max(0.2, Number((prev.scale - 0.1).toFixed(2))) } : null
                        )
                      }
                      title="تصغير الصورة المرجعية"
                      className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTracingBg((prev) =>
                          prev ? { ...prev, scale: Math.min(3, Number((prev.scale + 0.1).toFixed(2))) } : null
                        )
                      }
                      title="تكبير الصورة المرجعية"
                      className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTracingBg(null)}
                    title="إزالة الصورة المرجعية"
                    className="p-0.5 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Fixed On-Screen Primary Floating Action Dock (Always Visible & Pinned) */}
              <FloatingControlDock
                simRunning={simState.running}
                onStartSim={startSimulation}
                onStopSim={stopSimulation}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onDelete={handleDeleteSelected}
                canUndo={!simState.running && history.length > 0}
                canRedo={!simState.running && redoStack.length > 0}
                canDelete={!simState.running && Boolean(selectedComponentId || selectedWireId)}
                undoCount={history.length}
                redoCount={redoStack.length}
                selectedTag={selectedComponent?.tag}
                selectedLabel={selectedComponent?.label}
                isWireSelected={Boolean(selectedWireId)}
                tool={tool}
                onToolChange={(t) => setTool(t)}
                activeWireType={activeWireType}
                activeWireColor={activeWireColor}
                onSelectWireColor={(color, wType) => {
                  setActiveWireColor(color);
                  setActiveWireType(wType);
                  if (selectedWireId) {
                    pushHistory(components, wires);
                    setWires((prev) =>
                      prev.map((w) => (w.id === selectedWireId ? { ...w, color, wireType: wType } : w))
                    );
                  }
                }}
              />
            </div>

            {/* Properties Panel (Left sidebar in RTL; overlay drawer on < lg, inline on lg+) */}
            <div
              className={`shrink-0 flex transition-all duration-300 ease-in-out ${
                propertiesOpen
                  ? 'absolute inset-y-0 left-0 z-40 w-[min(88vw,20rem)] shadow-2xl lg:shadow-none lg:static lg:z-auto lg:w-80'
                  : 'relative w-0'
              }`}
            >
              <div
                className={`w-[min(88vw,20rem)] lg:w-80 h-full flex flex-col overflow-hidden transition-opacity duration-200 ${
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
                  onUpdateWire={handleUpdateWire}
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
                  onOpenPlcIde={handleOpenPlcIde}
                  onToggleHmiBit={handleToggleHmiBit}
                  onSetPlcAnalog={handleSetPlcAnalog}
                  onOpenHardwareModal={() => setHardwareModalOpen(true)}
                  onOpenGooglePlayModal={() => setGooglePlayModalOpen(true)}
                />
              </div>

              {/* Edge Arrow Collapse Button (Visible when Properties is OPEN) */}
              {propertiesOpen && (
                <button
                  type="button"
                  onClick={() => setPropertiesOpen(false)}
                  title="طيّ لوحة الخصائص (سهم بطرف القائمة)"
                  className="absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 z-40 w-6 h-12 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-r-md shadow-md flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:w-7 hover:text-sky-600 dark:hover:text-sky-400 group cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 group-hover:scale-125 transition-transform" />
                </button>
              )}
            </div>

            {/* Edge Arrow Expand Button (Visible when Properties is COLLAPSED) */}
            {!propertiesOpen && (
              <button
                type="button"
                onClick={togglePropertiesDrawer}
                title="توسيع لوحة الخصائص (سهم بطرف القائمة)"
                className="absolute top-1/2 -translate-y-1/2 left-0 z-20 h-24 w-7 bg-white dark:bg-slate-900 border-r border-y border-slate-300 dark:border-slate-700 rounded-r-md shadow-md flex flex-col items-center justify-center gap-1.5 hover:bg-sky-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-all hover:w-8 group cursor-pointer"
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
        onChangeComponentStyle={setComponentStyle}
        onOpenVideoRecord={() => {
          setRecordError(null);
          setVideoModalOpen(true);
        }}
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
      <ElectricianCalculatorModal open={elecCalcOpen} onClose={() => setElecCalcOpen(false)} />
      <UnitConverterModal open={unitConverterOpen} onClose={() => setUnitConverterOpen(false)} />
      <EngineerGeometryCalculatorModal open={engineerCalcOpen} onClose={() => setEngineerCalcOpen(false)} />
      <PhotoScanModal
        open={photoScanOpen}
        onClose={() => setPhotoScanOpen(false)}
        onApplyAnalyzed={handleApplyAnalyzedPhoto}
        onUseTracingOnly={handleUseTracingOnly}
      />
      <VideoRecordModal
        open={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        projectName={projectName}
        simRunning={simState.running}
        recordedVideo={recordedVideo}
        onClearRecordedVideo={clearRecordedVideo}
        onStartRecording={handleStartVideoRecording}
        errorMsg={recordError}
      />
      {isRecordingVideo && (
        <RecordingStatusBar
          elapsedMs={recElapsedMs}
          hasMic={recHasMic}
          micMuted={recMicMuted}
          micLevel={recMicLevel}
          onToggleMute={handleToggleRecMicMute}
          onStopRecording={() => void handleStopVideoRecording()}
        />
      )}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <PlcIdeModal
        isOpen={plcIdeOpen}
        onClose={() => setPlcIdeOpen(false)}
        components={components}
        initialCompId={plcIdeCompId || selectedComponent?.id}
        simState={simState}
        onUpdatePlcProgram={handleUpdatePlcProgram}
        onToggleHmiBit={handleToggleHmiBit}
        onTogglePlcRunMode={handleTogglePlcRunMode}
      />
      <OfflineIndicator />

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
          className="w-full border border-slate-400 rounded overflow-hidden [&_svg]:w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: printSvgHtml }}
        />
        {components.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-bold mb-2">جدول القطع والرموز الهندسية (BOM)</h2>
            <table className="w-full text-xs border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 py-1.5 px-2 text-right">#</th>
                  <th className="border border-slate-400 py-1.5 px-2 text-center">الرمز الهندسي</th>
                  <th className="border border-slate-400 py-1.5 px-2 text-right">الترقيم (Tag)</th>
                  <th className="border border-slate-400 py-1.5 px-2 text-right">اسم القطعة</th>
                  <th className="border border-slate-400 py-1.5 px-2 text-right">الوصف / المواصفات</th>
                </tr>
              </thead>
              <tbody>
                {components.map((c, idx) => {
                  const def = COMPONENT_CATALOG[c.type];
                  const vbW = Math.max(90, def.width + 26);
                  const vbH = Math.max(76, def.height + 26);
                  return (
                    <tr key={c.id}>
                      <td className="border border-slate-400 py-1 px-2 font-mono">{idx + 1}</td>
                      <td className="border border-slate-400 py-1 px-2 text-center bg-white">
                        <svg
                          viewBox={`${-vbW / 2} ${-vbH / 2} ${vbW} ${vbH}`}
                          className="w-16 h-12 mx-auto text-slate-950"
                        >
                          <SchematicSymbol
                            component={{ ...c, x: 0, y: 0, rotation: 0, tag: '', label: '' }}
                            isExport={true}
                          />
                        </svg>
                      </td>
                      <td className="border border-slate-400 py-1 px-2 font-mono font-bold text-slate-950">
                        {c.tag}
                      </td>
                      <td className="border border-slate-400 py-1 px-2 font-semibold text-slate-950">
                        {def.nameAr}
                      </td>
                      <td className="border border-slate-400 py-1 px-2 text-slate-800">{c.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* Save Confirmation Modal when creating a New Diagram with existing items */}
      {saveConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setSaveConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 flex flex-col gap-4 text-right animate-in fade-in zoom-in-95 duration-150"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center font-bold text-lg shrink-0">
                💾
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  هل تريد حفظ المخطط السابق؟
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  لديك مخطط حالي يحتوي على {components.length} قطعة و {wires.length} سلكاً. هل ترغب في حفظه في المشاريع المحفوظة قبل البدء بمخطط جديد؟
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setSaveConfirmOpen(false);
                  loadCircuit('مخطط كهربائي جديد', authorName, [], []);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                لا (بدون حفظ)
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSaveProjectLocal();
                  setSaveConfirmOpen(false);
                  loadCircuit('مخطط كهربائي جديد', authorName, [], []);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/30 transition-all cursor-pointer"
              >
                نعم (حفظ المخطط السابق أولاً)
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Save As Modal */}
      {saveAsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setSaveAsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 flex flex-col gap-4 text-right animate-in fade-in zoom-in-95 duration-150"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center font-bold text-lg shrink-0">
                📝
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  حفظ المخطط باسم جديد
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  أدخل اسم المخطط الهندسي الجديد لحفظه في الذاكرة المحلية والرجوع إليه لاحقاً.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                اسم المخطط:
              </label>
              <input
                type="text"
                value={saveAsName}
                onChange={(e) => setSaveAsName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && saveAsName.trim()) {
                    handleSaveAsProjectLocal(saveAsName);
                    setSaveAsOpen(false);
                  }
                  if (e.key === 'Escape') setSaveAsOpen(false);
                }}
                autoFocus
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="مثال: دائرة تحكم مضخة الحريق الأساسية"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSaveAsOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={!saveAsName.trim()}
                onClick={() => {
                  handleSaveAsProjectLocal(saveAsName);
                  setSaveAsOpen(false);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer"
              >
                حفظ بالاسم الجديد
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLC Hardware USB Connection & Code Flasher Modal */}
      <PlcHardwareConnectionModal
        open={hardwareModalOpen}
        onClose={() => setHardwareModalOpen(false)}
        activeComp={
          (selectedComponent?.props?.plcProgram ? selectedComponent : null) ||
          components.find((c) => c.props?.plcProgram) ||
          null
        }
        program={
          (selectedComponent?.props?.plcProgram as PlcProgram) ||
          (components.find((c) => c.props?.plcProgram)?.props?.plcProgram as PlcProgram) ||
          getDefaultPlcProgram('siemens')
        }
        onImportProgram={(prog) => {
          const target =
            (selectedComponent?.props?.plcProgram ? selectedComponent : null) ||
            components.find((c) => c.props?.plcProgram);
          if (target) {
            handleUpdatePlcProgram(target.id, prog);
          }
        }}
      />

      {/* Prompt on Dropping a PLC Component onto Canvas */}
      {plcDropPromptComp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => setPlcDropPromptComp(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-sky-500/40 bg-white dark:bg-slate-900 shadow-2xl p-6 flex flex-col gap-4 text-right animate-in fade-in zoom-in-95 duration-150"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-sky-500/20 text-sky-500 flex items-center justify-center font-bold text-2xl shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  هل تريد الانتقال إلى محرر أكواد الـ PLC؟
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  تم إنزال وحدة تحكم ({plcDropPromptComp.tag}). يمكنك الانتقال مباشرة لمساحة البرمجة باللغات الثلاث (Ladder, FBD, ST)، بناء البرنامج وتحميله إلى المحاكي وفحصه.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPlcDropPromptComp(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                البقاء في المخطط (2D)
              </button>
              <button
                type="button"
                onClick={() => {
                  const comp = plcDropPromptComp;
                  setPlcDropPromptComp(null);
                  setPlcIdeCompId(comp.id);
                  setSelectedComponentId(comp.id);
                  setViewMode('plc');
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-md shadow-sky-600/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>نعم، الانتقال إلى محرر الـ PLC</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two-step Mobile Back Press Toast ("للخروج اضغط مرة أخرى") */}
      {showPressAgainToast && !showExitConfirm && (
        <div
          role="status"
          aria-live="polite"
          dir="rtl"
          className="no-print fixed bottom-20 sm:bottom-16 left-1/2 -translate-x-1/2 z-[9998] px-5 py-2.5 rounded-full bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs sm:text-sm font-bold shadow-2xl border border-slate-700/70 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150 whitespace-nowrap"
        >
          للخروج اضغط مرة أخرى
        </div>
      )}

      {/* Exit Confirmation Modal ("هل تريد الخروج من التطبيق" Yes / No) */}
      {showExitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          onClick={cancelExit}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-6 flex flex-col gap-4 text-right animate-in fade-in zoom-in-95 duration-150"
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xl shrink-0">
                !
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  تأكيد الخروج
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  هل تريد الخروج من التطبيق؟
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={cancelExit}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                لا
              </button>
              <button
                type="button"
                onClick={confirmExit}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/30 transition-all cursor-pointer"
              >
                نعم
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Google Play Publishing Guide Modal */}
      <GooglePlayPublishModal
        isOpen={googlePlayModalOpen}
        onClose={() => setGooglePlayModalOpen(false)}
      />
    </div>
  );
}

// Keep SchematicSymbol tree-shaken cleanly even if unused directly here
void SchematicSymbol;
