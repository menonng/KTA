// The stone house of the central bank (1912, 사적; today its museum of money) on the square at the head of 남대문로: an H of two storeys in dressed
// granite, round towers with domes of green copper on its flanks, gables with carved leaves on the two fronts of its wings, a loggia like a
// clock case over its middle, a porch on two stout columns. Plan: today's OpenStreetMap building parts, moved 9.5 m along the front as the
// map's wide 소공로 asks (as the model before it was); heights: a camera solved from a photograph taken before its door (docs/districts/sogong.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { groundFrom } from './ground';
import { BANK, BANK_ON } from './pavements';
import { bench, notice, tree } from './street';
import { L, block, lathe, limb } from './timber';

const T = groundFrom(BANK_ON);
/** A point `u` along the front to the right as one faces it, `v` out of it towards the square. */
export const P = (u: number, v: number): V2 => [BANK[0] + 0.8012 * u + 0.5983 * v, BANK[1] - 0.5983 * u + 0.8012 * v];
const YAW = Math.atan2(0.5983, 0.8012), OUT: V2 = [0.5983, 0.8012], ALONG: V2 = [0.8012, -0.5983];

const COL = rgb(170, 165, 155), ST = L(COL, 1.55, 0.62, 2), SM = L(shade(COL, 1.05)), LOW = L(shade(COL, 0.86), 1.8, 0.7, 2), BAND = L(shade(COL, 1.02), 1.9, 0);
const COPPER = rgb(78, 94, 78), TIN = rgb(90, 93, 76), SHEET = L(TIN, 0.62, 0), DARK = L(rgb(44, 52, 46)), LEAF = L(rgb(58, 66, 58)), IRON = L(rgb(36, 38, 38)), PANE: RGB = rgb(44, 48, 50), LAMP = rgb(255, 226, 178);
/** Floors, sills and mouldings over the pavement (m). */
const Y = { foot: 1.9, lo: 2.2, lot: 6.15, str: 7.35, rail: 7.62, sill: 8.62, head: 11.55, arc: 0.34, arch: 12.2, fr: 12.5, cor: 13.3, top: 14 };
/** The ring of the house, corner by corner. */
const RING: V2[] = ([[-25.8, -41.8], [-25.7, 7.2], [-14.25, 7.2], [-14.25, 0], [14.35, 0], [14.35, 7.2], [25.5, 7.2], [25.3, -41.8], [14.1, -41.8], [14.1, -32.9], [-14.5, -32.9], [-14.6, -41.8]] as V2[]).map(([a, b]) => P(a, b));
const TOWERS: V2[] = [[28.5, 0.6], [-28.6, 0.6]], TR = 3.9;

const arcOf = (u0: number, u1: number, y: number, rise: number, n = 7): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [u0 + (u1 - u0) * t, y + rise * 4 * t * (1 - t)] as V2; });
/** What a flat head of a hole lacks to be an arch: stone in both its upper corners. */
function spandrel(f: Face, u0: number, u1: number, y: number, rise: number, d0: number, d1: number, l: Look, n = 7) {
  const a = arcOf(u0, u1, y, rise, n), m = (u0 + u1) / 2, half = Math.floor(n / 2);
  f.plate('stone', [[u0, y + rise], ...a.slice(0, half + 1), [m, y + rise]], d0, d1, l, l, 'stone'), f.plate('stone', [[m, y + rise], ...a.slice(half + 1), [u1, y + rise]], d0, d1, l, l, 'stone');
}
/** A baluster from a lathe. */
const baluster = (k: Kit, p: V2, y: number, h: number, l: Look, r = 0.1) => lathe(k, 'stone', p[0], y, p[1], [[r * 1.1, 0], [r * 0.7, h * 0.12], [r * 1.1, h * 0.36], [r * 0.55, h * 0.72], [r, h * 0.86], [r, h]], l, 6);

