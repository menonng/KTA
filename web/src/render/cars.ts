// Procedural Korean street vehicles: sedan (mid-size), compact (경차), SUV,
// taxi, 1-ton truck (cab-over) and city bus.
//
// Passenger cars are lofted from superellipse cross-sections along the car
// (plan view rounded at both ends, hood/trunk profile, wheel arches cut into
// the sill line) with smooth normals, plus a glass greenhouse whose roof and
// pillars are separate painted strips. Lamps, grilles and plates follow the
// plan outline so they wrap around the corners. Everything is merged into
// four parts that share materials across types:
//   paint  (tinted per instance, clear-coated)   glass (dark, reflective)
//   trim   (tyres, rims, grilles, plates; vertex colours)
//   lights (lamps; vertex-coloured emission scaled at night)
// Cars face +Z, sit on y = 0 and are centred on x.

import { streetMirror } from './streetmirror';
import { packed } from '../net';
import * as THREE from 'three';
import { detail } from './detail';
import { snowTop } from './topsnow';
import { TILE, TILE_OF, bikePaintTex, useAtlas } from './bikeTex';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadVehicleModels, type VehicleModels } from './vehicleModels';

/** Order matches CAR_HALF in props.rs / traffic.ts (indices are stored in the map data). */
export const CAR_TYPES = ['sedan', 'compact', 'suv', 'taxi', 'truck', 'bus', 'large', 'smallsuv', 'van', 'boxy', 'scooter', 'motorbike', 'bicycle', 'ttareungi'] as const;
/** Two-wheelers (types 10..13): scooter with a delivery box, 125-cc street bike, bicycle, 또롱이. */
export const TWO_WHEEL = 10;
export type CarType = (typeof CAR_TYPES)[number];

export interface CarPart {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  tint: boolean;
  shadow: boolean;
  /** Wheels: rotate about their hubs by the per-instance aSpin attribute. */
  spin?: boolean;
  /** Bus parts that read the per-instance route (aRoute: index into BUS_ROUTES). */
  route?: boolean;
  /** Reads the per-instance aTag: number plate, livery, load (render/cartrim.ts). */
  tag?: boolean;
}

/** Wheel pieces of the vehicle being built (each carries its hub as aHub = (y, z)). */
let WHEELS: THREE.BufferGeometry[] = [];
/** Turns of a bicycle's cranks for one of the wheels; their hubs carry CRANK_HUB on the height to say so. */
export const CRANK = 0.4;
const CRANK_HUB = 10;
const hub = (g: THREE.BufferGeometry, y: number, z: number) => {
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) a.set([y, z], i * 2);
  g.setAttribute('aHub', new THREE.BufferAttribute(a, 2));
  WHEELS.push(g);
};

interface Spec {
  L: number;
  W: number;
  H: number;
  clear: number;
  belt: number;
  hoodY: number;
  noseY: number;
  trunkY: number;
  tailY: number;
  wr: number;
  wb: number;
  wbOff: number;
  wsBase: number; // windscreen base z
  roofF: number;
  roofR: number;
  rearBase: number; // rear glass base z
  hatch: boolean;
}

type PassengerType = 'sedan' | 'compact' | 'suv' | 'large' | 'smallsuv' | 'van' | 'boxy';
const SPECS: Record<PassengerType, Spec> = {
  // Large sedan (그랜저/K8 class, the most registered car class in Mapo with mid SUVs).
  large: { L: 5.0, W: 1.88, H: 1.47, clear: 0.15, belt: 0.95, hoodY: 0.82, noseY: 0.6, trunkY: 0.98, tailY: 0.78, wr: 0.345, wb: 2.9, wbOff: 0.05, wsBase: 1.02, roofF: 0.2, roofR: -0.95, rearBase: -1.7, hatch: false },
  // Small SUV (코나/티볼리/셀토스 class).
  smallsuv: { L: 4.25, W: 1.8, H: 1.6, clear: 0.19, belt: 1.0, hoodY: 0.93, noseY: 0.72, trunkY: 1.0, tailY: 0.94, wr: 0.34, wb: 2.6, wbOff: 0.0, wsBase: 0.98, roofF: 0.28, roofR: -1.62, rearBase: -1.95, hatch: true },
  // Minivan (카니발/스타리아 class): long, tall, upright tail.
  van: { L: 5.15, W: 1.99, H: 1.8, clear: 0.18, belt: 1.08, hoodY: 1.0, noseY: 0.74, trunkY: 1.08, tailY: 1.0, wr: 0.36, wb: 3.09, wbOff: 0.05, wsBase: 1.1, roofF: 0.55, roofR: -2.38, rearBase: -2.5, hatch: true },
  // Boxy kei car (레이 class): short, tall and square.
  boxy: { L: 3.6, W: 1.6, H: 1.7, clear: 0.15, belt: 0.98, hoodY: 0.92, noseY: 0.68, trunkY: 0.98, tailY: 0.92, wr: 0.28, wb: 2.52, wbOff: 0.0, wsBase: 0.72, roofF: 0.6, roofR: -1.62, rearBase: -1.74, hatch: true },
  sedan: { L: 4.85, W: 1.86, H: 1.46, clear: 0.16, belt: 0.94, hoodY: 0.82, noseY: 0.6, trunkY: 0.97, tailY: 0.78, wr: 0.335, wb: 2.85, wbOff: 0.05, wsBase: 1.0, roofF: 0.2, roofR: -0.88, rearBase: -1.62, hatch: false },
  compact: { L: 3.6, W: 1.6, H: 1.52, clear: 0.15, belt: 0.93, hoodY: 0.86, noseY: 0.6, trunkY: 0.93, tailY: 0.84, wr: 0.29, wb: 2.4, wbOff: 0.02, wsBase: 0.92, roofF: 0.22, roofR: -1.3, rearBase: -1.68, hatch: true },
  suv: { L: 4.7, W: 1.9, H: 1.72, clear: 0.21, belt: 1.07, hoodY: 1.0, noseY: 0.76, trunkY: 1.07, tailY: 0.98, wr: 0.37, wb: 2.78, wbOff: 0.0, wsBase: 1.05, roofF: 0.3, roofR: -1.92, rearBase: -2.2, hatch: true },
};

type V = [number, number, number];

/** Level of detail being built: far cars use fewer segments and skip small parts. */
let LOW = false;
const q = (hi: number, lo: number) => (LOW ? lo : hi);

// ---------------------------------------------------------------- helpers
/**
 * Loft rings of equal length into a smooth-shaded surface. Faces are turned
 * to face away from the car's long axis (reference: x = 0, y = refY, z
 * clamped to ±refZ), so ring direction does not matter.
 */
function loft(rings: V[][], closed: boolean, refY: number, refZ: number): THREE.BufferGeometry {
  const n = rings[0].length;
  const pos: number[] = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  const idx: number[] = [];
  const kmax = closed ? n : n - 1;
  const face = (a: number, b: number, c: number) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    const cx = (ax + pos[b * 3] + pos[c * 3]) / 3;
    const cy = (ay + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3;
    const cz = (az + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    const oz = cz - Math.max(-refZ, Math.min(refZ, cz));
    if (nx * cx + ny * (cy - refY) + nz * oz >= 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  };
  for (let s = 0; s + 1 < rings.length; s++) {
    for (let k = 0; k < kmax; k++) {
      const a = s * n + k;
      const b = s * n + ((k + 1) % n);
      const c = (s + 1) * n + k;
      const d = (s + 1) * n + ((k + 1) % n);
      face(a, c, b);
      face(b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, rx = 0, ry = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(cx, cy, cz);
  return g;
}

/** Two-wheelers are textured from an atlas (bikeTex.ts): geometry keeps its UVs and gets a tile. */
let TEXMODE = false;

function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  if (!TEXMODE && ng.getAttribute('uv')) ng.deleteAttribute('uv');
  return ng;
}

function colored(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const ng = plain(g);
  const n = ng.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  if (TEXMODE) {
    // The tile carries the colour; the vertex colour stays white.
    col.fill(1);
    const [ti, ru, rv] = TILE_OF[hex] ?? [TILE.plastic, 1, 1];
    const at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) at.set([ti, ru, rv], i * 3);
    ng.setAttribute('aTile', new THREE.BufferAttribute(at, 3));
    if (!ng.getAttribute('uv')) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  } else {
    const c = new THREE.Color(hex);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return ng;
}

/** Superellipse coordinate: sign(t)·|t|^(2/n). */
const se = (t: number, n: number) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);

const S = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function wheel(x: number, z: number, r: number, tw: number, side: number, trim: THREE.BufferGeometry[], spokes = 5) {
  // Tyre: lathe profile with rounded shoulders, axle along x.
  const prof = [
    [0.6, -0.5], [0.86, -0.5], [0.96, -0.42], [1.0, -0.22], [1.0, 0.22], [0.96, 0.42], [0.86, 0.5], [0.6, 0.5],
  ].map(([a, b]) => new THREE.Vector2(a * r, b * tw));
  const tyre = new THREE.LatheGeometry(prof, q(18, 8)).rotateZ(Math.PI / 2).translate(x, r, z);
  hub(colored(tyre, 0x151515), r, z);
  const face = x + side * (tw * 0.5 - 0.035);
  if (LOW) {
    hub(colored(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.02, 8).rotateZ(Math.PI / 2).translate(face, r, z), 0x9a9ea4), r, z);
    return;
  }
  // Dark well behind the spokes, rim lip, spokes and hub cap.
  hub(colored(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.02, 14).rotateZ(Math.PI / 2).translate(face - side * 0.03, r, z), 0x24262a), r, z);
  hub(colored(new THREE.CylinderGeometry(r * 0.64, r * 0.64, 0.05, 16, 1, true).rotateZ(Math.PI / 2).translate(face, r, z), 0xb4b8be), r, z);
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    const sp = new THREE.BoxGeometry(0.03, r * 0.56, 0.055);
    sp.translate(0, r * 0.3, 0);
    sp.rotateX(a);
    sp.translate(face, r, z);
    hub(colored(sp, 0xaeb2b8), r, z);
  }
  hub(colored(new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.04, 10).rotateZ(Math.PI / 2).translate(face + side * 0.01, r, z), 0x8c9096), r, z);
}

