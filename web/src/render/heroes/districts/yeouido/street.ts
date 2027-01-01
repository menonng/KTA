// What stands at the foot of the island's towers: tall halls one looks into (desk, gates, lifts, people), doors that turn,
// canopies, beds of pines and clipped shrubs in stone kerbs, benches, lamps; and the ribs that stand out of a curtain wall.
import { disc, guest, I } from '../../indoors';
import { Face, inset, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { BLACK, DARK, door, L, STEEL } from './parts';

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];

/** A rib on a wall that faces n, from a to b: w wide, standing `out` of it (front and both flanks). */
export function rib(k: Kit, a: V3, b: V3, n: V3, w: number, out: number, l: Look, m: Mat = 'metal', from = 0) {
  const s = unit(cross(unit(sub(b, a)), n)), P = (p: V3, i: number, o: number): V3 => [p[0] + s[0] * i * w * 0.5 + n[0] * o, p[1] + s[1] * i * w * 0.5 + n[1] * o, p[2] + s[2] * i * w * 0.5 + n[2] * o];
  const Q = (p: V3, q: V3, r: V3, t: V3, f: V3) => (dot(cross(sub(q, p), sub(r, p)), f) > 0 ? k.quad(m, p, q, r, t, l) : k.quad(m, t, r, q, p, l));
  Q(P(a, -1, out), P(a, 1, out), P(b, 1, out), P(b, -1, out), n);
  for (const i of [-1, 1]) Q(P(a, i, from), P(a, i, out), P(b, i, out), P(b, i, from), [s[0] * i, s[1] * i, s[2] * i]);
}
/** The bars of a curtain wall between four points (foot left, foot right, head right, head left). */
export function ribs(k: Kit, a: V3, b: V3, c: V3, d: V3, nu: number, nv: number, o: { up?: [number, number]; along?: [number, number]; l?: Look; la?: Look; every?: number; rows?: number }) {
  const n = unit(cross(sub(b, a), sub(d, a))), l = o.l ?? L(STEEL);
  if (o.up) for (let i = 0; i <= nu; i += o.every ?? 1) rib(k, mix(a, b, i / nu), mix(d, c, i / nu), n, o.up[0], o.up[1], l);
  if (o.along) for (let j = 0; j <= nv; j += o.rows ?? 1) rib(k, mix(a, d, j / nv), mix(b, c, j / nv), n, o.along[0], o.along[1], o.la ?? l);
}
/** The same over a flat facet of any outline: upright every w (from `base` of `net`), level every h over y0. */
export function facetRibs(k: Kit, f: { pts: V3[]; n: V3 }, w: number, h: number, y0: number, o: { up?: [number, number]; along?: [number, number]; l?: Look; la?: Look; rows?: number; every?: number }) {
  const t = unit([f.n[2], 0, -f.n[0]]), base = Math.min(...f.pts.map((q) => dot(q, t))), end = Math.max(...f.pts.map((q) => dot(q, t))), l = o.l ?? L(STEEL);
  const cut = (g: (p: V3) => number): [V3, V3] | null => {
    const x: V3[] = [];
    f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length], a = g(p), b = g(q); if (a * b < 0) x.push(mix(p, q, a / (a - b))); else if (a === 0) x.push(p); });
    if (x.length < 2) return null;
    let m: [V3, V3] = [x[0], x[1]], best = 0;
    for (const p of x) for (const q of x) { const e = Math.hypot(...sub(p, q)); if (e > best) (best = e), (m = [p, q]); }
    return best > 0.3 ? m : null;
  };
  if (o.up) for (let u = base + 0.02, i = 0; u < end; u += w, i++) { const s = i % (o.every ?? 1) ? null : cut((p) => dot(p, t) - u); if (s) rib(k, ...s, f.n, o.up[0], o.up[1], l); }
  const ys = f.pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  if (o.along) for (let j = Math.ceil((lo - y0) / h); y0 + j * h < hi; j += o.rows ?? 1) { const s = cut((p) => p[1] - (y0 + j * h + 1e-4)); if (s) rib(k, ...s, f.n, o.along[0], o.along[1], o.la ?? l); }
}

