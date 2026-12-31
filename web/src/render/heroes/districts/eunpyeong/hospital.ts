// 은평: the general hospital at the foot of 앵봉산.
import { Face, rgb, shade, type Hole, type Kit, type Look, type V2 } from '../../kit';
import { cooler, DARK, L, rail, windows } from './parts';

/**
 * A slab of blue-green glass 80 m long and 85 m high, a glass shaft of 94 m at its street end and a helicopter deck on its roof, over
 * a stone block five storeys high whose far half is terracotta. Lengths are the map's outline, the block's depth, the heights of the
 * sills and the bay in the slab are measured from the street photograph and two views from above; the south wing is estimated.
 */
export function hospital(k: Kit) {
  const X0 = -852.6, X1 = -772.25, Z0 = -8498.3, ZM = -8461.3, ZT = -8430, ZS = -8405.9, HP = 29.6;
  const st = rgb(138, 128, 121), S = L(st, 1.35, 0.62), SI = L(shade(st, 0.65)), tc = rgb(142, 78, 58), T = L(tc, 1.35, 0.62), TI = L(shade(tc, 0.6)), gl = rgb(72, 100, 112), pane = rgb(104, 122, 130), white = L(rgb(160, 163, 164)), fr = L(rgb(108, 122, 128));
  const rect = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // ---- the stone block
  const rows: V2[] = [[9.7, 12.7], [14.7, 17.7], [19.6, 23.2], [24.4, 27.7]];
  /** One stretch of its wall over the open storey: slots of glass every 3.1 m, the top row open to the roof garden. */
  const slots = (f: Face, u0: number, u1: number, y0: number, y1: number, l: Look, inner: Look, skip: (u: number, r: number) => boolean = () => false, extra: Hole[] = []) => {
    const n = Math.max(1, Math.round((u1 - u0) / 3.15)), s = (u1 - u0) / n, hs: Hole[] = [], top: Hole[] = [];
    rows.forEach(([a, b], r) => { if (a > y0 && b < y1) for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * s; if (!skip(u, r)) (r === 3 ? top : hs).push({ u0: u - 0.42, u1: u + 0.42, y0: a, y1: b }); } });
    f.wall('stone', u0, u1, y0, y1, [...hs, ...top, ...extra], l);
    for (const h of hs) f.reveal('stone', h, 0.3, inner), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 1, nv: 3, col: pane, line: 0.045, use: 0 });
    for (const h of top) f.reveal('stone', h, 0.55, inner), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.55, L(rgb(58, 62, 66)));
    for (const h of extra) f.reveal('stone', h, 0.35, inner);
  };
  /** Glass set back under it, posts before it. */
  const foot = (f: Face, u0: number, u1: number, back = 2.2) => {
    f.glass(u0, u1, 0.9, 8.6, -back, { nu: Math.round((u1 - u0) / 1.25), nv: 5, col: rgb(92, 112, 104), line: 0.035, use: 2 });
    f.rect('stone', u0, u1, 0, 0.9, -back + 0.02, S);
    k.quad('metal', f.at(u0, 8.6, -back), f.at(u1, 8.6, -back), f.at(u1, 8.6, 0), f.at(u0, 8.6, 0), L(rgb(112, 114, 114), 1.2, 1.2));
    k.detail(() => { const n = Math.round((u1 - u0) / 1.25); for (let i = 0; i <= n; i += 1) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - 0.03, u + 0.03, 0.9, 8.6, -back, -back + 0.16, fr); } });
  };
  const N = new Face(k, [X1, Z0], [X0, Z0]), E = new Face(k, [X1, ZM], [X1, Z0]), Wf = new Face(k, [X0, Z0], [X0, ZM]);
  // north, along the street: stone, a glass joint, terracotta over a stone storey
  slots(N, 0, 40, 8.6, HP, S, SI, (u, r) => r === 3 && u > 6 && u < 11, [{ u0: 7, u1: 10.6, y0: 23.9, y1: 28 }]);
  N.glass(7, 10.6, 23.9, 28, -0.4, { nu: 3, nv: 3, col: rgb(70, 78, 80), line: 0.05, use: -1 });
  N.glass(40, 44, 8.6, HP, -0.5, { nu: 4, nv: 14, col: gl, line: 0.035, use: 0 });
  slots(N, 44, N.len, 13.9, HP, T, TI), slots(N, 44, N.len, 8.6, 13.9, S, SI);
  foot(N, 0, 44);
  slots(N, 44, N.len, 0, 8.6, S, SI);
  { const n = 10; for (let i = 0; i < n; i++) { const u = 45.5 + i * 3.5; N.glass(u, u + 0.85, 3.4, 6.6, 0.01, { nu: 1, nv: 3, col: pane, line: 0.045, use: 0 }); } }
  // east, round the corner: a great field of glass in the stone
  const field: Hole = { u0: E.len - 18.6, u1: E.len - 4.8, y0: 13.9, y1: 23.4 };
  slots(E, 0, E.len, 8.6, HP, S, SI, (u, r) => (r === 1 || r === 2) && u > field.u0 - 0.6 && u < field.u1 + 0.6, [field]);
  E.glass(field.u0, field.u1, field.y0, field.y1, -0.3, { nu: 9, nv: 9, col: pane, line: 0.04, use: 0 });
  foot(E, 0, E.len, 1.2);
  // west: terracotta, the way in under a long glass canopy
  slots(Wf, 0, Wf.len, 13.9, HP, T, TI), slots(Wf, 0, Wf.len, 8.6, 13.9, S, SI);
  foot(Wf, 0, Wf.len, 1);
  k.quad('pane', Wf.at(3, 5.2, 7), Wf.at(33, 5.2, 7), Wf.at(33, 5.6, 0), Wf.at(3, 5.6, 0), { col: [1, 1, 1], aux: [0.3, 1, 0] });
  k.detail(() => { for (let i = 0; i <= 15; i++) k.bar('metal', Wf.at(3 + i * 2, 5.15, 7), Wf.at(3 + i * 2, 5.55, 0), 0.12, 0.25, white); });
  Wf.rect('metal', 12, 24, 0.05, 3.2, -0.9, L(DARK)), Wf.glass(12.2, 23.8, 0.1, 3.1, -0.88, { nu: 8, nv: 1, col: rgb(60, 70, 72), line: 0.06, dark: false, use: 3 });
  // its roof: two gardens in red and straw, a gap between them
  k.roof('stone', rect(X0, X1, Z0, ZM), HP, 1.3, 0.45, S, L(rgb(126, 124, 118)));
  const bed = (x0: number, x1: number, sd: number) => {
    const y = HP - 1.0, c: V2 = [(x0 + x1) / 2 + sd, (Z0 + ZM) / 2 - sd], p: V2[] = [[x0, Z0 + 3], [(x0 * 2 + x1) / 3, Z0 + 3], [x1, Z0 + 3], [x1, ZM - 6], [(x0 + x1) / 2, ZM - 6], [x0, ZM - 6]];
    p.forEach((a, i) => k.cap('conc', [a, p[(i + 1) % p.length], c], y, L([rgb(84, 46, 42), rgb(112, 94, 64), rgb(84, 46, 42), rgb(84, 70, 46), rgb(78, 43, 40), rgb(116, 98, 68)][i])));
    k.ring('conc', rect(x0, x1, Z0 + 3, ZM - 6), HP - 1.3, y, L(rgb(104, 100, 94)));
  };
  bed(X1 - 32, X1 - 3, 3), bed(X0 + 3, X0 + 36, -4);
  // ---- the slab
  /** Curtain glass: a storey of 4.32 m in a clear strip and a tinted one, pale mullions. */
  const curtain = (f: Face, y0: number, y1: number, d = 0) => {
    const n = Math.max(2, Math.round(f.len / 1.35)), m = Math.round((y1 - y0) / 4.32), h = (y1 - y0) / m;
    for (let i = 0; i < m; i++) {
      const y = y0 + i * h;
      f.glass(0, f.len, y, y + h * 0.42, d, { nu: n, nv: 1, col: shade(gl, 1.12), line: 0.025, dark: false, use: -1 });
      f.glass(0, f.len, y + h * 0.42, y + h, d, { nu: n, nv: 2, col: shade(gl, 0.8), line: 0.025, dark: false, use: 0 });
    }
  };
  const HT = 85, slab = rect(X0 + 1.5, X1 - 9, ZM + 1.2, ZT);
  for (const f of k.faces(slab)) {
    curtain(f, f.n[1] > 0.9 ? 21 : f.n[0] < -0.9 ? 13 : 0.5, 78.9);
    f.rect('metal', 0, f.len, 78.9, 81.4, 0.03, L(rgb(96, 100, 102), 0.35, 0));
    curtain(f, 81.4, HT);
  }
  k.roof('metal', slab, HT, 0.8, 0.35, white);
  // the bay that stands out of it over the gap in the roof garden: white sills, one dark joint
  const nf = k.faces(slab).find((f) => f.n[1] < -0.9)!, b0 = nf.len * 0.4, b1 = nf.len * 0.7, b = [nf.xz(b0, 7.5), nf.xz(b1, 7.5), nf.xz(b1, 0), nf.xz(b0, 0)];
  for (const f of k.faces(b)) {
    if (f.n[1] > 0.9) continue;
    curtain(f, HP - 2, 78.6);
    k.detail(() => { for (let y = HP + 2.2; y < 78; y += 4.32) f.box('metal', 0, f.len, y - 0.09, y + 0.09, 0, 0.16, L(rgb(156, 164, 166))); });
    if (f.n[1] < -0.9) f.box('metal', f.len * 0.5 - 0.3, f.len * 0.5 + 0.3, HP - 2, 78.4, 0, 0.06, L(DARK));
  }
  k.cap('metal', b, 78.6, white);
  // the shaft at the street end, cut off over the lobby
  const shaft = rect(X1 - 9, X1 - 0.6, ZM + 3.6, ZT - 1.5);
  for (const f of k.faces(shaft)) f.n[0] < -0.9 ? f.rect('metal', 0, f.len, HT, 94, 0, white) : curtain(f, 15, 94);
  k.cap('metal', shaft, 94, white), k.cap('metal', shaft, 15, L(rgb(120, 126, 128)), true);
  const lobby = rect(X1 - 9, X1 - 3, ZM, ZT);
  for (const f of k.faces(lobby)) f.glass(0, f.len, 0.2, 14.4, 0, { nu: Math.round(f.len / 1.4), nv: 7, col: rgb(80, 104, 108), line: 0.035, use: 2 });
  k.cap('metal', lobby, 14.4, white);
  // roof: a canopy on posts running into the helicopter deck, chillers, a white shed
  const y = HT + 2.6, cx = X1 - 9, can = rect(X1 - 46, X1 - 9, ZM + 0.4, ZM + 9), deck = rect(X1 - 58, X1 - 30, ZM + 0.2, ZT - 3);
  for (const [p, h] of [[can, 0.9], [deck, 1.3]] as [V2[], number][]) k.ring('metal', p, y + 1, y + 1 + h, white), k.cap('metal', p, y + 1 + h, white), k.cap('metal', p, y + 1, L(rgb(120, 124, 126)), true);
  const dm: V2 = [X1 - 44, (ZM + ZT) / 2 - 1.5], circle = (r: number, n = 32): V2[] => Array.from({ length: n }, (_, i) => [dm[0] + Math.cos((i / n) * 6.2832) * r, dm[1] + Math.sin((i / n) * 6.2832) * r]);
  k.cap('conc', rect(X1 - 57, X1 - 31, ZM + 1.2, ZT - 4), y + 2.32, L(rgb(78, 112, 92)));
  k.cap('conc', circle(5.2), y + 2.34, L(rgb(196, 196, 190)), false, [circle(4.8)]);
  for (const [a, c, w, d] of [[-1.5, 0, 0.35, 2.6], [1.5, 0, 0.35, 2.6], [0, 0, 1.3, 0.35]]) k.box('conc', dm[0] + a, y + 2.32, dm[1] + c, w, 0.03, d, 0, L(rgb(196, 196, 190)));
  for (let x = X1 - 55; x < cx - 2; x += 8) for (const z of [ZM + 2.5, ZM + 7]) k.tube('metal', x, z, 0.3, HT - 0.8, y + 1, white, 8);
  k.box('metal', X0 + 9, HT - 0.8, ZT - 9, 5, 7.6, 5, 0, L(rgb(158, 160, 164), 1.4, 0)), k.box('metal', X0 + 18.5, HT - 0.6, ZT - 13, 4, 3.6, 8, 0, L(rgb(104, 110, 112), 0.4, 0.5));
  k.detail(() => { const g = k.faces(slab).find((f) => f.n[1] > 0.9)!; for (let i = 0; i < 6; i++) cooler(g, 20 + i * 1.5, HT - 0.8, -8, true); rail(k, new Face(k, [X1 - 30, ZM + 0.2], [X1 - 58, ZM + 0.2]), [[0, y + 2.3, 0], [28, y + 2.3, 0]], 1, white, 2, 2); });
  // ---- the south wing in stone and terracotta (seen only at a distance)
  const wing: V2[] = [[X0, ZT], [X1 - 3, ZT], [X1, -8379.6], [-815.5, -8379.65], [-815.45, ZS], [X0, ZS]];
  for (const f of k.faces(wing)) {
    if (f.n[1] < -0.9) continue;
    slots(f, 0, f.len, 8.6, 21, S, SI), slots(f, 0, f.len, 0, 8.6, f.n[0] > 0.5 ? T : S, SI);
    const n = Math.floor(f.len / 3.5);
    for (let i = 0; i < n; i++) f.glass(i * 3.5 + 1.2, i * 3.5 + 2.1, 3.2, 6.6, 0.01, { nu: 1, nv: 3, col: pane, line: 0.045, use: 0 });
  }
  k.roof('stone', wing, 21, 1, 0.4, S);
  // ---- names, and the plate with the cross
  const text = 'eunpyeong_hosp' as never, col = rgb(188, 192, 194);
  nf.letters(text, 21, 81.7, 2.3, { col, d: 0.06, t: 0.2, day: 0.12, night: 1.3 });
  const cross = (f: Face, u: number, v: number, r: number) => {
    const navy = L(rgb(46, 66, 108));
    f.plate('metal', Array.from({ length: 24 }, (_, i): V2 => [u + Math.cos(i * 0.2618) * r, v + Math.sin(i * 0.2618) * r]), 0.05, 0.3, navy, navy);
    for (const [w, h] of [[0.6, 0.2], [0.2, 0.6]]) f.rect('face', u - r * w, u + r * w, v - r * h, v + r * h, 0.32 + w * 0.01, { col: rgb(200, 204, 206), aux: [0.1, 1.2, 0] });
  };
  cross(nf, 11, 82.9, 1.7);
  const sh = k.faces(shaft).find((f) => f.n[0] > 0.9)!;
  cross(sh, sh.len / 2, 88.5, 2.4);
  sh.letters(text, sh.len / 2, 82.6, 2, { col, d: 0.06, t: 0.2, day: 0.12, night: 1.3 });
  const dk = rgb(72, 76, 84);
  N.letters(text, 6.6, 28.05, 1.25, { col: dk, d: 0.06, t: 0.16, day: 0.02, night: 0.7 });
  E.letters(text, E.len - 6.6, 28.05, 1.25, { col: dk, d: 0.06, t: 0.16, day: 0.02, night: 0.7 });
  annex(k, S, SI, T, TI);
}

