import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Camera } from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { CircuitComponent, CircuitWire, Potential, SimulationState, WireType } from '../types/circuit';
import { getWirePoints } from '../utils/geometry';
import {
  createContactShadowTexture,
  createMaterialLibrary,
  updateDigitalScreenCanvas,
} from './three/materials';
import {
  buildComponent3D,
  BuiltComponent3D,
  createOmegaDinRailGeometry,
  WORLD_SCALE,
} from './three/models';

interface ThreePanelViewProps {
  components: CircuitComponent[];
  wires: CircuitWire[];
  simState: SimulationState;
  selectedComponentId: string | null;
  darkMode: boolean;
  onSelectComponent: (id: string | null) => void;
  onInteractivePress: (compId: string, pressed: boolean) => void;
  onInteractiveToggle: (compId: string) => void;
}

const WIRE_HEX: Record<WireType, number> = {
  L1: 0x9a3412,
  L2: 0x0284c7,
  L3: 0x7c3aed,
  N: 0x2563eb,
  PE: 0x16a34a,
  control: 0xdc2626,
  pneumatic: 0x06b6d4,
  hydraulic: 0xea580c,
};

const POT_HEX: Record<Potential, number> = {
  L1: 0xf59e0b,
  L2: 0x0ea5e9,
  L3: 0x8b5cf6,
  N: 0x3b82f6,
  PE: 0x22c55e,
  P24: 0xef4444,
  N24: 0x3b82f6,
  P12: 0xf97316,
  N12: 0x0284c7,
  AIR_P: 0x06b6d4,
  AIR_E: 0x67e8f9,
  HYD_P: 0xf97316,
  HYD_T: 0xb45309,
};

type CameraPreset = 'iso' | 'front' | 'top' | 'side';

