/**
 * buildPlant.js — Cinematic industrial water plant on Lagoon coast
 */
import * as THREE from 'three';
import { STAGES, stagePosition } from './stages.js';
import {
  COLORS, whiteMat, platformMat, blackMat, pipeMat, metalMat, waterVolumeMat, glassMat, concreteMat,
  galvanizedMat, rustMat,
} from './materials.js';
import { buildIndustrialPark } from './environment.js';
import { createPipeNetwork } from '../effects/pipe-flow.js';
import { createWaterSurface } from '../effects/water-surface.js';
import { createSoftParticles } from '../effects/soft-particles.js';
import { createMotionArrows } from '../effects/motion-arrows.js';
import { createAlertPulse } from '../effects/alerts.js';

function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function cyl(rt, rb, h, mat, segs = 48) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Glass aerial callout marker */
function makeCallout(label, stepNum) {
  const group = new THREE.Group();
  group.name = 'callout';

  const W = 640;
  const H = 144;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);

  // dark glass card
  g.fillStyle = 'rgba(8, 18, 32, 0.72)';
  roundRect(g, 20, 28, 600, 92, 16);
  g.fill();
  g.strokeStyle = 'rgba(140, 190, 230, 0.4)';
  g.lineWidth = 2;
  roundRect(g, 20, 28, 600, 92, 16);
  g.stroke();
  // top sheen
  const sheen = g.createLinearGradient(20, 28, 20, 70);
  sheen.addColorStop(0, 'rgba(180, 220, 255, 0.14)');
  sheen.addColorStop(1, 'rgba(180, 220, 255, 0)');
  g.fillStyle = sheen;
  roundRect(g, 20, 28, 600, 42, 16);
  g.fill();

  // accent pulse mark
  g.fillStyle = '#4db8ff';
  g.beginPath();
  g.arc(56, 74, 6, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(77, 184, 255, 0.25)';
  g.beginPath();
  g.arc(56, 74, 12, 0, Math.PI * 2);
  g.fill();

  g.font = '600 36px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
  g.fillStyle = '#e8f0f8';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(label, 82, 74);

  if (stepNum != null) {
    const chip = `第 ${stepNum} 段`;
    g.font = '500 22px "Noto Sans SC","PingFang SC",sans-serif';
    const tw = g.measureText(chip).width;
    const cx = 600 - tw - 18;
    g.fillStyle = 'rgba(77, 184, 255, 0.18)';
    roundRect(g, cx - 12, 52, tw + 24, 44, 12);
    g.fill();
    g.strokeStyle = 'rgba(77, 184, 255, 0.4)';
    g.lineWidth = 1.5;
    roundRect(g, cx - 12, 52, tw + 24, 44, 12);
    g.stroke();
    g.fillStyle = '#b8e4ff';
    g.fillText(chip, cx, 74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    })
  );
  spr.scale.set(3.6, 0.81, 1);
  group.add(spr);

  // thin stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8),
    new THREE.MeshBasicMaterial({ color: 0x4db8ff, transparent: true, opacity: 0.45 })
  );
  stem.position.y = -0.95;
  group.add(stem);
  return group;
}

