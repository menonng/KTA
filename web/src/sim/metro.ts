// Riding the subway. A player at an open screen door on a platform presses E and steps into the
// car in front of them; the train then keeps the timetable of the box it stands in (doors open,
// the closing chime, pulling out), runs through the tunnel to the next station of its line that
// is built on the map (in the direction it is really heading there), brakes in alongside that
// box's platform, and opens on the side that platform lies. Walking out of an open door (or E at
// one) puts the player on that platform; staying on rides on to the next station, and back from
// the end of the line.
//
// The car itself stands in a room off the map (render/traininterior.ts); the stations' own trains
// are moved to match, so the train the player steps off is the one the people on the platform see
// arrive. Fellow passengers sit and stand in the car, get off at stops, and the people waiting on
// the platform outside get on.
import type * as THREE from 'three';
import type { Station, StopBox } from '../render/station';
import type { Walker } from '../render/humans';
import { ARRIVE, CLOSE0, LEAVE0, LEAVE1, OPEN1 } from '../render/subwaytrain';
import { CAR_H, CAR_HL, CAR_HW, DOOR_HW, DOOR_Z, PSD_X, SEATS, TrainCar } from '../render/traininterior';
import { LINE_SEQ, LINES, stationDef } from './stations';
import { SIDE_EDGE } from './platform';

/** Where the car stands, off the map (the black market's room is at 9000, 9000). */
export const RIDE_X = 9060, RIDE_Z = 9000;
/** Cruising speed between stations (m/s), and the share of the real running time kept. */
const V = 16.7, RUN_K = 0.5;
const STOP_DOORS = [-7.5, -2.5, 2.5, 7.5];

const edgeOfBox = (b: StopBox) => (b.side ? SIDE_EDGE : b.hx);
const inOfBox = (b: StopBox) => (b.side ? -1 : 1);
const toLocal = (b: StopBox, x: number, z: number): [number, number] => {
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw), dx = x - b.cx, dz = z - b.cz;
  return [dx * c - dz * n, dx * n + dz * c];
};
const toWorld = (b: StopBox, lx: number, lz: number): [number, number] => {
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw);
  return [b.cx + lx * c + lz * n, b.cz - lx * n + lz * c];
};
/** Local z of car `c`'s middle (counted from the box's -z end) when the train's middle is at zMid. */
const carZ = (b: StopBox, zMid: number, c: number) => zMid - b.ncar * 10 + (c + 0.5) * 20;

type Look = (seed: number) => { kind: number; scale: number; shade: number } | null;

interface Mover {
  /** Position in its frame, and the walker drawn (world position, its own gait clock). */
  w: Walker;
  view: Walker;
  /** Off the train and walking away along the platform. */
  leaving?: boolean;
  /** Waypoints, in the car's frame or (plat) the platform's. */
  path: [number, number][];
  plat: boolean;
  then: 'sit' | 'stand' | 'gone';
  seat: number;
  delay: number;
  /** Boarding: the car-frame point inside the door, walked to after the platform part. */
  inside?: [number, number][];
}

interface Hop { nb: number; ni: number; seqDir: number; terminal: boolean }

export interface BoardHint { b: number; i: number; c: number; d: number; label: string }

/** Moments of a ride for the announcements (audio/announce.ts). side: +1 the doors open on the left. */
export type RideCue =
  | { k: 'board' | 'alight' }
  | { k: 'approach'; name: string; line: number; side: number; back: boolean }
  | { k: 'close'; line: number }
  | { k: 'depart'; line: number; dir: number; next: string };

export class Ride {
  readonly car = new TrainCar();
  inside = false;
  /** Box the train is at (or left last), its track, the player's car counted from the front. */
  box = -1;
  track = 0;
  private pf = 0;
  /** The line the train runs on, and which way along LINE_SEQ. */
  line = 2;
  private seqDir = 1;
  private hop: Hop | null = null;
  phase: 'station' | 'run' = 'station';
  private runT = 0;
  private runLen = 0;
  private prevT = 0;
  private prevOff: number | null = null;
  private fy = 0;
  private boardedAt = -1;
  /** Speed outside the windows (m/s), for the tunnel walls and the rumble. */
  speed = 0;
  /** Small roll of the camera as the car sways (rad). */
  sway = 0;
  private swayT = 0;
  /** Street activity 0..1 (how full the trains are), set by main. */
  activity = 0.5;
  /** Messages for the HUD and sounds for the mixer since the last frame (drained by main). */
  readonly toasts: string[] = [];
  readonly sounds: string[] = [];
  readonly cues: RideCue[] = [];
  /** An open door the player stands at (E boards). */
  hint: BoardHint | null = null;
  private fadeEl: HTMLDivElement;
  private trans: { t: number; done: boolean; act: () => void } | null = null;
  /** Fellow passengers: seats (seed, 0 = empty), standing, walking, waiting outside. */
  private seats = new Float64Array(SEATS.length);
  private stands: { x: number; z: number; yaw: number; seed: number }[] = [];
  private movers: Mover[] = [];
  private waits: { x: number; z: number; yaw: number; seed: number }[] = [];
  private rnd = ((s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296))(0x5eed1);
  private openedAt = -1;
  /** The seat the player sits in (-1: standing). */
  heroSeat = -1;
  private closedAt = -1;
  private toldNext = false;

