/**
 * Railings over water people lean on (sim/companies.ts), noted by the layers that build them: the
 * middle (x, z), the unit along, the length, and the unit towards the water.
 */
export const RAILINGS: [x: number, z: number, ax: number, az: number, len: number, wx: number, wz: number][] = [];
/** From one end to the other, the water on the side of (tx, tz). */
export function noteRailing(x0: number, z0: number, x1: number, z1: number, tx: number, tz: number) {
  const l = Math.hypot(x1 - x0, z1 - z0);
  if (l < 0.9) return;
  const ax = (x1 - x0) / l, az = (z1 - z0) / l, s = -az * tx + ax * tz > 0 ? 1 : -1;
  RAILINGS.push([(x0 + x1) / 2, (z0 + z1) / 2, ax, az, l, -az * s, ax * s]);
}