function roundRect(g, x, y, w, h, r) {
  if (g.roundRect) {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    return;
  }
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function makeContactShadow(w, d) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grd = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grd.addColorStop(0, 'rgba(12, 20, 32, 0.32)');
  grd.addColorStop(0.45, 'rgba(12, 20, 32, 0.12)');
  grd.addColorStop(1, 'rgba(12, 20, 32, 0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.15, d * 1.15),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.015;
  return m;
}

function makePlatform(w, d, h = 0.28) {
  const g = new THREE.Group();
  const base = box(w, h, d, concreteMat({ color: 0xa8aaa4, repeat: 2.5, roughness: 0.9 }));
  base.position.y = h / 2;
  g.add(base);
  const lip = box(w + 0.14, 0.06, d + 0.14, concreteMat({ color: 0x9a9c96, repeat: 1.5, roughness: 0.86 }));
  lip.position.y = h + 0.02;
  g.add(lip);

  const edge = box(w + 0.28, 0.04, d + 0.28, new THREE.MeshStandardMaterial({
    color: COLORS.highlight,
    transparent: true,
    opacity: 0.0,
    roughness: 1,
    emissive: COLORS.highlight,
    emissiveIntensity: 0,
  }));
  edge.position.y = 0.03;
  g.add(edge);
  g.add(makeContactShadow(w * 1.05, d * 1.05));

  const pick = new THREE.Mesh(
    new THREE.BoxGeometry(w, 8, d),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pick.position.y = 4;
  pick.userData.isPickProxy = true;
  g.add(pick);

  g.userData.pad = base;
  g.userData.edge = edge;
  return g;
}

/** Safety rail around basin */
function makeRailing(w, d, h = 1.05) {
  const g = new THREE.Group();
  g.name = 'railing';
  const mat = galvanizedMat({ roughness: 0.4 });
  const postMat = galvanizedMat({ roughness: 0.45 });
  const posts = [];
  const inset = 0.08;
  const xs = [-w / 2 + inset, w / 2 - inset];
  const zs = [-d / 2 + inset, d / 2 - inset];
  // perimeter posts denser
  for (let x = -w / 2 + 0.35; x <= w / 2 - 0.35; x += 1.1) {
    posts.push([x, -d / 2 + inset], [x, d / 2 - inset]);
  }
  for (let z = -d / 2 + 0.35; z <= d / 2 - 0.35; z += 1.1) {
    posts.push([-w / 2 + inset, z], [w / 2 - inset, z]);
  }
  for (const [x, z] of posts) {
    const p = cyl(0.03, 0.03, h, postMat, 8);
    p.position.set(x, h / 2, z);
    g.add(p);
  }
  // top rails as thin boxes along edges
  const railH = [h * 0.98, h * 0.55];
  for (const yh of railH) {
    for (const z of zs) {
      const r = box(w - 0.1, 0.035, 0.035, mat);
      r.position.set(0, yh, z);
      g.add(r);
    }
    for (const x of xs) {
      const r = box(0.035, 0.035, d - 0.1, mat);
      r.position.set(x, yh, 0);
      g.add(r);
    }
  }
  return g;
}

function makeCatwalk(w, d) {
  const g = new THREE.Group();
  const deck = box(w, 0.06, 0.55, galvanizedMat({ roughness: 0.5 }));
  deck.position.set(0, 0.03, 0);
  g.add(deck);
  // grate lines
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x5a626a, roughness: 0.7, metalness: 0.6 });
  for (let x = -w / 2 + 0.15; x < w / 2; x += 0.18) {
    const l = box(0.03, 0.01, 0.5, lineMat);
    l.position.set(x, 0.07, 0);
    g.add(l);
  }
  return g;
}

function buildBasin(w, h, d, clarity = 0.7) {
  const g = new THREE.Group();
  const wall = concreteMat({ color: 0xb4b6b0, roughness: 0.82, repeat: 2 });
  const thick = 0.14;
  const floor = box(w, thick, d, wall);
  floor.position.y = thick / 2;
  g.add(floor);
  const specs = [
    [0, h / 2, -d / 2 + thick / 2, w, h, thick],
    [0, h / 2, d / 2 - thick / 2, w, h, thick],
    [-w / 2 + thick / 2, h / 2, 0, thick, h, d],
    [w / 2 - thick / 2, h / 2, 0, thick, h, d],
  ];
  for (const [x, y, z, ww, hh, dd] of specs) {
    const m = box(ww, hh, dd, wall);
    m.position.set(x, y, z);
    g.add(m);
  }

  const rim = box(w - 0.02, 0.05, d - 0.02, galvanizedMat({ roughness: 0.35 }));
  rim.position.y = h + 0.02;
  rim.castShadow = false;
  g.add(rim);

  const waterH = h * 0.78;
  const vol = box(w - thick * 2.5, waterH, d - thick * 2.5, waterVolumeMat(clarity));
  vol.position.y = thick + waterH / 2;
  vol.castShadow = false;
  g.add(vol);

  const water = createWaterSurface({
    width: w - thick * 2.8,
    depth: d - thick * 2.8,
    opacity: 0.78,
    wave: 0.4 + (1 - clarity) * 0.25,
    clarity,
  });
  water.setClarity(clarity);
  water.mesh.position.y = thick + waterH + 0.015;
  g.add(water.mesh);
  g.userData.water = water;

  const rail = makeRailing(w + 0.05, d + 0.05, 1.05);
  rail.position.y = h;
  g.add(rail);

  // cross catwalk
  const walk = makeCatwalk(w * 0.85, d);
  walk.position.set(0, h + 0.02, 0);
  g.add(walk);

  return g;
}

/** Inclined-tube / lamella settler pack */
function buildLamellaPack(w, d, h = 1.1) {
  const g = new THREE.Group();
  g.name = 'lamella';
  const mat = whiteMat({ color: 0xd8dde2, roughness: 0.35, clearcoat: 0.2 });
  const n = 14;
  const tilt = THREE.MathUtils.degToRad(55);
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    const plate = box(w * 0.72, 0.025, h, mat);
    plate.rotation.x = tilt;
    plate.position.set(0, 0.85, t * (d * 0.32));
    g.add(plate);
  }
  // support beams
  const beam = galvanizedMat();
  for (const z of [-d * 0.28, d * 0.28]) {
    const b = box(w * 0.78, 0.06, 0.06, beam);
    b.position.set(0, 0.45, z);
    g.add(b);
  }
  // sludge hopper hint
  const hop = box(w * 0.5, 0.2, d * 0.35, concreteMat({ color: 0x9a9c96, repeat: 1 }));
  hop.position.set(0, 0.25, 0);
  g.add(hop);
  return g;
}

