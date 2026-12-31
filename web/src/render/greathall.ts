// The big pieces of a ground-level station that a plan asks for in its "surface" block
// (render/surfaceplan.ts): the high hall's roof (glass on white tube trusses between two flat strips
// with lamps), the panels of its walls above the shop-front line, the glass over the way out, and the
// portal over the broad steps to the square (stone-clad columns, a rippled metal ceiling, the name).
// Shapes from photographs of Yongsan (Wikimedia Commons, looked at only), drawn over whatever hall
// the plan gives. Truss depth, rise of the glass and lamp pitch are estimates.
import * as THREE from 'three';
import { Builder } from './station';
import { MATS, nameTex, lit } from './surfacetex';
import { mirrorSoffit } from './mirrorsoffit';

type P2 = [number, number];
/** The roof: over `floor`, the glass `vault` wide along the line a - b, the hall `w` wide about it. */
export interface GreatBlock { floor: string; a: P2; b: P2; w: number; vault: number }
/** The portal over the flight of this exit. */
export interface PortalBlock { exit: string; height?: number }

/** Top of the walls' lower part: where the plan's own wall finish gives way to the panels. */
const BAND = 3.3;
const KEYS = ['soffit', 'hall', 'tube', 'roofglass', 'sheet', 'granite', 'ripple', 'steel', 'lamp'] as const;
type Key = (typeof KEYS)[number];

export interface GreatIn {
  name: string; en: string;
  great?: GreatBlock; portal?: PortalBlock;
  hall?: { y: number; clear: number; outline: P2[] };
  /** The outline's edges with no wall above them (another hall as high beyond), those over a lower hall's
   *  opening (from which height over the floor the wall goes on), and those over a way out (glass). */
  open: Set<number>; over: Map<number, number>; ways: Set<number>;
  exit?: { path: [number, number, number][]; w: number };
  /** The drum its canopy goes round (surfacedrum.ts). */
  drum?: { at: P2; r: number; legs: [number, number, number][]; tower: [number, number, number] };
}

/** Columns of the portal: along the climb from the foot, to each side of the flight. */
const COLS = [4.5, 13.5, 22.5];
const portalFrame = (e: { path: [number, number, number][]; w: number }) => {
  const f = e.path[e.path.length - 1], t = e.path[0], len = Math.hypot(t[0] - f[0], t[1] - f[1]), d: P2 = [(t[0] - f[0]) / len, (t[1] - f[1]) / len], hw = e.w / 2;
  return { d, len, hw, w: hw + 1.6, at: (l: number, o: number): P2 => [f[0] + d[0] * l - d[1] * o, f[1] + d[1] * l + d[0] * o] };
};
/**
 * The canopy beside a drum (Yongsan, two photographs): out over the square to 12.5 m before the
 * steps, one row of slender columns along its right edge, cut out round the drum's belly. What stands under and
 * round it (stepped wall and bamboo, benches, panels, the ceiling's fittings): dressing/yongsan.ts. Metres from the foot of the steps, and to the left of the climb.
 */
export const WIDE = { front: -12.5, right: -9.8, row: -9.2, posts: [-8.8, -0.8, 11.4, 27.5], d: 0.42, left: 25 };
/** What the rippled sheet mirrors besides (l, o, radius, foot, top, colour): the sculpture, people about the steps (dressing/yongsan.ts). */
const THINGS = ([[5.5, 5.45, 1.55, 2, 5.1, 0.24, 0.06, 0.08], [28.55, 0.75, 0.3, 7.6, 9.7], [27.6, 3.75, 0.28, 7.5, 9], [24.3, 1.35, 0.27, 7, 8.3], [11.8, -1.7, 0.27, 3.5, 4.8], [11.8, -2.6, 0.27, 3.5, 4.8], [17, -5.3, 0.27, 5, 6.7], [17.5, -4.7, 0.27, 5, 6.7],
  [-7.4, -10.6, 0.25, 0, 1.7], [-6.8, -11.6, 0.25, 0, 1.7], [-9.9, -2.2, 0.25, 0, 1.7], [-17.6, -0.9, 0.25, 0, 1.7], [-21, 0.8, 0.25, 0, 1.7], [-4, 0.1, 0.25, 0, 1.7], [8, 2.8, 0.26, 2, 4], [20, -0.8, 0.26, 5.5, 7.4]] as number[][]).map((p) => [...p.slice(0, 5), ...(p.length > 5 ? p.slice(5) : [0.035, 0.036, 0.042])]) as [number, number, number, number, number, number, number, number][];
