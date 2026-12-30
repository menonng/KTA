// Elevated stations built from a plan (public/data/stations/<key>.json with an "up" block, made by
// tools/world/stationplan/upshell.py): 2호선 대림, 당산, 구로디지털단지. stationshape.ts draws their floors,
// stairs, screen doors, gates and the halls' insides as of any planned station; this draws what stands
// over the street round them, after the photographs of the three (Wikimedia Commons, looked at only):
//
// - along the platforms a wall of a tiled dado, a band of windows and louvres; a steel roof over each
//   platform falling outwards, a ribbed skylight between them over the tracks; columns, rafters, lamps
//   on a duct, the contact wires;
// - the storey under them in grey panels with a ribbon of windows, the station's name on its long sides,
//   and the covered bridges and side buildings with roofs of their own;
// - the exits' flights: a parapet with glass over it, a translucent canopy, a concrete underside.
//
// The surfaces are those of render/aboveground.ts, the station's shell where it has no plan. Heights
// of eaves and ridge, the panels' and the windows' size are estimates read off the photographs.
import * as THREE from 'three';
import { Builder } from './station';
import { LOOKS, bridgeTex, concreteTex, facadeTex, lampTex, nameTex, roofTopTex, roofUnderTex, skylightTex, steelTex, wallTex, type MatKey } from './aboveground';
import { readShape, type Shape } from './stationshape';
import { glass as glazing } from './weathering';
import { dropTreeAfterUpload } from './lean';
import { markSurface } from './viewcull';
import { LINES, stationDef } from '../sim/stations';
import type { Game } from '../wasm/kta_wasm.js';

type P2 = [number, number];
interface Body { y: number; clear: number; top: number; roof: boolean; ring: P2[]; sides: [number, number, number, number, number][] }
interface UpBlock { line: number; yp: number; edge: number; along: [number, number, number, number, number, number][]; bodies: Body[] }
export interface UpPlan { name: string; floors: { y: number; clear: number; line: number }[]; up?: UpBlock }

const BUILD = 800, DROP = 1100, SLICE_MS = 4;
/** Over the platform's floor: the louvres' top, the roof at the eave, over the doors and at the ridge; the wire. */
const WALL_H = 4.3, EAVE_Y = 4.45, INNER_Y = 5.5, RIDGE_Y = 6.1, WIRE = 5.2 - 0.905;
/** Under a body's floor its walls go on for the slab. */
const SLAB = 0.9;
const KEYS: MatKey[] = ['wall', 'facade', 'bridge', 'roofTop', 'roofUnder', 'sky', 'concrete', 'steel', 'lamp', 'glass', 'canopy', 'wire'];

interface Site { plan: UpPlan; up: UpBlock; x: number; z: number; r: number; group: THREE.Group | null }

export class UpPlans {
  readonly group = markSurface(new THREE.Group(), 'stations-up');
  readonly sites: Site[] = [];
  readonly stats = { built: 0, dropped: 0, ms: 0 };
  private jobs = new Map<Site, Generator<void, THREE.Group, void>>();
  private mats = new Map<string, THREE.Material>();
  private shapes: Map<string, Shape> | null = null;

  constructor(plans: unknown[], scene: THREE.Scene, private game: Game, private compile?: (o: THREE.Object3D) => Promise<unknown>) {
    for (const p of plans as UpPlan[]) {
      if (!p.up) continue;
      const A = p.up.along, m = A[A.length >> 1];
      this.sites.push({ plan: p, up: p.up, x: m[0], z: m[1], r: 0, group: null });
    }
    if (this.sites.length) scene.add(this.group);
  }