function buildBlackTower(height = 6.2, radius = 0.72) {
  const g = new THREE.Group();
  const body = cyl(radius, radius, height, blackMat(), 64);
  body.position.y = height / 2 + 0.35;
  g.add(body);
  for (const t of [0.22, 0.48, 0.74]) {
    const ring = cyl(radius * 1.03, radius * 1.03, 0.05, galvanizedMat(), 48);
    ring.position.y = 0.35 + height * t;
    g.add(ring);
  }
  const ladder = box(0.08, height * 0.85, 0.05, galvanizedMat());
  ladder.position.set(radius + 0.08, height * 0.45 + 0.2, 0);
  g.add(ladder);
  const capTop = cyl(radius * 1.06, radius * 1.06, 0.18, whiteMat({ roughness: 0.3 }), 48);
  capTop.position.y = height + 0.35;
  g.add(capTop);
  const capBot = cyl(radius * 1.1, radius * 1.14, 0.22, whiteMat({ roughness: 0.34 }), 48);
  capBot.position.y = 0.28;
  g.add(capBot);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = cyl(0.06, 0.07, 0.4, whiteMat(), 12);
    leg.position.set(x * radius * 0.7, 0.18, z * radius * 0.7);
    g.add(leg);
  }
  // manway
  const man = cyl(0.14, 0.14, 0.08, galvanizedMat(), 16);
  man.rotation.z = Math.PI / 2;
  man.position.set(radius, height * 0.4, 0);
  g.add(man);
  return g;
}

function buildWhiteDomeTank() {
  const g = new THREE.Group();
  const body = cyl(1.0, 1.05, 2.2, whiteMat({ roughness: 0.24 }), 48);
  body.position.y = 1.5;
  g.add(body);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.02, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    whiteMat({ roughness: 0.2, clearcoat: 0.95 })
  );
  dome.position.y = 2.6;
  dome.castShadow = true;
  g.add(dome);
  const collar = cyl(1.06, 1.06, 0.08, metalMat(), 48);
  collar.position.y = 2.55;
  g.add(collar);
  // level gauge
  const gauge = box(0.06, 1.4, 0.06, glassMat(0x88c8e8, 0.55));
  gauge.position.set(1.08, 1.6, 0);
  g.add(gauge);
  for (const [x, z] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) {
    const leg = cyl(0.07, 0.08, 0.5, whiteMat(), 10);
    leg.position.set(x, 0.25, z);
    g.add(leg);
  }
  return g;
}

function buildFilterInternals(w, d) {
  const g = new THREE.Group();
  // layered media: anthracite / sand / gravel
  const layers = [
    { y: 1.15, h: 0.28, color: 0x3a3c40, name: 'anthracite' },
    { y: 0.88, h: 0.28, color: 0xd4c6a0, name: 'sand' },
    { y: 0.62, h: 0.24, color: 0xb0aaa0, name: 'fineGravel' },
    { y: 0.4, h: 0.2, color: 0x8a8680, name: 'coarse' },
  ];
  for (const L of layers) {
    const m = box(w * 0.78, L.h, d * 0.78, new THREE.MeshPhysicalMaterial({
      color: L.color, roughness: 0.82, metalness: 0.02, clearcoat: 0.08,
    }));
    m.position.y = L.y;
    m.name = L.name;
    g.add(m);
  }
  // underdrain laterals
  const latMat = galvanizedMat({ roughness: 0.45 });
  for (let i = -3; i <= 3; i++) {
    const lat = cyl(0.04, 0.04, w * 0.7, latMat, 10);
    lat.rotation.z = Math.PI / 2;
    lat.position.set(0, 0.22, i * (d * 0.1));
    g.add(lat);
  }
  // wash-water troughs
  const troughMat = whiteMat({ roughness: 0.35 });
  for (const z of [-d * 0.22, d * 0.22]) {
    const t = box(w * 0.7, 0.18, 0.28, troughMat);
    t.position.set(0, 1.55, z);
    g.add(t);
  }
  return g;
}

