// Commuters in the subway station: people coming down the street stairs, crossing the concourse,
// going down to the platform to wait at the screen doors, boarding when a train opens its doors,
// and others getting off and heading up to the street. Driven here (not in the core's crowd,
// which lives on the street grid) and drawn as walkers by People.
//
// The station's spaces (oriented rectangles from kta_core::subway: concourse halls, corridors,
// street stairs, platform stairs, platforms) are joined into a graph wherever the middle of one
// space's edge lies inside another space at the same floor height; a route is the chain of those
// joints, walked in straight lines. Inside a concourse the platform-stair wells are walked round.
//
// A station with a plan of its real shape (web/public/data/stations) has no such graph: the core
// finds its people's ways on the plan's floors (Game.under_walk_*, a little each frame), between
// the tops of its exits and places before its screen doors. They are kept and walked again, each
// person a little beside the last.
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker } from '../render/humans';
import type { Shape } from '../render/stationshape';
import { boxToLocal, boxToWorld, doorLz, doorS, type BoxAxis } from './boxline';
import { doorX, edgeOf, inOf, sidePlat } from './platform';
import { level } from '../play/level';

const CONCOURSE = 0, CORRIDOR = 1, EXIT_STAIR = 2, PLATFORM = 3, PLAT_STAIR = 4;

/** How far beside a platform stair people go round it (its escalators stand there). */
const WELL_WAY = 2.4;

/** Share of those getting off at an interchange who change to another of its lines. */
const CHANGE = 0.4;

interface Space {
  kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number; y0: number; y1: number; open: boolean;
  /** Of a station from a plan: which one (-1: not known yet), and of a platform its form (sim/platform.ts). */
  plan?: number; side?: boolean; edge?: number; axis?: BoxAxis | null; one?: number;
}
interface Pt {
  x: number; z: number; s: number;
  /** The floor there (a planned station's: evenly from one point to the next). */
  y?: number;
}
/** A place before a screen door of a planned platform where people wait and get off. */
interface Slot { p: number; side: number; x: number; z: number; /** The doorway. */ dx: number; dz: number }
/** A way looked for or found between a street stair (space) and a platform's slot, or two slots. */
interface Way { pts: Pt[] | null | undefined; from: number | Slot; to: number | Slot }

const FORM_PLAN = 9;
/** Core work on the planned stations' ways each frame (ms). */
const WALK_MS = 1;
/** Ways waiting to be looked for at most. */
const ASKED = 14;

const local = boxToLocal, world = boxToWorld;
const inside = (s: Space, x: number, z: number, m = 0) => {
  const [lx, lz] = local(s, x, z);
  return Math.abs(lx) <= s.hx + m && Math.abs(lz) <= s.hz + m;
};
const floorAt = (s: Space, x: number, z: number) => {
  const lz = local(s, x, z)[1];
  return s.y0 + (s.y1 - s.y0) * Math.min(1, Math.max(0, (lz + s.hz) / (2 * s.hz)));
};

export type Commuter = Walker & {
  /** Waypoints still to walk, the space each leg lies in, and what happens at the end. */
  path: Pt[];
  si: number;
  goal: 'street' | 'wait' | 'board';
  /** The door's line they stand in, and how far back. */
  line?: string;
  row?: number;
  /** Going home without a train: seconds until they set off (again). */
  home?: number;
  /** Waiting: platform index and side (+1 / -1 across the platform). */
  plat?: number;
  side?: number;
  pace: number;
  wait?: number;
  downT?: number;
  panic?: boolean;
  /** The way they came or go in a planned station, whole, from the street end (panic runs it back up). */
  up?: Pt[];
  /** The platform they come from or make for, where it was counted (planned stations). */
  of?: number;
  /** The street pedestrian this is (kta-core Crowd index): off the street while down here. */
  agent?: number;
};

/** The street crowd, for handing people over at the stair tops (main wires it to the core). */
export interface CrowdLink {
  /** An out-of-sight pedestrian taken off the street for the station (-1: none). */
  borrow(): number;
  /** Pedestrian i comes up onto the street at (x, z). */
  emerge(i: number, x: number, z: number): void;
  /** Pedestrian i will come back onto the street out of sight later (rode off, or was let go). */
  release(i: number): void;
  /** The body pedestrian i wears in the crowd. */
  look(i: number): { kind: number; scale: number };
}

export class Commuters {
  readonly list: Commuter[] = [];
  private sp: Space[] = [];
  private links: { a: number; b: number; x: number; z: number }[][] = [];
  private streets: number[] = [];
  private plats: number[] = [];
  /** Street stairs reachable from each platform, the platforms in use round the player, and where that was decided. */
  private byPlat = new Map<number, number[]>();
  private active: number[] = [];
  private fx = 1e9;
  private fz = 1e9;
  private wells: Space[] = [];
  private seed = 1;
  /** Target headcount (scaled by the time of day). */
  target = 40;
  /** The street crowd (set by main): commuters are street pedestrians gone down the stairs. */
  crowd: CrowdLink | null = null;
  /**
   * Fare gate lines (set by play/gates.ts): a route that crosses one goes through a lane, in at
   * one end and out at the other, so nobody walks through a cabinet (the flaps open for them).
   */
  gateLines: { x: number; y: number; z: number; yaw: number; a: number; paid: number; lanes: { u: number; dirs: number }[] }[] = [];

  /** Transfer spaces inside the gates, and each platform's other platforms reached through them. */
  private paid: boolean[] = [];
  /** Of those, the flights with a ride against one wall (station_links.rs FORM_STAIR). */
  private stair: boolean[] = [];
  private others = new Map<number, number[]>();

