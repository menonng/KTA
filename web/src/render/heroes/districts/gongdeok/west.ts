// 마포대로's west side: the hotel under a copper-lined roof, the office tower with a round green corner, the hotel of dark squares.
import { Face, inset, rgb, rng, shade, type Kit, type Look, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, doors } from '../ydp/fittings';
import { awning, back, coping, DARK, fin, floors, front, grid, hedge, L, parapet, roofRow, service, skin, slat, spans, STEEL, topGear, WARM, WHITE, type Span } from './parts';

/** 마포대로 67: dark slate in thin upright strips, a glass storey on top under a wide roof lined with copper wood. */
export function noeul(k: Kit) {
  const W: V2 = [1980.9, 1719.1], N: V2 = [2026.5, 1682.65], E: V2 = [2042.7, 1703.8], S: V2 = [1999.35, 1741.45], ring = [W, S, E, N];
  const SW = new Face(k, W, S), SE = new Face(k, S, E), NE = new Face(k, E, N), NW = new Face(k, N, W), a = SW.len, w = SE.len;
  const P = 14.4, F = 3.3, n = 19, Q = 41.6, T = 80, low = P + 16 * F + 1.2, slate = L(rgb(52, 49, 52), 0.62, 3.3), pale = L(rgb(92, 88, 90), 0, 1.65), pane = rgb(52, 62, 78), copper = L(rgb(128, 96, 70), 0.3, 0), dk = L(rgb(40, 40, 44), 2.4, 0);
  const warm = (v: number): Look => ({ col: rgb(150, 124, 92), aux: [0.02, v * 2, 0] });
  // 마포대로: ten columns of windows, each with a fillet of light up one side
  const cols = Array.from({ length: 10 }, (_, i) => [1 + i * 4, 2.75 + i * 4] as Span), rows = floors(P + 1.6, n, F, 0.35, 2.75);
  grid(k, SE, 0, Q, P, T, cols, rows, { look: slate, band: dk, r: 0.3, out: 0, up: true, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.05, use: 1 }) });
  const r = rng(12);
  cols.forEach(([, b], i) => {
    if (!i) return;
    const y0 = P + 2 + Math.floor(r() * 3) * F, y1 = T - 1.5 - Math.floor(r() * 4) * F;
    SE.rect('face', b + 0.06, b + 0.18, y0, y1, 0.03, warm(1.6));
  });
  // the lower end of the block: all glass, a dark balcony slab at every floor running past the corner
  for (const [f, u0, u1] of [[SE, Q, w], [NE, 0, 9]] as [Face, number, number][]) {
    skin(f, u0, u1, P + F * 2, low, 1.6, F, pane, { d: -0.35, use: 1, line: 0.05 });
    for (let i = 2; i <= 16; i++) f.box('metal', u0, u1 + (f === SE ? 0.7 : 0), P + 1.2 + i * F - 0.32, P + 1.2 + i * F, -0.4, 0.7, dk);
    k.detail(() => {
      for (let u = u0 + 1.6; u < u1; u += 3.2) fin(f, u, 0.1, P + F * 2, low - 0.3, -0.35, 0.1, dk);
    });
  }
  SE.reveal('metal', { u0: Q, u1: w, y0: P, y1: low }, 0.35, dk);
  // the open terrace under it, lined with copper wood
  for (const [f, u0, u1] of [[SE, Q, w], [NE, 0, 9]] as [Face, number, number][]) f.box('metal', u0, u1, P + F * 2 - 0.5, P + F * 2 + 0.05, -5, 0.7, copper);
  SE.part(Q, w, -5).glass(0, w - Q, P + 0.6, P + F * 2 - 0.5, 0, { nu: 9, nv: 2, col: rgb(120, 96, 70), use: 3, line: 0.05 });
  for (const u of [Q + 0.5, Q + 6, w - 0.6]) SE.box('metal', u - 0.3, u + 0.3, P, P + F * 2, -0.9, -0.3, copper);
  // the lane side: bare slate, a slot of windows with its own line of light
  const slot: Span = [16.7, 18.1];
  grid(k, SW, 0, a, P, T, [slot], rows, { look: slate, band: dk, r: 0.5, out: 0, up: true, glass: () => ({ nu: 1, nv: 1, col: pane, line: 0.05, use: 1 }) });
  SW.rect('stone', 0, 15.4, 0, P, 0, slate);
  SW.rect('face', slot[1] + 0.05, slot[1] + 0.2, P + 0.6, T - 6, 0.03, warm(1.6));
  k.detail(() => {
    // paler strips let into the slate, scattered
    for (let i = 0; i < 70; i++) {
      const u = 0.6 + r() * (a - 1.6), y = P + r() * (T - P - 6), h = 1.5 + r() * 3;
      if (u + 0.2 > slot[0] - 0.3 && u < slot[1] + 0.4) continue;
      SW.box('stone', u, u + 0.16, y, y + h, 0, 0.05, pale);
    }
    for (let i = 0; i < 46; i++) {
      const u = 3.1 + Math.floor(r() * 10) * 4 + r() * 1.3, y = P + r() * (T - P - 6), h = 1.5 + r() * 3;
      SE.box('stone', u, u + 0.16, y, y + h, 0, 0.05, pale);
    }
  });
  grid(k, NW, 0, NW.len, 0, T, spans(1, NW.len - 1, 12, 1.75), rows, { look: slate, band: dk, r: 0.25, out: 0, up: true, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.05, use: 1 }) });
  NE.rect('stone', 9, NE.len, 0, low, 0, slate);
  const c0 = SE.xz(Q, 0), c1 = NW.xz(NW.len - (Q / w) * NW.len, 0), up = [W, S, c0, c1];
  new Face(k, c0, c1).rect('stone', 0, Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), low - 0.2, T, 0, slate);
  k.cap('conc', [c0, E, N, c1], low, L(rgb(108, 108, 106)));
  for (const f of [new Face(k, c0, E), new Face(k, E, N), new Face(k, N, c1)]) {
    f.box('metal', 0, f.len, low, low + 0.12, -0.3, 0.3, dk);
    k.detail(() => f.pane(0, f.len, low + 0.1, low + 1.2, -0.1, 0.1, 1));
  }
  // the slab, the glass storey, the roof with its copper underside
  k.block('metal', inset(up, -0.75), T, T + 0.9, dk, true);
  const g = inset(up, 0.5);
  for (const f of k.faces(g)) skin(f, 0, f.len, T + 0.9, T + 6.3, 1.5, 5.4, rgb(118, 132, 140), { use: 3, line: 0.05 });
  k.block('metal', inset(up, -2.3), T + 6.8, T + 7.6, dk);
  k.cap('metal', inset(up, -2.3), T + 6.8, copper, true);
  k.ring('metal', inset(up, -0.6), T + 6.3, T + 6.8, copper);
  k.cap('metal', inset(up, -0.6), T + 6.3, copper, true);
  topGear(k, inset(up, 5), T + 7.6, 21, { col: rgb(96, 96, 98), h: 3.4 });

  // the podium: three glass storeys round the corner, dark eaves edged with copper, posts of steel
  const u0 = 15.4, o = 1.5, eave = (y: number, out: number) => {
    const p = [SW.xz(u0, out), [S[0] + (SW.n[0] + SE.n[0]) * out, S[1] + (SW.n[1] + SE.n[1]) * out] as V2, SE.xz(w + 1.2, out), SE.xz(w + 1.2, -1.5), SE.xz(1.5, -1.5), SW.xz(u0, -1.5)];
    k.block('metal', p, y, y + 0.5, dk);
    k.cap('metal', p, y, copper, true);
    k.ring('metal', inset(p, -0.04), y + 0.1, y + 0.24, copper);
  };
  eave(P - 0.5, o);
  eave(8.7, o * 0.7);
  eave(4.4, 0.5);
  for (const [f, p, q] of [[SW, u0, a], [SE, 0, w]] as [Face, number, number][]) {
    // (the last stretch of the lane side looks into the corner shop from its flank: lit glass is enough)
    const e = f === SW ? q - 6.8 : q;
    if (e < q) f.glass(e, q, 0.1, 8.7, -0.42, { nu: 5, nv: 3, col: rgb(116, 104, 88), use: 3, line: 0.05 });
    fitOut(k, f, p, e, 0.1, 4.4, -0.4, ['cafe', 'lobby', 'office', 'lobby', 'bakery'], f === SW ? 1 : 2);
    // (upstairs the restaurant over the middle of the front; the rest of that floor is glass with the baked rooms)
    if (f === SE) { const c0 = p + 12, c1 = p + 26; fitOut(k, f, c0, c1, 4.9, 8.7, -0.5, ['cafe', 'office'], 2); for (const [x, y] of [[p, c0], [c1, e]]) f.glass(x, y, 4.9, 8.7, -0.5, { nu: Math.round((y - x) / 1.33), nv: 1, col: rgb(92, 82, 70), line: 0.05, use: 2 }); }
    else f.glass(p, e, 4.9, 8.7, -0.5, { nu: Math.round((e - p) / 1.33), nv: 1, col: rgb(92, 82, 70), line: 0.05, use: 2 });
    f.glass(p, q, 9.2, P - 0.5, -0.7, { nu: Math.round((q - p) / 1.8), nv: 1, col: rgb(116, 104, 88), use: 3, line: 0.05 });
    for (let u = p + 0.3; u < q; u += 4) {
      f.box('metal', u - 0.12, u + 0.12, 0, P - 0.5, -0.35, -0.05, dk);
      f.rect('face', u - 0.03, u + 0.03, 0.4, 4.2, -0.04, warm(1.3));
    }
    k.detail(() => {
      for (let u = p + 1.3; u < q; u += 1.33) f.box('metal', u - 0.03, u + 0.03, 0, P - 0.5, -0.4, -0.3, L(DARK));
      f.pane(p, q, 9.2, 10.2, 0.6, 0.08, 1);
    });
  }
  // the hotel's own door at the far end: a slate wall leaning out over it
  SE.box('stone', w - 13, w + 0.4, 8.7, P + 1.4, -0.5, 1.1, slate);
  SE.part(w - 13, w + 0.4, 1.1).letters('gongdeok_noeul', 6.7, 11.2, 1.05, { col: WHITE, d: 0.02, t: 0.1, day: 0.14, night: 1.3 });
  awning(k, SE, w - 10, w - 3, 4.1, 0.45, 4.6, dk, 1);
  for (const u of [w - 9.7, w - 3.3]) SE.box('metal', u - 0.1, u + 0.1, 0, 4.1, 4.2, 4.4, L(STEEL));
  const sg = { col: WHITE, side: rgb(96, 98, 102), day: 0.16, night: 1.4, d: 0.05, t: 0.16 };
  SW.letters('gongdeok_noeul', a - 5.2, T - 4, 1.5, sg);
  SW.letters('gongdeok_hotel', a - 5.2, T - 6.3, 1.5, sg);
  SE.part(0, Q, 0.75).letters('gongdeok_noeul_en', 11, T + 0.08, 0.72, { ...sg, d: 0, track: 0.06 });
  // at the street: the hotel's doors under their slab with a mat and two tubs, the shops' doors, a step all along, lamps in the eaves
  const cu = L(rgb(122, 92, 66)), step = L(rgb(112, 108, 104), 1.2, 0);
  SE.box('stone', 0, w, 0, 0.1, -0.5, 0.35, step), SW.box('stone', u0, a, 0, 0.1, -0.5, 0.35, step), SE.box('stone', w - 10.2, w - 2.8, 0, 0.1, 0.35, 4.6, L(rgb(112, 108, 104), 0.9, 0.9));
  for (const u of [w - 8.1, w - 6.4]) doors(SE, u, u + 1.6, 0.11, 2.75, -0.28, cu); for (const u of [6.1, 20.7, 34]) doors(SE, u, u + 1.9, 0.11, 2.6, -0.28, cu); doors(SW, u0 + 1.4, u0 + 3.2, 0.11, 2.6, -0.28, cu);
  k.detail(() => {
    SE.box('conc', w - 8.3, w - 4.6, 0.1, 0.115, 0.4, 2.2, L(rgb(48, 50, 52)));
    for (const u of [w - 9.1, w - 4, 4.9, 19.4, 32.8]) { const p = SE.xz(u, 0.75); k.tube('conc', p[0], p[1], 0.27, 0, 0.62, L(rgb(62, 58, 56)), 12), k.shrub(p[0], 0.58, p[1], 0.5, Math.floor(u * 17)); }
    for (const [f, p, q] of [[SE, 0, w], [SW, u0, a]] as [Face, number, number][]) for (const y of [4.4, 8.7]) for (let u = p + 1; u < q; u += 2.66) k.quad('lamp', f.at(u - 0.07, y - 0.006, 0.18), f.at(u + 0.07, y - 0.006, 0.18), f.at(u + 0.07, y - 0.006, 0.32), f.at(u - 0.07, y - 0.006, 0.32), L(WARM));
    for (const u of [14, 27.4]) SE.box('metal', u - 0.35, u + 0.35, 0.1, 1.35, 0.85, 0.9, L(rgb(46, 42, 42)), true), SE.pic('menu', u - 0.31, u + 0.31, 0.2, 1.3, 0.905, 0.1, 0, 'sign');
  });
  SE.wash(w - 12.5, w, P + 1.2, 9, 1.13, rgb(44, 38, 30)), SE.wash(w - 10, w - 3, 4, 0.3, -0.2, rgb(52, 42, 28));
  service(k, NW, P, { col: rgb(74, 70, 72) }), roofRow(k, new Face(k, c0, E), 1, 8, low, -2.5, 661, { units: 3, tank: 0, vents: 2 }), roofRow(k, new Face(k, E, N), 11, 26, low, -2.5, 662, { tank: 0 }), camera(SE, 30, 4), camera(SW, a - 1, 4);
}

