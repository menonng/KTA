// Where the hand-built buildings stand (render/heroes): a point inside each of the map's buildings
// they replace, the first one their middle. `on`: a point of the pavement before its front, whose height is
// the building's ground floor (the map's own pads lie a little under it, or as high as the street behind).
// Kept apart from the builders: the start of the game needs the points before the signs are hung.
import { PLACES } from './districts/places';

export interface HeroPlace {
  id: string;
  at: [number, number][];
  on?: [number, number];
  /** Seen from this far (m), if not HERO_SHOW: tall ones that stand over a district. */
  show?: number;
  /** Its district (districts/<id>); set here. */
  of?: string;
}
const HONGDAE: HeroPlace[] = [
  { id: 'waveHotel', at: [[-274, 222]], on: [-286, 207] },
  { id: 'yanghwa140', at: [[-300, 247]], on: [-314, 232] },
  { id: 'redWrap', at: [[-250, 187]], on: [-257, 178] },
  { id: 'palace156', at: [[-178, 131]], on: [-189, 121] },
  { id: 'ilex', at: [[-298, 137]], on: [-288, 146.5] },
  { id: 'oliveCorner', at: [[-95, 74]], on: [-84, 75] },
  { id: 'dottedBox', at: [[-126, -26]], on: [-113.5, -39] },
  { id: 'hoodTower', at: [[-98, -49]], on: [-89, -43] },
  { id: 'pierTower', at: [[-165, 8]], on: [-155.5, 18.5] },
  { id: 'coffeeHall', at: [[-274, 113]], on: [-266.7, 123] },
  { id: 'stripeTower', at: [[-254, 88]], on: [-243.3, 100.8] },
  { id: 'cinemaMall', at: [[-42, 6]], on: [-60, -8] },
  { id: 'squareGrid', at: [[-81, 29]], on: [-87, 23] },
  { id: 'coralBank', at: [[-220, 341]], on: [-214, 354] },
  { id: 'gate', on: [-38.15, 497.72], at: [[-40, 520], [-88, 557]] },
  { id: 'beigeHotel', at: [[-599, 15]], on: [-585, 11] },
  { id: 'brickHotel', at: [[-436, 387]], on: [-427, 397.5] },
  { id: 'foldedNet', at: [[-199, 592]], on: [-183.28, 595.56] },
  { id: 'archTop', at: [[-202, 612]], on: [-192.37, 614.01] },
  { id: 'braceTower', on: [524.1, 67.9], at: [[517, 64]] },
  { id: 'redCorner', on: [522.5, 51.7], at: [[515, 51]] },
  { id: 'leaningSpa', on: [-139.3, 618], at: [[-131, 617]] },
];

/**
 * What of them stands outside the map's outlines at street level, and must be walked round:
 * x, z, heading, half sizes, height each (as Game.add_obstacles takes boxes).
 */
const HONGDAE_OUTSIDE: number[] = [
  // waveHotel: its shop's step to the left, and the low wing over the lane beside it
  ...boxAt([-274.75, 199.75], [-294.5, 215.85], -4.8, 0.2, -13, -1, 17),
  ...boxAt([-274.75, 199.75], [-294.5, 215.85], -10.3, -4.8, -13, -3.1, 17),
  // brickHotel: the four piers of its arcade, before the map's outline, and the planters on both sides of the drive
  ...[[0, 0.72], [3.84, 4.42], [10.55, 11.5], [16, 16.8]].flatMap(([a, b]) => boxAt([-433.5, 402.53], [-421.25, 391.03], a, b, -0.7, 0.2, 3.7)),
  ...boxAt([-433.5, 402.53], [-421.25, 391.03], -1.9, 3.7, 1.28, 2.12, 1.4),
  ...boxAt([-433.5, 402.53], [-421.25, 391.03], 11, 17.6, 1.08, 1.92, 1.4),
  // foldedNet: the foot of its leg and the rubble wall of its garden
  ...boxAt([-187.5, 602.7], [-183.9, 589.45], 3, 4.8, -0.5, 0, 3),
  ...boxAt([-195.4, 600.55], [-187.5, 602.7], 0.4, 6.6, -0.35, 0.05, 1),
  // stripeTower: the troughs of green under its canopy
  ...[2.2, 8.2, 11.2, 20.8].flatMap((u) => boxAt([-253.6, 107.8], [-235, 91.5], u, u + 1.5, 0.45, 0.95, 0.9)),
  // dottedBox: benches and tubs before its veil
  ...[[6, 8.1, 1.1, 1.55, 0.5], [15.4, 17.5, 1.1, 1.55, 0.5], [3.05, 3.75, 1, 1.7, 1], [10.35, 11.05, 1, 1.7, 1], [17.65, 18.35, 1, 1.7, 1]].flatMap(([a, b, c, d, h]) => boxAt([-132.35, -4.9], [-103.75, -30.75], a, b, c, d, h)),
  // coffeeHall: the tubs by its door and down the lane
  ...[15.7, 21.3].flatMap((u) => boxAt([-278.66, 131.58], [-261.8, 116.22], u - 0.3, u + 0.3, 0.7, 1.3, 0.9)), ...[0, 1, 2, 3].flatMap((i) => boxAt([-262, 116.4], [-278.1, 98.7], 5.9 + i * 3.4, 6.5 + i * 3.4, 0.45, 1.05, 0.9)),
  // redCorner: the piles of books under its awnings
  ...boxAt([520.84, 55.89], [519.11, 48.64], 1.2, 7.1, 0.1, 0.85, 1), ...boxAt([519.11, 48.64], [510.4, 45.03], 0.8, 3.1, 0.1, 0.85, 1), ...boxAt([519.11, 48.64], [510.4, 45.03], 4.3, 8.4, 0.1, 0.85, 1),
  // ilex: the tubs before its hall
  ...[8.6, 12.3, 22.4].flatMap((u) => boxAt([-298.35, 152.15], [-279.9, 138.4], u - 0.28, u + 0.28, 0.25, 0.85, 1)),
  // hoodTower: the tubs before its shops
  ...[5.4, 14.9, 24.6].flatMap((u) => boxAt([-101.2, -33.45], [-79.35, -53.4], u - 0.3, u + 0.3, 0.25, 0.85, 1)),
  // beigeHotel: the shrubs in their stone trays before its piers, the steps and ramp of the restaurant round the corner
  ...Array.from({ length: 9 }, (_, i) => boxAt([-568.55, 27.3], [-599.65, -5.2], 3.05 + i * 2.795, 3.75 + i * 2.795, 1.15, 1.85, 0.8)).flat(), ...boxAt([-599.65, -5.2], [-615.5, 0.2], 3, 11.6, 0.2, 2.1, 1),
  // squareGrid: the tubs before its shops
  ...[1.2, 16, 20, 27.4].flatMap((u) => boxAt([-76.15, 13.45], [-97, 32.9], u - 0.3, u + 0.3, 0.25, 0.85, 1)),
  // pierTower: the stands of bicycles and the tubs before its porch
  ...boxAt([-166.0, 27.2], [-146.1, 8.5], 0.9, 6.6, 0.9, 2.2, 1), ...[9, 18.2].flatMap((u) => boxAt([-166.0, 27.2], [-146.1, 8.5], u - 0.32, u + 0.32, 0.4, 1.1, 1)),
  // gate: the beds of pines before it, the porch of its near wing
  ...boxAt([-24.5, 483.1], [-97.9, 557.9], 24, 41.5, 1.3, 3.9, 1.2), ...boxAt([-24.5, 483.1], [-97.9, 557.9], 97.5, 104.8, 1.3, 4.3, 1.2), ...boxAt([-24.5, 483.1], [-97.9, 557.9], 43, 50.4, 0, 1.6, 3),
  // archTop: the deck before its café and the round booth
  ...boxAt([-197.7, 623.95], [-193.95, 610.35], 0.1, 8.6, 0, 5.4, 0.42),
  ...boxAt([-196.2, 609.6], [-194.12, 601.6], 4.5, 6.9, -0.2, 2.2, 4),
];

