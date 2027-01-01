// What the buildings round the broadcasters' square share: curtain walls in storeys, louvred ends, lobbies behind glass,
// paving laid on the land, metasequoias, street lamps and the other things of the street.
import { guest, I, room } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { Face, inset, outward, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import { bollard, camera, door, notice } from '../itaewon/extras';
import { every } from '../seoulstn/parts';
import { card } from '../eunpyeong/parts';

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const DARK = rgb(44, 47, 52), STEEL = rgb(172, 177, 180), WHITE = rgb(190, 193, 193), FOOT = rgb(128, 127, 122), CONC = rgb(158, 156, 149);
export const face = (k: Kit, a: V2, b: V2) => new Face(k, a, b);

export interface Skin {
  /** Storey, and how much of it is the band before the floor. */
  fh: number;
  band: number;
  pane: number;
  col: RGB;
  bandCol?: RGB;
  line?: number;
  dark?: boolean;
  nv?: number;
  use?: number;
  /** Metal bands standing out this far instead of glass ones. */
  out?: number;
  /** How much one stretch of panes differs from the next. */
  mix?: number;
  /** Bars of their own up to this height (17 m). */
  bars?: number;
}
/** A glass colour drawn towards its own grey: the sky in it brings its blue along. */
export const calm = (c: RGB, t = 0.42): RGB => { const m = c[0] * 0.25 + c[1] * 0.6 + c[2] * 0.15; return [c[0] + (m - c[0]) * t, c[1] + (m - c[1]) * t, c[2] + (m - c[2]) * t]; };
/** A curtain wall in storeys: a band at each floor and the windows over it, each stretch of panes a shade of its own. */
export function skin(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, s: Skin, seed = 1) {
  const R = rng(seed * 97 + Math.round(Math.abs(f.a[0]))), n = Math.max(1, Math.round((y1 - y0) / s.fh)), fh = (y1 - y0) / n, w = u1 - u0, nu = Math.max(1, Math.round(w / s.pane)), runs = s.mix ? Math.max(1, Math.round(nu / 6)) : 1;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * fh, t = y + s.band;
    if (s.band > 0.02) {
      if (s.out !== undefined) s.out > 0.02 ? f.box('metal', u0, u1, y, t, d, d + s.out, L(s.bandCol ?? STEEL, 1.5, 0)) : f.rect('metal', u0, u1, y, t, d, L(s.bandCol ?? STEEL, 1.5, 0));
      else f.glass(u0, u1, y, t, d, { nu, nv: 1, col: calm(s.bandCol ?? shade(s.col, 0.8)), line: 0.03, use: -1, dark: s.dark });
    }
    for (let j = 0, a = 0; j < runs; j++) {
      const b = Math.round(((j + 1) * nu) / runs);
      const g = { nu: b - a, nv: s.nv ?? 1, col: calm(s.mix ? shade(s.col, 1 - s.mix / 2 + s.mix * R()) : s.col), line: s.line ?? 0.035, use: s.use ?? 0, dark: s.dark };
      // (real bars only as far up as one sees them stand out)
      y < (s.bars ?? 17) ? f.glass(u0 + (w * a) / nu, u0 + (w * b) / nu, t, y + fh, d, g) : sheet(f, u0 + (w * a) / nu, u0 + (w * b) / nu, t, y + fh, d, g);
      a = b;
    }
  }
}
/** The ring's walls in one skin. */
export function skinRing(k: Kit, ring: V2[], y0: number, y1: number, s: Skin, seed = 1, skip: (f: Face, i: number) => boolean = () => false) {
  k.faces(ring).forEach((f, i) => f.len > 0.3 && !skip(f, i) && skin(f, 0, f.len, y0, y1, 0, s, seed + i));
}
/** Coped parapet, deck behind it, and machines on the deck. */
export function top(k: Kit, ring: V2[], y: number, seed: number, o: { drop?: number; col?: RGB; deck?: RGB; plant?: number; w?: number } = {}) {
  const c = L(o.col ?? rgb(150, 154, 156), 1.5, 0), drop = o.drop ?? 1.4, r = inset(outward(ring), 1), R = rng(seed * 7 + 1);
  k.roof('metal', ring, y, drop, o.w ?? 0.4, c, L(o.deck ?? rgb(112, 114, 110), 1.2, 1.2));
  const xs = r.map((p) => p[0]), zs = r.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), long = [...k.faces(ring)].sort((a, b) => b.len - a.len)[0], yaw = Math.atan2(-long.t[1], long.t[0]);
  const inside = (x: number, z: number, e: number) => [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]].every(([a, b]) => within(r, x + a, z + b));
  k.detail(() => {
    for (let i = 0, n = 0; i < 90 && n < (o.plant ?? 10); i++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), h = 1.2 + R() * 1.4;
      if (!inside(x, z, 3)) continue;
      n++;
      if (n % 3) k.box('metal', x, y - drop, z, 1.1 + R(), h, 0.8 + R() * 0.5, yaw, L(rgb(168, 171, 168), 0.16, 0)), k.tube('metal', x, z, 0.6, y - drop + h, y - drop + h + 0.25, L(DARK), 10);
      else k.tube('metal', x, z, 0.9, y - drop + 0.3, y - drop + 2.4, L(rgb(176, 180, 178), 0.8, 0), 12);
    }
  });
}
export const within = (r: V2[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
/** A street storey: real rooms behind clear glass between slim posts, a door now and then, its foot down into the land. */
export function shops(k: Kit, f: Face, u0: number, u1: number, y1: number, trades: Trade[], seed: number, o: { d?: number; post?: number; col?: RGB; door?: number; foot?: RGB; y0?: number; full?: number } = {}) {
  const d = o.d ?? 0, y0 = o.y0 ?? 0, w = u1 - u0, n = Math.max(1, Math.round(w / (o.post ?? 1.6))), c = L(o.col ?? DARK);
  f.rect('stone', u0, u1, y0 - 1.6, y0 + 0.12, d, L(o.foot ?? FOOT, 1.2, 0));
  // (each fourth one fitted out to the last cup; the others with a counter, a wall of shelves, lamps and now and then somebody)
  const m = Math.max(1, Math.round(w / 7)), every4 = o.full ?? 4, R = rng(seed * 19 + 2);
  for (let i = 0; i < m; i++) {
    const a = u0 + (w * i) / m + (i ? 0.06 : 0), b = u0 + (w * (i + 1)) / m - (i < m - 1 ? 0.06 : 0), t = trades[(seed + i) % trades.length];
    if (i % every4 === seed % every4 && b - a > 3.5) { fitOut(k, f, a, b, y0 + 0.12, y1, d - 0.05, [t], seed + i); continue; }
    const q = [[rgb(128, 108, 88), rgb(176, 160, 138)], [rgb(146, 142, 134), rgb(190, 186, 178)], [rgb(96, 88, 80), rgb(134, 92, 74)], [rgb(160, 156, 150), rgb(120, 134, 138)]][Math.floor(R() * 4)];
    room(k, f, a, b, y0 + 0.12, y1, d - 0.07, 6, { floor: q[0], wall: q[1], ceil: rgb(198, 196, 190), lamps: i % 2 ? 'lines' : 'grid' }), f.pane(a, b, y0 + 0.12, y1, d - 0.02, 0.1, 1.15);
    k.detail(() => {
      const c = (a + b) / 2, s = d - 0.07, box = (e0: number, e1: number, v0: number, v1: number, d0: number, d1: number, l: RGB, g = 0) => f.box('inn', e0, e1, y0 + v0, y0 + v1, s - d1, s - d0, I(l, d0, g));
      box(a + 0.5, b - 0.5, 0.12, 1.15, 4, 4.7, rgb(86, 66, 50)), box(a + 0.5, b - 0.5, 1.15, 1.2, 3.9, 4.75, rgb(186, 182, 172));
      for (let j = 0; j < 4; j++) box(a + 0.3, b - 0.3, 0.6 + j * 0.62, 0.66 + j * 0.62, 5.6, 5.95, rgb(150, 134, 112)), box(a + 0.5 + R(), b - 0.5 - R() * 2, 0.66 + j * 0.62, 0.9 + j * 0.62, 5.65, 5.9, rgb(90 + R() * 90, 80 + R() * 80, 70 + R() * 80));
      box(c - 1.1, c + 1.1, 2.6, 3.3, 5.9, 5.97, rgb(150, 170, 176), 0.8);
      for (const e of [-1.6, 1.6]) if (b - a > 5) box(c + e - 0.55, c + e + 0.55, 0.8, 0.86, 1.4, 2.5, rgb(140, 112, 84)), box(c + e - 0.06, c + e + 0.06, 0.12, 0.8, 1.9, 2, DARK), box(c + e - 1.1, c + e - 0.75, 0.12, 0.6, 1.7, 2.15, rgb(64, 68, 74)), box(c + e + 0.75, c + e + 1.1, 0.12, 0.6, 1.7, 2.15, rgb(64, 68, 74));
      if (i % 2) { const p = f.xz(c + (R() - 0.5) * 3, s - 3); guest(k, p[0], y0 + 0.12, p[1], R() * 6.3, false, rgb(70 + R() * 80, 70 + R() * 70, 74 + R() * 70), rgb(28, 24, 22), 3); }
    });
  }
  k.detail(() => {
    for (let i = 0; i <= n; i++) f.box('metal', Math.max(u0, u0 + (w * i) / n - 0.04), Math.min(u1, u0 + (w * i) / n + 0.04), y0 + 0.1, y1, d - 0.05, d + 0.1, c);
    for (const y of [y0 + 0.14, Math.min(y0 + 2.7, y1 - 0.5), y1 - 0.05]) f.box('metal', u0, u1, y - 0.04, y + 0.04, d - 0.05, d + 0.08, c);
    for (let u = u0 + (o.door ?? 9) * 0.5; u < u1 - 1; u += o.door ?? 9) {
      const i = Math.floor(((u - u0) / w) * n), a = u0 + (w * i) / n, b = a + w / n;
      door(k, f, a + 0.06, b - 0.06, y0, Math.min(y0 + 2.6, y1 - 0.6), d + 0.06, { leaves: w / n > 1.4 ? 2 : 1, col: o.col ?? DARK, mat: true });
      notice(k, f, b + 0.35, y0 + 1.3, 0.24, 0.34, d + 0.03);
    }
  });
}
/** A tall lobby: a stone floor, a desk, people, lamps, behind glass from y0 to y1. */
export function lobby(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, seed: number, o: { deep?: number; wall?: RGB; people?: number; pane?: number; col?: RGB } = {}) {
  const R = rng(seed * 5 + 3), deep = o.deep ?? 8, w = u1 - u0, n = Math.max(1, Math.round(w / (o.pane ?? 2)));
  room(k, f, u0, u1, y0, y1, d, deep, { floor: rgb(146, 142, 134), wall: o.wall ?? rgb(184, 178, 166), ceil: rgb(206, 204, 198), lamps: 'lines' });
  f.pane(u0, u1, y0, y1, d + 0.03, 0.14, 1.2);
  k.detail(() => {
    const c = u0 + w * (0.3 + 0.4 * R());
    if (w > 8) f.box('inn', c - 2.2, c + 2.2, y0, y0 + 1.1, d - deep + 1.2, d - deep + 2, I(rgb(92, 76, 62), deep - 2)), f.box('inn', c - 2.6, c + 2.6, y0 + 1.9, y0 + 3.1, d - deep + 0.02, d - deep + 0.1, I(rgb(110, 138, 152), deep, 0.8));
    for (let i = 0; i < (o.people ?? Math.round(w / 9)); i++) { const p = f.xz(u0 + 1 + R() * (w - 2), d - 1.5 - R() * (deep - 4)); guest(k, p[0], y0, p[1], R() * 6.3, false, rgb(60 + R() * 90, 62 + R() * 80, 70 + R() * 70), rgb(28, 24, 22), 3); }
    for (let u = u0 + 3; u < u1 - 2; u += 6) f.box('inn', u, u + 1.8, y0, y0 + 0.45, d - 3.4, d - 2.7, I(rgb(70, 74, 80), 3));
    for (const u of every(u0, u1, n)) f.box('metal', Math.max(u0, u - 0.05), Math.min(u1, u + 0.05), y0, y1, d, d + 0.16, L(o.col ?? DARK));
    for (const y of [y0 + 0.06, y0 + 2.75, y1 - 0.06]) f.box('metal', u0, u1, y - 0.05, y + 0.05, d, d + 0.12, L(o.col ?? DARK));
    for (let u = u0 + w / 2 - 2; u < u0 + w / 2 + 2; u += 1.95) door(k, f, u, u + 1.85, y0, y0 + 2.6, d + 0.1, { leaves: 2, col: o.col ?? DARK, mat: true });
  });
}
/** A piece of ground over the land: cut along the land's own grid, so that it lies on it everywhere. */
export function drape(k: Kit, m: Mat, ring: V2[], y: number, l: Look, land: (x: number, z: number) => number, cell = 10) {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  const cut = (r: V2[], i: 0 | 1, v: number, s: 1 | -1) => {
    const o: V2[] = [];
    r.forEach((p, j) => {
      const q = r[(j + 1) % r.length], a = (p[i] - v) * s, b = (q[i] - v) * s;
      if (a >= 0) o.push(p);
      if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return o;
  };
  for (let x = Math.floor(Math.min(...xs) / cell) * cell; x < Math.max(...xs); x += cell) {
    const a = cut(cut(ring, 0, x, 1), 0, x + cell, -1);
    if (a.length < 3) continue;
    for (let z = Math.floor(Math.min(...zs) / cell) * cell; z < Math.max(...zs); z += cell) {
      const r = cut(cut(a, 1, z, 1), 1, z + cell, -1).filter((p, i, q) => Math.hypot(p[0] - q[(i + 1) % q.length][0], p[1] - q[(i + 1) % q.length][1]) > 1e-3);
      let A = 0;
      r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; });
      if (r.length < 3 || Math.abs(A) < 0.02) continue;
      const u = A > 0 ? [...r].reverse() : r, P = (p: V2): V3 => [p[0], land(p[0], p[1]) + y, p[1]];
      for (let i = 1; i + 1 < u.length; i++) k.tri(m, P(u[0]), P(u[i]), P(u[i + 1]), l, [u[0], u[i], u[i + 1]]);
    }
  }
}
/** A stripe of ground along points, w wide. */
export function strip(k: Kit, m: Mat, p: V2[], w: number, y: number, l: Look, land: (x: number, z: number) => number) {
  for (let i = 0; i + 1 < p.length; i++) { const f = new Face(k, p[i], p[i + 1]); drape(k, m, [f.xz(-0.01, w / 2), f.xz(f.len + 0.01, w / 2), f.xz(f.len + 0.01, -w / 2), f.xz(-0.01, -w / 2)], y, l, land, w < 0.5 ? 20 : 10); }
}
/** A metasequoia, the tree of these streets: a straight red trunk in a narrow cone of feathery sprays (signs.ts). */
export function redwood(k: Kit, x: number, y: number, z: number, h: number, seed: number) {
  const R = rng(seed * 11 + 7), bk = L(rgb(98, 74, 58)), c: V3 = [x, y + h * 0.45, z], a0 = R() * 3.14;
  k.bar('conc', [x, y - 0.2, z], [x + R() * 0.2, y + h * 0.5, z], h * 0.024, h * 0.024, bk), k.bar('conc', [x + R() * 0.1, y + h * 0.5, z], [x, y + h * 0.95, z], h * 0.011, h * 0.011, bk);
  for (let i = 0; i < 4; i++) card(k, 'sangam_cone', [x, y + h * 0.13, z], a0 + (i * Math.PI) / 4, h * 0.21, h * (0.87 + 0.04 * R()), (R() - 0.5) * 0.04, 0.42 + 0.16 * R(), c);
  const spray = (i: number, n: number) => { const t = 0.16 + (i / n) * 0.66, a = i * 2.4 + R(), r = h * 0.17 * (1 - t) + 0.25; card(k, 'sangam_spray', [x + Math.cos(a) * r * 0.55, y + h * t - 0.3, z + Math.sin(a) * r * 0.55], a + 1.57 + (R() - 0.5), r * 0.95, r * 1.25, 0.5 + 0.4 * R(), 0.45 + 0.22 * R(), c); };
  for (let i = 0; i < 16; i += 2) spray(i, 16);
  k.detail(() => { for (let i = 1; i < 16; i += 2) spray(i, 16); for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.11, a = i * 2.1 + R(), r = h * (0.13 * (1 - t) + 0.02); k.bar('conc', [x, y + h * t, z], [x + Math.cos(a) * r, y + h * (t + 0.035), z + Math.sin(a) * r], 0.06, 0.06, bk); } });
}
/** The street's lamp: a grey post with one or two flat heads. */
export function lamp(k: Kit, x: number, y: number, z: number, yaw: number, two = false, h = 9) {
  const g = L(rgb(122, 127, 130));
  k.tube('metal', x, z, 0.09, y - 0.1, y + h, g, 8);
  for (const s of two ? [1, -1] : [1]) {
    const e: V3 = [x + Math.cos(yaw) * 1.9 * s, y + h + 0.55, z - Math.sin(yaw) * 1.9 * s];
    k.bar('metal', [x, y + h - 0.05, z], e, 0.09, 0.09, g), k.bar('metal', e, [e[0] + Math.cos(yaw) * 0.7 * s, e[1] + 0.05, e[2] - Math.sin(yaw) * 0.7 * s], 0.28, 0.1, L(DARK));
    k.box('lamp', e[0] + Math.cos(yaw) * 0.35 * s, e[1] - 0.06, e[2] - Math.sin(yaw) * 0.35 * s, 0.26, 0.02, 0.1, yaw, { col: rgb(255, 240, 214) }, true);
  }
}
/** A bank of low shrubs over an outline. */
export function bed(k: Kit, ring: V2[], land: (x: number, z: number) => number, r: number, per: number, seed: number) {
  const R = rng(seed), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.max(...xs) - x0, h = Math.max(...zs) - z0;
  for (let i = 0; i < w * h * per; i++) { const x = x0 + R() * w, z = z0 + R() * h; if (within(ring, x, z)) k.shrub(x, land(x, z) - 0.05, z, r * (0.75 + 0.5 * R()), seed * 100 + i); }
}
/** Posts in a row between two points. */
export function posts(k: Kit, a: V2, b: V2, gap: number, land: (x: number, z: number) => number) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
  for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; bollard(k, x, land(x, z), z, { h: 0.8 }); }
}
export { bollard, camera, door, every, fitOut, notice, room };
export type { Trade };
/** Edge i of a ring (from corner i to the next) as a wall that looks out, whichever way round the ring is given. */
export function edge(k: Kit, ring: V2[], i: number, j = (i + 1) % ring.length): Face {
  let A = 0;
  ring.forEach((p, n) => { const q = ring[(n + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; });
  return A > 0 ? new Face(k, ring[j], ring[i]) : new Face(k, ring[i], ring[j]);
}
/** Glass as `Face.glass` lays it, its frame lines only drawn: for what stands high up, where bars of their own would not be seen. */
export function sheet(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, p: { nu: number; nv: number; col: RGB; line?: number; dark?: boolean; use?: number }) {
  const w = (u1 - u0) / p.nu, h = (y1 - y0) / p.nv, s = p.dark === false ? 1 : -1, lw = p.line ?? 0.03, use = p.use ?? 0;
  const N = Math.max(1, Math.floor((use < 0.5 ? 6.4 : use < 1.5 ? 3.6 : 5.5) / w + 0.5)), M = h > 2.4 ? 1 : Math.max(1, Math.floor(3.7 / h + 0.5)), o = (Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1 + u0 * 1.7)) % 997) * N, v = Math.round(y0 / Math.max(h * M, 2.4)) * M;
  f.k.quad('glass', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d), { col: p.col, aux: [(s * lw) / w, lw / h, use] }, [[o, v], [o + p.nu, v], [o + p.nu, v + p.nv], [o, v + p.nv]]);
}
