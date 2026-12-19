// How every driven vehicle handles and how it takes a knock: one table per vehicle type and the
// few functions play/play.ts steps them with (the player's car, police, wrecks). No three.js and
// no game state here, so the numbers can be measured outside the browser
// (`node --experimental-strip-types`, see docs/implementation-plan.md (82)).
//
// Driving is a single-track ("bicycle") model: the tyres of each axle make a sideways force from
// their slip angle that levels off at the axle's grip (friction × load); braking and the engine
// share that grip (a friction circle); the load moves forward under braking and back under power
// (weight transfer), so a braking car turns in more willingly and a car on full power pushes
// wide. Below walking pace, where slip angles mean nothing, it blends into the plain geometric
// model (the car goes where its wheels point). Three arcade helps keep it drivable with keys:
//  - the wheel turns at a finite rate and full lock shrinks with speed to about what the tyres
//    can hold (a tap at 100 km/h is not a 35° yank);
//  - a stability assist (ESC-like) checks a yaw rate the tyres cannot sustain, so lifting off
//    or braking in a bend does not spin the car like a top;
//  - the handbrake locks the rear wheels: they slide (friction against their sliding direction)
//    and the assist lets go, so the tail comes round; let it go and countersteer and the car
//    gathers itself up within a second or so.
// Wrecks (knocked-out traffic, cars thrown by a blast) slide on locked wheels to a stop.
//
// Knocks are impulses at the contact point with the bodies' masses and yaw inertia (so a hit
// off the centre turns a car rather than throwing it), a restitution that falls with the
// closing speed (bumpers spring back a little at a parking knock, crushed metal does not), and
// sliding friction along the contact (a glance scrapes instead of stopping the car dead).
//
// Reference figures (what the table was set against; game cars are a little brisker):
//  - Sonata DN8: wheelbase 2.84 m, turning circle 10.9 m (auto-data.net, automoli.com);
//    a 2.0 Sonata about 10 s to 100 km/h, 190-207 km/h top (auto-data.net NF 2.0: 9.9 s, 207 km/h).
//  - Kia Morning/Picanto 1.0: 14.5-17 s to 100 km/h, 159-161 km/h, 9.4 m turning circle
//    (cars-data.com, topgear.com).
//  - Honda PCX 125: 0-60 km/h 5.2 s, 98-111 km/h (honda.co.uk, Wikipedia "Honda PCX").
//  - Porter II Electric 115 km/h top (hyundai.com price sheet).
//  - Dry braking: tyres 0.85-0.94 g average (Wheels tyre test), NHTSA dry asphalt peak friction
//    0.89-0.95; a family car's guide figure 56 m from 100 km/h (Queensland government).
//  - Skidpad: SUVs about 0.85 g at best (Wheels: Ford Escape 0.85 g "unusually strong"), large
//    sedans about 0.9 g (S500 0.92 g); heavy vehicles roll over at much less (ISO 16333).
//  - Restitution in car crashes: 0.2-0.4 at 2-5 mph changes of speed (SAE 931842), falling with
//    speed to about 0.15 once the crush passes 0.2 m (SAE 2010-01-0069), about 0.1 past 15 mph
//    (US patent 6470303).

export const TWO = 10;
const G = 9.81;

/** Per vehicle type (index = CarInst.t). */
export interface Spec {
  name: string;
  /** kg, with the driver (and rider). */
  mass: number;
  /** Wheelbase (m). */
  wb: number;
  /** Share of the weight on the front axle at rest. */
  front: number;
  /** Height of the centre of mass (m): how much load moves between the axles. */
  cgH: number;
  /** Top speed (m/s): the governor; drag and power usually stop it a little short. */
  top: number;
  /** Launch acceleration (m/s²): first gear, traction. */
  launch: number;
  /** Power at the wheels per kg (W/kg): the pull falls as P/v once past the launch. */
  power: number;
  /** Air drag per kg (½ρ·Cd·A / m, 1/m) and rolling resistance (share of g). */
  drag: number;
  roll: number;
  /** Share of the drive on the front axle (1 front-wheel drive, 0 rear). */
  fwd: number;
  /** Brake system at full pedal (g); the tyres may hold less (ABS keeps them at the limit). */
  brake: number;
  /** Share of the braking on the front axle. */
  bias: number;
  /** Tyre peak friction on a dry road. */
  mu: number;
  /** Cornering stiffness per unit load (1/rad), front and rear. */
  cf: number;
  cr: number;
  /** Road-wheel lock (rad) at a crawl, and how fast the wheel turns (rad/s). */
  lock: number;
  steerSpd: number;
  /** Stability assist strength (0 off .. 1). */
  assist: number;
  /** Reverse top speed (m/s). */
  rev: number;
}

