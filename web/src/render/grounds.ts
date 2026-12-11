// Geometry for school and campus grounds, from what OSM maps inside their outlines
// (kta-datatool writes it into data/<region>.places.json):
//   - pitches: a box fitted to the outline, the markings of the sport drawn in it (football,
//     basketball, tennis), on decomposed granite (마사토), green painted concrete or turf
//   - bleachers: concrete terraces stepping up away from the pitch they face
//   - gate buildings ("portals"): a block standing on two wings over the road through them,
//     faced in bands of glass between stone spandrels, a lit soffit, stone-clad jambs
// Surfaces are textured in metres with the shared CC0 photo textures (bmtex).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bmMaterial, type BmTexId } from './bmtex';

export interface GroundFeat {
  /** pitch | track | stand | play | green | parking */
  t: string;
  /** OSM sport (soccer, basketball, tennis, multi, ...) */
  s: string;
  /** OSM surface (unpaved, artificial_turf, grass, ...) */
  u: string;
  /** outline, open (x, z pairs) */
  p: number[];
}

export interface Portal {
  y0: number;
  h: number;
  a: [number, number];
  b: [number, number];
  p: number[];
}

export function inPoly(x: number, z: number, p: ArrayLike<number>) {
  let inside = false;
  const n = p.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

export function edgeDist(x: number, z: number, p: number[]) {
  let d = Infinity;
  const n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    d = Math.min(d, segDist(x, z, p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]));
  }
  return d;
}

export function area(p: number[]) {
  let a = 0;
  const n = p.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) a += p[j * 2] * p[i * 2 + 1] - p[i * 2] * p[j * 2 + 1];
  return Math.abs(a / 2);
}

/** Smallest box round an outline (tried along each edge): centre, long axis u, half length and width. */
export function obb(p: number[]) {
  const n = p.length / 2;
  let best = { cx: 0, cz: 0, ux: 1, uz: 0, hl: 0, hw: 0, a: Infinity };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    let ux = p[j * 2] - p[i * 2], uz = p[j * 2 + 1] - p[i * 2 + 1];
    const l = Math.hypot(ux, uz);
    if (l < 0.5) continue;
    (ux /= l), (uz /= l);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const x = p[k * 2], z = p[k * 2 + 1];
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      (u0 = Math.min(u0, u)), (u1 = Math.max(u1, u)), (v0 = Math.min(v0, v)), (v1 = Math.max(v1, v));
    }
    const a = (u1 - u0) * (v1 - v0);
    if (a >= best.a) continue;
    const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
    let b = { cx: uc * ux - vc * uz, cz: uc * uz + vc * ux, ux, uz, hl: (u1 - u0) / 2, hw: (v1 - v0) / 2, a };
    // the long side is u
    if (b.hw > b.hl) b = { ...b, ux: -uz, uz: ux, hl: b.hw, hw: b.hl };
    best = b;
  }
  return best;
}

/** UVs in metres from world position, picked by the face's dominant axis (boxes placed in the world). */
export function metricUV(g: THREE.BufferGeometry, tile: number) {
  const pos = g.attributes.position as THREE.BufferAttribute, nrm = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i)), az = Math.abs(nrm.getZ(i));
    const [u, v] = ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y];
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

export function shapeOf(p: number[]) {
  const s = new THREE.Shape();
  for (let i = 0; i < p.length; i += 2) (i ? s.lineTo(p[i], p[i + 1]) : s.moveTo(p[i], p[i + 1]));
  return s;
}

const shared = new Map<string, THREE.Material>();
/**
 * One material per look. The grounds of a few hundred sites use the same few dozen (a yard, a
 * court, a white line), and each site used to make its own: 1,370 materials for 56 looks.
 * A shared material must not be changed after it is made.
 */
export function sharedMat<T extends THREE.Material>(key: string, make: () => T): T {
  let m = shared.get(key);
  if (!m) shared.set(key, (m = make()));
  return m as T;
}

