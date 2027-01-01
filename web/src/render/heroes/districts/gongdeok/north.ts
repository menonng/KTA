// 마포대로 north of 공덕 네거리: the start-up hub in bronze mirror glass and the pension office's pale tower beside it.
import { Face, inset, rgb, type Kit, type Look, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, condenser, doors, drain } from '../ydp/fittings';
import { back, bed, coping, DARK, fin, floors, grid, hedge, L, poles, roofRow, slat, spans, STEEL, topGear, WARM, WHITE, type Span } from './parts';

const iron = L(DARK), steel = L(STEEL);
/** Mullions and rails of a shop front. */
const frame = (f: Face, a: number, b: number, y0: number, y1: number, c: number, d: number, ys: number[] = [], l: Look = iron) => f.k.detail(() => { for (let j = 0; j <= c; j++) { const u = a + ((b - a) * j) / c; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), y0, y1, d, d + 0.1, l); } for (const y of [y0 + 0.035, ...ys, y1 - 0.035]) f.box('metal', a, b, y - 0.035, y + 0.035, d, d + 0.09, l); });
/** A drum with turning wings, its way in along the face's normal. */
function drum(k: Kit, f: Face, u: number, d: number, r: number, y: number, h: number) {
  const c = f.xz(u, d), r0 = Math.atan2(f.n[1], f.n[0]), ar = (t: number, q = r): V2 => [c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q];
  k.tube('metal', c[0], c[1], r + 0.08, h, h + 0.35, iron, 20);
  k.detail(() => {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = ar(r0 + s * (0.55 + i * 0.3)), q = ar(r0 + s * (0.85 + i * 0.3)), g = s > 0 ? new Face(k, q, p) : new Face(k, p, q); g.pane(0, g.len, y, h, 0, 0.1, 1), g.box('metal', -0.02, 0.03, y, h, -0.02, 0.03, steel); }
    for (let i = 0; i < 4; i++) { const t = 0.5 + i * 1.571, e = ar(t, r * 0.93), g = new Face(k, c, e); g.pane(0.05, g.len, y + 0.1, h - 0.05, 0, 0.08, 1); for (const [a, b] of [[y, y + 0.12], [1.3, 1.36], [h - 0.1, h]]) g.box('metal', 0, g.len, a, b, -0.02, 0.02, iron, true); g.box('metal', g.len - 0.05, g.len, y, h, -0.02, 0.02, iron, true); }
    k.tube('metal', c[0], c[1], 0.05, y, h, steel, 8);
  });
}

/** 마포대로 122: a sheet of bronze mirror between two flanks of brown granite; at its foot a porch on gilt columns, glass down to the ground beside it,
 * and two slots with round-cornered balconies (157556397005589, 117417141016064, 524445496027653). */