/** The research building beside it: stone with a terracotta corner, a sunk loggia, an open well in its roof. */
function annex(k: Kit, S: Look, SI: Look, T: Look, TI: Look) {
  const r: V2[] = [[-926.9, -8482.5], [-899.2, -8481.8], [-900.45, -8429.8], [-928.1, -8430.5]], H = 30, pane = rgb(74, 86, 94);
  for (const f of k.faces(r)) {
    const n = Math.round(f.len / 3.4), s = f.len / n, hs: Hole[] = [], red = f.n[1] < -0.9 || f.n[0] < -0.9, ru: V2 = f.n[1] < -0.9 ? [f.len * 0.42, f.len] : [0, f.len * 0.42];
    for (let i = 1; i < 7; i++) for (let j = 0; j < n; j++) { const u = (j + 0.5) * s; if (!(red && i > 3 && u > ru[0] - 0.8 && u < ru[1] + 0.8)) hs.push({ u0: u - 0.5, u1: u + 0.5, y0: 1.2 + i * 3.9, y1: 3.4 + i * 3.9 }); }
    if (red) {
      const a = Math.max(0, ru[0]), b = Math.min(f.len, ru[1]), lg = [16.6, 20.5, 24.4].map((y) => ({ u0: a + 1.6, u1: b - 1.6, y0: y, y1: y + 2.5 }));
      windows(k, f, 'stone', 0, a, 0, H, hs.filter((h) => h.u1 < a), S, { r: 0.25, nu: 1, nv: 2, col: pane, inner: SI });
      windows(k, f, 'stone', b, f.len, 0, H, hs.filter((h) => h.u0 > b), S, { r: 0.25, nu: 1, nv: 2, col: pane, inner: SI });
      windows(k, f, 'stone', a, b, 0, 15.4, hs.filter((h) => h.u0 > a && h.u1 < b && h.y1 < 15.4), S, { r: 0.25, nu: 1, nv: 2, col: pane, inner: SI });
      f.wall('stone', a, b, 15.4, H, lg, T);
      for (const h of lg) f.reveal('stone', h, 1.5, TI), f.glass(h.u0, h.u1, h.y0, h.y1, -1.5, { nu: 6, nv: 2, col: pane, line: 0.05, use: 0 }), f.box('metal', h.u0, h.u1, h.y0, h.y0 + 1, -0.2, -0.12, L(rgb(130, 134, 136), 0.15, 0));
    } else windows(k, f, 'stone', 0, f.len, 0, H, hs, S, { r: 0.25, nu: 1, nv: 2, col: pane, inner: SI });
    f.glass(3, f.len - 3, 0.1, 3.4, 0.01, { nu: Math.round(f.len / 1.6), nv: 1, col: rgb(56, 66, 70), line: 0.06, use: 2 });
  }
  k.roof('stone', r, H, 1.2, 0.4, S, L(rgb(108, 94, 68)));
  k.box('stone', -905, H - 1.2, -8436, 4, 4.4, 5, 0, S), k.box('metal', -921, H - 1.2, -8437, 3, 2.2, 6, 0, L(rgb(112, 116, 118), 0.4, 0.5));
}