/** A box on the wall a to b (seen from outside, a on the left): u0..u1 along it, d0..d1 out of it. */
export function boxAt(a: [number, number], b: [number, number], u0: number, u1: number, d0: number, d1: number, h: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (u0 + u1) / 2, d = (d0 + d1) / 2;
  return [a[0] + t[0] * u - t[1] * d, a[1] + t[1] * u + t[0] * d, Math.atan2(-t[1], t[0]), (u1 - u0) / 2, (d1 - d0) / 2, h];
}

/** Every district's buildings (districts/index.ts names those who build them). */
export const HEROES: HeroPlace[] = [...HONGDAE.map((h) => ({ ...h, of: 'hongdae' })), ...PLACES.flatMap((d) => d.heroes.map((h) => ({ ...h, of: d.id })))];
export const OUTSIDE: number[] = [...HONGDAE_OUTSIDE, ...PLACES.flatMap((d) => d.outside)];

/** Buildings by 100 m squares. */
const GRID = new Map<number, HeroPlace[]>();
const cellOf = (x: number, z: number) => Math.floor(x / 100) * 65536 + Math.floor(z / 100);
for (const h of HEROES) for (const k of new Set(h.at.map((p) => cellOf(p[0], p[1])))) GRID.set(k, [...(GRID.get(k) ?? []), h]);
/** Those with a point within about r of (x, z). */
function* about(x: number, z: number, r: number) {
  const n = Math.ceil(r / 100);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const l = GRID.get(cellOf(x + i * 100, z + j * 100));
      if (l) yield* l;
    }
}

/** Whether they are built this time (set once, by main, before the layers load). */
export const heroes = { on: false };
/** Is one of the replaced buildings within r of (x, z)? */
export const heroNear = (x: number, z: number, r: number) => {
  if (heroes.on) for (const h of about(x, z, r)) if (h.at.some((p) => Math.hypot(p[0] - x, p[1] - z) < r)) return true;
  return false;
};
/** Its floor over the map's datum, `T` the land: where it stands on its pavement, else none. */
export const heroFloor = (h: HeroPlace, T: (x: number, z: number) => number) => (h.on ? T(h.on[0], h.on[1]) + 0.02 : NaN);
/** Is the outline (x, z each corner) one of the replaced buildings'? */
export const isHero = (pts: ArrayLike<number>) => {
  if (!heroNear(pts[0], pts[1], 160)) return false;
  return [...about(pts[0], pts[1], 160)].some((h) =>
    h.at.some(([x, z]) => {
      let c = false;
      for (let n = pts.length / 2, i = 0, j = n - 1; i < n; j = i++) if (pts[i * 2 + 1] > z !== pts[j * 2 + 1] > z && x < ((pts[j * 2] - pts[i * 2]) * (z - pts[i * 2 + 1])) / (pts[j * 2 + 1] - pts[i * 2 + 1]) + pts[i * 2]) c = !c;
      return c;
    }),
  );
};
