// Ragdolls: people who go down are no longer turned over about their feet as one stiff piece.
// The moment someone falls (shot, struck, run over, thrown by a blast, held down) their body is
// taken from the pose it was drawn in that frame and handed to a small position-based solver:
// twenty points at the joints (pelvis, belly, neck, head, shoulders, elbows, wrists, hands, hips,
// knees, ankles, toes) with the masses of the body parts, kept together by rigid links and held
// inside the ranges real joints allow (knees and elbows bend one way only; spine, neck, hips and
// shoulders within cones). Every point meets the ground (kerbs, ramps, station stairs), building
// and station walls, the train car's sides and the cars on the road on its own, with friction, so
// a body crumples, rolls down a stair, slumps against a wall or is shoved along by a bumper.
//
// Blows are passed on where they land: a round at the point it struck, along its path; a fist or
// a car where they meet the body; a blast outwards from its centre to every part and upwards.
// A body lying still is put to sleep (not computed) and woken by the next blow or a car touching
// it. Only the nearest MAX_ACTIVE are computed at once; the rest keep the pose they have.
//
// The 20 bone rotations are rebuilt from the points each step (the torso from the pelvis and
// chest triangles, limbs by the shortest turn from their parent's) and written as the same 3 x 4
// bone matrices the baked animation texture holds (render/humans.ts draws them from a row of
// their own), relative to the walker's position and heading (so a body in the moving train car
// is drawn where the car is). Getting up is blended there, from the ragdoll's pose through a
// crouch to standing.
//
// No physics library: about 600 lines of plain arithmetic, nothing to download.
import * as THREE from 'three';
import type { Walker } from '../render/humans';

/** Vehicle footprint half-extents by type (render/traffic.ts CAR_HALF, handed over by main.ts). */
let CAR_HALF: [number, number][] = [[0.93, 2.42]];
export function useCarHalf(t: [number, number][]) {
  CAR_HALF = t;
}

/**
 * Settings worth trying on a real screen (all in one place; see docs/implementation-plan.md,
 * section 34, for what each does).
 */
export const RAG = {
  /** Gravity (m/s²). */
  gravity: 9.8,
  /** Share of a sliding part's speed lost per step in contact with the ground (0..1), below `slideFrom`. */
  friction: 0.32,
  /** Faster than this (m/s along the ground) a part slides: Coulomb friction `mu` (of the push into the ground) instead. */
  slideFrom: 1.4,
  mu: 0.7,
  /** Hitting the ground faster than `bounceFrom` (m/s), a part comes back up with this share of the speed. */
  bounce: 0.2,
  bounceFrom: 4,
  /** Hitting a wall faster than `bounceFrom`: the share of the speed it bounces back with; the slide lost along it per step. */
  wallBounce: 0.25,
  wallFriction: 0.18,
  /** Air drag: share of speed lost per second. */
  drag: 0.08,
  /** Solver passes per step (more: stiffer links, more time). */
  iters: 7,
  /** Steps per second. */
  hz: 90,
  /** How hard joint limits are enforced each pass (0..1). */
  limit: 0.35,
  /** Muscle tone just after the blow: pull towards the pose held (per step), and how long it lasts (s). */
  tone: 0.22,
  toneSecs: 0.5,
  /** Scales of the pushes: rounds, fists and shoves, cars, blasts. */
  shot: 1,
  blow: 1,
  car: 1,
  blast: 1,
  /** Bodies computed at once (the nearest), bodies kept posed in all. */
  maxActive: 16,
  maxBodies: 72,
  /** A body slower than this (m/s) for sleepSecs stops being computed. */
  sleepSpeed: 0.12,
  /** Below this speed (m/s, every part) a lying body is damped by `settle` a step to come to rest. */
  settleSpeed: 0.35,
  settle: 0.12,
  sleepSecs: 0.5,
  /** Getting up: seconds from lying to standing. */
  riseSecs: 1.2,
};

/** A push on a body: velocity change (m/s) at a point, spread over radius r; `all` = share given to the whole body. */
export interface Kick {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  all: number;
}

/** What render/humans.ts reads to draw a body. */
export interface RagView {
  /** 3 x 4 bone matrices (row-major, 12 floats per bone): rest model space -> the walker's model space. */
  bones: Float32Array;
  /** Bumped whenever `bones` changes. */
  ver: number;
  /** Getting up: 0..1 through the blend to standing; -1 while lying. */
  rise: number;
  /** Face down (getting up onto the knees) rather than on the back. */
  prone: boolean;
}

/** Rest joints of a body (model space, per bone x, y, z) and bone end points (same). */
export interface RagRest {
  nb: number;
  piv: ArrayLike<number>;
  ends: ArrayLike<number>;
  /** Walking speed when drawn (m/s, along the heading). */
  speed: number;
}

// Points.
const PEL = 0, BEL = 1, NEC = 2, HED = 3;
const SHL = 4, ELL = 5, WRL = 6, HAL = 7, SHR = 8, ELR = 9, WRR = 10, HAR = 11;
const HIL = 12, KNL = 13, ANL = 14, TOL = 15, HIR = 16, KNR = 17, ANR = 18, TOR = 19;
const NP = 20;
/** Bone each point rides on in the drawn pose. */
const OWNER = [0, 2, 4, 5, 7, 8, 9, 9, 11, 12, 13, 13, 14, 15, 16, 16, 17, 18, 19, 19];
/** Radius (m, before body scale) and mass (kg) per point. */
const RAD = [0.13, 0.13, 0.11, 0.105, 0.065, 0.05, 0.04, 0.045, 0.065, 0.05, 0.04, 0.045, 0.085, 0.06, 0.05, 0.04, 0.085, 0.06, 0.05, 0.04];
const MASS = [11, 12, 8, 5, 2, 2, 1, 0.45, 2, 2, 1, 0.45, 5, 4.5, 2.5, 0.6, 5, 4.5, 2.5, 0.6];
/** Rigid links (lengths from the pose held when the body went down). */
const LINKS: [number, number][] = [
  [PEL, BEL], [BEL, NEC], [NEC, HED], [NEC, SHL], [NEC, SHR], [SHL, SHR], [BEL, SHL], [BEL, SHR],
  [PEL, HIL], [PEL, HIR], [HIL, HIR], [BEL, HIL], [BEL, HIR],
  [SHL, ELL], [ELL, WRL], [WRL, HAL], [SHR, ELR], [ELR, WRR], [WRR, HAR],
  [HIL, KNL], [KNL, ANL], [ANL, TOL], [HIR, KNR], [KNR, ANR], [ANR, TOR],
];
/** Links that may stretch or shorten within a range (share of the held length): spine bend and twist, neck. */
const SPANS: [number, number, number, number][] = [
  [PEL, NEC, 0.8, 1.02], [SHL, HIR, 0.86, 1.06], [SHR, HIL, 0.86, 1.06], [SHL, HIL, 0.84, 1.05], [SHR, HIR, 0.84, 1.05], [BEL, HED, 0.86, 1.02],
];
/** Ranges from the rest pose: ankles and wrists. */
const REST_SPANS: [number, number, number, number][] = [
  [KNL, TOL, 0.88, 1.05], [KNR, TOR, 0.88, 1.05], [ELL, HAL, 0.84, 1.01], [ELR, HAR, 0.84, 1.01],
];
/** Parts that must not pass through each other (minimum distance, m). */
const APART: [number, number, number][] = [
  [KNL, KNR, 0.13], [ANL, ANR, 0.11], [TOL, TOR, 0.09], [HAL, PEL, 0.15], [HAR, PEL, 0.15], [HED, PEL, 0.3], [HAL, HED, 0.12], [HAR, HED, 0.12],
];
/** Limb chains: bone, from point, to point (the bone's direction). */
const ARM_L: [number, number, number][] = [[7, SHL, ELL], [8, ELL, WRL], [9, WRL, HAL]];
const ARM_R: [number, number, number][] = [[11, SHR, ELR], [12, ELR, WRR], [13, WRR, HAR]];
const LEG_L: [number, number, number][] = [[14, HIL, KNL], [15, KNL, ANL], [16, ANL, TOL]];
const LEG_R: [number, number, number][] = [[17, HIR, KNR], [18, KNR, ANR], [19, ANR, TOR]];
/** Bones placed at a point (the rest come from their parent). */
const AT: [number, number][] = [[0, PEL], [2, BEL], [4, NEC], [7, SHL], [8, ELL], [9, WRL], [11, SHR], [12, ELR], [13, WRR], [14, HIL], [15, KNL], [16, ANL], [17, HIR], [18, KNR], [19, ANR]];