const kmh = (v: number) => v / 3.6;
const car = (s: Partial<Spec> & Pick<Spec, 'name' | 'mass' | 'wb' | 'top' | 'launch' | 'power' | 'drag' | 'mu'>): Spec => ({
  front: 0.61, cgH: 0.55, roll: 0.012, fwd: 1, brake: 1.0, bias: 0.7, cf: 14, cr: 17, lock: 0.62, steerSpd: 2.2, assist: 1, rev: 7,
  ...s,
});

export const SPEC: Spec[] = [
  car({ name: 'sedan', mass: 1550, wb: 2.84, top: kmh(190), launch: 4.6, power: 66, drag: 2.5e-4, mu: 0.97 }),
  car({ name: 'compact', mass: 1050, wb: 2.4, front: 0.62, top: kmh(155), launch: 3.6, power: 47, drag: 3.6e-4, mu: 0.92, brake: 0.95, lock: 0.64, steerSpd: 2.6 }),
  car({ name: 'suv', mass: 1950, wb: 2.77, front: 0.57, cgH: 0.7, top: kmh(185), launch: 4.5, power: 66, drag: 2.8e-4, mu: 0.9, brake: 0.95, lock: 0.6, steerSpd: 2.0 }),
  car({ name: 'taxi', mass: 1600, wb: 2.84, top: kmh(175), launch: 4.2, power: 58, drag: 2.5e-4, mu: 0.95 }),
  car({ name: 'truck', mass: 2200, wb: 2.64, front: 0.62, cgH: 0.8, top: kmh(140), launch: 3.2, power: 40, drag: 3.8e-4, mu: 0.8, fwd: 0, brake: 0.8, bias: 0.65, cf: 12, cr: 16, steerSpd: 1.8, assist: 0.9 }),
  car({ name: 'bus', mass: 11000, wb: 5.85, front: 0.35, cgH: 1.2, top: kmh(85), launch: 1.6, power: 17, drag: 3.5e-4, roll: 0.009, mu: 0.6, fwd: 0, brake: 0.6, bias: 0.55, cf: 9, cr: 11, lock: 0.64, steerSpd: 1.1, rev: 4 }),
  car({ name: 'large', mass: 1800, wb: 2.89, front: 0.6, top: kmh(210), launch: 5.6, power: 100, drag: 2.1e-4, mu: 1.0, brake: 1.05, lock: 0.6 }),
  car({ name: 'smallsuv', mass: 1450, wb: 2.6, front: 0.6, cgH: 0.62, top: kmh(180), launch: 4.3, power: 64, drag: 3.1e-4, mu: 0.92, brake: 0.95 }),
  car({ name: 'van', mass: 2150, wb: 3.27, front: 0.55, cgH: 0.75, top: kmh(170), launch: 3.7, power: 52, drag: 2.8e-4, mu: 0.85, brake: 0.85, lock: 0.6, steerSpd: 1.8 }),
  car({ name: 'boxy', mass: 1150, wb: 2.52, front: 0.6, cgH: 0.68, top: kmh(145), launch: 3.2, power: 42, drag: 4.4e-4, mu: 0.88, brake: 0.9, lock: 0.66, steerSpd: 2.4 }),
  // Two-wheelers: the rider's weight sits back; the rear drives; no reversing under power to speak of.
  car({ name: 'scooter', mass: 200, wb: 1.31, front: 0.42, cgH: 0.65, top: kmh(100), launch: 3.6, power: 40, drag: 1.8e-3, roll: 0.008, mu: 0.85, fwd: 0, brake: 0.75, bias: 0.6, cf: 12, cr: 12, lock: 0.6, steerSpd: 3, rev: 2, assist: 1.6 }),
  car({ name: 'motorbike', mass: 260, wb: 1.42, front: 0.48, cgH: 0.65, top: kmh(160), launch: 6.5, power: 120, drag: 1.3e-3, roll: 0.008, mu: 1.0, fwd: 0, brake: 1.0, bias: 0.7, cf: 12, cr: 12, lock: 0.55, steerSpd: 3, rev: 2, assist: 1.6 }),
  car({ name: 'bicycle', mass: 85, wb: 1.05, front: 0.4, cgH: 1.0, top: kmh(32), launch: 1.6, power: 4.2, drag: 2.8e-3, roll: 0.005, mu: 0.75, fwd: 0, brake: 0.6, bias: 0.65, cf: 12, cr: 12, lock: 0.7, steerSpd: 3, rev: 1.5, assist: 1.6 }),
  car({ name: 'ttareungi', mass: 95, wb: 1.08, front: 0.4, cgH: 1.0, top: kmh(22), launch: 1.2, power: 2.2, drag: 3.2e-3, roll: 0.006, mu: 0.7, fwd: 0, brake: 0.5, bias: 0.6, cf: 12, cr: 12, lock: 0.7, steerSpd: 3, rev: 1.5, assist: 1.6 }),
];

/** Mass (kg) per type: who shoves whom in a crash. */
export const MASS = SPEC.map((s) => s.mass);

/** Yaw inertia (kg·m²) per type: about m·a·b for a car (a, b: centre of mass to the axles). */
export const YAW_I = SPEC.map((s) => s.mass * s.wb * s.wb * s.front * (1 - s.front) * 1.15);