/** The iron lattice in an opening: a few stout bars each way, thin ones between. */
function lattice(f: Face, h: Hole, d: number, n: number, m: number) {
  f.k.detail(() => {
    for (let i = 0; i <= n; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / n, w = i % 3 === 0 ? 0.03 : 0.013; f.box('metal', u - w, u + w, h.y0, h.y1, d, d + 0.05, IRON); }
    for (let j = 0; j <= m; j++) { const y = h.y0 + ((h.y1 - h.y0) * j) / m; f.box('metal', h.u0, h.u1, y - 0.022, y + 0.022, d - 0.01, d + 0.035, IRON); }
  });
}
/** The ornament that hangs from the frieze over every pier: a shield cut slantwise, with its drop. */
function shield(f: Face, u: number, s = 1) {
  f.k.detail(() => {
    f.box('stone', u - 0.34 * s, u + 0.34 * s, Y.arch - 0.16, Y.arch + 0.02, 0.1, 0.4, SM), f.box('stone', u - 0.24 * s, u + 0.24 * s, Y.fr + 0.08, Y.cor - 0.06, 0.05, 0.3, SM);
    f.plate('stone', [[u - 0.3 * s, Y.arch - 0.16], [u - 0.3 * s, Y.arch - 0.78], [u + 0.3 * s, Y.arch - 1.3], [u + 0.3 * s, Y.arch - 0.16]], 0.1, 0.36, SM, SM, 'stone');
    f.plate('stone', [[u - 0.18 * s, Y.arch - 0.3], [u - 0.18 * s, Y.arch - 0.68], [u + 0.18 * s, Y.arch - 1], [u + 0.18 * s, Y.arch - 0.3]], 0.36, 0.42, L(shade(COL, 0.8)), SM, 'stone');
  });
}
/** A flat pier of broad courses with deep joints between them. */
function pier(f: Face, a: number, b: number) {
  f.box('stone', a, b, Y.lo, Y.arch, 0, 0.06, L(shade(COL, 0.5)));
  const n = 10, h = (Y.arch - Y.lo) / n;
  for (let i = 0; i < n; i++) f.box('stone', a, b, Y.lo + i * h + 0.035, Y.lo + (i + 1) * h - 0.035, 0.06, 0.18, L(shade(COL, 0.97 + ((i * 7) % 5) * 0.02), 1.4, 0));
  shield(f, (a + b) / 2);
}
interface Bay { u: number; w: number; }
/** Two storeys of a straight wall: foot, courses, a tall grilled window under an arched one with its balusters in every bay. */
function wall(k: Kit, f: Face, bays: Bay[], piers: [number, number][], drop: number, seed: number) {
  const w = f.len, holes: Hole[] = bays.flatMap((b) => [{ u0: b.u - b.w / 2, u1: b.u + b.w / 2, y0: Y.lo + 0.1, y1: Y.lot }, { u0: b.u - b.w / 2, u1: b.u + b.w / 2, y0: Y.rail, y1: Y.head + Y.arc }]);
  f.rect('stone', 0, w, drop, 0.55, 0.3, LOW), f.rect('stone', 0, w, 0.55, Y.foot, 0.2, LOW), k.quad('stone', f.at(0, 0.55, 0.3), f.at(w, 0.55, 0.3), f.at(w, 0.62, 0.2), f.at(0, 0.62, 0.2), LOW);
  f.wall('stone', 0, w, Y.lo, Y.arch, holes, ST);
  f.rect('stone', 0, w, Y.arch, Y.cor, 0.02, BAND);
  for (const [a, b] of piers) pier(f, a, b);
  bays.forEach((b, i) => {
    const lo = holes[i * 2], up = holes[i * 2 + 1], g: Hole = { ...up, y0: Y.sill };
    f.reveal('stone', lo, 0.45, SM), f.reveal('stone', up, 0.45, SM), spandrel(f, up.u0, up.u1, Y.head, Y.arc, -0.45, 0, ST);
    f.glass(lo.u0, lo.u1, lo.y0, lo.y1, -0.4, { nu: 2, nv: 2, col: PANE, line: 0.04, use: 0 }), f.glass(g.u0, g.u1, g.y0, g.y1, -0.4, { nu: 2, nv: 1, col: shade(PANE, 1.1), line: 0.04, use: 0 });
    lattice(f, lo, -0.34, 12, 5), lattice(f, g, -0.34, 9, 4);
    // the panel of balusters under the upper window, its rail the sill
    f.rect('stone', up.u0, up.u1, up.y0, Y.sill, -0.3, L(shade(COL, 0.62))), f.box('stone', up.u0 - 0.1, up.u1 + 0.1, Y.sill - 0.12, Y.sill + 0.02, -0.4, 0.12, SM);
    k.detail(() => {
      for (let j = 0; j < 8; j++) baluster(k, f.xz(up.u0 + ((j + 0.5) * b.w) / 8, -0.13), up.y0, Y.sill - 0.12 - up.y0, SM, 0.1);
      f.box('stone', lo.u0 - 0.12, lo.u1 + 0.12, Y.lo - 0.05, Y.lo + 0.1, -0.4, 0.12, SM);
      // a flat arch over the lower one, the keystone of the upper that runs into the frieze
      for (let j = -3; j <= 3; j++) f.plate('stone', [[b.u + j * 0.42 - 0.19, Y.lot + 0.03], [b.u + j * 0.42 + 0.19, Y.lot + 0.03], [b.u + j * 0.5 + 0.23, Y.lot + 0.62], [b.u + j * 0.5 - 0.23, Y.lot + 0.62]], 0, j ? 0.03 : 0.1, SM, SM, 'stone');
      f.plate('stone', [[b.u - 0.17, Y.head + Y.arc], [b.u + 0.17, Y.head + Y.arc], [b.u + 0.25, Y.fr], [b.u - 0.25, Y.fr]], 0, 0.2, SM, SM, 'stone');
      const a = arcOf(up.u0 - 0.2, up.u1 + 0.2, Y.head + 0.08, Y.arc), o = arcOf(up.u0 - 0.2, up.u1 + 0.2, Y.head + 0.26, Y.arc);
      for (let j = 0; j + 1 < a.length; j++) if (j !== 3) f.plate('stone', [a[j], a[j + 1], o[j + 1], o[j]], 0, 0.07, SM, SM, 'stone');
      // the cellar's low arched light in the foot
      if (b.w > 2.4) { const q: V2[] = [[b.u - 1, 0.62], ...arcOf(b.u - 1, b.u + 1, 0.8, 0.55), [b.u + 1, 0.62]]; f.plate('metal', q, 0.2, 0.215, L(rgb(28, 30, 30))); for (let j = -4; j <= 4; j++) f.box('metal', b.u + j * 0.21 - 0.012, b.u + j * 0.21 + 0.012, 0.64, 0.8 + 0.55 * (1 - (j * 0.21) ** 2) - 0.03, 0.22, 0.24, IRON); const o2 = arcOf(b.u - 1.2, b.u + 1.2, 0.95, 0.62), i2 = arcOf(b.u - 1, b.u + 1, 0.8, 0.55); for (let j = 0; j < 7; j++) f.plate('stone', [i2[j], i2[j + 1], o2[j + 1], o2[j]], 0.2, 0.26, SM, SM, 'stone'); }
    });
    k.detail(() => { if ((i + seed) % 2) f.wash(b.u - b.w / 2 - 0.4, b.u + b.w / 2 + 0.4, Y.str + 0.3, Y.arch, 0.02, rgb(70, 58, 40)); });
  });
  // rain pipes of dark iron beside the piers that meet a corner
  k.detail(() => { for (const u of [0.42, w - 0.42]) if (w > 20 && w < 40) { const p = f.xz(u, 0.16); k.tube('metal', p[0], p[1], 0.085, drop, Y.cor + 0.4, IRON, 8); for (let y = 1.4; y < 13; y += 2.9) f.box('metal', u - 0.14, u + 0.14, y, y + 0.1, 0.02, 0.27, IRON); } });
}
/** Mouldings that run round a closed ring, each: heights, how far out. */
function courses(k: Kit, ring: V2[], dk = true) {
  const B = (y0: number, y1: number, out: number, l: Look, m: 'stone' | 'metal' = 'stone') => { const o = inset(ring, -out); k.ring(m, o, y0, y1, l), k.cap(m, o, y1, l, false, [inset(ring, 0.1)]), k.cap(m, o, y0, l, true, [inset(ring, 0.1)]); };
  B(Y.foot, Y.lo, 0.3, BAND), B(Y.str, Y.str + 0.2, 0.16, BAND), B(Y.arch, Y.arch + 0.14, 0.13, BAND), B(Y.cor, Y.cor + 0.2, 0.34, BAND), B(Y.cor + 0.2, Y.top - 0.18, 0.6, BAND);
  if (dk) B(Y.top - 0.18, Y.top + 0.04, 0.72, DARK, 'metal');
  k.detail(() => { for (const f of k.faces(ring)) { const n = Math.floor(f.len / 0.5); if (f.len > 1.5) for (let i = 0; i < n; i++) { const u = (f.len * (i + 0.5)) / n; f.box('stone', u - 0.13, u + 0.13, Y.cor - 0.2, Y.cor, 0, 0.26, SM); } } });
}

export function bank(k: Kit) {
  for (const f of k.faces(RING)) {
    const w = f.len, front = f.n[0] * OUT[0] + f.n[1] * OUT[1] > 0.9, back = f.n[0] * OUT[0] + f.n[1] * OUT[1] < -0.9, drop = Math.min(T(...f.a), T(...f.b)) - 0.6;
    if (front && w > 20) middle(k, f, drop);
    else if (front) wall(k, f, [{ u: w / 2, w: 3.3 }], [[0, 1.05], [1.55, 2.35], [w - 2.35, w - 1.55], [w - 1.05, w]], drop, 1);
    else if (w > 40) { // the long flanks: towers stand before parts of them
      const right = f.n[0] * ALONG[0] + f.n[1] * ALONG[1] > 0, at = (v: number) => (right ? 7.2 - v : v + 41.8), skip = right ? [[-5, 5.5], [-42, -32]] : [[-5, 5.5], [-50, -31]], B: Bay[] = [];
      for (let v = -7.6; v > -40; v -= 4.9) if (!skip.some(([a, b]) => v > a - 1.6 && v < b + 1.6)) B.push({ u: at(v), w: 2.5 });
      wall(k, f, B, B.slice(1).map((b, i): [number, number] => { const m = (b.u + B[i].u) / 2; return [m - 0.4, m + 0.4]; }), drop, 2);
    } else if (back && w > 20) wall(k, f, [0, 1, 2, 3, 4].map((i) => ({ u: w * (0.1 + 0.2 * i), w: 2.7 })), [1, 2, 3, 4].map((i): [number, number] => [w * 0.2 * i - 0.45, w * 0.2 * i + 0.45]), drop, 3);
    else if (back) wall(k, f, [{ u: w / 2, w: 2.8 }], [[0, 1], [w - 1, w]], drop, 4);
    else wall(k, f, [{ u: w / 2, w: 2.3 }], [[0, 0.9], [w - 0.9, w]], drop, 5);
  }
  courses(k, RING), porch(k), lodge(k);
}
/** All that rises over its cornice, and the towers at its corners. */
export function bankTop(k: Kit) {
  roofs(k), wings(k), loggia(k), square(k);
  for (const c of TOWERS) tower(k, c);
}

