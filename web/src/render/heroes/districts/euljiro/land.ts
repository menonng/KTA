// The land round three of the towers of 삼일대로, over each one's own floor (the height at its `on` in places.ts): what
// stands before a wall stands on it. Points every 20 m out of web/public/data/seoul.terrain.bin, bilinear between them;
// to be read again should that file or an `on` change.
// [west edge, north edge, points a row, heights row by row from the north]
const LAND: Record<string, [number, number, number, number[]]> = {
  office: [5400, -1140, 5, [-0.19, -0.15, -0.35, -0.77, -0.89, -0.01, -0.05, -0.23, -0.51, -0.73, 0.15, 0.11, -0.03, -0.19, -0.43, 0.35, 0.29, 0.19, 0.07, -0.13, 0.57, 0.51, 0.43, 0.31, 0.17, 0.83, 0.79, 0.71, 0.59, 0.49]],
  hotel: [5480, -1100, 5, [-0.39, -0.67, -0.85, -0.85, -0.81, -0.09, -0.31, -0.45, -0.45, -0.35, 0.21, 0.07, -0.01, -0.03, -0.01, 0.53, 0.43, 0.37, 0.33, 0.29, 0.83, 0.75, 0.71, 0.67, 0.63]],
  bone: [5480, -1180, 8, [-2.43, -2.63, -3.53, -4.07, -4.23, -4.19, -3.83, -2.81, -0.11, -0.23, -1.47, -2.33, -2.63, -2.59, -2.15, -1.23, 0.07, 0.01, -0.55, -0.99, -1.19, -1.25, -1.05, -0.83, 0.23, 0.07, -0.13, -0.19, -0.21, -0.37, -0.23, -0.29, 0.53, 0.25, 0.07, 0.07, 0.11, 0.17, 0.11, 0.01, 0.83, 0.61, 0.47, 0.47, 0.57, 0.71, 0.47, 0.25]],
};

/** The ground at a place on the map over the floor of building `id` (m). */
export function landOf(id: string) {
  const [x0, z0, n, H] = LAND[id], rows = H.length / n;
  return (x: number, z: number) => {
    const u = Math.max(0, Math.min(n - 1.001, (x - x0) / 20)), v = Math.max(0, Math.min(rows - 1.001, (z - z0) / 20)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * n + i;
    return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + n] * (1 - a) + H[q + n + 1] * a) * b;
  };
}
