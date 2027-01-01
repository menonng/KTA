// The finance centre: three towers cut like crystals, the black hotel between them, two glass gates to the mall below.
import { Face, rgb, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { cutBlock, isLid, lattice, lid, net, slice, type Slice } from './crystal';
import { cap3, DARK, L, Plan, roofKit, STEEL } from './parts';
import { bed, bench, bollards, camera, canopy, crane, facetRibs, hall, paving, wedge } from './street';

const ICE = rgb(178, 192, 203), GRANITE = rgb(182, 178, 172), GLOW = rgb(212, 202, 184);

/** How a tower's foot is used on one of its sides. */
interface Side {
  /** The way in with its canopy, desk, lifts. */
  main?: boolean;
  seed: number;
  out?: number;
}
/**
 * The foot: piers of pale granite in courses, bars of the curtain wall running down over them, between them a tall hall behind
 * clear glass held by steel points, over it dark openings with blades.
 */
function foot(f: Face, h: number, o: Side, bay = 8.4) {
  const k = f.k, n = Math.max(1, Math.round(f.len / bay)), w = f.len / n, p = Math.min(1.9, w * 0.24), s = L(GRANITE, 1.2, 0.8), HALL = 6.3, UP = 7.1;
  f.box('stone', 0, f.len, h - 1.1, h, -0.5, 0.05, s), f.box('stone', 0, f.len, HALL, UP, -0.5, 0.05, s);
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - p / 2), Math.min(f.len, i * w + p / 2), 0, h - 1.1, -0.5, 0.16, s);
  f.rect('metal', 0, f.len, UP, h - 1.1, -0.48, L(rgb(34, 37, 40)));
  const P = L(rgb(188, 192, 192));
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const a = i * w + p / 2, b = (i + 1) * w - p / 2, m = Math.round((h - 1.1 - UP) / 0.3);
      // blades in the openings, a post between every pair of fields, a sill
      for (let j = 0; j < m; j++) { const y = UP + 0.08 + j * 0.3; k.quad('metal', f.at(a, y, -0.1), f.at(b, y, -0.1), f.at(b, y + 0.2, -0.34), f.at(a, y + 0.2, -0.34), L(rgb(84, 88, 90))); }
      for (let u = a; u <= b + 0.01; u += (b - a) / 4) f.box('metal', u - 0.04, u + 0.04, UP, h - 1.1, -0.4, -0.04, L(rgb(66, 70, 72)));
      f.box('stone', a - 0.02, b + 0.02, UP - 0.06, UP + 0.05, -0.4, 0.14, L(shade(GRANITE, 1.06)));
    }
    for (let i = 0; i <= n; i++) for (const e of [-0.66, -0.22, 0.22, 0.66]) { const u = i * w + e * (p / 1.9); if (u > 0.1 && u < f.len - 0.1) f.box('metal', u - 0.035, u + 0.035, 0.9, h + 0.1, 0.16, 0.3, P); }
    f.box('metal', 0, f.len, h - 0.06, h + 0.06, 0, 0.3, P);
    f.wash(0.2, f.len - 0.2, UP - 0.1, 0.3, 0.2, rgb(60, 52, 40));
  });
  if (f.len < 12) {
    f.glass(p / 2, f.len - p / 2, 0.08, HALL, -0.42, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(84, 98, 104), use: 3 });
    return;
  }
  const mid = (Math.floor(n / 2) + 0.5) * w, seats: number[] = [];
  for (let i = 0; i < n; i++) if (Math.abs((i + 0.5) * w - mid) > w * 0.9 && (i + o.seed) % 2) seats.push((i + 0.5) * w);
  hall(f, p / 2, f.len - p / 2, 0.06, HALL, { d: -0.42, deep: 8.4, open: [f.len > 24, f.len > 24], floor: rgb(150, 145, 136), wall: rgb(156, 150, 140), ceil: rgb(140, 92, 54), lights: 'zigzag', col: rgb(112, 118, 120), pane: 2.1, bars: [4.5], turn: [mid - 1.25], doors: [mid + 1.5], seed: o.seed, people: o.main ? 6 : 3, desk: o.main ? undefined : NaN, lifts: o.main ? 4 : 0, gates: o.main ? 6 : 0, seats: seats.slice(0, 2), screen: o.main ? ['yfc_screen', f.len * 0.28] : undefined, mirror: 1.3 });
  k.detail(() => {
    // points of steel where four panes meet, and the rods behind them
    for (let u = p; u < f.len - p; u += 2.1) for (const y of [2.68, 4.56]) f.box('metal', u - 0.08, u + 0.08, y - 0.03, y + 0.03, -0.38, -0.28, L(rgb(190, 194, 196)), true);
    camera(f, mid - w / 2 + 0.1, 4, 0.16), camera(f, mid + w / 2 - 0.1, 4, 0.16);
    f.box('metal', w * 0.5 - 0.3, w * 0.5 + 0.3, 0.1, 0.5, -0.36, -0.3, L(rgb(120, 124, 124), 0, 0.05));
  });
  if (o.out) {
    canopy(f, mid - w * 0.62, mid + w * 0.62, 4.1, o.out, rgb(150, 154, 156), { d: 0.16 });
    k.detail(() => { f.letters('yeouido_yfc', mid, 4.13, 0.24, { col: rgb(226, 226, 220), d: 0.17 + o.out!, t: 0.05, night: 1.4, day: 0.1 }); for (let e = 0.5; e < o.out! - 0.2; e += 0.3) f.box('metal', mid - w * 0.6, mid + w * 0.6, 4.02, 4.1, 0.16 + e, 0.2 + e, L(rgb(120, 124, 126))); });
  }
}
/** Stone slabs, beds and seats before a front; `out` deep, the way in left free. */
function apron(f: Face, out: number, o: { seed: number; beds: V2[]; pines?: number[] }) {
  const k = f.k, at = (u: number, d: number) => f.xz(u, d), rect = (a: number, b: number, c: number, d: number): V2[] => [at(a, c), at(a, d), at(b, d), at(b, c)], lines: [V2, V2][] = [];
  for (let u = 2.1; u < f.len; u += 4.2) lines.push([at(u, 0.2), at(u, out)]);
  paving(k, rect(0, f.len, -0.5, out), rgb(134, 131, 127), 0.6, { lines, col: rgb(170, 166, 160), w: 0.24 });
  o.beds.forEach(([a, b], i) => bed(k, rect(a, b, 0.75, 2.3), { seed: o.seed + i * 5, h: 0.42, pines: o.pines ?? [3.6], dense: 1.5, col: rgb(150, 147, 142) }));
  k.detail(() => {
    o.beds.forEach(([a, b]) => { if (out > 3.4 && b - a > 5) bench(k, at((a + b) / 2 - 1.1, 2.8), at((a + b) / 2 + 1.1, 2.8), { wood: true, w: 0.44 }); });
    if (out > 4) bollards(k, at(f.len * 0.3, out - 0.4), at(f.len * 0.7, out - 0.4), 7, 0.08, 0.8, true);
  });
}