/** Dark half-cylinder inside a wheel arch (hides the hollow body). */
function wellLiner(zc: number, r: number, yAxle: number, width: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(r, r, width, q(14, 6), 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(0, yAxle, zc);
}

/** Quad strip through points (x, y0..y1, z) — a band on the body surface. */
function band(pts: [number, number][], y0: number, y1: number, refY: number, refZ: number): THREE.BufferGeometry {
  return loft(pts.map(([x, z]) => [[x, y0, z], [x, y1, z]] as V[]), false, refY, refZ);
}

// ---------------------------------------------------------------- passenger cars
function passenger(sp: Spec, taxi: boolean) {
  const { L, W, H, clear, belt, hoodY, noseY, trunkY, tailY, wr, wb, wbOff, wsBase, roofF, roofR, rearBase, hatch } = sp;
  const paint: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const hw0 = W / 2;
  const PLAN = 7;
  const halfW = (z: number) => hw0 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / (L / 2)), PLAN)));
  /** z on the plan outline at lateral offset x (end = +1 front, -1 rear). */
  const outline = (x: number, end: number, out = 0.012) => end * ((L / 2) * Math.pow(Math.max(0, 1 - (x / hw0) ** 2), 1 / PLAN) + out);
  const frontZ = L / 2 - wsBase;
  const rearZ = rearBase + L / 2;
  const top = (z: number) => {
    if (z > wsBase) {
      const t = (z - wsBase) / frontZ;
      return lerp(belt + 0.01, hoodY, S(t, 0, 0.35) * 0.6 + t * 0.4) - (hoodY - noseY) * Math.pow(Math.max(0, (t - 0.8) / 0.2), 2);
    }
    if (z < rearBase) {
      const t = (rearBase - z) / rearZ;
      return lerp(belt + 0.01, trunkY, Math.min(1, t * 2.5)) - (trunkY - tailY) * Math.pow(Math.max(0, (t - 0.78) / 0.22), 2);
    }
    return belt + 0.01;
  };
  const bottom = (z: number) => {
    const zn = Math.abs(z) / (L / 2);
    let yb = clear + 0.16 * Math.pow(Math.max(0, (zn - 0.78) / 0.22), 2);
    for (const zc of [wb / 2 + wbOff, -wb / 2 + wbOff]) {
      const d = Math.abs(z - zc);
      const ar = wr + 0.075;
      if (d < ar) yb = Math.max(yb, wr + Math.sqrt(ar * ar - d * d));
    }
    return yb;
  };
  // Body. The lower part (sill to shoulder) is near-vertical and takes the
  // wheel arches; the shoulder line sits just above the arch crowns so the
  // upper section keeps the same shape the whole length (no ripples).
  const N = q(56, 20);
  const K = q(22, 14);
  const ys0 = 2 * wr + 0.095;
  const ring = (z: number): V[] => {
    const hw = Math.max(0.03, halfW(z));
    const yt = top(z);
    const ys = Math.min(ys0, yt - 0.07);
    const yb = Math.min(bottom(z), ys - 0.03);
    const r: V[] = [];
    for (let k = 0; k < K; k++) {
      const a = (k / K) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      if (sn > 0) {
        r.push([hw * se(c, 5) * (1 - 0.07 * sn * sn), ys + (yt - ys) * se(sn, 4), z]);
      } else {
        r.push([hw * se(c, 12) * (1 - 0.03 * sn * sn), ys + (ys - yb) * se(sn, 12), z]);
      }
    }
    return r;
  };
  /** Body side surface x at (z, y) on the near-vertical lower part. */
  const sideX = (z: number) => Math.max(0.03, halfW(z)) * 0.99;
  const rings: V[][] = [];
  for (let i = 0; i <= N; i++) rings.push(ring(-(L / 2) * Math.cos((Math.PI * i) / N) * 0.999));
  const refY = (clear + belt) / 2;
  paint.push(loft(rings, true, refY, L / 2 - 0.7));
  // Floor pan and sills (dark), so the arches read from the side.
  trim.push(colored(box(0, clear + 0.05, wbOff, W * 0.86, 0.1, wb + 0.4), 0x1a1a1a));
  for (const sx of [-1, 1]) trim.push(colored(box(sx * (hw0 - 0.035), clear + 0.07, wbOff, 0.07, 0.1, wb - 2 * (wr + 0.1)), 0x1d1e20));

  // Greenhouse.
  const ghTop = (z: number) => {
    if (z > roofF) return H - (H - belt) * Math.pow((z - roofF) / (wsBase - roofF), 1.12);
    if (z < roofR) return H - (H - belt) * Math.pow((roofR - z) / (roofR - rearBase), hatch ? 1.05 : 1.18);
    const m = (roofF + roofR) / 2;
    const h = (roofF - roofR) / 2;
    return H - 0.025 * ((z - m) / h) ** 2;
  };
  const ghRing = (z: number): V[] => {
    const t = Math.max(belt + 0.002, ghTop(z));
    const hb = halfW(z) * 0.96;
    const lean = (t - belt) * 0.34;
    const ht = hb - lean;
    const r = Math.min(0.09, (t - belt) * 0.4);
    return [
      [hb, belt - 0.015, z],
      [hb - lean * 0.5, belt + (t - belt) * 0.5, z],
      [ht, t - r, z],
      [ht - r * 0.35, t - r * 0.25, z],
      [ht - r, t, z],
      [-(ht - r), t, z],
      [-(ht - r * 0.35), t - r * 0.25, z],
      [-ht, t - r, z],
      [-(hb - lean * 0.5), belt + (t - belt) * 0.5, z],
      [-hb, belt - 0.015, z],
    ];
  };
  const zs = (z0: number, z1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n);
  const ghRef = (belt + H) / 2 - 0.2;
  glass.push(loft(zs(rearBase, wsBase, q(22, 8)).map(ghRing), false, ghRef, 0.3));
  // Painted strips over the glass: offset outward a little.
  const lift = (r: V[], d: number): V[] => r.map(([x, y, z]) => {
    const dx = x;
    const dy = y - ghRef;
    const l = Math.hypot(dx, dy) || 1;
    return [x + (dx / l) * d, y + (dy / l) * d, z];
  });
  const sub = (z0: number, z1: number, n: number, i0: number, i1: number, d = 0.008) => zs(z0, z1, n).map((z) => lift(ghRing(z).slice(i0, i1 + 1), d));
  // Roof panel.
  paint.push(loft(sub(roofR - 0.04, roofF + 0.04, q(8, 3), 2, 7), false, ghRef, 0.3));
  // A pillars (windscreen edges) and rear pillars.
  const pillar = (z0: number, z1: number, i0: number, i1: number) => paint.push(loft(sub(z0, z1, q(8, 3), i0, i1), false, ghRef, 0.3));
  pillar(roofF, wsBase - 0.01, 2, 4);
  pillar(roofF, wsBase - 0.01, 5, 7);
  const cEnd = hatch ? rearBase + 0.32 : roofR + 0.12;
  pillar(rearBase + 0.01, cEnd, 0, 4);
  pillar(rearBase + 0.01, cEnd, 5, 9);
  // Blacked-out B pillar and the window rubber along the belt.
  const bz = lerp(wsBase, rearBase, hatch ? 0.42 : 0.47);
  for (const [i0, i1] of [[0, 3], [6, 9]]) {
    trim.push(colored(loft(sub(bz - 0.06, bz + 0.06, 1, i0, i1, 0.006), false, ghRef, 0.3), 0x111214));
  }
  for (const sx of LOW ? [] : [-1, 1]) {
    const pts = zs(rearBase + 0.05, wsBase - 0.05, 10).map((z) => [sx * (halfW(z) * 0.965 + 0.004), z] as [number, number]);
    trim.push(colored(band(pts, belt - 0.03, belt + 0.005, refY, 1), 0x151618));
  }

  // Mirrors on short stalks at the A-pillar base, door handles, door shut lines.
  const seamY0 = clear + 0.12;
  for (const sx of [-1, 1]) {
    const mz = wsBase - 0.2;
    const hb = halfW(mz) * 0.96;
    paint.push(plain(box(sx * (hb + 0.13), belt + 0.11, mz, 0.17, 0.11, 0.09, 0, sx * 0.22)));
    trim.push(colored(box(sx * (hb + 0.03), belt + 0.06, mz + 0.02, 0.1, 0.05, 0.06), 0x161616));
    if (LOW) continue;
    const doorEdges = hatch ? [wsBase - 0.1, bz - 0.04, rearBase + 0.36] : [wsBase - 0.1, bz - 0.04, roofR - 0.05];
    for (const hz of [doorEdges[0] - 0.5, doorEdges[1] - 0.45]) {
      trim.push(colored(box(sx * (sideX(hz) + 0.006), belt - 0.1, hz, 0.02, 0.025, 0.14), 0x9a9ea4));
    }
    for (const ez of doorEdges) {
      const x = sx * (sideX(ez) + 0.002);
      trim.push(colored(box(x, (seamY0 + belt) / 2, ez, 0.006, belt - seamY0 - 0.02, 0.008), 0x0c0c0d));
    }
    // Lower edge of the doors.
    trim.push(colored(box(sx * (sideX(0) + 0.002), seamY0, (doorEdges[0] + doorEdges[2]) / 2, 0.006, 0.006, doorEdges[0] - doorEdges[2]), 0x0c0c0d));
  }

  // Front: wrap-around headlamps, grilles, plate.
  const xs = (x0: number, x1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  const hy = hoodY - 0.06;
  for (const sx of [-1, 1]) {
    const pts = xs(0.5 * hw0, 0.94 * hw0, q(7, 3)).map((x) => [sx * x, outline(x, 1)] as [number, number]);
    lights.push(colored(band(pts, hy - 0.11, hy, refY, L / 2 - 0.7), 0xfff6e4));
    // Daytime running strip under the lamp.
    if (!LOW) lights.push(colored(band(pts.slice(1, 6), hy - 0.135, hy - 0.115, refY, L / 2 - 0.7), 0xe8f2ff));
    // Rear lamps: wrap around the corner.
    const rpts = xs(0.55 * hw0, 0.95 * hw0, q(6, 3)).map((x) => [sx * x, outline(x, -1)] as [number, number]);
    const ry = hatch ? belt - 0.02 : trunkY - 0.1;
    lights.push(colored(band(rpts, ry - 0.11, ry, refY, L / 2 - 0.7), 0xd8141c));
  }
  {
    const ry = hatch ? belt - 0.02 : trunkY - 0.1;
    // Full-width light bar between the rear lamps (current Korean styling).
    const bar = xs(-0.55 * hw0, 0.55 * hw0, q(8, 2)).map((x) => [x, outline(Math.abs(x), -1)] as [number, number]);
    lights.push(colored(band(bar, ry - 0.06, ry - 0.03, refY, L / 2 - 0.7), 0xb01018));
    const grille = xs(-0.48 * hw0, 0.48 * hw0, q(8, 2)).map((x) => [x, outline(Math.abs(x), 1, 0.008)] as [number, number]);
    trim.push(colored(band(grille, hy - 0.2, hy - 0.02, refY, L / 2 - 0.7), 0x1b1c1e));
    // Maker badges (generic oval, chrome) on the grille and the tail.
    if (!LOW) {
      trim.push(colored(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14).scale(1.4, 1, 0.8).rotateX(Math.PI / 2).translate(0, hy - 0.11, outline(0, 1, 0.022)), 0xd4d8de));
      const by = hatch ? belt + 0.05 : trunkY - 0.2;
      trim.push(colored(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 14).scale(1.4, 1, 0.8).rotateX(Math.PI / 2).translate(0, by, outline(0, -1, 0.022)), 0xd4d8de));
    }
    const lower = xs(-0.62 * hw0, 0.62 * hw0, q(8, 2)).map((x) => [x, outline(Math.abs(x), 1, 0.008)] as [number, number]);
    trim.push(colored(band(lower, clear + 0.1, clear + 0.27, refY, L / 2 - 0.7), 0x1e1f21));
    const plateF = xs(-0.26, 0.26, 2).map((x) => [x, outline(Math.abs(x), 1, 0.02)] as [number, number]);
    trim.push(colored(band(plateF, clear + 0.3, clear + 0.41, refY, L / 2 - 0.7), 0xf2f2ec));
    const py = hatch ? clear + 0.42 : trunkY - 0.42;
    const plateR = xs(-0.26, 0.26, 2).map((x) => [x, outline(Math.abs(x), -1, 0.02)] as [number, number]);
    trim.push(colored(band(plateR, py, py + 0.11, refY, L / 2 - 0.7), 0xf2f2ec));
    const diff = xs(-0.7 * hw0, 0.7 * hw0, q(8, 2)).map((x) => [x, outline(Math.abs(x), -1, 0.008)] as [number, number]);
    trim.push(colored(band(diff, clear + 0.12, clear + 0.2, refY, L / 2 - 0.7), 0x1e1f21));
  }

  for (const zc of [wb / 2 + wbOff, -wb / 2 + wbOff]) {
    for (const sx of [-1, 1]) wheel(sx * (hw0 - 0.14), zc, wr, 0.23, sx, trim);
    trim.push(colored(wellLiner(zc, wr + 0.07, wr, W * 0.92), 0x141516));
  }
  // Cabin seen through the glass: a dark tub, seats, dashboard and steering wheel.
  {
    // The windscreen slopes back from its base: the cabin starts about 0.6 m behind it.
    const cabF = frontZ - 0.6;
    const cabR = rearZ - L / 2 + 0.3;
    trim.push(colored(box(0, (clear + belt) / 2 + 0.02, (cabF + cabR) / 2, W * 0.86, belt - clear - 0.16, cabF - cabR), 0x1a1a1b));
  }
  if (!LOW) {
    const cabF = frontZ - 0.6;
    const cabR = rearZ - L / 2 + 0.3;
    const dx = hw0 * 0.42; // driver / passenger seat centre line (left-hand drive)
    const FAB = 0x2e2c2a, INSERT = 0x3b3835, PLAS = 0x1e1f21, SOFT = 0x2a2a2b, CHROME = 0x8c9094;
    // Dashboard: padded top, instrument hood over the cluster, centre screen and vents.
    trim.push(colored(box(0, belt - 0.05, cabF - 0.1, W * 0.86, 0.15, 0.36), PLAS));
    trim.push(colored(box(0, belt + 0.03, cabF - 0.02, W * 0.84, 0.03, 0.3, -0.12), SOFT));
    trim.push(colored(box(dx, belt + 0.07, cabF - 0.24, 0.34, 0.07, 0.14), PLAS));
    lights.push(colored(box(dx, belt + 0.05, cabF - 0.315, 0.28, 0.06, 0.005), 0x0f1c2a));
    lights.push(colored(box(0, belt + 0.09, cabF - 0.22, 0.24, 0.14, 0.012, -0.15), 0x101b28));
    for (const vx of [-0.34, -0.09, 0.09, 0.34]) trim.push(colored(box(vx * W * 0.5 * 1.6, belt - 0.03, cabF - 0.285, 0.1, 0.04, 0.01), 0x0c0c0d));
    // Glovebox seam and the lower dash on the passenger side.
    trim.push(colored(box(-dx, belt - 0.13, cabF - 0.27, 0.36, 0.01, 0.01), 0x101011));
    // Centre console from the dash to between the front seats; gear lever, cup holders, armrest.
    const conZ0 = cabF - 0.2, conZ1 = cabF - 1.05;
    trim.push(colored(box(0, belt - 0.32, (conZ0 + conZ1) / 2, 0.22, 0.26, conZ0 - conZ1), PLAS));
    trim.push(colored(box(0, belt - 0.18, conZ1 + 0.12, 0.2, 0.06, 0.26), SOFT));
    trim.push(colored(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 6).translate(0, belt - 0.13, cabF - 0.55), CHROME));
    trim.push(colored(new THREE.SphereGeometry(0.03, 8, 6).translate(0, belt - 0.06, cabF - 0.55), 0x111111));
    for (const cz of [cabF - 0.7, cabF - 0.8]) trim.push(colored(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 10).translate(0, belt - 0.185, cz), 0x0a0a0a));
    // Front seats: cushion with side bolsters, reclined back with a lighter insert, headrest on posts.
    const seat = (x: number, z: number, w: number, back: number, rest: number) => {
      trim.push(colored(box(x, belt - 0.16, z, w, 0.12, 0.5), FAB));
      for (const bx of [-1, 1]) trim.push(colored(box(x + bx * (w / 2 - 0.04), belt - 0.1, z, 0.08, 0.08, 0.48), FAB));
      const bz = z - 0.25, tilt = -0.2;
      trim.push(colored(box(x, belt - 0.1 + back / 2, bz, w, back, 0.11, tilt), FAB));
      trim.push(colored(box(x, belt - 0.12 + back / 2, bz + 0.06, w * 0.6, back * 0.75, 0.01, tilt), INSERT));
      for (const bx of [-1, 1]) trim.push(colored(box(x + bx * (w / 2 - 0.04), belt - 0.1 + back / 2, bz + 0.03, 0.08, back * 0.9, 0.12, tilt), FAB));
      if (rest > 0) {
        const hy = belt - 0.1 + back + 0.1, hz = bz - Math.sin(-tilt) * back - 0.02;
        for (const px of [-0.06, 0.06]) trim.push(colored(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 5).translate(x + px, hy - 0.08, hz), CHROME));
        trim.push(colored(box(x, hy, hz, rest, 0.15, 0.09, tilt), FAB));
      }
    };
    const frontSeatZ = cabF - 0.75;
    for (const sx of [-1, 1]) seat(sx * dx, frontSeatZ, 0.5, 0.6, 0.26);
    // Rear bench (its back stays under the sloping rear glass) with two headrests.
    const rearZs = frontSeatZ - (hatch && L < 4 ? 0.65 : 0.8);
    trim.push(colored(box(0, belt - 0.16, rearZs, W * 0.78, 0.13, 0.5), FAB));
    trim.push(colored(box(0, belt + 0.12, rearZs - 0.2, W * 0.78, 0.42, 0.11, -0.22), FAB));
    for (const sx of [-1, 1]) trim.push(colored(box(sx * dx, belt + 0.38, rearZs - 0.26, 0.24, 0.13, 0.08, -0.22), FAB));
    // Parcel shelf behind the bench (saloons) and the door trims with armrests and pulls.
    if (!hatch) trim.push(colored(box(0, belt + 0.02, rearZs - 0.48, W * 0.8, 0.02, 0.3), PLAS));
    for (const sx of [-1, 1]) {
      const zx = (cabF - 0.15 + cabR) / 2, lx = cabF - 0.15 - cabR;
      trim.push(colored(box(sx * (hw0 * 0.86), belt - 0.16, zx, 0.04, 0.34, lx), SOFT));
      trim.push(colored(box(sx * (hw0 * 0.84), belt - 0.08, zx, 0.07, 0.04, lx * 0.9), PLAS));
      for (const pz of [frontSeatZ + 0.15, rearZs + 0.15]) trim.push(colored(box(sx * (hw0 * 0.835), belt - 0.02, pz, 0.02, 0.03, 0.14), CHROME));
    }
    // Steering wheel: rim, three spokes, boss and column.
    const sw = new THREE.Vector3(dx, belt + 0.07, cabF - 0.42);
    const swRot = (g: THREE.BufferGeometry) => g.rotateX(-0.45).translate(sw.x, sw.y, sw.z);
    trim.push(colored(swRot(new THREE.TorusGeometry(0.18, 0.019, 8, 24)), 0x141415));
    trim.push(colored(swRot(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 12).rotateX(Math.PI / 2)), 0x1a1a1b));
    for (const a of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) {
      const sp = new THREE.BoxGeometry(0.16, 0.025, 0.012).translate(0.09, 0, 0).rotateZ(a - Math.PI / 2);
      trim.push(colored(swRot(sp), 0x1c1c1d));
    }
    trim.push(colored(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 8).rotateX(Math.PI / 2 - 0.45).translate(dx, belt + 0.0, cabF - 0.27), PLAS));
    // Rear-view mirror and sun visors under the windscreen header.
    trim.push(colored(box(0, H - 0.12, roofF - 0.1, 0.24, 0.07, 0.025), 0x161617));
    trim.push(colored(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 5).translate(0, H - 0.07, roofF - 0.08), 0x161617));
    for (const sx of [-1, 1]) trim.push(colored(box(sx * dx, H - 0.06, roofF - 0.16, 0.38, 0.015, 0.18), 0x9a958c));
    // Headliner seen through the side glass.
    trim.push(colored(box(0, H - 0.04, (roofF + roofR) / 2, W * 0.82, 0.02, Math.abs(roofF - roofR)), 0x8f8a82));
  }
  if (taxi) {
    const m = (roofF + roofR) / 2;
    trim.push(colored(box(0, H + 0.02, m, 0.5, 0.04, 0.2), 0x202020));
    lights.push(colored(box(0, H + 0.13, m, 0.46, 0.18, 0.17), 0xffe7a0));
  }
  return { paint, glass, trim, lights };
}