export function hub(k: Kit) {
  const E: V2 = [2414.3, 1298.35], S: V2 = [2386.3, 1345.5], W: V2 = [2365.25, 1333.1], N: V2 = [2393.05, 1285.85], ring = [N, W, S, E];
  const NW = new Face(k, N, W), SW = new Face(k, W, S), SE = new Face(k, S, E), NE = new Face(k, E, N), w = NW.len;
  const T = 72.8, G = 7.4, C = 66.8, F = 3.3, n = 18, m = 5.3, m1 = w - 4.9, st = L(rgb(146, 128, 118), 1.05, 0.85), bronze = rgb(74, 58, 46), deep = rgb(44, 37, 32), rim = L(rgb(112, 92, 74)), gold = L(rgb(124, 104, 64), 0, 2.2), dark = L(rgb(58, 52, 48), 1.4, 1.4), con = L(rgb(150, 154, 152), 2.4, 0), tan = L(rgb(170, 146, 122), 0, 0);
  // ---- the sheet: two rows of panes to a storey, a pale tube between storeys; flutes of granite where it meets the flanks
  const nu = Math.round((m1 - m) / 1.45), pw = (m1 - m) / nu;
  NW.rect('stone', 0, m - 0.9, 0, T, 0, st), NW.rect('stone', m1 + 0.9, w, 0, T, 0, st), NW.rect('stone', m - 0.9, m1 + 0.9, C, T, 0, st);
  for (const [a, s] of [[m - 0.9, 1], [m1 + 0.9, -1]]) { const x = Math.min(a, a + s * 0.9); NW.rect('stone', x, x + 0.9, 0, C, -0.3, st); for (let i = 0; i < 3; i++) NW.box('stone', x + 0.03 + i * 0.3, x + 0.25 + i * 0.3, 0, C, -0.3, -0.02 - (s > 0 ? i : 2 - i) * 0.08, st); }
  for (let i = 0; i < n; i++) { const y = G + i * F; NW.glass(m, m1, y, y + 2.15, -0.3, { nu, nv: 1, col: bronze, line: 0.011 }), NW.glass(m, m1, y + 2.15, y + F, -0.3, { nu, nv: 1, col: deep, line: 0.011, use: -1 }), slat(NW, m, m1, y - 0.05, y + 0.05, -0.3, -0.17, rim); }
  k.detail(() => {
    for (let i = 0; i <= nu; i++) fin(NW, Math.min(m1 - 0.03, Math.max(m + 0.03, m + i * pw)), 0.055, G, C, -0.3, -0.2, rim);
    for (let i = 0; i < n; i++) for (const q of [2.15, 2.5]) NW.rect('metal', m, m1, G + i * F + q - 0.025, G + i * F + q + 0.025, -0.27, rim);
    for (let i = 0; i < 24; i++) NW.box('metal', m + 1 + i * 1.8, m + 1.75 + i * 1.8, C + 1.6, C + 2.35, 0, 0.03, L(rgb(52, 44, 40), 0, 0.09));
  });
  NW.box('stone', -0.05, w + 0.05, T - 0.5, T, 0, 0.12, st);

  // ---- its foot. Openings: the porch, the slot over the second door, the slot by the right flank; the sheet comes down between them
  const P0 = 7.3, P1 = 28.3, Q0 = 34.3, Q1 = 38.8, R0 = 46.9, QT = 10.9;
  for (const [a, b] of [[m, P0], [P1, Q0], [Q1, R0]]) { const c = Math.max(1, Math.round((b - a) / 1.45)); NW.glass(a, b, 4.2, G, -0.3, { nu: c, nv: 2, col: bronze, line: 0.03 }); if (b - a > 4) fitOut(k, NW, a, b, 0.25, 4.1, -0.3, [a < 30 ? 'cafe' : 'office'], Math.round(a)), NW.pane(a, b, 0.25, 4.1, -0.285, 0.4, 2); else NW.glass(a, b, 0.25, 4.2, -0.3, { nu: c, nv: 2, col: bronze, line: 0.03 }); frame(NW, a, b, 0.1, 4.2, c, -0.3, [1.1, 2.6], rim), NW.box('stone', a, b, 0, 0.25, -0.4, -0.05, L(rgb(110, 100, 94), 1.4, 0)); }
  // the porch: a floor within it at 4.3, lines of light under its ceilings, glass far back
  { const D = -3.4, y2 = 4.3; NW.box('metal', P0, P1, G - 0.55, G, -0.5, 0.06, dark), k.quad('metal', NW.at(P0, G - 0.55, D), NW.at(P1, G - 0.55, D), NW.at(P1, G - 0.55, 0), NW.at(P0, G - 0.55, 0), dark);
    for (const [u, e, g] of [[P0, 0, D], [P1, D, 0]]) new Face(k, NW.xz(u, e), NW.xz(u, g)).rect('metal', 0, -D, 0, G, 0, dark);
    fitOut(k, NW, P0, P1, 0.15, y2 - 0.35, D, ['lobby', 'cafe', 'office'], 1), frame(NW, P0, P1, 0.15, y2 - 0.35, 14, D, [2.6]); fitOut(k, NW, P0, P1, y2, G - 0.55, D, ['office'], 2), NW.pane(P0, P1, y2, G - 0.55, D + 0.012, 0.35, 1.6), frame(NW, P0, P1, y2, G - 0.55, 14, D);
    NW.box('metal', P0, P1, y2 - 0.35, y2, D - 0.1, D + 0.9, L(rgb(118, 98, 60), 2.9, 0)), k.quad('conc', NW.at(P0, 0.1, 0), NW.at(P1, 0.1, 0), NW.at(P1, 0.1, D), NW.at(P0, 0.1, D), L(rgb(126, 120, 112), 0.9, 0.9));
    for (const u of [10.05, 16.05, 21.75, 27.65]) NW.box('metal', u - 0.5, u + 0.5, 0, G - 0.55, -1.1, -0.1, gold, true), k.detail(() => { NW.box('metal', u - 0.56, u + 0.56, 0, 0.3, -1.16, -0.04, L(rgb(108, 88, 50)), true), NW.box('metal', u - 0.54, u + 0.54, G - 0.75, G - 0.55, -1.14, -0.06, L(rgb(108, 88, 50)), true); });
    k.detail(() => { for (let u = P0 + 0.8; u < P1 - 1; u += 1.35) k.quad('lamp', NW.at(u, G - 0.57, -2.9), NW.at(u + 0.06, G - 0.57, -2.9), NW.at(u + 0.9, G - 0.57, -0.4), NW.at(u + 0.84, G - 0.57, -0.4), L(rgb(250, 240, 214))); for (const [u, h] of [[8.2, 1.5], [12, 1.7], [18.4, 1.5], [24.3, 1.6]]) for (const s of [0, 0.7]) NW.box('metal', u + s, u + s + 0.05, 4.2, 4.2 + h, 0.2, 0.25, steel, true), s || NW.box('metal', u, u + 0.75, 4.2 + h, 4.25 + h, 0.2, 0.25, steel, true); });
    NW.wash(P0 + 0.5, P1 - 0.5, 3.9, 0.3, D + 0.12, rgb(40, 34, 24)); }
  // a slot with balconies like tubs, one over the other
  const tub = (f: Face, a: number, b: number, y: number, d0: number, out: number, l: Look = tan, h = 1.55) => { const r = Math.min(0.55, (b - a) / 3), q: V2[] = [f.xz(a, d0), ...[0, 1, 2, 3, 4].map((i) => f.xz(a + r - r * Math.cos((i * Math.PI) / 8), out - r + r * Math.sin((i * Math.PI) / 8))), ...[0, 1, 2, 3, 4].map((i) => f.xz(b - r + r * Math.sin((i * Math.PI) / 8), out - r + r * Math.cos((i * Math.PI) / 8))), f.xz(b, d0)];
    for (let i = 0; i + 1 < q.length; i++) { const g = new Face(k, q[i], q[i + 1]); g.rect('conc', 0, g.len, y, y + h, 0, l), k.detail(() => g.box('metal', 0, g.len, y + h, y + h + 0.06, -0.12, 0.03, rim)); } k.cap('conc', q, y, L(rgb(96, 82, 70)), true), k.cap('conc', q, y + 0.2, L(rgb(118, 110, 102)));
  };
  for (const [a, b] of [[Q0, Q1], [R0, m1]]) { const D = -2.1; NW.rect('metal', a, b, QT, QT + 0.25, -0.24, rim);
    for (const [u, e, g] of [[a, -0.2, D], [b, D, -0.2]]) new Face(k, NW.xz(u, e), NW.xz(u, g)).rect('metal', 0, -D - 0.2, 0, QT, 0, dark);
    k.quad('metal', NW.at(a, QT, D), NW.at(b, QT, D), NW.at(b, QT, -0.2), NW.at(a, QT, -0.2), dark), NW.rect('metal', a, b, 0, QT, D, L(rgb(40, 38, 36), 1.4, 0)), NW.glass(a + 0.1, b - 0.1, 4.2, 6.6, D + 0.02, { nu: 3, nv: 1, col: deep, line: 0.05 }), NW.glass(a + 0.1, b - 0.1, 7.9, QT - 0.2, D + 0.02, { nu: 3, nv: 1, col: deep, line: 0.05 });
    for (const y of [4, 7.6]) tub(NW, a + 0.45, b - (b > m1 - 0.1 ? 0 : 0.45), y, D, 0.05); NW.box('metal', a - 0.06, a + 0.06, 0, QT + 0.2, -0.35, 0.02, dark), NW.box('metal', b - 0.06, b + 0.06, 0, QT + 0.2, -0.35, 0.02, dark); }
  // (the sheet was drawn over the slots' upper part: they start under its first storey, the strip between is theirs)
  NW.rect('metal', Q0, Q1, G - 0.02, QT, -0.29, dark), NW.rect('metal', R0, m1, G - 0.02, QT, -0.29, dark);

  // ---- the two door boxes of smooth concrete
  const door = (a: number, b: number, d: number, h: number, turn: boolean) => {
    const V = NW.part(a + 0.55, b - 0.55, d - 0.45), l = V.len, mid = l / 2, s = h - 0.95;
    NW.box('conc', a, b, s, h, -1.2, d, con), NW.box('conc', a, a + 0.55, 0, s, -1.2, d, con), NW.box('conc', b - 0.55, b, 0, s, -1.2, d, con);
    k.quad('conc', NW.at(a, s, -3), NW.at(b, s, -3), NW.at(b, s, d), NW.at(a, s, d), L(rgb(168, 168, 162), 1.2, 1.2)); k.quad('conc', NW.at(a, 0.12, d + 0.5), NW.at(b, 0.12, d + 0.5), NW.at(b, 0.12, -3), NW.at(a, 0.12, -3), L(rgb(112, 110, 106), 0.6, 0.6)), NW.box('conc', a - 0.2, b + 0.2, 0, 0.12, d - 0.5, d + 0.5, L(rgb(120, 118, 112), 0.9, 0));
    const gaps: Span[] = turn ? [[0, mid - 1.9], [mid + 1.9, l]] : [[0, mid - 1.4], [mid + 1.4, l]];
    for (const [p, q] of gaps) V.pane(p, q, 0.12, s, 0, 0.1, 1.2), frame(V, p, q, 0.12, s, Math.max(1, Math.round((q - p) / 1.5)), -0.02, [2.4], steel);
    if (turn) drum(k, V, mid, -0.9, 1.7, 0.12, 2.55), V.rect('metal', mid - 1.9, mid + 1.9, 2.9, s, 0, L(rgb(54, 54, 56)));
    else doors(V, mid - 1.4, mid, 0.12, 2.4, 0.02, steel), doors(V, mid, mid + 1.4, 0.12, 2.4, 0.02, steel), V.pane(mid - 1.4, mid + 1.4, 2.4, s, 0, 0.1, 1.2);
    k.detail(() => { for (let u = a + 1.4; u < b - 1; u += 1.9) k.quad('lamp', NW.at(u - 0.12, s - 0.01, d - 1.4), NW.at(u + 0.12, s - 0.01, d - 1.4), NW.at(u + 0.12, s - 0.01, d - 1.16), NW.at(u - 0.12, s - 0.01, d - 1.16), L(WARM)); NW.box('conc', (a + b) / 2 - 1.5, (a + b) / 2 + 1.5, 0.12, 0.135, d - 0.3, d + 0.4, L(rgb(52, 54, 56))); for (const u of [a + 0.28, b - 0.28]) NW.box('metal', u - 0.1, u + 0.1, 1.25, 1.55, d, d + 0.05, L(rgb(60, 62, 66))); });
  };
  door(6.2, 20.3, 2.5, 4.2, true), door(33, 40.5, 1.9, 4.0, false);
  { const V = NW.part(6.2, 20.3, 2.5), pur = { col: rgb(84, 66, 122), side: rgb(56, 44, 84), t: 0.1, day: 0.06, night: 0.9 }; V.letters('gongdeok_hub', 7.6, 3.5, 0.5, { ...pur, d: 0.03, track: 0.05 }); // a mark of two steps beside it
    for (const [x, y, a, h] of [[5.05, 3.85, 0.6, 0.15], [5.05, 3.62, 0.42, 0.15], [5.05, 3.42, 0.2, 0.14]]) V.box('face', x - 0.3, x - 0.3 + a, y, y + h, 0.02, 0.12, { col: pur.col, aux: [0.06, 0.9, 0] });
    NW.letters('gongdeok_hub', m + 7.2, T - 2.5, 1.9, { ...pur, d: 0.02, t: 0.2, track: 0.04 }); }

  // ---- the flanks: paired windows, stacks of the same tubs at every floor; the back with its gear
  for (const f of [SW, NE]) {
    const st2 = (u: number) => (f === SW ? u : f.len - u);
    grid(k, f, 0, f.len, 0, T, [[1.2, 3.9], [7.4, 9.9], [11, 13.5], [14.9, 17.6], [20.4, 22.9]].map(([a, b]): Span => (f === SW ? [a, b] : [f.len - b, f.len - a])).sort((a, b) => a[0] - b[0]), floors(G - F * 2, 20, F, 1, 2.6), { look: st, r: 0.25, out: 0.005, glass: () => ({ nu: 2, nv: 1, col: deep, line: 0.045 }) });
    for (let i = 1; i < n; i++) for (const c of [2.55, 16.25]) { const u = st2(c), y = G + i * F - 0.1; tub(f, u - 1.4, u + 1.4, y - 0.15, 0, 0.95, L(rgb(150, 124, 94)), 1.2); }
    f.box('stone', 0, f.len, 0, 0.6, 0, 0.07, L(rgb(110, 100, 94), 1.4, 0)), coping(f, T, rim), drain(f, st2(5.9), 0, T - 1, 0, rgb(112, 96, 84));
  }
  back(k, SE, 0, T, 22, st, deep), coping(SE, T, rim), coping(NW, T, rim);
  k.detail(() => { SE.box('metal', 2, 7, 0.05, 3, 0.02, 0.07, L(rgb(118, 112, 104), 0, 0.12)), SE.box('metal', 10, 11.1, 0.05, 2.2, 0, 0.06, L(rgb(96, 92, 86))), SE.box('metal', 9.7, 11.4, 2.4, 2.48, 0, 0.8, dark); });
  for (let i = 0; i < 3; i++) condenser(SE, 14 + i * 1.4, 0.1, 0.1, true); camera(NW, 4, 5), camera(NW, w - 3, 5), camera(SE, 8, 3.6);
  k.roof('stone', ring, T, 1.6, 0.5, st, L(rgb(118, 114, 106), 1.5, 1.5));
  topGear(k, inset(ring, 2.5), T - 1.6, 6, { col: rgb(150, 138, 128), h: 4, mast: 5 }), roofRow(k, NW, 6, 28, T - 1.6, -2.5, 641);
  // ---- before it: balls of clipped shrub right of the door, flags on the left, a bed in rough stone
  hedge(k, NW, 21.4, 32.2, 1.2, 2.6, L(rgb(132, 122, 112), 1.4, 0, 0), 643, 0.35, 0.72), hedge(k, NW, 41.4, 52, 1.2, 2.6, L(rgb(132, 122, 112), 1.4, 0), 645, 0.35, 0.72), bed(k, NW, 0.4, 5.4, 2.6, 4.4, 0.8, L(rgb(140, 132, 124), 1.1, 0.4, 2), 43);
  k.pine(...NW.at(30.6, 0.3, 1.9), 5.4, 21), k.pine(...NW.at(2.8, 0.75, 3.5), 4.6, 22), poles(k, NW, [1.1, 2.5, 4.1], 5.4, 10);
}

