// 명동길·명동8길 어귀: the bank behind the curtain (docs/districts/euljiro.md). On three 360° photographs of a June evening.
import { Face, rgb, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { bankHall, camera, condenser, drain, doors } from '../ydp/fittings';
import { round } from './myeong';
import { along, atmRoom, G, L, nameOf, put, roofGear, sunk } from './parts';

/**
 * A skin of flat clear panes, a hanging of folded grey-rose cloth behind it from the roof to the pavement, lit from a rail of light under each
 * of four tiers, pane by pane; round the corner to the crossing in a wide bow. The bow's foot is cut out for a stone porch before the bank's
 * hall; at the east end stands a lower opening with the cash machines under the bank's blue board. What the photographs show on the panes
 * (arcs, a yellow bar, names) is the street opposite, mirrored.
 */
export function curtainBank(k: Kit) {
  const e: V2 = [5238.55, -712.4], c: V2 = [5216.3, -708.45], s: V2 = [5218.55, -694.8], ne: V2 = [5240.15, -697.1], TOP = 24.7, tiers = [0.42, 8.4, 14.5, 20.45, 24.5];
  const line = (d: number) => round(e, c, s, 4.6, 14, d), len = (p: V2[]) => p.slice(1).reduce((q, v, i) => q + Math.hypot(v[0] - p[i][0], v[1] - p[i][1]), 0);
  const O = line(0), full = len(O), PORCH = [15.4, 26.4], ATM = [0.5, 6.2], HEAD = 4.05, AH = 4.45, P = full / Math.round(full / 1.2);
  /** The point t metres along the street line, d out of it, and the way it faces. */
  const on = (t: number, d: number): { p: V2; n: V2 } => {
    for (let i = 0; i + 1 < O.length; i++) {
      const l = Math.hypot(O[i + 1][0] - O[i][0], O[i + 1][1] - O[i][1]);
      if (t <= l || i + 2 === O.length) { const u = [(O[i + 1][0] - O[i][0]) / l, (O[i + 1][1] - O[i][1]) / l]; return { p: [O[i][0] + u[0] * t - u[1] * d, O[i][1] + u[1] * t + u[0] * d], n: [-u[1], u[0]] }; }
      t -= l;
    }
    return { p: O[0], n: [0, 0] };
  };
  const at = (t: number, d: number) => on(t, d).p, foot = (t: number) => (t > PORCH[0] && t < PORCH[1] ? HEAD + 0.2 : t > ATM[0] && t < ATM[1] ? AH : tiers[0]);

  // ---- the cloth: folds of uneven width, soft all round, its light falling off from the rail at its head (and a little from the one at its foot)
  const fold = (t: number) => 0.034 * Math.sin(t * 21.5 + 1.6 * Math.sin(t * 2.3) + 0.9 * Math.sin(t * 5.1)) + 0.03 * Math.sin(t * 9.7 + 2), tone: RGB[] = [rgb(128, 104, 112), rgb(130, 103, 120), rgb(122, 106, 126), rgb(112, 106, 132)], STEP = 0.13;
  const b = k.buf('face'), cuts = [...new Set([...Array.from({ length: Math.round(full / STEP) + 1 }, (_, i) => (i * full) / Math.round(full / STEP)), ...PORCH, ...ATM])].sort((p, q) => p - q);
  const col = cuts.map((t) => { const q = on(t, 0), g = (fold(t + 0.02) - fold(t - 0.02)) / 0.04, l = Math.hypot(1, g), T: V2 = [q.n[1], -q.n[0]], f = fold(t); return { t, p: [q.p[0] + q.n[0] * f, q.p[1] + q.n[1] * f] as V2, n: [(q.n[0] - T[0] * g) / l, 0, (q.n[1] - T[1] * g) / l] as V3, v: 0.9 + 2.2 * f }; });
  for (let j = 0; j < 4; j++) for (let i = 0; i + 1 < col.length; i++) {
    const a = col[i], d = col[i + 1], lo = j ? tiers[j] + 0.05 : foot((a.t + d.t) / 2), hi = tiers[j + 1] - 0.02, mid = lo + (hi - lo) * 0.5, V = (q: typeof a, y: number, g: number) => b.vert([q.p[0] - k.cx, y, q.p[1] - k.cz], q.n, [0, 0], [tone[j][0] * q.v, tone[j][1] * q.v, tone[j][2] * q.v], [0.01, g, 0]);
    for (const [y0, y1, g0, g1] of [[lo, mid, j ? 0.7 : 0.3, 0.38], [mid, hi, 0.38, 1]]) V(a, y0, g0), V(d, y0, g0), V(d, y1, g1), V(a, y0, g0), V(d, y1, g1), V(a, y1, g1);
  }
  const hue: RGB[] = [rgb(150, 24, 108), rgb(160, 24, 134), rgb(112, 34, 160), rgb(70, 46, 158)];
  for (const [i, f] of along(k, line(0.1)).entries()) for (let j = 0; j < 4; j++) f.wash(0, f.len, tiers[j + 1] - 0.15, (j ? tiers[j] : i ? 4.4 : 2.5) + (j ? 1 : 0.6), 0, hue[j]), j && f.wash(0, f.len, tiers[j] + 0.1, tiers[j] + 2.2, 0, hue[j]);

  // ---- the panes, their joints, a rail with its tube of light under it a pane long
  const SK = 0.26, n = Math.round(full / P), steel = L(rgb(134, 134, 138)), lit = G(rgb(212, 198, 216), 0.16, 1.5);
  for (let i = 0; i < n; i++) {
    const t0 = i * P, t1 = t0 + P, f = new Face(k, at(t0, SK), at(t1, SK)), y0 = foot((t0 + t1) / 2);
    f.pane(0, f.len, y0, TOP - 0.2, 0, 0.04, 0.95);
    for (const y of tiers.slice(1)) f.box('metal', 0, f.len, y - 0.02, y + 0.13, -0.2, 0.05, steel), f.box('face', 0.05, f.len - 0.05, y - 0.13, y - 0.03, -0.06, 0.05, lit);
    if (y0 < 1) f.box('face', 0.05, f.len - 0.05, y0 - 0.06, y0 + 0.02, -0.06, 0.03, lit), f.box('stone', 0, f.len, 0, y0 - 0.06, -0.5, 0.06, L(rgb(122, 118, 112), 1.2, 0));
    k.detail(() => {
      f.box('metal', -0.01, 0.01, y0, TOP - 0.2, -0.015, 0.015, steel);
      // (glass clamped at every rail, a seam half way up each tier)
      for (const y of tiers.slice(1)) for (const u of [0.1, f.len - 0.1]) f.box('metal', u - 0.03, u + 0.03, y - 0.05, y + 0.2, 0.05, 0.075, L(rgb(168, 168, 170)));
    });
  }
  for (const f of along(k, line(SK + 0.02))) f.box('metal', 0, f.len, TOP - 0.2, TOP, -0.55, 0.06, L(rgb(132, 130, 136)), true);
  for (const t of [0.02, full - 0.02]) { const g = t < 1 ? new Face(k, at(0, -0.6), at(0, SK + 0.04)) : new Face(k, at(full, SK + 0.04), at(full, -0.6)); g.rect('metal', 0, g.len, 0, TOP, 0, L(rgb(140, 138, 142), 0, 3)); }

  // ---- the porch in the bow: a thin fascia of pale stone, two cheeks, a ceiling of brown coffers; the hall set back in it
  const p0 = at(PORCH[0] + 0.25, -2.3), p1 = at(PORCH[1] - 0.25, -2.3), H = new Face(k, p0, p1), bow = Array.from({ length: 11 }, (_, i) => at(PORCH[0] + ((PORCH[1] - PORCH[0]) * i) / 10, 0.34)), pale = L(rgb(158, 154, 147), 1.5, 0), jamb = L(rgb(150, 145, 138), 1.1, 0.7);
  for (const f of along(k, bow)) f.box('stone', 0, f.len, HEAD - 0.28, HEAD + 0.2, -0.4, 0, pale);
  k.cap('stone', [...bow, p1, p0], HEAD + 0.2, pale), k.cap('stone', [...bow, p1, p0], 3.86, L(rgb(132, 120, 104), 1.2, 1.2), true), k.cap('stone', [...bow, p1, p0], 0.06, L(rgb(128, 124, 118), 0.6, 0.6));
  for (const [t, q, side] of [[PORCH[0], p0, 1], [PORCH[1], p1, -1]] as const) {
    const o = at(t, 0.34), f = side > 0 ? new Face(k, o, q) : new Face(k, q, o);
    f.box('stone', 0, f.len, 0, HEAD - 0.2, -0.3, 0.05, jamb, true);
    // the narrow end of the cheek to the street, a camera under the fascia, the plate with the wheelchair
    const g = side > 0 ? new Face(k, at(t - 0.32, 0.36), at(t + 0.05, 0.36)) : new Face(k, at(t - 0.05, 0.36), at(t + 0.32, 0.36));
    g.box('stone', 0, g.len, 0, HEAD + 0.2, -0.3, 0, jamb);
    camera(f, side > 0 ? 0.5 : f.len - 0.5, 3.6, 0.05);
    k.detail(() => {
      if (side > 0) g.box('metal', 0.05, 0.31, 1.45, 1.85, 0, 0.02, L(rgb(48, 78, 118))), g.plate('face', Array.from({ length: 10 }, (_, i) => [0.17 + Math.cos(i * 0.628) * 0.06, 1.6 + Math.sin(i * 0.628) * 0.06] as V2), 0.02, 0.025, G(rgb(206, 208, 208), 0, 0.1)), g.box('metal', 0.15, 0.19, 1.62, 1.76, 0.02, 0.026, L(rgb(200, 202, 202)));
      // a brass rail for the hand, a strip of light down the cheek's foot
      for (const u of [0.4, f.len - 0.3]) f.wire('metal', [[u, 0.06, 0.16], [u, 0.92, 0.16]], 0.035, L(rgb(150, 126, 84)));
      f.wire('metal', [[0.4, 0.92, 0.16], [f.len - 0.3, 0.92, 0.16]], 0.04, L(rgb(150, 126, 84)));
    });
  }
  k.detail(() => {
    // the coffers and the round lamps between them, the fold of a grille for shoes, a step of dark stone with its studs
    for (let i = 1; i < 4; i++) for (let j = 0; j < 12; j++) {
      const u = -0.3 + (j + 0.5) * ((H.len + 0.6) / 12), d = 0.4 + i * 0.5, p = H.xz(u, d); if (i > 2 && (j < 2 || j > 9)) continue;
      if ((i + j) % 4 === 1) k.box('lamp', p[0], 3.82, p[1], 0.09, 0.05, 0.09, 0, L(rgb(255, 232, 192)), true); else k.box('stone', p[0], 3.7, p[1], 0.24, 0.17, 0.2, Math.atan2(-H.t[1], H.t[0]), L((i + j) % 2 ? rgb(118, 96, 70) : rgb(140, 120, 92)), true);
    }
    H.box('metal', H.len / 2 - 1.5, H.len / 2 + 1.5, 0.06, 0.075, 0.15, 1.15, L(rgb(60, 60, 60), 0.06, 0));
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const p = H.xz(H.len / 2 - 0.6 + i * 0.15, 1.5 + j * 0.15); k.box('metal', p[0], 0.06, p[1], 0.035, 0.012, 0.035, 0.3, L(rgb(176, 148, 70))); }
    for (const [u, d] of [[0.7, 0.5], [H.len - 0.7, 0.5]]) { const p = H.xz(u, d); k.tube('metal', p[0], p[1], 0.16, 0.06, 0.72, L(rgb(150, 152, 152)), 12), k.tube('metal', p[0], p[1], 0.11, 0.72, 0.735, L(rgb(40, 40, 42)), 12); }
  });
  H.wash(0, H.len, 3.55, 2.2, 0.06, rgb(70, 62, 44));
  // the hall: glass edge to edge in few frames, notices on stands behind it, the counter's clerks and who waits
  const navy = rgb(44, 72, 122), m = H.len / 2;
  bankHall(k, H, 0.02, H.len - 0.02, 0.06, 3.5, 0, { deep: 6.4, col: navy, name: nameOf('wbank'), atm: 1.9, seed: 7 });
  H.pane(0, H.len, 0.06, 3.5, 0.02, 0.07, 1.1), H.box('metal', 0, H.len, 3.5, 3.88, -0.1, 0.06, L(rgb(124, 104, 72)));
  doors(H, m - 0.95, m + 0.95, 0.08, 2.5, 0.03, L(rgb(150, 152, 152)));
  k.detail(() => {
    for (const u of [0.02, m - 2.6, m - 0.98, m + 0.98, m + 2.6, H.len - 0.02]) H.box('metal', u - 0.025, u + 0.025, 0.06, 3.5, 0, 0.09, L(rgb(140, 142, 140)));
    H.box('metal', m - 0.98, m + 0.98, 2.5, 2.56, 0, 0.09, L(rgb(140, 142, 140))), H.box('metal', 0, H.len, 0.06, 0.12, 0, 0.09, L(rgb(140, 142, 140)));
    for (const u of [m - 2.45, m - 1.75, m + 1.15, m + 1.85, m + 2.75]) H.box('inn', u, u + 0.6, 0.5, 1.75, -0.16, -0.12, { col: rgb(120, 122, 126), aux: [0.05, 0.3, 1] }, true), H.box('inn', u + 0.05, u + 0.55, 1.2, 1.7, -0.12, -0.115, { col: u > m ? rgb(196, 198, 196) : rgb(112, 136, 160), aux: [0.15, 0.3, 1] }), [0.05, 0.53].forEach((q) => H.box('inn', u + q, u + q + 0.02, 0.06, 0.5, -0.15, -0.13, { col: rgb(60, 62, 64), aux: [0, 0.3, 1] }));
    // letters on the glass: the name, opening hours as rows of small print
    for (let i = 0; i < 5; i++) H.rect('face', m + 1.1, m + 1.1 + [0.5, 0.36, 0.44, 0.4, 0.3][i], 2.05 - i * 0.07, 2.08 - i * 0.07, 0.03, G(rgb(196, 198, 198), 0.02, 0.2));
  });
  put(H, 'wbank', m, 3.54, 0.27, { d: 0.07, t: 0.04 });

  // ---- the lower opening at the east end: the cash machines, the board over them
  const a0 = new Face(k, at(ATM[0], 0), at(ATM[1], 0)), W = a0.len, back = -1.05;
  atmRoom(k, a0, 0.15, W - 0.15, 0.06, 3.3, back, navy, 31), a0.pane(0.15, W - 0.15, 0.06, 3.3, back, 0.07, 1), doors(a0, W / 2 - 0.9, W / 2 + 0.9, 0.08, 2.4, back + 0.01);
  a0.box('metal', -0.05, W + 0.05, 3.62, AH + 0.02, -0.3, 0.5, L(rgb(38, 54, 92)), true), a0.box('face', -0.05, W + 0.05, 3.56, 3.62, 0.2, 0.5, G(rgb(212, 212, 206), 0.1, 1.2)), put(a0, 'wbank', W * 0.62, 3.8, 0.42, { d: 0.5, t: 0.06 });
  a0.plate('face', Array.from({ length: 16 }, (_, i) => [W * 0.24 + Math.cos(i * 0.3927) * 0.24, 4.02 + Math.sin(i * 0.3927) * 0.24] as V2), 0.5, 0.55, G(rgb(96, 142, 186), 0.12, 1));
  a0.box('stone', 0, W, 3.3, 3.62, -1.1, -0.9, L(rgb(140, 130, 112))), k.cap('stone', [a0.xz(0, 0.3), a0.xz(W, 0.3), a0.xz(W, back), a0.xz(0, back)], 3.56, L(rgb(168, 148, 112), 0.6, 0.6), true), k.cap('stone', [a0.xz(0, 0.3), a0.xz(W, 0.3), a0.xz(W, back - 0.1), a0.xz(0, back - 0.1)], 0.055, L(rgb(124, 120, 116), 0.6, 0.6));
  for (const [u, v] of [[-0.06, 0.16], [W - 0.16, W + 0.1]]) a0.box('stone', u, v, 0, 3.62, back, 0.3, jamb, true);
  k.detail(() => {
    for (const u of [0.15, W / 2 - 0.92, W / 2 + 0.92, W - 0.15]) a0.box('metal', u - 0.03, u + 0.03, 0.06, 3.3, back, back + 0.09, L(rgb(112, 114, 116)));
    a0.box('metal', 0.15, W - 0.15, 2.4, 2.47, back, back + 0.09, L(rgb(112, 114, 116)));
    for (let u = 0.8; u < W; u += 1.1) { const p = a0.xz(u, -0.4); k.box('lamp', p[0], 3.53, p[1], 0.08, 0.03, 0.08, 0, L(rgb(255, 234, 196)), true); }
  });
  camera(a0, W - 0.5, 3.3, back + 0.2), a0.wash(0.1, W - 0.1, 3.3, 1.6, back + 0.12, rgb(66, 58, 40));

  // ---- behind: two walls against the neighbours with their windows, pipes and units; the roof
  const grey = L(rgb(124, 122, 120), 1.5, 0.8), B = new Face(k, s, ne), E = new Face(k, ne, e);
  E.rect('stone', 0, E.len, 0, TOP, 0, grey);
  sunk(k, B, 'stone', 0, TOP, [0, 1, 2, 3].flatMap((j) => [3, 8, 13].map((u) => ({ u0: u, u1: u + 2.6, y0: 6.3 + j * 4.2, y1: 8 + j * 4.2 }))), grey, { col: rgb(46, 54, 60), deep: 0.18, pw: 1.3, frame: rgb(120, 122, 122) });
  drain(B, 6.6, 0, TOP - 0.3, 0, rgb(138, 138, 132)), drain(B, 20.6, 0, TOP - 0.3, 0, rgb(138, 138, 132));
  for (const [u, y] of [[12, 5], [17.6, 5], [17.6, 9.2]]) condenser(B, u, y);
  k.detail(() => { B.box('metal', 18.4, 19.4, 0.05, 2.15, 0, 0.06, L(rgb(96, 104, 106))), B.box('metal', 19.2, 19.25, 1, 1.15, 0.06, 0.12, L(rgb(180, 182, 182))); for (const y of [11, 15.2]) B.box('metal', 17, 17.5, y, y + 0.5, 0, 0.08, L(rgb(100, 104, 104), 0, 0.07)); });
  const DECK = TOP - 0.9, R = new Face(k, s, ne);
  k.cap('conc', [...line(-0.3), ne], DECK, L(rgb(112, 112, 110), 2.4, 2.4));
  for (const f of along(k, [...line(-0.32)].reverse())) f.rect('conc', 0, f.len, DECK, TOP, 0, L(rgb(128, 126, 124)));
  for (const f of [B, E]) f.box('stone', 0, f.len, TOP - 0.02, TOP + 0.1, -0.3, 0.06, L(rgb(142, 140, 136)), true), f.rect('conc', 0, f.len, DECK, TOP, -0.29, L(rgb(128, 126, 124)));
  roofGear(k, R, DECK, { house: [14.5, 19.5, -7, -2.4], units: [3, -3.4, 7], tank: [12, -9.5], vents: [[4, -8], [6, -9], [20.4, -9]], duct: [5, 11.5, -6.4] });
}