// ---------------------------------------------------------------- rounded box loft (cabs, bus)
function roundedBody(z0: number, z1: number, n: number, w: (z: number) => number, y0: number | ((z: number) => number), top: (z: number) => number, ex: number, refY: number) {
  const rings: V[][] = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    const hw = w(z);
    const yt = top(z);
    const yb = typeof y0 === 'number' ? y0 : y0(z);
    const yc = (yt + yb) / 2;
    const hh = (yt - yb) / 2;
    const ring: V[] = [];
    const nk = q(20, 12);
    for (let k = 0; k < nk; k++) {
      const a = (k / nk) * Math.PI * 2;
      ring.push([hw * se(Math.cos(a), ex), yc + hh * se(Math.sin(a), ex), z]);
    }
    rings.push(ring);
  }
  return loft(rings, true, refY, Math.abs(z1 - z0) / 2 - 0.3);
}

// ---------------------------------------------------------------- truck (1-ton, cab-over)
function truck() {
  const paint: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const W = 1.74;
  const L = 5.1;
  const hw = W / 2;
  const cabL = 1.62;
  const cabRear = L / 2 - cabL;
  const y0 = 0.66;
  const roof = 2.0;
  // Cab: lofted upwards through rounded-rectangle plan sections; the front
  // face leans back above the bonnet line (windscreen) and the top rounds off.
  const front = (y: number) => L / 2 - 0.02 - Math.max(0, y - 1.1) * 0.2 - Math.pow(Math.max(0, (y - 1.88) / 0.12), 2) * 0.12;
  const width = (y: number) => hw * (1 - Math.pow(Math.max(0, (y - 1.9) / 0.1), 2) * 0.1);
  const sec = (y: number) => ({ zc: (front(y) + cabRear) / 2, hl: (front(y) - cabRear) / 2, hw: width(y) });
  const rings: V[][] = [];
  const ysA = [y0, 0.8, 1.0, 1.1, 1.3, 1.5, 1.7, 1.82, 1.9, 1.95, 1.98, 2.0];
  for (const y of ysA) {
    const { zc, hl, hw: w } = sec(y);
    const r: V[] = [];
    const nk = q(32, 16);
    for (let k = 0; k < nk; k++) {
      const a = (k / nk) * Math.PI * 2;
      r.push([w * se(Math.cos(a), 10), y, zc + hl * se(Math.sin(a), 10)]);
    }
    rings.push(r);
  }
  // Close the roof.
  const capY = roof + 0.015;
  const { zc: czc, hl: chl } = sec(roof);
  rings.push(rings[rings.length - 1].map(([x, , z]) => [x * 0.9, capY, czc + (z - czc) * 0.94] as V));
  rings.push(rings[rings.length - 1].map(([x, , z]) => [x * 0.02, capY + 0.002, czc + (z - czc) * 0.02] as V));
  void chl;
  // Lofting along y: reference axis is vertical, so use a custom outward test.
  const cab = loftY(rings, czc, true);
  paint.push(cab);
  const frontAt = (x: number, y: number, out = 0.012) => {
    const { zc, hl, hw: w } = sec(y);
    return zc + hl * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / w, 5)), 1 / 5) + out;
  };
  const sideAt = (z: number, y: number, out = 0.012) => {
    const { zc, hl, hw: w } = sec(y);
    return w * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z - zc) / hl, 5)), 1 / 5) + out;
  };
  const yRange = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const xRange = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  // Windscreen and side windows, following the cab surface.
  glass.push(loftY(yRange(1.16, 1.86, 5).map((y) => xRange(-0.84 * hw, 0.84 * hw, 10).map((x) => [x, y, frontAt(x, y)] as V)), czc));
  for (const sx of [-1, 1]) {
    glass.push(loftY(yRange(1.2, 1.82, 4).map((y) => xRange(cabRear + 0.75, front(y) - 0.22, 6).map((z) => [sx * sideAt(z, y), y, z] as V)), czc));
    // Door shut line and handle.
    const dz = cabRear + 0.68;
    trim.push(colored(box(sx * (sideAt(dz, 1.2) + 0.002), 1.26, dz, 0.006, 1.1, 0.008), 0x0c0c0d));
    trim.push(colored(box(sx * (sideAt(dz + 0.2, 1.12) + 0.006), 1.12, dz + 0.2, 0.02, 0.03, 0.15), 0x9a9ea4));
    // Mirror on a frame.
    trim.push(colored(box(sx * (hw + 0.2), 1.62, front(1.6) - 0.15, 0.05, 0.3, 0.14), 0x161616));
    trim.push(colored(box(sx * (hw + 0.1), 1.7, front(1.7) - 0.15, 0.2, 0.025, 0.025), 0x161616));
    // Headlamp and turn signal low on the front face.
    const lx0 = 0.55 * hw;
    const lx1 = 0.92 * hw;
    lights.push(colored(loftY(yRange(0.86, 0.98, 1).map((y) => xRange(sx * lx0, sx * lx1, 4).map((x) => [x, y, frontAt(x, y, 0.016)] as V)), czc), 0xfff6e4));
    lights.push(colored(loftY(yRange(0.8, 0.85, 1).map((y) => xRange(sx * 0.7 * hw, sx * lx1, 3).map((x) => [x, y, frontAt(x, y, 0.016)] as V)), czc), 0xffa030));
    lights.push(colored(box(sx * 0.72, 0.72, cabRear - 3.19, 0.22, 0.12, 0.04), 0xd8141c));
    // Step under the door.
    trim.push(colored(box(sx * (hw - 0.08), 0.56, cabRear + 0.55, 0.18, 0.05, 0.5), 0x1c1c1c));
  }
  // Grille band and bumper.
  trim.push(colored(loftY(yRange(0.86, 1.02, 1).map((y) => xRange(-0.5 * hw, 0.5 * hw, 6).map((x) => [x, y, frontAt(x, y, 0.014)] as V)), czc), 0x202224));
  trim.push(colored(box(0, 0.62, L / 2 + 0.04, W * 0.98, 0.18, 0.12), 0x2a2b2d));
  trim.push(colored(box(0, 0.62, L / 2 + 0.105, 0.52, 0.11, 0.01), 0xf2f2ec));
  // Chassis, flatbed with low drop-sides, headboard.
  trim.push(colored(box(0, 0.48, -0.6, W * 0.7, 0.16, L - 1.3), 0x1c1c1c));
  trim.push(colored(box(0, 0.78, cabRear - 1.62, W + 0.04, 0.08, 3.12), 0x8a8e93));
  for (const sx of [-1, 1]) {
    trim.push(colored(box(sx * (W / 2 + 0.02), 0.99, cabRear - 1.62, 0.04, 0.38, 3.12), 0xa4aab0));
    // Pressed ribs along the aluminium drop-sides, posts at the hinges.
    if (!LOW) {
      for (const y of [0.88, 0.99, 1.1]) trim.push(colored(box(sx * (W / 2 + 0.045), y, cabRear - 1.62, 0.018, 0.035, 3.08), 0xb8bdc2));
      for (const z of [cabRear - 0.1, cabRear - 1.62, cabRear - 3.12]) trim.push(colored(box(sx * (W / 2 + 0.05), 0.99, z, 0.03, 0.4, 0.06), 0x7c8086));
    }
  }
  trim.push(colored(box(0, 0.99, cabRear - 3.16, W + 0.08, 0.38, 0.04), 0xa4aab0));
  if (!LOW) for (const y of [0.88, 0.99, 1.1]) trim.push(colored(box(0, y, cabRear - 3.19, W, 0.035, 0.018), 0xb8bdc2));
  trim.push(colored(box(0, 1.3, cabRear - 0.08, W, 1.0, 0.05), 0x6c7076));
  for (const zc of [L / 2 - 0.62, -1.45]) for (const sx of [-1, 1]) wheel(sx * 0.73, zc, 0.31, 0.2, sx, trim, 6);
  return { paint, glass, trim, lights };
}

