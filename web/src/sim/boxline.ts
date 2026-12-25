// The frame of a station's platform: local x across it, local z along its middle line. On most
// platforms that line is straight; a station from a plan (web/public/data/stations) may have a
// curved one, a polyline the core hands over (kta-core station_shape.rs `Plat`): local z is then
// the way along it from its middle, and local x is measured square to it there. Past its ends the
// line runs on straight, as the core has it.

/** The curved middle line of a platform: its points, their distance from the middle, and the way it runs at each. */
export interface BoxAxis {
  x: number[];
  z: number[];
  s: number[];
  yaw: number[];
  /** Per edge (its place across): where along the middle line each metre of its doors lies. */
  tables: Map<number, { from: number; lz: Float64Array }>;
}

/** What the frame needs of a platform box. */
export interface BoxFrame {
  cx: number;
  cz: number;
  yaw: number;
  axis?: BoxAxis | null;
}

const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** The middle line from its points x, z ... (null where it is straight: two points, or none off the line by 5 mm). */
export function boxAxis(pts: ArrayLike<number>): BoxAxis | null {
  const x: number[] = [], z: number[] = [];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    if (x.length && Math.hypot(pts[i] - x[x.length - 1], pts[i + 1] - z[z.length - 1]) < 0.01) continue;
    x.push(pts[i]);
    z.push(pts[i + 1]);
  }
  const n = x.length;
  if (n < 3) return null;
  const ex = x[n - 1] - x[0], ez = z[n - 1] - z[0], el = Math.hypot(ex, ez) || 1;
  if (x.every((_, i) => Math.abs((x[i] - x[0]) * ez - (z[i] - z[0]) * ex) / el < 0.005)) return null;
  const s = [0], seg: number[] = [];
  for (let i = 1; i < n; i++) {
    s.push(s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]));
    seg.push(Math.atan2(x[i] - x[i - 1], z[i] - z[i - 1]));
  }
  const half = s[n - 1] / 2;
  // (at a point between two pieces the way is the mean of theirs, and turns evenly between points)
  const yaw = x.map((_, i) => (i === 0 ? seg[0] : i === n - 1 ? seg[n - 2] : seg[i - 1] + turn(seg[i - 1], seg[i]) / 2));
  return { x, z, s: s.map((v) => v - half), yaw, tables: new Map() };
}

/** The middle line at local z: x, z and the way it runs there. */
function lineAt(a: BoxAxis, lz: number): [number, number, number] {
  const n = a.s.length;
  if (lz <= a.s[0] || lz >= a.s[n - 1]) {
    const k = lz <= a.s[0] ? 0 : n - 1, d = lz - a.s[k];
    return [a.x[k] + Math.sin(a.yaw[k]) * d, a.z[k] + Math.cos(a.yaw[k]) * d, a.yaw[k]];
  }
  let i = 1;
  while (a.s[i] < lz) i++;
  const t = (lz - a.s[i - 1]) / (a.s[i] - a.s[i - 1]);
  return [a.x[i - 1] + (a.x[i] - a.x[i - 1]) * t, a.z[i - 1] + (a.z[i] - a.z[i - 1]) * t, a.yaw[i - 1] + turn(a.yaw[i - 1], a.yaw[i]) * t];
}

/** The way the platform runs at local z (towards +z). */
export const boxYaw = (b: BoxFrame, lz: number) => (b.axis ? lineAt(b.axis, lz)[2] : b.yaw);

export function boxToWorld(b: BoxFrame, lx: number, lz: number): [number, number] {
  if (b.axis) {
    const [x, z, yaw] = lineAt(b.axis, lz);
    return [x + lx * Math.cos(yaw), z - lx * Math.sin(yaw)];
  }
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw);
  return [b.cx + lx * c + lz * n, b.cz - lx * n + lz * c];
}