type Mode = 'street' | 'under' | 'room';

interface GameQ {
  ground_y(x: number, z: number): number;
  resolve_circle(x: number, z: number, r: number): ArrayLike<number>;
  under_point?(x: number, z: number, y: number, r: number): ArrayLike<number>;
}
interface CarQ {
  x: number;
  z: number;
  yaw: number;
  t: number;
  y?: number;
}

export interface RagDeps {
  game: GameQ;
  /** The body as drawn last frame: world bone matrices (3 x 4 row-major, incl. scale) into `out`, and its rest data. */
  pose(w: Walker, out: Float32Array): RagRest | null;
  /** Vehicles that can touch a body (traffic, the player's, police, wrecks). */
  cars(): readonly CarQ[];
  /** Camera position (nearest bodies are computed first). */
  eye(): { x: number; z: number };
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
const _pu = new THREE.Vector3(), _pt = new THREE.Vector3(), _pa = new THREE.Vector3(), _pw = new THREE.Vector3();
const _qr = new THREE.Quaternion();

/** Clamp an angle into [lo, hi]; outside, go to whichever bound is nearer around the circle. */
function clampWrap(a: number, lo: number, hi: number): number {
  if (a >= lo && a <= hi) return a;
  const TAU = Math.PI * 2;
  const dLo = (((lo - a) % TAU) + TAU) % TAU; // turning up to lo
  const dHi = (((a - hi) % TAU) + TAU) % TAU; // turning down to hi
  return dLo < dHi ? lo : hi;
}
const _m = new THREE.Matrix4();
const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sz = new THREE.Vector3();
const PA = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const CA = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

/** Rotation whose columns are (side, up, forward) built from an up and a side direction. */
function frameQ(ux: number, uy: number, uz: number, sx: number, sy: number, sz: number, out: THREE.Quaternion) {
  _sy.set(ux, uy, uz).normalize();
  _sx.set(sx, sy, sz);
  _sx.addScaledVector(_sy, -_sx.dot(_sy));
  if (_sx.lengthSq() < 1e-10) _sx.set(1, 0, 0).addScaledVector(_sy, -_sy.x);
  _sx.normalize();
  _sz.crossVectors(_sx, _sy);
  _m.makeBasis(_sx, _sy, _sz);
  return out.setFromRotationMatrix(_m);
}

/** What a grip on the collar holds. */
const COLLAR = [NEC, SHL, SHR];

export class Ragdoll implements RagView {
  bones: Float32Array;
  ver = 0;
  rise = -1;
  prone = false;
  /** Points: position, previous position (Verlet), ground height under each this step. */
  readonly x = new Float32Array(NP * 3);
  readonly p = new Float32Array(NP * 3);
  private g = new Float32Array(NP);
  private gHas = new Uint8Array(NP);
  readonly r = new Float32Array(NP);
  private iw = new Float32Array(NP);
  private len: Float32Array;
  private spans: Float32Array;
  private rest: Float32Array;
  /** Held pose (for muscle tone): offsets from the pelvis, and the pelvis frame then. */
  private off = new Float32Array(NP * 3);
  /** World rotations of the bones and of the pelvis / chest frames when the body went down. */
  private q0: THREE.Quaternion[] = [];
  private qp0 = new THREE.Quaternion();
  private qc0 = new THREE.Quaternion();
  /** Limb directions then (unit, world), per chain bone. */
  private d0 = new Float32Array(20 * 3);
  /** Rest joints (model units) of this body. */
  private piv: Float32Array;
  readonly nb: number;
  readonly scale: number;
  /** Heading of the frame the bones are written in. */
  yaw0: number;
  /** Seconds since it went down, since it was last moving, in this state. */
  t = 0;
  calmT = 0;
  awake = true;
  /** Asleep because it lay still (not merely frozen for the budget). */
  still = false;
  mode: Mode;
  floor0: number;
  keep?: (x: number, z: number) => [number, number];
  /** Tops above the street a part can land on (roofs, parked cars: play/tumble.ts for the protagonist): absolute height at most `y`, or -Infinity. */
  over?: (x: number, z: number, y: number) => number;
  tone: number;
  thudT = 0;
  /** Frame it was last listed (bodies whose walker is gone are let go). */
  seen = 0;
  /** World rotations of the bones this step (for writing the matrices). */
  private W: THREE.Quaternion[] = [];
  private P = new Float32Array(20 * 3);

