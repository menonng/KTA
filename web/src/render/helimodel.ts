// Helicopters that can be flown (play/helifly.ts), built in code from photographs of the types:
//   light   a five-seat single on skids (about 11 m long, three blades of 5.35 m), a flight
//           company's sightseeing machine
//   fire    the fire service's medium twin (about 15 m long, five blades of 7.3 m, wheels on
//           sponsons): red over white over red with a gold edge, 119 and EMS on it
// The fuselage is lofted through measured sections and painted from the side on one canvas (the
// two sides side by side, so the lettering reads both ways); its windows are holes in the paint
// with tinted glass just inside, and there are seats, a panel and sticks behind them.
//
// Metres; nose along +z, the pilot's seat on the right (-x). Origin on the ground under the mast.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { padGeometry } from './terrain';

export type HeliKind = 'light' | 'fire';

export interface HeliSpec {
  name: string;
  /** Rotor radius and hub height; half length ahead of and behind the mast. */
  rotor: number;
  hub: number;
  nose: number;
  tail: number;
  /** Half width of the body with its gear. */
  half: number;
  /** The pilot's hips. */
  seat: [number, number, number];
  /** Rotor speed (rad/s). */
  omega: number;
}

export const HELI: Record<HeliKind, HeliSpec> = {
  light: { name: '한강하늘길 관광 헬기', rotor: 5.35, hub: 3.12, nose: 2.6, tail: 7.6, half: 1.1, seat: [-0.42, 1.18, 1.0], omega: 40 },
  fire: { name: '119 소방헬기', rotor: 7.3, hub: 4.42, nose: 5.3, tail: 9.0, half: 1.75, seat: [-0.55, 1.72, 3.05], omega: 31 },
};

/** A section of the hull: along, half width, bottom, top, and how square it is. */
type Sec = [z: number, w: number, y0: number, y1: number, n: number];

const LIGHT: Sec[] = [
  [2.62, 0.03, 1.16, 1.22, 2], [2.52, 0.3, 0.98, 1.42, 2], [2.3, 0.54, 0.86, 1.66, 2.1], [1.95, 0.74, 0.77, 1.95, 2.3], [1.5, 0.86, 0.72, 2.2, 2.5],
  [0.9, 0.93, 0.68, 2.38, 2.7], [0.2, 0.94, 0.66, 2.44, 2.8], [-0.5, 0.92, 0.68, 2.43, 2.8], [-1.1, 0.83, 0.78, 2.37, 2.7], [-1.7, 0.62, 0.98, 2.26, 2.5],
  [-2.3, 0.4, 1.28, 2.17, 2.3], [-3.0, 0.27, 1.52, 2.12, 2], [-4.6, 0.21, 1.68, 2.1, 2], [-6.6, 0.15, 1.8, 2.1, 2], [-7.35, 0.11, 1.86, 2.08, 2], [-7.55, 0.03, 1.94, 2.0, 2],
];
const LIGHT_COWL: Sec[] = [
  [0.75, 0.05, 2.3, 2.4, 2], [0.5, 0.3, 2.25, 2.62, 2.4], [0.1, 0.4, 2.2, 2.78, 2.6], [-0.9, 0.42, 2.1, 2.78, 2.6], [-1.7, 0.36, 2.05, 2.66, 2.4], [-2.3, 0.24, 2.0, 2.44, 2.2], [-2.75, 0.05, 2.05, 2.2, 2],
];
const FIRE: Sec[] = [
  [5.3, 0.04, 1.36, 1.44, 2], [5.12, 0.4, 1.1, 1.64, 2.1], [4.75, 0.7, 0.92, 1.86, 2.2], [4.3, 0.92, 0.82, 2.2, 2.4], [3.7, 1.06, 0.76, 2.72, 2.6],
  [3.0, 1.13, 0.74, 2.98, 2.9], [2.0, 1.15, 0.74, 3.06, 3.1], [0.5, 1.15, 0.74, 3.08, 3.1], [-0.9, 1.14, 0.76, 3.08, 3.1], [-1.7, 1.06, 0.88, 3.06, 2.9],
  [-2.5, 0.86, 1.2, 3.0, 2.6], [-3.3, 0.62, 1.62, 2.94, 2.4], [-4.2, 0.45, 1.96, 2.9, 2.2], [-6.4, 0.32, 2.2, 2.86, 2.1], [-8.2, 0.24, 2.36, 2.84, 2], [-8.9, 0.14, 2.46, 2.8, 2], [-9.05, 0.03, 2.6, 2.68, 2],
];
const FIRE_COWL: Sec[] = [
  [2.5, 0.06, 2.94, 3.02, 2], [2.1, 0.46, 2.85, 3.26, 2.3], [1.4, 0.72, 2.8, 3.6, 2.6], [0.5, 0.86, 2.75, 3.86, 2.8], [-0.6, 0.88, 2.7, 3.86, 2.8], [-1.6, 0.82, 2.65, 3.72, 2.7], [-2.6, 0.64, 2.6, 3.46, 2.5], [-3.5, 0.4, 2.6, 3.14, 2.2], [-4.1, 0.06, 2.7, 2.84, 2],
];