/** The middle of the front: five bays, the one of the door between piers of its own. */
function middle(k: Kit, f: Face, drop: number) {
  const c = f.len / 2;
  wall(k, f, [-11.1, -5.75, 5.75, 11.1].map((d) => ({ u: c + d, w: 2.75 })), [[c - 9.05, c - 7.8], [c - 3.9, c - 2.95], [c + 2.95, c + 3.9], [c + 7.8, c + 9.05]], drop, 6);
  // the door: a dark leaf of bronze in a frame with ears, a hood on it, the window over the porch behind its crest
  const st = L(shade(COL, 1)), fl = 1.12;
  f.box('stone', c - 2.95, c + 2.95, fl, 6.9, 0, 0.16, L(shade(COL, 0.96), 1.5, 0.62, 2)), f.box('stone', c - 1.95, c + 1.95, fl, 5.75, 0.16, 0.36, st), f.box('stone', c - 2.25, c + 2.25, 5.75, 6.15, 0.16, 0.7, SM), f.box('stone', c - 1.3, c + 1.3, 6.3, 6.75, 0.16, 0.3, SM);
  f.rect('metal', c - 1.45, c + 1.45, fl, 5.25, 0.37, L(rgb(30, 28, 27)));
  f.glass(c - 1.25, c + 1.25, fl + 0.3, 5.1, 0.385, { nu: 2, nv: 3, col: rgb(34, 32, 30), line: 0.05, use: 2 });
  k.detail(() => {
    f.frame({ u0: c - 1.5, u1: c + 1.5, y0: fl, y1: 5.3 }, 0.37, 0.14, 0.1, L(rgb(58, 46, 38)), { u: [c], y: [fl + 2.75] });
    for (let i = 1; i < 12; i++) f.box('metal', c - 1.4 + i * 0.233 - 0.014, c - 1.4 + i * 0.233 + 0.014, fl + 0.1, fl + 2.7, 0.4, 0.44, L(rgb(70, 56, 44)));
    for (const y of [fl + 0.35, fl + 1.1, fl + 1.9]) f.box('metal', c - 1.4, c + 1.4, y, y + 0.05, 0.4, 0.45, L(rgb(70, 56, 44)));
    for (const s of [-0.16, 0.12]) f.box('metal', c + s, c + s + 0.04, fl + 1, fl + 1.5, 0.45, 0.52, L(rgb(150, 126, 84)));
    notice(k, f, c - 2.6, fl + 0.5, 0.62, 1.1, 0.19, rgb(196, 204, 206)), notice(k, f, c + 1.99, fl + 0.5, 0.62, 1.1, 0.19, rgb(196, 204, 206));
  });
  f.glass(c - 1.6, c + 1.6, 8.9, Y.head, 0.03, { nu: 2, nv: 1, col: PANE, line: 0.05, use: 0 }), lattice(f, { u0: c - 1.6, u1: c + 1.6, y0: 8.9, y1: Y.head }, 0.05, 9, 4);
  k.detail(() => f.frame({ u0: c - 1.85, u1: c + 1.85, y0: 8.7, y1: Y.head + 0.25 }, 0.01, 0.25, 0.12, SM, {}, 'stone'));
  // the rail along the roof: pedestals, a plinth, turned balusters, a coping
  const d = 0.12, O: [number, number][] = [[0.2, 4.6], [5.4, 11.6], [17, 23.2], [24, f.len - 0.2]];
  f.box('stone', 0, f.len, Y.top, Y.top + 0.3, -0.5, d + 0.06, BAND), f.box('stone', 0, f.len, Y.top + 1.05, Y.top + 1.26, -0.48, d + 0.08, BAND);
  for (const [a, b] of [[0, 0.2], [4.6, 5.4], [11.6, 17], [23.2, 24], [f.len - 0.2, f.len]]) f.box('stone', a, b, Y.top + 0.3, Y.top + 1.05, -0.45, d + 0.02, SM);
  k.detail(() => { for (const [a, b] of O) { const n = Math.round((b - a) / 0.34); for (let i = 0; i < n; i++) baluster(k, f.xz(a + ((i + 0.5) * (b - a)) / n, -0.16), Y.top + 0.3, 0.75, SM, 0.13); } });
}

/** A surface of copper sheets between two lines of points. */
const sheet = (k: Kit, a: V3, b: V3, c: V3, d: V3, l: Look = SHEET) => k.quad('metal', a, b, c, d, l);
const at3 = (u: number, v: number, y: number): V3 => { const p = P(u, v); return [p[0], y, p[1]]; };

/** The great hipped roof of the hall with three lanterns on its front slope, the long ridges over the wings. */
function roofs(k: Kit) {
  const r = 19, v = -24.4, e = 14.2, A = 11;
  sheet(k, at3(-20, -0.9, e), at3(20, -0.9, e), at3(A, v, r), at3(-A, v, r)), sheet(k, at3(20, -32.6, e), at3(-20, -32.6, e), at3(-A, v, r), at3(A, v, r), L(shade(TIN, 0.86), 0.62, 0));
  k.tri('metal', at3(20, -0.9, e), at3(20, -32.6, e), at3(A, v, r), SHEET), k.tri('metal', at3(-20, -32.6, e), at3(-20, -0.9, e), at3(-A, v, r), SHEET);
  const rib = (a: V3, b: V3, w = 0.34) => k.bar('metal', a, b, w, 0.22, L(shade(TIN, 1.22)));
  rib(at3(-A, v, r), at3(A, v, r), 0.5); for (const s of [1, -1]) rib(at3(s * A, v, r), at3(s * 20, -0.9, e)), rib(at3(s * A, v, r), at3(s * 20, -32.6, e));
  for (const s of [1, -1]) { // the wings
    const c = s > 0 ? 19.85 : -19.9, h = 5.95, y = 16.85, a = at3(c, 7.5, y), b = at3(c, -42, y);
    const q = (u: number, w: number, z: number) => at3(c + u, w, z);
    sheet(k, q(h, 7.5, e - 0.15), q(h, -42, e - 0.15), b, a), sheet(k, q(-h, -42, e - 0.15), q(-h, 7.5, e - 0.15), a, b), rib(a, b, 0.4);
    k.tri('stone', q(5.6, -41.9, e), q(-5.6, -41.9, e), at3(c, -41.9, y - 0.1), ST);
  }
  for (const u of [-7.1, 0, 7.1]) { // the lanterns: a low box of dark lights, two lids falling to its sides
    const v0 = -11.4, v1 = -17.6, y0 = e + ((v0 + 0.9) / (v + 0.9)) * (r - e), f = new Face(k, P(u - 2.9, v0), P(u + 2.9, v0)), t = y0 + 1.25;
    f.rect('metal', 0, 5.8, y0 - 0.2, t, 0, LEAF), f.glass(0.25, 5.55, y0 + 0.15, t - 0.1, 0.02, { nu: 9, nv: 2, col: rgb(46, 44, 38), line: 0.05, use: 0 });
    k.tri('metal', f.at(-0.3, t, 0.3), f.at(6.1, t, 0.3), f.at(2.9, t + 0.75, 0.3), LEAF);
    for (const s of [0, 1]) { const g = new Face(k, s ? P(u + 2.9, v0) : P(u - 2.9, v1), s ? P(u + 2.9, v1) : P(u - 2.9, v0)); g.rect('metal', 0, g.len, y0 - 0.2, t, 0, LEAF); }
    const X = (a: number, b: number, y: number) => at3(u + a, b, y);
    sheet(k, X(3.3, v0 + 0.35, t - 0.05), X(3.3, v1 - 0.4, t - 0.05), X(0, v1 - 0.4, t + 0.75), X(0, v0 + 0.35, t + 0.75), L(shade(TIN, 1.08), 0.5, 0)), sheet(k, X(-3.3, v1 - 0.4, t - 0.05), X(-3.3, v0 + 0.35, t - 0.05), X(0, v0 + 0.35, t + 0.75), X(0, v1 - 0.4, t + 0.75), L(shade(TIN, 1.08), 0.5, 0));
  }
  // vents and a lightning rod
  k.detail(() => { for (const u of [-15.5, 15]) k.box('metal', ...P3(u, -6.5, 15.3), 1.3, 1, 1, YAW, LEAF); const p = P(-9, -23); k.tube('metal', p[0], p[1], 0.03, 18.6, 23.5, L(rgb(140, 142, 140)), 5); });
}
const P3 = (u: number, v: number, y: number): [number, number, number] => { const p = P(u, v); return [p[0], y, p[1]]; };