  /** `tags`: under_space_tags() (7 floats a space: line, other line, use, form, paid, link, name). */
  constructor(spaces: Float32Array, tags?: Float32Array) {
    if (tags) for (let i = 0; i < tags.length; i += 7) {
      this.paid.push(tags[i + 2] === 2 && tags[i + 4] > 0.5);
      this.stair.push(tags[i + 2] === 2 && tags[i + 3] === 2);
    }
    const ofPlan = (i: number) => !!tags && tags[i * 7 + 3] === FORM_PLAN;
    for (let i = 0; i < spaces.length; i += 11) {
      this.sp.push({ kind: spaces[i], cx: spaces[i + 1], cz: spaces[i + 2], yaw: spaces[i + 3], hx: spaces[i + 4], hz: spaces[i + 5], y0: spaces[i + 6], y1: spaces[i + 7], open: spaces[i + 10] > 0.5, ...(ofPlan(i / 11) ? { plan: -1 } : {}) });
    }
    const n = this.sp.length;
    this.links = Array.from({ length: n }, () => []);
    // (spaces by 32 m cell, each in every cell its bounds reach with 1 m to spare, in order: the
    // spaces that may hold a point are the ones in its cell, in the order the whole list had)
    const C = 32;
    const cellKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
    const cells = new Map<number, number[]>();
    this.sp.forEach((s, b) => {
      if (s.plan !== undefined) return;
      const c = Math.abs(Math.cos(s.yaw)), sn = Math.abs(Math.sin(s.yaw));
      const ex = c * s.hx + sn * s.hz + 1, ez = sn * s.hx + c * s.hz + 1;
      for (let i = Math.floor((s.cx - ex) / C); i <= Math.floor((s.cx + ex) / C); i++) {
        for (let j = Math.floor((s.cz - ez) / C); j <= Math.floor((s.cz + ez) / C); j++) {
          const k = cellKey(i, j);
          const v = cells.get(k);
          if (v) v.push(b);
          else cells.set(k, [b]);
        }
      }
    });
    for (let a = 0; a < n; a++) {
      const A = this.sp[a];
      if (A.plan !== undefined) continue;
      for (const [ex, ez] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const [mx, mz] = world(A, ex * (A.hx - 0.05), ez * (A.hz - 0.05));
        for (const b of cells.get(cellKey(Math.floor(mx / C), Math.floor(mz / C))) ?? []) {
          if (b === a) continue;
          const B = this.sp[b];
          if (!inside(B, mx, mz, 0.3) || Math.abs(floorAt(A, mx, mz) - floorAt(B, mx, mz)) > 0.45) continue;
          // A platform stair's top meets the concourse at its well edge: never through the well.
          if (this.links[a].some((l) => l.b === b)) continue;
          // (into a flight only from the piece in line with it, not across the knee before it)
          if (this.paid[a] && this.paid[b] && (this.stair[a] || this.stair[b]) && Math.abs(Math.sin(A.yaw - B.yaw)) > 0.3) continue;
          const [x, z] = this.paid[a] && this.paid[b] ? this.turn(a, b, mx, mz) : [mx, mz];
          this.links[a].push({ a, b, x, z });
          this.links[b].push({ a: b, b: a, x, z });
        }
      }
    }
    this.sp.forEach((s, i) => {
      if (s.kind === PLATFORM) this.plats.push(i);
      if (s.kind === PLAT_STAIR && s.plan === undefined) this.wells.push({ ...s, hx: s.hx + WELL_WAY, hz: s.hz + 0.3 });
    });
    // Street stairs by the platform they lead to (some end at another station's shutter): the
    // flight that opens onto the pavement (a deep exit's further flights are underground).
    for (const p of this.plats) {
      if (this.sp[p].plan !== undefined) {
        this.byPlat.set(p, []);
        continue;
      }
      // (its own line's exits, not another's by way of the transfer inside the gates; those only
      // where it has none)
      let reach = this.reach(p, false);
      if (!this.sp.some((s, i) => s.kind === EXIT_STAIR && s.open && reach.has(i))) reach = this.reach(p, true);
      const st: number[] = [];
      this.sp.forEach((s, i) => {
        if (s.kind === EXIT_STAIR && s.open && reach.has(i)) st.push(i);
      });
      this.byPlat.set(p, st);
    }
    // (over transfers alone: the way does not go out through one line's gates and in at another's)
    for (const p of this.plats) {
      if (this.sp[p].plan !== undefined) continue;
      const own = this.reach(p, false), all = this.reach(p, true);
      this.others.set(p, this.plats.filter((q) => q !== p && all.has(q) && !own.has(q) && Math.hypot(this.sp[q].cx - this.sp[p].cx, this.sp[q].cz - this.sp[p].cz) < 500));
    }
  }

  /**
   * Where the way through a transfer passes from piece a to piece b, which meet at (x, z): at a
   * knee where their middles cross, not at the far wall; at a flight beside its escalators.
   */
  private turn(a: number, b: number, x: number, z: number): [number, number] {
    const A = this.sp[a], B = this.sp[b];
    const st = this.stair[a] ? A : this.stair[b] ? B : null;
    if (st) {
      // (the ride stands against the wall on the right of those going up: subway.rs lay_way)
      const u = st.hx >= 2.4 && Math.abs(st.y1 - st.y0) > 2.5 ? Math.sign(st.y1 - st.y0) * 1.225 : 0;
      return world(st, u, local(st, x, z)[1]);
    }
    const s = Math.sin(A.yaw - B.yaw);
    if (Math.abs(s) < 0.03) return [x, z];
    // (along A's middle to where it meets B's)
    const [u] = local(B, A.cx, A.cz);
    const [px, pz] = world(A, 0, -u / s);
    return inside(A, px, pz, -0.3) && inside(B, px, pz, A.hx + 0.3) ? [px, pz] : [x, z];
  }

  // ------------------------------------------------------------------ stations from a plan
  private game: Game | null = null;
  private slots = new Map<number, Slot[]>();
  /** By station, then by its two ends. */
  private ways = new Map<number, Map<string, Way>>();
  /** Searches to be made: all the ways from a slot, or (`back`) from the street down to it. */
  private asked: { k: number; slot: Slot; back: boolean; ways: Way[] }[] = [];
  private asking = false;
  /** People still to be placed about a planned station just come near (its ways take a while to find), and for how long (s). */
  private owed = 0;
  private owedT = 0;
  /** Work asked of the core at a time (its grid, a way): so much that it takes a third of a millisecond. */
  private work = [400, 100];

  /** Once the stations are open: what the platforms and exits of the planned ones are. */
  setPlans(shapes: Shape[], game: Game) {
    this.game = game;
    const near = (kind: number, x: number, z: number, at: (s: Space) => [number, number]) => {
      let best = -1, bd = 4;
      this.sp.forEach((s, i) => {
        if (s.plan === undefined || s.kind !== kind || (kind === EXIT_STAIR && !s.open)) return;
        const [ax, az] = at(s), d = Math.hypot(ax - x, az - z);
        if (d < bd) (bd = d), (best = i);
      });
      return best;
    };
    shapes.forEach((S, k) => {
      const exits: number[] = [], plats: number[] = [];
      for (const e of S.exits) {
        const i = near(EXIT_STAIR, e.top[0], e.top[1], (s) => world(s, 0, -s.hz));
        if (i >= 0 && !exits.includes(i)) (this.sp[i].plan = k), exits.push(i);
      }
      for (const q of S.platforms) {
        const i = near(PLATFORM, q.cx, q.cz, (s) => [s.cx, s.cz]);
        if (i >= 0) plats.push(i), Object.assign(this.sp[i], { plan: k, side: q.side, edge: q.edge, axis: q.curve, one: q.one });
      }
      for (const p of plats) {
        this.byPlat.set(p, exits);
        this.others.set(p, plats.filter((q) => q !== p));
      }
    });
    this.fx = 1e9;
  }

  /** The places before planned platform p's doors: a few along each side, clear of stairs and columns. */
  private slotsOf(p: number): Slot[] {
    let v = this.slots.get(p);
    if (v) return v;
    this.slots.set(p, (v = []));
    const S = this.sp[p], n = Math.max(3, Math.round(S.hz / 22));
    for (const i of [0, 1]) {
      if (S.one !== undefined && S.one !== i) continue;
      const side = i === 0 ? 1 : -1, ex = doorX(S, i);
      for (let k = 0; k < n; k++) {
        const s0 = Math.round((((k + 0.5) / n) * 2 - 1) * (S.hz - 8) / 5) * 5;
        for (const o of [0, 5, -5, 10, -10]) {
          const lz = doorLz(S, ex, s0 + o), [x, z] = world(S, ex - side * inOf(S) * 1.0, lz);
          const [u, w, f] = this.game!.under_point(x, z, S.y0 + 0.3, 0.3);
          if (Math.hypot(u - x, w - z) > 0.02 || Math.abs(f - S.y0) > 0.1) continue;
          const [dx, dz] = world(S, ex + side * inOf(S) * 0.35, lz);
          v.push({ p, side, x, z, dx, dz });
          break;
        }
      }
    }
    return v;
  }

  private pick<T>(v: T[]): T | undefined {
    return v[Math.floor(this.rnd() * v.length)];
  }

