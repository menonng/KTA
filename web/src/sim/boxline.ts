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
  /** Per track (its place across): where along the middle line each metre of the track lies. */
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

/** Per metre along the track `lx` off the middle line, from `from`, the local z it lies at. */
function table(a: BoxAxis, lx: number) {
  let t = a.tables.get(lx);
  if (t) return t;
  const half = Math.ceil(a.s[a.s.length - 1]) + 2, D = 0.25;
  const b: BoxFrame = { cx: 0, cz: 0, yaw: 0, axis: a };
  const way = (dir: number) => {
    const out = [0];
    let acc = 0, p = boxToWorld(b, lx, 0);
    for (let lz = D; out.length <= half; lz += D) {
      const q = boxToWorld(b, lx, dir * lz), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      while (acc + l >= out.length && out.length <= half) out.push(dir * (lz - D + (D * (out.length - acc)) / l));
      acc += l;
      p = q;
    }
    return out;
  };
  const back = way(-1), ahead = way(1);
  t = { from: -half, lz: Float64Array.from([...back.slice(1).reverse(), ...ahead]) };
  a.tables.set(lx, t);
  return t;
}

/** The local z that lies `s` m along the track `lx` off the middle line, counted from its middle (a train's cars and doors are spaced along its track, the outer one of a curve being longer). */
export function trackLz(b: BoxFrame, lx: number, s: number): number {
  if (!b.axis) return s;
  const t = table(b.axis, lx), n = t.lz.length, f = s - t.from;
  if (f <= 0) return t.lz[0] + f;
  if (f >= n - 1) return t.lz[n - 1] + f - (n - 1);
  const i = Math.floor(f);
  return t.lz[i] + (t.lz[i + 1] - t.lz[i]) * (f - i);
}

/** The other way round: how far along that track local z lies. */
export function trackS(b: BoxFrame, lx: number, lz: number): number {
  if (!b.axis) return lz;
  const t = table(b.axis, lx), n = t.lz.length;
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
