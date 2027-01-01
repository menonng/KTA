// 신문로: 서울역사박물관, a low house of dark red steel frames and granite panels with vaulted skylights, and the court before it: the clock pillar,
// the old tram, the bridge of the palace, a pagoda and other stones, pines (docs/districts/gwanghwamun.md section 9).
import { Face, rgb, rng, type Kit, type Look, type V2, type V3 } from '../../kit';
import { tree } from '../yeouido/blocks';
import { DARK, L, Plan, STEEL } from '../yeouido/parts';
import { bed, bench, camera, hall, post } from '../yeouido/street';
import { downlights, drape, green, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { HISTORY_ON } from './pavements';

const RED = L(rgb(86, 38, 36)), PANEL = rgb(166, 156, 144), SLATE = rgb(78, 92, 96), GREY = rgb(168, 162, 150);
/** The map's outline, from the north-west corner round by the east (the front) to the court on the west side. */
const R0: V2[] = [[3967.1, -1525.7], [3967.3, -1513.5], [3974.4, -1513.7], [3974.6, -1501.8], [3981.6, -1501.7], [3981.7, -1489.8], [3995.9, -1489.8], [3996, -1477.5], [4003.2, -1477.5], [4003.2, -1441.5], [3996.1, -1441.5], [3996.1, -1429.8], [4003.1, -1429.8], [4003.1, -1417.5], [3996.1, -1417.5], [3996.1, -1405.5], [3989, -1405.5], [3988.8, -1393.6], [3945.2, -1393.7], [3945.1, -1405.7], [3937.9, -1405.8], [3937.8, -1417.6], [3931, -1417.6], [3930.8, -1429.4], [3923.7, -1429.5], [3923.6, -1441.9], [3959.7, -1442], [3959.5, -1477.3], [3916.5, -1477.4], [3916.7, -1489.3], [3909.4, -1489.3], [3909.2, -1525.8]];

export function historyMuseum(k: Kit) {
  const H = 14.9, M = 8.3, land = landOf('history', HISTORY_ON), S = L(PANEL, 1.5, 0.95);
  k.faces(R0).forEach((f) => {
    const a = f.a, b = f.b, front = Math.abs(a[0] - 4003.2) < 0.5 && Math.abs(b[0] - 4003.2) < 0.5 && f.len > 30;
    const n = Math.max(1, Math.round(f.len / 7.2)), w = f.len / n;
    if (front) return frontOf(k, f, H, M);
    // the frame: posts, three rails, panels between, a window under the eaves in every other field
    f.rect('stone', 0, f.len, -3, H - 0.6, -0.22, S);
    for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.25, Math.max(0.25, i * w)); f.box('metal', u - 0.25, u + 0.25, -3, H, -0.2, 0.06, RED); }
    for (const y of [-0.1, M, H - 0.62]) f.box('metal', 0, f.len, y, y + 0.6, -0.2, 0.1, RED);
    for (let i = 0; i < n; i++) {
      const c = i * w + 0.45, e = (i + 1) * w - 0.45, m = f.xz(f.len / 2), north = m[1] < -1500;
      if (f.len > 5) f.glass(c + 0.5, e - 0.5, M + 1.5, H - 1.3, -0.18, { nu: 4, nv: 2, col: SLATE, line: 0.06, dark: false }), k.detail(() => f.frame({ u0: c + 0.5, u1: e - 0.5, y0: M + 1.5, y1: H - 1.3 }, -0.18, 0.1, 0.14, L(rgb(132, 138, 136))));
      if (i % 3 === 1 || (north && i % 2)) f.glass(c, e, 0.6, 3.6, -0.18, { nu: 3, nv: 1, col: SLATE, line: 0.05 }), k.detail(() => { f.frame({ u0: c, u1: e, y0: 0.6, y1: 3.6 }, -0.18, 0.1, 0.14, L(DARK)); f.wash(c, e, 0.1, 5, -0.15, rgb(46, 40, 30)); });
      k.detail(() => { for (const y of [M - 0.5, H - 1]) f.box('metal', i * w + 0.1, i * w + 0.18, y, y + 0.1, 0.06, 0.1, L(rgb(140, 120, 112))); });
    }
    k.detail(() => { if (f.len > 10) camera(f, 1, M - 0.6, 0.06); f.box('metal', f.len * 0.5 + 0.3, f.len * 0.5 + 0.42, -2, H - 0.7, -0.1, 0.06, L(rgb(96, 84, 80))); });
  });
  k.roof('metal', R0, H, 0.8, 0.5, RED, L(rgb(120, 120, 114), 1.2, 1.2));
  // ---- the skylights: rows of vaults ten metres long across the house, glass in steel with half-round ends
  const vault = (x0: number, x1: number, z: number, r: number) => {
    const N = 7, y = H - 0.5; k.block('stone', [[x0 - 0.3, z - r - 0.3], [x1 + 0.3, z - r - 0.3], [x1 + 0.3, z + r + 0.3], [x0 - 0.3, z + r + 0.3]], H - 0.9, y + 0.15, L(PANEL, 1, 0));
    const P = (x: number, i: number): V3 => { const a = (i / N) * Math.PI; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; }, l: Look = { col: rgb(92, 112, 108), aux: [0.05, 0.05, 0] }, nx = Math.round((x1 - x0) / 1.25);
    for (let i = 0; i < N; i++) k.quad('glass', P(x0, i), P(x1, i), P(x1, i + 1), P(x0, i + 1), l, [[0, i], [nx, i], [nx, i + 1], [0, i + 1]]);
    for (const [x, t] of [[x0, 1], [x1, -1]] as const) for (let i = 0; i < N; i++) { const c: V3 = [x, y, z]; t > 0 ? k.tri('metal', c, P(x, i), P(x, i + 1), L(rgb(128, 128, 122), 0, 0.3)) : k.tri('metal', c, P(x, i + 1), P(x, i), L(rgb(128, 128, 122), 0, 0.3)); }
    k.detail(() => { for (let j = 0; j <= nx; j++) for (let i = 0; i < N; i++) k.bar('metal', P(x0 + ((x1 - x0) * j) / nx, i), P(x0 + ((x1 - x0) * j) / nx, i + 1), 0.07, 0.07, L(rgb(112, 124, 122))); });
  };
  for (const [z, x0, x1] of [[-1519, 3912, 3964], [-1507.5, 3912, 3970], [-1495.6, 3912, 3978], [-1483.5, 3919, 3992], [-1435.7, 3926, 3992], [-1423.5, 3934, 3999], [-1411.5, 3941, 3992], [-1399.6, 3948, 3986]] as const) { const n = Math.round((x1 - x0) / 12); for (let i = 0; i < n; i++) vault(x0 + ((x1 - x0) * i) / n + 0.8, x0 + ((x1 - x0) * (i + 1)) / n - 0.8, z, 2.6); }
  for (const [x, z] of [[3966, -1471], [3966, -1459.5], [3966, -1448], [3983, -1471], [3983, -1459.5], [3983, -1448]]) vault(x - 3, x + 9, z, 2);
  for (let i = 0; i < 4; i++) vault(3998, 4001.8, -1473 + i * 9, 1.5);
  void land;
}
/** The front: three bays of twelve metres, a deep porch with the doors in the middle two thirds, a poster at each end, windows over a dark fascia. */
function frontOf(k: Kit, f: Face, H: number, M: number) {
  const S = L(PANEL, 1.5, 0.95), X = [0, 9.6, 13.6, 21.8, 27, 31.6, f.len], FL = 7.1;
  for (const u of X) f.box('metal', Math.max(0, u - 0.3), Math.min(f.len, u + 0.3), -1.4, H, -0.5, 0.12, RED);
  for (const y of [FL + 1.15, H - 0.62]) f.box('metal', 0, f.len, y, y + 0.6, -0.4, 0.16, RED);
  f.rect('metal', 9.9, 31.3, FL, FL + 1.15, 0, L(rgb(44, 46, 50), 3, 0)), f.rect('stone', 0, f.len, FL + 1.75, H - 0.6, -0.2, S);
  for (let i = 1; i < 5; i++) { const a = [0, 10.1, 15.4, 20.7, 26][i], h = { u0: a, u1: a + 4.7, y0: FL + 2.5, y1: H - 1.3 }; f.glass(h.u0, h.u1, h.y0, h.y1, -0.15, { nu: 4, nv: 3, col: rgb(86, 98, 104), line: 0.06, dark: false }), k.detail(() => f.frame(h, -0.15, 0.1, 0.16, L(rgb(140, 144, 142)))); }
  for (const u of [5, 31.9]) f.box('metal', u - 0.1, u + 0.1, FL + 1.75, H - 0.6, -0.2, 0.05, RED);
  // the posters, on panels that stand in the end bays
  f.rect('stone', 0, 9.6, -1.4, FL + 1.15, -0.2, S), f.rect('stone', 31.6, f.len, -1.4, FL + 1.15, -0.2, S);
  f.box('metal', 0.9, 9.2, 0.5, 7.4, -0.2, 0.06, L(rgb(46, 48, 52)), true), f.pic('gw_hist1', 1, 9.1, 0.6, 7.3, 0.07, 0.12, 0, 'sign'), f.box('metal', 31.9, 35.8, 0.9, 6.9, -0.2, 0.06, L(rgb(46, 48, 52)), true), f.pic('gw_hist2', 32, 35.7, 1, 6.8, 0.07, 0.12, 0, 'sign');
  // the porch: 3.6 m deep, its ceiling of pale strips, the hall behind the glass
  const b = f.part(9.6, 31.6, -3.6), W = b.len; hall(b, 0.1, W - 0.1, 0.03, FL - 0.3, { deep: 13, doors: [6.6, 10.8, 15], seed: 44, wall: rgb(196, 190, 178), floor: rgb(190, 186, 176), ceil: rgb(206, 204, 196), lights: 'discs', people: 4, seats: [3], desk: 17, lifts: 0, gates: 0, pane: 2, bars: [3.6] });
  k.quad('metal', f.at(9.6, FL, -3.6), f.at(31.6, FL, -3.6), f.at(31.6, FL, 0), f.at(9.6, FL, 0), L(rgb(150, 148, 142), 0.3, 0)), k.quad('stone', f.at(9.6, 0.02, 0.1), f.at(31.6, 0.02, 0.1), f.at(31.6, 0.02, -3.7), f.at(9.6, 0.02, -3.7), L(rgb(160, 156, 148), 0.9, 0.9));
  for (const [u, t] of [[9.6, 1], [31.6, -1]] as const) { const q: [V3, V3, V3, V3] = [f.at(u, 0, -3.6), f.at(u, 0, 0), f.at(u, FL, 0), f.at(u, FL, -3.6)]; t > 0 ? k.quad('stone', ...q, S) : k.quad('stone', q[1], q[0], q[3], q[2], S); }
  f.letters('gwanghwamun_hist', 24.5, FL + 0.32, 0.62, { col: rgb(214, 212, 206), d: 0.02, t: 0.08, night: 1.3 }), f.letters('gwanghwamun_histen', 15, FL + 0.4, 0.3, { col: rgb(196, 194, 188), d: 0.02, t: 0.04, night: 1 });
  downlights(f, 10, 31, -3.3, -0.3, FL, 8, 2, 0.1);
  k.detail(() => {
    for (const u of [12, 13.4, 19.6, 20.9, 26.2, 29.6]) { const q = f.xz(u, 0.9); k.tube('conc', q[0], q[1], 0.42, 0, 0.34, L(rgb(74, 66, 58)), 14), k.tube('conc', q[0], q[1], 0.5, 0.34, 0.5, L(rgb(84, 76, 66)), 14), k.shrub(q[0], 0.44, q[1], 0.42, Math.round(u * 8)); }
    const s = f.xz(22.6, -0.6); k.box('metal', s[0], 0, s[1], 0.05, 1.5, 0.5, 0, L(rgb(50, 52, 56))); for (const u of [10.4, 30.8]) camera(f, u, FL - 0.4, -0.3); f.wash(1, 9, 0.4, 7, 0.09, rgb(110, 104, 92)), f.wash(32, 35.7, 0.8, 6.8, 0.09, rgb(110, 104, 92));
  });
}