  constructor(readonly w: Walker, rest: RagRest, B: Float32Array, mode: Mode, readonly h: number) {
    const nb = (this.nb = rest.nb);
    this.scale = w.scale;
    this.yaw0 = w.yaw;
    this.mode = mode;
    this.floor0 = w.y;
    this.keep = (w as { keep?: (x: number, z: number) => [number, number] }).keep;
    this.over = (w as { over?: (x: number, z: number, y: number) => number }).over;
    this.bones = new Float32Array(nb * 12);
    this.piv = Float32Array.from(rest.piv as ArrayLike<number>);
    const s = w.scale;
    for (let b = 0; b < 20; b++) {
      this.q0.push(new THREE.Quaternion());
      this.W.push(new THREE.Quaternion());
    }
    // Rest points (model units) of each point.
    const pv = rest.piv, en = rest.ends;
    const restPt = (i: number): [number, number, number] => {
      const b = OWNER[i];
      const P = [pv[b * 3], pv[b * 3 + 1], pv[b * 3 + 2]] as [number, number, number];
      const E = [en[b * 3], en[b * 3 + 1], en[b * 3 + 2]] as [number, number, number];
      if (i === HED) return [P[0] + (E[0] - P[0]) * 0.45, P[1] + (E[1] - P[1]) * 0.45, P[2] + (E[2] - P[2]) * 0.45 + 0.015];
      if (i === HAL || i === HAR) return [P[0] + (E[0] - P[0]) * 2.2, P[1] + (E[1] - P[1]) * 2.2, P[2] + (E[2] - P[2]) * 2.2];
      if (i === TOL || i === TOR) return [E[0], E[1] + 0.035, E[2] - 0.02];
      return P;
    };
    const restW = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) {
      const [rx, ry, rz] = restPt(i);
      restW[i * 3] = rx;
      restW[i * 3 + 1] = ry;
      restW[i * 3 + 2] = rz;
      const o = OWNER[i] * 12;
      this.x[i * 3] = B[o] * rx + B[o + 1] * ry + B[o + 2] * rz + B[o + 3];
      this.x[i * 3 + 1] = B[o + 4] * rx + B[o + 5] * ry + B[o + 6] * rz + B[o + 7];
      this.x[i * 3 + 2] = B[o + 8] * rx + B[o + 9] * ry + B[o + 10] * rz + B[o + 11];
      this.r[i] = RAD[i] * s;
      this.iw[i] = 1 / MASS[i];
    }
    // Bone rotations then (the matrices carry the scale: divide it out).
    for (let b = 0; b < 20; b++) {
      const o = b * 12;
      _m.set(B[o] / s, B[o + 1] / s, B[o + 2] / s, 0, B[o + 4] / s, B[o + 5] / s, B[o + 6] / s, 0, B[o + 8] / s, B[o + 9] / s, B[o + 10] / s, 0, 0, 0, 0, 1);
      this.q0[b].setFromRotationMatrix(_m).normalize();
    }
    const X = this.x;
    const d = (a: number, b: number) => Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
    this.len = Float32Array.from(LINKS.map(([a, b]) => d(a, b)));
    this.spans = Float32Array.from(SPANS.map(([a, b]) => d(a, b)));
    this.rest = Float32Array.from(REST_SPANS.map(([a, b]) => s * Math.hypot(restW[a * 3] - restW[b * 3], restW[a * 3 + 1] - restW[b * 3 + 1], restW[a * 3 + 2] - restW[b * 3 + 2])));
    this.frames(this.qp0, this.qc0);
    for (const ch of [ARM_L, ARM_R, LEG_L, LEG_R]) for (const [b, a, c] of ch) this.dir(a, c, this.d0, b);
    this.dir(NEC, HED, this.d0, 4);
    for (let i = 0; i < NP; i++) for (let k = 0; k < 3; k++) this.off[i * 3 + k] = X[i * 3 + k] - X[PEL * 3 + k];
    // Moving as they were (walking, running) when it happened.
    const sp = Math.min(7, Math.max(w.v || 0, rest.speed || 0));
    const vx = Math.sin(w.yaw) * sp * h, vz = Math.cos(w.yaw) * sp * h;
    for (let i = 0; i < NP; i++) {
      this.p[i * 3] = X[i * 3] - vx;
      this.p[i * 3 + 1] = X[i * 3 + 1];
      this.p[i * 3 + 2] = X[i * 3 + 2] - vz;
    }
    const st = (w as { st?: string; dead?: boolean }).st;
    const limp = (w as { limp?: number }).limp;
    this.tone = limp !== undefined ? limp : (w as { dead?: boolean }).dead ? 0.55 : st === 'fly' ? 0.4 : 1;
    this.output(w);
  }

  /** Unit direction a -> c into out[k]. */
  private dir(a: number, c: number, out: Float32Array, k: number) {
    const X = this.x;
    const dx = X[c * 3] - X[a * 3], dy = X[c * 3 + 1] - X[a * 3 + 1], dz = X[c * 3 + 2] - X[a * 3 + 2];
    const l = Math.hypot(dx, dy, dz) || 1;
    out[k * 3] = dx / l;
    out[k * 3 + 1] = dy / l;
    out[k * 3 + 2] = dz / l;
  }

  /** Pelvis and chest frames from the points. */
  private frames(qp: THREE.Quaternion, qc: THREE.Quaternion) {
    const X = this.x;
    const v = (a: number, b: number, k: number) => X[b * 3 + k] - X[a * 3 + k];
    frameQ(v(PEL, BEL, 0), v(PEL, BEL, 1), v(PEL, BEL, 2), v(HIR, HIL, 0), v(HIR, HIL, 1), v(HIR, HIL, 2), qp);
    frameQ(v(BEL, NEC, 0), v(BEL, NEC, 1), v(BEL, NEC, 2), v(SHR, SHL, 0), v(SHR, SHL, 1), v(SHR, SHL, 2), qc);
  }

  /** Velocity change at a point (see Kick). */
  kick(k: Kick) {
    const X = this.x, P = this.p, h = this.h;
    const r2 = Math.max(0.01, k.r * k.r);
    for (let i = 0; i < NP; i++) {
      const dx = X[i * 3] - k.x, dy = X[i * 3 + 1] - k.y, dz = X[i * 3 + 2] - k.z;
      const f = k.all + (1 - k.all) * Math.exp(-(dx * dx + dy * dy + dz * dz) / r2);
      P[i * 3] -= k.vx * f * h;
      P[i * 3 + 1] -= k.vy * f * h;
      P[i * 3 + 2] -= k.vz * f * h;
    }
    this.wake();
  }

  /** Thrown by a blast at (x, y, z) of radius R: outwards from the centre and up, per part. */
  blast(x: number, y: number, z: number, R: number, k: number) {
    const X = this.x, P = this.p, h = this.h;
    let any = false;
    for (let i = 0; i < NP; i++) {
      const dx = X[i * 3] - x, dy = X[i * 3 + 1] - y, dz = X[i * 3 + 2] - z;
      const d = Math.hypot(dx, dy * 0.5, dz) || 0.01;
      const f = Math.max(0, 1 - d / (R * 1.3));
      if (f <= 0) continue;
      any = true;
      const out = (3 + 9 * f) * k, up = (f > 0.15 ? 2.5 + 6 * f : 0.5) * k;
      P[i * 3] -= (dx / d) * out * h;
      P[i * 3 + 1] -= (Math.max(0, dy / d) * out * 0.3 + up) * h;
      P[i * 3 + 2] -= (dz / d) * out * h;
    }
    if (any) this.wake();
    return any;
  }

  wake() {
    this.awake = true;
    this.still = false;
    this.calmT = 0;
  }

  /** Pelvis position (world). */
  get px() {
    return this.x[0];
  }
  get pz() {
    return this.x[2];
  }

