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
  piloti: 6.8,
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
  /** The mall lobby behind the front doors. */
  lobbyBack: -26,
  lobbyV0: -6,
  lobbyV1: 8,
  door0: -4.6,
  door1: -0.6,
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
  /** The car park ramp's mouth on the north-east side. */
  ramp0: 46,
  ramp1: 53,
  rampV: -11.2,
  /** The hotel's street door and canopy. */
  hotel0: 0,
  hotel1: 10,
};

/** Round columns of the open ground floor (u, v), 1.6 m across: at the two ends only. */
export const COLUMNS: [number, number][] = [
  [-48, -7.5],
  [-48, 14.2],
  [-40, -7.5],
  [-40, 14.2],
];
export const COLUMN_R = 0.8;

/** Planters with benches along them and the sculptures in the walkway (u, v, half u, half v). */
export const PLANTERS: [number, number, number, number][] = [
  // (between the south-west columns: exit 4 opens this way, its people walk out along v 8)
  [-44, 15.0, 2.2, 0.9],
  [-44, -8.6, 2.2, 0.9],
  [-38, 16.0, 1.4, 0.7],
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
 * hotel's drop-off, at the car park ramp and where the tactile line crosses (estimated places).
 */
export const BOLLARDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  // 1.7 m in from the 양화로 footway's centre line (it runs u -66.9 at v -13.5 to u -69.2 at v 8.9)
  for (let v = -13; v <= 15; v += 1.6) if (Math.abs(v - 3.0) > 1.0) out.push([-66.9 - ((v + 13.5) * 2.3) / 22.4 + 1.7, v]);
  for (let u = -24; u <= -3; u += 1.7) out.push([u, -19.1]);
  for (let u = 13; u <= 36; u += 1.7) out.push([u, -19.1]);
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
 * The mall is solid but for its lobby behind the front doors; under the north-west end only the
 * columns stand, so the walkway under the building is open from street to street.
 * `entrances`: Game.entrances() (x, z, yaw, exit number each), for the exits' name posts.
 */
export function aqColliders(entrances: ArrayLike<number>): number[] {
  const out: number[] = [];
  const box = (ua: number, ub: number, va: number, vb: number, h: number) => {
    const [x, z] = aqWorld((ua + ub) / 2, (va + vb) / 2);
    out.push(x, z, AQ.yaw, (ub - ua) / 2, (vb - va) / 2, h);
  };
  const T = H.podiumTop;
  // the mall behind the lobby, less the ramp mouth on the north-east side
  box(P.lobbyBack, P.u1, -11, P.v1, T);
  box(P.lobbyBack, P.ramp0, P.v0, -11, T);
  box(P.ramp1, P.u1, P.v0, -11, T);
  box(P.ramp0, P.ramp1, P.rampV - 0.3, -11, T);
  // the ramp's barrier (a gate arm and its posts)
  box(P.ramp0, P.ramp1, P.v0 - 0.15, P.v0 + 0.15, 1.1);
  // either side of the lobby, and the glass front with its doors open in the middle
  box(P.front, P.lobbyBack, P.v0, P.lobbyV0, T);
  box(P.front, P.lobbyBack, P.lobbyV1, P.v1, T);
  box(P.front - 0.1, P.front + 0.1, P.lobbyV0, P.door0, T);
  box(P.front - 0.1, P.front + 0.1, P.door1, P.lobbyV1, T);
  // inside the lobby: the information desk and the escalators' balustrade at the back
  box(-31.2, -29.6, -0.2, 3.0, 1.1);
  box(-29.5, P.lobbyBack, P.lobbyV0 + 1.2, P.lobbyV1 - 1.2, 1.1);
  // the walkway's columns, planters (benches along them), sculptures
  for (const [u, v] of COLUMNS) box(u - COLUMN_R, u + COLUMN_R, v - COLUMN_R, v + COLUMN_R, H.piloti);
  for (const [u, v, hu, hv] of PLANTERS) box(u - hu, u + hu, v - hv, v + hv, 0.75);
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
export function aqTrees(entrances: ArrayLike<number> = []): ModelInst[] {
  const out: ModelInst[] = [];
  const TREE = { ginkgo: 7, zelkova: 9, pine: 13, maple: 14 };
  const t = (m: number, u: number, v: number, y: number, k: number) => {
    const [x, z] = aqWorld(u, v);
    out.push({ m, x, y, z, yaw: (u * 1.7 + v * 0.9) % 6.283, sx: k, sy: k * 1.05, sz: k });
  };
  // the planters in the walkway
  t(TREE.maple, -45.0, 15.0, 0.75, 0.62);
  t(TREE.maple, -43.0, -8.6, 0.75, 0.58);
  // the plaza before the front (broad green crowns in the photo; the game's winter leaves the
  // deciduous kinds bare, so evergreen pines stand in), the forest trail side, the north-east pavement
  t(TREE.pine, -63.5, 12.6, 0, 1.15);
  t(TREE.pine, -62.5, 3.2, 0, 0.95);
  t(TREE.pine, -63.5, -10, 0, 1.1);
  t(TREE.pine, -61.0, -4.5, 0, 0.9);
  for (let u = -20; u <= 50; u += 14) t(TREE.ginkgo, u, 18.6, 0, 0.78 + ((u * 7) % 5) * 0.03);
  // (clear of the hotel's door canopy and of exit 5)
  for (const u of [-18, -6, 20]) t(TREE.ginkgo, u, -18.4, 0, 0.74 + ((u * 3) % 4) * 0.03);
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
