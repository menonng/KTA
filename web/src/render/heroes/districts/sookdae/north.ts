// The first campus round its avenue: the office hall in two wings under mansard roofs, the students' hall in white bands with a
// round glass café at its corner, the western halls (bands of concrete that step out, a box of green glass), the small glass hall
// for new firms by the lane.
import { disc, guest, I } from '../../indoors';
import { fitOut } from '../../trades';
import { Face, rgb, rng, shade, type Kit, type Look, type V2 } from '../../kit';
import { door } from '../yeouido/parts';
import { landFrom } from './land';
import { ADMIN_ON, INCU_ON, UNION_ON, WEST_ON } from './spots';
import { at, DARK, foot, gear, grow, hall, L, PANE, STEEL, STONE, WHITE, type Land } from './parts';

/** The office hall. */
export function adminHall(k: Kit) {
  const T = landFrom(ADMIN_ON), ring: V2[] = [[3460.75, 1318.05], [3431.7, 1320.9], [3430.85, 1307.15], [3445.4, 1305.6], [3444.65, 1290.35], [3458.4, 1288.95]];
  const F = hall(k, T, ring, { y: 0.3, n: 6, fl: 3.5, bay: 2.9, w: 1.25, h: 1.9, roof: 3.4, lean: 1.5, dormer: 2, tall: true });
  // the door on the avenue: a porch of stone on two columns, a hall one looks into
  const f = F.find((q) => q.n[0] > 0.8)!, m = f.len * 0.55, y = Math.max(at(f, T, m), 0.2) + 0.06, g = f.part(m - 2.6, m + 2.6, 0.06);
  g.rect('inn', 0, 5.2, y, y + 3, 0.01, I(rgb(196, 184, 160), 1.5, 0.35)), g.pane(0.3, 4.9, y, y + 2.9, 0.1, 0.12, 1.1); for (const u of [0.3, 4.9]) { const q = g.xz(u, 2.1); k.tube('stone', q[0], q[1], 0.26, y - 0.5, y + 3.1, L(STONE), 14); }
  g.box('stone', -0.3, 5.5, y + 3.1, y + 3.8, 0, 2.6, L(shade(STONE, 1.06), 1.6, 0), true);
  k.detail(() => { door(g, 2.6, y, 0.14, 2, 2.5); for (const u of [0.3, 1.5, 3.7, 4.9]) g.box('metal', u - 0.05, u + 0.05, y, y + 3, 0.05, 0.16, L(DARK)); g.letters('sd_admin', 2.6, y + 3.28, 0.34, { col: rgb(74, 76, 80), d: 2.62, t: 0.05, night: 1, day: 0 }); disc(k, g.at(2.6, y + 3.08, 1.3), 0.25, I(rgb(255, 240, 214), 1, 3), 12); });
  gear(k, [[3450, 1311, 3, 2.4], [3440, 1313, 2.6, 2]], 25.1, 0.1);
  grow(k, T, [[3465.3, 1296, 6], [3465.6, 1312, 5.4], [3438, 1299, 8], [3433, 1295, 7], [3440, 1325, 6.4], [3450, 1324.5, 6]], 410);
}

