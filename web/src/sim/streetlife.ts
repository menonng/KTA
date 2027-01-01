// What the street crowd does besides walking. The core walks people along the walkways, in pairs
// and threes, stops them at shop windows, at corners, for a smoke in an alley, and sends runners
// out mornings and evenings (crates/kta-core/src/sim.rs, `Crowd::info`); this picks what each one
// does with their hands meanwhile (render/acts.ts), by who they are, where and when:
//
//   walking   a phone read in one hand (the most common), a call, earphones, a takeaway coffee
//             (mornings and office hours), a shopping bag, a backpack (students, near campuses and
//             in their teens and twenties), a parcel (couriers), an umbrella when it rains;
//             walking with others, the talking passes between them
//   standing  at a window: looking in or at the phone; in an alley: smoking; at a corner: the
//             phone or a call; behind the kerb, waiting to cross: many look at the phone, some just
//             look across; in a group: talking; near a landmark: a photo, turned to it
//   gathered  (sim/gather.ts) round a street singer: watching, filming, applause after the song;
//             at a bus stop: the phone, hands in the pockets, a look down the road; before a shop's
//             goods; at a railing over the water: forearms on it;
//             in a queue or waiting for somebody: the phone, a call, a look round
//   at night  near the bar streets, groups in their twenties to fifties walk home swaying
//
// Choices hold for a while (a phone stays out for half a minute or so) and change in time slices
// hashed per person, so nothing flickers and nothing needs per-person state. Children and the
// elderly have their own, quieter mixes. Nobody's choice depends on anything but age, sex, build,
// place, hour and weather.
import { ACT, ACT_NAME } from '../render/acts';
import { paintFor } from '../render/cars';
import type { CarInst } from '../render/traffic';
import { SEATED, SKIPS, type People } from '../render/humans';
import type { Families } from './families';
import { DOOR, RACK, RAIL, STOP } from './companies';
import { LISTEN, QUEUE, type Gather } from './gather';

const STAND_MASK = 7, STAND_WINDOW = 2, STAND_SMOKE = 3, STAND_WAIT = 4, STAND_CHAT = 5, STAND_SIGNAL = 6, STAND_SIT = 7;
const IN_GROUP = 8, JOGGING = 16, GROUP_LEAD = 32, SKIPPING = 128;

export interface LifeDeps {
  people: People;
  /** The core's per-pedestrian activity bytes (re-read every frame: wasm memory can move). */
  info(): Uint8Array;
  /** Hour of the day, and whether it rains here. */
  hour(): number;
  raining(): boolean;
  /**
   * Share 0..1 of the adults out who carry an umbrella open now (by how hard it rains or snows:
   * sim/weatherlife.ts `umbrellaShare`). Without it, most do whenever `raining`.
   */
  umbrella?(): number;
  /** The temperature people feel (°C): hands go into the pockets below 10 or so. */
  feels?(): number;
  /** Near bars and clubs (drunks walk home at night). */
  nightlife(x: number, z: number): boolean;
  /** Near a university or a school (students with backpacks). */
  campus(x: number, z: number): boolean;
  /** Office district (more suits, coffee, calls). */
  offices(x: number, z: number): boolean;
  /** How many of the people here have a suitcase with them, 0..1 (the railway stations; hardly any elsewhere). */
  luggage?(x: number, z: number): number;
  /** Who is out with a child (sim/families.ts). */
  families?: Families;
  /** Seated at a table before a bar or a cafe (sim/seats.ts). */
  atTable?(x: number, z: number): boolean;
  /** Who stands round a singer, in a queue, waiting at an exit (sim/gather.ts). */
  gather?: Gather;
}

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

/** The bicycle's middle from its walker: out to the left, and back (m). */
const BIKE_SIDE = 0.43, BIKE_BACK = -0.04;
/** Adults on their own who walk a bicycle along (an estimate). */
const PUSHING = 0.012;

export class StreetLife {
  private t = 0;
  private slowT = 0;
  /** Per pedestrian, cached place facts (refreshed slowly). */
  private near: Uint8Array;
  private cases: Float32Array;
  constructor(private d: LifeDeps) {
    this.near = new Uint8Array(d.people.count);
    this.cases = new Float32Array(d.people.count);
    // The upper-body clips arrive with the extra clip file (after the crowd's textures).
    void d.people.more();
  }

