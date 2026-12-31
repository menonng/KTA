// What the island's buildings share: a frame to set them out in, curtain walls between any four
// points (sloping, flared, faceted), fluted glass, the rooms behind a lobby's front.
import { Face, rgb, shade, type Kit, type Look, type Mat, type Pane, type RGB, type V2, type V3 } from '../../kit';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const DARK = rgb(44, 46, 50), BLACK = rgb(26, 27, 29), PALE = rgb(204, 205, 202), STEEL = rgb(150, 154, 156);

/** A building's own axes: u from a towards b, v to the right of it (out of the wall a-b). */
export class Plan {
  readonly t: V2;
  constructor(
    readonly k: Kit,
    readonly a: V2,
    b: V2,
  ) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  }
  xz(u: number, v: number): V2 {
    return [this.a[0] + this.t[0] * u - this.t[1] * v, this.a[1] + this.t[1] * u + this.t[0] * v];
  }
  p(u: number, y: number, v: number): V3 {
    const q = this.xz(u, v);
    return [q[0], y, q[1]];
  }
  rect(u0: number, u1: number, v0: number, v1: number): V2[] {
    return [this.xz(u0, v0), this.xz(u1, v0), this.xz(u1, v1), this.xz(u0, v1)];
  }
  face(u0: number, v0: number, u1: number, v1: number) {
    return new Face(this.k, this.xz(u0, v0), this.xz(u1, v1));
  }
  /** The turn `Kit.box` wants for its first half size to lie along u. */
  get yaw() {
    return Math.atan2(-this.t[1], this.t[0]);
  }
}

/** Glass in panes between four points (foot left, foot right, head right, head left, seen from outside). */
export function skin(k: Kit, a: V3, b: V3, c: V3, d: V3, nu: number, nv: number, p: Omit<Pane, 'nu' | 'nv'>, w = 1.5, h = 2) {
  const s = p.dark === false ? 1 : -1, lw = p.line ?? 0.04, o = Math.floor(Math.abs(a[0] * 7.3 + a[2] * 3.1)) % 997, v = Math.round(a[1] / h);
  k.quad('glass', a, b, c, d, { col: p.col, aux: [(s * lw) / w, lw / h, p.use ?? 0] }, [[o, v], [o + nu, v], [o + nu, v + nv], [o, v + nv]]);
}

/** A row of glass flutes, each hollow by `deep`, before a wall: pale by day, lit from behind after dark. */
export function flutes(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, w: number, deep: number, col: RGB, night: number, seg = 3) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), W = (u1 - u0) / n;
  f.rect('metal', u0, u1, y0, y1, d - deep - 0.03, L(rgb(96, 104, 104)));
  // (the glass thins to nothing at the joints: a dark line down each)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < seg; j++) {
      const A = j / seg, B = (j + 1) / seg, e = (x: number) => d - deep * Math.sin(Math.PI * x), m = (A + B) / 2;
      const c = shade(col, 0.68 + 0.36 * m);
      f.k.quad('face', f.at(u0 + (i + A * 0.95 + 0.025) * W, y0, e(A)), f.at(u0 + (i + B * 0.95 + 0.025) * W, y0, e(B)), f.at(u0 + (i + B * 0.95 + 0.025) * W, y1, e(B)), f.at(u0 + (i + A * 0.95 + 0.025) * W, y1, e(A)), { col: c, aux: [0, night * (0.8 + 0.4 * Math.abs(m - 0.5)), 0] });
    }
}