/** Bands of white parapet and dark glass, storey by storey. `out`: how far each parapet stands before the glass. */
function bands(k: Kit, T: Land, f: Face, y0: number, n: number, fl: number, o: { out?: number; col?: Look; fin?: number; from?: number; u0?: number; u1?: number; step?: number; low?: boolean } = {}) {
  const a = o.u0 ?? 0, b = o.u1 ?? f.len, c = o.col ?? L(WHITE, 2.4, 0), out = o.out ?? 0.7, fin = o.fin ?? 4.8, nb = Math.max(1, Math.round((b - a) / fin));
  const lo = foot(f, T) - 0.6; if (!o.low) f.rect('conc', a, b, lo, y0 + 0.1, 0, L(shade(c.col, 0.72), 1.2, 0.6));
  for (let j = o.from ?? 0; j < n; j++) {
    const y = y0 + j * fl, e = (o.step ?? 0) * j; if (y + fl < at(f, T, (a + b) / 2)) continue;
    f.glass(a, b, y + 1.15, y + fl - 0.3, e - 0.02, { nu: Math.round((b - a) / 1.2), nv: 1, col: rgb(74, 90, 98), line: 0.04, use: 0 });
    f.box('conc', a, b, y + fl - 0.3, y + fl + 1.15, e - 0.2, e + out, c); f.rect('conc', a, b, y, y + 1.15, e, c);
  }
  k.detail(() => { for (let j = o.from ?? 0; j < n; j++) { const y = y0 + j * fl, e = (o.step ?? 0) * j; for (let i = 0; i <= nb; i++) { const u = a + ((b - a) * i) / nb; f.box('conc', Math.max(a, u - 0.16), Math.min(b, u + 0.16), y + 1.15, y + fl - 0.3, e, e + out * 0.7, c); } for (let i = 1; i < nb; i += 3) { const u = a + ((b - a) * (i + 0.5)) / nb; f.box('metal', u - 0.42, u + 0.42, y + 1.2, y + 1.85, e + 0.02, e + 0.36, L(rgb(190, 192, 188))), f.rect('metal', u - 0.36, u + 0.2, y + 1.26, y + 1.79, e + 0.37, L(rgb(70, 74, 76), 0, 0.06)); } } });
  return y0 + n * fl + 1.15;
}
/** The students' hall. */
export function unionHall(k: Kit) {
  const T = landFrom(UNION_ON), w: V2[] = [[3482.2, 1285.35], [3503.95, 1285.1], [3504.9, 1326], [3502.9, 1331.8], [3497, 1332], [3490.4, 1330.4], [3482.7, 1328]], F = k.faces(w), y0 = -1.6, n = 6, fl = 3.55, top = y0 + n * fl + 1.15;
  for (const f of F) bands(k, T, f, y0, n, fl, { out: 0.75, fin: 3.6, from: 0 });
  k.cap('conc', w, top - 0.5, L(rgb(128, 82, 68), 0.6, 0.6));
  // on its roof: a pavilion of slanting glass, white boxes, the mast
  k.block('conc', [[3489, 1297], [3499, 1296.8], [3499.4, 1310], [3489.4, 1310.2]], top - 0.5, top + 2.9, L(WHITE, 2, 1.1)); gear(k, [[3487, 1316, 3, 2.4], [3496, 1318, 4, 3]], top - 0.5, 0);
  k.detail(() => { const g = new Face(k, [3489.4, 1310.2], [3499.4, 1310]); g.glass(0.5, 9.5, top + 0.3, top + 2.4, 0.03, { nu: 7, nv: 1, col: PANE, line: 0.05 }); k.tube('metal', 3495, 1302, 0.05, top + 2.9, top + 8, L(rgb(180, 182, 180)), 8); for (const f of F) for (const h of [0.35, 0.75]) f.box('metal', 0, f.len, top + h - 0.02, top + h + 0.02, 0.2, 0.25, L(STEEL)); });
  // ---- the café: a drum of glass two storeys high at the corner by the gate, a white rim over it
  const c: V2 = [3488.4, 1329.6], r = 6.4, N = 18, a0 = -0.35, a1 = Math.PI + 0.35, P = (i: number, q = r): V2 => { const t = a1 + ((a0 - a1) * i) / N; return [c[0] + q * Math.cos(t), c[1] + q * 0.78 * Math.sin(t)]; }, gy = T(c[0], c[1] + 5), yf = gy + 0.25, yt = yf + 7;
  for (let i = 0; i < N; i++) {
    const f = new Face(k, P(i), P(i + 1)), s = f.n[0] * (P(i)[0] - c[0]) + f.n[1] * (P(i)[1] - c[1]) > 0 ? f : new Face(k, P(i + 1), P(i));
    s.rect('stone', 0, s.len, yf - 1.6, yf, 0.02, L(rgb(120, 118, 114), 0.9, 0.45)), s.pane(0, s.len, yf, yt, 0, 0.12, 1.15), s.box('conc', 0, s.len, yt, yt + 0.8, -0.3, 0.4, L(WHITE)); s.box('metal', 0, s.len, yf + 3.3, yf + 3.6, -0.2, 0.06, L(rgb(196, 200, 198)));
    k.detail(() => { s.box('metal', -0.05, 0.05, yf, yt, -0.08, 0.08, L(rgb(196, 200, 198)), true); for (const y of [yf + 2.3, yf + 5.6]) s.box('metal', 0, s.len, y - 0.03, y + 0.03, -0.05, 0.05, L(rgb(196, 200, 198)), true); });
  }
  const fan = Array.from({ length: N + 1 }, (_, i) => P(i, r - 0.1)); k.cap('conc', fan, yt + 0.8, L(rgb(150, 150, 146), 1.2, 1.2)), k.cap('inn', fan, yf + 0.01, I(rgb(150, 122, 92), 1.6, 0.1)), k.cap('inn', fan, yf + 3.35, I(rgb(214, 208, 196), 2, 0.3), true), k.cap('inn', fan, yf + 3.6, I(rgb(150, 122, 92), 1.6, 0.1)), k.cap('inn', fan, yt - 0.02, I(rgb(220, 216, 206), 2, 0.35), true);
  const bk = new Face(k, [c[0] - r, c[1] - 1.5], [c[0] + r, c[1] - 1.5]); bk.rect('inn', 0, bk.len, yf, yt, 0, I(rgb(206, 190, 164), 4, 0.25));
  k.detail(() => {
    bk.box('inn', 3, 9.6, yf, yf + 1.1, 0.3, 1, I(rgb(98, 70, 50), 3)), bk.box('inn', 3, 9.6, yf + 2, yf + 2.9, 0.02, 0.1, I(rgb(40, 44, 48), 3, 0.2)); for (let i = 0; i < 5; i++) bk.box('inn', 3.3 + i * 1.26, 4.3 + i * 1.26, yf + 2.1, yf + 2.8, 0.1, 0.12, I(rgb(232, 222, 200), 3, 0.7)); guest(k, ...bk.at(5.4, yf, 0.1), 0, false, rgb(52, 60, 76), rgb(26, 22, 20), 3);
    const R = rng(21); for (let i = 0; i < 9; i++) { const t = 0.3 + (i % 5) * 0.62, q = i < 5 ? 4.6 : 3, x = c[0] + q * Math.cos(t), z = c[1] + q * 0.78 * Math.sin(t), y = i % 2 ? yf : yf + 3.6; k.tube('inn', x, z, 0.36, y + 0.7, y + 0.74, I(rgb(176, 138, 96), 1), 10), k.tube('inn', x, z, 0.035, y, y + 0.7, I(rgb(40, 40, 42), 1), 6), guest(k, x + 0.62, y + 0.44, z, -1.57, true, rgb(90 + R() * 110, 84 + R() * 90, 84 + R() * 90), rgb(28, 24, 22), 1); }
  });
  // the shop beside it on the avenue and the door: real rooms under a canopy; the name over it
  const wf = F.find((f) => f.n[0] < -0.8)!, u0 = wf.len - 17, h = wf.part(u0, u0 + 13, 0.78), y = at(h, T, 4) + 0.1;
  h.box('conc', -0.3, 13.3, y - 1.6, y, -0.7, 0.05, L(shade(WHITE, 0.7), 1.2, 0)), h.box('metal', -0.3, 13.3, y + 3, y + 3.5, -0.7, 1.7, L(rgb(70, 74, 78), 1.5, 0), true); h.rect('inn', 0, 13, y, y + 3, -0.3, I(rgb(214, 204, 184), 2, 0.4)), h.pane(0, 13, y, y + 3, 0.02, 0.1, 1.1);
  k.detail(() => { for (let u = 0; u <= 13; u += 1.625) h.box('metal', u - 0.04, u + 0.04, y, y + 3, -0.06, 0.08, L(rgb(190, 194, 194))); door(h, 9, y, 0.08, 2, 2.4); h.letters('sd_union', 6.5, y + 3.12, 0.3, { col: rgb(226, 226, 220), d: 1.72, t: 0.04, day: 0.15, night: 1.3 }); for (let i = 0; i < 6; i++) h.box('inn', 0.4 + i * 1.2, 1.4 + i * 1.2, y + 0.1, y + 1.9, -0.28, -0.1, I([rgb(150, 92, 76), rgb(92, 116, 126), rgb(206, 186, 140)][i % 3], 1.4, 0.3)); });
  grow(k, T, [[3508, 1296, 6], [3509, 1318, 6.4]], 430);
}

