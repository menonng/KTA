// The storeys of a building as every layer draws them: the façade shader (world.ts), the façade
// kit, the breaking glass, the signs and the car parks. Their heights come from the core
// (kta_core::storey: the register's height shared among its floors) and from nowhere else.

/** Values before a building's corners in World::facade_cell. */
export const BLD_HEAD = 14;

/** The two heights of `facade_cell` at `o` (its building's first value), in metres as the shader reads them. */
export function storeysAt(d: ArrayLike<number>, o: number): { ground: number; storey: number } {
  return { ground: Math.fround(Math.round(d[o + 7] / 10) * Math.fround(0.01)), storey: Math.fround(d[o + 8] * Math.fround(0.001)) };
}

/** Height of storey j's floor over the street (0 the ground floor; j may be a fraction above 1). */
export function storeyY(l: { floorH: number; groundH: number }, j: number) {
  return j < 1 ? j * l.groundH : l.groundH + (j - 1) * l.floorH;
}

/** Which storey the height v is on, with its fraction (the shader's gp.y). */
export function storeyOf(l: { floorH: number; groundH: number }, v: number) {
  return v < l.groundH ? v / l.groundH : 1 + (v - l.groundH) / l.floorH;
}