/** The gables of the two wings: a dark eave of copper round carved leaves, a stone with a shell on the ridge, blocks at both feet. */
function wings(k: Kit) {
  for (const s of [1, -1]) {
    const a = s > 0 ? 14.35 : -25.7, b = s > 0 ? 25.5 : -14.25, f = new Face(k, P(a, 7.2), P(b, 7.2)), w = f.len, c = w / 2, y0 = Y.top, y1 = 16.95, o = 0.72;
    f.plate('stone', [[0, y0], [w, y0], [c, y1 - 0.25]], 0, 0.06, L(rgb(58, 56, 50)), SM, 'stone');
    for (const q of [-1, 1]) { // raking eaves, stepped
      const e = (d: number, z: number) => f.at(c + q * (c + d), y0 + 0.02 + z, 0), t = (z: number) => f.at(c, y1 + z, 0);
      for (const [d, z, t2, h, l] of [[o, 0.12, 0.86, 0.3, DARK], [0.2, -0.08, 0.5, 0.18, BAND], [-0.5, -0.26, 0.3, 0.14, L(shade(COL, 0.7))]] as [number, number, number, number, Look][]) { const g = (p: V3): V3 => [p[0] + f.n[0] * t2 * 0.5, p[1], p[2] + f.n[1] * t2 * 0.5]; k.bar(l === DARK ? 'metal' : 'stone', g(e(d, z)), g(t(z)), t2, h, l); }
    }
    // acanthus: two stems that roll up from a shield in the middle, leaves along them
    k.detail(() => {
      const g = L(rgb(50, 56, 48)), d = 0.1, W = (pts: V2[], r: number[]) => limb(k, 'metal', pts.map(([u, y]) => f.at(c + u, y0 + 0.25 + y, d)), r, g, 6);
      for (const q of [-1, 1]) {
        W([[q * 0.4, 0.3], [q * 1, 0.85], [q * 1.7, 0.9], [q * 2.05, 0.5], [q * 1.75, 0.2], [q * 1.4, 0.36], [q * 1.55, 0.58]], [0.1, 0.1, 0.09, 0.08, 0.07, 0.06, 0.04]);
        W([[q * 1.9, 0.75], [q * 2.5, 0.72], [q * 2.95, 0.42], [q * 2.75, 0.14], [q * 2.45, 0.26], [q * 2.6, 0.4]], [0.08, 0.08, 0.07, 0.06, 0.05, 0.03]);
        W([[q * 2.9, 0.4], [q * 3.5, 0.26], [q * 3.9, 0.05]], [0.06, 0.05, 0.02]);
        for (const [u, y, r, n] of [[0.75, 1.05, 0.34, 0.6], [1.3, 1.1, 0.3, 0.2], [1.1, 0.28, 0.32, -0.9], [2.2, 0.9, 0.24, 0.1], [2.15, 0.2, 0.26, -0.8], [3.2, 0.5, 0.2, 0], [3.3, 0.12, 0.2, -0.6], [0.55, 1.5, 0.28, 1.2]]) f.plate('metal', Array.from({ length: 9 }, (_, i) => { const t = (i / 9) * 6.283, x = Math.cos(t) * r * (1 + 0.25 * Math.cos(3 * t)), v = Math.sin(t) * r * 0.5; return [c + q * (u + x * Math.cos(n) - v * Math.sin(n)), y0 + 0.25 + y + x * Math.sin(n) + v * Math.cos(n)] as V2; }), 0.06, 0.16, g);
      }
      f.plate('metal', [[c - 0.42, y0 + 0.5], [c, y0 + 0.2], [c + 0.42, y0 + 0.5], [c + 0.46, y0 + 1.5], [c, y0 + 1.85], [c - 0.46, y0 + 1.5]], 0.06, 0.24, g), f.plate('metal', [[c - 0.24, y0 + 0.7], [c, y0 + 0.5], [c + 0.24, y0 + 0.7], [c + 0.26, y0 + 1.35], [c - 0.26, y0 + 1.35]], 0.24, 0.3, L(rgb(70, 76, 64)));
    });
    // the stone over the ridge: a plinth, a half round with a shell in it
    f.box('stone', c - 1.05, c + 1.05, y1 - 0.9, y1 + 0.5, -1.6, -0.3, BAND, true), f.box('stone', c - 1.2, c + 1.2, y1 + 0.5, y1 + 0.66, -1.7, -0.2, SM, true);
    const round = (r: number, n = 12): V2[] => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((i / n) * Math.PI) * r, y1 + 0.66 + Math.sin((i / n) * Math.PI) * r]);
    f.plate('stone', round(0.98), -1.5, -0.38, SM, SM, 'stone'), f.plate('stone', round(0.98).concat([...round(0.68)].reverse()), -0.38, -0.24, BAND, BAND, 'stone');
    k.detail(() => { for (let i = 0; i < 7; i++) { const t = ((i + 0.5) / 7) * Math.PI; k.bar('stone', f.at(c + Math.cos(t) * 0.16, y1 + 0.72 + Math.sin(t) * 0.16, -0.36), f.at(c + Math.cos(t) * 0.58, y1 + 0.7 + Math.sin(t) * 0.58, -0.34), 0.13, 0.08, SM); } f.plate('stone', round(0.2, 6), -0.38, -0.28, SM, SM, 'stone'); });
    for (const u of [0.55, w - 1.9]) f.box('stone', u, u + 1.35, y0 + 0.02, y0 + 1.55, -1.9, -0.55, SM, true), f.box('stone', u - 0.12, u + 1.47, y0 + 1.55, y0 + 1.75, -2, -0.43, BAND, true);
    // balusters along the inner flank, as over the front
    const g = s > 0 ? new Face(k, P(14.35, 0), P(14.35, 5.2)) : new Face(k, P(-14.25, 5.2), P(-14.25, 0));
    g.box('stone', 0, 5.2, y0, y0 + 0.3, -0.5, 0.18, BAND), g.box('stone', 0, 5.2, y0 + 1.05, y0 + 1.26, -0.48, 0.2, BAND), k.detail(() => { for (let i = 0; i < 14; i++) baluster(k, g.xz(0.3 + i * 0.35, -0.16), y0 + 0.3, 0.75, SM, 0.13); });
    k.box('conc', ...P3(s > 0 ? 19.85 : -19.9, 9.05, 0.02), 1.5, 0.03, 0.7, YAW, L(rgb(96, 96, 90)));
  }
}