  /**
   * The way between a street stair and a slot of a planned station, or two slots: null while it is
   * still to be found (it is asked for, with all the others from or to that slot) or there is none.
   */
  private way(from: number | Slot, to: number | Slot): Pt[] | null {
    const back = typeof from === 'number', slot = (back ? to : from) as Slot, k = this.sp[slot.p].plan!;
    const id = (q: number | Slot) => (typeof q === 'number' ? `e${q}` : `${q.p}:${this.slots.get(q.p)!.indexOf(q)}`);
    let all = this.ways.get(k);
    if (!all) this.ways.set(k, (all = new Map()));
    const had = all.get(`${id(from)}>${id(to)}`);
    if (had) return had.pts ?? null;
    if (this.asked.length >= ASKED) return null;
    const ends: (number | Slot)[] = [...this.byPlat.get(slot.p)!, ...(back ? [] : this.others.get(slot.p)!.flatMap((q) => this.slotsOf(q)))];
    const ways = ends.map((q): Way => ({ pts: undefined, from: back ? q : slot, to: back ? slot : q }));
    for (const w of ways) all.set(`${id(w.from)}>${id(w.to)}`, w);
    this.asked.push({ k, slot, back, ways });
    return null;
  }

  /** On with the ways asked for, WALK_MS of it. */
  private find() {
    const g = this.game, t0 = performance.now();
    while (g && this.asked.length && performance.now() - t0 < WALK_MS) {
      const j = this.asked[0], t = performance.now(), of = this.asking ? 1 : 0;
      if (!this.asking) {
        if (g.under_walk_grid(j.k, this.work[0])) {
          // (at an exit anywhere across its stair: its rides each go one way)
          const goals = j.ways.flatMap((w) => {
            const q = j.back ? w.from : w.to;
            if (typeof q !== 'number') return [q.x, this.sp[q.p].y0, q.z, 0];
            const [x, z] = this.streetTop(q);
            return [x, floorAt(this.sp[q], x, z), z, this.sp[q].hx];
          });
          this.asking = g.under_walk_ask(j.k, j.slot.x, this.sp[j.slot.p].y0, j.slot.z, new Float32Array(goals), j.back, 1 + Math.floor(this.rnd() * 1e6));
          if (!this.asking) this.asked.shift();
        }
      } else {
        const r = g.under_walk_step(this.work[1]);
        if (r) {
          this.asking = false;
          this.asked.shift();
          let i = 0;
          for (const w of j.ways) {
            const n = r[i++] ?? 0;
            w.pts = n > 1 ? Array.from({ length: n }, (_, m) => ({ x: r[i + m * 3], y: r[i + m * 3 + 1], z: r[i + m * 3 + 2], s: typeof w.to === 'number' ? j.slot.p : w.to.p })) : null;
            i += n * 3;
          }
        }
      }
      const ms = performance.now() - t;
      this.work[of] = Math.max(50, Math.min(20000, Math.round(this.work[of] * (ms < 0.2 ? 1.3 : ms > 0.5 ? 0.6 : 1))));
    }
  }

  /** A found way as one person walks it: a little beside its middle, but straight through the gates. */
  private walked(w: Pt[]): Pt[] {
    const a = this.rnd() * 6.283, d = this.rnd() * 0.22, ox = Math.cos(a) * d, oz = Math.sin(a) * d;
    return w.map((q) => (this.gateLines.some((g) => Math.abs(g.y - q.y!) < 0.5 && Math.hypot(g.x - q.x, g.z - q.z) < g.a / 2 + 1.4 && Math.abs((q.x - g.x) * Math.sin(g.yaw) + (q.z - g.z) * Math.cos(g.yaw)) < 1.4) ? { ...q } : { ...q, x: q.x + ox, z: q.z + oz }));
  }

  /** Ways of stations nobody is near any more are let go. */
  private forget() {
    const on = new Set(this.active.map((p) => this.sp[p].plan));
    for (const k of this.ways.keys()) {
      if (on.has(k)) continue;
      this.ways.delete(k);
      if (this.asked[0]?.k === k) this.asking = false;
      this.asked = this.asked.filter((j) => j.k !== k);
      this.game!.under_walk_drop(k);
    }
  }

  /** Someone of planned platform p's station: from an exit to a slot (`down`) or up from one, by a way that is ready. */
  private planned(p: number, st: number, down: boolean, agent = -2, slot = this.pick(this.slotsOf(p))): Commuter | null {
    if (!slot) return null;
    let w = down ? this.way(st, slot) : this.way(slot, st);
    if (!w && agent === -2) {
      // (that one is still to be found: another of this platform's that is known; those off a
      // train keep to its side, and those from the street to their stair)
      const has = this.pick([...(this.ways.get(this.sp[p].plan!)?.values() ?? [])].filter((q) => q.pts && (down ? typeof q.from === 'number' && (q.to as Slot).p === p : typeof q.to === 'number' && (q.from as Slot).p === p && (q.from as Slot).side === slot!.side)));
      if (has) (w = has.pts!), (slot = (down ? has.to : has.from) as Slot);
    }
    if (!w) return null;
    const path = this.walked(w), c = this.make(path[0].x, path[0].z, p, agent);
    if (!c) return null;
    c.y = path[0].y!;
    c.of = p;
    c.up = down ? path.slice() : path.slice().reverse();
    if (down) Object.assign(c, { path: [...path, { x: slot.x, z: slot.z, y: this.sp[p].y0, s: p }], goal: 'wait', plat: p, side: slot.side });
    else c.path = path;
    return c;
  }

  /** Halls the commuters use: the platforms near (x, z) and the street stairs that reach them. */
  private focus(x: number, z: number) {
    if (Math.hypot(x - this.fx, z - this.fz) < 40) return;
    if (Math.hypot(x - this.fx, z - this.fz) > 150) this.fresh = 0;
    this.fx = x;
    this.fz = z;
    const d = (p: number) => Math.hypot(this.sp[p].cx - x, this.sp[p].cz - z);
    const near = this.plats.filter((p) => d(p) < 420 && this.byPlat.get(p)!.length);
    // Nobody is kept walking in a station too far away to be seen or reached soon.
    this.active = near.length ? near : this.plats.filter((p) => this.byPlat.get(p)!.length && d(p) < 560).sort((a, b) => d(a) - d(b)).slice(0, 1);
    this.streets = [...new Set(this.active.flatMap((p) => this.byPlat.get(p)!))];
    this.forget();
  }

  private rnd() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** The spaces joined to `from`, with or without the transfers inside the gates. */
  private reach(from: number, transfers: boolean) {
    const seen = new Set<number>([from]);
    const q = [from];
    for (let i = 0; i < q.length; i++) for (const l of this.links[q[i]]) if (!seen.has(l.b) && (transfers || !this.paid[l.b])) (seen.add(l.b), q.push(l.b));
    return seen;
  }

