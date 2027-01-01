// The land round the mall at 구파발역 (web/public/data/seoul.terrain.bin: its points each 20 m, the ground between them bilinear).
// What stands outside a wall there stands on it. To be read again should the map's land change.
const X0 = -700, Z0 = -9060, N = 7;
// prettier-ignore
const H = [16.5, 15.54, 15.54, 16.38, 18.02, 19.34, 20, 16.92, 15.66, 15.66, 16.5, 18.38, 19.64, 20.2, 18.12, 16.8, 16.24, 17.78, 19.2, 19.96, 20.34, 19.64, 19.64, 19.68, 20.06, 20.2, 20.3, 20.4, 20.38, 20.7, 20.82, 20.7, 20.46, 20.34, 20.3, 20.48, 20.62, 20.68, 20.6, 20.44, 20.24, 20.2, 20.46, 20.5, 20.54, 20.5, 20.44, 20.38, 20.52, 20.4, 20.4, 20.4, 20.44, 20.5, 20.7, 21.16, 20.3, 20.26, 20.28, 20.34, 20.52, 20.92, 21.78, 20.2, 20.12, 20.12, 20.2, 20.4, 20.86, 22.12, 20.08, 19.96, 19.92, 20, 20.22, 20.66, 22.14, 19.96, 19.78, 19.74, 19.82, 20.1, 20.72, 22.08, 19.78, 19.56, 19.54, 19.68, 20.02, 20.66, 21.9, 19.48, 19.28, 19.38, 19.62, 20.06, 20.7, 21.72, 19.12, 19.04, 19.26, 19.62, 20.18, 20.98, 22, 19.08, 18.94, 19.2, 19.66, 20.34, 21.2, 22.42, 19.22, 18.94, 19.18, 19.7, 20.46, 21.36, 22.48, 19.38, 19.02, 19.18, 19.72, 20.6, 21.54, 22.36];
/** Everything on one level: for hero.sh, which lays the ground flat. */
const FLAT = false;
/** The ground at a place on the map, over the map's own zero (m). */
export function landAt(x: number, z: number) {
  if (FLAT) return 20;
  const u = Math.max(0, Math.min(N - 1.001, (x - X0) / 20)), v = Math.max(0, Math.min(H.length / N - 1.001, (z - Z0) / 20)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * N + i;
  return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + N] * (1 - a) + H[q + N + 1] * a) * b;
}
/** The same over the floor of a building whose `on` (places.ts) is here. */
export const landFrom = (on: readonly [number, number]) => (x: number, z: number) => landAt(x, z) - landAt(on[0], on[1]);
