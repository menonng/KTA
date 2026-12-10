// Debris of an explosion: the pieces a blast would really tear off what blew up. A car throws its
// doors, bonnet and boot lid, a wheel or two, the bumpers, a spray of glass and small torn
// metal; a charge on the street throws lumps of asphalt and grit. Each piece flies on its own
// arc (size, speed and spin differ, all outwards from the blast), bounces and tumbles where it
// lands, slides and rolls to a stop, lies there scorched for a while and then goes.
//
// Drawn as one instanced mesh per kind of piece, all sharing one material and one procedural
// texture atlas (painted panel with soot, tyre, rim, glass, scorched steel, asphalt), tinted per
// instance (the car's own paint, blackened by the fire), so a blast adds a fixed handful of draw
// calls whatever the number of pieces. At most CAP pieces at once; the oldest resting ones make
// room. Built on the first blast (nothing for the first screen).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Q } from '../settings';

/** Piece kinds. */
const enum K { door, hood, wheel, bumper, glass, metal, chunk }
const KINDS = 7;
/** Per kind: how many can exist at once. */
const SLOTS = [10, 8, 10, 8, 56, 48, 48];
const CAP = 150;

/** Atlas regions (u0, v0, u1, v1) on the 512 x 512 canvas (v from the bottom, as in GL). */
const R = {
  paint: [0, 0.5, 0.5, 1],
  tread: [0.5, 0.75, 1, 1],
  rim: [0.5, 0.5, 0.75, 0.75],
  glass: [0.75, 0.5, 1, 0.75],
  steel: [0, 0, 0.5, 0.5],
  asphalt: [0.5, 0, 1, 0.5],
} as const;

/** Bounce (restitution), air drag (1/s), how long it lies before going (s), half extents (m). */
const PHYS: { bounce: number; drag: number; lie: number; half: [number, number, number] }[] = [
  { bounce: 0.22, drag: 0.35, lie: 55, half: [0.035, 0.46, 0.52] }, // door (thin across the car)
  { bounce: 0.2, drag: 0.45, lie: 55, half: [0.62, 0.025, 0.5] }, // bonnet / boot lid
  { bounce: 0.42, drag: 0.04, lie: 50, half: [0.105, 0.32, 0.32] }, // wheel (axle along x)
  { bounce: 0.3, drag: 0.12, lie: 45, half: [0.8, 0.13, 0.09] }, // bumper
  { bounce: 0.18, drag: 0.5, lie: 28, half: [0.07, 0.006, 0.06] }, // glass
  { bounce: 0.28, drag: 0.15, lie: 32, half: [0.07, 0.04, 0.06] }, // small metal
  { bounce: 0.25, drag: 0.08, lie: 35, half: [0.09, 0.07, 0.09] }, // asphalt lump
];

interface Piece {
  k: K;
  p: THREE.Vector3;
  v: THREE.Vector3;
  q: THREE.Quaternion;
  w: THREE.Vector3;
  s: THREE.Vector3;
  col: THREE.Color;
  t: number;
  /** Seconds at rest (0 while moving). */
  still: number;
  rest: boolean;
  /** Burning: trails smoke for this many seconds. */
  burn: number;
  smokeT: number;
  hit: boolean;
  /** Height of the ground where it blew up (a station floor is not the street's). */
  base: number;
}

