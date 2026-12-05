import * as THREE from 'three';

/** Photoreal suburban industrial-park palette · cool film-adjacent */
export const COLORS = {
  concrete: 0xaeb0ab,
  concreteDark: 0x8e908a,
  asphalt: 0x3a3c40,
  grass: 0x4f6a40,
  soil: 0x6a5a48,
  skyTop: 0xb8c8d8,
  skyHorizon: 0xd8e0e8,
  haze: 0xc8d0d8,
  tank: 0xe2e4e0,
  tankPaint: 0xe8ebe6,
  blackTank: 0x222428,
  pipe: 0x6a7580,
  pipePvc: 0x2f7fb8,
  pipeGrey: 0x7a848e,
  metal: 0x8a9098,
  brushed: 0x9aa2aa,
  galvanized: 0x9aa4ac,
  rust: 0x8a5a3a,
  warehouse: 0xc4c0b4,
  warehouseRoof: 0x5a6068,
  fence: 0x6a727a,
  accent: 0x4db8ff,
  highlight: 0x4db8ff,
  building: 0xc8cac6,
  platform: 0xa8aaa6,
  platformEdge: 0x90928e,
  ground: 0xa8aaa6,
};

function makeNoiseCanvas(size = 256, opts = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const base = opts.base || [170, 172, 166];
  g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size);
  const d = img.data;
  const amp = opts.amp ?? 20;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amp;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.95));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.88));
  }
  g.putImageData(img, 0, 0);
  for (let s = 0; s < (opts.stains ?? 14); s++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const r = 8 + Math.random() * 32;
    const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    const dark = Math.random() > 0.45;
    grd.addColorStop(0, dark ? 'rgba(55,50,40,0.26)' : 'rgba(210,205,190,0.16)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  // hairline formwork marks
  g.strokeStyle = 'rgba(40,42,38,0.08)';
  g.lineWidth = 1;
  for (let x = 0; x < size; x += 32) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, size); g.stroke();
  }
  for (let y = 0; y < size; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(size, y); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeRoughCanvas(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 85 + Math.random() * 110;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

let _concreteMap;
let _concreteRough;
let _asphaltMap;
let _metalMap;

export function getConcreteMap(repeat = 8) {
  if (!_concreteMap) _concreteMap = makeNoiseCanvas(512, { base: [168, 170, 164], amp: 24, stains: 20 });
  const t = _concreteMap.clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}

export function getConcreteRough(repeat = 8) {
  if (!_concreteRough) _concreteRough = makeRoughCanvas(256);
  const t = _concreteRough.clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}

export function getAsphaltMap(repeat = 4) {
  if (!_asphaltMap) _asphaltMap = makeNoiseCanvas(256, { base: [56, 58, 62], amp: 14, stains: 8 });
  const t = _asphaltMap.clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}

export function getMetalMap(repeat = 2) {
  if (!_metalMap) _metalMap = makeNoiseCanvas(256, { base: [140, 146, 152], amp: 10, stains: 4 });
  const t = _metalMap.clone();
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}

function strip(obj, keys) {
  const out = { ...obj };
  for (const k of keys) delete out[k];
  return out;
}

export function concreteMat(extras = {}) {
  const map = extras.map ?? getConcreteMap(extras.repeat ?? 6);
  const roughMap = extras.roughnessMap ?? getConcreteRough(extras.repeat ?? 6);
  return new THREE.MeshPhysicalMaterial({
    color: extras.color ?? COLORS.concrete,
    map,
    roughnessMap: roughMap,
    metalness: 0.0,
    roughness: extras.roughness ?? 0.9,
    envMapIntensity: 0.4,
    flatShading: false,
    ...strip(extras, ['color', 'map', 'roughnessMap', 'repeat', 'roughness']),
  });
}

export function platformMat() {
  return concreteMat({ color: 0xaeb0ac, repeat: 2, roughness: 0.88 });
}

export function whiteMat(extras = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: extras.color ?? COLORS.tankPaint,
    metalness: extras.metalness ?? 0.18,
    roughness: extras.roughness ?? 0.42,
    clearcoat: extras.clearcoat ?? 0.35,
    clearcoatRoughness: extras.clearcoatRoughness ?? 0.4,
    envMapIntensity: extras.envMapIntensity ?? 0.75,
    ...strip(extras, ['color', 'metalness', 'roughness', 'clearcoat', 'clearcoatRoughness', 'envMapIntensity']),
  });
}

export function blackMat(extras = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: extras.color ?? COLORS.blackTank,
    metalness: extras.metalness ?? 0.5,
    roughness: extras.roughness ?? 0.4,
    clearcoat: 0.22,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.85,
    ...strip(extras, ['color', 'metalness', 'roughness']),
  });
}

export function pipeMat(color = COLORS.pipePvc) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.08,
    roughness: 0.36,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
    envMapIntensity: 0.8,
  });
}

export function metalMat(color = COLORS.metal, extras = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    map: extras.map ?? getMetalMap(extras.repeat ?? 1.5),
    metalness: extras.metalness ?? 0.88,
    roughness: extras.roughness ?? 0.38,
    envMapIntensity: extras.envMapIntensity ?? 1.0,
    ...strip(extras, ['metalness', 'roughness', 'envMapIntensity', 'map', 'repeat']),
  });
}

export function galvanizedMat(extras = {}) {
  return metalMat(COLORS.galvanized, {
    metalness: 0.92,
    roughness: 0.32,
    envMapIntensity: 1.05,
    ...extras,
  });
}

export function rustMat(extras = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: extras.color ?? COLORS.rust,
    metalness: 0.55,
    roughness: 0.72,
    envMapIntensity: 0.45,
    ...strip(extras, ['color']),
  });
}

export function asphaltMat() {
  return new THREE.MeshPhysicalMaterial({
    color: COLORS.asphalt,
    map: getAsphaltMap(6),
    metalness: 0.0,
    roughness: 0.95,
    envMapIntensity: 0.22,
  });
}

export function grassMat() {
  return new THREE.MeshStandardMaterial({
    color: COLORS.grass,
    roughness: 0.95,
    metalness: 0.0,
  });
}

export function glassMat(tint = 0x88b8d8, opacity = 0.32) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    metalness: 0.05,
    roughness: 0.1,
    transmission: 0.75,
    thickness: 0.35,
    transparent: true,
    opacity,
    ior: 1.45,
    envMapIntensity: 1.1,
  });
}

export function waterVolumeMat(clarity = 0.7) {
  const murky = new THREE.Color(0x3a5a48);
  const mid = new THREE.Color(0x1a6aaa);
  const clear = new THREE.Color(0x3ab0d8);
  const c = murky.clone().lerp(mid, Math.min(1, clarity * 1.2)).lerp(clear, Math.max(0, clarity - 0.35) / 0.65);
  return new THREE.MeshPhysicalMaterial({
    color: c,
    metalness: 0.0,
    roughness: 0.1 + (1 - clarity) * 0.15,
    transmission: 0.35 + clarity * 0.4,
    thickness: 1.5,
    transparent: true,
    opacity: 0.55 + clarity * 0.2,
    ior: 1.333,
    attenuationColor: c.clone().multiplyScalar(0.75 + clarity * 0.15),
    attenuationDistance: 1.2 + clarity * 1.6,
    clearcoat: 0.55 + clarity * 0.25,
    clearcoatRoughness: 0.18 - clarity * 0.06,
    envMapIntensity: 0.85 + clarity * 0.2,
  });
}

export function emissiveMat(color, intensity = 0.15) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.5,
    metalness: 0.1,
  });
}