interface Tower {
  ring: V2[];
  H: number;
  foot: number;
  /** Panes: across, up. */
  w: number;
  h: number;
  cuts: Slice[];
  tubes: number;
  side: (f: Face) => Side;
}
function tower(k: Kit, t: Tower) {
  const F = cutBlock(t.ring, t.foot, t.H, t.cuts), pale = L(rgb(190, 198, 202)), edge = L(rgb(198, 204, 206));
  for (const f of F) {
    if (isLid(f)) { lid(k, { ...f, pts: f.pts.map((p) => [p[0], p[1] - 0.9, p[2]] as V3) }); continue; }
    const cut = f.of >= 0;
    net(k, f, t.w, t.h, { col: cut ? shade(ICE, 0.86) : ICE, line: 0.032, dark: false }, t.foot);
    if (cut && t.tubes) lattice(k, f, t.tubes, 0.34, GLOW, 1.0);
    // fins up every joint, two lines at each floor: they stand out of the glass and shade it
    k.detail(() => {
      facetRibs(k, f, t.w, t.h, t.foot, { up: [0.06, cut ? 0.1 : 0.17], along: [0.07, 0.07], l: pale, la: L(rgb(150, 160, 166)) });
      facetRibs(k, f, 1e6, t.h * 2, t.foot + 0.42, { along: [0.05, 0.12], la: pale });
    });
    // a bright line down every edge between two faces
    f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length]; if (Math.abs(p[1] - q[1]) > 3) k.bar('metal', p, q, 0.2, 0.2, edge); });
  }
  // the lid's rim, a rail behind it
  const top = F.find(isLid)!;
  if (top) top.pts.forEach((p, i) => { const q = top.pts[(i + 1) % top.pts.length]; k.bar('metal', p, q, 0.35, 0.5, L(rgb(176, 184, 188))); k.detail(() => k.bar('metal', [p[0], p[1] + 0.75, p[2]], [q[0], q[1] + 0.75, q[2]], 0.05, 0.05, L(STEEL))); });
  const faces = k.faces(t.ring);
  for (const f of faces) foot(f, t.foot, t.side(f));
  return faces;
}
/** The face that looks most along (x, z). */
const facing = (F: Face[], x: number, z: number) => F.filter((f) => f.len > 12).sort((a, b) => b.n[0] * x + b.n[1] * z - a.n[0] * x - a.n[1] * z)[0];