export interface Hall {
  /** Glass this far out of the face, room this deep. */
  d?: number;
  deep?: number;
  floor?: RGB;
  wall?: RGB;
  ceil?: RGB;
  /** Lines of light across the ceiling: in zigzag, straight, or round lamps. */
  lights?: 'zigzag' | 'lines' | 'discs';
  col?: RGB;
  pane?: number;
  bars?: number[];
  doors?: number[];
  turn?: number[];
  /** Ends without a wall (the next face's hall goes on there). */
  open?: [boolean, boolean];
  seed?: number;
  people?: number;
  desk?: number;
  gates?: number;
  lifts?: number;
  seats?: number[];
  /** The picture of a screen on the back wall (signs page), at u. */
  screen?: [string, number];
  mirror?: number;
  piers?: number;
}
const COAT: RGB[] = [rgb(38, 42, 52), rgb(70, 72, 80), rgb(120, 110, 98), rgb(196, 192, 184), rgb(52, 60, 84), rgb(92, 66, 58)], HAIR: RGB[] = [rgb(24, 21, 20), rgb(40, 32, 28)];

/** The entrance hall of an office tower behind its glass front: stone floor and walls with light between the slabs. */
export function hall(f: Face, u0: number, u1: number, y0: number, y1: number, o: Hall = {}) {
  const k = f.k, d = o.d ?? 0, deep = o.deep ?? 9, W = u1 - u0, H = y1 - y0, R = rng((o.seed ?? 1) * 97 + Math.floor(W * 10)), floor = o.floor ?? rgb(196, 190, 180), wall = o.wall ?? rgb(182, 176, 166), ceil = o.ceil ?? rgb(150, 112, 74), open = o.open ?? [false, false];
  const P = (u: number, y: number, e: number) => f.at(u, y, d - 0.06 - e), box = (a: number, b: number, h0: number, h1: number, e0: number, e1: number, c: RGB, g = 0) => f.box('inn', a, b, y0 + h0, y0 + h1, d - 0.06 - e1, d - 0.06 - e0, I(c, (e0 + e1) / 2, g));
  const T = (b: number, ...p: V2[]) => p.map(([x, y]) => [x + b, y]) as [V2, V2, V2, V2], cuts = [0, 1.2, 3, 5.6, deep].filter((v, i, a) => v < deep || i === a.length - 1);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2;
    k.quad('inn', P(u0, y0, a), P(u1, y0, a), P(u1, y0, b), P(u0, y0, b), I(floor, m), T(1000, [u0, a], [u1, a], [u1, b], [u0, b]));
    k.quad('inn', P(u0, y1, b), P(u1, y1, b), P(u1, y1, a), P(u0, y1, a), I(ceil, m + 1), T(3000, [u0, b], [u1, b], [u1, a], [u0, a]));
    [u0, u1].forEach((u, s) => { if (!open[s]) k.quad('inn', P(u, y0, a), P(u, y0, b), P(u, y1, b), P(u, y1, a), I(shade(wall, 0.9), m, 0, -1), T(2000, [a, 0], [b, 0], [b, H], [a, H])); });
  }
  // (the back wall stops where the halls of the next faces cross it)
  const b0 = open[0] ? u0 + deep : u0, b1 = open[1] ? u1 - deep : u1, B = b1 - b0;
  if (B > 0.5) k.quad('inn', P(b0, y0, deep), P(b1, y0, deep), P(b1, y1, deep), P(b0, y1, deep), I(shade(wall, 0.7), deep, 0, -1), T(2000, [b0, 0], [b1, 0], [b1, H], [b0, H]));
  const who = (u: number, e: number, sits: boolean, yaw: number, seat = 0.44) => { const p = P(u, y0 + (sits ? seat : 0.01), e); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + yaw, sits, COAT[Math.floor(R() * COAT.length)], HAIR[R() < 0.7 ? 0 : 1], e); };
  const lamp = rgb(255, 242, 220), desk = o.desk ?? (B > 9 ? (b0 + b1) / 2 : NaN), nl = o.lifts ?? (B > 14 ? 3 : 0), lift0 = nl ? (desk - b0 > b1 - desk ? b0 + 1.2 : b1 - 1.2 - nl * 2.3) : 0;
  k.detail(() => {
    // slabs of stone on the back wall, light in the joints every few of them, a lit cove along its head
    const n = Math.max(1, Math.round(B / 2.9)), rows = Math.max(2, Math.round(H / 1.5));
    if (B > 2) for (let i = 0; i < n; i++) {
      const a = b0 + (i * B) / n, b = b0 + ((i + 1) * B) / n, isLift = nl && a + 0.1 < lift0 + nl * 2.3 && b - 0.1 > lift0;
      for (let j = 0; j < rows; j++) { const q = (j * (H - 0.35)) / rows; if (isLift && q < 2.6) continue; box(a + 0.02, b - (i % 3 === 2 ? 0.14 : 0.02), q + 0.01, q + (H - 0.35) / rows - 0.01, deep - 0.14, deep - 0.04, shade(wall, 0.93 + 0.12 * R())); }
      if (i % 3 === 2 && i < n - 1) box(b - 0.12, b, 0, H - 0.35, deep - 0.05, deep - 0.02, lamp, 2.2);
    }
    if (B > 2) box(b0, b1, H - 0.28, H - 0.12, deep - 0.06, deep - 0.03, lamp, 2.4);
    // lamps
    const line = (a: V3, b: V3, w: number) => k.bar('inn', a, b, w, 0.05, I(lamp, 9, 3.2));
    if ((o.lights ?? 'zigzag') === 'zigzag') { const m = Math.max(1, Math.round(W / 7)); for (let i = 0; i < m; i++) { const a = u0 + (i * W) / m + 0.3, b = u0 + ((i + 1) * W) / m - 0.3; line(P(a, y1 - 0.03, i % 2 ? deep - 0.8 : 0.8), P(b, y1 - 0.03, i % 2 ? 0.8 : deep - 0.8), 0.14); if (i % 2) line(P(a, y1 - 0.03, 1), P(b, y1 - 0.03, deep * 0.6), 0.1); } }
    else if (o.lights === 'lines') for (let e = 1.3; e < deep - 0.5; e += 2.1) line(P(u0 + 0.5, y1 - 0.03, e), P(u1 - 0.5, y1 - 0.03, e), 0.12);
    else for (let u = u0 + 1.6; u < u1 - 1; u += 2.9) for (let e = 1.6; e < deep - 0.8; e += 2.8) disc(k, P(u, y1 - 0.03, e), 0.5, I(lamp, 9, 1.8), 14);
    for (let u = u0 + 0.9; u < u1 - 0.4; u += 1.8) for (let e = 1.1; e < deep - 0.6; e += 2.2) disc(k, P(u, y1 - 0.025, e), 0.06, I(lamp, 9, 4), 5);
    // lifts: steel leaves in dark frames, the number over them
    for (let i = 0; i < nl; i++) {
      const a = lift0 + i * 2.3 + 0.35, b = a + 1.6;
      box(a - 0.14, b + 0.14, 0, 2.52, deep - 0.16, deep - 0.06, rgb(58, 54, 50)), box(a, (a + b) / 2 - 0.01, 0, 2.3, deep - 0.18, deep - 0.15, rgb(168, 168, 166), 0.04), box((a + b) / 2 + 0.01, b, 0, 2.3, deep - 0.18, deep - 0.15, rgb(160, 160, 158), 0.04);
      box((a + b) / 2 - 0.22, (a + b) / 2 + 0.22, 2.36, 2.47, deep - 0.19, deep - 0.16, rgb(224, 148, 80), 1.6);
    }
    // the desk: a block of dark stone with a pale top, two behind it, what is on it
    if (desk === desk) {
      const w = Math.min(2.6, B * 0.2), e = deep - 2.6;
      box(desk - w, desk + w, 0, 1.06, e, e + 0.7, rgb(66, 62, 58)), box(desk - w - 0.06, desk + w + 0.06, 1.06, 1.12, e - 0.08, e + 0.76, rgb(214, 208, 198)), box(desk - w, desk + w, 0.06, 0.1, e - 0.03, e, lamp, 2);
      for (const q of [-0.5, 0.45]) box(desk + w * q - 0.26, desk + w * q + 0.26, 1.16, 1.48, e + 0.42, e + 0.45, rgb(26, 28, 32)), who(desk + w * q, e + 1.15, true, 0, 0.5);
      box(desk + w * 0.84 - 0.09, desk + w * 0.84 + 0.09, 1.12, 1.38, e + 0.1, e + 0.28, rgb(120, 126, 122)); for (let i = 0; i < 7; i++) { const a = i * 2.4, c = P(desk + w * 0.84 + Math.cos(a) * 0.12, y0 + 1.5 + 0.06 * (i % 3), e + 0.19 + Math.sin(a) * 0.12); k.bar('inn', c, [c[0], c[1] + 0.13, c[2]], 0.12, 0.12, I(i % 3 ? rgb(70, 96, 60) : rgb(222, 214, 206), e)); }
      who(desk - 0.6, e - 0.7, false, 3.1);
    }
    // gates of glass and steel before the lifts
    const ng = o.gates ?? (nl ? 5 : 0);
    for (let i = 0; i <= ng && ng; i++) {
      const u = lift0 + (nl * 2.3) / 2 + (i - ng / 2) * 0.86, e = deep - 4.3;
      box(u - 0.09, u + 0.09, 0, 0.98, e, e + 1.5, rgb(150, 152, 152)), box(u - 0.1, u + 0.1, 0.98, 1.02, e - 0.02, e + 1.52, rgb(40, 42, 46)), box(u - 0.05, u + 0.05, 1.02, 1.03, e + 0.08, e + 0.24, i % 3 ? rgb(90, 190, 130) : rgb(210, 90, 70), 1.5);
      if (i < ng) for (const s of [0.12, 0.47]) box(u + s, u + s + 0.27, 0.25, 0.9, e + 0.74, e + 0.755, rgb(176, 200, 200), 0.1);
    }
    for (const s of o.seats ?? []) {
      // two low sofas and a table, somebody waiting
      for (const [e, q] of [[1.7, 1], [3.9, -1]] as const) { box(s - 0.95, s + 0.95, 0.1, 0.42, e - 0.36, e + 0.36, rgb(112, 104, 94)), box(s - 0.95, s + 0.95, 0.42, 0.78, e - 0.36 * q - 0.07, e - 0.36 * q + 0.07, rgb(112, 104, 94)); if (R() < 0.75) who(s + (R() - 0.5), e, true, q > 0 ? 3.14 : 0); }
      box(s - 0.5, s + 0.5, 0.3, 0.36, 2.5, 3.1, rgb(62, 50, 40)), box(s - 0.06, s + 0.06, 0, 0.3, 2.74, 2.86, rgb(40, 40, 42));
      box(s + 1.25, s + 1.65, 0, 0.5, 2.6, 3, rgb(90, 88, 84)), k.shrub(...P(s + 1.45, y0 + 0.45, 2.8), 0.5, Math.floor(s * 13) + 7);
    }
    if (o.screen) { const [id, u] = o.screen; box(u - 2.1, u + 2.1, 1.9, 4.35, deep - 0.24, deep - 0.14, rgb(20, 22, 26)), f.pic(id, u - 2, u + 2, y0 + 2, y0 + 4.25, d - 0.06 - deep + 0.25, 1.1, deep); }
    // (each about some errand, none of them in another)
    for (let i = 0, m = o.people ?? Math.min(7, Math.round(W / 6)); i < m; i++) { const u = u0 + ((i + 0.25 + 0.5 * R()) * W) / m, e = 1.3 + R() * (deep - 6.2 > 0 ? deep - 6.2 : 0.6); if ((o.seats ?? []).some((s) => Math.abs(s - u) < 2)) continue; who(u, e, false, R() * 6.28); }
  });
  f.pane(u0, u1, y0, y1, d, 0.1, o.mirror ?? 1.1);
  const c = L(o.col ?? DARK), np = Math.max(1, Math.round(W / (o.pane ?? 1.8))), at = [...(o.doors ?? []), ...(o.turn ?? [])];
  k.detail(() => {
    for (let i = 0; i <= np; i++) { const u = u0 + (W * i) / np, over = at.some((v) => Math.abs(v - u) < 1); f.box('metal', u - 0.03, u + 0.03, over ? y0 + 2.5 : y0, y1, d - 0.1, d + 0.07, c); }
    for (const y of [y0 + 0.06, y0 + 2.62, ...(o.bars ?? []), y1 - 0.05]) { if (y > y1) continue; if (y < y0 + 0.1) { let a = u0; for (const v of [...at].sort((p, q) => p - q)) f.box('metal', a, v - 1, y - 0.06, y + 0.06, d - 0.08, d + 0.06, c), (a = v + 1); f.box('metal', a, u1, y - 0.06, y + 0.06, d - 0.08, d + 0.06, c); } else f.box('metal', u0, u1, y - 0.04, y + 0.04, d - 0.08, d + 0.06, c); }
    for (const u of o.doors ?? []) door(f, u, y0, d + 0.06), f.box('stone', u - 1.05, u + 1.05, y0 - 0.05, y0 + 0.02, d - 0.1, d + 1.5, L(rgb(70, 70, 70))), f.box('metal', u + 1.1, u + 1.28, y0 + 1, y0 + 1.3, d + 0.02, d + 0.07, L(rgb(196, 198, 198)));
    for (const u of o.turn ?? []) turning(f, u, y0, d);
  });
  if (o.piers) for (let i = 1, n = Math.round(W / o.piers); i < n; i++) { const q = P(u0 + (i * W) / n, 0, 1.3); k.detail(() => k.tube('inn', q[0], q[2], 0.42, y0, y1, I(shade(wall, 1.05), 1.3), 16)); }
}

