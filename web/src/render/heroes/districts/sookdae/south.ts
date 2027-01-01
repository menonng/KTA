// The second campus across the road, in pale stone: the oval hall with its blank round wall and the tall windows towards the
// plaza, two long halls under mansard roofs (the eastern one carries the university's name over its roof), the hall of the
// hundredth year with three gables, the folded roof of the food institute.
import { guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { door } from '../yeouido/parts';
import { landFrom } from './land';
import { ART_ON, CENT_ON, FOOD_ON, MUSIC_ON, OVAL_ON } from './spots';
import { at, DARK, foot, gear, grow, hall, L, PANE, STEEL, STONE } from './parts';

const S = L(STONE, 1.2, 0.6), P2 = L(shade(STONE, 1.06), 1.8, 0);
export function ovalHall(k: Kit) {
  const T = landFrom(OVAL_ON), y0 = 0.3, top = 25.2;
  // the round wall: from the plaza's corner over the north to the street, the flat front to the plaza, the back towards the street
  const R: V2[] = [[3391.25, 1382.3], [3394, 1375], [3397.6, 1371], [3401.4, 1367.9], [3404.7, 1366.2], [3408, 1365.8], [3411.6, 1366.2], [3415.15, 1367.5], [3418.2, 1370.4], [3420.3, 1373.6]], E: V2[] = [[3423.4, 1384.4], [3423.5, 1395], [3420.8, 1405], [3415.15, 1410.9], [3395.35, 1412.1]], ring = [...R, ...E], F = k.faces(ring);
  for (const f of F) {
    const lo = foot(f, T) - 0.6, l = f.len, plaza = f.n[0] > 0.75 && l > 9, side = l > 12 && !plaza;
    if (plaza || side) {
      // tall windows four storeys high between flat piers, small panes high up, a base of doors
      const nb = Math.max(2, Math.round(l / 3)), w = l / nb, h = Array.from({ length: nb }, (_, i) => ({ u0: i * w + 0.5, u1: (i + 1) * w - 0.5, y0: y0 + 4.6, y1: top - 5.4 })), d = Array.from({ length: nb }, (_, i) => ({ u0: i * w + 0.45, u1: (i + 1) * w - 0.45, y0: Math.max(y0, at(f, T, (i + 0.5) * w) + 0.05), y1: y0 + 3.5 })), u = Array.from({ length: nb }, (_, i) => ({ u0: i * w + 0.9, u1: (i + 1) * w - 0.9, y0: top - 4.2, y1: top - 2.6 }));
      f.wall('stone', 0, l, lo, top, [...h, ...u, ...(plaza ? d : [])], S);
      for (const v of h) { f.reveal('stone', v, 0.7, L(shade(STONE, 0.84))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.68, { nu: 2, nv: 8, col: rgb(76, 96, 104), line: 0.05, use: 0 }); for (let y = v.y0 + 3.7; y < v.y1 - 1; y += 3.7) f.box('metal', v.u0, v.u1, y - 0.3, y + 0.3, -0.68, -0.5, L(rgb(92, 104, 108))); }
      for (const v of u) f.reveal('stone', v, 0.3, L(shade(STONE, 0.84))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.28, { nu: 1, nv: 1, col: PANE, line: 0.05 });
      if (plaza) { for (const v of d) f.reveal('stone', v, 0.5, L(shade(STONE, 0.84))), f.rect('inn', v.u0, v.u1, v.y0, v.y1, -2.6, I(rgb(206, 190, 160), 2.4, 0.35)), f.pane(v.u0, v.u1, v.y0, v.y1, -0.48, 0.12, 1.1), k.detail(() => { door(f, (v.u0 + v.u1) / 2, v.y0, -0.44, 1.8, 2.4); f.box('metal', v.u0, v.u1, v.y0 + 2.5, v.y0 + 2.62, -0.52, -0.4, L(DARK)); }); f.box('metal', 0.4, l - 0.4, y0 + 3.7, y0 + 3.95, 0, 2.2, L(rgb(120, 126, 128), 1.5, 0), true); k.detail(() => f.letters('sd_plaza', l / 2, y0 + 4.02, 0.5, { col: rgb(70, 72, 76), d: 1.9, t: 0.08, night: 1.2, day: 0 })); }
    } else f.rect('stone', 0, l, lo, top - 1.6, 0, S), f.rect('stone', 0, l, top - 0.35, top, 0, P2), f.rect('metal', 0, l, top - 1.6, top - 0.35, -0.6, L(rgb(58, 62, 64))), f.box('stone', -0.2, 0.2, top - 1.6, top - 0.35, -0.5, 0, P2), k.quad('stone', f.at(0, top - 1.6, 0), f.at(l, top - 1.6, 0), f.at(l, top - 1.6, -0.6), f.at(0, top - 1.6, -0.6), P2);
    f.box('stone', -0.05, l + 0.05, top, top + 0.5, -0.4, 0.18, P2); k.detail(() => { for (let y = y0 + 4; y < top - 2; y += 4.8) f.box('stone', 0, l, y - 0.03, y + 0.03, 0, 0.025, L(shade(STONE, 0.8))); });
  }
  k.cap('conc', ring, top - 0.2, L(rgb(132, 130, 122), 1.5, 1.5)); k.block('conc', [[3400, 1376], [3414, 1375.4], [3415, 1390], [3401, 1390.6]], top - 0.2, top + 2.6, L(rgb(172, 170, 164), 2, 1.2)); gear(k, [[3405, 1397, 5, 3], [3413, 1399, 4, 3], [3402, 1404, 4, 2.6]], top - 0.2, 0.05);
  k.detail(() => { const g = new Face(k, [3401, 1390.6], [3415, 1390]); for (let u = 1; u < 13; u += 3) g.rect('metal', u, u + 2, top + 0.4, top + 2, 0.02, L(rgb(80, 84, 86), 0, 0.14)); });
  grow(k, T, [[3388.5, 1378, 8], [3387.5, 1390, 8.4], [3388, 1402, 8], [3396, 1365, 7], [3408, 1361, 7.4]], 510);
}
/** A long hall: seven storeys, a mansard with dormers, a taller head at one end. */
export function musicHall(k: Kit) {
  const T = landFrom(MUSIC_ON), r: V2[] = [[3417.7, 1413.25], [3420.45, 1461.65], [3397.65, 1462.8], [3395.15, 1414.4]];
  const F = hall(k, T, r, { y: 0.2, n: 6, fl: 3.75, bay: 3.2, w: 1.45, h: 1.9, roof: 3.9, lean: 1.5, dormer: 2, tall: true });
  entry(k, T, F.find((f) => f.n[0] > 0.8)!, 0.5, 'sd_music'); gear(k, [[3408, 1430, 6, 4], [3409, 1444, 5, 4]], 26.7, 0.05);
  grow(k, T, [[3391, 1420, 7], [3392, 1434, 7.6], [3393, 1450, 7]], 530);
}
function entry(k: Kit, T: (x: number, z: number) => number, f: Face, t: number, id: 'sd_music' | 'sd_art' | 'sd_cent') {
  const m = f.len * t, y = at(f, T, m) + 0.08, g = f.part(m - 3.4, m + 3.4, 0.1);
  for (const u of [0, 1.9, 4.9, 6.8]) g.box('stone', u - 0.35, u + 0.35, y - 0.6, y + 3.6, 0, 1.9, L(STONE, 0, 0.6)); g.box('stone', -0.6, 7.4, y + 3.6, y + 4.5, 0, 2.2, P2, true), g.box('stone', -0.3, 7.1, y + 4.5, y + 4.7, 0, 1.9, L(shade(STONE, 0.9)));
  g.rect('inn', 0.3, 6.5, y, y + 3.4, 0.05, I(rgb(198, 182, 152), 1.6, 0.4)), g.pane(0.3, 6.5, y, y + 3.4, 0.32, 0.12, 1.1);
  k.detail(() => { door(g, 3.4, y, 0.36, 2.2, 2.6); for (const u of [0.35, 1.5, 2.2, 4.6, 5.3, 6.45]) g.box('metal', u - 0.05, u + 0.05, y, y + 3.4, 0.28, 0.42, L(DARK)); g.letters(id, 3.4, y + 3.82, 0.44, { col: rgb(74, 76, 80), d: 2.22, t: 0.06, night: 1.1, day: 0 }); for (const u of [0.9, 5.9]) g.box('lamp', u - 0.12, u + 0.12, y + 3.5, y + 3.59, 1, 1.24, L(rgb(255, 238, 206)), true); });
}
export function artHall(k: Kit) {
  const T = landFrom(ART_ON), body: V2[] = [[3485.5, 1404.4], [3489.9, 1404.25], [3493.6, 1464.25], [3472.6, 1465.75], [3468.9, 1404.6]], head: V2[] = [[3468.4, 1396.35], [3484.7, 1395.4], [3485.55, 1404.45], [3468.9, 1405]];
  const F = hall(k, T, body, { y: 0.1, n: 7, fl: 3.7, bay: 3.1, w: 1.45, h: 1.9, roof: 1.7, lean: 0.9, loggia: true }), G = hall(k, T, head, { y: 0.1, n: 8, fl: 3.7, bay: 4.4, w: 1.7, h: 2, roof: 4, lean: 1.5, dormer: 1 });
  entry(k, T, F.find((f) => f.n[0] < -0.8)!, 0.4, 'sd_art');
  // the strips of tall glass up the head's middle
  for (const f of G) if (f.len > 12) { f.box('stone', f.len / 2 - 1.5, f.len / 2 + 1.5, 4, 27.6, 0, 0.3, S); f.glass(f.len / 2 - 0.95, f.len / 2 + 0.95, 4.4, 27, 0.32, { nu: 2, nv: 12, col: rgb(74, 104, 108), line: 0.05, use: 0 }); }
  // ---- the name over the roof, in blue letters on a frame of pipes, towards the lane
  const e = F.find((f) => f.n[0] > 0.8 && f.len > 40)!, a = e.len * 0.2, b = e.len * 0.84, y = 27.7, w = b - a, g = e.part(a, b, -2.4);
  g.letters('sd_name', w / 2, y + 0.9, 3.4, { col: rgb(70, 108, 158), d: 0.1, t: 0.34, day: 0.05, night: 1.9, fit: w - 1, side: rgb(54, 84, 124) });
  k.detail(() => { const c = L(STEEL); for (const h of [0.7, 2.4, 4.2]) g.box('metal', 0, w, y + h - 0.05, y + h + 0.05, -0.1, 0, c, true); for (let u = 0; u <= w + 0.01; u += w / 14) { g.box('metal', u - 0.05, u + 0.05, y - 0.6, y + 4.4, -0.1, 0, c, true), k.bar('metal', g.at(u, y + 4, -0.05), g.at(u, y - 0.4, -2.6), 0.07, 0.07, c), k.bar('metal', g.at(u, y + 2, -0.05), g.at(u, y - 0.4, -1.5), 0.05, 0.05, c); } });
  gear(k, [[3478, 1428, 5, 4], [3480, 1446, 6, 4], [3481, 1456, 3, 3]], 27.7, 0.05);
  grow(k, T, [[3498, 1412, 6], [3498.5, 1424, 6.6], [3499.5, 1436, 6], [3500, 1450, 6.6], [3464.5, 1420, 4.6], [3466, 1444, 4.6]], 550);
}
/** The hall of the hundredth year: a front with three gables, a tall round-headed window in each, a band of glass under the eaves. */
export function centuryHall(k: Kit) {
  const T = landFrom(CENT_ON), r: V2[] = [[3540.1, 1415.7], [3577.5, 1421], [3574.5, 1447.4], [3549.8, 1443.85], [3550.8, 1436.45], [3541.7, 1434.55], [3543.1, 1426.4], [3538.6, 1425.4]], y0 = 0.2, n = 6, fl = 3.7, top = y0 + n * fl, F = k.faces(r), f = F.find((q) => q.n[1] < -0.8 && q.len > 30)!, l = f.len;
  hall(k, T, r, { y: y0, n, fl, bay: 3.05, w: 1.5, h: 1.8, skip: [F.indexOf(f)] });
  const mid = l / 2, lo = foot(f, T) - 0.6, parts: [number, number, number][] = [[3.1, 2.5, 2.2], [mid, 3.3, 4.6], [l - 3.1, 2.5, 2.2]], clear = (u: number) => parts.every(([c, w]) => Math.abs(u - c) > w + 0.7), h: { u0: number; u1: number; y0: number; y1: number }[] = [];
  for (let j = 1; j < n - 1; j++) for (let u = 1.6; u < l; u += 3.05) if (clear(u)) h.push({ u0: u - 0.9, u1: u + 0.9, y0: y0 + j * fl + 0.85, y1: y0 + j * fl + 2.75 });
  for (let u = 1.6; u < l; u += 3.05) if (clear(u)) h.push({ u0: u - 0.8, u1: u + 0.8, y0: y0 + 0.9, y1: y0 + 2.5 });
  const band = parts.slice(0, 2).map(([c, w], i) => ({ u0: c + w + 0.4, u1: parts[i + 1][0] - parts[i + 1][1] - 0.4, y0: y0 + (n - 1) * fl + 0.7, y1: top - 0.8 }));
  f.wall('stone', 0, l, lo, top, [...h, ...band], S); for (const v of h) { f.reveal('stone', v, 0.28, L(shade(STONE, 0.86))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.26, { nu: 2, nv: 1, col: PANE, line: 0.045 }); if (v.y0 < y0 + 1) f.plate('stone', Array.from({ length: 9 }, (_, i) => [(v.u0 + v.u1) / 2 - 0.8 * Math.cos((i * Math.PI) / 8), v.y1 + 0.45 * Math.sin((i * Math.PI) / 8)] as V2), 0.01, 0.06, L(rgb(84, 100, 108))); } for (const v of band) f.reveal('stone', v, 0.4, L(shade(STONE, 0.86))), f.glass(v.u0, v.u1, v.y0, v.y1, -0.38, { nu: 9, nv: 1, col: rgb(86, 122, 124), line: 0.05 });
  f.box('stone', 0, l, y0 + fl - 0.15, y0 + fl + 0.2, 0, 0.2, P2), f.box('stone', -0.2, l + 0.2, top - 0.3, top + 0.3, -0.3, 0.35, P2);
  for (const [c, w, up] of parts) { // (each bay stands out, its gable over the eaves)
    const t = top + up - 1.6, pk = top + up, big = w > 3, W = big ? 1.25 : 0.95, y1 = t - 2.2;
    f.plate('stone', big ? [[c - w, lo], [c + w, lo], [c + w, t - 1.2], [c + w * 0.55, t - 1.2], [c + w * 0.55, t], [c + w * 0.38, pk - 0.4], [c - w * 0.38, pk - 0.4], [c - w * 0.55, t], [c - w * 0.55, t - 1.2], [c - w, t - 1.2]] : [[c - w, lo], [c + w, lo], [c + w, t], [c, pk + 0.4], [c - w, t]], 0, 0.55, S, S, 'stone');
    f.glass(c - W, c + W, y0 + (big ? 5.2 : 4.2), y1, 0.57, { nu: 2, nv: 11, col: rgb(74, 116, 120), line: 0.05, use: 0 }); f.plate('glass', Array.from({ length: 11 }, (_, i) => [c - W * Math.cos((i * Math.PI) / 10), y1 + W * Math.sin((i * Math.PI) / 10)] as V2), 0.56, 0.57, { col: rgb(74, 116, 120), aux: [0, 0, -1] });
    f.box('stone', c - W - 0.3, c - W, y0 + 4.2, y1, 0.55, 0.75, P2), f.box('stone', c + W, c + W + 0.3, y0 + 4.2, y1, 0.55, 0.75, P2); k.detail(() => { for (let i = 0; i < 10; i++) { const q = (e: number, w: number): V3 => f.at(c - e * Math.cos(w), y1 + e * Math.sin(w), 0.66); k.bar('stone', q(W + 0.15, (i * Math.PI) / 10), q(W + 0.15, ((i + 1) * Math.PI) / 10), 0.2, 0.3, P2, [f.n[0], 0, f.n[1]]); } });
  }
  // the round mark on the middle gable: a plain disc of stone
  { const c = mid, y = top + 2.1; f.plate('stone', Array.from({ length: 20 }, (_, i) => [c + 0.85 * Math.cos(i * 0.314), y + 0.85 * Math.sin(i * 0.314)] as V2), 0.55, 0.7, L(rgb(150, 146, 136)), P2); }
  entry(k, T, f.part(0, l, 0.5), 0.5, 'sd_cent'); gear(k, [[3552, 1426, 5, 4], [3564, 1430, 6, 4]], top - 0.2, 0.14);
  grow(k, T, [[3534, 1420, 6], [3582, 1424, 6.4]], 570); k.pine(3540, T(3540, 1408), 1408, 6.4, 571), k.pine(3574, T(3574, 1414), 1414, 6, 572);
}
/** The food institute: a fan of pale metal roof folded down to the street, clay-red walls and glass under it. */
export function foodHall(k: Kit) {
  const T = landFrom(FOOD_ON), r: V2[] = [[3520.8, 1363.25], [3548.8, 1379.35], [3544, 1393.05], [3539.65, 1398.2], [3511.65, 1373.3]], F = k.faces(r), cl = L(rgb(158, 92, 68), 0.24, 0.08, 2), tops = (x: number, z: number) => 5.2 + 4.2 * Math.max(0, Math.min(1, ((x - 3512) * 0.72 + (z - 1364) * 0.69) / 40));
  F.forEach((f) => {
    const l = f.len, lo = foot(f, T) - 0.6, a = f.at(0, 0), b = f.at(l, 0), ya = tops(a[0], a[2]), yb = tops(b[0], b[2]), gy = Math.max(at(f, T, l / 2), 0) + 0.1, st = f.n[1] < -0.3 || f.n[0] < -0.5;
    k.quad('brick', f.at(0, lo, 0), f.at(l, lo, 0), f.at(l, yb, 0), f.at(0, ya, 0), cl, [[0, lo], [l, lo], [l, yb], [0, ya]]);
    if (st && l > 8) { const u0 = 1.2, u1 = l - 1.2; f.rect('inn', u0, u1, gy, gy + 3, 0.02, I(rgb(214, 190, 150), 1.6, 0.4)), f.pane(u0, u1, gy, gy + 3, 0.12, 0.12, 1.1), f.box('metal', u0 - 0.1, u1 + 0.1, gy + 3, gy + 3.2, 0, 0.3, L(DARK)); k.detail(() => { for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 1.5)) f.box('metal', u - 0.04, u + 0.04, gy, gy + 3, 0.02, 0.18, L(DARK)); door(f, l * 0.45, gy, 0.16, 2, 2.4); f.letters('sd_food', l * 0.45, gy + 3.32, 0.4, { col: rgb(226, 220, 206), d: 0.06, t: 0.05, day: 0.1, night: 1.3 }); }); }
    else if (l > 8) for (let u = 2; u < l - 2; u += 3) f.glass(u, u + 1.6, gy + 1, gy + 2.5, 0.02, { nu: 2, nv: 1, col: PANE, line: 0.05 });
  });
  const pk: V3 = [3526, 11.6, 1374], e = (q: V2, o = 1.1): V3 => { const dx = q[0] - 3530, dz = q[1] - 1380, m = Math.hypot(dx, dz); return [q[0] + (dx / m) * o, tops(q[0], q[1]) + 0.1, q[1] + (dz / m) * o]; }, rf = L(rgb(168, 172, 166), 0.5, 0);
  F.forEach((f) => { const a = e(f.a), b = e(f.b); k.tri('metal', a, b, pk, rf), k.tri('metal', b, a, pk, L(rgb(150, 146, 138))); k.bar('metal', [a[0], a[1] + 0.05, a[2]], pk, 0.3, 0.16, L(rgb(188, 192, 186))), k.bar('metal', a, b, 0.22, 0.34, L(rgb(140, 144, 140))); });
  k.detail(() => { const R = rng(71); for (let i = 0; i < 7; i++) { const x = 3514 + i * 2.6, z = 1362 - i * 0.2 + R(); k.shrub(x, T(x, z) - 0.05, z, 0.5, 580 + i); } guest(k, 3525, T(3525, 1361.5) + 0.02, 1361.5, 2, false, rgb(120, 98, 92), rgb(28, 24, 22), -1); });
}