/** The court. Everything stands on the slope down to the street; the bridge lies over its pit's rim, for the land cannot be dug. */
export function historyCourt(k: Kit) {
  const land = landOf('history', HISTORY_ON), p = new Plan(k, [4003.2, -1478], [4003.2, -1408]), R = rng(23); // u south along the front, v to the west (out to the east is below 0)
  yard(p, 0, 52, -36, 0, land, GREY, { slab: 0.9, band: 7.2, bandCol: rgb(140, 108, 96), w: 0.5 }), green(p, 52, 70, -33, -1, land, 5, { shrubs: 14, col: rgb(112, 100, 62) }), green(p, -12, 0, -26, 0, land, 6, { shrubs: 26 });
  yard(p, 46, 49.4, -36, -6, land, rgb(146, 92, 76), { slab: 0.24, y: 0.07, m: 'brick' });
  const at = (u: number, v: number) => p.xz(u, v), G = L(rgb(178, 172, 160), 0.9, 0.45);
  drape(k, land, () => {
    // ---- the clock pillar: black stone with the name down both faces, a white cube of four clocks, in a bed of clipped yew
    const c = at(31, -28), b = p.rect(25.5, 36.5, -32, -24); bed(k, b, { h: 0.5, seed: 4, dense: 1.5, col: rgb(170, 166, 156) });
    k.box('stone', c[0], 0, c[1], 0.85, 7.4, 0.85, 0, L(rgb(34, 35, 38), 1.7, 1.85)), k.box('metal', c[0], 7.4, c[1], 0.92, 0.25, 0.92, 0, L(STEEL)), k.box('metal', c[0], 7.65, c[1], 0.98, 1.95, 0.98, 0, L(rgb(206, 206, 202)));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const f = new Face(k, [c[0] + dx * 0.99 - dz * 0.98, c[1] + dz * 0.99 + dx * 0.98], [c[0] + dx * 0.99 + dz * 0.98, c[1] + dz * 0.99 - dx * 0.98]), y = 8.62, disc = (r: number, d: number, l: Look, m: 'face' | 'metal' = 'face') => f.plate(m, Array.from({ length: 24 }, (_, i) => [0.98 + Math.cos((i / 24) * 6.2832) * r, y + Math.sin((i / 24) * 6.2832) * r] as V2), d, d + 0.01, l, l);
      disc(0.84, 0.02, L(rgb(60, 62, 66)), 'metal'), disc(0.78, 0.035, { col: rgb(206, 204, 196), aux: [0.08, 1, 0] });
      k.detail(() => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; f.wire('metal', [[0.98 + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6, 0.05], [0.98 + Math.cos(a) * 0.73, y + Math.sin(a) * 0.73, 0.05]], 0.05, L(DARK)); } f.wire('metal', [[0.98, y, 0.06], [0.98 - 0.38, y + 0.2, 0.06]], 0.06, L(DARK)), f.wire('metal', [[0.98, y, 0.06], [0.98 + 0.3, y + 0.52, 0.06]], 0.045, L(DARK)); });
      const g = new Face(k, [c[0] + dx * 0.86 - dz * 0.85, c[1] + dz * 0.86 + dx * 0.85], [c[0] + dx * 0.86 + dz * 0.85, c[1] + dz * 0.86 - dx * 0.85]); g.letters('gwanghwamun_hist', 0.85, 5.9, 0.62, { col: rgb(210, 208, 200), d: 0, t: 0.07, down: 1.28, night: 0.9 });
    }
    tram(k, at(61, -28.5), 1.35);
    // ---- the bridge of the palace: a humped deck of granite between rails of carved posts, three arches drawn on its flank over a pit's rim
    const bp = new Plan(k, at(11, -33), at(11, -15)), BL = 17.6, hump = (u: number) => 0.25 + 0.75 * Math.sin((Math.PI * u) / BL), BW = 4.6;
    for (let i = 0; i < 12; i++) { const u = (i * BL) / 12, e = ((i + 1) * BL) / 12; k.quad('stone', bp.p(u, hump(u), BW), bp.p(e, hump(e), BW), bp.p(e, hump(e), 0), bp.p(u, hump(u), 0), L(rgb(176, 170, 158), 0.8, 0.5)); for (const [v, t] of [[0, -1], [BW, 1]] as const) { const q: [V3, V3, V3, V3] = [bp.p(u, -0.4, v), bp.p(e, -0.4, v), bp.p(e, hump(e), v), bp.p(u, hump(u), v)]; t > 0 ? k.quad('stone', q[0], q[1], q[2], q[3], G) : k.quad('stone', q[1], q[0], q[3], q[2], G); } }
    for (const v of [0.2, BW - 0.2]) { for (let i = 0; i <= 8; i++) { const u = (i * (BL - 0.6)) / 8 + 0.3, q = bp.p(u, hump(u), v); k.box('stone', q[0], q[1] - 0.1, q[2], 0.15, 1.05, 0.15, bp.yaw, G), k.tube('stone', q[0], q[2], 0.17, q[1] + 0.95, q[1] + 1.14, G, 10), k.tube('stone', q[0], q[2], 0.1, q[1] + 1.14, q[1] + 1.32, G, 8); if (i < 8) { const w = u + (BL - 0.6) / 8, r = bp.p(w, hump(w), v); k.bar('stone', [q[0], q[1] + 0.82, q[2]], [r[0], r[1] + 0.82, r[2]], 0.16, 0.16, G), k.bar('stone', [q[0], q[1] + 0.3, q[2]], [r[0], r[1] + 0.3, r[2]], 0.12, 0.42, L(rgb(168, 162, 150))); k.detail(() => { const m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2 + 0.55, (q[2] + r[2]) / 2] as V3; k.box('stone', m[0], m[1], m[2], 0.16, 0.22, 0.1, bp.yaw, G); }); } } }
    k.detail(() => { for (const [v, t] of [[-0.01, -1], [BW + 0.01, 1]] as const) { const f = t > 0 ? new Face(k, bp.xz(0, v), bp.xz(BL, v)) : new Face(k, bp.xz(BL, v), bp.xz(0, v)); for (const m of [5.6, 8.8, 12]) f.plate('stone', Array.from({ length: 11 }, (_, i) => [m + Math.cos((i / 10) * Math.PI) * 1.05, -0.3 + Math.sin((i / 10) * Math.PI) * 0.95] as V2), 0, 0.01, L(rgb(44, 42, 40))); } });
    k.detail(() => { for (const v of [-3.2, BW + 3.2]) for (let i = 0; i < 9; i++) { const a = bp.p(2 + i * 1.7, 0, v); k.box('stone', a[0], -0.1, a[2], 0.8, 0.45, 0.22, bp.yaw, G); } for (const v of [-1.7, BW + 1.7]) { const f = bp.rect(2, 15.6, v - 1.4, v + 1.4); k.cap('stone', f, 0.07, L(rgb(70, 66, 60), 0.7, 0.4)); } });
    // ---- the stones: a pagoda of seven roofs in its iron fence, a lantern, three steles with tiled heads, boulders, a well's ring
    const pg = at(-7, -10); let y = 0; for (const [w, h] of [[1.7, 0.3], [1.35, 0.32], [1, 0.55]]) k.box('stone', pg[0], y, pg[1], w, h, w, 0, G), (y += h); for (let i = 0; i < 7; i++) { const w = 0.78 - i * 0.07; k.box('stone', pg[0], y, pg[1], w * 0.72, i ? 0.42 : 0.9, w * 0.72, 0, L(rgb(158, 148, 130))), (y += i ? 0.42 : 0.9); k.box('stone', pg[0], y, pg[1], w, 0.1, w, 0, G), k.box('stone', pg[0], y + 0.1, pg[1], w * 1.12, 0.1, w * 1.12, 0, G), (y += 0.2); } k.tube('stone', pg[0], pg[1], 0.2, y, y + 0.4, G, 10);
    k.detail(() => { for (let i = 0; i < 4; i++) { const a = i * 1.5708, e = a + 1.5708, q = (t: number, h: number): V3 => [pg[0] + Math.cos(t + 0.785) * 3.3, h, pg[1] + Math.sin(t + 0.785) * 3.3]; for (const h of [0.35, 0.95]) k.bar('metal', q(a, h), q(e, h), 0.05, 0.05, L(DARK)); for (let j = 0; j < 12; j++) { const s = q(a, 0), r = q(e, 0), t = j / 12; k.bar('metal', [s[0] + (r[0] - s[0]) * t, 0, s[2] + (r[2] - s[2]) * t], [s[0] + (r[0] - s[0]) * t, j % 6 ? 0.95 : 1.15, s[2] + (r[2] - s[2]) * t], j % 6 ? 0.025 : 0.08, j % 6 ? 0.025 : 0.08, L(DARK)); } } });
    const ln = at(58, -11); for (const [r, a, b2] of [[0.8, 0, 0.35], [0.32, 0.35, 1.7], [0.62, 1.7, 1.95], [0.42, 1.95, 2.7], [0.98, 2.7, 2.85], [0.5, 2.85, 3.1], [0.16, 3.1, 3.6]]) k.tube('stone', ln[0], ln[1], r, a, b2, G, 8);
    for (let i = 0; i < 3; i++) { const q = at(54 + i * 4.2, -3.4); k.box('stone', q[0], 0, q[1], 0.7, 0.5, 0.95, 0, G), k.box('stone', q[0], 0.5, q[1], 0.14, 2.1 - 0.15 * i, 0.48, 0, L(rgb(72, 76, 80))), k.box('stone', q[0], 2.6 - 0.15 * i, q[1], 0.42, 0.16, 0.82, 0, G), k.box('stone', q[0], 2.76 - 0.15 * i, q[1], 0.26, 0.2, 0.66, 0, G); k.detail(() => { const f = new Face(k, [q[0] + 0.145, q[1] + 0.45], [q[0] + 0.145, q[1] - 0.45]); for (let a = 0; a < 5; a++) for (let j = 0; j < 9; j++) f.rect('metal', 0.1 + a * 0.16, 0.19 + a * 0.16, 0.7 + j * 0.19, 0.82 + j * 0.19, 0.002, L(rgb(150, 148, 138))); }); }
    for (const [u, v, r] of [[21.5, -9, 1.1], [24.5, -8, 0.9], [18.8, -8.2, 0.8]]) { const q = at(u, v); k.block('stone', Array.from({ length: 9 }, (_, i) => [q[0] + Math.cos(i * 0.698) * r * (0.85 + 0.25 * R()), q[1] + Math.sin(i * 0.698) * r * 0.75 * (0.85 + 0.25 * R())] as V2), -0.2, r * 0.55, L(rgb(140, 134, 124))), k.block('stone', Array.from({ length: 8 }, (_, i) => [q[0] + Math.cos(i * 0.785) * r * 0.62, q[1] + Math.sin(i * 0.785) * r * 0.5] as V2), r * 0.55, r * 0.85, L(rgb(150, 144, 134))); }
    const wl = at(66, -14); k.tube('stone', wl[0], wl[1], 1.9, -0.1, 0.12, L(rgb(150, 142, 128), 0.5, 0), 20), k.tube('stone', wl[0], wl[1], 0.75, 0.12, 0.7, G, 16), k.tube('stone', wl[0], wl[1], 0.5, 0.7, 0.71, L(rgb(30, 30, 30)), 12);
    // ---- pines before the wings, bare-stemmed and bent; other trees along the street; rope posts round the grass, benches, boards, lamps with banners
    for (const [i, [u, v]] of [[38.5, -4], [41.5, -7], [44.4, -4.4], [-3, -6], [-8, -18], [-2.5, -17], [22, -4.5], [55, -18], [67.5, -7], [64, -21]].entries()) { const q = at(u, v); k.pine(q[0], 0.05, q[1], 6.5 + 2.4 * R(), 200 + i); }
    for (const [i, [u, v]] of [[2, -35], [16, -35.5], [42, -35.5], [51, -35], [-10, -8]].entries()) tree(k, ...at(u, v), 7.5 + 2 * R(), 210 + i);
    k.detail(() => {
      for (const u of [52.2, 69.8]) for (let v = -32; v < -1; v += 2.6) { const q = at(u, v); k.box('conc', q[0], 0, q[1], 0.09, 0.62, 0.09, 0, L(rgb(70, 54, 42))); if (v < -4) { const r = at(u, v + 2.6); k.bar('metal', [q[0], 0.5, q[1]], [(q[0] + r[0]) / 2, 0.38, (q[1] + r[1]) / 2], 0.02, 0.02, L(rgb(170, 166, 156))), k.bar('metal', [(q[0] + r[0]) / 2, 0.38, (q[1] + r[1]) / 2], [r[0], 0.5, r[1]], 0.02, 0.02, L(rgb(170, 166, 156))); } }
      for (const u of [14.5, 17.5]) bench(k, at(u, -11), at(u + 2, -11), { wood: true }); for (const v of [-20, -25]) bench(k, at(43, v), at(43, v - 2), { wood: true });
      for (const [u, v] of [[20, -18], [44.5, -14], [3, -24], [57, -23]]) { const q = at(u, v); post(k, q[0], q[1], 4.6, 1.57); const f = new Face(k, [q[0], q[1] - 0.1], [q[0], q[1] - 0.8]); for (const g of [f, new Face(k, f.b, f.a)]) g.pic('gw_hist2', 0, 0.7, 2.4, 4, 0.01, 0.05, 0, 'sign'); }
      for (const [u, v] of [[19, -20.5], [56, -16], [64.4, -12], [-3.6, -11]]) { const q = at(u, v), f = new Face(k, [q[0], q[1] + 0.8], [q[0], q[1] - 0.8]); k.quad('metal', f.at(0, 0.55, 0.5), f.at(1.6, 0.55, 0.5), f.at(1.6, 0.95, 0), f.at(0, 0.95, 0), L(rgb(56, 58, 62))), f.box('metal', 0, 1.6, 0, 0.9, -0.06, 0, L(rgb(50, 52, 56)), true); }
      // the red pillar of the way round the city's old walls
      const r = at(8, -5.6); k.box('metal', r[0], 0, r[1], 0.22, 2.3, 0.4, 0, L(rgb(140, 40, 36))), k.box('metal', r[0] + 0.03, 0.9, r[1], 0.22, 1.2, 0.32, 0, L(rgb(60, 60, 58)));
    });
  });
}