/** Loft for rings stacked in y (cab shells): faces point away from (0, y, zc). */
function loftY(rings: V[][], zc: number, closed = false, yLo = 0.9, yHi = 1.7): THREE.BufferGeometry {
  // Swap y and z so the generic loft's long-axis test (about x = 0, y = refY,
  // z clamped) applies with the vertical as the long axis.
  const ym = (yLo + yHi) / 2;
  const sw = rings.map((r) => r.map(([x, y, z]) => [x, z, y - ym] as V));
  const g = loft(sw, closed, zc, (yHi - yLo) / 2);
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setY(i, p.getZ(i) + ym);
    p.setZ(i, y);
    const ny = n.getY(i);
    n.setY(i, n.getZ(i));
    n.setZ(i, ny);
  }
  // The swap mirrors the mesh: restore the winding.
  const pa = p.array as Float32Array;
  const na = n.array as Float32Array;
  for (let i = 0; i < p.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const t = pa[(i + 1) * 3 + k];
      pa[(i + 1) * 3 + k] = pa[(i + 2) * 3 + k];
      pa[(i + 2) * 3 + k] = t;
      const u = na[(i + 1) * 3 + k];
      na[(i + 1) * 3 + k] = na[(i + 2) * 3 + k];
      na[(i + 2) * 3 + k] = u;
    }
  }
  return g;
}