/** The western halls: the long one in bands at the north, the glass one at the south end, and the lower part between it and the lawn. */
export function westHalls(k: Kit) {
  const T = landFrom(WEST_ON), N: V2[] = [[3344.9, 1275.95], [3341.3, 1236.2], [3348.15, 1235.8], [3347.55, 1227.2], [3364.2, 1226], [3365.05, 1234.35], [3372.05, 1233.15], [3376.05, 1276.5]];
  const c = L(rgb(176, 176, 170), 2.4, 0), y0 = 0.6, fl = 3.6, n = 6;
  const F = k.faces(N); for (const f of F) { if (f.len < 1) continue; bands(k, T, f, y0, n, fl, { col: c, out: 0.9, fin: 5.4, step: f.n[0] > 0.8 && f.len > 30 ? 0.22 : 0 }); }
  const top = y0 + n * fl + 1.15; k.cap('conc', N, top - 0.3, L(rgb(112, 112, 108), 2, 2));
  // the dark eaves and the ribbed metal roofs along the park side
  { const e = F.find((f) => f.n[0] > 0.8 && f.len > 30)!; e.box('metal', -0.3, e.len + 0.3, top, top + 0.55, -9, 2.6, L(rgb(62, 58, 56), 0.6, 0), true); e.glass(0.5, e.len - 0.5, top - 1.2, top, 0.9, { nu: 26, nv: 1, col: rgb(70, 84, 92), line: 0.05, use: 0 }); e.box('conc', -0.2, e.len, y0 - 1, top + 0.4, -0.4, 0.2, L(shade(c.col, 0.9), 0, 1.2)); }
  const wst = F.find((f) => f.n[0] < -0.8 && f.len > 30)!; for (let i = 0; i < 3; i++) wst.box('metal', 0.5, wst.len - 0.5, top - 0.2 + i * 0.5, top + 0.4 + i * 0.5, -3 - i * 2.2, -0.6 - i * 2.2, L(rgb(168, 174, 180), 0.4, 0));
  // ---- the glass hall
  const S: V2[] = [[3356.8, 1292.3], [3352.55, 1281.5], [3375.3, 1278.7], [3391.65, 1283.25], [3396.7, 1337.05], [3361.2, 1339.7]], G = k.faces(S), gn = 6, gt = y0 + gn * fl + 0.6;
  for (const f of G) {
    const l = f.len, lo = foot(f, T) - 0.6, gl = rgb(104, 136, 134), a = Math.max(y0, at(f, T, l / 2) + 0.1);
    if (f.n[0] < -0.6 || l < 10) { bands(k, T, f, y0, gn - 1, fl, { col: c, out: 0.6, fin: 5 }); f.rect('conc', 0, l, y0 + (gn - 1) * fl + 1, gt, 0.01, c); continue; }
    f.rect('stone', 0, l, lo, a + 0.2, 0, L(rgb(132, 130, 124), 1.2, 0.6)), f.glass(0.4, l - 0.4, y0 + fl, gt - 0.5, 0, { nu: Math.round(l / 1.35), nv: (gn - 1) * 2, col: gl, line: 0.035, use: 0 });
    for (let j = 1; j <= gn; j++) f.box('metal', 0, l, y0 + j * fl - 0.2, y0 + j * fl + 0.12, 0, 0.14, L(rgb(156, 170, 166)));
    for (const u of [0, l]) f.box('metal', Math.max(0, u - 0.4), Math.min(l, u + 0.4), lo, gt, -0.1, 0.2, L(rgb(150, 154, 152), 0, 1.8));
    k.detail(() => { const m = Math.round(l / 2.7); for (let i = 1; i < m; i++) f.box('metal', (i * l) / m - 0.035, (i * l) / m + 0.035, y0 + fl, gt - 0.5, 0, 0.13, L(rgb(176, 184, 182))); });
    // the ground floor clear, a lobby behind
    f.rect('inn', 0.4, l - 0.4, a, y0 + fl - 0.2, -2.6, I(rgb(198, 186, 162), 3, 0.28)), k.quad('inn', f.at(0.4, a + 0.02, 0), f.at(l - 0.4, a + 0.02, 0), f.at(l - 0.4, a + 0.02, -2.6), f.at(0.4, a + 0.02, -2.6), I(rgb(150, 144, 134), 1)), k.quad('inn', f.at(0.4, y0 + fl - 0.2, -2.6), f.at(l - 0.4, y0 + fl - 0.2, -2.6), f.at(l - 0.4, y0 + fl - 0.2, 0), f.at(0.4, y0 + fl - 0.2, 0), I(rgb(216, 212, 202), 2, 0.35)), f.pane(0.4, l - 0.4, a, y0 + fl - 0.2, 0.01, 0.12, 1.15);
    k.detail(() => { for (let u = 0.4; u < l; u += 2.02) f.box('metal', u - 0.04, u + 0.04, a, y0 + fl - 0.2, -0.05, 0.1, L(DARK)); for (let u = l * 0.5; u < l * 0.5 + 5; u += 2.6) door(f, u, a, 0.08, 2, 2.4); const R = rng(Math.round(l)); for (let u = 3; u < l - 2; u += 5) { const q = f.at(u, a + 0.02, -1.6); k.box('inn', q[0], a + 0.02, q[2], 0.9, 0.42, 0.34, 0.1, I(rgb(104, 122, 130), 1.5)), guest(k, q[0], a + 0.46, q[2], Math.atan2(f.n[0], f.n[1]), true, rgb(90 + R() * 110, 84 + R() * 90, 84 + R() * 90), rgb(28, 24, 22), 1.5); } });
  }
  k.cap('conc', S, gt - 0.4, L(rgb(150, 156, 156), 2, 2)); G.forEach((f) => f.box('metal', -0.4, f.len + 0.4, gt, gt + 0.4, -1.6, 1.5, L(rgb(168, 172, 170), 2.7, 0), true));
  gear(k, [[3370, 1300, 4, 3], [3372, 1318, 5, 3], [3382, 1326, 3, 3]], gt - 0.4, 0.09);
  grow(k, T, [[3402, 1292, 7], [3403, 1304, 6.4], [3404, 1318, 7], [3405, 1330, 6], [3382, 1232, 9], [3384, 1246, 10], [3386, 1262, 9]], 450);
}

