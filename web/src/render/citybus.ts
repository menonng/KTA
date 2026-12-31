// The city bus's outside, built here (the imported shell it replaces had 3,000 triangles, small
// windows and lamps in its picture only): an 11 m low-floor bus as Seoul runs them. A body whose
// section leans in over the sill and rounds into the roof, corners round in plan, a tall windscreen
// wrapped into them; one band of tall windows in black glass borders with a sliding sash, two doors
// of two glazed leaves, wheel arches with liners, steel wheels with ten nuts, mirrors on arms,
// wipers, lamps with their own lenses, cooling unit and tank or battery cover on the roof.
// One sheet for the whole of it: colour, and in its alpha where the route's paint goes, so it is
// drawn by the vehicles' own material (vehicleModels.ts) in one call, its doors apart for the bus
// one walks into (busshell.ts). Sizes are of the usual 11 m class; no maker's front is copied.
// Frame: +z forward, +x the driver's side, doors on -x, the ground at y = 0 (businterior.ts).
import * as THREE from 'three';
import { BUS_WINDOWS, DOORS } from './businterior';

export const BUS_AXLES = [2.42, -3.1];
const R = 0.5, ARCH = 0.61; // wheel, its arch
const Y0 = 0.34, TOP = 3.02; // skirt, roof
/** The windows' height: glass from sill to top. */
const W0 = 1.2, W1 = 2.62;
/** The doors' openings, floor sill to header. */
const D0 = 0.38, D1 = 2.54;
export const BUS_DIMS: [number, number, number] = [2.49, 3.34, 11];

type V3 = [number, number, number];
const FONT = '"Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';

// ------------------------------------------------------------------ the sheet (2048 square)
const S = 2048;
/** Areas, px: the two sides (11 x 2.8 m), the roof (11 x 2.5 m), front and rear (2.9 x 2.8 m along the skin), grilles, swatches. */
const A = { door: [0, 0, 2048, 560], drive: [0, 560, 2048, 560], roof: [0, 1120, 1536, 350], fan: [1536, 1120, 512, 350], front: [0, 1470, 512, 578], rear: [512, 1470, 512, 578] } as const;
type Area = keyof typeof A;
const SW = ['paint', 'black', 'rubber', 'steel', 'lamp', 'red', 'amber', 'white', 'mirror', 'grille', 'unit', 'tyre', 'rim', 'nut', 'under', 'orange', 'plate', 'house', 'drl', 'frame', 'hole', 'lens'] as const;
type Swatch = (typeof SW)[number];
const cellAt = (k: Swatch) => { const i = SW.indexOf(k); return [1024 + (i % 8) * 128, 1470 + Math.floor(i / 8) * 144, 128, 144] as const; };
const uvArea = (a: Area, u: number, v: number): [number, number] => { const [x, y, w, h] = A[a]; return [(x + 1 + Math.min(1, Math.max(0, u)) * (w - 2)) / S, 1 - (y + 1 + (1 - Math.min(1, Math.max(0, v))) * (h - 2)) / S]; };
const uvCell = (k: Swatch, u: number, v: number): [number, number] => { const [x, y, w, h] = cellAt(k); return [(x + 3 + u * (w - 6)) / S, 1 - (y + 3 + (1 - v) * (h - 6)) / S]; };