  private bikes = new Map<number, CarInst>();
  /**
   * The bicycles of those walking one along, as cars for the car layer (after people.update; drawn
   * people only): at the left side, the bars at the hand (tools/asset-pipeline/humans/use.mjs
   * `push`), the wheels turning with the way made.
   */
  pushed(): CarInst[] {
    const out: CarInst[] = [];
    for (const p of this.d.people.pushers) {
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.x + c * BIKE_SIDE + s * BIKE_BACK, z = p.z - s * BIKE_SIDE + c * BIKE_BACK;
      let b = this.bikes.get(p.i);
      if (!b) {
        const h = hash(p.i, 41);
        b = { t: h < 0.35 ? 13 : 12, x, z, yaw: p.yaw, color: paintFor(h < 0.35 ? 'ttareungi' : 'bicycle', h * 13.7), seed: h, roll: 0 };
        this.bikes.set(p.i, b);
      }
      const run = (x - b.x) * s + (z - b.z) * c;
      if (Math.abs(run) < 1) b.roll = ((b.roll ?? 0) + run) % 1000;
      Object.assign(b, { x, z, yaw: p.yaw, y: p.y });
      out.push(b);
    }
    return out;
  }

  /** Per frame, before people.update: acts for everyone out, photo takers turned to the sight. */
  update(dt: number, cv: Float32Array) {
    const P = this.d.people;
    this.t += dt;
    this.slowT -= dt;
    const info = this.d.info();
    const hour = this.d.hour();
    // Who has an umbrella up: a share of the street by the rain's strength, the same people each
    // time (a person-fixed draw, so umbrellas do not flick open and shut as the slots turn).
    const umb = this.d.umbrella ? this.d.umbrella() : this.d.raining() ? 0.85 : 0;
    // Free hands: into the pockets when it is cold.
    const cold = Math.min(1, Math.max(0, (14 - (this.d.feels?.() ?? 15)) / 14));
    const night = hour >= 22 || hour < 3;
    const morning = hour >= 7 && hour < 10;
    const office = hour >= 8 && hour < 19;
    const n = Math.min(P.count, info.length, cv.length / 4, P.active);
    // Place facts are slow to change: a tenth of the crowd per frame.
    const step = Math.max(1, Math.ceil(n / 10));
    const from = Math.floor((this.t * 60) % 10) * step;
    for (let i = from; i < Math.min(n, from + step); i++) {
      const x = cv[i * 4], z = cv[i * 4 + 1];
      if (!(x < 1e5)) continue;
      this.near[i] = (this.d.nightlife(x, z) ? 1 : 0) | (this.d.campus(x, z) ? 2 : 0) | (this.d.offices(x, z) ? 4 : 0);
      this.cases[i] = this.d.luggage?.(x, z) ?? 0;
    }
    for (let i = 0; i < n; i++) {
      const x = cv[i * 4];
      if (!(x < 1e5)) {
        P.actOf[i] = 0;
        P.sway[i] = 0;
        P.poseOf[i] = 0;
        P.sitW[i] = 0;
        continue;
      }
      const inf = info[i];
      const st = inf & STAND_MASK;
      const pr = P.profileOf(i);
      const age = pr.age;
      const kid = pr.style === 'child' || age === 'child';
      const old = pr.style === 'old' || age === '60s' || age === '70up';
      const young = age === '10s' || age === '20s';
      const place = this.near[i];
      // A new choice every 25-60 s per person (staggered).
      const period = 25 + 35 * hash(i, 7);
      const slot = Math.floor((this.t + period * hash(i, 3)) / period);
      /** What hands with nothing in them do while standing: `u` a draw of its own. */
      const idleHands = (u: number) => (old && u < 0.4 ? ACT.behind : u < 0.18 + 0.5 * cold ? ACT.pockets : u < 0.42 + 0.4 * cold ? ACT.fold : ACT.none);
      const r = hash(i, slot), r2 = hash(i + 7919, slot);
      let act: number = ACT.none;
      P.poseOf[i] = st === STAND_SIT ? SEATED : inf & SKIPPING ? SKIPS : 0;
      let sway = 0;
      if (inf & JOGGING) act = r < 0.4 ? ACT.buds : ACT.none;
      else if (this.d.gather?.kindOf[i] && !(umb > 0)) {
        const g = this.d.gather, what = g.kindOf[i], sc = g.scene(i), grouped = inf & IN_GROUP;
        if (what === LISTEN) {
          act = sc === 'clap' ? (hash(i, 23) < 0.8 ? ACT.clap : ACT.none)
            : sc === 'song' ? (!old && r < 0.24 ? ACT.photo : r < 0.32 ? ACT.shopping : r < 0.4 ? ACT.coffee : ACT.none)
            : r < 0.35 ? ACT.text : grouped && r < 0.75 ? ACT.talk : ACT.none;
        } else if (what === QUEUE) act = grouped ? (r < 0.55 ? ACT.talk : r < 0.75 ? ACT.text : ACT.none) : r < 0.5 ? ACT.text : r < 0.6 ? ACT.shopping : ACT.none;
        else if (what === RAIL) act = old && r2 < 0.35 ? ACT.behind : r < 0.72 ? ACT.lean : r < 0.84 && !old ? ACT.photo : idleHands(r2);
        else if (what === RACK) act = r < 0.14 && !old ? ACT.photo : r < 0.3 ? ACT.bag : r < 0.42 ? ACT.shopping : grouped && r < 0.65 ? ACT.talk : idleHands(r2);
        else if (what === DOOR) act = r < 0.45 ? ACT.fold : r < 0.6 ? ACT.behind : r < 0.8 ? ACT.text : idleHands(r2);
        else if (what === STOP) act = grouped && r < 0.35 ? ACT.talk : r < (old ? 0.12 : 0.52) ? ACT.text : r < (old ? 0.2 : 0.6) ? ACT.buds : r < 0.66 ? ACT.packs : idleHands(r2);
        else act = grouped && r < 0.4 ? ACT.talk : r < 0.58 ? ACT.text : r < 0.7 ? ACT.call : r < 0.76 ? ACT.coffee : ACT.none;
      } else if (!(umb > 0) && !kid && !(inf & IN_GROUP) && st !== STAND_SIT && st !== STAND_SMOKE && hash(i, 977) < PUSHING) act = ACT.push;
      else if (!(umb > 0) && !kid && st !== STAND_SIT && st !== STAND_SMOKE && hash(i, 1013) < this.cases[i]) act = ACT.roll;
      else if (umb > 0 && !kid && hash(i, 991) < umb) act = st === STAND_SMOKE ? ACT.smoke : ACT.umbrella;
      else if (st) {
        // Standing.
        if (st === STAND_SMOKE) act = kid || old || pr.style === 'young' && age === '10s' ? ACT.text : ACT.smoke;
        else if (st === STAND_CHAT) act = r < 0.55 ? ACT.talk : r < 0.75 ? ACT.text : ACT.none;
        else if (st === STAND_WINDOW) act = r < 0.3 ? ACT.text : ACT.none;
        // Waiting to cross: the phone comes out, companions talk, the rest look across (the old
        // and children mostly do).
        else if (st === STAND_SIGNAL) act = kid ? ACT.none : inf & IN_GROUP ? (r < 0.5 ? ACT.talk : r < 0.7 ? ACT.text : ACT.none) : r < (old ? 0.12 : 0.5) ? ACT.text : r < (old ? 0.16 : 0.62) ? ACT.call : ACT.none;
        // At a table: mostly talk, a drink, a glance at the phone.
        else if (st === STAND_SIT && !kid && this.d.atTable?.(cv[i * 4], cv[i * 4 + 1])) act = r < 0.55 ? ACT.talk : r < 0.7 ? ACT.coffee : r < 0.8 ? ACT.text : ACT.none;
        // On a bench: the phone, a talk, a call, or just sitting.
        else if (st === STAND_SIT) act = kid ? ACT.none : inf & IN_GROUP ? (r < 0.6 ? ACT.talk : r < 0.75 ? ACT.text : ACT.none) : r < (old ? 0.1 : 0.55) ? ACT.text : r < (old ? 0.15 : 0.65) ? ACT.call : ACT.none;
        else if (st === STAND_WAIT) act = r < 0.5 ? ACT.text : r < 0.65 ? ACT.call : ACT.none;
        else {
          const sight = this.sightNear(cv[i * 4], cv[i * 4 + 1]);
          if (sight && r < 0.45 && !old) {
            act = ACT.photo;
            // Turned to it (display only: the core does not read the heading back).
            cv[i * 4 + 2] = Math.atan2(sight.x - cv[i * 4], sight.z - cv[i * 4 + 1]);
          } else act = r < 0.55 ? ACT.text : r < 0.72 ? ACT.call : ACT.none;
        }
      } else if (this.d.families && this.d.families.childOf[i] >= 0 && inf & IN_GROUP) {
        // Out with a child: talking to them, eyes on the way, seldom on the phone.
        act = r < 0.35 ? ACT.talk : r < 0.45 ? ACT.shopping : r < 0.52 ? ACT.bag : ACT.none;
      } else if (kid) {
        act = inf & SKIPPING ? ACT.none : r < 0.35 ? ACT.packs : ACT.none;
      } else if (old) {
        act = r < 0.08 ? ACT.text1 : r < 0.12 ? ACT.call : r < 0.24 ? ACT.shopping : ACT.none;
      } else {
        // Walking adults.
        const grouped = (inf & IN_GROUP) !== 0;
        const lead = (inf & GROUP_LEAD) !== 0;
        const campus = (place & 2) !== 0, offices = (place & 4) !== 0, bars = (place & 1) !== 0;
        // In company the talk goes back and forth; the others listen (or glance at a phone).
        if (grouped && r < (lead ? 0.45 : 0.35) && hash(i >> 1, slot) < 0.7) act = ACT.talk;
        else {
          let c = r;
          const pick = (p: number) => (c -= p) < 0;
          if (young && (campus || age === '10s') && pick(0.35)) act = ACT.packs;
          else if (pick(grouped ? 0.14 : 0.28)) act = ACT.text1;
          else if (pick(offices && office ? 0.09 : 0.05)) act = ACT.call;
          else if (pick(grouped ? 0.06 : 0.14)) act = ACT.buds;
          else if (pick(morning ? 0.16 : office ? (offices ? 0.12 : 0.07) : 0.02)) act = ACT.coffee;
          else if (pick(hour >= 11 && hour < 21 ? 0.07 : 0.01)) act = ACT.shopping;
          else if (pick(pr.sex === 'm' && office && !young ? 0.03 : 0.004)) act = ACT.box;
          else if (pick(young ? 0.04 : 0.02)) act = ACT.bag;
          // Late at night near the bar streets, groups walk home a little the worse for wear.
          if (night && bars && grouped && !old) {
            sway = 0.035 + 0.05 * hash(i, 11);
            if (act !== ACT.talk && r2 < 0.5) act = ACT.talk;
          }
        }
      }
      if (act === ACT.none && !kid && st && st !== STAND_SIT) act = idleHands(hash(i + 131, slot));
      else if (act === ACT.none && !st && !kid && !(inf & JOGGING) && hash(i + 131, slot) < 0.55 * cold + (old ? 0.05 : 0)) act = old && r2 < 0.3 ? ACT.behind : ACT.pockets;
      P.actOf[i] = act;
      P.sway[i] = sway;
    }
  }

