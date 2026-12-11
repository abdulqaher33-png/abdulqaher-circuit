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
  screenCanvas?: HTMLCanvasElement;
  screenTex?: THREE.CanvasTexture;
  screenKey?: string;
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
    case 'hydraulic_tilt_cyl': {
      const isSingle = comp.type === 'cylinder_single';
      const barrelLen = isSingle ? 1.15 : 1.45;
      const barrel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(barrelLen, 0.46, 0.44)),
        mats.chromeMetal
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
      rodGroup.position.set(baseX, 0, 0.34);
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

    case 'plc_cpu': {
      addDinBase(1.8, 1.1, 0.45);
      const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.95, 0.18)), mats.darkPolymer);
      face.position.set(0, 0, 0.52);
      face.castShadow = true;
      group.add(face);
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.08, 0.04)), mats.pneumaticCyan);
      stripe.position.set(0, 0.32, 0.62);
      group.add(stripe);
      const ledMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, roughness: 0.3 })
      );
      const runLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.08, 0.04)), ledMat);
      runLed.position.set(0.45, 0.15, 0.62);
      group.add(runLed);
      result.ledMat = ledMat;
      addTagPlate(-0.25, 0.62, 'PLC-1200');
      addTerminals(0.38);
      break;
    }

    case 'hmi_touch': {
      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.0, 0.15)), mats.darkPolymer);
      bezel.position.set(0, 0, 0.3);
      group.add(bezel);
      const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.8, 0.05)), mats.pneumaticCyan);
      screen.position.set(0, 0, 0.38);
      group.add(screen);
      addTagPlate(0, 0.42, 'HMI 7"');
      addTerminals(0.25);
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
