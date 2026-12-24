// Commuters in the subway station: people coming down the street stairs, crossing the concourse,
// going down to the platform to wait at the screen doors, boarding when a train opens its doors,
// and others getting off and heading up to the street. Driven here (not in the core's crowd,
// which lives on the street grid) and drawn as walkers by People.
//
// The station's spaces (oriented rectangles from kta_core::subway: concourse halls, corridors,
// street stairs, platform stairs, platforms) are joined into a graph wherever the middle of one
// space's edge lies inside another space at the same floor height; a route is the chain of those
// joints, walked in straight lines. Inside a concourse the platform-stair wells are walked round.
import type { Walker } from '../render/humans';
import { edgeOf, inOf, sidePlat } from './platform';
import { level } from '../play/level';

const CONCOURSE = 0, CORRIDOR = 1, EXIT_STAIR = 2, PLATFORM = 3, PLAT_STAIR = 4;

/** How far beside a platform stair people go round it (its escalators stand there). */
const WELL_WAY = 2.4;

/** Share of those getting off at an interchange who change to another of its lines. */
const CHANGE = 0.4;

interface Space { kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number; y0: number; y1: number; open: boolean }
interface Pt { x: number; z: number; s: number }

const local = (s: Space, x: number, z: number): [number, number] => {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.cx, dz = z - s.cz;
  return [dx * c - dz * n, dx * n + dz * c];
};
const world = (s: Space, lx: number, lz: number): [number, number] => {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  return [s.cx + lx * c + lz * n, s.cz - lx * n + lz * c];
};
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
  /** Waiting: platform index and side (+1 / -1 across the platform). */
  plat?: number;
  side?: number;
  pace: number;
  wait?: number;
  downT?: number;
  panic?: boolean;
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
    for (let i = 0; i < spaces.length; i += 11) {
      this.sp.push({ kind: spaces[i], cx: spaces[i + 1], cz: spaces[i + 2], yaw: spaces[i + 3], hx: spaces[i + 4], hz: spaces[i + 5], y0: spaces[i + 6], y1: spaces[i + 7], open: spaces[i + 10] > 0.5 });
    }
    const n = this.sp.length;
    this.links = Array.from({ length: n }, () => []);
    // (spaces by 32 m cell, each in every cell its bounds reach with 1 m to spare, in order: the
    // spaces that may hold a point are the ones in its cell, in the order the whole list had)
    const C = 32;
    const cellKey = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
    const cells = new Map<number, number[]>();
    this.sp.forEach((s, b) => {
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
      if (s.kind === PLAT_STAIR) this.wells.push({ ...s, hx: s.hx + WELL_WAY, hz: s.hz + 0.3 });
    });
    // Street stairs by the platform they lead to (some end at another station's shutter): the
    // flight that opens onto the pavement (a deep exit's further flights are underground).
    for (const p of this.plats) {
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

  /** Halls the commuters use: the platforms near (x, z) and the street stairs that reach them. */
  private focus(x: number, z: number) {
    if (Math.hypot(x - this.fx, z - this.fz) < 40) return;
    this.fx = x;
    this.fz = z;
    const d = (p: number) => Math.hypot(this.sp[p].cx - x, this.sp[p].cz - z);
    const near = this.plats.filter((p) => d(p) < 420 && this.byPlat.get(p)!.length);
    // Nobody is kept walking in a station too far away to be seen or reached soon.
    this.active = near.length ? near : this.plats.filter((p) => this.byPlat.get(p)!.length && d(p) < 560).sort((a, b) => d(a) - d(b)).slice(0, 1);
    this.streets = [...new Set(this.active.flatMap((p) => this.byPlat.get(p)!))];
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
      const way = round(near);
      return clear(way) ? way : round(-near);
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

  private make(x: number, z: number, s: number, agent = -2): Commuter | null {
    const age = this.rnd();
    const c: Commuter = {
      x, z, y: floorAt(this.sp[s], x, z), yaw: this.rnd() * 6.28, v: 0, u: this.rnd(), seed: this.rnd(), scale: 0.94 + this.rnd() * 0.12, civ: true,
      path: [], si: s, goal: 'street', pace: age < 0.15 ? 0.95 : 1.15 + this.rnd() * 0.35,
    };
    if (this.crowd) {
      // the same person as one of the street's: borrowed out of sight, or the one who came down
      const i = agent === -2 ? this.crowd.borrow() : agent;
      if (i < 0) return null;
      const lk = this.crowd.look(i);
      c.agent = i;
      c.kind = lk.kind;
      c.scale = lk.scale;
    }
    return c;
  }

  /** Hand a commuter back: up onto the street at their stair top, or off with the train. */
  private finish(c: Commuter, street: boolean) {
    if (c.agent === undefined || !this.crowd) return;
    if (street) this.crowd.emerge(c.agent, c.x, c.z);
    else this.crowd.release(c.agent);
    c.agent = undefined;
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

  /** A new commuter: from a street stair down to a platform, or (start) anywhere along such a route. */
  private spawn(px: number, pz: number, py: number, anywhere: boolean) {
    if (!this.active.length) return;
    // Mostly the hall the player is nearest to; the others of an interchange keep some life too.
    const d = (q: number) => Math.hypot(this.sp[q].cx - px, this.sp[q].cz - pz);
    const p = this.rnd() < 0.6 ? this.active.reduce((a, b) => (d(b) < d(a) ? b : a)) : this.active[Math.floor(this.rnd() * this.active.length)];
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
    const c = this.make(sx, sz, st);
    if (!c) return;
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
    for (const c of this.list) if (c.goal === 'wait' && c.plat === p && c.side === side && !c.path.length) c.wait = 0.5 + this.rnd() * 3;
    // People get off and head for the street.
    const n = 2 + Math.floor(this.rnd() * 6);
    const own = this.byPlat.get(p) ?? [];
    const S = this.sp[p];
    for (let k = 0; k < n && own.length && this.list.length < this.target + 12; k++) {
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
    const r = this.route(p, x, z, st, sx, sz);
    if (!r) return false;
    const c: Commuter = {
      x, z, y: this.sp[p].y0, yaw, v: w.v, u: w.u, seed: w.seed, scale: w.scale, kind: w.kind, civ: true,
      path: r, si: p, goal: 'street', pace: 1.15 + this.rnd() * 0.35,
    };
    this.list.push(c);
    return true;
  }

  /** A gunshot or blast down here: everyone runs for the nearest street stair. */
  panic(x: number, z: number, y: number) {
    for (const c of this.list) {
      if (c.down || c.panic || Math.hypot(c.x - x, c.z - z, c.y - y) > 70) continue;
      c.panic = true;
      c.pace = 3.6 + this.rnd() * 1.2;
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
    this.focus(px, pz);
    // Those left behind in a station the player walked away from are let go.
    for (let i = this.list.length - 1; i >= 0; i--) {
      if (Math.hypot(this.list[i].x - px, this.list[i].z - pz) <= 620) continue;
      this.finish(this.list[i], false);
      this.list.splice(i, 1);
    }
    if (this.list.length === 0 && this.target > 0) for (let k = 0; k < this.target; k++) this.spawn(px, pz, py, true);
    if (this.list.length < this.target && this.rnd() < dt * 1.5) this.spawn(px, pz, py, false);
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
      if (c.wait !== undefined) {
        c.wait -= dt;
        if (c.wait <= 0) {
          // Board: step to the doors and in.
          c.wait = undefined;
          const S = this.sp[c.plat!];
          const [lx, lz] = local(S, c.x, c.z);
          const [x, z] = world(S, Math.sign(lx || 1) * (edgeOf(S) + inOf(S) * 0.3), lz);
          c.path = [{ x, z, s: c.plat! }];
          c.goal = 'board';
        }
      }
      const tgt = c.path[0];
      if (!tgt) {
        // Arrived: off up the stair or onto the train, or waiting facing the doors.
        if (c.goal !== 'wait') {
          // up at the street: the same person walks on in the crowd; or onto the train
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
      const stair = S.y0 !== S.y1;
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
      c.y = floorAt(S, c.x, c.z);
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
