// The shells of planned stations over the street (public/data/stations/<key>.json whose
// platforms stand high: line 2's 당산, 대림, 구로디지털단지, 신대방). stationshape.ts draws the
// plan's floors, flights, screen doors, gates and signs as in any planned station, with nothing
// over a platform (floors[].open); this draws what stands round them in the open, along the
// plan's own outlines, with the finishes of aboveground.ts (photographs of 당산 and 대림,
// Wikimedia Commons, looked at only):
//
// - the platforms: the outer wall (tiled dado, bronze windows, louvres), its roof falling
//   outwards from the tracks, a ribbed skylight over them, rafters, posts and light strips;
// - their arms out to the change (당산, photographs of 2006): glazed walls between grey posts, a
//   handrail, a roof of grey tubes side by side;
// - the storey of the hall under the tracks: its cladding, slab and roof, the station's name;
// - the flights outside them: the change's shafts and the street exits, clad, with their roofs.
//
// Storey heights, roof pitch and the size of panels and tubes are estimates off the photographs.
import * as THREE from 'three';
import { Builder } from './station';
import { glass as glazing } from './weathering';
import { dropTreeAfterUpload } from './lean';
import { markSurface } from './viewcull';
import { LINES, stationDef } from '../sim/stations';
import { canopyOf } from '../sim/stationlooks';
import { ABOVE_LOOKS, WALL_H, bridgeTex, concreteTex, facadeTex, lampTex, nameTex, roofTopTex, roofUnderTex, skylightTex, steelTex, wallTex } from './aboveground';

type P2 = [number, number];
type P3 = [number, number, number];
interface Floor { id: string; line: number; y: number; role: string; clear: number; outline: P2[] }
interface Plan {
  name: string;
  floors: Floor[];
  stairs: { from: string; to: string; path: P3[]; w: number }[];
  rooms?: { floor: string; poly: P2[] }[];
  lifts?: { at: P2; yaw: number; floors: string[] }[];
  exits: { path: P3[]; w: number }[];
  columns: { floor: string; at: P2; size: number }[];
  platforms: { form: string; floors: string[]; axis: P2[]; edge: number }[];
  surface?: unknown;
}
interface Site { plan: Plan; x: number; z: number; group: THREE.Group | null }

/** A platform this far over the street stands in the open on its viaduct (m). */
const HIGH = 3;
const BUILD = 800, DROP = 1100, SLICE_MS = 4;
/** Roof over a platform: beside the tracks, and from FALL m out of them; the skylight's ridge. */
const INNER = 5.5, EAVE = 4.45, FALL = 4.6, RIDGE = 6.1;
/** Outside face of a wall from the plan's outline. */
const OUT = 0.17;
/** The windows of a platform's wall, from the tiles' sill to the louvres (aboveground.ts wallTex). */
const SILL = 1.15, HEAD = 2.8;

const inPoly = (P: P2[], x: number, z: number) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};

const KEYS = ['wall', 'facade', 'bridge', 'roofTop', 'roofUnder', 'sky', 'concrete', 'steel', 'tube', 'lamp', 'glass', 'post', 'dark'] as const;
type Key = (typeof KEYS)[number];

export class AloftPlans {
  readonly group = markSurface(new THREE.Group(), 'aloftplans');
  readonly sites: Site[] = [];
  private mats = new Map<string, THREE.Material>();
  private jobs = new Map<Site, Generator<void, THREE.Group, void>>();
  stats = { built: 0, dropped: 0, ms: 0 };

  static has(p: unknown) {
    const q = p as Plan;
    return !q.surface && q.floors.some((f) => f.role === 'platform' && f.y > HIGH);
  }

  constructor(plans: unknown[], scene: THREE.Scene, private compile?: (o: THREE.Object3D) => Promise<unknown>) {
    this.group.matrixAutoUpdate = false;
    for (const p of plans as Plan[]) {
      if (!AloftPlans.has(p)) continue;
      const o = p.floors.find((f) => f.role === 'platform' && f.y > HIGH)!.outline;
      this.sites.push({ plan: p, x: o.reduce((a, q) => a + q[0], 0) / o.length, z: o.reduce((a, q) => a + q[1], 0) / o.length, group: null });
    }
    if (this.sites.length) scene.add(this.group);
  }

