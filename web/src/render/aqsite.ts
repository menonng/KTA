// 애겸타워 (AQ&홍대 mall, WEEKDAY INN EXPRESS hotel, MWOSINSA TERRACE on the 17th floor), the
// mall-office-hotel tower over the airport and Gyeongui line platforms of 홍대입구, between
// exits 4 and 5. What has to exist from the start, before its model (render/aqtower.ts, a code
// chunk fetched on approach) arrives: where it stands, its collision, the trees round it, and
// which station exits get its own canopies instead of the standard ones (render/entrance.ts).
//
// Footprint from OpenStreetMap (ODbL): way 618134177 (outline, 110 x 33 m), way 1322110844 (the
// slab, 94 x 21 m), the exit roofs ways 1322110846 and 614336021. In the map's metres (x east,
// z south, origin 홍대입구역) its centre is (87, -58) and the long axis runs 131 degrees from north.
// Local frame here: u along the long axis to the south-east, v across it to the south-west.
import type { ModelInst } from './models';
import { terrainT } from './terrain';

export const AQ = {
  id: 'aqtower',
  name: '애겸타워',
  x: 87,
  z: -58,
  /** Three.js rotation.y of the local frame: local +x is u (south-east), local +z is v (south-west). */
  yaw: -0.7176,
};

const CU = Math.cos(AQ.yaw), SU = -Math.sin(AQ.yaw);
/** Local (u, v) to map (x, z). */
export function aqWorld(u: number, v: number): [number, number] {
  return [AQ.x + CU * u - SU * v, AQ.z + SU * u + CU * v];
}
/** Map (x, z) to local (u, v). */
export function aqLocal(x: number, z: number): [number, number] {
  const dx = x - AQ.x, dz = z - AQ.z;
  return [dx * CU + dz * SU, -dx * SU + dz * CU];
}

/** Heights (m): five mall floors, the plant floor, the hotel lobby floor, nine upper floors, the roof floor. */
export const H = {
  podium: 26.5,
  podiumTop: 27.6,
  f6: 31.0,
  f7: 36.5,
  f16: 68.0,
  panelTop: 66.0,
  f17: 75.0,
  roof: 75.6,
  top: 79.5,
  /**
   * Underside of the open ground floor at the north-west end: a dark, low entrance under the
   * tenants' letter band (the user's street photo of the front, 2026-08).
   */
  piloti: 6.5,
  /** The thick canopy slab across the whole north-west front, projecting 3 m. */
  canopy0: 10.0,
  canopy1: 11.8,
};

/** Plan (local m). Outline: u -51.5..58.3, v -15.9..17.1, the north corner cut off. */
export const P = {
  u0: -51.5,
  u1: 58.3,
  v0: -15.9,
  v1: 17.1,
  /** The cut corner: u < notchU and v < notchV is outside. */
  notchU: -37,
  notchV: -11,
  /** The open ground floor (public walkway) runs from the north-west face to the mall front. */
  front: -36,
  /** The slab above the mall: its north-west face rises nearly flush with the mall's front. */
  s0: -50.3,
  s1: 49.5,
  sv0: -7.5,
  sv1: 13.5,
  /**
   * The panel-clad mass at the slab's south-east end, on its south-west side (v > panelV): the
   * glass mass beside it runs on to the end and stands taller, as the photo from the south-east
   * shows (which side is which there is read from one photo; estimated).
   */
  panelU: 38,
  panelV: 1,
  /** The 17th floor's glass volume. */
  t0: -36,
  t1: 36,
  tv0: -4,
};

/**
 * The height the tower is lifted by on the land's heights (render/terrain.ts): the middle of the
 * land under it (it falls 1.3 m across the plot, from 신촌로2길 to the forest trail). The ground
 * floor's glass, columns and shops stand on the land itself and reach up to the level soffit
 * (`fitLand`); everything from the second floor up is level.
 */