  /** One solver step; returns the hardest landing speed of the pelvis, belly or head (m/s, 0 none). */
  step(game: GameQ, cars: readonly CarQ[], carV: WeakMap<object, [number, number]>) {
    const X = this.x, P = this.p, h = this.h, n = NP;
    const keepV = 1 - RAG.drag * h;
    const gh = RAG.gravity * h * h;
    // Integrate (displacements capped at 0.45 m a step against blow-ups).
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      let vx = (X[o] - P[o]) * keepV, vy = (X[o + 1] - P[o + 1]) * keepV, vz = (X[o + 2] - P[o + 2]) * keepV;
      const v2 = vx * vx + vy * vy + vz * vz;
      if (v2 > 0.2) {
        const k = 0.45 / Math.sqrt(v2);
        vx *= k;
        vy *= k;
        vz *= k;
      }
      P[o] = X[o];
      P[o + 1] = X[o + 1];
      P[o + 2] = X[o + 2];
      X[o] += vx;
      X[o + 1] += vy - gh;
      X[o + 2] += vz;
    }
    // Held by the collar (play/oust.ts): neck and shoulders follow the hands, the rest trails.
    const w = this.w as { grip?: { x: number; y: number; z: number } | null; through?: object | null };
    if (w.grip) {
      const gx = w.grip.x - P[NEC * 3], gy = w.grip.y - P[NEC * 3 + 1], gz = w.grip.z - P[NEC * 3 + 2];
      const k = Math.min(0.22, (9 * h) / Math.max(1e-3, Math.hypot(gx, gy, gz)));
      for (const i of COLLAR) {
        X[i * 3] = P[i * 3] + gx * k;
        X[i * 3 + 1] = P[i * 3 + 1] + gy * k;
        X[i * 3 + 2] = P[i * 3 + 2] + gz * k;
      }
      this.calmT = 0;
    }
    // Walls and floors where each part now is.
    this.collideWorld(game);
    // Muscle tone fading out: a damped drive (on the speeds, so it cannot pump energy in) towards
    // the held shape about the pelvis, turned with it.
    const tk = this.t < RAG.toneSecs ? RAG.tone * this.tone * (1 - this.t / RAG.toneSecs) ** 2 : 0;
    if (tk > 0.001) {
      this.frames(_q, _q2);
      _q.multiply(_q3.copy(this.qp0).invert());
      const vpx = X[0] - P[0], vpy = X[1] - P[1], vpz = X[2] - P[2];
      const kd = Math.min(1, tk * 3);
      for (let i = 1; i < n; i++) {
        const o = i * 3;
        _v.set(this.off[o], this.off[o + 1], this.off[o + 2]).applyQuaternion(_q);
        const ex = X[0] + _v.x - X[o], ey = X[1] + _v.y - X[o + 1], ez = X[2] + _v.z - X[o + 2];
        const rx = X[o] - P[o] - vpx, ry = X[o + 1] - P[o + 1] - vpy, rz = X[o + 2] - P[o + 2] - vpz;
        P[o] -= ex * tk * 0.5 - rx * kd;
        P[o + 1] -= ey * tk * 0.5 - ry * kd;
        P[o + 2] -= ez * tk * 0.5 - rz * kd;
      }
    }
    for (let it = 0; it < RAG.iters; it++) {
      for (let k = 0; k < LINKS.length; k++) this.link(LINKS[k][0], LINKS[k][1], this.len[k], this.len[k]);
      for (let k = 0; k < SPANS.length; k++) this.link(SPANS[k][0], SPANS[k][1], this.spans[k] * SPANS[k][2], this.spans[k] * SPANS[k][3]);
      for (let k = 0; k < REST_SPANS.length; k++) this.link(REST_SPANS[k][0], REST_SPANS[k][1], this.rest[k] * REST_SPANS[k][2], this.rest[k] * REST_SPANS[k][3]);
      for (const [a, b, m] of APART) this.link(a, b, m * this.scale, Infinity);
      if (it % 2 === 0 || it === RAG.iters - 1) this.limits();
      this.floorClamp();
      this.wallClamp();
    }
    // Against a wall: the speed into it is lost, and some of the slide along it.
    for (let i = 0; i < n; i++) {
      if (!this.wHas[i]) continue;
      const o = i * 3, nx = this.wn[i * 2], nz = this.wn[i * 2 + 1];
      if (nx * X[o] + nz * X[o + 2] - this.wd[i] > 0.02) continue;
      const vn = (X[o] - P[o]) * nx + (X[o + 2] - P[o + 2]) * nz;
      // No speed into the wall (a hard hit bounces off a little), and being pushed out of it does
      // not throw the part off it.
      const cap = 0.5 * h;
      if (vn < 0 || vn > cap) {
        const dv = vn < 0 ? vn * (-vn > RAG.bounceFrom * h ? 1 + RAG.wallBounce : 1) : vn - cap;
        P[o] += nx * dv;
        P[o + 2] += nz * dv;
      }
      P[o] += (X[o] - P[o]) * RAG.wallFriction;
      P[o + 2] += (X[o + 2] - P[o + 2]) * RAG.wallFriction;
    }
    if (this.mode === 'street' && cars.length) this.collideCars(cars, carV);
    // Landing and friction: a part touching the floor loses its fall (a hard landing bounces a
    // little) and part of its slide: slow, a share per step (it comes to rest); fast, Coulomb
    // friction from how hard it is pressed down (a thrown body slides and rolls on).
    let thud = 0;
    const fr = RAG.friction, slide = RAG.slideFrom * h, gh0 = gh;
    for (let i = 0; i < n; i++) {
      if (!this.gHas[i]) continue;
      const o = i * 3;
      if (X[o + 1] > this.g[i] + this.r[i] + 0.012) continue;
      const vy = X[o + 1] - P[o + 1];
      let press = gh0;
      if (vy < 0) {
        if ((i === PEL || i === BEL || i === HED) && -vy / h > thud) thud = -vy / h;
        press -= vy;
        P[o + 1] = -vy > RAG.bounceFrom * h ? X[o + 1] + vy * RAG.bounce : X[o + 1];
      } else if (vy > 0.6 * h) P[o + 1] = X[o + 1] - 0.6 * h; // lifted onto a kerb or step edge: no throw upwards
      const tx = X[o] - P[o], tz = X[o + 2] - P[o + 2], tl = Math.hypot(tx, tz);
      const k = tl < slide ? fr : Math.min(1, (RAG.mu * press) / tl);
      P[o] += tx * k;
      P[o + 2] += tz * k;
    }
    this.t += h;
    // Still?
    let v2 = 0;
    for (let i = 0; i < n * 3; i++) {
      const d = X[i] - P[i];
      v2 = Math.max(v2, d * d);
    }
    const vmax = Math.sqrt(v2) / h;
    // Settling: once every part is slow, bleed the last of the motion away so that small
    // contact-versus-limit fights do not keep a lying body twitching.
    if (this.t > 0.8 && vmax < RAG.settleSpeed) {
      const k = 1 - RAG.settle;
      for (let i = 0; i < n * 3; i++) P[i] = X[i] - (X[i] - P[i]) * k;
    }
    if (vmax < RAG.sleepSpeed && this.t > 0.6) this.calmT += h;
    else this.calmT = 0;
    if (this.calmT > RAG.sleepSecs || this.t > 14 || (this.t > 5 && vmax < RAG.settleSpeed)) {
      this.awake = false;
      this.still = true;
    }
    return thud;
  }

  /** Distance between two points kept within [lo, hi] (by inverse masses). */
  private link(a: number, b: number, lo: number, hi: number) {
    const X = this.x, ao = a * 3, bo = b * 3;
    const dx = X[bo] - X[ao], dy = X[bo + 1] - X[ao + 1], dz = X[bo + 2] - X[ao + 2];
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) return;
    const want = d < lo ? lo : d > hi ? hi : d;
    if (want === d) return;
    const wa = this.iw[a], wb = this.iw[b];
    const k = (d - want) / d / (wa + wb);
    X[ao] += dx * k * wa;
    X[ao + 1] += dy * k * wa;
    X[ao + 2] += dz * k * wa;
    X[bo] -= dx * k * wb;
    X[bo + 1] -= dy * k * wb;
    X[bo + 2] -= dz * k * wb;
  }

  /**
   * Turn the segment j-c about j towards target t, and the parent's point p about j the other way
   * (an angle constraint: shares go by m·l², so the joint stop slows the heavier side less and
   * the parent is counter-turned instead of the whole body being dragged round).
   */
  private pull(c: number, j: number, p: number, tx: number, ty: number, tz: number) {
    const X = this.x, co = c * 3, jo = j * 3, po = p * 3;
    const u = _pu.set(X[co] - X[jo], X[co + 1] - X[jo + 1], X[co + 2] - X[jo + 2]);
    const t = _pt.set(tx - X[jo], ty - X[jo + 1], tz - X[jo + 2]);
    const lc = u.length(), lt = t.length();
    if (lc < 1e-6 || lt < 1e-6) return;
    const ang = Math.acos(Math.max(-1, Math.min(1, u.dot(t) / (lc * lt))));
    if (ang < 1e-5) return;
    const axis = _pa.crossVectors(u, t);
    if (axis.lengthSq() < 1e-12) return;
    axis.normalize();
    const w = _pw.set(X[po] - X[jo], X[po + 1] - X[jo + 1], X[po + 2] - X[jo + 2]);
    const ic = lc * lc / this.iw[c], ip = w.lengthSq() / this.iw[p];
    const fc = ip / (ic + ip);
    const th = ang * RAG.limit;
    const cx = X[jo] + u.x, cy = X[jo + 1] + u.y, cz = X[jo + 2] + u.z;
    const px = X[jo] + w.x, py = X[jo + 1] + w.y, pz = X[jo + 2] + w.z;
    u.applyQuaternion(_qr.setFromAxisAngle(axis, th * fc));
    w.applyQuaternion(_qr.setFromAxisAngle(axis, -th * (1 - fc)));
    // New places, then all three shifted back so their centre of mass stays where it was
    // (otherwise every correction would push the body along and add momentum).
    const dcx = X[jo] + u.x - cx, dcy = X[jo + 1] + u.y - cy, dcz = X[jo + 2] + u.z - cz;
    const dpx = X[jo] + w.x - px, dpy = X[jo + 1] + w.y - py, dpz = X[jo + 2] + w.z - pz;
    const mc = 1 / this.iw[c], mp = 1 / this.iw[p], mj = 1 / this.iw[j], m = mc + mp + mj;
    const sx = (mc * dcx + mp * dpx) / m, sy = (mc * dcy + mp * dpy) / m, sz = (mc * dcz + mp * dpz) / m;
    X[co] = cx + dcx - sx;
    X[co + 1] = cy + dcy - sy;
    X[co + 2] = cz + dcz - sz;
    X[po] = px + dpx - sx;
    X[po + 1] = py + dpy - sy;
    X[po + 2] = pz + dpz - sz;
    X[jo] -= sx;
    X[jo + 1] -= sy;
    X[jo + 2] -= sz;
  }

  /**
   * Joint ranges. Swing limits on the child's direction in its parent's frame (side x, up y,
   * forward z); hinges keep the shin behind the thigh and the forearm in front of the upper arm,
   * bending in their own plane only. Corrections are angle constraints (see `pull`).
   */
  private limits() {
    const X = this.x;
    this.frames(_q, _q2);
    // Pelvis axes, chest axes (world).
    const pa = PA, ca = CA;
    pa[0].set(1, 0, 0).applyQuaternion(_q);
    pa[1].set(0, 1, 0).applyQuaternion(_q);
    pa[2].set(0, 0, 1).applyQuaternion(_q);
    ca[0].set(1, 0, 0).applyQuaternion(_q2);
    ca[1].set(0, 1, 0).applyQuaternion(_q2);
    ca[2].set(0, 0, 1).applyQuaternion(_q2);
    // Swing limits. The child's direction in the parent frame is read as two angles: `a`, the
    // swing from the rest axis (up `ds` = 1, down -1) towards the frame's forward, and `b`, the
    // tilt out to the side (`side` mirrors x so +b is away from the body). Each is clamped to its
    // range, out-of-range angles going to the nearer bound across the wrap, and the direction is
    // rebuilt from the clamped pair, so the target is always a valid, continuous direction.
    const cone = (j: number, c: number, p: number, ax: THREE.Vector3[], side: number, ds: number, alo: number, ahi: number, blo: number, bhi: number) => {
      const jo = j * 3, co = c * 3;
      _v.set(X[co] - X[jo], X[co + 1] - X[jo + 1], X[co + 2] - X[jo + 2]);
      const l = _v.length();
      if (l < 1e-5) return;
      _v.divideScalar(l);
      const sx = Math.max(-1, Math.min(1, _v.dot(ax[0]) * side));
      const ry = _v.dot(ax[1]) * ds, fz = _v.dot(ax[2]);
      const a = Math.atan2(fz, ry), b = Math.asin(sx);
      const na = clampWrap(a, alo, ahi), nb = Math.min(bhi, Math.max(blo, b));
      if (na === a && nb === b) return;
      const cb = Math.cos(nb), ca2 = Math.cos(na) * cb * ds, sa = Math.sin(na) * cb;
      _v2.copy(ax[0]).multiplyScalar(Math.sin(nb) * side).addScaledVector(ax[1], ca2).addScaledVector(ax[2], sa);
      this.pull(c, j, p, X[jo] + _v2.x * l, X[jo + 1] + _v2.y * l, X[jo + 2] + _v2.z * l);
    };
    // Spine (chest over the pelvis), neck (head over the chest): bend forward more than back.
    cone(BEL, NEC, PEL, pa, 1, 1, -0.45, 0.9, -0.45, 0.45);
    cone(NEC, HED, BEL, ca, 1, 1, -0.6, 0.85, -0.6, 0.6);
    // Hips: flexion to about 115 degrees, extension 25, out 50, in 20.
    cone(HIL, KNL, BEL, pa, 1, -1, -0.45, 2.0, -0.35, 0.87);
    cone(HIR, KNR, BEL, pa, -1, -1, -0.45, 2.0, -0.35, 0.87);
    // Shoulders: nearly free (up to overhead), but not far behind the back or across the chest.
    cone(SHL, ELL, BEL, ca, 1, -1, -0.9, 3.0, -0.5, 1.5);
    cone(SHR, ELR, BEL, ca, -1, -1, -0.9, 3.0, -0.5, 1.5);
    // Knees and elbows.
    this.hinge(HIL, KNL, ANL, pa, 1, -1);
    this.hinge(HIR, KNR, ANR, pa, -1, -1);
    this.hinge(SHL, ELL, WRL, ca, 1, 1);
    this.hinge(SHR, ELR, WRR, ca, -1, 1);
  }

  /**
   * One-way hinge at j between segments a-j and j-c: the second segment may only swing to the
   * `sense` side (+1 forwards, -1 backwards) of the first, in the plane holding the first segment
   * and the parent frame's forward axis.
   */
  private hinge(a: number, j: number, c: number, ax: THREE.Vector3[], side: number, sense: number) {
    const X = this.x, ao = a * 3, jo = j * 3, co = c * 3;
    const u = _v.set(X[jo] - X[ao], X[jo + 1] - X[ao + 1], X[jo + 2] - X[ao + 2]);
    if (u.lengthSq() < 1e-10) return;
    u.normalize();
    // Forward of the limb. Knees bend about the pelvis side axis (the hip cone keeps the thigh
    // well away from it); elbows use the chest forward with the arm's own direction taken out,
    // and are left free where that is ill-defined rather than flipping between axes.
    const f = _v2;
    if (sense < 0) f.crossVectors(ax[0], u).multiplyScalar(-1);
    else f.copy(ax[2]).addScaledVector(u, -ax[2].dot(u));
    if (f.lengthSq() < 0.09) return;
    f.normalize();
    const sd = _v3.crossVectors(u, f);
    const s = _sx.set(X[co] - X[jo], X[co + 1] - X[jo + 1], X[co + 2] - X[jo + 2]);
    const l = s.length();
    if (l < 1e-6) return;
    const along = s.dot(u), fw = s.dot(f) * sense, sw = s.dot(sd);
    const swMax = 0.12 * l;
    let nf = fw, ns = sw;
    if (nf < -0.03 * l) nf = -0.03 * l;
    if (ns > swMax) ns = swMax;
    if (ns < -swMax) ns = -swMax;
    if (nf === fw && ns === sw) return;
    // Rebuild the segment with the corrected components, its length kept.
    const t = _sy.copy(u).multiplyScalar(along).addScaledVector(f, nf * sense).addScaledVector(sd, ns);
    t.multiplyScalar(l / (t.length() || 1));
    void side;
    this.pull(c, j, a, X[jo] + t.x, X[jo + 1] + t.y, X[jo + 2] + t.z);
  }

  /** Floors and walls for every part at its new place (one query each a step). */
  private collideWorld(game: GameQ) {
    const X = this.x, P = this.p;
    for (let i = 0; i < NP; i++) {
      const o = i * 3, r = this.r[i];
      if (this.mode === 'room') {
        this.g[i] = this.floor0;
        this.gHas[i] = 1;
        if (this.keep) {
          const [kx, kz] = this.keep(X[o], X[o + 2]);
          if (kx !== X[o] || kz !== X[o + 2]) this.wall(i, kx, kz);
        }
        continue;
      }
      if (this.mode === 'under') {
        const q = game.under_point ? game.under_point(X[o], X[o + 2], X[o + 1] - r, r) : null;
        if (q) {
          if (q[0] !== X[o] || q[1] !== X[o + 2]) this.wall(i, q[0], q[1]);
          if (q[2] === q[2]) {
            this.g[i] = q[2];
            this.gHas[i] = 1;
            continue;
          }
        }
        // No floor found near this height: keep the last one (falling a little further).
        if (!this.gHas[i]) this.g[i] = this.floor0;
        if (X[o + 1] < this.g[i] - 2.5) {
          this.gHas[i] = 1;
        }
        continue;
      }
      // A part that has hardly moved since it was last looked at keeps what was found then.
      const ex = X[o] - this.sx[i], ez = X[o + 2] - this.sz[i];
      if (this.gHas[i] && ex * ex + ez * ez < 0.0009 && !this.over) continue;
      const x = X[o], z = X[o + 2], e = r * 0.7;
      // Over a roof or a parked car (asked from where the part was before this step too, so a
      // fast fall cannot pass through a top between two steps): its top is the floor and the
      // walls of the street below do not apply.
      const top = this.over ? this.over(x, z, Math.max(X[o + 1], P[o + 1]) - r + 0.05) : -Infinity;
      const gy = game.ground_y(x, z);
      this.wHas[i] = 0;
      if (top <= gy + 0.3) {
        const q = game.resolve_circle(x, z, Math.max(r, 0.1));
        if (q[0] !== Math.fround(x) || q[1] !== Math.fround(z)) this.wall(i, q[0], q[1]);
      }
      // The highest floor under the part's footprint: it rests on a kerb or stair edge rather
      // than dropping to the lower side and being lifted back.
      this.g[i] = Math.max(top, gy, game.ground_y(x + e, z), game.ground_y(x - e, z), game.ground_y(x, z + e), game.ground_y(x, z - e));
      this.gHas[i] = 1;
      this.sx[i] = x;
      this.sz[i] = z;
    }
  }
  /** Where each part's floor was last looked up. */
  private sx = new Float32Array(NP);
  private sz = new Float32Array(NP);

  /**
   * A wall found pushing part i out to (x, z): kept as a plane (normal along the push) that the
   * part may not cross for the rest of this step, every solver pass (contact as a constraint).
   */
  private wall(i: number, x: number, z: number) {
    const X = this.x, o = i * 3;
    let nx = x - X[o], nz = z - X[o + 2];
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-7) return;
    nx /= nl;
    nz /= nl;
    this.wn[i * 2] = nx;
    this.wn[i * 2 + 1] = nz;
    this.wd[i] = nx * x + nz * z;
    this.wHas[i] = 1;
  }
  private wn = new Float32Array(NP * 2);
  private wd = new Float32Array(NP);
  private wHas = new Uint8Array(NP);

  /** Parts behind their wall plane are moved onto it (the speed this gives is capped after the passes). */
  private wallClamp() {
    const X = this.x;
    for (let i = 0; i < NP; i++) {
      if (!this.wHas[i]) continue;
      const o = i * 3, nx = this.wn[i * 2], nz = this.wn[i * 2 + 1];
      const d = this.wd[i] - (nx * X[o] + nz * X[o + 2]);
      if (d <= 0) continue;
      X[o] += nx * d;
      X[o + 2] += nz * d;
    }
  }

  /** Parts below their floor are lifted onto it (the speed this gives is capped after the passes). */
  private floorClamp() {
    const X = this.x;
    for (let i = 0; i < NP; i++) {
      if (!this.gHas[i]) continue;
      const m = this.g[i] + this.r[i], o = i * 3 + 1;
      if (X[o] < m) X[o] = m;
    }
  }

  /** Vehicles: boxes the parts are pushed out of (onto the top when coming from above), given their speed. */
  private collideCars(cars: readonly CarQ[], carV: WeakMap<object, [number, number]>) {
    const X = this.x, P = this.p, h = this.h;
    const cx = X[0], cz = X[2];
    // The vehicle they are dragged out of does not hold them, until they are clear of it.
    const from = this.w as { through?: object | null; grip?: unknown };
    for (const c of cars) {
      if (c === from.through) {
        if (!from.grip && !this.touches([c])) from.through = null;
        else continue;
      }
      if (Math.abs(c.x - cx) > 7 || Math.abs(c.z - cz) > 7) continue;
      const half = CAR_HALF[c.t] ?? CAR_HALF[0];
      const hw = half[0], hl = half[1];
      const H = c.t === 5 ? 3.1 : c.t === 4 || c.t === 8 ? 2.1 : c.t >= 10 ? 1.1 : 1.45;
      const base = c.y ?? this.g[0];
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      const v = carV.get(c) ?? [0, 0];
      let touched = false;
      for (let i = 0; i < NP; i++) {
        const o = i * 3, r = this.r[i];
        const dx = X[o] - c.x, dz = X[o + 2] - c.z;
        // Local: lx across, lz along the car.
        const lx = dx * co - dz * s, lz = dx * s + dz * co;
        const top = base + H;
        if (Math.abs(lx) > hw + r || Math.abs(lz) > hl + r || X[o + 1] > top + r || X[o + 1] < base - r) continue;
        touched = true;
        const ex = hw + r - Math.abs(lx), ez = hl + r - Math.abs(lz), ey = top + r - X[o + 1];
        const wasAbove = P[o + 1] >= top + r * 0.5;
        if (wasAbove || (ey < ex && ey < ez)) {
          X[o + 1] = top + r;
          // Riding on the roof or bonnet: carried along with some slip.
          const rx = X[o] - P[o] - v[0] * h, rz = X[o + 2] - P[o + 2] - v[1] * h;
          P[o] = X[o] - (v[0] * h + rx * 0.7);
          P[o + 2] = X[o + 2] - (v[1] * h + rz * 0.7);
          if (P[o + 1] < X[o + 1]) P[o + 1] = X[o + 1];
          continue;
        }
        let nlx = 0, nlz = 0;
        if (ex < ez) nlx = Math.sign(lx || 1);
        else nlz = Math.sign(lz || 1);
        const depth = ex < ez ? ex : ez;
        // Local normal back to world.
        const nx = nlx * co + nlz * s, nz = -nlx * s + nlz * co;
        X[o] += nx * depth;
        X[o + 2] += nz * depth;
        // At least the car's speed along the normal (the bumper shoves it on).
        const pv = (X[o] - P[o]) * nx + (X[o + 2] - P[o + 2]) * nz;
        const cv = (v[0] * nx + v[1] * nz) * h * RAG.car;
        if (pv < cv) {
          P[o] -= nx * (cv - pv) * 1.05;
          P[o + 2] -= nz * (cv - pv) * 1.05;
        }
      }
      if (touched) this.calmT = 0;
    }
  }

  /** Does any vehicle overlap the body (wakes a sleeping one)? */
  touches(cars: readonly CarQ[]) {
    const x = this.x[0], z = this.x[2];
    for (const c of cars) {
      const half = CAR_HALF[c.t] ?? CAR_HALF[0];
      if (Math.abs(c.x - x) > half[1] + 1.2 || Math.abs(c.z - z) > half[1] + 1.2) continue;
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw);
      for (let i = 0; i < NP; i += 3) {
        const dx = this.x[i * 3] - c.x, dz = this.x[i * 3 + 2] - c.z;
        if (Math.abs(dx * co - dz * s) < half[0] + 0.2 && Math.abs(dx * s + dz * co) < half[1] + 0.2) return true;
      }
    }
    return false;
  }

  /** Face down? (the chest's forward axis points at the ground) */
  faceDown() {
    this.frames(_q, _q2);
    return new THREE.Vector3(0, 0, 1).applyQuaternion(_q2).y < 0;
  }

  /**
   * Where to stand up facing: towards the feet from the back (sitting up first), towards the head
   * from the front (onto the knees, pushing up).
   */
  riseYaw() {
    const X = this.x;
    this.prone = this.faceDown();
    let dx: number, dz: number;
    if (this.prone) {
      dx = X[HED * 3] - X[0];
      dz = X[HED * 3 + 2] - X[2];
    } else {
      dx = (X[ANL * 3] + X[ANR * 3]) * 0.5 - X[0];
      dz = (X[ANL * 3 + 2] + X[ANR * 3 + 2]) * 0.5 - X[2];
    }
    return Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : this.yaw0;
  }

  /** Floor height under the pelvis (the walker's feet height while lying). */
  floorAt() {
    return this.gHas[0] ? this.g[0] : this.floor0;
  }

  /**
   * Bone matrices from the points, written relative to the walker (its x, y, z, `yaw0` and
   * scale): what the animation texture row holds.
   */
  output(w: Walker) {
    const X = this.x, W = this.W, q0 = this.q0, s = this.scale, piv = this.piv;
    const QP = _q, QC = _q2;
    this.frames(QP, QC);
    const DP = QP.multiply(_q3.copy(this.qp0).invert());
    const DC = QC.multiply(_q3.copy(this.qc0).invert());
    W[0].copy(DP).multiply(q0[0]);
    W[1].copy(DP).slerp(DC, 0.35).multiply(q0[1]);
    W[2].copy(DP).slerp(DC, 0.7).multiply(q0[2]);
    W[3].copy(DC).multiply(q0[3]);
    W[6].copy(DC).multiply(q0[6]);
    W[10].copy(DC).multiply(q0[10]);
    // Neck and head: the chest's turn, then the shortest turn onto the head's direction.
    const D = new THREE.Quaternion();
    const swing = (par: THREE.Quaternion, b: number, a: number, c: number, out: THREE.Quaternion) => {
      _v.set(this.d0[b * 3], this.d0[b * 3 + 1], this.d0[b * 3 + 2]).applyQuaternion(par);
      _v2.set(X[c * 3] - X[a * 3], X[c * 3 + 1] - X[a * 3 + 1], X[c * 3 + 2] - X[a * 3 + 2]).normalize();
      return out.setFromUnitVectors(_v, _v2).multiply(par);
    };
    swing(DC, 4, NEC, HED, D);
    W[4].copy(DC).slerp(D, 0.5).multiply(q0[4]);
    W[5].copy(D).multiply(q0[5]);
    for (const [ch, root] of [[ARM_L, DC], [ARM_R, DC], [LEG_L, DP], [LEG_R, DP]] as const) {
      let par = root.clone();
      for (const [b, a, c] of ch) {
        const Db = swing(par, b, a, c, new THREE.Quaternion());
        W[b].copy(Db).multiply(q0[b]);
        par = Db;
      }
    }
    // Joint positions (world): from the points, the others down the chain from their parent.
    const Pw = this.P;
    for (const [b, i] of AT) {
      Pw[b * 3] = X[i * 3];
      Pw[b * 3 + 1] = X[i * 3 + 1];
      Pw[b * 3 + 2] = X[i * 3 + 2];
    }
    const fk = (b: number, p: number) => {
      _v.set(piv[b * 3] - piv[p * 3], piv[b * 3 + 1] - piv[p * 3 + 1], piv[b * 3 + 2] - piv[p * 3 + 2]).multiplyScalar(s).applyQuaternion(W[p]);
      Pw[b * 3] = Pw[p * 3] + _v.x;
      Pw[b * 3 + 1] = Pw[p * 3 + 1] + _v.y;
      Pw[b * 3 + 2] = Pw[p * 3 + 2] + _v.z;
    };
    fk(1, 0);
    fk(3, 2);
    fk(5, 4);
    fk(6, 3);
    fk(10, 3);
    // Into the walker's model space.
    const cy = Math.cos(this.yaw0), sy = Math.sin(this.yaw0);
    _q3.setFromAxisAngle(_v3.set(0, 1, 0), -this.yaw0);
    const out = this.bones;
    for (let b = 0; b < Math.min(20, this.nb); b++) {
      _q.copy(_q3).multiply(W[b]);
      _m.makeRotationFromQuaternion(_q);
      const e = _m.elements;
      const wx = (Pw[b * 3] - w.x) / s, wy = (Pw[b * 3 + 1] - w.y) / s, wz = (Pw[b * 3 + 2] - w.z) / s;
      // Ry(-yaw) on the offset.
      const mx = wx * cy - wz * sy, mz = wx * sy + wz * cy;
      const rx = piv[b * 3], ry = piv[b * 3 + 1], rz = piv[b * 3 + 2];
      const o = b * 12;
      out[o] = e[0];
      out[o + 1] = e[4];
      out[o + 2] = e[8];
      out[o + 3] = mx - (e[0] * rx + e[4] * ry + e[8] * rz);
      out[o + 4] = e[1];
      out[o + 5] = e[5];
      out[o + 6] = e[9];
      out[o + 7] = wy - (e[1] * rx + e[5] * ry + e[9] * rz);
      out[o + 8] = e[2];
      out[o + 9] = e[6];
      out[o + 10] = e[10];
      out[o + 11] = mz - (e[2] * rx + e[6] * ry + e[10] * rz);
    }
    // A degenerate frame (parts on top of each other) must not reach the GPU: keep the last good pose.
    const good = (this.goodBones ??= new Float32Array(out.length));
    for (let i = 0; i < out.length; i++) {
      if (!Number.isFinite(out[i])) {
        if (this.ver > 0) out.set(good);
        return;
      }
    }
    good.set(out);
    this.ver++;
  }
  private goodBones: Float32Array | null = null;

  private backup = new Float32Array(NP * 3);
  /** Keep the points as they are (restored if a step goes wrong). */
  save() {
    this.backup.set(this.x);
  }
  /** After the steps: any point not a number puts the body back as saved, at rest. Returns false then. */
  sane(): boolean {
    for (let i = 0; i < NP * 3; i++) {
      if (!Number.isFinite(this.x[i]) || !Number.isFinite(this.p[i])) {
        this.x.set(this.backup);
        this.p.set(this.backup);
        return false;
      }
    }
    return true;
  }

  /** Largest link error (m), for tests. */
  linkError() {
    const X = this.x;
    let e = 0;
    LINKS.forEach(([a, b], k) => {
      const d = Math.hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]);
      e = Math.max(e, Math.abs(d - this.len[k]));
    });
    return e;
  }

  /** Lowest clearance of any part above its floor (m; negative = in the floor), for tests. */
  clearance() {
    let c = Infinity;
    for (let i = 0; i < NP; i++) if (this.gHas[i]) c = Math.min(c, this.x[i * 3 + 1] - this.r[i] - this.g[i]);
    return c;
  }
}