/** What the debris needs from the world each frame. */
export interface DebrisWorld {
  ground: (x: number, z: number) => number;
  /** Share of the segment a -> b that is clear of walls (0..1). */
  clear: (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => number;
  smoke?: (x: number, y: number, z: number, k: number) => void;
  /** The player on foot (null in a car or underground). */
  player?: { x: number; y: number; z: number } | null;
  hitPlayer?: (from: number, speed: number) => void;
}

/** What blew up: a car (its type size, heading, paint) or nothing in particular (a charge). */
export interface DebrisSource {
  half: [number, number];
  yaw: number;
  paint: number;
  big?: boolean;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function canvasAtlas(): { map: THREE.CanvasTexture; rough: THREE.CanvasTexture } {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const rc = document.createElement('canvas');
  rc.width = rc.height = S;
  const r = rc.getContext('2d')!;
  // canvas y runs down; region v runs up: top-left of a region is (u0, 1 - v1).
  const box = (reg: readonly number[]) => [reg[0] * S, (1 - reg[3]) * S, (reg[2] - reg[0]) * S, (reg[3] - reg[1]) * S] as const;
  const speck = (x: number, y: number, w: number, h: number, n: number, col: () => string, sz: number) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = col();
      g.fillRect(x + Math.random() * w, y + Math.random() * h, rnd(0.6, sz), rnd(0.6, sz));
    }
  };
  // Painted panel (light, tinted per instance by the car's paint): a seam, scratches, blistered
  // paint and soot creeping in from the edges.
  {
    const [x, y, w, h] = box(R.paint);
    g.fillStyle = '#e4e2de';
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(255,255,255,${rnd(0.15, 0.4)})`;
      g.lineWidth = rnd(0.5, 1.4);
      g.beginPath();
      const sx = x + Math.random() * w, sy = y + Math.random() * h;
      g.moveTo(sx, sy);
      g.lineTo(sx + rnd(-40, 40), sy + rnd(-12, 12));
      g.stroke();
    }
    g.strokeStyle = 'rgba(40,38,36,0.7)';
    g.lineWidth = 2;
    g.strokeRect(x + w * 0.08, y + h * 0.1, w * 0.84, h * 0.8);
    // blisters
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${rnd(60, 110) | 0},${rnd(45, 80) | 0},${rnd(30, 60) | 0},${rnd(0.25, 0.6)})`;
      g.beginPath();
      g.arc(x + Math.random() * w, y + Math.random() * h, rnd(1, 5), 0, Math.PI * 2);
      g.fill();
    }
    // soot from the edges inwards
    const sg = g.createRadialGradient(x + w / 2, y + h / 2, w * 0.18, x + w / 2, y + h / 2, w * 0.72);
    sg.addColorStop(0, 'rgba(12,11,10,0)');
    sg.addColorStop(1, 'rgba(12,11,10,0.85)');
    g.fillStyle = sg;
    g.fillRect(x, y, w, h);
    speck(x, y, w, h, 900, () => `rgba(10,9,8,${rnd(0.2, 0.6)})`, 3);
    r.fillStyle = 'rgb(0,115,0)';
    r.fillRect(x, y, w, h);
    for (let i = 0; i < 300; i++) {
      r.fillStyle = `rgb(0,${rnd(150, 240) | 0},0)`;
      r.fillRect(x + Math.random() * w, y + Math.random() * h, rnd(2, 8), rnd(2, 8));
    }
  }
  // Tyre tread: blocks and grooves, a little grey dust.
  {
    const [x, y, w, h] = box(R.tread);
    g.fillStyle = '#1b1a19';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#0c0c0b';
    for (let i = 0; i < 22; i++) {
      const bx = x + (i / 22) * w;
      g.fillRect(bx, y + h * 0.08, w / 44, h * 0.38);
      g.fillRect(bx + w / 44, y + h * 0.54, w / 44, h * 0.38);
    }
    g.fillRect(x, y + h * 0.47, w, h * 0.06);
    speck(x, y, w, h, 400, () => `rgba(120,116,110,${rnd(0.1, 0.3)})`, 2);
    r.fillStyle = 'rgb(0,235,0)';
    r.fillRect(x, y, w, h);
  }
  // Wheel face: sidewall ring, a scorched alloy rim with spokes, the hub.
  {
    const [x, y, w, h] = box(R.rim);
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = '#161514';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#7c7a76';
    g.beginPath();
    g.arc(cx, cy, w * 0.33, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a2826';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      const a = (i / 5) * Math.PI * 2;
      g.moveTo(cx, cy);
      g.arc(cx, cy, w * 0.3, a + 0.25, a + 0.95);
      g.fill();
    }
    g.fillStyle = '#4a4744';
    g.beginPath();
    g.arc(cx, cy, w * 0.07, 0, Math.PI * 2);
    g.fill();
    speck(x, y, w, h, 260, () => `rgba(8,7,6,${rnd(0.3, 0.7)})`, 3);
    r.fillStyle = 'rgb(0,225,0)';
    r.fillRect(x, y, w, h);
    r.fillStyle = 'rgb(0,90,0)';
    r.beginPath();
    r.arc(cx, cy, w * 0.33, 0, Math.PI * 2);
    r.fill();
  }
  // Safety glass: pale green-grey with the crazed lines of a broken pane.
  {
    const [x, y, w, h] = box(R.glass);
    g.fillStyle = '#b9c8c6';
    g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(245,250,250,0.85)';
    for (let i = 0; i < 40; i++) {
      g.lineWidth = rnd(0.4, 1.2);
      g.beginPath();
      const sx = x + Math.random() * w, sy = y + Math.random() * h;
      g.moveTo(sx, sy);
      g.lineTo(sx + rnd(-30, 30), sy + rnd(-30, 30));
      g.stroke();
    }
    speck(x, y, w, h, 120, () => `rgba(30,32,30,${rnd(0.2, 0.5)})`, 2);
    r.fillStyle = 'rgb(0,18,0)';
    r.fillRect(x, y, w, h);
  }
  // Scorched steel: grey sheet with heat tints (straw, blue) and soot.
  {
    const [x, y, w, h] = box(R.steel);
    g.fillStyle = '#6d6b67';
    g.fillRect(x, y, w, h);
    const tints = ['rgba(150,110,60,0.35)', 'rgba(70,80,120,0.35)', 'rgba(110,70,50,0.3)', 'rgba(20,18,16,0.55)'];
    for (let i = 0; i < 60; i++) {
      g.fillStyle = tints[i % 4];
      g.beginPath();
      g.ellipse(x + Math.random() * w, y + Math.random() * h, rnd(6, 30), rnd(4, 18), Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    speck(x, y, w, h, 1400, () => `rgba(${rnd(10, 160) | 0},${rnd(10, 150) | 0},${rnd(10, 140) | 0},0.4)`, 2);
    r.fillStyle = 'rgb(0,140,0)';
    r.fillRect(x, y, w, h);
    for (let i = 0; i < 200; i++) {
      r.fillStyle = `rgb(0,${rnd(90, 220) | 0},0)`;
      r.fillRect(x + Math.random() * w, y + Math.random() * h, rnd(3, 10), rnd(3, 10));
    }
  }
  // Asphalt lump: dark binder with grey and tan aggregate, a lighter broken face.
  {
    const [x, y, w, h] = box(R.asphalt);
    g.fillStyle = '#2c2b29';
    g.fillRect(x, y, w, h);
    speck(x, y, w, h, 2600, () => {
      const v = rnd(70, 150) | 0;
      return `rgb(${v},${(v * rnd(0.92, 1.0)) | 0},${(v * rnd(0.82, 0.95)) | 0})`;
    }, 4);
    speck(x, y, w, h, 1500, () => `rgba(8,8,8,0.6)`, 2);
    r.fillStyle = 'rgb(0,245,0)';
    r.fillRect(x, y, w, h);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const rough = new THREE.CanvasTexture(rc);
  return { map, rough };
}

/** Squeeze a geometry's uv (0..1) into an atlas region. */
function toRegion(geo: THREE.BufferGeometry, reg: readonly number[]) {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, reg[0] + uv.getX(i) * (reg[2] - reg[0]), reg[1] + uv.getY(i) * (reg[3] - reg[1]));
  return geo;
}

function geometries(): THREE.BufferGeometry[] {
  const box = (h: [number, number, number], reg: readonly number[]) => toRegion(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), reg);
  // Wheel: tyre torso with tread, two faces with the rim (axle along x).
  const ph = PHYS[K.wheel].half;
  const torso = toRegion(new THREE.CylinderGeometry(ph[1], ph[1], ph[0] * 2, 18, 1, true), R.tread).rotateZ(Math.PI / 2);
  const capA = toRegion(new THREE.CircleGeometry(ph[1], 18), R.rim).rotateY(Math.PI / 2).translate(ph[0], 0, 0);
  const capB = toRegion(new THREE.CircleGeometry(ph[1], 18), R.rim).rotateY(-Math.PI / 2).translate(-ph[0], 0, 0);
  const wheel = mergeGeometries([torso.toNonIndexed(), capA.toNonIndexed(), capB.toNonIndexed()])!;
  // Glass: a thin irregular shard; metal: a crumpled scrap; asphalt: a broken lump.
  const glass = toRegion(new THREE.TetrahedronGeometry(1, 0), R.glass).scale(0.07, 0.008, 0.06);
  const metal = toRegion(new THREE.DodecahedronGeometry(1, 0), R.steel).scale(0.075, 0.035, 0.06);
  const chunk = toRegion(new THREE.IcosahedronGeometry(1, 0), R.asphalt).scale(0.1, 0.07, 0.09);
  return [box(PHYS[K.door].half, R.paint), box(PHYS[K.hood].half, R.paint), wheel, box(PHYS[K.bumper].half, R.paint), glass, metal, chunk];
}