let padV = NaN;
export function aqPad() {
  if (padV !== padV) {
    const at = (u: number, v: number) => terrainT(...aqWorld(u, v));
    padV = (at(P.u0, P.notchV) + at(P.u0, P.v1) + at(P.u1, P.v0) + at(P.u1, P.v1) + at(0, 0)) / 5;
  }
  return padV;
}
/** Underside of the second floor over the arcades and the ground floor (m over the pad). */
export const SOFFIT = 6.5;
/** A height y of the ground floor at map (x, z): on the land up to 3 m, from there stretched to the level soffit. */
export function fitY(x: number, y: number, z: number) {
  return y <= 3 ? y : 3 + ((y - 3) * (aqPad() + SOFFIT - terrainT(x, z) - 3)) / (SOFFIT - 3);
}

/** The mall's floors over the pad (the first on the land), and the hotel's lobby floor. */
export const FLOORS = [0, 6.9, 11.8, 16.7, 21.6];
export const HOTEL_Y = 31.1;

/**
 * The ground floor's outer line, set back under the mall on round columns (after the photographs of
 * all four sides, looked at only): from the north corner of the front, along the front, the
 * forest trail, the south-east lane and 신촌로2길, each piece walked with the inside on its right.
 * 'doors' are open: a leaf stands turned on each post.
 */
export type GroundWall = [ua: number, va: number, ub: number, vb: number, kind: 'glass' | 'doors' | 'stone' | 'yard'];
export const GROUND: GroundWall[] = [
  [-36, -14.6, -36, -5.2, 'stone'],
  [-36, -5.2, -36, 3.2, 'doors'],
  [-36, 3.2, -36, 12.5, 'glass'],
  [-36, 12.5, 15.9, 12.5, 'glass'],
  [15.9, 12.5, 20.1, 12.5, 'doors'],
  [20.1, 12.5, 54, 12.5, 'glass'],
  [54, 12.5, 54, 2.0, 'glass'],
  [54, 2.0, 54, -2.8, 'doors'],
  [54, -2.8, 54, -8.8, 'stone'],
  [54, -8.8, 54, -11.8, 'doors'],
  [54, -11.8, 54, -14.6, 'glass'],
  [54, -14.6, 44.8, -14.6, 'glass'],
  [44.8, -14.6, 41.2, -14.6, 'doors'],
  [41.2, -14.6, 34, -14.6, 'glass'],
  [34, -14.6, 34, -6, 'yard'],
  [34, -6, 4, -6, 'yard'],
  [4, -6, 4, -14.6, 'yard'],
  [4, -14.6, -36, -14.6, 'glass'],
];
/** The posts of a run of doors: along it, both ends included. */
export function doorPosts([ua, va, ub, vb]: GroundWall): [number, number][] {
  const l = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.round(l / 2.1));
  return Array.from({ length: n + 1 }, (_, k) => [ua + ((ub - ua) * k) / n, va + ((vb - va) * k) / n]);
}
/** The three lift doors of the parking tower in the yard's back wall (middle u), 2.6 m wide. */
export const CAR_LIFTS = [10.5, 19, 27.5];
/** Escalators from the street straight up to the second floor: to the offices' lobby, to the mall. */
export const STREET_ESC = {
  office: { foot: [-50.4, -9.5] as [number, number], head: [-38.6, -9.5] as [number, number] },
  mall: { foot: [55.8, 15.8] as [number, number], head: [55.8, 3.5] as [number, number] },
};
/** The second floor's openings over them, and the well of the mall's own escalators (u0, u1, v0, v1). */
export const WELLS: [number, number, number, number][] = [
  [-44.9, -38.6, -10.3, -8.7],
  [55.0, 56.6, 3.5, 10.2],
  [-7.5, 1.0, 0.4, 5.75],
];
/** What of the mall is built (play/mall.ts): the painted stand-ins behind the glass go then. */
export const AQ_LIVE = { ground: false, upper: false };

/** Round cream columns the mall stands on (u, v, radius): the walkway's, the arcade's along the
 * forest trail, the south-east lane's, the yard's on 신촌로2길 (spacing estimated). */
export const COLUMNS: [number, number, number][] = [
  [-48, -6.6, 0.8],
  [-48, 14.2, 0.8],
  [-40, -6.6, 0.8],
  [-40, 14.2, 0.8],
  ...[-32, -23.6, -15.2, -6.8, 1.6, 10, 24, 32.4, 40.8, 49.2].map((u) => [u, 16.1, 0.55] as [number, number, number]),
  [57.4, 16.3, 0.55],
  [57.5, -6.2, 0.55],
  [57.4, -14.9, 0.55],
  ...[4.8, 14.7, 23.3, 33.2].map((u) => [u, -15.2, 0.5] as [number, number, number]),
];