  constructor(
    scene: THREE.Scene,
    private readonly station: Station,
    groundY: number,
    private readonly look: Look,
  ) {
    this.fy = groundY;
    this.car.group.position.set(RIDE_X, this.fy, RIDE_Z);
    this.car.group.visible = false;
    scene.add(this.car.group);
    this.fadeEl = document.createElement('div');
    this.fadeEl.className = 'bm-fade';
    document.body.appendChild(this.fadeEl);
  }

  get busy() {
    return this.trans !== null;
  }

  /** Floor height of the car (world). */
  get floor() {
    return this.fy;
  }

  private boxes() {
    return this.station.boxes;
  }

  /** Which way box b's platform lies from track i, in the car's frame (+1: x > 0, the left side). */
  private platSide(b: StopBox, i: number) {
    return -(i === 0 ? 1 : -1) * inOfBox(b) * b.run[i];
  }

  /** The player's car (index from the box's -z end) at box b on track i. */
  private carIndex(b: StopBox, i: number) {
    const pf = Math.min(this.pf, b.ncar - 1);
    return b.run[i] > 0 ? b.ncar - 1 - pf : pf;
  }

  // ------------------------------------------------------------------ the line

  /** The box of a station on this line (same line preferred), or -1. */
  private boxOf(name: string, line: number) {
    const B = this.boxes();
    let any = -1;
    for (let j = 0; j < B.length; j++) {
      if (B[j].name !== name) continue;
      if (B[j].line === line) return j;
      if (any < 0) any = j;
    }
    return any;
  }

  /** The next built station along the line from box a, going `dir` along LINE_SEQ (-1 if none). */
  private along(a: number, line: number, dir: number) {
    const seq = LINE_SEQ[line] ?? [];
    const idx = seq.indexOf(this.boxes()[a].name);
    if (idx < 0) return -1;
    for (let j = idx + dir; j >= 0 && j < seq.length; j += dir) {
      const b = this.boxOf(seq[j], line);
      if (b >= 0 && b !== a) return b;
    }
    return -1;
  }

  /** Where a train leaving box a on track i goes next (seqDir: the way it was already going). */
  private hopFrom(a: number, i: number, line: number, seqDir?: number): Hop {
    const B = this.boxes(), A = B[a];
    const vx = Math.sin(A.yaw) * A.run[i], vz = Math.cos(A.yaw) * A.run[i];
    const ahead = (b: number) => (B[b].cx - A.cx) * vx + (B[b].cz - A.cz) * vz;
    let nb = -1, dir = seqDir ?? 1, terminal = false;
    if (seqDir === undefined) {
      // First hop: whichever neighbour lies the way this train is pointing.
      const f = this.along(a, line, 1), r = this.along(a, line, -1);
      const sf = f >= 0 ? ahead(f) : -Infinity, sr = r >= 0 ? ahead(r) : -Infinity;
      if (sf === -Infinity && sr === -Infinity) nb = -1;
      else if (sf >= sr) (nb = f), (dir = 1);
      else (nb = r), (dir = -1);
    } else {
      nb = this.along(a, line, dir);
      if (nb < 0) {
        // End of the line (of the built part of it): the train turns back.
        terminal = true;
        dir = -dir;
        nb = this.along(a, line, dir);
      }
    }
    if (nb < 0) {
      // No other station of this line on the map: out and back to the other platform face.
      return { nb: a, ni: 1 - i, seqDir: -dir, terminal: true };
    }
    const Bb = B[nb];
    let ux = Bb.cx - A.cx, uz = Bb.cz - A.cz;
    const l = Math.hypot(ux, uz) || 1;
    ux /= l;
    uz /= l;
    const d = ux * Math.sin(Bb.yaw) + uz * Math.cos(Bb.yaw) >= 0 ? 1 : -1;
    return { nb, ni: Bb.run[0] === d ? 0 : 1, seqDir: dir, terminal };
  }

  private nameOf(b: number) {
    return this.boxes()[b]?.name ?? '';
  }

  private sideWord(side: number) {
    return side > 0 ? '왼쪽' : '오른쪽';
  }

  private dressStation(b: number) {
    const B = this.boxes()[b];
    const L = LINES[this.line] ?? LINES[2];
    this.car.setStation(
      { board: this.station.nameBoard(b), color: B.color, side: B.side, hz: B.hz, ncar: B.ncar },
      { color: L.color, stops: LINE_SEQ[this.line] ?? [B.name], here: B.name },
    );
  }

  // ------------------------------------------------------------------ boarding

