// 퇴계로 6: splayed frames of brown granite before tall blue glass, an open storey under a wide flat roof with a ribbed underside,
// a loggia cut into its foot, two storeys of green glass (docs/districts/seoulstn.md: photographs, measures).
import { Face, inset, outward, rgb, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { inside } from '../ydp/fittings';
import { room } from '../itaewon/rooms';
import { ashtray, bench, camera, notice, racks, sconce, tree } from './bits';
import { backs, DECK, L, STEEL, every, front, kerb, roofPlant, roofTop } from './parts';

export function frames(k: Kit) {
  const ring: V2[] = outward([[4324.65, 40.45], [4339.95, 32.75], [4330.9, 14.75], [4315.6, 22.2]]), gran = L(rgb(99, 93, 91), 0, 1.5), granB = L(rgb(99, 93, 91), 1.5, 0), side = L(rgb(84, 78, 76), 0, 1.5), glass = rgb(88, 110, 120), line = L(rgb(62, 64, 68));
  const base = 10.2, FH = 4.5, N = 11, top = base + N * FH, roof = 66.6, G = (c: RGB, day = 0.1, night = 1): Look => ({ col: c, aux: [day, night, 0] });
  const W = new Face(k, [4315.6, 22.2], [4324.65, 40.45]), S = new Face(k, [4324.65, 40.45], [4339.95, 32.75]);
  /** A pier whose sides spread towards the glass. */
  const pier = (f: Face, u: number, y0: number, y1: number, w = 0.19, e = 0.36, d = 0.62) => {
    f.rect('stone', u - w, u + w, y0, y1, d, gran);
    k.quad('stone', f.at(u - e, y0, 0), f.at(u - w, y0, d), f.at(u - w, y1, d), f.at(u - e, y1, 0), side), k.quad('stone', f.at(u + w, y0, d), f.at(u + e, y0, 0), f.at(u + e, y1, 0), f.at(u + w, y1, d), side);
  };
  const beam = (f: Face, a: number, b: number, y: number, h = 0.17, e = 0.34, d = 0.56) => {
    f.rect('stone', a, b, y - h, y + h, d, granB);
    k.quad('stone', f.at(a, y + h, d), f.at(b, y + h, d), f.at(b, y + e, 0), f.at(a, y + e, 0), granB), k.quad('stone', f.at(a, y - e, 0), f.at(b, y - e, 0), f.at(b, y - h, d), f.at(a, y - h, d), side);
  };
  for (const f of k.faces(ring)) {
    const n = 6, s = f.len / n, south = Math.hypot(f.a[0] - S.a[0], f.a[1] - S.a[1]) < 0.1, west = Math.hypot(f.a[0] - W.a[0], f.a[1] - W.a[1]) < 0.1, us = every(0, f.len, n);
    f.glass(0, f.len, base, top, 0, { nu: n * 2, nv: N, col: glass, line: 0.025, use: 0 });
    for (const u of us.slice(1, -1)) pier(f, u, base, top);
    for (let i = 0; i <= N; i++) beam(f, 0, f.len, base + i * FH);
    // the corners: a broad pier with a dark slot down it
    for (const [a, b, c] of [[0, 0.5, 0.32], [f.len - 0.5, f.len, f.len - 0.44]]) f.box('stone', a, b, 4.9, top + 0.3, 0, 0.62, gran), f.rect('metal', c, c + 0.12, 4.9, top + 0.3, 0.625, L(rgb(44, 42, 43)));
    // each window: a post in the middle, a rail low and another high, the lower lights open
    k.detail(() => {
      for (let j = 0; j < n; j++) f.box('metal', us[j] + s / 2 - 0.05, us[j] + s / 2 + 0.05, base, top, 0, 0.16, line);
      for (let i = 0; i < N; i++) for (const y of [1.15, 3.55]) f.box('metal', 0, f.len, base + i * FH + y - 0.03, base + i * FH + y + 0.03, 0, 0.07, line);
      for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) if ((i * 7 + j * 5) % 13 === 2) { const u = us[j] + s / 2 + 0.1, y = base + i * FH + 0.45; k.quad('metal', f.at(u, y, 0.3), f.at(u + s / 2 - 0.5, y, 0.3), f.at(u + s / 2 - 0.5, y + 0.66, 0.05), f.at(u, y + 0.66, 0.05), L(rgb(92, 106, 114))); }
      // blinds drawn to half in some rooms
      for (let i = 0; i < N; i++) for (let j = 0; j < n * 2; j++) if ((i * 31 + j * 17) % 11 < 3) f.rect('metal', (j + 0.14) * (s / 2) + 0.04, (j + 0.86) * (s / 2) - 0.04, base + i * FH + 1.2 + ((i + j) % 3) * 0.8, base + (i + 1) * FH - 0.36, 0.014, L(rgb(140, 154, 158), 0, 0.12));
    });
    // the open storey under the roof: posts in pairs, dark glass set back, a beam along its foot
    for (const u of every(0.35, f.len - 0.35, n)) f.box('metal', u - 0.16, u + 0.16, top + 0.3, roof, -0.75, -0.35, L(rgb(96, 86, 83)), true);
    for (const u of every(0.35, f.len - 0.35, n, true)) f.box('metal', u - 0.06, u + 0.06, top + 0.3, roof, -0.7, -0.5, L(rgb(96, 86, 83)), true);
    k.detail(() => { for (const y of [1.1]) f.box('metal', 0.3, f.len - 0.3, top + y, top + y + 0.05, -0.5, -0.45, L(STEEL), true), f.rect('glass', 0.3, f.len - 0.3, top + 0.3, top + y, -0.48, { col: rgb(120, 134, 140), aux: [0, 0, -1] }); });
    // two storeys of green glass over the doors, heavier posts
    f.glass(0, f.len, 4.9, base, 0, { nu: n * 2, nv: 2, col: rgb(76, 98, 92), line: 0.03, use: 2 });
    for (const u of us.slice(1, -1)) pier(f, u, 0, base, 0.22, 0.34, 0.5);
    f.box('stone', 0, f.len, 4.55, 4.95, -0.5, 0.5, granB);
    if (south || west) front(k, f, 0, f.len, 0, 4.6, 6, 0.6, gran, south ? ['lobby', 'lobby', 'cafe', 'cafe'] : ['office', 'bank', 'cafe'], 1, { d: -0.7, door: south ? [1] : [2, 4], frame: rgb(66, 62, 60) });
    else backs(f, 0, f.len, 0, 4.6, 6, 0.6, gran);
  }
  // ---- the loggia cut into the south front: two storeys deep and dark, warm light from under, a stair of timber, a bronze screen
  { const a = 9.6, b = 14.9, y0 = 5, y1 = base + FH - 0.3, d = 0.03;
    S.box('stone', a - 0.3, b + 0.3, y1, y1 + 0.4, -0.1, 0.6, granB);
    // (the glass behind is covered by its dark lining, and the room is drawn in front of it as a shallow niche)
    room(k, S, a, b, y0, y1, d + 0.46, 0.44, { floor: rgb(70, 58, 50), wall: rgb(52, 46, 44), ceil: rgb(44, 40, 38), lamps: 'none' });
    k.detail(() => { const q = inside(k, S, y0, d + 0.4, 5); for (let u = a + 0.1; u < b - 0.1; u += 0.34) q.box(u, u + 0.06, 0, y1 - y0, 0.2, 0.34, rgb(60, 52, 46)); for (const u of every(a + 0.4, b - 0.4, 5)) q.box(u - 0.06, u + 0.06, 0.02, 0.1, 0.04, 0.16, rgb(255, 206, 130), 3), S.wash(u - 0.5, u + 0.5, y0 + 0.1, y0 + 3.4, d + 0.3, rgb(104, 72, 38)); S.box('metal', a, b, y0 + 1, y0 + 1.06, 0.5, 0.56, L(STEEL), true); for (const u of every(a, b, 4)) S.box('metal', u - 0.02, u + 0.02, y0, y0 + 1, 0.5, 0.56, L(STEEL)); }); }
  // ---- top: the deck, a dark glazed box set back, the broad flat roof with ribs under it
  k.cap('conc', ring, top + 0.35, L(DECK));
  const core = inset(ring, 1.7), eave = inset(ring, -2.1), hi = roof + 0.15;
  for (const f of k.faces(core)) f.glass(0, f.len, top + 0.35, roof, 0, { nu: Math.round(f.len / 1.5), nv: 2, col: rgb(50, 58, 64), line: 0.03, use: 0 });
  k.block('metal', eave, hi, roof + 1.05, L(rgb(108, 104, 103), 2.4, 0), true, L(DECK));
  k.detail(() => { // (ribs square to each edge, mitred at the corners)
    k.faces(eave).forEach((f) => { for (let u = 0.35; u < f.len; u += 0.42) { const t = Math.min(3.4, u, f.len - u); if (t > 0.3) { const A = f.at(u, hi - 0.03, -0.12), B = f.at(u, hi - 0.03, -t); k.bar('metal', A, B, 0.13, 0.07, L(rgb(84, 78, 76))); } } });
    for (const f of k.faces(eave)) for (const u of every(1.6, f.len - 1.6, 5)) f.box('lamp', u - 0.09, u + 0.09, hi - 0.1, hi - 0.06, -1.5, -1.32, { col: rgb(255, 224, 176) }, true);
  });
  roofPlant(k, 4327.6, 27.6, roof + 1.05, 8, 6, 2.2, 0.46, 23), roofTop(k, eave, roof + 1.06, roof + 1.05, 9, { gear: 3, rail: true });
  // ---- names: along the head of the west front with its round green mark, and on the south
  const ink = { col: rgb(210, 212, 210), side: rgb(120, 122, 120), d: 0.66, t: 0.22, night: 1.2, day: 0.08 };
  W.letters('seoulstn_frames', W.len * 0.58, top - 0.1, 1.5, ink), S.letters('seoulstn_frames', S.len - 5, top + 0.1, 1.15, ink);
  { const c = (r: number): V2[] => Array.from({ length: 20 }, (_, i) => [3.6 + Math.cos(i * 0.31416) * r, top + 0.65 + Math.sin(i * 0.31416) * r]); W.plate('face', c(0.72), 0.66, 0.88, G(rgb(72, 148, 112)), L(rgb(44, 92, 70))); for (const [p, q] of [[0.42, 0.06], [0.06, 0.42]]) W.plate('face', [[3.6 - p, top + 0.65 - q], [3.6 + p, top + 0.65 - q], [3.6 + p, top + 0.65 + q], [3.6 - p, top + 0.65 + q]], 0.88, 0.9, G(rgb(206, 210, 206))); }
  // (a floor to let: a letter to a pane on pale sheets)
  ['임', '대', '문', '의'].forEach((t, i) => { const s = W.len / 12, u = (i * 2 + 1.5) * s, y = base + 4 * FH + 2.2; W.rect('metal', u - 0.55, u + 0.55, y, y + 1.5, 0.03, L(rgb(122, 166, 166))), W.letters({ t, f: 'black' }, u, y + 0.3, 0.9, { col: rgb(50, 62, 78), d: 0.032, t: 0.01, day: 0.03, night: 0.2 }); });
  // ---- the street: a canopy over the doors, the number, hedges, a tree each side, a bench, racks; lamps on the piers
  S.box('metal', 2.9, 5.7, 3.1, 3.35, 0, 2.2, L(rgb(84, 78, 76), 1.4, 0), true), S.letters('seoulstn_fr_no' as any, 4.3, 3.42, 0.34, { col: rgb(206, 202, 192), d: 1.9, t: 0.06, day: 0.06, night: 1 });
  k.detail(() => { for (const u of [3.4, 4.3, 5.2]) S.box('lamp', u - 0.1, u + 0.1, 3.07, 3.1, 1, 1.2, { col: rgb(255, 232, 196) }, true); });
  for (const f of [W, S]) { for (const u of every(0, f.len, 6).slice(1, -1)) sconce(k, f, u, 3.5, { d: 0.5, w: 0.06, up: true }); camera(k, f, 0.5, 4.1, 0.5); }
  kerb(k, W, 0, W.len, 21, { beds: [[0.4, 6], [10.6, 13]], d: 0.7, post: 3, gap: 2.9, l: L(rgb(120, 108, 102), 1.2, 0) }), kerb(k, S, 0, S.len, 27, { beds: [[6.4, 11], [11.8, 16.6]], d: 0.7, l: L(rgb(120, 108, 102), 1.2, 0) });
  for (const [f, u, s] of [[W, 1.4, 3], [W, 5, 5], [S, 8.6, 9], [S, 14.2, 12]] as const) { const p = f.xz(u, 1); k.detail(() => tree(k, p[0], 0.4, p[1], 6.2, s, 1.5)); }
  bench(k, W, 14.4, 16.4, 1.3), ashtray(k, ...W.at(17.2, 0, 1)), racks(k, W, 7.6, 1.2, 3), notice(k, S, 5.9, 1.4, 0.3, 0.4, -0.66);
}
