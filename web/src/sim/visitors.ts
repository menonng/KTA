// People in wide places the walkways do not cross (palace courts, a plaza's open paving): the
// core's pedestrians keep to pavements, so these are walkers of the game's own. They come in
// parties of one to three, stroll from sight to sight, stop to photograph it, talk or look on with
// their hands in their pockets, and step round one another and the player.
//
// How many comes from the place's own table (persons per 100 m2 by the hour, from the count of
// photographs in the density tables); they are cast where the player cannot see them appear.
import type { Game } from '../wasm/kta_wasm';
import type { People, Walker } from '../render/humans';
import { ACT_CLIP, ACT_PROP, ACT } from '../render/acts';
import { freeAt, hash, share } from './companies';

type Pt = readonly [number, number];
export interface WidePlace {
  id: string;
  ring: Pt[];
  /** Persons per 100 m2 by the hour (points between are joined). */
  hours: [number, number][];
  /** What they look at and photograph. */
  sights: Pt[];
  /** Share of the parties in hanbok. */
  hanbok?: number;
}

interface One {
  w: Walker;
  /** Beside the party's leader (m to the right and back). */
  side: number;
  back: number;
}
interface Party {
  place: WidePlace;
  x: number;
  z: number;
  yaw: number;
  tx: number;
  tz: number;
  /** Seconds left standing here; the pace; stuck for (s). */
  rest: number;
  v: number;
  stuck: number;
  act: number;
  seed: number;
  all: One[];
}

/** Nobody is cast nearer than NEAR in sight, nor kept beyond FAR; MOST in all. */
const NEAR = 45, FAR = 135, MOST = 72;

const within = (x: number, z: number, r: readonly Pt[]) => {
  let on = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on;
  return on;
};

export interface VisitorDeps {
  game: Game;
  people: People;
  hour(): number;
  /** Rain (mm/h) thins them out, hard frost too. */
  rate(): number;
  feels(): number;
  /** Something to stand on above the ground there (a terrace, a stair): they keep to the courts. */
  raised(x: number, z: number): boolean;
}

export class Visitors {
  readonly places: WidePlace[] = [];
  private parties: Party[] = [];
  private n = 0;
  private wait = 0;
  private list: Walker[] = [];

  constructor(private d: VisitorDeps) {}

  private free(p: WidePlace, x: number, z: number, r = 0.45) {
    return within(x, z, p.ring) && !this.d.raised(x, z) && freeAt(this.d.game, x, z, r);
  }