/** 마포대로 73: pale panels ruled in bands, a shaft of green glass at one corner and a drum of it at the other, a wing for a roof. */
export function greenHub(k: Kit) {
  const S1: V2 = [2072.95, 1669.25], S0: V2 = [2069.65, 1671.05], W: V2 = [2049.8, 1651.3], N: V2 = [2078.1, 1625.05], E0: V2 = [2092.05, 1639.25];
  const arc: V2[] = [[2091.1, 1651.05], [2092.35, 1647.35], [2093.15, 1643.35], [2092.05, 1639.25]], ring = [S1, ...arc, N, W, S0];
  const SE = new Face(k, S1, arc[0]), SW = new Face(k, W, S0), NW = new Face(k, N, W), NE = new Face(k, E0, N);
  const G = 13.6, n = 19, F = 3.7, T = G + n * F, panel = L(rgb(166, 163, 164), 1.4, 0.62), green = rgb(60, 100, 108), pane = rgb(80, 112, 118), white = L(rgb(178, 179, 177), 1.4, 0), base = L(rgb(142, 132, 125), 1.2, 0.6);
  const vent = (f: Face, u: number, y: number) => f.box('glass', u, u + 0.8, y, y + 0.6, 0.02, 0.3, L(rgb(30, 38, 42), 0, 0, -1));
  const r = rng(31);
  // the lane: a narrow window and a wide one on every floor, white bands ruled through
  const cols: Span[] = [[3.2, 4.6], [7.2, 14.6], [21, 22.2]];
  grid(k, SW, 0, SW.len - 5.6, G, T, cols, floors(G, n, F, 1.3, 2.9), { m: 'metal', look: panel, r: 0.2, out: 0.004, glass: (i) => ({ nu: i === 1 ? 5 : 1, nv: 1, col: pane, line: 0.05 }) });
  // the shaft of green glass before the corner
  skin(SW, SW.len - 5.6, SW.len, G, T + 1.5, 1.9, F / 2, green, { d: 0.1, line: 0.04, dark: false });
  skin(new Face(k, S0, S1), 0, 3.76, G, T + 1.5, 1.9, F / 2, green, { d: 0.05, line: 0.04, dark: false });
  // 마포대로: ribbons between pale bands, openable lights in them
  grid(k, SE, 0, SE.len, G, T, [[0.5, SE.len]], floors(G, n, F, 1.35, 3.25), { m: 'metal', look: white, r: 0.2, out: 0, glass: () => ({ nu: 14, nv: 1, col: pane, line: 0.045 }) });
  // the drum: all glass, a white rib at every floor
  const drum = arc.slice(0, -1).map((p, i) => new Face(k, p, arc[i + 1]));
  for (const f of [...drum, NE]) {
    const m = f === NE ? 10 : f.len;
    skin(f, 0, m, G, T + 3.2, 1.45, F / 2, green, { line: 0.03 });
    for (let i = 0; i <= n; i++) slat(f, -0.02, m + 0.02, G + i * F - 0.12, G + i * F + 0.12, 0, 0.18, white);
  }
  grid(k, NE, 10, NE.len, G, T, spans(10.6, NE.len, 3, 2), floors(G, n, F, 1.3, 2.9), { m: 'metal', look: panel, r: 0.2, out: 0.004, glass: () => ({ nu: 2, nv: 1, col: pane, line: 0.05 }) });
  back(k, NW, 0, T, 22, panel, pane, 0, 'metal');
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) vent(SE, 1.6 + Math.floor(r() * 12) * 1.8, G + i * F + 2.4);
      vent(SW, 8.6 + Math.floor(r() * 4) * 1.4, G + i * F + 2.2);
    }
  });
  const roof = parapet(k, 'metal', ring, T, 1.2, 0.4, white);
  topGear(k, inset(roof, 3), T - 1.2, 14, { col: rgb(176, 176, 174), h: 4.2, mast: 6 });
  // the wing over 마포대로 and the drum, held off the roof on struts
  const wing = [new Face(k, S1, arc[0]), ...drum], tip = [...wing.map((f) => f.a), arc[3]], out = tip.map((p, i) => {
    const f = wing[Math.min(i, wing.length - 1)], g = wing[Math.max(0, i - 1)], v: V2 = [f.n[0] + g.n[0], f.n[1] + g.n[1]], l = Math.hypot(...v);
    return [[p[0] + (v[0] / l) * 2.6, p[1] + (v[1] / l) * 2.6], [p[0] - (v[0] / l) * 2.2, p[1] - (v[1] / l) * 2.2]] as [V2, V2];
  });
  const ws = L(rgb(128, 128, 128), 0.8, 0), yo = T + 5.2, yi = T + 3.4;
  for (let i = 0; i + 1 < out.length; i++) {
    const [a, b] = out[i], [c, d] = out[i + 1];
    k.quad('metal', [b[0], yi, b[1]], [d[0], yi, d[1]], [c[0], yo, c[1]], [a[0], yo, a[1]], ws);
    k.quad('metal', [a[0], yo - 0.25, a[1]], [c[0], yo - 0.25, c[1]], [d[0], yi - 0.25, d[1]], [b[0], yi - 0.25, b[1]], ws);
    k.quad('metal', [a[0], yo - 0.25, a[1]], [a[0], yo, a[1]], [c[0], yo, c[1]], [c[0], yo - 0.25, c[1]], ws);
    k.quad('metal', [a[0], yo, a[1]], [a[0], yo - 0.25, a[1]], [c[0], yo - 0.25, c[1]], [c[0], yo, c[1]], ws);
  }
  k.detail(() => {
    for (let i = 0; i <= 9; i++) k.bar('metal', SE.at((SE.len * i) / 9, T - 0.3, -0.6), SE.at((SE.len * i) / 9, T + 4.5, 1.4), 0.14, 0.14, ws);
  });
  // three floors of stone below: shops, a clinic's boards over them, the round corner glazed
  const fs = [SE, SW, NE];
  for (const f of fs) {
    const q = Math.max(3, Math.round(f.len / 4.6));
    front(k, f, 0, f.len, 0, 4.4, q, 0.8, f === SE ? ['bank', 'cafe', 'bakery', 'office', 'market'] : ['market', 'cafe', 'beauty', 'clothes'], 3, { look: base, deep: 0.5, door: 2 });
    f.rect('stone', 0, f.len, 4.4, 5.6, 0, base);
    // (each shop's own board between its piers, no two alike)
    const own = [rgb(44, 70, 66), rgb(58, 50, 44), rgb(70, 66, 64), rgb(42, 46, 58), rgb(116, 108, 96), rgb(84, 52, 46)];
    for (let i = 0; i < q; i++) { const a = (i * f.len) / q + 0.5, b = ((i + 1) * f.len) / q - 0.5, c = own[(i + (f === SE ? 0 : 3)) % 6], h = (i % 3) * 0.06; f.box('metal', a, b, 4.5 + h, 5.5 - h, -0.1, 0.12 + (i % 2) * 0.05, L(c, 0, 0)), k.detail(() => { for (const y of [4.5 + h, 5.46 - h]) f.box('metal', a - 0.02, b + 0.02, y, y + 0.04, 0, 0.2, L(shade(c, 0.6))); }); }
    grid(k, f, 0, f.len, 5.6, G, spans(0.3, f.len - 0.3, q, 3), [[6.3, 8.4], [9.9, 12.2]], { look: base, r: 0.25, out: 0.01, glass: () => ({ nu: 3, nv: 1, col: pane, line: 0.05 }) });
  }
  for (const f of drum) {
    skin(f, 0, f.len, 5, G, 1.45, F / 2, green, { use: 2 });
    fitOut(k, f, 0, f.len, 0.1, 4.6, 0, ['cafe'], 2);
    f.box('metal', 0, f.len, 4.6, 5, -0.1, 0.3, white);
  }
  new Face(k, S0, S1).rect('stone', 0, 3.76, 0, G, 0, base);
  const s = { d: 0.12, t: 0.07, day: 0.14, night: 1.2 };
  const bc = (i: number) => ((i + 0.5) * SE.len) / Math.max(3, Math.round(SE.len / 4.6)), sc = (i: number) => ((i + 0.5) * SW.len) / Math.max(3, Math.round(SW.len / 4.6));
  SE.letters('gongdeok_duna', bc(2), 4.76, 0.48, { ...s, col: rgb(196, 214, 210) });
  SE.letters('gongdeok_cafe', bc(3), 4.78, 0.44, { ...s, col: WHITE });
  SE.letters('gongdeok_clinic', bc(5), 4.82, 0.38, { ...s, col: rgb(226, 190, 120) });
  SW.box('face', sc(2) - 1.9, sc(2) + 1.9, 4.5, 5.5, 0.12, 0.3, { col: rgb(206, 96, 48), aux: [0.12, 0.9, 0] });
  SW.letters('gongdeok_gg', sc(2), 4.72, 0.56, { ...s, d: 0.3, t: 0.04, col: WHITE });
  SW.letters('gongdeok_ortho', sc(4), 4.82, 0.4, { ...s, col: WHITE });
  // clinics upstairs write on their windows; tubs by the doors, a hedge before the drum, lamps on the piers; the back and the roof
  k.detail(() => { const id = ['gongdeok_w1', 'gongdeok_w4', 'gongdeok_w3', 'gongdeok_w5', 'gongdeok_w2'] as const, q = Math.max(3, Math.round(SE.len / 4.6)); for (let i = 0; i < q; i += 2) SE.letters(id[(i / 2) % 5], ((i + 0.5) * SE.len) / q, 7, 0.6, { col: [rgb(206, 212, 210), rgb(128, 168, 150), rgb(70, 92, 126)][(i / 2) % 3], d: -0.235, t: 0, day: 0.02, night: 0.35 }); for (const u of [5.2, 14.3, 21]) if (u < SE.len) { const p = SE.xz(u, 0.5); k.tube('conc', p[0], p[1], 0.23, 0, 0.5, L(rgb(84, 80, 76)), 12), k.shrub(p[0], 0.46, p[1], 0.46, Math.floor(u * 19)); } });
  for (const f of [SE, SW]) { const q = Math.max(3, Math.round(f.len / 4.6)); for (let i = 1; i < q; i++) f.wash((i * f.len) / q - 0.45, (i * f.len) / q + 0.45, 4.3, 1, 0.03, rgb(48, 40, 28)); }
  service(k, NW, G, { col: rgb(128, 122, 118) }), roofRow(k, NW, 5, 28, T - 1.2, -2.6, 671), camera(SE, 0.5, 5.9), camera(SW, 1, 5.9); for (const f of [NW, SW]) coping(f, T, L(rgb(132, 134, 134)), 0.4);
  SE.part(0, SE.len, 0).letters('gongdeok_sqhub', 7, T - 0.85, 0.9, { ...s, d: 0.02, col: rgb(206, 92, 60) });
}

