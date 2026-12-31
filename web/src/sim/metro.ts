// Riding the subway. A train standing at a platform with its doors open is a place the player
// walks into: through the open screen door and the car door, no key, no fade. The doors close, the
// train keeps the timetable of the box it stands in (the closing chime, pulling out), runs through
// the tunnel to the next station of its line that is built on the map (in the direction it is
// really heading there), brakes in alongside that box's platform, and opens on the side that
// platform lies. Walking out of an open door puts the player on that platform; staying on rides
// on to the next station, and back from the end of the line. Staying on the platform, the train
// leaves without the player.
//
// The train runs on the real line: between two stations it follows the line's own track as the
// map has it (sim/metroroute.ts: the OSM track joined to the two platform tracks, the floor easing
// from one platform's depth to the other's), at the speed a Seoul train keeps (up to 80 km/h,
// braking evenly into the platform), and the tunnel outside the windows is that track's tube
// (render/ridetunnel.ts). Where the train is (`pose`) is a real place on the map: the minimap,
// the full map, and the streaming of the street and the station round it follow it.
//
// How it is drawn and simulated. One car is drawn with its inside (render/traininterior.ts) and an
// outer body open at its windows and doors (render/carshell.ts): on a platform, the stopped car
// nearest the player (the station's train leaves that car's own body out, Trains.hide); on a
// ride, the player's car. It stands at its real place on the line (`poseM`), among the real
// station's meshes, lights, shops and waiting people. The player's body, though, is simulated in
// the car's own frame while inside it: the core keeps them on a flat floor in a room off the map
// (RIDE_X, RIDE_Z), where seats, standing room, fellow passengers, the quarrels (play/provoke.ts)
// and the camera work as on solid ground however the car moves. What is in the room (the player,
// passengers, the camera) is drawn through `toW`, room to world: the camera is carried to the
// car's real place, so the station and the tunnel are seen as they are. Stepping through a door
// is a change of frame only: position, heading, velocity and the camera's heading are mapped
// across exactly (the car stands still then), so nothing on screen moves.
import * as THREE from 'three';
import type { Station, StopBox } from '../render/station';
import type { Walker } from '../render/humans';
import type { DayType } from './regions';
import { ARRIVE, BODY_W, CLOSE0, CLOSE1, LEAVE0, LEAVE1, OPEN0, OPEN1, RUN, Trains } from '../render/subwaytrain';
import { CAR_H, CAR_HL, CAR_HW, DOOR_HW, DOOR_Z, PSD_X, SEAT_X, SEATS, TrainCar } from '../render/traininterior';
import { carShell } from '../render/carshell';
import { CAB_SEAT, CAB_Z0 } from '../render/drivecab';
import { GANG_H, GANG_HALF, GANG_HW } from '../render/gangway';
import { car_nearest_slot, car_pick_slot, car_slots } from '../wasm/kta_wasm';
import { carShare, congestion, load } from './metrotime';
import { OFF_SEATED, OFF_STANDING, seated, standing, type CarMoment } from './carfolk';
import { RideTunnel } from '../render/ridetunnel';
import { LINES, LINE_LOOP, seqOf, stationDef } from './stations';
import { doorX, edgeOf } from './platform';
import { boxToLocal as toLocal, chordAt, doorS } from './boxline';
import { RailNet, carArc, carPoseAt, crossBackPath, hopPath, poseAt, straightPath, trackX, type HopPath, type Path, type Pose } from './metroroute';

/** The views in a train, V one after the other. */
export const RIDE_VIEWS = ['내 뒤', '객차 끝에서', '창가', '열차 앞 선로', '열차 밖', '1인칭'];
/** The views from the cab while he drives, V one after the other: `placeView` modes 5 and 6 beside those above. */
export const CAB_VIEWS: { mode: number; name: string }[] = [{ mode: 6, name: '운전실' }, { mode: 5, name: '운전석' }, { mode: 3, name: '열차 앞 선로' }, { mode: 4, name: '열차 밖' }];
const UP = new THREE.Vector3(0, 1, 0);

/** Where the car's inside is simulated, off the map (the black market's room is at 9000, 9000). */
export const RIDE_X = 9060, RIDE_Z = 9000;
/**
 * Speeds on the line (m/s): running out of and into a platform (the stations' timetable brakes
 * from this evenly over RUN m), the line speed (80 km/h), and the rate it speeds up and brakes
 * at between them (the same as braking into a platform).
 */
const V = (2 * RUN) / (LEAVE1 - LEAVE0), V_MAX = 22.2, ACC = (V * V) / (2 * RUN);
/** Speed of a train passing the other way on the other track (m/s). */
const PASS_V = 20;
/** Past the stop where a train turns back beyond the end of the line: run out at V, braked to a stand. */
const TURN = RUN + (V * V) / (2 * ACC);
/** Track centre to the screen doors (station.ts EDGE_TRACK), and the car body's outer face. */
const EDGE = 1.85, BODY_HW = BODY_W / 2;
/**
 * Across the door line (car frame, out from the track's centre towards the platform): on the
 * platform a walker stops at the screen doors' line, EDGE + body radius; pressed against an
 * open door there, they are taken into the car's frame (BOARD_X); inside, past EXIT_X (on the
 * platform's side of that line) they are handed back to the station.
 */
const BOARD_X = EDGE + 0.27 + 0.05, EXIT_X = EDGE + 0.27 + 0.08;
const IDENT = new THREE.Matrix4();
/** Car spacing along the train (m): the middles of two cars coupled together. */
const CAR_STEP = 20;
const nearDoor = (z: number) => DOOR_Z.reduce((a, d) => (Math.abs(d - z) < Math.abs(a - z) ? d : a), DOOR_Z[0]);

/** What the ride moves the player with (the core). */
export interface Body {
  spawn(x: number, z: number): void;
  place_player(x: number, z: number, yaw: number, v: number): void;
  place_under(x: number, z: number, y: number): boolean;
  turn_player(a: number): void;
}

const edgeOfBox = (b: StopBox) => edgeOf(b);
const inOfBox = (b: StopBox) => (b.side ? -1 : 1);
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
  /** Standing place's facing once there, and whether they get off at the coming stop. */
  face?: number;
  off?: boolean;
}

/** Passengers at a stop of the car shown: planned when the doors opened, and done. */
interface StopRec { name: string; offPlan: number; off: number; handed: number; onPlan: number; on: number }

interface Hop { nb: number; ni: number; seqDir: number; terminal: boolean }

/** A passenger standing in the car (car frame): place, facing, by the doors, getting off next. */
interface Stand {
  x: number;
  z: number;
  yaw: number;
  seed: number;
  vest?: boolean;
  off?: boolean;
  /** Pushed aside by someone squeezing past (packed cars). */
  ox?: number;
  oz?: number;
}

/** More standing than this in a car: packed, in the close-set places (CRUSH), giving way to each other. */
const PACKED = 48;
/** Of a packed car, the share getting off at a stop. */
const OFF_PACKED = 0.3;
/**
 * Standing places of a car filled to the limit: rows across the aisle 0.28 m apart along the car,
 * three and two abreast in turn (everyone turned across the car, so shoulder follows chest), and
 * two deep to the doors in the vestibules. About 6.5 to the square metre of floor, clear of the
 * knees of those seated.
 */
const CRUSH: readonly (readonly [number, number])[] = (() => {
  const v: [number, number][] = [];
  const rows = Math.floor((2 * CAR_HL - 0.7) / 0.28);
  for (let k = 0; k <= rows; k++) {
    const z = -CAR_HL + 0.35 + (k * (2 * CAR_HL - 0.7)) / rows;
    for (const x of k % 2 ? [-0.25, 0.25] : [-0.5, 0, 0.5]) v.push([x, z]);
  }
  for (const d of DOOR_Z) for (const side of [-1, 1]) {
    for (const o of [-0.48, -0.16, 0.16, 0.48]) v.push([side * 0.86, d + o]);
    for (const o of [-0.36, 0, 0.36]) v.push([side * 1.16, d + o]);
  }
  return v;
})();
/** Any of the (x, z) in `t` within `gap` of (x, z). */
const close = (t: number[], x: number, z: number, gap: number) => {
  for (let k = 0; k < t.length; k += 2) if ((t[k] - x) ** 2 + (t[k + 1] - z) ** 2 < gap * gap) return true;
  return false;
};

/**
 * One run along a path: from s = sFrom at speed vFrom to s = sTo at vTo (s of the train's middle),
 * the player's car `offFrom` .. `offTo` m ahead of the middle (cars counted alike at both ends).
 */
interface Leg { hp: HopPath; sFrom: number; sTo: number; vFrom: number; vTo: number; offFrom: number; offTo: number }

const legSpeed = (l: Leg, s: number) =>
  Math.max(0.6, Math.min(V_MAX, Math.sqrt(l.vFrom * l.vFrom + 2 * ACC * Math.max(0, s - l.sFrom)), Math.sqrt(l.vTo * l.vTo + 2 * ACC * Math.max(0, l.sTo - s))));

/** The train's own top speed (m/s, some 100 km/h) and what its lever asks for: power at a stand, full brake, rolling (m/s²). */
const TOP = 27.8, POWER = 1.15, BRAKE = 1.5, ROLL = 0.025;
/** How near its mark a train must stand for its doors to be opened at a platform (m). */
const NEAR_MARK = 2.5;

