// Rooms baked for the 최상 window interiors (web/src/render/interiors-ultra.ts): each one a box
// x 0..W (across the window), y 0..H (up), z 0..D (into the room; the window is at z = 0) with
// furniture, lamps and per-object procedural textures (tex.js). bake.html renders each from a
// virtual camera outside the window (one-point perspective) into colour + depth.
//
// Layouts follow Seoul rooms seen in photographs: 장판 floors and silk wallpaper, a stand air
// conditioner in the living room corner, square LED ceiling panels, laundry racks; open offices
// under 600 mm ceiling boards with LED panels; academies with whiteboards and fluorescent tubes;
// churches on upper floors of shop blocks; 고깃집 with copper hoods over the grills; dark PC방
// rows. No real brands or legible text anywhere.
import * as THREE from 'three';
import * as T from './tex.js';

const { rnd, pick } = T;

/** Box geometry whose UVs run in metres in the room's frame (faces of face-textures keep 0..1). */
function boxGeo(x0, y0, z0, x1, y1, z1, faceUV) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    if (faceUV[f]) continue;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (f < 2) uv.setXY(i, z, y);
      else if (f < 4) uv.setXY(i, x, z);
      else uv.setXY(i, x, y);
    }
  }
  return g;
}

const FACE = { '+x': 0, '-x': 1, '+y': 2, '-y': 3, '+z': 4, '-z': 5 };

export class Room {
  constructor(W, H, D) {
    this.W = W;
    this.H = H;
    this.D = D;
    this.root = new THREE.Group();
    this.lights = []; // { kind: 'rect' | 'ball', c: Vector3, s: Vector3 (half sizes), power }
    this.exposure = 1;
    this.ambient = 0.07;
    this.bounce = 0.6;
    this.mats = new Map();
    SCREENS.clear(); // per room, so a room bakes the same whatever was baked before it
  }
  /** A standard material, cached by key. */
  mat(key, mk, rough = 0.8, metal = 0, extra = {}) {
    if (!this.mats.has(key)) this.mats.set(key, new THREE.MeshStandardMaterial({ map: mk(), roughness: rough, metalness: metal, ...extra }));
    return this.mats.get(key);
  }
  /** Axis-aligned box; `m` is one material or { all, '-z': faceMat, ... }. */
  box(x0, y0, z0, x1, y1, z1, m, parent = this.root, opt = {}) {
    const mats = [];
    const faceUV = [];
    for (const k of ['+x', '-x', '+y', '-y', '+z', '-z']) {
      const mm = m instanceof THREE.Material ? m : m[k] ?? m.all;
      mats.push(mm);
      faceUV.push(!!mm.map?.userData?.face);
    }
    const mesh = new THREE.Mesh(boxGeo(x0, y0, z0, x1, y1, z1, faceUV), mats);
    mesh.castShadow = opt.cast ?? true;
    mesh.receiveShadow = true;
    if (opt.emit) mesh.userData.emit = opt.emit;
    parent.add(mesh);
    return mesh;
  }
  cyl(x, y0, z, r, h, m, parent = this.root, seg = 16, r2 = r) {
    const g = new THREE.CylinderGeometry(r2, r, h, seg);
    g.translate(x, y0 + h / 2, z);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  ball(x, y, z, r, m, parent = this.root, sy = 1) {
    const g = new THREE.SphereGeometry(r, 16, 12);
    g.scale(1, sy, 1);
    g.translate(x, y, z);
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  /** A group placed at (x, z) on the floor, turned so its front (local -z) faces `face`. */
  at(x, z, face = '-z', y = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = { '-z': 0, '+z': Math.PI, '+x': -Math.PI / 2, '-x': Math.PI / 2 }[face];
    this.root.add(g);
    return g;
  }
  /** Shell: floor, ceiling, back and side walls (front is the window, left open). */
  shell(floorM, wallM, ceilM, opt = {}) {
    const { W, H, D } = this;
    this.box(-0.2, -0.2, 0, W + 0.2, 0, D + 0.2, floorM, this.root, { cast: false });
    this.box(-0.2, H, 0, W + 0.2, H + 0.2, D + 0.2, ceilM, this.root, { cast: true });
    this.box(-0.2, 0, D, W + 0.2, H, D + 0.2, opt.back ?? wallM);
    this.box(-0.2, 0, 0, 0, H, D, opt.left ?? wallM);
    this.box(W, 0, 0, W + 0.2, H, D, opt.right ?? wallM);
    // skirting
    if (opt.skirt !== false) {
      const sk = opt.skirtM ?? this.mat('skirt', () => T.laminate([235, 232, 224]), 0.5);
      this.box(0, 0, D - 0.015, W, 0.08, D, sk, this.root, { cast: false });
      this.box(0, 0, 0, 0.015, 0.08, D, sk, this.root, { cast: false });
      this.box(W - 0.015, 0, 0, W, 0.08, D, sk, this.root, { cast: false });
    }
  }
  /** Emissive part + light source to sample. kind: rect (panel, tube) or ball (bulb, pendant). */
  emitBox(x0, y0, z0, x1, y1, z1, power, col = [1, 0.98, 0.95], parent = this.root) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]) });
    const mesh = this.box(x0, y0, z0, x1, y1, z1, m, parent, { cast: false, emit: col });
    if (power > 0) {
      parent.updateMatrixWorld(true);
      const c = new THREE.Vector3((x0 + x1) / 2, y0 - 0.04, (z0 + z1) / 2);
      parent.localToWorld(c);
      const s = new THREE.Vector3(Math.abs(x1 - x0) / 2, 0, Math.abs(z1 - z0) / 2);
      if (parent.rotation.y % Math.PI) [s.x, s.z] = [s.z, s.x];
      this.lights.push({ kind: 'rect', c, s, power });
    }
    return mesh;
  }
  emitBall(x, y, z, r, power, col = [1, 0.96, 0.9], parent = this.root) {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]) });
    const mesh = this.ball(x, y, z, r, m, parent);
    mesh.castShadow = false;
    mesh.userData.emit = col;
    if (power > 0) {
      parent.updateMatrixWorld(true);
      const c = parent.localToWorld(new THREE.Vector3(x, y - r - 0.03, z));
      this.lights.push({ kind: 'ball', c, s: new THREE.Vector3(r, r * 0.3, r), power });
    }
    return mesh;
  }
}

// ---------------------------------------------------------------- furniture (local frame: front -z)

function sofa(R, g, w, col, leatherLook = false) {
  const m = R.mat('sofa' + col, () => (leatherLook ? T.leather(col) : T.fabric(col)), leatherLook ? 0.45 : 0.95);
  const d = 0.9;
  R.box(-w / 2, 0.08, -d / 2, w / 2, 0.42, d / 2, m, g);
  R.box(-w / 2, 0.42, d / 2 - 0.22, w / 2, 0.85, d / 2, m, g);
  R.box(-w / 2, 0.42, -d / 2, -w / 2 + 0.2, 0.62, d / 2, m, g);
  R.box(w / 2 - 0.2, 0.42, -d / 2, w / 2, 0.62, d / 2, m, g);
  // seat cushions
  const n = Math.max(2, Math.round(w / 0.7));
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + 0.2 + ((w - 0.4) * i) / n;
    R.box(x0 + 0.01, 0.42, -d / 2 + 0.02, x0 + (w - 0.4) / n - 0.01, 0.5, d / 2 - 0.22, m, g);
  }
  R.box(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, 0.08, d / 2 - 0.05, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6), g);
  // a cushion or two
  const cm = R.mat('cush' + col, () => T.fabric(pick([[200, 170, 120], [180, 70, 60], [230, 226, 214], [80, 100, 130]])), 0.95);
  R.box(-w / 2 + 0.25, 0.5, d / 2 - 0.36, -w / 2 + 0.65, 0.88, d / 2 - 0.22, cm, g);
  if (rnd() < 0.6) R.box(w / 2 - 0.65, 0.5, d / 2 - 0.36, w / 2 - 0.25, 0.88, d / 2 - 0.22, cm, g);
}

function table(R, g, w, d, h, topM, legM, legs = true) {
  R.box(-w / 2, h - 0.035, -d / 2, w / 2, h, d / 2, topM, g);
  if (legs)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) R.box(sx * (w / 2 - 0.05) - 0.025, 0, sz * (d / 2 - 0.05) - 0.025, sx * (w / 2 - 0.05) + 0.025, h - 0.035, sz * (d / 2 - 0.05) + 0.025, legM, g);
  else R.box(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, h - 0.035, d / 2 - 0.05, legM, g);
}

function chair(R, g, seatM, legM, back = true) {
  R.box(-0.22, 0.43, -0.22, 0.22, 0.47, 0.22, seatM, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) R.box(sx * 0.19 - 0.015, 0, sz * 0.19 - 0.015, sx * 0.19 + 0.015, 0.43, sz * 0.19 + 0.015, legM, g);
  if (back) R.box(-0.21, 0.47, 0.18, 0.21, 0.88, 0.22, seatM, g);
}

function officeChair(R, g, col = [36, 36, 40]) {
  const m = R.mat('och' + col, () => T.fabric(col), 0.9);
  const b = R.mat('ochb', () => T.metal([40, 40, 42]), 0.5, 0.6);
  R.box(-0.25, 0.44, -0.24, 0.25, 0.52, 0.24, m, g);
  R.box(-0.23, 0.56, 0.2, 0.23, 1.08, 0.26, m, g);
  R.cyl(0, 0.08, 0, 0.03, 0.36, b, g, 8);
  R.box(-0.3, 0.04, -0.03, 0.3, 0.08, 0.03, b, g);
  R.box(-0.03, 0.04, -0.3, 0.03, 0.08, 0.3, b, g);
  for (const sx of [-1, 1]) R.box(sx * 0.27 - 0.02, 0.52, -0.15, sx * 0.27 + 0.02, 0.7, 0.15, b, g);
}

/** Self-lit face (screens, fridges, back-lit menus): shows its texture whatever the lamps do. */
export function selfMat(tex, gain = 0.85) {
  const m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(gain, gain, gain) });
  m.userData.self = true;
  return m;
}