/** Tram 381: cream over dark green, its round nose, eleven windows a side, the trolley's pole, on two lengths of rail. */
function tram(k: Kit, c: V2, yaw: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), T = (u: number, v: number): V2 => [c[0] + u * C + v * S, c[1] - u * S + v * C], GREEN = L(rgb(36, 74, 66), 0, 0), CREAM = L(rgb(198, 184, 140)), LN = 6.4, W = 1.22;
  const out: V2[] = [T(-LN + 0.9, -W), T(LN - 0.9, -W), T(LN - 0.2, -W * 0.72), T(LN, -W * 0.3), T(LN, W * 0.3), T(LN - 0.2, W * 0.72), T(LN - 0.9, W), T(-LN + 0.9, W), T(-LN + 0.2, W * 0.72), T(-LN, W * 0.3), T(-LN, -W * 0.3), T(-LN + 0.2, -W * 0.72)];
  k.block('metal', out, 0.72, 1.7, GREEN, true);
  for (const f of k.faces(out)) {
    f.box('metal', 0, f.len, 1.66, 1.74, 0, 0.04, CREAM); const n = f.len > 6 ? 11 : 1, w = f.len / n, H = Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.1, u1: (i + 1) * w - 0.1, y0: 1.85, y1: 2.72 }));
    f.wall('metal', 0, f.len, 1.7, 3.05, H, CREAM); for (const h of H) f.reveal('metal', h, 0.06, CREAM), f.glass(h.u0, h.u1, h.y0, h.y1, -0.06, { nu: 1, nv: 1, col: rgb(40, 48, 50), line: 0.03, use: -1 });
    if (n > 1) k.detail(() => { for (const i of [0, 5, 10]) for (const s of [0.06, w - 0.06]) f.box('metal', i * w + s - 0.02, i * w + s + 0.02, 0.78, 3, 0, 0.03, L(rgb(120, 110, 84))); f.letters('gwanghwamun_381', f.len * 0.62, 1.1, 0.34, { col: rgb(200, 194, 176), d: 0, t: 0.015, night: 0.2 }); });
  }
  const roof = (r: number, y0: number, y1: number, l: Look) => k.block('metal', out.map((q) => [c[0] + (q[0] - c[0]) * r, c[1] + (q[1] - c[1]) * r] as V2), y0, y1, l, true);
  roof(1.03, 3.05, 3.14, L(rgb(70, 74, 74))), roof(0.96, 3.14, 3.28, L(rgb(84, 88, 88))), roof(0.72, 3.28, 3.5, L(rgb(84, 88, 88)));
  const e = T(0, 0), t = T(-4.6, 0); k.bar('metal', [e[0], 3.5, e[1]], [t[0], 5, t[1]], 0.05, 0.05, L(DARK));
  for (const u of [-3.1, 3.1]) { const q = T(u, 0); k.box('metal', q[0], 0.22, q[1], 1.5, 0.5, 0.86, yaw, L(rgb(44, 42, 40))); k.detail(() => { for (const a of [-1, 1]) for (const v of [-0.78, 0.78]) { const m = T(u + a * 0.95, v), r = 0.4; for (let i = 0; i < 12; i++) { const A = (i / 12) * 6.2832, B = ((i + 1) / 12) * 6.2832, P = (x: number): V3 => { const g = [Math.cos(x) * r, 0.45 + Math.sin(x) * r]; return [m[0] + g[0] * C, g[1], m[1] - g[0] * S]; }; k.bar('metal', P(A), P(B), 0.12, 0.08, L(rgb(70, 62, 56))), k.tri('metal', [m[0], 0.45, m[1]], P(A), P(B), L(rgb(56, 50, 46))), k.tri('metal', [m[0], 0.45, m[1]], P(B), P(A), L(rgb(56, 50, 46))); } } }); }
  for (const v of [-0.72, 0.72]) k.bar('metal', [T(-9, v)[0], 0.06, T(-9, v)[1]], [T(8, v)[0], 0.06, T(8, v)[1]], 0.07, 0.12, L(rgb(96, 78, 66)));
  k.detail(() => { for (const s of [1, -1]) { const q = T(s * (LN + 0.05), 0); k.tube('lamp', q[0], q[1], 0.14, 1.15, 1.4, L(rgb(226, 214, 180)), 10), k.box('metal', q[0], 0.3, q[1], 0.12, 0.3, 0.9, yaw, L(rgb(60, 56, 52))); const b = T(s * (LN + 0.02), 0), n: V2 = [C * s, -S * s], f = new Face(k, [b[0] - n[1] * 0.45, b[1] + n[0] * 0.45], [b[0] + n[1] * 0.45, b[1] - n[0] * 0.45]); f.box('metal', 0, 0.9, 2.78, 3.08, 0, 0.05, L(rgb(206, 200, 180))), f.letters('gwanghwamun_seodae', 0.45, 2.85, 0.16, { col: rgb(36, 34, 32), d: 0.05, t: 0.01, night: 0.3 }); } });
}