/** A glass front on a lobby that is really there: floor, back wall, lamps, a desk, columns. */
export function lobby(f: Face, u0: number, u1: number, y0: number, y1: number, o: { deep?: number; wall?: RGB; floor?: RGB; pane?: number; d?: number; col?: RGB; doors?: number[]; bars?: number[]; dark?: number; open?: boolean } = {}) {
  const k = f.k, deep = o.deep ?? 8, d = o.d ?? 0, wall = o.wall ?? rgb(176, 166, 150), floor = o.floor ?? rgb(150, 146, 138), col = o.col ?? STEEL;
  const P = (u: number, y: number, e: number) => f.at(u, y, d - e), inn = (c: RGB, glow: number, at: number, lit = 1): Look => ({ col: c, aux: [glow, at, lit] });
  k.quad('inn', P(u0, y0 + 0.02, 0.05), P(u1, y0 + 0.02, 0.05), P(u1, y0 + 0.02, deep), P(u0, y0 + 0.02, deep), inn(floor, 0, 2));
  k.quad('inn', P(u0, y1, deep), P(u1, y1, deep), P(u1, y1, 0.05), P(u0, y1, 0.05), inn(rgb(206, 200, 188), 0.15, 3));
  // (open: goes on round the corners, only the core stands in it)
  const b0 = o.open ? u0 + deep : u0, b1 = o.open ? u1 - deep : u1;
  k.quad('inn', P(b0, y0, deep), P(b1, y0, deep), P(b1, y1, deep), P(b0, y1, deep), inn(wall, 0.12, 5));
  if (!o.open) k.quad('inn', P(u0, y0, 0.05), P(u0, y0, deep), P(u0, y1, deep), P(u0, y1, 0.05), inn(shade(wall, 0.85), 0.05, 3));
  if (!o.open) k.quad('inn', P(u1, y0, deep), P(u1, y0, 0.05), P(u1, y1, 0.05), P(u1, y1, deep), inn(shade(wall, 0.85), 0.05, 3));
  k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / 3));
    for (let i = 0; i < n; i++) for (const e of [1.6, 4.2, 6.6]) if (e < deep) {
      const u = u0 + ((i + 0.5) * (u1 - u0)) / n;
      k.quad('inn', P(u - 0.5, y1 - 0.03, e + 0.12), P(u + 0.5, y1 - 0.03, e + 0.12), P(u + 0.5, y1 - 0.03, e - 0.12), P(u - 0.5, y1 - 0.03, e - 0.12), inn(rgb(255, 240, 214), 1.6, 1));
    }
    if (u1 - u0 > 7) {
      const m = (u0 + u1) / 2, q = (w: number, y: number, h: number, e0: number, e1: number, c: RGB) => f.box('inn', m - w, m + w, y, y + h, d - e1, d - e0, inn(c, 0.02, (e0 + e1) / 2));
      q(2.2, y0, 1.05, deep - 2.6, deep - 1.9, shade(wall, 0.6));
      q(2.3, y0 + 1.05, 0.06, deep - 2.7, deep - 1.8, rgb(66, 58, 50));
      q(1.9, y0 + 2.0, 0.9, deep - 0.2, deep - 0.05, rgb(92, 78, 62));
    }
  });
  f.pane(u0, u1, y0, y1, d, 0.1, 1.2);
  const c = L(col), np = Math.max(1, Math.round((u1 - u0) / (o.pane ?? 1.8)));
  k.detail(() => {
    for (let i = 0; i <= np; i++) f.box('metal', u0 + ((u1 - u0) * i) / np - 0.03, u0 + ((u1 - u0) * i) / np + 0.03, y0, y1, d - 0.08, d + 0.05, c);
    for (const y of [y0 + 0.05, Math.min(y0 + 2.6, y1 - 0.4), ...(o.bars ?? []), y1 - 0.05]) f.box('metal', u0, u1, y - 0.04, y + 0.04, d - 0.06, d + 0.04, c);
    for (const u of o.doors ?? [(u0 + u1) / 2]) door(f, u, y0, d + 0.06);
  });
}

/** Two glass leaves with long handles in a metal frame. */
export function door(f: Face, u: number, y: number, d: number, w = 1.9, h = 2.4) {
  const c = L(rgb(112, 114, 116));
  for (const x of [-w / 2, 0, w / 2]) f.box('metal', u + x - 0.045, u + x + 0.045, y, y + h, d - 0.05, d + 0.04, c);
  for (const q of [0.06, h]) f.box('metal', u - w / 2, u + w / 2, y + q - 0.06, y + q + 0.05, d - 0.05, d + 0.04, c);
  for (const x of [-0.16, 0.16]) f.box('metal', u + x - 0.018, u + x + 0.018, y + 0.75, y + 1.7, d + 0.06, d + 0.1, L(rgb(196, 198, 200)));
}

/** A steel lattice mast in red and white. */
export function mast(k: Kit, x: number, z: number, y0: number, y1: number, r: number, bands = 7) {
  for (let i = 0; i < bands; i++) {
    const a = y0 + ((y1 - y0) * i) / bands, b = y0 + ((y1 - y0) * (i + 1)) / bands, q = r * (1 - (0.75 * i) / bands), c = L(i % 2 ? rgb(206, 204, 198) : rgb(176, 60, 44));
    k.box('metal', x, a, z, q, b - a, q, 0.4, c);
  }
}

/** Boxes, tanks and fans on a flat roof, kept inside u0..u1, v0..v1 of the plan. */
export function roofKit(p: Plan, u0: number, u1: number, v0: number, v1: number, y: number, seed: number, col: RGB = rgb(168, 170, 168)) {
  const k = p.k, W = u1 - u0, D = v1 - v0, h = (n: number) => { const s = Math.sin(seed * 12.9 + n * 78.2) * 43758.5; return s - Math.floor(s); };
  const b = (u: number, v: number, w: number, d: number, t: number, c: RGB, m: Mat = 'metal', e = 0) => { const q = p.xz(u, v); k.box(m, q[0], y + e, q[1], w / 2, t, d / 2, p.yaw, L(c, 1.2, 0)); };
  b(u0 + W * 0.3, v0 + D * 0.5, W * 0.34, D * 0.4, 3.6, col, 'conc');
  k.detail(() => {
    for (let i = 0; i < 4; i++) {
      const u = u0 + W * (0.58 + 0.1 * i), v = v0 + D * (0.36 + 0.1 * h(i));
      b(u, v, W * 0.075, D * 0.24, 1.6 + 0.5 * h(i + 9), rgb(188, 190, 188), 'metal', 0.3);
      const q = p.xz(u, v);
      k.tube('metal', q[0], q[1], Math.min(W, D) * 0.03, y + 2, y + 2.6, L(DARK), 10);
    }
    b(u0 + W * 0.7, v0 + D * 0.74, W * 0.24, 0.5, 0.45, rgb(182, 184, 184));
    b(u0 + W * 0.28, v0 + D * 0.5, W * 0.1, D * 0.18, 1.8, rgb(196, 196, 190), 'metal', 3.6);
  });
}

/** A flat convex polygon anywhere in space, facing n. */
export function cap3(k: Kit, m: Mat, pts: V3[], n: V3, l: Look) {
  for (let i = 1; i + 1 < pts.length; i++) {
    const a = pts[0], b = pts[i], c = pts[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const s = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    if (s > 0) k.tri(m, a, b, c, l);
    else k.tri(m, a, c, b, l);
  }
}