/** The small hall for new firms, white boxes of windows turned this way and that, by the lane's mouth. */
export function firmsHall(k: Kit) {
  const T = landFrom(INCU_ON), ring: V2[] = [[3507.25, 1332.95], [3512.25, 1316.1], [3526.9, 1319.05], [3527.75, 1314.8], [3537.8, 1315.6], [3535.4, 1330.15], [3527.45, 1337]], F = k.faces(ring), y0 = 0.1, n = 5, fl = 3.7, top = y0 + n * fl;
  const c = L(rgb(196, 197, 193), 1.4, 1.85), R = rng(33);
  F.forEach((f) => {
    const l = f.len, lo = foot(f, T) - 0.6, s = f.n[1] > 0.3, nb = Math.max(1, Math.round(l / 1.5)), w = l / nb;
    const holes = []; for (let j = s ? 1 : 0; j < n; j++) for (let i = 0; i < nb; i++) { const y = y0 + j * fl; if (y + 0.5 < at(f, T, (i + 0.5) * w) + 0.3 || R() < 0.2) continue; const tall = R() < 0.55; holes.push({ u0: i * w + 0.22, u1: (i + 1) * w - 0.22, y0: y + (tall ? 0.3 : 1.5), y1: y + 3.1 }); }
    if (s) holes.push({ u0: 0.4, u1: l - 0.4, y0: Math.max(y0, at(f, T, l / 2) + 0.05), y1: y0 + 3.2 });
    f.wall('metal', 0, l, lo, top + 0.8, holes, c);
    for (const h of holes) { f.reveal('metal', h, 0.3, L(shade(c.col, 0.84))); if (h.y1 === y0 + 3.2) { fitOut(k, f, h.u0, h.u1, h.y0, h.y1, -0.25, ['office', 'cafe'], 3); k.detail(() => { for (let u = h.u0; u <= h.u1 + 0.01; u += (h.u1 - h.u0) / Math.max(2, Math.round((h.u1 - h.u0) / 1.5))) f.box('metal', u - 0.04, u + 0.04, h.y0, h.y1, -0.3, -0.16, L(DARK)); door(f, (h.u0 + h.u1) / 2, h.y0, -0.14); }); } else f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 1, nv: 2, col: rgb(88, 122, 120), line: 0.035 }); }
    f.box('metal', -0.05, l + 0.05, top + 0.6, top + 0.85, -0.3, 0.1, L(rgb(214, 214, 208)));
  });
  k.cap('conc', ring, top + 0.2, L(rgb(120, 122, 118), 1.5, 1.5)), gear(k, [[3520, 1327, 3, 2.2], [3530, 1324, 3, 2.6]], top + 0.2, 0.2);
  const g = F.find((f) => f.n[1] > 0.6)!; g.letters('sd_firms', g.len / 2, y0 + 3.45, 0.36, { col: rgb(70, 74, 78), d: 0.03, t: 0.05, night: 1, day: 0 });
}