/**
 * The tallest: 283 m (the map's row for it), 66 x 39 m. Read off a photograph from the park (camera solved in plan from
 * the three towers' edges): the slice at its north corner starts 99 m up and is 21.6 m wide along the front at the top.
 */
export function ifc3(k: Kit) {
  const N: V2 = [51.9, 3527.8], W: V2 = [-0.25, 3568.75], E: V2 = [75.8, 3558.6], H = 283, foot = 15;
  const on = (a: V2, b: V2, m: number, y: number): V3 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * m) / l, y, a[1] + ((b[1] - a[1]) * m) / l];
  };
  const F = tower(k, {
    ring: [W, N, E, [27.3, 3596.65], [21.15, 3595.9]], H, foot, w: 1.55, h: 2.1, tubes: 4, cuts: [slice([N[0], 99, N[1]], on(N, W, 21.6, H), on(N, E, 12, H), [N[0], H, N[1]])],
    side: (f) => ({ main: f.n[1] < -0.5 && f.n[0] < 0, seed: f.len > 50 ? (f.n[1] < 0 ? 3 : 4) : 6, out: f.len > 50 ? 4.2 : 0 }),
  });
  // the landing deck: a ring of steel on a cone of struts
  const p = new Plan(k, W, N), c = p.xz(24, 20), y = H + 7;
  roofKit(p, 6, 40, 6, 34, H - 0.9, 4);
  k.tube('metal', c[0], c[1], 9.6, y, y + 0.5, L(rgb(140, 144, 146)), 28);
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 9.6 * Math.cos((i / 28) * 6.2832), c[1] + 9.6 * Math.sin((i / 28) * 6.2832)] as V2), y, L(rgb(96, 100, 102)), true);
  const deck = (r0: number, r1: number, h: number, col: RGB) => { for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, b = ((i + 1) / 28) * 6.2832, P = (r: number, e: number): V3 => [c[0] + r * Math.cos(e), h, c[1] + r * Math.sin(e)]; cap3(k, 'metal', [P(r0, a), P(r1, a), P(r1, b), P(r0, b)], [0, 1, 0], L(col)); } };
  deck(0, 9.6, y + 0.5, rgb(92, 98, 96));
  k.detail(() => {
    deck(6.4, 6.9, y + 0.515, rgb(196, 190, 150));
    for (const e of [-1.5, 1.5]) k.bar('metal', p.p(24 + e, y + 0.53, 17.6), p.p(24 + e, y + 0.53, 22.4), 0.55, 0.02, L(rgb(200, 200, 192)));
    k.bar('metal', p.p(22.5, y + 0.53, 20), p.p(25.5, y + 0.53, 20), 0.55, 0.02, L(rgb(200, 200, 192)));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832, b = ((i + 1) / 14) * 6.2832;
      k.bar('metal', [c[0] + 5.5 * Math.cos(a), H - 0.9, c[1] + 5.5 * Math.sin(a)], [c[0] + 9 * Math.cos(b), y, c[1] + 9 * Math.sin(b)], 0.22, 0.22, L(STEEL));
      k.bar('metal', [c[0] + 5.5 * Math.cos(b), H - 0.9, c[1] + 5.5 * Math.sin(b)], [c[0] + 9 * Math.cos(a), y, c[1] + 9 * Math.sin(a)], 0.22, 0.22, L(STEEL));
      for (const [r, h] of [[10.6, 0.4], [10.1, 0.2]]) k.bar('metal', [c[0] + r * Math.cos(a), y + h, c[1] + r * Math.sin(a)], [c[0] + r * Math.cos(b), y + h, c[1] + r * Math.sin(b)], 0.12, 0.12, L(STEEL));
      k.bar('metal', [c[0] + 9.6 * Math.cos(a), y + 0.25, c[1] + 9.6 * Math.sin(a)], [c[0] + 10.6 * Math.cos(a), y + 0.4, c[1] + 10.6 * Math.sin(a)], 0.08, 0.08, L(STEEL));
      if (i % 2) k.box('face', c[0] + 9.4 * Math.cos(a), y + 0.5, c[1] + 9.4 * Math.sin(a), 0.12, 0.16, 0.12, 0, { col: rgb(214, 190, 120), aux: [0.1, 1.8, 0] });
    }
    const g = p.xz(50, 30); crane(k, g[0], H - 0.9, g[1], [-p.t[1], p.t[0]], 11.5, 9);
  });
  const a = facing(F, -0.6, -0.8), b = facing(F, 0.6, 0.8);
  apron(a, 6.5, { seed: 61, beds: [[3, 15], [17.5, 26.5], [43, 52], [54, 64]], pines: [3.8, 3.2] }), apron(b, 6.5, { seed: 77, beds: [[3, 13], [b.len - 13, b.len - 3]], pines: [3.8, 3.4] });
  wedge(k, p.xz(-4, 3), p.xz(-9.4, 3), 'yeouido_yfc3');
}