  /** Look for an open train door the player is standing at (call each frame on foot underground). */
  check(px: number, py: number, pz: number) {
    this.hint = null;
    if (this.inside || this.trans) return;
    const B = this.boxes();
    for (let b = 0; b < B.length; b++) {
      const s = B[b];
      if (Math.abs(py - s.y0) > 1.6) continue;
      const [lx, lz] = toLocal(s, px, pz);
      if (Math.abs(lx) > s.hx + 0.5 || Math.abs(lz) > s.hz) continue;
      for (let i = 0; i < 2; i++) {
        const st = this.station.train(b, i);
        if (st.z === null || st.door < 0.6 || st.t > CLOSE0 - 1) continue;
        const sd = i === 0 ? 1 : -1, e = edgeOfBox(s), IN = inOfBox(s);
        // within reach of this side's screen doors, on the platform side of them
        const a = sd * lx;
        if (IN > 0 ? a < e - 1.5 || a > e + 0.1 : a > e + 1.5 || a < e - 0.1) continue;
        for (let c = 0; c < s.ncar; c++) {
          const cz = carZ(s, st.z, c);
          for (const d of STOP_DOORS) {
            if (Math.abs(lz - (cz + d)) > 0.9) continue;
            const h = this.hopFrom(b, i, s.line);
            const to = h.nb === b ? '회차' : `${this.nameOf(h.nb)} 방면`;
            this.hint = { b, i, c, d, label: to };
            return;
          }
        }
      }
    }
  }

  /** Where box b's train on track i heads: the way along LINE_SEQ and the next built station (announcements). */
  heading(b: number, i: number) {
    const h = this.hopFrom(b, i, this.boxes()[b].line);
    return { dir: h.seqDir, next: h.nb === b ? '' : this.nameOf(h.nb) };
  }

  /** Step on through the door in `hint`. Returns false if there is none. */
  board(game: { spawn(x: number, z: number): void; place_player(x: number, z: number, yaw: number, v: number): void }, setYaw: (y: number) => void) {
    const h = this.hint;
    if (!h || this.trans) return false;
    this.go(() => {
      const B = this.boxes()[h.b];
      this.box = h.b;
      this.track = h.i;
      this.line = B.line;
      this.pf = B.run[h.i] > 0 ? B.ncar - 1 - h.c : h.c;
      this.hop = this.hopFrom(h.b, h.i, this.line);
      this.seqDir = this.hop.seqDir;
      this.phase = 'station';
      this.prevT = this.station.train(h.b, h.i).t;
      this.prevOff = null;
      this.boardedAt = h.b;
      this.openedAt = h.b;
      this.closedAt = -1;
      this.toldNext = false;
      this.inside = true;
      this.cues.push({ k: 'board' });
      this.car.group.visible = true;
      this.dressStation(h.b);
      const side = this.platSide(B, h.i);
      this.car.platSide = side;
      this.fill();
      this.waitersFor(h.b, true);
      const st0 = this.station.train(h.b, h.i);
      this.car.platOff = st0.z === null ? null : -carZ(B, st0.z, h.c) * B.run[h.i];
      this.prevOff = this.car.platOff;
      // those waiting at these doors get on too
      if (st0.t < CLOSE0 - 8) this.turnover(side);
      // just inside the door the player came through, facing into the car
      const zc = h.d * B.run[h.i];
      const x = side * (CAR_HW - 0.45), yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      game.spawn(RIDE_X + x, RIDE_Z + zc);
      game.place_player(RIDE_X + x, RIDE_Z + zc, yaw, 0);
      setYaw(yaw + Math.PI);
      const L = LINES[this.line] ?? LINES[2];
      this.car.setLED(`${L.ko}  ${this.hop.nb === h.b ? '회차' : this.nameOf(this.hop.nb) + ' 방면'}`);
      this.toasts.push(`${L.ko} · ${this.hop.nb === h.b ? '이 열차는 회차합니다' : `${this.nameOf(this.hop.nb)} 방면 열차`} · 빈자리에서 E: 앉기 · 문이 열리면 걸어 나가거나 E로 내립니다`);
    });
    return true;
  }

  /** Off at the station the train stands in (doors open). */
  alight(game: { place_under(x: number, z: number, y: number): boolean; place_player(x: number, z: number, yaw: number, v: number): void }, setYaw: (y: number) => void, carZ0: number) {
    if (!this.inside || this.trans) return false;
    const b = this.box, B = this.boxes()[b], i = this.track;
    const st = this.station.train(b, i);
    if (this.phase !== 'station' || st.door < 0.5) return false;
    // the door nearest the player
    let dz = DOOR_Z[0];
    for (const d of DOOR_Z) if (Math.abs(d - carZ0) < Math.abs(dz - carZ0)) dz = d;
    this.go(() => {
      const c = this.carIndex(B, i);
      const lz = carZ(B, B.stopZ, c) + dz * B.run[i];
      const sd = i === 0 ? 1 : -1;
      const lx = sd * (edgeOfBox(B) - inOfBox(B) * 0.9);
      const [x, z] = toWorld(B, lx, lz);
      game.place_under(x, z, B.y0);
      // facing away from the doors, along the platform's width
      const ax = -sd * inOfBox(B);
      const yaw = Math.atan2(Math.cos(B.yaw) * ax, -Math.sin(B.yaw) * ax);
      game.place_player(x, z, yaw, 0);
      setYaw(yaw + Math.PI);
      this.inside = false;
      this.cues.push({ k: 'alight' });
      this.heroSeat = -1;
      this.car.group.visible = false;
      this.movers = [];
      this.waits = [];
      this.stands = [];
      this.seats.fill(0);
    });
    return true;
  }

  private go(act: () => void) {
    this.trans = { t: 0, done: false, act };
  }