  /**
   * The shortest chain of joints from (x, z) in space `a` to (tx, tz) in space `b`: over the
   * straight lines between them, never across the tracks between two side platforms, and through a
   * transfer inside the gates only on the way to another platform.
   */
  private chain(a: number, x: number, z: number, b: number, tx: number, tz: number) {
    type L = { a: number; b: number; x: number; z: number };
    if (a === b) return [] as L[];
    const cost = (s: number, x0: number, z0: number, x1: number, z1: number) => {
      const S = this.sp[s];
      if (S.kind === PLATFORM && sidePlat(S) && local(S, x0, z0)[0] * local(S, x1, z1)[0] < 0) return Infinity;
      return Math.hypot(x1 - x0, z1 - z0);
    };
    const transfer = this.paid[a] || this.sp[b].kind === PLATFORM;
    const best = new Map<L, number>(), prev = new Map<L, L | null>();
    const open: [number, L][] = [];
    const push = (d: number, l: L, from: L | null) => {
      if (!(d < (best.get(l) ?? Infinity)) || (!transfer && this.paid[l.b])) return;
      best.set(l, d);
      prev.set(l, from);
      // (kept in order, the nearest last)
      let i = open.length;
      open.push([d, l]);
      while (i > 0 && open[i - 1][0] < d) (open[i] = open[i - 1]), i--;
      open[i] = [d, l];
    };
    for (const l of this.links[a]) push(cost(a, x, z, l.x, l.z), l, null);
    let end: L | null = null, ed = Infinity;
    while (open.length) {
      const [d, l] = open.pop()!;
      if (d >= ed) break;
      if (d > best.get(l)!) continue;
      if (l.b === b) {
        const t = d + cost(b, l.x, l.z, tx, tz);
        if (t < ed) (ed = t), (end = l);
        if (this.sp[b].kind !== PLATFORM) continue;
      }
      for (const m of this.links[l.b]) if (m.b !== l.a) push(d + cost(l.b, l.x, l.z, m.x, m.z), m, l);
    }
    if (!end) return null;
    const out: L[] = [];
    for (let l: L | null = end; l; l = prev.get(l) ?? null) out.unshift(l);
    return out;
  }

  /** Waypoints from (x, z) in space `a` to point (tx, tz) in space `b`, round the wells. */
  private route(a: number, x: number, z: number, b: number, tx: number, tz: number): Pt[] | null {
    const way = this.chain(a, x, z, b, tx, tz);
    if (!way) return null;
    const pts: Pt[] = [];
    let px = x, pz = z;
    const leg = (qx: number, qz: number, s: number) => {
      // (the gates first, then round the wells on each side of them: the corner of a well just inside
      // the gates is not reached past the end of the gate line)
      const S = this.sp[s];
      const stops = (S.kind === CONCOURSE || S.kind === CORRIDOR) && this.gateLines.length ? this.throughGates(px, pz, qx, qz, s) : [];
      for (const q of [...stops, { x: qx, z: qz, s }]) {
        if (S.kind === CONCOURSE || this.paid[s]) for (const p of this.detour(px, pz, q.x, q.z, s)) pts.push(p);
        pts.push(q);
        px = q.x;
        pz = q.z;
      }
    };
    for (const l of way) leg(l.x, l.z, l.a);
    leg(tx, tz, b);
    return pts;
  }

  /** Lane ends to walk through where the straight line from p to q crosses a gate line. */
  private throughGates(px: number, pz: number, qx: number, qz: number, s: number): Pt[] {
    const y = this.sp[s].y0;
    const hits: { t: number; p: Pt[] }[] = [];
    for (const g of this.gateLines) {
      if (Math.abs(g.y - y) > 0.6) continue;
      const c = Math.cos(g.yaw), n = Math.sin(g.yaw);
      // local (u along the line, v across it)
      const loc = (x: number, z: number) => [(x - g.x) * c - (z - g.z) * n, (x - g.x) * n + (z - g.z) * c];
      const [ua, va] = loc(px, pz), [ub, vb] = loc(qx, qz);
      if (va * vb >= 0) continue;
      const t = va / (va - vb);
      const uc = ua + (ub - ua) * t;
      if (Math.abs(uc) > g.a / 2) continue;
      // a lane open their way (1 in, 2 out), the nearest to the crossing or one of its neighbours
      // (people spread over the bank)
      const sd = Math.sign(va) || 1;
      const need = sd * g.paid < 0 ? 1 : 2;
      const ways = g.lanes.filter((l) => (l.dirs & need) !== 0);
      const sorted = (ways.length ? ways : g.lanes).map((l) => l.u).sort((p, q) => Math.abs(p - uc) - Math.abs(q - uc));
      if (!sorted.length) continue;
      const lu = sorted[Math.min(sorted.length - 1, Math.floor(this.rnd() * 2.2))];
      const w = (lv: number) => ({ x: g.x + lu * c + lv * n, z: g.z - lu * n + lv * c, s });
      hits.push({ t, p: [w(sd * 1.5), w(-sd * 1.5)] });
    }
    return hits.sort((a, b) => a.t - b.t).flatMap((h) => h.p);
  }

  /** Corners to walk round any platform-stair well the straight line from p to q would cross. */
  private detour(px: number, pz: number, qx: number, qz: number, s: number): Pt[] {
    const hall = this.sp[s].kind === CONCOURSE;
    for (const w of this.wells) {
      // (on a transfer's landing only the flight that leaves it)
      if (!hall && Math.abs(Math.max(w.y0, w.y1) - this.sp[s].y0) > 0.4) continue;
      let hit = false;
      for (let t = 0.05; t < 0.96 && !hit; t += 0.05) if (inside(w, px + (qx - px) * t, pz + (qz - pz) * t)) hit = true;
      if (!hit) continue;
      const [la, lza] = local(w, px, pz), [lb, lzb] = local(w, qx, qz);
      // (on a landing, into this flight or out of it on the side it opens to: straight in line with
      // it, not across the corner of the escalator beside it)
      if (!hall) {
        const step = (lx: number, lz: number, oz: number): Pt[] | null => {
          const e = Math.sign(lz);
          if (Math.abs(lx) > w.hx - WELL_WAY || Math.abs(lz) < w.hz - 0.8 || oz * e < w.hz) return null;
          const [x, z] = world(w, lx, e * (w.hz + 0.6));
          return inside(this.sp[s], x, z, -0.3) ? [{ x, z, s }] : null;
        };
        const mouth = step(lb, lzb, lza) ?? step(la, lza, lzb);
        if (mouth) return mouth;
      }
      const near = la + lb >= 0 ? 1 : -1;
      const ends = lza > 0 ? [1, -1] : [-1, 1];
      // (kept half a metre off the hall's own walls; the other side where the well stands too near one)
      const round = (side: number) =>
        ends.map((e) => {
          const [lx, lz] = local(this.sp[s], ...world(w, side * (w.hx + 0.7), e * (w.hz + 0.7)));
          const S = this.sp[s], mx = S.hx - 0.5, mz = S.hz - 0.5;
          const [x, z] = world(S, Math.max(-mx, Math.min(mx, lx)), Math.max(-mz, Math.min(mz, lz)));
          return { x, z, s };
        });
      const clear = (q: Pt[]) => q.every((c) => Math.abs(local(w, c.x, c.z)[0]) > w.hx - WELL_WAY + 0.35);
      const way = round(near), far = round(-near);
      return clear(way) || !clear(far) ? way : far;
    }
    return [];
  }

  private randomIn(s: number, mx: number, mz: number): [number, number] {
    const S = this.sp[s];
    if (S.kind === PLATFORM && sidePlat(S)) {
      // on one of the two platforms, not between the tracks
      const e = edgeOf(S) + 0.6;
      return world(S, (this.rnd() < 0.5 ? -1 : 1) * (e + this.rnd() * Math.max(0, S.hx - mx - e)), (this.rnd() * 2 - 1) * Math.max(0, S.hz - mz));
    }
    return world(S, (this.rnd() * 2 - 1) * Math.max(0, S.hx - mx), (this.rnd() * 2 - 1) * Math.max(0, S.hz - mz));
  }

  private streetTop(s: number): [number, number] {
    return world(this.sp[s], 0, -this.sp[s].hz + 0.8);
  }