/** 마포대로 130: pale ribbed stone with small square windows, slots of dark glass two storeys high at its foot, a black canopy whose corners are cut (2759163414217772, 1191591151709807). */
export function whitePost(k: Kit) {
  const E: V2 = [2443.5, 1241.5], S: V2 = [2423.1, 1275.65], W: V2 = [2406.85, 1266.1], N: V2 = [2427.45, 1232], ring = [N, W, S, E];
  const NW = new Face(k, N, W), SW = new Face(k, W, S), SE = new Face(k, S, E), NE = new Face(k, E, N), w = NW.len;
  const st = L(rgb(170, 167, 158), 1.05, 1.35), rib = L(rgb(160, 157, 148), 0.13, 0), rose = L(rgb(138, 118, 108), 0.6, 0.85), pane = rgb(34, 50, 92), G = 8.8, F = 4.05, n = 17, T = 80, sill = L(rgb(140, 116, 108));
  const glass = (i = 0) => ({ nu: i === 7 ? 3 : 1, nv: 1, col: pane, line: 0.05 });
  // ---- the front: sparse windows on the first two floors over the foot, twice as many above; a wide one in the middle below
  const C: Span[] = [[0.9, 1.9], [2.65, 3.65], [4.35, 5.45], [6.2, 7.3], [9.4, 10.65], [12.85, 14.1], [16.35, 17.65], [19.7, 22.5], [24.5, 25.8], [27.75, 29], [30.85, 31.95], [33.75, 34.6], [35.3, 36.15], [36.85, 37.7], [38.3, 39.1]].map(([a, b]): Span => [(a * w) / 39.9, (b * w) / 39.9]);
  const dense = [...C.slice(0, 4), ...spans(8.2, 33, 13, 1.25), ...C.slice(11)], r2 = floors(G, 2, F, 0.9, 3.1), r1 = floors(G, n, F, 1.05, 2.75).slice(2, n - 1), YM = G + 2 * F;
  grid(k, NW, 0, w, G, YM, C, r2, { look: st, r: 0.3, out: 0.004, glass }), grid(k, NW, 0, w, YM, T, dense, r1, { look: st, r: 0.3, out: 0.004, glass: () => glass() });
  k.detail(() => { // sills of rose stone; the bush-hammered ribs of the piers
    for (const [a, b] of C) for (const [y] of r2) NW.box('stone', a - 0.05, b + 0.05, y - 0.12, y, -0.05, 0.06, sill);
    for (const [a, b] of dense) for (const [y] of r1) NW.box('stone', a - 0.05, b + 0.05, y - 0.1, y, -0.05, 0.05, sill);
    for (let i = 0; i + 1 < C.length; i++) { const a = C[i][1] + 0.12, b = C[i + 1][0] - 0.12; if (b - a > 0.7) NW.rect('stone', a, b, G + 0.1, YM - 0.1, 0.008, rib); }
    for (const [a, b] of C) if (b - a < 2) for (const [y, e] of r2) NW.box('metal', a + 0.05, b - 0.05, (y + e) / 2 + 0.35, (y + e) / 2 + 0.41, -0.3, -0.22, iron);
  });
  for (const u of [C[10][1] + 0.75]) NW.box('stone', u - 0.32, u + 0.32, G, T - 1.4, -0.1, 0.05, rose);
  grid(k, SW, 0, SW.len, G, T, spans(0.4, SW.len - 0.4, 5, 2.7), floors(G, n, F, 0.9, 3.1).slice(0, n - 1), { look: st, r: 0.3, out: 0.004, glass: () => ({ nu: 3, nv: 1, col: pane, line: 0.05 }) });
  grid(k, NE, 0, NE.len, G, T, spans(0.4, NE.len - 0.4, 7, 1.25), floors(G, n, F, 1.05, 2.75).slice(0, n - 1), { look: st, r: 0.3, out: 0.004, glass: () => glass() }), back(k, SE, G, T, n, st, pane);
  for (const f of [NW, SW, SE, NE]) slat(f, -0.3, f.len + 0.3, T - 0.35, T + 0.35, 0, 0.42, L(rgb(132, 134, 136), 2.4, 0)), coping(f, T + 0.35, L(rgb(120, 122, 124)), 0.5);

  // ---- the foot: a slot under every window, a dark panel between its two floors; shops behind
  const H1 = G - 1.45, D0 = (16.1 * w) / 39.9, D1 = (25.9 * w) / 39.9, feet = (f: Face, s: Span[], u0: number, u1: number) => {
    f.wall('stone', u0, u1, 0, G, s.map(([a, b]) => ({ u0: a, u1: b, y0: 0.45, y1: H1 })), st), f.box('stone', u0, u1, 0, 0.45, 0, 0.06, L(rgb(128, 124, 116), 1.05, 0));
    s.forEach(([a, b], i) => {
      f.reveal('stone', { u0: a, u1: b, y0: 0.45, y1: H1 }, 0.4, st), f.rect('metal', a, b, 4.1, 4.75, -0.38, L(rgb(34, 38, 46))), f.glass(a, b, 4.75, H1, -0.38, { nu: 1, nv: 1, col: pane, line: 0.05 });
      if (f === NW ? (u0 ? i > 2 : i < 3) : i % 2) f.glass(a, b, 0.5, 4.1, -0.42, { nu: 1, nv: 1, col: rgb(20, 24, 32), line: 0.011, use: -1 });
      k.detail(() => { for (const y of [0.5, 2.6, 4.1, 4.75, 6.1, H1 - 0.04]) f.box('metal', a, b, y - 0.03, y + 0.03, -0.38, -0.28, iron); for (const u of [a + 0.03, b - 0.03]) f.box('metal', u - 0.03, u + 0.03, 0.45, H1, -0.38, -0.28, iron); });
    });
  };
  const left = C.slice(0, 6), right = C.slice(9);
  // (the rooms run on behind the piers: each stretch is one, seen through its slots)
  feet(NW, left, 0, D0), feet(NW, right, D1, w), feet(SW, spans(0.3, SW.len - 0.3, 6, 1.25), 0, SW.len), feet(NE, spans(0.3, NE.len - 0.3, 6, 1.25), 0, NE.len), SE.rect('stone', 0, SE.len, 0, G, 0, st);

  // ---- the door: a deep bay faced in copper under the canopy, glass above it with a rail
  { const D = -2.6, y = 0.2, H = 3.5, cu = L(rgb(122, 78, 54)), m = (D0 + D1) / 2;
    NW.rect('stone', D0, D1, H1 + 0.35, G, 0, st); for (const [u, e, g] of [[D0, 0, D], [D1, D, 0]]) new Face(k, NW.xz(u, e), NW.xz(u, g)).rect('stone', 0, -D, 0, H1 + 0.35, 0, st);
    k.quad('metal', NW.at(D0, H1 + 0.35, D), NW.at(D1, H1 + 0.35, D), NW.at(D1, H1 + 0.35, 0), NW.at(D0, H1 + 0.35, 0), L(rgb(66, 66, 66), 1.2, 1.2)), k.quad('stone', NW.at(D0, y, 0.05), NW.at(D1, y, 0.05), NW.at(D1, y, D), NW.at(D0, y, D), L(rgb(124, 118, 110), 0.8, 0.8));
    fitOut(k, NW, D0, D1, y, H, D, ['lobby'], 3, rgb(150, 138, 122)), NW.glass(D0, D1, 4.3, H1 + 0.35, D, { nu: 6, nv: 1, col: pane, line: 0.05 }), NW.box('metal', D0, D1, H, 4.3, D - 0.05, D + 0.25, cu), frame(NW, D0, D1, y, H, 7, D, [2.6], cu);
    for (const u of [m - 2.8, m + 1]) NW.box('metal', u - 0.1, u + 1.9, 2.5, 2.9, D, D + 0.5, cu); drum(k, NW, m, D + 0.35, 1.15, y, 2.5), doors(NW, m - 2.75, m - 1.25, y, 2.5, D + 0.1, cu), doors(NW, m + 1.25, m + 2.75, y, 2.5, D + 0.1, cu);
    for (let i = 0; i < 2; i++) NW.box('stone', D0 - 0.3, D1 + 0.3, 0, y - i * 0.1, 0, 0.4 + i * 0.4, L(rgb(140, 136, 128), 1.05, 0));
    const a = D0 - 0.9, b = D1 + 1.1, out = 3.6, c = 1.3, y0 = 4.5, y1 = 6, blk = L(rgb(38, 38, 40), 2.2, 0), pl: V2[] = [NW.xz(a + c, 0), NW.xz(a, c), NW.xz(a, out), NW.xz(b, out), NW.xz(b, c), NW.xz(b - c, 0)];
    k.block('metal', pl, y0, y1, blk, false), k.cap('metal', pl, y0, L(rgb(150, 150, 146), 1.2, 1.2), true);
    k.detail(() => { const g = NW.part(a, b, out); for (const q of [0.06, 0.3, 1.38]) g.box('metal', -0.03, b - a + 0.03, y0 + q, y0 + q + 0.05, 0, 0.05, L(rgb(74, 74, 76))); for (let u = a + 1.3; u < b - 0.6; u += 2.1) for (const d of [1.1, 2.7]) k.quad('lamp', NW.at(u - 0.13, y0 - 0.01, d - 0.13), NW.at(u + 0.13, y0 - 0.01, d - 0.13), NW.at(u + 0.13, y0 - 0.01, d + 0.13), NW.at(u - 0.13, y0 - 0.01, d + 0.13), L(WARM));
      for (const h of [6.35, 6.75]) NW.box('metal', D0, D1, h, h + 0.05, -0.12, -0.07, steel); NW.box('conc', m - 2, m + 2, y, y + 0.015, D + 1.2, D + 2.2, L(rgb(52, 52, 54)));
      // lamps with a round head on black posts at both sides
      for (const u of [a - 0.9, b + 0.5]) { const p = NW.xz(u, 1.6); k.tube('metal', p[0], p[1], 0.06, 0, 4.1, iron, 8), k.tube('metal', p[0], p[1], 0.15, 0, 0.35, iron, 10), k.tube('metal', p[0], p[1], 0.2, 4.1, 4.16, iron, 10), k.tube('lamp', p[0], p[1], 0.17, 4.16, 4.48, L(rgb(236, 224, 196)), 10), k.tube('metal', p[0], p[1], 0.21, 4.48, 4.56, iron, 10); } });
    NW.part(a, b, out).letters('gongdeok_post', (b - a) / 2, y0 + 0.5, 0.58, { col: rgb(170, 142, 84), side: rgb(104, 84, 48), d: 0.02, t: 0.06, day: 0.06, night: 1, track: 0.06 });
    NW.wash(D0 + 0.2, D1 - 0.2, 4.2, 0.4, D + 0.3, rgb(52, 42, 28)); }
  // ---- shops behind the slots: the bank at the left, the café at the right, its door
  fitOut(k, NW, left[3][0], left[5][1], 0.5, 4.1, -0.5, ['bank'], 0);
  fitOut(k, NW, right[0][0], right[2][1], 0.5, 4.1, -0.5, ['cafe'], 2);
  { const [a, b] = right[0]; doors(NW, a, b, 0.46, 2.6, -0.34, iron), NW.box('stone', a - 0.2, b + 0.2, 0, 0.4, 0, 0.6, L(rgb(140, 136, 128), 1.05, 0)), NW.box('stone', a - 0.2, b + 0.2, 0, 0.2, 0.6, 0.95, L(rgb(140, 136, 128), 1.05, 0)); }
  const green = { col: rgb(38, 92, 78), aux: [0.06, 0.7, 0] as V3 }, tag = { col: WHITE, side: rgb(70, 74, 74), day: 0.12, night: 1.15 };
  NW.letters('gongdeok_star', right[0][0] - 1.1, 3.05, 0.5, { ...tag, align: 'left', d: 0.06, t: 0.1, track: 0.06 });
  NW.box('face', left[4][1] + 0.35, left[5][1] + 1.2, 3.3, 3.62, 0.05, 0.16, green), NW.letters('gongdeok_duna', left[5][0] - 0.1, 3.34, 0.25, { ...tag, d: 0.16, t: 0.03 });
  { const a = C[6][0] - 0.6, b = C[8][1] + 1.6, y = YM - 0.35; NW.box('face', a + 1.7, b, y - 0.3, y + 0.25, 0.05, 0.2, green), NW.box('metal', a, b, y - 0.38, y - 0.3, 0, 0.2, L(rgb(84, 88, 88))), NW.letters('gongdeok_duna', a + 2.6, y - 0.22, 0.56, { ...tag, d: 0.21, t: 0.08 }), NW.box('face', b - 3.1, b - 0.1, y - 0.24, y + 0.2, 0.2, 0.22, { col: rgb(160, 176, 168), aux: [0.06, 0.7, 0] }), k.detail(() => NW.letters('gongdeok_365', b - 1.6, y - 0.13, 0.2, { col: rgb(38, 84, 72), d: 0.225, t: 0, day: 0.03, night: 0.3 })); }
  NW.letters('gongdeok_mutual', w - 4.3, G + 0.1, 0.5, { col: rgb(58, 92, 142), side: rgb(40, 58, 90), d: 0.04, t: 0.1, day: 0.05, night: 1 }), NW.letters('gongdeok_hangang', w - 3.9, G + F - 0.2, 0.42, { ...tag, d: 0.04, t: 0.08 });
  // ---- beds, trees, a letter box of the post office's red by the kerb stones, back gear
  hedge(k, NW, 0.8, D0 - 2.2, 1.6, 2.9, L(rgb(134, 130, 122), 1.05, 0), 651, 0.5, 0.55), hedge(k, NW, D1 + 4.4, w - 0.3, 1.6, 2.9, L(rgb(134, 130, 122), 1.05, 0), 653, 0.5, 0.55), k.pine(...NW.at(D1 + 2.9, 0, 2.5), 6.2, 24), k.pine(...NW.at(6.5, 0.45, 2.3), 4.4, 25);
  k.detail(() => { NW.box('metal', 3.7, 4.7, 0.45, 1.35, 4.1, 4.7, L(rgb(132, 40, 36)), true), NW.box('metal', 3.64, 4.76, 1.35, 1.45, 4.04, 4.76, L(rgb(112, 34, 32)), true), NW.box('metal', 4.05, 4.35, 0, 0.45, 4.25, 4.55, iron, true), NW.box('metal', 3.9, 4.5, 1.12, 1.17, 4.7, 4.715, iron), NW.letters('gongdeok_mailbox', 4.2, 0.85, 0.16, { col: WHITE, d: 4.705, t: 0, day: 0.02, night: 0.1 }); });
  k.detail(() => { SE.box('metal', 2, 7, 0.05, 3, 0.02, 0.07, L(rgb(118, 120, 118), 0, 0.12)), SE.box('metal', 10, 11.1, 0.05, 2.2, 0, 0.06, L(rgb(96, 98, 98))), SE.box('metal', 9.7, 11.4, 2.4, 2.48, 0, 0.8, iron); for (let u = 14; u < 34; u += 5) SE.box('metal', u, u + 2.6, 5.4, 6.8, 0, 0.06, L(rgb(84, 86, 86), 0, 0.1)); });
  for (let i = 0; i < 4; i++) condenser(SE, 14 + i * 1.4, 0.1, 0.1, true); drain(SE, 0.3, 0, G, 0, rgb(140, 138, 132)), camera(NW, D0 - 0.4, 3.9), camera(NW, D1 + 0.5, 3.9), camera(SE, 8, 3.6), camera(SW, 1, 5);
  k.roof('stone', ring, T + 0.35, 1.6, 0.5, L(rgb(132, 134, 136)), L(rgb(118, 118, 112), 1.5, 1.5));
  topGear(k, inset(ring, 2.5), T - 1.25, 8, { col: rgb(160, 158, 152), h: 4, mast: 3 }), roofRow(k, NW, 4, 24, T - 1.25, -2.4, 655), poles(k, SW, [1.5, 3], 2, 9);
}