export function boxToLocal(b: BoxFrame, x: number, z: number): [number, number] {
  const a = b.axis;
  if (!a) {
    const c = Math.cos(b.yaw), n = Math.sin(b.yaw), dx = x - b.cx, dz = z - b.cz;
    return [dx * c - dz * n, dx * n + dz * c];
  }
  // from the nearest place on the line, then square to the way it runs there
  let lz = 0, bd = Infinity;
  const m = a.s.length;
  for (let i = 1; i < m; i++) {
    const l = a.s[i] - a.s[i - 1], ux = (a.x[i] - a.x[i - 1]) / l, uz = (a.z[i] - a.z[i - 1]) / l;
    let t = (x - a.x[i - 1]) * ux + (z - a.z[i - 1]) * uz;
    t = Math.max(i === 1 ? -Infinity : 0, Math.min(i === m - 1 ? Infinity : l, t));
    const d = Math.hypot(a.x[i - 1] + ux * t - x, a.z[i - 1] + uz * t - z);
    if (d < bd) (bd = d), (lz = a.s[i - 1] + t);
  }
  for (let k = 0; ; k++) {
    const [ax, az, yaw] = lineAt(a, lz), n = Math.sin(yaw), c = Math.cos(yaw);
    const along = (x - ax) * n + (z - az) * c;
    if (k === 4 || Math.abs(along) < 1e-3) return [(x - ax) * c - (z - az) * n, lz];
    lz += along;
  }
}

/** Per metre along the doors' line `ex` off the middle line, counted from the middle of what lies between the platform's ends, the local z it lies at. */
function table(b: BoxDoors, ex: number) {
  const a = b.axis!;
  let t = a.tables.get(ex);
  if (t) return t;
  // the line's length up to each quarter metre of the middle line
  const D = 0.25, n = Math.ceil(b.hz / D), at: number[] = [], len: number[] = [0];
  let p: [number, number] | null = null;
  for (let k = -n; k <= n; k++) {
    const lz = (k / n) * b.hz, q = boxToWorld(b, ex, lz);
    if (p) len.push(len[len.length - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    at.push(lz);
    p = q;
  }
  const L = len[len.length - 1], m = Math.floor(L / 2), lz = new Float64Array(2 * m + 1);
  for (let s = -m, k = 1; s <= m; s++) {
    while (k < len.length - 1 && len[k] < s + L / 2) k++;
    lz[s + m] = at[k - 1] + ((at[k] - at[k - 1]) * (s + L / 2 - len[k - 1])) / (len[k] - len[k - 1]);
  }
  t = { from: -m, lz };
  a.tables.set(ex, t);
  return t;
}

/** What the doors' line needs of a box: its half length and how far its doors stand off the axis. */
export interface BoxDoors extends BoxFrame {
  hz: number;
}

/**
 * The local z that lies `s` m along the doors `ex` off the middle line. A train's cars and doors
 * are spaced along the platform's edge (on a curve the outer edge is longer than the middle line
 * and the inner one shorter), counted from the edge's middle; on a straight platform s is local z.
 */
export function doorLz(b: BoxDoors, ex: number, s: number): number {
  if (!b.axis) return s;
  const t = table(b, ex), n = t.lz.length, f = s - t.from;
  if (f <= 0) return t.lz[0] + f;
  if (f >= n - 1) return t.lz[n - 1] + f - (n - 1);
  const i = Math.floor(f);
  return t.lz[i] + (t.lz[i + 1] - t.lz[i]) * (f - i);
}

/** The other way round: how far along those doors local z lies. */
export function doorS(b: BoxDoors, ex: number, lz: number): number {
  if (!b.axis) return lz;
  const t = table(b, ex), n = t.lz.length;
  if (lz <= t.lz[0]) return t.from + lz - t.lz[0];
  if (lz >= t.lz[n - 1]) return t.from + n - 1 + lz - t.lz[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (t.lz[m] <= lz) lo = m;
    else hi = m;
  }
  return t.from + lo + (lz - t.lz[lo]) / (t.lz[hi] - t.lz[lo]);
}

/** Screen-door modules (5 m, a door in the middle of each) of a platform from a plan, the same on both its edges, and where a train of `ncar` cars has its middle so that its doors meet them. */
export function planModules(hz: number, ncar: number) {
  const n = Math.floor((2 * hz) / 5 + 0.02);
  return { n, stop: -n * 2.5 + Math.floor((n - 4 * ncar) / 2) * 5 + ncar * 10 };
}

/** Half the way between a car's bogies. */
export const BOGIE = 6.8;

/**
 * Something straight standing along track or edge `lx` of a platform, its middle at `s` along the
 * doors `ex`, held at `half` either side of it (a car by its bogies): its middle and heading (+z).
 */
export function chordAt(b: BoxDoors, lx: number, ex: number, s: number, half = BOGIE): [number, number, number] {
  if (!b.axis) return [...boxToWorld(b, lx, s), b.yaw];
  const p = boxToWorld(b, lx, doorLz(b, ex, s - half)), q = boxToWorld(b, lx, doorLz(b, ex, s + half));
  return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[0] - p[0], q[1] - p[1])];
}