/** Is this walker lying (or going down)? Victims say so by their state, others by `down` / `fall`. */
export function lying(w: Walker): boolean {
  const st = (w as { st?: string }).st;
  if (st !== undefined) return st === 'fall' || st === 'fly' || st === 'down';
  return !!w.down || (w.fall ?? 0) > 0.3 || w.air !== undefined;
}

/** Every ragdoll in the game: made when someone goes down, stepped, put to sleep, let go when they are up. */
export class Ragdolls {
  readonly list: Ragdoll[] = [];
  private blasts: { x: number; y: number; z: number; R: number; k: number }[] = [];
  private acc = 0;
  private frame = 0;
  private carV = new WeakMap<object, [number, number]>();
  private carPrev = new WeakMap<object, [number, number]>();
  private tmp = new Float32Array(20 * 12);
  /** Hard landings this frame: (x, z, speed m/s) for sounds. */
  readonly thuds: { x: number; z: number; v: number }[] = [];
  /** CPU time of the last update (ms) and a running mean. */
  ms = 0;
  msMean = 0;
  /** Extra fixed steps asked for (debug). */
  private extra = 0;
  /** Physics paused (debug; still made, drawn and kicked). */
  paused = false;
  /** Steps that went wrong (a point not a number) and were undone. */
  nans = 0;
  readonly h = 1 / RAG.hz;

