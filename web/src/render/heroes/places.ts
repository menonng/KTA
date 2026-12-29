// Where the hand-built buildings stand (render/heroes): a point inside each of the map's buildings
// they replace, the first one their middle. Kept apart from the builders: the start of the game
// needs the points before the signs are hung.
export const HEROES: { id: string; at: [number, number][] }[] = [
  { id: 'waveHotel', at: [[-274, 222]] },
  { id: 'yanghwa140', at: [[-300, 247]] },
  { id: 'redWrap', at: [[-250, 187]] },
  { id: 'palace156', at: [[-178, 131]] },
  { id: 'ilex', at: [[-298, 137]] },
  { id: 'metalCorner', at: [[-343, 273]] },
  { id: 'oliveCorner', at: [[-95, 74]] },
  { id: 'dottedBox', at: [[-126, -26]] },
  { id: 'hoodTower', at: [[-98, -49]] },
  { id: 'pierTower', at: [[-165, 8]] },
  { id: 'cinemaMall', at: [[-42, 6]] },
  { id: 'squareGrid', at: [[-81, 29]] },
  { id: 'coralBank', at: [[-254, 363]] },
  { id: 'gate', at: [[-40, 520], [-88, 557]] },
  { id: 'beigeHotel', at: [[-599, 15]] },
  { id: 'brickHotel', at: [[-420, 371]] },
  { id: 'foldedNet', at: [[-199, 592]] },
  { id: 'archTop', at: [[-202, 612]] },
  { id: 'braceTower', at: [[517, 64]] },
  { id: 'redCorner', at: [[515, 51]] },
  { id: 'leaningSpa', at: [[-131, 617]] },
];

/** Whether they are built this time (set once, by main, before the layers load). */
export const heroes = { on: false };
/** Is one of the replaced buildings within r of (x, z)? */
export const heroNear = (x: number, z: number, r: number) => heroes.on && HEROES.some((h) => h.at.some((p) => Math.hypot(p[0] - x, p[1] - z) < r));
/** Is the outline (x, z each corner) one of the replaced buildings'? */
export const isHero = (pts: ArrayLike<number>) => {
  if (!heroNear(pts[0], pts[1], 70)) return false;
  return HEROES.some((h) =>
    h.at.some(([x, z]) => {
      let c = false;
      for (let n = pts.length / 2, i = 0, j = n - 1; i < n; j = i++) if (pts[i * 2 + 1] > z !== pts[j * 2 + 1] > z && x < ((pts[j * 2] - pts[i * 2]) * (z - pts[i * 2 + 1])) / (pts[j * 2 + 1] - pts[i * 2 + 1]) + pts[i * 2]) c = !c;
      return c;
    }),
  );
};