  update(x: number, z: number, budget = SLICE_MS) {
    for (const s of this.sites) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (!s.group && d < BUILD) {
        const t = performance.now(), job = this.jobs.get(s) ?? this.build(s.plan);
        this.jobs.set(s, job);
        let r = job.next();
        while (!r.done && performance.now() - t < budget) r = job.next();
        this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
        if (!r.done) continue;
        this.jobs.delete(s);
        this.group.add((s.group = r.value));
        this.stats.built++;
      } else if (d > DROP) {
        this.jobs.delete(s);
        if (!s.group) continue;
        s.group.removeFromParent();
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
        this.stats.dropped++;
      }
    }
  }

  /** Build what stands within r now (debug shots). */
  ensure(x: number, z: number, r = BUILD) {
    for (const s of this.sites) if (!s.group && Math.hypot(s.x - x, s.z - z) < r) this.update(s.x, s.z, Infinity);
  }

  private mat(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  private *build(p: Plan): Generator<void, THREE.Group, void> {
    const g = new THREE.Group();
    g.name = `aloft plan ${p.name}`;
    const decks = p.floors.filter((f) => f.role === 'platform' && f.y > HIGH), halls = p.floors.filter((f) => f.role !== 'platform' && f.y > HIGH);
    // (rooms and shops that stand out of their floor's outline are clad as parts of the storey)
    for (const q of p.rooms ?? []) {
      const f = halls.find((h) => h.id === q.floor), c = q.poly.reduce((a, v) => [a[0] + v[0] / q.poly.length, a[1] + v[1] / q.poly.length], [0, 0]);
      if (f && !inPoly(f.outline, c[0], c[1])) halls.push({ ...f, id: '', role: 'annex', outline: q.poly });
    }
    const row = p.platforms.find((q) => q.floors.includes(decks[0].id))!, line = decks[0].line, yp = decks[0].y;
    // (the steel, the posts and the roof as its photographs show them, where there are some)
    const paint = canopyOf(p.name, line), base = ABOVE_LOOKS[stationDef(p.name, line).name] ?? ABOVE_LOOKS['당산'];
    const look = { dado: p.name === '당산' ? 'glazed' as const : base.dado, steel: paint?.steel ?? base.steel, post: paint?.post.color ?? base.steel, roof: paint?.roof ?? '#ffffff' }, color = (LINES[line] ?? LINES[2]).color;
    const B = {} as Record<Key, Builder>;
    for (const k of KEYS) B[k] = new Builder();

    // --- the axis: how far out of it a place lies, and how far along
    const leg: { a: P2; d: P2; l: number; s: number }[] = [];
    let axisLen = 0;
    for (let i = 1; i < row.axis.length; i++) {
      const [a, b] = [row.axis[i - 1], row.axis[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      leg.push({ a, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l, s: axisLen });
      axisLen += l;
    }
    /** [across (left negative), along] of the nearest leg, its end ones going on. */
    const frame = (x: number, z: number): P2 => {
      let best: P2 = [0, 0], m = Infinity;
      leg.forEach((q, i) => {
        const dx = x - q.a[0], dz = z - q.a[1], t = dx * q.d[0] + dz * q.d[1], c = Math.max(i ? 0 : -Infinity, Math.min(i === leg.length - 1 ? Infinity : q.l, t));
        const e = Math.hypot(dx - q.d[0] * c, dz - q.d[1] * c);
        if (e < m) { m = e; best = [-dx * q.d[1] + dz * q.d[0], q.s + t]; }
      });
      return best;
    };
    /** The place `o` across and `s` along the axis. */
    const at = (o: number, s: number): P2 => {
      const q = leg.find((l, i) => s <= l.s + l.l || i === leg.length - 1)!, t = s - q.s;
      return [q.a[0] + q.d[0] * t - q.d[1] * o, q.a[1] + q.d[1] * t + q.d[0] * o];
    };
    const e0 = row.form === 'side' ? row.edge - 0.25 : 0;
    const roofY = (x: number, z: number) => yp + INNER + (EAVE - INNER) * Math.min(1, Math.max(0, (Math.abs(frame(x, z)[0]) - e0) / FALL));

    /** How far out the platforms' own strip reaches, and a metre more: beyond lie the arms to the change. */
    const reachOf = (f: Floor, s: number) => {
      const side = Math.sign(f.outline.reduce((a, q) => a + frame(q[0], q[1])[0], 0));
      let o = row.edge + 0.3;
      while (o < 60 && inPoly(f.outline, ...at(side * (o + 0.2), s))) o += 0.2;
      return o;
    };
    const widths = decks.flatMap((f) => Array.from({ length: 41 }, (_, i) => reachOf(f, (axisLen * (i + 0.5)) / 41))).sort((a, b) => a - b), ARM = widths[widths.length >> 1] + 1;

    // --- strokes
    const face = (k: Key, a: P2, b: P2, ya: P2, yb: P2, m: number, v0: number, v1: number, two = true, u0 = 0) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / m + u0, q = [[a[0], ya[0], a[1]], [b[0], yb[0], b[1]], [b[0], yb[1], b[1]], [a[0], ya[1], a[1]]];
      B[k].quad(q[0], q[1], q[2], q[3], [u0, v0], [l, v0], [l, v1], [u0, v1]);
      if (two) B[k].quad(q[1], q[0], q[3], q[2], [l, v0], [u0, v0], [u0, v1], [l, v1]);
    };
    const bar = (k: Key, a: P3, b: P3, w: number, h = w, round = false) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), run = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (l < 0.02) return;
      const c = (round ? new THREE.CylinderGeometry(w / 2, w / 2, l, 12, 1, true).rotateX(Math.PI / 2) : new THREE.BoxGeometry(w, h, l)).toNonIndexed(), t = c.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < t.count; i++) round ? t.setXY(i, t.getX(i) * w * 3, t.getY(i) * l) : t.setXY(i, t.getX(i) * l, t.getY(i));
      B[k].extra.push(c.rotateX(-Math.atan2(b[1] - a[1], run)).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
    };
    /** A sheet over a ring less `holes`, at y(x, z), seen from above or below; cut into pieces of `step` m (those `keep` holds). */
    const sheet = (k: Key, ring: P2[], holes: P2[][], y: (x: number, z: number) => number, up: boolean, m: number, step = 1e9, keep?: (x: number, z: number) => boolean) => {
      const R = ring.map((q) => new THREE.Vector2(q[0], q[1])), H = holes.map((h) => h.map((q) => new THREE.Vector2(q[0], q[1]))), all = [...R, ...H.flat()];
      const uv = (q: P2) => { const f = frame(q[0], q[1]); return [f[0] / m, f[1] / m]; };
      const put = (a: P2, b: P2, c: P2): void => {
        const L = [[a, b, c], [b, c, a], [c, a, b]].map((t) => ({ t, l: Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]) })).sort((s, t) => t.l - s.l)[0];
        if (L.l > step) {
          const [s, t, o] = L.t, h: P2 = [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2];
          put(s, h, o);
          put(h, t, o);
          return;
        }
        if (keep && !keep((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) return;
        const above = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, [e, f] = above === up ? [b, c] : [c, b];
        const P = (q: P2) => [q[0], y(q[0], q[1]), q[1]];
        B[k].quad(P(a), P(e), P(f), P(f), uv(a), uv(e), uv(f), uv(f));
      };
      for (const [i, j, n] of THREE.ShapeUtils.triangulateShape(R, H)) put([all[i].x, all[i].y], [all[j].x, all[j].y], [all[n].x, all[n].y]);
    };
    const ways = [...p.stairs, ...p.exits].map((q) => ({ path: q.path[0][2] <= q.path[q.path.length - 1][2] ? q.path : [...q.path].reverse(), w: q.w }));
    /** The flights that come up through a slab at y over the ring: from where their headroom meets it. */
    const holesAt = (ring: P2[], y: number) => {
      const H: P2[][] = [];
      for (const { path, w } of ways) {
        const top = path[path.length - 1];
        if (path[0][2] > y || top[2] < y) continue;
        const cut: P2[] = [];
        for (let i = path.length - 1; i > 0; i--) {
          const [q, r] = [path[i], path[i - 1]], lim = y - 2.75;
          if (!cut.length) { const l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; cut.push([q[0] + ((q[0] - r[0]) / l) * 0.1, q[1] + ((q[1] - r[1]) / l) * 0.1]); }
          if (r[2] >= lim) { cut.push([r[0], r[1]]); continue; }
          const t = Math.max(0, Math.min(1, (q[2] - lim) / (q[2] - r[2] || 1)));
          cut.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]);
          break;
        }
        const a = cut[0], b = cut[cut.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: P2 = [(-(b[1] - a[1]) / l) * (w / 2 + 0.12), ((b[0] - a[0]) / l) * (w / 2 + 0.12)];
        const h: P2[] = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]];
        if (h.every((q) => inPoly(ring, q[0], q[1]))) H.push(h);
      }
      return H;
    };
    /** Edge a-b of floor f in stretches: wall (0), a flight's way out (1: closed over its headroom); none where another floor of its height goes on. */
    const solid = (f: Floor, a: P2, b: P2): [number, number, number][] => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.25)), d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], gaps: P2[] = [];
      for (const { path, w } of ways) for (let i = 1; i < path.length; i++) {
        const [r, t] = [path[i - 1], path[i]], side = (v: number[]) => (v[0] - a[0]) * d[1] - (v[1] - a[1]) * d[0], c = side(r), e = side(t);
        // (ends on the edge count: an exit starts there)
        if (Math.min(c, e) > 0.6 || Math.max(c, e) < -0.6 || Math.abs(c - e) < 0.05) continue;
        const k = Math.max(0, Math.min(1, c / (c - e))), y = r[2] + (t[2] - r[2]) * k;
        if (y < f.y - 2.6 || y > f.y + 1.5) continue;
        const u = (r[0] + (t[0] - r[0]) * k - a[0]) * d[0] + (r[1] + (t[1] - r[1]) * k - a[1]) * d[1];
        gaps.push([u - w / 2 - 0.15, u + w / 2 + 0.15]);
      }
      const others = [...p.floors, ...halls.filter((q) => q.role === 'annex')].filter((q) => q !== f && Math.abs(q.y - f.y) < 0.3), R: [number, number, number][] = [];
      for (let k = 0, s = 0, was = -1; k <= n; k++) {
        const u = ((k + 0.5) * l) / n, c: P2 = [a[0] + d[0] * u, a[1] + d[1] * u];
        const now = k === n || others.some((q) => [-0.3, 0.3].some((o) => inPoly(q.outline, c[0] - d[1] * o, c[1] + d[0] * o))) ? -1 : gaps.some((q) => u > q[0] && u < q[1]) ? 1 : 0;
        if (now === was) continue;
        if (was >= 0) R.push([(s * l) / n, (k * l) / n, was]);
        [s, was] = [k, now];
      }
      return R;
    };
    const edges = (R: P2[]) => {
      const n = R.length, sg = Math.sign(R.reduce((a, q, i) => a + q[0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * q[1], 0));
      return R.map((a, i) => {
        const b = R[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        // (out of the ring)
        return { a, b, l, d, out: [d[1] * sg, -d[0] * sg] as P2 };
      }).filter((e) => e.l > 0.05);
    };

    // --- the platforms
    for (const f of decks) {
      const slab = f.y - 1.2, holes = holesAt(f.outline, slab), armed = f.outline.some((q) => Math.abs(frame(q[0], q[1])[0]) > ARM);
      sheet('concrete', f.outline, holes, () => slab, false, 4);
      sheet('roofUnder', f.outline, [], roofY, false, 2, 4);
      sheet('roofTop', f.outline, [], (x, z) => roofY(x, z) + 0.14, true, 2, 4);
      yield;
      for (const { a, b, l, d, out } of edges(f.outline)) {
        const m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ac = Math.abs(frame(m[0], m[1])[0]), pt = (u: number, o: number): P2 => [a[0] + d[0] * u + out[0] * o, a[1] + d[1] * u + out[1] * o];
        const y = (q: P2) => roofY(q[0], q[1]);
        // the platform's edge: the slab's face, a gutter along the roof over the doors
        if (Math.abs(ac - row.edge) < 0.45) {
          face('concrete', a, b, [slab, f.y - 0.02], [slab, f.y - 0.02], 4, 0, 0.3);
          bar('steel', [a[0], y(a) + 0.02, a[1]], [b[0], y(b) + 0.02, b[1]], 0.16, 0.3);
          continue;
        }
        // (an arm: its middle or its far end lies out of the platform's own strip)
        const arm = armed && Math.max(Math.abs(frame(a[0], a[1])[0]), Math.abs(frame(b[0], b[1])[0])) > ARM;
        face('concrete', pt(-OUT, OUT), pt(l + OUT, OUT), [slab, f.y], [slab, f.y], 4, 0, 0.3);
        bar('steel', [pt(-OUT, OUT)[0], y(a) - 0.06, pt(-OUT, OUT)[1]], [pt(l + OUT, OUT)[0], y(b) - 0.06, pt(l + OUT, OUT)[1]], 0.22, 0.42);
        for (const [u0, u1, way] of solid(f, a, b)) {
          if (way) {
            const s = pt(u0, 0.08), t = pt(u1, 0.08);
            face('steel', s, t, [f.y + 2.9, y(s)], [f.y + 2.9, y(t)], 1, 0, 1);
            continue;
          }
          if (!arm) {
            for (const o of [0.01, OUT]) {
              const s = pt(u0, o), t = pt(u1, o);
              for (const [h0, h1] of [[0, SILL], [HEAD, WALL_H]]) face('wall', s, t, [f.y + h0, f.y + h1], [f.y + h0, f.y + h1], 3, h0 / WALL_H, h1 / WALL_H, true, u0 / 3);
              face('steel', s, t, [f.y + WALL_H, y(s)], [f.y + WALL_H, y(t)], 1, 0, 1);
            }
            // the windows between the tiles and the louvres: real panes in dark frames, a lower light in four
            // opened outwards at its foot
            const s = pt(u0, OUT / 2), t = pt(u1, OUT / 2), bays = Math.max(1, Math.round((u1 - u0) / 1.05)), mid = f.y + SILL + 0.72;
            face('glass', s, t, [mid, f.y + HEAD], [mid, f.y + HEAD], 1.05, 0.4, 1);
            for (const [h, w, z] of [[SILL, OUT + 0.06, 0.06], [mid - f.y, 0.08, 0.06], [HEAD, OUT, 0.07]]) bar('dark', [s[0], f.y + h, s[1]], [t[0], f.y + h, t[1]], w, z);
            for (let k = 0; k <= bays; k++) {
              const u = u0 + ((u1 - u0) * k) / bays, c = pt(u, OUT / 2), e = pt(u0 + ((u1 - u0) * (k + 1)) / bays, OUT / 2);
              bar('dark', [c[0], f.y + SILL, c[1]], [c[0], f.y + HEAD, c[1] + 0.001], k % 4 ? 0.075 : 0.16);
              if (k === bays) break;
              if (k % 4 !== 2) { face('glass', c, e, [f.y + SILL, mid], [f.y + SILL, mid], 1.05, 0, 0.4); continue; }
              const low = (q: P2): P3 => [q[0] + out[0] * 0.24, mid - 0.66, q[1] + out[1] * 0.24], top = (q: P2): P3 => [q[0], mid - 0.03, q[1]], [A, C, D, E] = [low(c), low(e), top(e), top(c)];
              B.glass.quad(A, C, D, E, [0, 0], [1, 0], [1, 0.4], [0, 0.4]);
              for (const [m, n] of [[A, C], [C, D], [E, A]]) bar('dark', m, n, 0.05);
            }
            continue;
          }
          const s = pt(u0, 0.08), t = pt(u1, 0.08), n = Math.max(1, Math.round((u1 - u0) / 2.4)), w = pt(u0, -0.12);
          face('glass', s, t, [f.y + 0.12, y(s)], [f.y + 0.12, y(t)], 1.2, 0, 3.6);
          for (let k = 0; k <= n; k++) {
            const c = pt(u0 + ((u1 - u0) * k) / n, 0.08);
            bar('post', [c[0], f.y, c[1]], [c[0], y(c), c[1] + 0.001], 0.2);
          }
          // skirting, the row of opening lights, the handrail and its bars
          for (const [h, z] of [[0.06, 0.12], [1.55, 0.1], [2.05, 0.1]]) bar('steel', [s[0], f.y + h, s[1]], [t[0], f.y + h, t[1]], 0.12, z);
          const v = pt(u1, -0.12);
          for (const h of [0.95, 0.2]) bar('steel', [w[0], f.y + h, w[1]], [v[0], f.y + h, v[1]], 0.05);
          const c = Math.max(1, Math.round((u1 - u0) / 0.3));
          for (let k = 0; k <= c; k++) { const q = pt(u0 + ((u1 - u0) * k) / c, -0.12); bar('steel', [q[0], f.y + (k % 8 ? 0.2 : 0), q[1]], [q[0], f.y + 0.95, q[1] + 0.001], 0.025); }
        }
        yield;
      }
      // (stationshape.ts leaves the slim posts of a platform in the open)
      for (const c of p.columns) if (c.floor === f.id && c.size < 0.6) bar('post', [c.at[0], f.y, c.at[1]], [c.at[0], roofY(...c.at), c.at[1] + 0.001], c.size);
      // rafters, posts by the wall, light strips; over the arms tubes side by side
      const us = f.outline.map((q) => frame(q[0], q[1])), s0 = Math.min(...us.map((q) => q[1])), s1 = Math.max(...us.map((q) => q[1]));
      const side = Math.sign(us.reduce((a, q) => a + q[0], 0)), far = Math.max(...us.map((q) => Math.abs(q[0])));
      const reach = (s: number, from: number) => { let o = from; while (o < far + 0.5 && inPoly(f.outline, ...at(side * (o + 0.25), s))) o += 0.25; return o; };
      for (let s = s0 + 1; s < s1; s += 5) {
        const o = reach(s, row.edge + 0.05), w = Math.min(o, ARM - 1);
        if (o < row.edge + 1) continue;
        const [i, e] = [at(side * row.edge, s), at(side * w, s)];
        bar('steel', [i[0], roofY(...i) - 0.17, i[1]], [e[0], roofY(...e) - 0.17, e[1]], 0.16, 0.3);
        // each a truss: a lower chord, struts to and fro between the two
        const n = Math.max(2, Math.round((w - row.edge) / 0.9)), lo = (q: P2) => roofY(q[0], q[1]) - 0.85, up = (q: P2) => roofY(q[0], q[1]) - 0.3;
        bar('steel', [i[0], lo(i), i[1]], [e[0], lo(e), e[1]], 0.09, 0.09);
        for (let k = 0; k < n; k++) { const [q, r] = [at(side * (row.edge + ((w - row.edge) * k) / n), s), at(side * (row.edge + ((w - row.edge) * (k + 1)) / n), s)]; bar('steel', k % 2 ? [q[0], lo(q), q[1]] : [q[0], up(q), q[1]], k % 2 ? [r[0], up(r), r[1]] : [r[0], lo(r), r[1]], 0.05); }
        // a floodlight, and a loudspeaker by turns, hung from it
        const m = at(side * (row.edge + (w - row.edge) * 0.62), s + 0.16), m2 = at(side * (row.edge + (w - row.edge) * 0.62 + 0.42), s + 0.16);
        bar('dark', [m[0], lo(m) - 0.12, m[1]], [m2[0], lo(m) - 0.12, m2[1]], 0.24, 0.2);
        // tie rods crossing to the next truss
        const t = at(side * w, s + 5), u = at(side * row.edge, s + 5);
        if (inPoly(f.outline, ...at(side * (w - 0.3), s + 5))) { bar('steel', [i[0], up(i), i[1]], [t[0], up(t), t[1]], 0.03); bar('steel', [e[0], up(e), e[1]], [u[0], up(u), u[1]], 0.03); }
      }
      // cable trays the length of the roof, their cables, junction boxes on them
      for (const o of [row.edge + 1.1, Math.min(far, ARM) - 1.7]) for (let s = s0 + 0.5; s < s1 - 4; s += 4) {
        const [q, r] = [at(side * o, s), at(side * o, s + 4)];
        if (o < row.edge + 1 || ![q, r].every((v) => inPoly(f.outline, v[0], v[1]))) continue;
        bar('tube', [q[0], roofY(...q) - 0.93, q[1]], [r[0], roofY(...r) - 0.93, r[1]], 0.3, 0.05);
        for (const k of [-0.09, -0.01, 0.07]) { const [a, b] = [at(side * (o + k), s), at(side * (o + k), s + 4)]; bar('dark', [a[0], roofY(...q) - 0.88, a[1]], [b[0], roofY(...r) - 0.88, b[1]], 0.05); }
        if (Math.round((s - s0) / 4) % 3 === 1) { const [a, b] = [at(side * (o + 0.3), s), at(side * (o + 0.3), s + 0.4)]; bar('tube', [a[0], roofY(...q) - 0.9, a[1]], [b[0], roofY(...q) - 0.9, b[1]], 0.2, 0.3); }
      }
      yield;
      for (let s = s0 + 3; s < s1 - 2; s += 6) for (let o = row.edge + 2; o < far; o += 4.2) {
        const [m, i, e] = [at(side * o, s), at(side * o, s - 2.4), at(side * o, s + 2.4)];
        if ([m, i, e].every((q) => inPoly(f.outline, q[0], q[1]))) bar('lamp', [i[0], roofY(...m) - 0.5, i[1]], [e[0], roofY(...m) - 0.5, e[1]], 0.2, 0.08);
      }
      // (the beam their ends run into, along the platform's own roof)
      if (armed) {
        const wide = (s: number) => inPoly(f.outline, ...at(side * (ARM + 0.6), s)), y = (q: P2) => roofY(q[0], q[1]);
        for (let s = s0, a = -1e9; s <= s1 + 0.25; s += 0.25) {
          const on = s <= s1 && wide(s);
          if (on && a < -1e8) a = s;
          if (a < -1e8 || (on && s - a < 4)) continue;
          const [q, r] = [at(side * (ARM - 1), a - 0.1), at(side * (ARM - 1), s + 0.1)];
          bar('steel', [q[0], y(q) - 0.33, q[1]], [r[0], y(r) - 0.33, r[1]], 0.22, 0.72);
          a = on ? s : -1e9;
        }
        yield;
      }
      if (armed) for (let s = s0 + 0.5; s < s1; s += 1.3) {
        for (let o = ARM - 1, on = -1; o <= far + 0.3; o += 0.3) {
          const inside = inPoly(f.outline, ...at(side * o, s));
          if (inside && on < 0) on = o;
          if (!inside && on >= 0) {
            if (o - on > 1.5) { const [i, e] = [at(side * on, s), at(side * (o - 0.3), s)]; bar('tube', [i[0], roofY(...i) - 0.3, i[1]], [e[0], roofY(...e) - 0.3, e[1]], 0.42, 0.42, true); }
            on = -1;
          }
        }
        yield;
      }
    }

    // --- the skylight over the tracks between two platforms
    if (row.form === 'side') {
      const n = Math.max(leg.length, Math.ceil(axisLen / 10));
      for (let k = 0; k < n; k++) {
        const [s, t] = [(axisLen * k) / n, (axisLen * (k + 1)) / n], [i, j] = [at(0, s), at(0, t)];
        for (const o of [-e0 - 0.3, e0 + 0.3]) {
          const [q, r] = [at(o, s), at(o, t)], v = (c: P2, y: number) => [c[0], yp + y, c[1]];
          B.sky.quad(v(i, RIDGE), v(j, RIDGE), v(r, INNER + 0.1), v(q, INNER + 0.1), [s / 2, 0], [t / 2, 0], [t / 2, 1.9], [s / 2, 1.9]);
          bar('steel', [i[0], yp + RIDGE - 0.12, i[1]], [q[0], yp + INNER, q[1]], 0.12, 0.2);
        }
        bar('steel', [i[0], yp + RIDGE - 0.1, i[1]], [j[0], yp + RIDGE - 0.1, j[1]], 0.18, 0.22);
      }
      yield;
    }

    // --- the storeys under them: closed up to the platforms' slab where they lie under the tracks
    const slabY = yp - 1.2, beside = (x: number, z: number) => Math.abs(frame(x, z)[0]) < ARM + 4;
    for (const f of halls) {
      const lid = f.y + f.clear + 0.45, low = f.y - 0.9, up = slabY > lid + 0.05 && (f.role === 'annex' || Array.from({ length: 40 }, (_, i) => at(0, (axisLen * (i + 0.5)) / 40)).some((q) => inPoly(f.outline, q[0], q[1])));
      sheet('concrete', f.outline, holesAt(f.outline, low), () => low, false, 4);
      sheet('roofTop', f.outline, holesAt(f.outline, lid), () => lid, true, 2);
      if (up) sheet('concrete', f.outline, holesAt(f.outline, slabY - 0.02), () => slabY - 0.02, true, 4, 2, beside);
      yield;
      const E = edges(f.outline), joints: P2[] = [];
      for (const { a, b, d, l, out } of E) {
        const pt = (u: number): P2 => [a[0] + d[0] * u + out[0] * OUT, a[1] + d[1] * u + out[1] * OUT];
        for (const [v0, v1, way] of solid(f, a, b)) {
          // (cut where the wall leaves the platforms' strip)
          const cuts = [v0];
          for (let u = v0, on = beside(...pt(v0)); up && u < v1; u += 0.25) { const q = pt(Math.min(v1, u + 0.25)); if (beside(...q) !== on) { on = !on; cuts.push(u + 0.12); joints.push(pt(u + 0.12)); } }
          cuts.push(v1);
          for (let k = 1; k < cuts.length; k++) {
            const [u0, u1] = [cuts[k - 1], cuts[k]], top = up && beside(...pt((u0 + u1) / 2)) ? slabY : lid + 0.25, y0 = way ? f.y + 2.95 : low;
            face('facade', pt(u0 < 0.01 ? -OUT : u0), pt(u1 > l - 0.01 ? l + OUT : u1), [y0, top], [y0, top], 3, (y0 - low) / 6, (top - low) / 6, true, u0 / 3);
          }
        }
        face('concrete', pt(-OUT), pt(l + OUT), [low, f.y - 0.02], [low, f.y - 0.02], 4, 0, 0.22);
      }
      joints.sort((q, r) => { const [m, n] = [frame(q[0], q[1]), frame(r[0], r[1])]; return Math.sign(m[0]) - Math.sign(n[0]) || m[1] - n[1]; });
      for (let k = 1; k < joints.length; k += 2) face('facade', joints[k - 1], joints[k], [lid, slabY], [lid, slabY], 3, 0.62, 0.62 + (slabY - lid) / 6);
      yield;
      // the station's name on its two longest walls
      if (f === halls.reduce((a, q) => (q.outline.length > a.outline.length ? q : a))) {
        const L = [...E].sort((q, r) => r.l - q.l), one = L[0], two = L.find((q) => q.out[0] * one.out[0] + q.out[1] * one.out[1] < -0.7);
        const nm = this.mat(`name|${p.name}`, () => { const t = nameTex(p.name, stationDef(p.name, line).en || p.name, line, color); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissiveMap: t, emissive: new THREE.Color(0.25, 0.25, 0.25) }); });
        for (const e of [one, two]) {
          if (!e || e.l < 9) continue;
          const w = Math.min(13, e.l - 1), q = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.156), nm);
          q.position.set((e.a[0] + e.b[0]) / 2 + e.out[0] * (OUT + 0.06), f.y + 2.6 + w * 0.08, (e.a[1] + e.b[1]) / 2 + e.out[1] * (OUT + 0.06));
          q.rotation.y = Math.atan2(e.out[0], e.out[1]);
          q.name = 'name';
          g.add(q);
        }
      }
    }

    // --- the flights outside them: walls, soffit and roof
    const high = [...decks, ...halls];
    for (const { path, w } of ways) {
      const change = path[path.length - 1][2] > HIGH && path[0][2] < -1;
      // (a flight between two of the storeys rises inside them)
      if (path[path.length - 1][2] < HIGH || path[0][2] > HIGH) continue;
      for (let i = 1; i < path.length; i++) {
        const [q, r] = [path[i - 1], path[i]], l = Math.hypot(r[0] - q[0], r[1] - q[1]);
        if (l < 0.1 || r[2] < 0) continue;
        const d: P2 = [(r[0] - q[0]) / l, (r[1] - q[1]) / l], y = (u: number) => q[2] + ((r[2] - q[2]) * u) / l, h = w / 2 + 0.2, n = Math.max(1, Math.ceil(l / 0.5));
        const pt = (u: number, o: number): P2 => [q[0] + d[0] * u - d[1] * o, q[1] + d[1] * u + d[0] * o];
        const outside = (k: number) => { const u = ((k + 0.5) * l) / n, c = pt(u, 0); return y(u) > -2.6 && !high.some((f) => inPoly(f.outline, c[0], c[1]) && y(u) > f.y - 2.7 && y(u) < f.y + 2); };
        for (let k = 0, s = -1; k <= n; k++) {
          const on = k < n && outside(k);
          if (on && s < 0) s = k;
          if (on || s < 0) continue;
          const [u0, u1] = [(s * l) / n - (s ? 0 : 0.15), (k * l) / n + (k === n ? 0.15 : 0)], [y0, y1] = [y(u0), y(u1)], low = (v: number) => Math.max(0, v - 0.55), H = 2.95;
          for (const o of [-h, h]) face(change ? 'facade' : 'bridge', pt(u0, o), pt(u1, o), [low(y0), Math.max(0, y0 + H)], [low(y1), y1 + H], 3, 0, change ? 0.55 : 0.92);
          const lay = (key: Key, v: (u: number) => number, e: number) => {
            const [a, b, c, z] = [pt(u0, -e), pt(u1, -e), pt(u1, e), pt(u0, e)], t = [[0, 0], [(u1 - u0) / 2, 0], [(u1 - u0) / 2, e], [0, e]], P = (c2: P2, m: number) => [c2[0], m, c2[1]], [m0, m1] = [v(u0), v(u1)];
            B[key].quad(P(a, m0), P(b, m1), P(c, m1), P(z, m0), t[0], t[1], t[2], t[3]);
            B[key].quad(P(b, m1), P(a, m0), P(z, m0), P(c, m1), t[1], t[0], t[3], t[2]);
          };
          lay('roofTop', (u) => Math.max(0.02, y(u) + H), h + 0.15);
          if (y1 > 0.7) lay('concrete', (u) => Math.max(0.02, y(u) - 0.5), h);
          s = -1;
        }
        yield;
      }
    }

    // --- the lifts' shafts between the street and the first storey over it: panels, steel at the corners
    for (const q of p.lifts ?? []) {
      const ys = q.floors.map((k) => (k === 'street' ? 0 : p.floors.find((f) => f.id === k)?.y ?? 0)), top = Math.min(...ys.filter((y) => y > HIGH));
      if (!Number.isFinite(top) || Math.min(...ys) > 0.5) continue;
      // (at the street the cage of glass stands open to its doors)
      const y0 = q.floors.includes('street') ? 2.6 : 0, y1 = top - (Math.abs(top - yp) < 0.3 ? 1.2 : 0.9), h = 1.34, [c, n] = [Math.cos(q.yaw), Math.sin(q.yaw)];
      const at4 = ([[-h, -h], [h, -h], [h, h], [-h, h]] as P2[]).map(([u, w]): P2 => [q.at[0] + c * u + n * w, q.at[1] - n * u + c * w]);
      at4.forEach((a, i) => {
        const b = at4[(i + 1) % 4];
        face('facade', a, b, [y0, y1], [y0, y1], 3, 0, (y1 - y0) / 6, true, 0.1);
        bar('steel', [a[0], 0, a[1]], [a[0], y1, a[1] + 0.001], 0.16);
        for (let y = y0; y <= y1; y += 2.7) bar('steel', [a[0], y + 0.05, a[1]], [b[0], y + 0.05, b[1]], 0.12, 0.1);
      });
      yield;
    }

    // --- meshes
    const glow = (t: THREE.Texture, e: number, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(e, e, e), ...o });
    const make: Record<Key, () => THREE.Material> = {
      wall: () => glow(wallTex(look.dado), 0.16, { roughness: 0.55 }),
      facade: () => new THREE.MeshStandardMaterial({ map: facadeTex(color), roughness: 0.5, metalness: 0.25 }),
      bridge: () => new THREE.MeshStandardMaterial({ map: bridgeTex(), roughness: 0.5, metalness: 0.2 }),
      roofTop: () => new THREE.MeshStandardMaterial({ map: roofTopTex(), roughness: 0.45, metalness: 0.5 }),
      roofUnder: () => { const m = glow(roofUnderTex(), 0.2, { roughness: 0.75, color: look.roof }); m.emissive.set(look.roof).multiplyScalar(0.25); return m; },
      sky: () => new THREE.MeshStandardMaterial({ map: skylightTex(), roughness: 0.4, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
      concrete: () => glow(concreteTex(), 0.1, { roughness: 0.92 }),
      steel: () => glow(steelTex(look.steel), 0.08, { roughness: 0.55, metalness: 0.4 }),
      post: () => glow(steelTex(look.post), 0.06, { roughness: 0.45, metalness: 0.2 }),
      dark: () => glow(steelTex('#2b2e30'), 0.03, { roughness: 0.6, metalness: 0.2 }),
      tube: () => glow(steelTex('#a3a7a8'), 0.12, { roughness: 0.4, metalness: 0.4 }),
      lamp: () => glow(lampTex(), 0.9, { roughness: 0.4 }),
      glass: () => glazing({ key: 'above-rail', tint: 0x5f6e6a, dirt: 0.5 }),
    };
    for (const k of KEYS) {
      const geo = B[k].geometry();
      B[k].free();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, this.mat(k === 'wall' ? `wall|${look.dado}` : k === 'steel' ? `steel|${look.steel}` : k === 'post' ? `post|${look.post}` : k === 'roofUnder' ? `roof|${look.roof}` : k, make[k]));
      m.name = k;
      if (k === 'sky') m.renderOrder = 2;
      m.castShadow = k !== 'sky' && k !== 'glass' && k !== 'lamp';
      m.receiveShadow = true;
      g.add(m);
      yield;
    }
    g.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    dropTreeAfterUpload(g);
    void this.compile?.(g);
    return g;
  }
}