  /** A straight walk between two points with nothing in the way. */
  private clear(p: WidePlace, ax: number, az: number, bx: number, bz: number) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.8);
    for (let i = 1; i <= n; i++) if (!this.free(p, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.7)) return false;
    return true;
  }

  private aim(q: Party) {
    for (let k = 0; k < 6; k++) {
      // (towards a sight as often as not)
      const s = q.place.sights, to = s.length && Math.random() < 0.5 ? s[Math.floor(Math.random() * s.length)] : null;
      const a = to ? Math.atan2(to[0] - q.x, to[1] - q.z) + (Math.random() - 0.5) * 1.2 : Math.random() * Math.PI * 2, l = 7 + Math.random() * 18;
      const x = q.x + Math.sin(a) * l, z = q.z + Math.cos(a) * l;
      if (!this.clear(q.place, q.x, q.z, x, z)) continue;
      [q.tx, q.tz] = [x, z];
      return;
    }
    q.rest = 6;
  }

  private body(p: WidePlace, seed: number, han: boolean) {
    const L = this.d.people.crowdLayers, dressed = this.d.people.dressed;
    const fit = L.map((l, i) => i).filter((i) => L[i].kind.ready && L[i].kind.style !== 'child' && !!L[i].costume === han && (!han || dressed?.has(i)));
    return fit.length ? fit[Math.floor(seed * 9973) % fit.length] : -1;
  }

  private cast(p: WidePlace, x: number, z: number) {
    const seed = hash(this.n++, 77), h = (k: number) => hash(Math.floor(seed * 1e6), k);
    const n = h(1) < 0.3 ? 1 : h(1) < 0.8 ? 2 : 3, han = h(2) < (p.hanbok ?? 0) && [...(this.d.people.dressed ?? [])].some((i) => this.d.people.crowdLayers[i]?.costume);
    const q: Party = { place: p, x, z, yaw: h(3) * Math.PI * 2, tx: x, tz: z, rest: h(4) < 0.55 ? 2 + h(5) * 20 : 0, v: 0.75 + 0.4 * h(6), stuck: 0, act: 0, seed, all: [] };
    for (let i = 0; i < n; i++) {
      const kind = this.body(p, h(10 + i), han);
      if (kind < 0) return;
      const w: Walker = { x, y: 0, z, yaw: q.yaw, v: 0, u: h(20 + i), seed: h(30 + i), scale: 0.95 + 0.08 * h(40 + i), civ: true, kind, role: 'passenger' };
      q.all.push({ w, side: i === 0 ? 0 : i === 1 ? 0.72 : -0.72, back: i === 0 ? 0 : 0.12 + 0.2 * h(50 + i) });
      this.seat(q, q.all[i]);
      if (!this.free(p, w.x, w.z, 0.3)) return;
    }
    if (q.rest <= 0) this.aim(q);
    else this.settle(q);
    this.parties.push(q);
  }

  private seat(q: Party, o: One) {
    const s = Math.sin(q.yaw), c = Math.cos(q.yaw);
    return Object.assign(o.w, { x: q.x - c * o.side - s * o.back, z: q.z + s * o.side - c * o.back });
  }

  /** Stop: before a sight in view to photograph it, else to talk or stand about. */
  private settle(q: Party) {
    const near = q.place.sights.filter(([x, z]) => Math.hypot(x - q.x, z - q.z) < 110);
    q.act = near.length && Math.random() < 0.5 ? 1 : q.all.length > 1 && Math.random() < 0.7 ? 2 : 3;
    if (near.length && q.act !== 2) {
      const [x, z] = near[Math.floor(Math.random() * near.length)];
      q.yaw = Math.atan2(x - q.x, z - q.z);
    }
  }

  update(dt: number, px: number, py: number, pz: number, look: Pt) {
    const { d } = this;
    this.parties = this.parties.filter((q) => Math.hypot(q.x - px, q.z - pz) < FAR);
    if (py < -2.5) this.parties.length = 0;
    this.wait -= dt;
    if (this.wait <= 0 && py > -2.5) {
      this.wait = 0.25;
      const wx = (d.rate() > 0.1 ? 0.25 : 1) * (d.feels() < -8 ? 0.45 : 1);
      for (const p of this.places) {
        // How much of the place lies round the player, and how many it holds.
        let on = 0;
        for (let k = 0; k < 64; k++) {
          const a = k * 2.39996, r = Math.sqrt((k + 0.5) / 64) * 110;
          if (within(px + Math.sin(a) * r, pz + Math.cos(a) * r, p.ring)) on++;
        }
        if (!on) continue;
        const area = (on / 64) * Math.PI * 110 * 110, want = Math.min(MOST, (area / 100) * share(p.hours, d.hour()) * wx);
        let have = this.parties.reduce((a, q) => a + (q.place === p ? q.all.length : 0), 0);
        const first = have === 0;
        for (let t = 0; t < (first ? 160 : 6) && have < want; t++) {
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 110, x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
          // (on arriving they are simply there; later they come in from out of sight)
          const seen = Math.sin(a) * look[0] + Math.cos(a) * look[1] > 0.4;
          if (r < 4 || (!first && (r < NEAR || (seen && r < 95))) || !this.free(p, x, z, 1.1)) continue;
          if (this.parties.some((q) => Math.hypot(q.x - x, q.z - z) < 2.6)) continue;
          const m = this.parties.length;
          this.cast(p, x, z);
          if (this.parties.length > m) have += this.parties[m].all.length;
        }
      }
    }
    this.list.length = 0;
    for (const q of this.parties) {
      let v = 0;
      const dx = q.tx - q.x, dz = q.tz - q.z, l = Math.hypot(dx, dz);
      if (q.rest > 0) {
        q.rest -= dt;
        if (q.rest <= 0) this.aim(q);
      } else if (l < 0.4) {
        q.rest = Math.random() < 0.3 ? 0.3 : 5 + Math.random() * 25;
        this.settle(q);
      } else {
        const y = Math.atan2(dx, dz);
        q.yaw += Math.atan2(Math.sin(y - q.yaw), Math.cos(y - q.yaw)) * Math.min(1, dt * 3);
        // Another party or the player ahead: hold, and after a moment go somewhere else.
        const sx = Math.sin(q.yaw), sz = Math.cos(q.yaw), room = 1 + q.all.length * 0.35;
        const ahead = (x: number, z: number) => {
          const f = (x - q.x) * sx + (z - q.z) * sz;
          return f > 0 && f < room + 0.7 && Math.abs((x - q.x) * sz - (z - q.z) * sx) < room;
        };
        if (ahead(px, pz) || this.parties.some((o) => o !== q && ahead(o.x, o.z))) {
          q.stuck += dt;
          if (q.stuck > 0.8) (q.stuck = 0), this.aim(q);
        } else {
          q.stuck = 0;
          v = q.v;
          const nx = q.x + sx * v * dt, nz = q.z + sz * v * dt;
          if (this.free(q.place, nx, nz, 0.4)) [q.x, q.z] = [nx, nz];
          else (v = 0), this.aim(q);
        }
      }
      for (const [i, o] of q.all.entries()) {
        const w = o.w, ox = w.x, oz = w.z;
        this.seat(q, o);
        // (nobody is walked through: they give way to the player)
        const rx = w.x - px, rz = w.z - pz, r = Math.hypot(rx, rz);
        if (r < 0.62 && r > 1e-3) (w.x = px + (rx / r) * 0.62), (w.z = pz + (rz / r) * 0.62);
        // (a companion comes round to their place rather than jumping there)
        const mx = w.x - ox, mz = w.z - oz, m = Math.hypot(mx, mz), most = (v + 0.6) * dt;
        if (m > most && m < 4) (w.x = ox + (mx / m) * most), (w.z = oz + (mz / m) * most);
        w.v = Math.min(1.6, Math.min(m, most) / Math.max(dt, 1e-3));
        const still = q.rest > 0 && w.v < 0.15;
        const talk = still && q.act === 2 && q.all.length > 1;
        const mate = q.all[i ? 0 : 1]?.w;
        const face = talk ? Math.atan2(mate.x - w.x, mate.z - w.z) * 1 : q.yaw;
        w.yaw += Math.atan2(Math.sin(face - w.yaw), Math.cos(face - w.yaw)) * Math.min(1, dt * 4);
        w.y = d.game.ground_y(w.x, w.z);
        const code = !still ? (w.seed < 0.12 ? ACT.text1 : w.seed < 0.3 && d.feels() < 6 ? ACT.pockets : 0) : talk ? (Math.floor(this.n + q.rest / 5) % q.all.length === i ? ACT.talk : w.seed < 0.4 ? ACT.pockets : w.seed < 0.6 ? ACT.fold : 0) : q.act === 1 && i === 0 ? ACT.photo : w.seed < 0.35 ? ACT.pockets : w.seed < 0.5 ? ACT.behind : w.seed < 0.65 ? ACT.text : 0;
        const clip = ACT_CLIP[code];
        w.upper = clip ? { clip, u: ((performance.now() / 4000) * (code === ACT.talk ? 1 : 0.4) + w.seed) % 1, w: 1 } : undefined;
        w.prop = ACT_PROP[code];
        this.list.push(w);
      }
    }
  }

  walkers(): Walker[] {
    return this.list;
  }

  state() {
    return { places: this.places.map((p) => p.id), parties: this.parties.length, people: this.list.length, hanbok: this.list.filter((w) => this.d.people.crowdLayers[w.kind!]?.costume).length };
  }
}

/** Counted in photographs by day (density tables: 45 on and before 근정전's steps, 80 before 흥례문, 60 at the plaza's south end). */
export const PALACE_HOURS: [number, number][] = [[9, 0], [10, 0.5], [13, 0.85], [16, 0.8], [17.5, 0.15], [18, 0]];
export const PLAZA_HOURS: [number, number][] = [[0, 0.05], [6, 0.03], [9, 0.2], [12, 0.45], [15, 0.4], [18.5, 0.5], [21, 0.35], [24, 0.05]];
