// Stations at ground level built from a plan (public/data/stations/<key>.json with a "surface"
// block; kta-core station_surface.rs). stationshape.ts draws the plan's floors, stairs, gates,
// columns and signs as of any planned station; this draws what stands in the open round them:
// the platforms' sides and edges, their roofs, the slab under a hall over the tracks, the outer
// wall of its storey, the walls behind the platforms. No shops: a plan's halls have those its map
// or photographs show, as rooms of the plan.
//
// LOOKS: colours read off photographs of each station (Wikimedia Commons, looked at only).
// Depths of trusses, sheet widths and the fences' pitch are estimates.
import * as THREE from 'three';
import { Builder } from './station';
import { concreteTex, edgeTex, lampTex, lit, soffitTex, speck, steelTex, tex } from './surfacetex';
import { canopyOf, type CanopyLook } from '../sim/stationlooks';
import { markSurface } from './viewcull';
import { stationDef } from '../sim/stations';
import { buildDrum, drumBoxes, drumFrame, drumPlan } from './surfacedrum';
import { drawSkyway, pierBoxes, skyways } from './skyway';
import { buildGreat, portalBoxes, type GreatBlock, type PortalBlock } from './greathall';
import { COLLAR, cableTex, ledTex, postRoof, trayTex } from './postroof';
import type { Game } from '../wasm/kta_wasm.js';

type P2 = [number, number];
export interface SurfacePart { poly: P2[]; under: number; top?: number; hall?: number }
export interface SurfaceBlock {
  building?: { at: P2; parts: SurfacePart[] };
  canopy?: { floor: string; poly: P2[]; y: number }[];
  walls?: [P2, P2][];
  /** A high hall's roof and walls, the portal over an exit's steps (render/greathall.ts), the drum on the front (surfacedrum.ts). */
  great?: GreatBlock;
  portal?: PortalBlock;
  drum?: boolean;
}
export interface SurfacePlan {
  name: string;
  floors: { id: string; line: number; y: number; role: string; clear: number; open?: boolean; outline: P2[]; axis?: P2; grade?: [[number, number, number], [number, number, number]] }[];
  stairs: { from: string; to: string; path: [number, number, number][]; w: number }[];
  exits: { no: string; path: [number, number, number][]; w: number; /** Opens on a road off the ground. */ road?: boolean }[];
  columns: { floor: string; at: P2; size: number }[];
  platforms: { floors: string[]; axis: P2[]; edge: number }[];
  surface: SurfaceBlock;
}

/** The band round a hall over the tracks, the wall behind the platforms, the roofs' shape. The roofs' and
 *  posts' paint is `CANOPIES` of sim/stationlooks.ts. */
interface Look { band: string; wall: 'brick' | 'sheet' | 'fence'; roof: 'gable' | 'butterfly' }
interface Paint extends Look { c: CanopyLook }
const PLAIN: Look = { band: '#cfd2cf', wall: 'fence', roof: 'butterfly' };
const LOOKS: Record<string, Partial<Look>> = {
  // tan sheets on green trusses with a clear strip, brick behind platform 1 (Commons, 8 photographs)
  영등포: { band: '#d3c8b2', wall: 'brick', roof: 'gable' },
  // blue-green space trusses; the hall in pale metal panels with a ribbon of windows (Commons, 12)
  신도림: { band: '#c3c9cc', roof: 'gable' },
};
/** Where no photograph of its roof was seen: grey steel. */
const GREY: CanopyLook = { post: { round: true, d: 0.4, color: '#a9afaf' }, steel: '#8f9a9b', roof: '#c9cdca', edge: '#7d8684' };
const lookFor = (n: string, line: number): Paint => ({ ...PLAIN, ...LOOKS[n], c: canopyOf(n, line) ?? GREY });
/** Columns slimmer than this on a platform in the open are its roof's posts, drawn here (stationshape.ts leaves them). */
export const POST = 0.6;
const POST_TOP = 5.2;

const BUILD = 800, DROP = 1100, SLICE_MS = 4;