/** Smooth between sections (Catmull-Rom on each measure). */
function sectionAt(S: Sec[], t: number): Sec {
  const i = Math.min(S.length - 2, Math.floor(t)), f = t - i;
  const p = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]];
  return [0, 1, 2, 3, 4].map((k) => {
    const [a, b, c, d] = p.map((q) => q[k]);
    const v = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    // (no overshoot past the two it lies between)
    return k === 1 ? Math.max(0.01, v) : Math.max(Math.min(b, c) - 0.03, Math.min(Math.max(b, c) + 0.03, v));
  }) as unknown as Sec;
}

/** Side view to canvas: metres along and up. */
interface Side { z0: number; z1: number; y0: number; y1: number }
const SIDE: Record<HeliKind, Side> = { light: { z0: -7.8, z1: 2.8, y0: 0.4, y1: 3.7 }, fire: { z0: -9.4, z1: 5.5, y0: 0.5, y1: 5.2 } };

/** The loft: each side its own strip from the keel to the spine, `inset` metres in from the skin. */
function loft(S: Sec[], side: Side, inset = 0, along = 5, around = 14): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], nor: number[] = [];
  const n = (S.length - 1) * along;
  const pt = (t: number, a: number, sx: number): [number, number, number] => {
    const s = sectionAt(S, Math.max(0, Math.min(S.length - 1.0001, t)));
    const h = Math.max(0.01, (s[3] - s[2]) / 2 - inset), w = Math.max(0.005, s[1] - inset), e = 2 / s[4];
    const c = Math.cos(a), q = Math.sin(a);
    return [sx * w * Math.abs(c) ** e, (s[2] + s[3]) / 2 + h * Math.sign(q) * Math.abs(q) ** e, s[0]];
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  for (const sx of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / along;
      for (let j = 0; j <= around; j++) {
        const a = -Math.PI / 2 + (j / around) * Math.PI;
        const p = pt(t, a, sx);
        pos.push(...p);
        const pu = pt(t + 0.05, a, sx), pd = pt(t - 0.05, a, sx), pl = pt(t, Math.min(Math.PI / 2, a + 0.05), sx), pr = pt(t, Math.max(-Math.PI / 2, a - 0.05), sx);
        A.set(pd[0] - pu[0], pd[1] - pu[1], pd[2] - pu[2]);
        B.set(pl[0] - pr[0], pl[1] - pr[1], pl[2] - pr[2]);
        A.cross(B).multiplyScalar(-sx);
        if (j === 0 || j === around) A.x = 0;
        if (A.lengthSq() < 1e-12) A.set(0, 0, i < n / 2 ? 1 : -1);
        A.normalize();
        if (A.x * sx < -0.2) A.negate();
        nor.push(A.x, A.y, A.z);
        const u = (p[2] - side.z0) / (side.z1 - side.z0);
        uv.push((sx > 0 ? u : 1 + u) / 2, (p[1] - side.y0) / (side.y1 - side.y0));
      }
    }
    const w = around + 1;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < around; j++) {
        const a = base + i * w + j, b = a + 1, c = a + w, d = c + 1;
        // (along runs from the nose back)
        if (sx > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Projects any part's side view onto the paint (fins, cowl, sponsons). */
function sideUv(g: THREE.BufferGeometry, side: Side) {
  const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2), nn = g.getAttribute('normal');
  for (let i = 0; i < p.count; i++) {
    const u = (p.getZ(i) - side.z0) / (side.z1 - side.z0);
    uv[i * 2] = (nn.getX(i) >= 0 ? u : 1 + u) / 2;
    uv[i * 2 + 1] = (p.getY(i) - side.y0) / (side.y1 - side.y0);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

type Ctx = CanvasRenderingContext2D;

/** Colour and gloss-hole canvases for one kind. */
function paint(kind: HeliKind): THREE.CanvasTexture {
  const s = SIDE[kind], W = 2048, H = 640;
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H;
  const g = c.getContext('2d')!;
  const sx = W / (s.z1 - s.z0), sy = H / (s.y1 - s.y0);
  for (const half of [0, 1]) {
    g.save();
    g.beginPath();
    g.rect(half * W, 0, W, H);
    g.clip();
    const X = (z: number) => half * W + (z - s.z0) * sx, Y = (y: number) => H - (y - s.y0) * sy;
    const poly = (pts: [number, number][], fill?: string, stroke?: string, w = 0.02) => {
      g.beginPath();
      // (rounded at its corners)
      const n = pts.length, at = (i: number) => pts[(i + n) % n];
      for (let i = 0; i < n; i++) {
        const [az, ay] = at(i), [bz, by] = at(i + 1);
        if (!i) g.moveTo(X((az + bz) / 2), Y((ay + by) / 2));
        const [cz, cy] = at(i + 2), r = 0.11 * sx;
        g.arcTo(X(bz), Y(by), X((bz + cz) / 2), Y((by + cy) / 2), Math.min(r, 0.45 * Math.hypot((cz - bz) * sx, (cy - by) * sy), 0.45 * Math.hypot((az - bz) * sx, (ay - by) * sy)));
      }
      g.closePath();
      if (fill) (g.fillStyle = fill), g.fill();
      if (stroke) (g.strokeStyle = stroke), (g.lineWidth = w * sx), g.stroke();
    };
    const band = (pts: [number, number][], fill: string) => {
      g.beginPath();
      pts.forEach(([z, y], i) => (i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))));
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    const curve = (pts: [number, number][], stroke: string, w: number) => {
      g.beginPath();
      g.moveTo(X(pts[0][0]), Y(pts[0][1]));
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), X((pts[i][0] + pts[i + 1][0]) / 2), Y((pts[i][1] + pts[i + 1][1]) / 2));
      const e = pts[pts.length - 1];
      g.lineTo(X(e[0]), Y(e[1]));
      g.strokeStyle = stroke;
      g.lineWidth = w * sx;
      g.stroke();
    };
    /** Lettering that reads from its own side. */
    const word = (t: string, z: number, y: number, h: number, fill: string, slant = 0, weight = 800) => {
      g.save();
      g.translate(X(z), Y(y));
      if (half === 0) g.scale(-1, 1); // (from the left the nose is on the left, from the right on the right)
      g.transform(1, 0, slant, 1, 0, 0);
      g.fillStyle = fill;
      g.font = `${weight} ${h * sy}px Pretendard, "Noto Sans KR", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.scale(sx / sy, 1);
      g.fillText(t, 0, 0);
      g.restore();
    };
    const line = (pts: [number, number][]) => {
      g.beginPath();
      pts.forEach(([z, y], i) => (i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))));
      g.strokeStyle = 'rgba(20,22,24,0.34)';
      g.lineWidth = 0.012 * sx;
      g.stroke();
    };
    const holes: [number, number][][] = [];
    let trim = '';
    if (kind === 'light') {
      // deep teal under warm white, a copper line between, sweeping up to the fin
      g.fillStyle = '#e4e2da';
      g.fillRect(half * W, 0, W, H);
      band([[2.8, 0.3], [2.8, 1.1], [1.6, 1.12], [0.2, 1.16], [-1.2, 1.34], [-2.6, 1.72], [-4.5, 1.98], [-6.2, 2.2], [-6.9, 3.8], [-8, 3.8], [-8, 0.3]], '#1f4f56');
      curve([[2.8, 1.14], [1.6, 1.16], [0.2, 1.2], [-1.2, 1.38], [-2.6, 1.76], [-4.5, 2.02], [-6.2, 2.24], [-6.9, 3.8]], '#b7793f', 0.06);
      word('한강하늘길', -1.55, 1.72, 0.27, '#1f4f56');
      word('HL9417', -4.4, 1.82, 0.17, '#e4e2da', 0, 700);
      holes.push([[2.56, 1.24], [2.6, 1.75], [2.1, 2.25], [1.36, 2.5], [1.36, 1.24], [2.2, 1.14]]); // windscreen
      holes.push([[2.3, 0.98], [2.02, 1.04], [1.8, 1.0], [1.86, 0.86], [2.1, 0.88]]); // chin
      holes.push([[1.26, 2.2], [0.42, 2.26], [0.42, 1.3], [1.26, 1.24]]);
      holes.push([[0.3, 2.26], [-0.5, 2.24], [-0.5, 1.36], [0.3, 1.3]]);
      holes.push([[-0.62, 2.2], [-1.02, 2.12], [-1.02, 1.5], [-0.62, 1.42]]);
      line([[1.31, 2.3], [1.31, 0.8], [0.36, 0.78], [0.36, 2.34]]);
      line([[0.34, 0.78], [-0.56, 0.8], [-0.56, 2.34]]);
      line([[-1.7, 1.0], [-1.7, 2.26]]);
      line([[-3.0, 1.5], [-3.0, 2.12]]);
      trim = '#33383a';
    } else {
      const RED = '#b3231c', GOLD = '#c79a3a';
      g.fillStyle = '#e6e6e2';
      g.fillRect(half * W, 0, W, H);
      // red over the windows, along the top of the boom, up the fin
      band([[5.6, 5.3], [4.0, 5.3], [4.0, 2.86], [2.6, 2.9], [-1.8, 2.86], [-4.5, 2.62], [-8, 2.6], [-9.6, 2.5], [-9.6, 5.3]], RED);
      curve([[4.1, 2.82], [2.6, 2.86], [-1.8, 2.82], [-4.5, 2.58], [-8, 2.56], [-9.6, 2.46]], GOLD, 0.06);
      // red under the floor
      band([[5.6, 0.3], [5.6, 1.02], [4.6, 1.14], [3.4, 1.12], [1.5, 1.2], [-0.8, 1.32], [-2.4, 1.6], [-3.4, 1.86], [-4, 1.9], [-4, 0.3]], RED);
      curve([[5.6, 1.05], [4.6, 1.17], [3.4, 1.15], [1.5, 1.23], [-0.8, 1.35], [-2.4, 1.63], [-3.6, 1.92]], GOLD, 0.045);
      word('EMS', 0.35, 3.42, 0.34, '#f0ede6');
      word('119', -2.15, 2.24, 0.52, RED, -0.12, 900);
      word('소방', -4.3, 2.36, 0.34, '#2b3340');
      word('HL9638', -8.15, 3.3, 0.18, '#f0ede6', 0, 700);
      holes.push([[4.86, 1.76], [4.9, 2.2], [4.3, 2.8], [3.62, 3.1], [3.5, 2.72], [3.62, 1.74]]);
      holes.push([[4.5, 1.32], [4.1, 1.38], [3.9, 1.3], [4.0, 1.04], [4.3, 1.06]]);
      holes.push([[3.32, 2.66], [2.62, 2.7], [2.62, 1.8], [3.44, 1.74]]);
      for (const z of [2.12, 1.24, 0.36, -0.52]) holes.push([[z + 0.32, 2.64], [z - 0.32, 2.64], [z - 0.32, 1.84], [z + 0.32, 1.84]]);
      for (const h of holes.slice(2)) poly(h, undefined, '#cf7f2a', 0.1);
      line([[3.52, 2.78], [3.5, 1.2], [2.5, 1.2], [2.5, 2.8]]);
      line([[1.68, 2.8], [1.68, 1.18], [-0.08, 1.26], [-0.08, 2.8], [1.68, 2.8]]);
      line([[-1.7, 1.1], [-1.7, 3.0]]);
      line([[-3.4, 1.8], [-3.4, 2.9]]);
      line([[-6.2, 2.2], [-6.2, 2.86]]);
      trim = '#1c1f22';
    }
    // rivets and grime, faint
    g.fillStyle = 'rgba(30,32,34,0.16)';
    for (let z = s.z0 + 0.1; z < s.z1; z += 0.11) for (const y of kind === 'light' ? [0.82, 2.04] : [0.95, 2.78]) g.fillRect(X(z), Y(y), 2.2, 2.2);
    const soot = g.createLinearGradient(X(kind === 'light' ? -1.6 : -2.4), 0, X(kind === 'light' ? -5 : -7), 0);
    soot.addColorStop(0, 'rgba(40,36,32,0.16)');
    soot.addColorStop(1, 'rgba(40,36,32,0)');
    g.fillStyle = soot;
    g.fillRect(X(kind === 'light' ? -5 : -7), Y(kind === 'light' ? 2.2 : 3), (kind === 'light' ? 3.4 : 4.6) * sx, 0.5 * sy);
    for (const h of holes) {
      poly(h, undefined, trim, 0.05);
      g.globalCompositeOperation = 'destination-out';
      poly(h, '#000');
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The turning blades as a faint streaked disc. */
function blurTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.translate(256, 256);
  for (let i = 0; i < 220; i++) {
    const r = 22 + 230 * Math.sqrt(((i * 0.618) % 1)), a = i * 2.399;
    g.strokeStyle = `rgba(30,32,34,${0.05 + 0.05 * ((i * 0.37) % 1)})`;
    g.lineWidth = 3 + 7 * ((i * 0.71) % 1);
    g.beginPath();
    g.arc(0, 0, r, a, a + 2.4);
    g.stroke();
  }
  // the painted tips
  g.strokeStyle = 'rgba(214,190,120,0.22)';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 246, 0, 7);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function metalTex(base: string, speck: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = speck;
  for (let i = 0; i < 340; i++) g.fillRect((i * 47.3) % 128, (i * 91.7) % 128, 1 + ((i * 7) % 5), 1);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let shared: { dark: THREE.MeshStandardMaterial; grey: THREE.MeshStandardMaterial; blade: THREE.MeshStandardMaterial; glass: THREE.MeshStandardMaterial; seat: THREE.MeshStandardMaterial; blur: THREE.MeshBasicMaterial; lamp: THREE.MeshBasicMaterial } | null = null;
const skins = new Map<HeliKind, { skin: THREE.MeshStandardMaterial; lining: THREE.MeshStandardMaterial }>();

function mats() {
  return (shared ??= {
    dark: new THREE.MeshStandardMaterial({ map: metalTex('#33373a', 'rgba(120,124,126,0.25)'), roughness: 0.55, metalness: 0.5 }),
    grey: new THREE.MeshStandardMaterial({ map: metalTex('#8b9092', 'rgba(40,42,44,0.25)'), roughness: 0.4, metalness: 0.7 }),
    blade: new THREE.MeshStandardMaterial({ map: metalTex('#4b4f51', 'rgba(20,22,24,0.3)'), roughness: 0.6, metalness: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x33474c, roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }),
    seat: new THREE.MeshStandardMaterial({ map: metalTex('#3b4046', 'rgba(90,98,108,0.35)'), roughness: 0.95, metalness: 0 }),
    blur: new THREE.MeshBasicMaterial({ map: blurTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    lamp: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  });
}

function skinOf(kind: HeliKind) {
  let s = skins.get(kind);
  if (!s) {
    const map = paint(kind);
    s = {
      skin: new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.32, metalness: 0.15 }),
      lining: new THREE.MeshStandardMaterial({ map, color: 0x4a4c4c, alphaTest: 0.5, roughness: 0.9, metalness: 0, side: THREE.BackSide }),
    };
    skins.set(kind, s);
  }
  return s;
}

export class HeliModel {
  readonly group = new THREE.Group();
  readonly spec: HeliSpec;
  /** Rotor speed as a share of full. */
  spin = 0;
  private main = new THREE.Group();
  private rear = new THREE.Group();
  private blades: THREE.Object3D[] = [];
  private disc: THREE.Mesh;
  private disc2: THREE.Mesh;
  private strobe: THREE.Mesh;
  private a = 0;
  private t = 0;

  constructor(readonly kind: HeliKind) {
    this.spec = HELI[kind];
    const M = mats(), K = skinOf(kind), side = SIDE[kind], F = kind === 'fire';
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (m: THREE.Material, g: THREE.BufferGeometry) => {
      const q = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k);
      (parts.get(m) ?? parts.set(m, []).get(m)!).push(q);
    };
    const tube = (m: THREE.Material, pts: [number, number, number][], r: number, n = 10) => add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 6, r, n));
    const box = (m: THREE.Material, w: number, h: number, l: number, x: number, y: number, z: number, rx = 0, ry = 0) => {
      const g = new THREE.BoxGeometry(w, h, l);
      if (rx) g.rotateX(rx);
      if (ry) g.rotateY(ry);
      add(m, g.translate(x, y, z));
    };
    /** A flat fin from its outline (z, y), `w` thick, painted from the side. */
    const fin = (pts: [number, number][], w: number, x = 0) => {
      const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
      // (shape x is our z)
      g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x - w / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
      const idx = g.index;
      if (!idx) {
        // (the axes swapped turned it inside out)
        const p = g.getAttribute('position').array as Float32Array;
        for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
      }
      g.computeVertexNormals();
      add(K.skin, sideUv(g, side));
    };
    add(K.skin, loft(F ? FIRE : LIGHT, side));
    add(K.skin, loft(F ? FIRE_COWL : LIGHT_COWL, side, 0, 4, 10));
    add(K.lining, loft((F ? FIRE : LIGHT).slice(0, F ? 11 : 10), side, 0.035, 4, 12));
    add(M.glass, loft((F ? FIRE : LIGHT).slice(0, F ? 10 : 9), side, 0.015, 4, 12));

    // ---- the cabin
    const s = this.spec.seat, floor = F ? 1.02 : 0.84;
    box(M.dark, F ? 1.9 : 1.5, 0.05, F ? 5.6 : 2.5, 0, floor, F ? 1.3 : 0.5);
    const seat = (x: number, y: number, z: number, back = 0.72) => {
      box(M.seat, 0.46, 0.13, 0.46, x, y - 0.12, z);
      box(M.seat, 0.46, back, 0.1, x, y + back / 2 - 0.08, z - 0.26, -0.14);
      box(M.seat, 0.26, 0.18, 0.08, x, y + back + 0.02, z - 0.34, -0.14);
      box(M.dark, 0.36, Math.max(0.05, y - 0.18 - floor), 0.36, x, (y - 0.18 + floor) / 2, z);
    };
    seat(s[0], s[1], s[2]);
    seat(-s[0], s[1], s[2]);
    if (F) for (const z of [1.5, -0.6]) for (const x of [-0.62, 0, 0.62]) seat(x, s[1] - 0.1, z, 0.6);
    else for (const x of [-0.5, 0, 0.5]) seat(x, s[1], -0.35, 0.6);
    // panel, its hood, and the pedestal between the seats
    const pz = s[2] + (F ? 1.0 : 0.82), py = s[1] + (F ? 0.18 : 0.06);
    box(M.dark, F ? 1.5 : 0.95, 0.34, 0.12, 0, py, pz, -0.35);
    box(M.dark, F ? 1.6 : 1.0, 0.03, 0.34, 0, py + 0.2, pz + 0.1, -0.1);
    box(M.dark, 0.24, 0.4, 0.8, 0, floor + 0.22, s[2] + 0.45);
    for (const x of [s[0], -s[0]]) {
      tube(M.dark, [[x, floor, s[2] + 0.5], [x, floor + 0.3, s[2] + 0.46], [x, floor + 0.56, s[2] + 0.36]], 0.016, 6);
      tube(M.dark, [[x + 0.3, floor + 0.05, s[2] - 0.1], [x + 0.3, floor + 0.32, s[2] + 0.26]], 0.018, 6);
    }

    // ---- windscreen posts and wipers
    if (F) {
      tube(M.dark, [[0, 1.86, 4.72], [0, 2.26, 4.28], [0, 2.75, 3.68]], 0.035, 6);
      for (const x of [-0.4, 0.4]) tube(M.dark, [[x * 0.6, 1.84, 4.66], [x, 2.24, 4.2]], 0.012, 5);
    } else tube(M.dark, [[0, 1.42, 2.54], [0, 1.68, 2.32], [0, 1.97, 1.97], [0, 2.22, 1.5]], 0.022, 6);

    // ---- tail
    if (F) {
      fin([[-7.9, 2.62], [-8.95, 2.55], [-9.35, 4.55], [-8.85, 4.62], [-8.5, 4.1]], 0.16);
      const st = new THREE.BoxGeometry(3.5, 0.07, 0.72);
      const p = st.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - 0.18 * Math.abs(p.getX(i)) / 1.75) - 0.12 * Math.abs(p.getX(i)));
      st.computeVertexNormals();
      add(K.skin, sideUv(st.translate(0, 2.62, -7.75), side));
      // sponsons with the main wheels, nose wheel, radome turret, hoist
      for (const x of [-1, 1]) {
        const sp = new THREE.SphereGeometry(1, 16, 10).scale(0.42, 0.4, 1.25);
        add(K.skin, sideUv(sp.translate(x * 1.22, 1.08, -1.75), side));
        tube(M.grey, [[x * 1.35, 0.95, -1.9], [x * 1.4, 0.34, -1.95]], 0.05, 8);
        add(M.dark, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20).rotateZ(Math.PI / 2).translate(x * 1.5, 0.34, -1.95));
        add(M.grey, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 14).rotateZ(Math.PI / 2).translate(x * 1.5, 0.34, -1.95));
        add(M.dark, new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16).rotateZ(Math.PI / 2).translate(x * 0.13, 0.22, 3.4));
        // intakes and exhausts on the cowling
        add(M.dark, new THREE.CylinderGeometry(0.2, 0.24, 0.5, 14).rotateX(Math.PI / 2).translate(x * 0.62, 3.42, 1.35));
        add(M.dark, new THREE.CylinderGeometry(0.2, 0.17, 0.7, 14).rotateX(Math.PI / 2).rotateY(x * 0.5).translate(x * 0.72, 3.28, -2.7));
      }
      tube(M.grey, [[0, 0.9, 3.45], [0, 0.24, 3.4]], 0.05, 8);
      add(M.grey, new THREE.SphereGeometry(0.19, 14, 10).translate(0.0, 0.96, 4.7));
      tube(M.dark, [[-1.05, 2.98, 1.0], [-1.45, 3.12, 1.0], [-1.6, 3.1, 1.0]], 0.05, 8);
      add(M.grey, new THREE.CylinderGeometry(0.13, 0.13, 0.42, 14).rotateX(Math.PI / 2).translate(-1.58, 2.98, 1.0));
    } else {
      fin([[-6.75, 2.02], [-7.45, 1.95], [-7.85, 3.05], [-7.45, 3.1]], 0.1);
      fin([[-7.0, 1.9], [-7.5, 1.95], [-7.6, 1.2], [-7.35, 1.2]], 0.08);
      add(K.skin, sideUv(new THREE.BoxGeometry(2.4, 0.05, 0.42).translate(0, 1.92, -5.3), side));
      tube(M.dark, [[0, 1.3, -7.5], [0, 1.12, -7.75], [0, 1.2, -8.0]], 0.02, 6);
      // skids on two arched cross tubes, with steps
      for (const x of [-1, 1]) {
        tube(M.dark, [[x * 1.08, 0.36, 2.15], [x * 1.08, 0.14, 1.95], [x * 1.08, 0.06, 1.6], [x * 1.08, 0.06, 0], [x * 1.08, 0.06, -1.55]], 0.045, 8);
        box(M.dark, 0.22, 0.03, 1.5, x * 1.0, 0.42, 0.6);
        for (const z of [1.15, 0.05]) tube(M.dark, [[x * 0.98, 0.42, z], [x * 0.98, 0.3, z], [x * 0.98, 0.26, z]], 0.018, 5);
      }
      for (const z of [1.2, -0.75]) tube(M.dark, [[-1.08, 0.06, z], [-0.86, 0.52, z], [-0.4, 0.68, z], [0.4, 0.68, z], [0.86, 0.52, z], [1.08, 0.06, z]], 0.04, 8);
      // intake and exhaust
      add(M.dark, new THREE.SphereGeometry(0.2, 12, 8).scale(1.3, 0.7, 1).translate(0, 2.72, 0.42));
      add(M.grey, new THREE.CylinderGeometry(0.13, 0.15, 0.55, 14).rotateX(Math.PI / 2 - 0.5).translate(0, 2.68, -2.35));
    }
    // mast and swashplate
    const hub = this.spec.hub, top = F ? 3.8 : 2.72;
    add(M.grey, new THREE.CylinderGeometry(F ? 0.13 : 0.08, F ? 0.17 : 0.11, hub - top, 14).translate(0, (hub + top) / 2, 0));
    add(M.dark, new THREE.CylinderGeometry(F ? 0.36 : 0.22, F ? 0.36 : 0.22, 0.09, 18).translate(0, top + 0.16, 0));

    for (const [m, list] of parts) {
      const g = mergeGeometries(list);
      if (!g) continue;
      for (const q of list) q.dispose();
      padGeometry(g, 0);
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = m !== M.glass && m !== K.lining;
      mesh.receiveShadow = m !== M.glass;
      if (m === M.glass) mesh.renderOrder = 2;
      this.group.add(mesh);
    }

    // ---- rotors
    const R = this.spec.rotor, nb = F ? 5 : 3, chord = F ? 0.44 : 0.35;
    const wing = (len: number, root: number, ch: number, th: number) => {
      const g = new THREE.BoxGeometry(ch, th, len - root, 2, 1, 10).translate(0, 0, (len + root) / 2);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const u = (p.getZ(i) - root) / (len - root), x = p.getX(i) / ch;
        // thin at the trailing edge, narrow in to the root, sweeping back at the tip, drooping
        if (x < -0.4) p.setY(i, p.getY(i) * 0.25);
        p.setX(i, p.getX(i) * (u < 0.12 ? 0.45 + 4.5 * u : 1) - Math.max(0, u - 0.92) * 1.6);
        p.setY(i, p.getY(i) - 0.0 - 0.34 * (len / 7) * u * u);
      }
      g.computeVertexNormals();
      return g;
    };
    const mk = (g: THREE.BufferGeometry, m: THREE.Material) => {
      if (!g.getAttribute('ktaPad')) padGeometry(g, 0);
      const o = new THREE.Mesh(g, m);
      o.castShadow = true;
      return o;
    };
    this.main.position.set(0, hub, 0);
    this.main.add(mk(new THREE.CylinderGeometry(F ? 0.3 : 0.17, F ? 0.36 : 0.2, F ? 0.2 : 0.14, 20), M.grey));
    if (F) this.main.add(mk(new THREE.SphereGeometry(0.42, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).translate(0, 0.1, 0), K.skin));
    const geo = new Map<string, THREE.BufferGeometry>();
    const blade = (key: string, make: () => THREE.BufferGeometry) => geo.get(key) ?? geo.set(key, make()).get(key)!;
    for (let i = 0; i < nb; i++) {
      const arm = new THREE.Group(), hinge = new THREE.Group();
      arm.rotation.y = (i / nb) * Math.PI * 2;
      const b = mk(blade('main', () => wing(R, 0.9, chord, 0.055)), M.blade);
      const grip = mk(blade('grip', () => new THREE.CylinderGeometry(0.07, 0.09, 0.8, 10).rotateX(Math.PI / 2).translate(0, 0, 0.55)), M.dark);
      hinge.add(b, grip);
      arm.add(hinge);
      this.main.add(arm);
      this.blades.push(hinge);
    }
    const plane = new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2);
    padGeometry(plane, 0);
    this.disc = new THREE.Mesh(plane, M.blur.clone());
    this.disc.position.y = 0.06;
    this.disc.renderOrder = 4;
    this.main.add(this.disc);
    const r2 = F ? 1.35 : 0.93;
    this.rear.position.set(F ? 0.42 : 0.3, F ? 4.35 : 2.12, F ? -9.0 : -7.3);
    this.rear.add(mk(new THREE.CylinderGeometry(0.09, 0.1, 0.3, 10).rotateZ(Math.PI / 2).translate(-0.12, 0, 0), M.dark));
    for (let i = 0; i < (F ? 4 : 2); i++) {
      const b = mk(blade('tail', () => new THREE.BoxGeometry(0.03, r2, F ? 0.2 : 0.16).translate(0, r2 / 2, 0)), M.blade);
      b.rotation.x = (i / (F ? 4 : 2)) * Math.PI * 2;
      this.rear.add(b);
    }
    const plane2 = new THREE.CircleGeometry(r2, 28).rotateY(Math.PI / 2);
    padGeometry(plane2, 0);
    this.disc2 = new THREE.Mesh(plane2, M.blur.clone());
    this.disc2.renderOrder = 4;
    this.rear.add(this.disc2);
    this.group.add(this.main, this.rear);

    // ---- position lights: red on the left, green on the right, white astern; the strobe apart
    const lamp = (r: number, c: number, x: number, y: number, z: number) => {
      const g = new THREE.SphereGeometry(r, 8, 6).translate(x, y, z).toNonIndexed(), col = new THREE.Color(c), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.toArray(a, i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    };
    const lx = F ? 1.66 : 1.24, ly = F ? 1.2 : 1.95, lz = F ? -1.2 : -5.3;
    const lights = mergeGeometries([lamp(0.05, 0xd0322a, lx, ly, lz), lamp(0.05, 0x3fae5c, -lx, ly, lz), lamp(0.05, 0xe8e6de, 0, F ? 2.75 : 2.02, F ? -9.4 : -7.95)])!;
    padGeometry(lights, 0);
    this.group.add(new THREE.Mesh(lights, M.lamp));
    const sg = lamp(0.09, 0xe25a48, 0, F ? 3.12 : 2.2, F ? -5.2 : -4.0);
    padGeometry(sg, 0);
    this.strobe = new THREE.Mesh(sg, M.lamp);
    this.strobe.visible = false;
    this.group.add(this.strobe);
    this.group.name = `surface:heli:${kind}`;
    this.group.rotation.order = 'YXZ';
    // (the group stands at its height as drawn: culling must not add the land again)
    this.group.traverse((o) => ((o as { ktaDrawn?: boolean }).ktaDrawn = true));
    this.update(0);
  }

  update(dt: number) {
    const k = this.spin;
    this.t += dt;
    this.a = (this.a + this.spec.omega * k * dt) % (Math.PI * 2);
    // (seen from above the main rotor turns anticlockwise)
    this.main.rotation.y = this.a;
    this.rear.rotation.x = (this.a * 5.3) % (Math.PI * 2);
    // flung out straight as they turn, and up a little under load
    for (const b of this.blades) b.rotation.x = -0.075 * k * k;
    (this.disc.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.max(0, k - 0.25);
    (this.disc2.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.max(0, k - 0.25);
    this.disc.visible = this.disc2.visible = k > 0.26;
    this.strobe.visible = k > 0.02 && this.t % 1.1 < 0.09;
  }
}
