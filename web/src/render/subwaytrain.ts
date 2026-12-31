// Line 2 trains at the island platform: ten stainless cars with the green line band, running
// both ways round the circle. A train runs in from the tunnel, brakes to a stop with every door
// opposite a screen door, both sets of doors open together, it waits, closes, and pulls out.
// The screen-door leaves are animated here too. Every surface has its own painted texture.
import * as THREE from 'three';
import { doorX, edgeOf, inOf } from '../sim/platform';
import { BOGIE, chordAt, planModules, type BoxAxis } from '../sim/boxline';

type ToWorld = (s: { cx: number; cz: number; yaw: number }, lx: number, lz: number) => [number, number];
interface Plat { cx: number; cz: number; yaw: number; hx: number; hz: number; side?: boolean; edge?: number; one?: number; axis?: BoxAxis | null }

const CAR = 20; // slot per car on the platform (19.5 m body + gangway)
export const BODY_L = 19.5, BODY_W = 3.12, BODY_H = 3.25;
const DOOR_W = 1.3, DOOR_H = 1.85;
/** Seconds in one cycle per track, and the timeline inside it. */
export const T = 150;
export const ARRIVE = 20, OPEN0 = 22, OPEN1 = 24.5, CLOSE0 = 50, CLOSE1 = 52.5, LEAVE0 = 55, LEAVE1 = 75;
/** Braking / pull-out distance (m): 60 km/h braked evenly to a stop over 20 s. */
export const RUN = 167;

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Lit car interior seen through a window: cream panels, grab handles, longitudinal seats. */
export function interior(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seats: boolean, r: () => number) {
  const grd = g.createLinearGradient(0, y, 0, y + h);
  grd.addColorStop(0, '#f4f1e6');
  grd.addColorStop(0.55, '#dcd8c9');
  grd.addColorStop(1, '#a9a597');
  g.fillStyle = grd;
  g.fillRect(x, y, w, h);
  // ceiling light line and advert strip
  g.fillStyle = '#ffffff';
  g.fillRect(x, y + 2, w, 4);
  for (let a = x + 4; a < x + w - 20; a += 34) {
    g.fillStyle = `hsl(${Math.floor(r() * 360)},35%,${55 + r() * 20}%)`;
    g.fillRect(a, y + 9, 28, 8);
  }
  // grab bar and hanging straps
  g.fillStyle = '#b8bcc0';
  g.fillRect(x, y + 20, w, 2);
  for (let a = x + 6; a < x + w; a += 12) {
    g.fillRect(a, y + 22, 1, 8);
    g.strokeStyle = '#d7d2c4';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(a + 0.5, y + 33, 3, 0, Math.PI * 2);
    g.stroke();
  }
  if (seats) {
    // opposite bench: green moquette seat backs
    g.fillStyle = '#2f6b4a';
    g.fillRect(x, y + h - 22, w, 14);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let a = x; a < x + w; a += 18) g.fillRect(a, y + h - 22, 1, 14);
    // a few passengers' heads and shoulders
    for (let a = x + 8; a < x + w - 10; a += 22 + r() * 30) {
      if (r() < 0.4) continue;
      g.fillStyle = ['#2a2a2e', '#4a3a30', '#6b6f78', '#1e2433', '#7a5a48'][Math.floor(r() * 5)];
      g.fillRect(a - 7, y + h - 34, 14, 14);
      g.fillStyle = '#1a1612';
      g.beginPath();
      g.arc(a, y + h - 40, 5, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // vestibule: vertical pole, floor
    g.fillStyle = '#c9cdd1';
    g.fillRect(x + w / 2 - 1.5, y + 18, 3, h - 18);
    g.fillStyle = '#6d6a62';
    g.fillRect(x, y + h - 8, w, 8);
  }
}

/** Car side (one 19.5 m x 3.25 m face): corrugated stainless, green band, windows, door openings. */
export function sideTex(emissive: boolean, band = '#2f9a48') {
  const W = 1024, H = 192;
  const px = W / BODY_L, py = H / BODY_H;
  return canvasTex(W, H, (g) => {
    const r = rng(emissive ? 5 : 5);
    if (emissive) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
    } else {
      // brushed stainless with vertical corrugation in the lower body
      g.fillStyle = '#b9bdc1';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,64,70'},${r() * 0.07})`;
        g.fillRect(r() * W, r() * H, 20 + r() * 60, 1);
      }
      for (let x = 0; x < W; x += 4) {
        g.fillStyle = 'rgba(70,75,80,0.18)';
        g.fillRect(x, H * 0.62, 1, H * 0.38);
      }
      // roof edge shadow, skirt
      g.fillStyle = '#8d9297';
      g.fillRect(0, 0, W, 5);
      g.fillStyle = '#4b4f54';
      g.fillRect(0, H - 8, W, 8);
      // the Line 2 green band at waist height and a thin one under the roof
      g.fillStyle = band;
      g.fillRect(0, H * 0.6, W, 10);
      g.fillRect(0, 9, W, 4);
    }
    const doorX = [-7.5, -2.5, 2.5, 7.5].map((d) => (d + BODY_L / 2) * px);
    const top = (BODY_H - 0.3 - 0.03 - DOOR_H) * py; // door top from the roof line (body floor at -0.3)
    // windows between doors (two per bay) and at the car ends
    const wy = top + 6, wh = 0.95 * py;
    const bays: [number, number][] = [[0.35 * px, doorX[0] - (DOOR_W / 2 + 0.3) * px]];
    for (let i = 0; i < 3; i++) bays.push([doorX[i] + (DOOR_W / 2 + 0.3) * px, doorX[i + 1] - (DOOR_W / 2 + 0.3) * px]);
    bays.push([doorX[3] + (DOOR_W / 2 + 0.3) * px, W - 0.35 * px]);
    for (const [a, b] of bays) {
      const n = b - a > 3 * px ? 2 : 1;
      const ww = (b - a - (n - 1) * 6) / n;
      for (let k = 0; k < n; k++) {
        const x = a + k * (ww + 6);
        if (emissive) {
          g.fillStyle = '#d8d4c4';
          g.fillRect(x, wy, ww, wh);
        } else {
          g.fillStyle = '#2b2e31';
          g.fillRect(x - 2, wy - 2, ww + 4, wh + 4);
          interior(g, x, wy, ww, wh, true, r);
          // tinted glass reflection
          g.fillStyle = 'rgba(30,45,55,0.28)';
          g.fillRect(x, wy, ww, wh);
          g.fillStyle = 'rgba(255,255,255,0.12)';
          g.beginPath();
          g.moveTo(x + ww * 0.15, wy);
          g.lineTo(x + ww * 0.32, wy);
          g.lineTo(x + ww * 0.12, wy + wh);
          g.lineTo(x - ww * 0.05, wy + wh);
          g.fill();
        }
      }
    }
    // door openings: the vestibule behind the leaves (seen when they slide open)
    for (const dx of doorX) {
      const x = dx - (DOOR_W / 2) * px, w = DOOR_W * px;
      if (emissive) {
        g.fillStyle = '#bdb9aa';
        g.fillRect(x, top, w, DOOR_H * py);
      } else {
        g.fillStyle = '#1e2124';
        g.fillRect(x - 3, top - 3, w + 6, DOOR_H * py + 3);
        interior(g, x, top, w, DOOR_H * py, false, r);
        // door indicator lamp above
        g.fillStyle = '#d23a2a';
        g.fillRect(dx - 3, top - 9, 6, 4);
      }
    }
  });
}