/** The little house over the middle: three arches with balusters, a lunette over them, a barrel of copper running back. */
function loggia(k: Kit) {
  const f = new Face(k, P(-2.1, -0.35), P(2.1, -0.35)), w = f.len, y0 = Y.top + 0.02, y1 = 16.75, r = w / 2, c = w / 2, hs: Hole[] = [0, 1, 2].map((i) => ({ u0: 0.52 + i * 1.14, u1: 1.4 + i * 1.14, y0: y0 + 1.1, y1: y1 - 0.28 }));
  for (const s of [0, 1]) { const g = new Face(k, s ? P(2.1, -0.35) : P(-2.1, -3.4), s ? P(2.1, -3.4) : P(-2.1, -0.35)); g.rect('stone', 0, g.len, y0, y1, 0, ST); g.box('stone', -0.1, g.len, y1 - 0.06, y1 + 0.2, 0, 0.14, BAND); }
  f.wall('stone', 0, w, y0, y1, hs, SM), f.rect('metal', 0.3, w - 0.3, y0 + 0.8, y1, -0.9, L(rgb(34, 36, 34)));
  hs.forEach((h, i) => { f.reveal('stone', h, 0.5, SM), spandrel(f, h.u0, h.u1, h.y1 - 0.4, 0.4, -0.5, 0, SM, 7); k.detail(() => { for (let j = 0; j < 3; j++) baluster(k, f.xz(h.u0 + 0.16 + j * 0.28, 0.06), y0 + 0.28, 0.72, SM, 0.1); const d = h.u1 + 0.13; if (i < 2) f.box('stone', d - 0.15, d + 0.15, y0 + 1.1, y1 - 0.35, 0, 0.14, SM); }); });
  for (const u of [0.12, w - 0.5]) f.box('stone', u, u + 0.38, y0 + 0.25, y1 - 0.1, 0, 0.16, SM);
  f.box('stone', -0.14, w + 0.14, y0 + 1, y0 + 1.14, -0.1, 0.2, SM), f.box('stone', -0.16, w + 0.16, y1 - 0.06, y1 + 0.2, -0.4, 0.22, BAND);
  const A = (q: number, n = 16): V2[] => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((i / n) * Math.PI) * q, y1 + 0.2 + Math.sin((i / n) * Math.PI) * q * 0.96]);
  f.plate('stone', A(r), -0.5, 0, L(shade(COL, 0.96)), SM, 'stone');
  for (const [a, b, d] of [[r + 0.16, r - 0.12, 0.2], [r - 0.3, r - 0.5, 0.1]]) { const O = A(a), N = A(b); for (let i = 0; i + 1 < O.length; i++) f.plate('stone', [O[i], O[i + 1], N[i + 1], N[i]], 0, d, SM, SM, 'stone'); }
  f.plate('metal', A(1.18), 0, 0.03, L(rgb(40, 42, 38))), k.detail(() => { for (let i = 1; i < 6; i++) { const t = (i / 6) * Math.PI; k.bar('metal', f.at(c, y1 + 0.24, 0.05), f.at(c + Math.cos(t) * 1.15, y1 + 0.22 + Math.sin(t) * 1.1, 0.05), 0.05, 0.04, LEAF); } for (const q of [0.6, 1.12]) { const B = A(q, 10); for (let i = 0; i < 10; i++) f.wire('metal', [[...B[i], 0.05], [...B[i + 1], 0.05]], 0.05, LEAF); } });
  const O = A(r + 0.05, 12); // the barrel
  for (let i = 0; i < 12; i++) k.quad('metal', f.at(...O[i], -0.45), f.at(...O[i], -6.5), f.at(...O[i + 1], -6.5), f.at(...O[i + 1], -0.45), SHEET);
}

/** The porch: seven steps, two stout columns on tall pedestals, piers on the wall, a heavy beam, a crest over its middle. */
function porch(k: Kit) {
  const fl = 1.12, W = 3.55, V = 6.3, f = new Face(k, P(-W, V), P(W, V)), c = f.len / 2;
  k.block('stone', [P(-W - 1.1, 0.2), P(-W - 1.1, V + 0.6), P(W + 1.1, V + 0.6), P(W + 1.1, 0.2)], -0.5, fl, L(shade(COL, 0.92), 1.2, 0.4), false, L(shade(COL, 0.9), 1.1, 1.1));
  for (let i = 0; i < 7; i++) { const g = new Face(k, P(-2.55 - i * 0.14, V + 0.6), P(2.55 + i * 0.14, V + 0.6)); g.box('stone', 0, g.len, -0.4, fl - (i + 1) * 0.16, 0, (i + 1) * 0.36, L(shade(COL, 0.9 + (i % 2) * 0.04), 1.3, 0)); }
  for (const s of [-1, 1]) for (const v of [V, 1.05]) {
    const p = P(s * (W - 0.35), v), fr = v > 2;
    block(k, 'stone', p[0], -0.4, p[1], 0.76, 0.74, fl + 0.55, YAW, LOW), block(k, 'stone', p[0], fl + 0.15, p[1], 0.7, 0.66, 1.3, YAW, L(shade(COL, 1.02), 0, 0.65)), block(k, 'stone', p[0], fl + 1.45, p[1], 0.76, 0.76, 0.16, YAW, SM);
    lathe(k, 'stone', p[0], fl + 1.6, p[1], [[0.66, 0], [0.68, 0.1], [0.58, 0.2], [0.575, 1.2], [0.56, 2.4], [0.5, 4.1], [0.54, 4.16], [0.5, 4.24], [0.66, 4.5]], L(shade(COL, fr ? 1.04 : 0.98)), 20), block(k, 'stone', p[0], fl + 6.1, p[1], 0.7, 0.72, 0.24, YAW, SM);
  }
  const y = fl + 6.34, B = (a: number, b: number, o: number, l: Look) => { const R = [P(-W - o, -0.1), P(-W - o, V + 0.35 + o), P(W + o, V + 0.35 + o), P(W + o, -0.1)]; k.ring('stone', R, a, b, l), k.cap('stone', R, b, l), k.cap('stone', R, a, l, true); };
  B(y, y + 0.5, 0.12, L(shade(COL, 1), 2.2, 0)), B(y + 0.5, y + 1.1, 0.06, BAND), B(y + 1.1, y + 1.32, 0.42, SM), B(y + 1.32, y + 1.56, 0.72, SM), B(y + 1.56, y + 1.95, 0.2, BAND);
  k.cap('conc', [P(-W + 0.3, 0.1), P(-W + 0.3, V - 0.1), P(W - 0.3, V - 0.1), P(W - 0.3, 0.1)], y - 0.02, L(rgb(132, 126, 114), 1.2, 1.2), true), k.cap('conc', [P(-W + 0.1, 0.1), P(-W + 0.1, V), P(W - 0.1, V), P(W - 0.1, 0.1)], y + 1.97, L(rgb(70, 104, 74)));
  k.detail(() => {
    for (const g of [f.part(-0.1, f.len + 0.1, 0.41), new Face(k, P(W + 0.06, V + 0.4), P(W + 0.06, 0)), new Face(k, P(-W - 0.06, 0), P(-W - 0.06, V + 0.4))]) { const n = Math.round(g.len / 0.42); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * g.len) / n; g.box('stone', u - 0.12, u + 0.12, y + 0.9, y + 1.1, 0, 0.24, SM); } }
    f.letters('sogong_bokold', c, y + 0.07, 0.34, { col: rgb(44, 42, 38), d: 0.47, t: 0.02, day: 0, night: 0 });
    for (const [u, v] of [[-1.4, 2.2], [1.4, 2.2], [0, 4.2]]) { const p = P(u, v); k.box('lamp', p[0], y - 0.07, p[1], 0.16, 0.05, 0.16, YAW, { col: LAMP }, true); }
    f.wash(-0.2, 1.4, y - 0.2, 1.6, -0.1, rgb(150, 122, 82)), f.wash(f.len - 1.4, f.len + 0.2, y - 0.2, 1.6, -0.1, rgb(150, 122, 82));
  });
  // the crest: scrolls that carry a cap of stone, wings falling to both sides
  const g = f.part(0, f.len, 0.2), t = y + 1.95;
  g.box('stone', c - 2.9, c - 1.6, t, t + 0.42, -0.5, 0, SM, true), g.box('stone', c + 1.6, c + 2.9, t, t + 0.42, -0.5, 0, SM, true);
  g.plate('stone', [[c - 1.7, t], [c + 1.7, t], [c + 1.45, t + 0.75], [c + 0.95, t + 0.95], [c + 0.8, t + 1.75], [c - 0.8, t + 1.75], [c - 0.95, t + 0.95], [c - 1.45, t + 0.75]], -0.55, 0, SM, BAND, 'stone'), g.box('stone', c - 1.15, c + 1.15, t + 1.2, t + 1.42, -0.62, 0.08, BAND, true), g.plate('stone', arcOf(c - 0.92, c + 0.92, t + 1.75, 0.5), -0.55, 0, SM, SM, 'stone');
  k.detail(() => { g.plate('stone', [[c - 0.34, t + 0.15], [c, t - 0.1], [c + 0.34, t + 0.15], [c + 0.4, t + 1.1], [c - 0.4, t + 1.1]], 0, 0.12, SM, SM, 'stone'); for (const s of [-1, 1]) { const q = g.at(c + s * 1.15, t + 0.45, 0.02); limb(k, 'stone', Array.from({ length: 9 }, (_, i) => { const a = i * 0.75, r = 0.36 * (1 - i / 11); return [q[0] + f.t[0] * Math.cos(a) * r * s, q[1] + Math.sin(a) * r, q[2] + f.t[1] * Math.cos(a) * r * s] as V3; }), Array(9).fill(0.07), SM, 5); } });
}

