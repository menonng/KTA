// What lies between the university's halls: the avenue of red brick up to the main stairs with its gate of white stone slabs, the
// round theatre under the maples, the lawn; across the road the second gate, the plaza of stone rings with its walls and beds.
import { guest } from '../../indoors';
import { Face, rgb, rng, type Kit, type V2 } from '../../kit';
import { bollard } from '../itaewon/extras';
import { landFrom } from './land';
import { GATE_ON } from './spots';
import { drape, grow, L, lamp, SOIL, STEEL, terraceWall, type Land } from './parts';

const BRICK = L(rgb(112, 88, 80), 0.2, 0.1, 2), BAND = L(rgb(92, 68, 62), 0.2, 0.1, 2), PAVE = L(rgb(138, 134, 126), 0.6, 0.6), SLAB = L(rgb(190, 188, 182), 1.2, 0.6);
/** The avenue's middle at z. */
const mid = (z: number) => 3463 + (z - 1212) * 0.0835;
/** A gate slab of white stone standing at a to b, 1.1 m thick, with letters or not. */
function slab(k: Kit, T: Land, a: V2, b: V2, h: number, id?: 'sd_gate1' | 'sd_gate2' | 'sd_name') {
  const f = new Face(k, a, b), t = 1, y = Math.max(T(...a), T(...b)), lo = Math.min(T(...a), T(...b)) - 0.4, r = [f.xz(0, 0), f.xz(f.len, 0), f.xz(f.len, -t), f.xz(0, -t)];
  k.block('stone', r, lo, y + h, SLAB); f.box('stone', -0.08, f.len + 0.08, y + h, y + h + 0.16, -t - 0.08, 0.08, L(rgb(198, 196, 190)));
  for (const q of [0.14, f.len - 0.34]) f.box('stone', q, q + 0.2, y + 0.3, y + h - 0.3, 0, 0.05, L(rgb(150, 148, 142)));
  if (id) { f.box('metal', 0.5, f.len - 0.5, y + h * 0.42, y + h * 0.78, 0, 0.05, L(rgb(70, 76, 80), 0.6, 0)), f.letters(id, f.len / 2, y + h * 0.5, 0.36, { col: rgb(220, 206, 168), d: 0.05, t: 0.05, day: 0.15, night: 1.5, fit: f.len - 1.3 }); }
  k.detail(() => { f.box('lamp', 0.3, f.len - 0.3, y + 0.03, y + 0.08, 0.3, 0.42, L(rgb(255, 232, 196)), true), f.wash(0.2, f.len - 0.2, y + 0.1, y + h * 0.9, 0.06, rgb(132, 116, 88)); });
}
function planted(k: Kit, T: Land, r: V2[], seed: number, n: number) {
  for (let i = 0; i < 4; i++) terraceWall(k, T, r[i], r[(i + 1) % 4], 0.38, 0.28, L(rgb(168, 165, 156), 1.2, 0)); drape(k, T, r[0], r[1], r[2], r[3], L(SOIL), 0.24, 4, 'conc');
  k.detail(() => { const R = rng(seed); for (let i = 0; i < n; i++) { const u = 0.06 + 0.88 * R(), v = 0.1 + 0.8 * R(), x = (r[0][0] * (1 - u) + r[1][0] * u) * (1 - v) + (r[3][0] * (1 - u) + r[2][0] * u) * v, z = (r[0][1] * (1 - u) + r[1][1] * u) * (1 - v) + (r[3][1] * (1 - u) + r[2][1] * u) * v; k.shrub(x, T(x, z) + 0.18, z, 0.36 + 0.34 * R(), seed * 11 + i); } });
}
export function avenue(k: Kit) {
  const T = landFrom(GATE_ON), R = rng(3), row = (x: number, z: number, h: number): [number, number, number] => [x, z, h];
  // ---- the avenue: brick, a darker band every 7.5 m, gutters of stone
  for (let z = 1239; z < 1335; z += 7.5) { const e = Math.min(1337, z + 7.5); drape(k, T, [mid(z) - 5, z], [mid(z) + 5, z], [mid(e) + 5, e], [mid(e) - 5, e], BRICK, 0.05, 3.8), drape(k, T, [mid(z) - 5, z], [mid(z) + 5, z], [mid(z) + 5, z + 0.9], [mid(z) - 5, z + 0.9], BAND, 0.062, 3.8); for (const s of [-1, 1]) drape(k, T, [mid(z) + s * 5.15 - 0.18, z], [mid(z) + s * 5.15 + 0.18, z], [mid(e) + s * 5.15 + 0.18, e], [mid(e) + s * 5.15 - 0.18, e], L(rgb(164, 161, 152), 1, 0), 0.07, 3.8); }
  // ---- the gate by the road: four slabs, the middle left open, the school's name on the inner two
  slab(k, T, [3460.6, 1336.2], [3465.2, 1335.8], 3.6, 'sd_name'), slab(k, T, [3479.4, 1334.6], [3483.2, 1334.3], 3.6, 'sd_gate1'), slab(k, T, [3456.2, 1334.4], [3459.4, 1335.4], 2.6);
  k.detail(() => { for (let i = 0; i < 5; i++) { const x = 3467.2 + i * 2.7, z = 1337.4 - i * 0.22; bollard(k, x, T(x, z), z, { h: 0.8, col: rgb(150, 152, 150) }); } });
  // ---- beds along both sides with maples and pines over clipped shrubs
  planted(k, T, [[3452.4, 1240], [3458.6, 1240], [3461.4, 1274], [3455, 1274]], 21, 60), planted(k, T, [[3471.8, 1240], [3480, 1240], [3481, 1282], [3475.2, 1282]], 22, 80), planted(k, T, [[3474.4, 1286], [3480.8, 1286], [3481, 1309], [3476.4, 1309]], 23, 36);
  grow(k, T, [row(3456, 1244, 6.6), row(3457, 1252, 7.2), row(3457.4, 1261, 6.4), row(3458, 1270, 7), row(3476, 1246, 6.8), row(3477, 1256, 7.6), row(3478, 1266, 6.8), row(3478.4, 1276, 7.2), row(3478, 1291, 6), row(3478.4, 1303, 5.6)], 600, 0.34);
  for (const z of [1246, 1262, 1278, 1294, 1310, 1326]) { lamp(k, T, mid(z) - 5.7, z), lamp(k, T, mid(z) + 5.7, z - 5); }
  // ---- the round theatre: a stage of two stone steps, tiers on its northern and western side, paving, the yew hedge behind
  const c: V2 = [3407.5, 1247.5], y = T(...c) + 0.05, ring = (r: number, a0 = 0, a1 = 6.2832, n = 30): V2[] => Array.from({ length: n + 1 }, (_, i) => { const w = a0 + ((a1 - a0) * i) / n; return [c[0] + r * Math.cos(w), c[1] + r * Math.sin(w)]; });
  const pv = ring(9.4, 0, 6.2832, 24); for (let i = 0; i < 24; i++) { const a = pv[i], b = pv[i + 1], f = (q: V2, t: number): V2 => [c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t]; drape(k, T, a, b, f(b, 0.4), f(a, 0.4), PAVE, 0.06, 6); }
  k.block('stone', ring(4.3).slice(0, -1), y - 1, y + 0.26, L(rgb(96, 98, 98), 0.8, 0)), k.block('stone', ring(3.7).slice(0, -1), y + 0.26, y + 0.5, L(rgb(168, 166, 160), 0.9, 0.9)); k.cap('stone', ring(3.4).slice(0, -1), y + 0.505, L(rgb(188, 186, 178), 0.7, 0.7)), k.cap('stone', ring(0.5, 0, 6.2832, 6).slice(0, -1), y + 0.51, L(rgb(120, 122, 122)));
  for (let j = 0; j < 4; j++) { const a = 2.3, b = 5.1, r0 = 6.2 + j * 0.85, r1 = r0 + 0.85, o = ring(r1, a, b, 16), q = ring(r0, a, b, 16), h = y + 0.35 + j * 0.34; for (let i = 0; i < 16; i++) k.quad('stone', [q[i + 1][0], h, q[i + 1][1]], [q[i][0], h, q[i][1]], [o[i][0], h, o[i][1]], [o[i + 1][0], h, o[i + 1][1]], L(rgb(134, 136, 134), 1, 0)), k.quad('stone', [q[i + 1][0], h - 1, q[i + 1][1]], [q[i][0], h - 1, q[i][1]], [q[i][0], h, q[i][1]], [q[i + 1][0], h, q[i + 1][1]], L(rgb(112, 114, 112))); }
  k.detail(() => { for (const p of ring(10.3, 2.2, 5.2, 24)) k.shrub(p[0], T(...p) + 0.5, p[1], 0.85, Math.round(p[0] * 7 + p[1])); for (let i = 0; i < 5; i++) { const w = 2.6 + i * 0.5, r = 6.6 + (i % 3) * 0.85, x = c[0] + r * Math.cos(w), z = c[1] + r * Math.sin(w); guest(k, x, y + 0.35 + (i % 3) * 0.34 + 0.02, z, Math.atan2(c[0] - x, c[1] - z), true, rgb(90 + R() * 110, 84 + R() * 90, 84 + R() * 90), rgb(28, 24, 22), -1); } for (let i = 0; i < 12; i++) { const z = 1244 + i * 7.6, x = mid(z) + (R() - 0.5) * 7; guest(k, x, T(x, z) + 0.06, z, R() < 0.5 ? 0 : 3.14, false, rgb(70 + R() * 130, 70 + R() * 110, 76 + R() * 100), rgb(28, 24, 22), -1); } });
  // the paths through the trees, the trees themselves in reds and greens, the lawn by the western hall
  drape(k, T, [3409, 1257], [3412, 1257], [3420, 1276], [3416.5, 1277], PAVE, 0.055), drape(k, T, [3405, 1238], [3408, 1238], [3409, 1222], [3406, 1222], PAVE, 0.055), drape(k, T, [3410, 1286], [3424, 1285], [3426.5, 1320], [3412.5, 1322], L(rgb(84, 90, 50)), 0.07, 4, 'conc');
  const wood: [number, number, number][] = []; for (let i = 0; i < 24; i++) { const x = 3394 + (i % 7) * 8.6 + (R() - 0.5) * 4, z = 1224 + Math.floor(i / 7) * 12.5 + (R() - 0.5) * 5; if (Math.hypot(x - c[0], z - c[1]) < 12.5 || x > 3450 || Math.abs(x - 3407) < 3.2) continue; wood.push([x, z, 6.6 + R() * 2.8]); } grow(k, T, wood.filter((_, i) => i % 5 !== 4), 640, 0.5);
}
/** The second gate and its plaza. */
export function plaza(k: Kit) {
  const T = landFrom(GATE_ON), R = rng(8), c: V2 = [3440.5, 1371.5], P = (r: number, w: number): V2 => [c[0] + r * Math.cos(w), c[1] + r * 1.12 * Math.sin(w)];
  slab(k, T, [3429.4, 1356.8], [3424.5, 1357.4], 4, 'sd_name'), slab(k, T, [3456.2, 1354], [3451.4, 1354.6], 4, 'sd_gate2'), slab(k, T, [3423, 1357.6], [3419.2, 1357.2], 2.8), slab(k, T, [3461, 1355.4], [3457.6, 1354.4], 2.8);
  // rings of two stones, a darker one to each third
  const rs = [0, 2.4, 4.9, 7.4, 9.9, 12.4]; for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, b = ((i + 1) / 24) * 6.2832; drape(k, T, P(rs[j + 1], a), P(rs[j + 1], b), P(Math.max(0.05, rs[j]), b), P(Math.max(0.05, rs[j]), a), L(j % 2 ? rgb(150, 146, 136) : rgb(172, 168, 158), 0.6, 0.6), 0.06, 4); }
  drape(k, T, [3429.6, 1357], [3451.2, 1354.6], [3450, 1361], [3431, 1362.4], PAVE, 0.05);
  // in the middle the snow-child's low round seat with a tall lamp of glass over it
  { const y = T(...c); k.block('stone', Array.from({ length: 20 }, (_, i) => P(1.5, i * 0.31416)), y - 0.3, y + 0.46, L(rgb(186, 184, 176), 0.8, 0)); k.tube('metal', c[0], c[1], 0.1, y + 0.46, y + 3.6, L(STEEL), 10), k.tube('face', c[0], c[1], 0.32, y + 3.6, y + 4.7, { col: rgb(232, 232, 226), aux: [0.1, 1.5, 0] }, 14), k.tube('metal', c[0], c[1], 0.36, y + 4.7, y + 4.8, L(rgb(90, 96, 98)), 14); }
  planted(k, T, [[3452.5, 1360.4], [3461, 1358.6], [3462, 1367], [3455.2, 1369]], 41, 34), planted(k, T, [[3424.6, 1360.6], [3428.8, 1360.2], [3427.6, 1367], [3424.9, 1367]], 42, 14); k.pine(3457.4, T(3457.4, 1363.4) + 0.2, 1363.4, 5.6, 43), k.pine(3426.6, T(3426.6, 1363.6) + 0.2, 1363.6, 4.8, 44);
  grow(k, T, [[3432.5, 1389.5, 5.4], [3441, 1391, 5.8], [3449.5, 1389, 5.4]], 660, 0.3);
  // the steps and walls up to the court between the long halls
  terraceWall(k, T, [3430, 1393.6], [3437, 1393.2], 0.9, 0.4, SLAB), terraceWall(k, T, [3446, 1392.8], [3462, 1392], 0.9, 0.4, SLAB); drape(k, T, [3437.4, 1386], [3445.6, 1385.6], [3445.9, 1395], [3437.7, 1395.4], L(rgb(160, 156, 146), 4, 0.36), 0.07, 1.2); drape(k, T, [3437.7, 1395.4], [3462, 1394], [3464.4, 1440], [3439.5, 1441.4], L(rgb(146, 142, 132), 0.9, 0.9), 0.05, 5); drape(k, T, [3424.6, 1398], [3437, 1397.4], [3439, 1441], [3426.6, 1441.6], L(rgb(78, 86, 46)), 0.07, 5, 'conc');
  for (const [x, z] of [[3431, 1386], [3450.5, 1384.5], [3446, 1402], [3447.4, 1418], [3448.8, 1434], [3461, 1357.6]]) lamp(k, T, x, z);
  k.detail(() => {
    for (let i = 0; i < 6; i++) { const w = i * 1.047 + 0.4, p = P(8.8, w), q = P(8.8, w + 0.2), y = (T(...p) + T(...q)) / 2; k.bar('stone', [p[0], y + 0.24, p[1]], [q[0], y + 0.24, q[1]], 0.5, 0.44, L(rgb(178, 175, 166), 0.9, 0)); }
    for (let i = 0; i < 12; i++) { const x = 3431 + R() * 22, z = 1359 + R() * 30; guest(k, x, T(x, z) + 0.07, z, R() * 6.28, false, rgb(70 + R() * 130, 70 + R() * 110, 76 + R() * 100), rgb(28, 24, 22), -1); } for (let i = 0; i < 5; i++) { const x = 3431.4 + i * 4.1, z = 1356.4 - i * 0.44; bollard(k, x, T(x, z), z, { h: 0.8, col: rgb(150, 152, 150) }); }
    for (let i = 0; i < 4; i++) { const x = 3452, z = 1399 + i * 9, y = T(x, z); k.box('conc', x, y + 0.42, z, 0.24, 0.06, 1, 0.05, L(rgb(132, 98, 70))), k.box('metal', x, y, z - 0.7, 0.2, 0.42, 0.04, 0.05, L(rgb(70, 74, 76))), k.box('metal', x, y, z + 0.7, 0.2, 0.42, 0.04, 0.05, L(rgb(70, 74, 76))); }
  });
}