/** The train in the player's hands (or in nobody's: `at` false, it brakes to a stand). */
interface Hands {
  /** Somebody sits at the controls. */
  at: boolean;
  /** -1 full brake .. +1 full power. */
  lever: number;
  /** In a station: how far past its mark the train stands (m, < 0: still short of it). */
  d: number;
  doors: 'shut' | 'open' | 'opening';
  /** The doors have been open at this stop. */
  served: boolean;
  /** The clock this holds: box, track. */
  hold: [number, number] | null;
}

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
  /** Set while the player has the train (sim/drivecab.ts), and the place in the cab he is held at (car frame). */
  private hands: Hands | null = null;
  pin: [number, number] | null = null;
  /** The cab's door, open by this much (its own hinge: the gangway leaves it alone else). */
  cabOpen = 0;
  /** Speed outside the windows (m/s), for the tunnel walls and the rumble. */
  speed = 0;
  /** Small roll of the camera as the car sways (rad). */
  sway = 0;
  /** Lean of a seated body (rad) from the train speeding up (< 0) or braking (> 0), eased. */
  lurch = 0;
  private lastSpeed = 0;
  private swayT = 0;
  /** The kind of day and whether trains still run (set by main): how full the cars are (metrotime.ts). */
  day: DayType = 'weekday';
  serving = true;
  /** Tests: this many percent of the rated load whatever the hour (null: by the clock). */
  crowdPct: number | null = null;
  /** Stops since the service day ended: a train still out runs on two stations, then empties. */
  private endHops = 0;
  /** The camera in the car's frame and how far from the head it is (cameraClamp). */
  private cam = { x: 0, z: 0, d: 0 };
  /** Messages for the HUD and sounds for the mixer since the last frame (drained by main). */
  readonly toasts: string[] = [];
  readonly sounds: string[] = [];
  readonly cues: RideCue[] = [];
  /** The car drawn with its inside: the player's, or on a platform the stopped one nearest them. */
  private att: { b: number; i: number; c: number } | null = null;
  /** Car frame to world (the car's place), room to world, world to car frame. */
  private poseM = new THREE.Matrix4();
  private toW = new THREE.Matrix4();
  private fromW = new THREE.Matrix4();
  private shells = new Map<string, THREE.Mesh>();
  private shell: THREE.Mesh | null = null;
  /** 0 at an open door in a station (the station's light, the walking camera) .. 1 shut in and running. */
  inK = 0;
  /** The doors shutting with the player in the doorway: pushed out onto the platform (+1) or in (-1). */
  private shove = 0;
  private mouthsShown = true;
  private viewed = new WeakMap<Walker, Walker>();
  private wv = new THREE.Vector3();
  private cv1 = new THREE.Vector3();
  private cv2 = new THREE.Vector3();
  private wpose = { x: 0, y: 0, z: 0, yaw: 0 };
  private fadeEl: HTMLDivElement;
  private trans: { t: number; done: boolean; act: () => void } | null = null;
  /** Fellow passengers: seats (seed, 0 = empty), standing, walking, waiting outside. */
  private seats = new Float64Array(SEATS.length);
  private stands: Stand[] = [];
  /** Ride clock for what passengers do, the train coming in or standing at a stop, the hour (set by main). */
  private folkT = 0;
  private nearStop = false;
  private readied = false;
  hour = 13;
  /** The player's place in the car (car frame), last seen by clamp(): standing places keep clear of it. */
  private hero: [number, number] | null = null;
  private slots: Float32Array | null = null;
  private movers: Mover[] = [];
  private waits: { x: number; z: number; yaw: number; seed: number }[] = [];
  private rnd = ((s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296))(0x5eed1);
  private openedAt = -1;
  /** Debug (tests): who got off and on at each stop the car shown stood at (planned when the doors opened, and done). */
  readonly stops: StopRec[] = [];
  private stopRec: StopRec | null = null;
  /**
   * Passengers who got off, a step out on the platform (world position, heading, their walker):
   * main hands them to the station's walkers (sim/commuters.ts), who take them up to the street.
   * Returns whether they were taken (else they stay the car's, down the platform).
   */
  onAlight: ((x: number, y: number, z: number, yaw: number, w: Walker) => boolean) | null = null;
  /** The car shown from the platform: the last timetable time seen (its doors opening and shutting). */
  private watchT = -1;
  /** The seat the player sits in (-1: standing). */
  heroSeat = -1;
  private closedAt = -1;
  private toldNext = false;
  /** The coming-in announcement given on this run (audio/announce.ts). */
  private cuedNext = false;
  /** The line's track (loaded when first needed), the runs of this hop, where along them. */
  private net: RailNet | null | undefined;
  private legs: Leg[] = [];
  /** The run just ended: the car follows its path while braking in (it bends; the next run's does not). */
  private arr: Leg | null = null;
  private legI = 0;
  private s = 0;
  private v = 0;
  /** Standing at a turn-back beyond the end of the line (s; -1: waiting for the switch over). */
  private dwell = 0;
  /** Which box the platform outside is dressed for (in a run, the departure or the arrival one). */
  private dressed = -1;
  /** Where the car is on the map: its middle at floor height, heading, grade. */
  readonly pose: Pose = { x: 0, y: 0, z: 0, yaw: 0, grade: 0 };
  /** The tunnel outside (world geometry carried into the car's room). */
  readonly tunnel = new RideTunnel();
  private passHeard = false;
  private tmpM = new THREE.Matrix4();
  // ------------------------------------------------ the cars either side (through the gangways)
  /** The next car through a gangway, with its inside (built at the first ride) and its outside. */
  private next: TrainCar | null = null;
  private nextShell: THREE.Mesh | null = null;
  private nextBand = '';
  /** Which end of the player's car it is coupled to (+1: the +z end, the front; 0: none shown). */
  private nextEnd = 0;
  private nextM = new THREE.Matrix4();
  private nextPose: Pose = { x: 0, y: 0, z: 0, yaw: 0, grade: 0 };
  /** People of the train's other cars (by car counted from the front), kept while riding. */
  private others = new Map<number, { seats: Float64Array; stands: Stand[] }>();
  /** Where the camera was last (car frame z): the car beyond the end it looks through is the one shown. */
  private camZ = 0;
  /** The number of this train (the car numbers over the through-doors), drawn when boarding. */
  private trainNo = 1;
  /** Room shift since boarding (passing through the cars), for the TAA history's frame. */
  private carryAdj = 0;
  private carryM = new THREE.Matrix4();
  /** Whether the player may go through to the next car now (main: not in a quarrel, no charge set). */
  canPass: () => boolean = () => true;
  /** Debug (tests): cars passed through on this ride. */
  passes = 0;

  constructor(
    scene: THREE.Scene,
    private readonly station: Station,
    groundY: number,
    private readonly look: Look,
    /** The loaded map's subway tracks (Game.rails), asked for at the first ride. */
    private readonly rails: () => Float32Array | null = () => null,
    /** Its track in the open with the rail levels (Game.rail_tracks). */
    private readonly tracks: () => Float32Array | null = () => null,
  ) {
    this.fy = groundY;
    this.car.group.matrixAutoUpdate = false;
    this.car.group.visible = false;
    this.tunnel.skipPlatforms = true;
    scene.add(this.car.group);
    scene.add(this.tunnel.group);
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
  private boxOf(name: string, line: number, on = '') {
    const B = this.boxes();
    // (a platform for each way with a track of its own: the one whose trains go towards `on`)
    const own = B.flatMap((b, j) => (b.name === name && b.line === line && b.one !== undefined ? [j] : []));
    if (own.length > 1) {
      const to = B.find((b) => b.name === on && b.line === line);
      const ahead = (j: number) => (to ? ((to.cx - B[j].cx) * Math.sin(B[j].yaw) + (to.cz - B[j].cz) * Math.cos(B[j].yaw)) * B[j].run[0] : 0);
      return own.reduce((a, b) => (ahead(b) > ahead(a) ? b : a));
    }
    let any = -1;
    for (let j = 0; j < B.length; j++) {
      if (B[j].name !== name) continue;
      if (B[j].line === line) return j;
      // Only the two railways that share a hall stand in for each other (홍대입구's AREX hall is
      // the Gyeongui-Jungang line's too); any other line's platform is not this line's stop.
      if (any < 0 && (line === 30 || line === 31) && (B[j].line === 30 || B[j].line === 31)) any = j;
    }
    return any;
  }

  /** The next built station along the line from box a, going `dir` along LINE_SEQ (-1 if none). */
  private along(a: number, line: number, dir: number) {
    const seq = seqOf(line, this.boxes()[a].name);
    const idx = seq.indexOf(this.boxes()[a].name);
    if (idx < 0) return -1;
    for (let j = idx + dir; j >= 0 && j < seq.length; j += dir) {
      const b = this.boxOf(seq[j], line, seq[j + dir] ?? seq[j - dir]);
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
    // Round a loop with one track (Line 6 beyond 응암): on the way it is run, and from its last
    // station into the first, from where the trains go back along the line.
    const loop = A.one !== undefined ? LINE_LOOP[line] : undefined;
    if (loop && loop.indexOf(A.name) > 0) {
      nb = this.along(a, line, -1);
      if (nb >= 0) return { nb, ni: B[nb].one ?? this.facing(a, nb), seqDir: -1, terminal: false };
      const seq = seqOf(line, loop[0]);
      nb = this.boxOf(loop[0], line, seq[seq.indexOf(loop[0]) + 1]);
      if (nb >= 0) return { nb, ni: B[nb].one ?? this.facing(a, nb), seqDir: 1, terminal: false };
    }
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
    if (ahead(nb) < 0 && A.run[1 - i] === -A.run[i]) {
      // The next station lies behind this train (the end of the built line, or boarded facing
      // out of it): it runs out past the platform, turns back, and comes in to the other face.
      return { nb: a, ni: 1 - i, seqDir: dir, terminal: true };
    }
    return { nb, ni: B[nb].one ?? this.facing(a, nb), seqDir: dir, terminal };
  }

  /** The track at box b that a train from box a comes in on. */
  private facing(a: number, b: number) {
    const B = this.boxes(), A = B[a], N = B[b];
    const d = (N.cx - A.cx) * Math.sin(N.yaw) + (N.cz - A.cz) * Math.cos(N.yaw) >= 0 ? 1 : -1;
    return N.run[0] === d ? 0 : 1;
  }

  private nameOf(b: number) {
    return this.boxes()[b]?.name ?? '';
  }

  // ------------------------------------------------------------------ on the map

  /** How far the player's car is ahead of the train's middle, along the way it runs at box b, track i. */
  private carOff(b: StopBox, i: number) {
    return carArc(b, i, this.carIndex(b, i)) * b.run[i];
  }

  /** The runs of the current hop: along the line's track, or out past the end and back. */
  private buildLegs() {
    const h = this.hop;
    this.legs = [];
    this.legI = 0;
    this.dwell = 0;
    if (!h) return;
    if (this.net === undefined) {
      const r = this.rails();
      this.net = r && r.length ? new RailNet(r, this.tracks()) : null;
    }
    const B = this.boxes(), A = B[this.box], i = this.track, N = B[h.nb], j = h.ni;
    const off = this.carOff(A, i);
    if (h.nb === this.box) {
      // Out past the platform's end, braked to a stand, and back over the crossover to the
      // other face (where both faces' trains run the same way, back in along that one).
      const far = TURN + A.ncar * 10 + 60;
      const out = straightPath(A, i, A.hz + 200, far);
      const back = A.run[j] === -A.run[i] ? crossBackPath(A, i, j, TURN, far) : straightPath(A, j, far, A.hz + 200);
      const sBack = A.run[j] === -A.run[i] ? back.sA : back.sA - TURN;
      this.legs.push({ hp: out, sFrom: out.sA + RUN, sTo: out.sA + TURN, vFrom: V, vTo: 0, offFrom: off, offTo: off });
      this.legs.push({ hp: back, sFrom: sBack, sTo: back.sB - RUN, vFrom: 0, vTo: V, offFrom: -off, offTo: -off });
      return;
    }
    const hp = hopPath(this.net ?? null, A, i, N, j);
    if (hp.path.fallback) console.warn(`[metro] no track between ${A.name} and ${N.name} (line ${A.line}) on the loaded map: a smooth curve stands in`);
    this.legs.push({ hp, sFrom: hp.sA + RUN, sTo: Math.max(hp.sA + RUN + 1, hp.sB - RUN), vFrom: V, vTo: V, offFrom: off, offTo: this.carOff(N, j) });
  }

  /** The player's car's middle on the current leg (s of the path), mid-run. */
  private legCarS() {
    const l = this.legs[this.legI];
    const f = Math.max(0, Math.min(1, (this.s - l.sFrom) / Math.max(1, l.sTo - l.sFrom)));
    return this.s + l.offFrom + (l.offTo - l.offFrom) * f;
  }

  /** Where the player's car stands at box b on track i with the train's middle at local z. */
  private boxPose(b: number, i: number, z: number) {
    this.carPose(b, i, this.carIndex(this.boxes()[b], i), z);
  }

  /** Where car c stands at box b on track i with the train's middle at local z. */
  private carPose(b: number, i: number, c: number, z: number) {
    const s = this.boxes()[b];
    // (spaced along the platform's doors, which may stand in a curve)
    const [x, wz, yaw] = chordAt(s, trackX(s, i), doorX(s, i), carZ(s, z, c));
    const p = this.pose;
    p.x = x;
    p.z = wz;
    p.y = s.y0;
    p.yaw = yaw + (s.run[i] > 0 ? 0 : Math.PI);
    p.grade = 0;
  }

  /** From the pose: the car's place (poseM), room to world (toW), world to car frame (fromW). */
  private setFrame() {
    const P = this.pose, t = this.tmpM, m = this.poseM;
    m.makeTranslation(P.x, P.y, P.z);
    m.multiply(t.makeRotationY(P.yaw));
    m.multiply(t.makeRotationX(-Math.atan(P.grade)));
    this.car.group.matrix.copy(m);
    this.car.group.matrixWorldNeedsUpdate = true;
    this.toW.copy(m).multiply(t.makeTranslation(-RIDE_X, -this.fy, -RIDE_Z));
    this.fromW.copy(m).invert();
  }

  /** Heading of the car on the map (0 when not riding): add to headings in the car's frame. */
  get yawOff() {
    return this.inside ? this.pose.yaw : 0;
  }

  /** A point in the car's room (world x, z there) to where it is on the map. */
  world(x: number, z: number): [number, number] {
    const P = this.pose, c = Math.cos(P.yaw), n = Math.sin(P.yaw);
    const lx = x - RIDE_X, lz = z - RIDE_Z;
    return [P.x + lx * c + lz * n, P.z - lx * n + lz * c];
  }

  private sideWord(side: number) {
    return side > 0 ? '왼쪽' : '오른쪽';
  }

  private dressStation(b: number) {
    const B = this.boxes()[b];
    const L = LINES[this.line] ?? LINES[2];
    const look = { board: this.station.nameBoard(b), color: B.color, side: B.side, hz: B.hz, ncar: B.ncar };
    const line = { color: L.color, stops: seqOf(this.line, B.name).length ? seqOf(this.line, B.name) : [B.name], here: B.name };
    this.car.setStation(look, line);
    this.dressed2 = () => this.next?.setStation(look, line);
    this.dressed2();
  }
  private dressed2: (() => void) | null = null;

  // ------------------------------------------------------------------ the car on a platform

  /** Show car c of box b's train on track i with its inside (another car: other people in it). */
  private attach(b: number, i: number, c: number) {
    const a = this.att;
    if (a && a.b === b && a.i === i && a.c === c) return;
    const B = this.boxes()[b];
    this.att = { b, i, c };
    this.watchT = -1;
    this.fill();
    this.waits = [];
    this.prevOff = null;
    let sh = this.shells.get(B.band);
    if (!sh) this.shells.set(B.band, (sh = carShell(B.band)));
    if (sh !== this.shell) {
      if (this.shell) this.car.group.remove(this.shell);
      this.car.group.add(sh);
      this.shell = sh;
    }
    this.car.group.visible = true;
    this.car.setWorldTunnel(true);
    this.line = B.line;
    this.dressStation(b);
    this.station.hideCar(b, i, c);
    const L = LINES[B.line] ?? LINES[2];
    this.car.setLED(`${L.ko}  ${this.label(b, i)}`);
  }

  private detach() {
    if (!this.att) return;
    this.att = null;
    this.dropNext();
    this.car.group.visible = false;
    this.station.hideCar(-1, -1, -1);
    this.movers = [];
    this.waits = [];
    this.stands = [];
    this.seats.fill(0);
  }

  /** On foot in a station: the train car nearest the player (world position) is the one shown. */
  private watch(px: number, py: number, pz: number) {
    const B = this.boxes();
    const a = this.att;
    // A train on the move keeps the car it showed (people do not swap seats as it rolls by).
    if (a) {
      const st = this.station.train(a.b, a.i);
      if (st.z !== null && (st.t < ARRIVE || st.t >= LEAVE0) && Math.abs(py - B[a.b].y0) < 1.6) return;
    }
    let best: [number, number, number] | null = null, bs = 30;
    for (let b = 0; b < B.length; b++) {
      const s = B[b];
      if (Math.abs(py - s.y0) > 1.6) continue;
      const [lx, lz] = toLocal(s, px, pz);
      if (Math.abs(lx) > s.hx + 2 || Math.abs(lz) > s.hz + 10) continue;
      for (let i = 0; i < 2; i++) {
        const st = this.station.train(b, i);
        if (st.z === null) continue;
        const across = Math.abs(lx - trackX(s, i)), at = doorS(s, doorX(s, i), lz);
        if (across > 10) continue;
        const c = Math.max(0, Math.min(s.ncar - 1, Math.floor((at - (st.z - s.ncar * 10)) / 20)));
        let d = Math.hypot(across, at - carZ(s, st.z, c)) - (st.door > 0.05 ? 4 : 0);
        if (a && a.b === b && a.i === i && a.c === c) d -= 3;
        if (d < bs) (bs = d), (best = [b, i, c]);
      }
    }
    if (best) this.attach(best[0], best[1], best[2]);
    else this.detach();
  }

  /** The car shown on a platform with the player outside it: it stands, opens, shuts and leaves with its train. */
  private standing(dt: number) {
    const a = this.att!, s = this.boxes()[a.b];
    const st = this.station.train(a.b, a.i);
    if (st.z === null) return this.detach();
    this.carPose(a.b, a.i, a.c, st.z);
    this.setFrame();
    const side = this.platSide(s, a.i);
    const off = -carZ(s, st.z, a.c) * s.run[a.i];
    this.speed = this.prevOff !== null ? Math.abs(off - this.prevOff) / Math.max(dt, 1e-3) : 0;
    this.prevOff = off;
    this.car.platSide = side;
    this.car.platOff = off;
    this.car.setDoors(side, st.door);
    this.car.update(dt, this.speed);
    this.car.plat.visible = false;
    // Its doors opening and shutting as the player watches from the platform: some get off (the
    // station's own walkers are the ones who get on, sim/commuters.ts).
    const t0 = this.watchT, t = st.t;
    this.watchT = t;
    if (t0 >= 0 && t >= t0 && t - t0 < 5) {
      if (t0 < OPEN1 - 2 && t >= OPEN1 - 2) {
        this.waits = [];
        this.turnover(side, true);
      }
      if (t0 < CLOSE0 && t >= CLOSE0) this.doorsShut();
    }
    this.moveAll(dt, side);
  }

  /** Where box b's train on track i heads: the way along LINE_SEQ and the next built station (announcements). */
  heading(b: number, i: number) {
    const h = this.hopFrom(b, i, this.boxes()[b].line);
    return { dir: h.seqDir, next: h.nb === b ? '' : this.nameOf(h.nb) };
  }

  /** Where box b's train on track i goes, as the boards say it ('신촌 방면', '회차'). */
  label(b: number, i: number) {
    const h = this.hopFrom(b, i, this.boxes()[b].line);
    return h.nb === b ? '회차' : `${this.nameOf(h.nb)} 방면`;
  }

  /** The car shown (debug, tests): box, track, car, platform side, and per door a point on the platform 0.9 m out from the screen doors and the doorway's middle (world). */
  shown() {
    const a = this.att;
    if (!a) return null;
    const side = this.car.platSide;
    const doors = DOOR_Z.map((d) => {
      const o = this.wv.set(side * (EDGE + 0.9), 0, d).applyMatrix4(this.poseM);
      const x = o.x, z = o.z;
      const m = this.wv.set(side * CAR_HW, 0, d).applyMatrix4(this.poseM);
      return { x, z, cx: m.x, cz: m.z };
    });
    return { ...a, side, doors, inside: this.inside, yaw: this.pose.yaw };
  }

  /**
   * Debug (tests walk the way a player would): where to head for the nearest door of the car
   * shown. Outside: its doorway (world). Inside: the aisle opposite it, then out past it onto the
   * platform (room coordinates).
   */
  doorAim(px: number, pz: number): [number, number] | null {
    if (!this.att) return null;
    const side = this.car.platSide;
    if (this.inside) {
      const lx = px - RIDE_X, lz = pz - RIDE_Z, d = nearDoor(lz);
      if (Math.abs(lz - d) > 0.15 && side * lx < CAR_HW - 0.2) return [RIDE_X + side * Math.min(side * lx, 0.3), RIDE_Z + d];
      return [RIDE_X + side * (EDGE + 1.5), RIDE_Z + d];
    }
    const q = this.wv.set(px, 0, pz).applyMatrix4(this.fromW);
    const o = this.wv.set(0, 0, nearDoor(q.z)).applyMatrix4(this.poseM);
    return [o.x, o.z];
  }

  // ------------------------------------------------------------------ through the doors

  /** Now in car c of box b's train on track i (standing at its platform). */
  private enter(b: number, i: number, c: number) {
    const B = this.boxes()[b];
    this.box = b;
    this.track = i;
    this.line = B.line;
    this.pf = B.run[i] > 0 ? B.ncar - 1 - c : c;
    this.hop = this.hopFrom(b, i, this.line);
    this.seqDir = this.hop.seqDir;
    this.phase = 'station';
    this.arr = null;
    this.buildLegs();
    const st = this.station.train(b, i);
    this.prevT = st.t;
    this.boardedAt = b;
    this.openedAt = b;
    this.closedAt = -1;
    this.toldNext = false;
    this.cuedNext = false;
    this.inside = true;
    this.shove = 0;
    this.others.clear();
    this.passes = 0;
    this.trainNo = 1 + Math.floor(this.rnd() * 49);
    this.endHops = 0;
    this.cues.push({ k: 'board' });
    this.car.platSide = this.platSide(B, i);
    this.dressed = b;
    const L = LINES[this.line] ?? LINES[2];
    const to = this.hop.nb === b ? '이 열차는 회차합니다' : `${this.nameOf(this.hop.nb)} 방면 열차`;
    this.toasts.push(`${L.ko} · ${to} · 빈자리에서 E: 앉기 · 문이 열려 있을 때 걸어 나가면 내립니다`);
  }

  /** Out of the train wherever it is (play/testmode.ts puts the player elsewhere next). */
  eject() {
    if (this.inside) this.leave();
  }

  /** Out on the platform: the car stays shown, with its people, until its train has gone. */
  private leave() {
    this.release();
    this.inside = false;
    this.dropNext();
    this.shove = 0;
    this.cues.push({ k: 'alight' });
    this.heroSeat = -1;
    this.tunnel.clear();
    this.legs = [];
    this.arr = null;
    this.att = { b: this.box, i: this.track, c: this.carIndex(this.boxes()[this.box], this.track) };
  }

  /**
   * After the core's step and the car's walls (each frame on foot): take the player into the car's
   * frame as they step in through an open door, hand them back to the station as they step out,
   * and move them clear of the doors as they shut. pv: the core's player (x, y, z, heading,
   * speed); camYaw, setYaw: the camera's heading, mapped across with the player.
   */
  handover(game: Body, pv: Float32Array, camYaw: number, setYaw: (y: number) => void, dt: number) {
    if (this.trans) return;
    const a = this.att;
    if (!this.inside) {
      if (!a) return;
      const s = this.boxes()[a.b], st = this.station.train(a.b, a.i);
      if (st.z === null || st.door < 0.7 || st.t >= CLOSE0 - 0.3 || Math.abs(pv[1] - s.y0) > 0.6) return;
      this.carPose(a.b, a.i, a.c, st.z);
      this.setFrame();
      const q = this.wv.set(pv[0], pv[1], pv[2]).applyMatrix4(this.fromW);
      const side = this.platSide(s, a.i), sx = side * q.x;
      if (sx > BOARD_X || sx < BODY_HW || Math.abs(q.z - nearDoor(q.z)) > 0.45) return;
      const x = RIDE_X + q.x, z = RIDE_Z + q.z, yaw = this.pose.yaw;
      this.enter(a.b, a.i, a.c);
      game.spawn(x, z);
      game.place_player(x, z, pv[3] - yaw, pv[4]);
      game.turn_player(-yaw);
      setYaw(camYaw - yaw);
      return;
    }
    if (this.phase !== 'station') {
      this.shove = 0;
      return;
    }
    const s = this.boxes()[this.box], st = this.station.train(this.box, this.track);
    const side = this.car.platSide;
    let lx = pv[0] - RIDE_X, lz = pv[2] - RIDE_Z;
    const d = nearDoor(lz);
    let sx = side * lx;
    // The doors shutting with the player in the doorway: out onto the platform if they are
    // mostly out already, else in; never left between the car and the screen doors.
    const shutting = st.t >= CLOSE0 - 0.2 && st.t < LEAVE1;
    if (shutting && (this.shove || (sx > CAR_HW - 0.12 && Math.abs(lz - d) < 0.7))) {
      if (!this.shove) this.shove = sx > 1.75 ? 1 : -1;
      const to = this.shove > 0 ? EXIT_X + 0.1 : CAR_HW - 0.3;
      if (Math.abs(to - sx) > 1e-3) {
        sx += Math.sign(to - sx) * Math.min(Math.abs(to - sx), 1.8 * dt);
        if (this.shove < 0) lz = d + Math.max(-(DOOR_HW - 0.27), Math.min(DOOR_HW - 0.27, lz - d));
        lx = side * sx;
        game.place_player(RIDE_X + lx, RIDE_Z + lz, pv[3], pv[4]);
      } else if (this.shove < 0) this.shove = 0;
    } else if (!shutting) this.shove = 0;
    if (st.z === null) return;
    if (sx > EXIT_X || (sx > EDGE + 0.22 && Math.abs(lz - d) > 0.55)) {
      const q = this.wv.set(RIDE_X + lx, pv[1], RIDE_Z + lz).applyMatrix4(this.toW);
      if (!game.place_under(q.x, q.z, s.y0)) return;
      const yaw = this.pose.yaw;
      game.place_player(q.x, q.z, pv[3] + yaw, pv[4]);
      game.turn_player(yaw);
      setYaw(camYaw + yaw);
      this.leave();
    }
  }

  /** The doors stand open far enough to pass (inside, at a station), or are shutting on the player. */
  private doorway() {
    if (this.phase !== 'station') return false;
    if (this.shove) return true;
    const st = this.station.train(this.box, this.track);
    return st.z !== null && st.door > 0.7 && st.t < CLOSE0 - 0.2;
  }

  private go(act: () => void) {
    this.trans = { t: 0, done: false, act };
  }

  // ------------------------------------------------------------------ passengers

  private newSeed() {
    return 0.001 + this.rnd() * 0.998;
  }

  /** How full this line's trains are now, percent of the rated load. */
  pct(line = this.line) {
    return this.crowdPct ?? congestion(line, this.hour, this.day);
  }

  /** Seated and standing for the car `pf` places back from the front. */
  private want(pf: number) {
    return load(this.pct() * carShare(Math.max(0, pf), this.att ? this.ncarNow() : 10, this.trainNo), SEATS.length, CRUSH.length - 6);
  }

  /** Everyone in a car: which seats are taken, and where people stand (`keep`: places already taken). */
  private crowd(pf: number, seats: Float64Array, keep: number[] = []): Stand[] {
    const w = this.want(pf), stands: Stand[] = [];
    const occ = w.seated / SEATS.length;
    for (let s = 0; s < SEATS.length; s++) seats[s] = this.rnd() < occ ? this.newSeed() : 0;
    if (w.standing > PACKED) {
      // Packed: the close-set places, a random share of them.
      const free = CRUSH.filter(([x, z]) => !close(keep, x, z, 0.36));
      for (let k = 0; k < w.standing && free.length; k++) {
        const j = Math.floor(this.rnd() * free.length);
        stands.push(this.crushSpot(free[j]));
        free[j] = free[free.length - 1];
        free.pop();
      }
      return stands;
    }
    const taken = [...keep];
    for (let k = 0; k < w.standing; k++) {
      const j = car_pick_slot(taken, 0.55, this.rnd());
      if (j < 0) break;
      const p = this.slot(j);
      stands.push(p);
      taken.push(p.x, p.z);
    }
    return stands;
  }

  /** Seats and standing room filled for the hour. */
  private fill() {
    this.movers = [];
    this.readied = false;
    this.nearStop = false;
    this.stands = this.crowd(this.att?.c ?? this.pf, this.seats, this.hero && this.inside ? [...this.hero] : []);
  }

  /** So full that people stand body to body, and make way instead of blocking it. */
  private get packed() {
    return this.stands.length > PACKED;
  }

  /** Someone at one of the close-set places: turned across the car like the rest, or to the door. */
  private crushSpot(c: readonly [number, number]): Stand {
    const x = c[0] + (this.rnd() - 0.5) * 0.05, z = c[1] + (this.rnd() - 0.5) * 0.05;
    const side = Math.abs(x) > 0.15 ? Math.sign(x) : this.rnd() < 0.5 ? -1 : 1;
    return { x, z, yaw: side * Math.PI * 0.5 * (this.rnd() < 0.82 ? 1 : -1) + (this.rnd() - 0.5) * 0.7, seed: this.newSeed(), vest: Math.abs(x) > 0.75 };
  }

  /** Where people are or are going in the car (car frame): standing, walking to a place, the player. */
  private takenPoints(skip?: Stand) {
    const t: number[] = [];
    for (const p of this.stands) if (p !== skip) t.push(p.x, p.z);
    for (const m of this.movers) {
      const end = m.inside?.[m.inside.length - 1] ?? (!m.plat && m.then === 'stand' ? m.path[m.path.length - 1] : undefined);
      if (end) t.push(end[0], end[1]);
      else if (!m.plat) t.push(m.w.x, m.w.z);
    }
    if (this.hero) t.push(this.hero[0], this.hero[1]);
    return t;
  }

  /** A standing place from the car's slot list (core: kta_core::folk::car_slots). */
  private slot(k: number): Stand {
    this.slots ??= Float32Array.from(car_slots());
    const S = this.slots;
    // Facing across the car with a little turn of their own.
    return { x: S[k * 3], z: S[k * 3 + 1], yaw: S[k * 3 + 2] + (this.rnd() - 0.5) * 0.5, seed: this.newSeed(), vest: Math.abs(S[k * 3]) > 1 };
  }

  /**
   * A free standing place: beside a door, in front of the benches under the straps, or down the
   * middle when it is full; never within 0.55 m of anyone standing, walking to a place, or the
   * player, never in front of a seated passenger's knees. Null when the car is full. `near`: the
   * free place nearest that point instead.
   */
  private standSpot(near?: [number, number]): Stand | null {
    const taken = this.takenPoints();
    if (this.packed) {
      // Room for one more among those standing close: the free place nearest, or any.
      const free = CRUSH.filter(([x, z]) => !close(taken, x, z, 0.33));
      if (!free.length) return null;
      const at = near ? free.reduce((a, b) => (Math.hypot(b[0] - near[0], b[1] - near[1]) < Math.hypot(a[0] - near[0], a[1] - near[1]) ? b : a)) : free[Math.floor(this.rnd() * free.length)];
      return this.crushSpot(at);
    }
    const k = near ? car_nearest_slot(taken, 0.55, near[0], near[1]) : car_pick_slot(taken, 0.55, this.rnd());
    return k < 0 ? null : this.slot(k);
  }

  /** People waiting at the screen doors of the platform outside (platform frame). */
  private waitersFor(b: number) {
    const B = this.boxes()[b];
    this.waits = [];
    if (!this.serving) return;
    // Two lines at every door, either side of the opening, as deep as the hour makes them. At the
    // doors of the player's own car as many as will fill it again once those getting off are out.
    const pct = this.pct(), own = this.carIndex(B, this.track);
    const w = this.want(this.pf), here = this.stands.length + this.seats.reduce((n, q) => n + (q > 0 ? 1 : 0), 0);
    const need = Math.max(2, w.seated + w.standing - here * (this.packed ? 1 - OFF_PACKED : 0.7));
    for (let c = 0; c < B.ncar; c++) {
      for (const d of DOOR_Z) {
        const mean = c === own ? need / 4 : (pct / 100) * 5.2;
        const n = Math.min(14, Math.floor(mean * (0.6 + 0.8 * this.rnd()) + this.rnd()));
        for (let k = 0; k < n; k++) {
          const s = k % 2 ? 1 : -1, row = k >> 1;
          this.waits.push({ x: PSD_X + 0.55 + row * 0.52 + this.rnd() * 0.12, z: (c + 0.5) * 20 - B.ncar * 10 + d + s * (0.78 + this.rnd() * 0.16 + (row > 3 ? 0.2 : 0)), yaw: -Math.PI / 2 + (this.rnd() - 0.5) * 0.5, seed: this.newSeed() });
        }
      }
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
  private turnover(side: number, watched = false) {
    const ending = !this.serving && this.endHops > 1;
    const packed = this.packed;
    // (out through each door in turn, the nearest first)
    const outAt = new Map<number, number>();
    const rec: StopRec = { name: this.nameOf(this.inside ? this.box : (this.att?.b ?? -1)), offPlan: 0, off: 0, handed: 0, onPlan: 0, on: 0 };
    this.stopRec = rec;
    this.stops.push(rec);
    if (this.stops.length > 50) this.stops.shift();
    const doorFor = (z: number) => DOOR_Z.reduce((a, d) => (Math.abs(d - z) < Math.abs(a - z) ? d : a), DOOR_Z[0]);
    const off = (x: number, z: number, seed: number, delay: number, ready = false) => {
      const w = this.walker(seed, x, z);
      if (!w) return;
      const dz = doorFor(z);
      const ax = Math.sign(x) * 0.45;
      // Ready by these doors: straight out; otherwise into the aisle first.
      const path: [number, number][] = ready && Math.sign(x) === side ? [[side * (CAR_HW + 0.35), dz]] : [[ax, z], [side * 0.5, dz + (this.rnd() - 0.5) * 0.4], [side * (CAR_HW + 0.35), dz]];
      this.movers.push(this.mover(w, { plat: false, then: 'gone', seat: -1, delay, path }));
      rec.offPlan++;
    };
    // Still on the way to the doors when they open: on out.
    for (let k = this.movers.length - 1; k >= 0; k--) {
      const m = this.movers[k];
      if (m.plat || !m.off || m.then !== 'stand') continue;
      this.movers.splice(k, 1);
      off(m.w.x, m.w.z, m.w.seed, 0.2);
    }
    // Those who stood up for this stop get off first; if nobody got ready (the train was boarded
    // here), a few get off straight from their places.
    const k = !watched && (this.boardedAt === this.box || this.readied) ? 0 : 1;
    this.readied = false;
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0 || (!ending && this.rnd() > OFF_SEATED * k)) continue;
      off(SEATS[s].side * 1.0, SEATS[s].z, this.seats[s], this.rnd() * 3 + (packed ? 5 : 0));
      this.seats[s] = 0;
    }
    const near0 = (p: Stand) => Math.hypot(side * CAR_HW - p.x, doorFor(p.z) - p.z);
    if (packed) this.stands.sort((a, b) => near0(a) - near0(b));
    this.stands = this.stands.filter((p) => {
      if (!p.off && !ending && this.rnd() > (packed ? OFF_PACKED : OFF_STANDING * k)) return true;
      let delay = p.off ? this.rnd() * 0.8 : this.rnd() * 2.5;
      if (packed) {
        const d = doorFor(p.z), n = outAt.get(d) ?? 0;
        outAt.set(d, n + 1);
        delay = 0.2 + n * 0.3 + this.rnd() * 0.2;
      }
      off(p.x, p.z, p.seed, delay, !!p.off);
      return false;
    });
    if (ending) return;
    const inAt = new Map<number, number>(), queue = Math.max(2.5, ...[...outAt.values()].map((n) => 1.2 + n * 0.3));
    const left: typeof this.waits = [];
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
      const m = this.mover(w, { plat: true, then: 'gone', seat: -1, delay: queue + (inAt.get(pzTo) ?? 0) * 0.32 + this.rnd() * (this.waits.length > 60 ? 0.4 : 4), path: [[PSD_X + 0.35, pzTo], [PSD_X - 0.2, pzTo]] });
      inAt.set(pzTo, (inAt.get(pzTo) ?? 0) + 1);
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
          const p = this.standSpot([side * 1.05, dzCar]);
          if (!p) {
            left.push(q); // full: they wait for the next train
            continue;
          }
          m.then = 'stand';
          m.face = p.yaw;
          m.inside = [[side * (CAR_HW - 0.4), dzCar], [p.x, p.z]];
        }
      }
      this.movers.push(m);
      if (m.inside) rec.onPlan++;
    }
    this.waits = left;
  }

  /**
   * The train is coming into a station whose doors open on `side`: some of those seated get up
   * and some standing move to the doors, ready to get off (they go first when the doors open).
   */
  private readyOff(side: number) {
    if (this.boardedAt === this.box && this.phase === 'station') return;
    this.readied = true;
    this.nearStop = true;
    const doorFor = (z: number) => DOOR_Z.reduce((a, d) => (Math.abs(d - z) < Math.abs(a - z) ? d : a), DOOR_Z[0]);
    const goTo = (w: Walker, from: [number, number], delay: number) => {
      const dz = doorFor(from[1]);
      const p = this.standSpot([side * 1.08, dz + (from[1] < dz ? -0.4 : 0.4)]);
      if (!p) return false;
      p.off = true;
      p.yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.movers.push(this.mover(w, { plat: false, then: 'stand', seat: -1, delay, off: true, face: p.yaw, path: [from, [Math.sign(p.x || side) * 0.4, (from[1] + p.z) / 2], [p.x, p.z]] }));
      return true;
    };
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0 || this.rnd() > OFF_SEATED) continue;
      const q = SEATS[s];
      const w = this.walker(this.seats[s], q.side * 0.9, q.z);
      if (!w) continue;
      w.yaw = q.side > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (goTo(w, [q.side * 0.9, q.z], 0.5 + this.rnd() * 6)) this.seats[s] = 0;
    }
    this.stands = this.stands.filter((p) => {
      // (packed in, only those by the doors turn to them; the rest push out as they open)
      if (this.rnd() > OFF_STANDING || (this.packed && !(p.vest && Math.sign(p.x) === side))) return true;
      // Already by these doors: just turn to them.
      if (p.vest && Math.sign(p.x) === side) {
        p.off = true;
        p.yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        return true;
      }
      const w = this.walker(p.seed, p.x, p.z);
      if (!w) return true;
      w.yaw = p.yaw;
      const keep = this.stands.indexOf(p);
      this.stands.splice(keep, 1);
      const ok = goTo(w, [p.x, p.z], 1 + this.rnd() * 5);
      this.stands.splice(keep, 0, p);
      return !ok;
    });
  }

  private moveAll(dt: number, side: number) {
    this.jostle(dt);
    this.folkT += dt;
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
          if (this.stopRec) this.stopRec.on++;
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
          if (this.stopRec) this.stopRec.off++;
          continue;
        }
        if (m.leaving) {
          // far down the platform: stand there until the train has pulled away
          w.v = 0;
          continue;
        }
        if (m.then === 'sit' && m.seat >= 0) {
          if (!this.seats[m.seat]) this.seats[m.seat] = w.seed;
          else {
            const p = this.standSpot([w.x, w.z]);
            this.stands.push(p ? { ...p, seed: w.seed } : { x: w.x, z: w.z, yaw: w.yaw, seed: w.seed });
          }
        } else if (m.then === 'stand') this.stands.push({ x: w.x, z: w.z, yaw: m.face ?? w.yaw, seed: w.seed, off: m.off, vest: Math.abs(w.x) > 1 });
        this.movers.splice(k, 1);
        continue;
      }
      const dx = tgt[0] - w.x, dz = tgt[1] - w.z, d = Math.hypot(dx, dz);
      const v = 1.25 + (w.seed * 37 % 1) * 0.25;
      if (d < 0.06) {
        m.path.shift();
        if (m.leaving && m.path.length === 1 && this.onAlight && this.car.platOff !== null) {
          // A step out onto the platform: the station's own walkers take them on, up to the street.
          const [cx, cz] = this.car.platToCar(w.x, w.z);
          const q = this.wv.set(cx, 0, cz).applyMatrix4(this.poseM);
          const yaw = (this.car.platSide < 0 ? w.yaw + Math.PI : w.yaw) + this.pose.yaw;
          if (this.onAlight(q.x, q.y, q.z, yaw, w)) {
            this.movers.splice(k, 1);
            if (this.stopRec) this.stopRec.handed++;
          }
        }
        continue;
      }
      const step = Math.min(d, v * dt);
      w.x += (dx / d) * step;
      w.z += (dz / d) * step;
      w.v = v;
      if (!m.plat) {
        // Round those standing (and the player), never through them: pushed out to 0.42 m,
        // sliding past on the side away from them.
        const keep = (ox: number, oz: number) => {
          const ex = w.x - ox, ez = w.z - oz, e = Math.hypot(ex, ez);
          if (e < 0.42 && e > 1e-4 && Math.hypot(tgt[0] - ox, tgt[1] - oz) > 0.3) {
            w.x = ox + (ex / e) * 0.42;
            w.z = oz + (ez / e) * 0.42;
          }
        };
        if (!this.packed) for (const p of this.stands) keep(p.x, p.z);
        if (this.hero) keep(this.hero[0], this.hero[1]);
        if (m.then === 'gone' && Math.abs(tgt[0]) > CAR_HW) {
          // The last leg, out through the open door: kept between its posts, not to the aisle
          // (the aisle's clamp stopped everyone at the threshold: nobody ever got off).
          const dz = nearDoor(w.z);
          if (Math.abs(w.x) > SEAT_X - 0.1) w.z = dz + Math.max(-(DOOR_HW - 0.22), Math.min(DOOR_HW - 0.22, w.z - dz));
        } else [w.x, w.z] = this.car.clamp(w.x, w.z, 0.2);
      }
      const want = Math.atan2(dx, dz);
      let e = want - w.yaw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      w.yaw += e * Math.min(1, dt * 8);
    }
    void side;
  }

  /** The doors have shut: anyone still on the platform stays there; anyone still in stays on. */
  private doorsShut() {
    this.nearStop = false;
    for (let k = this.movers.length - 1; k >= 0; k--) {
      const m = this.movers[k];
      if (m.plat && m.inside) {
        this.waits.push({ x: m.w.x, z: m.w.z, yaw: -Math.PI / 2, seed: m.w.seed });
        this.movers.splice(k, 1);
      } else if (!m.plat && m.then === 'gone') {
        // Missed it: back to the nearest free place to stand.
        this.movers.splice(k, 1);
        const p = this.standSpot([m.w.x, m.w.z]);
        if (p) this.movers.push(this.mover(m.w, { plat: false, then: 'stand', seat: -1, delay: 0.4, face: p.yaw, path: [[p.x, p.z]] }));
      }
    }
  }

  // ------------------------------------------------------------------ the run

  /** Each frame; px, py, pz: the player in the world (on foot, outside a car). */
  update(dt: number, px = 0, py = 0, pz = 0) {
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
    if (!this.inside) {
      if (!this.mouthsShown) this.station.mouths((this.mouthsShown = true));
      this.watch(px, py, pz);
      if (this.att) this.standing(dt);
      this.inK += (0 - this.inK) * Math.min(1, dt * 1.5);
      return;
    }
    // Riding through the black ends beyond the platforms.
    if (this.mouthsShown) this.station.mouths((this.mouthsShown = false));
    const B = this.boxes();
    const L = LINES[this.line] ?? LINES[2];
    let off: number | null = null;
    let side = this.car.platSide;
    if (this.phase === 'station') {
      const b = this.box, i = this.track, s = B[b];
      const st = this.station.train(b, i);
      side = this.platSide(s, i);
      // The day's service over: at its last stop it stands with its doors open till the player is off.
      if (!this.hands && !this.serving && this.endHops > 1 && st.t > CLOSE0 - 1.5 && st.t < CLOSE0) this.station.trainPhase(b, i, OPEN1 + 0.5);
      const c = this.carIndex(s, i);
      const t = st.t, t0 = this.prevT;
      const crossed = (m: number) => (t0 <= t ? t0 < m && t >= m : t0 < m || t >= m);
      if (st.z !== null) {
        off = -carZ(s, st.z, c) * s.run[i];
        this.boxPose(b, i, st.z);
      }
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
        // out of the platform's braking stretch: on along the line to the next station
        if (!this.hop) this.hop = this.hopFrom(b, i, this.line, this.seqDir);
        if (!this.legs.length) this.buildLegs();
        this.legI = 0;
        this.s = this.legs[0].sFrom;
        if (this.hands) {
          this.s += Math.max(0, this.hands.d - RUN);
          this.holdClock(false);
        } else this.v = V;
        this.dwell = 0;
        // (a rough figure for the debug panel: the length run at the mean speed)
        this.runLen = this.legs.reduce((a, l) => a + (l.sTo - l.sFrom) / ((V + V_MAX) / 2), 0);
        this.runT = 0;
        this.phase = 'run';
        this.passHeard = false;
        // Now and then a train the other way passes on the other track mid-run.
        const l = this.legs[0];
        if (this.legs.length === 1 && this.rnd() < 0.6) {
          const sm = l.sFrom + (l.sTo - l.sFrom) * (0.25 + 0.5 * this.rnd());
          this.passAt(sm + PASS_V * ((sm - l.sFrom) / ((V + V_MAX) / 2)));
        }
        this.waits = [];
        this.movers = this.movers.filter((m) => !m.plat);
        this.toldNext = false;
        this.cuedNext = false;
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
      }
      // The coming-in announcement: on the last leg, some 12 s before the platform's braking
      // stretch (about half a minute before the stop, as on the real lines).
      const lastLeg = this.legs[this.legs.length - 1];
      if (!this.cuedNext && this.runT > 2 && (!lastLeg || (this.legI >= this.legs.length - 1 && (lastLeg.sTo - this.s) / Math.max(this.v, 5) < 12))) {
        this.cuedNext = true;
        this.cues.push({ k: 'approach', name: B[h.nb].name, line: this.line, side: this.platSide(B[h.nb], h.ni), back: h.nb === this.box });
        if (h.nb !== this.box) this.readyOff(this.platSide(B[h.nb], h.ni));
      }
      // along the leg: line speed, braked to V for the platform's own braking stretch
      let arrive = false;
      const leg = this.legs[this.legI];
      if (this.dwell > 0) {
        // stood at the turn-back: the driver changes ends
        this.v = 0;
        this.dwell -= dt;
        if (this.dwell <= 0 && !this.trans) {
          this.dwell = -1;
          this.go(() => {
            const A = B[this.box];
            if (this.hands) return this.changeEnds(A.ncar);
            this.pf = Math.max(0, A.ncar - 1 - this.pf);
            // the driver at the other end: the cars count from the other end now
            this.others = new Map([...this.others].map(([k, v]) => [A.ncar - 1 - k, v]));
            this.legI++;
            this.s = this.legs[this.legI].sFrom;
            this.dwell = 0;
          });
        } else if (this.dwell <= 0) this.dwell = 0.01;
      } else if (this.dwell < 0) this.v = 0;
      else if (leg) {
        // (driven: as he drives it, but braked for him before the end of the line)
        if (!this.hands) this.v = legSpeed(leg, this.s);
        else if (leg.vTo === 0) this.v = Math.min(this.v, Math.max(0.6, Math.sqrt(2 * ACC * Math.max(0, leg.sTo - this.s))));
        this.s = Math.min(leg.sTo, this.s + this.v * dt);
        // (driven: stopped just short of the turn-back's end is there too)
        if (this.s >= leg.sTo - 1e-3 || (this.hands && leg.vTo === 0 && this.v === 0 && leg.sTo - this.s < 3)) {
          if (this.legI + 1 < this.legs.length) {
            this.dwell = 5;
            this.v = 0;
            this.toasts.push('회차 중입니다. 잠시 후 반대 방향으로 출발합니다.');
          } else arrive = true;
        }
      } else arrive = true;
      if (!arrive) {
        // a platform beside the car mid-run (pulling out of one, or coming in to the next):
        // shown outside, where the tunnel stays open for it
        const l = this.legs[this.legI];
        if (l) {
          const sc = this.legCarS();
          const near: [number, number, number][] = [];
          if (this.legI === 0) near.push([this.box, this.track, l.hp.sA - B[this.box].stopZ * B[this.box].run[this.track]]);
          if (this.legI === this.legs.length - 1) near.push([h.nb, h.ni, l.hp.sB - B[h.nb].stopZ * B[h.nb].run[h.ni]]);
          let best: [number, number, number] | null = null;
          for (const q of near) if (Math.abs(q[2] - sc) < B[q[0]].hz + 141 && (!best || Math.abs(q[2] - sc) < Math.abs(best[2] - sc))) best = q;
          if (best) {
            if (this.dressed !== best[0]) {
              this.dressed = best[0];
              this.dressStation(best[0]);
            }
            side = this.platSide(B[best[0]], best[1]);
            off = best[2] - sc;
          }
        }
      }
      if (arrive) {
        // braking in alongside the next platform: that box's train is this one
        const nb = h.nb, ni = h.ni;
        this.station.trainPhase(nb, ni, 0);
        if (this.hands) {
          Object.assign(this.hands, { d: -RUN, doors: 'shut', served: false });
          this.hands.hold = [nb, ni];
          this.station.trainHold(nb, ni, true);
        }
        this.box = nb;
        this.track = ni;
        this.phase = 'station';
        this.prevT = 0;
        this.openedAt = -1;
        this.closedAt = -1;
        this.boardedAt = -1;
        this.seqDir = h.seqDir;
        this.hop = this.hopFrom(nb, ni, this.line, this.seqDir);
        this.arr = this.legs[this.legs.length - 1] ?? null;
        this.buildLegs();
        if (!this.serving) {
          this.endHops++;
          this.toasts.push(this.endHops > 1 ? '오늘 운행을 마치는 열차입니다 · 모두 내려 주세요' : '이 열차는 다음 역까지만 운행합니다');
        }
        if (this.dressed !== nb) this.dressStation(nb);
        this.dressed = nb;
        const s = B[nb];
        side = this.platSide(s, ni);
        this.car.platSide = side;
        this.waitersFor(nb);
        const st = this.station.train(nb, ni);
        off = st.z === null ? null : -carZ(s, st.z, this.carIndex(s, ni)) * s.run[ni];
        if (st.z !== null) this.boxPose(nb, ni, st.z);
        this.prevOff = off;
        this.sounds.push('trainIn');
      }
    }
    // where the car is on the line, and the tunnel round it
    // (in a station the train's place comes from its timetable: braking in along the run that
    // brought it, pulling out along the next one; both are the platform track in the box)
    let tunnelS = 0;
    let tp: Path | null = null;
    if (this.phase === 'run') {
      const l = this.legs[this.legI];
      if (l) {
        tunnelS = this.legCarS();
        tp = l.hp.path;
      }
    } else {
      const sb = B[this.box], st = this.station.train(this.box, this.track);
      const dz = ((st.z ?? sb.stopZ) - sb.stopZ) * sb.run[this.track];
      if (this.arr && st.t < ARRIVE + 1) {
        tp = this.arr.hp.path;
        tunnelS = this.arr.hp.sB + dz + this.arr.offTo;
      } else if (this.legs[0]) {
        this.arr = null;
        tp = this.legs[0].hp.path;
        tunnelS = this.legs[0].hp.sA + dz + this.carOff(sb, this.track);
      }
    }
    if (tp) carPoseAt(tp, tunnelS, this.pose);
    this.setFrame();
    this.tunnel.setPath(tp);
    this.at = tp ? { p: tp, s: tunnelS } : null;
    this.tunnel.update(tunnelS, IDENT, this.busy);
    this.tunnel.stepPasser(dt, tunnelS);
    const pa = this.tunnel.passerAt;
    if (pa !== null && !this.passHeard && Math.abs(pa - tunnelS) < 140) {
      this.passHeard = true;
      this.sounds.push('trainIn');
    }
    // speed past the windows
    if (this.phase === 'run' || this.hands) this.speed = this.v;
    else if (off !== null && this.prevOff !== null) this.speed = Math.abs(off - this.prevOff) / Math.max(dt, 1e-3);
    else this.speed = 0;
    this.prevOff = off;
    this.car.platSide = side;
    this.car.platOff = off;
    this.car.update(dt, this.speed);
    // the real station stands outside: the car's own stand-in platform stays hidden
    this.car.plat.visible = false;
    this.moveAll(dt, side);
    {
      const c = this.carIndex(B[this.box], this.track);
      this.att = { b: this.box, i: this.track, c };
      const c2 = this.nextEnd && this.nextShown() ? this.carIndex(B[this.box], this.track) + (B[this.box].run[this.track] > 0 ? this.nextEnd : -this.nextEnd) : -1;
      if (this.phase === 'station') this.station.hideCar(this.box, this.track, c, c2);
      else this.station.hideCar(-1, -1, -1);
      this.gangway(dt, tp, tunnelS, side);
      // the car's own light once its doors are shut (the station's while they stand open)
      const st = this.station.train(this.box, this.track);
      const want = this.phase === 'station' && st.door > 0.25 ? 0 : 1;
      this.inK += (want - this.inK) * Math.min(1, dt * 1.5);
    }
    // speeding up and braking: the seated sway a little (eased: no jolt on a single frame)
    {
      // (a frame whose speed was not measured, a car passed through, gives a spike: ignored)
      const acc = dt > 1e-4 ? (this.speed - this.lastSpeed) / dt : 0;
      this.lastSpeed = this.speed;
      const want = Math.abs(acc) > 3 ? this.lurch : Math.max(-0.05, Math.min(0.05, -acc * 0.05));
      this.lurch += (want - this.lurch) * Math.min(1, dt * 2.5);
    }
    // sway with speed, a jolt over the joints
    this.swayT += dt * (0.6 + this.speed * 0.08);
    const k = Math.min(1, this.speed / V);
    this.sway = k * (0.006 * Math.sin(this.swayT * 1.7) + 0.003 * Math.sin(this.swayT * 4.3 + 1.1));
  }

  // ------------------------------------------------------------------ through the cars

  /** Cars of the player's train (0 when not riding). */
  private ncarNow() {
    return this.inside ? (this.boxes()[this.box]?.ncar ?? 0) : 0;
  }

  /** Whether there is a car coupled at end e of the player's car (not the driver's cab). */
  private coupled(e: number) {
    const q = this.pf - e;
    return q >= 0 && q < this.ncarNow();
  }

  private nextShown() {
    return !!this.next && this.next.group.visible;
  }

  /** The through-door at end e stands open and leads to a car the player may go into now. */
  private passable(e: number) {
    return this.inside && this.heroSeat < 0 && this.coupled(e) && this.car.gangOpen[e > 0 ? 1 : 0] > 0.75 && this.canPass();
  }

  /** The car number over the through-door (line, train, car counted from the front: 2 07 3). */
  private plateOf(pf: number) {
    return `${this.line % 10}${String(this.trainNo).padStart(2, '0')}${(pf + 1) % 10}`;
  }

  /** People for a car not walked into yet on this ride (as `fill` does for the player's). */
  private makeFolk(pf: number) {
    const seats = new Float64Array(SEATS.length);
    return { seats, stands: this.crowd(pf, seats) };
  }

  private folkOf(pf: number) {
    let o = this.others.get(pf);
    if (!o) this.others.set(pf, (o = this.makeFolk(pf)));
    return o;
  }

  // ------------------------------------------------------------------ at the controls

  /** In the first car: its front end is the driver's cab. */
  get front() {
    return this.inside && this.pf === 0;
  }

  /** The cab is drawn ahead of the car (render/drivecab.ts): the painted end behind its door goes. */
  private cabShown = false;
  showCab(room: THREE.Object3D | null, on: boolean) {
    if (room && !room.parent) this.car.group.add(room);
    if (room) room.visible = on;
    this.cabShown = Trains.openCab = on;
  }

  /** Whether the train is out of its driver's hands. */
  get taken() {
    return this.hands !== null;
  }

  /** The train is taken: from here it goes as `lever` says (sim/drivecab.ts), at the speed it has. */
  take() {
    if (!this.inside || this.hands) return;
    const h: Hands = (this.hands = { at: false, lever: -1, d: 0, doors: 'shut', served: false, hold: null });
    if (this.phase === 'run') return;
    const s = this.boxes()[this.box], st = this.station.train(this.box, this.track);
    h.d = st.z === null ? RUN : (st.z - s.stopZ) * s.run[this.track];
    this.v = st.t < ARRIVE ? V * (1 - st.t / ARRIVE) : st.t > LEAVE0 ? (V * (st.t - LEAVE0)) / (LEAVE1 - LEAVE0) : 0;
    if (st.t >= OPEN0 && st.t < CLOSE1) h.doors = 'open';
    h.served = st.t >= OPEN0;
    h.hold = [this.box, this.track];
    this.holdClock(h.doors === 'shut');
  }

  /** Someone at the controls or nobody (the train brakes by itself to a stand); the lever -1..1. */
  control(at: boolean, lever: number) {
    if (this.hands) (this.hands.at = at), (this.hands.lever = at ? lever : -1);
  }

  private holdClock(on: boolean) {
    const h = this.hands?.hold;
    if (h) this.station.trainHold(h[0], h[1], on);
    if (!on && this.phase === 'run' && this.hands) this.hands.hold = null;
  }

  /** The railway has its train back: its timetable runs on. */
  private release() {
    if (!this.hands) return;
    this.holdClock(false);
    this.hands = null;
    this.pin = null;
    this.cabOpen = 0;
    this.showCab(null, false);
  }

  /** The doors, from the cab: open at a platform, standing at the mark; or shut. Why not, else ''. */
  doorsCmd(): string {
    const h = this.hands;
    if (!h) return '';
    if (h.doors === 'open') {
      const [b, i] = h.hold!;
      if (this.station.train(b, i).t < OPEN1) return '';
      this.closedAt = -1;
      this.station.trainPhase(b, i, CLOSE0 - 0.02);
      this.prevT = CLOSE0 - 0.02;
      this.holdClock(false);
      return '';
    }
    if (this.v > 0.05) return '열차가 서야 문을 열 수 있습니다';
    if (this.phase !== 'station') return '승강장이 아닙니다';
    if (Math.abs(h.d) > NEAR_MARK) return h.d < 0 ? `정차 위치까지 ${Math.ceil(-h.d)} m 남았습니다` : '정차 위치를 지나쳐 문을 열 수 없습니다';
    h.doors = 'opening';
    return '';
  }

  /** What the cab's display and the HUD show. */
  driveInfo() {
    const h = this.hands, B = this.boxes();
    if (!h) return null;
    const run = this.phase === 'run', leg = this.legs[this.legI], last = this.legs[this.legs.length - 1];
    let to = 0, name = '';
    if (run && leg && last) {
      to = leg.sTo - this.s + (leg === last ? RUN : 0);
      name = leg === last ? B[this.hop!.nb].name : '회차선';
    } else if (h.d <= NEAR_MARK) {
      to = -h.d;
      name = B[this.box].name;
    } else if (this.hop) {
      to = RUN - h.d + this.legs.reduce((a, l) => a + l.sTo - l.sFrom, 0) + RUN;
      name = this.hop.nb === this.box ? '회차선' : B[this.hop.nb].name;
    }
    return { kmh: this.v * 3.6, to, name, doors: h.doors, at: !run && Math.abs(h.d) <= NEAR_MARK, served: h.served, turning: run && this.dwell !== 0, lever: h.lever };
  }

  /** Round at the end of the line: he walks through to the cab at the other end. */
  private changeEnds(ncar: number) {
    const o = this.folkOf(ncar - 1);
    this.seats.set(o.seats);
    this.stands = o.stands;
    this.movers = [];
    this.others.clear();
    this.legI++;
    this.s = this.legs[this.legI].sFrom;
    // (first again the way it now runs: as far ahead of the train's middle as before)
    this.legs[this.legI].offFrom = this.legs[this.legI].offTo = Math.abs(this.legs[this.legI].offFrom);
    this.dwell = 0;
    this.v = 0;
  }

  /** Each frame before the stations' trains move: the train driven on. */
  pre(dt: number) {
    const h = this.hands;
    if (!h) return;
    const turning = this.phase === 'run' && this.dwell !== 0;
    if (h.doors !== 'shut' || turning) this.v = turning ? this.v : 0;
    else {
      const a = h.lever > 0 ? h.lever * POWER * Math.min(1, (TOP - this.v) / 9) : h.lever * BRAKE;
      this.v = Math.max(0, Math.min(TOP, this.v + (a - (this.v > 0 ? ROLL : 0)) * dt));
    }
    if (this.phase !== 'station') return;
    const b = this.box, i = this.track, st = this.station.train(b, i);
    const set = (t: number) => {
      // (a step back in the timetable is no new turn of it)
      if (t < this.prevT) this.prevT = t;
      this.station.trainPhase(b, i, t);
    };
    if (h.doors === 'open') {
      // the timetable's own opening and closing, stopped in between until he shuts them
      if (st.t >= CLOSE0 - 3 && st.t < CLOSE0 - 0.5) this.holdClock(true);
      if (st.t >= CLOSE1 + 0.2) {
        h.doors = 'shut';
        h.served = true;
        h.d = 0;
        this.holdClock(true);
      }
      return;
    }
    if (h.doors === 'opening') {
      h.d -= Math.sign(h.d) * Math.min(Math.abs(h.d), 0.8 * dt);
      if (h.d === 0) {
        h.doors = 'open';
        set(OPEN0 - 0.05);
        this.holdClock(false);
        return;
      }
    }
    // nobody at the controls: stood at a platform it opens up by itself
    else if (!h.at && this.v === 0 && Math.abs(h.d) <= NEAR_MARK) h.doors = 'opening';
    const was = h.d;
    h.d += this.v * dt;
    if (was <= 0 && h.d > 0 && this.v > 0.4 && !h.served) this.openedAt = this.closedAt = b; // run through without a stop
    const f = Math.min(1, Math.abs(h.d) / RUN);
    set(Math.abs(h.d) < 0.02 ? (h.served ? CLOSE1 + 1 : ARRIVE + 1) : h.d < 0 ? ARRIVE * (1 - Math.sqrt(f)) : LEAVE0 + (LEAVE1 - LEAVE0) * Math.sqrt(f));
  }

  /** The next car's inside hidden (off the train, or no car shown beyond). */
  private dropNext() {
    if (this.next) this.next.group.visible = false;
    this.nextEnd = 0;
    this.others.clear();
  }

  /**
   * Each frame while riding: the through-doors open as the player comes up to them (not those to
   * the cab at the train's ends), and the car beyond the end the player (or the camera) is nearer
   * is drawn with its inside, at its own place on the line, its people, its adverts and number.
   */
  private gangway(dt: number, tp: Path | null, tunnelS: number, side: number) {
    const h = this.hero ?? [0, 0];
    const ncar = this.ncarNow();
    // the end the camera looks through when it is past one, else the end the player is nearer
    const e = Math.abs(this.camZ) > CAR_HL - 0.2 ? Math.sign(this.camZ) : Math.abs(h[1]) > 0.5 ? Math.sign(h[1]) : this.nextEnd || 1;
    for (const E of [-1, 1]) {
      const near = Math.abs(h[1] - E * CAR_HL) < 1.4 && Math.abs(h[0]) < 0.95;
      const cab = E > 0 && this.front;
      const want = cab ? this.cabOpen : near && this.coupled(E) && this.canPass() && this.heroSeat < 0 ? 1 : 0;
      const i = E > 0 ? 1 : 0, cur = this.car.gangOpen[i];
      this.car.setGang(E, cur + Math.sign(want - cur) * Math.min(Math.abs(want - cur), dt * 2.4));
      this.car.setEnd(E, cab && this.cabShown ? 'open' : !this.coupled(E) ? 'cab' : E === e ? 'open' : 'far');
    }
    this.car.setPlate(this.plateOf(this.pf));
    this.car.setAds(this.pf);
    if (!this.coupled(e) || ncar < 2) {
      if (this.next) this.next.group.visible = false;
      this.nextEnd = 0;
      return;
    }
    if (!this.next) {
      this.next = new TrainCar({ lite: true, led: this.car.ledTex });
      this.next.group.matrixAutoUpdate = false;
      this.car.group.parent?.add(this.next.group);
      this.dressed2?.();
    }
    const N = this.next, B = this.boxes()[this.box];
    if (this.nextBand !== B.band) {
      if (this.nextShell) N.group.remove(this.nextShell);
      N.group.add((this.nextShell = carShell(B.band)));
      this.nextBand = B.band;
    }
    N.group.visible = true;
    this.nextEnd = e;
    // its place: on along the path the train runs on (bent round the curve as the cars are)
    const P = this.nextPose, m = this.nextM, t = this.tmpM;
    if (tp) carPoseAt(tp, tunnelS + e * CAR_STEP, P);
    else {
      const c = Math.cos(this.pose.yaw), n = Math.sin(this.pose.yaw);
      Object.assign(P, { x: this.pose.x + n * e * CAR_STEP, y: this.pose.y, z: this.pose.z + c * e * CAR_STEP, yaw: this.pose.yaw, grade: this.pose.grade });
    }
    m.makeTranslation(P.x, P.y, P.z);
    m.multiply(t.makeRotationY(P.yaw));
    m.multiply(t.makeRotationX(-Math.atan(P.grade)));
    N.group.matrix.copy(m);
    N.group.matrixWorldNeedsUpdate = true;
    const q = this.pf - e;
    N.setGang(-e, this.car.gangOpen[e > 0 ? 1 : 0]);
    N.setGang(e, 0);
    N.setEnd(-e, 'open');
    N.setEnd(e, q - e >= 0 && q - e < ncar ? 'far' : 'cab');
    N.setPlate(this.plateOf(q));
    N.setAds(q);
    const st = this.station.train(this.box, this.track);
    N.setDoors(side, this.phase === 'station' && st.z !== null ? st.door : 0);
    this.folkOf(q);
  }

  /** Debug (tests): the player's car (from the front), the train's cars, passes made, the next car shown, the through-doors. */
  gangInfo() {
    return { pf: this.pf, ncar: this.ncarNow(), passes: this.passes, nextEnd: this.nextEnd, nextShown: this.nextShown(), open: [...this.car.gangOpen], hero: this.hero, carryAdj: this.carryAdj, folk: { seats: [...this.seats].filter((v) => v > 0).length, stands: this.stands.length } };
  }

  /**
   * Through the passage into the next car at end e: that car is the player's now (its people
   * the car's own, this one's kept for coming back), the room shifts by a car length the other
   * way, the runs' offsets of the player's car along the line by one car. Nothing on screen moves.
   */
  private passTo(e: number) {
    // those walking in this car finish where they were going (or, getting off, are gone)
    for (const m of this.movers) {
      if (m.plat) continue;
      if (m.then === 'sit' && m.seat >= 0 && !this.seats[m.seat]) this.seats[m.seat] = m.w.seed;
      else if (m.then === 'stand') {
        const p = m.path[m.path.length - 1] ?? [m.w.x, m.w.z];
        this.stands.push({ x: p[0], z: p[1], yaw: m.face ?? m.w.yaw, seed: m.w.seed, off: m.off, vest: Math.abs(p[0]) > 1 });
      }
    }
    this.movers = this.movers.filter((m) => m.plat && !m.inside);
    this.others.set(this.pf, { seats: Float64Array.from(this.seats), stands: this.stands });
    const q = this.pf - e;
    const o = this.folkOf(q);
    this.others.delete(q);
    this.seats.set(o.seats);
    this.stands = o.stands;
    this.pf = q;
    // the player's car is a car length further along (+z: the way the train runs)
    const d = e * CAR_STEP, L = this.legs;
    L.forEach((l, j) => {
      if (j < this.legI) return;
      // (beyond a turn-back the train runs the other way: the car is a car length the other way along)
      const k = j === this.legI || L.length < 2 ? d : -d;
      l.offFrom += k;
      l.offTo += k;
    });
    if (this.arr) this.arr.offTo += d;
    this.prevOff = null;
    this.carryAdj -= d;
    // the doorway just come through stays open behind (the same pair of doors seen from this car);
    // the one ahead is shut until the player comes up to it
    const back = this.car.gangOpen[e > 0 ? 1 : 0];
    this.car.setGang(-e, back);
    this.car.setGang(e, 0);
    this.nextEnd = -e;
    this.passes++;
  }

  /** Where the player's car is on the map while riding (streaming, sounds, the minimap): its middle at floor height, heading. */
  pos(): { x: number; z: number; y: number; yaw: number } | null {
    if (!this.inside) return null;
    const P = this.pose;
    return { x: P.x, z: P.z, y: P.y, yaw: P.yaw };
  }

  /** A train the other way, its front at s on the current path. */
  private passAt(s: number) {
    const L = LINES[this.line] ?? LINES[2];
    const A = this.boxes()[this.box];
    this.tunnel.startPasser(s, PASS_V, A?.ncar ?? 10, this.line === 2 ? '#2f9a48' : L.color, `${L.badge}  ${L.dest[0].replace(/행$/, '')}`);
  }

  /** Debug: a train the other way, `ahead` m in front of the car now (mid-run). */
  passNow(ahead = 300) {
    if (!this.inside || this.phase !== 'run' || !this.legs.length) return false;
    this.passHeard = false;
    this.passAt(this.legCarS() + ahead);
    return true;
  }

  /** Debug: mid-run, on to fraction f of the current leg (1: the end of the run). */
  seek(f: number) {
    if (!this.inside || this.phase !== 'run' || !this.legs.length) return false;
    if (f >= 1) this.legI = this.legs.length - 1;
    const l = this.legs[this.legI];
    this.dwell = 0;
    this.s = l.sFrom + (l.sTo - l.sFrom) * Math.min(f, 0.9995);
    return true;
  }

  /** Debug: the run in hand (path length, whether the real track was found, where along it). */
  runInfo() {
    const l = this.legs[this.legI];
    if (!l) return null;
    return { legs: this.legs.length, leg: this.legI, len: Math.round(l.hp.path.len), fallback: l.hp.path.fallback, s: +this.s.toFixed(1), sFrom: Math.round(l.sFrom), sTo: Math.round(l.sTo), v: +this.v.toFixed(1), pose: { ...this.pose } };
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

  /**
   * The player's seated pose (hip position, heading, and a small lean as the train speeds up or
   * brakes: facing across the car, the body sways towards the front when it brakes), or null.
   */
  seatPose(): { x: number; y: number; z: number; yaw: number; lean: number } | null {
    if (this.heroSeat < 0 || !this.inside) return null;
    const q = SEATS[this.heroSeat];
    return { x: RIDE_X + q.side * 1.2, y: this.fy + 0.52, z: RIDE_Z + q.z, yaw: q.side > 0 ? -Math.PI / 2 : Math.PI / 2, lean: -q.side * this.lurch };
  }

  /** Where the core keeps the player while seated: just in front of the seat (the camera's target). */
  private seatFront(): [number, number] {
    const q = SEATS[this.heroSeat];
    return [q.side * (SEAT_X - 0.2), q.z];
  }

  /** Keep the player in the car (out through a door only while it is open). Room coordinates. */
  clamp(x: number, z: number): [number, number] | null {
    if (!this.inside) return null;
    if (this.pin) {
      this.hero = [this.pin[0], this.pin[1]];
      return [RIDE_X + this.pin[0], RIDE_Z + this.pin[1]];
    }
    let lx = x - RIDE_X, lz = z - RIDE_Z;
    if (this.heroSeat >= 0) {
      // Seated: held on the seat, whatever pushes (passengers, the doors, a jump).
      const [sx, sz] = this.seatFront();
      this.hero = [sx, sz];
      return Math.abs(lx - sx) > 1e-4 || Math.abs(lz - sz) > 1e-4 ? [RIDE_X + sx, RIDE_Z + sz] : null;
    }
    const ox = lx, oz = lz;
    if (this.packed && this.hero && Math.hypot(lx - this.hero[0], lz - this.hero[1]) < 0.6) {
      // Shoving through a packed car: a step gets a third as far, less where they stand closest.
      let n = 0;
      for (const p of this.stands) if (Math.abs(p.z - lz) < 0.55 && Math.abs(p.x - lx) < 0.55) n++;
      const k = 1 / (1 + 0.35 * n);
      lx = this.hero[0] + (lx - this.hero[0]) * k;
      lz = this.hero[1] + (lz - this.hero[1]) * k;
    }
    this.hero = [lx, lz];
    const side = this.car.platSide, sx = side * ox, d = nearDoor(oz);
    if (this.doorway() && sx > CAR_HW - 0.35 && Math.abs(oz - d) < (sx > BODY_HW ? 0.9 : 0.62)) {
      // In the doorway, or out through it as far as the screen doors' line: between the door
      // posts (a body radius in from them), then within the screen door's opening.
      if (sx > CAR_HW - 0.05) {
        const lim = sx < BODY_HW + 0.06 ? DOOR_HW - 0.27 : 0.62;
        lz = d + Math.max(-lim, Math.min(lim, oz - d));
      }
      lx = side * Math.min(sx, EXIT_X + 0.15);
    } else if (Math.abs(oz) > CAR_HL - 0.9 && Math.abs(ox) < 0.8 && this.passable(Math.sign(oz))) {
      // At an open through-door: drawn in between its posts (a body radius in), on through the
      // passage; past its middle the player is in the next car.
      const e = Math.sign(oz), k = Math.max(0, Math.min(1, (Math.abs(oz) - (CAR_HL - 0.9)) / 0.55));
      const lim = 0.8 + (GANG_HW - 0.27 - 0.8) * k;
      lx = Math.max(-lim, Math.min(lim, ox));
      if (Math.abs(oz) > CAR_HL + GANG_HALF) {
        this.passTo(e);
        lz = oz - e * CAR_STEP;
        this.hero = [lx, lz];
        return [RIDE_X + lx, RIDE_Z + lz];
      }
    } else [lx, lz] = this.car.clamp(lx, lz);
    // standing passengers are solid (packed in, they give way: jostle())
    if (!this.packed) for (const p of this.stands) {
      const dx = lx - p.x, dz = lz - p.z, dd = Math.hypot(dx, dz);
      if (dd < 0.5 && dd > 1e-4) {
        lx = p.x + (dx / dd) * 0.5;
        lz = p.z + (dz / dd) * 0.5;
      }
    }
    this.hero = [lx, lz];
    return lx !== ox || lz !== oz ? [RIDE_X + lx, RIDE_Z + lz] : null;
  }

  /** Those standing lean and shuffle out of the way of the player and of people pushing past, then back. */
  private jostle(dt: number) {
    const A: number[] = [];
    if (this.packed) {
      if (this.inside && this.hero && this.heroSeat < 0) A.push(this.hero[0], this.hero[1], 0.4);
      for (const m of this.movers) if (!m.plat && m.delay <= 0) A.push(m.w.x, m.w.z, 0.36);
    }
    const e = Math.min(1, dt * 9);
    for (const p of this.stands) {
      let x = 0, z = 0;
      for (let k = 0; k < A.length; k += 3) {
        const dz = p.z - A[k + 1];
        if (dz > 0.45 || dz < -0.45) continue;
        const dx = p.x - A[k], d = Math.hypot(dx, dz), R = A[k + 2];
        if (d >= R) continue;
        const g = (R - d) / Math.max(d, 0.05);
        x += dx * g;
        z += dz * g;
      }
      const l = Math.hypot(x, z), q = l > 0.32 ? 0.32 / l : 1;
      p.ox = (p.ox ?? 0) + (x * q - (p.ox ?? 0)) * e;
      p.oz = (p.oz ?? 0) + (z * q - (p.oz ?? 0)) * e;
    }
  }

  /**
   * One of the station's walkers steps onto the train (world position): into the car shown if it is
   * that one, to a seat or a place to stand. False: another car.
   */
  boardFrom(x: number, z: number, w: Walker): boolean {
    if (!this.att || this.inside || this.doorOpen() < 0.4) return false;
    const q = this.wv.set(x, 0, z).applyMatrix4(this.fromW);
    if (Math.abs(q.z) > CAR_HL || Math.abs(q.x) > EDGE + 1.6) return false;
    const side = this.car.platSide, d = nearDoor(q.z), n = this.walker(w.seed, side * (CAR_HW - 0.05), d);
    if (!n) return false;
    if (w.kind !== undefined) (n.kind = w.kind), (n.scale = w.scale);
    const p = this.standSpot([side * 0.9, d]);
    if (!p) return false;
    this.movers.push(this.mover(n, { plat: false, then: 'stand', seat: -1, delay: 0, face: p.yaw, path: [[side * (CAR_HW - 0.4), d], [p.x, p.z]] }));
    return true;
  }

  /** A point to the car frame (breakable windows, play/glass.ts): from the room while inside, from the world outside. */
  carPoint(v: THREE.Vector3, o: THREE.Vector3) {
    return this.toCar(v, o);
  }

  /** A point to the car frame: from the room while inside, from the world outside. */
  private toCar(v: THREE.Vector3, o: THREE.Vector3) {
    return this.inside ? o.set(v.x - RIDE_X, v.y - this.fy, v.z - RIDE_Z) : o.copy(v).applyMatrix4(this.fromW);
  }

  private fromCar(o: THREE.Vector3, v: THREE.Vector3) {
    return this.inside ? v.set(o.x + RIDE_X, o.y + this.fy, o.z + RIDE_Z) : v.copy(o).applyMatrix4(this.poseM);
  }

  /** How far the doors of the car shown stand open (0 when it is not standing at a platform). */
  private doorOpen() {
    const a = this.att;
    if (!a || (this.inside && this.phase !== 'station')) return 0;
    const st = this.station.train(a.b, a.i);
    return st.z === null ? 0 : st.door;
  }

  /**
   * Where a line from a to b (car frame) crosses the platform-side plane x = side * w, as a
   * fraction along it, if it does so through an open door (else -1).
   */
  private through(a: THREE.Vector3, b: THREE.Vector3, w: number): number {
    const side = this.car.platSide, sa = side * a.x, sb = side * b.x;
    if ((sa - w) * (sb - w) > 0 || Math.abs(sb - sa) < 1e-6) return -1;
    const f = (w - sa) / (sb - sa);
    const z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f;
    const open = this.doorOpen();
    return Math.abs(z - nearDoor(z)) < DOOR_HW * open - 0.12 && y < 1.77 && y > 0.05 ? f : -1;
  }

  /**
   * On a platform (world): the camera's line from target to cam passes the screen doors into the
   * car shown through an open door. Returns the fraction along it where it crosses the doors'
   * line (main tests the station's walls up to there only), or -1.
   */
  camThrough(tx: number, ty: number, tz: number, cx: number, cy: number, cz: number) {
    if (this.inside || !this.att) return -1;
    const t = this.toCar(this.cv1.set(tx, ty, tz), this.cv1), c = this.toCar(this.cv2.set(cx, cy, cz), this.cv2);
    if (this.car.platSide * t.x < EDGE) return -1;
    const f = this.through(t, c, EDGE);
    return f > 0 && this.through(t, c, BODY_HW) > 0 ? f : -1;
  }

  /**
   * Keep the camera to the car, or let it through an open door: out onto the platform from
   * inside, in from the platform. The car's side wall on the platform side (x = side * CAR_HW) is
   * crossed only through an open door; elsewhere the camera is pulled back to the target's side.
   * Inside, it slides along the walls and the ceiling rather than being pulled in to the head, so
   * looking across the car keeps some distance along it. Room coordinates inside, world outside.
   * Returns how far it ends up from the target (main hides the hero when the camera is in his head).
   */
  cameraClamp(p: THREE.Vector3, target: THREE.Vector3) {
    if (!this.att) return Infinity;
    const c = this.toCar(p, this.cv1), t = this.toCar(target, this.cv2);
    const side = this.car.platSide;
    const want = c.distanceTo(t);
    const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const W = CAR_HW - 0.14;
    const inCar = (q: THREE.Vector3) => side * q.x < W;
    const tIn = inCar(t), cIn = inCar(c);
    if (!tIn && !cIn) return want;
    if (tIn !== cIn) {
      const f = this.through(t, c, W);
      if (f < 0) {
        // not through a door: back to the target's side of the wall (its outer face from the platform)
        const sa = side * t.x, sb = side * c.x, w = tIn ? W : BODY_HW + 0.06;
        const g = Math.abs(sb - sa) > 1e-6 ? cl((w - sa) / (sb - sa), 0, 1) : 0;
        c.lerpVectors(t, c, Math.max(0, g - 0.08 / Math.max(want, 0.1)));
      } else if (!cIn) {
        // out through the door onto the platform
        this.fromCar(c, p);
        return c.distanceTo(t);
      }
    }
    if (!inCar(c) && !tIn) {
      this.fromCar(c, p);
      return c.distanceTo(t);
    }
    // In the car: within its walls, floor and ceiling; or on through an open through-door into the
    // passage and the next car (the line from the target crosses the end wall within the door).
    const x0 = -CAR_HW + 0.14, x1 = CAR_HW - 0.14;
    const z0 = -CAR_HL + 0.18, z1 = CAR_HL - 0.18;
    const ge = Math.sign(c.z);
    let gang = false;
    if (Math.abs(c.z) > z1 && this.inside && this.coupled(ge) && this.car.gangOpen[ge > 0 ? 1 : 0] > 0.5) {
      const wz = ge * CAR_HL;
      if (ge * t.z >= CAR_HL - 0.02) gang = true;
      else if (Math.abs(c.z - t.z) > 1e-4) {
        const f = (wz - t.z) / (c.z - t.z), gx = t.x + (c.x - t.x) * f, gy = t.y + (c.y - t.y) * f;
        gang = f > 0 && f <= 1 && Math.abs(gx) < GANG_HW - 0.1 && gy < GANG_H - 0.1;
      }
    }
    if (gang && Math.abs(c.z) < CAR_HL + 2 * GANG_HALF + 0.05) {
      // in the passage: between the bellows, under its roof
      c.x = cl(c.x, -(GANG_HW - 0.1), GANG_HW - 0.1);
      c.y = cl(c.y, 0.4, GANG_H - 0.1);
      this.camZ = c.z;
      this.fromCar(c, p);
      return c.distanceTo(t);
    }
    // (at the height of the luggage racks: clear of them)
    const rack = c.y > 1.5 && tIn ? Math.min(1, (c.y - 1.5) / 0.15) * 0.42 : 0;
    c.x = cl(c.x, x0 + rack, x1 - rack);
    // (in the next car: within its walls, as far as its far end)
    c.z = gang ? cl(c.z, -(CAR_STEP + z1), CAR_STEP + z1) : cl(c.z, z0, z1);
    this.camZ = c.z;
    if (tIn && !gang) {
      // what the wall took off the distance, given back along the car (behind the player's back)
      const d = c.distanceTo(t);
      if (d < want - 0.05) {
        const dz = c.z - t.z;
        const k = Math.sqrt(Math.max(0, want * want - (c.x - t.x) ** 2 - (c.y - t.y) ** 2));
        c.z = cl(t.z + (dz >= 0 ? 1 : -1) * Math.max(Math.abs(dz), Math.min(k, 1.6)), z0, z1);
      }
    }
    c.y = cl(c.y, 0.4, CAR_H - 0.16);
    this.cam.x = c.x;
    this.cam.z = c.z;
    this.cam.d = c.distanceTo(t);
    this.fromCar(c, p);
    return this.cam.d;
  }

  /** Room to world while riding (the frame the camera is carried in, for the TAA history), else null. */
  get carryMatrix(): THREE.Matrix4 | null {
    // (shifted back by how far the room moved going through the cars: the same frame throughout)
    return this.inside ? this.carryM.copy(this.toW).multiply(this.tmpM.makeTranslation(0, 0, this.carryAdj)) : null;
  }

  /** The camera, placed in the room while riding, carried to the car's real place (call last). */
  /** The path the train is on and where the player's car's middle is along it (m). */
  private at: { p: Path; s: number } | null = null;
  private post = { mode: 0, x: 0, z: 0 };
  /** The view last drawn from (placeView; 0 round the player). */
  private viewMode = 0;

  /** A view (RIDE_VIEWS) is turned to: the yaw to begin looking with (the car's room's), null: as it was. */
  startView(mode: number): number | null {
    this.post.mode = mode;
    const h = this.hero ?? [0, 0];
    if (mode === 1) {
      // from the end of the car the player is further from, under the ceiling, along the whole of it
      const e = h[1] > 0 ? -1 : 1;
      this.post.x = 0;
      this.post.z = e * (CAR_HL - 0.55);
      return e > 0 ? 0 : Math.PI;
    }
    if (mode === 2) {
      // at the window between two doors on the side away from the platforms
      const w = -this.car.platSide || 1;
      this.post.x = w * (CAR_HW - 0.34);
      this.post.z = Math.max(-5, Math.min(5, Math.round(h[1] / 5) * 5)) + 0.85; // (beside the post between its two panes)
      return w > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    if (mode === 3) return Math.PI;
    if (mode === 4) return 0.3; // (from before it)
    return null;
  }

  /**
   * The views that do not go round the player (RIDE_VIEWS 1 to 4), once a frame after everything
   * else has set the camera: `yaw`, `pitch` where he looks. Returns whether it is such a view.
   */
  placeView(mode: number, yaw: number, pitch: number, cam: THREE.Camera): boolean {
    const at = this.at, out = mode === 3 || mode === 4;
    this.viewMode = mode;
    const L = LINES[this.line] ?? LINES[2], ncar = this.ncarNow();
    this.tunnel.showOwn(this.inside && out && mode === 4 && at && this.phase === 'run'
      ? { s: at.s + this.pf * 20, ncar, skip: this.nextEnd ? [this.pf, this.pf - this.nextEnd] : [this.pf], color: this.line === 2 ? '#2f9a48' : L.color, badge: `${L.badge}  ${L.dest[0].replace(/행$/, '')}` }
      : null);
    if (!this.inside || mode < 1 || mode > 6 || (out && !at)) return false;
    const cp = Math.cos(pitch), d = this.wv.set(-Math.sin(yaw) * cp, -Math.sin(pitch), -Math.cos(yaw) * cp), e = this.cv1;
    if (!out) {
      if (mode === 5) e.set(RIDE_X + CAB_SEAT[0], this.fy + 1.33, RIDE_Z + CAB_SEAT[2] + 0.12).applyMatrix4(this.toW);
      else if (mode === 6) e.set(RIDE_X - 0.42, this.fy + 1.68, RIDE_Z + CAB_Z0 + 0.12).applyMatrix4(this.toW);
      else e.set(RIDE_X + this.post.x, this.fy + (mode === 1 ? 1.98 : 1.5), RIDE_Z + this.post.z).applyMatrix4(this.toW);
      d.transformDirection(this.toW);
    } else {
      const { p, s } = at!, front = Math.min(p.len - 1, s + this.pf * 20 + 9.75), tail = Math.max(1, front - ncar * 20 + 0.5);
      if (mode === 3) {
        // the driver's window
        const q = poseAt(p, front);
        e.set(q.x + Math.sin(q.yaw) * 0.5, q.y + 1.75, q.z + Math.cos(q.yaw) * 0.5);
        d.applyAxisAngle(UP, q.yaw);
      } else if (this.pose.y < -2.5) {
        // in a tunnel there is room only before and behind the train
        const ahead = Math.cos(yaw) > 0, q = poseAt(p, ahead ? Math.min(p.len - 1, front + 11) : Math.max(0, tail - 11));
        e.set(q.x + Math.cos(q.yaw) * Math.sin(yaw) * 1.2, q.y + 1.6 + Math.max(-1.6, Math.min(2.2, Math.sin(pitch) * 6)), q.z - Math.sin(q.yaw) * Math.sin(yaw) * 1.2);
        const t = poseAt(p, ahead ? front : tail);
        d.set(t.x - e.x, t.y + 1.3 - e.y, t.z - e.z).normalize();
      } else {
        // in the open: round the player's car
        const r = 17;
        d.applyAxisAngle(UP, this.pose.yaw);
        e.set(this.pose.x, this.pose.y + 1.6, this.pose.z).addScaledVector(d, -r);
        e.y = Math.max(e.y, this.pose.y - 1);
        d.set(this.pose.x - e.x, this.pose.y + 1.6 - e.y, this.pose.z - e.z).normalize();
      }
    }
    cam.position.copy(e);
    cam.up.set(0, 1, 0);
    cam.lookAt(e.x + d.x, e.y + d.y, e.z + d.z);
    cam.updateMatrixWorld(true);
    return true;
  }

  viewCamera(cam: THREE.Camera) {
    if (!this.inside) return;
    cam.updateMatrix();
    cam.matrix.premultiply(this.toW);
    cam.matrix.decompose(cam.position, cam.quaternion, cam.scale);
    cam.updateMatrixWorld(true);
  }

  /** Debug (tests): per frame while riding, the hero as drawn and the camera, in the car's own frame. */
  traceBuf: number[][] | null = null;
  traceFrame(hx: number, hy: number, hz: number, cam: THREE.Camera) {
    if (!this.traceBuf || !this.inside) return;
    const inv = this.tmpM.copy(this.car.group.matrix).invert();
    const h = this.cv1.set(hx, hy, hz).applyMatrix4(inv), c = this.cv2.copy(cam.position).applyMatrix4(inv);
    const r = (v: number) => Math.round(v * 1000) / 1000;
    this.traceBuf.push([Math.round(performance.now()), this.phase === 'run' ? 1 : 0, r(this.speed), r(h.x), r(h.y), r(h.z), r(c.x), r(c.y), r(c.z), this.heroSeat, r(hx), r(hz), this.pf]);
    if (this.traceBuf.length > 20000) this.traceBuf.shift();
  }

  /** A point and heading in the room (the player inside) to where it is drawn; outside, as given. */
  worldOf(x: number, y: number, z: number, yaw: number) {
    const o = this.wpose;
    if (!this.inside) {
      o.x = x;
      o.y = y;
      o.z = z;
      o.yaw = yaw;
      return o;
    }
    const q = this.wv.set(x, y, z).applyMatrix4(this.toW);
    o.x = q.x;
    o.y = q.y;
    o.z = q.z;
    o.yaw = yaw + this.pose.yaw;
    return o;
  }

  /** Walkers of other game code (the quarrels' people in the car, room coordinates) to where they are drawn. */
  view(list: readonly Walker[]): readonly Walker[] {
    if (!this.inside) return list;
    let out: Walker[] | null = null;
    for (let k = 0; k < list.length; k++) {
      const w = list[k];
      if (Math.abs(w.x - RIDE_X) > 40 || Math.abs(w.z - RIDE_Z) > 40) {
        out?.push(w);
        continue;
      }
      if (!out) out = list.slice(0, k);
      let o = this.viewed.get(w);
      if (!o) this.viewed.set(w, (o = { ...w }));
      const u = o.u;
      Object.assign(o, w);
      o.u = u;
      const q = this.wv.set(w.x, w.y, w.z).applyMatrix4(this.toW);
      o.x = q.x;
      o.y = q.y;
      o.z = q.z;
      o.yaw = w.yaw + this.pose.yaw;
      out.push(o);
    }
    return out ?? list;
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
      // To the nearest free place to stand (or, the car full, where they are).
      const p = this.standSpot([lx, lz]);
      this.movers.push(this.mover(w, { plat: false, then: 'stand', seat: -1, delay: 0.3, face: p?.yaw, path: [[p?.x ?? lx, p?.z ?? lz]] }));
    }
  }

  // ------------------------------------------------------------------ passengers struck
  /**
   * Everyone aboard who can be struck (world positions; y the floor): seated (id = seat), standing
   * (1000 + index), walking about the car (2000 + index).
   */
  targets(): { id: number; x: number; y: number; z: number; seed: number; seated: boolean }[] {
    if (!this.inside) return [];
    const out: { id: number; x: number; y: number; z: number; seed: number; seated: boolean }[] = [];
    for (let s = 0; s < SEATS.length; s++) if (this.seats[s] > 0) out.push({ id: s, x: RIDE_X + SEATS[s].side * 1.12, y: this.fy, z: RIDE_Z + SEATS[s].z, seed: this.seats[s], seated: true });
    this.stands.forEach((p, k) => out.push({ id: 1000 + k, x: RIDE_X + p.x, y: this.fy, z: RIDE_Z + p.z, seed: p.seed, seated: false }));
    this.movers.forEach((m, k) => {
      if (!m.plat) out.push({ id: 2000 + k, x: RIDE_X + m.w.x, y: this.fy, z: RIDE_Z + m.w.z, seed: m.w.seed, seated: false });
    });
    return out;
  }

  /**
   * Take a passenger (an id from targets()) out of the car's own places: a walker in world
   * coordinates for other game code to drive (they were struck, or step in). Seated ones come up
   * off the seat, in front of it. Null when the id is gone.
   */
  takeOut(id: number): (Walker & { seat: number }) | null {
    if (!this.inside) return null;
    let seed = 0, x = 0, z = 0, yaw = 0, seat = -1;
    if (id < 1000) {
      if (!(this.seats[id] > 0)) return null;
      seed = this.seats[id];
      const q = SEATS[id];
      [x, z, yaw, seat] = [q.side * 0.85, q.z, q.side > 0 ? -Math.PI / 2 : Math.PI / 2, id];
      this.seats[id] = 0;
    } else if (id < 2000) {
      const p = this.stands[id - 1000];
      if (!p) return null;
      [seed, x, z, yaw] = [p.seed, p.x, p.z, p.yaw];
      this.stands.splice(id - 1000, 1);
    } else {
      const m = this.movers[id - 2000];
      if (!m || m.plat) return null;
      [seed, x, z, yaw] = [m.w.seed, m.w.x, m.w.z, m.w.yaw];
      this.movers.splice(id - 2000, 1);
    }
    const w = this.walker(seed, x, z);
    if (!w) return null;
    w.x = RIDE_X + x;
    w.z = RIDE_Z + z;
    w.y = this.fy;
    w.yaw = yaw;
    return Object.assign(w, { seat });
  }

  /** A point (world) kept inside the car (people struck or stepping in stay aboard). */
  keepIn(x: number, z: number): [number, number] {
    const [lx, lz] = this.car.clamp(x - RIDE_X, z - RIDE_Z, 0.25);
    return [RIDE_X + lx, RIDE_Z + lz];
  }

  /**
   * Debug: who is aboard and what they do (act names from render/acts.ts packed in the pose
   * number), and how close any two come: standing to standing, standing to a seated passenger's
   * knees (0.9 m out from the car's side wall line at |x| = 1.2).
   */
  folkInfo(names: string[]) {
    const mo: CarMoment = { t: this.folkT, nearStop: this.nearStop, hour: this.hour };
    const acts: Record<string, number> = {};
    const add = (pose: number) => {
      const a = names[Math.floor(pose / 8) % 32] ?? '?';
      acts[a] = (acts[a] ?? 0) + 1;
    };
    let seated_ = 0;
    for (let s = 0; s < SEATS.length; s++) if (this.seats[s] > 0) {
      seated_++;
      add(seated(this.seats[s], mo));
    }
    for (const p of this.stands) add(standing(p.seed, mo, !!p.vest, !!p.off, false));
    let minStand = Infinity, minKnee = Infinity;
    const pts: [number, number][] = this.stands.map((p) => [p.x, p.z]);
    for (const m of this.movers) if (!m.plat) pts.push([m.w.x, m.w.z]);
    for (let a = 0; a < pts.length; a++) {
      for (let b = a + 1; b < pts.length; b++) minStand = Math.min(minStand, Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]));
      for (let s = 0; s < SEATS.length; s++) if (this.seats[s] > 0) minKnee = Math.min(minKnee, Math.hypot(pts[a][0] - SEATS[s].side * 0.9, pts[a][1] - SEATS[s].z));
    }
    return { seated: seated_, standing: this.stands.length, walking: this.movers.filter((m) => !m.plat).length, off: this.stands.filter((p) => p.off).length, nearStop: this.nearStop, acts, minStand: +minStand.toFixed(2), minKnee: +minKnee.toFixed(2) };
  }

  /** The car's floor height (world). */
  get floorY() {
    return this.fy;
  }

  /** The doors are open at a station (the police can come aboard). */
  get doorsOpen() {
    if (!this.inside || this.phase !== 'station') return false;
    return this.station.train(this.box, this.track).door > 0.7;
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

  /** Someone standing between the camera and the player's back, in the way of the picture. */
  private between(x: number, z: number) {
    const h = this.hero, c = this.cam;
    if (!this.inside || this.viewMode > 0 || !h || c.d < 0.8) return false;
    const dx = h[0] - c.x, dz = h[1] - c.z, l = Math.hypot(dx, dz);
    if (l < 0.6) return false;
    const m = ((x - c.x) * dx + (z - c.z) * dz) / l;
    return m > 0 && m < l - 0.25 && Math.abs((x - c.x) * dz - (z - c.z) * dx) / l < 0.4;
  }

  /** Seated and standing passengers and those waiting outside, into the rider buffer from slot n (world positions). */
  riders(buf: Float32Array, n: number) {
    if (!this.att) return n;
    const max = buf.length / 6;
    let M = this.poseM, yawM = this.pose.yaw;
    const put = (x: number, y: number, z: number, yaw: number, seed: number, pose: number) => {
      if (n >= max) return;
      const o = n * 6;
      const q = this.wv.set(x, y, z).applyMatrix4(M);
      buf[o] = q.x;
      buf[o + 1] = q.y;
      buf[o + 2] = q.z;
      buf[o + 3] = yaw + yawM;
      buf[o + 4] = seed;
      buf[o + 5] = pose;
      n++;
    };
    // What each one is doing (sim/carfolk.ts): phones, dozing, reading, talking, straps and poles,
    // a glance at the door display near a stop.
    const mo: CarMoment = { t: this.folkT, nearStop: this.nearStop || (this.phase === 'station' && this.openedAt === this.box), hour: this.hour };
    for (let s = 0; s < SEATS.length; s++) {
      if (this.seats[s] <= 0) continue;
      const q = SEATS[s];
      // The seat beside on the same bench (pairs 0-1, 2-3, ... along it).
      const n = s % 2 === 0 ? s + 1 : s - 1;
      const mate = n >= 0 && n < SEATS.length && SEATS[n].side === q.side && Math.abs(SEATS[n].z - q.z) < 0.6 && this.seats[n] > 0 ? this.seats[n] : 0;
      // Facing across the car (yaw ±90°): the neighbour further along +z is to the left when facing -x.
      const mateLeft = mate ? (SEATS[n].z > q.z) === (q.side > 0) : false;
      put(q.side * 1.2, 0.52, q.z, q.side > 0 ? -Math.PI / 2 : Math.PI / 2, this.seats[s], seated(this.seats[s], mo, mate, mateLeft));
    }
    for (const p of this.stands) {
      const x = p.x + (p.ox ?? 0), z = p.z + (p.oz ?? 0);
      // (a head right at the lens would fill the picture)
      if (this.inside && Math.hypot(x - this.cam.x, z - this.cam.z) < (this.cam.d > 0.35 ? 0.42 : 0.2)) continue;
      if (this.between(x, z)) continue;
      const mate = this.stands.length < 60 && this.stands.some((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 0.8);
      put(x, 0, z, p.yaw, p.seed, standing(p.seed, mo, !!p.vest, !!p.off, mate));
    }
    // the next car's people, through the gangway (seated and standing; nobody walks there)
    const nx = this.nextShown() && this.nextEnd ? this.others.get(this.pf - this.nextEnd) : undefined;
    if (nx) {
      M = this.nextM;
      yawM = this.nextPose.yaw;
      for (let s = 0; s < SEATS.length; s++) {
        if (nx.seats[s] <= 0) continue;
        const q = SEATS[s];
        put(q.side * 1.2, 0.52, q.z, q.side > 0 ? -Math.PI / 2 : Math.PI / 2, nx.seats[s], seated(nx.seats[s], mo, 0, false));
      }
      for (const p of nx.stands) put(p.x, 0, p.z, p.yaw, p.seed, standing(p.seed, mo, !!p.vest, false, false));
      M = this.poseM;
      yawM = this.pose.yaw;
    }
    if (this.car.platOff !== null) {
      for (const q of this.waits) {
        const [x, z] = this.car.platToCar(q.x, q.z);
        put(x, 0, z, this.car.platSide > 0 ? q.yaw : q.yaw + Math.PI, q.seed, 2);
      }
    }
    return n;
  }

  /** People walking in the car or on the platform outside (world positions). */
  walkers(): Walker[] {
    if (!this.att) return [];
    const out: Walker[] = [];
    for (const m of this.movers) {
      if (m.plat && this.car.platOff === null) continue;
      const w = m.w, o = m.view;
      const [x, z] = m.plat ? this.car.platToCar(w.x, w.z) : [w.x, w.z];
      const q = this.wv.set(x, 0, z).applyMatrix4(this.poseM);
      o.x = q.x;
      o.y = q.y;
      o.z = q.z;
      o.yaw = (m.plat && this.car.platSide < 0 ? w.yaw + Math.PI : w.yaw) + this.pose.yaw;
      o.v = w.v;
      out.push(o);
    }
    return out;
  }
}
