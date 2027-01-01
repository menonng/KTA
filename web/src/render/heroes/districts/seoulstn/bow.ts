// 세종대로 36: white panels round a bow, ribbons of windows that start behind a blind end, a taller head at its north end with an
// advertisement on it; a deep ground floor behind round stone posts (docs/districts/seoulstn.md: photographs, measures).
import { Face, outward, rgb, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { bankHall, shut } from '../ydp/fittings';
import { ashtray, bench, bollard, camera, condenserUnit, door, grille, notice, pipe, sconce, tree, win } from './bits';
import { DARK, DECK, L, STEEL, every, rail, roofPlant, roofTop } from './parts';

export function whiteBow(k: Kit) {
  const ring: V2[] = outward([[4480.35, -375.1], [4477.8, -375.15], [4474.8, -375.75], [4471.3, -377.4], [4466.5, -382.6], [4462.3, -388.2], [4460.75, -390.95], [4460.5, -392.75], [4460.85, -394.6], [4471, -427.25], [4471.35, -427.45], [4496.2, -419.75], [4497.1, -417.65], [4497.35, -393.8], [4502.8, -395.15], [4506.9, -386.25], [4486.2, -377.6]]);
  const white = L(rgb(198, 199, 203), 2.9, 1.183), glass = rgb(150, 164, 162), base = 5.2, FH = 3.55, N = 8, H = base + N * FH + 1.3, stone = L(rgb(178, 168, 150), 0, 1.15), beige = L(rgb(170, 162, 148), 1.2, 0.8), fr = rgb(84, 82, 80);
  const G = (c: RGB, day = 0.08, night = 0.8): Look => ({ col: c, aux: [day, night, 0] });
  /** One ribbon: tall fixed panes over a row of small ones that open, a white rail between, set back in the sheet. */
  const ribbon = (f: Face, a: number, b: number, y: number) => {
    const n = Math.max(1, Math.round((b - a) / 1.75)), d = -0.14, h: Hole = { u0: a, u1: b, y0: y + 0.95, y1: y + 2.9 };
    f.reveal('metal', h, 0.16, L(fr), 0.1);
    f.glass(a, b, y + 1.58, y + 2.9, d, { nu: n, nv: 1, col: glass, line: 0.03, use: 0 }), f.glass(a, b, y + 0.95, y + 1.5, d, { nu: n, nv: 1, col: rgb(70, 78, 84), line: 0.05, use: 0 });
    f.box('metal', a, b, y + 1.49, y + 1.6, d, 0.02, L(rgb(186, 188, 190)));
    k.detail(() => {
      for (const [i, u] of every(a, b, n).entries()) { if (i && i < n) f.box('metal', u - 0.045, u + 0.045, y + 0.95, y + 2.9, d, d + 0.1, L(fr)); if (i < n && b - a > 2) for (const q of [0.36, 0.7]) f.box('metal', u + 1.75 * q - 0.025, u + 1.75 * q + 0.025, y + 0.97, y + 1.49, d, d + 0.07, L(fr)); }
      f.box('metal', a - 0.03, b + 0.03, y + 0.9, y + 0.95, -0.1, 0.16, L(fr), true), f.box('metal', a - 0.03, b + 0.03, y + 2.9, y + 2.96, -0.1, 0.16, L(fr), true);
      for (let i = 1; i < n; i += 5) { const u = a + (i * (b - a)) / n; k.quad('metal', f.at(u + 0.1, y + 1.02, 0.2), f.at(u + 0.6, y + 1.02, 0.2), f.at(u + 0.6, y + 1.46, d + 0.04), f.at(u + 0.1, y + 1.46, d + 0.04), L(rgb(96, 104, 110))); }
    });
  };
  for (const f of k.faces(ring)) {
    const road = f.n[0] < -0.4 || (f.n[1] > 0.6 && f.a[0] < 4482), long = f.len > 30, north = f.n[1] < -0.8 && f.len > 20;
    if (road) {
      // (what the ribbons leave of the wall)
      const hs: Hole[] = [];
      for (let i = 0; i < N; i++) { const y = base + i * FH; for (const [a, b] of long ? (i ? [[f.len * (i === 1 ? 0.46 : 0.36), f.len]] : [[3.6, 11.8], [f.len * 0.58, f.len]]) : [[0, f.len]]) hs.push({ u0: a, u1: b, y0: y + 0.95, y1: y + 2.9 }), ribbon(f, a, b, y); }
      f.wall('metal', 0, f.len, base, H, hs, white, 0.1), f.box('metal', 0, f.len, H - 0.14, H, -0.3, 0.16, L(rgb(168, 170, 174), 2.9, 0));
      continue;
    }
    // the lane's sides: the same sheet with single square windows, two columns by the corner on the north
    const us = north ? [2.3, 5, 14, 17.5, 21] : f.len > 3 ? every(0, f.len, Math.max(1, Math.round(f.len / 4)), true) : [], hs: Hole[] = [];
    for (let i = 0; i < N; i++) for (const u of us) hs.push({ u0: u - 0.62, u1: u + 0.62, y0: base + i * FH + 1, y1: base + i * FH + 2.35 });
    const low: Hole[] = us.filter((_, i) => i !== 1).map((u) => ({ u0: u - 0.9, u1: u + 0.9, y0: 1.2, y1: 2.9 }));
    f.wall('metal', 0, f.len, base, H, hs, white), f.wall('stone', 0, f.len, 0, base, low, beige);
    for (const h of hs) k.detail(() => f.reveal('metal', h, 0.2, L(fr))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: rgb(74, 84, 92), line: 0.045, use: 0 });
    for (const h of low) win(k, f, h, { deep: 0.25, wall: beige, col: rgb(70, 80, 86), nu: 2, use: 0 });
    if (f.len > 6) {
      k.detail(() => { f.box('metal', us[1] - 0.6, us[1] + 0.6, 0, 2.15, 0, 0.06, L(rgb(104, 108, 110), 0.6, 0)), f.box('metal', us[1] + 0.35, us[1] + 0.42, 0.95, 1.15, 0.06, 0.12, L(STEEL)), f.box('metal', us[1] - 0.9, us[1] + 0.9, 2.45, 2.53, 0, 0.8, L(DARK), true); });
      pipe(k, f, 0.5, 0, H), pipe(k, f, f.len - 0.5, 0, H), camera(k, f, us[1] + 1.1, 3.1), sconce(k, f, us[1] - 1, 2.6), grille(k, f, us[1] + 2, us[1] + 3.4, 3.4, 4.2), condenserUnit(f, us[1] + 2.3, 0.1), condenserUnit(f, us[1] + 3.4, 0.1);
    }
  }
  k.cap('conc', ring, H - 1.1, L(DECK)), roofTop(k, ring, H, H - 1.1, 11, { gear: 0, rail: true, out: 0.14, col: rgb(150, 152, 156) });
  // ---- the head at the north end: three storeys more of sheet, a dark slot round it, the name; the advertisement's box on top
  const W = new Face(k, [4471, -427.25], [4460.85, -394.6]), T = 46.4, head: V2[] = [W.a, W.xz(9.5), [4493.3, -410.4], [4497.2, -411.6], [4497.1, -417.65], [4496.2, -419.75], [4471.35, -427.45]];
  for (const f of k.faces(head)) {
    const n = f.n[1] < -0.8 && f.len > 5, w = Math.abs(f.a[0] - 4471) < 0.1 && f.n[0] < -0.9, s: Hole[] = n ? [{ u0: f.len - 14, u1: f.len, y0: 36.4, y1: 38 }] : w ? [{ u0: 0, u1: f.len - 1, y0: 36.4, y1: 38 }] : [];
    f.wall('metal', 0, f.len, H - 1.1, T, s, white, w ? 0.1 : 0);
    for (const h of s) f.reveal('metal', h, 0.7, L(fr)), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.6, L(rgb(40, 43, 47), 0, 0.16)), k.detail(() => { for (const u of every(h.u0, h.u1, Math.round(h.u1 - h.u0) / 2)) f.box('metal', u - 0.05, u + 0.05, h.y0, h.y1, -0.6, -0.1, L(fr)); });
    if (n) {
      f.letters('seoulstn_bow_ins', f.len - 6.2, 40.6, 2.1, { col: rgb(66, 64, 70), d: 0.06, t: 0.2, night: 1, day: 0.03 });
      for (const [x, y, r] of [[0, 0, 0.95], [-1.15, 0.62, 0.42], [-1.15, -0.62, 0.42]]) { const u = f.len - 12.4 + x; f.plate('face', [[u - r, 41.6 + y], [u, 41.6 + y - r], [u + r, 41.6 + y], [u, 41.6 + y + r]], 0.05, 0.25, G(rgb(172, 52, 96), 0.05, 1), L(rgb(96, 34, 58))); }
    }
    k.detail(() => f.box('metal', 0, f.len, T - 0.1, T + 0.05, -0.3, 0.14, L(rgb(168, 170, 174))));
  }
  k.cap('conc', head, T - 0.02, L(DECK));
  { const at = (u: number, d: number): V2 => W.xz(u, d), s: V2[] = [at(0.5, -0.4), at(8.8, -0.4), at(8.8, -15.5), at(0.5, -15.5)], y = T + 0.5, Y = T + 10.4;
    for (const f of k.faces(s)) {
      f.rect('metal', 0, f.len, y, Y, 0, L(rgb(170, 136, 60), 1.2, 2.4)), f.rect('face', 0.12, f.len - 0.12, y + 2.5, Y - 0.15, 0.03, G(rgb(168, 132, 54), 0.04, 0.6)), f.rect('face', 0.12, f.len - 0.12, y + 0.12, y + 2.35, 0.03, G(rgb(134, 46, 44), 0.04, 0.6));
      f.letters('seoulstn_bow_ad', f.len / 2, y + 4.6, 2.9, { col: rgb(160, 44, 42), d: 0.05, t: 0.06, night: 0.6, day: 0.08, lean: 0.2, fit: f.len * 0.7 }), f.letters('seoulstn_bow_tel' as any, f.len / 2, y + 0.75, 0.95, { col: rgb(212, 208, 200), d: 0.05, t: 0.03, night: 1, day: 0.1, fit: Math.min(7.4, f.len * 0.72) });
      // (speed lines beside the name; lamps on arms under it, a catwalk)
      k.detail(() => { for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const c = f.len / 2 + e * f.len * 0.43, h = y + 5 + i * 0.7; f.rect('face', c - f.len * 0.045, c + f.len * 0.045, h, h + 0.3, 0.05, G(rgb(160, 44, 42))); } for (const u of every(0.8, f.len - 0.8, Math.round(f.len / 3))) k.bar('metal', f.at(u, y + 0.1, 0), f.at(u, y - 0.1, 1.1), 0.05, 0.05, L(DARK)), f.box('lamp', u - 0.14, u + 0.14, y - 0.06, y + 0.02, 1, 1.15, { col: rgb(255, 236, 208) }, true); });
    }
    k.cap('metal', s, Y, L(rgb(120, 104, 62), 1.2, 0)), k.cap('metal', s, y, L(DARK), true);
    for (const u of [1.2, 4.6, 8]) for (const d of [-1, -8, -15]) { const p = at(u, d); k.tube('metal', p[0], p[1], 0.12, T - 0.02, y, L(DARK), 8); } }
  W.letters('seoulstn_bow_bank', 27.5, H - 1.05, 0.85, { col: rgb(70, 66, 92), d: 0.12, t: 0.12, night: 1, day: 0.04 });
  roofPlant(k, 4482, -398, H - 1.1, 11, 8, 2.8, 0.3, 19), rail(W, 1, 9, T, -0.3, 1, L(STEEL), 2);
  // ---- the ground floor: round posts under the edge, a soffit with lamps, rooms set back behind glass
  const P = [4.5, 12.3, 18.3, 23.8, 29, 33.9], Y1 = 3.85, curve: V2[] = [W.xz(33.9), ...ring.slice(ring.findIndex((p) => p[0] === 4460.5), ring.findIndex((p) => p[0] === 4486.2) + 1)], arc = curve.length > 3 ? curve : [W.xz(33.9), [4460.5, -392.75], [4460.75, -390.95], [4462.3, -388.2], [4466.5, -382.6], [4471.3, -377.4], [4474.8, -375.75], [4477.8, -375.15], [4480.35, -375.1], [4486.2, -377.6]] as V2[];
  const post = (p: V2) => { k.tube('stone', p[0], p[1], 0.52, 0, Y1, stone, 18); };
  for (const u of P) post(W.xz(u, -0.55));
  for (const [i, j] of [[4, 0.2], [5, 0.3], [7, 0.5]]) { const f = new Face(k, arc[i], arc[i + 1]); post(f.xz(f.len * j, -0.6)); }
  W.box('metal', 0, W.len, Y1, base, -1.9, 0.1, L(rgb(186, 188, 192), 2.9, 0));
  for (const f of arc.slice(1).map((q, i) => new Face(k, arc[i], q))) f.box('metal', 0, f.len, Y1, base, -1.4, 0.1, L(rgb(186, 188, 192), 2.9, 0));
  k.detail(() => { for (let u = 1.4; u < 34; u += 1.9) W.box('lamp', u - 0.12, u + 0.12, Y1 - 0.02, Y1, -0.95, -0.7, { col: rgb(255, 234, 204) }, true); });
  // the ramp down to the cars: a white frame, its shutter half up, the sign, striped kerbs
  { W.box('metal', 0, 4, 2.9, 3.85, -1, 0.5, L(rgb(190, 192, 192), 2, 0)), W.box('metal', 0, 0.45, 0, 2.9, -1, 0.5, L(rgb(190, 192, 192))), W.box('metal', 3.5, 4, 0, 2.9, -1, 0.5, L(rgb(190, 192, 192)));
    W.rect('inn', 0.45, 3.5, 0, 2.9, -4.4, { col: rgb(58, 56, 52), aux: [0.02, 4, 1] }); const s = [new Face(k, W.xz(0.45, -4.4), W.xz(0.45, -1)), new Face(k, W.xz(3.5, -1), W.xz(3.5, -4.4))]; for (const q of s) q.rect('conc', 0, q.len, 0, 2.9, 0, L(rgb(120, 118, 112), 1.2, 0)), k.detail(() => { for (let i = 0; i < 5; i++) q.rect('metal', i * 0.68, i * 0.68 + 0.34, 0.2, 0.5, 0.01, L(rgb(178, 150, 60))); });
    shut(W, 0.5, 3.45, 2.2, 2.9, -0.6, rgb(168, 168, 162), 3), W.rect('face', 0.9, 3.1, 3.05, 3.7, 0.52, G(rgb(50, 72, 138))), W.letters('seoulstn_bow_p' as any, 2, 3.2, 0.36, { col: rgb(212, 214, 214), d: 0.525, t: 0.02, night: 1.2, day: 0.12 }); camera(k, W, 3.75, 3.4, 0.5), W.box('metal', 3.6, 3.85, 0.9, 1.5, 0.5, 0.62, L(rgb(176, 150, 64)), true); }
  // five steps up to the lobby between two posts, its doors, a rail down the middle
  { const a = 4.6, b = 12.2, d = -2.6;
    for (let i = 0; i < 4; i++) W.box('stone', a + 0.45, b - 0.45, i * 0.15, (i + 1) * 0.15, d, 0.5 - i * 0.36, L(rgb(156, 152, 144), 1.2, 0));
    fitOut(k, W, a, b, 0.6, Y1, d, ['lobby'], 2), W.rect('stone', a, a + 0.06, 0, Y1, -0.5, beige);
    k.detail(() => { W.frame({ u0: a, u1: b, y0: 0.6, y1: Y1 }, d, 0.07, 0.09, L(rgb(140, 136, 126)), { u: [a + 1.3, a + 2.6, b - 2.6, b - 1.3], y: [3] }); for (const u of [a + 0.7, (a + b) / 2, b - 0.7]) { k.bar('metal', W.at(u, 0.95, 0.5), W.at(u, 1.5, -0.7), 0.05, 0.05, L(STEEL)); for (const [q, y] of [[0.45, 0], [-0.65, 0.6]]) W.box('metal', u - 0.02, u + 0.02, y, y + 0.92, q - 0.02, q + 0.02, L(STEEL)); } });
    door(k, W, 7.5, 9.3, 0.6, 2.95, d, { leaves: 2, col: rgb(140, 136, 126) }), notice(k, W, 9.5, 1.7, 0.24, 0.34, d + 0.02);
    for (const s of [new Face(k, W.xz(a, d), W.xz(a, 0)), new Face(k, W.xz(b, 0), W.xz(b, d))]) s.rect('stone', 0, s.len, 0, Y1, 0, beige); }
  // the blind bay: stone, a long banner, a bench and a smokers' post under it
  { const a = 12.3, b = 18.2; W.rect('stone', a, b, 0, Y1, -1.1, beige); W.box('metal', a + 0.9, b - 0.4, 2.35, 3.05, -1.1, -0.95, L(rgb(150, 152, 152)), true), W.rect('face', a + 0.94, b - 0.44, 2.39, 3.01, -0.94, G(rgb(186, 188, 190), 0.1, 0.9)), W.letters('seoulstn_bow_ins', a + 3, 2.52, 0.34, { col: rgb(88, 82, 92), d: -0.935, t: 0.02, night: 0.3, day: 0.05 });
    for (const [x, c] of [[4.05, rgb(92, 148, 172)], [4.55, rgb(180, 84, 120)]] as const) W.plate('face', [[a + x, 2.39], [a + x + 0.45, 2.39], [a + x + 0.75, 3.01], [a + x + 0.3, 3.01]], -0.94, -0.93, G(c, 0.1, 0.9)); bench(k, W, a + 1, a + 2.9, -0.55), ashtray(k, ...W.at(b - 0.8, 0, -0.5)), sconce(k, W, a + 0.55, 2.5, { d: -1.1 }), grille(k, W, b - 1.9, b - 0.6, 0.4, 1, -1.1); }
  // the insurer's two bays, its white band with the mark
  const posts = (f: Face, a: number, b: number, d: number, y0: number, n: number) => k.detail(() => { f.frame({ u0: a, u1: b, y0, y1: Y1 }, d, 0.06, 0.09, L(rgb(168, 170, 170)), { u: every(a, b, n).slice(1, -1), y: [2.75] }); f.rect('face', a + 0.3, b - 0.3, y0 + 1.2, y0 + 1.27, d + 0.012, G(rgb(186, 190, 190), 0.05, 0.1)); });
  for (const [a, b, s] of [[18.4, 23.7, 0], [23.9, 28.9, 1]]) W.box('stone', a, b, 0, 0.35, -1.5, -0.85, beige), fitOut(k, W, a, b, 0.35, Y1, -0.9, [s ? 'lobby' : 'office'], 5 + s), posts(W, a, b, -0.9, 0.35, 4);
  door(k, W, 24.4, 26, 0.35, 2.7, -0.88, { leaves: 2, col: rgb(150, 152, 152) }), W.box('stone', 24.2, 26.2, 0, 0.18, -0.9, 0.1, beige);
  W.box('metal', 18.4, 28.9, 4, 4.95, 0.1, 0.34, L(rgb(150, 152, 154)), true), W.rect('face', 18.45, 28.85, 4.05, 4.9, 0.345, G(rgb(196, 198, 200), 0.08, 0.85)), W.letters('seoulstn_bow_ins', 22.6, 4.22, 0.52, { col: rgb(88, 80, 92), d: 0.35, t: 0.05, night: 0.5, day: 0.05 });
  for (const [x, y, r] of [[0, 0, 0.3], [-0.38, 0.2, 0.14], [-0.38, -0.2, 0.14]]) W.plate('face', [[20 + x - r, 4.48 + y], [20 + x, 4.48 + y - r], [20 + x + r, 4.48 + y], [20 + x, 4.48 + y + r]], 0.35, 0.39, G(rgb(172, 52, 96), 0.05, 1));
  // the bank: one hall through the last bay and the whole bow, its dark band with an orange edge
  { const s = new Face(k, W.xz(29.1, -1), [4472.2, -378.6]), D = -0.9;
    bankHall(k, s, 0, s.len, 0.36, Y1, 0, { deep: 7.2, col: rgb(176, 132, 62), name: 'seoulstn_bow_bank', atm: 3.4, seed: 7 });
    const edge = arc.map((p, i) => { const a = arc[Math.max(0, i - 1)], b = arc[Math.min(arc.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + ((b[1] - a[1]) / l) * 0.9, p[1] - ((b[0] - a[0]) / l) * 0.9] as V2; }), e5 = edge.slice(0, 6);
    k.cap('stone', [s.a, W.xz(29.1, D), ...e5, s.b], 0.355, L(rgb(172, 170, 164), 0.6, 0.6)), k.cap('metal', [s.a, W.xz(29.1, D), ...e5, s.b], Y1 - 0.01, L(rgb(206, 206, 202), 0.6, 0.6), true);
    const wall = (f: Face, a: number, b: number) => { f.box('stone', a, b, 0, 0.36, -0.3, 0.06, beige), f.pane(a, b, 0.36, Y1, 0, 0.1, 1.2), posts(f, a, b, 0, 0.36, Math.max(1, Math.round((b - a) / 1.5))); };
    wall(W.part(29.1, 33.9, D), 0, 4.8);
    edge.slice(1).map((q, i) => new Face(k, edge[i], q)).forEach((f, i) => { if (i < 5) wall(f, 0, f.len); else if (f.len > 0.3) f.box('stone', 0, f.len, 0, 0.36, -0.3, 0.06, beige), fitOut(k, f, 0, f.len, 0.36, Y1, 0, ['office'], 31 + i), posts(f, 0, f.len, 0, 0.36, Math.max(1, Math.round(f.len / 1.5))); });
    { const f = new Face(k, edge[3], edge[4]); door(k, f, f.len / 2 - 0.9, f.len / 2 + 0.9, 0.36, 2.7, 0.02, { leaves: 2, col: rgb(70, 66, 62) }), f.box('stone', f.len / 2 - 1.3, f.len / 2 + 1.3, 0, 0.18, 0, 0.9, beige), notice(k, f, f.len / 2 + 1.1, 1.6, 0.26, 0.36, 0.02); }
    const band = (f: Face, a: number, b: number) => (f.box('metal', a, b, 3.95, 5, 0.1, 0.36, L(rgb(58, 55, 52)), true), f.rect('face', a, b, 4.86, 4.98, 0.365, G(rgb(190, 138, 56), 0.12, 1)));
    band(W, 29.1, 34.2), arc.slice(1, 6).forEach((q, i) => i < 5 && band(new Face(k, arc[i], q), 0, Math.hypot(q[0] - arc[i][0], q[1] - arc[i][1])));
    W.letters('seoulstn_bow_bank', 31.9, 4.14, 0.58, { col: rgb(212, 210, 202), d: 0.37, t: 0.08, night: 1.2, day: 0.08 }), new Face(k, arc[4], arc[5]).letters('seoulstn_bow_bank', 3.4, 4.14, 0.58, { col: rgb(206, 164, 82), d: 0.37, t: 0.08, night: 1.2, day: 0.08 });
    W.plate('face', [[29.6, 4.2], [29.9, 4.5], [29.6, 4.75], [29.75, 4.48]], 0.37, 0.44, G(rgb(206, 160, 70), 0.1, 1)); }
  // ---- before it: pines and broad trees in a long bed by the kerb, a low railing, posts
  for (const [a, b] of [[13, 21.5], [25, 33]]) k.detail(() => { W.box('stone', a, b, 0, 0.28, 4.2, 5.2, L(rgb(150, 146, 138), 1.2, 0), true), W.rect('conc', a, b, 0.2, 0.3, 5.19, beige); k.quad('conc', W.at(a + 0.08, 0.29, 5.12), W.at(b - 0.08, 0.29, 5.12), W.at(b - 0.08, 0.29, 4.28), W.at(a + 0.08, 0.29, 4.28), L(rgb(74, 58, 46))); for (let u = a + 0.5, i = 0; u < b; u += 0.85, i++) { const p = W.at(u, 0.24, 4.7 + ((i % 3) - 1) * 0.1); k.shrub(...p, 0.34, 70 + i); } });
  k.detail(() => { for (const [u, h, s] of [[15, 6.4, 31], [20, 6, 32], [27, 6.8, 33], [32, 6.2, 34]]) { const p = W.xz(u, 4.7); k.pine(p[0], 0.25, p[1], h, s); } for (const [u, s] of [[17.6, 4]]) { const p = W.xz(u, 4.7); tree(k, p[0], 0.25, p[1], 7.4, s, 1.7); } });
  for (const u of [0.2, 4.2, 22.4, 24.2]) { const p = W.xz(u, 4.6); bollard(k, p[0], 0, p[1], { r: 0.07 }); }
}