/** Planters with benches along them and the sculptures in the walkway (u, v, half u, half v). */
export const PLANTERS: [number, number, number, number][] = [
  // (between the south-west columns: exit 4 opens this way, its people walk out along v 8; clear
  // of the way from there to the doors)
  [-44, 15.0, 2.2, 0.9],
  [-38, 16.0, 1.4, 0.7],
  // the green strip between the arcade's columns, along the forest trail
  ...[-27.8, -19.4, -11, -2.6, 5.8, 28.2, 36.6, 45].map((u) => [u, 16.2, 2.6, 0.45] as [number, number, number, number]),
];
/** Stands of the walkway: directory boards, the phone-charger kiosk (u, v, half u, half v, height). */
export const STANDS: [number, number, number, number, number][] = [
  [-37.6, 5.2, 0.12, 0.55, 2.1],
  [-37.6, -7.0, 0.12, 0.55, 2.1],
  [56.4, -12.9, 0.5, 0.12, 2.1],
];
/**
 * What fills the paving round the ground floor (render/aqdense.ts draws it): u, v, half u, half v,
 * height. The hedge and iron rail along the forest trail stand between its trees, open every tree.
 */
export const DRESS: ['hedge' | 'rail' | 'names' | 'screen' | 'banner' | 'bin' | 'boxes' | 'cone' | 'bench' | 'pot' | 'bikes', number, number, number, number, number][] = [
  ...[-28, -16, -4, 8, 32, 44].flatMap((u): (typeof DRESS)[number][] => [['hedge', u, 18.62, 4.4, 0.24, 0.55], ['rail', u, 19.02, 4.4, 0.03, 0.95]]),
  ['names', -38.2, -5.9, 0.23, 0.23, 2.05],
  ['names', 55.7, -3.4, 0.23, 0.23, 2.05],
  ['names', 21.2, 13.5, 0.23, 0.23, 2.05],
  ['screen', 55.3, 3.0, 0.1, 0.31, 1.8],
  ['screen', -38.0, 3.9, 0.1, 0.31, 1.8],
  ['screen', 14.6, 13.4, 0.31, 0.1, 1.8],
  ['banner', -38.6, -14.0, 0.11, 0.38, 2.0],
  ['banner', 40.4, -15.3, 0.38, 0.11, 2.0],
  ['banner', -14.0, 13.3, 0.38, 0.11, 2.0],
  ['banner', 31.6, 13.3, 0.38, 0.11, 2.0],
  ['banner', 55.4, -8.0, 0.11, 0.38, 2.0],
  ['bin', -46.6, 13.4, 0.48, 0.2, 0.95],
  ['bin', 12.6, 13.2, 0.48, 0.2, 0.95],
  ['boxes', 32.9, -7.0, 0.8, 0.36, 1.3],
  // the square before the front, off its guide lines and the way to the doors
  ['bench', -59.6, 13.9, 0.9, 0.22, 0.46],
  ['bench', -61.2, -4.6, 0.22, 0.9, 0.46],
  ['bench', -61.2, -8.0, 0.22, 0.9, 0.46],
  ['bikes', -55.2, -11.2, 1.7, 0.85, 1.05],
  ...([[-49.6, -6.6], [-49.6, 14.2], [-36.9, -8.4], [-36.9, -9.6], [-36.9, -10.8], [-37.0, 4.4], [-36.9, 11.6]] as const).map(([u, v]): (typeof DRESS)[number] => ['pot', u, v, 0.3, 0.3, 1.25]),
  ...([[55.0, -5.2], [55.0, -6.6], [40.0, -15.1], [45.9, -15.1]] as const).map(([u, v]): (typeof DRESS)[number] => ['pot', u, v, 0.28, 0.28, 1.2]),
  ['cone', 7.6, -13.6, 0.16, 0.16, 0.7],
  ['cone', 12.6, -14.2, 0.16, 0.16, 0.7],
  ['cone', 25.4, -14.2, 0.16, 0.16, 0.7],
];
export const SCULPTURES: [number, number][] = [[-43.5, 4.2]];