  info() {
    return this.d.info();
  }

  private sightNear(x: number, z: number) {
    for (const s of this.d.people.interests) {
      if (!s.up) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < 70 && d > 12) return s;
    }
    return null;
  }

  /** Debug tally of the `n` pedestrians nearest (px, pz): what they are doing. */
  tally(cv: Float32Array, px: number, pz: number, n = 100) {
    const P = this.d.people;
    const info = this.d.info();
    const idx: { i: number; d: number }[] = [];
    for (let i = 0; i < Math.min(P.count, P.active, cv.length / 4); i++) {
      if (!(cv[i * 4] < 1e5)) continue;
      idx.push({ i, d: Math.hypot(cv[i * 4] - px, cv[i * 4 + 1] - pz) });
    }
    idx.sort((a, b) => a.d - b.d);
    const acts: Record<string, number> = {};
    const states: Record<string, number> = {};
    const ages: Record<string, number> = {};
    const STATES = ['walking', 'standing', 'window', 'smoking', 'corner', 'chatting', 'at a crossing', 'on a bench'];
    const rows: [number, string, string, string][] = [];
    for (const { i } of idx.slice(0, n)) {
      const a = ACT_NAME[P.actOf[i]] ?? '?';
      acts[a] = (acts[a] ?? 0) + 1;
      const inf = info[i];
      const s = (inf & JOGGING ? 'jogging' : inf & SKIPPING ? 'skipping' : STATES[inf & STAND_MASK] ?? '?') + (inf & IN_GROUP ? ' (group)' : '');
      states[s] = (states[s] ?? 0) + 1;
      if (P.sway[i]) states['drunk sway'] = (states['drunk sway'] ?? 0) + 1;
      const age = P.profileOf(i).age;
      ages[age] = (ages[age] ?? 0) + 1;
      rows.push([i, a, s + (P.sway[i] ? ' (sway)' : ''), age]);
    }
    return { n: Math.min(n, idx.length), hour: this.d.hour(), acts, states, ages, rows };
  }
}