/** A door that turns: a drum 2.6 m across half in the glass, a band over it, three leaves. */
export function turning(f: Face, u: number, y: number, d: number, col: RGB = rgb(150, 138, 118)) {
  const k = f.k, c = f.xz(u, d), r = 1.3, h = 2.35, N = 20, at = (i: number, q = r): V2 => [c[0] + Math.cos((i / N) * 6.2832) * q, c[1] + Math.sin((i / N) * 6.2832) * q], m = L(col);
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1), g = new Face(k, b, a), mid = at(i + 0.5), side = Math.abs((mid[0] - c[0]) * f.t[0] + (mid[1] - c[1]) * f.t[1]) > r * 0.68;
    g.rect('metal', 0, g.len, y + h, y + h + 0.55, 0, m);
    if (side) g.pane(0, g.len, y, y + h, 0, 0.14, 1.2), g.rect('metal', 0, g.len, y, y + 0.12, 0.01, m);
  }
  const ring = Array.from({ length: N }, (_, i) => at(i));
  k.cap('metal', ring, y + h + 0.55, m), k.cap('inn', ring, y + h, I(rgb(232, 224, 208), 1, 0.9), true), k.cap('stone', ring, y + 0.025, L(rgb(64, 62, 60), 0.3, 0));
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const p = f.xz(u + s * r * 0.7, d + e * r * 0.72); k.box('metal', p[0], y, p[1], 0.05, h, 0.05, 0, m); }
  for (let i = 0; i < 3; i++) { const a = 0.5 + (i * 6.2832) / 3, e: V2 = [c[0] + Math.cos(a) * (r - 0.08), c[1] + Math.sin(a) * (r - 0.08)], g = new Face(k, c, e), b = new Face(k, e, c); g.pane(0, g.len, y + 0.05, y + h - 0.05, 0, 0.1, 1), b.pane(0, g.len, y + 0.05, y + h - 0.05, 0, 0.1, 1); for (const q of [0.03, g.len]) g.box('metal', q - 0.03, q + 0.03, y + 0.03, y + h, -0.03, 0.03, m, true); for (const q of [0.08, h - 0.06]) g.box('metal', 0, g.len, y + q - 0.05, y + q + 0.05, -0.02, 0.02, m, true); g.box('metal', 0.15, g.len - 0.1, y + 1, y + 1.05, 0.03, 0.07, L(rgb(196, 190, 178)), true); }
}