/** A round tower: courses, small barred windows that climb with its stair, arched lights under the eaves, a dome of copper on a drum with swags. */
function tower(k: Kit, [u, v]: V2) {
  const p = P(u, v), N = 24, ring = (r: number): V2[] => Array.from({ length: N }, (_, i) => [p[0] + Math.cos((i / N) * 6.28319) * r, p[1] + Math.sin((i / N) * 6.28319) * r] as V2), lo = T(...p) - 0.8, TOP = 16;
  for (const f of k.faces(ring(TR))) {
    const w = f.len, m = [(f.a[0] + f.b[0]) / 2 - p[0], (f.a[1] + f.b[1]) / 2 - p[1]], th = Math.atan2(m[0] * ALONG[0] + m[1] * ALONG[1], m[0] * OUT[0] + m[1] * OUT[1]), i = Math.round(th / (6.28319 / N) - 0.5), free = Math.sign(u) * Math.sin(th) > -0.45, a = 0.16, b = w - 0.16;
    const H: Hole[] = free && ((i % 4) + 4) % 4 === 0 ? [{ u0: a, u1: b, y0: 2.5, y1: 4.35 }, { u0: a, u1: b, y0: 8.3, y1: 10.1 }] : free && ((i % 4) + 4) % 4 === 2 ? [{ u0: a, u1: b, y0: 5.5, y1: 7.1 }] : [], top: Hole = { u0: a - 0.02, u1: b + 0.02, y0: 12.05, y1: 14.35 }, up = free && i % 2 === 0;
    f.rect('stone', 0, w, lo, 0.55, 0.3, LOW), f.rect('stone', 0, w, 0.55, Y.foot, 0.2, LOW), f.wall('stone', 0, w, Y.lo, TOP - 0.5, up ? [...H, top] : H, L(COL, 0, 0.62));
    for (const h of up ? [...H, top] : H) { f.reveal('stone', h, 0.35, SM), f.glass(h.u0, h.u1, h.y0, h.y1, -0.32, { nu: 1, nv: 2, col: PANE, line: 0.03, use: 0 }), h !== top && lattice(f, h, -0.25, 6, 4), k.detail(() => f.box('stone', h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.14, h.y0, -0.2, 0.12, SM)); }
    if (up) { // an arch, a round balcony like half a cup under it
      spandrel(f, top.u0, top.u1, top.y1 - 0.38, 0.38, -0.35, 0, L(COL), 7), lattice(f, top, -0.24, 4, 5);
      k.detail(() => { const c = w / 2, q = f.xz(c, 0); lathe(k, 'stone', q[0], 11.35, q[1], [[0.1, 0], [0.34, 0.12], [0.56, 0.36], [0.6, 0.55], [0.6, 0.66], [0.44, 0.68], [0.44, 0.5], [0.01, 0.48]], SM, 14); const A = arcOf(a - 0.14, b + 0.14, top.y1 - 0.3, 0.44), B = arcOf(a - 0.02, b + 0.02, top.y1 - 0.38, 0.38); for (let j = 0; j < 7; j++) f.plate('stone', [B[j], B[j + 1], A[j + 1], A[j]], 0, 0.08, SM, SM, 'stone'); });
    } else if (((i % 4) + 4) % 4 === 1) k.detail(() => f.plate('stone', [[w / 2 - 0.26, 14.7], [w / 2 - 0.26, 14], [w / 2 + 0.26, 13.5], [w / 2 + 0.26, 14.7]], 0, 0.16, SM, SM, 'stone'));
    if (i % 3 === 1 && free) for (let j = 0; j < 9; j++) f.box('stone', 0.05, w - 0.05, 2.25 + j * 1.05, 3.24 + j * 1.05, 0, 0.1, SM);
  }
  const R = (a: number, b: number, o: number, l: Look, m: 'stone' | 'metal' = 'stone') => lathe(k, m, p[0], a, p[1], [[TR - 0.2, 0], [TR + o, 0], [TR + o, b - a], [TR - 0.6, b - a]], l, N);
  R(Y.foot, Y.lo, 0.3, SM), R(TOP - 1.25, TOP - 1.1, 0.14, SM), R(TOP - 0.5, TOP - 0.3, 0.3, SM), R(TOP - 0.3, TOP - 0.05, 0.55, SM), R(TOP - 0.05, TOP + 0.22, 0.72, DARK, 'metal');
  // the white drum, the skirt of copper with its swags, the ribbed dome, lantern and spike
  lathe(k, 'stone', p[0], TOP + 0.2, p[1], [[3.95, 0], [3.95, 1.1], [3.6, 1.15]], L(shade(COL, 1.05)), N), lathe(k, 'metal', p[0], TOP + 1.2, p[1], [[3.55, -0.1], [4.1, 0], [4.05, 0.22], [3.5, 0.42], [3.42, 1.05], [3.55, 1.15], [3.5, 1.3]], L(rgb(62, 72, 62)), N);
  const D: V2[] = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 1.38; return [Math.cos(t) * 3.42, Math.sin(t) * 3.05]; });
  lathe(k, 'metal', p[0], TOP + 2.45, p[1], D, L(COPPER), 32);
  k.detail(() => {
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28319; for (let j = 0; j + 1 < D.length; j++) { const q = (n: number): V3 => [p[0] + Math.cos(a) * (D[n][0] + 0.02), TOP + 2.45 + D[n][1], p[1] + Math.sin(a) * (D[n][0] + 0.02)]; k.bar('metal', q(j), q(j + 1), 0.07, 0.07, L(shade(COPPER, 1.2)), [Math.cos(a), 0.3, Math.sin(a)]); } }
    for (let i = 0; i < 12; i++) { const A = (t: number): V3 => { const a = ((i + t) / 12) * 6.28319; return [p[0] + Math.cos(a) * 3.52, TOP + 2.2 - 0.34 * 4 * t * (1 - t), p[1] + Math.sin(a) * 3.52]; }; limb(k, 'metal', [0, 0.25, 0.5, 0.75, 1].map(A), [0.05, 0.08, 0.1, 0.08, 0.05], L(rgb(84, 92, 80)), 5); }
  });
  lathe(k, 'metal', p[0], TOP + 5.4, p[1], [[0.95, 0], [0.72, 0.16], [0.6, 0.3], [0.56, 1], [1.02, 1.16], [1.0, 1.28], [0.5, 1.42], [0.12, 1.62], [0.05, 1.8], [0.05, 3.1], [0.12, 3.16], [0.001, 3.5]], L(rgb(54, 64, 54)), 12);
}