// ---------------------------------------------------------------- city bus
function bus() {
  const paint: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const W = 2.49;
  const L = 11.0;
  const H = 3.15;
  const halfW = (z: number) => (W / 2) * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(z) / (L / 2), 14)));
  // Lower body in the route colour (wheel arches cut in), glazing band, white roof section.
  const axles = [L / 2 - 2.3, -L / 2 + 3.0];
  const sill = (z: number) => {
    let y = 0.3;
    for (const zc of axles) {
      const d = Math.abs(z - zc);
      if (d < 0.6) y = Math.max(y, 0.5 + Math.sqrt(0.36 - d * d));
    }
    return Math.min(y, 1.12);
  };
  paint.push(plain(roundedBody(-L / 2, L / 2, q(64, 24), halfW, sill, () => 1.2, 10, 0.75)));
  // Kerbside doors (right-hand traffic: the -x side), glass to the floor.
  for (const [dz, dw] of [[L / 2 - 0.95, 1.05], [-0.35, 1.25]]) {
    glass.push(plain(box(-(W / 2 + 0.008), 1.32, dz, 0.02, 2.05, dw)));
    trim.push(colored(box(-(W / 2 + 0.012), 1.32, dz, 0.012, 2.05, 0.035), 0x1b1c1e));
  }
  glass.push(plain(roundedBody(-L / 2 + 0.02, L / 2 - 0.02, q(30, 6), (z) => halfW(z) - 0.012, 1.15, () => 2.45, 12, 1.8)));
  trim.push(colored(roundedBody(-L / 2, L / 2, q(30, 8), halfW, 2.4, (z) => H - 0.12 * Math.pow(Math.abs(z) / (L / 2), 8), 8, 2.75), 0xf0f0ec));
  for (let k = 0; k < 6; k++) {
    const z = -L / 2 + 1.2 + k * 1.75;
    for (const sx of [-1, 1]) trim.push(colored(box(sx * (W / 2 + 0.004), 1.8, z, 0.02, 1.3, 0.09), 0x1b1c1e));
  }
  trim.push(colored(box(0, H + 0.05, -0.5, W * 0.7, 0.18, 3.2), 0xd8d8d4)); // roof unit
  trim.push(colored(box(0, 0.24, 0, W * 0.9, 0.12, L * 0.9), 0x1a1a1a));
  lights.push(colored(box(0, 2.62, L / 2 + 0.005, 1.5, 0.22, 0.03), 0xffa040)); // route display
  lights.push(colored(box(0, 2.62, -L / 2 - 0.005, 1.0, 0.2, 0.03), 0xffa040));
  for (const sx of [-1, 1]) {
    lights.push(colored(box(sx * 0.95, 0.62, L / 2 - 0.01, 0.34, 0.16, 0.04), 0xfff6e4));
    lights.push(colored(box(sx * 1.0, 0.75, -L / 2 + 0.01, 0.22, 0.34, 0.04), 0xd8141c));
  }
  for (const zc of axles) {
    for (const sx of [-1, 1]) wheel(sx * 1.02, zc, 0.5, 0.3, sx, trim, 8);
    trim.push(colored(wellLiner(zc, 0.6, 0.5, W * 0.95), 0x141516));
  }
  return { paint, glass, trim, lights };
}

// ---------------------------------------------------------------- two-wheelers
/** Cylinder from a to b (frame tubes, forks, bars). */
function tube(a: V, b: V, r: number, seg = 6): THREE.BufferGeometry {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, q(seg, 4), 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/**
 * A body panel from its side outline: points (z forward, y up) joined by a smooth closed curve,
 * extruded across the bike to width `w` with rounded edges, centred on x.
 */
function profile(pts: [number, number][], w: number, bevel = 0.03): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  sh.splineThru(pts.slice(1).concat([pts[0]]).map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = Math.max(0.01, w - bevel * 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: q(3, 1), curveSegments: q(18, 8) });
  g.clearGroups();
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return plain(g);
}

/** A spinning two-wheeler wheel in the y-z plane: tyre, rim, spokes (bicycles) or a cast disc. */
function bikeWheel(z: number, r: number, tw: number, spoked: boolean, trim: THREE.BufferGeometry[]) {
  hub(colored(new THREE.TorusGeometry(r - tw * 0.5, tw * 0.5, q(6, 4), q(22, 10)).rotateY(Math.PI / 2).translate(0, r, z), 0x141414), r, z);
  hub(colored(new THREE.TorusGeometry(r - tw * 1.05, tw * 0.18, 4, q(20, 8)).rotateY(Math.PI / 2).translate(0, r, z), 0x9ea3a8), r, z);
  if (LOW) return;
  if (spoked) {
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      hub(colored(tube([0, r, z], [0, r + Math.cos(a) * (r - tw), z + Math.sin(a) * (r - tw)], 0.0035, 3), 0xb9bdc2), r, z);
    }
  } else {
    // Cast wheel: five thick spokes and a dark disc behind.
    hub(colored(new THREE.CylinderGeometry(r - tw * 1.1, r - tw * 1.1, 0.012, q(16, 8)).rotateZ(Math.PI / 2).translate(0, r, z), 0x2a2c2f), r, z);
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.BoxGeometry(0.03, (r - tw) * 0.95, 0.03);
      sp.translate(0, (r - tw) * 0.48, 0);
      sp.rotateX((k / 5) * Math.PI * 2);
      sp.translate(0, r, z);
      hub(colored(sp, 0x4a4d52), r, z);
    }
  }
  hub(colored(new THREE.CylinderGeometry(0.03, 0.03, tw * 1.6, 8).rotateZ(Math.PI / 2).translate(0, r, z), 0x7c8086), r, z);
}

