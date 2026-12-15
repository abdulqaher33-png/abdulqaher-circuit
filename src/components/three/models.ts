import * as THREE from 'three';
import { COMPONENT_CATALOG, rotateOffset } from '../../data/componentCatalog';
import { computeMotorNominalSpecs } from '../../engine/simulator';
import { CircuitComponent } from '../../types/circuit';
import {
  createMotorNameplateTexture,
  createTagPlateTexture,
  MaterialLibrary,
  updateDigitalScreenCanvas,
} from './materials';

export interface BuiltComponent3D {
  group: THREE.Group;
  componentId: string;
  terminalWorldMap: Record<string, THREE.Vector3>;
  // Animated / dynamic references
  motorRotor?: THREE.Group;
  lastMotorDir?: number;
  plunger?: THREE.Mesh;
  togglePivot?: THREE.Group;
  tripFlag?: THREE.Mesh;
  buttonCap?: THREE.Mesh;
  selectorKnob?: THREE.Group;
  ledMat?: THREE.MeshStandardMaterial;
  lampDomeMat?: THREE.MeshStandardMaterial;
  heaterCoilMats?: THREE.MeshStandardMaterial[];
  pistonRod?: THREE.Group;
  pistonBaseX?: number;
  forkliftMastTiltPivot?: THREE.Group;
  forkliftInnerMast?: THREE.Group;
  forkliftCarriage?: THREE.Group;
  forkliftSideShift?: THREE.Group;
  forkliftTiltRod?: THREE.Group;
  forkliftBeaconMat?: THREE.MeshStandardMaterial;
  gearboxExplodeParts?: Array<{
    obj: THREE.Object3D;
    basePos: THREE.Vector3;
    explodeOffset: THREE.Vector3;
  }>;
  gearboxShafts?: Array<{ obj: THREE.Object3D; ratio: number }>;
  screenCanvas?: HTMLCanvasElement;
  screenTex?: THREE.CanvasTexture;
  screenKey?: string;
  clockHands?: { hour: THREE.Object3D; minute: THREE.Object3D; second: THREE.Object3D };
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

// Convert 2D canvas coordinate scale (1 unit = 20px = 0.25m in 3D space -> scale = 0.012)
export const WORLD_SCALE = 0.012;

export function createOmegaDinRailGeometry(length: number): THREE.ExtrudeGeometry {
  // 35mm top-hat Omega profile in YZ plane, extruded along X
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, 0);
  shape.lineTo(-0.14, 0.018);
  shape.lineTo(-0.095, 0.018);
  shape.lineTo(-0.095, 0.055);
  shape.lineTo(0.095, 0.055);
  shape.lineTo(0.095, 0.018);
  shape.lineTo(0.14, 0.018);
  shape.lineTo(0.14, 0);
  shape.lineTo(0.075, 0);
  shape.lineTo(0.075, 0.038);
  shape.lineTo(-0.075, 0.038);
  shape.lineTo(-0.075, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    steps: 1,
  });
  // Rotate so profile faces +Z (depth along +Z becomes outward, rail length spans X centered at 0)
  geo.rotateY(Math.PI / 2);
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