let sheet: THREE.DataTexture | null = null;
/** Colour with the paint's share in the alpha (put together as bytes: a canvas would lose the colour where alpha is 0). */
export function busSheet(): THREE.DataTexture {
  if (sheet) return sheet;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true })!; };
  let seed = 4177;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const g = mk(), m = mk();
  m.fillStyle = '#000';
  m.fillRect(0, 0, S, S);
  const rect = (x: number, y: number, w: number, h: number, col: string, paint = 0) => {
    g.fillStyle = col; g.fillRect(x, y, w, h);
    const v = Math.round(paint * 255); m.fillStyle = `rgb(${v},${v},${v})`; m.fillRect(x, y, w, h);
  };
  const seam = (x: number, y: number, w: number, h: number) => { g.fillStyle = 'rgba(20,22,24,0.55)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + (w < h ? w : 0), y + (w < h ? 0 : h), w < h ? 1 : w, w < h ? h : 1); };
  const text = (s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = 'center', max?: number) => { g.font = `bold ${px}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, max); };
  const dust = (x: number, y: number, w: number, h: number, n: number) => {
    // road dirt thrown up from below, streaks down from the seams
    const k = g.createLinearGradient(0, y + h, 0, y + h * 0.55);
    k.addColorStop(0, 'rgba(70,64,56,0.42)'); k.addColorStop(1, 'rgba(70,64,56,0)');
    g.fillStyle = k; g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = `rgba(60,56,50,${0.03 + rnd() * 0.05})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 2, 8 + rnd() * 46); }
  };
  // ---- the sides
  for (const side of ['door', 'drive'] as const) {
    const [ax, ay, aw, ah] = A[side], X = (z: number) => ax + (side === 'door' ? (z + 5.5) / 11 : (5.5 - z) / 11) * aw, Y = (y: number) => ay + (1 - (y - 0.3) / 2.8) * ah, M = aw / 11;
    const box = (z0: number, z1: number, y0: number, y1: number, col: string, paint = 0) => rect(Math.min(X(z0), X(z1)), Y(y1), Math.abs(z1 - z0) * M, Y(y0) - Y(y1), col, paint);
    box(-5.5, 5.5, 0.3, 3.1, '#efefef', 1);
    // the glazed band, black from the first window to the last
    box(-5.28, side === 'door' ? 4.72 : 4.9, W0 - 0.07, W1 + 0.05, '#0d0f11');
    for (const z of [-5.3, -4.0, -2.52, -1.06, 0.38, 1.83, 3.28]) seam(X(z), Y(W0 - 0.09), 2, Y(0.42) - Y(W0 - 0.09));
    seam(ax, Y(0.62), aw, 2); seam(ax, Y(W1 + 0.09), aw, 2); seam(ax, Y(0.42), aw, 2);
    // rub rail
    box(-5.4, 5.2, 0.585, 0.635, '#24272a');
    if (side === 'drive') {
      // engine bay grille, charging or filler flap, the poster frame under the windows
      box(-5.15, -4.05, 0.68, 1.06, '#17191b');
      for (let k = 0; k < 9; k++) { g.fillStyle = '#34383c'; g.fillRect(X(-4.07), Y(1.045 - k * 0.042), M * 1.06, 3); }
      const [px, pw] = [X(1.5), 3.6 * M]; rect(px, Y(1.09), pw, Y(0.67) - Y(1.09), '#c9ccce');
      const grd = g.createLinearGradient(px, 0, px + pw, 0); grd.addColorStop(0, '#13456b'); grd.addColorStop(1, '#2c8ba0');
      g.fillStyle = grd; g.fillRect(px + 4, Y(1.09) + 4, pw - 8, Y(0.67) - Y(1.09) - 8);
      text('오늘 저녁은 집밥', px + 210, Y(0.92), 38, '#f7f3e4', 'center', 380); text('한솥국밥 · 반찬 정기배송', px + 520, Y(0.92), 22, '#d9efe9', 'center', 280); text('첫 주문 반값', px + 210, Y(0.76), 20, '#ffd98a', 'center', 300);
      seam(X(4.9), Y(1.1), 2, 80);
    } else {
      // the list of stops, black on white, and the small marks by the doors
      rect(X(-0.92), Y(1.08), 2.55 * M, Y(0.68) - Y(1.08), '#f1f2ef');
      for (let c = 0; c < 17; c++) { g.fillStyle = c === 8 ? '#1f4f9c' : '#2a2d30'; const x = X(-0.92) + 12 + c * 27; if (c === 8) g.fillRect(x - 4, Y(1.08) + 6, 22, Y(0.68) - Y(1.08) - 12); else for (let r = 0; r < 5 - (c % 3 === 1 ? 1 : 0); r++) { g.fillRect(x, Y(1.08) + 10 + r * 13, 12, 9); g.fillStyle = '#f1f2ef'; g.fillRect(x + 3, Y(1.08) + 13 + r * 13, 5, 2); g.fillStyle = '#2a2d30'; } }
      text('타는 곳', X(4.86), Y(1.02), 15, '#fff'); text('내리는 곳', X(-2.62), Y(1.02), 15, '#fff', 'center', 52);
    }
    text('CCTV 녹화 중', X(side === 'door' ? -5.0 : 5.0), Y(0.98), 13, '#e8e8e4');
    dust(ax, Y(1.15), aw, Y(0.3) - Y(1.15), 420);
  }
  // ---- the roof
  { const [x, y, w, h] = A.roof; rect(x, y, w, h, '#f0f0f0', 1); for (let k = 1; k < 9; k++) seam(x + (k * w) / 9, y, 2, h); dust(x, y, w, h, 600); }
  { const [x, y, w, h] = A.fan; rect(x, y, w, h, '#d9dbda');
    for (let k = 0; k < 2; k++) { const cx = x + 128 + k * 256, cy = y + h / 2; g.fillStyle = '#17191b'; g.beginPath(); g.arc(cx, cy, 104, 0, 7); g.fill(); g.strokeStyle = '#8b9094'; g.lineWidth = 3; for (let r = 18; r < 104; r += 14) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a * 1.047) * 104, cy + Math.sin(a * 1.047) * 104); g.stroke(); } }
  }
  // ---- front and rear
  for (const e of ['front', 'rear'] as const) {
    const [ax, ay, aw, ah] = A[e], X = (s: number) => ax + (0.5 + s / 2.9) * aw, Y = (y: number) => ay + (1 - (y - 0.3) / 2.8) * ah, box = (a: number, b: number, y0: number, y1: number, col: string, paint = 0) => rect(X(a), Y(y1), X(b) - X(a), Y(y0) - Y(y1), col, paint);
    rect(ax, ay, aw, ah, '#efefef', 1);
    if (e === 'front') {
      box(-1.3, 1.3, 0.93, 2.96, '#0c0e10');
      box(-0.62, 0.62, 0.72, 0.88, '#101214'); for (let k = 0; k < 4; k++) { g.fillStyle = '#5a6066'; g.fillRect(X(-0.6), Y(0.86 - k * 0.036), X(0.6) - X(-0.6), 2); }
      box(-1.45, 1.45, 0.3, 0.47, '#1a1c1e'); seam(ax, Y(0.5), aw, 2); seam(ax, Y(0.69), aw, 1);
    } else {
      box(-1.02, 1.02, 1.56, 2.6, '#0c0e10');
      box(-0.98, 0.98, 0.72, 1.4, '#14171a'); for (let k = 0; k < 15; k++) { g.fillStyle = '#383d41'; g.fillRect(X(-0.95), Y(1.37 - k * 0.043), X(0.95) - X(-0.95), 4); }
      box(-1.45, 1.45, 0.3, 0.46, '#1a1c1e'); box(-1.0, 1.0, 1.41, 1.44, '#24272a');
      text('무리한 끼어들기는 위험합니다', X(0), Y(1.49), 13, '#fff'); seam(X(-1.03), Y(1.45), 2, Y(0.5) - Y(1.45)); seam(X(1.03), Y(1.45), 2, Y(0.5) - Y(1.45));
    }
    dust(ax, ay + ah * 0.5, aw, ah * 0.5, 160);
  }
  // ---- swatches
  const fill: Record<Swatch, string> = { paint: '#efefef', black: '#121416', rubber: '#1b1c1e', steel: '#8f9498', lamp: '#f7f8fa', red: '#a5140f', amber: '#e07a12', white: '#e6e8ea', mirror: '#aeb8c0', grille: '#17191b', unit: '#dcdedd', tyre: '#1c1c1d', rim: '#8d9194', nut: '#a9adb0', under: '#141516', orange: '#e2661c', plate: '#e9b91d', house: '#1d2024', drl: '#ffffff', frame: '#26292c', hole: '#0b0c0d', lens: '#cfd6da' };
  for (const k of SW) {
    const [x, y, w, h] = cellAt(k);
    rect(x, y, w, h, fill[k], k === 'paint' ? 1 : 0);
    for (let i = 0; i < 240; i++) { const v = rnd() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.02 + rnd() * 0.05})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
    if (k === 'lamp') { // a projector in its dark housing
      rect(x, y, w, h, '#15181b'); const q = g.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, 54); q.addColorStop(0, '#fff'); q.addColorStop(0.62, '#f1f4f8'); q.addColorStop(0.7, '#6d747a'); q.addColorStop(0.86, '#c6ccd0'); q.addColorStop(1, '#15181b'); g.fillStyle = q; g.fillRect(x, y, w, h);
    } else if (k === 'red' || k === 'amber') for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { g.fillStyle = k === 'red' ? '#ff4a38' : '#ffb347'; g.beginPath(); g.arc(x + 14 + i * 20, y + 13 + j * 20, 7, 0, 7); g.fill(); }
    else if (k === 'plate') { g.strokeStyle = '#2a2410'; g.lineWidth = 4; g.strokeRect(x + 5, y + 5, w - 10, h - 10); text('서울 70', x + 64, y + 46, 27, '#1c1a10'); text('바 3172', x + 64, y + 96, 32, '#1c1a10'); }
    else if (k === 'rim' || k === 'steel') for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(52,44,36,${0.05 + rnd() * 0.12})`; g.fillRect(x + rnd() * w, y + rnd() * h, 3 + rnd() * 14, 1 + rnd() * 4); }
    else if (k === 'tyre') for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y + i * 12, w, 2); }
  }
  const c = g.getImageData(0, 0, S, S).data, a = m.getImageData(0, 0, S, S).data, px = new Uint8Array(S * S * 4);
  // (rows from the bottom up, as three.js flips a canvas's)
  for (let y = 0; y < S; y++) for (let x = 0, i = y * S * 4, o = (S - 1 - y) * S * 4; x < S; x++, i += 4, o += 4) { px[o] = c[i]; px[o + 1] = c[i + 1]; px[o + 2] = c[i + 2]; px[o + 3] = a[i]; }
  const t = (sheet = new THREE.DataTexture(px, S, S, THREE.RGBAFormat));
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => { (t.image as { data: unknown }).data = null; t.onUpdate = null!; };
  return t;
}

// ------------------------------------------------------------------ the skin
const round = (t: number) => 1 - Math.sqrt(Math.max(0, 1 - t * t));
/** Half width at height y. */
const half = (y: number) => (y < 0.5 ? 1.245 - 0.12 * (0.5 - y) : y < W0 ? 1.245 : y < W1 ? 1.245 - (0.04 * (y - W0)) / (W1 - W0) : 1.205 - 0.5 * round((y - W1) / (TOP - W1)));
const noseZ = (y: number) => (y < 1 ? 5.5 - 0.05 * Math.max(0, (0.6 - y) / 0.3) : y < 2.74 ? 5.5 - 0.2 * ((y - 1) / 1.74) ** 1.4 : 5.3 - 0.42 * round((y - 2.74) / (TOP - 2.74)));
const tailZ = (y: number) => -(y < 2.62 ? 5.5 - 0.03 * (y / 2.62) : 5.47 - 0.25 * round((y - 2.62) / (TOP - 2.62)));
const CR = { front: 0.44, rear: 0.24 }, BOW = { front: 0.09, rear: 0.03 };
/** Where the straight side ends at height y. */
const sideEnd = (e: 'front' | 'rear', y: number) => (e === 'front' ? noseZ(y) - BOW.front - CR.front : tailZ(y) + BOW.rear + CR.rear);
/** Length along the skin from the middle to the side, m. */
const span = (e: 'front' | 'rear', y: number) => half(y) - CR[e] + (Math.PI / 2) * CR[e];
/** A point of the front or the rear, s metres along the skin from the middle (+ to the driver's side). */
function endPoint(e: 'front' | 'rear', s: number, y: number): V3 {
  const r = CR[e], flat = half(y) - r, a = Math.abs(s), g = Math.sign(s) || 1, d = e === 'front' ? 1 : -1, z0 = e === 'front' ? noseZ(y) : tailZ(y);
  if (a <= flat) return [s, y, z0 - d * BOW[e] * (a / flat) ** 2];
  const t = Math.min(Math.PI / 2, (a - flat) / r);
  return [g * (flat + Math.sin(t) * r), y, z0 - d * (BOW[e] + (1 - Math.cos(t)) * r)];
}

export class BusGeo {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; mat: number[] = []; hub: number[] = []; idx: number[] = [];
  em = 0; metal = 0; hubAt: [number, number] = [0, 0];
  vert(p: V3, n: V3, u: [number, number]) { this.pos.push(...p); this.nrm.push(...n); this.uv.push(...u); this.mat.push(this.em, this.metal); this.hub.push(...this.hubAt); return this.pos.length / 3 - 1; }
  /** Four corners counter-clockwise from outside; normals per corner, or the face's. */
  quad(P: V3[], U: [number, number][], N?: V3[]) {
    const [a, b, , d] = P, c = P[2], x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n);
    if (l < 1e-7) return;
    const f = n.map((v) => v / l) as V3, k = P.map((p, i) => this.vert(p, N ? N[i] : f, U[i]));
    this.idx.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
  /** A box turned by yaw, its faces on a swatch; `bev`: its top drawn in by so much. */
  box(c: V3, s: V3, k: Swatch, bev = 0, yaw = 0, top?: Swatch) {
    const [hx, hy, hz] = s.map((v) => v / 2), co = Math.cos(yaw), si = Math.sin(yaw);
    const p = (x: number, y: number, z: number): V3 => { const q = y > 0 ? bev : 0, X = x * (hx - q), Z = z * (hz - q); return [c[0] + X * co + Z * si, c[1] + y * hy, c[2] - X * si + Z * co]; };
    const f = (q: V3[], w = k) => this.quad(q, [uvCell(w, 0, 0), uvCell(w, 1, 0), uvCell(w, 1, 1), uvCell(w, 0, 1)]);
    f([p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)]); f([p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)]);
    f([p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1)]); f([p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)]);
    f([p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)], top ?? k); f([p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)]);
  }
  /** A bar from a to b, square. */
  bar(a: V3, b: V3, r: number, k: Swatch) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0);
    const x = u.clone().cross(d).normalize().multiplyScalar(r), y = d.clone().cross(x).normalize().multiplyScalar(r), at = (p: V3, i: number, j: number): V3 => [p[0] + x.x * i + y.x * j, p[1] + x.y * i + y.y * j, p[2] + x.z * i + y.z * j];
    for (const [i, j, m, n] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.quad([at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j)], [uvCell(k, 0, 0), uvCell(k, 1, 0), uvCell(k, 1, 1), uvCell(k, 0, 1)]);
  }
  /** Take in a three.js geometry on a swatch. */
  add(g: THREE.BufferGeometry, k: Swatch) {
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), b = this.pos.length / 3;
    for (let i = 0; i < P.count; i++) this.vert([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], uvCell(k, Math.min(1, Math.max(0, U.getX(i))), Math.min(1, Math.max(0, U.getY(i)))));
    if (g.index) for (const i of g.index.array) this.idx.push(b + i); else for (let i = 0; i < P.count; i++) this.idx.push(b + i);
  }
  geometry(spin = false) {
    const g = new THREE.BufferGeometry(), a = (n: string, v: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, s));
    a('position', this.pos, 3); a('normal', this.nrm, 3); a('uv', this.uv, 2); a('aMat', this.mat, 2);
    if (spin) a('aHub', this.hub, 2);
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

const normal = (f: (a: number, b: number) => V3, a: number, b: number, turn: number): V3 => {
  const e = 0.004, p = f(a - e, b), q = f(a + e, b), r = f(a, b - e), s = f(a, b + e), x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [s[0] - r[0], s[1] - r[1], s[2] - r[2]];
  const n: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1;
  return n.map((v) => (v * turn) / l) as V3;
};

/** The rear half of the skin's cells: whether a hole goes there. */
const holes = (side: number): [number, number, number, number][] => {
  const out: [number, number, number, number][] = [];
  for (const [a, b] of BUS_WINDOWS) if (!(side < 0 && DOORS.some(([c, d]) => a < d && b > c))) out.push([a, b, W0, W1]);
  if (side < 0) for (const [a, b] of DOORS) out.push([a, b, D0, D1]);
  return out;
};
const SCREEN = { s: 1.2, y0: 1.0, y1: 2.9 }, REARWIN = { s: 0.95, y0: 1.62, y1: 2.54 };

export interface BusPieces { body: BusGeo; glass: BusGeo; leaves: { body: BusGeo; glass: BusGeo }[] }

/** The bus without its wheels. `near`: with the small parts. */
export function busPieces(near: boolean): BusPieces {
  const B = new BusGeo(), GL = new BusGeo();
  const cuts = (...v: number[]) => [...new Set(v.map((q) => +q.toFixed(4)))].sort((a, b) => a - b);
  const roofY = near ? [2.72, 2.8, 2.88, 2.94, 2.985, 3.01, TOP] : [2.8, 2.94, TOP];
  // (the same heights all round, so that the corners join without a crack)
  const ys = cuts(Y0, D0, 0.5, 0.62, 1.0, W0, 1.6, REARWIN.y0, 2.2, D1, W1, SCREEN.y1, ...roofY);
  /** The skin's lower edge at z, of the cell about zm (upright at the arch's ends). */
  const archY = (z: number, zm: number) => { for (const a of BUS_AXLES) if (Math.abs(zm - a) < ARCH) return R + Math.sqrt(Math.max(0, ARCH * ARCH - (z - a) * (z - a))); return Y0; };
  // ---- the sides
  for (const side of [-1, 1]) {
    const H = holes(side), area: Area = side < 0 ? 'door' : 'drive', zs = [...H.flatMap(([a, b]) => [a, b])];
    for (const a of BUS_AXLES) for (let k = 0, n = near ? 14 : 6; k <= n; k++) zs.push(a - ARCH * Math.cos((Math.PI * k) / n));
    const Z = [-9, ...cuts(...zs).filter((z) => z > -5.18 && z < 4.93), 9]; // (the ends follow the corners)
    const f = (z: number, y: number): V3 => { const q = z < -8 ? sideEnd('rear', y) : z > 8 ? sideEnd('front', y) : z; return [side * half(y), y, q]; };
    const uv = (p: V3) => uvArea(area, side < 0 ? (p[2] + 5.5) / 11 : (5.5 - p[2]) / 11, (p[1] - 0.3) / 2.8);
    const nrm = (y: number): V3 => { const e = 0.004, d = (half(Math.min(TOP, y + e)) - half(y - e)) / (2 * e), l = Math.hypot(1, d); return [side / l, -d / l, 0]; };
    for (let i = 0; i + 1 < Z.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const zm = (Math.max(-5.3, Z[i]) + Math.min(5.2, Z[i + 1])) / 2, ym = (ys[j] + ys[j + 1]) / 2;
      if (H.some(([a, b, c, d]) => zm > a && zm < b && ym > c && ym < d)) continue;
      const lo = (z: number, y: number) => Math.max(y, archY(z, zm));
      const [a, b] = side < 0 ? [Z[i], Z[i + 1]] : [Z[i + 1], Z[i]], y = [lo(a, ys[j]), lo(b, ys[j]), lo(b, ys[j + 1]), lo(a, ys[j + 1])];
      if (y[3] - y[0] < 1e-4 && y[2] - y[1] < 1e-4) continue;
      const P = [f(a, y[0]), f(b, y[1]), f(b, y[2]), f(a, y[3])];
      B.quad(P, P.map(uv), y.map(nrm));
    }
    // the panes, a little behind the skin; borders of rubber and the sliding sash over them
    for (const [a, b, c, d] of H) {
      if (c === D0) continue;
      const at = (z: number, y: number, o: number): V3 => [side * (half(y) - o), y, z], [p, q] = side < 0 ? [a, b] : [b, a];
      GL.quad([at(p, c, 0.012), at(q, c, 0.012), at(q, d, 0.012), at(p, d, 0.012)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      if (!near) continue;
      for (const y of [c + 0.012, d - 0.012]) B.bar(at(a, y, 0.012), at(b, y, 0.012), 0.014, 'rubber');
      for (const z of [a + 0.012, b - 0.012]) B.bar(at(z, c, 0.012), at(z, d, 0.012), 0.014, 'rubber');
      B.bar(at(a, 2.16, 0.014), at(b, 2.16, 0.014), 0.013, 'frame');
      B.bar(at((a + b) / 2, 2.16, 0.014), at((a + b) / 2, d, 0.014), 0.011, 'frame');
      B.box([side * (half(2.2) + 0.002), 2.2, (a + b) / 2 + 0.05], [0.012, 0.03, 0.06], 'steel');
    }
    // arches: a lip and the liner within
    for (const a of BUS_AXLES) {
      const n = near ? 16 : 8, w = 0.62;
      for (let k = 0; k < n; k++) {
        const t = [(Math.PI * k) / n, (Math.PI * (k + 1)) / n], q = (v: number, r: number, x: number): V3 => [side * x, R + Math.sin(v) * r, a + Math.cos(v) * r];
        // (up to the skin's thickness round, further in no higher than the housing in the saloon)
        const U = [uvCell('under', 0, 0), uvCell('under', 1, 0), uvCell('under', 1, 1), uvCell('under', 0, 1)], low = (p: V3): V3 => [p[0], Math.min(p[1], 1.01), p[2]];
        const o = t.map((v) => q(v, ARCH, 1.24)), m = t.map((v) => q(v, ARCH, 1.185)), c = m.map(low), e = t.map((v) => low(q(v, ARCH, 1.24 - w))), g = e.map((p): V3 => [p[0], Y0, p[2]]);
        for (const P of [[o[0], o[1], m[1], m[0]], [m[0], m[1], c[1], c[0]], [c[0], c[1], e[1], e[0]], [e[0], e[1], g[1], g[0]]]) B.quad(side < 0 ? P : P.reverse(), U);
        const L = [q(t[0], ARCH - 0.005, 1.258), q(t[0], ARCH + 0.045, 1.25), q(t[1], ARCH + 0.045, 1.25), q(t[1], ARCH - 0.005, 1.258)];
        B.quad(side > 0 ? L : L.reverse(), [uvCell('rubber', 0, 0), uvCell('rubber', 1, 0), uvCell('rubber', 1, 1), uvCell('rubber', 0, 1)]);
      }
    }
    // (the arch's upright ends below the axle)
    for (const a of BUS_AXLES) for (const e of [-1, 1]) {
      B.box([side * 1.24, (Y0 + R) / 2, a + e * (ARCH + 0.02)], [0.03, R - Y0, 0.045], 'rubber');
      B.box([side * 0.93, (Y0 + R) / 2, a + e * (ARCH + 0.004)], [0.6, R - Y0, 0.008], 'under');
    }
    // side lamps: small amber ones along the skirt, the indicator behind the front wheel
    if (near) for (const z of [-4.9, -1.6, 0.6, 3.25]) { B.em = 0.35; B.box([side * 1.246, 0.53, z], [0.02, 0.035, 0.1], 'amber'); B.em = 0; }
  }
  // ---- front and rear, their panes, what is set on them
  for (const e of ['front', 'rear'] as const) {
    const W = e === 'front' ? SCREEN : REARWIN, turn = e === 'front' ? 1 : -1, n = near ? 9 : 4;
    const S0: number[] = [-9]; for (let k = 1; k < 2 * n; k++) S0.push(((k - n) / n) * W.s); S0.push(9); if (!S0.includes(-W.s)) S0.splice(1, 0, -W.s, -W.s - 0.12); S0.push(W.s, W.s + 0.12); S0.sort((a, b) => a - b);
    const sAt = (s: number, y: number) => Math.sign(s) * Math.min(Math.abs(s), span(e, y)), f = (s: number, y: number) => endPoint(e, sAt(s, y), y);
    const uv = (s: number, y: number) => uvArea(e, 0.5 + (turn * sAt(s, y)) / 2.9, (y - 0.3) / 2.8);
    // (seen from the front the driver's side is on the left, from behind on the right: `turn` winds the cells outward)
    const put = (G: BusGeo, a: number, b: number, y0: number, y1: number, off: number, map: (s: number, y: number) => [number, number]) => {
      const [p, q] = turn > 0 ? [b, a] : [a, b], C: [number, number][] = turn > 0 ? [[a, y0], [b, y0], [b, y1], [a, y1]] : [[p, y0], [q, y0], [q, y1], [p, y1]];
      const K: [number, number][] = turn > 0 ? C : [C[1], C[0], C[3], C[2]];
      const N = K.map(([s, y]) => { const t = Math.sign(s) * Math.min(Math.abs(s), span(e, y) - 0.01); return normal((u, v) => endPoint(e, u, v), t, Math.min(TOP - 0.006, y), turn); });
      const P = K.map(([s, y], i): V3 => { const v = f(s, y); return [v[0] + N[i][0] * off, v[1] + N[i][1] * off, v[2] + N[i][2] * off]; });
      G.quad(P, K.map(([s, y]) => map(s, y)), N);
    };
    for (let i = 0; i + 1 < S0.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const a = S0[i], b = S0[i + 1], sm = (Math.max(-1.45, a) + Math.min(1.45, b)) / 2, ym = (ys[j] + ys[j + 1]) / 2;
      if (Math.abs(sm) < W.s && ym > W.y0 && ym < W.y1) put(GL, a, b, ys[j], ys[j + 1], -0.012, (s, y) => [s, y]);
      else put(B, a, b, ys[j], ys[j + 1], 0, uv);
    }
    /** A sheet on the skin, in steps so that it bends round the corner. */
    const patch = (a: number, b: number, y0: number, y1: number, k: Swatch, em = 0, off = 0.006) => { const m = near ? Math.max(1, Math.round((b - a) / 0.09)) : 1; B.em = em; for (let i = 0; i < m; i++) put(B, a + ((b - a) * i) / m, a + ((b - a) * (i + 1)) / m, y0, y1, off, (s, y) => uvCell(k, turn > 0 ? (s - a) / (b - a) : (b - s) / (b - a), (y - y0) / (y1 - y0))); B.em = 0; };
    if (e === 'front') {
      for (const g of [-1, 1]) {
        const p = (a: number, b: number) => (g > 0 ? [a, b] : [-b, -a]) as [number, number];
        patch(...p(0.68, 1.3), 0.64, 0.9, 'house');
        patch(...p(0.71, 0.92), 0.66, 0.88, 'lamp', 1, 0.012); patch(...p(0.93, 1.13), 0.66, 0.88, 'lamp', 0.8, 0.012);
        patch(...p(1.15, 1.28), 0.66, 0.88, 'amber', 0.12, 0.012); patch(...p(0.69, 1.28), 0.892, 0.912, 'drl', 0.9, 0.012);
        patch(...p(0.95, 1.12), 0.36, 0.45, 'lamp', 0.25, 0.008);
        // corner markers over the screen
        patch(...p(1.02, 1.12), 2.93, 2.96, 'amber', 0.5, 0.01);
        // mirrors: an arm from the roof's corner, the tall glass and the round one under it
        if (near) {
          B.bar([g * 1.08, 2.84, 5.0], [g * 1.33, 2.8, 5.42], 0.018, 'black'); B.bar([g * 1.33, 2.8, 5.42], [g * 1.38, 2.56, 5.46], 0.018, 'black');
          B.box([g * 1.38, 2.32, 5.46], [0.22, 0.46, 0.09], 'black', 0.012, g * 0.18); B.box([g * 1.38, 1.98, 5.46], [0.2, 0.18, 0.09], 'black', 0.012, g * 0.18);
          B.metal = 1; B.box([g * 1.386, 2.32, 5.412], [0.18, 0.41, 0.008], 'mirror', 0, g * 0.18); B.box([g * 1.386, 1.98, 5.412], [0.16, 0.14, 0.008], 'mirror', 0, g * 0.18); B.metal = 0;
          // wipers
          const w = (s: number, y: number): V3 => { const q = endPoint('front', s, y); return [q[0], q[1], q[2] + 0.02]; };
          B.bar(w(g * 0.16 + 0.02, 1.0), w(g * 0.72, 1.3), 0.009, 'black'); B.bar(w(g * 0.18, 1.1), w(g * 0.98, 1.24), 0.007, 'black');
        }
      }
      patch(-0.26, 0.26, 0.5, 0.62, 'plate', 0, 0.01);
    } else {
      for (const g of [-1, 1]) {
        const p = (a: number, b: number) => (g > 0 ? [a, b] : [-b, -a]) as [number, number];
        patch(...p(1.07, 1.27), 0.76, 1.44, 'house');
        patch(...p(1.09, 1.25), 1.2, 1.42, 'red', 0.55, 0.012); patch(...p(1.09, 1.25), 1.0, 1.18, 'amber', 0.1, 0.012); patch(...p(1.09, 1.25), 0.88, 0.98, 'white', 0, 0.012); patch(...p(1.09, 1.25), 0.78, 0.87, 'red', 0.35, 0.012);
        patch(...p(1.0, 1.1), 2.7, 2.73, 'red', 0.5, 0.01);
      }
      patch(-0.3, 0.3, 2.64, 2.68, 'red', 0.4, 0.01); patch(-0.26, 0.26, 0.5, 0.62, 'plate', 0.05, 0.01);
      if (near) B.bar([0.5, 0.36, -5.3], [0.5, 0.36, -5.56], 0.035, 'steel');
    }
  }
  // ---- the roof's flat, the floor's underside
  {
    const ring: V3[] = [], n = near ? 10 : 4;
    for (let k = -n; k <= n; k++) ring.push(endPoint('front', (-k / n) * span('front', TOP), TOP));
    for (let k = -n; k <= n; k++) ring.push(endPoint('rear', (k / n) * span('rear', TOP), TOP));
    const uv = (p: V3) => uvArea('roof', (p[2] + 5.5) / 11, (p[0] + 1.25) / 2.5), c = B.vert([0, TOP + 0.02, 0], [0, 1, 0], uv([0, 0, 0])), k = ring.map((p) => B.vert(p, [0, 1, 0], uv(p)));
    for (let i = 0; i < k.length; i++) { const a = ring[i], b = ring[(i + 1) % k.length], up = a[2] * b[0] - a[0] * b[2] > 0; B.idx.push(c, ...(up ? [k[i], k[(i + 1) % k.length]] : [k[(i + 1) % k.length], k[i]])); }
    // (narrow between the wheels)
    const cut = [-5.4, ...[...BUS_AXLES].reverse().flatMap((a) => [a - ARCH, a + ARCH]), 5.25];
    for (let i = 0; i + 1 < cut.length; i++) { const w = i % 2 ? 0.62 : 1.2, [a, b] = [cut[i], cut[i + 1]]; B.quad([[-w, Y0, a], [w, Y0, a], [w, Y0, b], [-w, Y0, b]], [uvCell('under', 0, 0), uvCell('under', 1, 0), uvCell('under', 1, 1), uvCell('under', 0, 1)]); }
  }
  // ---- on the roof: the cooling unit with its fans, the cover of the tanks or batteries, a hatch
  B.box([0, 3.14, 1.55], [1.66, 0.26, 2.5], 'unit', 0.07);
  for (const z of [1.0, 2.1]) { const y = 3.274; B.quad([[-0.66, y, z + 0.42], [0.66, y, z + 0.42], [0.66, y, z - 0.42], [-0.66, y, z - 0.42]], [uvArea('fan', 0, 0), uvArea('fan', 1, 0), uvArea('fan', 1, 1), uvArea('fan', 0, 1)]); }
  B.box([0, 3.165, -2.6], [1.94, 0.3, 3.9], 'paint', 0.13);
  if (near) {
    for (const g of [-1, 1]) for (let k = 0; k < 5; k++) B.box([g * 0.935, 3.13, -4.1 + k * 0.75], [0.03, 0.1, 0.5], 'grille');
    B.box([0, 3.05, 3.75], [0.72, 0.07, 0.72], 'unit', 0.03); B.box([0.4, 3.08, 4.5], [0.12, 0.09, 0.2], 'black', 0.03);
  }
  // ---- the doors: two leaves each, a painted frame about one tall pane, a rail within
  const leaves: { body: BusGeo; glass: BusGeo }[] = [];
  for (const [a, b] of DOORS) for (const i of [0, 1]) {
    const L = new BusGeo(), G = new BusGeo(), m = (a + b) / 2, z0 = i ? m + 0.004 : a + 0.004, z1 = i ? b - 0.004 : m - 0.004, w = 0.055, X = (y: number) => -half(y) + 0.008;
    const post = (za: number, zb: number, y0: number, y1: number, k: Swatch) => {
      // (the skin's lean: in four lifts)
      const n = y1 - y0 > 0.5 ? 4 : 1;
      for (let q = 0; q < n; q++) { const c = y0 + ((y1 - y0) * q) / n, d = y0 + ((y1 - y0) * (q + 1)) / n, P = (o: number): V3[] => [[X(c) + o, c, za], [X(c) + o, c, zb], [X(d) + o, d, zb], [X(d) + o, d, za]], U = [uvCell(k, 0, 0), uvCell(k, 1, 0), uvCell(k, 1, 1), uvCell(k, 0, 1)];
        L.quad(P(0), U); const I = P(0.035); L.quad([I[1], I[0], I[3], I[2]], [uvCell('frame', 0, 0), uvCell('frame', 1, 0), uvCell('frame', 1, 1), uvCell('frame', 0, 1)]);
        const O = P(0); L.quad([O[0], O[3], I[3], I[0]], U); L.quad([O[2], O[1], I[1], I[2]], U); }
    };
    post(z0, z0 + w, D0, D1, 'paint'); post(z1 - w, z1, D0, D1, 'paint');
    post(z0 + w, z1 - w, D0, D0 + 0.13, 'paint'); post(z0 + w, z1 - w, D1 - 0.09, D1, 'paint'); post(z0 + w, z1 - w, 1.2, 1.235, 'frame');
    for (const [y0, y1] of [[D0 + 0.13, 1.2], [1.235, D1 - 0.09]]) { const P: V3[] = [[X(y0) + 0.015, y0, z0 + w], [X(y0) + 0.015, y0, z1 - w], [X(y1) + 0.015, y1, z1 - w], [X(y1) + 0.015, y1, z0 + w]]; G.quad(P, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    if (near) { const z = i ? z0 + 0.16 : z1 - 0.16; L.bar([-1.17, 0.72, z], [-1.17, 1.75, z], 0.014, 'orange'); L.box([-half(1.4) + 0.0, 1.45, i ? z0 + 0.012 : z1 - 0.012], [0.02, D1 - D0 - 0.1, 0.022], 'rubber'); }
    leaves.push({ body: L, glass: G });
  }
  return { body: B, glass: GL, leaves };
}

/** Put pieces together (indices moved on). */
export function joined(list: BusGeo[]): BusGeo {
  const o = new BusGeo();
  for (const g of list) { const b = o.pos.length / 3; for (const k of ['pos', 'nrm', 'uv', 'mat', 'hub'] as const) for (const v of g[k]) o[k].push(v); for (const i of g.idx) o.idx.push(b + i); }
  return o;
}

/** The six wheels: tyres with rounded shoulders, dished steel discs with hand holes, ten nuts round the hub; twins behind. */
export function busWheels(near: boolean): THREE.BufferGeometry {
  const B = new BusGeo(), n = near ? 30 : 12;
  for (const side of [-1, 1]) for (const [i, z] of BUS_AXLES.entries()) {
    B.hubAt = [R, z];
    const put = (g: THREE.BufferGeometry, x: number, k: Swatch) => B.add(g.rotateZ(-side * Math.PI / 2).translate(side * x, R, z), k), lathe = (p: number[][], m = n) => new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), m);
    const tyre = (x: number) => { B.metal = 0; put(lathe([[0.3, -0.135], [0.42, -0.14], [0.485, -0.12], [R, -0.08], [R, 0.08], [0.485, 0.12], [0.42, 0.14], [0.3, 0.135]]), x, 'tyre'); };
    tyre(1.09);
    if (i) tyre(0.79);
    B.metal = 0.45;
    // (a front disc stands out, a rear one lies deep with the hub coming through)
    const deep = i ? -0.05 : 0.07;
    put(lathe([[0.302, 0.12], [0.31, 0.135], [0.285, 0.13], [0.27, 0.08], [0.255, deep * 0.4], [0.2, deep], [0.0, deep]]), 1.09, 'rim');
    if (!near) continue;
    put(new THREE.CylinderGeometry(0.075, i ? 0.1 : 0.085, i ? 0.17 : 0.07, 16), 1.09 + deep + (i ? 0.085 : 0.03), 'steel');
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      B.metal = 1; B.add(new THREE.CylinderGeometry(0.012, 0.015, 0.04, 6).rotateZ(-side * Math.PI / 2).translate(side * (1.09 + deep + 0.02), R + c * 0.143, z + s * 0.143), 'nut');
      B.metal = 0; if (k < 8) { const t = (k / 8) * Math.PI * 2 + 0.2; B.add(new THREE.CircleGeometry(0.026, 12).rotateY((side * Math.PI) / 2).translate(side * (1.09 + deep * 0.72 + 0.006), R + Math.cos(t) * 0.228, z + Math.sin(t) * 0.228), 'hole'); }
    }
  }
  return B.geometry(true);
}