const SCREENS = new Map();
function monitor(R, g, x, y, z, w = 0.55, kind = 'desk', lit = true) {
  const frame = R.mat('mon', () => T.laminate([26, 26, 28]), 0.4);
  const key = kind + Math.floor(rnd() * 3);
  if (!SCREENS.has(key)) SCREENS.set(key, selfMat(T.screen(kind), kind === 'game' ? 0.9 : 0.8));
  const sm = SCREENS.get(key);
  const h = w * 0.6;
  R.box(x - w / 2, y + 0.1, z - 0.02, x + w / 2, y + 0.1 + h, z + 0.02, { all: frame, '-z': lit ? sm : frame }, g);
  R.box(x - 0.03, y, z, x + 0.03, y + 0.12, z + 0.08, frame, g);
  R.box(x - 0.12, y, z - 0.06, x + 0.12, y + 0.015, z + 0.12, frame, g);
}

function shelfUnit(R, g, w, h, d, faceTex, bodyM) {
  const fm = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.7 });
  R.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, { all: bodyM, '-z': fm }, g);
}

function plant(R, x, z, h = 1.1, parent = R.root) {
  const pot = R.mat('pot', () => T.paint([220, 214, 200], 10), 0.7);
  const lv = R.mat('leaf', () => T.leaves(), 0.9);
  R.cyl(x, 0, z, 0.16, 0.32, pot, parent, 12, 0.2);
  for (let i = 0; i < 4; i++) R.ball(x + (rnd() - 0.5) * 0.25, 0.4 + (h - 0.4) * (0.4 + i * 0.18), z + (rnd() - 0.5) * 0.25, 0.18 + rnd() * 0.12, lv, parent, 1.3);
}

function standAC(R, x, z, face) {
  const g = R.at(x, z, face);
  const body = R.mat('acbody', () => T.laminate([238, 238, 236]), 0.35);
  const grille = R.mat('acgr', () => T.metal([200, 202, 205]), 0.4, 0.2);
  R.box(-0.19, 0, -0.17, 0.19, 1.75, 0.17, body, g);
  R.box(-0.15, 1.2, -0.18, 0.15, 1.6, -0.17, grille, g);
  R.box(-0.08, 0.95, -0.18, 0.08, 1.05, -0.17, R.mat('acdsp', () => T.laminate([30, 60, 90]), 0.3), g);
}

function wallAC(R, x, y, z, face) {
  const g = R.at(x, z, face, y);
  const body = R.mat('wacb', () => T.laminate([240, 240, 238]), 0.35);
  R.box(-0.45, 0, -0.12, 0.45, 0.3, 0.12, body, g);
  R.box(-0.42, 0.02, -0.13, 0.42, 0.06, -0.12, R.mat('wacv', () => T.metal([170, 172, 176]), 0.5), g);
}

function laundryRack(R, x, z, face) {
  const g = R.at(x, z, face);
  const steel = R.mat('steel', () => T.metal([200, 202, 206]), 0.3, 0.8);
  for (const sx of [-0.7, 0.7]) R.box(sx - 0.015, 0, -0.3, sx + 0.015, 1.0, 0.3, steel, g);
  for (const zz of [-0.25, 0, 0.25]) R.box(-0.8, 1.0, zz - 0.008, 0.8, 1.015, zz + 0.008, steel, g);
  const cl = R.mat('laund', () => T.clothesRail(), 0.95, 0, { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  for (const zz of [-0.25, 0.25]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), cl);
    p.position.set(0, 0.73, zz);
    p.castShadow = true;
    g.add(p);
  }
}

function tvUnit(R, x, z, face, w = 1.8, tvW = 1.25) {
  const g = R.at(x, z, face);
  const cab = R.mat('tvcab', () => T.wood(pick([[120, 85, 55], [200, 190, 175], [70, 60, 55]])), 0.6);
  R.box(-w / 2, 0.05, -0.2, w / 2, 0.45, 0.2, cab, g);
  const fr = R.mat('tvfr', () => T.laminate([18, 18, 20]), 0.3);
  const sc = R.mat('tvsc', () => T.screen('tv'), 0.25);
  R.box(-tvW / 2, 0.55, 0.0, tvW / 2, 0.55 + tvW * 0.58, 0.05, { all: fr, '-z': sc }, g);
  R.box(-0.15, 0.45, -0.05, 0.15, 0.47, 0.1, fr, g);
  R.box(-0.04, 0.45, 0.02, 0.04, 0.6, 0.05, fr, g);
}

function bed(R, x, z, face, w = 1.5, len = 2.05) {
  const g = R.at(x, z, face);
  const frame = R.mat('bedfr', () => T.wood(pick([[150, 110, 75], [230, 225, 215], [90, 70, 55]])), 0.6);
  const bd = new THREE.MeshStandardMaterial({ map: T.bedding(), roughness: 0.95 });
  // head at +z (against the wall behind), foot toward -z
  R.box(-w / 2, 0, -len / 2, w / 2, 0.3, len / 2, frame, g);
  R.box(-w / 2 + 0.03, 0.3, -len / 2 + 0.03, w / 2 - 0.03, 0.52, len / 2 - 0.03, bd, g);
  R.box(-w / 2 - 0.03, 0, len / 2, w / 2 + 0.03, 1.0, len / 2 + 0.06, frame, g);
  const pil = R.mat('pillow', () => T.fabric([240, 238, 232]), 0.95);
  R.box(-w / 2 + 0.1, 0.52, len / 2 - 0.45, -0.05, 0.64, len / 2 - 0.1, pil, g);
  if (w > 1.2) R.box(0.05, 0.52, len / 2 - 0.45, w / 2 - 0.1, 0.64, len / 2 - 0.1, pil, g);
}

function wardrobe(R, x, z, face, w = 1.6, h = 2.2) {
  const g = R.at(x, z, face);
  const m = R.mat('ward' + w, () => T.laminate(pick([[238, 236, 230], [210, 196, 176], [200, 200, 196]])), 0.45);
  R.box(-w / 2, 0, -0.3, w / 2, h, 0.3, m, g);
  const line = R.mat('wardln', () => T.laminate([150, 148, 144]), 0.6);
  const n = Math.max(2, Math.round(w / 0.5));
  for (let i = 1; i < n; i++) R.box(-w / 2 + (w * i) / n - 0.004, 0.02, -0.305, -w / 2 + (w * i) / n + 0.004, h - 0.02, -0.3, line, g);
  for (let i = 0; i < n; i++) R.box(-w / 2 + (w * (i + 0.5)) / n - 0.01, h * 0.42, -0.32, -w / 2 + (w * (i + 0.5)) / n + 0.01, h * 0.58, -0.3, line, g);
}

function door(R, x, z, face, col = [180, 140, 100]) {
  const g = R.at(x, z, face);
  const m = R.mat('door' + col, () => T.wood(col), 0.6);
  const fr = R.mat('doorfr', () => T.laminate([235, 232, 226]), 0.5);
  R.box(-0.47, 0, -0.03, 0.47, 2.1, 0.0, fr, g);
  R.box(-0.42, 0, -0.04, 0.42, 2.03, -0.02, m, g);
  R.box(0.3, 0.95, -0.07, 0.38, 1.0, -0.04, R.mat('knob', () => T.metal([200, 190, 160]), 0.3, 0.9), g);
}

function kitchenRow(R, x, z, face, w, upper = true) {
  const g = R.at(x, z, face);
  const door = R.mat('kdoor', () => T.laminate(pick([[240, 238, 232], [215, 205, 190], [190, 200, 205]])), 0.4);
  const top = R.mat('ktop', () => T.marble([214, 210, 204], [170, 165, 160]), 0.3);
  const steel = R.mat('ksteel', () => T.metal([190, 192, 196]), 0.25, 0.8);
  R.box(-w / 2, 0.1, -0.3, w / 2, 0.85, 0.3, door, g);
  R.box(-w / 2, 0, -0.27, w / 2, 0.1, 0.3, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6), g);
  R.box(-w / 2, 0.85, -0.32, w / 2, 0.89, 0.3, top, g);
  R.box(-0.35, 0.86, -0.2, 0.15, 0.895, 0.15, steel, g); // sink
  R.box(-0.05, 0.89, 0.18, -0.02, 1.15, 0.21, steel, g); // tap
  R.box(0.4, 0.89, -0.2, 0.9, 0.9, 0.2, R.mat('hob', () => T.laminate([20, 20, 22]), 0.2), g);
  const n = Math.round(w / 0.6);
  const line = R.mat('kline', () => T.laminate([120, 118, 114]), 0.5);
  for (let i = 1; i < n; i++) R.box(-w / 2 + (w * i) / n - 0.003, 0.12, -0.305, -w / 2 + (w * i) / n + 0.003, 0.84, -0.3, line, g);
  // tiled splashback
  R.box(-w / 2, 0.89, 0.27, w / 2, 1.5, 0.3, R.mat('ktile', () => T.tiles([236, 236, 232], 0.2, [190, 190, 186], 0.02), 0.25), g);
  if (upper) {
    R.box(-w / 2, 1.5, -0.04, w / 2, 2.2, 0.3, door, g);
    for (let i = 1; i < n; i++) R.box(-w / 2 + (w * i) / n - 0.003, 1.52, -0.045, -w / 2 + (w * i) / n + 0.003, 2.18, -0.04, line, g);
    R.box(0.35, 1.42, 0.02, 0.95, 1.5, 0.3, steel, g); // hood
  }
  // rice cooker and kettle
  R.cyl(-w / 2 + 0.3, 0.89, 0.05, 0.13, 0.22, R.mat('cooker', () => T.laminate([240, 240, 240]), 0.3), g);
  R.cyl(w / 2 - 0.35, 0.89, 0.1, 0.08, 0.2, steel, g);
}