/** Collisions. */
export const KNOCK = {
  /** Restitution at a parking knock (closing speed `eLowV` and under) and once metal crumples (`eHighV` and over). */
  eLow: 0.3,
  eHigh: 0.1,
  eLowV: 2,
  eHighV: 8,
  /** Sliding friction between a body and a wall, and between two bodies. */
  muWall: 0.35,
  muCar: 0.3,
  /** Share of the physical spin a knock gives (tyres and the driver's hands take the rest). */
  spin: 0.6,
  /** ... and a scrape (a glance along a wall: the car is turned parallel to it, gently). */
  scrapeSpin: 0.25,
  /** A car in traffic only leaves its lane when the knock changes its speed by more than this (m/s); below it its driver holds it (it counts as this many times as heavy). */
  trafficLoose: 3,
  trafficHeld: 3,
  /** A parked car is knocked out of its place when the knock would change its speed by more than this (m/s); until then it counts as this many times as heavy (handbrake, kerb). */
  parkedLoose: 3.5,
  parkedHeld: 4,
};

/** Into-the-wall speed (m/s) under which a contact is a scrape whatever the angle (11 km/h). */
export const SCRAPE_V = 3.0;
/** A shallow contact (into-the-wall speed under GLANCE_RATIO of the car's speed) up to GLANCE_V is a scrape too (25 km/h). */
export const GLANCE_V = 7.0;
export const GLANCE_RATIO = 0.42;

/** Restitution at closing speed `vn` (m/s). */
export function restitution(vn: number): number {
  const k = Math.max(0, Math.min(1, (vn - KNOCK.eLowV) / (KNOCK.eHighV - KNOCK.eLowV)));
  return KNOCK.eLow + (KNOCK.eHigh - KNOCK.eLow) * k;
}

/** What the dynamics read and write on a vehicle (play.ts Car has all of these). */
export interface Body {
  t: number;
  x: number;
  z: number;
  yaw: number;
  /** Forward speed (m/s), kept for the rest of the game. */
  v: number;
  /** Road-wheel angle (rad, + left). */
  steer: number;
  vx?: number;
  vz?: number;
  /** Yaw rate (rad/s, + turning left: towards +yaw). */
  w?: number;
  vf?: number;
  /** Sideways speed (m/s): tyre squeal. */
  slip?: number;
  /** Smoothed longitudinal acceleration (m/s²): the load on each axle. */
  ax?: number;
  /** Seconds since the handbrake was let go (the assist comes back in). */
  hbT?: number;
  lean?: number;
  roll?: number;
}

/** Give a vehicle a velocity vector (traffic and parked cars only have a forward speed); apply a changed `v` along the heading. */
export function body(c: Body) {
  if (c.vx === undefined || c.vz === undefined) {
    c.vx = Math.sin(c.yaw) * (c.v ?? 0);
    c.vz = Math.cos(c.yaw) * (c.v ?? 0);
    c.w = c.w ?? 0;
    c.vf = c.v ?? 0;
  } else if (c.vf !== undefined && Math.abs(c.v - c.vf) > 1e-6) {
    const d = c.v - c.vf;
    c.vx += Math.sin(c.yaw) * d;
    c.vz += Math.cos(c.yaw) * d;
  }
}

/** Forward speed from the velocity. */
export function sync(c: Body) {
  c.v = c.vx! * Math.sin(c.yaw) + c.vz! * Math.cos(c.yaw);
  c.vf = c.v;
}

/** Sideslip (rad) the stability assist lets the car have before it steps in. */
const BETA_OK = 0.12;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);

/** Full wheel lock the keys ask for at forward speed `vf` on a road of grip `tk`: about what the tyres hold. */
export function steerLimit(t: number, vf: number, tk: number): number {
  const S = SPEC[t];
  const v2 = vf * vf;
  if (v2 < 1) return S.lock;
  return Math.min(S.lock, Math.atan((S.wb * S.mu * tk * G) / v2) + 0.07);
}

/**
 * One frame of driving: `throttle` -1..1 (reverse / brake .. power), `steerIn` -1..1 (+ left),
 * `handbrake`, road grip `tk` (weather), `hurt` 0..0.4 (a crushed front: less power), `pull`
 * (a bent side: the wheel drifts, added to the input).
 */