  /** A waiting spot at the screen doors: platform, side, position. */
  private waitSpot(p: number, side = this.rnd() < 0.5 ? 1 : -1): [number, number, number] {
    const S = this.sp[p];
    let lz = 0;
    for (let k = 0; k < 8; k++) {
      lz = (this.rnd() * 2 - 1) * (S.hz - 12);
      if (Math.abs(Math.abs(lz) - 28) > 9) break; // not in front of the stairs
    }
    const [x, z] = world(S, side * (edgeOf(S) - inOf(S) * (0.75 + this.rnd() * 0.5)), lz);
    return [x, z, side];
  }

  /**
   * A place in the line at one of platform p's screen doors on `side` near along-platform `lz`: the
   * shortest of the lines there, two abreast either side of the opening. Null: no room at any.
   */
  private lineUp(p: number, side: number, x: number, z: number): { key: string; row: number; x: number; z: number } | null {
    const S = this.sp[p], ex = side * edgeOf(S), at = doorS(S, ex, local(S, x, z)[1]);
    let best: { key: string; row: number; x: number; z: number } | null = null, bs = Infinity;
    for (const o of [0, 5, -5, 10, -10, 15, -15]) {
      const d = S.plan !== undefined ? at + o : Math.round((at + o + S.hz - 2.5) / 5) * 5 - S.hz + 2.5;
      if (Math.abs(d) > S.hz - 3) continue;
      const key = `${p}|${side}|${Math.round(d)}`;
      const n = this.inLine.get(key) ?? 0, row = n >> 1, score = n + Math.abs(o) * 0.12 + this.rnd() * 1.5;
      if (row > 5 || score >= bs) continue;
      const lz = doorLz(S, ex, d + (n % 2 ? 1 : -1) * (0.8 + this.rnd() * 0.18));
      const [wx, wz] = world(S, ex - side * inOf(S) * (0.6 + row * 0.52 + this.rnd() * 0.1), lz);
      if (!this.standable(p, wx, wz)) continue;
      bs = score;
      best = { key, row, x: wx, z: wz };
    }
    return best;
  }
  /** People standing in, or on their way to, each door's line. */
  private inLine = new Map<string, number>();

  private standable(p: number, x: number, z: number) {
    const S = this.sp[p];
    if (S.plan !== undefined) {
      const [u, w, f] = this.game!.under_point(x, z, S.y0 + 0.3, 0.3);
      return Math.hypot(u - x, w - z) < 0.05 && Math.abs(f - S.y0) < 0.1;
    }
    return inside(S, x, z, -0.3) && !this.wells.some((q) => Math.abs(Math.max(q.y0, q.y1) - S.y0) < 0.4 && inside(q, x, z, 0.35));
  }

  /** Someone bound for a train: the last steps to their place in a line. */
  private joinLine(c: Commuter) {
    if (c.goal !== 'wait' || c.plat === undefined || c.line) return;
    const e = c.path[c.path.length - 1] ?? c;
    const q = this.lineUp(c.plat, c.side!, e.x, e.z);
    if (!q) return;
    c.line = q.key;
    c.row = q.row;
    this.inLine.set(q.key, (this.inLine.get(q.key) ?? 0) + 1);
    c.path.push({ x: q.x, z: q.z, s: c.plat, ...(this.sp[c.plat].plan === undefined ? {} : { y: this.sp[c.plat].y0 }) });
  }

  private leaveLine(c: Commuter) {
    if (!c.line) return;
    const n = (this.inLine.get(c.line) ?? 1) - 1;
    if (n > 0) this.inLine.set(c.line, n);
    else this.inLine.delete(c.line);
    c.line = undefined;
  }

  /** The service day is over: those still down here turn round and go home by the nearest stair. */
  sendHome() {
    for (const c of this.list) if (!c.down && c.goal !== 'street') c.home = 0.2 + this.rnd() * 6;
  }