function homeFridge(R, x, z, face) {
  const g = R.at(x, z, face);
  const m = R.mat('hfr', () => T.metal(pick([[205, 206, 210], [235, 233, 228], [70, 72, 76]])), 0.3, 0.5);
  R.box(-0.45, 0, -0.38, 0.45, 1.85, 0.38, m, g);
  R.box(-0.004, 0.02, -0.385, 0.004, 1.83, -0.38, R.mat('kline', () => T.laminate([120, 118, 114]), 0.5), g);
}

function desk(R, g, w, d, topM, legM) {
  table(R, g, w, d, 0.74, topM, legM);
  R.box(-w / 2 + 0.03, 0.3, d / 2 - 0.04, w / 2 - 0.03, 0.7, d / 2 - 0.02, legM, g); // modesty panel
}

function poster(R, x, y, z, face, w = 0.5, h = 0.7, bg) {
  const g = R.at(x, z, face, y);
  const pm = new THREE.MeshStandardMaterial({ map: T.poster(bg), roughness: 0.6 });
  R.box(-w / 2, 0, -0.01, w / 2, h, 0, { all: pm }, g, { cast: false });
}

function framedPicture(R, x, y, z, face, w = 0.8, h = 0.6) {
  const g = R.at(x, z, face, y);
  const fr = R.mat('pfr', () => T.wood([60, 45, 35]), 0.5);
  const pm = new THREE.MeshStandardMaterial({ map: T.picture(), roughness: 0.5 });
  R.box(-w / 2, 0, -0.03, w / 2, h, 0, { all: fr, '-z': pm }, g);
}

function clock(R, x, y, z, face) {
  const g = R.at(x, z, face, y);
  const m = R.mat('clock', () => T.laminate([245, 245, 242]), 0.4);
  const cy = new THREE.CylinderGeometry(0.15, 0.15, 0.04, 24);
  cy.rotateX(Math.PI / 2);
  cy.translate(0, 0, -0.02);
  const mesh = new THREE.Mesh(cy, m);
  g.add(mesh);
  R.box(-0.005, -0.01, -0.045, 0.005, 0.1, -0.04, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6), g);
  R.box(-0.005, -0.005, -0.045, 0.07, 0.005, -0.04, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6), g);
}

function ceilingPanel(R, x, z, w = 0.6, d = 0.6, power = 1, col) {
  const { H } = R;
  R.box(x - w / 2 - 0.02, H - 0.03, z - d / 2 - 0.02, x + w / 2 + 0.02, H, z + d / 2 + 0.02, R.mat('panfr', () => T.laminate([235, 235, 232]), 0.4), R.root, { cast: false });
  R.emitBox(x - w / 2, H - 0.035, z - d / 2, x + w / 2, H - 0.03, z + d / 2, power, col);
}

function tube(R, x, z, len, along = 'x', power = 1, y = R.H) {
  const hw = along === 'x' ? len / 2 : 0.07, hd = along === 'x' ? 0.07 : len / 2;
  R.box(x - hw - 0.03, y - 0.06, z - hd - 0.03, x + hw + 0.03, y, z + hd + 0.03, R.mat('tubefx', () => T.laminate([232, 232, 230]), 0.4), R.root, { cast: false });
  R.emitBox(x - hw, y - 0.09, z - hd, x + hw, y - 0.06, z + hd, power, [0.97, 0.99, 1]);
}

function pendant(R, x, z, drop = 0.7, power = 1, shadeCol = [30, 30, 32]) {
  const { H } = R;
  const cord = R.mat('cord', () => T.laminate([30, 30, 30]), 0.5);
  R.box(x - 0.005, H - drop + 0.2, z - 0.005, x + 0.005, H, z + 0.005, cord, R.root, { cast: false });
  const shade = R.mat('shade' + shadeCol, () => T.metal(shadeCol), 0.4, 0.6, { side: THREE.DoubleSide });
  const cone = new THREE.CylinderGeometry(0.04, 0.17, 0.2, 20, 1, true);
  cone.translate(x, H - drop + 0.1, z);
  const mesh = new THREE.Mesh(cone, shade);
  mesh.castShadow = false;
  R.root.add(mesh);
  R.emitBall(x, H - drop + 0.03, z, 0.05, power, [1, 0.95, 0.86]);
}

function downlight(R, x, z, power = 0.5) {
  R.emitBox(x - 0.07, R.H - 0.01, z - 0.07, x + 0.07, R.H - 0.005, z + 0.07, power);
}

// ---------------------------------------------------------------- rooms

const homeWall = () => pick([[234, 228, 214], [236, 232, 222], [226, 222, 212], [232, 224, 210], [222, 226, 224]]);

function homeShell(R, floor = 'jangpan') {
  const wallM = R.mat('wall', () => T.wallpaper(homeWall(), Math.floor(rnd() * 3)), 0.9);
  const ceilM = R.mat('ceil', () => T.wallpaper([240, 238, 232], 0), 0.9);
  const floorM = floor === 'jangpan' ? R.mat('floor', () => T.jangpan(pick([[200, 154, 96], [186, 138, 84], [210, 170, 112]])), 0.45) : R.mat('floor', () => T.boards(pick([[170, 128, 88], [140, 100, 66], [196, 170, 140]])), 0.45);
  R.shell(floorM, wallM, ceilM);
  // crown moulding
  const mo = R.mat('mould', () => T.laminate([240, 238, 232]), 0.5);
  R.box(0, R.H - 0.05, R.D - 0.04, R.W, R.H, R.D, mo, R.root, { cast: false });
  R.box(0, R.H - 0.05, 0, 0.04, R.H, R.D, mo, R.root, { cast: false });
  R.box(R.W - 0.04, R.H - 0.05, 0, R.W, R.H, R.D, mo, R.root, { cast: false });
  return wallM;
}

/** Square LED panel (거실등 / 방등): a flat light in the middle of a Korean flat's ceiling. */
function homeLamp(R, x, z, s = 0.6, power = 1.2) {
  R.box(x - s / 2 - 0.03, R.H - 0.07, z - s / 2 - 0.03, x + s / 2 + 0.03, R.H, z + s / 2 + 0.03, R.mat('hlfr', () => T.laminate([238, 238, 236]), 0.4), R.root, { cast: false });
  R.emitBox(x - s / 2, R.H - 0.075, z - s / 2, x + s / 2, R.H - 0.07, z + s / 2, power);
}

export const ROOMS = [];
const room = (id, kind, W, H, D, build) => ROOMS.push({ id, kind, W, H, D, build });

room('home_living_villa', 'home', 4.6, 2.4, 5.0, (R) => {
  homeShell(R);
  const { W, D } = R;
  sofa(R, R.at(0.5, D * 0.55, '+x'), 2.1, pick([[150, 140, 128], [90, 92, 98], [170, 120, 90]]));
  const lt = R.at(1.6, D * 0.55, '+x');
  table(R, lt, 1.0, 0.55, 0.4, R.mat('ltab', () => T.wood([150, 110, 72]), 0.5), R.mat('ltab', () => T.wood([150, 110, 72]), 0.5), false);
  tvUnit(R, W - 0.22, D * 0.55, '-x');
  standAC(R, W - 0.3, D - 0.3, '-z');
  laundryRack(R, 2.4, D - 0.9, '-z');
  door(R, 1.0, D - 0.02, '-z', [190, 150, 110]);
  framedPicture(R, 0.02, 1.35, D * 0.55, '+x', 0.9, 0.55);
  plant(R, 0.4, 0.6, 1.0);
  wallAC(R, 2.6, 2.0, D - 0.15, '-z');
  homeLamp(R, W / 2, D * 0.5, 0.7, 1.4);
  R.exposure = 1.0;
});

room('home_living_apt', 'home', 5.4, 2.35, 5.6, (R) => {
  homeShell(R, rnd() < 0.5 ? 'boards' : 'jangpan');
  const { W, D } = R;
  // 아트월: marble behind the TV on the back wall
  R.box(W * 0.2, 0, D - 0.06, W * 0.8, R.H, D, R.mat('artwall', () => T.marble([226, 220, 208], [170, 158, 140]), 0.25));
  tvUnit(R, W / 2, D - 0.3, '-z', 2.2, 1.6);
  const sg = R.at(W / 2, 2.2, '+z');
  sofa(R, sg, 2.4, pick([[200, 196, 186], [120, 118, 116], [150, 120, 96]]), rnd() < 0.4);
  const tg = R.at(W / 2, 3.4, '-z');
  table(R, tg, 1.1, 0.6, 0.38, R.mat('ltab2', () => T.wood([200, 180, 150]), 0.4), R.mat('ltab2', () => T.wood([200, 180, 150]), 0.4), false);
  standAC(R, 0.35, D - 0.4, '-z');
  plant(R, W - 0.4, D - 0.4, 1.4);
  R.box(W * 0.2 - 0.08, 0, D - 0.4, W * 0.2 - 0.02, 0.08, D - 0.05, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6));
  // rug
  R.box(W / 2 - 1.3, 0, 2.7, W / 2 + 1.3, 0.012, 4.3, R.mat('rug', () => T.carpet(pick([[150, 140, 120], [110, 120, 130], [170, 150, 130]])), 1), R.root, { cast: false });
  homeLamp(R, W / 2, D * 0.45, 0.9, 1.3);
  for (const x of [0.6, W - 0.6]) downlight(R, x, 1.2, 0.2);
});