export function drive(c: Body, dt: number, throttle: number, steerIn: number, handbrake: boolean, tk = 1, hurt = 0, pull = 0) {
  const S = SPEC[c.t];
  body(c);
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const vfNow = c.vx! * fx + c.vz! * fz;
  // The wheel: turned at a finite rate (back to the centre faster), full lock shrinking with speed.
  const want = clamp(steerIn + pull, -1, 1) * steerLimit(c.t, vfNow, tk);
  const back = Math.abs(want) < Math.abs(c.steer) || want * c.steer < 0;
  const rate = S.steerSpd * (back ? 1.7 : 1) * (1 + Math.min(1.5, Math.abs(vfNow) / 15));
  c.steer += clamp(want - c.steer, -rate * dt, rate * dt);
  const two = c.t >= TWO;
  const locked = handbrake && !two;
  c.hbT = locked ? 0 : (c.hbT ?? 9) + dt;
  const n = clamp(Math.ceil(dt * 240), 1, 32), h = dt / n;
  for (let i = 0; i < n; i++) step(c, S, h, throttle, locked, handbrake && two, tk, hurt);
  sync(c);
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  c.slip = Math.abs(c.vx! * rx + c.vz! * rz);
  c.roll = (c.roll ?? 0) + c.v * dt;
  // Two-wheelers lean into the turn (lateral acceleration v·ω against gravity).
  if (two) {
    const lean = Math.atan((c.v * (c.w ?? 0)) / G);
    c.lean = (c.lean ?? 0) + (clamp(lean, -0.5, 0.5) - (c.lean ?? 0)) * Math.min(1, dt * 5);
  }
}