/** 마포대로 83: a dark grid of near-square windows turning a round corner, a louvred crown over it. */
export function dawnStay(k: Kit) {
  const W: V2 = [2091.65, 1593.35], C: V2 = [2111.2, 1604.6], E: V2 = [2128.6, 1575.9], N0: V2 = [2119.55, 1575.35], N1: V2 = [2102.3, 1575.75];
  // (the lift tower's round back as the map has it)
  const core: V2[] = [[2118.1, 1572.85], [2114.7, 1571.55], [2110.35, 1569.4], [2107.4, 1566.6], [2103.65, 1566.85], [2101.25, 1569.35], [2100.7, 1572.3]];
  const t = (a: V2, b: V2, q: number): V2 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * q) / l, a[1] + ((b[1] - a[1]) * q) / l];
  };
  const R = 4.6, p = t(C, W, R), q = t(C, E, R), n = 7, bend = Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n, a = (1 - s) ** 2, b = 2 * s * (1 - s), c = s * s;
    return [p[0] * a + C[0] * b + q[0] * c, p[1] * a + C[1] * b + q[1] * c] as V2;
  });
  const ring = [W, ...bend, E, N0, ...core, N1], SW = new Face(k, W, p), SE = new Face(k, q, E), side = new Face(k, N1, W);
  const G = 9.4, F = 3.48, m = 21, T = G + m * F, H = T + 2.8, crown = 91.6, st = L(rgb(54, 55, 60), 0, F), pane = rgb(58, 70, 88), band = L(rgb(46, 47, 52), 3.2, 0);
  const rows = floors(G, m, F, 1.05, 2.75), glass = () => ({ nu: 2, nv: 1, col: pane, line: 0.05, use: 1 });
  const lattice = (f: Face, u0: number, u1: number, c: number, y1 = H) => {
    grid(k, f, u0, u1, G, y1, spans(u0, u1, c, (u1 - u0) / c - 0.75), rows.filter(([, b]) => b < y1), { m: 'metal', look: st, band, r: 0.34, out: 0.05, up: true, glass });
    // each window has a dark tray under it
    k.detail(() => {
      for (const [a, b] of spans(u0, u1, c, (u1 - u0) / c - 0.75)) for (const [y] of rows) if (y < y1 - 2) f.box('metal', a, b, y - 0.62, y - 0.12, 0, 0.06, L(rgb(50, 51, 56)));
    });
  };
  lattice(SW, 0, SW.len, 6);
  lattice(SE, 0, SE.len - 6.4, 7);
  lattice(SE, SE.len - 6.4, SE.len, 2, T - F + 0.4);
  // the round corner: two wide bays of bent glass between the same posts
  for (let i = 0; i < n; i++) {
    const f = new Face(k, bend[i], bend[i + 1]);
    for (const [a, b] of rows) f.glass(0, f.len, a, b, -0.3, { nu: 1, nv: 1, col: pane, line: 0.02, use: 1 });
    f.rect('metal', 0, f.len, H - 3.8, H, 0, band);
    let y = G;
    for (const [a, b] of [...rows, [H, H]]) {
      f.rect('metal', 0, f.len, y, a, 0, band);
      k.quad('metal', f.at(0, a, 0), f.at(f.len, a, 0), f.at(f.len, a, -0.3), f.at(0, a, -0.3), band);
      k.quad('metal', f.at(0, b, -0.3), f.at(f.len, b, -0.3), f.at(f.len, b, 0), f.at(0, b, 0), band);
      y = b;
    }
    if (i === 0 || i === 3) fin(f, i ? f.len / 2 : 0.2, 0.4, G, H, -0.3, 0.06, st);
    if (i === n - 1) fin(f, f.len - 0.2, 0.4, G, H, -0.3, 0.06, st);
  }
  // blind sides towards the back
  for (const [a, b] of [[E, N0], ...[N0, ...core].map((v, i) => [v, [...core, N1][i]] as [V2, V2])] as [V2, V2][]) {
    const f = new Face(k, a, b);
    f.rect('metal', 0, f.len, 0, H, 0, L(rgb(84, 84, 88), 1.6, F));
  }
  side.rect('metal', 0, side.len, 0, H, 0, L(rgb(92, 92, 96), 1.6, F));
  // the step down at the north end, its open terrace, then the crown of louvres over the rest
  const cut = SE.xz(SE.len - 6.4), back1: V2 = [cut[0] - SE.n[0] * 16, cut[1] - SE.n[1] * 16], main = [W, ...bend, cut, back1, N1];
  SE.box('metal', SE.len - 6.4, SE.len + 0.1, T - F + 0.4, T - F + 0.8, -8, 0.1, band);
  SE.part(SE.len - 6.4, SE.len, -5).glass(0, 6.4, T - F + 0.8, H, 0, { nu: 4, nv: 1, col: rgb(60, 62, 66), use: 3 });
  SE.box('metal', SE.len - 6.6, SE.len - 0.6, H - 0.5, H, -5, 0.05, band);
  SE.box('metal', SE.len - 1.4, SE.len - 0.9, T - F + 0.8, H - 0.5, -1.2, -0.7, band);
  k.cap('conc', ring, H, L(rgb(98, 99, 100)));
  const lv = L(rgb(120, 126, 134), 0, 0);
  for (const f of k.faces(inset(main, 0.25))) {
    const c = Math.max(1, Math.round(f.len / 3.2));
    for (let i = 0; i <= c; i++) fin(f, Math.min(f.len - 0.06, Math.max(0.06, (i * f.len) / c)), 0.12, H, crown, -0.2, 0, L(rgb(84, 88, 94)));
    for (let y = H + 0.3; y < crown; y += 0.42) slat(f, 0, f.len, y, y + 0.16, -0.1, 0.1, lv);
    // (their other side, seen over the roof)
    k.detail(() => {
      const g = new Face(k, f.xz(f.len, -0.12), f.xz(0, -0.12));
      for (let y = H + 0.3; y < crown; y += 0.42) g.rect('metal', 0, g.len, y, y + 0.16, 0, lv);
    });
  }
  topGear(k, inset(main, 5), H, 17, { col: rgb(96, 98, 102), h: 3.6 });
  // two floors of black stone and glass at the foot
  const bl = L(rgb(52, 52, 56), 1.2, 0.8);
  const feet: [Face, number][] = [[SW, 4], [SE, 6]];
  for (const [f, c] of feet) {
    front(k, f, 0, f.len, 0, 4.9, c, 0.9, f === SE ? ['lobby', 'cafe', 'lobby'] : ['cafe', 'office'], 0, { look: bl, deep: 0.6, door: 2 });
    grid(k, f, 0, f.len, 4.9, G, spans(0, f.len, c, f.len / c - 0.9), [[5.6, G - 0.7]], { look: bl, r: 0.4, out: 0.02, glass: () => ({ nu: 4, nv: 2, col: rgb(60, 62, 66), line: 0.04, use: 3 }) });
  }
  for (let i = 0; i < n; i++) {
    const f = new Face(k, bend[i], bend[i + 1]);
    f.pane(0, f.len, 0.1, 4.9, 0, 0.35, 1.4);
    f.rect('stone', 0, f.len, 4.9, 5.6, 0, bl);
    f.glass(0, f.len, 5.6, G - 0.7, 0, { nu: 1, nv: 2, col: rgb(60, 62, 66), line: 0.03, use: 3 });
    f.rect('stone', 0, f.len, G - 0.7, G, 0, bl);
  }
  // (the café in the round corner: its floor runs out to the bent glass)
  const inn = new Face(k, bend[0], bend[n]);
  for (const [y, c, up] of [[0.1, rgb(118, 96, 78), false], [4.9, rgb(60, 56, 54), true]] as const) k.cap('inn', bend, y, { col: c, aux: [0, 0.6, 1] }, up);
  fitOut(k, inn, 0.05, inn.len - 0.05, 0.1, 4.9, 0, ['cafe'], 5);
  for (let i = 0; i <= n; i++) { const p = bend[i]; k.detail(() => k.tube('metal', p[0], p[1], 0.045, 0, 4.9, L(DARK), 6)); }
  awning(k, SE, SE.len - 12, SE.len - 4, 4.5, 0.5, 2.6, L(rgb(44, 44, 48)), 1);
  { const m = SE.len - 8, sx = L(rgb(96, 96, 96), 1.2, 0); // the hotel's doors, mat, tubs, a stand with the day's menu; stone at the wall's foot, lamps on the piers
    doors(SE, m - 1.9, m - 0.05, 0.14, 2.6, -0.5), doors(SE, m + 0.05, m + 1.9, 0.14, 2.6, -0.5), SE.box('stone', m - 3.6, m + 3.6, 0, 0.12, -0.6, 2.4, L(rgb(104, 102, 100), 0.9, 0.9));
    k.detail(() => { SE.box('conc', m - 1.7, m + 1.7, 0.12, 0.135, 0.1, 1.6, L(rgb(44, 46, 48))); for (const u of [m - 3, m + 3]) { const p = SE.xz(u, 1); k.box('conc', p[0], 0.12, p[1], 0.3, 0.6, 0.3, 0.5, L(rgb(50, 50, 52))), k.shrub(p[0], 0.7, p[1], 0.55, Math.floor(u * 23)); } SE.box('metal', 6.2, 6.9, 0.05, 1.3, 0.7, 0.75, L(rgb(40, 40, 42)), true), SE.pic('menu', 6.24, 6.86, 0.12, 1.25, 0.755, 0.1, 0, 'sign'); });
    for (const [f, c] of feet) { k.detail(() => f.box('stone', 0, f.len, 0, 0.14, 0.02, 0.28, sx)); for (let i = 1; i < c; i++) f.wash((i * f.len) / c - 0.5, (i * f.len) / c + 0.5, 4.4, 0.8, 0.03, rgb(44, 38, 28)); }
    SE.wash(m - 3.5, m + 3.5, 4.4, 0.4, -0.45, rgb(52, 44, 30));
    service(k, side, G, { col: rgb(74, 76, 80) }), camera(SE, m - 4.6, 4.2), camera(SW, 1, 5); roofRow(k, new Face(k, main[0], main[1]), 1.5, 14, H, -3.2, 681, { tank: 0 }); }
  const s = { col: WHITE, side: rgb(120, 122, 126), d: 0.06, t: 0.14, day: 0.16, night: 1.35, track: 0.06 };
  SW.letters('gongdeok_dawn', SW.len / 2, H - 2.5, 1.5, s);
  SE.part(0, SE.len, 2.6).letters('gongdeok_dawn', SE.len - 8, 5.05, 0.6, { ...s, d: -0.2 });
  // the planted strip between the forecourt and the avenue, plane trees standing in it
  const o1: V2 = [2124.15, 1620.75], o2: V2 = [2145.75, 1615.6], o3: V2 = [2165.6, 1581.1], kerb = L(rgb(150, 146, 140), 1, 0.3), soil = L(rgb(92, 84, 70));
  k.block('stone', [o1, o2, o3, [2152.9, 1573.85], [2132.35, 1609.5], [2122, 1611.95]], 0, 0.42, kerb);
  k.cap('conc', inset([o1, o2, o3, [2152.9, 1573.85], [2132.35, 1609.5], [2122, 1611.95]], 0.35), 0.44, soil);
  k.detail(() => {
    const r = rng(83);
    const plant = (f: Face, u0: number, u1: number) => {
      for (let u = u0; u < u1; u += 0.95) for (const d of [-0.9, -8]) {
        const p = f.xz(u, d);
        k.shrub(p[0], 0.4, p[1], 0.5 + r() * 0.2, Math.floor(u * 13 - d * 7));
      }
      for (let u = u0 + 2; u < u1; u += 6.4) {
        const p = f.xz(u, -4.4 + (r() - 0.5) * 1.6), h = 5 + r() * 1.4;
        k.bar('conc', [p[0], 0.4, p[1]], [p[0] + (r() - 0.5) * 0.5, h, p[1] + (r() - 0.5) * 0.5], 0.3, 0.3, L(rgb(128, 118, 102)));
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + r(), q = i ? 1.5 : 0;
          k.shrub(p[0] + Math.cos(a) * q, h - 1.2 + r() * 1.8, p[1] + Math.sin(a) * q, 1.7 + r() * 0.5, Math.floor(u * 31) + i * 17);
        }
      }
    };
    plant(new Face(k, o1, o2), 1, 20.5);
    plant(new Face(k, o2, o3), 2, 38.5);
  });
}