/** A canopy held by ties: a thin slab of metal and glass, lamps in its underside. */
export function canopy(f: Face, u0: number, u1: number, y: number, out: number, col: RGB, o: { t?: number; posts?: boolean; ties?: number; d?: number; glass?: boolean } = {}) {
  const k = f.k, t = o.t ?? 0.28, d = o.d ?? 0, c = L(col, 1.5, 0);
  f.box('metal', u0, u1, y, y + t, d, d + out, c);
  f.box('metal', u0 - 0.06, u1 + 0.06, y + t, y + t + 0.07, d, d + out + 0.06, L(shade(col, 0.7)));
  k.detail(() => {
    for (let u = u0 + 0.8; u < u1 - 0.4; u += 1.6) for (let e = 0.7; e < out - 0.3; e += 1.5) disc(k, f.at(u, y - 0.012, d + e), 0.09, I(rgb(255, 240, 214), 0.2, 3), 8);
    const n = o.ties ?? Math.max(2, Math.round((u1 - u0) / 4));
    for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n; if (!o.posts) k.bar('metal', f.at(u, y + t, d + out - 0.5), f.at(u, y + t + out * 0.62, d), 0.06, 0.06, L(STEEL)); f.box('metal', u - 0.05, u + 0.05, y + t, y + t + 0.16, d, d + out - 0.1, L(shade(col, 0.8))); }
    f.wash(u0 + 0.4, u1 - 0.4, y - 0.1, y - 2.6, d + 0.04, rgb(120, 104, 78));
  });
  if (o.posts) for (const u of [u0 + 0.5, u1 - 0.5]) { const p = f.xz(u, d + out - 0.4); k.tube('metal', p[0], p[1], 0.11, 0, y, L(shade(col, 1.05)), 12); }
}