  // ------------------------------------------------------------------ passengers

  private newSeed() {
    return 0.001 + this.rnd() * 0.998;
  }

  /** Seats and standing room filled for the hour. */
  private fill() {
    const a = Math.max(0, Math.min(1, this.activity));
    const occ = 0.25 + 0.65 * a;
    for (let s = 0; s < SEATS.length; s++) this.seats[s] = this.rnd() < occ ? this.newSeed() : 0;
    this.stands = [];
    const n = Math.round(Math.max(0, a - 0.35) * 26);
    for (let k = 0; k < n; k++) this.stands.push(this.standSpot());
    this.movers = [];
  }

  private standSpot() {
    // by the doors, clear of the doorway, or under the straps along the benches
    if (this.rnd() < 0.5) {
      const dz = DOOR_Z[Math.floor(this.rnd() * 4)], sx = this.rnd() < 0.5 ? -1 : 1;
      const z = dz + (this.rnd() < 0.5 ? -1 : 1) * (DOOR_HW + 0.15 + this.rnd() * 0.25);
      return { x: sx * (0.95 + this.rnd() * 0.3), z, yaw: sx > 0 ? -Math.PI / 2 + (this.rnd() - 0.5) : Math.PI / 2 + (this.rnd() - 0.5), seed: this.newSeed() };
    }
    const sx = this.rnd() < 0.5 ? -1 : 1;
    const z = -8 + this.rnd() * 16;
    return { x: sx * (0.55 + this.rnd() * 0.2), z, yaw: sx > 0 ? Math.PI / 2 : -Math.PI / 2, seed: this.newSeed() };
  }

  /** People waiting at the screen doors of the platform outside (platform frame). */
  private waitersFor(b: number, thin = false) {
    const B = this.boxes()[b];
    const a = Math.max(0, Math.min(1, this.activity));
    this.waits = [];
    const n = Math.round((2 + a * 16) * (B.ncar / 10) * (thin ? 0.4 : 1));
    for (let k = 0; k < n; k++) {
      const c = Math.floor(this.rnd() * B.ncar), d = DOOR_Z[Math.floor(this.rnd() * 4)];
      const z = (c + 0.5) * 20 - B.ncar * 10 + d + (this.rnd() < 0.5 ? -1 : 1) * (0.7 + this.rnd() * 0.5);
      this.waits.push({ x: PSD_X + 0.6 + this.rnd() * 0.9, z, yaw: -Math.PI / 2 + (this.rnd() - 0.5) * 0.6, seed: this.newSeed() });
    }
  }

  private walker(seed: number, x: number, z: number): Walker | null {
    const lk = this.look(seed);
    if (!lk) return null;
    return { x, y: 0, z, yaw: 0, v: 0, u: this.rnd(), seed, scale: lk.scale, kind: lk.kind, civ: true };
  }

  private mover(w: Walker, m: Omit<Mover, 'w' | 'view'>): Mover {
    return { ...m, w, view: { ...w } };
  }

