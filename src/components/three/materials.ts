import * as THREE from 'three';

export interface MaterialLibrary {
  cabinetSteel: THREE.MeshStandardMaterial;
  backplateMetal: THREE.MeshStandardMaterial;
  dinRail: THREE.MeshPhysicalMaterial;
  darkPolymer: THREE.MeshStandardMaterial;
  charcoalPolymer: THREE.MeshStandardMaterial;
  lightPolymer: THREE.MeshStandardMaterial;
  slateAccent: THREE.MeshStandardMaterial;
  brassTerminal: THREE.MeshPhysicalMaterial;
  chromeMetal: THREE.MeshPhysicalMaterial;
  motorBluePaint: THREE.MeshPhysicalMaterial;
  ductPvc: THREE.MeshStandardMaterial;
  copperWire: THREE.MeshStandardMaterial;
  clearWindow: THREE.MeshPhysicalMaterial;
  greenCap: THREE.MeshStandardMaterial;
  redCap: THREE.MeshStandardMaterial;
  amberCap: THREE.MeshStandardMaterial;
  blueCap: THREE.MeshStandardMaterial;
  pneumaticCyan: THREE.MeshPhysicalMaterial;
  hydraulicOrange: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(isSoftwareGl: boolean): MaterialLibrary {
  const created: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    created.push(m);
    return m;
  };

  const cabinetSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.42,
    })
  );

  const backplateMetal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.38,
    })
  );

  const dinRail = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.75,
    })
  );

  const darkPolymer = reg(
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.05,
      roughness: 0.65,
    })
  );

  const charcoalPolymer = reg(
    new THREE.MeshStandardMaterial({
      color: 0x27272a,
      metalness: 0.08,
      roughness: 0.58,
    })
  );

  const lightPolymer = reg(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.04,
      roughness: 0.52,
    })
  );

  const slateAccent = reg(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.15,
      roughness: 0.48,
    })
  );

  const brassTerminal = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.2,
    })
  );

  const chromeMetal = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.14,
    })
  );

  const motorBluePaint = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      metalness: 0.45,
      roughness: 0.34,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    })
  );

  const ductPvc = reg(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.06,
      roughness: 0.72,
    })
  );

  const copperWire = reg(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      metalness: 0.85,
      roughness: 0.25,
    })
  );

  const clearWindow = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.75,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.92,
      depthWrite: false,
    })
  );

  const greenCap = reg(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35, metalness: 0.05 })
  );
  const redCap = reg(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.05 })
  );
  const amberCap = reg(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.05 })
  );
  const blueCap = reg(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.05 })
  );

  const pneumaticCyan = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0x0891b2,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.5,
    })
  );

  const hydraulicOrange = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2410c,
      metalness: 0.45,
      roughness: 0.35,
      clearcoat: 0.55,
    })
  );

  return {
    cabinetSteel,
    backplateMetal,
    dinRail,
    darkPolymer,
    charcoalPolymer,
    lightPolymer,
    slateAccent,
    brassTerminal,
    chromeMetal,
    motorBluePaint,
    ductPvc,
    copperWire,
    clearWindow,
    greenCap,
    redCap,
    amberCap,
    blueCap,
    pneumaticCyan,
    hydraulicOrange,
    dispose: () => {
      created.forEach((m) => m.dispose());
    },
  };
}

export function createTagPlateTexture(
  tag: string,
  subtitle: string,
  maxAnisotropy: number,
  rating?: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 90);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 38px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag || 'DEV', 128, 34);

  ctx.fillStyle = rating ? '#0284c7' : '#475569';
  ctx.font = 'bold 20px monospace';
  ctx.fillText((rating || subtitle).slice(0, 20), 128, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMotorNameplateTexture(
  tag: string,
  kw: number,
  is3ph: boolean,
  nominalAmps: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 122);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6, 6, 244, 30);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${tag} · ${is3ph ? 'IEC 3~ MOT' : 'IEC 1~ MOT'}`, 128, 27);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`${kw} kW  ${is3ph ? '380V' : '220V'} 50Hz`, 128, 66);
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`${nominalAmps}A · 1440 RPM`, 128, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function updateDigitalScreenCanvas(
  canvas: HTMLCanvasElement,
  topText: string,
  mainText: string,
  colorHex: string
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(topText, canvas.width / 2, 34);

  ctx.fillStyle = colorHex;
  ctx.font = 'bold 54px monospace';
  ctx.fillText(mainText, canvas.width / 2, 96);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.52)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