room('home_oneroom', 'home', 3.4, 2.35, 5.4, (R) => {
  homeShell(R);
  const { W, D } = R;
  bed(R, 0.65, 2.3, '-z', 1.2, 2.0);
  // kitchenette along the back wall
  kitchenRow(R, W - 1.25, D - 0.3, '-z', 2.4, true);
  homeFridge(R, 0.5, D - 0.42, '-z');
  // desk with a monitor by the window, a clothes rail on the right wall
  const dg = R.at(W - 0.4, 1.3, '-x');
  desk(R, dg, 1.2, 0.6, R.mat('dtop', () => T.laminate([235, 232, 226]), 0.4), R.mat('dleg', () => T.metal([40, 40, 42]), 0.5, 0.5));
  monitor(R, dg, 0, 0.74, 0.15, 0.6, 'desk', false);
  officeChair(R, R.at(W - 1.0, 1.3, '+x'), [50, 50, 56]);
  const rg = R.at(W - 0.35, 3.2, '-x');
  const steel = R.mat('steel', () => T.metal([200, 202, 206]), 0.3, 0.8);
  for (const s of [-0.6, 0.6]) R.box(s - 0.015, 0, -0.015, s + 0.015, 1.65, 0.015, steel, rg);
  R.box(-0.6, 1.6, -0.01, 0.6, 1.62, 0.01, steel, rg);
  const cl = new THREE.MeshStandardMaterial({ map: T.clothesRail(), roughness: 0.95, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 1.1), cl);
  for (let i = 0; i < 9; i++) {
    const q = p.clone();
    q.material = cl;
    q.rotation.y = Math.PI / 2;
    q.position.set(-0.5 + i * 0.12, 1.05, 0);
    q.castShadow = true;
    rg.add(q);
  }
  wallAC(R, 0.2, 1.95, 2.4, '+x');
  door(R, 0.0, 4.0, '+x', [235, 232, 226]);
  homeLamp(R, W / 2, D * 0.45, 0.5, 1.2);
});

room('home_bedroom', 'home', 3.8, 2.35, 4.4, (R) => {
  homeShell(R, rnd() < 0.5 ? 'boards' : 'jangpan');
  const { W, D } = R;
  bed(R, W * 0.45, D - 1.1, '-z', 1.5, 2.05);
  wardrobe(R, 0.31, D * 0.4, '+x', 2.0, 2.3);
  const sg = R.at(W - 0.25, D - 0.35, '-z');
  R.box(-0.25, 0, -0.2, 0.25, 0.55, 0.2, R.mat('nst', () => T.wood([190, 160, 120]), 0.5), sg);
  R.cyl(0, 0.55, 0, 0.08, 0.04, R.mat('lampb', () => T.laminate([230, 225, 210]), 0.4), sg);
  R.emitBall(0, 0.72, 0, 0.1, 0.25, [1, 0.88, 0.7], sg);
  const dr = R.at(W - 0.25, 1.4, '-x');
  R.box(-0.5, 0, -0.22, 0.5, 0.8, 0.22, R.mat('dresser', () => T.laminate([235, 230, 222]), 0.4), dr);
  R.box(-0.3, 0.8, 0.15, 0.3, 1.6, 0.2, { all: R.mat('mirf', () => T.laminate([230, 225, 215]), 0.4), '-z': new THREE.MeshStandardMaterial({ map: T.mirror(), roughness: 0.35 }) }, dr);
  framedPicture(R, W * 0.45, 1.45, D - 0.01, '-z', 0.9, 0.5);
  wallAC(R, W - 0.2, 1.95, D * 0.5, '-x');
  homeLamp(R, W / 2, D * 0.45, 0.5, 1.0);
});

room('home_kitchen', 'home', 4.4, 2.35, 4.8, (R) => {
  homeShell(R);
  const { W, D } = R;
  kitchenRow(R, W * 0.45, D - 0.3, '-z', 3.0, true);
  homeFridge(R, W - 0.5, D - 0.42, '-z');
  const tg = R.at(W * 0.45, D * 0.42, '-z');
  table(R, tg, 1.4, 0.85, 0.74, R.mat('dtab', () => T.wood(pick([[190, 160, 120], [120, 90, 60], [235, 232, 226]])), 0.4), R.mat('dleg2', () => T.wood([80, 60, 45]), 0.5));
  const cs = R.mat('chs', () => T.wood([170, 130, 90]), 0.5);
  for (const sx of [-0.4, 0.4]) {
    chair(R, R.at(W * 0.45 + sx, D * 0.42 - 0.6, '+z'), cs, cs);
    chair(R, R.at(W * 0.45 + sx, D * 0.42 + 0.6, '-z'), cs, cs);
  }
  pendant(R, W * 0.45, D * 0.42, 0.75, 0.9, [235, 232, 226]);
  clock(R, 0.01, 1.8, D * 0.5, '+x');
  R.box(0, 0, 1.0, 0.45, 0.6, 1.5, R.mat('cardb', () => T.cardboard(), 0.9));
  homeLamp(R, W / 2, 1.3, 0.4, 0.5);
});

room('home_study', 'home', 3.4, 2.35, 4.2, (R) => {
  homeShell(R);
  const { W, D } = R;
  const dg = R.at(W * 0.35, D - 0.35, '-z');
  desk(R, dg, 1.4, 0.65, R.mat('sdesk', () => T.laminate([240, 236, 228]), 0.4), R.mat('sdesk', () => T.laminate([240, 236, 228]), 0.4));
  monitor(R, dg, 0, 0.74, 0.1, 0.5, 'desk', false);
  const bk = R.at(W * 0.35, D - 0.18, '-z', 1.0);
  shelfUnit(R, bk, 1.4, 0.9, 0.3, T.books(3), R.mat('shb', () => T.laminate([240, 236, 228]), 0.4));
  officeChair(R, R.at(W * 0.35, D - 1.0, '+z'), [70, 90, 140]);
  bed(R, W - 0.5, D - 1.05, '-z', 0.95, 2.0);
  poster(R, 0.01, 1.3, 1.6, '+x', 0.5, 0.7);
  poster(R, 0.01, 1.35, 2.3, '+x', 0.45, 0.62);
  const bs = R.at(0.2, 2.9, '+x');
  shelfUnit(R, bs, 0.8, 1.8, 0.3, T.books(5), R.mat('shb2', () => T.wood([170, 130, 90]), 0.5));
  homeLamp(R, W / 2, D * 0.45, 0.45, 1.0);
});

room('home_living_old', 'home', 4.4, 2.3, 4.8, (R) => {
  homeShell(R);
  const { W, D } = R;
  // 거실장 along the back wall with the TV; a low table and floor cushions (좌식)
  tvUnit(R, W * 0.55, D - 0.25, '-z', 2.4, 1.1);
  const lt = R.at(W * 0.5, D * 0.5, '-z');
  table(R, lt, 1.0, 0.7, 0.34, R.mat('lowt', () => T.wood([110, 70, 40]), 0.35), R.mat('lowt', () => T.wood([110, 70, 40]), 0.35));
  const cu = R.mat('cushion', () => T.fabric(pick([[160, 60, 60], [80, 110, 70], [190, 150, 80]])), 0.95);
  for (const [dx, dz] of [[-0.75, 0], [0.75, 0], [0, -0.6]]) R.box(W * 0.5 + dx - 0.25, 0, D * 0.5 + dz - 0.25, W * 0.5 + dx + 0.25, 0.08, D * 0.5 + dz + 0.25, cu);
  // lacquered cabinet (자개장) on the left wall
  const cab = R.at(0.3, D * 0.45, '+x');
  R.box(-0.9, 0, -0.28, 0.9, 1.9, 0.28, { all: R.mat('jagae', () => T.wood([40, 26, 20]), 0.25), '-z': new THREE.MeshStandardMaterial({ map: T.marble([45, 30, 26], [200, 190, 170]), roughness: 0.2 }) }, cab);
  framedPicture(R, W * 0.55, 1.5, D - 0.01, '-z', 1.0, 0.6);
  clock(R, W - 0.01, 1.9, D * 0.5, '-x');
  plant(R, W - 0.45, D - 0.45, 0.9);
  plant(R, W - 0.4, 0.8, 0.7);
  // old round fluorescent fixture
  R.cyl(W / 2, R.H - 0.07, D * 0.45, 0.32, 0.07, R.mat('hlfr', () => T.laminate([238, 238, 236]), 0.4));
  R.emitBox(W / 2 - 0.25, R.H - 0.075, D * 0.45 - 0.25, W / 2 + 0.25, R.H - 0.07, D * 0.45 + 0.25, 1.2, [0.97, 0.99, 1]);
});

room('home_oneroom2', 'home', 3.4, 2.4, 5.0, (R) => {
  homeShell(R, 'boards');
  const { W, D } = R;
  bed(R, W - 0.8, D - 1.1, '-z', 1.4, 2.0);
  const dg = R.at(0.4, 1.6, '+x');
  desk(R, dg, 1.4, 0.6, R.mat('dtop2', () => T.wood([200, 170, 130]), 0.4), R.mat('dleg', () => T.metal([40, 40, 42]), 0.5, 0.5));
  monitor(R, dg, -0.25, 0.74, 0.12, 0.6, 'desk', false);
  officeChair(R, R.at(1.0, 1.6, '-x'), [230, 230, 230]);
  laundryRack(R, 2.6, 1.4, '+x');
  homeFridge(R, 0.5, D - 0.42, '-z');
  const sh = R.at(1.3, D - 0.2, '-z');
  shelfUnit(R, sh, 0.9, 1.2, 0.3, T.books(3), R.mat('shb2', () => T.wood([170, 130, 90]), 0.5));
  wallAC(R, W - 0.2, 2.0, 1.8, '-x');
  R.box(W - 1.2, 0, 0.3, W - 0.6, 0.45, 0.8, R.mat('cardb', () => T.cardboard(), 0.9));
  homeLamp(R, W / 2, D * 0.45, 0.45, 1.1);
});

// ---- offices and upper-floor uses

function officeShell(R, floor = 'carpet') {
  const wallM = R.mat('owall', () => T.paint(pick([[232, 232, 228], [226, 228, 230], [236, 232, 224]]), 6), 0.85);
  const ceilM = R.mat('oceil', () => T.ceilingTex(), 0.9);
  const floorM = floor === 'carpet' ? R.mat('ofloor', () => T.carpet(pick([[128, 132, 140], [140, 136, 128], [112, 122, 138]])), 0.95) : floor === 'terrazzo' ? R.mat('ofloor', () => T.terrazzo(), 0.3) : R.mat('ofloor', () => T.tiles([206, 204, 198], 0.6, [160, 158, 152]), 0.35);
  R.shell(floorM, wallM, ceilM, { skirtM: R.mat('oskirt', () => T.laminate([80, 80, 82]), 0.5) });
}