  constructor(private d: RagDeps) {}

  /** A blast: every body near it (and those it puts down this frame) thrown outwards. */
  blast(x: number, y: number, z: number, R: number, k = 1) {
    this.blasts.push({ x, y, z, R, k: k * RAG.blast });
  }

  /** Advance n fixed steps on the next update regardless of time (debug, slow renderers). */
  step(n: number) {
    this.extra += n;
  }

  private make(w: Walker): Ragdoll | null {
    if (this.list.length >= RAG.maxBodies) {
      // Room for the new one: the oldest still body is set down for good (drawn the old way).
      let old: Ragdoll | null = null;
      for (const r of this.list) if (!r.awake && r.rise < 0 && (!old || r.t > old.t)) old = r;
      if (!old) return null;
      this.release(old);
    }
    const rest = this.d.pose(w, this.tmp);
    if (!rest) return null;
    const mode: Mode = (w as { keep?: unknown }).keep ? 'room' : (w as { under?: boolean }).under ? 'under' : 'street';
    const r = new Ragdoll(w, rest, this.tmp, mode, this.h);
    w.rag = r;
    this.list.push(r);
    return r;
  }

  private release(r: Ragdoll) {
    const i = this.list.indexOf(r);
    if (i >= 0) this.list.splice(i, 1);
    if (r.w.rag === r) r.w.rag = undefined;
  }

