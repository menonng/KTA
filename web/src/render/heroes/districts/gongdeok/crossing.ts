// 공덕 네거리: the oil company's folded glass sail, the mirror tower behind it, and the tower in white bands.
// (docs/districts/gongdeok.md 1: photographs and measures)
import { Face, inset, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { awning, back, bed, DARK, fin, floors, front, grid, L, parapet, sheet, skin, slat, STEEL, topGear, WHITE, type Span } from './parts';

/** 백범로 192: a dark block behind bronze blades, wrapped at its corner by a sail of blue glass folded sharply in two. */
export function soil(k: Kit) {
  const E: V2 = [2321.25, 1541.1], N: V2 = [2290.2, 1525.35], W: V2 = [2271.35, 1554.65], S: V2 = [2303.4, 1571.4], e1: V2 = [2307.75, 1562.55], e2: V2 = [2310.45, 1563.9];
  const ring = [E, N, W, S, e1, e2], NE = new Face(k, E, N), NW = new Face(k, N, W), rest = [new Face(k, W, S), new Face(k, S, e1), new Face(k, e1, e2), new Face(k, e2, E)];
  const G = 5.6, B = 18.9, T = 101.6, C = 105.2, w = NE.len;
  const body = rgb(34, 46, 54), gold = L(rgb(138, 114, 92)), thin = L(rgb(74, 66, 62)), blue = rgb(68, 112, 160), pier = L(rgb(98, 98, 98), 1.2, 0.8);
  // the sail's slanted edges: metres from the corner N on either street
  const left = (y: number) => 18.2 + (y - B) * 0.1256, right = (y: number) => 15.6 + (y - B) * 0.106;
  /** How far the sail stands out along 마포대로: it swells. */
  const swell = (s: number) => 0.45 + 1.5 * Math.sin((Math.PI * Math.max(0, s)) / 34.9);

  // the dark block: glass behind blades, one thick bronze one every half storey and three thin ones between
  const P = 2.47;
  const bladed = (f: Face, u: (y: number) => Span, y0: number, y1: number, d = 0) => {
    for (let y = y0, i = 0; y < y1 - 0.1; y += P / 4, i++) {
      const [a, b] = u(y), big = i % 4 === 0;
      if (b - a > 0.05) slat(f, a, b, y, y + (big ? 0.24 : 0.09), d, d + (big ? 0.34 : 0.22), big ? gold : thin);
    }
  };
  skin(NE, 0, 6.2, G, 12.4, 3, P, body);
  skin(NE, 16.2, w, G, 12.4, 3, P, body);
  skin(NE, 0, w, 12.4, T, 3, P, body);
  for (const f of [NW, ...rest]) skin(f, 0, f.len, G, T, 3, P, body);
  bladed(NE, () => [0, 6.2], G, 12.3);
  bladed(NE, (y) => [0, w - (y < B ? 18.2 : left(y))], G + P * 3, T);
  bladed(NW, (y) => [y < B ? 15.6 : right(y), NW.len], G, 83.2);
  for (const f of rest) bladed(f, () => [0, f.len], G, T);

  // the sail: along 백범로 flat, along 마포대로 swelling; from 84 m up it runs on over the blades to the end of the wall
  sheet(k, NE, [[w - left(B), B, 0.45], [w + 0.45, B, 0.45], [w + 0.45, C, 0.45], [w - left(C), C, 0.45]], 2.72, 2.46, blue, { line: 0.03 });
  const n = 9, nrm = (s: number): V3 => {
    const g = (1.5 * Math.PI * Math.cos((Math.PI * s) / 34.9)) / 34.9;
    return [NW.n[0] - NW.t[0] * g, 0, NW.n[1] - NW.t[1] * g];
  };
  const strip = (s0: (y: number) => number, s1: (y: number) => number, y0: number, y1: number) => {
    for (let i = 0; i < n; i++) {
      const at = (q: number, y: number) => s0(y) + (s1(y) - s0(y)) * q, a = i / n, b = (i + 1) / n;
      const v = (q: number, y: number): V3 => [at(q, y), y, swell(at(q, y))];
      sheet(k, NW, [v(a, y0), v(b, y0), v(b, y1), v(a, y1)], 2.72, 2.46, blue, { line: 0.03, n: [nrm(at(a, y0)), nrm(at(b, y0))] });
    }
  };
  strip(() => -0.45, right, B, 84);
  strip(() => -0.45, () => 34.5, 84, C);
  // (each pane is six smaller lights: their lines are only worth drawing near by)
  k.detail(() => {
    const ln = L(rgb(40, 66, 96)), S = new Face(k, NW.xz(0, 0), NW.xz(34.9, 0));
    for (let y = B + 0.82; y < C; y += 0.82) {
      NE.rect('metal', w - left(y), w + 0.45, y - 0.015, y + 0.015, 0.462, ln);
      const e = y > 84 ? 34.5 : right(y);
      for (let i = 0; i < n; i++) {
        const a = -0.45 + ((e + 0.45) * i) / n, b = -0.45 + ((e + 0.45) * (i + 1)) / n;
        k.quad('metal', S.at(a, y - 0.015, swell(a) + 0.012), S.at(b, y - 0.015, swell(b) + 0.012), S.at(b, y + 0.015, swell(b) + 0.012), S.at(a, y + 0.015, swell(a) + 0.012), ln);
      }
    }
    for (let s = 1.36; s < 28; s += 2.72) NE.rect('metal', w - s - 0.015, w - s + 0.015, s < 18.2 ? B : B + (s - 18.2) / 0.1256, C, 0.462, ln);
  });
  // its edges, its back over the roof, and the dark shadow gap under the overhang
  const edge = L(rgb(74, 92, 108)), quad = (f: Face, p: V3[], l = edge) => k.quad('metal', f.at(...p[0]), f.at(...p[1]), f.at(...p[2]), f.at(...p[3]), l);
  quad(NE, [[w - left(B), B, 0], [w - left(B), B, 0.45], [w - left(C), C, 0.45], [w - left(C), C, 0]]);
  quad(NW, [[right(B), B, swell(right(B))], [right(B), B, 0], [right(84), 84, 0], [right(84), 84, swell(right(84))]]);
  quad(NW, [[34.5, 84, swell(34.5)], [34.5, 84, -0.6], [34.5, C, -0.6], [34.5, C, swell(34.5)]]);
  for (let i = 0; i < 5; i++) {
    const a = right(84) + ((34.5 - right(84)) * i) / 5, b = right(84) + ((34.5 - right(84)) * (i + 1)) / 5;
    quad(NW, [[a, 84, 0], [b, 84, 0], [b, 84, swell(b)], [a, 84, swell(a)]], L(rgb(30, 32, 36)));
  }
  slat(NW, right(84), 34.7, 83.1, 83.9, 0, 0.1, L(rgb(26, 28, 32)));
  for (let i = 0; i < 6; i++) {
    const a = -0.45 + (35 * i) / 6, b = -0.45 + (35 * (i + 1)) / 6;
    quad(NW, [[a, C, swell(a)], [b, C, swell(b)], [b, C, -0.6], [a, C, -0.6]]);
  }
  quad(NW, [[34.5, T - 1, -0.6], [0.4, T - 1, -0.6], [0.4, C, -0.6], [34.5, C, -0.6]]);
  quad(NE, [[w - 0.4, T - 1, -0.6], [w - left(C), T - 1, -0.6], [w - left(C), C, -0.6], [w - 0.4, C, -0.6]]);
  quad(NE, [[w - left(C), C, 0.45], [w + 0.45, C, 0.45], [w + 0.45, C, -0.6], [w - left(C), C, -0.6]]);
  quad(NE, [[w - left(C), T - 1, -0.6], [w - left(C), T - 1, 0.45], [w - left(C), C, 0.45], [w - left(C), C, -0.6]]);

  // the podium swells with it: blades round the corner under the glass
  const pod = Array.from({ length: 7 }, (_, i) => NW.xz(-0.45 + (16.05 * i) / 6, swell(-0.45 + (16.05 * i) / 6)));
  const curve = [NE.part(w - 18.2, w + 0.45, 0.45), ...pod.slice(1).map((p, i) => new Face(k, pod[i], p)), new Face(k, pod[6], NW.xz(15.6, 0))];
  for (const f of curve) {
    skin(f, 0, f.len, G, B, 1.5, 3.3, body);
    for (let i = 0; i <= 20; i++) {
      const y = G + (i * (B - G - 0.32)) / 20, big = i % 5 === 0;
      slat(f, 0, f.len, y, y + (big ? 0.32 : 0.09), 0, big ? 0.3 : 0.2, big ? gold : thin);
    }
  }
  k.cap('metal', [...pod, NW.xz(15.6, 0), N, NE.xz(w - 18.2, 0), NE.xz(w - 18.2, 0.45)], B - 0.02, edge);
  k.cap('metal', [...pod, NW.xz(15.6, 0), N, NE.xz(w - 18.2, 0), NE.xz(w - 18.2, 0.45)], G, L(rgb(58, 56, 54)), true);

  // the great board of the season's line, left of the corner over 백범로
  NE.box('metal', w - 17.7, w - 0.35, 13.8, 18.75, 0.75, 1.1, L(rgb(196, 198, 200)), true);
  NE.pic('g_board', w - 17.6, w - 0.45, 13.9, 18.65, 1.12, 0.32, 0, 'sign');
  k.detail(() => {
    for (let i = 0; i < 6; i++) NE.box('metal', w - 16.6 + i * 3.1, w - 16.45 + i * 3.1, 18.75, 19.1, 1, 1.9, L(DARK));
  });

  // the tall way in under it, framed in grey stone
  const st = L(rgb(112, 110, 106), 1.5, 1);
  NE.box('stone', 5.4, 6.9, 0, 12.6, -2.4, 0.5, st);
  NE.box('stone', 15.4, 16.6, 0, 12.6, -2.4, 0.5, st);
  NE.box('stone', 6.9, 15.4, 10.6, 12.6, -2.4, 0.5, st);
  fitOut(k, NE, 6.9, 15.4, 0.1, 5.4, -2.2, ['lobby'], 3);
  NE.glass(6.9, 15.4, 5.4, 10.6, -2.2, { nu: 6, nv: 3, col: rgb(60, 74, 82), use: 3 });
  NE.box('metal', 6.9, 15.4, 5.2, 5.5, -2.3, -1.2, L(DARK));
  k.detail(() => {
    for (let i = 0; i <= 6; i++) NE.box('metal', 6.9 + (i * 8.5) / 6 - 0.04, 6.9 + (i * 8.5) / 6 + 0.04, 0, 10.6, -2.2, -2.05, L(DARK));
  });
  // the ground floor stands back behind dark piers
  front(k, NE, 0, 5.4, 0, G, 1, 0.9, ['cafe'], 1, { look: pier, m: 'metal', deep: 0.7 });
  front(k, NE, 16.6, w, 0, G, 3, 0.9, ['lobby', 'cafe', 'lobby'], 2, { look: pier, m: 'metal', deep: 0.7, door: 2 });
  front(k, NW, 0, NW.len, 0, G, 6, 0.9, ['cafe', 'cafe', 'lobby', 'office', 'office', 'office'], 0, { look: pier, m: 'metal', deep: 0.7, door: 3 });
  for (const f of rest) if (f.len > 4) front(k, f, 0, f.len, 0, G, Math.round(f.len / 5.5), 0.9, ['office'], 5, { look: pier, m: 'metal', deep: 0.5 });
    else f.rect('metal', 0, f.len, 0, G, 0, pier);
  bed(k, NW, 2, 15, 3.4, 5, 0.55, L(rgb(178, 172, 160), 1.2, 0.3), 11);
  bed(k, NW, 19.5, 32, 3.4, 5, 0.55, L(rgb(178, 172, 160), 1.2, 0.3), 23);

  const sign = { col: WHITE, side: rgb(196, 200, 204), d: 0.02, t: 0.22, day: 0.16, night: 1.2 };
  NE.part(0, w, 0.45).letters('gongdeok_sq_en', w - 9.6, 97.4, 2.5, { ...sign, track: 0.04 });
  const NS = new Face(k, NW.xz(1.2, swell(1.2)), NW.xz(16, swell(16)));
  NS.letters('gongdeok_sq', 8.6, 97.2, 2.7, sign);

  const roof = parapet(k, 'metal', ring, T, 1, 0.4, L(rgb(70, 72, 74)));
  topGear(k, inset(roof, 3), T - 1, 5, { col: rgb(128, 126, 122), h: 5.2, mast: 3 });
}

/** The mirror tower behind it: blue sheets from the plaza to the roof between thin dark blades. */
export function mirror(k: Kit) {
  const E: V2 = [2318.5, 1594.3], N: V2 = [2276.8, 1569.6], W: V2 = [2259.95, 1597.8], S: V2 = [2301.65, 1622.45];
  // (the corner on the crossing is cut: a narrow face between the two)
  const n0: V2 = [2280.24, 1571.64], n1: V2 = [2274.75, 1573.03];
  const NE = new Face(k, E, n0), CU = new Face(k, n0, n1), NW = new Face(k, n1, W), SW = new Face(k, W, S), SE = new Face(k, S, E), ring = [E, n0, n1, W, S];
  const T = 110, F = 4.2, G = 10.2, blue = rgb(58, 98, 148), dk = L(rgb(30, 36, 46)), line = L(rgb(44, 58, 76));
  for (const f of [NE, NW, SW, SE]) {
    const back = f === SW || f === SE, y0 = back ? 0 : G;
    skin(f, 0, f.len, y0, T, 2.9, F, shade(blue, back || f === NE ? 0.7 : 1), { line: 0.022 });
    k.detail(() => {
      for (let y = y0; y < T - 2; y += F) for (const q of [1.4, 2.8]) f.rect('metal', 0, f.len, y + q - 0.012, y + q + 0.012, 0.012, line);
    });
    const c = Math.round(f.len / 2.9);
    for (let i = 0; i <= c; i++) fin(f, Math.min(f.len - 0.08, Math.max(0.08, (i * f.len) / c)), 0.12, y0, T - 0.5, 0, 0.32, dk);
    for (let y = y0 + F; y < T - 2; y += F) slat(f, 0, f.len, y, y + 0.14, 0, 0.09, line);
  }
  skin(CU, 0, CU.len, G, 102, 1.4, F / 3, rgb(46, 76, 104), { line: 0.02 });
  skin(CU, 0, CU.len, 102, T, 1.4, 2, rgb(120, 170, 206), { line: 0.02 });
  CU.box('metal', 0.5, CU.len - 0.5, 104.6, 106.8, 0, 0.05, L(rgb(18, 20, 24)));
  // vents standing open here and there
  const r = rng(77);
  k.detail(() => {
    for (let i = 0; i < 14; i++) {
      const c = Math.floor(r() * 11), y = G + F * (2 + Math.floor(r() * 21)) + 0.5, u = ((c + 0.3) * NW.len) / 11;
      NW.box('glass', u, u + 1.3, y, y + 0.9, 0.02, 0.24, L(rgb(20, 24, 30), 0, 0, -1));
    }
  });
  slat(NE, 0, NE.len, T - 0.5, T + 0.35, 0, 0.36, dk);
  slat(CU, 0, CU.len, T - 0.5, T + 0.35, 0, 0.2, dk);
  slat(NW, 0, NW.len, T - 0.5, T + 0.35, 0, 0.36, dk);
  slat(SW, 0, SW.len, T - 0.5, T + 0.35, 0, 0.36, dk);
  slat(SE, 0, SE.len, T - 0.5, T + 0.35, 0, 0.36, dk);
  topGear(k, inset(parapet(k, 'metal', ring, T + 0.35, 1.6, 0.4, dk), 4), T - 1.25, 9, { col: rgb(120, 128, 136), h: 4.4 });

  // the hall is raised: an open space under it, glass set far back, a white leg leaning at its south end
  const pale = L(rgb(208, 208, 204), 1.4, 0.7), IN = new Face(k, NW.xz(0.5, -4.6), NW.xz(NW.len, -4.6));
  k.cap('metal', ring, G, L(rgb(62, 66, 70)), true);
  IN.box('stone', 0, IN.len, 5.1, 5.6, -0.2, 3.2, pale);
  fitOut(k, IN, 0, IN.len, 0.1, 5.1, 0, ['lobby', 'cafe', 'lobby', 'office'], 4);
  IN.glass(0, IN.len, 5.6, G, 0, { nu: 14, nv: 2, col: rgb(74, 96, 110), use: 3, line: 0.03 });
  IN.wire('metal', [[0.2, 6.65, 3.15], [IN.len - 0.2, 6.65, 3.15]], 0.05, L(STEEL));
  k.detail(() => {
    for (let u = 0.2; u < IN.len; u += 1.4) IN.box('metal', u - 0.02, u + 0.02, 5.6, 6.65, 3.13, 3.17, L(STEEL));
    IN.pane(0.2, IN.len - 0.2, 5.7, 6.5, 3.15, 0.05, 1);
  });
  for (const u of [6, 13.5, 21]) {
    const p = NW.xz(u, -1.2);
    k.tube('stone', p[0], p[1], 0.55, 0, G, pale, 14);
  }
  k.bar('stone', NW.at(NW.len - 6.6, 0, -1), NW.at(NW.len - 0.8, G, -1), 0.9, 0.9, pale);
  NW.box('stone', NW.len - 9, NW.len, G - 1.1, G, -2.4, 0.3, pale);
  front(k, NE, 0, NE.len, 0, G - 4.6, 8, 0.8, ['office', 'lobby', 'office', 'cafe'], 2, { look: pale, deep: 0.6, door: 3 });
  NE.glass(0, NE.len, G - 4.6, G, -0.2, { nu: 30, nv: 3, col: rgb(60, 84, 104), use: 0 });
  CU.rect('metal', 0, CU.len, 0, G, 0, dk);
  // the closed end of the open space
  new Face(k, NW.xz(NW.len, 0), NW.xz(NW.len, -4.6)).rect('metal', 0, 4.6, 5.6, G, -0.02, dk);
  new Face(k, NW.xz(0.1, -4.6), NW.xz(0.1, 0)).rect('metal', 0, 4.6, 0, G, 0, dk);
  new Face(k, NW.xz(NW.len - 0.1, -4.6), NW.xz(NW.len - 0.1, 0)).rect('metal', 0, 4.6, 0, G, 0, dk);

  // the glass shelter over the stair and the moving stair up from the plaza
  const a = 3.4, b = 11.6, y0 = 4.4, y1 = 8.7, d0 = 0.4, d1 = 15, fr = L(rgb(196, 198, 200)), roof = (q: number) => y1 + ((y0 - y1) * (q - d0)) / (d1 - d0);
  k.quad('glass', NW.at(a - 0.4, y0, d1), NW.at(b + 0.4, y0, d1), NW.at(b + 0.4, y1, d0), NW.at(a - 0.4, y1, d0), { col: rgb(116, 140, 146), aux: [0.03, 0.03, -1] }, [[0, 0], [6, 0], [6, 9], [0, 9]]);
  k.quad('glass', NW.at(b + 0.4, y0 - 0.06, d1), NW.at(a - 0.4, y0 - 0.06, d1), NW.at(a - 0.4, y1 - 0.06, d0), NW.at(b + 0.4, y1 - 0.06, d0), { col: rgb(96, 116, 122), aux: [0.03, 0.03, -1] }, [[0, 0], [6, 0], [6, 9], [0, 9]]);
  for (const u of [a - 0.4, b + 0.4]) k.bar('metal', NW.at(u, y0, d1), NW.at(u, y1, d0), 0.16, 0.26, fr);
  for (let i = 0; i <= 4; i++) {
    const q = d1 - 0.3 - i * 3.4;
    for (const u of [a, b]) k.bar('metal', NW.at(u, 0, q), NW.at(u, roof(q) - 0.05, q), 0.14, 0.14, fr);
    k.bar('metal', NW.at(a, roof(q) - 0.12, q), NW.at(b, roof(q) - 0.12, q), 0.14, 0.18, fr);
  }
  // (stair on the left, two moving stairs on the right: from the plaza at d 11.6 up to the hall at 5.6)
  const n = 30, run = 11.6 - 0.2;
  for (let i = 0; i < n; i++) NW.box('stone', a + 0.5, a + 4, 0, (5.6 * (i + 1)) / n, 11.6 - (run * (i + 1)) / n, 11.6 - (run * i) / n, L(rgb(170, 168, 162)));
  for (const u of [a + 4.9, a + 6.7]) {
    k.bar('metal', NW.at(u, -0.1, 12), NW.at(u, 5.5, 0.4), 1.1, 0.4, L(rgb(96, 100, 104)));
    for (const s of [-0.55, 0.55]) {
      k.bar('glass', NW.at(u + s, 0.6, 12), NW.at(u + s, 6.15, 0.4), 0.02, 0.8, L(rgb(150, 170, 176), 0, 0, -1));
      k.bar('metal', NW.at(u + s, 1.02, 12), NW.at(u + s, 6.6, 0.4), 0.09, 0.07, L(DARK));
    }
  }
  const tag = { col: WHITE, side: rgb(120, 124, 128), day: 0.14, night: 1.1, d: 0.34, t: 0.1 };
  NW.letters('gongdeok_mirror', NW.len - 5.4, 14.6, 0.8, tag);
  NW.letters('gongdeok_mirror2', 9.5, 14.7, 0.75, { ...tag, col: rgb(214, 96, 84) });
}

/** The tower of white bands: dark ribbons of glass between them, a stack of open balconies in the middle of its front. */
export function bands(k: Kit) {
  const N: V2 = [2218.9, 1593.85], W: V2 = [2192.4, 1634.55], S: V2 = [2211.2, 1646.75], a1: V2 = [2219.9, 1633.4], a2: V2 = [2213.95, 1629.6], b1: V2 = [2223.25, 1615.35], b2: V2 = [2229.2, 1619.2], E: V2 = [2237.85, 1605.95];
  const ring = [N, W, S, a1, a2, b1, b2, E], NW = new Face(k, N, W), NE = new Face(k, E, N), rest = [new Face(k, W, S), new Face(k, S, a1), new Face(k, a1, a2), new Face(k, a2, b1), new Face(k, b1, b2), new Face(k, b2, E)];
  const G = 9.6, n = 16, F = 3.86, T = 75, top = G + n * F, stone = L(rgb(198, 195, 188), 1.55, 0.95), glass = rgb(46, 66, 96), dk = L(rgb(52, 54, 58));
  // the glass runs a hand's breadth behind the stone, clipped round the corners by white posts
  const ribbon = (f: Face, u0: number, u1: number, use = 0) => grid(k, f, u0, u1, G, T, [[u0 + 0.55, u1 - 0.55]], [...floors(G, n - 1, F, 1.95, F), [G + (n - 1) * F + 1.6, top + 0.5]], { look: stone, r: 0.32, out: 0, glass: () => ({ nu: Math.max(1, Math.round((u1 - u0) / 1.5)), nv: 1, col: glass, line: 0.035, use }) });
  const A = 18.6, B = 24.6;
  ribbon(NE, 0, NE.len);
  ribbon(NW, 0, A);
  ribbon(NW, B, NW.len);
  for (const f of rest) if (f.len > 8) ribbon(f, 0, f.len);
    else f.rect('stone', 0, f.len, G, T, 0, stone);
  // the balconies: open between two white piers, a glass door behind each and a thin rail
  NW.wall('stone', A, B, G, T, floors(G, n - 1, F, 1.25, F - 0.35).map(([p, q]) => ({ u0: A + 0.9, u1: B - 0.9, y0: p, y1: q })), stone);
  for (const [p, q] of floors(G, n - 1, F, 1.25, F - 0.35)) {
    const h = { u0: A + 0.9, u1: B - 0.9, y0: p, y1: q };
    NW.reveal('stone', h, 1.3, stone);
    NW.glass(h.u0, h.u1, h.y0, h.y1, -1.3, { nu: 4, nv: 2, col: rgb(70, 84, 98), line: 0.05, dark: false });
  }
  k.detail(() => {
    for (const [p] of floors(G, n - 1, F, 1.25, 0)) NW.wire('metal', [[A + 0.9, p + 0.5, -0.1], [B - 0.9, p + 0.5, -0.1]], 0.05, L(STEEL));
    // window catches: the narrow lights that open, darker than the rest
    for (let j = 0; j < n - 1; j++) for (const u of [3.2, 11.6, 29.4, 37.8, 44.6]) NW.box('glass', u, u + 0.75, G + j * F + 2.1, G + (j + 1) * F - 0.12, -0.31, -0.26, L(rgb(26, 32, 42), 0, 0, 0));
  });
  topGear(k, inset(parapet(k, 'stone', ring, T, 1.4, 0.4, stone), 2), T - 1.4, 3, { col: rgb(190, 188, 182), h: 3.6, mast: 4 });

  // two floors on square columns: the café on the corner, the hall under its black canopy
  const post = L(rgb(178, 177, 172), 1.1, 0.75), m = 8, w = NW.len / m;
  front(k, NW, 0, NW.len, 0, 5.2, m, 1.15, ['cafe', 'cafe', 'office', 'lobby', 'lobby', 'office', 'bank', 'office'], 0, { look: post, deep: 0.6, door: 2, out: 0.02 });
  front(k, NE, 0, NE.len, 0, 5.2, 4, 1.15, ['office', 'office', 'cafe', 'cafe'], 0, { look: post, deep: 0.6, door: 2, out: 0.02 });
  for (const [f, q] of [[NW, m], [NE, 4]] as [Face, number][]) {
    const s = f.len / q, cols = Array.from({ length: q }, (_, i) => [i * s + 0.575, (i + 1) * s - 0.575] as Span);
    grid(k, f, 0, f.len, 5.2, G, cols, [[5.9, G - 0.35]], { look: post, band: stone, r: 0.6, out: 0.02, up: true, glass: () => ({ nu: 4, nv: 2, col: rgb(58, 70, 82), line: 0.04 }) });
  }
  for (const f of rest) back(k, f, 0, G, 2, stone, glass);
  for (const [f, u0, u1] of [[NW, 0.6, w * 2 - 0.6], [NE, NE.len - 11.4, NE.len - 0.6]] as [Face, number, number][]) {
    f.box('metal', u0, u1, 4.35, 5.6, -0.3, 0.16, L(rgb(150, 88, 56), 0.35, 0));
    f.letters('gongdeok_star', (u0 + u1) / 2, 4.72, 0.52, { col: WHITE, d: 0.16, t: 0.06, day: 0.14, night: 1.2, track: 0.05 });
  }
  awning(k, NW, w * 3 - 0.4, w * 5 + 1.6, 5, 0.75, 4.2, dk, 0.9);
  NW.part(0, NW.len, 4.2).letters('gongdeok_goeul', w * 4 + 0.6, 5.16, 0.44, { col: rgb(214, 208, 190), d: 0, t: 0.05, day: 0.12, night: 1 });
  for (const u of [w * 3 + 0.3, w * 5 + 0.9]) NW.box('metal', u - 0.12, u + 0.12, 0, 5, 3.6, 3.84, dk);
  NW.box('face', w * 6 + 0.7, w * 7 - 0.7, 4.3, 5.05, -0.5, -0.1, { col: rgb(38, 78, 132), aux: [0.12, 0.8, 0] });
  NW.letters('gongdeok_duna', w * 6.5, 4.48, 0.4, { col: WHITE, d: -0.09, t: 0.03, day: 0.14, night: 1.1 });
  bed(k, NW, 12.6, 17.4, 1.6, 2.9, 0.5, L(rgb(170, 168, 162), 1, 0.3), 31);
}