function panelGrid(R, xs, zs, power = 1) {
  for (const x of xs) for (const z of zs) ceilingPanel(R, x, z, 0.58, 0.58, power, [0.97, 0.99, 1]);
}

function deskRow(R, x0, x1, z, facing, screens = true) {
  const top = R.mat('odesk', () => T.laminate(pick([[232, 230, 224], [200, 186, 160], [215, 215, 212]])), 0.4);
  const leg = R.mat('oleg', () => T.metal([190, 190, 192]), 0.4, 0.6);
  const part = R.mat('opart', () => T.fabric(pick([[120, 124, 130], [150, 150, 146], [96, 110, 124]])), 0.95);
  const n = Math.max(1, Math.floor((x1 - x0) / 1.4));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const cx = x0 + w * (i + 0.5);
    const g = R.at(cx, z, facing);
    desk(R, g, w - 0.05, 0.75, top, leg);
    R.box(-w / 2, 0.74, 0.37, w / 2, 1.08, 0.4, part, g);
    if (screens) monitor(R, g, (rnd() - 0.5) * 0.2, 0.74, 0.2, 0.55, 'desk', true);
    R.box(-0.2, 0.74, -0.25, 0.2, 0.755, -0.1, R.mat('kbd', () => T.laminate([40, 40, 42]), 0.5), g);
    if (rnd() < 0.5) R.box(0.35, 0.74, -0.1, 0.6, 0.79, 0.2, R.mat('paper', () => T.laminate([246, 246, 244]), 0.8), g);
    if (rnd() < 0.85) officeChair(R, R.at(cx + (rnd() - 0.5) * 0.3, z + (facing === '+z' ? 0.75 : -0.75), facing === '+z' ? '-z' : '+z'), pick([[36, 36, 40], [30, 40, 70], [60, 60, 62]]));
  }
}

room('office_open', 'office', 8, 2.7, 9, (R) => {
  officeShell(R, 'carpet');
  const { W, D } = R;
  deskRow(R, 0.4, W - 0.4, 3.0, '-z');
  deskRow(R, 0.4, W - 0.4, 3.8, '+z');
  deskRow(R, 0.4, W - 0.4, 6.2, '-z');
  deskRow(R, 0.4, W - 0.4, 7.0, '+z');
  // filing cabinets and a printer along the back wall
  const cab = R.mat('fcab', () => T.metal([200, 200, 198]), 0.5, 0.3);
  for (let x = 0.5; x < W - 1.5; x += 0.9) {
    const g = R.at(x + 0.4, D - 0.25, '-z');
    R.box(-0.42, 0, -0.22, 0.42, 1.1, 0.22, cab, g);
    if (rnd() < 0.4) R.box(-0.3, 1.1, -0.15, 0.3, 1.3, 0.15, R.mat('cardb', () => T.cardboard(), 0.9), g);
  }
  R.box(W - 1.3, 0, D - 0.7, W - 0.4, 1.05, D - 0.1, R.mat('printer', () => T.laminate([220, 220, 218]), 0.5));
  plant(R, W - 0.35, 0.6, 1.3);
  wallAC(R, 0.2, 2.25, D * 0.5, '+x');
  panelGrid(R, [1.2, 3.0, 4.8, 6.6], [1.5, 4.5, 7.5], 0.6);
});

room('office_small', 'office', 6, 2.6, 7, (R) => {
  officeShell(R, 'tiles');
  const { W, D } = R;
  // desks face to face in two islands, a manager's desk at the back, whiteboard on the side
  deskRow(R, 0.5, W - 0.5, 2.2, '-z');
  deskRow(R, 0.5, W - 0.5, 3.0, '+z');
  const mg = R.at(W * 0.5, D - 1.2, '+z');
  desk(R, mg, 1.8, 0.8, R.mat('mdesk', () => T.wood([90, 62, 42]), 0.4), R.mat('mdesk', () => T.wood([90, 62, 42]), 0.4));
  monitor(R, mg, 0.3, 0.74, 0.2, 0.55, 'desk', true);
  officeChair(R, R.at(W * 0.5, D - 0.5, '-z'), [20, 20, 22]);
  const wb = R.at(0.01, 4.0, '+x', 0.9);
  R.box(-1.0, 0, -0.03, 1.0, 1.1, 0, { all: R.mat('wbfr', () => T.metal([180, 182, 186]), 0.4), '-z': new THREE.MeshStandardMaterial({ map: T.whiteboard(), roughness: 0.2 }) }, wb);
  const sh = R.at(W - 0.2, 4.6, '-x');
  shelfUnit(R, sh, 1.8, 1.9, 0.4, T.books(5, true), R.mat('shf', () => T.laminate([220, 220, 216]), 0.4));
  plant(R, 0.4, D - 0.4, 1.4);
  clock(R, W * 0.5, 2.1, D - 0.01, '-z');
  panelGrid(R, [1.5, 4.5], [1.8, 4.8], 0.7);
});

room('office_meeting', 'office', 6, 2.6, 6.2, (R) => {
  officeShell(R, 'carpet');
  const { W, D } = R;
  const tg = R.at(W / 2, D * 0.5, '-z');
  table(R, tg, 1.2, 3.2, 0.74, R.mat('mtab', () => T.wood([110, 80, 55]), 0.3), R.mat('mleg', () => T.metal([60, 60, 62]), 0.4, 0.5), false);
  for (let i = 0; i < 4; i++) {
    const z = D * 0.5 - 1.2 + i * 0.8;
    officeChair(R, R.at(W / 2 - 0.85, z, '+x'), [24, 24, 26]);
    officeChair(R, R.at(W / 2 + 0.85, z, '-x'), [24, 24, 26]);
  }
  const tv = R.at(W / 2, D - 0.03, '-z', 0.9);
  R.box(-0.9, 0, -0.06, 0.9, 1.05, 0, { all: R.mat('tvfr', () => T.laminate([18, 18, 20]), 0.3), '-z': selfMat(T.screen('slides'), 0.75) }, tv, { emit: false });
  const wb = R.at(0.01, D * 0.5, '+x', 0.9);
  R.box(-1.2, 0, -0.03, 1.2, 1.1, 0, { all: R.mat('wbfr', () => T.metal([180, 182, 186]), 0.4), '-z': new THREE.MeshStandardMaterial({ map: T.whiteboard(), roughness: 0.2 }) }, wb);
  plant(R, W - 0.4, D - 0.4, 1.3);
  panelGrid(R, [W / 2 - 1.0, W / 2 + 1.0], [D * 0.35, D * 0.7], 0.8);
});

room('academy', 'office', 7, 2.6, 7, (R) => {
  officeShell(R, 'tiles');
  const { W, D } = R;
  // front of the class on the right wall: whiteboard, teacher's desk; rows of desks facing it
  const wb = R.at(W - 0.01, D * 0.5, '-x', 0.85);
  R.box(-2.0, 0, -0.03, 2.0, 1.2, 0, { all: R.mat('wbfr', () => T.metal([180, 182, 186]), 0.4), '-z': new THREE.MeshStandardMaterial({ map: T.whiteboard(), roughness: 0.2 }) }, wb);
  const td = R.at(W - 1.0, D * 0.5, '-x');
  desk(R, td, 1.2, 0.6, R.mat('tdesk', () => T.laminate([200, 186, 160]), 0.4), R.mat('tdesk', () => T.laminate([200, 186, 160]), 0.4));
  const top = R.mat('sdesk2', () => T.laminate([226, 214, 186]), 0.45);
  const leg = R.mat('sleg', () => T.metal([60, 70, 90]), 0.4, 0.5);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const x = 1.0 + r * 1.1, z = 1.3 + c * 1.35;
      const g = R.at(x, z, '-x');
      table(R, g, 0.6, 0.45, 0.72, top, leg);
      chair(R, R.at(x - 0.5, z, '+x'), R.mat('schair', () => T.laminate(pick([[60, 90, 140], [40, 40, 44]])), 0.5), leg);
      if (rnd() < 0.5) R.box(-0.2, 0.72, -0.12, 0.15, 0.74, 0.12, R.mat('paper', () => T.laminate([246, 246, 244]), 0.8), g);
    }
  for (let i = 0; i < 4; i++) poster(R, 0.01, 1.2, 1.2 + i * 1.3, '+x', 0.55, 0.75);
  clock(R, 0.01, 2.15, D * 0.5, '+x');
  const sh = R.at(2.5, D - 0.2, '-z');
  shelfUnit(R, sh, 2.5, 1.2, 0.35, T.books(3), R.mat('shf', () => T.laminate([220, 220, 216]), 0.4));
  wallAC(R, 4.5, 2.2, D - 0.15, '-z');
  for (const z of [1.5, 3.5, 5.5]) for (const x of [1.6, 4.6]) tube(R, x, z, 1.2, 'x', 0.7);
});