  /** The walkers that may be lying this frame (the protagonist's stand-in included). */
  update(dt: number, walkers: readonly Walker[]) {
    const t0 = performance.now();
    this.frame++;
    this.thuds.length = 0;
    for (const w of walkers) {
      const down = lying(w);
      let r = w.rag instanceof Ragdoll && this.list.includes(w.rag) ? w.rag : null;
      if (!r && w.rag) w.rag = undefined;
      if (down && !r) r = this.make(w);
      if (!r) {
        w.kicks = undefined;
        continue;
      }
      r.seen = this.frame;
      if (down && r.rise >= 0) {
        // Down again while getting up: from where the body is.
        r.rise = -1;
        r.yaw0 = w.yaw;
        r.wake();
        r.t = Math.min(r.t, 0.3);
      } else if (!down && r.rise < 0) this.rise(r, w);
      if (w.kicks) {
        if (r.rise < 0) for (const k of w.kicks) r.kick(k);
        w.kicks = undefined;
      }
    }
    for (const b of this.blasts) for (const r of this.list) if (r.rise < 0 && r.mode !== 'room') r.blast(b.x, b.y, b.z, b.R, b.k);
    this.blasts.length = 0;
    // Let go of bodies whose walker is gone, and of those back on their feet.
    for (let i = this.list.length - 1; i >= 0; i--) {
      const r = this.list[i];
      if (r.seen !== this.frame) this.release(r);
      else if (r.rise >= 0) {
        r.rise += dt / RAG.riseSecs;
        if (r.rise >= 1) this.release(r);
      }
    }
    if (!this.list.length) {
      this.acc = 0;
      this.ms = performance.now() - t0;
      return;
    }
    const cars = this.d.cars();
    // Vehicle speeds from their movement since the last frame.
    for (const c of cars) {
      const pr = this.carPrev.get(c);
      if (pr && dt > 1e-4) this.carV.set(c, [(c.x - pr[0]) / dt, (c.z - pr[1]) / dt]);
      if (pr) {
        pr[0] = c.x;
        pr[1] = c.z;
      } else this.carPrev.set(c, [c.x, c.z]);
    }
    // Budget: the nearest awake bodies are computed, the rest frozen as they are.
    const eye = this.d.eye();
    const awake = this.list.filter((r) => {
      if (!r.awake && r.still && r.rise < 0 && r.mode === 'street' && r.touches(cars)) r.wake();
      if (!r.awake && !r.still && r.rise < 0 && Math.hypot(r.px - eye.x, r.pz - eye.z) < 60) r.awake = true;
      return r.awake && r.rise < 0;
    });
    if (awake.length > RAG.maxActive) {
      awake.sort((a, b) => Math.hypot(a.px - eye.x, a.pz - eye.z) + a.t * 2 - (Math.hypot(b.px - eye.x, b.pz - eye.z) + b.t * 2));
      for (let i = RAG.maxActive; i < awake.length; i++) awake[i].awake = false;
      awake.length = RAG.maxActive;
    }
    let steps = 0;
    if (!this.paused) {
      this.acc += dt;
      steps = Math.min(8, Math.floor(this.acc / this.h));
      this.acc -= steps * this.h;
      if (this.acc > this.h * 2) this.acc = 0;
    }
    steps += this.extra;
    this.extra = 0;
    for (const r of awake) {
      let thud = 0;
      r.save();
      for (let s = 0; s < steps && r.awake; s++) thud = Math.max(thud, r.step(this.d.game, cars, this.carV));
      if (!r.sane()) this.nans++;
      r.thudT -= dt;
      if (thud > 3 && r.thudT <= 0) {
        r.thudT = 0.3;
        this.thuds.push({ x: r.px, z: r.pz, v: thud });
      }
      if (steps > 0) {
        this.place(r);
        r.output(r.w);
      }
    }
    this.ms = performance.now() - t0;
    this.msMean = this.msMean * 0.95 + this.ms * 0.05;
  }