function step(c: Body, S: Spec, h: number, throttle: number, locked: boolean, rearBrake: boolean, tk: number, hurt: number) {
  const m = S.mass, wb = S.wb, a = wb * (1 - S.front), b = wb * S.front, Iz = YAW_I[c.t];
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const rx = Math.cos(c.yaw), rz = -Math.sin(c.yaw);
  let vx = c.vx!, vz = c.vz!, w = c.w ?? 0;
  const vf = vx * fx + vz * fz, vl = vx * rx + vz * rz;
  // Axle loads with the load moved by the last moment's acceleration.
  const shift = (m * (c.ax ?? 0) * S.cgH) / wb;
  // (a two-wheeler's rider keeps some weight on the rear: no stoppies here)
  const floor = c.t >= TWO ? 0.3 : 0.15;
  const Ff = clamp((m * G * b) / wb - shift, floor * m * G, (1 - floor) * m * G);
  const Fr = m * G - Ff;
  const gripF = S.mu * tk * Ff, gripR = S.mu * tk * Fr;
  // Slip angles (dynamic model), and how much of each axle's grip the bend asks for: the ABS and
  // the stability control leave that share for steering (up to 70 % front, 85 % rear).
  const d = c.steer, cd = Math.cos(d), sd = Math.sin(d);
  const u = Math.max(vf, 0.5);
  const af = d - Math.atan2(vl + a * w, u);
  const ar = -Math.atan2(vl - b * w, u);
  // (blend weight of the dynamic model: forward speed past a walking pace)
  const k = clamp((vf - 2) / 3, 0, 1);
  const lf = k * Math.min(0.7, Math.abs(S.cf * Ff * af) / Math.max(gripF, 1));
  const lr = k * Math.min(0.85, Math.abs(S.cr * Fr * ar) / Math.max(gripR, 1));
  const absF = gripF * Math.sqrt(1 - lf * lf), absR = gripR * Math.sqrt(1 - lr * lr);
  // Wanted forces along the wheels.
  let Fxf = 0, Fxr = 0;
  const dir = Math.sign(vf);
  // Sideslip at the centre of mass (+: moving to the left of the nose), and the assist's share
  // (it lets go with the handbrake and comes back over 0.8 s after it).
  const beta = vf > 2 ? Math.atan2(vl, vf) : 0;
  const ak = S.assist * clamp((c.hbT ?? 9) / 0.8, 0, 1);
  if (throttle > 0 && vf > -0.5) {
    // (the assist takes the power back while the car is sliding)
    const cut = 1 - ak * clamp((Math.abs(beta) - BETA_OK) / 0.15, 0, 0.75);
    const ae = Math.min(S.launch, S.power / Math.max(vf, 1)) * (1 - hurt * 0.8) * clamp((S.top * (1 - hurt) - vf) / 1.5, 0, 1) * throttle * cut;
    Fxf += m * ae * S.fwd;
    Fxr += m * ae * (1 - S.fwd);
  } else if (throttle < 0 && vf < 0.5) {
    const ae = 2.5 * clamp((S.rev + vf) / 1.5, 0, 1) * -throttle;
    Fxf -= m * ae * S.fwd;
    Fxr -= m * ae * (1 - S.fwd);
  } else if (throttle !== 0) {
    // Pedal against the motion: the brakes. The ABS holds each axle at what its grip leaves, and
    // the brake force distribution hands what one axle cannot take to the other.
    const B = m * S.brake * G * Math.abs(throttle);
    let bf = Math.min(B * S.bias, absF);
    const br = Math.min(B - bf, absR);
    bf = Math.min(B - br, absF);
    Fxf -= dir * bf;
    Fxr -= dir * br;
  } else {
    // Coasting: engine braking on the driven wheels.
    const eb = m * Math.min(0.55, Math.abs(vf) * 0.1) * dir;
    Fxf -= eb * S.fwd;
    Fxr -= eb * (1 - S.fwd);
  }
  if (rearBrake) Fxr -= dir * Math.min(m * S.brake * G * 0.5, absR);
  // Wheelspin: no more drive than the tyres hold (traction control leaves the bend its share too).
  Fxf = clamp(Fxf, -absF, absF);
  Fxr = clamp(Fxr, -absR, absR);
  // Resistance along the heading.
  const res = dir * (S.roll * G + S.drag * vf * vf) * m;

  // ---- tyres sideways (dynamic model) and the plain geometric one, blended by forward speed
  let FL = 0, FS = 0, M = 0;
  if (k > 0) {
    const capF = Math.sqrt(Math.max(0, gripF * gripF - Fxf * Fxf));
    const Fyf = capF > 1 ? capF * Math.tanh((S.cf * Ff * af) / capF) : 0;
    let Fyr: number, Fxr2 = Fxr;
    if (locked) {
      // Locked rear wheels slide: friction against the way they slide, along and across.
      const sx = vf, sy = vl - b * w, sv = Math.hypot(sx, sy) || 1;
      const f = gripR * 0.8;
      Fxr2 = (-f * sx) / sv;
      Fyr = (-f * sy) / sv;
    } else {
      const capR = Math.sqrt(Math.max(0, gripR * gripR - Fxr * Fxr));
      Fyr = capR > 1 ? capR * Math.tanh((S.cr * Fr * ar) / capR) : 0;
    }
    FL = Fxf * cd - Fyf * sd + Fxr2 - res;
    FS = Fxf * sd + Fyf * cd + Fyr;
    M = a * (Fxf * sd + Fyf * cd) - b * Fyr;
    // Stability assist: a yaw rate past what the tyres can carry, or the tail stepping out past
    // about 7°, is checked by braking single wheels (a yaw moment); not with the handbrake.
    if (ak > 0) {
      const wl = (S.mu * tk * G * 1.05) / Math.max(Math.abs(vf), 2);
      M -= ak * 7 * (w - clamp(w, -wl, wl)) * Iz;
      M += ak * 6 * (beta - clamp(beta, -BETA_OK, BETA_OK)) * Iz;
    }
  }
  // New velocity and yaw rate (dynamic).
  let dvx = 0, dvz = 0, dw = 0;
  if (k > 0) {
    dvx = ((FL * fx + FS * rx) / m) * h;
    dvz = ((FL * fz + FS * rz) / m) * h;
    dw = (M / Iz) * h;
  }
  let vxD = vx + dvx, vzD = vz + dvz, wD = w + dw;
  // Geometric model: velocity follows the heading, the yaw rate follows the wheels, sideways
  // sliding wears off by tyre friction.
  let vxK = vx, vzK = vz, wK = w;
  if (k < 1) {
    let fL = (Fxf + Fxr - res) / m;
    if (locked) fL -= dir * S.mu * tk * G * 0.35;
    let vfK = vf + fL * h;
    if (throttle !== 0 && (throttle > 0 ? vf < -0.5 : vf > 0.5) && Math.sign(vfK) !== dir) vfK = 0;
    if (throttle === 0 && Math.sign(vfK) !== dir) vfK = 0;
    const side = S.mu * tk * G * (locked ? 0.6 : 1) * h;
    const vlK = Math.abs(vl) <= side ? 0 : vl - Math.sign(vl) * side;
    const wt = (vfK * Math.tan(d)) / wb;
    wK = w + (wt - w) * Math.min(1, h * 20);
    // Carried round with the body (the tyres hold the car's direction at a crawl).
    const y1 = c.yaw + wK * h, f1x = Math.sin(y1), f1z = Math.cos(y1), r1x = Math.cos(y1), r1z = -Math.sin(y1);
    vxK = f1x * vfK + r1x * vlK;
    vzK = f1z * vfK + r1z * vlK;
  }
  vx = vxK + (vxD - vxK) * k;
  vz = vzK + (vzD - vzK) * k;
  w = wK + (wD - wK) * k;
  // Brakes and resistance stop a car; they never drive it backwards.
  const vf1 = vx * fx + vz * fz;
  if (dir !== 0 && Math.sign(vf1) !== dir && !(throttle < 0 && vf < 0.5) && !(throttle > 0 && vf > -0.5)) {
    vx -= vf1 * fx;
    vz -= vf1 * fz;
  }
  // Load transfer follows the acceleration with the suspension's lag.
  const along = ((vx - c.vx!) * fx + (vz - c.vz!) * fz) / h;
  c.ax = (c.ax ?? 0) + (clamp(along, -15, 15) - (c.ax ?? 0)) * Math.min(1, h * 10);
  c.vx = vx;
  c.vz = vz;
  c.w = w;
  c.yaw += w * h;
  c.x += vx * h;
  c.z += vz * h;
}

/**
 * A wreck (its driver on the brakes, wheels locked, or no driver at all): it slides to a stop on
 * locked wheels and its spin wears off the same way.
 */