room('church', 'office', 8, 2.9, 9, (R) => {
  const wallM = R.mat('cwall', () => T.wallpaper([236, 230, 216], 2), 0.9);
  R.shell(R.mat('cfloor', () => T.carpet([120, 40, 44]), 1), wallM, R.mat('oceil', () => T.ceilingTex(), 0.9));
  const { W, D } = R;
  // pulpit platform at the back, a cross on a curtained wall, rows of pews facing it
  R.box(1.2, 0, D - 2.0, W - 1.2, 0.3, D, R.mat('stage', () => T.boards([150, 100, 60], 0.15), 0.45));
  R.box(1.5, 0.3, D - 0.12, W - 1.5, R.H, D - 0.02, R.mat('curtain', () => T.fabric([150, 40, 50]), 0.95));
  const crossM = R.mat('cross', () => T.wood([110, 70, 40]), 0.4);
  R.box(W / 2 - 0.06, 0.9, D - 0.2, W / 2 + 0.06, 2.5, D - 0.12, crossM);
  R.box(W / 2 - 0.45, 1.9, D - 0.2, W / 2 + 0.45, 2.02, D - 0.12, crossM);
  const pg = R.at(W / 2, D - 1.2, '-z', 0.3);
  R.box(-0.4, 0, -0.3, 0.4, 1.1, 0.3, R.mat('pulpit', () => T.wood([120, 80, 48]), 0.4), pg);
  const pew = R.mat('pew', () => T.wood([140, 96, 60]), 0.45);
  for (let r = 0; r < 5; r++)
    for (const side of [-1, 1]) {
      const g = R.at(W / 2 + side * 1.85, 1.0 + r * 1.15, '+z');
      R.box(-1.35, 0.42, -0.22, 1.35, 0.46, 0.22, pew, g);
      R.box(-1.35, 0.46, -0.25, 1.35, 0.92, -0.2, pew, g);
      for (const s of [-1.3, 1.3]) R.box(s - 0.03, 0, -0.25, s + 0.03, 0.85, 0.22, pew, g);
    }
  plant(R, 1.5, D - 1.6, 1.0, R.root);
  plant(R, W - 1.5, D - 1.6, 1.0, R.root);
  for (const x of [1.0, W - 1.0]) for (const z of [1.5, 4.0, 6.5]) ceilingPanel(R, x, z, 0.58, 0.58, 0.5, [1, 0.97, 0.92]);
  for (const x of [2.5, W / 2, W - 2.5]) downlight(R, x, D - 1.0, 0.4);
  R.exposure = 0.95;
});

room('clinic', 'office', 7, 2.6, 7, (R) => {
  officeShell(R, 'tiles');
  const { W, D } = R;
  // reception counter at the back, waiting benches facing it, a TV high on the side wall
  const cg = R.at(W * 0.55, D - 1.0, '-z');
  R.box(-1.6, 0, -0.35, 1.6, 1.05, 0.35, R.mat('rcpt', () => T.laminate([240, 240, 238]), 0.35), cg);
  R.box(-1.65, 1.05, -0.4, 1.65, 1.1, 0.35, R.mat('rtop', () => T.wood([180, 150, 110]), 0.4), cg);
  monitor(R, cg, 0.6, 1.1, 0.1, 0.45, 'desk', false);
  const bench = R.mat('bench', () => T.leather([60, 110, 140]), 0.5);
  for (let i = 0; i < 3; i++) {
    const g = R.at(W * 0.5, 1.4 + i * 1.3, '+z');
    for (let s = -2; s <= 2; s++) R.box(s * 0.5 - 0.22, 0.42, -0.22, s * 0.5 + 0.22, 0.48, 0.22, bench, g);
    for (let s = -2; s <= 2; s++) R.box(s * 0.5 - 0.22, 0.48, 0.18, s * 0.5 + 0.22, 0.85, 0.24, bench, g);
    R.box(-1.25, 0.38, -0.05, 1.25, 0.42, 0.05, R.mat('oleg', () => T.metal([190, 190, 192]), 0.4, 0.6), g);
  }
  const tv = R.at(0.01, 3.2, '+x', 1.6);
  R.box(-0.6, 0, -0.06, 0.6, 0.7, 0, { all: R.mat('tvfr', () => T.laminate([18, 18, 20]), 0.3), '-z': new THREE.MeshStandardMaterial({ map: T.screen('tv'), roughness: 0.3 }) }, tv);
  for (let i = 0; i < 3; i++) poster(R, W - 0.01, 1.3, 1.5 + i * 1.6, '-x', 0.5, 0.7, [250, 250, 250]);
  door(R, 0.9, D - 0.02, '-z', [235, 232, 226]);
  plant(R, W - 0.4, D - 0.4, 1.2);
  panelGrid(R, [1.5, 3.5, 5.5], [1.5, 4.0], 0.8);
  R.exposure = 1.05;
});

room('gym', 'office', 8, 2.9, 9, (R) => {
  R.shell(R.mat('gfloor', () => T.rubber(), 0.85), R.mat('gwall', () => T.paint([210, 210, 212], 6), 0.85), R.mat('gceil', () => T.concrete([70, 70, 72]), 0.95), { back: { all: new THREE.MeshStandardMaterial({ map: T.mirror(), roughness: 0.35 }) } });
  const { W, D } = R;
  // treadmills facing the window, racks of dumbbells and a bench at the back
  const body = R.mat('tmb', () => T.laminate([40, 40, 44]), 0.4);
  const belt = R.mat('belt', () => T.rubber(), 0.9);
  for (let i = 0; i < 5; i++) {
    const g = R.at(1.0 + i * 1.5, 1.6, '-z');
    R.box(-0.4, 0, -0.9, 0.4, 0.2, 0.9, body, g);
    R.box(-0.3, 0.2, -0.85, 0.3, 0.21, 0.85, belt, g);
    for (const s of [-0.38, 0.38]) R.box(s - 0.03, 0.2, -0.95, s + 0.03, 1.3, -0.85, body, g);
    R.box(-0.38, 1.1, -1.05, 0.38, 1.4, -0.9, body, g);
    R.box(-0.25, 1.25, -1.06, 0.25, 1.38, -1.05, new THREE.MeshStandardMaterial({ map: T.screen('tv'), roughness: 0.3 }), g);
  }
  const rack = R.at(W * 0.5, D - 0.6, '-z');
  R.box(-1.5, 0, -0.3, 1.5, 0.9, 0.3, R.mat('rack', () => T.metal([30, 30, 32]), 0.4, 0.6), rack);
  for (let i = 0; i < 10; i++) R.cyl(-1.35 + i * 0.3, 0.9, 0, 0.08, 0.16, R.mat('dumb', () => T.metal([60, 60, 64]), 0.5, 0.5), rack);
  const bg = R.at(2.0, 4.5, '+x');
  R.box(-0.6, 0.35, -0.15, 0.6, 0.45, 0.15, R.mat('gbench', () => T.leather([30, 30, 32]), 0.5), bg);
  R.box(-0.5, 0, -0.1, 0.5, 0.35, 0.1, body, bg);
  plant(R, W - 0.4, 3.0, 1.3);
  for (const x of [1.5, 4.0, 6.5]) for (const z of [1.5, 4.5, 7.5]) tube(R, x, z, 1.2, 'z', 0.6);
});

// ---- shops

function shopShell(R, floorM, wallM, ceilM, opt) {
  R.shell(floorM, wallM, ceilM, { skirtM: R.mat('sskirt', () => T.laminate([60, 60, 62]), 0.5), ...opt });
}

room('shop_cvs', 'shop', 7, 3.0, 8, (R) => {
  shopShell(R, R.mat('cfl', () => T.tiles([214, 212, 206], 0.6, [170, 168, 162], 0.2), 0.3), R.mat('cwl', () => T.paint([240, 240, 238], 5), 0.8), R.mat('oceil', () => T.ceilingTex(), 0.9));
  const { W, D } = R;
  // drinks fridges along the back wall, gondolas of goods, the counter by the window
  const fr = R.at(W * 0.55, D - 0.45, '-z');
  R.box(-2.6, 0, -0.45, 2.6, 2.1, 0.45, { all: R.mat('frb', () => T.laminate([60, 62, 66]), 0.4), '-z': selfMat(T.fridge(6), 0.8) }, fr);
  const body = R.mat('gond', () => T.laminate([226, 226, 222]), 0.5);
  for (const x of [2.0, 3.9, 5.8]) {
    for (const face of ['-x', '+x']) {
      const g = R.at(x + (face === '-x' ? -0.25 : 0.25), 4.0, face);
      shelfUnit(R, g, 4.0, 1.5, 0.5, T.goods(5), body);
    }
  }
  // end caps of the gondolas facing the glass: more goods
  const capM = new THREE.MeshStandardMaterial({ map: T.goods(4), roughness: 0.6 });
  for (const x of [2.0, 3.9, 5.8]) R.box(x - 0.5, 0, 1.9, x + 0.5, 1.5, 2.0, { all: body, '-z': capM });
  const wall = R.at(0.25, 4.0, '+x');
  shelfUnit(R, wall, 4.6, 1.9, 0.5, T.goods(6, true), body);
  const ct = R.at(W - 1.0, 1.4, '-x');
  R.box(-0.9, 0, -0.35, 0.9, 1.0, 0.35, R.mat('cnt', () => T.laminate([200, 200, 196]), 0.4), ct);
  R.box(-0.2, 1.0, 0.0, 0.2, 1.3, 0.25, R.mat('till', () => T.laminate([30, 30, 32]), 0.4), ct);
  R.box(-0.9, 1.0, 0.2, 0.9, 2.1, 0.35, { all: body, '-z': new THREE.MeshStandardMaterial({ map: T.goods(4), roughness: 0.6 }) }, ct);
  for (const x of [1.5, 3.5, 5.5]) for (const z of [1.5, 3.5, 5.5]) ceilingPanel(R, x, z, 1.2, 0.3, 0.6, [0.97, 0.99, 1]);
  R.exposure = 1.1;
});