/** Ribbed roof sheet, 4 x 4 m, painted `c`: laps every metre, rust at the screws. */
const roofTex = (c: string) => tex(256, 256, 1201, (g, r) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = 'rgba(30,30,26,0.22)';
    g.fillRect(i * 16, 0, 3, 256);
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.fillRect(i * 16 + 4, 0, 3, 256);
  }
  for (let j = 0; j < 4; j++) {
    g.fillStyle = 'rgba(20,20,16,0.3)';
    g.fillRect(0, j * 64, 256, 2);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = 'rgba(104,62,34,0.35)';
      g.fillRect(i * 32 + 9, j * 64 + 5, 2, 4 + r() * 14);
    }
  }
  speck(g, r, 256, 256, 500, 'rgba(50,46,38,0.14)', 'rgba(255,255,255,0.12)');
});
/** Painted steel of the roof's frame, 1 m. */
const frameTex = (c: string) => tex(128, 128, 1203, (g, r) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 128, 128);
  speck(g, r, 128, 128, 420, 'rgba(24,30,28,0.2)', 'rgba(240,250,246,0.16)');
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(110,64,38,0.35)';
    g.fillRect(r() * 128, r() * 128, 2 + r() * 5, 3 + r() * 9);
  }
});
/** A post round, painted, with its rings of other colours at their heights; a dark foot. */
const postTex = (c: CanopyLook['post']) => tex(128, 512, 1205, (g, r) => {
  const y = (h: number) => 512 - (h / POST_TOP) * 512;
  g.fillStyle = c.color;
  g.fillRect(0, 0, 128, 512);
  for (const [h, w, k] of c.rings ?? []) { g.fillStyle = k; g.fillRect(0, y(h + w), 128, y(h) - y(h + w)); }
  g.fillStyle = '#2b2d2c';
  if (!c.bare) g.fillRect(0, y(0.16), 128, 512);
  speck(g, r, 128, 512, 700, `rgba(20,26,24,${c.bare ? 0.05 : 0.16})`, 'rgba(240,250,246,0.14)');
});
/** Clear corrugated sheet let into the roof, 4 x 1 m. */
const clearTex = () => tex(256, 64, 1207, (g, r) => {
  g.fillStyle = '#e6e2c2';
  g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 32; i++) {
    g.fillStyle = i % 2 ? 'rgba(150,146,112,0.25)' : 'rgba(255,255,244,0.4)';
    g.fillRect(i * 8, 0, 4, 64);
  }
  speck(g, r, 256, 64, 160, 'rgba(96,92,70,0.25)', 'rgba(255,255,255,0.2)');
});
/** Red brick in stretcher bond, 2 x 2 m. */
const brickTex = () => tex(512, 512, 1211, (g, r) => {
  g.fillStyle = '#a19688';
  g.fillRect(0, 0, 512, 512);
  const w = 512 / 9, h = 512 / 30;
  for (let j = 0; j < 30; j++) for (let i = -1; i < 9; i++) {
    const l = r();
    g.fillStyle = `rgb(${118 + l * 34},${58 + l * 20},${44 + l * 16})`;
    g.fillRect(i * w + (j % 2 ? w / 2 : 0) + 1.5, j * h + 1.5, w - 3, h - 3);
  }
  speck(g, r, 512, 512, 2600, 'rgba(40,24,18,0.2)', 'rgba(230,200,180,0.12)');
});
/** Outer wall of a hall's storey, 6 m along by 5.7 m up: panels, a ribbon of windows, a dark sill. */
const outerTex = (c: string) => tex(512, 512, 1213, (g, r) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(50,54,54,0.45)';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 2, 512);
  for (const y of [90, 420]) g.fillRect(0, y, 512, 2);
  const gr = g.createLinearGradient(0, 150, 0, 380);
  gr.addColorStop(0, '#6f8894');
  gr.addColorStop(0.55, '#9fb3bb');
  gr.addColorStop(1, '#4e6069');
  g.fillStyle = gr;
  g.fillRect(0, 150, 512, 230);
  g.fillStyle = '#d9dcda';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128 - 3, 150, 7, 230);
  g.fillRect(0, 146, 512, 6);
  g.fillRect(0, 378, 512, 6);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = 'rgba(60,58,52,0.08)';
    g.fillRect(r() * 512, 384, 2 + r() * 6, 20 + r() * 100);
  }
});

const KEYS = ['concrete', 'edge', 'roof', 'frame', 'clear', 'lamp', 'steel', 'soffit', 'outer', 'brick', 'board', 'post', 'tray', 'led', 'cable'] as const;
type Key = (typeof KEYS)[number];

const inPoly = (P: P2[], x: number, z: number) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};

interface Site { plan: SurfacePlan; x: number; z: number; group: THREE.Group | null }

export class SurfacePlans {
  readonly group = markSurface(new THREE.Group(), 'surfaceplans');
  readonly sites: Site[] = [];
  private mats = new Map<string, THREE.Material>();
  /** The piers of each plan's passages in the air, by floor. */
  private piers = new Map<string, number[]>();
  private jobs = new Map<Site, Generator<void, THREE.Group, void>>();
  stats = { built: 0, dropped: 0, ms: 0 };

  /** The loose ends of the cuttings' walls at the doorways into them, by station: x, z. */
  private jambs = new Map<string, P2[]>();

  constructor(plans: unknown[], scene: THREE.Scene, game: Game) {
    this.group.matrixAutoUpdate = false;
    for (const p of plans as SurfacePlan[]) {
      if (!p.surface) continue;
      const f = p.floors.find((q) => q.open) ?? p.floors[0], n = f.outline.length;
      this.sites.push({ plan: p, x: f.outline.reduce((a, q) => a + q[0], 0) / n, z: f.outline.reduce((a, q) => a + q[1], 0) / n, group: null });
      const e = p.surface.portal && p.exits.find((q) => q.no === p.surface.portal!.exit), dr = p.surface.drum ? drumFrame(p.name) : undefined;
      const solid = [...(e ? portalBoxes(e, p.surface.portal!.height ?? 6, !!dr) : []), ...(dr ? drumBoxes(dr) : [])];
      for (const w of skyways(p)) {
        const c = w.outline[0], b = pierBoxes(p, w, game.roads_near(c[0], c[1], 400));
        this.piers.set(`${p.name}|${w.id}`, b);
        solid.push(...b);
      }
      if (solid.length) game.add_obstacles(new Float32Array(solid));
    }
    this.findJambs(game);
    scene.add(this.group);
  }