  /** The walker follows the body: feet origin under the pelvis, heading kept. */
  private place(r: Ragdoll) {
    const w = r.w;
    w.x = r.px;
    w.z = r.pz;
    w.y = r.floorAt();
    w.yaw = r.yaw0;
    w.v = 0;
    const v = w as { vx?: number; vz?: number };
    if (v.vx !== undefined) v.vx = v.vz = 0;
  }

  /** Back on their feet: turn to where they will face, and start the blend. */
  private rise(r: Ragdoll, w: Walker) {
    // Moved far off meanwhile (a new game, the hospital): no blend.
    if (Math.hypot(w.x - r.px, w.z - r.pz) > 3) {
      this.release(r);
      return;
    }
    r.awake = false;
    this.place(r);
    r.yaw0 = r.riseYaw();
    w.yaw = r.yaw0;
    w.prone = r.prone;
    r.output(w);
    r.rise = 0;
  }

  stats() {
    let awake = 0, still = 0, rising = 0;
    for (const r of this.list) {
      if (r.rise >= 0) rising++;
      else if (r.awake) awake++;
      else still++;
    }
    return { bodies: this.list.length, awake, asleep: still, rising, ms: +this.ms.toFixed(3), msMean: +this.msMean.toFixed(3), maxActive: RAG.maxActive, nans: this.nans };
  }
}