/** 185 m, 32 storeys: its north corner sliced from 108 m up until next to nothing of the front is left; the south corner less. */
export function ifc1(k: Kit) {
  const p = new Plan(k, [20.95, 3451.9], [42.9, 3434.9]), H = 185;
  // (u along the front from its west corner, v into the block: 31 x 57 m before the slices)
  const U = 31.4, V = 53.6, P = (u: number, y: number, v: number) => p.p(u, y, v);
  const F = tower(k, {
    ring: [p.xz(0, 0), p.xz(U, 0), p.xz(U, V), p.xz(0, V)], H, foot: 13.8, w: 1.5, h: 2.1, tubes: 5,
    cuts: [slice(P(U, 108, 0), P(1.6, H, 0), P(U, H, 17), P(U, H, 0)), slice(P(0, 80, V), P(0, H, 44), P(13, H, V), P(0, H, V))],
    side: (f) => ({ main: f.n[0] < 0 && f.n[1] > 0, seed: f.len > 40 ? (f.n[0] < 0 ? 5 : 8) : 9, out: f.len < 40 && f.n[1] > 0 ? 0 : 3.6 }),
  });
  roofKit(p, 6, 26, 20, 40, H - 0.9, 6);
  const g = p.xz(24, 46); k.detail(() => crane(k, g[0], H - 0.9, g[1], [p.t[0], p.t[1]], 9.4, 7));
  const front = facing(F, -0.6, -0.8), west = facing(F, -0.8, 0.6), east = facing(F, 0.8, -0.6);
  apron(front, 4.8, { seed: 91, beds: [[1.5, 9], [22.4, 30]] }), apron(west, 5.5, { seed: 97, beds: [[2, 12], [14, 23], [35.4, 42], [44, 52]], pines: [3.6, 3] }), apron(east, 4, { seed: 103, beds: [[2, 14], [38, 50]], pines: [3.6, 4.2] });
  wedge(k, p.xz(-3, 2.4), p.xz(-8.4, 2.4), 'yeouido_yfc1');
}