/** A two-wheeler's shape at rest, for the checks (tools/checks/clothview.mjs BIKE). */
export function bikeShape(t: CarType) {
  WHEELS = [];
  const m = twoWheeler(t);
  return [...m.paint, ...m.trim, ...WHEELS];
}

function twoWheeler(t: CarType) {
  const paint: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const lights: THREE.BufferGeometry[] = [];
  const dark = 0x1b1c1e, metal = 0xa9adb2;
  if (t === 'scooter') {
    // 125-cc scooter as used for delivery (배달 오토바이): apron, floorboard, seat cowl, top box.
    const r = 0.27, zf = 0.66, zr = -0.62;
    bikeWheel(zf, r, 0.11, false, trim);
    bikeWheel(zr, r, 0.12, false, trim);
    // Leg shield rising into the headset, the rounded body under the seat, the seat itself.
    paint.push(profile([[0.3, 0.38], [0.4, 0.66], [0.47, 0.98], [0.52, 1.1], [0.62, 1.04], [0.64, 0.86], [0.56, 0.6], [0.44, 0.4]], 0.4, 0.05));
    paint.push(profile([[0.18, 0.36], [0.1, 0.6], [-0.06, 0.74], [-0.46, 0.79], [-0.8, 0.74], [-0.88, 0.65], [-0.72, 0.6], [-0.36, 0.58], [-0.1, 0.44], [0.08, 0.34]], 0.36, 0.06));
    paint.push(profile([[zf - 0.2, r * 2 - 0.02], [zf, r * 2 + 0.06], [zf + 0.2, r * 2 + 0.01], [zf + 0.22, r * 2 - 0.04], [zf, r * 2 + 0.01]], 0.15, 0.02));
    trim.push(colored(box(0, 0.36, 0.02, 0.32, 0.06, 0.6), dark));
    trim.push(colored(profile([[0.04, 0.76], [-0.08, 0.86], [-0.52, 0.89], [-0.7, 0.84], [-0.62, 0.77], [-0.08, 0.75]], 0.3, 0.04), 0x161616));
    trim.push(colored(tube([0, r, zf], [0, 0.95, 0.5], 0.025), metal));
    trim.push(colored(box(0, 1.1, 0.5, 0.66, 0.03, 0.03), dark));
    for (const sx of [-1, 1]) trim.push(colored(box(sx * 0.3, 1.1, 0.5, 0.08, 0.045, 0.045), 0x222222));
    trim.push(colored(box(0.12, 0.42, -0.55, 0.08, 0.08, 0.5), 0x5a5d61));
    // Delivery top box on a rack.
    trim.push(colored(box(0, 0.86, -0.78, 0.36, 0.03, 0.36), dark));
    trim.push(colored(box(0, 1.08, -0.8, 0.46, 0.42, 0.44), 0xe9e9e4));
    trim.push(colored(box(0, 1.08, -1.024, 0.4, 0.12, 0.01), 0xd9262e));
    lights.push(colored(box(0, 1.0, 0.68, 0.18, 0.08, 0.04, -0.5), 0xf4f2ea));
    lights.push(colored(box(0, 0.74, -0.83, 0.2, 0.06, 0.03), 0xd8141c));
    trim.push(colored(box(0, 0.6, -0.95, 0.16, 0.1, 0.02), 0xe9e4c8));
    if (!LOW) {
      // Close-up parts: mirrors, levers, twin fork legs, clocks, indicators, grab rail, silencer, shock, stand.
      for (const sx of [-1, 1]) {
        trim.push(colored(tube([sx * 0.25, 1.1, 0.5], [sx * 0.33, 1.31, 0.46], 0.008, 5), metal));
        trim.push(colored(box(sx * 0.35, 1.34, 0.455, 0.12, 0.075, 0.022, 0.12), dark));
        trim.push(colored(tube([sx * 0.19, 1.1, 0.545], [sx * 0.33, 1.09, 0.56], 0.006, 4), metal));
        trim.push(colored(tube([sx * 0.075, r, zf], [sx * 0.06, 0.62, 0.555], 0.018), metal));
        lights.push(colored(box(sx * 0.165, 0.93, 0.635, 0.06, 0.035, 0.03, -0.4), 0xf4f2ea));
        lights.push(colored(box(sx * 0.15, 0.71, -0.85, 0.06, 0.035, 0.03), 0xd8141c));
        trim.push(colored(tube([sx * 0.17, 0.83, -0.46], [sx * 0.17, 0.87, -0.6], 0.012, 5), metal));
        trim.push(colored(tube([sx * 0.1, 0.3, -0.2], [sx * 0.15, 0.05, -0.33], 0.011, 4), 0x3a3c40));
      }
      trim.push(colored(box(0, 1.135, 0.47, 0.2, 0.05, 0.11, -0.3), dark));
      trim.push(colored(box(0, 1.165, 0.46, 0.13, 0.008, 0.07, -0.3), 0x22262a));
      trim.push(colored(tube([0.165, 0.4, -0.28], [0.175, 0.47, -0.86], 0.055, 10), 0xb8bcc1));
      trim.push(colored(box(0.228, 0.445, -0.58, 0.01, 0.07, 0.32, 0.12), dark));
      trim.push(colored(tube([-0.13, r + 0.04, zr], [-0.13, 0.63, -0.48], 0.02, 6), metal));
      trim.push(colored(tube([-0.13, r + 0.12, zr + 0.04], [-0.13, 0.55, -0.5], 0.03, 6), 0x3a3c40));
      trim.push(colored(box(0, 1.2, -0.8, 0.47, 0.012, 0.45), dark));
      trim.push(colored(box(0, 1.14, -0.578, 0.06, 0.04, 0.012), metal));
      // Ribbed rubber mat on the floorboard.
      for (let i = 0; i < 6; i++) trim.push(colored(box(0, 0.394, -0.2 + i * 0.085, 0.27, 0.008, 0.03), 0x222222));
    }
  } else if (t === 'motorbike') {
    // 125-250-cc naked street bike: tank, engine, exposed frame, long seat.
    const r = 0.3, zf = 0.7, zr = -0.66;
    bikeWheel(zf, r, 0.11, false, trim);
    bikeWheel(zr, r, 0.13, false, trim);
    // Teardrop tank with side shrouds, stepped seat, short tail cowl, engine block.
    paint.push(profile([[0.44, 0.84], [0.38, 1.0], [0.12, 1.07], [-0.1, 1.0], [-0.13, 0.88], [0.1, 0.8]], 0.34, 0.07));
    paint.push(profile([[-0.48, 0.86], [-0.62, 0.95], [-0.88, 0.93], [-0.86, 0.86], [-0.62, 0.8]], 0.2, 0.04));
    trim.push(colored(profile([[-0.06, 0.93], [-0.2, 0.97], [-0.58, 0.95], [-0.63, 0.9], [-0.1, 0.88]], 0.26, 0.04), 0x161616));
    trim.push(colored(profile([[0.26, 0.62], [0.2, 0.76], [-0.14, 0.73], [-0.2, 0.46], [0.0, 0.32], [0.22, 0.4]], 0.28, 0.04), 0x2e3033));
    trim.push(colored(tube([0, 0.95, 0.42], [0, 0.55, -0.2], 0.022), dark));
    trim.push(colored(tube([0, 0.42, -0.1], [0, r, zr], 0.022), dark));
    trim.push(colored(tube([0.15, 0.42, -0.05], [0.16, 0.5, -0.7], 0.04), 0xb8bcc1));
    for (const sx of [-1, 1]) trim.push(colored(tube([sx * 0.07, r, zf], [sx * 0.07, 1.0, 0.5], 0.022), metal));
    trim.push(colored(box(0, 1.05, 0.5, 0.7, 0.03, 0.03), dark));
    lights.push(colored(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12).rotateX(Math.PI / 2).translate(0, 0.98, 0.6), 0xf4f2ea));
    lights.push(colored(box(0, 0.9, -0.8, 0.12, 0.05, 0.03), 0xd8141c));
    trim.push(colored(box(0, r + 0.1, zr, 0.04, 0.3, 0.5, 0.3), 0x26282b));
    paint.push(profile([[zf - 0.18, r * 2 + 0.0], [zf, r * 2 + 0.07], [zf + 0.22, r * 2 + 0.0], [zf + 0.24, r * 2 - 0.05], [zf, r * 2 + 0.03]], 0.13, 0.02));
    if (!LOW) {
      // Close-up parts: grips, levers, mirrors, clocks, brake disc and caliper, chain and sprocket,
      // twin shocks, pegs, cooling fins, header pipe, indicators, plate, side stand.
      for (const sx of [-1, 1]) {
        trim.push(colored(box(sx * 0.31, 1.05, 0.5, 0.1, 0.04, 0.04), 0x222222));
        trim.push(colored(tube([sx * 0.2, 1.05, 0.545], [sx * 0.35, 1.04, 0.56], 0.006, 4), metal));
        trim.push(colored(tube([sx * 0.24, 1.05, 0.5], [sx * 0.32, 1.25, 0.46], 0.008, 5), metal));
        trim.push(colored(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10).rotateX(Math.PI / 2 - 0.1).translate(sx * 0.33, 1.28, 0.455), dark));
        trim.push(colored(tube([sx * 0.11, r + 0.04, zr + 0.04], [sx * 0.11, 0.84, -0.44], 0.016, 6), metal));
        trim.push(colored(tube([sx * 0.11, r + 0.14, zr + 0.07], [sx * 0.11, 0.74, -0.47], 0.028, 6), 0x3a3c40));
        trim.push(colored(tube([sx * 0.075, 0.42, -0.1], [sx * 0.075, r, zr], 0.017, 5), 0x3a3c40));
        trim.push(colored(box(sx * 0.2, 0.37, -0.12, 0.1, 0.022, 0.035), 0x222222));
        trim.push(colored(box(sx * 0.19, 0.5, -0.42, 0.08, 0.02, 0.03), 0x222222));
        lights.push(colored(box(sx * 0.16, 0.95, 0.56, 0.06, 0.035, 0.035), 0xf4f2ea));
        lights.push(colored(box(sx * 0.13, 0.86, -0.84, 0.06, 0.035, 0.035), 0xd8141c));
      }
      for (const dx of [-0.05, 0.05]) trim.push(colored(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 10).rotateX(Math.PI / 2 - 0.5).translate(dx, 1.09, 0.56), dark));
      trim.push(colored(new THREE.TorusGeometry(0.082, 0.01, 4, 14).translate(0, 0.98, 0.63), 0xb9bdc2));
      hub(colored(new THREE.CylinderGeometry(0.135, 0.135, 0.006, 16).rotateZ(Math.PI / 2).translate(0.062, r, zf), 0xb9bdc2), r, zf);
      trim.push(colored(box(0.075, r + 0.03, zf - 0.125, 0.035, 0.07, 0.05), 0x26282b));
      hub(colored(new THREE.CylinderGeometry(0.1, 0.1, 0.006, 14).rotateZ(Math.PI / 2).translate(-0.085, r, zr), 0x4a4d52), r, zr);
      trim.push(colored(tube([-0.085, 0.47, -0.08], [-0.085, r + 0.095, zr], 0.007, 4), 0x26282b));
      trim.push(colored(tube([-0.085, 0.39, -0.08], [-0.085, r - 0.095, zr], 0.007, 4), 0x26282b));
      for (let i = 0; i < 6; i++) trim.push(colored(box(0, 0.6 + i * 0.03, 0.05, 0.31, 0.01, 0.22, 0.12), 0x7c8086));
      trim.push(colored(tube([0.09, 0.66, 0.2], [0.13, 0.4, 0.14], 0.02, 6), 0xb9bdc2));
      trim.push(colored(tube([0.13, 0.4, 0.14], [0.15, 0.42, -0.06], 0.02, 6), 0xb9bdc2));
      trim.push(colored(box(0, 0.76, -0.9, 0.19, 0.11, 0.01, 0.2), 0xe9e4c8));
      trim.push(colored(box(0, 0.83, -0.86, 0.1, 0.02, 0.14, 0.35), dark));
      trim.push(colored(tube([-0.12, 0.34, -0.02], [-0.24, 0.04, -0.14], 0.011, 4), 0x3a3c40));
    }
  } else {
    // Bicycles. 또롱이 (Seoul public bike): step-through frame, front basket, green
    // fenders and chain guard, smaller 24-inch wheels; a plain diamond-frame bike otherwise.
    const pub = t === 'ttareungi';
    const r = pub ? 0.31 : 0.34, zf = 0.55, zr = -0.52;
    bikeWheel(zf, r, 0.04, true, trim);
    bikeWheel(zr, r, 0.04, true, trim);
    const bb: V = [0, 0.3, -0.02], seat: V = [0, 0.88, -0.2], headT: V = [0, 0.92, 0.42], headB: V = [0, 0.74, 0.46];
    const fr = (a: V, b: V, rr = 0.02) => paint.push(tube(a, b, rr));
    if (pub) {
      fr([0, 0.36, 0.0], headB, 0.026);
      fr([0, 0.36, 0.0], [0, 0.3, 0.12], 0.026);
    } else {
      fr(bb, headB);
      fr([0, seat[1] - 0.04, seat[2] + 0.02], headT);
    }
    fr(bb, [0, seat[1] - 0.08, seat[2] + 0.02]);
    fr(bb, [0, r, zr], 0.014);
    fr([0, seat[1] - 0.08, seat[2] + 0.02], [0, r, zr], 0.012);
    fr(headB, headT, 0.024);
    for (const sx of [-1, 1]) trim.push(colored(tube([sx * 0.04, r, zf], [sx * 0.03, 0.74, 0.46], 0.011), pub ? 0xd9ddd9 : metal));
    trim.push(colored(tube([0, seat[1] - 0.08, seat[2] + 0.02], [0, seat[1] + 0.06, seat[2] - 0.02], 0.012), metal));
    trim.push(colored(box(0, seat[1] + 0.08, seat[2] - 0.02, 0.15, 0.05, 0.26), 0x161616));
    trim.push(colored(tube([0, headT[1], headT[2]], [0, headT[1] + 0.12, headT[2] - 0.05], 0.014), metal));
    trim.push(colored(tube([-0.28, headT[1] + 0.12, headT[2] - 0.08], [0.28, headT[1] + 0.12, headT[2] - 0.08], 0.012), metal));
    for (const sx of [-1, 1]) trim.push(colored(tube([sx * 0.22, headT[1] + 0.12, headT[2] - 0.08], [sx * 0.3, headT[1] + 0.12, headT[2] - 0.08], 0.017), dark));
    // Chainring, cranks and pedals: they turn with the wheels, geared (CRANK), under the rider's
    // feet (the 'cycle' clip; the left pedal at the top when the wheels stand at 0).
    const turn = (g: THREE.BufferGeometry, c: number) => hub(colored(g, c), 0.3 + CRANK_HUB, -0.02);
    turn(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 14).rotateZ(Math.PI / 2).translate(-0.03, 0.3, -0.02), 0x3a3c40);
    for (const sx of [1, -1]) {
      turn(tube([sx * 0.055, 0.3, -0.02], [sx * 0.065, 0.3 + 0.16 * sx, -0.02], 0.011), dark);
      turn(tube([sx * 0.06, 0.3 + 0.16 * sx, -0.02], [sx * 0.15, 0.3 + 0.16 * sx, -0.02], 0.022, 5), dark);
    }
    if (pub) {
      const green = 0x5dbb4a;
      // Fenders: arcs over both wheels.
      for (const [zc, a0, a1] of [[zf, 0.3, 2.6], [zr, 0.5, 3.4]]) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const a = a0 + ((a1 - a0) * k) / 8;
          pts.push(new THREE.Vector3(0, r + (r + 0.035) * Math.sin(a), zc + (r + 0.035) * Math.cos(a)));
        }
        trim.push(colored(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), q(10, 5), 0.028, 4), green));
      }
      trim.push(colored(box(0.06, 0.33, -0.25, 0.03, 0.12, 0.5), green));
      // Front basket and the lamp under it.
      trim.push(colored(box(0, 0.98, 0.62, 0.36, 0.22, 0.28), 0x2c2e31));
      trim.push(colored(box(0, 0.98, 0.62, 0.32, 0.18, 0.24), 0x8fd17f));
      lights.push(colored(box(0, 0.84, 0.57, 0.08, 0.06, 0.04), 0xf4f2ea));
      // Rear plate with the logo colour, rear rack.
      trim.push(colored(box(0, 0.74, -0.62, 0.16, 0.12, 0.01), green));
      trim.push(colored(box(0, 0.7, -0.4, 0.14, 0.02, 0.32), 0xb4b8bc));
    } else {
      lights.push(colored(box(0, 0.62, -0.58, 0.05, 0.04, 0.02), 0xd8141c));
    }
  }
  return { paint, glass, trim, lights };
}