/** How far up from the foot the steps reach (the path may go on level from their head). */
const run = (path: [number, number, number][], foot: number[], d: P2) => { const h = path.filter((p) => p[2] > path[0][2] - 0.01).pop()!; return (h[0] - foot[0]) * d[0] + (h[1] - foot[1]) * d[1]; };
/** Solid boxes of the portal's columns (x, z, yaw, half sizes, height each). */
export function portalBoxes(e: { path: [number, number, number][]; w: number }, height: number, wide = false): number[] {
  const F = portalFrame(e), out: number[] = [];
  if (wide) {
    const yaw = Math.atan2(F.d[0], F.d[1]);
    for (const l of WIDE.posts) out.push(...F.at(l, WIDE.row), yaw, WIDE.d, WIDE.d, height);
    return out;
  }
  for (const o of [-F.w + 0.7, F.w - 0.7]) for (const l of COLS) if (l < F.len) out.push(...F.at(l, o), Math.atan2(F.d[0], F.d[1]), 0.55, 0.55, height);
  return out;
}

export function* buildGreat(q: GreatIn, g: THREE.Group, mat: (key: string, make: () => THREE.Material) => THREE.Material): Generator<void, void, void> {
  const B = Object.fromEntries(KEYS.map((k) => [k, new Builder()])) as Record<Key, Builder>;
  /** Quad through four points, both sides. */
  const quad = (k: Key, p: number[][], uv: number[][], two = true) => {
    B[k].quad(p[0], p[1], p[2], p[3], uv[0], uv[1], uv[2], uv[3]);
    if (two) B[k].quad(p[1], p[0], p[3], p[2], uv[1], uv[0], uv[3], uv[2]);
  };
  const face = (k: Key, a: P2, b: P2, y0: number, y1: number, m: number, mh = m) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / m, h = (y1 - y0) / mh;
    quad(k, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, 0], [l, 0], [l, h], [0, h]]);
  };
  /** Box about (x, z), `along` d, `across` it. */
  const obox = (k: Key, p: P2, d: P2, y0: number, y1: number, along: number, across: number, uv = 1) => B[k].box(p[0], (y0 + y1) / 2, p[1], Math.atan2(d[0], d[1]), across, y1 - y0, along, uv);
  const tube = (a: number[], b: number[], r: number) => {
    const p = new THREE.Vector3(a[0], a[1], a[2]), s = new THREE.Vector3(b[0], b[1], b[2]), d = s.clone().sub(p), l = d.length();
    if (l < 0.05) return;
    const c = new THREE.CylinderGeometry(r, r, l, 8, 1, true).toNonIndexed();
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)));
    B.tube.extra.push(c.translate((p.x + s.x) / 2, (p.y + s.y) / 2, (p.z + s.z) / 2));
  };
  const top = q.hall ? q.hall.y + q.hall.clear : 0;

  if (q.great && q.hall) {
    const { a, b, w, vault } = q.great, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    /** u along the glass, v across it. */
    const P = (u: number, v: number, y: number) => [a[0] + d[0] * u - d[1] * v, y, a[1] + d[1] * u + d[0] * v];
    const H = (u: number, v: number): P2 => [a[0] + d[0] * u - d[1] * v, a[1] + d[1] * u + d[0] * v];
    const y = q.hall.y, va = -vault / 2, vb = vault / 2;
    // the walls above the lower part, inside; over the way out a glass front
    const O = q.hall.outline, sg = Math.sign(O.reduce((s, p, i) => { const r = O[(i + 1) % O.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0));
    for (let i = 0; i < O.length; i++) {
      const p = O[i], r = O[(i + 1) % O.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]);
      if (l < 0.05 || q.open.has(i)) continue;
      const e: P2 = [(r[0] - p[0]) / l, (r[1] - p[1]) / l], inn = (t: number, o: number): P2 => [p[0] + e[0] * t - e[1] * sg * o, p[1] + e[1] * t + e[0] * sg * o];
      if (q.ways.has(i)) {
        const h0 = y + BAND + 0.4;
        obox('tube', inn(l / 2, 0), e, h0 - 0.4, h0, l, 0.3);
        quad('roofglass', [[p[0], h0, p[1]], [r[0], h0, r[1]], [r[0], top, r[1]], [p[0], top, p[1]]], [[0, 0], [l / 2, 0], [l / 2, (top - h0) / 2], [0, (top - h0) / 2]], false);
        for (let k = 0, n = Math.max(1, Math.round(l / 2.6)); k <= n; k++) obox('tube', inn((l * k) / n, 0), e, h0, top, 0.14, 0.2);
        for (const h of [2.6, 5.2]) if (h0 + h < top) obox('tube', inn(l / 2, 0), e, h0 + h, h0 + h + 0.1, l, 0.14);
        continue;
      }
      // (clear of the plan's own wall and of the blocks' faces behind it)
      const h0 = y + (q.over.get(i) ?? BAND);
      face('hall', inn(0, 0.16), inn(l, 0.16), h0, top, 6);
      quad('hall', [[...inn(0, 0), 0], [...inn(l, 0), 0], [...inn(l, 0.16), 0], [...inn(0, 0.16), 0]].map(([x, z]) => [x, h0, z]), [[0, 0], [l / 6, 0], [l / 6, 0.03], [0, 0.03]]);
      if (l > 1.5) obox('lamp', inn(l / 2, 0.25), e, h0 - 0.05, h0 + 0.06, l - 1, 0.16, 2);
      yield;
    }
    // the flat strips either side of the glass, with their lamps
    for (const [v0, v1] of [[-w / 2, va], [vb, w / 2]]) {
      if (v1 - v0 < 0.5) continue;
      for (const [k, h, m] of [['soffit', top, 6], ['sheet', top + 0.5, 4]] as [Key, number, number][]) quad(k, [P(0, v0, h), P(L, v0, h), P(L, v1, h), P(0, v1, h)], [[0, v0 / m], [L / m, v0 / m], [L / m, v1 / m], [0, v1 / m]]);
      for (let v = v0 + 3; v < v1 - 1; v += 6) for (let u = 4; u < L - 3; u += 7.5) obox('lamp', H(u, v), d, top - 0.1, top - 0.02, 4.8, 0.3, 2);
    }
    yield;
    // the glass, both ends of it up to the arc, and the trusses under it
    const seg = 16, rise = Math.min(4.6, vault * 0.2), depth = Math.min(2.6, vault * 0.12);
    const arc = (k: number, lift = 0): [number, number] => { const t = (k / seg) * 2 - 1; return [va + (vault * k) / seg, top + 0.7 + rise * (1 - t * t) + lift]; };
    for (let k = 0; k < seg; k++) {
      const [v, h] = arc(k), [s, j] = arc(k + 1), l = Math.hypot(s - v, j - h) / 2;
      quad('roofglass', [P(0, v, h), P(L, v, h), P(L, s, j), P(0, s, j)], [[0, 0], [L / 2, 0], [L / 2, l], [0, l]], false);
      for (const u of [0, L]) {
        quad('roofglass', [P(u, v, top), P(u, s, top), P(u, s, j), P(u, v, h)], [[v / 2, 0], [s / 2, 0], [s / 2, (j - top) / 2], [v / 2, (h - top) / 2]], false);
        obox('tube', H(u, v), d, top, h, 0.2, 0.14);
      }
    }
    const dip = (k: number) => depth * (1 - ((k / seg) * 2 - 1) ** 2) + 0.35, nt = Math.max(1, Math.round(L / 7.6));
    for (let i = 0; i <= nt; i++) {
      const u = 0.5 + ((L - 1) * i) / nt;
      for (let k = 0; k < seg; k++) {
        const [v, h] = arc(k, -0.2), [s, j] = arc(k + 1, -0.2), la = h - dip(k), lb = j - dip(k + 1);
        for (const o of [-0.7, 0.7]) tube(P(u + o, v, h), P(u + o, s, j), 0.1);
        tube(P(u, v, la), P(u, s, lb), 0.15);
        for (const o of [-0.7, 0.7]) k % 2 ? tube(P(u + o, v, h), P(u, s, lb), 0.06) : tube(P(u, v, la), P(u + o, s, j), 0.06);
      }
      yield;
    }
    for (let k = 0; k <= seg; k += 2) tube(P(0, arc(k)[0], arc(k)[1] - 0.15), P(L, arc(k)[0], arc(k)[1] - 0.15), 0.08);
    for (const v of [va, vb]) obox('tube', H(L / 2, v), d, top - 0.5, top + 0.75, L, 0.8);
    yield;
  }

  if (q.portal && q.exit) {
    const F = portalFrame(q.exit), { d, len, w, at } = F, yt = q.portal.height ?? Math.max(6, top - 1.2), l0 = 2.5;
    // solid stone beside the flight, following its slope (the flight itself is stationshape.ts')
    const path = q.exit.path, foot = path[path.length - 1];
    for (const o of [-F.hw - 0.12, F.hw + 0.12]) for (let i = 0; i + 1 < path.length; i++) {
      const s = (p: number[]) => (p[0] - foot[0]) * d[0] + (p[1] - foot[1]) * d[1], [m, n] = [s(path[i]), s(path[i + 1])], [p, r] = [at(m, o), at(n, o)];
      quad('granite', [[p[0], 0, p[1]], [r[0], 0, r[1]], [r[0], path[i + 1][2] + 0.2, r[1]], [p[0], path[i][2] + 0.2, p[1]]], [[m / 1.2, 0], [n / 1.2, 0], [n / 1.2, (path[i + 1][2] + 0.2) / 1.2], [m / 1.2, (path[i][2] + 0.2) / 1.2]]);
    }
    if (q.drum) {
      const lo = (p: number[]): P2 => { const x = p[0] - foot[0], z = p[1] - foot[1]; return [x * d[0] + z * d[1], -x * d[1] + z * d[0]]; };
      const [cl, co] = lo(q.drum.at), R = q.drum.r, G = WIDE, N = 46, th = 1.5, end = len + 0.2;
      // the sheet: strips across, their left ends on the drum's circle
      const far = (l: number) => { const h = R * R - (l - cl) ** 2; return h > 0 ? Math.min(G.left, co - Math.sqrt(h)) : G.left; };
      const V: number[] = [], up3 = (l: number, o: number, y: number) => { const p = at(l, o); return [p[0], y, p[1]]; };
      for (let i = 0; i < N; i++) {
        const [m, n] = [G.front + ((end - G.front) * i) / N, G.front + ((end - G.front) * (i + 1)) / N], [e, f] = [far(m), far(n)];
        const Q = [up3(m, G.right, yt), up3(n, G.right, yt), up3(n, f, yt), up3(m, e, yt)];
        V.push(...Q[0], ...Q[1], ...Q[2], ...Q[0], ...Q[2], ...Q[3]);
        quad('sheet', [up3(m, G.right, yt + th), up3(n, G.right, yt + th), up3(n, f, yt + th), up3(m, e, yt + th)], [[m / 4, G.right / 4], [n / 4, G.right / 4], [n / 4, f / 4], [m / 4, e / 4]]);
        face('sheet', at(m, e), at(n, f), yt, yt + th, 4);
      }
      face('sheet', at(G.front, G.right), at(end, G.right), yt, yt + th, 4);
      face('sheet', at(G.front, G.right), at(G.front, far(G.front)), yt, yt + th, 4);
      obox('steel', at((G.front + end) / 2, G.right), d, yt - 0.05, yt + 0.05, end - G.front, 0.12);
      { const o = far(G.front); obox('steel', at(G.front, (G.right + o) / 2), d, yt - 0.05, yt + 0.05, 0.12, o - G.right); }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(V.map((_, i) => (i % 3 === 1 ? -1 : 0)), 3));
      const posts = [...q.drum.legs, q.drum.tower].map((p): [number, number, number] => [...lo(p), p[2]]).concat(G.posts.map((l) => [l, G.row, G.d]));
      const sheet = new THREE.Mesh(geo, mat(`mirror|${q.name}`, () => { const m = mirrorSoffit({ foot: [foot[0], foot[1]], up: d, len: run(path, foot, d), rise: path[0][2], y: yt, posts, front: G.front, side: G.right, things: THINGS }); m.side = THREE.DoubleSide; return m; }));
      sheet.name = 'mirror soffit';
      g.add(sheet);
      yield;
      for (const l of G.posts) {
        const [x, z] = at(l, G.row), h = yt - 0, c = new THREE.CylinderGeometry(G.d, G.d, h, 20, 1).toNonIndexed(), t = c.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 2, (t.getY(i) * h) / 2.4);
        B.tube.extra.push(c.translate(x, h / 2, z));
      }
    } else {
      obox('ripple', at((l0 + len) / 2, 0), d, yt, yt + 0.12, len - l0, 2 * w, 4);
      obox('sheet', at((l0 + len) / 2, 0), d, yt + 0.12, yt + 1.5, len - l0, 2 * w + 0.4, 4);
      for (const o of [-w + 0.7, w - 0.7]) for (const l of COLS) {
        if (l > len) continue;
        const [x, z] = at(l, o), c = new THREE.CylinderGeometry(0.62, 0.62, yt, 24, 1).toNonIndexed(), t = c.getAttribute('uv') as THREE.BufferAttribute;
        for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 3, (t.getY(i) * yt) / 1.2);
        B.granite.extra.push(c.translate(x, yt / 2, z));
      }
      for (let l = l0 + 2; l < len; l += 4) for (const o of [-4, 0, 4]) if (Math.abs(o) < F.hw) obox('lamp', at(l, o), d, yt - 0.05, yt + 0.01, 0.35, 0.35, 0.4);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.25), mat(`name|${q.name}`, () => lit(nameTex(q.name, q.en), 0.5, { roughness: 0.5 }))), [x, z] = at(l0 - 0.25, 0);
      m.name = 'name';
      m.position.set(x, yt + 0.9, z);
      m.rotation.y = Math.atan2(-d[0], -d[1]);
      g.add(m);
      obox('steel', at(l0 - 0.12, 0), d, yt - 0.3, yt + 2.1, 0.2, 12.4);
    }
    yield;
  }

  for (const k of KEYS) {
    const geo = B[k].geometry();
    B[k].free();
    if (!geo) continue;
    const m = new THREE.Mesh(geo, mat(`great|${k}`, MATS[k]));
    m.name = `great ${k}`;
    if (k === 'roofglass') m.renderOrder = 2;
    m.castShadow = k !== 'roofglass' && k !== 'lamp';
    m.receiveShadow = true;
    g.add(m);
    yield;
  }
}