/** One door leaf: stainless with a tall window and the black rubber nosing on its leading edge. */
function leafTex(band: string) {
  return canvasTex(64, 192, (g) => {
    const r = rng(11);
    g.fillStyle = '#bfc3c7';
    g.fillRect(0, 0, 64, 192);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.08})`;
      g.fillRect(r() * 64, r() * 192, 1, 10 + r() * 30);
    }
    g.fillStyle = '#26292c';
    g.fillRect(10, 14, 44, 82);
    g.fillStyle = '#e6e2d4';
    g.fillRect(12, 16, 40, 78);
    g.fillStyle = 'rgba(30,45,55,0.35)';
    g.fillRect(12, 16, 40, 78);
    g.fillStyle = band;
    g.fillRect(0, 118, 64, 6);
    g.fillStyle = '#111';
    g.fillRect(58, 0, 6, 192);
    // "기대지 마세요" sticker
    g.fillStyle = '#f3d23c';
    g.fillRect(16, 132, 32, 14);
    g.fillStyle = '#222';
    g.font = 'bold 7px sans-serif';
    g.fillText('기대지마세요', 17, 142, 30);
  });
}

/** Cab front: black windscreen band, LED destination, headlights, gangway door. */
export function cabTex(emissive: boolean, band = '#2f9a48', led = '2  순환') {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = emissive ? '#000' : '#c3c7cb';
    g.fillRect(0, 0, 256, 256);
    if (!emissive) {
      g.fillStyle = '#16191c';
      g.beginPath();
      g.moveTo(14, 40);
      g.lineTo(242, 40);
      g.lineTo(236, 128);
      g.lineTo(20, 128);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(40, 46, 60, 76);
      g.fillStyle = band;
      g.fillRect(0, 150, 256, 14);
      // gangway door outline in the middle
      g.strokeStyle = '#7b8086';
      g.lineWidth = 3;
      g.strokeRect(100, 132, 56, 110);
      g.fillStyle = '#2b2e31';
      g.fillRect(0, 238, 256, 18);
    }
    // destination LED and headlights / tail lamps
    g.fillStyle = emissive ? '#ffb640' : '#3a2a10';
    g.font = 'bold 18px sans-serif';
    g.fillText(led, 128 - g.measureText(led).width / 2, 70);
    g.fillStyle = emissive ? '#fffbe8' : '#d8d6cc';
    for (const x of [30, 214]) {
      g.beginPath();
      g.arc(x, 196, 11, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Roof: grey with air-conditioner housings and ribbing. */
export function roofTex() {
  return canvasTex(64, 512, (g) => {
    const r = rng(23);
    g.fillStyle = '#7d8287';
    g.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 6) {
      g.fillStyle = 'rgba(40,44,48,0.25)';
      g.fillRect(0, y, 64, 1);
    }
    for (const y of [60, 380]) {
      g.fillStyle = '#9da2a7';
      g.fillRect(8, y, 48, 70);
      g.fillStyle = '#50555a';
      for (let k = 0; k < 6; k++) g.fillRect(14, y + 8 + k * 10, 36, 3);
    }
    for (let i = 0; i < 200; i++) {
      g.fillStyle = `rgba(30,25,20,${r() * 0.15})`;
      g.fillRect(r() * 64, r() * 512, 3, 3);
    }
  });
}

/** Underframe / bogie: dark equipment boxes, wheels. */
export function underTex() {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = '#2a2c2f';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#17181a';
    for (const x of [12, 76]) {
      g.beginPath();
      g.arc(x + 20, 40, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5a5d61';
      g.beginPath();
      g.arc(x + 20, 40, 6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#17181a';
    }
    g.fillStyle = '#3c3f43';
    g.fillRect(0, 8, 128, 10);
  });
}

/** Screen-door leaf: glass in a thin stainless frame, a warning sticker. */
export function psdTex() {
  return canvasTex(128, 256, (g) => {
    g.clearRect(0, 0, 128, 256);
    g.fillStyle = 'rgba(190,215,220,0.16)';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#c4c8cc';
    g.fillRect(0, 0, 128, 8);
    g.fillRect(0, 248, 128, 8);
    g.fillRect(0, 0, 6, 256);
    g.fillRect(122, 0, 6, 256);
    g.fillStyle = '#111';
    g.fillRect(120, 8, 4, 240);
    g.fillStyle = '#e8c21e';
    g.fillRect(30, 150, 68, 22);
    g.fillStyle = '#1a1a1a';
    g.font = 'bold 11px sans-serif';
    g.fillText('기대지 마십시오', 34, 165, 60);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = '9px sans-serif';
    g.fillText('비상시 수동개방', 34, 190, 60);
  });
}

export interface TrainEvent {
  k: 'trainIn' | 'trainOut' | 'doorOpen' | 'doorClose';
  /** Track: 0 inner circle (+1 side), 1 outer circle. */
  i: number;
  /** The day's last train on this track (trainIn). */
  last?: boolean;
  /** Platform centre (filled by station.ts, for distance fall-off). */
  x?: number;
  z?: number;
}

export class Trains {
  readonly group = new THREE.Group();
  readonly events: TrainEvent[] = [];
  /** Per track: train running in (for the arrival boards). */
  readonly arriving = [false, false];
  /** Per track: this cycle has a train; and whether it is the day's last. */
  readonly on = [true, true];
  readonly last = [false, false];
  /** Trains run at this hour (null: not told yet). */
  private serving: boolean | null = null;
  private bodies: THREE.InstancedMesh | null = null;
  private cabs: THREE.InstancedMesh | null = null;
  private bogies: THREE.InstancedMesh | null = null;
  private leaves: THREE.InstancedMesh | null = null;
  private psd: THREE.InstancedMesh | null = null;
  /** Timeline clock (s); the tracks run off it half a cycle apart, until one is set by itself. */
  t = 5;
  private readonly off = [0, T * 0.5];
  /**
   * A car whose body is left out (track, car index from the -z end; -1: none): the ride draws
   * that one itself, open at its windows and doors with its inside behind (sim/metro.ts).
   */
  /** The cars drawn by the ride instead (sim/metro.ts): track, car, and the next car through the gangway (-1: none). */
  hide: [number, number, number] = [-1, -1, -1];
  /** Tracks whose clock stands still but for what is set (the player drives that train: sim/metro.ts). */
  readonly held: [boolean, boolean] = [false, false];
  /** The front of the car the ride draws is left off too (its cab stands open: render/drivecab.ts). */
  static openCab = false;
  readonly ncar: number;
  readonly stopZ: number;
  /** Where the first car's screen doors begin (local z). */
  private readonly door0: number;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private sc = new THREE.Vector3(1, 1, 1);
  private up = new THREE.Vector3(0, 1, 0);

  constructor(
    private plat: Plat,
    private toWorld: ToWorld,
    private yP: number,
    readonly track: number,
    private livery: { band: string; led: string } = { band: '#2f9a48', led: '2  순환' },
    /** Way each track's trains run (+1: towards local +z). */
    readonly run: [number, number] = [1, -1],
    /** Make the meshes now (else on `show`: the timetable runs without them). */
    visual = true,
  ) {
    this.group.name = 'trains';
    this.ncar = Math.floor((2 * plat.hz) / CAR);
    // (a station from a plan has its screen doors spaced from the middle of the platform's edge)
    const mods = plat.edge === undefined ? null : planModules(plat.hz, this.ncar);
    this.stopZ = mods ? mods.stop : -plat.hz + this.ncar * CAR * 0.5;
    this.door0 = this.stopZ - this.ncar * CAR * 0.5;
    if (visual) this.show();
  }

  /** Whether the meshes are there. */
  get shown() {
    return this.bodies !== null;
  }

  /** Make the meshes (materials and boxes shared by every platform with this livery). */
  show() {
    if (this.bodies) return;
    const L = trainLook(this.livery);
    this.bodies = new THREE.InstancedMesh(L.body, L.bodyMats, 2 * this.ncar);
    this.cabs = new THREE.InstancedMesh(L.cabG, L.cabMats, 4);
    this.bogies = new THREE.InstancedMesh(L.bogieG, L.under, 4 * this.ncar);
    this.leaves = new THREE.InstancedMesh(L.leafG, L.leaf, 2 * this.ncar * 8);
    this.psd = new THREE.InstancedMesh(L.psdG, L.pg, 2 * this.ncar * 8);
    for (const im of [this.bodies, this.cabs, this.bogies, this.leaves, this.psd]) {
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      this.group.add(im);
    }
    this.update(0);
  }

  /** Let the meshes go (the shared materials and boxes stay). */
  drop() {
    for (const im of [this.bodies, this.cabs, this.bogies, this.leaves, this.psd]) {
      if (!im) continue;
      im.removeFromParent();
      im.dispose();
    }
    this.bodies = this.cabs = this.bogies = this.leaves = this.psd = null;
  }

  /** Set track `i` `tt` seconds into its cycle, a train on it (the other track keeps its own time). */
  phase(i: number, tt: number) {
    this.off[i] = (((tt - this.t) % T) + T) % T;
    this.on[i] = true;
  }

  /** Seconds into its cycle on track `i`. */
  cycle(i: number) {
    return (this.t + this.off[i]) % T;
  }

  /** A clock for both tracks, half a cycle apart (debug). */
  setClock(t: number) {
    this.t = t;
    this.off[0] = 0;
    this.off[1] = T * 0.5;
  }

  /**
   * The service day: `run` while trains run. When it ends one last train still comes on each
   * track (`flow`: the clock got there by itself, not by a jump), then the tracks stay empty; when
   * it begins the first train comes in at once, the other way's some way behind.
   */
  serve(run: boolean, flow = false) {
    if (run === this.serving) return;
    const first = this.serving === null;
    this.serving = run;
    for (let i = 0; i < 2; i++) {
      const t = this.cycle(i), here = this.on[i] && t < LEAVE1;
      if (first) this.on[i] = run;
      else if (run) {
        this.last[i] = false;
        if (!here) (this.off[i] = (((T - 4 - 40 * i - this.t) % T) + T) % T), (this.on[i] = false);
      } else if (flow) {
        this.last[i] = true;
        if (!here) this.phase(i, T - 12 - 25 * i), (this.on[i] = false);
      } else if (!here) this.on[i] = false;
    }
  }

  /** A train is to come on track `i` at the next turn of its cycle. */
  due(i: number) {
    return this.serving !== false || (this.last[i] && !this.on[i]);
  }

  /** Train position along the platform (local z of its centre) and door opening for track i. */
  state(i: number): { z: number | null; door: number } {
    // (a side without a platform has no train of this station)
    if (this.plat.one !== undefined && this.plat.one !== i) return { z: null, door: 0 };
    const dir = this.run[i];
    if (!this.on[i]) return { z: null, door: 0 };
    const t = this.cycle(i);
    if (t < ARRIVE) {
      const u = t / ARRIVE;
      return { z: this.stopZ - dir * RUN * (1 - u) * (1 - u), door: 0 };
    }
    if (t < LEAVE0) {
      const door = t < OPEN0 ? 0 : t < OPEN1 ? (t - OPEN0) / (OPEN1 - OPEN0) : t < CLOSE0 ? 1 : t < CLOSE1 ? 1 - (t - CLOSE0) / (CLOSE1 - CLOSE0) : 0;
      return { z: this.stopZ, door: door * door * (3 - 2 * door) };
    }
    if (t < LEAVE1) {
      const u = (t - LEAVE0) / (LEAVE1 - LEAVE0);
      return { z: this.stopZ + dir * RUN * u * u, door: 0 };
    }
    return { z: null, door: 0 };
  }

  /** Instance n of `im` at local (lx, y, s0 + ds): on a curve ds goes straight along the car (or, with `half`, the screen-door module) whose middle is at s0 along the doors of track i's side. */
  private put(im: THREE.InstancedMesh | null, n: number, i: number, lx: number, y: number, s0: number, ds = 0, yawOff = 0, half = BOGIE) {
    if (!im) return;
    const p = this.plat;
    if (p.axis) {
      const tx = half === BOGIE ? (i === 0 ? 1 : -1) * this.track : lx, [x, z, yaw] = chordAt(p, tx, doorX(p, i), s0, half), c = Math.cos(yaw), n0 = Math.sin(yaw);
      this.v.set(x + n0 * ds + c * (lx - tx), y, z + c * ds - n0 * (lx - tx));
      this.q.setFromAxisAngle(this.up, yaw + yawOff);
      this.m.compose(this.v, this.q, this.sc);
      im.setMatrixAt(n, this.m);
      return;
    }
    const lz = s0 + ds;
    const [x, z] = this.toWorld(p, lx, lz);
    this.v.set(x, y, z);
    this.q.setFromAxisAngle(this.up, p.yaw + yawOff);
    this.m.compose(this.v, this.q, this.sc);
    im.setMatrixAt(n, this.m);
  }

  update(dt: number, draw = true) {
    if (!this.bodies) draw = false;
    const prev = this.t;
    this.t = (this.t + dt) % (T * 2);
    for (let i = 0; i < 2; i++) if (this.held[i]) this.off[i] = (((this.off[i] - dt) % T) + T) % T;
    const p = this.plat;
    let nb = 0, nc = 0, ng = 0, nl = 0, np = 0;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      // Events at the timeline marks (this frame crossed them).
      const a = (prev + this.off[i]) % T, b = this.cycle(i);
      // A new turn of the cycle: a train or none (after the last one the track stays empty).
      if (b < a) {
        const due = this.due(i);
        if (!due) this.last[i] = false;
        this.on[i] = due;
      }
      const crossed = (m: number) => (a <= b ? a < m && b >= m : a < m || b >= m);
      if (p.one !== undefined && p.one !== i) {
        this.arriving[i] = false;
        continue;
      }
      if (this.on[i]) {
        if (crossed(0.001)) this.events.push({ k: 'trainIn', i, last: this.last[i] });
        if (crossed(OPEN0)) this.events.push({ k: 'doorOpen', i });
        if (crossed(CLOSE0)) this.events.push({ k: 'doorClose', i });
        if (crossed(LEAVE0)) this.events.push({ k: 'trainOut', i });
      }
      this.arriving[i] = this.on[i] && b < ARRIVE + 2;
      if (!draw) continue;
      const st = this.state(i);
      const tx = side * this.track;
      const yBody = this.yP + BODY_H / 2 - 0.3;
      if (st.z !== null) {
        for (let c = 0; c < this.ncar; c++) {
          const cz = st.z - this.ncar * CAR * 0.5 + (c + 0.5) * CAR;
          if (i !== this.hide[0] || (c !== this.hide[1] && c !== this.hide[2])) this.put(this.bodies, nb++, i, tx, yBody, cz);
          for (const e of [-6.8, 6.8]) this.put(this.bogies, ng++, i, tx, this.yP - 0.72, cz, e);
          // Platform-side door leaves of this car, sliding apart.
          const fx = tx - side * inOf(p) * (BODY_W / 2 + 0.025);
          for (const d of [-7.5, -2.5, 2.5, 7.5]) {
            for (const s of [-1, 1]) {
              this.put(this.leaves, nl++, i, fx, this.yP + DOOR_H / 2 + 0.03, cz, d + s * (DOOR_W / 4 + st.door * (DOOR_W / 2 - 0.02)), side > 0 ? 0 : Math.PI);
            }
          }
        }
        for (const e of [-1, 1]) {
          if (Trains.openCab && i === this.hide[0] && this.hide[1] === (e > 0 ? this.ncar - 1 : 0) && e === this.run[i]) continue;
          this.put(this.cabs, nc++, i, tx, yBody, st.z + e * (this.ncar - 1) * CAR * 0.5, e * (CAR * 0.5 - 0.1), e > 0 ? 0 : Math.PI);
        }
      }
      // Screen doors on this side: open with the train's doors (closed when no train).
      for (let c = 0; c < this.ncar; c++) {
        for (let d = 0; d < 4; d++) {
          const lz = this.door0 + c * CAR + (d + 0.5) * (CAR / 4);
          for (const s of [-1, 1]) {
            this.put(this.psd, np++, i, side * (edgeOf(p) - inOf(p) * 0.06), this.yP + 1.07, lz, s * (0.46 + st.door * 0.88), 0, 2.5);
          }
        }
      }
    }
    if (!draw || !this.bodies || !this.cabs || !this.bogies || !this.leaves || !this.psd) return;
    this.bodies.count = nb;
    this.cabs.count = nc;
    this.bogies.count = ng;
    this.leaves.count = nl;
    this.psd.count = np;
    for (const im of [this.bodies, this.cabs, this.bogies, this.leaves, this.psd]) im.instanceMatrix.needsUpdate = true;
  }
}

/** Materials and unit boxes of the trains, one set per livery (shared by every platform that runs it). */
interface TrainLook {
  body: THREE.BoxGeometry;
  cabG: THREE.BoxGeometry;
  bogieG: THREE.BoxGeometry;
  leafG: THREE.BoxGeometry;
  psdG: THREE.BoxGeometry;
  bodyMats: THREE.Material[];
  cabMats: THREE.Material[];
  under: THREE.Material;
  leaf: THREE.Material;
  pg: THREE.Material;
}
const LOOKS = new Map<string, TrainLook>();
function trainLook(livery: { band: string; led: string }): TrainLook {
  const key = `${livery.band}|${livery.led}`;
  let L = LOOKS.get(key);
  if (L) return L;
  const sideT = sideTex(false, livery.band), sideE = sideTex(true, livery.band);
  const side = new THREE.MeshStandardMaterial({ map: sideT, emissiveMap: sideE, emissive: new THREE.Color(0.85, 0.83, 0.76), roughness: 0.32, metalness: 0.55 });
  const roof = new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.7 });
  const under = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.8 });
  const gang = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.9, color: 0x777777 });
  const cab = new THREE.MeshStandardMaterial({ map: cabTex(false, livery.band, livery.led), emissiveMap: cabTex(true, livery.band, livery.led), emissive: new THREE.Color(1, 1, 1), roughness: 0.35, metalness: 0.4 });
  const leaf = new THREE.MeshStandardMaterial({ map: leafTex(livery.band), roughness: 0.35, metalness: 0.5 });
  const pg = new THREE.MeshStandardMaterial({ map: psdTex(), transparent: true, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  L = {
    body: new THREE.BoxGeometry(BODY_W, BODY_H, BODY_L),
    cabG: new THREE.BoxGeometry(BODY_W - 0.06, BODY_H - 0.1, 0.4),
    bogieG: new THREE.BoxGeometry(2.4, 0.75, 2.6),
    leafG: new THREE.BoxGeometry(0.04, DOOR_H, DOOR_W / 2),
    psdG: new THREE.BoxGeometry(0.03, 2.1, 0.92),
    bodyMats: [side, side, roof, under, gang, gang],
    cabMats: [side, side, roof, under, cab, gang],
    under, leaf, pg,
  };
  LOOKS.set(key, L);
  return L;
}