room('shop_cafe', 'shop', 7, 3.1, 8, (R) => {
  shopShell(R, R.mat('cafl', () => T.boards(pick([[150, 110, 75], [110, 80, 55]])), 0.5), R.mat('cawl', () => (rnd() < 0.5 ? T.brick([214, 208, 198]) : T.concrete([168, 164, 158])), 0.9), R.mat('caceil', () => T.concrete([60, 58, 56]), 0.95), {});
  const { W, D } = R;
  // counter with an espresso machine and a menu board at the back; wooden tables; pendants
  const cg = R.at(W * 0.55, D - 1.1, '-z');
  R.box(-2.2, 0, -0.35, 2.2, 1.05, 0.35, { all: R.mat('cntw', () => T.wood([120, 84, 56]), 0.45) }, cg);
  R.box(-2.25, 1.05, -0.4, 2.25, 1.1, 0.4, R.mat('cntt', () => T.marble([230, 226, 218], [160, 150, 140]), 0.3), cg);
  R.box(-0.9, 1.1, 0.0, -0.2, 1.55, 0.35, R.mat('espr', () => T.metal([200, 202, 206]), 0.25, 0.8), cg);
  R.box(0.4, 1.1, 0.05, 0.75, 1.5, 0.35, R.mat('grind', () => T.laminate([30, 30, 32]), 0.4), cg);
  const mb = R.at(W * 0.55, D - 0.03, '-z', 1.7);
  R.box(-1.6, 0, -0.04, 1.6, 0.9, 0, { all: R.mat('mbfr', () => T.wood([60, 40, 30]), 0.5), '-z': selfMat(T.menuBoard(), 0.8) }, mb);
  const bs = R.at(W * 0.55, D - 0.2, '-z', 1.25);
  shelfUnit(R, bs, 3.2, 0.35, 0.3, T.goods(1, true), R.mat('cash', () => T.wood([120, 84, 56]), 0.45));
  const top = R.mat('ctab', () => T.wood(pick([[170, 130, 90], [90, 62, 42]])), 0.4);
  const leg = R.mat('cleg', () => T.metal([30, 30, 32]), 0.4, 0.6);
  const seat = R.mat('cseat', () => T.wood([130, 95, 65]), 0.5);
  for (const [x, z] of [[1.2, 1.4], [3.0, 1.4], [5.0, 1.6], [1.4, 3.6], [3.4, 3.8]]) {
    const g = R.at(x, z, '-z');
    table(R, g, 0.7, 0.7, 0.74, top, leg);
    chair(R, R.at(x - 0.55, z, '+x'), seat, leg);
    chair(R, R.at(x + 0.55, z, '-x'), seat, leg);
    pendant(R, x, z, 0.9, 0.5, pick([[30, 30, 32], [200, 170, 110], [230, 230, 228]]));
  }
  plant(R, 0.4, D - 0.5, 1.5);
  plant(R, W - 0.4, 0.5, 1.2);
  for (const x of [2.5, 4.5, 6.0]) downlight(R, x, D - 1.0, 0.4);
  R.exposure = 0.95;
});

room('shop_bbq', 'shop', 8, 2.8, 8, (R) => {
  shopShell(R, R.mat('bfl', () => T.tiles([150, 120, 100], 0.3, [90, 70, 60], 0.3), 0.45), R.mat('bwl', () => T.boards([150, 105, 70], 0.25), 0.7), R.mat('oceil', () => T.ceilingTex([214, 206, 196]), 0.9));
  const { W, D } = R;
  // tables with a round grill each and a copper hood on a duct above (고깃집)
  const top = R.mat('btop', () => T.metal([170, 172, 176]), 0.35, 0.7);
  const leg = R.mat('bleg', () => T.metal([60, 60, 62]), 0.4, 0.6);
  const copper = R.mat('copper', () => T.metal([190, 120, 70]), 0.3, 0.9);
  const stool = R.mat('stool', () => T.wood([130, 90, 60]), 0.5);
  const grill = R.mat('grill', () => T.metal([40, 38, 36]), 0.6, 0.5);
  for (const [x, z] of [[1.6, 1.5], [4.0, 1.5], [6.4, 1.5], [1.6, 4.0], [4.0, 4.0], [6.4, 4.0], [2.8, 6.2], [5.2, 6.2]]) {
    const g = R.at(x, z, '-z');
    table(R, g, 1.2, 0.8, 0.72, top, leg, true);
    R.cyl(0, 0.72, 0, 0.2, 0.04, grill, g, 20);
    R.cyl(0, R.H - 1.15, 0, 0.3, 0.25, copper, g, 20, 0.08);
    R.cyl(0, R.H - 0.9, 0, 0.08, 0.9, copper, g, 12);
    for (const sx of [-0.35, 0.35]) for (const sz of [-0.65, 0.65]) R.cyl(sx, 0, sz, 0.15, 0.45, stool, g, 12);
  }
  const mb = R.at(W * 0.5, D - 0.03, '-z', 1.7);
  R.box(-2.0, 0, -0.04, 2.0, 0.75, 0, { all: R.mat('mbfr', () => T.wood([60, 40, 30]), 0.5), '-z': new THREE.MeshStandardMaterial({ map: T.menuBoard(true), roughness: 0.6 }) }, mb);
  const fr = R.at(0.4, D - 1.2, '+x');
  R.box(-0.6, 0, -0.35, 0.6, 1.9, 0.35, { all: R.mat('frb', () => T.laminate([60, 62, 66]), 0.4), '-z': selfMat(T.fridge(2), 0.75) }, fr);
  for (const x of [1.6, 4.0, 6.4]) for (const z of [2.7]) ceilingPanel(R, x, z, 0.9, 0.3, 0.6, [1, 0.96, 0.9]);
  for (const x of [2.8, 5.2]) ceilingPanel(R, x, 5.2, 0.9, 0.3, 0.6, [1, 0.96, 0.9]);
  R.exposure = 0.95;
});

room('shop_clothes', 'shop', 7, 3.0, 8, (R) => {
  shopShell(R, R.mat('clfl', () => T.tiles([226, 222, 214], 0.6, [200, 196, 188], 0.05), 0.25), R.mat('clwl', () => T.paint([242, 240, 236], 4), 0.8), R.mat('clceil', () => T.paint([236, 236, 234], 4), 0.9));
  const { W, D } = R;
  // garments on wall rails, two free-standing rails, mannequins near the glass, a cash desk
  const steel = R.mat('steel', () => T.metal([200, 202, 206]), 0.3, 0.8);
  const rail = (g, len) => {
    R.box(-len / 2, 1.55, -0.01, len / 2, 1.57, 0.01, steel, g);
    const cl = new THREE.MeshStandardMaterial({ map: T.clothesRail(), roughness: 0.95, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const n = Math.floor(len / 0.11);
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.75 + rnd() * 0.35), cl);
      p.rotation.y = Math.PI / 2;
      p.position.set(-len / 2 + 0.05 + i * 0.11, 1.55 - p.geometry.parameters.height / 2, 0);
      p.castShadow = true;
      g.add(p);
    }
  };
  rail(R.at(0.3, D * 0.5, '+x'), 5);
  rail(R.at(W - 0.3, D * 0.5, '-x'), 5);
  for (const x of [2.4, 4.6]) {
    const g = R.at(x, 3.8, '+x');
    rail(g, 1.6);
    for (const s of [-0.8, 0.8]) R.box(s - 0.015, 0, -0.015, s + 0.015, 1.57, 0.015, steel, g);
  }
  const mq = R.mat('manq', () => T.laminate([232, 226, 216]), 0.4);
  for (const x of [1.8, 5.2]) {
    const g = R.at(x, 1.1, '-z');
    R.box(-0.2, 0, -0.12, 0.2, 0.06, 0.12, mq, g);
    R.box(-0.02, 0.06, -0.02, 0.02, 0.85, 0.02, steel, g);
    R.box(-0.18, 0.85, -0.11, 0.18, 1.45, 0.11, R.mat('mqcl', () => T.fabric(pick([[40, 40, 44], [190, 170, 140], [120, 40, 50]])), 0.9), g);
    R.ball(0, 1.58, 0, 0.1, mq, g, 1.25);
  }
  const ct = R.at(W * 0.5, D - 0.9, '-z');
  R.box(-0.9, 0, -0.3, 0.9, 1.0, 0.3, R.mat('ccnt', () => T.wood([200, 180, 150]), 0.4), ct);
  const sh = R.at(W * 0.5, D - 0.2, '-z');
  shelfUnit(R, sh, 3.0, 2.0, 0.35, T.goods(4, true), R.mat('shwh', () => T.laminate([240, 240, 236]), 0.4));
  // track lights
  for (const z of [1.5, 3.5, 5.5]) {
    R.box(0.5, R.H - 0.04, z - 0.02, W - 0.5, R.H, z + 0.02, R.mat('track', () => T.laminate([30, 30, 32]), 0.4), R.root, { cast: false });
    for (let x = 1.0; x < W - 0.6; x += 1.2) R.emitBall(x, R.H - 0.12, z, 0.05, 0.35, [1, 0.96, 0.9]);
  }
  R.exposure = 1.1;
});

room('shop_salon', 'shop', 6, 2.9, 8, (R) => {
  shopShell(R, R.mat('safl', () => T.tiles([60, 60, 62], 0.6, [40, 40, 42], 0.1), 0.25), R.mat('sawl', () => T.paint([236, 232, 226], 4), 0.8), R.mat('clceil', () => T.paint([236, 236, 234], 4), 0.9));
  const { W, D } = R;
  // mirror stations on the left wall with black chairs; reception and a sofa near the door
  const mirM = new THREE.MeshStandardMaterial({ map: T.mirror(), roughness: 0.3 });
  const chairM = R.mat('sachair', () => T.leather([28, 28, 30]), 0.4);
  const steel = R.mat('steel', () => T.metal([200, 202, 206]), 0.3, 0.8);
  for (let i = 0; i < 4; i++) {
    const z = 1.6 + i * 1.4;
    const mg = R.at(0.02, z, '+x', 0.8);
    R.box(-0.4, 0, -0.04, 0.4, 1.2, 0, { all: R.mat('mirfr', () => T.laminate([30, 30, 30]), 0.4), '-z': mirM }, mg);
    R.emitBox(-0.42, 1.22, -0.05, 0.42, 1.25, -0.02, 0.15, [1, 0.97, 0.92], mg);
    R.box(-0.45, 0, -0.3, 0.45, 0.78, -0.04, R.mat('scab', () => T.laminate([236, 232, 226]), 0.4), R.at(0.02, z, '+x'));
    const cg = R.at(1.0, z, '-x');
    R.cyl(0, 0, 0, 0.25, 0.05, steel, cg, 20);
    R.cyl(0, 0.05, 0, 0.05, 0.35, steel, cg, 10);
    R.box(-0.27, 0.4, -0.27, 0.27, 0.55, 0.27, chairM, cg);
    R.box(-0.27, 0.55, 0.2, 0.27, 1.15, 0.3, chairM, cg);
    for (const s of [-0.3, 0.3]) R.box(s - 0.04, 0.55, -0.25, s + 0.04, 0.72, 0.2, chairM, cg);
  }
  const rc = R.at(W - 1.0, D - 1.2, '-z');
  R.box(-0.7, 0, -0.3, 0.7, 1.05, 0.3, R.mat('rcw', () => T.wood([200, 170, 130]), 0.4), rc);
  sofa(R, R.at(W - 0.55, 2.2, '-x'), 1.8, [120, 110, 100], true);
  const sh = R.at(W - 0.2, 4.4, '-x');
  shelfUnit(R, sh, 1.2, 1.8, 0.3, T.goods(5, true), R.mat('shwh', () => T.laminate([240, 240, 236]), 0.4));
  plant(R, W - 0.4, 0.5, 1.3);
  for (const z of [1.5, 3.5, 5.5]) for (const x of [1.5, 4.0]) downlight(R, x, z, 0.45);
  R.exposure = 1.05;
});