/** A bed in a stone kerb: soil, clipped shrubs, pines of these heights. */
export function bed(k: Kit, pts: V2[], o: { h?: number; col?: RGB; pines?: number[]; seed: number; dense?: number; seat?: boolean }) {
  const h = o.h ?? 0.45, c = L(o.col ?? rgb(164, 160, 152), 1.2, 0), i = inset(pts, 0.28), R = rng(o.seed);
  k.ring('stone', pts, -0.4, h, c), k.cap('stone', pts, h, L(shade(o.col ?? rgb(164, 160, 152), 1.06), 1.2, 0), false, [i]), k.ring('stone', i.slice().reverse(), h - 0.12, h, c), k.cap('conc', i, h - 0.1, L(rgb(66, 62, 46)));
  const X = i.map((p) => p[0]), Z = i.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z);
  const inside = (x: number, z: number, r: number) => { let w = false; for (let a = 0, b = i.length - 1; a < i.length; b = a++) { if (i[a][1] > z !== i[b][1] > z && x < ((i[b][0] - i[a][0]) * (z - i[a][1])) / (i[b][1] - i[a][1]) + i[a][0]) w = !w; const dx = i[b][0] - i[a][0], dz = i[b][1] - i[a][1], t = Math.max(0, Math.min(1, ((x - i[a][0]) * dx + (z - i[a][1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - i[a][0] - dx * t, z - i[a][1] - dz * t) < r) return false; } return w; };
  const put: [number, number, number][] = [];
  for (const [n, t] of (o.pines ?? []).entries()) for (let q = 0; q < 60; q++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!inside(x, z, 0.5) || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < 2)) continue; k.pine(x, h - 0.15, z, t, o.seed + n * 7), put.push([x, z, 0.8]); break; }
  k.detail(() => {
    const m = Math.round((x1 - x0) * (z1 - z0) * (o.dense ?? 0.8));
    for (let q = 0; q < m; q++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), r = 0.38 + 0.32 * R(); if (!inside(x, z, r * 0.75) || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + r) * 0.72)) continue; k.shrub(x, h - 0.12, z, r, o.seed * 31 + q), put.push([x, z, r]); }
  });
}
/** A bench of dark stone, or of boards on steel. */
export function bench(k: Kit, a: V2, b: V2, o: { wood?: boolean; w?: number; h?: number; col?: RGB } = {}) {
  const h = o.h ?? 0.45, w = o.w ?? 0.5, m = (t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), c = m(0.5);
  if (!o.wood) return k.box('stone', c[0], 0, c[1], l / 2, h, w / 2, yaw, L(o.col ?? rgb(58, 58, 60), 1.5, 0));
  for (let i = 0; i < 4; i++) { const q = (i - 1.5) * (w / 4), n: V2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; k.box('metal', c[0] + n[0] * q, h - 0.05, c[1] + n[1] * q, l / 2, 0.05, w / 8 - 0.008, yaw, L(rgb(132, 96, 66)), true); }
  for (const t of [0.12, 0.88]) { const p = m(t); k.box('metal', p[0], 0, p[1], 0.04, h - 0.05, w / 2 - 0.04, yaw, L(DARK)); }
}
/** Posts across a way in, each with a band that catches light. */
export function bollards(k: Kit, a: V2, b: V2, n: number, r = 0.08, h = 0.85, lit = false) {
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.tube('metal', x, z, r, 0, h, L(lit ? rgb(70, 72, 74) : rgb(150, 152, 152)), 10); if (lit) k.tube('face', x, z, r * 1.02, h - 0.2, h - 0.08, { col: rgb(255, 232, 196), aux: [0.1, 1.6, 0] }, 10); else k.tube('metal', x, z, r * 1.03, h - 0.18, h - 0.1, L(rgb(196, 176, 110)), 10); }
}
/** A lamp post of the forecourt: a slender pole, its head level or round. */
export function post(k: Kit, x: number, z: number, h: number, yaw: number, o: { col?: RGB; twin?: boolean } = {}) {
  const c = L(o.col ?? rgb(96, 100, 102)), C = Math.cos(yaw), S = -Math.sin(yaw);
  k.tube('metal', x, z, 0.16, 0, 0.5, c, 10), k.tube('metal', x, z, 0.065, 0.5, h, c, 10);
  for (const s of o.twin ? [1, -1] : [1]) { const e: V3 = [x + C * 1.15 * s, h + 0.06, z + S * 1.15 * s]; k.bar('metal', [x, h - 0.1, z], e, 0.07, 0.07, c); k.box('metal', e[0], h, e[2], 0.36, 0.1, 0.13, yaw, c); k.box('lamp', e[0], h - 0.015, e[2], 0.3, 0.02, 0.1, yaw, L(rgb(255, 240, 214)), true); }
}
/** Paving: slabs of two shades in a grid of darker strips, laid 3 cm over the ground (u, v: metres on `a` towards `b` and to its right). */
export function paving(k: Kit, pts: V2[], col: RGB, slab: number, strip?: { lines: [V2, V2][]; col: RGB; w: number }) {
  k.cap('stone', pts, 0.03, L(col, slab, slab)), k.ring('stone', pts, -0.25, 0.03, L(shade(col, 0.8)));
  for (const [a, b] of strip?.lines ?? []) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V2 = [(-(b[1] - a[1]) / l) * strip!.w * 0.5, ((b[0] - a[0]) / l) * strip!.w * 0.5]; k.cap('stone', [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 0.036, L(strip!.col, 0.6, 0.6)); }
}
/** A camera under an edge, a dome or a stick. */
export const camera = (f: Face, u: number, y: number, d: number) => { f.box('metal', u - 0.03, u + 0.03, y, y + 0.16, d, d + 0.12, L(rgb(190, 192, 190))), f.box('metal', u - 0.05, u + 0.05, y - 0.1, y, d + 0.04, d + 0.34, L(rgb(202, 204, 202)), true), f.box('metal', u - 0.035, u + 0.035, y - 0.085, y - 0.02, d + 0.34, d + 0.35, L(BLACK)); };
/** Three flagpoles in a row on a stone step. */
export function poles(k: Kit, a: V2, b: V2, n: number, h = 11) {
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.tube('stone', x, z, 0.34, 0, 0.3, L(rgb(150, 148, 142)), 14), k.tube('metal', x, z, 0.06, 0.3, h, L(rgb(196, 198, 200)), 8), k.tube('metal', x, z, 0.11, h, h + 0.18, L(rgb(186, 166, 108)), 8); }
}
/** Racks for bicycles: bent tubes, two or three bicycles in them. */
export function racks(k: Kit, a: V2, b: V2, n: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m: V2 = [-t[1], t[0]], c = L(rgb(170, 173, 174));
  const P = (u: number, y: number, v: number): V3 => [a[0] + t[0] * u + m[0] * v, y, a[1] + t[1] * u + m[1] * v];
  for (let i = 0; i < n; i++) {
    const u = (i * l) / Math.max(1, n - 1);
    k.bar('metal', P(u, 0, -0.35), P(u, 0.75, -0.35), 0.05, 0.05, c), k.bar('metal', P(u, 0.75, -0.35), P(u, 0.75, 0.35), 0.05, 0.05, c), k.bar('metal', P(u, 0.75, 0.35), P(u, 0, 0.35), 0.05, 0.05, c);
    if (i % 2) continue;
    const q = u + 0.16, fr = L([rgb(60, 72, 84), rgb(132, 52, 46), rgb(196, 196, 190)][(i / 2) % 3]), ty = L(rgb(28, 28, 30));
    for (const v of [-0.52, 0.52]) { for (let j = 0; j < 14; j++) { const A = (j / 14) * 6.2832, B = ((j + 1) / 14) * 6.2832; k.bar('metal', P(q, 0.34 + Math.sin(A) * 0.32, v + Math.cos(A) * 0.32), P(q, 0.34 + Math.sin(B) * 0.32, v + Math.cos(B) * 0.32), 0.035, 0.035, ty); } for (let j = 0; j < 5; j++) { const A = (j / 5) * 3.14; k.bar('metal', P(q, 0.34 - Math.sin(A) * 0.3, v - Math.cos(A) * 0.3), P(q, 0.34 + Math.sin(A) * 0.3, v + Math.cos(A) * 0.3), 0.006, 0.006, c); } }
    for (const [A, B] of [[[0.34, -0.52], [0.34, -0.06]], [[0.34, -0.06], [0.84, -0.18]], [[0.34, -0.52], [0.72, -0.15]], [[0.34, -0.06], [0.76, 0.34]], [[0.72, -0.15], [0.78, 0.33]], [[0.34, 0.52], [0.96, 0.32]]]) k.bar('metal', P(q, A[0], A[1]), P(q, B[0], B[1]), 0.035, 0.035, fr);
    k.bar('metal', P(q - 0.26, 0.98, 0.3), P(q + 0.26, 0.98, 0.3), 0.03, 0.03, ty), k.bar('metal', P(q, 0.87, -0.3), P(q, 0.87, -0.07), 0.13, 0.05, ty);
  }
}
/** A crane for the window cleaners: a turret on rails, its jib out over the edge, the cradle on its ropes. */
export function crane(k: Kit, x: number, y: number, z: number, out: V2, reach: number, drop: number, col: RGB = rgb(196, 198, 194)) {
  const l = L(col), s: V2 = [-out[1], out[0]], P = (e: number, h: number, g = 0): V3 => [x + out[0] * e + s[0] * g, y + h, z + out[1] * e + s[1] * g], yaw = Math.atan2(-out[1], out[0]);
  k.box('metal', x, y, z, 1.5, 0.5, 1.2, yaw, L(DARK)), k.box('metal', x, y + 0.5, z, 1, 2.1, 0.9, yaw, l), k.tube('metal', x, z, 0.5, y + 2.6, y + 3.3, l, 12);
  k.bar('metal', P(-2.2, 3.5), P(reach, 4.6), 0.42, 0.5, l), k.bar('metal', P(reach, 4.6, -1.3), P(reach, 4.6, 1.3), 0.16, 0.2, l), k.box('metal', ...P(-2.1, 2.9), 0.6, 0.9, 0.7, yaw, L(rgb(150, 152, 150)));
  for (const g of [-1.2, 1.2]) k.bar('metal', P(reach, 4.5, g), P(reach, 4.5 - drop, g), 0.03, 0.03, L(DARK));
  k.box('metal', ...P(reach, 3.4 - drop), 0.38, 1.05, 1.6, yaw, L(shade(col, 0.9), 0.5, 0));
}
/** A wall of dark granite that slopes along its head, blades of steel over its high end, the building's name standing in a niche. */
export function wedge(k: Kit, a: V2, b: V2, id: 'yeouido_yfc1' | 'yeouido_yfc2' | 'yeouido_yfc3', h0 = 3.5, h1 = 1.7) {
  const T = 1.1, f0 = new Face(k, a, b), n = f0.n, off = (p: V2, d: number): V2 => [p[0] + n[0] * d, p[1] + n[1] * d], g = L(rgb(84, 82, 81), 0.9, 0.45, 2);
  const F = f0, B = new Face(k, off(b, -T), off(a, -T)), l = F.len, y = (u: number) => h0 + ((h1 - h0) * u) / l, n0 = l * 0.42, n1 = l - 0.35, y0 = 0.45, y1 = 1.28;
  // the front round the niche, the niche, the back, the ends, the sloping head
  F.plate('stone', [[0, 0], [l, 0], [l, y0], [0, y0]], -0.02, 0, g), F.plate('stone', [[0, y0], [n0, y0], [n0, y1], [0, y1]], -0.02, 0, g), F.plate('stone', [[n1, y0], [l, y0], [l, y1], [n1, y1]], -0.02, 0, g), F.plate('stone', [[0, y1], [l, y1], [l, h1], [0, h0]], -0.02, 0, g);
  F.rect('stone', n0, n1, y0, y1, -0.28, L(rgb(52, 52, 54), 0, 0)), k.quad('stone', F.at(n0, y0, 0), F.at(n1, y0, 0), F.at(n1, y0, -0.28), F.at(n0, y0, -0.28), L(rgb(112, 110, 108)));
  for (const [u, s] of [[n0, 1], [n1, -1]]) { const q: [V3, V3, V3, V3] = [F.at(u, y0, -0.28), F.at(u, y0, 0), F.at(u, y1, 0), F.at(u, y1, -0.28)]; if (s > 0) k.quad('stone', q[1], q[0], q[3], q[2], L(rgb(84, 82, 82))); else k.quad('stone', ...q, L(rgb(84, 82, 82))); }
  k.quad('stone', F.at(n0, y1, -0.28), F.at(n1, y1, -0.28), F.at(n1, y1, 0), F.at(n0, y1, 0), L(rgb(70, 68, 68)));
  B.plate('stone', [[0, 0], [l, 0], [l, h0], [0, h1]], -0.02, 0, g);
  k.quad('stone', B.at(l, 0, 0), F.at(0, 0, 0), F.at(0, h0, 0), B.at(l, h0, 0), g), k.quad('stone', F.at(l, 0, 0), B.at(0, 0, 0), B.at(0, h1, 0), F.at(l, h1, 0), g);
  k.quad('stone', F.at(0, h0, 0), F.at(l, h1, 0), B.at(0, h1, 0), B.at(l, h0, 0), L(rgb(112, 110, 108), 0.9, 0));
  F.letters(id, (n0 + n1) / 2, y0 + 0.14, 0.52, { col: rgb(206, 206, 202), d: -0.26, t: 0.16, night: 1.5, day: 0.15, side: rgb(150, 150, 148), fit: Math.min(n1 - n0 - 0.4, 2.6) });
  k.detail(() => { for (let i = 0; i < 9; i++) { const e = y(0) + 0.1 + i * 0.13, q = (l * 0.62 * (9 - i)) / 9 + 0.4; k.bar('metal', F.at(0.08, e, -T * 0.5), F.at(q, e, -T * 0.5), T - 0.14, 0.05, L(rgb(64, 66, 68))); } for (const u of [0.3, l * 0.3]) k.bar('metal', F.at(u, h0 - 0.6, -T * 0.5), F.at(u, h0 + 1.15 * (1 - u / l), -T * 0.5), 0.1, 0.1, L(DARK)); });
}