// ---------------------------------------------------------------- materials
function materials(night: { value: number }) {
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.04 });
  // Light factory tint: reflective, but the cabin shows through up close.
  const glass = new THREE.MeshStandardMaterial({ color: 0x2a323a, roughness: 0.05, metalness: 0.3, envMapIntensity: 1.6, transparent: true, opacity: 0.62, depthWrite: false });
  // Glass whose geometry carries aLit = 1 (the buses) is nearly clear: the saloon and its people show
  // through it; other glass has no such attribute (reads 0), so it is one program for all glass.
  glass.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    s.fragmentShader = streetMirror(s.fragmentShader, 'uNight')
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vLit;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 1.0 - vLit * mix(0.6, 0.8, uNight);');
  };
  glass.customProgramCacheKey = () => 'kta-carglass-3';
  snowTop(paint);
  snowTop(glass);

  const trim = detail(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }), { kind: 'plastic', scale: 3, amount: 0.7 });
  const lights = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.2, metalness: 0.1 });
  lights.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * mix(0.18, 3.0, uNight);');
  };
  lights.customProgramCacheKey = () => 'kta-carlights-1';
  const wheels = trim.clone();
  wheels.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aHub;\nattribute float aSpin;')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ float k = aSpin * (aHub.x > 5.0 ? ${CRANK.toFixed(2)} : 1.0), c = cos(k), s = sin(k); objectNormal.yz = vec2(objectNormal.y * c - objectNormal.z * s, objectNormal.y * s + objectNormal.z * c); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float k = aSpin * (aHub.x > 5.0 ? ${CRANK.toFixed(2)} : 1.0), c = cos(k), s = sin(k); vec2 h = vec2(aHub.x > 5.0 ? aHub.x - ${CRANK_HUB.toFixed(1)} : aHub.x, aHub.y), d = transformed.yz - h; transformed.yz = h + vec2(d.x * c - d.y * s, d.x * s + d.y * c); }`);
  };
  wheels.customProgramCacheKey = () => 'kta-wheels-2';
  detail(wheels, { kind: 'plastic', scale: 4 });
  // Two-wheelers: the same shaders, sampling the atlas; body paint gets its own flake texture.
  const bpt = bikePaintTex();
  bpt.repeat.set(2, 2);
  const bike = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: bpt, roughness: 0.38, metalness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
    glass,
    trim: useAtlas(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide }), 'trim'),
    lights: lights.clone(),
    wheels: wheels.clone(),
  };
  bike.lights.onBeforeCompile = (sh, r) => {
    lights.onBeforeCompile(sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('totalEmissiveRadiance += vColor.rgb', 'totalEmissiveRadiance += diffuseColor.rgb');
  };
  useAtlas(bike.lights, 'lights');
  bike.wheels.onBeforeCompile = wheels.onBeforeCompile;
  useAtlas(bike.wheels, 'wheels');
  return { paint, glass, trim, lights, wheels, bike };
}