export function slide(c: Body, dt: number, tk = 1) {
  const S = SPEC[c.t];
  body(c);
  const sp = Math.hypot(c.vx!, c.vz!);
  const dec = S.mu * tk * G * 0.75 * dt;
  if (sp <= dec) c.vx = c.vz = 0;
  else {
    c.vx! *= 1 - dec / sp;
    c.vz! *= 1 - dec / sp;
  }
  const w = c.w ?? 0;
  const dw = ((S.mu * tk * G * 0.75 * S.mass * S.wb * 0.5) / YAW_I[c.t]) * dt;
  c.w = Math.abs(w) <= dw ? 0 : w - Math.sign(w) * dw;
  c.yaw += c.w * dt;
  c.x += c.vx! * dt;
  c.z += c.vz! * dt;
  c.steer *= Math.max(0, 1 - dt * 3);
  sync(c);
  c.slip = Math.abs(c.vx! * Math.cos(c.yaw) - c.vz! * Math.sin(c.yaw));
}

/** The other side of a knock: a moving body, or a fixed one (a wall, a car held in place) moving at (vx, vz). */
export interface Other {
  body: Body | null;
  /** Mass (kg); Infinity: not moved. */
  m: number;
  /** Its velocity when it is not a free body (a car on its lane). */
  vx?: number;
  vz?: number;
}

/**
 * A knock between body `A` (mass mA) and `B` at contact point (px, pz) with the normal (nx, nz)
 * pointing from A into B. Exchanges an impulse with restitution `e` (default: by closing speed),
 * sliding friction `mu` along the contact and spin share `spin`. `applyB` false: work it out as
 * if B were as given but only change A. Returns the closing speed (m/s, 0 if parting) and the
 * normal impulse (N·s).
 */
export function knock(A: Body, mA: number, B: Other, nx: number, nz: number, px: number, pz: number, opts: { e?: number; mu?: number; spin?: number; applyB?: boolean } = {}): { vn: number; j: number } {
  body(A);
  const b = B.body;
  if (b) body(b);
  const IA = (YAW_I[A.t] * mA) / MASS[A.t];
  const IB = b && Number.isFinite(B.m) ? (YAW_I[b.t] * B.m) / MASS[b.t] : Infinity;
  const qax = px - A.x, qaz = pz - A.z;
  const qbx = b ? px - b.x : 0, qbz = b ? pz - b.z : 0;
  const wA = A.w ?? 0, wB = b ? b.w ?? 0 : 0;
  // Velocity of the contact point on each body (a point q off the centre moves at w·(qz, -qx)).
  const bvx = b && B.vx === undefined ? b.vx! : B.vx ?? 0, bvz = b && B.vz === undefined ? b.vz! : B.vz ?? 0;
  const ux = A.vx! + wA * qaz - (bvx + wB * qbz), uz = A.vz! - wA * qax - (bvz - wB * qbx);
  const vn = ux * nx + uz * nz;
  if (vn <= 0) return { vn: 0, j: 0 };
  const cr = (qx: number, qz: number, x: number, z: number) => qz * x - qx * z;
  const iA = 1 / mA, iB = Number.isFinite(B.m) ? 1 / B.m : 0;
  const kn = iA + iB + cr(qax, qaz, nx, nz) ** 2 / IA + (Number.isFinite(IB) ? cr(qbx, qbz, nx, nz) ** 2 / IB : 0);
  const e = opts.e ?? restitution(vn);
  const j = ((1 + e) * vn) / kn;
  // Friction along the contact, up to mu of the normal impulse.
  let tx = ux - vn * nx, tz = uz - vn * nz;
  const vt = Math.hypot(tx, tz);
  let jt = 0;
  if (vt > 1e-4) {
    tx /= vt;
    tz /= vt;
    const kt = iA + iB + cr(qax, qaz, tx, tz) ** 2 / IA + (Number.isFinite(IB) ? cr(qbx, qbz, tx, tz) ** 2 / IB : 0);
    jt = Math.min(vt / kt, (opts.mu ?? KNOCK.muCar) * j);
  }
  const spin = opts.spin ?? KNOCK.spin;
  const Jx = j * nx + jt * tx, Jz = j * nz + jt * tz;
  A.vx! -= Jx * iA;
  A.vz! -= Jz * iA;
  A.w = wA - (cr(qax, qaz, Jx, Jz) / IA) * spin;
  sync(A);
  if (b && opts.applyB !== false && Number.isFinite(B.m)) {
    b.vx! += Jx * iB;
    b.vz! += Jz * iB;
    b.w = wB + (cr(qbx, qbz, Jx, Jz) / IB) * spin;
    sync(b);
  }
  return { vn, j };
}

/**
 * Body `c` against a wall (or anything fixed in the core's grid) touching at (px, pz), the wall's
 * normal (nx, nz) pointing out towards the car. A scrape (slow into it, or a shallow angle at town
 * speeds) only takes the speed into the wall and a little along it; a hard knock springs back by
 * the restitution and turns the car about the contact. Returns the speed into the wall (m/s) and
 * whether it was a hard knock.
 */