/** Vertical pressure vessels for GAC */
function buildCarbonVessels() {
  const g = new THREE.Group();
  const positions = [[-0.95, 0], [0.95, 0]];
  positions.forEach(([x, z], i) => {
    const v = new THREE.Group();
    const body = cyl(0.55, 0.55, 3.2, blackMat({ roughness: 0.38 }), 40);
    body.position.y = 2.0;
    v.add(body);
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      blackMat({ roughness: 0.32 })
    );
    top.position.y = 3.6;
    v.add(top);
    const bot = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      blackMat({ roughness: 0.4 })
    );
    bot.position.y = 0.4;
    v.add(bot);
    // skirts
    for (const a of [0, 120, 240]) {
      const rad = THREE.MathUtils.degToRad(a);
      const leg = box(0.08, 0.55, 0.12, galvanizedMat());
      leg.position.set(Math.cos(rad) * 0.42, 0.28, Math.sin(rad) * 0.42);
      v.add(leg);
    }
    // inlet header
    const inlet = cyl(0.08, 0.08, 0.7, pipeMat(COLORS.pipePvc), 12);
    inlet.rotation.z = Math.PI / 2;
    inlet.position.set(0.7, 3.35, 0);
    v.add(inlet);
    const outlet = cyl(0.08, 0.08, 0.7, pipeMat(COLORS.pipePvc), 12);
    outlet.rotation.z = Math.PI / 2;
    outlet.position.set(0.7, 0.7, 0);
    v.add(outlet);
    // name plate
    const plate = box(0.35, 0.18, 0.02, galvanizedMat());
    plate.position.set(0, 2.2, 0.56);
    v.add(plate);
    v.position.set(x, 0, z);
    g.add(v);
  });
  // manifold
  const man = cyl(0.1, 0.1, 2.2, pipeMat(), 14);
  man.rotation.z = Math.PI / 2;
  man.position.set(0, 3.35, 0);
  g.add(man);
  return g;
}

function buildCarbonBed(w, d) {
  // kept as bed hint under vessels if needed
  const g = new THREE.Group();
  const bed = box(w * 0.72, 0.35, d * 0.72, blackMat({ roughness: 0.6 }));
  bed.position.y = 0.55;
  g.add(bed);
  return g;
}

function buildDosingUnit() {
  const g = new THREE.Group();
  const tank = cyl(0.42, 0.46, 1.7, whiteMat({ roughness: 0.22 }), 40);
  tank.position.y = 2.1;
  g.add(tank);
  // translucent chemical level
  const chem = cyl(0.36, 0.4, 0.9, new THREE.MeshPhysicalMaterial({
    color: 0x7ec8a0, transparent: true, opacity: 0.45, roughness: 0.2, transmission: 0.3,
  }), 32);
  chem.position.y = 1.85;
  g.add(chem);
  const top = cyl(0.28, 0.42, 0.22, whiteMat(), 32);
  top.position.y = 3.05;
  g.add(top);
  const stand = box(0.9, 0.12, 0.9, galvanizedMat());
  stand.position.y = 1.15;
  g.add(stand);
  const post = box(0.14, 1.15, 0.14, whiteMat());
  post.position.y = 0.58;
  g.add(post);
  const arm = cyl(0.055, 0.055, 1.15, pipeMat(), 16);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.7, 1.7, 0);
  g.add(arm);
  const tip = cyl(0.04, 0.07, 0.2, metalMat(), 12);
  tip.position.set(1.2, 1.7, 0);
  tip.rotation.z = Math.PI / 2;
  g.add(tip);
  // metering pump box
  const pump = box(0.45, 0.35, 0.35, whiteMat({ roughness: 0.3 }));
  pump.position.set(0.55, 1.35, 0.45);
  g.add(pump);
  return g;
}

function buildDisinfectUnit() {
  const g = new THREE.Group();
  const body = box(2.4, 2.2, 2.0, whiteMat({ roughness: 0.3 }));
  body.position.y = 1.1;
  g.add(body);
  const roof = box(2.55, 0.1, 2.15, whiteMat({ roughness: 0.28, clearcoat: 0.6 }));
  roof.position.y = 2.25;
  g.add(roof);
  const door = box(0.65, 1.35, 0.05, metalMat(0xb8c0c8));
  door.position.set(0, 0.75, 1.05);
  g.add(door);
  const win = box(0.85, 0.45, 0.04, glassMat(0x88c8ef, 0.4));
  win.position.set(0, 1.55, 1.04);
  g.add(win);
  // ClO2 cylinders
  for (const x of [-0.55, 0.55]) {
    const cylG = cyl(0.18, 0.18, 1.1, rustMat({ color: 0x7a4a30 }), 20);
    cylG.position.set(x, 0.7, -0.55);
    g.add(cylG);
    const cap = cyl(0.12, 0.18, 0.12, galvanizedMat(), 12);
    cap.position.set(x, 1.3, -0.55);
    g.add(cap);
  }
  // warning diamond (subtle)
  const warn = box(0.35, 0.35, 0.02, new THREE.MeshBasicMaterial({ color: 0xc9a227 }));
  warn.position.set(0.9, 1.7, 1.02);
  warn.rotation.z = Math.PI / 4;
  g.add(warn);
  return g;
}