/** The square tower at the back on 소공로's side: four storeys of small windows, a ball of copper on a wide lid. */
function square(k: Kit) {
  const R: V2[] = [P(25, -40.9), P(25, -32.9), P(31.9, -32.9), P(31.9, -40.9)], TOP = 15.6, c = P(28.4, -36.9);
  for (const [i, f] of k.faces(R).entries()) {
    const w = f.len, us = [w * 0.28, w * 0.72], h: Hole[] = us.flatMap((u, j) => [{ u0: u - 0.5, u1: u + 0.5, y0: 2.5 + (j + i) % 2 * 1, y1: 4.3 + (j + i) % 2 * 1 }, { u0: u - 0.5, u1: u + 0.5, y0: 8.3, y1: 10 }, { u0: u - 0.5, u1: u + 0.5, y0: 12.1, y1: 14.1 }]), lo = T(...f.a) - 1;
    f.rect('stone', 0, w, lo, Y.foot, 0.2, LOW), f.wall('stone', 0, w, Y.foot, TOP, h, ST);
    h.forEach((q, j) => { f.reveal('stone', q, 0.35, SM), f.glass(q.u0, q.u1, q.y0, q.y1, -0.32, { nu: 1, nv: 2, col: PANE, line: 0.03, use: 0 }), lattice(f, q, -0.25, 5, 4); if (j % 3 === 2) spandrel(f, q.u0, q.u1, q.y1 - 0.34, 0.34, -0.3, 0, L(COL)); k.detail(() => f.box('stone', q.u0 - 0.14, q.u1 + 0.14, q.y0 - 0.16, q.y0, -0.2, 0.2, SM)); });
    for (const u of [0, w - 0.9]) for (let j = 0; j < 12; j++) f.box('stone', u, u + 0.9, 2.25 + j * 1.05, 3.23 + j * 1.05, 0, 0.1, SM);
  }
  for (const [a, b, o, m, l] of [[Y.foot, Y.lo, 0.3, 'stone', SM], [Y.str, Y.str + 0.2, 0.15, 'stone', SM], [TOP - 0.9, TOP - 0.75, 0.15, 'stone', SM], [TOP, TOP + 0.3, 0.45, 'stone', SM], [TOP + 0.3, TOP + 0.55, 0.75, 'metal', DARK]] as [number, number, number, 'stone' | 'metal', Look][]) { const q = inset(R, -o); k.ring(m, q, a, b, l), k.cap(m, q, b, l), k.cap(m, q, a, l, true, [inset(R, 0.1)]); }
  block(k, 'metal', c[0], TOP + 0.55, c[1], 3.6, 2.3, 0.9, YAW, SHEET);
  lathe(k, 'metal', c[0], TOP + 1.4, c[1], [[2.3, 0], [2.5, 0.1], [2.15, 0.4], ...Array.from({ length: 10 }, (_, i): V2 => { const t = -0.75 + (i / 9) * 2.1; return [Math.cos(t) * 2.75, 2.5 + Math.sin(t) * 2.75]; })], L(COPPER), 24);
  lathe(k, 'metal', c[0], TOP + 6.5, c[1], [[0.62, 0], [0.5, 0.2], [0.7, 0.34], [0.32, 0.6], [0.12, 0.9], [0.05, 1.1], [0.05, 2.2], [0.1, 2.26], [0.001, 2.5]], L(rgb(54, 64, 54)), 10);
}

/** The lower house behind the left wing: one tall storey, a hipped roof with two eyes in it. */
function lodge(k: Kit) {
  const R: V2[] = [P(-45.5, -48.9), P(-45.5, -31.2), P(-25.6, -31.2), P(-25.6, -48.9)], top = 11.6;
  for (const f of k.faces(R)) {
    const w = f.len, n = Math.round(w / 4.4), h: Hole[] = Array.from({ length: n }, (_, i) => ({ u0: ((i + 0.5) * w) / n - 1, u1: ((i + 0.5) * w) / n + 1, y0: 3.3, y1: 8.6 })), lo = Math.min(T(...f.a), T(...f.b)) - 0.8;
    f.rect('stone', 0, w, lo, 2.6, 0.2, LOW), f.wall('stone', 0, w, 2.6, top, h, ST), f.box('stone', 0, w, 2.5, 2.75, 0, 0.3, SM), f.box('stone', 0, w, top - 0.9, top - 0.7, 0, 0.16, SM), f.box('stone', -0.3, w + 0.3, top, top + 0.35, -0.2, 0.5, SM), f.box('metal', -0.4, w + 0.4, top + 0.35, top + 0.55, -0.2, 0.68, DARK);
    for (const q of h) f.reveal('stone', q, 0.4, SM), spandrel(f, q.u0, q.u1, q.y1 - 0.5, 0.5, -0.4, 0, ST), f.glass(q.u0, q.u1, q.y0, q.y1, -0.36, { nu: 2, nv: 4, col: PANE, line: 0.04, use: 0 }), lattice(f, q, -0.3, 8, 6);
  }
  const e = top + 0.5, r = top + 5.2, q = (u: number, v: number, y: number) => at3(u, v, y), a = q(-46, -49.4, e), b = q(-46, -30.7, e), c = q(-25.1, -30.7, e), d = q(-25.1, -49.4, e), m = q(-37, -40, r), n = q(-34, -40, r);
  k.quad('metal', b, c, n, m, SHEET), k.quad('metal', d, a, m, n, SHEET), k.tri('metal', a, b, m, SHEET), k.tri('metal', c, d, n, SHEET);
  k.detail(() => { for (const [p, s] of [[a, m], [b, m], [c, n], [d, n], [m, n]] as [V3, V3][]) k.bar('metal', p, s, 0.3, 0.2, L(shade(TIN, 1.22))); for (const u of [-38, -33]) { const f = new Face(k, P(u - 0.6, -34.6), P(u + 0.6, -34.6)); f.box('metal', 0, 1.2, e + 1.4, e + 2.8, -2.4, 0, SHEET), f.plate('metal', Array.from({ length: 10 }, (_, i) => [0.6 + Math.cos(i * 0.628) * 0.4, e + 2.2 + Math.sin(i * 0.628) * 0.4] as V2), 0, 0.06, IRON); } });
}

