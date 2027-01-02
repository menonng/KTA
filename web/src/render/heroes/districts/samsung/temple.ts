// 봉은사 (docs/districts/samsung.md 12): 대웅전 on its stone terrace with the pagoda before it, 법왕루 the long loft one walks under to reach the
// court, 판전 with its red gable boards, and 미륵대불, the standing Buddha of white granite 23 m high before a curved wall of small niches.
import { gabled, tiled, turned } from '../jongno/parts';
import { L, rgb, shade, slab, type Kit, type RGB, type V2, type V3 } from './parts';
import { Face } from '../../kit';

const RED = rgb(118, 54, 44), GREEN = rgb(72, 100, 88), OCHRE = rgb(168, 150, 116), TILE = rgb(72, 76, 80), GRANITE = rgb(176, 170, 158), WHITE = rgb(198, 196, 188);
interface Hall { x: number; z: number; yaw: number; hx: number; hz: number; base: number; post: number; bays: number; name?: string; open?: boolean; board?: boolean }
/** The body of a timber hall: a granite terrace, red posts, green lattice doors on the front, ochre walls framed in red, painted beams. `+b` (kit W) is its front. */
function body(k: Kit, o: Hall) {
  const R = turned(o.x, o.z, o.hx, o.hz, o.yaw), T = turned(o.x, o.z, o.hx + 1.7, o.hz + 1.7, o.yaw), y0 = o.base, y1 = y0 + o.post, c = Math.cos(o.yaw), s = Math.sin(o.yaw), front: V2 = [o.x + s * 50, o.z + c * 50];
  k.block('stone', T, 0, y0, L(GRANITE, 1.1, 0.42), false, L(shade(GRANITE, 0.92), 0.9, 0.9));
  for (const f of k.faces(R)) {
    const e = f.len, fr = f.n[0] * (front[0] - o.x) + f.n[1] * (front[1] - o.z) > 25, long = e > o.hx * 1.5, n = long ? o.bays : Math.max(2, Math.round(e / 3.6)), w = e / n;
    for (let i = 0; i <= n; i++) { const p = f.xz(i * w, 0.05); k.tube('conc', p[0], p[1], 0.24, y0, y1, L(RED, 0, 0), 10); k.detail(() => k.box('stone', p[0], y0, p[1], 0.36, 0.22, 0.36, o.yaw, L(GRANITE))); }
    f.box('conc', 0, e, y1 - 0.5, y1, -0.15, 0.12, L(GREEN, 0.5, 0)), f.box('conc', 0, e, y1, y1 + 0.32, -0.25, 0.3, L(RED, 0.4, 0)), f.box('conc', 0, e, y1 + 0.32, y1 + 0.9, -0.3, 0.5, L(rgb(84, 118, 104), 0.35, 0.3));
    k.detail(() => { for (let u = 0.3; u < e; u += 0.6) f.box('conc', u - 0.08, u + 0.08, y1 + 0.34, y1 + 0.86, 0.5, 0.62, L(u % 1.2 < 0.6 ? rgb(170, 92, 60) : rgb(196, 176, 120))); });
    if (o.open) continue;
    for (let i = 0; i < n; i++) { const a = i * w + 0.26, b = (i + 1) * w - 0.26;
      if (fr) { f.rect('conc', a, b, y0 + 0.05, y0 + 0.75, -0.1, L(rgb(126, 62, 48), 0.6, 0)); f.rect('metal', a, b, y0 + 0.75, y1 - 0.5, -0.1, L(rgb(78, 118, 100), 0.16, 0.16)); k.detail(() => { for (let q = 1; q < 4; q++) f.box('conc', a + ((b - a) * q) / 4 - 0.04, a + ((b - a) * q) / 4 + 0.04, y0 + 0.05, y1 - 0.5, -0.1, -0.03, L(RED)); }); }
      else if (o.board) f.rect('conc', a, b, y0 + 0.05, y1 - 0.5, -0.08, L(rgb(120, 52, 42), 0.28, 0));
      else { f.rect('conc', a, b, y0 + 0.05, y1 - 0.5, -0.08, L(OCHRE, 0, 0)); k.detail(() => { f.box('conc', a, b, y0 + (y1 - y0) * 0.45, y0 + (y1 - y0) * 0.45 + 0.14, -0.08, 0, L(RED)); f.box('conc', (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, y0 + 0.05, y1 - 0.5, -0.08, 0, L(RED)); }); } }
    if (fr && o.name) { const m = e / 2; f.box('conc', m - 1.7, m + 1.7, y1 + 0.2, y1 + 1.5, 0.5, 0.66, L(rgb(32, 30, 30))); f.letters(o.name as never, m, y1 + 0.42, 0.86, { col: rgb(206, 170, 86), d: 0.67, t: 0.04, day: 0.1, night: 0.6, fit: 2.8 }); k.detail(() => { f.wash(1, e - 1, y1 - 0.4, y0, 0.3, rgb(70, 58, 40)); for (let q = 0; q < 6; q++) f.box('stone', m - 3.4 - q * 0.3, m + 3.4 + q * 0.3, y0 - (q + 1) * (y0 / 6), y0 - q * (y0 / 6), 1.7, 1.7 + (q + 1) * 0.34, L(GRANITE, 1.1, 0)); }); }
  }
  k.cap('conc', R, y1 + 0.85, L(rgb(96, 74, 60), 0.6, 0.6), true); k.cap('stone', R, y0 + 0.02, L(shade(GRANITE, 0.8), 0.6, 0.6));
}
/** A stone pagoda of three roofs on a two-tier base. */
function pagoda(k: Kit, x: number, z: number, yaw: number, h: number) {
  const g = L(GRANITE, 0, 0); let y = 0; for (const [r, t] of [[1.5, 0.35], [1.2, 0.8], [1.35, 0.2]]) { k.box('stone', x, y, z, r, t, r, yaw, g); y += t; }
  for (let i = 0; i < 3; i++) { const r = 0.62 - i * 0.12, t = (h - y) * [0.27, 0.2, 0.16][i]; k.box('stone', x, y, z, r, t, r, yaw, g); y += t; k.box('stone', x, y, z, r * 2.1, 0.16, r * 2.1, yaw, g); k.box('stone', x, y + 0.16, z, r * 1.5, 0.16, r * 1.5, yaw, g); y += 0.32; }
  k.tube('stone', x, z, 0.09, y, h, g, 6);
}
const YAW = 0.4995;
/** 대웅전: five bays by three under a hipped and gabled roof; the pagoda and two stone lamps in the court before it. */
export function daeung(k: Kit) {
  const x = 11633.1, z = 4614.8; body(k, { x, z, yaw: YAW, hx: 9.6, hz: 6.4, base: 1.7, post: 4.2, bays: 5, name: 'ss_daeung' });
  tiled(k, x, z, YAW, { hx: 12.2, hz: 9.2, eave: 6.75, ridge: 11.4, rx: 6.4, lift: 1.15, out: 0.6, gable: 0.42, tile: TILE, paint: GREEN });
  const s = Math.sin(YAW), c = Math.cos(YAW), at = (a: number, b: number): V2 => [x + a * c + b * s, z - a * s + b * c]; const p = at(0, 13.4); pagoda(k, p[0], p[1], YAW, 6.2);
  for (const a of [-5, 5]) { const q = at(a, 12.6); k.tube('stone', q[0], q[1], 0.2, 0, 1.5, L(GRANITE), 8); k.box('stone', q[0], 1.5, q[1], 0.36, 0.55, 0.36, YAW, L(GRANITE)); k.box('stone', q[0], 2.05, q[1], 0.55, 0.16, 0.55, YAW, L(GRANITE)); k.detail(() => k.box('lamp', q[0], 1.62, q[1], 0.2, 0.3, 0.2, YAW, L(rgb(255, 214, 150), 1.2, 0, 0))); }
}
/** 법왕루: the long loft across the way up to the court, its ground storey open between the posts. */
export function beopwang(k: Kit) {
  const x = 11659.1, z = 4663, hx = 15.2, hz = 8.6; body(k, { x, z, yaw: YAW, hx, hz, base: 0.5, post: 3.3, bays: 7, open: true }); 
  const R = turned(x, z, hx, hz, YAW), y0 = 4.7, y1 = 8.2; k.cap('conc', R, y0 - 0.3, L(rgb(120, 92, 66), 0.5, 0.5), true);
  for (const f of k.faces(R)) { const e = f.len, n = e > 20 ? 7 : 3, w = e / n; f.box('conc', 0, e, y0 - 0.3, y0 + 0.1, -0.1, 0.5, L(RED, 0.5, 0)); for (let i = 0; i <= n; i++) { const p = f.xz(i * w, 0.05); k.tube('conc', p[0], p[1], 0.22, y0, y1, L(RED), 8); } for (let i = 0; i < n; i++) { f.rect('conc', i * w + 0.24, (i + 1) * w - 0.24, y0 + 0.1, y0 + 0.9, -0.08, L(rgb(126, 62, 48), 0.5, 0)); f.rect('metal', i * w + 0.24, (i + 1) * w - 0.24, y0 + 0.9, y1 - 0.4, -0.08, L(rgb(78, 118, 100), 0.16, 0.16)); } f.box('conc', 0, e, y1 - 0.4, y1 + 0.5, -0.25, 0.4, L(rgb(84, 118, 104), 0.35, 0.3)); k.detail(() => { for (let u = 0.3; u < e; u += 0.6) f.box('conc', u - 0.08, u + 0.08, y0 + 0.1, y0 + 0.9, 0.42, 0.5, L(RED)); f.box('conc', 0, e, y0 + 0.9, y0 + 1, 0.4, 0.52, L(RED)); }); }
  tiled(k, x, z, YAW, { hx: hx + 2.6, hz: hz + 2.6, eave: 8.7, ridge: 13.2, rx: 10.5, lift: 1.1, out: 0.6, gable: 0.42, tile: TILE, paint: GREEN });
  const f = k.faces(R).filter((g) => g.len > 20).sort((a, b) => b.n[1] - a.n[1])[0]; f.box('conc', f.len / 2 - 1.9, f.len / 2 + 1.9, y1 - 0.3, y1 + 0.9, 0.4, 0.55, L(rgb(32, 30, 30))); f.letters('ss_beopwang', f.len / 2, y1 - 0.1, 0.82, { col: rgb(206, 170, 86), d: 0.56, t: 0.04, day: 0.1, night: 0.6, fit: 3 });
}
/** 판전: the hall of the printing blocks, five bays under a plain gable roof with red boards at its ends. */
export function panjeon(k: Kit) {
  const x = 11584, z = 4654.9, yaw = 0.79; body(k, { x, z, yaw, hx: 7.6, hz: 4.2, base: 1.1, post: 3.2, bays: 5, name: 'ss_panjeon', board: true });
  gabled(k, x, z, yaw, 9.2, 5.9, 4.95, 7.7, TILE, GREEN);
}
/** 미륵대불: the Buddha of granite blocks on a lotus seat over an eight-sided base with columns; the wall of niches round behind, rows of small figures at its foot. */
export function buddha(k: Kit) {
  const x = 11541, z = 4615, C: V2 = [11553, 4630], w = L(WHITE, 1.3, 0.9), N = 12, ringAt = (r: number, y: number) => Array.from({ length: N }, (_, i): V3 => [x + Math.cos((i / N) * 6.2832 + 0.26) * r, y, z + Math.sin((i / N) * 6.2832 + 0.26) * r]);
  const lathe = (P: [number, number][], l = w) => { for (let j = 0; j + 1 < P.length; j++) { const a = ringAt(P[j][0], P[j][1]), b = ringAt(P[j + 1][0], P[j + 1][1]); for (let i = 0; i < N; i++) slab(k, 'stone', [a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]], l, [x + (a[i][0] - x) * 40, (a[i][1] + b[i][1]) / 2 + (P[j][0] - P[j + 1][0]) * 30, z + (a[i][2] - z) * 40]); } };
  // steps and the base: two tiers, eight columns, a drum with carved panels inside them
  const oct = (r: number): V2[] => Array.from({ length: 8 }, (_, i): V2 => [x + Math.cos(i * 0.7854 + 0.3927) * r, z + Math.sin(i * 0.7854 + 0.3927) * r]);
  k.block('stone', oct(7.4), 0, 0.5, L(GRANITE, 1.2, 0.25)), k.block('stone', oct(6.2), 0.5, 1.1, L(GRANITE, 1.2, 0.3)), k.block('stone', oct(2.6), 1.1, 5.2, L(shade(WHITE, 0.92), 0.9, 1.3)), k.block('stone', oct(5.4), 5.2, 6.1, w, true);
  for (const p of oct(4.7)) k.tube('stone', p[0], p[1], 0.36, 1.1, 5.2, L(WHITE, 0, 0.6), 10);
  lathe([[4.6, 6.1], [5.3, 6.7], [4.1, 7.2], [3.5, 7.7], [2.3, 7.75], [2.45, 9], [2.3, 12.5], [2.5, 15.5], [2.95, 17.6], [2.6, 18.9], [0.85, 19.5], [0.8, 19.9], [1.45, 20.5], [1.62, 21.6], [1.35, 22.5], [0.6, 23], [0.5, 23.4]]);
  k.cap('stone', ringAt(4.6, 6.1).map((p): V2 => [p[0], p[2]]), 6.1, w, true);
  // the flat square hat, the hands before the breast, the folds of the robe as bands
  const yaw = 0.785, f: V2 = [0.707, 0.707]; k.box('stone', x, 23.4, z, 2.5, 0.45, 2.5, yaw, w, true); k.box('stone', x, 23.85, z, 0.5, 0.35, 0.5, yaw, w);
  for (const e of [-1, 1]) k.box('stone', x + f[0] * 2.45 + e * f[1] * 0.75, 15.6 + (e > 0 ? 1.4 : 0), z + f[1] * 2.45 - e * f[0] * 0.75, 0.5, 1.25, 0.34, yaw, w);
  k.detail(() => { for (const [r, y] of [[2.48, 10.5], [2.56, 13], [2.62, 15.2], [2.74, 17.2]]) { const a = ringAt(r + 0.1, y), b = ringAt(r + 0.1, y + 0.18); for (let i = 0; i < N; i++) slab(k, 'stone', [a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]], L(shade(WHITE, 0.9)), [x + (a[i][0] - x) * 40, y, z + (a[i][2] - z) * 40]); } });
  // the wall of niches behind: an arc round the square, 4.6 m high under a coping of tiles
  const A0 = 2.55, A1 = 5.2, M = 18, R = 24, wp = (i: number, r = R): V2 => { const a = A0 + ((A1 - A0) * i) / M; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
  for (let i = 0; i < M; i++) { const fc = new Face(k, wp(i + 1), wp(i)), g = fc.n[0] * (C[0] - fc.a[0]) + fc.n[1] * (C[1] - fc.a[1]) > 0 ? fc : new Face(k, wp(i), wp(i + 1)); g.box('stone', 0, g.len, 0, 4.6, -0.7, 0, L(rgb(150, 150, 146), 0.42, 0.5), true); g.box('conc', -0.05, g.len + 0.05, 4.6, 4.95, -0.9, 0.25, L(TILE, 0.3, 0)); k.detail(() => { for (let u = 0.5; u < g.len; u += 1.4) g.box('stone', u - 0.2, u + 0.2, 0, 1.25, 0.9, 1.3, L(WHITE, 0, 0)); g.wash(0.2, g.len - 0.2, 0.3, 4.4, 0.03, rgb(60, 56, 46)); }); }
  // the square: slabs of granite, the stand for offerings, two stone lamps
  k.cap('stone', [wp(0, R - 0.8), wp(6, R - 0.8), wp(12, R - 0.8), wp(18, R - 0.8), [C[0] + 26, C[1] + 6], [C[0] + 14, C[1] + 26], [C[0] - 14, C[1] + 22]], 0.04, L(rgb(168, 164, 154), 0.8, 0.8));
  k.box('stone', x + f[0] * 10.5, 0, z + f[1] * 10.5, 2.6, 0.9, 1.1, yaw, L(GRANITE, 0.9, 0.45)); k.detail(() => { for (const e of [-1, 1]) { const q: V2 = [x + f[0] * 9 + e * f[1] * 5.2, z + f[1] * 9 - e * f[0] * 5.2]; k.tube('stone', q[0], q[1], 0.22, 0, 1.7, L(GRANITE), 8); k.box('stone', q[0], 1.7, q[1], 0.42, 0.6, 0.42, yaw, L(GRANITE)); k.box('lamp', q[0], 1.84, q[1], 0.22, 0.32, 0.22, yaw, L(rgb(255, 214, 150), 1.2, 0, 0)); } });
}
void (0 as unknown as RGB);
