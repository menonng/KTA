// Where the planned stations at ground level (public/data/stations, "surface") stand, for the railway's
// masts and wires (render/railway.ts).
/** Rings of the planned stations at ground level (data/stations, "surface"): platforms in the open, parts of the building over the tracks. */
const planRings: [number, number][][] = [];
export function setPlanRings(plans: { floors: { open?: boolean; outline: [number, number][] }[]; surface?: { building?: { parts: { poly: [number, number][]; under: number }[] } } }[]) {
  planRings.length = 0;
  for (const p of plans) if (p.surface) planRings.push(...p.floors.filter((f) => f.open).map((f) => f.outline), ...(p.surface.building?.parts ?? []).filter((q) => q.under > 0).map((q) => q.poly));
}
const inRing = (P: [number, number][], x: number, z: number) => {
  let on = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on;
  return on;
};

/** Whether an overhead line's mast at (x, z) would stand on a platform or in the building over the tracks. */
export function noMast(x: number, z: number): boolean {
  // (a hand's breadth more on each side than the ring)
  for (const P of planRings) for (const [a, b] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (inRing(P, x + a, z + b)) return true;
  return false;
}
