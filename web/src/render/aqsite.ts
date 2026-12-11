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
  /** Underside of the open ground floor at the north-west end (two mall floors high). */
  piloti: 10.6,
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
  /** The slab above the mall. */
  s0: -44.7,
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

/** Round columns of the open ground floor (u, v), 1.6 m across. */
export const COLUMNS: [number, number][] = [
  [-48, -7.5],
  [-48, 1.5],
  [-48, 14.2],
  [-40, -7.5],
  [-40, 1.5],
  [-40, 14.2],
];
export const COLUMN_R = 0.8;

/** Planters with benches along them and the sculptures in the walkway (u, v, half u, half v). */
export const PLANTERS: [number, number, number, number][] = [
  // (clear of exit 4's canopy, and of the way from the corner entrance to the doors)
  [-42.6, 10.6, 2.2, 1.0],
  [-44, -8.6, 2.2, 0.9],
  [-38, 16.0, 1.4, 0.7],
];
export const SCULPTURES: [number, number][] = [
  [-60, -6],
  [-43.5, 4.2],
];

/**
 * Tactile guide lines (polylines, local u v): from exit 4's open end out to the 양화로 pavement,
 * and from there under the building to the lobby doors. Stop blocks go at the ends and turns.
 */
export const TACTILE: [number, number][][] = [
  [[-54.6, 8.25], [-67.2, 8.25]],
  [[-56.2, 8.25], [-56.2, -2.6], [-36.5, -2.6]],
];

/**
 * Stone bollards where the plaza meets 양화로 and along the north-east pavement, left open at the
 * hotel's drop-off, at the car park ramp and where the tactile line crosses (estimated places).
 */
export const BOLLARDS: [number, number][] = (() => {
  const out: [number, number][] = [];
  // 1.7 m in from the 양화로 footway's centre line (it runs u -66.9 at v -13.5 to u -69.2 at v 8.9)
  for (let v = -13; v <= 15; v += 1.6) if (Math.abs(v - 8.25) > 1.0) out.push([-66.9 - ((v + 13.5) * 2.3) / 22.4 + 1.7, v]);
  for (let u = -24; u <= -3; u += 1.7) out.push([u, -19.1]);
  for (let u = 13; u <= 36; u += 1.7) out.push([u, -19.1]);
  return out;
})();
export const BOLLARD_R = 0.13;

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
  for (const [u, v] of BOLLARDS) box(u - BOLLARD_R, u + BOLLARD_R, v - BOLLARD_R, v + BOLLARD_R, 0.85);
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

/** Street trees round the building and on its roof gardens (render/plazas.ts tree ids). */
export function aqTrees(): ModelInst[] {
  const out: ModelInst[] = [];
  const TREE = { ginkgo: 7, zelkova: 9, pine: 13, maple: 14 };
  const t = (m: number, u: number, v: number, y: number, k: number) => {
    const [x, z] = aqWorld(u, v);
    out.push({ m, x, y, z, yaw: (u * 1.7 + v * 0.9) % 6.283, sx: k, sy: k * 1.05, sz: k });
  };
  // the planters in the walkway
  t(TREE.maple, -43.8, 10.6, 0.75, 0.62);
  t(TREE.maple, -43.0, -8.6, 0.75, 0.58);
  // the plaza before the front, the forest trail side and the north-east pavement
  t(TREE.zelkova, -64, 12, 0, 0.9);
  t(TREE.zelkova, -64, -10, 0, 0.85);
  for (let u = -20; u <= 50; u += 14) t(TREE.ginkgo, u, 18.6, 0, 0.78 + ((u * 7) % 5) * 0.03);
  // (clear of the hotel's door canopy and of exit 5)
  for (const u of [-18, -6, 20]) t(TREE.ginkgo, u, -18.4, 0, 0.74 + ((u * 3) % 4) * 0.03);
  // the low roof's garden along the north-east side, and the roof terrace on the 17th floor
  for (let u = -30; u <= 40; u += 10) t(TREE.pine, u, -12.6, H.podiumTop + 0.55, 0.42);
  t(TREE.maple, -40.5, 6, H.f16 + 0.6, 0.38);
  t(TREE.maple, -40.5, 10.5, H.f16 + 0.6, 0.34);
  return out;
}