  /** Doors open at a stop: some get off, those waiting get on. */
  private turnover(side: number) {
    const doorFor = (z: number) => DOOR_Z.reduce((a, d) => (Math.abs(d - z) < Math.abs(a - z) ? d : a), DOOR_Z[0]);
    const off = (x: number, z: number, seed: number, delay: number) => {
      const w = this.walker(seed, x, z);
      if (!w) return;
      const dz = doorFor(z);
      const ax = Math.sign(x) * 0.45;
      this.movers.push(this.mover(w, { plat: false, then: 'gone', seat: -1, delay, path: [[ax, z], [side * 0.5, dz + (this.rnd() - 0.5) * 0.4], [side * (CAR_HW + 0.35), dz]] }));
    };
    const k = this.boardedAt === this.box ? 0 : 1;
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0 || this.rnd() > 0.28 * k) continue;
      off(SEATS[s].side * 1.0, SEATS[s].z, this.seats[s], this.rnd() * 3);
      this.seats[s] = 0;
    }
    this.stands = this.stands.filter((p) => {
      if (this.rnd() > 0.4 * k) return true;
      off(p.x, p.z, p.seed, this.rnd() * 2.5);
      return false;
    });
    // Those waiting outside get on (after the others are off), at the nearest door.
    for (const q of this.waits) {
      const w = this.walker(q.seed, 0, 0);
      if (!w) continue;
      const [cx, cz] = this.car.platToCar(q.x, q.z);
      w.x = cx;
      w.z = cz;
      const ownCar = Math.abs(cz) < CAR_HL - 0.5;
      const dzCar = ownCar ? doorFor(cz) : 0;
      // the platform-frame point at that door (or at the nearest screen door of another car)
      const [, pzDoor] = this.car.carToPlat(0, dzCar);
      const pzTo = ownCar ? pzDoor : Math.round((q.z - 2.5) / 5) * 5 + 2.5;
      const m = this.mover(w, { plat: true, then: 'gone', seat: -1, delay: 2.5 + this.rnd() * 4, path: [[PSD_X + 0.35, pzTo], [PSD_X - 0.2, pzTo]] });
      w.x = q.x;
      w.z = q.z;
      if (ownCar) {
        const free: number[] = [];
        for (let s = 0; s < SEATS.length; s++) if (!this.seats[s] && !this.movers.some((o) => o.seat === s)) free.push(s);
        if (free.length && this.rnd() < 0.85) {
          free.sort((a, b) => Math.abs(SEATS[a].z - dzCar) - Math.abs(SEATS[b].z - dzCar));
          const s = free[Math.floor(this.rnd() * Math.min(3, free.length))];
          m.then = 'sit';
          m.seat = s;
          m.inside = [[side * (CAR_HW - 0.4), dzCar], [SEATS[s].side * 0.5, (dzCar + SEATS[s].z) / 2], [SEATS[s].side * 0.72, SEATS[s].z]];
        } else {
          const p = this.standSpot();
          m.then = 'stand';
          m.inside = [[side * (CAR_HW - 0.4), dzCar], [p.x, p.z]];
        }
      }
      this.movers.push(m);
    }
    this.waits = [];
  }

  private moveAll(dt: number, side: number) {
    for (let k = this.movers.length - 1; k >= 0; k--) {
      const m = this.movers[k], w = m.w;
      if (m.delay > 0) {
        m.delay -= dt;
        w.v = 0;
        continue;
      }
      const tgt = m.path[0];
      if (!tgt) {
        if (m.plat && m.inside) {
          // through the screen door and the car door: now in the car
          const [cx, cz] = this.car.platToCar(w.x, w.z);
          w.x = cx;
          w.z = cz;
          m.plat = false;
          m.path = m.inside;
          m.inside = undefined;
          continue;
        }
        if (!m.plat && m.then === 'gone' && this.car.platOff !== null) {
          // off the train: across the platform and away along it
          const [px, pz] = this.car.carToPlat(w.x, w.z);
          w.x = px;
          w.z = pz;
          m.plat = true;
          m.then = 'gone';
          const along = (this.rnd() < 0.5 ? -1 : 1) * (14 + this.rnd() * 30);
          m.path = [[PSD_X + 1.6 + this.rnd() * 1.2, pz + along * 0.15], [PSD_X + 2.2 + this.rnd() * 1.5, pz + along]];
          m.inside = undefined;
          m.leaving = true;
          continue;
        }
        if (m.leaving) {
          // far down the platform: stand there until the train has pulled away
          w.v = 0;
          continue;
        }
        if (m.then === 'sit' && m.seat >= 0) {
          if (!this.seats[m.seat]) this.seats[m.seat] = w.seed;
          else this.stands.push({ x: w.x, z: w.z, yaw: w.yaw, seed: w.seed });
        } else if (m.then === 'stand') this.stands.push({ x: w.x, z: w.z, yaw: w.yaw, seed: w.seed });
        this.movers.splice(k, 1);
        continue;
      }
      const dx = tgt[0] - w.x, dz = tgt[1] - w.z, d = Math.hypot(dx, dz);
      const v = 1.25 + (w.seed * 37 % 1) * 0.25;
      if (d < 0.06) {
        m.path.shift();
        continue;
      }
      const step = Math.min(d, v * dt);
      w.x += (dx / d) * step;
      w.z += (dz / d) * step;
      w.v = v;
      const want = Math.atan2(dx, dz);
      let e = want - w.yaw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      w.yaw += e * Math.min(1, dt * 8);
    }
    void side;
  }

  /** The doors have shut: anyone still on the platform stays there; anyone still in stays on. */
  private doorsShut() {
    for (let k = this.movers.length - 1; k >= 0; k--) {
      const m = this.movers[k];
      if (m.plat && m.inside) {
        this.waits.push({ x: m.w.x, z: m.w.z, yaw: -Math.PI / 2, seed: m.w.seed });
        this.movers.splice(k, 1);
      } else if (!m.plat && m.then === 'gone') {
        this.stands.push({ x: Math.max(-1.2, Math.min(1.2, m.w.x)), z: m.w.z, yaw: m.w.yaw, seed: m.w.seed });
        this.movers.splice(k, 1);
      }
    }
  }

  // ------------------------------------------------------------------ the run

  update(dt: number) {
    // fade: 0.35 s to black, act, 0.45 s back
    if (this.trans) {
      const tr = this.trans;
      tr.t += dt;
      if (!tr.done && tr.t >= 0.35) {
        tr.done = true;
        tr.act();
      }
      const k = tr.t < 0.35 ? tr.t / 0.35 : Math.max(0, 1 - (tr.t - 0.35) / 0.45);
      this.fadeEl.style.opacity = String(k);
      if (tr.t > 0.8) {
        this.trans = null;
        this.fadeEl.style.opacity = '0';
      }
    }
    if (!this.inside) return;
    const B = this.boxes();
    const L = LINES[this.line] ?? LINES[2];
    let off: number | null = null;
    let side = this.car.platSide;
    if (this.phase === 'station') {
      const b = this.box, i = this.track, s = B[b];
      const st = this.station.train(b, i);
      side = this.platSide(s, i);
      const c = this.carIndex(s, i);
      const t = st.t, t0 = this.prevT;
      const crossed = (m: number) => (t0 <= t ? t0 < m && t >= m : t0 < m || t >= m);
      if (st.z !== null) off = -carZ(s, st.z, c) * s.run[i];
      // the marks of the timetable
      if (crossed(ARRIVE) && this.openedAt !== b) {
        const hereDef = stationDef(s.name);
        // its other lines: from the description and from the boxes built there
        const ns = new Set([...hereDef.lines.map((l) => l.n), ...B.filter((q) => q.name === s.name).map((q) => q.line)]);
        ns.delete(this.line);
        const other = [...ns].filter((n) => LINES[n]).map((n) => LINES[n].ko);
        this.toasts.push(`${s.name}역입니다. 내리실 문은 ${this.sideWord(side)}입니다.${other.length ? ` ${other.join(', ')}으로 갈아타실 수 있습니다.` : ''}`);
      }
      if (crossed(OPEN1 - 2) && this.openedAt !== b) {
        this.openedAt = b;
        this.sounds.push('doorOpen');
        this.car.setLED(`${s.name}  ${this.hop && this.hop.terminal ? '· 종착' : ''}`.trim());
        if (this.hop?.terminal && this.hop.nb !== b) this.toasts.push(`이 역은 ${L.ko}의 끝입니다 · 남아 있으면 반대 방향으로 돌아갑니다`);
        this.turnover(side);
      }
      if (crossed(CLOSE0) && this.closedAt !== b) {
        this.closedAt = b;
        this.sounds.push('doorClose');
        this.toasts.push('출입문 닫습니다.');
        this.cues.push({ k: 'close', line: this.line });
        this.doorsShut();
      }
      if (crossed(LEAVE0)) {
        this.sounds.push('trainOut');
        const h = this.hop;
        if (h) this.car.setLED(h.nb === b ? '회차 운행' : `다음 역  ${this.nameOf(h.nb)}`);
        if (h) this.cues.push({ k: 'depart', line: this.line, dir: h.seqDir, next: h.nb === b ? '' : this.nameOf(h.nb) });
      }
      this.car.setDoors(side, st.door);
      if (t >= LEAVE1 || (st.z === null && t0 >= LEAVE0)) {
        // gone into the tunnel: run to the next station
        const h = this.hop ?? this.hopFrom(b, i, this.line, this.seqDir);
        const A = B[b], Bb = B[h.nb];
        const dist = h.nb === b ? 600 : Math.hypot(Bb.cx - A.cx, Bb.cz - A.cz);
        this.runLen = Math.max(8, ((dist - 2 * 167) / V) * RUN_K);
        this.runT = 0;
        this.phase = 'run';
        this.waits = [];
        this.movers = this.movers.filter((m) => !m.plat);
        this.toldNext = false;
        off = null;
      }
      this.prevT = t;
    } else {
      this.runT += dt;
      const h = this.hop!;
      if (!this.toldNext && this.runT > 2) {
        this.toldNext = true;
        const nb = B[h.nb];
        const sideB = this.platSide(nb, h.ni);
        this.toasts.push(h.nb === this.box ? '이 열차는 회차합니다.' : `이번 역은 ${nb.name}역입니다. 내리실 문은 ${this.sideWord(sideB)}입니다.`);
        this.car.setLED(`이번 역은  ${nb.name}  ·  내리실 문  ${this.sideWord(sideB)}`);
        this.cues.push({ k: 'approach', name: nb.name, line: this.line, side: sideB, back: h.nb === this.box });
      }
      if (this.runT >= this.runLen) {
        // braking in alongside the next platform: that box's train is this one
        const nb = h.nb, ni = h.ni;
        this.station.trainPhase(nb, ni, 0);
        this.box = nb;
        this.track = ni;
        this.phase = 'station';
        this.prevT = 0;
        this.openedAt = -1;
        this.closedAt = -1;
        this.boardedAt = -1;
        this.seqDir = h.seqDir;
        this.hop = this.hopFrom(nb, ni, this.line, this.seqDir);
        this.dressStation(nb);
        const s = B[nb];
        side = this.platSide(s, ni);
        this.car.platSide = side;
        this.waitersFor(nb);
        const st = this.station.train(nb, ni);
        off = st.z === null ? null : -carZ(s, st.z, this.carIndex(s, ni)) * s.run[ni];
        this.prevOff = off;
        this.sounds.push('trainIn');
      }
    }
    // speed past the windows
    if (this.phase === 'run') this.speed = Math.min(V, this.speed + dt * 2);
    else if (off !== null && this.prevOff !== null) this.speed = Math.abs(off - this.prevOff) / Math.max(dt, 1e-3);
    else this.speed = 0;
    this.prevOff = off;
    this.car.platSide = side;
    this.car.platOff = off;
    this.car.update(dt, this.speed);
    this.moveAll(dt, side);
    // sway with speed, a jolt over the joints
    this.swayT += dt * (0.6 + this.speed * 0.08);
    const k = Math.min(1, this.speed / V);
    this.sway = k * (0.006 * Math.sin(this.swayT * 1.7) + 0.003 * Math.sin(this.swayT * 4.3 + 1.1));
  }

  /** Where the player is on the map while riding (streaming, sounds, the minimap). */
  pos(): { x: number; z: number; y: number } | null {
    if (!this.inside) return null;
    const B = this.boxes();
    const A = B[this.box];
    if (this.phase === 'station' || !this.hop) return { x: A.cx, z: A.cz, y: A.y0 };
    const N = B[this.hop.nb];
    const f = Math.min(1, this.runT / Math.max(1, this.runLen));
    return { x: A.cx + (N.cx - A.cx) * f, z: A.cz + (N.cz - A.cz) * f, y: A.y0 + (N.y0 - A.y0) * f };
  }

  /** Doors open and the player near one of them (E gets off rather than sits down). */
  canAlight(z: number) {
    if (!this.inside || this.phase !== 'station') return false;
    const st = this.station.train(this.box, this.track);
    return st.door > 0.5 && DOOR_Z.some((d) => Math.abs(z - RIDE_Z - d) < 1.6);
  }

  /** A free seat within reach of the player (world position), or -1. */
  seatNear(x: number, z: number) {
    const lx = x - RIDE_X, lz = z - RIDE_Z;
    let best = -1, bd = 0.85;
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s]) continue;
      const d = Math.hypot(lx - SEATS[s].side * 0.72, lz - SEATS[s].z);
      if (d < bd) (bd = d), (best = s);
    }
    return best;
  }

  sit(s: number) {
    this.heroSeat = s;
    this.seats[s] = -1;
  }

  /** Up from the seat: where to stand (world) and facing. */
  stand(): { x: number; z: number; yaw: number } {
    const s = this.heroSeat;
    this.heroSeat = -1;
    if (s < 0) return { x: RIDE_X, z: RIDE_Z, yaw: 0 };
    this.seats[s] = 0;
    const q = SEATS[s];
    return { x: RIDE_X + q.side * 0.62, z: RIDE_Z + q.z, yaw: q.side > 0 ? -Math.PI / 2 : Math.PI / 2 };
  }

  /** The player's seated pose (hip position, heading), or null. */
  seatPose(): { x: number; y: number; z: number; yaw: number } | null {
    if (this.heroSeat < 0 || !this.inside) return null;
    const q = SEATS[this.heroSeat];
    return { x: RIDE_X + q.side * 1.2, y: this.fy + 0.52, z: RIDE_Z + q.z, yaw: q.side > 0 ? -Math.PI / 2 : Math.PI / 2 };
  }

  /** The doors stand open and the player has walked out through one: true. */
  outThrough(x: number, z: number) {
    if (!this.inside || this.phase !== 'station' || this.trans) return false;
    const st = this.station.train(this.box, this.track);
    if (st.door < 0.7) return false;
    const lx = x - RIDE_X, lz = z - RIDE_Z;
    return this.car.platSide * lx > CAR_HW + 0.15 && DOOR_Z.some((d) => Math.abs(lz - d) < DOOR_HW);
  }

  /** Keep the player in the car (out through a door only while it is open). */
  clamp(x: number, z: number): [number, number] | null {
    if (!this.inside) return null;
    let lx = x - RIDE_X, lz = z - RIDE_Z;
    const ox = lx, oz = lz;
    [lx, lz] = this.car.clamp(lx, lz);
    if (this.phase === 'station') {
      const st = this.station.train(this.box, this.track);
      const side = this.car.platSide;
      if (st.door > 0.7 && DOOR_Z.some((d) => Math.abs(oz - d) < DOOR_HW - 0.1) && side * ox > 0) lx = side * Math.min(side * ox, CAR_HW + 0.4);
    }
    // standing passengers are solid
    for (const p of this.stands) {
      const dx = lx - p.x, dz = lz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.5 && d > 1e-4) {
        lx = p.x + (dx / d) * 0.5;
        lz = p.z + (dz / d) * 0.5;
      }
    }
    return lx !== ox || lz !== oz ? [RIDE_X + lx, RIDE_Z + lz] : null;
  }

  /**
   * Keep the camera inside the car: it slides along the walls and the ceiling rather than being
   * pulled in to the head, so looking across the car keeps some distance along it. Returns how
   * far it ends up from the target (main hides the hero when the camera is in his head).
   */
  cameraClamp(p: THREE.Vector3, target: THREE.Vector3) {
    if (!this.inside) return Infinity;
    const want = p.distanceTo(target);
    const x0 = RIDE_X - CAR_HW + 0.14, x1 = RIDE_X + CAR_HW - 0.14;
    const z0 = RIDE_Z - CAR_HL + 0.18, z1 = RIDE_Z + CAR_HL - 0.18;
    const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    p.x = cl(p.x, x0, x1);
    p.z = cl(p.z, z0, z1);
    // what the wall took off the distance, given back along the car (behind the player's back)
    const d = p.distanceTo(target);
    if (d < want - 0.05) {
      const dz = p.z - target.z;
      const k = Math.sqrt(Math.max(0, want * want - (p.x - target.x) ** 2 - (p.y - target.y) ** 2));
      p.z = cl(target.z + (dz >= 0 ? 1 : -1) * Math.max(Math.abs(dz), Math.min(k, 1.6)), z0, z1);
    }
    p.y = cl(p.y, this.fy + 0.4, this.fy + CAR_H - 0.16);
    return p.distanceTo(target);
  }

  // ------------------------------------------------------------------ passengers lent out
  /**
   * Hand a passenger of the car over to other game code (play/provoke.ts: the elder who comes to
   * scold, a passenger who films, one who steps in): the nearest along the car to world z within
   * maxD m whose body `ok` accepts, standing ones first (a seated one counts 0.8 m further).
   * They are taken out of the car's own seats and standing places. World coordinates.
   */
  takePassenger(ok: (kind: number) => boolean, z: number, maxD: number) {
    if (!this.inside) return null;
    const lz = z - RIDE_Z;
    let bs = -1, bst = -1, bd = maxD;
    this.stands.forEach((p, k) => {
      const lk = this.look(p.seed);
      const d = Math.abs(p.z - lz);
      if (lk && ok(lk.kind) && d < bd) (bd = d), (bst = k), (bs = -1);
    });
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0) continue;
      const lk = this.look(this.seats[s]);
      const d = Math.abs(SEATS[s].z - lz) + 0.8;
      if (lk && ok(lk.kind) && d < bd) (bd = d), (bs = s), (bst = -1);
    }
    if (bst >= 0) {
      const p = this.stands.splice(bst, 1)[0];
      return { x: RIDE_X + p.x, z: RIDE_Z + p.z, yaw: p.yaw, seed: p.seed, seat: -1, look: this.look(p.seed)! };
    }
    if (bs >= 0) {
      const seed = this.seats[bs], q = SEATS[bs];
      this.seats[bs] = 0;
      return { x: RIDE_X + q.side * 1.2, z: RIDE_Z + q.z, yaw: q.side > 0 ? -Math.PI / 2 : Math.PI / 2, seed, seat: bs, look: this.look(seed)! };
    }
    return null;
  }

  /** A passenger given back (world position): walks to `seat` if it is still free, else stands. */
  givePassenger(x: number, z: number, yaw: number, seed: number, seat: number) {
    if (!this.inside) return;
    const lx = x - RIDE_X, lz = Math.max(-CAR_HL + 0.4, Math.min(CAR_HL - 0.4, z - RIDE_Z));
    const w = this.walker(seed, lx, lz);
    if (!w) return;
    w.yaw = yaw;
    if (seat >= 0 && !this.seats[seat] && !this.movers.some((o) => o.seat === seat)) {
      const q = SEATS[seat];
      this.movers.push(this.mover(w, { plat: false, then: 'sit', seat, delay: 0.3, path: [[q.side * 0.45, lz], [q.side * 0.45, q.z], [q.side * 0.72, q.z]] }));
    } else {
      // To the straps along the nearer bench.
      const sx = lx >= 0 ? 1 : -1;
      this.movers.push(this.mover(w, { plat: false, then: 'stand', seat: -1, delay: 0.3, path: [[sx * 0.62, lz]] }));
    }
  }

  /** A point in the car (world) pushed out of the standing passengers (0.45 m round each). */
  clearOfStanding(x: number, z: number): [number, number] {
    let lx = x - RIDE_X, lz = z - RIDE_Z;
    for (const p of this.stands) {
      const dx = lx - p.x, dz = lz - p.z, d = Math.hypot(dx, dz);
      if (d < 0.45 && d > 1e-4) {
        lx = p.x + (dx / d) * 0.45;
        lz = p.z + (dz / d) * 0.45;
      }
    }
    return [RIDE_X + lx, RIDE_Z + lz];
  }

  /** Seated and standing passengers and those waiting outside, into the rider buffer from slot n. */
  riders(buf: Float32Array, n: number) {
    if (!this.inside) return n;
    const max = buf.length / 6;
    const put = (x: number, y: number, z: number, yaw: number, seed: number, pose: number) => {
      if (n >= max) return;
      const o = n * 6;
      buf[o] = RIDE_X + x;
      buf[o + 1] = this.fy + y;
      buf[o + 2] = RIDE_Z + z;
      buf[o + 3] = yaw;
      buf[o + 4] = seed;
      buf[o + 5] = pose;
      n++;
    };
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0) continue;
      const q = SEATS[s];
      put(q.side * 1.2, 0.52, q.z, q.side > 0 ? -Math.PI / 2 : Math.PI / 2, this.seats[s], 1);
    }
    for (const p of this.stands) put(p.x, 0, p.z, p.yaw, p.seed, 2);
    if (this.car.platOff !== null && this.car.plat.visible) {
      for (const q of this.waits) {
        const [x, z] = this.car.platToCar(q.x, q.z);
        put(x, 0, z, this.car.platSide > 0 ? q.yaw : q.yaw + Math.PI, q.seed, 2);
      }
    }
    return n;
  }

  /** People walking in the car or on the platform outside (world positions). */
  walkers(): Walker[] {
    if (!this.inside) return [];
    const out: Walker[] = [];
    for (const m of this.movers) {
      if (m.plat && this.car.platOff === null) continue;
      const w = m.w, o = m.view;
      const [x, z] = m.plat ? this.car.platToCar(w.x, w.z) : [w.x, w.z];
      o.x = RIDE_X + x;
      o.y = this.fy;
      o.z = RIDE_Z + z;
      o.yaw = m.plat && this.car.platSide < 0 ? w.yaw + Math.PI : w.yaw;
      o.v = w.v;
      out.push(o);
    }
    return out;
  }
}