export function buildComponent3D(
  comp: CircuitComponent,
  mats: MaterialLibrary,
  maxAnisotropy: number
): BuiltComponent3D {
  const def = COMPONENT_CATALOG[comp.type];
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const result: BuiltComponent3D = {
    group,
    componentId: comp.id,
    terminalWorldMap: {},
    disposables: { geometries, materials, textures },
  };

  // Position on vertical backplate (X = comp.x * scale, Y = -comp.y * scale, Z = 0 is backplate)
  const wx = comp.x * WORLD_SCALE;
  const wy = -comp.y * WORLD_SCALE;
  group.position.set(wx, wy, 0);

  // Add subtle DIN clip base behind panel-mounted devices
  const addDinBase = (w: number, h: number, depth: number) => {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, depth)), mats.darkPolymer);
    base.position.set(0, 0, depth / 2 + 0.03);
    base.castShadow = true;
    base.receiveShadow = true;
    base.userData.componentId = comp.id;
    group.add(base);
    return base;
  };

  // Add brass screw terminals matching exact terminal offsets
  const addTerminals = (zPos: number) => {
    for (const t of def.terminals) {
      const r = rotateOffset(t.dx, t.dy, comp.rotation);
      const tx = r.dx * WORLD_SCALE;
      const ty = -r.dy * WORLD_SCALE;

      const block = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.1)),
        mats.slateAccent
      );
      block.position.set(tx, ty, zPos);
      block.castShadow = true;
      group.add(block);

      const screw = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 14)),
        mats.brassTerminal
      );
      screw.rotation.x = Math.PI / 2;
      screw.position.set(tx, ty, zPos + 0.05);
      group.add(screw);

      result.terminalWorldMap[t.id] = new THREE.Vector3(wx + tx, wy + ty, zPos + 0.05);
    }
  };

  // Tag plate badge
  const addTagPlate = (yOffset: number, zOffset: number, rating?: string) => {
    const tex = trackTex(createTagPlateTexture(comp.tag, def.nameEn, maxAnisotropy, rating));
    const mat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 }));
    const plate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.36, 0.135)), mat);
    plate.position.set(0, yOffset, zOffset);
    group.add(plate);
  };

  switch (comp.type) {
    case 'supply_3ph':
    case 'supply_1ph':
    case 'supply_dc48':
    case 'supply_dc24':
    case 'supply_dc12': {
      const w = comp.type === 'supply_3ph' ? 2.1 : comp.type === 'supply_1ph' ? 1.3 : comp.type === 'supply_dc48' ? 1.6 : 0.9;
      addDinBase(w, 0.65, 0.38);
      const hood = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.1, 0.32, 0.16)),
        comp.type === 'supply_dc48' ? mats.hydraulicOrange : comp.type === 'supply_dc12' ? mats.amberCap : mats.slateAccent
      );
      hood.position.set(0, 0.1, 0.46);
      hood.castShadow = true;
      group.add(hood);
      const rating =
        comp.type === 'supply_3ph'
          ? '380V 50Hz'
          : comp.type === 'supply_1ph'
          ? '220V 50Hz'
          : comp.type === 'supply_dc48'
          ? '48V TRACTION'
          : comp.type === 'supply_dc12'
          ? '12V DC'
          : '24V DC';
      addTagPlate(0.1, 0.55, rating);
      addTerminals(0.36);
      break;
    }

    case 'mcb_3p':
    case 'mcb_1p': {
      const is3P = comp.type === 'mcb_3p';
      const w = is3P ? 1.25 : 0.46;
      const ratingIn = comp.props.tripCurrent ?? (is3P ? 25 : 10);
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.88, 0.56)), mats.lightPolymer);
      body.position.set(0, 0, 0.31);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      // Step front shoulder
      const front = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.04, 0.46, 0.18)), mats.lightPolymer);
      front.position.set(0, 0, 0.66);
      front.castShadow = true;
      front.userData.componentId = comp.id;
      group.add(front);

      // Pole divider ribs
      if (is3P) {
        for (const x of [-0.21, 0.21]) {
          const rib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.86, 0.6)), mats.slateAccent);
          rib.position.set(x, 0, 0.32);
          group.add(rib);
        }
      }

      // Articulated Toggle Lever Pivot
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, 0.75);
      const lever = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.16, 0.11, 0.22)),
        mats.blueCap
      );
      lever.position.set(0, 0, 0.1);
      lever.castShadow = true;
      lever.userData.componentId = comp.id;
      pivot.add(lever);
      group.add(pivot);
      result.togglePivot = pivot;

      // Status LED window & mechanical trip flag
      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.4, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.03)), ledMat);
      led.position.set(0, 0.17, 0.76);
      group.add(led);
      result.ledMat = ledMat;

      const tripFlag = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.04)),
        mats.redCap
      );
      tripFlag.position.set(is3P ? 0.34 : 0.14, 0.17, 0.75);
      tripFlag.visible = false;
      group.add(tripFlag);
      result.tripFlag = tripFlag;

      addTagPlate(-0.18, 0.76, `C${ratingIn} ${is3P ? '380V' : '220V'}`);
      addTerminals(0.42);
      break;
    }

    case 'contactor_poles':
    case 'contactor_coil':
    case 'relay_coil': {
      const is3P = comp.type === 'contactor_poles';
      const w = is3P ? 1.24 : 0.68;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.86, 0.62)), mats.charcoalPolymer);
      body.position.set(0, 0, 0.34);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.08, 0.5, 0.14)), mats.darkPolymer);
      bezel.position.set(0, 0, 0.7);
      bezel.castShadow = true;
      bezel.userData.componentId = comp.id;
      group.add(bezel);

      // Plunger Armature indicator (pulls in on Z when energized)
      const plunger = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.12)),
        mats.blueCap
      );
      plunger.position.set(0, 0.05, 0.77);
      plunger.castShadow = true;
      group.add(plunger);
      result.plunger = plunger;

      // Transparent protective cover over plunger
      const cover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.06)), mats.clearWindow);
      cover.position.set(0, 0.05, 0.83);
      cover.renderOrder = 2;
      group.add(cover);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 12, 12)), ledMat);
      led.position.set(w / 2 - 0.14, 0.18, 0.77);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.16, 0.78, is3P ? `AC-3 ${comp.props.ratedAmps ?? 25}A` : comp.props.coilVoltage ?? '220V AC');
      addTerminals(0.45);
      break;
    }

    case 'overload_power': {
      addDinBase(1.24, 0.84, 0.58);
      const front = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.48, 0.16)), mats.charcoalPolymer);
      front.position.set(0, 0, 0.68);
      front.castShadow = true;
      front.userData.componentId = comp.id;
      group.add(front);

      // Amp dial
      const dial = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20)),
        mats.lightPolymer
      );
      dial.rotation.x = Math.PI / 2;
      dial.position.set(-0.28, 0.04, 0.76);
      group.add(dial);

      // Reset blue button & Test red button
      const rstBtn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 16)), mats.blueCap);
      rstBtn.rotation.x = Math.PI / 2;
      rstBtn.position.set(0.14, 0.06, 0.78);
      rstBtn.userData.componentId = comp.id;
      group.add(rstBtn);

      const testBtn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.1, 0.08)), mats.redCap);
      testBtn.position.set(0.36, 0.06, 0.78);
      testBtn.userData.componentId = comp.id;
      group.add(testBtn);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x000000, roughness: 0.3 })
      );
      const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.04)), ledMat);
      flag.position.set(0.25, -0.1, 0.77);
      group.add(flag);
      result.ledMat = ledMat;

      addTagPlate(-0.2, 0.77, `SET ${comp.props.tripCurrent ?? 10}A`);
      addTerminals(0.45);
      break;
    }

    case 'timer_on':
    case 'timer_off':
    case 'counter':
    case 'voltmeter':
    case 'ammeter': {
      const w = comp.type === 'counter' ? 0.78 : 0.66;
      addDinBase(w, 0.84, 0.62);
      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.06, 0.56, 0.12)), mats.darkPolymer);
      bezel.position.set(0, 0.02, 0.7);
      bezel.castShadow = true;
      group.add(bezel);

      // Dynamic Canvas Screen
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'MOD', '00.0', '#38bdf8');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 0.16, 0.28)), screenMat);
      screen.position.set(0, 0.08, 0.77);
      group.add(screen);

      result.screenCanvas = canvas;
      result.screenTex = tex;

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.25 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 12, 12)), ledMat);
      led.position.set(0, -0.14, 0.77);
      group.add(led);
      result.ledMat = ledMat;

      addTerminals(0.46);
      break;
    }

    case 'motor_3ph':
    case 'motor_3ph_sd':
    case 'motor_1ph': {
      const is3ph = comp.type !== 'motor_1ph';
      const r = is3ph ? 0.44 : 0.34;
      const len = is3ph ? 0.88 : 0.68;
      const kw = comp.props.ratedPowerKw ?? (is3ph ? (comp.type === 'motor_3ph_sd' ? 11 : 4) : 1.5);
      const specs = computeMotorNominalSpecs(comp.type, kw);

      // Industrial Steel Mounting Plinth + Corner Anchor Bolts
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(r * 2.45, 0.1, len * 1.08)),
        mats.cabinetSteel
      );
      plinth.position.set(0, -r - 0.12, 0.56);
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const feet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r * 2.05, 0.14, len * 0.86)), mats.motorBluePaint);
      feet.position.set(0, -r - 0.02, 0.56);
      feet.castShadow = true;
      group.add(feet);

      for (const bx of [-r * 0.95, r * 0.95]) {
        for (const bz of [0.56 - len * 0.38, 0.56 + len * 0.38]) {
          const bolt = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 6)),
            mats.chromeMetal
          );
          bolt.position.set(bx, -r - 0.05, bz);
          group.add(bolt);
        }
      }

      // Ribbed stator barrel
      const stator = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r, r, len, 28)),
        mats.motorBluePaint
      );
      stator.rotation.x = Math.PI / 2;
      stator.position.set(0, 0, 0.56);
      stator.castShadow = true;
      stator.receiveShadow = true;
      stator.userData.componentId = comp.id;
      group.add(stator);

      // Front & rear end-bells
      const frontBell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 0.95, r * 1.02, 0.09, 28)),
        mats.cabinetSteel
      );
      frontBell.rotation.x = Math.PI / 2;
      frontBell.position.set(0, 0, 0.56 + len / 2 + 0.03);
      group.add(frontBell);

      const rearCowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(r * 0.94, r * 1.01, 0.18, 28)),
        mats.cabinetSteel
      );
      rearCowl.rotation.x = Math.PI / 2;
      rearCowl.position.set(0, 0, 0.56 - len / 2 - 0.05);
      group.add(rearCowl);

      // Cooling fins along circumference (skip top junction box sector)
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        if (Math.sin(angle) > 0.78) continue;
        const fin = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.024, 0.048, len * 0.82)),
          mats.motorBluePaint
        );
        fin.position.set(Math.cos(angle) * (r + 0.015), Math.sin(angle) * (r + 0.015), 0.56);
        fin.rotation.z = angle + Math.PI / 2;
        group.add(fin);
      }

      // Top Terminal Junction Box + Brass Cable Glands
      const jbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.18, 0.38)), mats.motorBluePaint);
      jbox.position.set(0, r + 0.06, 0.56);
      jbox.castShadow = true;
      jbox.userData.componentId = comp.id;
      group.add(jbox);

      for (const gx of [-0.12, 0.12]) {
        const gland = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.08, 12)),
          mats.brassTerminal
        );
        gland.rotation.z = Math.PI / 2;
        gland.position.set(gx > 0 ? 0.23 : -0.23, r + 0.06, 0.56);
        group.add(gland);
      }

      // Cast lifting eyebolt for 3-phase motors
      if (is3ph) {
        const eyebolt = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.07, 0.018, 10, 20)),
          mats.chromeMetal
        );
        eyebolt.position.set(0, r + 0.16, 0.3);
        group.add(eyebolt);
      }

      // Stamped Aluminum Nameplate mounted on plinth front
      const npTex = trackTex(
        createMotorNameplateTexture(comp.tag, kw, is3ph, specs.nominalAmps, maxAnisotropy)
      );
      const npMat = trackMat(
        new THREE.MeshStandardMaterial({ map: npTex, roughness: 0.35, metalness: 0.25 })
      );
      const nameplate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.24)), npMat);
      nameplate.position.set(0, -r - 0.09, 0.56 + len * 0.54 + 0.01);
      group.add(nameplate);

      // Spinning Keyed Shaft + Cooling Impeller Assembly on front
      const rotor = new THREE.Group();
      rotor.position.set(0, 0, 0.56 + len / 2 + 0.08);
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.28, 20)),
        mats.chromeMetal
      );
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.11;
      rotor.add(shaft);

      // Keyway steel bar on shaft so rotation is clearly legible
      const keyBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.026, 0.035, 0.2)),
        mats.darkPolymer
      );
      keyBar.position.set(0, 0.072, 0.12);
      rotor.add(keyBar);

      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.055, r * 0.78, 0.028)),
          mats.lightPolymer
        );
        const a = (b / 6) * Math.PI * 2;
        blade.position.set(Math.cos(a) * (r * 0.42), Math.sin(a) * (r * 0.42), 0.015);
        blade.rotation.z = a + Math.PI / 2;
        rotor.add(blade);
      }
      group.add(rotor);
      result.motorRotor = rotor;
      result.lastMotorDir = -1;

      addTerminals(0.56);
      break;
    }

    case 'vfd_inverter':
    case 'servo_drive':
    case 'stepper_driver': {
      const isVfd = comp.type === 'vfd_inverter';
      const isServo = comp.type === 'servo_drive';
      addDinBase(1.45, 1.05, 0.25);

      const bodyMat = isVfd ? mats.darkPolymer : isServo ? mats.cabinetSteel : mats.charcoalPolymer;
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.96, 0.56)), bodyMat);
      body.position.set(0, 0, 0.52);
      body.castShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      // Aluminum heatsink fins on sides
      for (const sx of [-0.62, 0.62]) {
        const sink = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.9, 0.42)), mats.chromeMetal);
        sink.position.set(sx, 0, 0.44);
        group.add(sink);
      }

      // Live digital LED readout canvas
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(
        canvas,
        comp.tag || (isVfd ? 'VFD' : isServo ? 'SRV' : 'STP'),
        isVfd ? `${comp.props.vfdFreqHz ?? 50}Hz` : isServo ? 'READY' : `1/${comp.props.microsteps ?? 8}`,
        isVfd ? '#f97316' : isServo ? '#38bdf8' : '#4ade80'
      );
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.9 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.34)), screenMat);
      screen.position.set(0, 0.22, 0.81);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      const ledMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x000000, roughness: 0.3 }));
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 0.04)), ledMat);
      led.position.set(-0.35, -0.2, 0.81);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.42, 0.82);
      addTerminals(0.32);
      break;
    }

    case 'servo_motor':
    case 'stepper_motor': {
      const isServo = comp.type === 'servo_motor';
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.72, 0.92)),
        isServo ? mats.darkPolymer : mats.charcoalPolymer
      );
      body.position.set(0, 0, 0.48);
      body.castShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.8, 0.1)), mats.chromeMetal);
      flange.position.set(0, 0, 0.94);
      group.add(flange);

      if (isServo) {
        const encCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.36, 0.2)), mats.greenCap);
        encCap.position.set(0.28, 0.22, 0.14);
        group.add(encCap);
      }

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0, 1.04);
      const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 16)), mats.chromeMetal);
      shaft.rotation.x = Math.PI / 2;
      rotorGroup.add(shaft);
      const key = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.18, 0.24)), mats.amberCap);
      key.position.set(0, 0.04, 0.04);
      rotorGroup.add(key);
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      addTagPlate(-0.38, 0.95);
      addTerminals(0.46);
      break;
    }

    case 'inductor_coil': {
      addDinBase(0.66, 0.78, 0.14);
      const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.48, 0.38)), mats.cabinetSteel);
      core.position.set(0, 0, 0.36);
      core.castShadow = true;
      core.userData.componentId = comp.id;
      group.add(core);
      const winding = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 18)), mats.copperWire);
      winding.rotation.z = Math.PI / 2;
      winding.position.set(0, 0, 0.42);
      group.add(winding);
      addTagPlate(-0.28, 0.56, `${comp.props.inductanceMh ?? 10}mH`);
      addTerminals(0.26);
      break;
    }

    case 'heater_1ph':
    case 'heater_3ph': {
      const is3 = comp.type === 'heater_3ph';
      const w = is3 ? 1.18 : 0.54;
      // Stainless mounting flange
      const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.24, 0.22)), mats.chromeMetal);
      flange.position.set(0, 0.32, 0.28);
      flange.castShadow = true;
      group.add(flange);

      const coilMats: THREE.MeshStandardMaterial[] = [];
      const xs = is3 ? [-0.38, 0, 0.38] : [0];
      for (const x of xs) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x - 0.08, 0.24, 0.32),
          new THREE.Vector3(x - 0.1, -0.25, 0.46),
          new THREE.Vector3(x, -0.38, 0.46),
          new THREE.Vector3(x + 0.1, -0.25, 0.46),
          new THREE.Vector3(x + 0.08, 0.24, 0.32),
        ]);
        const mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x64748b,
            metalness: 0.75,
            roughness: 0.35,
            emissive: 0xea580c,
            emissiveIntensity: 0,
          })
        );
        coilMats.push(mat);
        const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 24, 0.042, 10, false)), mat);
        tube.castShadow = true;
        group.add(tube);
      }
      result.heaterCoilMats = coilMats;
      addTagPlate(0.32, 0.41);
      addTerminals(0.28);
      break;
    }

    case 'pilot_lamp':
    case 'buzzer': {
      addDinBase(0.58, 0.72, 0.36);
      const collar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 24)),
        mats.chromeMetal
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0, 0.44);
      collar.userData.componentId = comp.id;
      group.add(collar);

      const lampColorMap: Record<string, number> = {
        green: 0x22c55e,
        red: 0xef4444,
        amber: 0xf59e0b,
        blue: 0x0ea5e9,
      };
      const baseHex =
        comp.type === 'buzzer' ? 0xdc2626 : lampColorMap[comp.props.lampColor ?? 'green'] ?? 0x22c55e;
      const domeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseHex,
          emissive: baseHex,
          emissiveIntensity: 0.08,
          roughness: 0.18,
          metalness: 0.05,
        })
      );
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 20, 16)), domeMat);
      dome.scale.set(1, 1, 0.75);
      dome.position.set(0, 0, 0.52);
      group.add(dome);
      result.lampDomeMat = domeMat;

      addTagPlate(-0.28, 0.42);
      addTerminals(0.34);
      break;
    }

    case 'pushbutton_no':
    case 'pushbutton_nc':
    case 'estop_nc': {
      addDinBase(0.58, 0.72, 0.36);
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.21, 0.23, 0.12, 24)),
        mats.chromeMetal
      );
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 0, 0.44);
      bezel.userData.componentId = comp.id;
      group.add(bezel);

      const isStop = comp.type !== 'pushbutton_no';
      const capR = comp.type === 'estop_nc' ? 0.23 : 0.16;
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(capR, capR * 0.92, 0.16, 24)),
        isStop ? mats.redCap : mats.greenCap
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0, 0, 0.54);
      cap.castShadow = true;
      cap.userData.componentId = comp.id;
      group.add(cap);
      result.buttonCap = cap;

      addTagPlate(-0.28, 0.42);
      addTerminals(0.34);
      break;
    }

    case 'selector_switch': {
      addDinBase(0.62, 0.72, 0.36);
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.21, 0.23, 0.1, 24)),
        mats.chromeMetal
      );
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(0, 0, 0.44);
      group.add(bezel);

      const knobGroup = new THREE.Group();
      knobGroup.position.set(0, 0, 0.54);
      const knobBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 20)),
        mats.darkPolymer
      );
      knobBase.rotation.x = Math.PI / 2;
      knobBase.userData.componentId = comp.id;
      knobGroup.add(knobBase);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.3, 0.16)),
        mats.lightPolymer
      );
      handle.position.z = 0.06;
      handle.userData.componentId = comp.id;
      knobGroup.add(handle);
      group.add(knobGroup);
      result.selectorKnob = knobGroup;

      addTagPlate(-0.28, 0.42);
      addTerminals(0.34);
      break;
    }

    case 'proximity_sensor': {
      addDinBase(0.62, 0.72, 0.22);
      const barrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.58, 20)),
        mats.brassTerminal
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0, 0.48);
      barrel.castShadow = true;
      barrel.userData.componentId = comp.id;
      group.add(barrel);

      const face = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20)),
        mats.blueCap
      );
      face.rotation.x = Math.PI / 2;
      face.position.set(0, 0, 0.78);
      face.userData.componentId = comp.id;
      group.add(face);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.02, 10, 24)), ledMat);
      ring.position.set(0, 0, 0.62);
      group.add(ring);
      result.ledMat = ledMat;

      addTagPlate(-0.28, 0.28);
      addTerminals(0.28);
      break;
    }

    case 'compressor_1ph':
    case 'compressor_3ph':
    case 'compressor_inverter': {
      const is3Ph = comp.type === 'compressor_3ph';
      const isInv = comp.type === 'compressor_inverter';
      const defaultKw = is3Ph ? 3.7 : isInv ? 1.8 : 1.1;
      const kw = comp.props.ratedPowerKw ?? defaultKw;
      const specs = computeMotorNominalSpecs(comp.type, kw);

      // Steel mounting base
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 1.05, 0.08)),
        mats.charcoalPolymer
      );
      base.position.set(0, 0, 0.04);
      base.castShadow = true;
      base.receiveShadow = true;
      base.userData.componentId = comp.id;
      group.add(base);

      // Hermetic body
      const bodyColor = is3Ph ? 0x0f766e : isInv ? 0x1e293b : 0x18181b;
      const shellMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: bodyColor,
          metalness: 0.55,
          roughness: 0.3,
          clearcoat: 0.6,
        })
      );
      const cylH = is3Ph ? 1.15 : 0.9;
      const cylR = is3Ph ? 0.36 : 0.32;
      const shell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(cylR, cylR * 1.04, cylH, 26)),
        shellMat
      );
      shell.rotation.x = Math.PI / 2;
      shell.position.set(0, 0.02, 0.08 + cylH / 2);
      shell.castShadow = true;
      shell.userData.componentId = comp.id;
      group.add(shell);

      // Upper dome cap
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(cylR, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
        shellMat
      );
      dome.rotation.x = Math.PI / 2;
      dome.position.set(0, 0.02, 0.08 + cylH);
      dome.userData.componentId = comp.id;
      group.add(dome);

      // Copper suction & discharge stubs
      const suctPipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.38, 12)),
        mats.copperWire
      );
      suctPipe.rotation.z = Math.PI / 2;
      suctPipe.position.set(-0.36, 0.14, 0.08 + cylH * 0.72);
      group.add(suctPipe);

      const dischPipe = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 12)),
        mats.copperWire
      );
      dischPipe.rotation.z = Math.PI / 2;
      dischPipe.position.set(0.35, -0.05, 0.08 + cylH * 0.85);
      group.add(dischPipe);

      // Inverter top IPM module OR terminal box
      if (isInv) {
        const ipm = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.56, 0.38, 0.24)),
          mats.slateAccent
        );
        ipm.position.set(0, 0.36, 0.56);
        ipm.castShadow = true;
        ipm.userData.componentId = comp.id;
        group.add(ipm);
      } else {
        const jbox = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.32, 0.26, 0.2)),
          mats.darkPolymer
        );
        jbox.position.set(0, -0.34, 0.52);
        jbox.castShadow = true;
        jbox.userData.componentId = comp.id;
        group.add(jbox);
      }

      // Oil sight glass for 3ph scroll
      if (is3Ph) {
        const sight = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16)),
          mats.brassTerminal
        );
        sight.rotation.z = Math.PI / 2;
        sight.position.set(cylR + 0.01, -0.08, 0.42);
        group.add(sight);
      }

      // Rotating top shaft indicator
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0.02, 0.08 + cylH + cylR * 0.65);
      const hub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16)),
        mats.chromeMetal
      );
      hub.rotation.x = Math.PI / 2;
      rotorGroup.add(hub);
      for (let b = 0; b < 4; b++) {
        const vane = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.26, 0.035, 0.03)),
          isInv ? mats.blueCap : mats.amberCap
        );
        vane.rotation.z = (b * Math.PI) / 2;
        rotorGroup.add(vane);
      }
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 12)), ledMat);
      led.position.set(0.24, 0.38, 0.64);
      group.add(led);
      result.ledMat = ledMat;

      // Nameplate
      const npTex = trackTex(
        createMotorNameplateTexture(
          comp.tag || (is3Ph ? 'COMP3' : 'COMP'),
          kw,
          is3Ph,
          specs.nominalAmps,
          maxAnisotropy
        )
      );
      const npMat = trackMat(new THREE.MeshStandardMaterial({ map: npTex, roughness: 0.35, metalness: 0.4 }));
      const np = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.2)), npMat);
      np.position.set(0, -0.18, 0.09 + cylH * 0.55);
      group.add(np);

      addTerminals(0.22);
      break;
    }

    case 'condenser_fan':
    case 'evaporator_fan': {
      const isCond = comp.type === 'condenser_fan';
      const ringMat = isCond ? mats.charcoalPolymer : mats.lightPolymer;

      // Mounting backplate & shroud
      addDinBase(0.95, 0.95, 0.12);
      const shroud = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.4, 0.055, 14, 32)),
        ringMat
      );
      shroud.position.set(0, 0, 0.34);
      shroud.castShadow = true;
      shroud.userData.componentId = comp.id;
      group.add(shroud);

      // Protective cross bars
      for (let g = 0; g < 2; g++) {
        const bar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.76, 0.022, 0.022)),
          mats.chromeMetal
        );
        bar.position.set(0, 0, 0.44);
        bar.rotation.z = (g * Math.PI) / 2;
        group.add(bar);
      }

      // Spinning fan impeller
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0, 0.28);
      const hub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 18)),
        mats.darkPolymer
      );
      hub.rotation.x = Math.PI / 2;
      rotorGroup.add(hub);

      const bladeCount = isCond ? 4 : 5;
      for (let b = 0; b < bladeCount; b++) {
        const arm = new THREE.Group();
        arm.rotation.z = (b * Math.PI * 2) / bladeCount;
        const blade = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 0.25, 0.02)),
          isCond ? mats.slateAccent : mats.blueCap
        );
        blade.position.set(0, 0.2, 0);
        blade.rotation.y = 0.42;
        blade.castShadow = true;
        arm.add(blade);
        rotorGroup.add(arm);
      }
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      addTagPlate(-0.38, 0.45);
      addTerminals(0.22);
      break;
    }

    case 'run_capacitor':
    case 'start_capacitor': {
      const isRun = comp.type === 'run_capacitor';
      const uf = comp.props.capacitanceUf ?? (isRun ? 35 : 150);
      addDinBase(0.62, 0.8, 0.12);

      const capCan = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 22)),
        isRun ? mats.chromeMetal : mats.darkPolymer
      );
      capCan.rotation.x = Math.PI / 2;
      capCan.position.set(0, 0.02, 0.44);
      capCan.castShadow = true;
      capCan.userData.componentId = comp.id;
      group.add(capCan);

      const topRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 22)),
        mats.slateAccent
      );
      topRing.rotation.x = Math.PI / 2;
      topRing.position.set(0, 0.02, 0.76);
      group.add(topRing);

      // Dual spade lugs
      for (const sx of [-0.07, 0.07]) {
        const lug = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.035, 0.07, 0.1)),
          mats.brassTerminal
        );
        lug.position.set(sx, 0.02, 0.82);
        group.add(lug);
      }

      addTagPlate(-0.28, 0.78, `${uf}uF`);
      addTerminals(0.24);
      break;
    }

    case 'ptc_relay': {
      addDinBase(0.54, 0.64, 0.42);
      const disc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 18)),
        mats.charcoalPolymer
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, -0.06, 0.48);
      disc.userData.componentId = comp.id;
      group.add(disc);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.05)), ledMat);
      led.position.set(0, 0.16, 0.47);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.22, 0.47);
      addTerminals(0.32);
      break;
    }

    case 'defrost_timer': {
      addDinBase(0.95, 0.85, 0.56);
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.52, 0.12)),
        mats.charcoalPolymer
      );
      bezel.position.set(0, 0.08, 0.62);
      bezel.userData.componentId = comp.id;
      group.add(bezel);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'TD', 'COOL', '#4ade80');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.anisotropy = maxAnisotropy;
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: 0x0f172a,
          emissiveMap: tex,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.34)), screenMat);
      screen.position.set(0, 0.08, 0.69);
      screen.userData.componentId = comp.id;
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 12, 12)), ledMat);
      led.position.set(0.32, -0.24, 0.62);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.28, 0.62);
      addTerminals(0.44);
      break;
    }

    case 'defrost_heater': {
      addDinBase(0.55, 0.88, 0.16);
      const coilMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          emissive: 0xff4500,
          emissiveIntensity: 0,
          metalness: 0.65,
          roughness: 0.3,
        })
      );
      const uCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.1, -0.34, 0.26),
        new THREE.Vector3(-0.14, 0.22, 0.34),
        new THREE.Vector3(0, 0.34, 0.36),
        new THREE.Vector3(0.14, 0.22, 0.34),
        new THREE.Vector3(0.1, -0.34, 0.26),
      ]);
      const tube = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(uCurve, 28, 0.042, 12, false)),
        coilMat
      );
      tube.castShadow = true;
      tube.userData.componentId = comp.id;
      group.add(tube);
      result.heaterCoilMats = [coilMat];

      addTagPlate(0, 0.22);
      addTerminals(0.24);
      break;
    }

    case 'bimetal_thermostat': {
      addDinBase(0.52, 0.72, 0.24);
      const capsule = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 22)),
        mats.chromeMetal
      );
      capsule.rotation.x = Math.PI / 2;
      capsule.position.set(0, 0.04, 0.36);
      capsule.castShadow = true;
      capsule.userData.componentId = comp.id;
      group.add(capsule);

      const epoxyCap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 20)),
        mats.blueCap
      );
      epoxyCap.rotation.x = Math.PI / 2;
      epoxyCap.position.set(0, 0.04, 0.46);
      epoxyCap.userData.componentId = comp.id;
      group.add(epoxyCap);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.35 })
      );
      const ind = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.07, 0.04)), ledMat);
      ind.position.set(0, -0.18, 0.3);
      ind.userData.componentId = comp.id;
      group.add(ind);
      result.ledMat = ledMat;

      addTagPlate(-0.28, 0.3);
      addTerminals(0.24);
      break;
    }

    case 'hp_lp_switch': {
      addDinBase(0.68, 0.78, 0.44);
      const hood = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.58, 0.48, 0.14)),
        mats.slateAccent
      );
      hood.position.set(0, 0.04, 0.52);
      hood.castShadow = true;
      hood.userData.componentId = comp.id;
      group.add(hood);

      // Dual HP / LP flare fittings
      for (const fx of [-0.16, 0.16]) {
        const nut = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 6)),
          mats.brassTerminal
        );
        nut.position.set(fx, -0.36, 0.34);
        group.add(nut);

        const dial = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 18)),
          mats.lightPolymer
        );
        dial.rotation.x = Math.PI / 2;
        dial.position.set(fx, 0.1, 0.6);
        dial.userData.componentId = comp.id;
        group.add(dial);
      }

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 12)), ledMat);
      led.position.set(0, -0.1, 0.6);
      led.userData.componentId = comp.id;
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.22, 0.6);
      addTerminals(0.32);
      break;
    }

    case 'solenoid_valve':
    case 'four_way_valve': {
      const is4Way = comp.type === 'four_way_valve';
      addDinBase(is4Way ? 0.85 : 0.62, 0.74, 0.2);

      // Brass body & copper refrigerant stubs
      const brassBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(is4Way ? 0.52 : 0.34, 0.18, 0.22)),
        mats.brassTerminal
      );
      brassBody.position.set(0, -0.14, 0.34);
      brassBody.castShadow = true;
      group.add(brassBody);

      for (const px of is4Way ? [-0.28, 0.28] : [-0.22, 0.22]) {
        const pipe = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 12)),
          mats.copperWire
        );
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(px, -0.14, 0.34);
        group.add(pipe);
      }

      // Solenoid coil head
      const coilBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.34)),
        is4Way ? mats.charcoalPolymer : mats.blueCap
      );
      coilBox.position.set(0, 0.12, 0.42);
      coilBox.castShadow = true;
      coilBox.userData.componentId = comp.id;
      group.add(coilBox);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.04)), ledMat);
      led.position.set(0, 0.2, 0.6);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.28, 0.56);
      addTerminals(0.3);
      break;
    }

    case 'ac_split_unit':
    case 'fridge_unit': {
      const isAc = comp.type === 'ac_split_unit';
      const w = isAc ? 1.4 : 0.96;
      const h = isAc ? 0.72 : 1.05;
      const body = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w, h, 0.44)),
        mats.lightPolymer
      );
      body.position.set(0, 0, 0.26);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      if (isAc) {
        const louver = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w - 0.18, 0.12, 0.06)),
          mats.slateAccent
        );
        louver.position.set(0, -0.18, 0.49);
        group.add(louver);
      } else {
        const doorSeam = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w - 0.06, 0.03, 0.03)),
          mats.slateAccent
        );
        doorSeam.position.set(0, 0.08, 0.49);
        group.add(doorSeam);
        const handle = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.05, 0.38, 0.05)),
          mats.chromeMetal
        );
        handle.position.set(-0.34, -0.16, 0.5);
        group.add(handle);
      }

      // Live temperature screen
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || (isAc ? 'AC' : 'FRZ'), isAc ? '24°C' : '4°C', '#38bdf8');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.anisotropy = maxAnisotropy;
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: 0x0f172a,
          emissiveMap: tex,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.22)), screenMat);
      screen.position.set(isAc ? 0.28 : 0.12, isAc ? 0.14 : 0.28, 0.49);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      // Rotating fan rotor indicator
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(isAc ? -0.38 : -0.24, isAc ? 0.14 : 0.28, 0.5);
      const hub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14)),
        mats.darkPolymer
      );
      hub.rotation.x = Math.PI / 2;
      rotorGroup.add(hub);
      for (let b = 0; b < 4; b++) {
        const vane = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, 0.03, 0.02)),
          mats.blueCap
        );
        vane.rotation.z = (b * Math.PI) / 2;
        rotorGroup.add(vane);
      }
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 12, 12)), ledMat);
      led.position.set(isAc ? 0.58 : 0.36, isAc ? 0.24 : 0.38, 0.5);
      group.add(led);
      result.ledMat = ledMat;

      addTerminals(0.24);
      break;
    }

    case 'air_compressor':
    case 'hydraulic_pump': {
      const isAir = comp.type === 'air_compressor';
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.3, 0.85, 0.24)),
        mats.darkPolymer
      );
      base.position.set(0, 0, 0.14);
      base.castShadow = true;
      base.userData.componentId = comp.id;
      group.add(base);

      // Electric drive motor cylinder
      const motor = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 16)),
        isAir ? mats.pneumaticCyan : mats.hydraulicOrange
      );
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-0.26, 0, 0.45);
      motor.userData.componentId = comp.id;
      group.add(motor);

      // Pump/compressor head
      const head = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.42, 0.5, 0.42)),
        mats.slateAccent
      );
      head.position.set(0.32, 0, 0.44);
      head.userData.componentId = comp.id;
      group.add(head);

      // Spinning flywheel/pulley
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0.05, 0, 0.68);
      const wheel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 16)),
        mats.chromeMetal
      );
      wheel.rotation.x = Math.PI / 2;
      rotorGroup.add(wheel);
      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.03, 0.06)), mats.darkPolymer);
        spoke.rotation.z = (i * Math.PI) / 3;
        rotorGroup.add(spoke);
      }
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || (isAir ? 'COMP' : 'HPU'), '0 bar', isAir ? '#22d3ee' : '#fb923c');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.8 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.44, 0.22)), screenMat);
      screen.position.set(0.32, 0, 0.66);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      addTerminals(0.26);
      break;
    }

    case 'air_tank':
    case 'hydraulic_accumulator': {
      const isTank = comp.type === 'air_tank';
      const vessel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(isTank ? 0.34 : 0.26, isTank ? 0.34 : 0.26, isTank ? 0.92 : 0.68, 20)),
        isTank ? mats.pneumaticCyan : mats.redCap
      );
      if (isTank) vessel.rotation.z = Math.PI / 2;
      vessel.position.set(0, 0, 0.36);
      vessel.castShadow = true;
      vessel.userData.componentId = comp.id;
      group.add(vessel);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || (isTank ? 'TANK' : 'ACC'), '0 bar', isTank ? '#22d3ee' : '#fb923c');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.8 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.22)), screenMat);
      screen.position.set(0, 0, isTank ? 0.72 : 0.64);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      addTerminals(0.26);
      break;
    }

    case 'hydraulic_tank': {
      const tank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.22, 0.78, 0.56)),
        mats.cabinetSteel
      );
      tank.position.set(0, 0, 0.3);
      tank.castShadow = true;
      tank.userData.componentId = comp.id;
      group.add(tank);

      const lid = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.26, 0.82, 0.06)),
        mats.hydraulicOrange
      );
      lid.position.set(0, 0, 0.59);
      lid.userData.componentId = comp.id;
      group.add(lid);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'OIL', '42°C', '#fb923c');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.8 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.28)), screenMat);
      screen.position.set(0, 0, 0.63);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      addTerminals(0.26);
      break;
    }

    case 'frl_unit':
    case 'flow_control_valve':
    case 'check_valve':
    case 'pressure_relief_valve':
    case 'pressure_gauge':
    case 'pressure_switch': {
      const isGauge = comp.type === 'pressure_gauge';
      const isHyd = comp.type === 'pressure_relief_valve';
      addDinBase(isGauge ? 0.68 : 0.9, 0.72, 0.36);

      if (isGauge) {
        const dial = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 24)),
          mats.chromeMetal
        );
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 0.04, 0.45);
        dial.userData.componentId = comp.id;
        group.add(dial);
      } else {
        const block = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.84, 0.48, 0.26)),
          isHyd ? mats.hydraulicOrange : mats.brassTerminal
        );
        block.position.set(0, 0, 0.46);
        block.userData.componentId = comp.id;
        group.add(block);
      }

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'BAR', '0 bar', isHyd ? '#fb923c' : '#22d3ee');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.85 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.22)), screenMat);
      screen.position.set(0, 0.04, isGauge ? 0.54 : 0.6);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      addTerminals(0.32);
      break;
    }

    case 'hydraulic_return_filter': {
      addDinBase(0.84, 0.78, 0.28);
      const head = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.62, 0.22, 0.36)),
        mats.cabinetSteel
      );
      head.position.set(0, 0.24, 0.42);
      head.castShadow = true;
      head.userData.componentId = comp.id;
      group.add(head);

      const cartridge = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 16)),
        mats.hydraulicOrange
      );
      cartridge.position.set(0, -0.04, 0.42);
      cartridge.userData.componentId = comp.id;
      group.add(cartridge);

      const glassMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0xfef3c7,
          roughness: 0.12,
          metalness: 0.05,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        })
      );
      const glassBowl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.48, 24)),
        glassMat
      );
      glassBowl.position.set(0, -0.04, 0.42);
      glassBowl.renderOrder = 2;
      glassBowl.userData.componentId = comp.id;
      group.add(glassBowl);

      addTagPlate(-0.2, 0.56);
      addTerminals(0.32);
      break;
    }

    case 'valve_3_2_sol':
    case 'valve_5_2_sol':
    case 'valve_5_2_dbl':
    case 'valve_manual':
    case 'valve_4_3_hyd': {
      const isHyd = comp.type === 'valve_4_3_hyd';
      const wManifold = comp.type === 'valve_5_2_dbl' || isHyd ? 1.55 : 1.15;
      addDinBase(wManifold, 0.72, 0.34);

      const manifold = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(wManifold * 0.72, 0.46, 0.28)),
        isHyd ? mats.hydraulicOrange : mats.chromeMetal
      );
      manifold.position.set(0, 0, 0.46);
      manifold.castShadow = true;
      manifold.userData.componentId = comp.id;
      group.add(manifold);

      if (comp.type !== 'valve_manual') {
        const coilL = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 0.38, 0.3)),
          mats.darkPolymer
        );
        coilL.position.set(-wManifold * 0.36, 0, 0.46);
        coilL.userData.componentId = comp.id;
        group.add(coilL);
      } else {
        const lever = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 10)),
          mats.redCap
        );
        lever.rotation.z = 0.5;
        lever.position.set(-0.46, 0.14, 0.55);
        lever.userData.componentId = comp.id;
        group.add(lever);
      }

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'VLV', 'POS B', isHyd ? '#fb923c' : '#22d3ee');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.85 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.56, 0.24)), screenMat);
      screen.position.set(0, 0, 0.61);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x000000, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), ledMat);
      led.position.set(-wManifold * 0.36, 0.16, 0.62);
      group.add(led);
      result.ledMat = ledMat;

      addTerminals(0.32);
      break;
    }

    case 'cylinder_single':
    case 'cylinder_double':
    case 'hydraulic_tilt_cyl':
    case 'hydraulic_sideshift_cyl': {
      const isSingle = comp.type === 'cylinder_single';
      const isHydSpec = comp.type === 'hydraulic_tilt_cyl' || comp.type === 'hydraulic_sideshift_cyl';
      const barrelLen = isSingle ? 1.15 : 1.45;
      const barrel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(barrelLen, 0.46, 0.44)),
        comp.type === 'hydraulic_sideshift_cyl' ? mats.hydraulicOrange : mats.chromeMetal
      );
      barrel.position.set(-0.18, 0, 0.34);
      barrel.castShadow = true;
      barrel.userData.componentId = comp.id;
      group.add(barrel);

      const capL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.52, 0.5)), mats.cabinetSteel);
      capL.position.set(-0.18 - barrelLen / 2, 0, 0.34);
      capL.userData.componentId = comp.id;
      group.add(capL);

      const capR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.52, 0.5)), mats.cabinetSteel);
      capR.position.set(-0.18 + barrelLen / 2, 0, 0.34);
      capR.userData.componentId = comp.id;
      group.add(capR);

      // Moving Chrome Piston Rod
      const rodGroup = new THREE.Group();
      const baseX = -0.18 + barrelLen / 2 - 0.1;
      rodGroup.position.set(isHydSpec ? baseX + 0.325 : baseX, 0, 0.34);
      const rodShaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.68, 16)),
        mats.chromeMetal
      );
      rodShaft.rotation.z = Math.PI / 2;
      rodShaft.position.set(0.34, 0, 0);
      rodGroup.add(rodShaft);
      const rodTip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.18, 0.18)), mats.darkPolymer);
      rodTip.position.set(0.68, 0, 0);
      rodGroup.add(rodTip);
      group.add(rodGroup);
      result.pistonRod = rodGroup;
      result.pistonBaseX = baseX;

      addTagPlate(-0.32, 0.58);
      addTerminals(0.24);
      break;
    }

    case 'hydraulic_motor': {
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.52, 20)),
        mats.hydraulicOrange
      );
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 0, 0.34);
      body.castShadow = true;
      body.userData.componentId = comp.id;
      group.add(body);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0, 0.62);
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 14)),
        mats.chromeMetal
      );
      shaft.rotation.x = Math.PI / 2;
      rotorGroup.add(shaft);
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.04, 0.04)), mats.amberCap);
        blade.rotation.z = (i * Math.PI) / 4;
        rotorGroup.add(blade);
      }
      group.add(rotorGroup);
      result.motorRotor = rotorGroup;
      result.lastMotorDir = -1;

      addTagPlate(-0.36, 0.62);
      addTerminals(0.24);
      break;
    }

    case 'plc_cpu':
    case 'plc_s7_1200_ext':
    case 'plc_logo':
    case 'plc_schneider':
    case 'plc_delta':
    case 'plc_ab':
    case 'plc_eaton': {
      const isExt12 = comp.type === 'plc_s7_1200_ext';
      const isLogo = comp.type === 'plc_logo';
      const isSchneider = comp.type === 'plc_schneider';
      const isDelta = comp.type === 'plc_delta';
      const isAb = comp.type === 'plc_ab';
      const isEaton = comp.type === 'plc_eaton';
      const w = isExt12 ? 3.2 : isLogo || isEaton ? 1.65 : isDelta ? 1.7 : 1.8;
      const h = isLogo ? 1.05 : 1.15;
      addDinBase(w, h, 0.46);

      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.14, h - 0.16, 0.18)), mats.darkPolymer);
      face.position.set(0, 0, 0.52);
      face.castShadow = true;
      group.add(face);

      const accentMat = isLogo
        ? mats.darkPolymer
        : isSchneider
        ? mats.greenCap
        : isDelta
        ? mats.blueCap
        : isAb
        ? mats.amberCap
        : isEaton
        ? mats.redCap
        : mats.pneumaticCyan;
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.14, 0.08, 0.04)), accentMat);
      stripe.position.set(0, 0.34, 0.62);
      group.add(stripe);

      if (isLogo || isEaton) {
        // Built-in LCD display window
        const lcd = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.65, 0.38, 0.05)),
          isEaton ? mats.blueCap : mats.pneumaticCyan
        );
        lcd.position.set(-0.25, 0.02, 0.62);
        group.add(lcd);
        // D-Pad OK button
        const dpad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16)), mats.slateAccent);
        dpad.rotation.x = Math.PI / 2;
        dpad.position.set(0.38, 0.02, 0.62);
        group.add(dpad);
      }

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, roughness: 0.3 })
      );
      const runLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.04)), ledMat);
      runLed.position.set(0.45, 0.18, 0.62);
      group.add(runLed);
      result.ledMat = ledMat;

      const modelLabel = isExt12
        ? 'S7-1200+DO'
        : isLogo
        ? 'LOGO! 8'
        : isSchneider
        ? 'M221 PLC'
        : isDelta
        ? 'DELTA DVP'
        : isAb
        ? 'MICRO 850'
        : isEaton
        ? 'EASY E4'
        : 'S7-1200';
      addTagPlate(-0.25, 0.62, modelLabel);
      addTerminals(0.38);
      break;
    }

    case 'hmi_touch': {
      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.0, 0.15)), mats.darkPolymer);
      bezel.position.set(0, 0, 0.3);
      group.add(bezel);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 140;
      updateDigitalScreenCanvas(canvas, comp.tag || 'HMI', 'READY 24V', '#38bdf8');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;

      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.3, 0.8)), screenMat);
      screen.position.set(0, 0, 0.38);
      group.add(screen);

      result.screenCanvas = canvas;
      result.screenTex = tex;
      addTagPlate(0, 0.42, 'HMI 7"');
      addTerminals(0.25);
      break;
    }

    case 'digital_display': {
      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.8, 0.18)), mats.darkPolymer);
      bezel.position.set(0, 0, 0.32);
      group.add(bezel);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'DSP', `0 ${comp.props.displayUnit ?? 'V'}`, '#22d3ee');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;

      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.58)), screenMat);
      screen.position.set(0, 0, 0.42);
      group.add(screen);

      result.screenCanvas = canvas;
      result.screenTex = tex;
      addTagPlate(0, 0.44, 'PANEL METER');
      addTerminals(0.26);
      break;
    }

    case 'time_clock': {
      addDinBase(1.0, 1.0, 0.42);
      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.88, 0.16)), mats.lightPolymer);
      face.position.set(0, 0, 0.48);
      group.add(face);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, 'RTC SWITCH', '08:00', '#4ade80');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;

      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.7,
          roughness: 0.25,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.72, 0.46)), screenMat);
      screen.position.set(0, 0.06, 0.57);
      group.add(screen);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.04)), ledMat);
      led.position.set(0.26, -0.26, 0.57);
      group.add(led);
      result.ledMat = ledMat;

      result.screenCanvas = canvas;
      result.screenTex = tex;
      addTagPlate(0, 0.58, 'DIGITAL TIMER');
      addTerminals(0.35);
      break;
    }

    case 'hour_meter': {
      const housing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.9, 0.3)), mats.darkPolymer);
      housing.position.set(0, 0, 0.35);
      group.add(housing);

      // Dial face
      const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 32)), mats.cabinetSteel);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, -0.04, 0.51);
      group.add(dial);

      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.02, 12, 32)), mats.chromeMetal);
      rim.position.set(0, -0.04, 0.53);
      group.add(rim);

      // Clock Hands pivots
      const hourPivot = new THREE.Group();
      hourPivot.position.set(0, -0.04, 0.54);
      const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.18, 0.015)), mats.darkPolymer);
      hourHand.position.set(0, 0.09, 0);
      hourPivot.add(hourHand);
      group.add(hourPivot);

      const minPivot = new THREE.Group();
      minPivot.position.set(0, -0.04, 0.55);
      const minHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.26, 0.015)), mats.darkPolymer);
      minHand.position.set(0, 0.13, 0);
      minPivot.add(minHand);
      group.add(minPivot);

      const secPivot = new THREE.Group();
      secPivot.position.set(0, -0.04, 0.56);
      const secHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.28, 0.015)), mats.redCap);
      secHand.position.set(0, 0.14, 0);
      secPivot.add(secHand);
      group.add(secPivot);

      result.clockHands = { hour: hourPivot, minute: minPivot, second: secPivot };

      const canvas = document.createElement('canvas');
      canvas.width = 180;
      canvas.height = 64;
      updateDigitalScreenCanvas(canvas, 'HOURS', '0000.0h', '#4ade80');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;

      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.65,
          roughness: 0.25,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.48, 0.18)), screenMat);
      screen.position.set(0, 0.28, 0.52);
      group.add(screen);

      result.screenCanvas = canvas;
      result.screenTex = tex;
      addTagPlate(0, 0.56, 'HOUR METER');
      addTerminals(0.28);
      break;
    }

    case 'programming_pc': {
      // Desk Base & Keyboard
      const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.36, 0.08)), mats.darkPolymer);
      desk.position.set(0, -0.28, 0.26);
      group.add(desk);

      const kbd = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.22, 0.03)), mats.slateAccent);
      kbd.position.set(-0.15, -0.28, 0.31);
      group.add(kbd);

      const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.18, 0.03)), mats.slateAccent);
      mouse.position.set(0.42, -0.28, 0.31);
      group.add(mouse);

      // Monitor Stand & Widescreen
      const arm = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 12)), mats.chromeMetal);
      arm.position.set(0, -0.1, 0.32);
      group.add(arm);

      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.76, 0.08)), mats.darkPolymer);
      frame.position.set(0, 0.15, 0.35);
      group.add(frame);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 140;
      updateDigitalScreenCanvas(canvas, 'SCADA / PLC IDE', 'LAD / FBD / ST', '#38bdf8');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;

      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: 0xffffff,
          emissiveIntensity: 0.8,
          roughness: 0.2,
        })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 0.66)), screenMat);
      screen.position.set(0, 0.15, 0.4);
      group.add(screen);

      result.screenCanvas = canvas;
      result.screenTex = tex;

      // Mini PC Tower
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.55, 0.45)), mats.darkPolymer);
      tower.position.set(0.55, 0.05, 0.28);
      group.add(tower);

      addTagPlate(0, 0.42, 'SCADA PC');
      addTerminals(0.24);
      break;
    }

    case 'burner_flame': {
      const casing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.9, 0.6)), mats.redCap);
      casing.position.set(-0.2, 0, 0.3);
      group.add(casing);
      const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 16)), mats.chromeMetal);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.set(0.6, 0, 0.3);
      group.add(nozzle);
      addTagPlate(-0.2, 0.62, 'BURNER');
      addTerminals(0.35);
      break;
    }

    case 'electric_hoist': {
      const motorBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 16)), mats.amberCap);
      motorBody.rotation.z = Math.PI / 2;
      motorBody.position.set(-0.35, 0, 0.35);
      group.add(motorBody);
      const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.6, 16)), mats.darkPolymer);
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0.35, 0, 0.35);
      group.add(drum);
      addTagPlate(0, 0.62, 'HOIST 5T');
      addTerminals(0.38);
      break;
    }

    case 'forklift_controller_48v': {
      addDinBase(1.8, 1.1, 0.45);
      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.95, 0.18)), mats.darkPolymer);
      face.position.set(0, 0, 0.52);
      face.castShadow = true;
      group.add(face);
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.08, 0.04)), mats.hydraulicOrange);
      stripe.position.set(0, 0.32, 0.62);
      group.add(stripe);
      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, roughness: 0.3 })
      );
      const runLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.04)), ledMat);
      runLed.position.set(0.45, 0.15, 0.62);
      group.add(runLed);
      result.ledMat = ledMat;
      addTagPlate(-0.25, 0.62, 'TOYOTA SAS 48V');
      addTerminals(0.38);
      break;
    }

    case 'forklift_mast_forks': {
      // Heavy Industrial Mounting Floor Plinth + Hydraulic Manifold Strip
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.7, 0.14, 2.5)),
        mats.cabinetSteel
      );
      plinth.position.set(0, -1.36, 1.28);
      plinth.receiveShadow = true;
      plinth.castShadow = true;
      plinth.userData.componentId = comp.id;
      group.add(plinth);

      // Manifold Block near backplate for the 6 hydraulic hoses
      const manifold = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.35, 0.3, 0.34)),
        mats.darkPolymer
      );
      manifold.position.set(0, -1.56, 0.25);
      manifold.castShadow = true;
      manifold.userData.componentId = comp.id;
      group.add(manifold);

      // === TOYOTA 8FB 48V FORKLIFT CHASSIS (facing +Z so Lift=Y, SideShift=X, Tilt=rotX) ===
      const vehicleRoot = new THREE.Group();
      vehicleRoot.position.set(0, -1.28, 1.15);
      group.add(vehicleRoot);

      // Main Lower Steel Frame & 48V Battery Compartment
      const lowerFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.18, 0.36, 1.38)),
        mats.charcoalPolymer
      );
      lowerFrame.position.set(0, 0.34, -0.18);
      lowerFrame.castShadow = true;
      lowerFrame.userData.componentId = comp.id;
      vehicleRoot.add(lowerFrame);

      // Rear Signature Toyota Safety-Orange Counterweight
      const cwMain = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.22, 0.68, 0.62)),
        mats.hydraulicOrange
      );
      cwMain.position.set(0, 0.56, -0.68);
      cwMain.castShadow = true;
      cwMain.userData.componentId = comp.id;
      vehicleRoot.add(cwMain);

      // Side Body Fairings (Orange Toyota Trim)
      for (const sx of [-0.54, 0.54]) {
        const panel = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.92)),
          mats.hydraulicOrange
        );
        panel.position.set(sx, 0.54, -0.1);
        panel.castShadow = true;
        panel.userData.componentId = comp.id;
        vehicleRoot.add(panel);
      }

      // 4 Industrial Rubber Tires + Steel Wheel Hubs
      const wheelSpecs: Array<[number, number, number, number]> = [
        [-0.64, 0.28, 0.34, 0.28],
        [0.64, 0.28, 0.34, 0.28],
        [-0.58, 0.22, -0.72, 0.22],
        [0.58, 0.22, -0.72, 0.22],
      ];
      for (const [wxPos, wyPos, wzPos, rWheel] of wheelSpecs) {
        const tire = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rWheel, rWheel, 0.18, 22)),
          mats.darkPolymer
        );
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wxPos, wyPos, wzPos);
        tire.castShadow = true;
        tire.userData.componentId = comp.id;
        vehicleRoot.add(tire);

        const rim = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rWheel * 0.54, rWheel * 0.54, 0.195, 16)),
          mats.chromeMetal
        );
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wxPos, wyPos, wzPos);
        vehicleRoot.add(rim);
      }

      // 48V Traction Battery Lid & Operator Suspension Seat
      const batteryHood = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.64)),
        mats.darkPolymer
      );
      batteryHood.position.set(0, 0.72, -0.18);
      vehicleRoot.add(batteryHood);

      const seatCushion = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.42)),
        mats.charcoalPolymer
      );
      seatCushion.position.set(0, 0.84, -0.22);
      vehicleRoot.add(seatCushion);
      const seatBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.44, 0.42, 0.1)),
        mats.charcoalPolymer
      );
      seatBack.position.set(0, 1.06, -0.4);
      seatBack.rotation.x = -0.14;
      vehicleRoot.add(seatBack);

      // Steering Column + Wheel + 3 Cabin Hydraulic Levers
      const steerCol = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.56, 12)),
        mats.darkPolymer
      );
      steerCol.position.set(0, 0.94, 0.2);
      steerCol.rotation.x = -0.35;
      vehicleRoot.add(steerCol);
      const steerWheel = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.15, 0.025, 10, 22)),
        mats.darkPolymer
      );
      steerWheel.position.set(0, 1.18, 0.11);
      steerWheel.rotation.x = 1.22;
      vehicleRoot.add(steerWheel);

      // 3 Cabin Levers (Lift, Side-Shift, Tilt)
      const leverColors = [mats.hydraulicOrange, mats.amberCap, mats.blueCap];
      for (let li = 0; li < 3; li++) {
        const lx = 0.24 + li * 0.08;
        const rod = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8)),
          mats.chromeMetal
        );
        rod.position.set(lx, 1.04, 0.22);
        vehicleRoot.add(rod);
        const knob = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.026, 10, 10)),
          leverColors[li]
        );
        knob.position.set(lx, 1.15, 0.22);
        vehicleRoot.add(knob);
      }

      // ROPS Overhead Safety Cage Pillars + Roof Grid + Amber Strobe Beacon + LED Headlights
      const pillarPositions: Array<[number, number, number, number]> = [
        [-0.48, 1.32, -0.62, 0.12],
        [0.48, 1.32, -0.62, 0.12],
        [-0.48, 1.26, 0.34, -0.18],
        [0.48, 1.26, 0.34, -0.18],
      ];
      for (const [px, py, pz, rx] of pillarPositions) {
        const pillar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.07, 1.16, 0.07)),
          mats.darkPolymer
        );
        pillar.position.set(px, py, pz);
        pillar.rotation.x = rx;
        pillar.castShadow = true;
        vehicleRoot.add(pillar);
      }
      const roofTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.06, 0.07, 0.94)),
        mats.darkPolymer
      );
      roofTop.position.set(0, 1.84, -0.14);
      roofTop.castShadow = true;
      vehicleRoot.add(roofTop);

      // Flashing Strobe Beacon on Overhead Guard
      const beaconMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.15,
          roughness: 0.25,
        })
      );
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.11, 16)),
        beaconMat
      );
      beacon.position.set(0, 1.93, -0.45);
      vehicleRoot.add(beacon);
      result.forkliftBeaconMat = beaconMat;

      // Twin Front LED Headlights
      for (const hx of [-0.42, 0.42]) {
        const lamp = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.1, 0.07, 0.06)),
          mats.amberCap
        );
        lamp.position.set(hx, 1.72, 0.32);
        vehicleRoot.add(lamp);
      }

      // Twin Chassis-to-Mast Hydraulic Tilt Cylinders
      const tiltRodGroup = new THREE.Group();
      for (const tx of [-0.3, 0.3]) {
        const tiltBarrel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 14)),
          mats.charcoalPolymer
        );
        tiltBarrel.rotation.x = Math.PI / 2;
        tiltBarrel.position.set(tx, 0.56, 0.24);
        vehicleRoot.add(tiltBarrel);

        const tiltRod = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 12)),
          mats.chromeMetal
        );
        tiltRod.rotation.x = Math.PI / 2;
        tiltRod.position.set(tx, 0.56, 0.48);
        tiltRodGroup.add(tiltRod);
      }
      vehicleRoot.add(tiltRodGroup);
      result.forkliftTiltRod = tiltRodGroup;

      // === TILTING TELESCOPIC MAST ASSEMBLY (Pivots at front axle for +6° / -10° tilt) ===
      const mastTiltPivot = new THREE.Group();
      mastTiltPivot.position.set(0, 0.32, 0.56);
      vehicleRoot.add(mastTiltPivot);
      result.forkliftMastTiltPivot = mastTiltPivot;

      // Outer Fixed Mast Channels (Left & Right) + Crossbeams
      for (const mx of [-0.36, 0.36]) {
        const outerRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.1, 1.85, 0.14)),
          mats.charcoalPolymer
        );
        outerRail.position.set(mx, 0.9, 0);
        outerRail.castShadow = true;
        outerRail.userData.componentId = comp.id;
        mastTiltPivot.add(outerRail);
      }
      const mastCrossTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.82, 0.09, 0.12)),
        mats.charcoalPolymer
      );
      mastCrossTop.position.set(0, 1.78, -0.02);
      mastTiltPivot.add(mastCrossTop);

      // Central Free-Lift Chrome Hydraulic Cylinder inside Mast
      const centerLiftCyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 1.55, 16)),
        mats.hydraulicOrange
      );
      centerLiftCyl.position.set(0, 0.78, -0.02);
      mastTiltPivot.add(centerLiftCyl);

      // Inner Telescopic Mast Stage (rises with high lift)
      const innerMastGroup = new THREE.Group();
      for (const mx of [-0.27, 0.27]) {
        const innerRail = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.075, 1.75, 0.1)),
          mats.cabinetSteel
        );
        innerRail.position.set(mx, 0.88, 0.04);
        innerRail.castShadow = true;
        innerMastGroup.add(innerRail);
      }
      const innerLiftRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 1.45, 14)),
        mats.chromeMetal
      );
      innerLiftRod.position.set(0, 0.92, -0.02);
      innerMastGroup.add(innerLiftRod);
      mastTiltPivot.add(innerMastGroup);
      result.forkliftInnerMast = innerMastGroup;

      // === MOVING LIFT CARRIAGE + SIDE-SHIFT CARRIAGE + DUAL FORKS ("سكاكين الرفع") ===
      const carriageGroup = new THREE.Group();
      carriageGroup.position.set(0, 0.08, 0.12);
      mastTiltPivot.add(carriageGroup);
      result.forkliftCarriage = carriageGroup;

      // Fixed Side-Shift Cylinder Body mounted across carriage
      const ssBarrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 14)),
        mats.hydraulicOrange
      );
      ssBarrel.rotation.z = Math.PI / 2;
      ssBarrel.position.set(0, 0.24, 0.02);
      carriageGroup.add(ssBarrel);

      // Side-Shifting Fork Apron + Backrest + Forged Steel Forks + Pallet
      const sideShiftGroup = new THREE.Group();
      carriageGroup.add(sideShiftGroup);
      result.forkliftSideShift = sideShiftGroup;

      // Chrome Side-Shift Piston Rod sliding laterally
      const ssRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 12)),
        mats.chromeMetal
      );
      ssRod.rotation.z = Math.PI / 2;
      ssRod.position.set(0, 0.24, 0.02);
      sideShiftGroup.add(ssRod);

      // Carriage Apron Frame & Load Backrest
      const backrestTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.07, 0.05)),
        mats.hydraulicOrange
      );
      backrestTop.position.set(0, 0.44, 0.06);
      sideShiftGroup.add(backrestTop);
      const backrestBot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.84, 0.08, 0.06)),
        mats.hydraulicOrange
      );
      backrestBot.position.set(0, 0.08, 0.06);
      sideShiftGroup.add(backrestBot);
      for (const bx of [-0.36, -0.12, 0.12, 0.36]) {
        const bar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.04, 0.38, 0.04)),
          mats.darkPolymer
        );
        bar.position.set(bx, 0.26, 0.06);
        sideShiftGroup.add(bar);
      }

      // Twin Forged Steel Forks ("سكاكين الرفع")
      for (const fx of [-0.22, 0.22]) {
        const forkShank = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, 0.42, 0.05)),
          mats.chromeMetal
        );
        forkShank.position.set(fx, 0.18, 0.1);
        forkShank.castShadow = true;
        forkShank.userData.componentId = comp.id;
        sideShiftGroup.add(forkShank);

        const forkBlade = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.11, 0.045, 0.92)),
          mats.chromeMetal
        );
        forkBlade.position.set(fx, -0.01, 0.56);
        forkBlade.castShadow = true;
        forkBlade.userData.componentId = comp.id;
        sideShiftGroup.add(forkBlade);
      }

      // Wooden Euro-Pallet + Industrial Crate sitting cleanly on the forks
      const palletMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78, metalness: 0.05 })
      );
      const cargoMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.62, metalness: 0.08 })
      );
      const palletDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 0.08, 0.72)),
        palletMat
      );
      palletDeck.position.set(0, 0.055, 0.56);
      palletDeck.castShadow = true;
      palletDeck.userData.componentId = comp.id;
      sideShiftGroup.add(palletDeck);

      const cargoBox = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.64, 0.42, 0.6)),
        cargoMat
      );
      cargoBox.position.set(0, 0.31, 0.56);
      cargoBox.castShadow = true;
      cargoBox.userData.componentId = comp.id;
      sideShiftGroup.add(cargoBox);

      addTagPlate(-1.42, 2.54, 'TOYOTA 8FB 48V');
      addTerminals(0.32);
      break;
    }

    case 'mechanical_gearbox': {
      addDinBase(2.1, 1.48, 0.16);
      const explodeParts: Array<{
        obj: THREE.Object3D;
        basePos: THREE.Vector3;
        explodeOffset: THREE.Vector3;
      }> = [];
      const shafts: Array<{ obj: THREE.Object3D; ratio: number }> = [];

      const regExplode = (obj: THREE.Object3D, ex: number, ey: number, ez: number) => {
        explodeParts.push({
          obj,
          basePos: obj.position.clone(),
          explodeOffset: new THREE.Vector3(ex, ey, ez),
        });
      };

      // Cast-iron & machined steel materials with clear roughness/metalness separation
      const castIronMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.68 })
      );
      const machinedSteelMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 })
      );
      const gearAlloyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.86 })
      );
      const bronzeMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.88 })
      );
      const sealMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.82, metalness: 0.08 })
      );

      // Helper to build a true toothed gear via ExtrudeGeometry
      const buildGearMesh = (outerR: number, innerR: number, teeth: number, thickness: number, mat: THREE.Material) => {
        const shape = new THREE.Shape();
        const step = (Math.PI * 2) / teeth;
        for (let i = 0; i < teeth; i++) {
          const a0 = i * step;
          const a1 = a0 + step * 0.24;
          const a2 = a0 + step * 0.32;
          const a3 = a0 + step * 0.68;
          const a4 = a0 + step * 0.76;
          const rRoot = outerR * 0.86;
          const p0x = Math.cos(a0) * rRoot;
          const p0y = Math.sin(a0) * rRoot;
          if (i === 0) shape.moveTo(p0x, p0y);
          else shape.lineTo(p0x, p0y);
          shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
          shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
          shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
          shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
        }
        shape.closePath();
        const bore = new THREE.Path();
        bore.absarc(0, 0, innerR, 0, Math.PI * 2, true);
        shape.holes.push(bore);

        const g = trackGeo(
          new THREE.ExtrudeGeometry(shape, {
            depth: thickness,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.012,
            bevelSegments: 2,
          })
        );
        g.translate(0, 0, -thickness / 2);
        const m = new THREE.Mesh(g, mat);
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData.componentId = comp.id;
        return m;
      };

      // Helper to build a Deep-Groove Ball Bearing
      const buildBearing = (rOuter: number, rInner: number, width: number) => {
        const bGroup = new THREE.Group();
        const outerRing = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rOuter, rOuter, width, 20, 1, true)),
          machinedSteelMat
        );
        outerRing.rotation.x = Math.PI / 2;
        outerRing.userData.componentId = comp.id;
        bGroup.add(outerRing);

        const innerRing = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rInner, rInner, width, 20)),
          machinedSteelMat
        );
        innerRing.rotation.x = Math.PI / 2;
        innerRing.userData.componentId = comp.id;
        bGroup.add(innerRing);

        const rMid = (rOuter + rInner) / 2;
        const ballR = Math.max(0.018, (rOuter - rInner) * 0.34);
        const ballGeo = trackGeo(new THREE.SphereGeometry(ballR, 10, 10));
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const ball = new THREE.Mesh(ballGeo, mats.chromeMetal);
          ball.position.set(Math.cos(ang) * rMid, Math.sin(ang) * rMid, 0);
          ball.userData.componentId = comp.id;
          bGroup.add(ball);
        }
        return bGroup;
      };

      const gbxRoot = new THREE.Group();
      gbxRoot.position.set(0, -0.06, 0.62);
      group.add(gbxRoot);

      // 1. Rear Cast-Iron Ribbed Housing Half
      const rearHousing = new THREE.Group();
      const rearCase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.18, 1.24, 0.24)),
        castIronMat
      );
      rearCase.position.set(0, 0, -0.2);
      rearCase.castShadow = true;
      rearCase.userData.componentId = comp.id;
      rearHousing.add(rearCase);
      // Radial stiffening ribs & mounting feet
      for (const fx of [-0.46, 0.46]) {
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.36)), castIronMat);
        foot.position.set(fx, -0.62, -0.14);
        foot.userData.componentId = comp.id;
        rearHousing.add(foot);
      }
      const brassPlugRear = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12)),
        bronzeMat
      );
      brassPlugRear.rotation.z = Math.PI / 2;
      brassPlugRear.position.set(-0.62, -0.28, -0.16);
      brassPlugRear.userData.componentId = comp.id;
      rearHousing.add(brassPlugRear);
      gbxRoot.add(rearHousing);
      regExplode(rearHousing, 0, 0, -0.52);

      // 2. Upper Input Pinion Shaft + Helical Pinion Gear
      const inputShaftGrp = new THREE.Group();
      inputShaftGrp.position.set(-0.22, 0.26, 0.02);
      const inRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.72, 16)),
        machinedSteelMat
      );
      inRod.rotation.x = Math.PI / 2;
      inRod.castShadow = true;
      inRod.userData.componentId = comp.id;
      inputShaftGrp.add(inRod);
      const pinionGear = buildGearMesh(0.18, 0.06, 14, 0.14, gearAlloyMat);
      pinionGear.position.set(0, 0, -0.05);
      inputShaftGrp.add(pinionGear);
      gbxRoot.add(inputShaftGrp);
      shafts.push({ obj: inputShaftGrp, ratio: 1 });
      regExplode(inputShaftGrp, -0.24, 0.28, 0.18);

      // 3. Center Intermediate Compound Countershaft + 2 Helical Gears
      const midShaftGrp = new THREE.Group();
      midShaftGrp.position.set(0.14, 0.1, 0.02);
      const midRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.54, 16)),
        machinedSteelMat
      );
      midRod.rotation.x = Math.PI / 2;
      midRod.castShadow = true;
      midRod.userData.componentId = comp.id;
      midShaftGrp.add(midRod);
      const midLargeGear = buildGearMesh(0.28, 0.065, 22, 0.13, gearAlloyMat);
      midLargeGear.position.set(0, 0, -0.05);
      midShaftGrp.add(midLargeGear);
      const midPinion = buildGearMesh(0.15, 0.065, 12, 0.13, machinedSteelMat);
      midPinion.position.set(0, 0, 0.11);
      midShaftGrp.add(midPinion);
      gbxRoot.add(midShaftGrp);
      shafts.push({ obj: midShaftGrp, ratio: -14 / 22 });
      regExplode(midShaftGrp, 0.22, 0.1, 0.48);

      // 4. Lower Output Splined Shaft + Large Helical Bull Gear
      const outShaftGrp = new THREE.Group();
      outShaftGrp.position.set(-0.08, -0.26, 0.16);
      const outRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.88, 16)),
        machinedSteelMat
      );
      outRod.rotation.x = Math.PI / 2;
      outRod.castShadow = true;
      outRod.userData.componentId = comp.id;
      outShaftGrp.add(outRod);
      // Splines on protruding front output shaft
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const spline = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.022, 0.022, 0.34)),
          mats.chromeMetal
        );
        spline.position.set(Math.cos(ang) * 0.085, Math.sin(ang) * 0.085, 0.27);
        spline.rotation.z = ang;
        spline.userData.componentId = comp.id;
        outShaftGrp.add(spline);
      }
      const bullGear = buildGearMesh(0.36, 0.085, 28, 0.14, gearAlloyMat);
      bullGear.position.set(0, 0, -0.04);
      outShaftGrp.add(bullGear);
      gbxRoot.add(outShaftGrp);
      shafts.push({ obj: outShaftGrp, ratio: (14 / 22) * (12 / 28) });
      regExplode(outShaftGrp, -0.14, -0.26, 0.78);

      // 5. Ball Bearings, Bronze Thrust Washer & Shaft Oil Seal
      const bearing1 = buildBearing(0.15, 0.08, 0.07);
      bearing1.position.set(-0.22, 0.26, 0.24);
      gbxRoot.add(bearing1);
      regExplode(bearing1, -0.24, 0.28, 1.02);

      const bearing2 = buildBearing(0.18, 0.095, 0.08);
      bearing2.position.set(-0.08, -0.26, 0.28);
      gbxRoot.add(bearing2);
      regExplode(bearing2, -0.14, -0.26, 1.08);

      const bronzeWasher = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.11, 0.024, 10, 20)),
        bronzeMat
      );
      bronzeWasher.position.set(-0.08, -0.26, 0.34);
      bronzeWasher.userData.componentId = comp.id;
      gbxRoot.add(bronzeWasher);
      regExplode(bronzeWasher, -0.14, -0.26, 1.24);

      const oilSeal = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.13, 0.026, 10, 20)),
        sealMat
      );
      oilSeal.position.set(-0.08, -0.26, 0.38);
      oilSeal.userData.componentId = comp.id;
      gbxRoot.add(oilSeal);
      regExplode(oilSeal, -0.14, -0.26, 1.38);

      // 6. Front Cast-Iron Ribbed Cover + Radial Ribs + Brass Fitting
      const frontCover = new THREE.Group();
      frontCover.position.set(0, 0, 0.26);
      const frontBell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.56, 0.62, 0.22, 24)),
        castIronMat
      );
      frontBell.rotation.x = Math.PI / 2;
      frontBell.castShadow = true;
      frontBell.userData.componentId = comp.id;
      frontCover.add(frontBell);
      // Radial stiffening ribs on front face
      for (let r = 0; r < 8; r++) {
        const ang = (r / 8) * Math.PI * 2;
        const rib = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.035, 0.04)),
          castIronMat
        );
        rib.position.set(Math.cos(ang) * 0.34, Math.sin(ang) * 0.34, 0.11);
        rib.rotation.z = ang;
        rib.userData.componentId = comp.id;
        frontCover.add(rib);
      }
      const brassFlange = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.08)),
        machinedSteelMat
      );
      brassFlange.position.set(-0.36, 0.14, 0.11);
      brassFlange.userData.componentId = comp.id;
      frontCover.add(brassFlange);
      const brassValve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.16, 12)),
        bronzeMat
      );
      brassValve.rotation.x = Math.PI / 2;
      brassValve.position.set(-0.36, 0.14, 0.18);
      brassValve.userData.componentId = comp.id;
      frontCover.add(brassValve);
      gbxRoot.add(frontCover);
      regExplode(frontCover, 0, 0, 1.54);

      // 7. M10 Perimeter Hex Cap Bolts
      const boltGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 6));
      for (let b = 0; b < 8; b++) {
        const ang = (b / 8) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, mats.chromeMetal);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(Math.cos(ang) * 0.53, Math.sin(ang) * 0.53, 0.37);
        bolt.userData.componentId = comp.id;
        gbxRoot.add(bolt);
        regExplode(bolt, Math.cos(ang) * 0.08, Math.sin(ang) * 0.08, 1.92);
      }

      result.gearboxExplodeParts = explodeParts;
      result.gearboxShafts = shafts;

      // Digital Telemetry Plate on Base
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 128;
      updateDigitalScreenCanvas(canvas, comp.tag || 'GBX', 'HELICAL 7.5:1', '#38bdf8');
      const tex = trackTex(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const screenMat = trackMat(
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x0f172a, emissiveMap: tex, emissiveIntensity: 0.85 })
      );
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.24)), screenMat);
      screen.position.set(0.62, -0.52, 0.18);
      group.add(screen);
      result.screenCanvas = canvas;
      result.screenTex = tex;

      addTagPlate(-0.62, 0.72);
      addTerminals(0.24);
      break;
    }

    case 'load_cell': {
      addDinBase(0.9, 0.65, 0.38);
      const beamMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.8,
          roughness: 0.25,
        })
      );
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.46, 0.22)), beamMat);
      beam.position.set(0, 0, 0.48);
      beam.castShadow = true;
      beam.userData.componentId = comp.id;
      group.add(beam);

      // Loading button (chrome)
      const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16)), mats.chromeMetal);
      btn.position.set(0.24, 0.16, 0.62);
      btn.rotation.x = Math.PI / 2;
      group.add(btn);

      // Strain relief cutout
      const cutout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 16)), mats.darkPolymer);
      cutout.position.set(0, 0, 0.48);
      cutout.rotation.x = Math.PI / 2;
      group.add(cutout);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, roughness: 0.3 })
      );
      const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.04)), ledMat);
      led.position.set(-0.28, 0.12, 0.6);
      group.add(led);
      result.ledMat = ledMat;

      addTagPlate(-0.26, 0.6);
      addTerminals(0.28);
      break;
    }

    default: {
      // aux contacts, timer contacts, overload contacts, fuse, limit switches, float, thermostat
      addDinBase(0.56, 0.74, 0.42);
      const face = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.44, 0.14)),
        mats.lightPolymer
      );
      face.position.set(0, 0, 0.5);
      face.castShadow = true;
      face.userData.componentId = comp.id;
      group.add(face);

      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x64748b, emissive: 0x000000, roughness: 0.35 })
      );
      const ind = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.05)), ledMat);
      ind.position.set(0, 0.08, 0.58);
      ind.userData.componentId = comp.id;
      group.add(ind);
      result.ledMat = ledMat;

      addTagPlate(-0.14, 0.58);
      addTerminals(0.38);
      break;
    }
  }

  return result;
}