export function wallKnock(c: Body, nx: number, nz: number, px: number, pz: number): { into: number; hard: boolean } {
  body(c);
  const vn = c.vx! * nx + c.vz! * nz;
  if (vn >= 0) return { into: 0, hard: false };
  const into = -vn, speed = Math.hypot(c.vx!, c.vz!);
  const scrape = into < SCRAPE_V || (into < GLANCE_V && into < speed * GLANCE_RATIO);
  const r = knock(c, MASS[c.t], { body: null, m: Infinity }, -nx, -nz, px, pz, { e: scrape ? 0 : undefined, mu: KNOCK.muWall, spin: scrape ? KNOCK.scrapeSpin : KNOCK.spin });
  // (the contact point can already be turning away while the body still moves in: stop that part)
  if (r.vn === 0) {
    c.vx! -= vn * nx;
    c.vz! -= vn * nz;
    sync(c);
  }
  return { into, hard: !scrape };
}

/**
 * The chase camera's heading while driving: behind the car's direction of travel rather than its
 * nose, so a slide or a spun car does not whip the view round. Returns the new camera yaw.
 */
export function chaseYaw(c: Body, camYaw: number, dt: number): number {
  const vx = c.vx ?? Math.sin(c.yaw) * c.v, vz = c.vz ?? Math.cos(c.yaw) * c.v;
  const sp = Math.hypot(vx, vz);
  if (sp < 2) return camYaw;
  // Travel direction once sliding, the nose when gripping (and in reverse: the nose, looking ahead).
  const travel = Math.atan2(vx, vz);
  const slip = Math.abs(Math.atan2(Math.sin(travel - c.yaw), Math.cos(travel - c.yaw)));
  const rev = c.v < 0 && slip > 2.4;
  const k = rev ? 0 : clamp((slip - 0.08) / 0.3, 0, 1);
  let aim = c.yaw + (rev ? Math.PI : 0);
  aim += Math.atan2(Math.sin(travel - aim), Math.cos(travel - aim)) * k * 0.85;
  let e = aim + Math.PI - camYaw;
  e = Math.atan2(Math.sin(e), Math.cos(e));
  // Faster at speed, gentler in a spin.
  const rate = (1.6 + Math.min(1.2, sp / 25)) * (1 - 0.45 * k);
  return camYaw + e * Math.min(1, dt * rate);
}

// ------------------------------------------------------------------ measurements
// The numbers docs/implementation-plan.md (82) compares with real vehicles, stepped at 60 Hz with
// no world around (`__kta.handling.report()` in the game; the same code runs under node).

const DT = 1 / 60;
const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const deg = (x: number) => Math.round((x * 180) / Math.PI);
const fresh = (t: number, v = 0, yaw = 0): Body => ({ t, x: 0, z: 0, yaw, v, steer: 0 });
const speedOf = (c: Body) => Math.hypot(c.vx ?? 0, c.vz ?? 0);
const slipOf = (c: Body) => (speedOf(c) < 0.5 ? 0 : Math.atan2(Math.sin(Math.atan2(c.vx!, c.vz!) - c.yaw), Math.cos(Math.atan2(c.vx!, c.vz!) - c.yaw)));

/** Full throttle from rest: seconds to 30, 50 and 100 km/h and the speed after a minute (km/h). */
export function testAccel(t: number) {
  const c = fresh(t);
  const at: Record<number, number> = {};
  for (let s = DT; s < 60; s += DT) {
    drive(c, DT, 1, 0, false);
    for (const k of [30, 50, 100]) if (at[k] === undefined && c.v * 3.6 >= k) at[k] = r1(s);
  }
  return { to30: at[30] ?? null, to50: at[50] ?? null, to100: at[100] ?? null, top: Math.round(c.v * 3.6) };
}

/** Full brakes from `kmh` on grip `tk`: metres to a stop. */
export function testBrake(t: number, kmh: number, tk = 1) {
  const c = fresh(t, kmh / 3.6);
  for (let s = 0; c.v > 0.05 && s < 60; s += DT) drive(c, DT, -1, 0, false, tk);
  return r1(Math.hypot(c.x, c.z));
}

/** Full lock holding `kmh` for 6 s: radius (m), lateral acceleration (g), most sideslip (°). */
export function testCircle(t: number, kmh: number, tk = 1) {
  const v = kmh / 3.6, c = fresh(t, v);
  let ws = 0, n = 0, most = 0;
  for (let s = 0; s < 6; s += DT) {
    drive(c, DT, c.v < v ? 1 : c.v > v + 0.3 ? -0.3 : 0, 1, false, tk);
    most = Math.max(most, Math.abs(slipOf(c)));
    if (s > 5) (ws += c.w ?? 0), n++;
  }
  const w = Math.abs(ws / n), sp = speedOf(c);
  return { R: r1(sp / Math.max(w, 1e-3)), g: r2((sp * w) / G), kmh: Math.round(sp * 3.6), slip: deg(most) };
}