/** 176 m, 29 storeys: sliced at its west and east corners; the map's outline is what is left at the top. */
export function ifc2(k: Kit) {
  const p = new Plan(k, [-93.57, 3539.83], [-62.25, 3515.6]), H = 176, U = 39.6, V = 60;
  const P = (u: number, y: number, v: number) => p.p(u, y, v);
  const F = tower(k, {
    ring: [p.xz(8, 0), p.xz(U, 0), p.xz(U, 52), p.xz(31, V), p.xz(0, V), p.xz(0, 8)], H, foot: 13.8, w: 1.5, h: 2.1, tubes: 4,
    cuts: [slice(P(4, 75, 4), P(U - 10, H, 0), P(0, H, 25.9), P(0, H, 0)), slice(P(U - 4, 75, V - 4), P(U, H, 42.8), P(19.6, H, V), P(U, H, V))],
    side: (f) => ({ main: f.n[0] > 0 && f.n[1] < 0.5 && f.len > 40, seed: f.len > 40 ? (f.n[0] < 0 ? 12 : 15) : 18, out: f.len > 40 && f.n[0] > 0 ? 3.8 : f.n[1] < -0.5 ? 2.8 : 0 }),
  });
  roofKit(p, 10, 32, 18, 44, H - 0.9, 7);
  const g = p.xz(8, 50); k.detail(() => crane(k, g[0], H - 0.9, g[1], [-p.t[0], -p.t[1]], 10.4, 8));
  const front = facing(F, -0.6, -0.8), east = facing(F, 0.8, -0.6);
  apron(front, 3.2, { seed: 111, beds: [[1.5, 9], [front.len - 9, front.len - 1.5]] }), apron(east, 5.5, { seed: 117, beds: [[2, 12], [14, 20.5], [32, 40], [42, 50]], pines: [3.6, 3] });
  wedge(k, p.xz(U + 8, 3), p.xz(U + 2.6, 3), 'yeouido_yfc2');
}

/** The hotel: a black slab of 38 storeys, 199 m at its east end, its top falling 14 m to the west; paler windows in rows. */
export function blackHotel(k: Kit) {
  const ring: V2[] = [[103.8, 3490.05], [142.15, 3538.75], [107.2, 3567.35], [105.5, 3567.15], [67.5, 3518.9], [67.7, 3517.25]], H = 199;
  const F = cutBlock(ring, 13, H, [slice([142.15, H, 3538.75], [107.2, H, 3567.35], [103.8, H - 14, 3490.05], [67.5, H + 20, 3517])]);
  for (const f of F) {
    if (isLid(f)) lid(k, { ...f, pts: f.pts.map((p) => [p[0], p[1] - 0.8, p[2]] as V3) });
    else {
      net(k, f, 3.05, 3.55, { col: rgb(62, 67, 76), line: 0.62, use: 1 }, 13);
      // the dark bars stand out of the glass: a broad one at every floor, a slim one at every joint
      k.detail(() => facetRibs(k, f, 3.05, 3.55, 13, { up: [0.16, 0.16], along: [0.5, 0.1], l: L(rgb(36, 38, 43)), la: L(rgb(42, 45, 50)) }));
    }
  }
  const top = F.find(isLid)!;
  top.pts.forEach((p, i) => k.bar('metal', p, top.pts[(i + 1) % top.pts.length], 0.4, 0.8, L(rgb(52, 55, 60))));
  k.detail(() => top.pts.forEach((p, i) => { const q = top.pts[(i + 1) % top.pts.length]; for (const e of [0.7, 1.15]) k.bar('metal', [p[0], p[1] + e, p[2]], [q[0], q[1] + e, q[2]], 0.05, 0.05, L(STEEL)); }));
  for (const f of k.faces(ring)) {
    if (f.len < 5) {
      f.rect('stone', 0, f.len, 0, 13, 0, L(rgb(120, 118, 116), 1.2, 0.8));
      continue;
    }
    f.box('stone', 0, f.len, 11.6, 13, -0.4, 0.06, L(rgb(120, 118, 116), 1.4, 0.7));
    const n = Math.max(2, Math.round(f.len / 7)), w = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.7), Math.min(f.len, i * w + 0.7), 0, 11.6, -0.4, 0.1, L(rgb(120, 118, 116), 1.4, 0.9));
