// 공덕 네거리: the mirror tower behind the oil company, blue sheets between dark blades; its hall is raised over an open floor,
// and a glass roof folded in two runs up to it over stairs and moving stairs.
import { Face, inset, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut } from '../../trades';
import { camera, condenser, doors, drain } from '../ydp/fittings';
import { coping, DARK, fin, hedge, L, roofRow, slat, STEEL, topGear, WARM, WHITE } from './parts';

const N = (id: string) => `gongdeok_${id}` as NameId;

/** Plan from the map. The two parts of its front (three tenths with broad bands between the storeys, seven without), blades, storeys, roof over the stairs:
 * 1533132057156172, 712449316603390, 1159320231644271. */
export function mirror(k: Kit) {
  const E: V2 = [2318.5, 1594.3], C: V2 = [2276.8, 1569.6], W: V2 = [2259.95, 1597.8], S: V2 = [2301.65, 1622.45], ring = [E, C, W, S];
  const NE = new Face(k, E, C), NW = new Face(k, C, W), SW = new Face(k, W, S), SE = new Face(k, S, E), w = NW.len;
  const T = 110, F = 4.2, G = 10.2, M0 = 10.4, blue = rgb(30, 64, 128), dk = L(rgb(30, 36, 46)), line = L(rgb(40, 56, 82)), bandc = L(rgb(92, 88, 86), 1.5, 0), pale = L(rgb(172, 172, 166), 1.4, 0.7), cut = L(rgb(18, 20, 24)), steel = L(STEEL);
  /** Storeys of glass from y0 up with a blade at every pane. */
  const wall = (f: Face, u0: number, u1: number, y0: number, step: number, d: number, col: RGB, o: { band?: boolean; fins?: number; out?: number } = {}) => {
    const c = Math.max(1, Math.round((u1 - u0) / step)), s = (u1 - u0) / c;
    for (let y = y0; y < T - 0.3; y = Math.min(T, y + F)) { f.glass(u0, u1, y, Math.min(T, y + F), d, { nu: c, nv: 1, col, line: 0.011 }); }
    for (let i = 0; i <= c; i += o.fins ?? 1) fin(f, Math.min(u1 - 0.07, Math.max(u0 + 0.07, u0 + i * s)), 0.13, y0, T, d, d + (o.out ?? 0.42), dk);
    for (let y = y0 + F; y < T - 1; y += F) if (o.band) slat(f, u0, u1, y - 0.3, y + 0.3, d, d + 0.16, bandc); else slat(f, u0, u1, y - 0.05, y + 0.05, d, d + 0.05, line);
    k.detail(() => {
      const r = rng(Math.round(u0 * 7 + f.len));
      for (let y = y0; y < T - F; y += F) { for (const q of [1.15, 2.3, 2.95]) f.rect('metal', u0, u1, y + q - 0.012, y + q + 0.012, d + 0.012, line);
        for (let i = 0; i < c; i++) if (i % 3 === 1) { const a = u0 + i * s + 0.1, b = a + s - 0.2; for (const q of [2.3, 2.95]) f.rect('metal', a, b, y + q - 0.035, y + q + 0.035, d + 0.03, dk); if (r() < 0.035) f.box('metal', a, b, y + 2.3, y + 2.95, d, d + 0.34, L(rgb(22, 26, 34))); } }
    });
  };
  // ---- the front: the banded part a step forward, a black joint, the sheer part
  wall(NW, 0, 9.8, 5.3, 0.98, 0.5, blue, { band: true });
  for (const [a, e, g] of [[0, 0, 0.5], [9.8, 0.5, 0]]) new Face(k, NW.xz(a, e), NW.xz(a, g)).glass(0, 0.5, 5.3, T, 0, { nu: 1, nv: 25, col: shade(blue, 0.6), line: 0.02, use: -1 });
  NW.rect('metal', 9.8, M0, G, T, -0.3, cut), NW.box('metal', 0, 9.8, 4.9, 5.3, 0, 0.56, cut);
  wall(NW, M0, w, G, 1.12, 0, blue);
  wall(NE, 0, NE.len, 5.3, 1.3, 0, shade(blue, 0.8), { fins: 2 }), wall(SW, 0, SW.len, 5.3, 1.3, 0, shade(blue, 0.8), { fins: 2 }), wall(SE, 0, SE.len, 5.3, 1.45, 0, shade(blue, 0.7), { fins: 2 });
  NW.box('metal', w - 6.4, w - 1.2, 103.6, 105.2, 0, 0.06, L(rgb(176, 180, 182))); // (a pale panel high on the right)
  for (const f of [NE, NW, SW, SE]) slat(f, -0.1, f.len + 0.1, T - 0.3, T + 0.35, -0.1, f === NW ? 0.62 : 0.44, dk), coping(f, T + 0.35, L(rgb(70, 76, 84)), 0.5);

  // ---- under it: the floor of the hall at 5.6 behind a terrace, all glass and set back; shops below it
  const B = -4.6, h0 = 5.6, IN = new Face(k, NW.xz(M0, B), NW.xz(w - 0.4, B)), l = IN.len, tile = L(rgb(138, 138, 134), 0.9, 0.9), leg = w - 7.2;
  k.cap('metal', ring, G, L(rgb(50, 54, 58), 1.5, 1.5), true);
  NW.box('conc', M0, leg, 4.9, h0, B - 0.1, -0.4, pale), k.quad('conc', NW.at(M0, h0 + 0.01, -0.4), NW.at(leg, h0 + 0.01, -0.4), NW.at(leg, h0 + 0.01, B), NW.at(M0, h0 + 0.01, B), tile);
  fitOut(k, IN, 0, l, h0 + 0.05, 9.2, 0, ['lobby', 'cafe', 'lobby'], 4), IN.rect('metal', 0, l, 9.2, G, 0, cut), fitOut(k, IN, 0, l, 0.1, 4.7, 0, ['cafe', 'market', 'bakery'], 1), IN.rect('metal', 0, l, 4.7, h0, 0, cut);
  k.detail(() => {
    for (let u = 0; u <= l + 0.01; u += l / 16) for (const [a, b] of [[0.05, 4.7], [h0, 9.2]]) IN.box('metal', Math.max(0, u - 0.035), Math.min(l, u + 0.035), a, b, -0.02, 0.1, L(DARK));
    for (const y of [0.1, 2.5, 4.66, h0 + 0.05, h0 + 2.5, 9.16]) IN.box('metal', 0, l, y - 0.035, y + 0.035, -0.02, 0.09, L(DARK));
    for (const u of [7.2, 9.9]) doors(IN, u, u + 2.4, h0 + 0.05, h0 + 2.46, 0.06, steel); for (const u of [3, 12]) doors(IN, u, u + 1.9, 0.1, 2.46, 0.06, steel);
    // the terrace's glass rail (open where the stairs arrive), lamps in the black ceiling
    for (const [a, b] of [[M0 + 0.1, 16.4], [25.6, leg - 0.1]]) { NW.pane(a, b, h0 + 0.1, h0 + 1.05, -0.45, 0.06, 1), NW.box('metal', a, b, h0 + 1.05, h0 + 1.11, -0.49, -0.41, steel); for (let u = a; u <= b; u += 1.2) NW.box('metal', u - 0.02, u + 0.02, h0, h0 + 1.05, -0.48, -0.42, steel); }
    for (let u = M0 + 1.2; u < w - 1; u += 2.3) for (const d of [-1.2, -3.4]) k.quad('lamp', NW.at(u - 0.12, G - 0.01, d - 0.12), NW.at(u + 0.12, G - 0.01, d - 0.12), NW.at(u + 0.12, G - 0.01, d + 0.12), NW.at(u - 0.12, G - 0.01, d + 0.12), L(WARM));
  });
  for (const u of [M0 + 0.8, 16, leg - 0.6]) { const p = NW.xz(u, -1.1); k.tube('conc', p[0], p[1], 0.48, 0, G, L(rgb(168, 168, 162), 0, 1.4), 14); }
  // the right end: a pier, a brace from its foot up to the left, black blades behind, the banner of the sea-food house
  NW.box('conc', w - 1.6, w - 0.1, 0, G, -1.6, 0, pale), NW.box('conc', leg - 0.2, w - 0.1, G - 0.9, G, -1.6, 0, pale);
  k.bar('conc', NW.at(leg + 0.1, h0 + 0.6, -0.5), NW.at(w - 2, G - 0.7, -0.5), 0.75, 0.8, pale);
  { const q = new Face(k, NW.xz(leg, -1.9), NW.xz(w - 1.6, -1.9)); q.rect('metal', 0, q.len, 0, G, 0, cut); k.detail(() => { for (let y = 0.3; y < 5; y += 0.32) q.box('metal', 0, q.len, y, y + 0.06, 0, 0.16, L(rgb(64, 66, 70))); });
    NW.box('metal', leg + 0.1, w - 1.7, 4.55, 5.6, -0.5, -0.38, L(rgb(44, 40, 44)), true), NW.letters(N('sea'), (leg + w) / 2 - 0.5, 4.86, 0.44, { col: rgb(206, 200, 190), d: -0.38, t: 0.02, day: 0.1, night: 1.0 }), NW.box('face', leg + 0.25, leg + 0.75, 4.7, 5.45, -0.38, -0.36, { col: rgb(150, 52, 44), aux: [0.08, 0.8, 0] }); }
  for (const [a, e, g] of [[w - 0.1, 0, B], [M0, B, 0], [M0, 0, B]]) { const f = new Face(k, NW.xz(a, e), NW.xz(a, g)); f.rect('conc', 0, f.len, 0, G, 0, pale); }
  // below the banded part: dark glass behind two piers, a directory in a case of steel
  { const q = new Face(k, NW.xz(0.3, -1.2), NW.xz(M0, -1.2)); k.quad('metal', NW.at(0, 4.9, -1.2), NW.at(M0, 4.9, -1.2), NW.at(M0, 4.9, 0.5), NW.at(0, 4.9, 0.5), cut); fitOut(k, q, 0, q.len, 0.1, 4.5, 0, ['office', 'lobby'], 3), q.rect('metal', 0, q.len, 4.5, 5.3, 0, cut), q.pane(0, q.len, 0.1, 4.5, 0.01, 0.35, 1.6);
    k.detail(() => { for (let u = 0; u <= q.len + 0.01; u += q.len / 7) q.box('metal', Math.max(0, u - 0.035), Math.min(q.len, u + 0.035), 0, 4.5, 0, 0.1, L(DARK)); q.box('metal', 0, q.len, 2.45, 2.53, 0, 0.09, L(DARK)); doors(q, 4.3, 6.9, 0.1, 2.45, 0.05, steel); });
    for (const u of [0.55, 9.3]) NW.box('conc', u - 0.5, u + 0.5, 0, 5, -0.6, 0.4, pale, true);
    NW.box('metal', 11.6, 12.6, 0.2, 3.1, 1.2, 1.5, L(rgb(40, 42, 46)), true), k.detail(() => { NW.letters(N('guide'), 12.1, 2.72, 0.16, { col: WHITE, d: 1.5, t: 0.01, day: 0.06, night: 0.7 }); for (let i = 0; i < 9; i++) NW.box('metal', 11.75, 12.1 + ((i * 7) % 4) * 0.1, 0.6 + i * 0.22, 0.65 + i * 0.22, 1.5, 1.505, L(rgb(150, 152, 152))); }); }

  // ---- the other three sides at the street: shops and offices between pale piers, a service door, the car ramp
  for (const [f, n, t, sd] of [[NE, 9, ['office', 'lobby', 'cafe', 'office'], 2], [SW, 8, ['cafe', 'market', 'bakery', 'office'], 5]] as const) {
    const s = f.len / n; f.box('metal', 0, f.len, 4.9, 5.3, -0.4, 0.3, cut);
    for (let i = 0; i <= n; i++) f.box('conc', Math.max(0, i * s - 0.45), Math.min(f.len, i * s + 0.45), 0, 4.9, -0.8, 0.1, pale);
    for (let i = 0; i < n; i++) { const a = i * s + 0.45, b = (i + 1) * s - 0.45; if (i % 2 === 0) fitOut(k, f, a, b, 0.15, 4.5, -0.7, [t[(i / 2) % 4]], sd + i); else f.glass(a, b, 0.15, 4.5, -0.7, { nu: 3, nv: 1, col: rgb(44, 56, 70), line: 0.05, use: 2 }); f.box('metal', a, b, 4.5, 4.9, -0.75, -0.5, cut), f.box('conc', a, b, 0, 0.15, -0.8, -0.5, pale);
      if (i % 2 === 0) k.detail(() => { for (let j = 0; j <= 3; j++) { const u = a + ((b - a) * j) / 3; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), 0.15, 4.5, -0.7, -0.6, L(DARK)); } f.box('metal', a, b, 2.5, 2.57, -0.7, -0.6, L(DARK)); doors(f, a + (b - a) / 3, a + (2 * (b - a)) / 3, 0.15, 2.5, -0.64, steel); }); }
  }
  SE.rect('conc', 0, SE.len, 0, 5.3, 0, pale), SE.box('metal', 3, 9, 0.05, 3.3, 0.02, 0.07, L(rgb(118, 122, 124), 0, 0.12)), SE.box('conc', 2.7, 9.3, 3.3, 3.6, 0, 0.5, pale);
  k.detail(() => { SE.box('metal', 14, 15.1, 0.05, 2.2, 0, 0.06, L(rgb(96, 102, 106))); for (let u = 17; u < 30; u += 4.2) SE.box('metal', u, u + 2.8, 2.6, 4.2, 0, 0.06, L(rgb(70, 74, 78), 0, 0.1)); });
  for (let i = 0; i < 4; i++) condenser(SE, 18 + i * 1.4, 0.1, 0.1, true); drain(SE, 0.5, 0, 5.2, 0, rgb(120, 124, 126)), camera(SE, 10, 4.4), camera(NE, 2, 4.6, 0.3), camera(SW, 2, 4.6, 0.3);

  // ---- the roof over the stairs: glass folded along a valley, on a white frame; a moving stair at each side, steps between them
  const a = 16.5, b = 25.5, v = 20.2, d0 = 1, d1 = 14, fr = L(rgb(178, 182, 184)), yr = (q: number) => 4.7 + ((11 - 4.7) * (d1 - q)) / (d1 - d0), dip = 0.55, at = (u: number, q: number): V3 => NW.at(u, yr(q) - (u === v ? dip : u === b ? 0.15 : 0), q);
  const pn: Look = { col: rgb(78, 90, 92), aux: [-0.035, 0.035, -1] };
  for (const [p, q, n] of [[a - 0.3, v, 3], [v, b + 0.3, 4]]) { const A = at(p, d1), Q = at(q, d1), R = at(q, d0), Z = at(p, d0), dn = (x: V3): V3 => [x[0], x[1] - 0.05, x[2]]; k.quad('glass', A, Q, R, Z, pn, [[0, 0], [n, 0], [n, 10], [0, 10]]), k.quad('glass', dn(Q), dn(A), dn(Z), dn(R), pn, [[0, 0], [n, 0], [n, 10], [0, 10]]); }
  { const Z = at(a - 0.3, d0), R = at(v, d0), X = at(b + 0.3, d0), q = (p: V3): V3 => { const o = NW.n; return [p[0] - o[0] * 1.3, p[1] - 1, p[2] - o[1] * 1.3]; }; for (const [p, r] of [[Z, R], [R, X]]) k.quad('glass', p, r, q(r), q(p), pn, [[0, 0], [3, 0], [3, 1], [0, 1]]), k.quad('glass', r, p, q(p), q(r), pn, [[0, 0], [3, 0], [3, 1], [0, 1]]); } // (its rear end bends down)
  for (const u of [a - 0.3, v, b + 0.3]) k.bar('metal', at(u, d1 + 0.1), at(u, d0), 0.2, 0.26, fr);
  for (let i = 0; i <= 4; i++) {
    const q = d1 - 0.2 - i * 3;
    for (const u of [a - 0.1, b + 0.1]) k.bar('metal', NW.at(u, 0, q), NW.at(u, yr(q) - 0.2, q), 0.2, 0.2, fr);
    k.bar('metal', NW.at(a - 0.1, yr(q) - 0.35, q), NW.at(v, yr(q) - dip - 0.25, q), 0.14, 0.2, fr), k.bar('metal', NW.at(v, yr(q) - dip - 0.25, q), NW.at(b + 0.1, yr(q) - 0.4, q), 0.14, 0.2, fr);
  }
  NW.box('conc', a - 0.9, a - 0.1, 0, 4.7, d1 - 0.5, d1 + 0.3, pale, true);
  k.detail(() => { for (let q = d0 + 1.3; q < d1; q += 1.3) k.bar('metal', at(a - 0.3, q), at(v, q), 0.05, 0.07, fr), k.bar('metal', at(v, q), at(b + 0.3, q), 0.05, 0.07, fr); for (const u of [17.6, 19, 21.7, 23.2, 24.6]) { const y = yr(d1) - (u < v ? ((u - a) / (v - a)) * dip : dip - ((u - v) / (b - v)) * (dip - 0.15)); k.bar('metal', NW.at(u, y - 0.9, d1 + 0.12), NW.at(u, y + 0.25, d1 + 0.12), 0.03, 0.03, steel), k.bar('metal', NW.at(u - 0.12, y - 0.1, d1 + 0.14), NW.at(u + 0.12, y - 0.1, d1 + 0.14), 0.16, 0.05, steel); } });
  const run0 = 0.2, run1 = 11.8, n = 30, step = (run1 - run0) / n, sy = (q: number) => (h0 * (run1 - q)) / (run1 - run0), sa = 18.3, sb = 23.7;
  for (let i = 0; i < n; i++) { const q = run1 - i * step, y = (h0 * (i + 1)) / n; k.quad('conc', NW.at(sa, y - h0 / n, q), NW.at(sb, y - h0 / n, q), NW.at(sb, y, q), NW.at(sa, y, q), L(rgb(112, 112, 108))), k.quad('conc', NW.at(sa, y, q), NW.at(sb, y, q), NW.at(sb, y, q - step), NW.at(sa, y, q - step), L(rgb(144, 144, 138), 0.9, 0)); }
  k.detail(() => { for (let i = 0; i < n; i++) { const q = run1 - i * step, y = (h0 * (i + 1)) / n; NW.box('metal', sa + 0.05, sb - 0.05, y, y + 0.008, q - 0.07, q - 0.02, L(rgb(66, 66, 66))); } for (const u of [sa + 1.8, sa + 3.6]) { k.bar('metal', NW.at(u, 0.95, run1), NW.at(u, h0 + 0.95, run0), 0.05, 0.05, steel); for (let q = run0; q <= run1; q += 1.45) k.bar('metal', NW.at(u, sy(q), q), NW.at(u, sy(q) + 0.95, q), 0.035, 0.035, steel); } });
  // (the flanks: pale wedges under the moving stairs, seen from the plaza)
  for (const [u, sg] of [[a + 0.05, -1], [b - 0.05, 1]]) { const p = [NW.at(u, 0, run1 + 0.5), NW.at(u, 0, run1 - 2), NW.at(u, h0 - 1.1, run0), NW.at(u, h0 + 0.3, run0), NW.at(u, 0.3, run1 + 0.5)]; for (let i = 1; i < 4; i++) { const t: [V3, V3, V3] = [p[0], p[i], p[i + 1]]; if (sg < 0) k.tri('conc', t[0], t[2], t[1], pale); k.tri('conc', t[0], t[1], t[2], pale); if (sg > 0) k.tri('conc', t[0], t[2], t[1], pale); } }
  for (const u of [17.35, 24.65]) {
    k.bar('metal', NW.at(u, -0.15, run1 + 0.3), NW.at(u, h0 - 0.1, run0), 1.1, 0.3, L(rgb(70, 74, 78), 0, 0));
    k.detail(() => { for (let i = 0; i < 38; i++) { const q = run1 - ((i + 0.5) * (run1 - run0)) / 38, y = sy(q) + 0.02; NW.box('metal', u - 0.5, u + 0.5, y - 0.08, y + 0.05, q - 0.14, q + 0.16, L(i % 2 ? rgb(92, 96, 100) : rgb(78, 82, 86))); } for (const s of [-0.58, 0.58]) NW.wire('metal', [[u + s, 0.25, run1 + 1.5], [u + s, 0.75, run1 + 1.75], [u + s, 1.02, run1 + 1.4], [u + s, 1.05, run1 + 0.4]], 0.09, L(DARK)); });
    for (const s of [-0.58, 0.58]) { const p = [NW.at(u + s, 0.1, run1 + 0.6), NW.at(u + s, h0 + 0.1, run0), NW.at(u + s, h0 + 0.98, run0), NW.at(u + s, 0.98, run1 + 0.6)], gl: Look = { col: [1, 1, 1], aux: [0.1, 1, 0] }; k.quad('pane', p[0], p[1], p[2], p[3], gl), k.quad('pane', p[1], p[0], p[3], p[2], gl), k.bar('metal', NW.at(u + s, 1.03, run1 + 0.5), NW.at(u + s, h0 + 1.03, run0), 0.09, 0.07, L(DARK)); }
  }
  // the plaza about them: a post of directions, a rail of bars, a bed with shrubs and a maple's place, bollards
  NW.box('metal', 23.0, 23.6, 0, 3, 13.3, 13.42, L(rgb(44, 46, 50)), true); k.detail(() => { NW.rect('metal', 23.02, 23.58, 2.55, 2.98, 13.425, L(rgb(196, 196, 190))); for (let i = 0; i < 6; i++) NW.rect('metal', 23.1, 23.3 + (i % 3) * 0.08, 0.7 + i * 0.28, 0.75 + i * 0.28, 13.425, L(rgb(176, 178, 178))); for (let i = 0; i < 9; i++) { const u = 1.5 + i * 1.5, p = NW.xz(u, 6.4); k.tube('metal', p[0], p[1], 0.06, 0, 0.8, L(rgb(66, 68, 72)), 8); } });
  hedge(k, NW, 27.2, 32, 2.2, 3.6, L(rgb(136, 134, 128), 0.9, 0), 611, 0.4, 0.55), hedge(k, NW, 1.2, 7.4, 2.4, 4.2, L(rgb(136, 134, 128), 0.9, 0), 613, 0.4, 0.6);

  // ---- names
  const tag = { col: WHITE, side: rgb(120, 124, 128), day: 0.12, night: 1.1, d: 0.5, t: 0.1 };
  NW.letters('gongdeok_mirror', w - 4.4, 14.5, 0.72, tag), NW.plate('face', Array.from({ length: 14 }, (_, i) => [w - 7 + Math.cos(i * 0.4488) * 0.4, 14.82 + Math.sin(i * 0.4488) * 0.4] as V2), 0.45, 0.55, { col: rgb(196, 198, 200), aux: [0.1, 1, 0] });
  for (const [u, id, c, h] of [[15.6, 'air', WHITE, 0.55], [20.4, 'sea', rgb(196, 62, 54), 0.55]] as [number, string, RGB, number][]) NW.box('metal', u - 2, u + 2, 14.35, 14.5, 0.42, 0.62, cut), NW.letters(N(id), u, 14.55, h, { ...tag, col: c, side: shade(c, 0.5) });
  NW.letters(N('dining'), 13.2, 10.55, 0.36, tag), NW.box('metal', 1.6, 3.9, 14, 15.2, 0.95, 1.02, L(rgb(40, 52, 66))), NW.letters(N('insure'), 2.75, 14.25, 0.7, { ...tag, d: 1.02, col: rgb(190, 204, 210) });
  NW.letters('gongdeok_mirror2', 5.1, 5.95, 0.5, { ...tag, d: 0.95 });
  // ---- the roof
  k.roof('metal', ring, T + 0.35, 1.6, 0.4, dk, L(rgb(112, 114, 112), 1.5, 1.5));
  topGear(k, inset(ring, 4), T - 1.25, 9, { col: rgb(120, 128, 136), h: 4.4, mast: 4 }), roofRow(k, NE, 5, 26, T - 1.25, -2.5, 621), roofRow(k, SW, 5, 24, T - 1.25, -2.5, 622, { tank: 0 });
}