  /** The two ends of the cutting's wall beside each doorway into it (the core leaves the wall out there). */
  private findJambs(game: Game) {
    const doors = this.sites.flatMap((s) => s.plan.exits.filter((x) => x.road && x.path[x.path.length - 1][2] < -1).map((x) => ({ key: `${s.plan.name}|${x.no}`, t: x.path[x.path.length - 1], w: x.w })));
    if (!doors.length) return;
    const W = game.level_walls(), ends = doors.map(() => [] as { p: P2; d: number }[]);
    for (let i = 0; i < W.length; i += 3 + W[i + 2] * 3) for (const o of [i + 3, i + W[i + 2] * 3]) doors.forEach((q, k) => {
      const d = Math.hypot(W[o] - q.t[0], W[o + 2] - q.t[1]);
      if (d < q.w / 2 + 2.5 && Math.abs(W[o + 1] - q.t[2]) < 1.5) ends[k].push({ p: [W[o], W[o + 2]], d });
    });
    doors.forEach((q, k) => { if (ends[k].length > 1) this.jambs.set(q.key, ends[k].sort((a, b) => a.d - b.d).slice(0, 2).map((e) => e.p)); });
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
        s.group = r.value;
        this.group.add(s.group);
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

  private own(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  private mat(k: Key, look: Paint, name: string) {
    const make: Record<Key, () => THREE.Material> = {
      concrete: () => lit(concreteTex(), 0.1, { roughness: 0.92 }),
      edge: () => lit(edgeTex(), 0.14, { roughness: 0.7 }),
      roof: () => lit(roofTex(look.c.roof), 0.24, { roughness: 0.6 }),
      frame: () => lit(frameTex(look.c.steel), 0.2, { roughness: 0.5, metalness: 0.15 }),
      clear: () => lit(clearTex(), 0.5, { roughness: 0.35 }),
      lamp: () => lit(lampTex(), 0.95, { roughness: 0.4 }),
      steel: () => lit(steelTex(), 0.22, { roughness: 0.45, metalness: 0.25 }),
      soffit: () => lit(soffitTex(), 0.3, { roughness: 0.6 }),
      outer: () => lit(outerTex(look.band), 0.06, { roughness: 0.55 }),
      board: () => lit(frameTex(look.c.edge), 0.1, { roughness: 0.5 }),
      post: () => lit(postTex(look.c.post), 0.14, { roughness: 0.45 }),
      brick: () => lit(brickTex(), 0.05, { roughness: 0.9 }),
      tray: () => lit(trayTex(), 0.16, { roughness: 0.5, metalness: 0.2 }),
      cable: () => lit(cableTex(), 0.05, { roughness: 0.7 }),
      led: () => lit(ledTex(), 0.9, { roughness: 0.4 }),
    };
    const own = k === 'roof' || k === 'frame' || k === 'outer' || k === 'board' || k === 'post', key = own ? `${k}|${name}` : k;
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make[k]()));
    return m;
  }