  /** Build or let go the stations near (x, z). */
  update(x: number, z: number, budget = SLICE_MS) {
    for (const s of this.sites) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (!s.group && d < BUILD) {
        const t = performance.now(), job = (this.jobs.get(s) ?? this.jobs.set(s, this.build(s)).get(s))!;
        let r = job.next();
        while (!r.done && performance.now() - t < budget) r = job.next();
        this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
        if (!r.done) continue;
        this.jobs.delete(s);
        s.group = r.value;
        this.group.add(s.group);
        this.stats.built++;
      } else if (!s.group && d > DROP) this.jobs.delete(s);
      else if (s.group && d > DROP) {
        s.group.removeFromParent();
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
        this.stats.dropped++;
      }
    }
  }

  ensure(x: number, z: number) {
    for (const s of this.sites) if (!s.group && Math.hypot(s.x - x, s.z - z) < BUILD) this.update(s.x, s.z, Infinity);
  }

  /** The core's shapes by name, read once. */
  private shapeOf(name: string): Shape | undefined {
    if (!this.shapes) {
      this.shapes = new Map();
      for (let k = 0; ; k++) {
        const C = this.game.under_shape(k);
        if (!C.length) break;
        const n = this.game.map_name(C[2]);
        if (this.sites.some((s) => s.plan.name === n)) this.shapes.set(n, readShape(C));
      }
    }
    return this.shapes.get(name);
  }

  private mat(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  private *build(s: Site): Generator<void, THREE.Group, void> {
    const { up, plan } = s, name = plan.name, look = LOOKS[name] ?? LOOKS['당산'], color = (LINES[up.line] ?? LINES[2]).color, yp = up.yp;
    const g = new THREE.Group();
    g.name = `up ${name}`;
    const B = {} as Record<MatKey, Builder>;
    for (const k of KEYS) B[k] = new Builder();
    type V3 = [number, number, number];
    /** An upright strip from p to q seen from its right going along; both faces when `two`. */
    const strip = (b: Builder, p: P2, q: P2, lo: [number, number], hi: [number, number], u: [number, number], v: [number, number], two = false) => {
      const a: V3 = [p[0], lo[0], p[1]], c: V3 = [q[0], lo[1], q[1]], d: V3 = [q[0], hi[1], q[1]], e: V3 = [p[0], hi[0], p[1]];
      b.quad(a, c, d, e, [u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]);
      if (two) b.quad(c, a, e, d, [u[1], v[0]], [u[0], v[0]], [u[0], v[1]], [u[1], v[1]]);
    };
    /** A sloping quad and its back. */
    const sheet = (b: Builder, P: V3[], U: P2[], back?: Builder, drop = 0) => {
      b.quad(P[0], P[1], P[2], P[3], U[0], U[1], U[2], U[3]);
      if (back) { const Q = P.map((p): V3 => [p[0], p[1] - drop, p[2]]); back.quad(Q[3], Q[2], Q[1], Q[0], U[3], U[2], U[1], U[0]); }
    };
    /** A bar from a to b, w wide and h high about its line. */
    const beam = (b: Builder, a: V3, c: V3, w: number, h: number) => {
      const run = Math.hypot(c[0] - a[0], c[2] - a[2]), len = Math.hypot(run, c[1] - a[1]);
      if (len < 0.02) return;
      const m = new THREE.BoxGeometry(w, h, len).toNonIndexed();
      m.rotateX(-Math.atan2(c[1] - a[1], run));
      m.rotateY(Math.atan2(c[0] - a[0], c[2] - a[2]));
      m.translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
      b.extra.push(m);
    };
    const flat = (b: Builder, ring: P2[], y: number, upward: boolean, per: number) => {
      const T = THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p[0], p[1])), []);
      for (const t of T) {
        let [p, q, r] = t.map((i) => ring[i]);
        const turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
        if (turn > 0 === upward) [q, r] = [r, q];
        const V = [p, q, r].map((a): V3 => [a[0], y, a[1]]), U = [p, q, r].map((a): P2 => [a[0] / per, a[1] / per]);
        b.quad(V[0], V[1], V[2], V[2], U[0], U[1], U[2], U[2]);
      }
    };

    // ---- along the track, a stretch at a time: roofs, skylight, deck, wires
    const A = up.along, off = (k: number, d: number): P2 => [A[k][0] + A[k][2] * d, A[k][1] + A[k][3] * d], N = A.length - 1;
    const S: number[] = [0];
    for (let k = 1; k <= N; k++) S.push(S[k - 1] + Math.hypot(A[k][0] - A[k - 1][0], A[k][1] - A[k - 1][1]));
    const e = up.edge, P3 = (p: P2, y: number): V3 => [p[0], y, p[1]];
    for (let k = 0; k < N; k++) {
      const u0 = S[k] / 2, u1 = S[k + 1] / 2;
      for (const f of [1, -1]) {
        const w0 = A[k][f > 0 ? 4 : 5] + 0.55, w1 = A[k + 1][f > 0 ? 4 : 5] + 0.55, at = (j: number, d: number) => off(j, f * d), v = (w0 - e) / 2;
        const outer = [at(k, w0), at(k + 1, w1)], inner = [at(k, e - 0.2), at(k + 1, e - 0.2)];
        const Q: V3[] = [P3(inner[0], yp + INNER_Y), P3(inner[1], yp + INNER_Y), P3(outer[1], yp + EAVE_Y), P3(outer[0], yp + EAVE_Y)], U: P2[] = [[u0, 0], [u1, 0], [u1, v], [u0, v]];
        // (seen from above going along with the platform on the right, else the other way round)
        const R = f > 0 ? [Q[3], Q[2], Q[1], Q[0]] : Q, RU = f > 0 ? [U[3], U[2], U[1], U[0]] : U;
        const probe = normalY(R);
        const T = probe > 0 ? R : [...R].reverse(), TU = probe > 0 ? RU : [...RU].reverse();
        sheet(B.roofTop, T.map((p): V3 => [p[0], p[1] + 0.12, p[2]]), TU, B.roofUnder, 0.12);
        beam(B.steel, P3(outer[0], yp + EAVE_Y - 0.02), P3(outer[1], yp + EAVE_Y - 0.02), 0.1, 0.4);
        beam(B.steel, P3(inner[0], yp + INNER_Y - 0.05), P3(inner[1], yp + INNER_Y - 0.05), 0.12, 0.34);
        // the skylight's half
        const ridge = [off(k, 0), off(k + 1, 0)];
        sheet(B.sky, [P3(ridge[0], yp + RIDGE_Y), P3(ridge[1], yp + RIDGE_Y), P3(inner[1], yp + INNER_Y + 0.12), P3(inner[0], yp + INNER_Y + 0.12)], [[u0, 0], [u1, 0], [u1, 1.9], [u0, 1.9]]);
        // the platform's slab under its floor, the duct with the lamps and the signs
        const mid = [at(k, (e + A[k][f > 0 ? 4 : 5]) / 2), at(k + 1, (e + A[k + 1][f > 0 ? 4 : 5]) / 2)], clear = Math.max(...plan.floors.filter((q) => Math.abs(q.y - yp) < 0.1).map((q) => q.clear));
        beam(B.steel, P3(mid[0], yp + clear + 0.06), P3(mid[1], yp + clear + 0.06), 0.24, 0.12);
        if (k % 2 === 0) for (const d of [-0.35, 0.35]) { const [a, b] = mid.map((p, j) => { const i = k + j; return [p[0] + A[i][2] * d, p[1] + A[i][3] * d] as P2; }); beam(B.lamp, P3([a[0] * 0.9 + b[0] * 0.1, a[1] * 0.9 + b[1] * 0.1], yp + clear + 0.02), P3([a[0] * 0.1 + b[0] * 0.9, a[1] * 0.1 + b[1] * 0.9], yp + clear + 0.02), 0.18, 0.08); }
        const lip = at(k, w0 - 0.3), lip1 = at(k + 1, w1 - 0.3), in0 = at(k, e + 0.05), in1 = at(k + 1, e + 0.05);
        const D: V3[] = [P3(in0, yp - 0.42), P3(in1, yp - 0.42), P3(lip1, yp - 0.42), P3(lip, yp - 0.42)], DU: P2[] = [[S[k] / 4, 0], [S[k + 1] / 4, 0], [S[k + 1] / 4, 1], [S[k] / 4, 1]];
        if (normalY(D) > 0) { D.reverse(); DU.reverse(); }
        sheet(B.concrete, D, DU);
        strip(B.concrete, in0, in1, [yp - 1.2, yp - 1.2], [yp - 0.3, yp - 0.3], [S[k] / 4, S[k + 1] / 4], [0, 0.25], true);
        // rafters and a column by the wall every third stretch
        if (k % 3 === 1) {
          beam(B.steel, P3(outer[0], yp + EAVE_Y - 0.16), P3(inner[0], yp + INNER_Y - 0.16), 0.16, 0.3);
          const c = at(k, w0 - 0.82);
          B.steel.box(c[0], yp + (EAVE_Y + 0.2) / 2, c[1], Math.atan2(A[k][2], A[k][3]), 0.22, EAVE_Y + 0.2, 0.22, 1);
        }
        // the wire over the track, its droppers
        const wa = at(k, e - 1.85), wb = at(k + 1, e - 1.85);
        for (const [h, t] of [[WIRE, 0.03], [WIRE + 0.9, 0.025]]) beam(B.wire, P3(wa, yp + h), P3(wb, yp + h), t, t);
        if (k % 3 === 1) B.wire.box(wa[0], yp + WIRE + 0.45, wa[1], 0, 0.015, 0.9, 0.015, 1);
      }
      // the ridge beam, the deck of the tracks, a post between them
      beam(B.steel, P3(off(k, 0), yp + RIDGE_Y - 0.12), P3(off(k + 1, 0), yp + RIDGE_Y - 0.12), 0.2, 0.24);
      beam(B.concrete, P3(off(k, 0), yp - 1.55), P3(off(k + 1, 0), yp - 1.55), 2 * e + 0.4, 0.7);
      if (k % 6 === 3) { const p = off(k, 0); B.steel.box(p[0], yp + (RIDGE_Y - 1.2) / 2, p[1], Math.atan2(A[k][2], A[k][3]), 0.26, RIDGE_Y + 1.2, 0.26, 1); }
      if ((k & 7) === 7) yield;
    }
    // the tracks go on past both ends on their deck between parapets
    for (const [k, o] of [[0, -1], [N, 1]]) {
      const j = k ? N - 1 : 1, d: P2 = [(A[k][0] - A[j][0]) / Math.hypot(A[k][0] - A[j][0], A[k][1] - A[j][1]), (A[k][1] - A[j][1]) / Math.hypot(A[k][0] - A[j][0], A[k][1] - A[j][1])], p = off(k, 0), q: P2 = [p[0] + d[0] * 28, p[1] + d[1] * 28];
      beam(B.concrete, P3(p, yp - 1.5), P3(q, yp - 1.5), 2 * e + 1.2, 0.6);
      beam(B.concrete, P3(p, yp - 2.8), P3(q, yp - 2.8), 2 * e - 1.2, 2);
      for (const f of [-1, 1]) { const a = off(k, f * (e + 0.45)), b: P2 = [a[0] + d[0] * 28, a[1] + d[1] * 28]; beam(B.concrete, P3(a, yp - 0.75), P3(b, yp - 0.75), 0.3, 0.9); }
      void o;
    }
    yield;

    const shape = this.shapeOf(name);
    // ---- the platforms' walls where the core has them: dado, windows, louvres on both faces
    if (shape) for (const w of shape.walls) {
      const f = shape.floors.get(w.f);
      if (!f || f.y < yp - 0.1 || w.kind === 2 || w.kind === 3 || w.kind > 5) continue;
      let u = 0;
      for (let i = 1; i < w.pts.length; i++) {
        const a = w.pts[i - 1], b = w.pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        if (L < 0.02) continue;
        // (between the platforms' ends and the tracks the wall is the same; a stretch over an opening has its own height)
        const lo = a.y0 - yp, nx = ((b.z - a.z) / L) * 0.14, nz = (-(b.x - a.x) / L) * 0.14, V: P2 = [lo / WALL_H, 1], hi: [number, number] = [yp + WALL_H, yp + WALL_H];
        const inn: [P2, P2] = [[a.x, a.z], [b.x, b.z]], out: [P2, P2] = [[a.x - nx, a.z - nz], [b.x - nx, b.z - nz]];
        strip(B.wall, inn[1], inn[0], [b.y0, a.y0], hi, [(u + L) / 3, u / 3], V);
        strip(B.wall, inn[0], inn[1], [a.y0, b.y0], hi, [u / 3, (u + L) / 3], V);
        strip(B.wall, out[0], out[1], [a.y0 - 0.45, b.y0 - 0.45], hi, [u / 3, (u + L) / 3], [(lo - 0.45) / WALL_H, 1], true);
        beam(B.steel, [a.x - nx / 2, yp + WALL_H, a.z - nz / 2], [b.x - nx / 2, yp + WALL_H, b.z - nz / 2], 0.2, 0.08);
        u += L;
      }
      yield;
    }

    // ---- the storey under them, the bridges, the buildings beside
    let best: { a: P2; b: P2; n: P2; y: number; len: number }[] = [];
    for (const q of up.bodies) {
      const area = q.ring.reduce((t, p, i) => { const r = q.ring[(i + 1) % q.ring.length]; return t + p[0] * r[1] - r[0] * p[1]; }, 0), H = q.top - q.y + SLAB, thin = q.roof && Math.abs(area) / 2 < 140;
      let u = 0;
      for (const [x0, z0, x1, z1, kind] of q.sides) {
        const L = Math.hypot(x1 - x0, z1 - z0), a: P2 = [x0, z0], b: P2 = [x1, z1];
        const out: P2 = area > 0 ? [(z1 - z0) / L, -(x1 - x0) / L] : [-(z1 - z0) / L, (x1 - x0) / L];
        // (a panel is seen from outside; the strip's front is to its right)
        const put = (lo: number, hi: number) => {
          const F = thin ? B.bridge : B.facade, per = thin ? 3.8 : 6;
          strip(F, a, b, [lo, lo], [hi, hi], [u / 3, (u + L) / 3], [(lo - q.y + SLAB) / per, (hi - q.y + SLAB) / per], true);
        };
        if (kind === 0) {
          put(q.y - SLAB, q.top);
          if (!q.roof && L > 9) best.push({ a, b, n: out, y: q.top - 0.95, len: L });
        } else if (kind === 1) { put(q.y - SLAB, q.y - 0.05); if (q.top > q.y + 3) put(q.y + 2.75, q.top); }
        else { const o = up.bodies.find((r) => r !== q && r.y === q.y && r.top < q.top - 0.5); if (o && !q.roof) put(o.top - 0.2, q.top); }
        u += L;
      }
      void H;
      flat(B.concrete, q.ring, q.y - SLAB, false, 4);
      if (q.roof) {
        flat(B.roofTop, q.ring, q.top, true, 2);
        for (let i = 0; i < q.ring.length; i++) { const a = q.ring[i], b = q.ring[(i + 1) % q.ring.length]; beam(B.steel, P3(a, q.top + 0.08), P3(b, q.top + 0.08), 0.16, 0.24); }
      } else flat(B.concrete, q.ring, q.top, true, 4);
      yield;
    }
    // the name on the longest free stretch of either side
    best.sort((a, b) => b.len - a.len);
    const first = best[0], second = first && best.find((q) => q.n[0] * first.n[0] + q.n[1] * first.n[1] < -0.7);
    const def = stationDef(name, up.line);
    for (const q of [first, second]) {
      if (!q) continue;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(8.96, 1.4), this.mat(`name|${name}`, () => { const t = nameTex(name, def?.en ?? '', up.line, color); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.35, 0.35, 0.35), roughness: 0.5 }); }));
      m.position.set((q.a[0] + q.b[0]) / 2 + q.n[0] * 0.08, q.y, (q.a[1] + q.b[1]) / 2 + q.n[1] * 0.08);
      m.rotation.y = Math.atan2(q.n[0], q.n[1]);
      m.name = 'name';
      g.add(m);
    }

    // ---- the stairs over the street: glass on the parapets, a canopy, the underside
    const hallY = Math.min(...up.bodies.map((q) => q.y));
    if (shape) {
      const outer = new Set(shape.flights.filter((q) => q.a[1] < hallY - 0.5 && q.b[1] > 0.5).map((q) => q.stair));
      const ends: V3[] = [];
      for (const q of shape.flights) {
        if (!outer.has(q.stair) || q.b[1] < 0.3) continue;
        let [a, b] = [q.a, q.b] as [V3, V3];
        if (a[1] < 0) { const t = -a[1] / (b[1] - a[1]); a = [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t]; }
        ends.push(a, b);
        const run = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / run, dz = (b[2] - a[2]) / run, lift = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
        const inside = (p: V3) => up.bodies.some((r) => r.y < p[1] + 3 && r.y > p[1] - 0.4 && within(r.ring, p[0], p[2]));
        for (const f of [-1, 1]) {
          const o = f * (q.w / 2 + 0.17), pa: V3 = [a[0] - dz * o, a[1], a[2] + dx * o], pb: V3 = [b[0] - dz * o, b[1], b[2] + dx * o];
          strip(B.concrete, [pa[0], pa[2]], [pb[0], pb[2]], [Math.max(0, pa[1] - 0.55), pb[1] - 0.55], [pa[1] + 0.95, pb[1] + 0.95], [0, run / 4], [0, 0.375], true);
          beam(B.steel, lift(pa, 1), lift(pb, 1), 0.3, 0.08);
          strip(B.glass, [pa[0], pa[2]], [pb[0], pb[2]], [pa[1] + 1.04, pb[1] + 1.04], [pa[1] + 2.6, pb[1] + 2.6], [0, run / 1.5], [0, 1], true);
          for (let k = 0, n = Math.max(1, Math.round(run / 2.4)); k <= n; k++) { const t = k / n; B.steel.box(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t + 1.85, pa[2] + (pb[2] - pa[2]) * t, Math.atan2(dx, dz), 0.09, 1.7, 0.09, 1); }
          beam(B.steel, lift(pa, 2.68), lift(pb, 2.68), 0.14, 0.14);
        }
        if (!inside(lift(b, -0.5))) beam(B.canopy, lift(a, 2.8), lift(b, 2.8), q.w + 0.9, 0.06);
        if (b[1] - a[1] > 0.3) beam(B.concrete, lift(a, -0.45), lift(b, -0.45), q.w + 0.3, 0.3);
      }
      for (const l of shape.landings) {
        if (!outer.has(l.stair) || l.y < 0.3) continue;
        flat(B.concrete, l.poly, l.y - 0.5, false, 4);
        flat(B.canopy, l.poly, l.y + 2.8, true, 2);
        for (let i = 0; i < l.poly.length; i++) {
          const a = l.poly[i], b = l.poly[(i + 1) % l.poly.length], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.1 || ends.some((p) => Math.abs(p[1] - l.y) < 0.2 && Math.hypot(p[0] - m[0], p[2] - m[1]) < 0.7)) continue;
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          strip(B.concrete, a, b, [l.y - 0.5, l.y - 0.5], [l.y + 0.95, l.y + 0.95], [0, L / 4], [0, 0.36], true);
          beam(B.steel, P3(a, l.y + 1), P3(b, l.y + 1), 0.3, 0.08);
          strip(B.glass, a, b, [l.y + 1.04, l.y + 1.04], [l.y + 2.6, l.y + 2.6], [0, L / 1.5], [0, 1], true);
          beam(B.steel, P3(a, l.y + 2.68), P3(b, l.y + 2.68), 0.14, 0.14);
        }
      }
    }
    yield;

    // ---- meshes (the materials of aboveground.ts: a little glow under the roofs, where no light is placed)
    const glow = (t: THREE.Texture, k: number, rough: number) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(k, k, k), roughness: rough });
    const make: Record<MatKey, () => THREE.Material> = {
      wall: () => glow(wallTex(look.dado), 0.16, 0.55),
      facade: () => new THREE.MeshStandardMaterial({ map: facadeTex(color), roughness: 0.5, metalness: 0.25 }),
      bridge: () => new THREE.MeshStandardMaterial({ map: bridgeTex(), roughness: 0.5, metalness: 0.2 }),
      roofTop: () => new THREE.MeshStandardMaterial({ map: roofTopTex(), roughness: 0.45, metalness: 0.4 }),
      roofUnder: () => glow(roofUnderTex(), 0.2, 0.75),
      sky: () => new THREE.MeshStandardMaterial({ map: skylightTex(), roughness: 0.4, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
      concrete: () => glow(concreteTex(), 0.1, 0.92),
      steel: () => new THREE.MeshStandardMaterial({ map: steelTex(look.steel), roughness: 0.55, metalness: 0.3 }),
      lamp: () => { const t = lampTex(); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.9, 0.9, 0.85), roughness: 0.4 }); },
      glass: () => glazing({ key: 'above-rail', tint: 0x5f6e6a, dirt: 0.5 }),
      canopy: () => new THREE.MeshStandardMaterial({ map: skylightTex(), roughness: 0.35, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
      wire: () => new THREE.MeshStandardMaterial({ map: steelTex('#4b3f36'), roughness: 0.5, metalness: 0.4 }),
    };
    for (const k of KEYS) {
      const geo = B[k].geometry();
      B[k].free();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, this.mat(k === 'wall' ? `wall|${look.dado}` : k === 'steel' ? `steel|${look.steel}` : k === 'facade' ? `facade|${color}` : k, make[k]));
      m.name = k;
      if (k === 'sky' || k === 'canopy') m.renderOrder = 2;
      m.castShadow = !['sky', 'canopy', 'glass', 'wire', 'lamp'].includes(k);
      m.receiveShadow = true;
      g.add(m);
      yield;
    }
    dropTreeAfterUpload(g);
    void this.compile?.(g);
    return g;
  }
}

/** The way a quad faces, up or down. */
function normalY(P: [number, number, number][]): number {
  const a = [P[1][0] - P[0][0], P[1][2] - P[0][2]], b = [P[2][0] - P[0][0], P[2][2] - P[0][2]];
  return a[1] * b[0] - a[0] * b[1];
}

function within(p: P2[], x: number, z: number): boolean {
  let r = false;
  p.forEach((a, i) => { const b = p[(i || p.length) - 1]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) r = !r; });
  return r;
}
