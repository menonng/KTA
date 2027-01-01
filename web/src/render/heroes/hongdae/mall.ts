// 양화로 176: the mall with the cinema on top.
import { disc, I } from '../indoors';
import { Face, inset, rgb, shade, type Hole, type Kit, type Look, type V2, type V3 } from '../kit';
import { plant } from '../station';
import { fitOut, type Trade } from '../trades';
import { landOf } from './land';
import { BLACK, cables, camera, doors, drain, G, gas, L, meters, put, roofUnit, sash, STEEL, tub } from './parts';

/**
 * 양화로 176, the mall with the cinema on its top floors. The wall to the south-west, the strip of blue glass by the corner and the
 * height (63.7 m) were measured along the avenue (tools/photo/avenue2.py); the front as rebuilt since, after a later photograph by the tourism
 * office: an office front of white and teal glass strips on the east, a great bill beside it, a soffit of timber slats over two
 * recessed shop floors, and behind them the cinema's wall of panels laid on the diagonal. Heights in it by its storeys.
 */
export function cinemaMall(k: Kit) {
  const ring: V2[] = [[-14.75, -2.05], [-7.95, 4.45], [-46.45, 41.15], [-76.25, 8.65], [-38.7, -27.85]];
  const H = 63.7, DECK = 57.6, white = L(rgb(186, 189, 190), 2.42, 1.33), plain = L(rgb(190, 193, 194)), post = L(rgb(150, 154, 158)), blue = rgb(76, 106, 134);
  const front = new Face(k, [-38.7, -27.85], [-76.25, 8.65]), sw = new Face(k, [-76.25, 8.65], [-46.45, 41.15]);
  const same = (f: Face, g: Face) => f.n[0] * g.n[0] + f.n[1] * g.n[1] > 0.98;
  for (const f of k.faces(ring)) {
    if (same(f, front)) {
      // u here is measured from the street corner: X(u)
      const X = (u: number) => f.len - u, box = (m: 'metal' | 'stone' | 'conc' | 'face', u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, l: Look, back = false) => f.box(m, X(u1), X(u0), y0, y1, d0, d1, l, back);
      box('metal', 0, 0.7, 0, H, -0.4, 0.05, plain);
      f.glass(X(12.4), X(0.7), 17, 58, -0.1, { nu: 8, nv: 28, col: blue, line: 0.03 });
      box('metal', 0.7, 12.4, 58, 60.6, -0.3, 0.05, white);
      box('metal', 0.7, 12.4, H - 0.7, H, -0.4, 0.05, plain, true);
      // ---- the cinema's wall: pale panels on the diagonal, some darker, a shaft of grey sheet up through it
      const w0 = 12.4, D = -2.4, lozenge = 2.3, y0 = 29;
      box('metal', w0, f.len, y0, H, D - 0.4, D, L(rgb(168, 170, 172)), true), box('metal', 33.2, 37.4, 26, H + 0.6, D - 0.5, D + 0.7, L(rgb(132, 134, 136), 0.55, 1.1), true);
      for (const [u, v] of [[16.3, 41], [20.9, 50.2], [25.5, 36.4], [42.9, 45.6], [47.5, 45.6], [29, 56]] as V2[]) f.plate('metal', [[-1.15, 0], [0, 0.8], [1.15, 0], [0, -0.8]].map(([a, b]) => [X(u) + a * 2, v + b * 2] as V2), D, D + 0.03, L(rgb(118, 118, 114)));
      k.detail(() => {
        const seam = L(rgb(122, 124, 126)), u1 = f.len, W = u1 - w0, T = H - y0, sl = 0.7, n: V3 = [f.n[0], 0, f.n[1]];
        for (const s of [1, -1]) for (let c = -T / sl; c < W; c += lozenge) { const a = Math.max(0, c), b = Math.min(W, c + T / sl); if (b - a < 0.3) continue; const U = (q: number) => X(w0 + (s > 0 ? q : W - q)); k.bar('metal', f.at(U(a), y0 + (a - c) * sl, D + 0.005), f.at(U(b), y0 + (b - c) * sl, D + 0.005), 0.035, 0.02, seam, n); }
      });
      f.letters('latte', X(44.5), 59.4, 1.5, { col: rgb(160, 44, 44), side: rgb(96, 26, 28), d: D + 0.1, t: 0.25, day: 0.1, night: 1.2, fit: 12 });
      // ---- the office front: white glass between strips of teal, a crown of clear glass round its terrace
      const e0 = 31, E1 = f.len, sf = 9.3, ST = 4.55, od = 0.7, wg = rgb(176, 184, 182), tl = rgb(66, 104, 108), N = 10;
      const P0 = X(E1), P1 = X(e0), side = new Face(k, f.xz(P1, od), f.xz(P1, D)), side2 = new Face(k, f.xz(P0, D), f.xz(P0, od));
      for (const [g, a, b, m] of [[f, P0, P1, N], [side, 0, side.len, 2], [side2, 0, side2.len, 2]] as [Face, number, number, number][]) {
        const d = g === f ? od : 0;
        for (let i = 0; i < 4; i++) { const y = sf + i * ST; g.glass(a, b, y, y + 1.95, d, { nu: m, nv: 1, col: wg, line: 0.014, use: -1 }), g.glass(a, b, y + 1.95, y + 3.5, d, { nu: m, nv: 1, col: tl, line: 0.02, use: 0 }), g.glass(a, b, y + 3.5, y + ST, d, { nu: m, nv: 1, col: shade(tl, 1.2), line: 0.02, use: 0 }); }
        const y = sf + 4 * ST; g.glass(a, b, y, y + 1.6, d, { nu: m, nv: 1, col: wg, line: 0.014, use: -1 }), g.pane(a, b, y + 1.6, y + 3.3, d, 0.25, 1.2);
        k.detail(() => { for (let i = 0; i <= m; i++) g.box('metal', a + ((b - a) * i) / m - 0.03, a + ((b - a) * i) / m + 0.03, sf, y + 3.3, d, d + 0.07, post); g.box('metal', a, b, y + 3.26, y + 3.34, d - 0.05, d + 0.1, post); });
      }
      k.cap('conc', [f.xz(P0, D), f.xz(P1, D), f.xz(P1, od), f.xz(P0, od)], sf + 4 * ST + 1.5, L(rgb(124, 122, 116), 0.6, 0.6));
      k.detail(() => {
        // lights standing open here and there, the tenants' names on thin rails over the white bands
        for (const [i, j] of [[2, 1], [6, 2], [8, 0], [4, 3]]) { const u = P0 + ((P1 - P0) * (i + 0.5)) / N, y = sf + j * ST + 3.52, q = (a: number, h: number, d: number): V3 => f.at(u + a, y + h, od + d); k.quad('glass', q(-0.95, 0, 0.35), q(0.95, 0, 0.35), q(0.95, 1, 0.05), q(-0.95, 1, 0.05), { col: shade(tl, 0.8), aux: [0.02, 0.02, -1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]), k.bar('metal', q(-0.95, 0, 0.35), q(0.95, 0, 0.35), 0.05, 0.05, post); }
        for (const [id, u, j, w] of [['edu', 42, 3, 3.4], ['oriental', 41, 2, 4], ['pilates', 46, 1, 3.2], ['skin', 37, 1, 3.6]] as const) { const y = sf + j * ST + 0.75; f.box('metal', X(u) - w / 2 - 0.5, X(u) + w / 2 + 0.5, y - 0.09, y - 0.03, od + 0.2, od + 0.26, L(BLACK)), f.letters(id, X(u), y, 0.5, { col: rgb(52, 52, 54), side: rgb(40, 40, 42), d: od + 0.2, t: 0.1, day: 0.05, night: 0.5, fit: w }); for (const s of [-1, 1]) f.box('metal', X(u) + (s * w) / 2 - 0.03, X(u) + (s * w) / 2 + 0.03, y - 0.09, y - 0.03, od, od + 0.2, L(BLACK)); }
      });
      for (const u of [35.4, 46.4]) f.letters('tentop', X(u), sf + 0.35, 1.0, { col: rgb(48, 48, 50), side: rgb(34, 34, 36), d: od + 0.1, t: 0.16, day: 0.05, night: 0.75, fit: 7.4 });
      // ---- the bill beside it on its frame: red cloth, its numbers
      box('metal', 12.9, 30.6, sf + 0.3, 27, -0.3, 0.62, L(rgb(92, 94, 98), 2.9, 2.9), true), box('metal', 13, 30.5, sf + 0.4, 26.9, 0.62, 0.66, L(rgb(150, 38, 40), 5.8, 0));
      { const m = X(21.75), w = { col: rgb(206, 202, 196), d: 0.66, t: 0.01, day: 0.04, night: 0.25 }; f.letters({ t: '1010', f: 'black' }, m, 21.4, 3.2, { ...w, fit: 12.5 }), f.letters({ t: 'DAY', f: 'black' }, m, 18.6, 1.7, w), f.letters({ t: '1+1', f: 'black' }, m, 12.3, 4.6, { ...w, fit: 12 }), f.letters('tentop', m, 10.4, 0.8, w); }
      k.detail(() => { for (let i = 0; i < 7; i++) { const u = X(14.5 + i * 2.45); f.wire('metal', [[u, 27, 0.2], [u, 27.5, 0.7], [u, 27.35, 1.3]], 0.05, post), f.box('metal', u - 0.16, u + 0.16, 27.2, 27.36, 1.2, 1.45, L(BLACK), true), f.box('lamp', u - 0.12, u + 0.12, 27.19, 27.2, 1.24, 1.42, L(rgb(255, 240, 214))); } });
      f.wash(X(30.4), X(13.1), 26.9, 17, 0.68, rgb(74, 58, 48));
      // blue glass goes on between the bill and the cinema's wall
      f.glass(X(31), X(12.4), 27, 29, -0.1, { nu: 9, nv: 1, col: blue, line: 0.03 }), box('metal', 12.4, 31, 28.9, 29.3, D, 0.1, plain, true), f.glass(X(12.4), X(0.7), sf, 17, -0.1, { nu: 8, nv: 4, col: blue, line: 0.03 });
      k.detail(() => { for (let i = 0; i < 4; i++) k.shrub(...f.at(X(14 + i * 4.2), 29.3, -1.2), 0.7, 300 + i); });
      // ---- the soffit of timber slats, from the front's edge in over the pavement side of the shops
      const land = landOf('cinemaMall'), IN = -3.2, wood = rgb(122, 84, 58);
      k.quad('metal', f.at(0, sf - 0.04, IN), f.at(f.len, sf - 0.04, IN), f.at(f.len, sf - 0.04, od), f.at(0, sf - 0.04, od), L(rgb(60, 44, 34)));
      k.detail(() => { for (let d = IN + 0.1; d < od; d += 0.28) f.box('metal', 0, f.len, sf - 0.22, sf - 0.05, d, d + 0.07, L(shade(wood, 0.85 + ((Math.round(d * 41) % 5) + 5) % 5 * 0.07))); for (let i = 0; i < 11; i++) for (const d of [-0.6, -2.2]) disc(k, f.at(1.6 + i * 4.86, sf - 0.23, d), 0.09, I(rgb(255, 236, 206), 0, 2.6), 10); });
      box('metal', 0, f.len, sf - 0.24, sf + 0.02, od - 0.06, od + 0.06, L(rgb(96, 68, 48)), true), box('metal', 0, e0, sf, sf + 0.35, -0.2, od, plain, true);
      // ---- two shop floors set back under it: a white edge between them, dark stone piers, a stair up through the gap
      const g1 = 4.5, g2 = 5.35, gap = [27.6, 32.4] as const, pier = L(rgb(62, 62, 66), 0.9, 1.2);
      for (const [a, b, e, lo, hi, q] of [[0.3, gap[0], 0.12, ['clothes', 'shoes', 'clothes', 'beauty'], ['clothes', 'market', 'clothes'], 7], [gap[1], f.len - 0.3, 0.42, ['cafe', 'bakery'], ['clothes', 'clothes'], 3]] as [number, number, number, Trade[], Trade[], number][]) {
        fitOut(k, f, X(b), X(a), e, g1, IN, lo, q), a > 30 ? fitOut(k, f, X(b) + 6.6, X(a), g2, sf - 0.3, IN, hi, q + 1) : fitOut(k, f, X(b), X(b) + 6.6, g2, sf - 0.3, IN, hi, q + 1), f.glass(a > 30 ? X(b) : X(b) + 6.6, a > 30 ? X(b) + 6.6 : X(a), g2, sf - 0.3, IN, { nu: Math.max(3, Math.round((b - a - 6.6) / 2.05)), nv: 1, col: rgb(150, 160, 162), line: 0.01, use: 3 });
        box('metal', a, b, g1, g2, IN - 0.1, IN + 0.5, L(rgb(178, 180, 178), 2.1, 0), true), box('conc', a, b, -0.5, e, IN - 0.1, IN + 0.1, L(rgb(70, 70, 72)));
        k.detail(() => { const n = Math.round((b - a) / 2.05); for (let i = 0; i <= n; i++) { const u = X(a + ((b - a) * i) / n); f.box('metal', u - 0.03, u + 0.03, e, sf - 0.3, IN, IN + 0.1, L(rgb(58, 60, 64))); } for (const y of [e + 0.04, e + 2.63, g2 + 0.04, sf - 0.34]) f.box('metal', X(b), X(a), y - 0.035, y + 0.035, IN, IN + 0.09, L(rgb(58, 60, 64)));
          f.rect('inn', X(b) + 0.1, X(a) - 0.1, g1 - 0.02, g1, IN + 0.45, I(rgb(255, 240, 214), 0, 1.4)); });
      }
      for (const u of [0.45, 9.4, 18.5, gap[0], gap[1], 42, f.len - 0.45]) box('stone', u - 0.45, u + 0.45, 0, sf - 0.25, IN + 0.1, IN + 1.05, pier, true);
      f.rect('inn', X(gap[1]), X(gap[0]), 0, sf - 0.3, IN - 7, I(rgb(112, 104, 96), 6)), box('conc', gap[0], gap[1], -0.3, 0.06, IN - 7, IN + 0.6, L(rgb(108, 106, 102), 0.6, 0.6));
      for (const [u, s] of [[gap[0], 0], [gap[1], 1]]) { const p = (d: number, y: number): V3 => f.at(X(u), y, d), q: [V3, V3, V3, V3] = [p(IN, 0), p(IN - 7, 0), p(IN - 7, sf - 0.3), p(IN, sf - 0.3)]; k.quad('inn', ...(s ? q : ([q[1], q[0], q[3], q[2]] as [V3, V3, V3, V3])), I(rgb(104, 98, 92), 3)); }
      k.detail(() => {
        for (let i = 0; i < 28; i++) for (const [a, b] of [[28.2, 29.7], [30.3, 31.8]]) f.box('metal', X(b), X(a), 0.06 + i * 0.188, 0.06 + (i + 1) * 0.188, IN - 0.6 - (i + 1) * 0.21, IN - 0.6 - i * 0.21, L(i % 2 ? rgb(92, 96, 98) : rgb(104, 108, 110))); // escalators
        for (const u of [28.1, 29.8, 30.2, 31.9]) k.bar('metal', f.at(X(u), 1.05, IN - 0.5), f.at(X(u), 6.3, IN - 6.5), 0.09, 0.09, L(BLACK)), k.bar('pane', f.at(X(u), 0.6, IN - 0.5), f.at(X(u), 5.85, IN - 6.5), 0.02, 0.75, { col: [1, 1, 1], aux: [0.12, 0.6, 0] });
        for (let i = 0; i < 3; i++) f.box('inn', X(31.6), X(28.4), sf - 0.5, sf - 0.42, IN - 1.5 - i * 2, IN - 1.3 - i * 2, I(rgb(255, 246, 230), 2, 2.4));
        const q = put(k, f, 0.06, IN); for (const [u, v, t] of [[28.9, 0.9, 3.1], [31, 1.3, 0.2], [30, 0.3, 2.9]] as V3[]) q.who(X(u), v, t, false, 0, u);
        f.box('metal', X(27.3), X(26.1), 1.0, 2.6, IN + 1.05, IN + 1.12, L(rgb(44, 46, 50))); for (let i = 0; i < 9; i++) f.rect('face', X(27.2), X(26.7) + (i % 3) * 0.12, 2.4 - i * 0.15, 2.46 - i * 0.15, IN + 1.125, G(rgb(190, 192, 188), 0.15, 0.6));
        // a board for a vertical bill on the pier by the gap, a black blade at the east end
      });
      box('face', gap[0] - 0.4, gap[0] + 0.4, 1.4, 8.6, IN + 1.05, IN + 1.12, G(rgb(98, 52, 92), 0.06, 0.55)), f.letters({ t: '근육', f: 'black' }, X(gap[0]), 7.1, 0.62, { col: rgb(206, 200, 206), d: IN + 1.12, t: 0.01, day: 0.1, night: 0.7, down: 1.15 }), f.letters({ t: '운동', f: 'black' }, X(gap[0]), 5.5, 0.62, { col: rgb(206, 200, 206), d: IN + 1.12, t: 0.01, day: 0.1, night: 0.7, down: 1.15 });
      box('metal', f.len - 1.2, f.len - 0.1, 2.2, 8.8, 0.1, 0.34, L(rgb(36, 38, 42)), true), f.letters({ t: 'GYM', f: 'black' }, X(f.len - 0.65), 7.5, 0.72, { col: rgb(200, 200, 196), d: 0.34, t: 0.03, day: 0.12, night: 0.9, down: 1.2 }), f.letters('pc', X(f.len - 0.65), 4.7, 0.6, { col: rgb(200, 200, 196), d: 0.34, t: 0.03, day: 0.12, night: 0.9, down: 1.2 });
      for (const [id, u, w] of [['tien', 37, 3.6], ['steak', 47, 4.2]] as const) k.detail(() => f.letters(id, X(u), g1 + 0.2, 0.46, { col: rgb(188, 150, 88), side: rgb(70, 54, 32), d: IN + 0.52, t: 0.1, day: 0.15, night: 1.1, fit: w }));
      k.detail(() => f.letters('hongdae', X(14), g1 + 0.22, 0.44, { col: rgb(60, 62, 64), d: IN + 0.52, t: 0.08, day: 0.1, night: 0.9 }));
      box('stone', 36, 38.8, -0.3, 0.42, IN, IN + 0.55, L(rgb(112, 110, 106), 1.2, 0)), box('stone', 36, 38.8, -0.3, 0.26, IN + 0.55, IN + 0.9, L(rgb(112, 110, 106), 1.2, 0)), doors(f, X(38.4), X(36.4), 0.42, 2.9, IN + 0.02, L(rgb(58, 60, 64))), doors(f, X(15), X(13), 0.12, 2.6, IN + 0.02, L(rgb(58, 60, 64))), doors(f, X(24), X(22), 0.12, 2.6, IN + 0.02, L(rgb(58, 60, 64))), camera(f, X(26.9), 4.3, IN + 1.05);
      for (const u of [39.5]) { const p = f.xz(X(u), -0.9); tub(k, p[0], land(...p), p[1], 0.42, Math.round(u * 7), rgb(92, 92, 92), 0.6); }
      for (const u of [8, 22.8, 36.2, 46.5]) f.wash(X(u) - 2, X(u) + 2, g2, g1 - 1.6, IN + 0.11, rgb(70, 58, 42));
      // (the paving under it lies on the land, which rises 0.6 m along the front)
      for (let i = 0; i < 8; i++) { const P = (u: number, d: number): V3 => f.at(u, land(...f.xz(u, d)) + 0.03, d), a = (f.len * i) / 8, b = (f.len * (i + 1)) / 8; k.quad('conc', P(a, 0), P(b, 0), P(b, IN), P(a, IN), L(rgb(126, 124, 120), 0.6, 0.6)); }
      // the open frame on the roof by the corner
      for (const u of [0.9, 6.5, 12]) k.bar('metal', f.at(X(u), DECK - 0.5, -7), f.at(X(u), H - 0.3, -7), 0.26, 0.26, post), k.bar('metal', f.at(X(u), H - 0.3, -0.4), f.at(X(u), H - 0.3, -7), 0.24, 0.3, post);
    } else if (same(f, sw)) {
      const holes: Hole[] = [{ u0: 2.3, u1: 6.95, y0: 59.4, y1: 63.1 }];
      for (let i = 0; i < 8; i++) holes.push({ u0: 11.0, u1: 13.3, y0: 58.25 - i * 5.25, y1: 60.75 - i * 5.25 });
      for (let i = 1; i < 8; i++) for (const u of [19.85, 27.45, 35.6]) holes.push({ u0: u, u1: u + 2.3, y0: 57.75 - i * 5.25, y1: 60.4 - i * 5.25 });
      // (the parapet stops short: past 24.9 the wall ends at the deck and the frame stands open)
      f.wall('metal', 0, 24.9, 0, H, holes, white);
      f.wall('metal', 24.9, f.len, 0, 59, holes, white);
      f.rect('metal', 24.9, 24.901, 59, H, 0, plain);
      const back = new Face(k, f.xz(24.9, -0.35), f.xz(0, -0.35));
      back.wall('metal', 0, back.len, DECK - 0.5, H, [{ u0: 24.9 - 6.95, u1: 24.9 - 2.3, y0: 59.4, y1: 63.1 }], white);
      k.quad('metal', f.at(0, H, 0), f.at(24.9, H, 0), f.at(24.9, H, -0.35), f.at(0, H, -0.35), plain);
      k.quad('metal', f.at(24.9, 58, 0), f.at(24.9, 58, -0.35), f.at(24.9, H, -0.35), f.at(24.9, H, 0), plain);
      holes.forEach((h, i) => {
        if (h.u1 - h.u0 > 3) return f.reveal('metal', h, 0.35, L(rgb(140, 142, 142)));
        sash(f, h, { m: 'metal', wall: white, r: 0.32, nu: 2, nv: 2, w: 0.07, frame: rgb(120, 124, 128), col: rgb(70, 82, 90), sill: post, open: i % 6 === 2 ? 1 : undefined });
      });
      f.rect('metal', 2.3, 6.95, 59.4, 60, -0.2, post);
      f.letters('latte', 7.0, 55.4, 1.35, { col: rgb(196, 48, 48), side: rgb(110, 26, 28), d: 0.14, t: 0.22, fit: 6.9 });
      // an empty board's frame, stained where its bill hung
      for (const [a, b, c, d] of [[2.1, 7.2, 40.3, 40.45], [2.1, 7.2, 52.25, 52.4], [2.1, 2.25, 40.3, 52.4], [7.05, 7.2, 40.3, 52.4]]) f.box('metal', a, b, c, d, 0, 0.12, post, true);
      f.rect('metal', 2.25, 7.05, 40.45, 52.25, 0.03, L(rgb(192, 194, 192), 2.4, 1.33));
      for (const u of [17.2, 22.3, 26.9, 31.6]) f.box('metal', u - 0.12, u + 0.2, 57.5, H + 1.2, 0, 0.5, post, true);
      for (const u of [26.2, 31.6, 37, 42.6]) k.bar('metal', f.at(u, DECK - 0.5, -1.8), f.at(u, H, -1.8), 0.34, 0.34, post);
      for (const d of [-1.8, -5]) k.bar('metal', f.at(25.1, H - 0.2, d), f.at(f.len - 0.6, H - 0.2, d), 0.3, 0.42, post);
      // its foot: two storeys of dark sheet with the lorries' gate, a door, louvres, machines
      f.box('metal', 0, f.len, 0, 8.9, 0, 0.08, L(rgb(96, 98, 102), 1.5, 2.2)), f.rect('metal', 26, 32.5, 0, 4.4, 0.1, L(rgb(122, 126, 128), 0, 0.12));
      k.detail(() => { f.frame({ u0: 26, u1: 32.5, y0: 0, y1: 4.4 }, 0.08, 0.14, 0.1, L(rgb(60, 62, 66))); for (let i = 0; i < 3; i++) f.box('metal', 6 + i * 5.4, 9.4 + i * 5.4, 5.6, 7.6, 0.08, 0.18, L(rgb(64, 68, 72), 0, 0.14)); f.rect('metal', 21, 22.3, 0, 2.3, 0.1, L(rgb(66, 70, 74))), f.box('metal', 22.05, 22.1, 1, 1.2, 0.1, 0.18, L(STEEL)), f.box('metal', 20.8, 22.5, 2.5, 2.58, 0.08, 1, L(STEEL), true), f.box('lamp', 21.5, 21.8, 2.44, 2.5, 0.4, 0.55, L(rgb(255, 238, 210))); });
      k.detail(() => { for (let i = 0; i < 5; i++) roofUnit(f, 34 + i * 1.3, 0, 0.15); }); meters(f, 23.4, 1.2, 5, 0.08), gas(f, 33.2, 1, 5, 0.08), drain(f, 0.6, 0, H - 1, 0.02, rgb(150, 152, 152)), drain(f, 24, 9, 57, 0, rgb(150, 152, 152)), camera(f, 25.4, 4.8, 0.08), cables(f, 9, 25, 4.9, 0.08, 3, 6);
      f.wash(25.8, 32.7, 5.2, 0.6, 0.12, rgb(52, 48, 40));
    } else {
      // the two walls towards the neighbours: panels, a stair's strip of windows, louvres at the machine floors, pipes
      f.rect('metal', 0, f.len, 0, H - 4.7, 0, white);
      for (let i = 0; i < 11; i++) { const h = { u0: f.len * 0.18, u1: f.len * 0.18 + 1.5, y0: 5 + i * 4.8, y1: 6.9 + i * 4.8 }; f.glass(h.u0, h.u1, h.y0, h.y1, 0.03, { nu: 1, nv: 2, col: rgb(74, 86, 94), line: 0.03 }), k.detail(() => (f.frame(h, 0.03, 0.07, 0.08, post), f.box('metal', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.1, h.y0, 0, 0.16, post))); }
      for (const y of [12, 30, 48]) if (f.len > 12) f.box('metal', f.len * 0.5, f.len * 0.5 + 6, y, y + 2.4, 0, 0.12, L(rgb(108, 112, 114), 0, 0.15));
      if (f.len > 12) { k.detail(() => { for (let i = 0; i < 6; i++) roofUnit(f, f.len * 0.45 + i * 1.3, 0, 0.1); }); drain(f, 0.6, 0, H - 5, 0, rgb(150, 152, 152)), drain(f, f.len - 0.6, 0, H - 5, 0, rgb(150, 152, 152)), cables(f, 1, f.len - 1, 3.4, 0, 3, 3); }
    }
  }
  k.roof('metal', ring, DECK, 0.1, 0.3, white);
  plant(k, inset(ring, 9), DECK, 176);
  for (let i = 0; i < 6; i++) roofUnit(front, 12 + i * 1.6, DECK, -14);
}

