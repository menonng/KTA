// 마포대로 north of 공덕 네거리: the start-up hub in bronze mirror glass and the white tower beside it.
import { Face, inset, rgb, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { awning, back, bed, DARK, floors, grid, L, parapet, poles, skin, slat, spans, STEEL, steps, topGear, WHITE } from './parts';

/** 마포대로 122: one sheet of bronze mirror framed in pale brown granite, tubs of balconies down both flanks. */
export function hub(k: Kit) {
  const E: V2 = [2414.3, 1298.35], S: V2 = [2386.3, 1345.5], W: V2 = [2365.25, 1333.1], N: V2 = [2393.05, 1285.85], ring = [N, W, S, E];
  const NW = new Face(k, N, W), SW = new Face(k, W, S), SE = new Face(k, S, E), NE = new Face(k, E, N), w = NW.len;
  const T = 72.8, G = 9.2, C = 66.8, F = 3.2, m = 5, st = L(rgb(172, 154, 140), 1.2, 0.8), bronze = rgb(158, 118, 84), rim = L(rgb(104, 82, 62)), gold = L(rgb(146, 118, 80));
  // the frame and the sheet in it, a hand's breadth back, two panes to a floor
  NW.rect('stone', 0, m, 0, T, 0, st);
  NW.rect('stone', w - m, w, 0, T, 0, st);
  NW.rect('stone', m, w - m, C, T, 0, st);
  NW.reveal('stone', { u0: m, u1: w - m, y0: G, y1: C }, 0.35, st);
  skin(NW, m, w - m, G, C, 1.79, F / 2, bronze, { d: -0.3, line: 0.028 });
  for (let i = 1; i < 18; i++) slat(NW, m, w - m, G + i * F - 0.06, G + i * F + 0.06, -0.3, -0.18, rim);
  k.detail(() => {
    for (let i = 1; i < 25; i++) NW.rect('metal', m + i * 1.79 - 0.03, m + i * 1.79 + 0.03, G, C, -0.27, rim);
  });
  // small square vents in a row under the roof
  for (let i = 0; i < 24; i++) NW.rect('metal', m + 1 + i * 1.8, m + 1.75 + i * 1.8, C + 1.6, C + 2.35, 0.012, L(rgb(52, 44, 40)));
  NW.box('stone', -0.05, w + 0.05, T - 0.5, T, 0, 0.12, st);

  // the flanks: granite with paired windows, and by the front corner a balcony at every floor, round-ended and bronze
  for (const f of [SW, NE]) {
    const near = f === SW ? 3.4 : f.len - 3.4;
    const cols = spans(f === SW ? 7 : 1, f === SW ? f.len - 1 : f.len - 7, 4, 2.4);
    grid(k, f, 0, f.len, 0, T, cols, floors(G - F * 2, 20, F, 1, 2.6), { look: st, r: 0.2, out: 0.005, glass: () => ({ nu: 2, nv: 1, col: rgb(96, 84, 74), line: 0.04 }) });
    for (let i = 1; i < 18; i++) {
      const y = G + i * F, r = 1.35, pts = Array.from({ length: 9 }, (_, q) => {
        const a = (Math.PI * q) / 8;
        return f.xz(near - Math.cos(a) * r, 0.25 + Math.sin(a) * r * 0.8);
      });
      const all = [f.xz(near - r, 0), ...pts, f.xz(near + r, 0)];
      for (let q = 0; q + 1 < all.length; q++) new Face(k, all[q], all[q + 1]).rect('metal', 0, Math.hypot(all[q + 1][0] - all[q][0], all[q + 1][1] - all[q][1]), y - 0.25, y + 0.95, 0, L(rgb(142, 116, 84)));
      k.cap('metal', all, y - 0.25, L(rgb(84, 70, 56)), true);
      k.cap('conc', all, y, L(rgb(120, 112, 104)));
      f.glass(near - 0.9, near + 0.9, y, y + 2.5, 0.012, { nu: 2, nv: 1, col: rgb(70, 62, 56), line: 0.05 });
    }
  }
  back(k, SE, 0, T, 22, st, rgb(96, 84, 74));
  topGear(k, inset(parapet(k, 'stone', ring, T, 1.6, 0.5, st), 2), T - 1.6, 6, { col: rgb(168, 154, 142), h: 4, mast: 5 });

  // under the sheet: a deep porch of two storeys on gilt columns, glass behind, the concrete box of the door before it
  const o = L(rgb(66, 60, 56));
  k.quad('metal', NW.at(m, G, -3.2), NW.at(w - m, G, -3.2), NW.at(w - m, G, 0), NW.at(m, G, 0), o);
  NW.reveal('stone', { u0: m, u1: w - m, y0: 0, y1: G }, 3.2, st);
  fitOut(k, NW, m, w - m, 0.1, 4.2, -3.1, ['lobby', 'office', 'lobby', 'cafe', 'office', 'cafe'], 1);
  NW.box('metal', m, w - m, 4.2, 4.6, -3.2, -2.4, L(rgb(74, 68, 62)));
  NW.glass(m, w - m, 4.6, G, -3, { nu: 22, nv: 2, col: rgb(76, 72, 66), line: 0.035, use: 3 });
  for (const u of [14, 22.7, 31.4, 40.1]) {
    NW.box('metal', u - 0.55, u + 0.55, 0, G, -1.4, -0.3, gold);
    NW.box('metal', u - 0.6, u + 0.6, G - 0.35, G, -1.45, -0.25, rim);
  }
  const con = L(rgb(158, 164, 164), 2.4, 0), a = 8.6, b = 28.4, d = 2.6;
  NW.box('conc', a, b, 3, 4.5, -1.2, d, con);
  NW.box('conc', a, a + 0.5, 0, 3, -1.2, d, con);
  NW.box('conc', b - 0.5, b, 0, 3, -1.2, d, con);
  const V = NW.part(a + 0.5, b - 0.5, d - 0.5);
  V.pane(0, 6.6, 0.1, 3, 0, 0.08, 1);
  V.pane(12.2, V.len, 0.1, 3, 0, 0.08, 1);
  for (const u of [0, 1.7, 3.4, 5, 6.6, 12.2, 13.8, 15.4, 17.1, V.len]) V.box('metal', u - 0.035, u + 0.035, 0, 3, -0.04, 0.05, L(STEEL));
  for (const y of [0, 2.25, 2.94]) for (const [p, q] of [[0, 6.6], [12.2, V.len]]) V.box('metal', p, q, y, y + 0.07, -0.04, 0.05, L(STEEL));
  // the revolving door: a drum of glass, four wings
  const c = V.xz(9.4, -0.9);
  k.detail(() => {
    for (let i = 0; i < 16; i++) {
      const g = (q: number): V2 => [c[0] + Math.cos((q * Math.PI) / 8) * 1.7, c[1] + Math.sin((q * Math.PI) / 8) * 1.7], f = new Face(k, g(i + 1), g(i));
      const out = Math.abs(((Math.atan2(V.n[1], V.n[0]) - ((i + 0.5) * Math.PI) / 8) % Math.PI) + Math.PI) % Math.PI;
      if (out > 0.55 && out < Math.PI - 0.55) f.pane(0, f.len, 0.05, 2.5, 0, 0.1, 1);
      f.box('metal', 0, f.len, 2.5, 3, -0.05, 0.04, L(DARK));
    }
    for (let i = 0; i < 4; i++) {
      const t = 0.5 + (i * Math.PI) / 2, f = new Face(k, c, [c[0] + Math.cos(t) * 1.6, c[1] + Math.sin(t) * 1.6]);
      f.pane(0.05, 1.6, 0.1, 2.4, 0, 0.08, 1);
      for (const [p, q, y, z] of [[0, 1.6, 0.05, 0.15], [0, 1.6, 2.35, 2.45], [1.52, 1.6, 0.05, 2.45], [0, 0.06, 0.05, 2.45]]) f.box('metal', p, q, y, z, -0.03, 0.03, L(DARK), true);
    }
  });
  for (const u of [6.6, 12.2]) V.box('metal', u - 0.12, u + 0.12, 0, 3, -1.2, 0.06, L(DARK));
  NW.part(a, b, d).letters('gongdeok_hub', (b - a) / 2, 3.42, 0.72, { col: rgb(94, 72, 138), side: rgb(62, 48, 92), d: 0.02, t: 0.1, day: 0.1, night: 0.9, track: 0.05 });
  NW.letters('gongdeok_hub', m + 7.2, T - 2.3, 1.9, { col: rgb(94, 72, 138), side: rgb(62, 48, 92), d: 0.02, t: 0.2, day: 0.12, night: 1.1, track: 0.04 });
  const gr = L(rgb(158, 146, 134), 1.4, 0.45, 2);
  bed(k, NW, 30, 52, 3.2, 5, 0.95, gr, 41);
  bed(k, NW, 0.6, 7.6, 3.2, 5, 0.75, gr, 43);
  poles(k, NW, [2, 3.6, 5.2], 2.4, 10);
}

/** 마포대로 130: white stone with square windows, a line of rose stone down its corner, slots two storeys high at its foot. */
export function whitePost(k: Kit) {
  const E: V2 = [2443.5, 1241.5], S: V2 = [2423.1, 1275.65], W: V2 = [2406.85, 1266.1], N: V2 = [2427.45, 1232], ring = [N, W, S, E];
  const NW = new Face(k, N, W), SW = new Face(k, W, S), SE = new Face(k, S, E), NE = new Face(k, E, N), w = NW.len;
  const st = L(rgb(200, 196, 188), 1.3, 0.85), rose = L(rgb(156, 134, 122), 0.6, 0.85), pane = rgb(48, 66, 92), G = 8.8, F = 4.05, n = 17, T = 80;
  const g = (nu: number) => () => ({ nu, nv: 1, col: pane, line: 0.045 });
  // the front: eleven windows and a double one in the middle; the rose line before the last three
  const cols = spans(0.6, w - 7, 10, 2);
  cols[4] = [cols[4][0] - 0.1, cols[4][1] + 0.5];
  const rows = floors(G, n, F, 1, 3.05).slice(0, n - 1);
  grid(k, NW, 0, w - 6.6, G, T, cols, rows, { look: st, r: 0.28, out: 0.004, glass: (i) => ({ nu: i === 4 ? 2 : 1, nv: 1, col: pane, line: 0.05 }) });
  NW.box('stone', w - 6.6, w - 5.7, G, T - 1.4, -0.1, 0.03, rose);
  NW.rect('stone', w - 6.6, w - 5.7, T - 1.4, T, 0, st);
  grid(k, NW, w - 5.7, w, G, T, spans(w - 5.5, w - 0.2, 2, 2), rows, { look: st, r: 0.28, out: 0.004, glass: g(1) });
  // the flank on the lane: long triple lights between white bands, a grey rim at its head
  grid(k, SW, 0, SW.len, G, T, spans(0.4, SW.len - 0.4, 5, 2.7), floors(G, n, F, 0.9, 3.2).slice(0, n - 1), { look: st, r: 0.28, out: 0.004, glass: g(3) });
  grid(k, NE, 0, NE.len, G, T, spans(0.4, NE.len - 0.4, 5, 1.75), rows, { look: st, r: 0.28, out: 0.004, glass: g(1) });
  back(k, SE, G, T, n, st, pane);
  for (const f of [NW, SW, SE, NE]) slat(f, -0.3, f.len + 0.3, T - 0.35, T + 0.35, 0, 0.42, L(rgb(142, 144, 146)));
  topGear(k, inset(parapet(k, 'stone', ring, T + 0.35, 1.6, 0.5, L(rgb(142, 144, 146))), 2), T - 1.25, 8, { col: rgb(190, 188, 182), h: 4, mast: 3 });
  // the foot: slots of dark glass in pairs, the hall's black canopy between
  const door = [w * 0.47 - 4.4, w * 0.47 + 4.4], slots = (u0: number, u1: number, q: number) => spans(u0, u1, q, 1.25);
  for (const [f, u0, u1, q] of [[NW, 0, door[0], 5], [NW, door[1], w, 6], [SW, 0, SW.len, 6], [NE, 0, NE.len, 6]] as [Face, number, number, number][]) {
    const s = slots(u0 + 0.3, u1 - 0.3, q);
    f.wall('stone', u0, u1, 0, G, s.map(([a, b]) => ({ u0: a, u1: b, y0: 0.35, y1: G - 1.5 })), st);
    s.forEach(([a, b], i) => {
      const h = { u0: a, u1: b, y0: 0.35, y1: G - 1.5 };
      f.reveal('stone', h, 0.35, st);
      fitOut(k, f, a, b, 0.4, 4.1, -0.34, [f === NW && u0 > 0 ? 'cafe' : f === NW ? 'bank' : 'office'], i + q);
      f.box('metal', a, b, 4.1, 4.5, -0.38, -0.3, L(DARK));
      f.glass(a, b, 4.5, G - 1.5, -0.34, { nu: 1, nv: 2, col: pane, line: 0.05 });
    });
  }
  SE.rect('stone', 0, SE.len, 0, G, 0, st);
  const h = { u0: door[0], u1: door[1], y0: 0, y1: G - 0.9 };
  NW.rect('stone', h.u0, h.u1, h.y1, G, 0, st);
  NW.reveal('stone', h, 1.8, st);
  fitOut(k, NW, h.u0, h.u1, 0.1, 4.2, -1.7, ['lobby'], 3);
  NW.glass(h.u0, h.u1, 4.4, h.y1, -1.7, { nu: 7, nv: 2, col: rgb(56, 66, 80), use: 3 });
  NW.box('metal', h.u0, h.u1, 4.2, 4.45, -1.8, -1.4, L(DARK));
  k.detail(() => {
    for (let i = 0; i <= 7; i++) NW.box('metal', h.u0 + (i * 8.8) / 7 - 0.04, h.u0 + (i * 8.8) / 7 + 0.04, 0, 4.2, -1.7, -1.6, L(rgb(140, 92, 58)));
    for (const u of [h.u0 + 3.1, h.u0 + 4.4, h.u0 + 5.7]) NW.box('metal', u - 0.03, u + 0.03, 0.8, 2, -1.6, -1.52, L(STEEL));
  });
  awning(k, NW, h.u0 - 1.6, h.u1 + 0.6, 4.5, 1.15, 3, L(rgb(44, 44, 46)), 0.9);
  NW.part(h.u0 - 1.6, h.u1 + 0.6, 3).letters('gongdeok_post', 5.5, 4.83, 0.46, { col: rgb(206, 176, 110), side: rgb(120, 98, 58), d: 0.01, t: 0.05, day: 0.12, night: 1 });
  NW.letters('gongdeok_star', h.u1 + 4.6, 3.9, 0.52, { col: WHITE, side: rgb(60, 62, 64), d: 0.04, t: 0.1, day: 0.14, night: 1.2, track: 0.05 });
  const green = { col: rgb(36, 88, 76), aux: [0.1, 0.8, 0] as V3 };
  NW.box('face', 10.4, 15.2, 3.7, 4.3, 0.02, 0.18, green);
  NW.letters('gongdeok_duna', 12.8, 3.85, 0.32, { col: WHITE, d: 0.18, t: 0.03, day: 0.14, night: 1.2 });
  NW.box('face', 7.4, 18.2, G + F * 3 - 0.95, G + F * 3 - 0.1, 0.02, 0.22, green);
  NW.letters('gongdeok_duna', 12.8, G + F * 3 - 0.75, 0.46, { col: WHITE, d: 0.22, t: 0.04, day: 0.14, night: 1.2 });
  steps(NW, h.u0 - 0.6, h.u1 + 0.4, 2, 0, L(rgb(170, 168, 162), 1, 0), 0.05, 0.6);
  bed(k, NW, 1, 11, 3, 4.6, 0.6, L(rgb(174, 170, 162), 1.2, 0.3), 51);
  bed(k, NW, door[1] + 2.4, w - 1, 3, 4.6, 0.6, L(rgb(174, 170, 162), 1.2, 0.3), 53);
  poles(k, SW, [1.5, 3], 2, 9);
}