/**
 * Tactile guide lines (polylines, local u v): from exit 4's open end (it faces the building)
 * round its stair out to the 양화로 pavement, and from the turn under the building to the lobby doors. Stop blocks go at the ends and turns.
 */
export const TACTILE: [number, number][][] = [
  [[-52.4, 7.9], [-50.4, 7.9], [-50.4, 3.0], [-67.2, 3.0]],
  [[-50.4, 3.0], [-50.4, -2.6], [-36.5, -2.6]],
];

/**
 * Stone bollards where the plaza meets 양화로 and along the north-east pavement, left open at the
 * car park's yard and where the tactile line crosses (estimated places).
 */
export const BOLLARDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  // 1.7 m in from the 양화로 footway's centre line (it runs u -66.9 at v -13.5 to u -69.2 at v 8.9)
  for (let v = -13; v <= 15; v += 1.6) if (Math.abs(v - 3.0) > 1.0) out.push([-66.9 - ((v + 13.5) * 2.3) / 22.4 + 1.7, v]);
  for (let u = -24; u <= -3; u += 1.7) out.push([u, -19.1]);
  for (let u = 1.5; u <= 5; u += 1.7) out.push([u, -19.1]);
  return out;
})();
export const BOLLARD_R = 0.13;

/**
 * 경의선숲길공원 across 양화로 from the front, its first 60 m (local u v, from OpenStreetMap, ODbL:
 * way 477482749 the park, way 605263243 the pine grove in it, way 605275470 the paved walk round
 * the grove). The tiles hold no parks outside school grounds (kta-datatool keeps green areas only
 * inside those), so the ground there was bare asphalt: render/aqtower.ts lays the walk, the
 * raised lawn under the pines with its low rail, and the bollards across the entrance.
 */
export const PARK: [number, number][] = [
  [-103.1, -2.8], [-103.6, 2.4], [-104.7, 3.1], [-105.5, 2.9], [-132.2, -4.2], [-141.9, -6.9], [-148.4, -8.3],
  [-152.9, -9.2], [-159.3, -10.7], [-166, -12.3], [-166, -31.6], [-154.8, -28.3], [-151.3, -26.9], [-146.5, -25.4],
  [-132.4, -19.7], [-131.5, -19.3], [-120.6, -14.3], [-104.3, -7.4], [-102.8, -6.4],
];
export const GROVE: [number, number][] = [
  [-107.8, -7.6], [-121.2, -13.3], [-129.0, -16.4], [-134.8, -17.1], [-152.3, -12.4], [-140.7, -7.7], [-131.8, -5.3], [-109.5, 0.5],
];
/** The raised lawn's top (m). */
export const LAWN_Y = 0.18;
/** Bollards across the park's entrance from 양화로 (estimated). */
export const PARK_BOLLARDS: [number, number][] = [-5.6, -3.9, -2.2, 0.0, 1.8].map((v) => [-103.0 - ((v + 6.4) * 0.8) / 8.8, v] as [number, number]);

/** Exit 3 (in the park) and its clear zone, in its own frame (render/entrance.ts: x across, z down the stair). */
export const EXIT_CLEAR = { x: 2.4, z0: -4.4, z1: 4.4 };
/** The corners of the clear zone round each exit standing in the park (local u v). */
export function parkExitZones(entrances: ArrayLike<number>): [number, number][][] {
  const out: [number, number][][] = [];
  for (let i = 0; i + 3 < entrances.length; i += 4) {
    const [x, z, yaw] = [entrances[i], entrances[i + 1], entrances[i + 2]];
    const [u, v] = aqLocal(x, z);
    if (!inRing(u, v, PARK)) continue;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    const W = (lx: number, lz: number) => aqLocal(x + cs * lx + sn * lz, z - sn * lx + cs * lz);
    const { x: X, z0, z1 } = EXIT_CLEAR;
    out.push([W(-X, z0), W(X, z0), W(X, z1), W(-X, z1)]);
  }
  return out;
}
export function inRing(x: number, z: number, p: [number, number][]) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
/** Distance from a point to a ring's edges. */
export function ringDist(x: number, z: number, p: [number, number][]) {
  let d = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j], dx = p[i][0] - ax, dz = p[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return d;
}