export const ThreePanelView: React.FC<ThreePanelViewProps> = ({
  components,
  wires,
  simState,
  selectedComponentId,
  darkMode,
  onSelectComponent,
  onInteractivePress,
  onInteractiveToggle,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');

  // Keep latest props in refs so WebGL lifecycle never tears down on sim ticks
  const simStateRef = useRef(simState);
  simStateRef.current = simState;
  const componentsRef = useRef(components);
  componentsRef.current = components;
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;

  const callbacksRef = useRef({
    onSelectComponent,
    onInteractivePress,
    onInteractiveToggle,
  });
  callbacksRef.current = { onSelectComponent, onInteractivePress, onInteractiveToggle };

  const cameraTransitionRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(0, 0, 8),
    targetLook: new THREE.Vector3(0, 0, 0),
  });

  const panelCenterRef = useRef(new THREE.Vector3(4, -3.5, 0.3));
  const panelRadiusRef = useRef(5.5);

  const applyCameraPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const c = panelCenterRef.current;
    const d = Math.max(4.5, panelRadiusRef.current * 1.45);
    const tPos = new THREE.Vector3();
    switch (preset) {
      case 'front':
        tPos.set(c.x, c.y, c.z + d);
        break;
      case 'top':
        tPos.set(c.x, c.y + d * 0.85, c.z + d * 0.6);
        break;
      case 'side':
        tPos.set(c.x + d * 0.82, c.y + 0.6, c.z + d * 0.72);
        break;
      default:
        tPos.set(c.x - d * 0.35, c.y + d * 0.25, c.z + d * 0.95);
        break;
    }
    cameraTransitionRef.current = {
      active: true,
      targetPos: tPos,
      targetLook: c.clone(),
    };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglError('تعذر تشغيل محرك الرسوم ثلاثية الأبعاد WebGL في هذا المتصفح.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.dataset.threeCanvas = 'true';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('تم إيقاف سياق الرسوم مؤقتاً؛ أعد تحميل المشهد.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const bgHex = darkModeRef.current ? 0x0b1120 : 0xdbe3ee;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.022);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      120
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.0;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.addEventListener('start', () => {
      cameraTransitionRef.current.active = false;
    });

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.0);
    keyLight.position.set(6, 10, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    const mats = createMaterialLibrary(isSoftwareGl);
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Build Circuit Scene Group
    const circuitRoot = new THREE.Group();
    scene.add(circuitRoot);

    const builtMap = new Map<string, BuiltComponent3D>();
    const wireMeshes: {
      wireId: string;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      wireType: WireType;
      geo: THREE.BufferGeometry;
    }[] = [];
    const extraDisposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[]; texs: THREE.Texture[] } = {
      geos: [],
      mats: [],
      texs: [],
    };

    const compsList = components;
    const compObjMap = new Map<string, CircuitComponent>();
    for (const c of compsList) compObjMap.set(c.id, c);

    // Compute world bounds for Cabinet Backplate & DIN Rails
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    const rowYs = new Set<number>();

    for (const c of compsList) {
      const built = buildComponent3D(c, mats, maxAnisotropy);
      builtMap.set(c.id, built);
      circuitRoot.add(built.group);

      const wx = c.x * WORLD_SCALE;
      const wy = -c.y * WORLD_SCALE;
      minX = Math.min(minX, wx - 1.2);
      maxX = Math.max(maxX, wx + 1.2);
      minY = Math.min(minY, wy - 0.9);
      maxY = Math.max(maxY, wy + 0.9);
      rowYs.add(Math.round(wy * 4) / 4);
    }

    if (compsList.length === 0) {
      minX = -3;
      maxX = 3;
      minY = -2;
      maxY = 2;
    }

    const panelW = Math.max(4.5, maxX - minX + 1.2);
    const panelH = Math.max(3.6, maxY - minY + 1.2);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    panelCenterRef.current.set(cx, cy, 0.35);
    panelRadiusRef.current = Math.max(panelW, panelH) * 0.65;

    // Sheet-metal Electrical Enclosure Backplate + Frame
    const backplateGeo = new THREE.BoxGeometry(panelW, panelH, 0.12);
    extraDisposables.geos.push(backplateGeo);
    const backplate = new THREE.Mesh(backplateGeo, mats.backplateMetal);
    backplate.position.set(cx, cy, -0.06);
    backplate.receiveShadow = true;
    circuitRoot.add(backplate);

    // Outer Cabinet Steel Rim
    const rimThickness = 0.16;
    const rimDepth = 0.55;
    const topBarGeo = new THREE.BoxGeometry(panelW + rimThickness * 2, rimThickness, rimDepth);
    const sideBarGeo = new THREE.BoxGeometry(rimThickness, panelH, rimDepth);
    extraDisposables.geos.push(topBarGeo, sideBarGeo);

    const topBar = new THREE.Mesh(topBarGeo, mats.cabinetSteel);
    topBar.position.set(cx, cy + panelH / 2 + rimThickness / 2, rimDepth / 2 - 0.12);
    topBar.castShadow = true;
    circuitRoot.add(topBar);

    const bottomBar = new THREE.Mesh(topBarGeo, mats.cabinetSteel);
    bottomBar.position.set(cx, cy - panelH / 2 - rimThickness / 2, rimDepth / 2 - 0.12);
    bottomBar.castShadow = true;
    circuitRoot.add(bottomBar);

    const leftBar = new THREE.Mesh(sideBarGeo, mats.cabinetSteel);
    leftBar.position.set(cx - panelW / 2 - rimThickness / 2, cy, rimDepth / 2 - 0.12);
    leftBar.castShadow = true;
    circuitRoot.add(leftBar);

    const rightBar = new THREE.Mesh(sideBarGeo, mats.cabinetSteel);
    rightBar.position.set(cx + panelW / 2 + rimThickness / 2, cy, rimDepth / 2 - 0.12);
    rightBar.castShadow = true;
    circuitRoot.add(rightBar);

    // Extruded 35mm Omega DIN Rails for every component row
    const railGeo = createOmegaDinRailGeometry(panelW - 0.5);
    extraDisposables.geos.push(railGeo);
    const sortedRowYs = Array.from(rowYs).sort((a, b) => a - b);
    for (const ry of sortedRowYs) {
      const rail = new THREE.Mesh(railGeo, mats.dinRail);
      rail.position.set(cx, ry, 0.025);
      rail.castShadow = !isSoftwareGl;
      rail.receiveShadow = true;
      circuitRoot.add(rail);
    }

    // Slotted horizontal PVC cable trunking ducts between panel rows
    const ductW = panelW - 0.48;
    const ductBodyGeo = new THREE.BoxGeometry(ductW, 0.16, 0.22);
    const ductSlotGeo = new THREE.BoxGeometry(ductW - 0.06, 0.04, 0.02);
    extraDisposables.geos.push(ductBodyGeo, ductSlotGeo);
    for (let i = 0; i < sortedRowYs.length - 1; i++) {
      const gap = sortedRowYs[i + 1] - sortedRowYs[i];
      if (gap >= 0.85) {
        const ductY = (sortedRowYs[i] + sortedRowYs[i + 1]) / 2;
        const duct = new THREE.Mesh(ductBodyGeo, mats.ductPvc);
        duct.position.set(cx, ductY, 0.11);
        duct.castShadow = !isSoftwareGl;
        duct.receiveShadow = true;
        circuitRoot.add(duct);

        const slotCover = new THREE.Mesh(ductSlotGeo, mats.darkPolymer);
        slotCover.position.set(cx, ductY, 0.225);
        circuitRoot.add(slotCover);
      }
    }

    // Ground Contact Shadow Plane beneath the cabinet
    const shadowTex = createContactShadowTexture();
    extraDisposables.texs.push(shadowTex);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    extraDisposables.mats.push(shadowMat);
    const shadowPlaneGeo = new THREE.PlaneGeometry(panelW * 1.4, 3.2);
    extraDisposables.geos.push(shadowPlaneGeo);
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(cx, cy - panelH / 2 - 0.35, 0.3);
    circuitRoot.add(shadowPlane);

    // Build 3D Curved Wires
    wires.forEach((w, idx) => {
      const b1 = builtMap.get(w.fromComponentId);
      const b2 = builtMap.get(w.toComponentId);
      if (!b1 || !b2) return;
      const pStart = b1.terminalWorldMap[w.fromTerminalId];
      const pEnd = b2.terminalWorldMap[w.toTerminalId];
      if (!pStart || !pEnd) return;

      const pts2d = getWirePoints(w, compObjMap);
      const curvePts: THREE.Vector3[] = [];
      const zChannel = 0.24 + (idx % 5) * 0.028;

      if (pts2d.length >= 2) {
        curvePts.push(pStart.clone());
        curvePts.push(new THREE.Vector3(pStart.x, pStart.y, pStart.z + 0.12));
        for (let i = 1; i < pts2d.length - 1; i++) {
          curvePts.push(
            new THREE.Vector3(pts2d[i].x * WORLD_SCALE, -pts2d[i].y * WORLD_SCALE, zChannel + 0.36)
          );
        }
        curvePts.push(new THREE.Vector3(pEnd.x, pEnd.y, pEnd.z + 0.12));
        curvePts.push(pEnd.clone());
      } else {
        curvePts.push(pStart.clone(), pEnd.clone());
      }

      const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.15);
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(16, curvePts.length * 6), 0.024, 8, false);
      const wireMat = new THREE.MeshStandardMaterial({
        color: WIRE_HEX[w.wireType] ?? 0x475569,
        roughness: 0.42,
        metalness: 0.08,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      const wireMesh = new THREE.Mesh(tubeGeo, wireMat);
      wireMesh.castShadow = !isSoftwareGl;
      circuitRoot.add(wireMesh);

      wireMeshes.push({
        wireId: w.id,
        mesh: wireMesh,
        mat: wireMat,
        wireType: w.wireType,
        geo: tubeGeo,
      });
    });

    // Initial Camera Framing
    const dInit = Math.max(4.8, panelRadiusRef.current * 1.45);
    camera.position.set(cx - dInit * 0.32, cy + dInit * 0.2, dInit * 0.95);
    controls.target.set(cx, cy, 0.3);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster Interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };
    let activePressCompId: string | null = null;

    const getHitComponentId = (e: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(circuitRoot.children, true);
      for (const h of hits) {
        let obj: THREE.Object3D | null = h.object;
        while (obj && obj !== circuitRoot) {
          if (obj.userData?.componentId) {
            return String(obj.userData.componentId);
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      if (!simStateRef.current.running) return;
      const cid = getHitComponentId(e);
      if (cid) {
        callbacksRef.current.onSelectComponent(cid);
        const c = compObjMap.get(cid);
        if (c && (c.type === 'pushbutton_no' || c.type === 'pushbutton_nc')) {
          activePressCompId = cid;
          controls.enabled = false;
          callbacksRef.current.onInteractivePress(cid, true);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      controls.enabled = true;
      if (activePressCompId) {
        callbacksRef.current.onInteractivePress(activePressCompId, false);
        activePressCompId = null;
      }

      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;

      const cid = getHitComponentId(e);
      if (cid) {
        callbacksRef.current.onSelectComponent(cid);
        if (simStateRef.current.running) {
          const c = compObjMap.get(cid);
          if (c && c.type !== 'pushbutton_no' && c.type !== 'pushbutton_nc') {
            callbacksRef.current.onInteractiveToggle(cid);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Pre-allocated math helpers for zero GC loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.1, clock.getDelta());

      // Sync theme background smoothly
      const targetBgHex = darkModeRef.current ? 0x0b1120 : 0xdbe3ee;
      if ((scene.background as THREE.Color).getHex() !== targetBgHex) {
        (scene.background as THREE.Color).setHex(targetBgHex);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(targetBgHex);
        }
      }

      // Smooth damped camera preset transitions
      const camTr = cameraTransitionRef.current;
      if (camTr.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTr.targetPos.x, 7, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTr.targetPos.y, 7, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTr.targetPos.z, 7, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTr.targetLook.x, 7, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTr.targetLook.y, 7, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTr.targetLook.z, 7, delta);
        if (camera.position.distanceTo(camTr.targetPos) < 0.03) {
          camTr.active = false;
        }
      }

      controls.update();

      // Update 3D hardware states from live electrical simulation
      const sim = simStateRef.current;
      for (const c of componentsRef.current) {
        const built = builtMap.get(c.id);
        if (!built) continue;
        const rt = sim.components[c.id];
        const energized = sim.running && Boolean(rt?.energized);
        const active = sim.running && Boolean(rt?.active);

        // Contactor plunger armature pull-in
        if (built.plunger) {
          const targetZ = active || energized ? 0.71 : 0.78;
          built.plunger.position.z = THREE.MathUtils.damp(built.plunger.position.z, targetZ, 18, delta);
        }

        // MCB toggle lever flip & auto-trip flag
        if (built.togglePivot) {
          const autoTripped = sim.running && Boolean(sim.interactive.trippedAuto?.[c.id]);
          const isOn = sim.running
            ? sim.interactive.switches[c.id] !== false && !autoTripped
            : c.props.initialOn !== false;
          const targetRotX = isOn ? -0.45 : 0.55;
          built.togglePivot.rotation.x = THREE.MathUtils.damp(
            built.togglePivot.rotation.x,
            targetRotX,
            16,
            delta
          );
          if (built.tripFlag) {
            built.tripFlag.visible = autoTripped;
          }
          if (built.ledMat) {
            if (autoTripped) {
              built.ledMat.color.setHex(0xf59e0b);
              built.ledMat.emissive.setHex(0xd97706);
            } else {
              built.ledMat.color.setHex(isOn ? 0xef4444 : 0x22c55e);
              built.ledMat.emissive.setHex(isOn ? 0xdc2626 : 0x16a34a);
            }
          }
        }

        // Pushbutton depression
        if (built.buttonCap) {
          const pressed = sim.running && Boolean(sim.interactive.pressedButtons[c.id]);
          const targetZ = pressed ? 0.48 : 0.54;
          built.buttonCap.position.z = THREE.MathUtils.damp(built.buttonCap.position.z, targetZ, 22, delta);
        }

        // Selector switch rotation
        if (built.selectorKnob) {
          const pos = sim.running ? sim.interactive.selectorPositions[c.id] ?? 0 : 0;
          const targetRotZ = pos === 1 ? 0.75 : pos === 2 ? -0.75 : 0;
          built.selectorKnob.rotation.z = THREE.MathUtils.damp(
            built.selectorKnob.rotation.z,
            targetRotZ,
            16,
            delta
          );
        }

        // Motor rotor continuous spin driven by real RPM & inertial coast-down
        if (built.motorRotor) {
          const rawRpm = sim.running ? rt?.rpm ?? 0 : 0;
          if (rawRpm < -2) {
            built.lastMotorDir = 1;
          } else if (rawRpm > 2) {
            built.lastMotorDir = -1;
          }
          if (rt?.direction === 'ccw') {
            built.lastMotorDir = 1;
          } else if (rt?.direction === 'cw') {
            built.lastMotorDir = -1;
          }
          const rpmMag = Math.abs(rawRpm);
          if (rpmMag > 2) {
            const spinSpeed = Math.min(26, (rpmMag / 1440) * 18);
            built.motorRotor.rotation.z += (built.lastMotorDir ?? -1) * delta * spinSpeed;
          }
        }

        // Pneumatic / hydraulic cylinder rod stroke
        if (built.pistonRod && built.pistonBaseX !== undefined) {
          const pct = sim.running ? rt?.strokePct ?? 0 : 0;
          const targetX = built.pistonBaseX + (pct / 100) * 0.65;
          built.pistonRod.position.x = THREE.MathUtils.damp(built.pistonRod.position.x, targetX, 16, delta);
        }

        // Heater glowing thermal elements
        if (built.heaterCoilMats) {
          const temp = sim.running ? rt?.temperature ?? 25 : 25;
          const heatFactor = Math.max(0, Math.min(1, (temp - 30) / 170));
          for (const m of built.heaterCoilMats) {
            m.emissiveIntensity = energized ? 0.35 + heatFactor * 1.4 : heatFactor * 0.7;
          }
        }

        // Pilot lamps & buzzer
        if (built.lampDomeMat) {
          built.lampDomeMat.emissiveIntensity = energized ? 1.4 : 0.08;
        }

        // Status LEDs on contactors / sensors / overload / fuse / HVAC compressors & switches
        if (built.ledMat && !built.togglePivot) {
          if (c.type === 'overload_power') {
            const tripped = sim.running && rt?.fault === 'overload_tripped';
            built.ledMat.color.setHex(tripped ? 0xef4444 : 0x22c55e);
            built.ledMat.emissive.setHex(tripped ? 0xef4444 : 0x000000);
            built.ledMat.emissiveIntensity = tripped ? 1.1 : 0.1;
          } else if (c.type === 'fuse') {
            const blown =
              sim.running &&
              (Boolean(sim.interactive.trippedAuto?.[c.id]) || sim.interactive.switches[c.id] === false);
            built.ledMat.color.setHex(blown ? 0xef4444 : 0x22c55e);
            built.ledMat.emissive.setHex(blown ? 0xdc2626 : 0x000000);
            built.ledMat.emissiveIntensity = blown ? 1.1 : 0.1;
          } else if (sim.running && rt?.fault) {
            built.ledMat.color.setHex(0xef4444);
            built.ledMat.emissive.setHex(0xdc2626);
            built.ledMat.emissiveIntensity = 1.2;
          } else {
            const on = active || energized;
            built.ledMat.color.setHex(on ? 0x22c55e : 0x334155);
            built.ledMat.emissive.setHex(on ? 0x22c55e : 0x000000);
            built.ledMat.emissiveIntensity = on ? 1.0 : 0;
          }
        }

        // Dynamic Canvas Screen for Timer, Counter, Voltmeter, Ammeter, Defrost Timer, AC & Fridge
        if (built.screenCanvas && built.screenTex) {
          let mainStr = '---';
          let col = '#38bdf8';
          if (c.type === 'timer_on' || c.type === 'timer_off') {
            const delay = c.props.delaySeconds ?? 4;
            mainStr = sim.running ? `${(rt?.elapsedSeconds ?? 0).toFixed(1)}s` : `${delay}s`;
            col = active ? '#4ade80' : energized ? '#fbbf24' : '#38bdf8';
          } else if (c.type === 'defrost_timer') {
            const isDefrost = rt?.defrostMode === 'defrost';
            mainStr = sim.running ? (isDefrost ? 'DEFR' : 'COOL') : 'TD';
            col = !energized ? '#94a3b8' : isDefrost ? '#fb923c' : '#4ade80';
          } else if (c.type === 'ac_split_unit') {
            const temp = Math.round(rt?.temperature ?? 30);
            mainStr = sim.running ? `${temp}°C` : 'AC';
            col = active ? '#38bdf8' : '#94a3b8';
          } else if (c.type === 'fridge_unit') {
            const temp = Math.round(rt?.temperature ?? 8);
            mainStr = sim.running ? `${temp}°C` : 'FRZ';
            col = !energized ? '#94a3b8' : rt?.defrostMode === 'defrost' ? '#fb923c' : '#38bdf8';
          } else if (c.type === 'counter') {
            const cnt = rt?.count ?? 0;
            const pre = c.props.presetCount ?? 5;
            mainStr = `${String(cnt).padStart(2, '0')}/${String(pre).padStart(2, '0')}`;
            col = active ? '#4ade80' : '#f87171';
          } else if (c.type === 'voltmeter') {
            mainStr = sim.running ? `${rt?.voltageReadout ?? 0}V` : '0V';
            col = energized ? '#38bdf8' : '#94a3b8';
          } else if (c.type === 'ammeter') {
            mainStr = sim.running ? `${rt?.currentAmps ?? 0}A` : '0A';
            col = (rt?.currentAmps ?? 0) > 0 ? '#fbbf24' : '#94a3b8';
          } else if (
            c.type === 'air_compressor' ||
            c.type === 'air_tank' ||
            c.type === 'frl_unit' ||
            c.type === 'pressure_gauge' ||
            c.type === 'pressure_switch' ||
            c.type === 'hydraulic_pump' ||
            c.type === 'hydraulic_accumulator'
          ) {
            const p = rt?.pressureBar ?? 0;
            const isHyd =
              c.type === 'hydraulic_pump' ||
              c.type === 'hydraulic_accumulator' ||
              rt?.fluidMedium === 'oil';
            mainStr = sim.running ? `${p >= 20 ? Math.round(p) : p.toFixed(1)}b` : isHyd ? 'HYD' : 'AIR';
            col = p > 0.2 ? (isHyd ? '#fb923c' : '#22d3ee') : '#94a3b8';
          } else if (c.type === 'hydraulic_tank') {
            mainStr = sim.running ? `${Math.round(rt?.temperature ?? 42)}°C` : 'OIL';
            col = '#fb923c';
          } else if (
            c.type === 'valve_3_2_sol' ||
            c.type === 'valve_5_2_sol' ||
            c.type === 'valve_5_2_dbl' ||
            c.type === 'valve_manual' ||
            c.type === 'valve_4_3_hyd'
          ) {
            const sp = rt?.valveSpoolPos ?? (c.type === 'valve_4_3_hyd' ? 'center' : 'b');
            mainStr = c.type === 'valve_4_3_hyd'
              ? sp === 'a' ? 'POS A' : sp === 'b' ? 'POS B' : 'MID'
              : sp === 'a' ? 'POS A' : 'POS B';
            col = c.type === 'valve_4_3_hyd' ? '#fb923c' : '#22d3ee';
          } else if (c.type === 'pressure_relief_valve') {
            mainStr = `${c.props.setPressureBar ?? 140}b`;
            col = active ? '#ef4444' : '#fb923c';
          } else if (c.type === 'flow_control_valve') {
            mainStr = `${c.props.flowPct ?? 60}%`;
            col = '#22d3ee';
          }
          const cacheKey = `${c.tag}|${mainStr}|${col}`;
          if (built.screenKey !== cacheKey) {
            built.screenKey = cacheKey;
            updateDigitalScreenCanvas(built.screenCanvas, c.tag || 'MOD', mainStr, col);
            built.screenTex.needsUpdate = true;
          }
        }
      }

      // Wire live glow
      for (const wm of wireMeshes) {
        const pot = sim.running ? sim.energizedWires[wm.wireId] : undefined;
        if (sim.running && pot && pot !== 'energized') {
          wm.mat.color.setHex(POT_HEX[pot]);
          const isHot =
            pot === 'L1' ||
            pot === 'L2' ||
            pot === 'L3' ||
            pot === 'P24' ||
            pot === 'AIR_P' ||
            pot === 'HYD_P';
          wm.mat.emissive.setHex(isHot ? POT_HEX[pot] : 0x000000);
          wm.mat.emissiveIntensity = isHot ? 0.35 : 0;
        } else {
          wm.mat.color.setHex(WIRE_HEX[wm.wireType] ?? 0x475569);
          wm.mat.emissiveIntensity = 0;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTex.dispose();
      mats.dispose();

      for (const built of builtMap.values()) {
        built.disposables.geometries.forEach((g) => g.dispose());
        built.disposables.materials.forEach((m) => m.dispose());
        built.disposables.textures.forEach((t) => t.dispose());
      }
      wireMeshes.forEach((wm) => {
        wm.geo.dispose();
        wm.mat.dispose();
      });
      extraDisposables.geos.forEach((g) => g.dispose());
      extraDisposables.mats.forEach((m) => m.dispose());
      extraDisposables.texs.forEach((t) => t.dispose());

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [components, wires]);

  const selectedComp = components.find((c) => c.id === selectedComponentId) ?? null;
  const selectedDef = selectedComp ? COMPONENT_CATALOG[selectedComp.type] : null;
  const selectedRt = selectedComp ? simState.components[selectedComp.id] : null;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-slate-200 dark:bg-slate-950">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-200 p-6 text-sm">
          {webglError}
        </div>
      )}

      {/* Minimal Top Spec Readout (unobstructed center, solid surface without backdrop-filter) */}
      <div className="pointer-events-none absolute top-2.5 sm:top-3 right-2.5 sm:right-3 max-w-[calc(100%-20px)] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-xs shadow-sm">
        {selectedComp && selectedDef ? (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-bold text-[10px]">
                {selectedComp.tag}
              </span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-[11px] sm:text-xs">
                {selectedDef.nameAr}
              </span>
              {selectedComp.label &&
                selectedComp.label.trim() !== selectedDef.nameAr.split(' (')[0] && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    ({selectedComp.label})
                  </span>
                )}
            </div>
            <div className="hidden sm:block text-[10.5px] text-slate-500 dark:text-slate-400 max-w-md truncate">
              {selectedDef.descriptionAr}
            </div>
          </div>
        ) : (
          <>
            <div className="font-semibold text-slate-900 dark:text-slate-100 text-[11px] sm:text-xs">
              معاينة اللوحة الكهربائية 3D
            </div>
            <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {simState.running
                ? 'انقر مباشرة على الأزرار أو القواطع أو الحساسات داخل اللوحة للتشغيل'
                : 'اسحب للتدوير · عجلة الفأرة للتقريب · انقر على أي قطعة لمعاينتها'}
            </div>
          </>
        )}
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[calc(100%-16px)]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-t-md border border-b-0 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'إظهار أدوات الكاميرا' : 'إخفاء الشريط'}</span>
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 px-2.5 sm:px-4 py-2 sm:py-2.5 rounded-lg rounded-t-none border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg text-xs">
            <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
              <Camera className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">زاوية العرض:</span>
              {(
                [
                  { id: 'iso', label: 'منظور 3D' },
                  { id: 'front', label: 'أمامي' },
                  { id: 'side', label: 'جانبي' },
                  { id: 'top', label: 'علوي' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyCameraPreset(preset.id)}
                  className={`px-2 sm:px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activePreset === preset.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {selectedComp && selectedDef && (
              <>
                <span className="hidden sm:inline h-4 w-px bg-slate-300 dark:bg-slate-700" />
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[11px]">
                  <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                    {selectedComp.tag}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium">
                    {selectedDef.nameAr}
                  </span>
                  {simState.running && selectedRt && (
                    <span
                      className={`font-mono ${
                        selectedRt.fault
                          ? 'text-red-500 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      · {selectedRt.fault ? 'عطل' : selectedRt.energized || selectedRt.active ? 'نشط' : 'متوقف'}
                      {(selectedRt.appliedVoltage ?? 0) > 0 ? ` · ${selectedRt.appliedVoltage}V` : ''}
                      {selectedRt.currentAmps > 0 ? ` · ${selectedRt.currentAmps}A` : ''}
                      {(selectedRt.rpm ?? 0) > 0 ? ` · ${Math.round(selectedRt.rpm ?? 0)} RPM` : ''}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
