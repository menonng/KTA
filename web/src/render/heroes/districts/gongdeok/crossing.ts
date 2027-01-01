// 공덕 네거리: the oil company's folded glass sail.
// (docs/districts/gongdeok.md 1: photographs and measures)
import { Face, inset, rgb, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, doors } from '../ydp/fittings';
import { DARK, front, hedge, L, parapet, roofRow, service, sheet, skin, slat, STEEL, topGear, WHITE, type Span } from './parts';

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
  for (const f of rest) if (f.len > 4) { // (the sides away from the streets: an office in the end bays, glass with baked rooms between)
      const q = Math.max(2, Math.round(f.len / 5.5)), s = f.len / q; for (let i = 0; i <= q; i++) f.box('metal', Math.max(0, i * s - 0.45), Math.min(f.len, i * s + 0.45), 0, G, -0.6, 0, pier);
      for (let i = 0; i < q; i++) { const a = i * s + 0.45, b = (i + 1) * s - 0.45; if (i === 0 || i === q - 1) fitOut(k, f, a, b, 0.14, G, -0.5, ['office'], 5 + i); else f.glass(a, b, 0.14, G, -0.5, { nu: 3, nv: 2, col: rgb(40, 48, 54), line: 0.05, use: 0 }); f.box('metal', a, b, 0, 0.14, -0.55, -0.4, L(DARK)); k.detail(() => { for (let j = 0; j <= 3; j++) { const u = a + ((b - a) * j) / 3; f.box('metal', Math.max(a, u - 0.03), Math.min(b, u + 0.03), 0.14, G, -0.5, -0.42, L(DARK)); } f.box('metal', a, b, 2.6, 2.67, -0.5, -0.42, L(DARK)); }); }
    }
    else f.rect('metal', 0, f.len, 0, G, 0, pier);
  // the corner garden: clipped hedges in stone beds, red pines standing in them, the directory by the door, lamps, a rack of bicycles
  const kb = L(rgb(146, 142, 132), 1.2, 0);
  hedge(k, NW, 2, 15, 3.4, 5, kb, 11, 0.5, 0.6), hedge(k, NW, 19.5, 32, 3.4, 5, kb, 23, 0.5, 0.6);
  for (const [i, [u, h]] of ([[3.6, 6.4], [8.2, 7.6], [13.4, 5.8], [21.4, 6.6], [27, 7.4]] as [number, number][]).entries()) k.pine(...NW.at(u, 0.45, 4.2), h, 71 + i);
  NW.box('metal', 16.6, 17.5, 0, 3.6, 2.6, 2.85, L(rgb(44, 46, 48)), true);
  k.detail(() => {
    for (let i = 0; i < 8; i++) NW.rect('face', 16.72, 17.0 + ((i * 5) % 4) * 0.1, 0.8 + i * 0.3, 0.9 + i * 0.3, 2.856, { col: rgb(170, 168, 158), aux: [0.05, 0.5, 0] });
    for (let i = 0; i < 6; i++) { const p = NW.xz(18.2, 1.2 + i * 0.55); k.tube('metal', p[0], p[1], 0.06, 0, 0.8, L(rgb(70, 72, 74)), 8); }
    for (const f of [NE, NW]) f.box('stone', 0, f.len, 0, 0.1, 0, 0.5, L(rgb(118, 116, 110), 1.2, 0));
  });
  doors(NE, 9.2, 11.1, 0.12, 2.9, -2.1), doors(NE, 11.2, 13.1, 0.12, 2.9, -2.1), NE.box('stone', 6.9, 15.4, 0, 0.12, -2.3, 1, L(rgb(112, 110, 106), 0.9, 0.9)), k.detail(() => NE.box('conc', 9.3, 13, 0.12, 0.135, -1.6, 0.4, L(rgb(48, 50, 52))));
  NE.wash(7, 15.3, 10.4, 5, -2.1, rgb(50, 46, 36)), NE.wash(5.5, 6.8, 0.3, 8, 0.53, rgb(50, 42, 30)), NE.wash(15.5, 16.5, 0.3, 8, 0.53, rgb(50, 42, 30)), camera(NE, 6.2, 5.8, 0.5), camera(NW, 17, 5), camera(NW, 33, 5);
  service(k, rest[3].len > 12 ? rest[3] : rest[0], G, { col: rgb(74, 74, 74), ramp: false, at: rest[3].len > 12 ? 6.2 : 12 });

  const sign = { col: WHITE, side: rgb(196, 200, 204), d: 0.02, t: 0.22, day: 0.16, night: 1.2 };
  NE.part(0, w, 0.45).letters('gongdeok_sq_en', w - 9.6, 97.4, 2.5, { ...sign, track: 0.04 });
  const NS = new Face(k, NW.xz(1.2, swell(1.2)), NW.xz(16, swell(16)));
  NS.letters('gongdeok_sq', 8.6, 97.2, 2.7, sign);

  const roof = parapet(k, 'metal', ring, T, 1, 0.4, L(rgb(70, 72, 74)));
  topGear(k, inset(roof, 3), T - 1, 5, { col: rgb(128, 126, 122), h: 5.2, mast: 3 }), roofRow(k, rest[0], 4, 28, T - 1, -2.6, 691);
}