function buildPumpUnit() {
  const g = new THREE.Group();
  const skid = box(2.2, 0.12, 1.9, galvanizedMat());
  skid.position.y = 0.08;
  g.add(skid);
  const body = box(1.7, 1.35, 1.5, whiteMat({ roughness: 0.3 }));
  body.position.y = 0.85;
  g.add(body);
  const pump = cyl(0.36, 0.36, 0.8, pipeMat(0x3aa0d8), 32);
  pump.rotation.z = Math.PI / 2;
  pump.position.set(0, 0.55, 1.05);
  g.add(pump);
  const motor = cyl(0.3, 0.3, 0.5, metalMat(), 24);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(0.6, 0.55, 1.05);
  g.add(motor);
  // discharge riser
  const riser = cyl(0.12, 0.12, 1.6, pipeMat(), 14);
  riser.position.set(-0.55, 1.4, 0.2);
  g.add(riser);
  const elbow = cyl(0.12, 0.12, 0.55, pipeMat(), 12);
  elbow.rotation.z = Math.PI / 2;
  elbow.position.set(-0.25, 2.15, 0.2);
  g.add(elbow);
  return g;
}

function buildIntake() {
  const g = new THREE.Group();
  const pier = box(1.5, 1.5, 3.6, concreteMat({ color: 0xb0b2ac, repeat: 2, roughness: 0.85 }));
  pier.position.set(0, 0.75, 0);
  g.add(pier);
  const mouth = cyl(0.5, 0.65, 1.25, pipeMat(COLORS.pipeGrey), 36);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(-1.2, 0.95, 0);
  g.add(mouth);
  // trash rack
  const rack = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const bar = box(0.03, 1.0, 0.03, galvanizedMat());
    bar.position.set(-1.75, 0.95, -0.7 + i * 0.2);
    rack.add(bar);
  }
  const frame = box(0.08, 1.15, 1.6, galvanizedMat());
  frame.position.set(-1.75, 0.95, 0);
  rack.add(frame);
  g.add(rack);
  const grate = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.03, 8, 32),
    metalMat()
  );
  grate.rotation.y = Math.PI / 2;
  grate.position.set(-1.85, 0.95, 0);
  g.add(grate);
  const src = buildBasin(3.2, 1.35, 2.6, 0.28);
  src.position.set(-3.1, 0, 0);
  g.add(src);
  g.userData.water = src.userData.water;
  return g;
}

function buildUsers() {
  const g = new THREE.Group();
  const wall = whiteMat({ color: 0xe8eaec, roughness: 0.4 });
  const layouts = [
    [-1.3, 0, 2.2, 4.6, 1.7],
    [1.5, 0.4, 1.9, 6.0, 1.55],
    [0.1, 2.2, 1.5, 3.6, 1.35],
  ];
  for (const [x, z, w, h, d] of layouts) {
    const b = box(w, h, d, wall);
    b.position.set(x, h / 2, z);
    g.add(b);
    // roof lip
    const roof = box(w + 0.1, 0.08, d + 0.1, concreteMat({ color: 0x9aa0a6, repeat: 1 }));
    roof.position.set(x, h + 0.04, z);
    g.add(roof);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 2; col++) {
        const wi = box(0.28, 0.32, 0.03, glassMat(0x7ab8e0, 0.45));
        wi.position.set(x - w * 0.22 + col * 0.52, 0.9 + row * 1.05, z + d / 2 + 0.02);
        g.add(wi);
      }
    }
  }
  // small park trees (simple)
  for (const [x, z] of [[-2.4, 2.8], [2.6, 2.5], [0.2, 3.6]]) {
    const trunk = cyl(0.06, 0.08, 0.7, new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.9 }), 8);
    trunk.position.set(x, 0.35, z);
    g.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x4a7a48, roughness: 0.85 })
    );
    canopy.position.set(x, 1.0, z);
    canopy.castShadow = true;
    g.add(canopy);
  }
  return g;
}