room('shop_pcbang', 'shop', 8, 2.6, 9, (R) => {
  shopShell(R, R.mat('pfl', () => T.tiles([90, 90, 92], 0.6, [60, 60, 62], 0.1), 0.4), R.mat('pwl', () => T.concrete([70, 70, 74]), 0.9), R.mat('pceil', () => T.concrete([30, 30, 32]), 0.95));
  const { W, D } = R;
  // long rows of desks with lit monitors, black gaming chairs, a counter; a cool LED strip
  const top = R.mat('pdesk', () => T.laminate([30, 30, 32]), 0.35);
  const chairM = R.mat('pchair', () => T.leather([22, 22, 24]), 0.45);
  for (const z of [2.0, 4.6, 7.2]) {
    for (let x = 0.7; x < W - 0.5; x += 0.85) {
      const g = R.at(x, z, '-z');
      R.box(-0.42, 0.72, -0.35, 0.42, 0.75, 0.35, top, g);
      R.box(-0.42, 0, 0.3, 0.42, 0.72, 0.35, top, g);
      R.box(-0.42, 0.75, 0.33, 0.42, 1.15, 0.35, top, g);
      monitor(R, g, 0, 0.75, 0.15, 0.6, 'game', true);
      const cg = R.at(x, z - 0.8, '+z');
      R.box(-0.27, 0.42, -0.25, 0.27, 0.55, 0.25, chairM, cg);
      R.box(-0.25, 0.55, 0.18, 0.25, 1.3, 0.3, chairM, cg);
      R.cyl(0, 0.05, 0, 0.04, 0.38, chairM, cg, 8);
    }
  }
  // the monitors face the back: from the window one sees the chairs' backs and screen glow
  R.emitBox(0.3, R.H - 0.03, D - 0.05, W - 0.3, R.H - 0.0, D - 0.02, 0.0, [0.75, 0.85, 1.0]);
  for (const z of [1.2, 3.8, 6.4]) for (const x of [1.5, 4.0, 6.5]) downlight(R, x, z, 0.25);
  R.ambient = 0.03;
  R.exposure = 0.6;
});

room('shop_restaurant', 'shop', 7, 2.8, 8, (R) => {
  shopShell(R, R.mat('rfl', () => T.tiles([180, 170, 156], 0.3, [120, 110, 100], 0.2), 0.4), R.mat('rwl', () => T.wallpaper([232, 220, 196], 2), 0.85), R.mat('oceil', () => T.ceilingTex(), 0.9));
  const { W, D } = R;
  const top = R.mat('rtop2', () => T.wood(pick([[160, 120, 80], [200, 170, 130]])), 0.35);
  const leg = R.mat('cleg', () => T.metal([30, 30, 32]), 0.4, 0.6);
  const seat = R.mat('rseat', () => T.leather([120, 40, 36]), 0.5);
  for (const [x, z] of [[1.3, 1.5], [3.5, 1.5], [5.7, 1.5], [1.3, 3.8], [3.5, 3.8], [5.7, 3.8]]) {
    const g = R.at(x, z, '-z');
    table(R, g, 1.2, 0.75, 0.72, top, leg);
    for (const sx of [-0.3, 0.3]) {
      chair(R, R.at(x + sx, z - 0.6, '+z'), seat, leg);
      chair(R, R.at(x + sx, z + 0.6, '-z'), seat, leg);
    }
    R.box(-0.15, 0.72, -0.08, 0.15, 0.8, 0.08, R.mat('cutl', () => T.metal([200, 200, 204]), 0.3, 0.8), g);
  }
  const kt = R.at(W * 0.5, D - 0.4, '-z');
  R.box(-2.5, 0, -0.4, 2.5, 1.1, 0.4, R.mat('ktc', () => T.metal([190, 192, 196]), 0.35, 0.7), kt);
  R.box(-2.5, 1.1, 0.3, 2.5, 1.7, 0.4, R.mat('ktile', () => T.tiles([236, 236, 232], 0.2, [190, 190, 186], 0.02), 0.25), kt);
  const mb = R.at(W * 0.5, D - 0.03, '-z', 1.75);
  R.box(-2.4, 0, -0.04, 2.4, 0.7, 0, { all: R.mat('mbfr', () => T.wood([60, 40, 30]), 0.5), '-z': new THREE.MeshStandardMaterial({ map: T.menuBoard(true), roughness: 0.6 }) }, mb);
  const tv = R.at(W - 0.01, 2.4, '-x', 1.8);
  R.box(-0.5, 0, -0.06, 0.5, 0.6, 0, { all: R.mat('tvfr', () => T.laminate([18, 18, 20]), 0.3), '-z': new THREE.MeshStandardMaterial({ map: T.screen('tv'), roughness: 0.3 }) }, tv);
  R.box(0, 0, 5.4, 0.4, 1.3, 5.8, R.mat('water', () => T.laminate([235, 235, 232]), 0.4));
  for (const x of [1.3, 3.5, 5.7]) for (const z of [1.5, 3.8]) ceilingPanel(R, x, z, 0.6, 0.6, 0.55, [1, 0.97, 0.92]);
  ceilingPanel(R, W * 0.5, D - 1.5, 1.2, 0.3, 0.4);
});

room('shop_pharmacy', 'shop', 6, 2.9, 7, (R) => {
  shopShell(R, R.mat('phfl', () => T.tiles([236, 234, 230], 0.6, [200, 198, 194], 0.05), 0.25), R.mat('phwl', () => T.paint([244, 244, 242], 4), 0.8), R.mat('oceil', () => T.ceilingTex(), 0.9));
  const { W, D } = R;
  const body = R.mat('phb', () => T.laminate([244, 244, 242]), 0.4);
  const back = R.at(W * 0.5, D - 0.25, '-z');
  shelfUnit(R, back, W - 0.4, 2.3, 0.45, T.goods(7, true), body);
  const ct = R.at(W * 0.5, D - 1.4, '-z');
  R.box(-2.0, 0, -0.35, 2.0, 1.0, 0.35, { all: body, '-z': new THREE.MeshStandardMaterial({ map: T.goods(3), roughness: 0.6 }) }, ct);
  R.box(-2.05, 1.0, -0.4, 2.05, 1.04, 0.4, R.mat('phtop', () => T.laminate([60, 120, 110]), 0.3), ct);
  for (const [x, f] of [[0.25, '+x'], [W - 0.25, '-x']]) shelfUnit(R, R.at(x, 2.6, f), 3.2, 1.8, 0.45, T.goods(6), body);
  const gd = R.at(W * 0.5, 2.4, '-z');
  shelfUnit(R, gd, 1.8, 1.3, 0.5, T.goods(4), body);
  for (const x of [1.5, 4.5]) for (const z of [1.5, 3.5, 5.5]) ceilingPanel(R, x, z, 0.6, 0.6, 0.7, [0.97, 0.99, 1]);
  R.exposure = 1.15;
});

room('lobby', 'lobby', 9, 4.5, 9, (R) => {
  const stone = R.mat('lwall', () => T.marble(pick([[220, 214, 204], [80, 78, 76]]), [140, 130, 120]), 0.25);
  R.shell(R.mat('lfl', () => T.marble([200, 196, 190], [120, 116, 110]), 0.15), stone, R.mat('lceil', () => T.paint([240, 240, 238], 4), 0.9), { skirt: false });
  const { W, D } = R;
  // a security desk, lift doors in the back wall, a directory board, a couple of planters
  const steel = R.mat('lsteel', () => T.metal([170, 172, 176]), 0.2, 0.9);
  for (const x of [W * 0.3, W * 0.5, W * 0.7]) {
    const g = R.at(x, D - 0.03, '-z');
    R.box(-0.6, 0, -0.04, 0.6, 2.4, 0, steel, g);
    R.box(-0.005, 0, -0.045, 0.005, 2.4, -0.04, R.mat('dark', () => T.laminate([40, 36, 34]), 0.6), g);
    R.box(-0.7, 2.4, -0.06, 0.7, 2.7, 0, R.mat('lframe', () => T.metal([60, 60, 62]), 0.3, 0.6), g);
  }
  const dg = R.at(W * 0.3, 3.0, '-z');
  R.box(-1.4, 0, -0.4, 1.4, 1.1, 0.4, R.mat('ldesk', () => T.wood([90, 60, 40]), 0.35), dg);
  R.box(-1.45, 1.1, -0.45, 1.45, 1.14, 0.45, R.mat('ltop', () => T.marble([40, 38, 36], [120, 110, 100]), 0.2), dg);
  monitor(R, dg, 0.6, 1.14, 0.15, 0.45, 'desk', false);
  const db = R.at(W - 0.02, D * 0.45, '-x', 1.0);
  R.box(-0.6, 0, -0.04, 0.6, 1.4, 0, { all: R.mat('lframe', () => T.metal([60, 60, 62]), 0.3, 0.6), '-z': new THREE.MeshStandardMaterial({ map: T.books(8, true), roughness: 0.4 }) }, db);
  for (const x of [0.6, W - 0.6]) plant(R, x, 0.8, 1.7);
  for (const x of [1.5, 3.5, 5.5, 7.5]) for (const z of [1.5, 4.5, 7.0]) downlight(R, x, z, 0.5);
  R.exposure = 1.0;
});