export interface CarLods {
  near: CarPart[];
  far: CarPart[];
  /** Trucks: the drop-side one, drawn for those of route 1. */
  open?: { near: CarPart[]; far: CarPart[] };
}

let cache: Map<CarType, CarLods> | null = null;
let MATS: ReturnType<typeof materials> | null = null;
let MODELS: VehicleModels | null = null;
const mats = (night: { value: number }) => (MATS ??= materials(night));

/** Loads the model-based vehicles (call before carParts); types without a model stay procedural. */
export async function loadCarModels(renderer: THREE.WebGLRenderer, night: { value: number }, go: Promise<unknown> = Promise.resolve()) {
  void fetch(packed('models/vehicles.glb')).then((r) => r.arrayBuffer()).catch(() => undefined); // (on its way; the browser keeps it)
  await go;
  MODELS = await loadVehicleModels(renderer, night, mats(night).glass);
  cache = null;
  return MODELS;
}

/** Geometry + materials for every vehicle type, near and far detail (built once). */
export function carParts(night: { value: number }): Map<CarType, CarLods> {
  if (cache) return cache;
  const m = mats(night);
  cache = new Map();
  for (const t of CAR_TYPES) {
    const model = MODELS?.lods.get(t);
    if (model && model.near.length) {
      cache.set(t, model);
      continue;
    }
    cache.set(t, { near: build(t, m, false), far: build(t, m, true) });
  }
  return cache;
}

function build(t: CarType, mats: ReturnType<typeof materials>, low: boolean): CarPart[] {
  LOW = low;
  WHEELS = [];
  {
    const two = t === 'scooter' || t === 'motorbike' || t === 'bicycle' || t === 'ttareungi';
    TEXMODE = two;
    if (two) mats = { ...mats, ...mats.bike };
    const g = two ? twoWheeler(t) : t === 'truck' ? truck() : t === 'bus' ? bus() : passenger(SPECS[t === 'taxi' ? 'sedan' : (t as PassengerType)], t === 'taxi');
    const parts: CarPart[] = [];
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material, tint: boolean, shadow: boolean) => {
      if (!list.length) return;
      const m = mergeGeometries(list.map(plain))!;
      m.computeBoundingSphere();
      parts.push({ geo: m, mat, tint, shadow });
    };
    add(g.paint, mats.paint, true, true);
    add(g.glass, mats.glass, false, false);
    add(g.trim, mats.trim, false, true);
    add(g.lights, mats.lights, false, false);
    if (WHEELS.length) {
      const m = mergeGeometries(WHEELS.map((w) => (w.index ? w.toNonIndexed() : w)))!;
      m.computeBoundingSphere();
      parts.push({ geo: m, mat: mats.wheels, tint: false, shadow: true, spin: true });
    }
    LOW = false;
    TEXMODE = false;
    return parts;
  }
}

/**
 * Private-car paint by real share: Axalta's colour report for cars sold in Korea in 2024 -
 * white 33 %, grey 26 %, black 14 %, blue 10 %, red 5 %, green 4 %, silver 3 %, the rest
 * (beige, brown, orange...) 5 %. Each bucket has a few real shades (pearl/solid white,
 * gunmetal to light grey, navy-heavy blues...).
 */
export const PAINT_SHARE: [number, number[]][] = [
  [33, [0xf2f2f0, 0xeeeeea, 0xe6e6e1, 0xf4f3ee]],
  [26, [0x8a8f95, 0x6f747a, 0x5a5f65, 0x4a4e54, 0x9da1a6, 0x3b4048]],
  [14, [0x1b1c1e, 0x161718, 0x222326]],
  [10, [0x1f3556, 0x243f6b, 0x2c4f86, 0x3a5f8f]],
  [5, [0x6a1e22, 0x7d1d23, 0x8c2a2a]],
  [4, [0x2f4b3a, 0x3d5a45, 0x4e5f4a]],
  [3, [0xb9bdc1, 0xc4c7ca]],
  [5, [0xc8c3b8, 0x8a7560, 0x5b4636, 0xb86a2e]],
];
/** 도토리택시 (fictional company): deep olive body. */
export const DOTORI_OLIVE = 0x4b5e34;
const SHARE_SUM = PAINT_SHARE.reduce((a, [w]) => a + w, 0);
/**
 * Seoul taxis: orange (서울 브랜드택시 꽃담황토색) and white/silver, a few black deluxe (모범), and
 * the fictional 도토리택시's own deep olive (docs/brand-bible.md; the cab one hails, sim/taxi.ts).
 */
export const TAXI_SHARE: [number, number[]][] = [
  [38, [0xe8913a]],
  [36, [0xf2f2f0, 0xd9dcdf]],
  [11, [0x1b1c1e]],
  [15, [DOTORI_OLIVE]],
];

const weighted = (tab: [number, number[]][], sum: number, u: number, v: number) => {
  let x = u * sum;
  for (const [w, shades] of tab) {
    if (x < w) return shades[Math.min(shades.length - 1, Math.floor(v * shades.length))];
    x -= w;
  }
  return tab[0][1][0];
};

/** Of a 1-tonne truck with the paint number `h`: 1 a drop-side bed, undefined a box. Seven in ten are drop-sides, the blue ones all. */
export const bedOf = (h: number) => ((((h * 0.6180339887) % 1) + 1) % 1 >= 0.62 || (((h * 0.3819660113 + 0.17) % 1) + 1) % 1 < 0.52 ? 1 : undefined);

/** Paint colour for a vehicle from a stable hash (buses get theirs from their route, see busRoutes.ts). */
export function paintFor(type: CarType, h: number) {
  const u = (((h * 0.6180339887) % 1) + 1) % 1;
  const v = (((h * 0.7548776662 + 0.31) % 1) + 1) % 1;
  if (type === 'taxi') return weighted(TAXI_SHARE, 100, u, v);
  // Two-wheelers: delivery scooters mostly white/black/grey, bikes brighter; 또롱이 is always the same.
  if (type === 'ttareungi') return 0xe4e8e6;
  if (type === 'scooter') return weighted([[34, [0xf0f0ee, 0xe4e4e0]], [30, [0x1a1b1d, 0x222326]], [20, [0x6f747a, 0x8a8f95]], [9, [0xb01e28]], [7, [0x1f4fa0]]], 100, u, v);
  if (type === 'motorbike') return weighted([[30, [0x1a1b1d]], [20, [0xe9e9e6]], [18, [0xc0202a]], [16, [0x1f4fa0, 0x2a5fb8]], [16, [0x55595e, 0x2f6b3a]]], 100, u, v);
  if (type === 'bicycle') return weighted([[30, [0x1a1b1d]], [22, [0xe9e9e6]], [14, [0x8a8f95]], [12, [0x2a5fb8]], [12, [0xc0202a]], [10, [0x2f6b3a, 0xd8a21e]]], 100, u, v);
  // (a truck's bed: bedOf)
  if (type === 'truck') return u < 0.62 ? 0xf2f2f0 : u < 0.9 ? 0x1f4fa0 : 0x2a5fb8; // Porter/Bongo: white and the factory blue
  return weighted(PAINT_SHARE, SHARE_SUM, u, v);
}