/** Flat textured outline at height y, pulled towards the camera by `bias` so it wins over what lies under it. */
export function flat(p: number[], tex: BmTexId, tile: number, y: number, tint = 0xffffff, bias = 2) {
  const geo = new THREE.ShapeGeometry(shapeOf(p), 8);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  geo.rotateX(Math.PI / 2);
  const m = sharedMat(`flat ${tex} ${tint} ${bias}`, () => bmMaterial(tex, 1, 1, tint, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -bias, polygonOffsetUnits: -bias }));
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

/** Painted lines on the ground, collected as thin quads and drawn as one mesh. */
export class Lines {
  private pos: number[] = [];
  constructor(private w = 0.1) {}
  seg(x0: number, z0: number, x1: number, z1: number, w = this.w) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
    const ox = (-dz / l) * w * 0.5, oz = (dx / l) * w * 0.5;
    this.pos.push(x0 + ox, 0, z0 + oz, x1 + ox, 0, z1 + oz, x1 - ox, 0, z1 - oz, x0 + ox, 0, z0 + oz, x1 - ox, 0, z1 - oz, x0 - ox, 0, z0 - oz);
  }
  poly(pts: [number, number][], closed = false) {
    for (let i = 0; i + 1 < pts.length; i++) this.seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (closed && pts.length > 2) this.seg(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]);
  }
  mesh(y: number, color = 0xe9e6dc, bias = 4) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.computeVertexNormals();
    const m = sharedMat(`line ${color} ${bias}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -bias, polygonOffsetUnits: -bias }));
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** Local frame of a box: (u, v) to world (x, z). */
export function frame(b: { cx: number; cz: number; ux: number; uz: number }) {
  return (u: number, v: number): [number, number] => [b.cx + b.ux * u - b.uz * v, b.cz + b.uz * u + b.ux * v];
}

function arc(L: Lines, at: (u: number, v: number) => [number, number], cu: number, cv: number, r: number, a0: number, a1: number, seg = 24) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + ((a1 - a0) * i) / seg;
    pts.push(at(cu + Math.cos(a) * r, cv + Math.sin(a) * r));
  }
  L.poly(pts);
}

function rect(L: Lines, at: (u: number, v: number) => [number, number], u0: number, v0: number, u1: number, v1: number) {
  L.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], true);
}

export type PitchKind = 'football' | 'basketball' | 'tennis' | 'futsal' | 'none';

/** Which markings a pitch gets, from its sport and its size. */
export function pitchKind(f: GroundFeat, hl: number, hw: number): PitchKind {
  const s = f.s;
  if (s === 'tennis') return 'tennis';
  if (s === 'basketball') return 'basketball';
  if (s === 'soccer' || s === 'football' || s === '' || s === 'multi' || s === 'footsal' || s === 'futsal')
    return hl > 24 && hw > 14 ? 'football' : hl > 12 && hw > 7 ? (s === 'multi' && hl < 17 ? 'basketball' : 'futsal') : 'none';
  return 'none';
}

/** Ground and lines of a pitch; `goals`/`hoops` get the positions and headings of what stands on it. */
export function pitchMarkings(f: GroundFeat) {
  const b = obb(f.p);
  const at = frame(b);
  const L = new Lines(0.12);
  const kind = pitchKind(f, b.hl, b.hw);
  const goals: { x: number; z: number; yaw: number; w: number }[] = [];
  const hoops: { x: number; z: number; yaw: number }[] = [];
  const facing = (s: number) => Math.atan2(-b.ux * s, -b.uz * s);
  if (kind === 'football' || kind === 'futsal') {
    const hl = Math.min(b.hl - 2, kind === 'football' ? 52 : 20), hw = Math.min(b.hw - 2, kind === 'football' ? 34 : 12);
    rect(L, at, -hl, -hw, hl, hw);
    L.seg(...at(0, -hw), ...at(0, hw));
    const cr = kind === 'football' ? Math.min(9.15, hw * 0.28) : 3;
    arc(L, at, 0, 0, cr, 0, Math.PI * 2, 40);
    for (const s of [-1, 1]) {
      const pd = kind === 'football' ? Math.min(16.5, hl * 0.3) : 6, pw = kind === 'football' ? Math.min(20.15, hw * 0.62) : Math.min(6, hw * 0.6);
      rect(L, at, s * hl, -pw, s * (hl - pd), pw);
      if (kind === 'football') rect(L, at, s * hl, -Math.min(9.16, pw * 0.45), s * (hl - 5.5), Math.min(9.16, pw * 0.45));
      const [gx, gz] = at(s * (hl - 0.4), 0);
      // w: width over the 5 m kit goal (7.32 m full size, 3 m futsal)
      goals.push({ x: gx, z: gz, yaw: facing(s), w: kind === 'football' ? 1.464 : 0.6 });
    }
  } else if (kind === 'basketball') {
    const hl = Math.min(b.hl - 1, 14), hw = Math.min(b.hw - 1, 7.5);
    rect(L, at, -hl, -hw, hl, hw);
    L.seg(...at(0, -hw), ...at(0, hw));
    arc(L, at, 0, 0, 1.8, 0, Math.PI * 2, 32);
    for (const s of [-1, 1]) {
      rect(L, at, s * hl, -2.45, s * (hl - 5.8), 2.45);
      arc(L, at, s * (hl - 5.8), 0, 1.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 20);
      // three-point line: straight from the end line, then the arc round the basket
      const hu = s * (hl - 1.575), r = Math.min(6.75, hw - 0.5), side = Math.min(hw - 0.9, r);
      const a = Math.asin(side / r);
      L.seg(...at(s * hl, side), ...at(hu - s * Math.cos(a) * r, side));
      L.seg(...at(s * hl, -side), ...at(hu - s * Math.cos(a) * r, -side));
      arc(L, at, hu, 0, r, s > 0 ? Math.PI - a : -a, s > 0 ? Math.PI + a : a, 28);
      // the ring (0.97 m in front of the post's base) over the three-point centre
      const [hx, hz] = at(s * (hl - 0.605), 0);
      hoops.push({ x: hx, z: hz, yaw: facing(s) });
    }
  } else if (kind === 'tennis') {
    const hl = Math.min(b.hl - 3, 11.885), hw = Math.min(b.hw - 2, 5.485), sw = Math.min(hw, 4.115);
    rect(L, at, -hl, -hw, hl, hw);
    L.seg(...at(-hl, -sw), ...at(hl, -sw));
    L.seg(...at(-hl, sw), ...at(hl, sw));
    for (const s of [-1, 1]) L.seg(...at(s * Math.min(6.4, hl * 0.55), -sw), ...at(s * Math.min(6.4, hl * 0.55), sw));
    L.seg(...at(-Math.min(6.4, hl * 0.55), 0), ...at(Math.min(6.4, hl * 0.55), 0));
  }
  return { box: b, at, kind, lines: L, goals, hoops };
}

/** Surface of a pitch: decomposed granite, green paint or turf. */
export function pitchSurface(f: GroundFeat, kind: PitchKind): { tex: BmTexId; tile: number; tint: number } {
  if (/turf|grass/.test(f.u)) return { tex: 'sparse_grass', tile: 3, tint: f.u === 'grass' ? 0xffffff : 0x9ed987 };
  // ('unpaved' is decomposed granite, not paint)
  if (kind === 'basketball' || kind === 'tennis' || /^(concrete|asphalt|acrylic|paved)$/.test(f.u)) return { tex: 'painted_concrete', tile: 9, tint: 0xc9d3c9 };
  return { tex: 'baseball_playground', tile: 5, tint: 0xf3e6d0 };
}

/** A basketball post: pole behind the end line, arm, backboard, ring at 3.05 m. Faces +z. */
export function hoopGeometry() {
  const pole = new THREE.CylinderGeometry(0.075, 0.09, 3.6, 12).translate(0, 1.8, -0.55);
  const arm = new THREE.BoxGeometry(0.1, 0.1, 1.25).translate(0, 3.35, 0.05);
  const brace = new THREE.BoxGeometry(0.06, 0.06, 1.2).rotateX(-0.6).translate(0, 2.95, 0.0);
  const board = new THREE.BoxGeometry(1.8, 1.05, 0.04).translate(0, 3.38, 0.7);
  const ring = new THREE.TorusGeometry(0.23, 0.012, 6, 24).rotateX(Math.PI / 2).translate(0, 3.05, 0.97);
  const ringArm = new THREE.BoxGeometry(0.04, 0.03, 0.15).translate(0, 3.05, 0.78);
  return { metal: mergeGeometries([pole, arm, brace]), board, ring: mergeGeometries([ring, ringArm]) };
}

/**
 * Concrete terraces of a stand, stepping up away from the pitch it adjoins: one row per
 * `tread`, each `rise` higher. Returns the geometry and the solid boxes of the rows that are
 * too high to walk through (x, z, yaw, half length, half depth, height).
 */
export function standGeometry(S: number[], P: number[], tread = 0.85, rise = 0.42, maxRows = 14, white = 0) {
  const n = S.length / 2;
  const pt = (i: number): [number, number] => [S[((i % n) + n) % n * 2], S[((i % n) + n) % n * 2 + 1]];
  const on = Array.from({ length: n }, (_, i) => edgeDist(pt(i)[0], pt(i)[1], P) < 1.2);
  // The longest run of outline points on the pitch edge (wrapping round).
  let best: number[] = [];
  for (let s = 0; s < n; s++) {
    if (!on[s] || on[(s + n - 1) % n]) continue;
    const run: number[] = [];
    for (let k = 0; k < n && on[(s + k) % n]; k++) run.push((s + k) % n);
    if (run.length > best.length) best = run;
  }
  if (best.length < 2 && on.every(Boolean)) best = Array.from({ length: n }, (_, i) => i);
  if (best.length < 2) {
    // No shared edge: the outline edge nearest the pitch.
    let bi = 0, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const [ax, az] = pt(i), [bx, bz] = pt(i + 1);
      const d = edgeDist((ax + bx) / 2, (az + bz) / 2, P);
      if (d < bd) (bd = d), (bi = i);
    }
    best = [bi, (bi + 1) % n];
  }
  // Densify the chain so the rows follow its curve.
  const chain: [number, number][] = [];
  for (let k = 0; k + 1 < best.length; k++) {
    const [ax, az] = pt(best[k]), [bx, bz] = pt(best[k + 1]);
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
    for (let s = 0; s < steps; s++) chain.push([ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps]);
  }
  chain.push(pt(best[best.length - 1]));
  const m = chain.length;
  const nrm: [number, number][] = [];
  const depth: number[] = [];
  for (let i = 0; i < m; i++) {
    const [px, pz] = chain[Math.max(0, i - 1)], [qx, qz] = chain[Math.min(m - 1, i + 1)];
    const l = Math.hypot(qx - px, qz - pz) || 1;
    let nx = -(qz - pz) / l, nz = (qx - px) / l;
    const [cx, cz] = chain[i];
    if (!inPoly(cx + nx * 1.0, cz + nz * 1.0, S) && inPoly(cx - nx * 1.0, cz - nz * 1.0, S)) (nx = -nx), (nz = -nz);
    nrm.push([nx, nz]);
    let d = 0.3;
    while (d < 40 && inPoly(cx + nx * (d + 0.25), cz + nz * (d + 0.25), S)) d += 0.25;
    depth.push(Math.max(0, d - 0.2));
  }
  // Two material groups: the bare wings (0) and, within `white` of the middle, the painted centre (1).
  const pos: number[][] = [[], []], uv: number[][] = [[], []];
  let tgt = 0;
  const quad = (a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[]) => {
    pos[tgt].push(...a, ...b, ...c, ...a, ...c, ...d);
    uv[tgt].push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };
  const boxes: [number, number, number, number, number, number][] = [];
  // A stand outline mapped over the slope behind it is deeper than the rows on it.
  for (let i = 0; i < m; i++) depth[i] = Math.min(depth[i], maxRows * tread);
  const rows = Math.ceil(Math.max(...depth) / tread - 0.01);
  let along = 0;
  const alongAt = chain.map((c, i) => (i ? (along += Math.hypot(c[0] - chain[i - 1][0], c[1] - chain[i - 1][1])) : 0));
  for (let k = 0; k < rows; k++) {
    const o0 = k * tread, o1 = (k + 1) * tread, y0 = k * rise, y1 = (k + 1) * rise;
    const inc = (i: number) => depth[i] >= o1 - 0.01;
    const off = (i: number, o: number) => [chain[i][0] + nrm[i][0] * o, chain[i][1] + nrm[i][1] * o];
    for (let i = 0; i + 1 < m; i++) {
      if (!inc(i) || !inc(i + 1)) continue;
      tgt = white > 0 && Math.abs((alongAt[i] + alongAt[i + 1]) / 2 - along / 2) < white ? 1 : 0;
      const [a0x, a0z] = off(i, o0), [b0x, b0z] = off(i + 1, o0), [a1x, a1z] = off(i, o1), [b1x, b1z] = off(i + 1, o1);
      // tread
      quad([a0x, y1, a0z], [b0x, y1, b0z], [b1x, y1, b1z], [a1x, y1, a1z], [a0x, a0z], [b0x, b0z], [b1x, b1z], [a1x, a1z]);
      // riser
      const ua = alongAt[i], ub = alongAt[i + 1];
      quad([a0x, y0, a0z], [b0x, y0, b0z], [b0x, y1, b0z], [a0x, y1, a0z], [ua, y0], [ub, y0], [ub, y1], [ua, y1]);
      // back wall where the next row stops
      const nk = (j: number) => depth[j] >= o1 + tread - 0.01;
      if (!nk(i) || !nk(i + 1)) quad([a1x, 0, a1z], [b1x, 0, b1z], [b1x, y1, b1z], [a1x, y1, a1z], [ua, 0], [ub, 0], [ub, y1], [ua, y1]);
      // ends of the row
      for (const [j, other] of [[i, i - 1], [i + 1, i + 2]]) {
        if (other >= 0 && other < m && inc(other)) continue;
        const [p0x, p0z] = off(j, o0), [p1x, p1z] = off(j, o1);
        quad([p0x, 0, p0z], [p1x, 0, p1z], [p1x, y1, p1z], [p0x, y1, p0z], [0, 0], [tread, 0], [tread, y1], [0, y1]);
      }
      if (y1 > 0.9) {
        const cx = (a0x + b0x + a1x + b1x) / 4, cz = (a0z + b0z + a1z + b1z) / 4;
        const dx = b0x - a0x, dz = b0z - a0z, l = Math.hypot(dx, dz);
        boxes.push([cx, cz, Math.atan2(-dz, dx), l / 2 + 0.05, tread / 2, y1]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...pos[0], ...pos[1]], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([...uv[0], ...uv[1]].map((v) => v / 2.5), 2));
  g.addGroup(0, pos[0].length / 3, 0);
  g.addGroup(pos[0].length / 3, pos[1].length / 3, 1);
  g.computeVertexNormals();
  // The middle of the front edge: where, which way the rows climb, how deep they go there.
  let im = 0;
  for (let i = 0; i < m; i++) if (Math.abs(alongAt[i] - along / 2) < Math.abs(alongAt[im] - along / 2)) im = i;
  const mid = { x: chain[im][0], z: chain[im][1], nx: nrm[im][0], nz: nrm[im][1], depth: depth[im], rows: Math.ceil(depth[im] / tread - 0.01) };
  return { geo: g, boxes, top: rows * rise, len: along, mid, chain, nrm, depth, alongAt };
}

/**
 * The block over the road of a gate building. 홍문관 (`hongmun`): where the outline crosses
 * the road, teal glass behind white fins with a white band at each 4 m storey, a tiled soffit
 * with two stepped beams along the road. Any other: glass between stone spandrels, a stone
 * soffit with light panels. Both have a roof. Returns meshes; `jambs` are the stone-clad walls either side
 * of the opening (start, end, the side the opening is on).
 */
export function portalMeshes(pt: Portal, hongmun = false) {
  const p = pt.p;
  const n = p.length / 2;
  const [ax, az] = pt.a, [bx, bz] = pt.b;
  const l = Math.hypot(bx - ax, bz - az) || 1;
  const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux;
  const nd = (i: number) => p[i * 2] * nx + p[i * 2 + 1] * nz;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) (lo = Math.min(lo, nd(i))), (hi = Math.max(hi, nd(i)));
  const onCut = (i: number) => Math.abs(nd(i) - lo) < 0.05 || Math.abs(nd(i) - hi) < 0.05;
  const storey = 4;
  const y0 = pt.y0, top = pt.h;
  // The block over the road (홍문관's): teal reflective curtain wall behind dense white fins,
  // a thin white band at every floor, a white fascia over the soffit and a white parapet.
  const glass: THREE.BufferGeometry[] = [], fins: THREE.BufferGeometry[] = [], stone: THREE.BufferGeometry[] = [], mull: THREE.BufferGeometry[] = [];
  const faces: { x0: number; z0: number; x1: number; z1: number }[] = [];
  const fascia = 0.6, parapet = 1.0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (onCut(i) && onCut(j) && Math.abs(nd(i) - nd(j)) < 0.1) continue; // shared with a wing
    const x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 0.3) continue;
    faces.push({ x0, z0, x1, z1 });
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const ex = (x1 - x0) / len, ez = (z1 - z0) / len;
    // outward normal (away from the outline's inside)
    let ox = ez, oz = -ex;
    if (inPoly(mx + ox * 0.5, mz + oz * 0.5, p)) (ox = -ox), (oz = -oz);
    // rotateY(th) turns +z to the outward normal and +x along the edge
    const th = Math.atan2(ox, oz);
    const place = (g: THREE.BufferGeometry, y: number, out: number) => g.rotateY(th).translate(mx + ox * out, y, mz + oz * out);
    const u0 = Math.round((x0 * 7.3 + z0 * 3.1) / 1.5) * 1.5;
    if (!hongmun) {
      // Any other block over a road: glass between stone spandrels, one per storey, mullions
      // every 1.5 m.
      const gh = top - y0 - 3.2;
      const pg = new THREE.PlaneGeometry(len, gh);
      const pu = pg.attributes.uv as THREE.BufferAttribute;
      for (let q = 0; q < pu.count; q++) pu.setXY(q, (u0 + pu.getX(q) * len) / 12, (pu.getY(q) * gh) / 16);
      glass.push(place(pg, y0 + 2.2 + gh / 2, -0.06));
      stone.push(place(new THREE.BoxGeometry(len + 0.3, 2.2, 0.5), y0 + 1.1, 0));
      for (let y = y0 + 2.2 + storey - 0.9; y < top - 1.4; y += storey) stone.push(place(new THREE.BoxGeometry(len + 0.3, 0.9, 0.42), y + 0.45, -0.04));
      stone.push(place(new THREE.BoxGeometry(len + 0.3, 1.6, 0.5), top - 0.4, 0));
      const k = Math.max(1, Math.round(len / 1.5));
      for (let s = 1; s < k; s++) {
        const t = s / k - 0.5;
        mull.push(new THREE.BoxGeometry(0.08, gh, 0.14).rotateY(th).translate(mx + ex * len * t, y0 + 2.2 + gh / 2, mz + ez * len * t));
      }
      continue;
    }
    const gb = y0 + fascia, gh = top - parapet - gb;
    // glass from the fascia to the parapet, one texture tile = 8 bays of 1.5 m by 4 storeys
    const pg = new THREE.PlaneGeometry(len, gh);
    const pu = pg.attributes.uv as THREE.BufferAttribute;
    for (let q = 0; q < pu.count; q++) pu.setXY(q, (u0 + pu.getX(q) * len) / 12, (pu.getY(q) * gh) / 16);
    glass.push(place(pg, gb + gh / 2, -0.04));
    // white fascia, floor bands and parapet
    fins.push(place(new THREE.BoxGeometry(len + 0.3, fascia, 0.36), y0 + fascia / 2, 0.1));
    for (let y = gb + storey; y < top - parapet - 0.5; y += storey) fins.push(place(new THREE.BoxGeometry(len + 0.2, 0.22, 0.2), y, 0.08));
    fins.push(place(new THREE.BoxGeometry(len + 0.3, parapet, 0.36), top - parapet / 2, 0.1));
    // vertical fins every 0.75 m, standing proud of the glass
    const k = Math.max(1, Math.round(len / 0.75));
    for (let s = 0; s <= k; s++) {
      const t = s / k - 0.5;
      fins.push(new THREE.BoxGeometry(0.07, gh, 0.32).rotateY(th).translate(mx + ex * len * t + ox * 0.14, gb + gh / 2, mz + ez * len * t + oz * 0.14));
    }
  }
  // soffit: small champagne tiles, with two stepped beams running along the road
  const soffit = new THREE.ShapeGeometry(shapeOf(p)).rotateX(Math.PI / 2).translate(0, y0, 0);
  const sUv = soffit.attributes.uv as THREE.BufferAttribute;
  const st = hongmun ? 1.2 : 1.6;
  for (let i = 0; i < sUv.count; i++) sUv.setXY(i, sUv.getX(i) / st, sUv.getY(i) / st);
  const roof = new THREE.ShapeGeometry(shapeOf(p)).rotateX(Math.PI / 2).translate(0, top + 0.2, 0);
  let u0 = Infinity, u1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const u = (p[i * 2] - ax) * ux + (p[i * 2 + 1] - az) * uz;
    (u0 = Math.min(u0, u)), (u1 = Math.max(u1, u));
  }
  const beams: THREE.BufferGeometry[] = [];
  const bl = u1 - u0 - 0.6, bu = (u0 + u1) / 2;
  if (hongmun && bl > 2 && hi - lo > 8)
    for (const f of [0.3, 0.7]) {
      const v = lo + (hi - lo) * f, cx = ax + ux * bu + nx * v, cz = az + uz * bu + nz * v;
      for (const [w, d, y] of [[2.4, 0.5, y0 - 0.25], [1.2, 0.5, y0 - 0.75]])
        beams.push(new THREE.BoxGeometry(w, d, bl).rotateY(Math.atan2(ux, uz)).translate(cx, y, cz));
    }
  // the jambs: the wing walls along the opening, faced in stone from the road up to the soffit
  const jambs: { x0: number; z0: number; x1: number; z1: number; side: number }[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (!(onCut(i) && onCut(j) && Math.abs(nd(i) - nd(j)) < 0.1)) continue;
    jambs.push({ x0: p[i * 2], z0: p[i * 2 + 1], x1: p[j * 2], z1: p[j * 2 + 1], side: Math.abs(nd(i) - lo) < 0.05 ? -1 : 1 });
  }
  // light panels in the soffit of a plain block: a grid across the opening
  const lights: THREE.BufferGeometry[] = [];
  if (!hongmun)
    for (let u = -l; u <= l * 2; u += 3.5)
      for (let v = lo + 2; v <= hi - 2; v += 3.5) {
        const x = ax + ux * u + nx * v, z = az + uz * u + nz * v;
        if (!inPoly(x, z, p) || edgeDist(x, z, p) < 1) continue;
        lights.push(new THREE.PlaneGeometry(1.2, 1.2).rotateX(Math.PI / 2).rotateY(-Math.atan2(uz, ux)).translate(x, y0 - 0.02, z));
      }
  return {
    glass: glass.length ? mergeGeometries(glass) : null,
    fins: fins.length ? mergeGeometries(fins) : null,
    stone: stone.length ? mergeGeometries(stone) : null,
    mullions: mull.length ? mergeGeometries(mull) : null,
    lights: lights.length ? mergeGeometries(lights) : null,
    soffit,
    beams: beams.length ? mergeGeometries(beams) : null,
    roof,
    jambs,
    faces,
    frame: { ux, uz, nx, nz, lo, hi },
  };
}