/** Into a bend at `kmh` on full lock, then the brakes on, still on full lock: most sideslip (°), spun or not. */
export function testBrakeInBend(t: number, kmh: number) {
  const v = kmh / 3.6, c = fresh(t, v);
  for (let i = 0; i < 90; i++) drive(c, DT, c.v < v ? 1 : 0, 1, false);
  let most = 0;
  for (let i = 0; i < 120; i++) {
    drive(c, DT, -1, 1, false);
    most = Math.max(most, Math.abs(slipOf(c)));
  }
  return { slip: deg(most), spun: most > 1.2 };
}

/** Handbrake turn from `kmh`: full lock and handbrake for `hold` s, then countersteer and a little throttle. */
export function testHandbrake(t: number, kmh: number, hold = 0.7) {
  const c = fresh(t, kmh / 3.6);
  let s = 0, most = 0;
  for (; s < hold; s += DT) {
    drive(c, DT, 0, 1, true);
    most = Math.max(most, Math.abs(c.w ?? 0));
  }
  const atRelease = c.yaw;
  let settled: number | null = null;
  for (let i = 0; i < 180; i++) {
    drive(c, DT, 0.4, clamp(slipOf(c) * 2.5, -1, 1), false);
    most = Math.max(most, Math.abs(c.w ?? 0));
    if (settled === null && Math.abs(slipOf(c)) < 0.09 && Math.abs(c.w ?? 0) < 0.3) settled = r2(i * DT);
  }
  return { turnedAtRelease: deg(atRelease), turned: deg(c.yaw), maxYawRate: r1(most), settleS: settled };
}

/** Type `t` at `kmh` into a wall at `glance` (° between its path and the wall, 90 head-on) with its front corner: speed kept, rebound (km/h), spin (rad/s). */
export function testWall(t: number, kmh: number, glance: number, half: [number, number]) {
  const a = ((90 - glance) * Math.PI) / 180;
  const c = fresh(t, kmh / 3.6, a);
  body(c);
  const [hw, hl] = half;
  const lz = hl - hw * 0.95;
  const v0 = speedOf(c);
  const k = wallKnock(c, 0, -1, Math.sin(a) * lz, Math.cos(a) * lz + hw);
  return { hard: k.hard, kept: r2(speedOf(c) / v0), rebound: r1(Math.max(0, -c.vz!) * 3.6), spin: r2(c.w ?? 0) };
}

/** Type `t` at `kmh` into type `o` standing ahead, centres `offset` m apart sideways: speeds after (km/h) and spins. */
export function testRam(t: number, o: number, kmh: number, offset: number, half: [number, number][]) {
  const c = fresh(t, kmh / 3.6), b = fresh(o, 0);
  body(c);
  body(b);
  b.x = offset;
  b.z = half[t][1] + half[o][1];
  knock(c, MASS[t], { body: b, m: MASS[o] }, 0, 1, clamp(offset, -half[t][0], half[t][0]), half[t][1]);
  return { after: r1(c.vz! * 3.6), other: r1(b.vz! * 3.6), spin: r2(c.w ?? 0), otherSpin: r2(b.w ?? 0) };
}

/** The whole table for vehicle types `types` (car footprints `half`: render/traffic.ts CAR_HALF). */
export function handlingReport(half: [number, number][], types = [0, 1, 2, 4, 5, 6, 8, 10, 11, 12]) {
  const out: Record<string, unknown> = {};
  for (const t of types) {
    const car = t < TWO && t !== 5;
    const vb = t === 5 || (t >= TWO && t < 12) ? 50 : t >= 12 ? 20 : 100;
    out[SPEC[t].name] = {
      accel: testAccel(t),
      brake: { from: vb, dry: testBrake(t, vb), wet: testBrake(t, vb, 0.8), snow: testBrake(t, vb, 0.5), ice: testBrake(t, vb, 0.3) },
      crawl: testCircle(t, 9),
      bend30: testCircle(t, 30),
      bend50: testCircle(t, 50),
      ...(car || t === 11 ? { bend80: testCircle(t, 80), bend80wet: testCircle(t, 80, 0.8), brakeInBend80: testBrakeInBend(t, 80) } : {}),
      ...(car ? { handbrake50: testHandbrake(t, 50) } : {}),
    };
  }
  out.knocks = {
    wall30square: testWall(0, 30, 90, half[0]),
    wall60square: testWall(0, 60, 90, half[0]),
    wall50at20: testWall(0, 50, 20, half[0]),
    wall50at35: testWall(0, 50, 35, half[0]),
    ram15centre: testRam(0, 0, 15, 0, half),
    ram15offset1m: testRam(0, 0, 15, 1, half),
    ram40offset1m: testRam(0, 0, 40, 1, half),
    compactIntoBus30: testRam(1, 5, 30, 0.5, half),
  };
  return out;
}