function createBubbleStream(opts = {}) {
  const count = opts.count ?? 36;
  const positions = new Float32Array(count * 3);
  const aSize = new Float32Array(count);
  const aLife = new Float32Array(count);
  const aSeed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    aLife[i] = Math.random();
    aSeed[i] = Math.random();
    aSize[i] = 5 + Math.random() * 8;
    positions[i * 3] = (Math.random() - 0.5) * 0.25;
    positions[i * 3 + 1] = Math.random() * 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute('aLife', new THREE.BufferAttribute(aLife, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.55 },
      uColor: { value: new THREE.Color(0xd8f0ff) },
    },
    vertexShader: /* glsl */`
      attribute float aSize; attribute float aLife;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (130.0 / -mv.z) * (0.45 + aLife * 0.45);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uOpacity; uniform vec3 uColor; varying float vLife;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float ring = smoothstep(1.0, 0.55, d) * smoothstep(0.15, 0.45, d);
        float a = ring * uOpacity * smoothstep(0.0, 0.1, vLife) * smoothstep(1.0, 0.6, vLife);
        if (a < 0.02) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);
  if (opts.position) group.position.copy(opts.position);
  const fall = opts.fall ?? 1.4;
  const originY = opts.originY ?? 2.0;

  return {
    group,
    update(dt) {
      for (let i = 0; i < count; i++) {
        aLife[i] += dt * 0.42;
        positions[i * 3 + 1] -= fall * dt;
        positions[i * 3] += Math.sin(aSeed[i] * 8 + aLife[i] * 3) * dt * 0.06;
        if (aLife[i] >= 1 || positions[i * 3 + 1] < 0.08) {
          aLife[i] = 0;
          positions[i * 3] = (Math.random() - 0.5) * 0.28;
          positions[i * 3 + 1] = originY;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 0.28;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aLife.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      if (group.parent) group.parent.remove(group);
    },
  };
}

function makePipeRack(length = 8) {
  const g = new THREE.Group();
  const mat = galvanizedMat({ roughness: 0.48 });
  for (const z of [-0.55, 0.55]) {
    for (let x = 0; x < length; x += 2.2) {
      const post = box(0.08, 1.6, 0.08, mat);
      post.position.set(x, 0.8, z);
      g.add(post);
    }
    const beam = box(length, 0.07, 0.07, mat);
    beam.position.set(length / 2 - 0.2, 1.55, z);
    g.add(beam);
  }
  const cross = box(0.07, 0.07, 1.2, mat);
  for (let x = 0; x < length; x += 2.2) {
    const c = cross.clone();
    c.position.set(x, 1.55, 0);
    g.add(c);
  }
  return g;
}

export function buildPlant(scene, opts = {}) {
  const root = new THREE.Group();
  root.name = 'waterPlant';
  scene.add(root);

  const effects = [];
  const stageGroups = [];
  const pickables = [];
  const waterSurfaces = [];
  const clarity = [0.32, 0.42, 0.55, 0.7, 0.82, 0.9, 0.96, 1.0];

  if (!opts.skipPark) {
    root.add(buildIndustrialPark());
  } else {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(96, 0.48, 22),
      concreteMat({ color: 0xa8aaa4, repeat: 12, roughness: 0.92 })
    );
    pad.position.y = -0.24;
    pad.receiveShadow = true;
    pad.castShadow = true;
    pad.name = 'coastalPad';
    root.add(pad);

    // expansion joints
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x6e706a, roughness: 0.95 });
    for (let x = -42; x <= 42; x += 8) {
      const j = box(0.06, 0.02, 18, jointMat);
      j.position.set(x, 0.02, 0);
      root.add(j);
    }
    for (let z = -8; z <= 8; z += 6) {
      const j = box(90, 0.02, 0.06, jointMat);
      j.position.set(0, 0.02, z);
      root.add(j);
    }

    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(98, 0.08, 24),
      concreteMat({ color: 0x9c9e98, repeat: 6, roughness: 0.9 })
    );
    lip.position.y = 0.05;
    lip.receiveShadow = true;
    root.add(lip);

    // service curb + drain channel
    const curb = box(94, 0.22, 0.35, concreteMat({ color: 0x989a94, repeat: 2 }));
    curb.position.set(0, 0.12, -9.5);
    root.add(curb);
    const drain = box(90, 0.05, 0.28, metalMat(0x4a5058, { roughness: 0.55 }));
    drain.position.set(0, 0.04, 9.2);
    root.add(drain);

    // perimeter fence stubs
    const fenceMat = galvanizedMat({ roughness: 0.5 });
    for (let x = -46; x <= 46; x += 3.5) {
      for (const z of [-10.5, 10.5]) {
        const post = box(0.06, 1.5, 0.06, fenceMat);
        post.position.set(x, 0.75, z);
        root.add(post);
      }
    }
  }

  const pipePoints = [];

  STAGES.forEach((stage, i) => {
    const pos = stagePosition(i);
    const zg = new THREE.Group();
    zg.name = stage.id;
    zg.position.set(pos.x, 0, pos.z);
    zg.userData.stageId = stage.id;
    zg.userData.stageIndex = i;
    zg.userData.stage = stage;

    const pw = i === 2 || i === 6 ? 7.8 : i === 7 ? 8.0 : i === 4 ? 6.8 : 6.4;
    const pd = i === 7 ? 6.8 : 5.6;
    const platform = makePlatform(pw, pd, 0.28);
    zg.add(platform);

    let focusY = 2.4;

    if (i === 0) {
      const unit = buildIntake();
      unit.position.y = 0.28;
      zg.add(unit);
      if (unit.userData.water) {
        effects.push(unit.userData.water);
        waterSurfaces.push(unit.userData.water);
      }
      focusY = 2.2;
    } else if (i === 1) {
      const dose = buildDosingUnit();
      dose.position.set(-1.6, 0.28, 0);
      zg.add(dose);
      const basin = buildBasin(4.4, 1.7, 3.4, clarity[i]);
      basin.position.set(1.1, 0.28, 0);
      zg.add(basin);
      effects.push(basin.userData.water);
      waterSurfaces.push(basin.userData.water);
      const mist = createSoftParticles({
        count: 52, mode: 'spray', color: 0xc8e8ff, opacity: 0.38,
        rise: 1.0, spread: 0.4, size: 10, lifeSpeed: 0.48,
        position: new THREE.Vector3(-0.55, 1.95, 0),
      });
      zg.add(mist.group);
      effects.push(mist);
      const floc = createSoftParticles({
        count: 64, mode: 'wisp', color: 0xd8c8a8, opacity: 0.32,
        rise: 0.2, spread: 2.2, size: 7, lifeSpeed: 0.22,
        position: new THREE.Vector3(1.1, 1.2, 0),
      });
      zg.add(floc.group);
      effects.push(floc);
      const bubbles = createBubbleStream({
        count: 34, position: new THREE.Vector3(0.4, 0.28, 0), originY: 2.1, fall: 1.15,
      });
      zg.add(bubbles.group);
      effects.push(bubbles);
      focusY = 2.5;
    } else if (i === 2) {
      const basin = buildBasin(6.4, 2.05, 4.2, clarity[i]);
      basin.position.y = 0.28;
      zg.add(basin);
      effects.push(basin.userData.water);
      waterSurfaces.push(basin.userData.water);
      const lamella = buildLamellaPack(5.2, 3.4, 1.15);
      lamella.position.set(0, 0.45, 0);
      zg.add(lamella);
      const settling = createSoftParticles({
        count: 80, mode: 'fall', color: 0xc8b898, opacity: 0.35,
        rise: 0.35, spread: 4.4, size: 7, lifeSpeed: 0.14,
        position: new THREE.Vector3(0, 2.2, 0),
      });
      zg.add(settling.group);
      effects.push(settling);
      const bubbles = createBubbleStream({
        count: 40, position: new THREE.Vector3(-1.6, 0.28, 0), originY: 2.7, fall: 1.25,
      });
      zg.add(bubbles.group);
      effects.push(bubbles);
      const inflow = cyl(0.14, 0.14, 1.8, metalMat(COLORS.pipeGrey), 16);
      inflow.position.set(-1.6, 3.35, 0);
      zg.add(inflow);
      focusY = 2.7;
    } else if (i === 3) {
      const basin = buildBasin(5.0, 2.15, 3.8, clarity[i]);
      basin.position.y = 0.28;
      zg.add(basin);
      effects.push(basin.userData.water);
      waterSurfaces.push(basin.userData.water);
      const media = buildFilterInternals(4.2, 3.2);
      media.position.y = 0.28;
      zg.add(media);
      const spray = createSoftParticles({
        count: 40, mode: 'fall', color: 0xd0e8f8, opacity: 0.28,
        rise: 0.5, spread: 2.5, size: 6, lifeSpeed: 0.3,
        position: new THREE.Vector3(0, 2.4, 0),
      });
      zg.add(spray.group);
      effects.push(spray);
      focusY = 2.5;
    } else if (i === 4) {
      const vessels = buildCarbonVessels();
      vessels.position.set(-0.2, 0.28, 0);
      zg.add(vessels);
      const tower = buildBlackTower(5.4, 0.55);
      tower.position.set(-2.6, 0.28, 1.4);
      zg.add(tower);
      const basin = buildBasin(3.2, 1.7, 2.8, clarity[i]);
      basin.position.set(2.2, 0.28, 0);
      zg.add(basin);
      effects.push(basin.userData.water);
      waterSurfaces.push(basin.userData.water);
      const wisps = createSoftParticles({
        count: 44, mode: 'wisp', color: 0xb8c8d8, opacity: 0.28,
        rise: 0.32, spread: 1.6, size: 11,
        position: new THREE.Vector3(-0.2, 2.8, 0),
      });
      zg.add(wisps.group);
      effects.push(wisps);
      focusY = 3.2;
    } else if (i === 5) {
      const dome = buildWhiteDomeTank();
      dome.position.set(-1.3, 0.28, 0);
      zg.add(dome);
      const house = buildDisinfectUnit();
      house.position.set(1.4, 0.28, 0);
      zg.add(house);
      const mist = createSoftParticles({
        count: 48, mode: 'rise', color: 0xd8ecff, opacity: 0.3,
        rise: 0.6, spread: 1.5, size: 10,
        position: new THREE.Vector3(1.4, 1.15, 0),
      });
      zg.add(mist.group);
      effects.push(mist);
      focusY = 2.5;
    } else if (i === 6) {
      const basin = buildBasin(5.8, 2.25, 4.0, clarity[i]);
      basin.position.set(-0.9, 0.28, 0);
      zg.add(basin);
      effects.push(basin.userData.water);
      waterSurfaces.push(basin.userData.water);
      const pump = buildPumpUnit();
      pump.position.set(3.4, 0.28, 0.2);
      zg.add(pump);
      focusY = 2.6;
    } else if (i === 7) {
      const buildings = buildUsers();
      buildings.position.y = 0.28;
      zg.add(buildings);
      focusY = 3.5;
    }

    const callout = makeCallout(stage.callout || stage.short, i + 1);
    callout.position.set(0, i === 4 ? 8.2 : i === 7 ? 7.6 : 6.2, 0);
    zg.add(callout);

    zg.traverse((obj) => {
      if (obj.isMesh || obj.isInstancedMesh) {
        obj.userData.stageId = stage.id;
        obj.userData.stageIndex = i;
        pickables.push(obj);
      }
    });

    zg.userData.focusPoint = new THREE.Vector3(pos.x, focusY, pos.z);
    zg.userData.camOffset = stage.camOffset;
    zg.userData.platform = platform;
    zg.userData.clarity = clarity[i];

    root.add(zg);
    stageGroups.push(zg);
    pipePoints.push(new THREE.Vector3(pos.x, 1.35, -1.8));
  });

  // elevated pipe rack along spine
  const rack = makePipeRack(STAGE_SPACING_TOTAL());
  rack.position.set(stagePosition(0).x - 2, 0.28, -1.8);
  root.add(rack);

  function STAGE_SPACING_TOTAL() {
    return Math.abs(stagePosition(7).x - stagePosition(0).x) + 6;
  }

  const polylines = [];
  for (let i = 0; i < pipePoints.length - 1; i++) {
    const a = pipePoints[i].clone();
    const b = pipePoints[i + 1].clone();
    const zOff = (i % 2 === 0 ? -0.35 : 0.35);
    const mid1 = new THREE.Vector3(a.x + (b.x - a.x) * 0.32, a.y + 0.15, a.z + zOff);
    const mid2 = new THREE.Vector3(a.x + (b.x - a.x) * 0.68, b.y + 0.15, mid1.z);
    polylines.push([a, mid1, mid2, b]);
  }
  const first = pipePoints[0];
  polylines.unshift([
    new THREE.Vector3(first.x - 5.0, 0.95, first.z),
    new THREE.Vector3(first.x - 2.4, 1.2, first.z),
    first.clone(),
  ]);
  const last = pipePoints[pipePoints.length - 1];
  polylines.push([
    last.clone(),
    new THREE.Vector3(last.x + 1.4, 1.5, last.z + 1.2),
    new THREE.Vector3(last.x + 2.6, 1.7, last.z + 2.2),
  ]);

  const pipes = createPipeNetwork(polylines, {
    radius: 0.18,
    medium: 'water',
    flowSpeed: opts.flowSpeed ?? 1.2,
    particleCount: 18,
    flanges: true,
    tubular: 56,
    shellColor: COLORS.pipe,
  });
  root.add(pipes.root);
  effects.push(pipes);

  const spine = new THREE.CatmullRomCurve3(
    pipePoints.map((p) => p.clone().setY(p.y + 0.15)),
    false, 'catmullrom', 0.18
  );
  const arrows = createMotionArrows(spine, {
    count: 6, speed: 0.09, color: 0xb8e4ff, scale: 0.5,
  });
  arrows.group.position.y = 0.15;
  root.add(arrows.group);
  effects.push(arrows);

  const alert = createAlertPulse({ radius: 3.6, intensity: 0.9, level: 'info' });
  root.add(alert.group);
  effects.push(alert);

  if (opts.reflectionLayer != null) {
    root.traverse((obj) => {
      if (obj.isMesh || obj.isInstancedMesh) obj.layers.enable(opts.reflectionLayer);
    });
  }

  function setHighlight(stageIndex) {
    stageGroups.forEach((zg, i) => {
      const on = i === stageIndex;
      const platform = zg.userData.platform;
      if (platform?.userData?.edge) {
        const e = platform.userData.edge;
        e.material.opacity = on ? 0.55 : 0.0;
        e.material.color.set(COLORS.highlight);
        if (e.material.emissive) {
          e.material.emissive.set(on ? COLORS.highlight : 0x000000);
          e.material.emissiveIntensity = on ? 0.45 : 0;
        }
      }
      // dim non-selected callouts slightly via sprite opacity
      zg.traverse((o) => {
        if (o.isSprite && o.material) {
          o.material.opacity = stageIndex < 0 ? 1 : (on ? 1 : 0.45);
        }
      });
    });
    if (stageIndex >= 0 && stageIndex < stageGroups.length) {
      alert.show(stageGroups[stageIndex].userData.focusPoint, 3.8);
    } else {
      alert.hide();
    }
  }

  return {
    root,
    stageGroups,
    pickables,
    effects,
    pipes,
    alert,
    waterSurfaces,
    setHighlight,
    setFlowSpeed(s) { pipes.setFlowSpeed(s); },
    setSunDir(dir) {
      for (const w of waterSurfaces) w.setSunDir?.(dir);
    },
    update(dt, elapsed) {
      for (const fx of effects) {
        if (fx.update) fx.update(dt, elapsed);
      }
    },
    dispose() {
      for (const fx of effects) {
        if (fx.dispose) fx.dispose();
      }
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else {
            if (o.material.map) o.material.map.dispose();
            o.material.dispose?.();
          }
        }
      });
      if (root.parent) root.parent.remove(root);
    },
  };
}