  private *build(p: SurfacePlan): Generator<void, THREE.Group, void> {
    const g = new THREE.Group(), look = lookFor(p.name, p.floors.find((f) => f.open)?.line ?? 1);
    g.name = `surface plan ${p.name}`;
    const B = Object.fromEntries(KEYS.map((k) => [k, new Builder()])) as Record<Key, Builder>;
    /** Upright face a -> b, both sides; its texture m x mh metres. */
    const face = (k: Key, a: P2, b: P2, y0: number, y1: number, m: number, mh: number) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) / m, h = (y1 - y0) / mh, q = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
      B[k].quad(q[0], q[1], q[2], q[3], [0, 0], [l, 0], [l, h], [0, h]);
      B[k].quad(q[1], q[0], q[3], q[2], [l, 0], [0, 0], [0, h], [l, h]);
    };
    /** Sheet through four points, both sides. */
    const quad = (k: Key, q: number[][], uv: number[][]) => {
      B[k].quad(q[0], q[1], q[2], q[3], uv[0], uv[1], uv[2], uv[3]);
      B[k].quad(q[1], q[0], q[3], q[2], uv[1], uv[0], uv[3], uv[2]);
    };
    /** A bar from a to b, w wide and h high about its middle line. */
    const bar = (k: Key, a: number[], b: number[], w: number, h = w) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), run = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (l < 0.02) return;
      const c = new THREE.BoxGeometry(w, h, l).toNonIndexed(), t = c.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * l, t.getY(i));
      B[k].extra.push(c.rotateX(-Math.atan2(b[1] - a[1], run)).rotateY(Math.atan2(b[0] - a[0], b[2] - a[2])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2));
    };
    /** The train doors along a -> b of a floor (stationshape.ts draws that stretch), as parts of it 0..1. */
    const doors = (id: string, a: P2, b: P2): [number, number] | null => {
      const q = p.platforms.find((o) => o.floors.includes(id));
      if (!q) return null;
      const e0 = q.axis[0], e1 = q.axis[q.axis.length - 1], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      // (the edge that faces the tracks: q.edge from the axis)
      let d = 1e9;
      for (let i = 0; i + 1 < q.axis.length; i++) {
        const [s, t] = [q.axis[i], q.axis[i + 1]], n = Math.hypot(t[0] - s[0], t[1] - s[1]);
        d = Math.min(d, Math.abs(((m[0] - s[0]) * (t[1] - s[1]) - (m[1] - s[1]) * (t[0] - s[0])) / n));
      }
      if (Math.abs(d - q.edge) > 0.5) return null;
      const at = (r: P2) => ((r[0] - a[0]) * (b[0] - a[0]) + (r[1] - a[1]) * (b[1] - a[1])) / l2;
      const [u, v] = [at(e0), at(e1)].sort((x, y) => x - y);
      return v < 0 || u > 1 ? null : [Math.max(0, u), Math.min(1, v)];
    };

    // --- the platforms' sides and edges
    for (const f of p.floors) {
      if (!f.open) continue;
      const R = f.outline, n = R.length, axis = f.axis ?? p.platforms.find((q) => q.floors.includes(f.id))?.axis.slice(0, 2).reduce((a, b) => [b[0] - a[0], b[1] - a[1]] as P2) ?? [1, 0];
      const al = Math.hypot(axis[0], axis[1]);
      const area = R.reduce((a, q, i) => a + q[0] * R[(i + 1) % n][1] - R[(i + 1) % n][0] * q[1], 0), sg = Math.sign(area);
      for (let i = 0; i < n; i++) {
        const a = R[i], b = R[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.05) continue;
        const d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], inn: P2 = [-d[1] * sg, d[0] * sg];
        face('concrete', a, b, 0, f.y - 0.01, 4, 1.4);
        const at = (t: number, o: number): P2 => [a[0] + d[0] * t + inn[0] * o, a[1] + d[1] * t + inn[1] * o];
        if (Math.abs(d[0] * axis[0] + d[1] * axis[1]) / al < 0.7 || l < 6) {
          // an end: a fence across it
          const k = Math.max(1, Math.ceil(l / 1.6));
          for (let j = 0; j <= k; j++) { const q = at((l * j) / k, 0.2); bar('steel', [q[0], f.y, q[1]], [q[0], f.y + 1.15, q[1] + 0.001], 0.05); }
          for (const h of [0.6, 1.13]) { const [q, r] = [at(0, 0.2), at(l, 0.2)]; bar('steel', [q[0], f.y + h, q[1]], [r[0], f.y + h, r[1]], 0.045); }
          continue;
        }
        const own = doors(f.id, a, b), walled = (p.surface.walls ?? []).some(([s, t]) => { const q = at(l / 2, 0), L = Math.hypot(t[0] - s[0], t[1] - s[1]); return Math.abs(((q[0] - s[0]) * (t[1] - s[1]) - (q[1] - s[1]) * (t[0] - s[0])) / L) < 1.2; });
        if (walled) continue;
        for (const [t0, t1] of own ? [[0, own[0] * l], [own[1] * l, l]] : [[0, l]]) {
          if (t1 - t0 < 0.3) continue;
          const y = f.y + 0.012, [q0, q1, q2, q3] = [at(t0, 0), at(t1, 0), at(t1, 1.2), at(t0, 1.2)], L = (t1 - t0) / 3;
          quad('edge', [[q0[0], y, q0[1]], [q1[0], y, q1[1]], [q2[0], y, q2[1]], [q3[0], y, q3[1]]], [[0, 0], [0, L], [1, L], [1, 0]]);
        }
      }
      yield;
    }

    // --- the roofs' posts
    for (const c of p.columns) {
      const f = p.floors.find((q) => q.id === c.floor);
      if (!f?.open || c.size >= POST) continue;
      const roof = p.surface.canopy?.find((q) => inPoly(q.poly, c.at[0], c.at[1]) && q.floor === f.id), h = roof ? Math.min(POST_TOP, roof.y + (look.c.arms ? -COLLAR : look.roof === 'gable' ? 0.6 : -0.1) - f.y) : 3.2;
      const o = look.c.post, q = (o.round ? new THREE.CylinderGeometry(o.d / 2, o.d / 2, h, 14, 1, true) : new THREE.CylinderGeometry(o.d * 0.707, o.d * 0.707, h, 4, 1, true).rotateY(Math.PI / 4 + Math.atan2(f.axis?.[0] ?? 1, f.axis?.[1] ?? 0))).toNonIndexed();
      const t = q.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < t.count; i++) t.setY(i, (t.getY(i) * h) / POST_TOP);
      B.post.extra.push(q.translate(c.at[0], f.y + h / 2, c.at[1]));
    }
    yield;

    // --- their roofs: sheets on trusses every 5 m, lamps along the middle
    for (const c of p.surface.canopy ?? []) {
      const f = p.floors.find((q) => q.id === c.floor), ax = f?.axis ?? [1, 0], L = Math.hypot(ax[0], ax[1]), d: P2 = [ax[0] / L, ax[1] / L], o = c.poly[0];
      const uv = c.poly.map((q) => [(q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1], -(q[0] - o[0]) * d[1] + (q[1] - o[1]) * d[0]]);
      const W = (u: number, v: number, y: number) => [o[0] + d[0] * u - d[1] * v, y, o[1] + d[1] * u + d[0] * v];
      const us = uv.map((q) => q[0]), u0 = Math.min(...us), u1 = Math.max(...us);
      const span = (u: number): [number, number] | null => {
        const v: number[] = [];
        for (let i = 0; i < uv.length; i++) {
          const [a, b] = [uv[i], uv[(i + 1) % uv.length]];
          if (a[0] <= u !== b[0] <= u) v.push(a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]));
        }
        return v.length < 2 ? null : [Math.min(...v), Math.max(...v)];
      };
      if (look.c.arms) {
        yield* postRoof(p, c, W, (q) => (q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1], span, u0, u1, { bar, quad, disc: (k, x, y, z, r, h) => B[k].extra.push(new THREE.CylinderGeometry(r, r, h, 18).toNonIndexed().translate(x, y, z)) });
        continue;
      }
      const n = Math.max(1, Math.round((u1 - u0) / 5)), up = look.roof === 'gable' ? 0.75 : -0.45, ye = c.y + Math.max(0, -up), ym = c.y + Math.max(0, up);
      let last: { u: number; s: [number, number] } | null = null;
      for (let k = 0; k <= n; k++) {
        const u = Math.min(u1 - 0.02, Math.max(u0 + 0.02, u0 + ((u1 - u0) * k) / n)), s = span(u);
        if (!s) { last = null; continue; }
        const [a, b] = s, m = (a + b) / 2, hw = (b - a) / 2;
        // a truss across: chords, posts and diagonals
        const y = (v: number) => ym + (ye - ym) * Math.min(1, Math.abs(v - m) / hw) - 0.05, yb = Math.min(ye, ym) - 0.55;
        bar('frame', W(u, a, y(a)), W(u, m, y(m)), 0.09);
        bar('frame', W(u, m, y(m)), W(u, b, y(b)), 0.09);
        bar('frame', W(u, a + hw * 0.25, yb), W(u, b - hw * 0.25, yb), 0.09);
        for (let j = 0; j <= 6; j++) {
          const v = a + hw * 0.25 + (hw * 1.5 * j) / 6;
          bar('frame', W(u, v, yb), W(u + 0.001, v, y(v)), 0.05);
          if (j < 6) { const w = v + (hw * 1.5) / 6; bar('frame', W(u, j % 2 ? w : v, yb), W(u, j % 2 ? v : w, y(j % 2 ? v : w)), 0.05); }
        }
        if (last) {
          const { u: p0, s: [e, h] } = last, q = (e + h) / 2;
          for (const [v0, v1, m0, m1] of [[e, a, q, m], [h, b, q, m]]) {
            const cl = look.c.skylight ? 0.14 : 0, w = (t: number, side: number) => side ? m1 + (v1 - m1) * t : m0 + (v0 - m0) * t, z = (t: number) => ym + (ye - ym) * t;
            quad('roof', [W(p0, w(cl, 0), z(cl)), W(u, w(cl, 1), z(cl)), W(u, w(1, 1), z(1)), W(p0, w(1, 0), z(1))], [[p0 / 4, 0], [u / 4, 0], [u / 4, hw / 4], [p0 / 4, hw / 4]]);
            if (cl) quad('clear', [W(p0, m0, ym), W(u, m1, ym), W(u, w(cl, 1), z(cl)), W(p0, w(cl, 0), z(cl))], [[p0 / 4, 0], [u / 4, 0], [u / 4, 1], [p0 / 4, 1]]);
            bar('board', W(p0, v0, ye - 0.05), W(u, v1, ye - 0.05), 0.1, 0.24);
          }
          for (const t of [-0.5, 0.5]) bar('frame', W(p0, q + ((h - e) / 2) * t, yb), W(u, m + hw * t, yb), 0.08);
          for (const t of [-0.3, 0.3]) bar('lamp', W(p0 + 0.6, q + ((h - e) / 2) * t, yb - 0.08), W(u - 0.6, m + hw * t, yb - 0.08), 0.14, 0.08);
        }
        last = { u, s };
      }
      yield;
    }

    // --- under the building: the slab of its hall, open where a flight comes through; the storey's outer wall
    const decks = p.floors.filter((f) => f.open);
    const hall = p.floors.filter((f) => !f.open && f.y > 0.5);
    // (the great hall is a part of the building of its own, with nothing over it)
    const gb = p.surface.great, gf = gb && p.floors.find((f) => f.id === gb.floor);
    const own: SurfacePart[] = gf ? [{ poly: gf.outline, under: gf.y + gf.clear + 0.5, hall: gf.y - 0.9 }] : [];
    const openE = new Set<number>(), overE = new Map<number, number>(), wayE = new Set<number>();
    for (const q of [...own, ...(p.surface.building?.parts ?? [])]) {
      if (q.under <= 0) continue;
      const y = (q.hall || q.under) - 0.03, holes: P2[][] = [];
      for (const s of [...p.stairs.map((t) => t.path), ...p.exits.map((t) => t.path)].map((path, i) => ({ path, w: (i < p.stairs.length ? p.stairs[i].w : p.exits[i - p.stairs.length].w) }))) {
        const lo = Math.min(...s.path.map((t) => t[2])), hi = Math.max(...s.path.map((t) => t[2]));
        if (lo > y || hi < y) continue;
        // (from where its headroom meets the slab up to its top)
        const top = s.path.reduce((a, b) => (b[2] > a[2] ? b : a)), low = s.path.reduce((a, b) => (b[2] < a[2] ? b : a)), t = Math.min(1, Math.max(0.02, (hi - (y - 2.6)) / (hi - lo)));
        const e = [top[0] + (low[0] - top[0]) * t, top[1] + (low[1] - top[1]) * t], l = Math.hypot(e[0] - top[0], e[1] - top[1]) || 1, nx = (-(e[1] - top[1]) / l) * (s.w / 2 + 0.1), nz = ((e[0] - top[0]) / l) * (s.w / 2 + 0.1);
        const h: P2[] = [[top[0] + nx, top[1] + nz], [e[0] + nx, e[1] + nz], [e[0] - nx, e[1] - nz], [top[0] - nx, top[1] - nz]];
        if (h.every((r) => inPoly(q.poly, r[0], r[1]))) holes.push(h);
      }
      const ring = q.poly.map((r) => new THREE.Vector2(r[0], r[1])), cut = holes.map((h) => h.map((r) => new THREE.Vector2(r[0], r[1])));
      const all = [...ring, ...cut.flat()];
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(ring, cut)) {
        const [a, b, c] = [all[i], all[j], all[k]], v = (r: THREE.Vector2) => [r.x, y, r.y], t = (r: THREE.Vector2) => [r.x / 6, r.y / 6];
        const up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0;
        // (seen from below)
        const [m, n2] = up ? [c, b] : [b, c];
        B.soffit.quad(v(a), v(m), v(n2), v(n2), t(a), t(m), t(n2), t(n2));
      }
      // lamps over the platforms
      for (const f of decks) {
        const ax = f.axis ?? [1, 0], L = Math.hypot(ax[0], ax[1]), d: P2 = [ax[0] / L, ax[1] / L], c = f.outline.reduce((a, r) => [a[0] + r[0] / f.outline.length, a[1] + r[1] / f.outline.length] as P2, [0, 0] as P2);
        for (let u = -320; u < 320; u += 6) for (const o of [-1.6, 1.6]) {
          const at = (s: number): P2 => [c[0] + d[0] * (u + s) - d[1] * o, c[1] + d[1] * (u + s) + d[0] * o];
          const [m, e0, e1] = [at(0), at(-2.4), at(2.4)];
          if ([m, e0, e1].every((r) => inPoly(q.poly, r[0], r[1]) && inPoly(f.outline, r[0], r[1]) && !holes.some((h) => inPoly(h, r[0], r[1])))) bar('lamp', [e0[0], y - 0.12, e0[1]], [e1[0], y - 0.12, e1[1]], 0.2, 0.08);
        }
      }
      yield;
      if (!q.hall) continue;
      const turn = q.poly.reduce((s, r, k) => s + r[0] * q.poly[(k + 1) % q.poly.length][1] - q.poly[(k + 1) % q.poly.length][0] * r[1], 0) > 0 ? 1 : -1;
      q.poly.forEach((a, i) => {
        const b = q.poly[(i + 1) % q.poly.length], m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        // a hall on the platforms' own level: walls from the ground, open to a platform and at the exits
        if (q.hall! < 3) {
          const n = Math.ceil(l / 0.5), at = (k: number): P2 => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], gap = (k: number) => {
            const c = at(k + 0.5), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
            return [-0.6, 0.6].some((o) => decks.some((f) => inPoly(f.outline, c[0] + nx * o, c[1] + nz * o)))
              || p.exits.some((x) => { const e = x.path[0]; return Math.hypot(e[0] - c[0], e[1] - c[1]) < Math.hypot(x.w / 2, 0.8); });
          };
          const out = (k: number): P2 => { const c = at(k); return [c[0] + ((b[1] - a[1]) / l) * 0.16 * turn, c[1] - ((b[0] - a[0]) / l) * 0.16 * turn]; };
          for (let k = 0, s = -1; k <= n; k++) {
            const shut = k < n && !gap(k);
            if (shut && s < 0) s = k;
            if (!shut && s >= 0) { face('outer', out(s), out(k), 0, q.under + 0.05, 6, 5.7); s = -1; }
          }
          return;
        }
        // (an exit's way out stays open, and the sides of it are the blocks beside)
        const near = hall.some((f) => { for (const o of [-6, 6]) if (inPoly(f.outline, m[0] - ((b[1] - a[1]) / l) * o, m[1] + ((b[0] - a[0]) / l) * o)) return true; return false; });
        const way = p.exits.some((x) => x.path.some((r, k) => k > 0 && ((r[0] - a[0]) * (b[1] - a[1]) - (r[1] - a[1]) * (b[0] - a[0])) * ((x.path[k - 1][0] - a[0]) * (b[1] - a[1]) - (x.path[k - 1][1] - a[1]) * (b[0] - a[0])) < 0
          && Math.abs((r[0] - m[0]) * (b[0] - a[0]) + (r[1] - m[1]) * (b[1] - a[1])) / l < l / 2));
        if (q === own[0]) {
          // (another hall on its far side: no wall above their joint where that is as high, else one from its ceiling up)
          const sides = [-1, 1].map((o) => hall.filter((f) => inPoly(f.outline, m[0] - ((b[1] - a[1]) / l) * o, m[1] + ((b[0] - a[0]) / l) * o)));
          const both = sides.every((s) => s.length), next = both ? Math.max(...sides.flat().filter((f) => f !== gf).map((f) => f.y + f.clear - gf!.y)) : 0;
          if (both && next > gf!.clear - 1) openE.add(i);
          else if (both) overE.set(i, next + 0.02);
          if (way) wayE.add(i);
          if (both) return;
        }
        // (round the great hall's blocks the walls stand only where a hall is behind them)
        if (q === own[0] ? way || !near : gf && !near) return;
        const n = Math.max(1, Math.ceil(l / 0.5));
        // (a hand's breadth outside the hall's own wall, which has the same line)
        const off = gf ? 0 : 0.16 * turn, at = (k: number): P2 => { const u = k / n + (gf ? 0 : k === 0 ? -0.16 / l : k === n ? 0.16 / l : 0); return [a[0] + (b[0] - a[0]) * u + ((b[1] - a[1]) / l) * off, a[1] + (b[1] - a[1]) * u - ((b[0] - a[0]) / l) * off]; };
        // where the exits' ways cross this wall: [along it, half the opening]
        const gaps: P2[] = [];
        for (const x of p.exits) for (let k = 1; k < x.path.length; k++) {
          const [r, t] = [x.path[k - 1], x.path[k]], side = (v: number[]) => ((v[0] - a[0]) * (b[1] - a[1]) - (v[1] - a[1]) * (b[0] - a[0])) / l, [c, d] = [side(r), side(t)];
          if (c * d > 0 || c === d || Math.max(r[2], t[2]) < q.hall! - 1) continue;
          const f = c / (c - d), v = [r[0] + (t[0] - r[0]) * f, r[1] + (t[1] - r[1]) * f];
          gaps.push([((v[0] - a[0]) * (b[0] - a[0]) + (v[1] - a[1]) * (b[1] - a[1])) / l, x.w / 2 + 0.4]);
        }
        const free = (k: number) => {
          const c = at(k + 0.5), u = ((k + 0.5) * l) / n, on = (f: { outline: P2[] }, o: number) => inPoly(f.outline, c[0] - ((b[1] - a[1]) / l) * o, c[1] + ((b[0] - a[0]) / l) * o);
          if (gaps.some((g) => Math.abs(u - g[0]) < g[1])) return false;
          // (nothing across a hall that goes on through the joint of two blocks, nor where the block stands
          // against the great hall: that side of it is the hall's own wall)
          if (hall.some((f) => on(f, -0.7)) && hall.some((f) => on(f, 0.7))) return false;
          return q === own[0] || !gf || ![-1, 1].some((o) => on(gf, o));
        };
        for (let k = 0, s = -1; k <= n; k++) {
          const shut = k < n && free(k);
          if (shut && s < 0) s = k;
          if (!shut && s >= 0) { face('outer', at(s), at(k), q.hall! - 0.05, q.under + 0.05, 6, 5.7); s = -1; }
        }
      });
      yield;
    }

    // --- doorways into an underpass: a concrete frame standing out of the cutting's wall, that
    // wall closed over it, and the barrier along the street above
    for (const x of p.exits) {
      const J = this.jambs.get(`${p.name}|${x.no}`), n = x.path.length;
      if (!x.road || !J) continue;
      const t = x.path[n - 1], q = x.path[n - 2], l = Math.hypot(t[0] - q[0], t[1] - q[1]), d = [(t[0] - q[0]) / l, (t[1] - q[1]) / l], y = t[2];
      const at = (s: number, u: number): P2 => [t[0] + d[0] * s - d[1] * u, t[1] + d[1] * s + d[0] * u], h = x.w / 2, H = h + 0.3, D = Math.min(l, 2.6), top = y + 3.5, low = y + 2.8;
      for (const s of [-1, 1]) {
        face('concrete', at(-D, s * H), at(0.05, s * H), y - 0.2, top, 4, 4);
        face('concrete', at(0.05, s * h), at(0.05, s * H), y - 0.2, top, 4, 4);
        face('concrete', at(0.05, s * h), at(-0.25, s * h), y - 0.05, low, 4, 4);
      }
      face('concrete', at(0.05, -h), at(0.05, h), low, top, 4, 4);
      const lid = (k: Key, v: number, a: number, b: number) => { const r = [at(a, -H), at(b, -H), at(b, H), at(a, H)]; quad(k, r.map((c) => [c[0], v, c[1]]), [[0, 0], [(b - a) / 4, 0], [(b - a) / 4, H / 2], [0, H / 2]]); };
      lid('concrete', top, -D, 0.05);
      lid('concrete', low, -0.25, 0.05);
      face('concrete', J[0], J[1], low, 0.02, 4, 4);
      bar('concrete', [J[0][0] - d[0] * 0.3, 0.4, J[0][1] - d[1] * 0.3], [J[1][0] - d[0] * 0.3, 0.4, J[1][1] - d[1] * 0.3], 0.3, 0.82);
    }

    // --- passages in the air, outside the blocks: seen from the street
    for (const w of skyways(p)) {
      drawSkyway(p, w, this.piers.get(`${p.name}|${w.id}`) ?? [], {
        strip: (k, a, b, a0, b0, a1, b1) => {
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]), [m, h] = k === 'wall' ? [6, a1 - a0] : [4, 1.4];
          quad(k === 'wall' ? 'outer' : 'concrete', [[a[0], a0, a[1]], [b[0], b0, b[1]], [b[0], b1, b[1]], [a[0], a1, a[1]]], [[0, 0], [l / m, 0], [l / m, (b1 - b0) / h], [0, (a1 - a0) / h]]);
        },
        lid: (k, ring, y, up) => {
          const v = ring.map((q) => new THREE.Vector2(q[0], q[1]));
          for (const [i, j, n] of THREE.ShapeUtils.triangulateShape(v, [])) {
            const [a, b, c] = [ring[i], ring[j], ring[n]], P = (q: P2) => [q[0], y(q[0], q[1]), q[1]], T = (q: P2) => [q[0] / 4, q[1] / 4];
            const above = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0, [e, f] = above === up ? [b, c] : [c, b];
            B[k].quad(P(a), P(e), P(f), P(f), T(a), T(e), T(f), T(f));
          }
        },
        box: (x, z, yaw, y0, y1, hx, hz) => B.concrete.box(x, (y0 + y1) / 2, z, yaw, hx * 2, y1 - y0, hz * 2, 4),
      });
      yield;
    }

    const dr = p.surface.drum ? drumFrame(p.name) : undefined;
    if (gf || p.surface.portal) yield* buildGreat({ name: p.name, en: stationDef(p.name).en || p.name, great: gb, portal: p.surface.portal, hall: gf, open: openE, over: overE, ways: wayE, exit: p.exits.find((q) => q.no === p.surface.portal?.exit), drum: dr && drumPlan(dr) }, g, (k, make) => this.own(k, make));
    if (dr) yield* buildDrum(dr, stationDef(p.name).en || p.name, g, (k, make) => this.own(k, make));

    // --- the walls behind the platforms
    for (const [a, b] of p.surface.walls ?? []) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (look.wall === 'fence') {
        const n = Math.max(1, Math.round(l / 2.4));
        for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; bar('frame', [x, 0, z], [x, 2.6, z + 0.001], 0.08); }
        for (const h of [1.5, 2.0, 2.5]) bar('frame', [a[0], h, a[1]], [b[0], h, b[1]], 0.05);
        face('concrete', a, b, 0, 1.3, 4, 1.4);
      } else face(look.wall === 'brick' ? 'brick' : 'roof', a, b, 0, 3.4, look.wall === 'brick' ? 2 : 4, look.wall === 'brick' ? 2 : 4);
      bar('concrete', [a[0], look.wall === 'fence' ? 1.33 : 3.45, a[1]], [b[0], look.wall === 'fence' ? 1.33 : 3.45, b[1]], 0.3, 0.1);
    }
    yield;

    for (const k of KEYS) {
      const geo = B[k].geometry();
      B[k].free();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, this.mat(k, look, p.name));
      m.name = k;
      m.castShadow = k !== 'lamp' && k !== 'edge' && k !== 'led';
      m.receiveShadow = true;
      g.add(m);
      yield;
    }
    g.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    return g;
  }
}