/** Exits 4 and 5 take this building's curved steel canopies (render/aqtower.ts). */
export function ownCanopy(x: number, z: number, no: number) {
  if (no !== 4 && no !== 5) return false;
  const [u, v] = aqLocal(x, z);
  return u > -70 && u < 70 && v > -30 && v < 30;
}

/**
 * The granite name posts beside the open end of the two exits, in the entrance's frame
 * (render/entrance.ts: x across, z down the stair): x = +-POST_X, z = POST_Z, 0.5 m square.
 */
export const POST_X = 2.55, POST_Z = -3.75;

/**
 * Collision boxes in the map: x, z, yaw, half width, half depth, height each (Game.add_obstacles).
 * The ground floor is a shell with its doors open (what stands in it: play/mall.ts); under the
 * north-west end only the columns stand, so the walkway under the building is open from street to street.
 * `entrances`: Game.entrances() (x, z, yaw, exit number each), for the exits' name posts.
 */
export function aqColliders(entrances: ArrayLike<number>): number[] {
  const out: number[] = [];
  const box = (ua: number, ub: number, va: number, vb: number, h: number) => {
    const [x, z] = aqWorld((ua + ub) / 2, (va + vb) / 2);
    out.push(x, z, AQ.yaw, (ub - ua) / 2, (vb - va) / 2, h);
  };
  // the ground floor's outer walls, low enough to be passed over on the second floor (the walls
  // up there are the mall's own: play/mall.ts); the doors' posts with their turned leaves
  for (const w of GROUND) {
    const [ua, va, ub, vb, kind] = w;
    if (kind === 'doors') {
      const along = ua === ub;
      for (const [u, v] of doorPosts(w)) along ? box(u - 0.45, u + 0.45, v - 0.07, v + 0.07, 2.6) : box(u - 0.07, u + 0.07, v - 0.45, v + 0.45, 2.6);
    } else box(Math.min(ua, ub) - 0.1, Math.max(ua, ub) + 0.1, Math.min(va, vb) - 0.1, Math.max(va, vb) + 0.1, 5.6);
  }
  // the yard: the chain between its bollards at the back, the pay machine
  box(31.2, 32.2, -8.4, -7.6, 1.6);
  // the walkway's columns, planters (benches along them), sculptures
  for (const [u, v, r] of COLUMNS) box(u - r * 0.92, u + r * 0.92, v - r * 0.92, v + r * 0.92, 5.6);
  for (const [u, v, hu, hv, h] of STANDS) box(u - hu, u + hu, v - hv, v + hv, h);
  for (const [u, v, hu, hv] of PLANTERS) box(u - hu, u + hu, v - hv, v + hv, 0.75);
  for (const [, u, v, hu, hv, h] of DRESS) box(u - hu, u + hu, v - hv, v + hv, h);
  for (const [u, v] of SCULPTURES) box(u - 0.9, u + 0.9, v - 0.9, v + 0.9, 3.2);
  for (const [u, v] of [...BOLLARDS, ...PARK_BOLLARDS]) box(u - BOLLARD_R, u + BOLLARD_R, v - BOLLARD_R, v + BOLLARD_R, 0.85);
  // the park lawn's low rail (left open round exit 3)
  for (const [a, b] of parkRail(entrances)) {
    const [x, z] = aqWorld((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.push(x, z, AQ.yaw - Math.atan2(b[1] - a[1], b[0] - a[0]), len / 2, 0.06, 0.6);
  }
  // the stone name posts either side of the two exits' open ends
  for (let i = 0; i + 3 < entrances.length; i += 4) {
    const [x, z, yaw, no] = [entrances[i], entrances[i + 1], entrances[i + 2], entrances[i + 3]];
    if (!ownCanopy(x, z, no)) continue;
    const sn = Math.sin(yaw), cs = Math.cos(yaw);
    for (const sx of [-1, 1]) {
      const lx = sx * POST_X, lz = POST_Z;
      out.push(x + cs * lx + sn * lz, z - sn * lx + cs * lz, yaw, 0.25, 0.25, 1.7);
    }
  }
  return out;
}

/**
 * The park lawn's rail: segments (local u v) along the grove's edge, about 2.4 m each, none
 * within 1.2 m of an exit's clear zone.
 */
export function parkRail(entrances: ArrayLike<number>): [[number, number], [number, number]][] {
  const zones = parkExitZones(entrances);
  const out: [[number, number], [number, number]][] = [];
  for (let i = 0; i < GROVE.length; i++) {
    const a = GROVE[i], b = GROVE[(i + 1) % GROVE.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 2.4));
    for (let k = 0; k < n; k++) {
      const p: [number, number] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      const q: [number, number] = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n];
      const m: [number, number] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (zones.some((zn) => inRing(m[0], m[1], zn) || ringDist(m[0], m[1], zn) < 1.2 + len / n / 2)) continue;
      out.push([p, q]);
    }
  }
  return out;
}