/** What stands before it: beds behind a low wall, curved walls that lead to the steps, posts with chains along the pavement, lamps, pines, the stone with its name. */
export function bankFront(k: Kit) {
  const R = rng(1912), st = L(shade(COL, 0.98), 1.3, 0), soil = L(rgb(64, 54, 44));
  for (const s of [-1, 1]) {
    // the bed between porch and wing, its wall bent as on the plan
    const edge: V2[] = [[5.1, 4.1], [7, 4.05], [9.2, 4.4], [11.6, 5.2], [13.6, 6.6]].map(([a, b]) => P(s * a, b)), in0 = [P(s * 13.9, 0.35), P(s * 5.1, 0.35)];
    k.cap('conc', [...edge, ...in0], 0.95, soil);
    edge.slice(1).forEach((b, i) => { const a = edge[i], f = s > 0 ? new Face(k, a, b) : new Face(k, b, a); f.box('stone', 0, f.len, T(...a) - 0.5, 1.02, -0.34, 0, st, true); k.detail(() => { f.box('stone', -0.02, f.len + 0.02, 1.02, 1.12, -0.4, 0.05, L(shade(COL, 1.05))); for (let u = 0.4; u < f.len; u += 0.55) { const q = f.xz(u, -0.85); k.shrub(q[0], 0.9, q[1], 0.42, 300 + i * 20 + Math.round(u * 9) + s); } }); });
    k.detail(() => { for (let i = 0; i < 9; i++) { const q = P(s * (5.9 + i * 0.95), 1.3 + (i % 3) * 0.8); k.shrub(q[0], 0.9, q[1], 0.5 + 0.2 * R(), 900 + i + s * 50); } });
    const t = P(s * 10.6, 2.4); tree(k, t[0], 0.9, t[1], 6.6, 40 + s, 2.3, 3);
    // the long curved wall from the steps to the corner of the wing
    const arc: V2[] = Array.from({ length: 11 }, (_, i) => { const a = i / 10; return P(s * (4.9 + 8.6 * a), 9.4 - 1.1 * Math.sin(a * Math.PI) + 1.4 * a); });
    arc.slice(1).forEach((b, i) => { const a = arc[i], f = s > 0 ? new Face(k, a, b) : new Face(k, b, a); f.box('stone', -0.02, f.len + 0.02, T(...a) - 0.3, T(...a) + 0.52 - i * 0.02, -0.3, 0.1, L(shade(COL, 1.02), 1.2, 0), true); });
    // posts with chains before the wing and round the tower, the hedge behind them
    const P0: V2[] = [[14.6, 11.3], [17.3, 11.4], [20, 11.4], [22.7, 11.2], [25.3, 10.5], [27.8, 9.6], [30.2, 8.3], [32.2, 6.5], [33.6, 4.2], ...(s < 0 ? [[34.4, 1.6], [34.6, -1.2], [34.6, -4.2]] as V2[] : [])].map(([a, b]) => P(s * a, b) as V2);
    P0.forEach((p, i) => {
      const y = T(...p), h = 0.82;
      block(k, 'stone', p[0], y - 0.3, p[1], 0.3, 0.26, 0.55, YAW, st), block(k, 'stone', p[0], y + 0.25, p[1], 0.22, 0.17, h - 0.35, YAW, st), block(k, 'stone', p[0], y + h - 0.1, p[1], 0.2, 0.06, 0.2, YAW, st);
      const q = P0[i + 1]; if (!q) return;
      k.detail(() => { for (let j = 0; j < 8; j++) { const c = (t: number): V3 => [p[0] + (q[0] - p[0]) * t, y + (T(...q) - y) * t + 0.62 - 0.9 * t * (1 - t), p[1] + (q[1] - p[1]) * t]; k.bar('metal', c(j / 8), c((j + 1) / 8), 0.045, 0.045, IRON); } for (let j = 0; j < 5; j++) { const c: V2 = [p[0] + (q[0] - p[0]) * (j + 0.5) / 5 - OUT[0] * 1.1, p[1] + (q[1] - p[1]) * (j + 0.5) / 5 - OUT[1] * 1.1]; k.shrub(c[0], T(...c) - 0.05, c[1], 0.52, 1500 + i * 10 + j + s * 200); } });
    });
    // a lamp with two lanterns
    const l = P(s * 15.7, 9.6), y = T(...l); k.detail(() => { lathe(k, 'metal', l[0], y, l[1], [[0.2, 0], [0.2, 0.3], [0.1, 0.45], [0.07, 0.8], [0.05, 4.2], [0.08, 4.3], [0.001, 4.7]], IRON, 8); for (const e of [-1, 1]) { const c: V3 = [l[0] + ALONG[0] * e * 0.55, y + 3.85, l[1] + ALONG[1] * e * 0.55]; limb(k, 'metal', [[l[0], y + 3.7, l[1]], [l[0] + ALONG[0] * e * 0.3, y + 4.3, l[1] + ALONG[1] * e * 0.3], [c[0], c[1] + 0.3, c[2]]], [0.03, 0.03, 0.03], IRON, 5), k.tube('lamp', c[0], c[2], 0.13, c[1], c[1] + 0.28, { col: LAMP }, 8), lathe(k, 'metal', c[0], c[1] + 0.26, c[2], [[0.18, 0], [0.05, 0.14], [0.001, 0.2]], IRON, 8); } });
  }
  // the two old pines before the left wing, the hall's stone, a case with the plan of the site
  for (const [u, v, h, i] of [[-24.4, 9.4, 11.6, 4], [-17.9, 9.5, 12.2, 9]]) { const p = P(u, v); k.pine(p[0], T(...p), p[1], h, i); }
  const g = new Face(k, P(-11.6, 6.9), P(-7.2, 6.9)), y = T(...P(-9.4, 6.9)); g.box('stone', 0, 4.4, y - 0.3, y + 1, -0.5, 0, L(rgb(176, 172, 162), 0, 0), true), g.letters('sogong_boksign', 2.2, y + 0.36, 0.3, { col: rgb(52, 50, 46), d: 0.005, t: 0.02, day: 0, night: 0.4 });
  const b = new Face(k, P(-28.6, 9.1), P(-26.7, 9.1)), z = T(...P(-27.6, 9.1)); k.detail(() => { for (const u of [0.1, 1.72]) b.box('metal', u, u + 0.08, z, z + 1.9, -0.05, 0.05, IRON, true); b.box('metal', 0, 1.9, z + 0.75, z + 1.9, -0.06, 0.08, L(rgb(40, 84, 66)), true), b.rect('face', 0.12, 1.78, z + 0.86, z + 1.8, 0.085, { col: rgb(150, 176, 160), aux: [0.05, 0.3, 0] }), b.rect('metal', 0.3, 1, z + 1, z + 1.5, 0.09, L(rgb(70, 110, 120))); });
  const e = new Face(k, P(16.4, 9.2), P(18.6, 9.2)); bench(k, e, 0, 2, 0, T(...e.a));
}