const SOOT = new THREE.Color(0x1a1816);
const WHITE = new THREE.Color(1, 1, 1);

export class Debris {
  private meshes: THREE.InstancedMesh[] = [];
  private pieces: Piece[][] = Array.from({ length: KINDS }, () => []);
  private m = new THREE.Matrix4();
  private dq = new THREE.Quaternion();
  private axis = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  private tmpQ = new THREE.Quaternion();
  private rot = new THREE.Matrix4();
  /** Pieces alive (all kinds). */
  count = 0;
  /** Pieces thrown since the start, and seconds since the last burst (for tests). */
  thrown = 0;
  age = 0;
  /** Pieces still moving (for tests). */
  get moving() {
    let n = 0;
    for (const l of this.pieces) for (const p of l) if (!p.rest) n++;
    return n;
  }

  constructor(scene: THREE.Scene) {
    const { map, rough } = canvasAtlas();
    const mat = new THREE.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, metalness: 0.3, name: 'KtaDebris' });
    const geos = geometries();
    for (let k = 0; k < KINDS; k++) {
      const im = new THREE.InstancedMesh(geos[k], mat, SLOTS[k]);
      im.count = 0;
      im.frustumCulled = false;
      im.castShadow = k <= K.bumper;
      im.receiveShadow = true;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, WHITE);
      im.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      scene.add(im);
      this.meshes.push(im);
    }
  }

  /** Throw the pieces of a blast at (x, y, z) of radius r; `src`: the car that blew up. */
  burst(x: number, y: number, z: number, r: number, src?: DebrisSource) {
    this.age = 0;
    const n = Math.max(0.5, Math.min(1.4, Q.particles));
    const k = Math.min(1.4, r / 8);
    const add = (kind: K, px: number, py: number, pz: number, dir: number, hs: [number, number], vy: [number, number], col: THREE.Color, scale: THREE.Vector3, burn = 0) => {
      const a = dir + rnd(-0.35, 0.35);
      const sp = rnd(hs[0], hs[1]) * k;
      const v = new THREE.Vector3(Math.sin(a) * sp, rnd(vy[0], vy[1]) * k, Math.cos(a) * sp);
      const spin = kind === K.glass || kind === K.metal ? 18 : kind === K.door || kind === K.hood ? 7 : 10;
      const w = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.3, 1) * spin);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6.28), rnd(0, 6.28), rnd(0, 6.28)));
      this.spawn({ k: kind, p: new THREE.Vector3(px, py, pz), v, q, w, s: scale, col, t: 0, still: 0, rest: false, burn, smokeT: 0, hit: false, base: y });
    };
    if (src) {
      const [hw, hl] = src.half;
      const fx = Math.sin(src.yaw), fz = Math.cos(src.yaw);
      const rx = -fz, rz = fx; // the car's right
      const paint = new THREE.Color(src.paint);
      const sz = hl / 2.3;
      const at = (side: number, along: number, up: number) => [x + rx * side + fx * along, y + up, z + rz * side + fz * along] as const;
      const charred = (amt: number) => paint.clone().lerp(SOOT, amt);
      const yawOut = (side: number, along: number) => Math.atan2(rx * side + fx * along, rz * side + fz * along);
      // Doors: one or two, off the sides.
      const doors = Math.random() < 0.55 ? 2 : 1;
      for (let i = 0; i < doors; i++) {
        const s = Math.random() < 0.5 ? 1 : -1, al = rnd(-0.4, 0.5) * hl;
        const [px, py, pz] = at(s * hw, al, 0.8);
        add(K.door, px, py, pz, yawOut(s, 0.2), [4, 9], [4, 9], charred(rnd(0.35, 0.75)), new THREE.Vector3(1, src.big ? 1.3 : 1, sz), 1.2);
      }
      // Bonnet high up, sometimes the boot lid too.
      {
        const [px, py, pz] = at(0, hl * 0.6, 1.1);
        add(K.hood, px, py, pz, yawOut(rnd(-0.3, 0.3), 1), [3, 7], [9, 14], charred(rnd(0.4, 0.8)), new THREE.Vector3(hw / 0.9, 1, sz), 1.5);
      }
      if (Math.random() < 0.5) {
        const [px, py, pz] = at(0, -hl * 0.7, 1.0);
        add(K.hood, px, py, pz, yawOut(rnd(-0.3, 0.3), -1), [3, 6], [7, 11], charred(rnd(0.4, 0.8)), new THREE.Vector3(hw / 0.9, 1, sz * 0.8), 1);
      }
      // A wheel or two, rolling off.
      const wheels = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < wheels; i++) {
        const s = Math.random() < 0.5 ? 1 : -1, al = (Math.random() < 0.5 ? 1 : -1) * hl * 0.62;
        const [px, py, pz] = at(s * hw * 0.85, al, 0.35);
        add(K.wheel, px, py, pz, yawOut(s, al > 0 ? 0.4 : -0.4), [5, 11], [3, 7], WHITE.clone().multiplyScalar(rnd(0.7, 1)), new THREE.Vector3(1, src.big ? 1.5 : 1, src.big ? 1.5 : 1));
      }
      // Bumpers, front and back.
      for (const end of [1, -1]) {
        if (Math.random() < 0.3) continue;
        const [px, py, pz] = at(0, end * hl, 0.45);
        add(K.bumper, px, py, pz, yawOut(rnd(-0.5, 0.5), end), [4, 8], [3, 7], charred(rnd(0.2, 0.6)), new THREE.Vector3(hw / 0.9, 1, 1));
      }
      // Glass and small torn metal all round.
      for (let i = 0, gn = Math.round(16 * n); i < gn; i++) {
        const s = rnd(-1, 1), al = rnd(-0.6, 0.6) * hl;
        const [px, py, pz] = at(s * hw, al, rnd(0.9, 1.3));
        add(K.glass, px, py, pz, yawOut(s, al / hl), [6, 16], [3, 10], WHITE.clone(), new THREE.Vector3(1, 1, 1).multiplyScalar(rnd(0.5, 1.6)));
      }
      for (let i = 0, mn = Math.round(14 * n); i < mn; i++) {
        const a = rnd(0, Math.PI * 2);
        const [px, py, pz] = at(Math.cos(a) * hw * 0.8, Math.sin(a) * hl * 0.8, rnd(0.4, 1.0));
        add(K.metal, px, py, pz, a + src.yaw, [6, 15], [4, 13], WHITE.clone().multiplyScalar(rnd(0.55, 1)), new THREE.Vector3(rnd(0.5, 1.8), rnd(0.5, 1.4), rnd(0.5, 1.8)));
      }
      for (let i = 0, cn = Math.round(4 * n); i < cn; i++) add(K.chunk, x + rnd(-1, 1), y + 0.15, z + rnd(-1, 1), rnd(0, 6.28), [3, 8], [3, 8], WHITE.clone(), new THREE.Vector3(1, 1, 1).multiplyScalar(rnd(0.4, 0.9)));
    } else {
      // A charge on the ground: lumps of asphalt and grit, scraps of the charge.
      for (let i = 0, cn = Math.round(18 * n); i < cn; i++) add(K.chunk, x + rnd(-0.4, 0.4), y + 0.15, z + rnd(-0.4, 0.4), rnd(0, 6.28), [4, 13], [5, 14], WHITE.clone().multiplyScalar(rnd(0.7, 1.05)), new THREE.Vector3(1, 1, 1).multiplyScalar(rnd(0.35, 1.3)));
      for (let i = 0, mn = Math.round(8 * n); i < mn; i++) add(K.metal, x, y + 0.2, z, rnd(0, 6.28), [7, 16], [6, 14], WHITE.clone().multiplyScalar(rnd(0.5, 0.9)), new THREE.Vector3(1, 1, 1).multiplyScalar(rnd(0.4, 1)));
    }
  }

  private spawn(p: Piece) {
    const list = this.pieces[p.k];
    if (list.length >= SLOTS[p.k] || this.count >= CAP) {
      // Make room: the piece that has lain longest of this kind (or skip a moving crowd).
      let best = -1;
      for (let i = 0; i < list.length; i++) if (list[i].rest && (best < 0 || list[i].still > list[best].still)) best = i;
      if (best < 0) return;
      list[best] = list[list.length - 1];
      list.pop();
      this.count--;
    }
    list.push(p);
    this.count++;
    this.thrown++;
  }

  update(dt: number, wd: DebrisWorld) {
    this.age += dt;
    if (!this.count) {
      for (const im of this.meshes) im.count = 0;
      return;
    }
    dt = Math.min(dt, 0.05);
    for (let k = 0; k < KINDS; k++) {
      const list = this.pieces[k];
      const ph = PHYS[k];
      const im = this.meshes[k];
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.t += dt;
        if (!p.rest) this.step(p, ph, dt, wd);
        else p.still += dt;
        // Lies scorched for a while, then sinks away (small bits shrink).
        if (p.rest && p.still > ph.lie) {
          const u = (p.still - ph.lie) / 3;
          if (u >= 1) {
            list[i] = list[list.length - 1];
            list.pop();
            this.count--;
            continue;
          }
          p.p.y -= dt * (k <= K.bumper ? 0.12 : 0.03);
          if (k > K.bumper) p.s.multiplyScalar(Math.max(0.2, 1 - dt / 3));
        }
      }
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        this.m.compose(p.p, p.q, p.s);
        im.setMatrixAt(i, this.m);
        im.setColorAt(i, p.col);
      }
      im.count = list.length;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }

  private step(p: Piece, ph: (typeof PHYS)[number], dt: number, wd: DebrisWorld) {
    const x0 = p.p.x, y0 = p.p.y, z0 = p.p.z;
    p.v.y -= 9.8 * dt;
    p.v.multiplyScalar(Math.max(0, 1 - ph.drag * dt));
    // Panels flutter: a tumbling sheet catches the air and wanders off its arc.
    if (p.k === K.door || p.k === K.hood) {
      p.v.x += Math.sin(p.t * 7 + p.w.x) * dt * 2.2;
      p.v.z += Math.cos(p.t * 6 + p.w.z) * dt * 2.2;
    }
    p.p.addScaledVector(p.v, dt);
    // Spin.
    const wl = p.w.length();
    if (wl > 1e-4) {
      this.dq.setFromAxisAngle(this.axis.copy(p.w).multiplyScalar(1 / wl), wl * dt);
      p.q.premultiply(this.dq);
    }
    // Walls: bounce off what the core calls solid (the same test as the camera's).
    const sp2 = p.v.x * p.v.x + p.v.z * p.v.z;
    if (sp2 > 0.04 && wd.clear(x0, y0 + 0.05, z0, p.p.x, p.p.y + 0.05, p.p.z) < 0.999) {
      p.p.set(x0, p.p.y, z0);
      p.v.x *= -0.3;
      p.v.z *= -0.3;
      p.w.multiplyScalar(0.6);
    }
    // Ground: the lowest point of the rotated box touches it.
    this.rot.makeRotationFromQuaternion(p.q);
    const e = this.rot.elements;
    const hy = Math.abs(e[1]) * ph.half[0] * p.s.x + Math.abs(e[5]) * ph.half[1] * p.s.y + Math.abs(e[9]) * ph.half[2] * p.s.z;
    let gy = wd.ground(p.p.x, p.p.z);
    if (Math.abs(gy - p.base) > 2.5) gy = p.base; // underground, or the street map's height is not this floor's
    if (p.p.y - hy < gy) {
      p.p.y = gy + hy;
      if (p.v.y < -1.6) {
        // Bounce: lose most of the fall, scuff the slide, tumble from the knock.
        const vy = -p.v.y;
        p.v.y = vy * ph.bounce;
        p.v.x *= 0.62;
        p.v.z *= 0.62;
        p.w.multiplyScalar(0.55).add(this.axis.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(vy * 0.9));
      } else {
        // On the ground: slide to a stop (wheels roll on), and settle on a flat face.
        p.v.y = 0;
        const fr = p.k === K.wheel ? 1.2 : 5;
        p.v.x *= Math.max(0, 1 - dt * fr);
        p.v.z *= Math.max(0, 1 - dt * fr);
        p.w.multiplyScalar(Math.max(0, 1 - dt * (p.k === K.wheel ? 1.5 : 6)));
        this.settle(p, dt);
        if (p.v.x * p.v.x + p.v.z * p.v.z < 0.01 && p.w.lengthSq() < 0.04) {
          p.still += dt;
          if (p.still > 0.4) {
            p.rest = true;
            p.still = 0;
            p.v.set(0, 0, 0);
            p.w.set(0, 0, 0);
          }
        } else p.still = 0;
      }
    }
    // Burning panels trail black smoke while they fly.
    if (p.burn > 0 && wd.smoke) {
      p.burn -= dt;
      p.smokeT -= dt;
      if (p.smokeT <= 0) {
        p.smokeT = 0.09;
        wd.smoke(p.p.x, p.p.y, p.p.z, p.burn > 0.6 ? 2 : 1);
      }
    }
    // A piece flying fast past the player hits them.
    const pl = wd.player;
    if (pl && !p.hit && wd.hitPlayer && p.k !== K.glass) {
      const dx = p.p.x - pl.x, dz = p.p.z - pl.z, dy = p.p.y - (pl.y + 0.9);
      const spd = p.v.length();
      if (spd > 6 && dx * dx + dz * dz < 0.5 && Math.abs(dy) < 1) {
        p.hit = true;
        wd.hitPlayer(Math.atan2(p.v.x, p.v.z), spd * (p.k <= K.bumper ? 1 : 0.35));
        p.v.multiplyScalar(-0.2);
      }
    }
  }

  /** Turn a slow piece towards lying on the face nearest the ground (keeps its heading). */
  private settle(p: Piece, dt: number) {
    if (p.k === K.chunk || p.k === K.metal) return;
    this.rot.makeRotationFromQuaternion(p.q);
    const e = this.rot.elements;
    // Local axes in world space: columns. Pick the one most vertical; for flat pieces their thin axis.
    const ph = PHYS[p.k].half;
    let best = 0, bestV = -1;
    for (let a = 0; a < 3; a++) {
      // prefer the thin axis (flat on the ground) unless the piece is clearly standing otherwise
      const v = Math.abs(e[a * 4 + 1]) * (ph[a] === Math.min(ph[0], ph[1], ph[2]) ? 1.6 : 1);
      if (v > bestV) [best, bestV] = [a, v];
    }
    const ax = this.axis.set(e[best * 4], e[best * 4 + 1], e[best * 4 + 2]);
    if (ax.y < 0) ax.negate();
    this.tmpQ.setFromUnitVectors(ax, this.up);
    const k = Math.min(1, dt * 6);
    this.dq.identity().slerp(this.tmpQ, k);
    p.q.premultiply(this.dq);
  }
}