/** Street trees round the building, on its roof gardens and in the park (render/plazas.ts tree ids). */
/** The trees of the paving, each in a pit under a steel grating (u, v; TREE_PIT its half side). */
export const TREE_PIT = 0.75;
export const pitTrees = () => aqTrees().filter((t) => t.bare).map((t) => aqLocal(t.x, t.z));
export function aqTrees(entrances: ArrayLike<number> = []): ModelInst[] {
  const out: ModelInst[] = [];
  const TREE = { ginkgo: 7, zelkova: 9, pine: 13, maple: 14 };
  const t = (m: number, u: number, v: number, y: number, k: number) => {
    const [x, z] = aqWorld(u, v);
    out.push({ m, x, y, z, bare: y < LAWN_Y / 2, yaw: (u * 1.7 + v * 0.9) % 6.283, sx: k, sy: k * 1.05, sz: k });
  };
  // the planters in the walkway
  t(TREE.maple, -45.0, 15.0, 0.75, 0.62);
  // the plaza before the front (broad green crowns in the photo; the game's winter leaves the
  // deciduous kinds bare, so evergreen pines stand in), the forest trail side, the north-east pavement
  t(TREE.pine, -63.5, 12.6, 0, 1.15);
  t(TREE.pine, -62.5, 0.4, 0, 0.95); // (off the guide line of exit 4)
  t(TREE.pine, -63.5, -10, 0, 1.1);
  t(TREE.pine, -61.0, -4.5, 0, 0.9);
  for (let u = -34; u <= 50; u += 12) t(TREE.ginkgo, u, 18.7, 0, 0.78 + ((u * 7) % 5) * 0.03);
  // (clear of the car park's yard and of exit 5)
  for (const u of [-28, -17, -6]) t(TREE.ginkgo, u, -18.4, 0, 0.74 + ((u * 3) % 4) * 0.03);
  // the low roof's garden along the north-east side, and the roof terrace on the 17th floor
  for (let u = -30; u <= 40; u += 10) t(TREE.pine, u, -12.6, H.podiumTop + 0.55, 0.42);
  t(TREE.maple, -40.5, 6, H.f16 + 0.6, 0.38);
  t(TREE.maple, -40.5, 10.5, H.f16 + 0.6, 0.34);
  // the park's pine grove: about 4.6 m apart, a little off the grid, clear of the lawn's edge and
  // of exit 3
  const zones = parkExitZones(entrances);
  for (let u = -150; u <= -108; u += 4.6)
    for (let v = -16; v <= 0; v += 4.2) {
      const h = Math.abs(Math.sin(u * 12.9898 + v * 78.233) * 43758.5453) % 1;
      const pu = u + (h - 0.5) * 2.2 + ((Math.round(v / 4.2) & 1) * 2.3), pv = v + (((h * 7.3) % 1) - 0.5) * 1.6;
      if (!inRing(pu, pv, GROVE) || ringDist(pu, pv, GROVE) < 1.4) continue;
      if (zones.some((zn) => inRing(pu, pv, zn) || ringDist(pu, pv, zn) < 2.2)) continue;
      t(TREE.pine, pu, pv, LAWN_Y, 1.0 + h * 0.45);
    }
  return out;
}