const long = f.len > 40, street = long && f.n[0] > 0, m = (Math.floor(n / 2) + 0.5) * w;
    hall(f, 0.7, f.len - 0.7, 0.06, 6, { d: -0.36, deep: 8, open: [true, true], floor: rgb(112, 104, 96), wall: rgb(116, 92, 70), ceil: rgb(92, 78, 66), lights: 'discs', col: DARK, pane: 2.2, bars: [3.8], turn: long ? [m - 1.3] : [], doors: [m + 1.4], seed: street ? 21 : long ? 22 : 23, people: street ? 6 : 3, desk: street ? m + 9 : NaN, lifts: street ? 4 : 0, gates: 0, seats: long ? [m - 12, m - 6.5, m + 17] : [m - 9], mirror: 1.2 });
    k.detail(() => {
      for (let i = 0; i <= n; i++) { const a = Math.max(0, i * w - 0.7), b = Math.min(f.len, i * w + 0.7); f.box('stone', a - 0.04, b + 0.04, 0, 0.3, -0.4, 0.2, L(rgb(74, 72, 72), 1, 0)); f.box('metal', (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, 3.5, 4.3, 0.1, 0.26, L(rgb(92, 78, 54))); f.rect('lamp', (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 3.56, 4.24, 0.27, L(rgb(255, 226, 184))); f.wash(a, b, 4.3, 9.5, 0.12, rgb(120, 96, 64)); f.wash(a, b, 3.5, 0.3, 0.12, rgb(120, 96, 64)); }
      for (let u = 0.7; u < f.len - 0.6; u += 1.75) f.box('metal', u - 0.04, u + 0.04, 6.5, 11.6, -0.36, -0.16, L(rgb(72, 76, 80)));
      f.box('metal', 0.7, f.len - 0.7, 9, 9.14, -0.36, -0.12, L(rgb(72, 76, 80)));
      camera(f, m - 4, 5.6, 0.12), camera(f, m + 4, 5.6, 0.12);
    });
    f.box('metal', 0, f.len, 6, 6.5, -0.38, 0, L(DARK));
    f.glass(0.7, f.len - 0.7, 6.5, 11.6, -0.36, { nu: Math.round(f.len / 1.75), nv: 2, col: rgb(70, 78, 84), use: 3 });
    // the band of the top restaurant, and the name over it on the two long walls
    if (f.len > 40) {
      const y = 172;
      f.box('metal', 1, f.len - 1, y - 0.6, y + 5.4, 0, 0.12, L(rgb(40, 43, 48), 3, 0));
      f.glass(2, f.len - 2, y, y + 4.8, 0.14, { nu: Math.round(f.len / 4.6), nv: 1, col: rgb(150, 122, 84), line: 0.5, use: 3 });
      const east = f.n[0] > 0, m = east ? f.len - 13.5 : 13.5;
      f.letters('yeouido_hotel', m, H - 14, 3.6, { col: rgb(206, 208, 208), d: 0.2, t: 0.3, night: 1.4, track: 0.06 });
    }
canopy(f, m - 7, m + 7, 4.9, long ? 5 : 2.4, rgb(70, 72, 76), { d: 0.1, t: 0.4, ties: 4 });
    if (long) {
      f.letters('yeouido_hotel', m, 4.95, 0.32, { col: rgb(214, 206, 188), d: 5.12, t: 0.05, night: 1.5, day: 0.1 });
      apron(f, 6, { seed: street ? 301 : 317, beds: [[2, m - 9], [m + 9, f.len - 2]], pines: [3.8, 3.2, 3.5] });
      k.detail(() => { for (const e of [-3.2, -2.6, 2.8, 3.4]) { const c = f.xz(m + e, 1); k.tube('stone', c[0], c[1], 0.34, 0, 0.6, L(rgb(62, 60, 60), 0.5, 0), 14), k.shrub(c[0], 0.55, c[1], 0.46, Math.round(e * 9) + 40); } });
    }
  }
  const p = new Plan(k, [67.5, 3518.9], [103.8, 3490.05]);
  roofKit(p, 10, 36, 14, 44, H - 13, 12, rgb(90, 94, 98));
  const g = p.xz(30, 50); k.detail(() => crane(k, g[0], H - 11, g[1], [p.t[0], p.t[1]], 18, 12, rgb(96, 100, 104)));
}