  /** Off up to the street from wherever they are: back the way they came, or by any way known from their platform. */
  private homeward(c: Commuter): boolean {
    c.wait = undefined;
    const S = this.sp[c.si];
    if (S?.plan !== undefined) {
      let r: Pt[] | null = null;
      if (c.up) {
        let k = 0;
        const d = (q: Pt) => Math.hypot(q.x - c.x, q.z - c.z, ((q.y ?? c.y) - c.y) * 3);
        c.up.forEach((q, i) => d(q) < d(c.up![k]) && (k = i));
        r = c.up.slice(0, k + 1).reverse();
      } else if (c.plat !== undefined) {
        const own = this.byPlat.get(c.plat) ?? [], P = this.sp[c.plat], lx = local(P, c.x, c.z)[0];
        const near = this.slotsOf(c.plat).filter((q) => q.side * lx > 0).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));
        for (const q of near) {
          const v = own.map((e) => this.way(q, e)).filter((v) => v !== null);
          if (v.length && (r = [...this.edgeWay(c.plat, c.x, c.z, q), ...this.walked(this.pick(v)!)])) break;
        }
      }
      if (!r) return false;
      this.leaveLine(c);
      Object.assign(c, { path: r, goal: 'street' });
      return true;
    }
    const best = this.streets.map((st) => ({ st, q: this.streetTop(st) })).sort((a, b) => Math.hypot(a.q[0] - c.x, a.q[1] - c.z) - Math.hypot(b.q[0] - c.x, b.q[1] - c.z))[0];
    const r = best && this.route(c.si, c.x, c.z, best.st, ...best.q);
    if (!r) return false;
    this.leaveLine(c);
    Object.assign(c, { path: r, goal: 'street' });
    return true;
  }

  private make(x: number, z: number, s: number, agent = -2): Commuter | null {
    const age = this.rnd();
    const c: Commuter = {
      x, z, y: floorAt(this.sp[s], x, z), yaw: this.rnd() * 6.28, v: 0, u: this.rnd(), seed: this.rnd(), scale: 0.94 + this.rnd() * 0.12, civ: true,
      path: [], si: s, goal: 'street', pace: age < 0.15 ? 0.95 : 1.15 + this.rnd() * 0.35,
    };
    if (this.crowd) {
      // the same person as one of the street's: borrowed out of sight, or the one who came down
      const i = agent !== -2 ? agent : this.agents < this.maxAgents ? this.crowd.borrow() : -1;
      // (the street has nobody left to lend: someone new, who only ever leaves by train)
      if (i < 0) return this.lent ? c : null;
      const lk = this.crowd.look(i);
      c.agent = i;
      this.agents++;
      c.kind = lk.kind;
      c.scale = lk.scale;
    }
    return c;
  }

  /** Hand a commuter back: up onto the street at their stair top, or off with the train. */
  private finish(c: Commuter, street: boolean) {
    this.leaveLine(c);
    if (c.agent === undefined || !this.crowd) return;
    if (street) this.crowd.emerge(c.agent, c.x, c.z);
    else this.crowd.release(c.agent);
    c.agent = undefined;
    this.agents--;
  }

  /** A street pedestrian (crowd index i) has reached the stair top at (x, z): down they come. */
  enter(i: number, x: number, z: number) {
    let best = -1, bd = 14;
    for (const st of this.streets) {
      const [sx, sz] = this.streetTop(st);
      const d = Math.hypot(sx - x, sz - z);
      if (d < bd) (bd = d), (best = st);
    }
    const plats = best < 0 ? [] : this.active.filter((p) => this.byPlat.get(p)!.includes(best));
    if (best < 0 || !plats.length) {
      // a station nobody is watching: they ride off unseen and turn up again later
      this.crowd?.release(i);
      return;
    }
    const p = plats[Math.floor(this.rnd() * plats.length)];
    if (this.sp[p].plan !== undefined) {
      const c = this.planned(p, best, true, i);
      if (c) this.list.push(c);
      else this.crowd?.release(i);
      return;
    }
    const [sx, sz] = this.streetTop(best);
    const [wx, wz, side] = this.waitSpot(p);
    const c = this.make(sx, sz, best, i);
    const r = c && this.route(best, sx, sz, p, wx, wz);
    if (!c || !r) {
      this.crowd?.release(i);
      return;
    }
    Object.assign(c, { path: r, goal: 'wait', plat: p, side });
    this.list.push(c);
  }

  /** Someone for a planned platform other than p, by a way that is known. */
  private other(p: number, down: boolean): Commuter | null {
    const q = this.pick(this.active.filter((q) => q !== p && this.sp[q].plan !== undefined));
    return q === undefined ? null : this.planned(q, this.pick(this.byPlat.get(q)!)!, down);
  }

  /** People of platform p, the nearest to the player counted a quarter (it is to have four times as many). */
  private count(p: number, near: number) {
    return this.list.reduce((n, c) => n + ((c.plat ?? c.of) === p ? 1 : 0), 0) * (p === near ? 0.25 : 1);
  }

  /** The platform short of people about planned stations. */
  private fewest(px: number, pz: number, most = false) {
    const d = (q: number) => Math.hypot(this.sp[q].cx - px, this.sp[q].cz - pz);
    const near = this.active.reduce((a, b) => (d(b) < d(a) ? b : a));
    return this.active.map((p) => [p, this.count(p, near)]).reduce((a, b) => ((most ? b[1] > a[1] : b[1] < a[1]) ? b : a))[0];
  }

  /** Where one platform has them all, one of its people out of sight makes room for another's. */
  private balance(px: number, py: number, pz: number) {
    const lo = this.fewest(px, pz), hi = this.fewest(px, pz, true);
    if (this.count(hi, -1) < 2 * this.count(lo, -1) + 6) return;
    const i = this.list.findIndex((c) => (c.plat ?? c.of) === hi && !c.down && (Math.hypot(c.x - px, c.z - pz) > 60 || (py < -3 && Math.abs(c.y - py) > 3.5)));
    if (i < 0) return;
    this.finish(this.list[i], false);
    this.list.splice(i, 1);
    this.owed = Math.max(this.owed, 1);
    this.owedT = Math.max(this.owedT, 5);
  }

  /** A new commuter: from a street stair down to a platform, or (start) anywhere along such a route. */
  private spawn(px: number, pz: number, py: number, anywhere: boolean) {
    if (!this.active.length) return;
    const mixed = this.active.some((q) => this.sp[q].plan !== undefined);
    // Mostly the hall the player is nearest to; the others of an interchange keep some life too.
    const d = (q: number) => Math.hypot(this.sp[q].cx - px, this.sp[q].cz - pz);
    const p = mixed ? this.fewest(px, pz) : this.rnd() < 0.6 ? this.active.reduce((a, b) => (d(b) < d(a) ? b : a)) : this.active[Math.floor(this.rnd() * this.active.length)];
    const own = this.byPlat.get(p)!;
    const st = own[Math.floor(this.rnd() * own.length)];
    const [sx, sz] = this.streetTop(st);
    // Never appear in front of the player.
    if (!anywhere && Math.hypot(sx - px, sz - pz) < 25 && py > -7) return;
    const [wx, wz, side] = this.waitSpot(p);
    const P = this.sp[p];
    // People come up from the platforms off the trains (doors()); someone appearing on a platform
    // out of nowhere only where the player cannot see it.
    const platSeen = Math.hypot(P.cx - px, P.cz - pz) < P.hz + 60 && Math.abs(py - P.y0) < 4;
    const down = this.rnd() < 0.55 || (!anywhere && platSeen);
    if (down && !anywhere && Math.hypot(sx - px, sz - pz) < 60 && py > -1.5) return;
    if (P.plan !== undefined) {
      if (anywhere && this.rnd() < 0.6 && this.standIn(p, px, py, pz)) return void this.owed--;
      // (its ways not found yet: someone for another platform meanwhile)
      const c = this.planned(p, st, down) ?? (mixed && anywhere ? this.other(p, down) : null);
      if (!c) return;
      if (anywhere) {
        // (part of the way along, between two of its points; many of those going down already wait)
        const n = down && this.rnd() < 0.45 ? c.path.length : 1 + Math.floor(this.rnd() * (c.path.length - 1));
        const t = n === c.path.length ? 0 : this.rnd(), a = c.path[n - 1], b = c.path[Math.min(n, c.path.length - 1)];
        c.x = a.x + (b.x - a.x) * t;
        c.z = a.z + (b.z - a.z) * t;
        c.y = a.y! + (b.y! - a.y!) * t;
        c.path = c.path.slice(n);
        // (never out of nothing before the player)
        if (this.fresh > 1.5 && Math.hypot(c.x - px, c.z - pz) < 35 && Math.abs(c.y - py) < 3.5) return this.finish(c, false);
        this.owed--;
      }
      this.list.push(c);
      return;
    }
    const c = this.make(sx, sz, st);
    if (!c) return;
    c.of = p;
    if (down) {
      const r = this.route(st, sx, sz, p, wx, wz);
      if (!r) return this.finish(c, false);
      Object.assign(c, { path: r, goal: 'wait', plat: p, side });
    } else {
      // Going up: starts on the platform.
      const [ax, az] = this.randomIn(p, 1.2, 14);
      Object.assign(c, { x: ax, z: az, si: p, y: floorAt(this.sp[p], ax, az) });
      const r = this.route(p, ax, az, st, sx, sz);
      if (!r) return this.finish(c, false);
      c.path = r;
    }
    if (anywhere) {
      // Start part of the way along; of those heading for a train, a good share already wait.
      const k = down && this.rnd() < 0.45 ? c.path.length : Math.floor(this.rnd() * c.path.length);
      const q = c.path[Math.max(0, k - 1)];
      c.path = c.path.slice(k);
      c.x = q.x;
      c.z = q.z;
      c.si = q.s;
      c.y = floorAt(this.sp[c.si], c.x, c.z);
      if (!c.path.length && !down) return this.finish(c, false);
    }
    this.list.push(c);
  }

  /** A train has opened its doors at the platform nearest (x, z) on track `i`. */
  doors(x: number, z: number, i: number) {
    if (!this.plats.length) return;
    const p = this.plats.reduce((a, b) => (Math.hypot(this.sp[b].cx - x, this.sp[b].cz - z) < Math.hypot(this.sp[a].cx - x, this.sp[a].cz - z) ? b : a));
    const side = i === 0 ? 1 : -1;
    // Those waiting on that side board in the next few seconds.
    // (once those getting off are out: the front of each line first)
    for (const c of this.list) if (c.goal === 'wait' && c.plat === p && c.side === side && !c.path.length) c.wait = Math.min(9, 0.5 + this.target * 0.02) + (c.row ?? 0) * 0.75 + this.rnd() * 1.2;
    // People get off and head for the street, more of them the fuller the hour, over the first seconds.
    const n = Math.round((2 + this.rnd() * 6) * Math.max(1, this.target / 80));
    if (n > 7) {
      for (let k = 0; k < n; k += 4) this.later.push({ t: k * 0.35, p, side, n: Math.min(4, n - k) });
      return;
    }
    this.getOff(p, side, n);
  }
  /** People still to step off a train that has its doors open. */
  private later: { t: number; p: number; side: number; n: number }[] = [];

  private getOff(p: number, side: number, n: number) {
    const own = this.byPlat.get(p) ?? [];
    const S = this.sp[p];
    if (S.plan !== undefined) {
      const at = this.slotsOf(p).filter((q) => q.side === side), ot = this.others.get(p) ?? [];
      for (let k = 0; k < n && own.length && this.list.length < this.target * 1.15 + 12; k++) {
        const slot = this.pick(at);
        if (!slot) break;
        // (those leaving leave room for others to come down)
        if (this.list.reduce((n, c) => n + (c.goal === 'street' ? 1 : 0), 0) > this.target * 0.55) break;
        // some change to another line, along the plan's own passages inside the gates
        const to = ot.length && this.rnd() < CHANGE ? this.pick(this.slotsOf(this.pick(ot)!)) : undefined;
        const w = to ? this.way(slot, to) : null;
        let c: Commuter | null = null;
        if (w && to) {
          const path = this.walked(w);
          if ((c = this.make(slot.dx, slot.dz, p))) Object.assign(c, { of: to.p, path: [...path, { x: to.x, z: to.z, y: this.sp[to.p].y0, s: to.p }], goal: 'wait', plat: to.p, side: to.side });
        } else if ((c = this.planned(p, this.pick(own)!, false, -2, slot))) {
          // (out of the door their way starts at)
          const far = (q: Slot) => Math.hypot(q.x - c!.x, q.z - c!.z);
          const door = at.reduce((a, b) => (far(b) < far(a) ? b : a));
          (c.x = door.dx), (c.z = door.dz);
        }
        if (!c) continue;
        c.y = S.y0;
        c.u = this.rnd();
        c.v = 0.6;
        this.list.push(c);
      }
      return;
    }
    for (let k = 0; k < n && own.length && this.list.length < this.target * 1.15 + 12; k++) {
      const [x0, z0] = this.waitSpot(p, side);
      // out of the train through the nearest door, then across the platform
      const lz = local(S, x0, z0)[1];
      const dz = Math.round((lz + S.hz - 2.5) / 5) * 5 - S.hz + 2.5;
      const [dx, dzw] = world(S, side * (edgeOf(S) + inOf(S) * 0.35), dz);
      const st = own[Math.floor(this.rnd() * own.length)];
      const [sx, sz] = this.streetTop(st);
      const c = this.make(dx, dzw, p);
      if (!c) continue;
      // some change to another line, all the way through the passage to wait at its doors
      const ot = this.others.get(p) ?? [];
      const q = ot.length && this.rnd() < CHANGE ? ot[Math.floor(this.rnd() * ot.length)] : -1;
      let r: Pt[] | null = null;
      if (q >= 0) {
        const [wx, wz, ws] = this.waitSpot(q);
        r = this.route(p, x0, z0, q, wx, wz);
        if (r) Object.assign(c, { goal: 'wait', plat: q, side: ws });
      }
      r ??= this.route(p, x0, z0, st, sx, sz);
      if (!r) {
        this.finish(c, false);
        continue;
      }
      c.y = S.y0;
      c.path = [{ x: x0, z: z0, s: p }, ...r];
      c.wait = undefined;
      c.u = this.rnd();
      c.v = 0.6;
      this.list.push(c);
    }
  }

  /**
   * Someone who just got off the train car the player rides or watches (sim/metro.ts), a step out
   * on the platform at (x, y, z): from here they are one of the station's walkers, off up a street
   * stair, in the same body. False when no platform of a watched hall is there (the car keeps them).
   */
  alight(x: number, y: number, z: number, yaw: number, w: Walker) {
    let p = -1;
    for (const q of this.active) if (inside(this.sp[q], x, z, 1.5) && Math.abs(this.sp[q].y0 - y) < 1.6) p = q;
    const own = p < 0 ? [] : (this.byPlat.get(p) ?? []);
    if (!own.length || this.list.length > this.target + 40) return false;
    const st = own[Math.floor(this.rnd() * own.length)];
    const [sx, sz] = this.streetTop(st);
    let r: Pt[] | null = null;
    if (this.sp[p].plan !== undefined) {
      // along the doors to the nearest place a way is known from (none yet: the car keeps them)
      const S = this.sp[p], lx = local(S, x, z)[0];
      const near = this.slotsOf(p).filter((q) => q.side * lx > 0).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      for (const q of near) {
        const v = own.map((e) => this.way(q, e)).filter((v) => v !== null);
        if (v.length && (r = [...this.edgeWay(p, x, z, q), ...this.walked(this.pick(v)!)])) break;
      }
    } else r = this.route(p, x, z, st, sx, sz);
    if (!r) return false;
    const c: Commuter = {
      x, z, y: this.sp[p].y0, yaw, v: w.v, u: w.u, seed: w.seed, scale: w.scale, kind: w.kind, civ: true,
      path: r, si: p, goal: 'street', pace: 1.15 + this.rnd() * 0.35,
    };
    this.list.push(c);
    return true;
  }

  /** Along the doors of planned platform p from (x, z) to its slot q. */
  private edgeWay(p: number, x: number, z: number, q: Slot): Pt[] {
    const S = this.sp[p], ex = q.side * edgeOf(S), a = doorS(S, ex, local(S, x, z)[1]), b = doorS(S, ex, local(S, q.x, q.z)[1]);
    const n = Math.max(1, Math.round(Math.abs(b - a) / 12));
    return Array.from({ length: n + 1 }, (_, i) => {
      const [px, pz] = world(S, ex - q.side * inOf(S) * 1.0, doorLz(S, ex, a + ((b - a) * i) / n));
      return { x: px, z: pz, y: S.y0, s: p };
    });
  }

  private filling = 0;
  /** Street people down here now, and how many the street can spare. */
  private agents = 0;
  maxAgents = Infinity;
  /** People of the station's own may be made when the street has none to lend. */
  private lent = false;
  /** Seconds since the player came to this station (or the clock was set): people may still be put in place in sight. */
  private fresh = 0;

  /** Someone already standing in a line at platform p's doors (no way to them needed). */
  private standIn(p: number, px: number, py: number, pz: number): boolean {
    const slot = this.pick(this.slotsOf(p)), S = this.sp[p];
    if (!slot) return false;
    const q = this.lineUp(p, slot.side, slot.x, slot.z);
    if (!q || (this.fresh > 1.5 && Math.hypot(q.x - px, q.z - pz) < 45 && Math.abs(S.y0 - py) < 3.5) || Math.hypot(q.x - px, q.z - pz) < 1) return false;
    this.lent = true;
    const c = this.make(q.x, q.z, p, -1);
    this.lent = false;
    if (!c) return false;
    this.inLine.set(q.key, (this.inLine.get(q.key) ?? 0) + 1);
    Object.assign(c, { y: S.y0, yaw: Math.atan2(slot.dx - slot.x, slot.dz - slot.z), goal: 'wait', plat: p, of: p, side: slot.side, line: q.key, row: q.row });
    this.list.push(c);
    return true;
  }
  /** Someone has stepped onto the train at a door (sim/metro.ts may show them in the car). */
  onBoard: ((c: Commuter) => void) | null = null;

  /** Everyone let go (the clock was set to another hour). */
  clear() {
    for (const c of this.list) this.finish(c, false);
    this.list.length = 0;
    this.later = [];
    this.inLine.clear();
    this.fresh = 0;
  }

  /** A gunshot or blast down here: everyone runs for the nearest street stair. */
  panic(x: number, z: number, y: number) {
    for (const c of this.list) {
      if (c.down || c.panic || Math.hypot(c.x - x, c.z - z, c.y - y) > 70) continue;
      c.panic = true;
      this.leaveLine(c);
      c.pace = 3.6 + this.rnd() * 1.2;
      if (this.sp[c.si]?.plan !== undefined) {
        // back up the way they came down (whichever way its escalators run), or on up it
        if (c.goal === 'street' || !c.up) continue;
        let k = 0;
        c.up.forEach((q, i) => {
          if (Math.hypot(q.x - c.x, q.z - c.z, (q.y! - c.y) * 3) < Math.hypot(c.up![k].x - c.x, c.up![k].z - c.z, (c.up![k].y! - c.y) * 3)) k = i;
        });
        Object.assign(c, { path: c.up.slice(0, k + 1).reverse(), goal: 'street', wait: undefined });
        continue;
      }
      let best: number | null = null, bd = Infinity;
      for (const st of this.streets) {
        const [sx, sz] = this.streetTop(st);
        const d = Math.hypot(sx - c.x, sz - c.z);
        if (d < bd) (bd = d), (best = st);
      }
      if (best === null) continue;
      const [sx, sz] = this.streetTop(best);
      const r = this.route(c.si, c.x, c.z, best, sx, sz);
      if (r) Object.assign(c, { path: r, goal: 'street', wait: undefined });
    }
  }

  update(dt: number, px: number, py: number, pz: number) {
    if (!this.sp.length) return;
    this.later = this.later.filter((q) => {
      if ((q.t -= dt) > 0) return true;
      this.getOff(q.p, q.side, q.n);
      return false;
    });
    this.focus(px, pz);
    this.fresh += dt;
    this.find();
    // Those left behind in a station the player walked away from are let go.
    for (let i = this.list.length - 1; i >= 0; i--) {
      if (Math.hypot(this.list[i].x - px, this.list[i].z - pz) <= 620) continue;
      this.finish(this.list[i], false);
      this.list.splice(i, 1);
    }
    if (this.active.some((p) => this.sp[p].plan !== undefined)) {
      if (this.list.length === 0 && this.owed <= 0) (this.owed = this.target), (this.owedT = 40);
      if (this.asked.length < 1 || this.owed < this.target) this.owedT -= dt;
      if (this.owedT < 0) this.owed = 0;
      if (this.active.length > 1 && this.list.length >= this.target - 3 && this.rnd() < dt * 3) this.balance(px, py, pz);
      for (let k = 0; k < (this.fresh < 1.5 ? 30 : 4) && this.owed > 0 && this.list.length < this.target; k++) this.spawn(px, pz, py, true);
    } else {
      // (a full station in about a second, not in one frame)
      if (this.list.length === 0 && this.target > 0) this.filling = this.target;
      for (let k = 0; k < 10 && this.filling > 0 && this.list.length < this.target; k++, this.filling--) this.spawn(px, pz, py, true);
    }
    this.lent = py < -3;
    if (this.list.length < this.target && this.rnd() < dt * Math.max(1.5, this.target / 45)) this.spawn(px, pz, py, false);
    this.lent = false;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i];
      if (c.down) {
        c.v = 0;
        c.downT = (c.downT ?? 0) + dt;
        if (c.downT > 40) {
          this.finish(c, false);
          this.list.splice(i, 1);
        }
        continue;
      }
      if (c.home !== undefined && c.goal === 'wait' && (c.home -= dt) < 0) c.home = this.homeward(c) ? undefined : 2 + this.rnd() * 3;
      if (c.wait !== undefined) {
        c.wait -= dt;
        if (c.wait <= 0) {
          // Board: step to the doors and in.
          c.wait = undefined;
          this.leaveLine(c);
          const S = this.sp[c.plat!];
          const [lx, lz] = local(S, c.x, c.z);
          const [x, z] = world(S, Math.sign(lx || 1) * (edgeOf(S) + inOf(S) * 0.3), lz);
          c.path = [{ x, z, s: c.plat!, ...(S.plan === undefined ? {} : { y: S.y0 }) }];
          c.goal = 'board';
        }
      }
      if (c.goal === 'wait' && !c.line && c.path.length < 2) this.joinLine(c);
      const tgt = c.path[0];
      if (!tgt) {
        // Arrived: off up the stair or onto the train, or waiting facing the doors.
        if (c.goal !== 'wait') {
          // up at the street: the same person walks on in the crowd; or onto the train
          if (c.goal === 'board') this.onBoard?.(c);
          this.finish(c, c.goal === 'street');
          this.list.splice(i, 1);
          continue;
        }
        c.v = Math.max(0, c.v - dt * 3);
        const S = this.sp[c.plat!];
        const [ox, oz] = world(S, inOf(S) > 0 ? c.side! * 10 : 0, local(S, c.x, c.z)[1]);
        const want = Math.atan2(ox - c.x, oz - c.z);
        let e = want - c.yaw;
        e = Math.atan2(Math.sin(e), Math.cos(e));
        c.yaw += e * Math.min(1, dt * 3);
        continue;
      }
      const dx = tgt.x - c.x, dz = tgt.z - c.z, d = Math.hypot(dx, dz);
      const S = this.sp[tgt.s];
      const stair = tgt.y === undefined ? S.y0 !== S.y1 : Math.abs(tgt.y - c.y) > 0.12 * d;
      const pace = c.pace * (stair && !c.panic ? 0.75 : 1);
      c.v += Math.max(-4 * dt, Math.min(3 * dt, pace - c.v));
      let e = Math.atan2(dx, dz) - c.yaw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      c.yaw += Math.max(-6 * dt, Math.min(6 * dt, e));
      const step = Math.min(d, c.v * dt);
      c.x += Math.sin(c.yaw) * step;
      c.z += Math.cos(c.yaw) * step;
      // Keep out of the player's way.
      const qx = c.x - px, qz = c.z - pz, qd = Math.hypot(qx, qz);
      if (qd < 0.65 && Math.abs(c.y - py) < 1.5 && qd > 1e-3) {
        c.x = px + (qx / qd) * 0.65;
        c.z = pz + (qz / qd) * 0.65;
      }
      c.si = tgt.s;
      c.y = tgt.y === undefined ? floorAt(S, c.x, c.z) : d > 1e-3 ? c.y + ((tgt.y - c.y) * step) / d : tgt.y;
      if (d < 0.35) c.path.shift();
    }
  }

  /** Back from being hit (see play/victims.ts): on their feet again, running for the street. */
  resume(c: Commuter, x: number, z: number, y: number) {
    c.panic = false;
    c.wait = undefined;
    if (!this.list.includes(c)) this.list.push(c);
    this.panic(x, z, y);
  }

  /** Take someone out of the station's care (they were hit; the game drives them now). */
  release(c: Commuter) {
    const i = this.list.indexOf(c);
    if (i >= 0) this.list.splice(i, 1);
    this.finish(c, false);
  }

  /** Street-stair tops (where the street crowd goes down): x, z. */
  tops(): [number, number][] {
    return this.sp.map((s, i) => (s.kind === EXIT_STAIR && s.open ? this.streetTop(i) : null)).filter((q): q is [number, number] => q !== null);
  }

  /**
   * Walkers to draw: everyone when the player is down here; from the street only those on the
   * open stairs near by.
   */
  walkers(px: number, py: number, pz: number): Walker[] {
    if (py < -0.3 || level.place === 'aloft') return this.list;
    return this.list.filter((c) => c.y > -5 && Math.abs(c.x - px) < 60 && Math.abs(c.z - pz) < 60);
  }
}
