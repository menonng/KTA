// 영등포·문래: the brick bank behind the corner shop of 도림로: two solid blocks of dark red tile, three storeys of dark glass set
// back between them behind thin steel posts, a banking hall at their foot (docs/districts/ydp.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type Look, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { bankHall, boardLamp, camera, condenser, cone, doors, drain, gas, meters } from './fittings';
import { blade, DARK, G, L, lightbox, PALE, ROOF, STEEL, type V3 } from './parts';

const N = (id: string) => id as NameId;

export function brickBank(k: Kit) {
  const p: V2[] = [[-2598.65, 4777.55], [-2593.9, 4780.65], [-2594.25, 4781.2], [-2580.2, 4789.75], [-2580.65, 4790.35], [-2575.85, 4793.35], [-2566.25, 4777.9], [-2571, 4775], [-2567.85, 4769.9], [-2586.5, 4758.35]];
  const H = 12, H2 = 13.4, col = rgb(82, 43, 38), BR = L(col, 0.2, 0.08, 0.5), IN = L(shade(col, 0.6), 0.2, 0.08, 0.5), blue = rgb(40, 62, 98), granite = rgb(146, 141, 132), ST = L(granite, 1.1, 0.6);
  const l = new Face(k, p[0], p[1]), m = new Face(k, p[2], p[3]), r = new Face(k, p[4], p[5]), R = rng(913);
  /** A wall of tile with small deep windows, a stone sill and a lintel of upright tiles to each, a granite foot and a coping. */
  const small = (f: Face, us: number[], ys: number[], top: number, o: { foot?: boolean; w?: number } = {}) => {
    const w = o.w ?? 0.8, hs: Hole[] = us.flatMap((u) => ys.map((y) => ({ u0: u, u1: u + w, y0: y, y1: y + 1.15 })));
    f.wall('brick', 0, f.len, 0, top - 0.16, hs, BR), f.box('stone', -0.05, f.len + 0.05, top - 0.16, top, -0.34, 0.07, ST);
    if (o.foot !== false) f.box('stone', 0, f.len, 0, 0.55, -0.02, 0.045, L(shade(granite, 0.8), 0.9, 0.55));
    for (const h of hs) {
      f.reveal('brick', h, 0.34, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.32, { nu: 1, nv: 1, col: rgb(40, 46, 50), line: 0.045, dark: true, use: 0 });
      f.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.07, h.y0, -0.3, 0.05, ST);
      k.detail(() => (f.frame(h, -0.32, 0.055, 0.07, L(DARK), { y: [h.y0 + 0.36] }), f.box('brick', h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.21, -0.01, 0.014, L(shade(col, 0.86), 0.075, 0.21)), f.rect('conc', h.u0 - 0.02, h.u0 + 0.08, h.y0 - 0.6, h.y0 - 0.07, 0.004, L(shade(col, 0.7)))));
    }
  };
  small(l, [1.15, 3.3], [2.25, 5.5, 8.7], H), small(r, [1.15, 3.05], [5.9, 9.9], H2, { w: 0.95 });
  // the inner cheeks of the two blocks, everything between them set back
  const back = -1.6, in0 = new Face(k, p[1], m.xz(0, back)), in1 = new Face(k, m.xz(m.len, back), p[4]);
  in0.rect('brick', 0, in0.len, 0, H - 1.9, 0, IN), in1.rect('brick', 0, in1.len, 0, H2, 0, IN);
  for (const f of [in0, in1]) f.box('stone', 0, f.len, 0, 0.55, -0.02, 0.045, L(shade(granite, 0.8), 0.9, 0.55));
  // two storeys of dark glass over the hall, an edge of slab between them
  const black = rgb(27, 27, 27), HEAD = H - 1.9, MID = 6.7, n = 12, w = m.len / n;
  for (const [a, b] of [[3.7, MID], [MID + 0.3, HEAD - 0.12]]) for (const [u, v, q] of [[0, 3, a < 5 ? 0 : -1], [3, 9, -1], [9, 12, a < 5 ? -1 : 0]]) m.glass(u * w, v * w, a, b, back, { nu: v - u, nv: 2, col: black, line: 0.03, dark: true, use: q });
  m.box('metal', 0, m.len, MID, MID + 0.3, back - 0.05, back + 0.08, L(rgb(44, 42, 40), w, 0)), m.box('metal', 0, m.len, HEAD - 0.12, HEAD, back - 0.1, back + 0.3, L(rgb(52, 46, 42)), true);
  m.box('brick', 0, m.len, 3.2, 3.7, back - 0.1, back + 0.42, BR, true), m.box('stone', 0, m.len, 3.7, 3.76, back - 0.1, back + 0.46, ST);
  k.detail(() => { for (let i = 0; i <= n; i++) m.box('metal', i * w - 0.03, i * w + 0.03, 3.76, HEAD - 0.12, back, back + 0.16, L(rgb(46, 46, 48))); for (let i = 0; i < 6; i++) m.rect('lamp', i * (m.len / 6) + 1.2, i * (m.len / 6) + 1.5, HEAD - 0.01, HEAD + 0.001, 0, L(rgb(255, 240, 214))); });
  // ---- the hall at its foot: cash machines at the left with their own door, counters behind the rest
  bankHall(k, m, 0, m.len, 0.15, 3.2, back - 0.08, { deep: 8, col: blue, name: 'ydp_bankold', atm: 3 * w, seed: 77, posters: ['ydp_bk1', 'ydp_bk2'] });
  m.pane(0, m.len, 0.15, 3.2, back, 0.16, 1.25);
  const fr = L(rgb(58, 54, 52));
  for (let i = 0; i <= n; i++) if (i !== 2 && i !== 6) m.box('metal', i * w - 0.035, i * w + 0.035, 0.12, 3.2, back - 0.05, back + 0.1, fr);
  for (const y of [0.12, 2.5, 3.14]) m.box('metal', 0, m.len, y, y + 0.06, back - 0.05, back + 0.09, fr);
  doors(m, w * 1.0 + 0.04, w * 3 - 0.04, 0.18, 2.5, back + 0.02), doors(m, w * 5 + 0.04, w * 7 - 0.04, 0.18, 2.5, back + 0.02);
  k.detail(() => {
    // a strip of the bank's colour over the doors with what is behind each, notices on the panes
    m.box('metal', w, w * 3, 2.56, 3.1, back + 0.02, back + 0.14, L(blue)), m.letters(N('ydp_atm'), w * 2, 2.72, 0.2, { col: PALE, d: back + 0.14, t: 0.02, day: 0.1, night: 1 });
    m.box('metal', w * 5, w * 7, 2.56, 3.1, back + 0.02, back + 0.14, L(blue)), m.letters(N('ydp_bankold'), w * 6, 2.7, 0.24, { col: PALE, d: back + 0.14, t: 0.02, day: 0.1, night: 1 });
    for (const [i, id, a, b] of [[0, 'ydp_bk2', 0.55, 0.78], [7, 'ydp_bk2', 0.6, 0.85], [9, 'ydp_bk2', 0.6, 0.85]] as const) m.pic(id, i * w + 0.3, i * w + 0.3 + a, 1.15, 1.15 + b, back + 0.006, 0.12, 0, 'sign');
    m.rect('face', w * 7, m.len, 0.95, 1.07, back + 0.005, G(rgb(60, 92, 140), 0.05, 0.15)), m.rect('face', 0, w, 0.95, 1.07, back + 0.005, G(rgb(60, 92, 140), 0.05, 0.15));
  });
  // a step of granite, a ramp with its rail at the right, posts of steel up to the board
  m.box('stone', -0.6, m.len + 0.4, 0, 0.14, back, 0.5, L(rgb(144, 139, 131), 0.9, 0.6)), m.box('stone', -0.6, m.len + 0.4, 0, 0.07, 0.5, 0.85, L(rgb(132, 127, 120), 0.9, 0.35));
  for (const i of [1, 2, 3, 4]) { const q = m.xz((i * m.len) / 5, 0.1); k.tube('metal', q[0], q[1], 0.085, 0.14, HEAD, L(rgb(168, 168, 164)), 14); k.detail(() => { for (const y of [0.14, 3.4, 6.8]) k.tube('metal', q[0], q[1], 0.12, y, y + 0.07, L(rgb(150, 150, 146)), 14); }); }
  k.detail(() => { for (const u of [m.len - 3.2, m.len - 1.7, m.len - 0.2]) { const q = m.xz(u, 0.35); k.tube('metal', q[0], q[1], 0.022, 0.14, 1.05, L(STEEL), 8); } for (const y of [0.6, 1.03]) m.wire('metal', [[m.len - 3.2, y, 0.35], [m.len - 0.2, y, 0.35]], 0.04, L(STEEL)); });
  // tile over the glass and the board on it, paler to the right, lamps on arms over it
  const t = new Face(k, p[1], p[4]), u1 = t.len * 0.66;
  t.rect('brick', 0, t.len, HEAD, H - 0.16, 0, BR), t.box('stone', 0, t.len, H - 0.16, H, -0.34, 0.07, ST), k.cap('conc', [p[1], p[4], m.xz(m.len, back), m.xz(0, back)], HEAD, L(rgb(120, 112, 104), 1.2, 1.2), true);
  lightbox(t, 0.2, u1, H - 1.62, H - 0.36, 0, 0.3, blue, { day: 0.02, night: 0.4 }), lightbox(t, u1, t.len - 0.2, H - 1.62, H - 0.36, 0, 0.3, rgb(62, 108, 140), { day: 0.02, night: 0.42 });
  { const o: V2[] = [[0.72, -0.22], [1.0, 0.14], [0.72, 0.26], [0.5, 0.02]].map(([a, b]) => [a + 0.1, H - 0.96 + b]); t.plate('face', o, 0.3, 0.34, G(PALE, 0.06, 1)); }
  t.letters(N('ydp_bankold'), 2.75, H - 1.26, 0.6, { col: PALE, d: 0.3, t: 0.05, day: 0.06, night: 1.1 }), t.letters(N('ydp_bank_full'), 7.5, H - 0.92, 0.24, { col: PALE, d: 0.3, t: 0.03, day: 0.05, night: 0.8 }), t.letters(N('ydp_bank_br'), 8.95, H - 1.34, 0.26, { col: PALE, d: 0.3, t: 0.03, day: 0.05, night: 0.8 }), t.letters(N('ydp_bank_en'), (u1 + t.len) / 2, H - 1.2, 0.44, { col: PALE, d: 0.3, t: 0.03, day: 0.06, night: 0.9 });
  for (let i = 0; i < 7; i++) boardLamp(t, 1.1 + i * 2.4, H - 0.3, 0.02, 0.85);
  blade(k, l, 0.25, 4.4, 9.6, 0.1, 1.05, blue, (s) => (s.letters(N('ydp_bankold'), s.len / 2, 7.75, 0.58, { col: PALE, d: 0.01, t: 0.01, down: 1.25, night: 1 }), s.letters(N('ydp_bank_br'), s.len / 2, 4.75, 0.2, { col: PALE, d: 0.01, t: 0.01, night: 0.8 }), s.plate('face', [[0.33, 8.75], [0.62, 9.15], [0.78, 8.9], [0.5, 8.62]], 0.004, 0.012, G(PALE, 0.06, 1))));
  // ---- the other sides, the front blocks ending in a wall across the roof
  const sides: [V2, V2, number, number[], number[]][] = [[p[5], p[6], H2, [1.6, 4], [3.2, 6.4, 9.9]], [p[6], p[7], H, [2.2], [5.8, 9]], [p[7], p[8], H, [2.4], [5.8, 9]], [p[8], p[9], H, [2, 5, 8, 11, 14, 17], [2.4, 5.8, 9]], [p[9], p[0], H, [2, 6, 10, 14, 18], [2.4, 5.8, 9]]];
  sides.forEach(([a, b, h, us, ys], i) => {
    const f = new Face(k, a, b);
    if (i) return small(f, us, ys, h);
    small(f.part(0, 7), us, ys, h), small(f.part(7, f.len), [1.8, 4.4, 7], [5.8, 9], H);
  });
  k.roof('brick', p, H - 0.16, 0.7, 0.3, BR, ROOF);
  { const q1 = r.xz(0, -7), q2 = r.xz(r.len, -7), a = new Face(k, q2, q1), b = new Face(k, q1, r.a); for (const f of [a, b]) f.rect('brick', 0, f.len, H - 0.9, H2 - 0.16, 0, BR), f.box('stone', 0, f.len, H2 - 0.16, H2, -0.34, 0.07, ST); k.cap('conc', [p[4], p[5], q2, q1], H2 - 0.3, ROOF); }
  // on the roof: a stair head with its door, tanks, condensers, a rail, the pole with the bank's flag
  const g = new Face(k, p[9], p[0]), y0 = H - 0.86;
  k.box('conc', -2584, y0, 4769, 3.2, 3, 2.6, 0.55, L(rgb(176, 174, 166), 1.6, 1.5)), k.box('conc', -2584, y0 + 3, 4769, 3.4, 0.16, 2.8, 0.55, L(rgb(150, 148, 142)));
  for (let i = 0; i < 5; i++) condenser(g, 3 + i * 1.25, y0, -5.4, i < 3);
  k.detail(() => {
    const s = new Face(k, [-2586.3, 4772.2], [-2580.8, 4768.8]); s.box('metal', 2.1, 3, y0 + 0.05, y0 + 2.1, 0.06, 0.12, L(rgb(96, 104, 108))), s.box('metal', 2.82, 2.9, y0 + 1, y0 + 1.06, 0.12, 0.18, L(STEEL));
    k.tube('metal', -2577, 4772, 0.95, y0 + 0.25, y0 + 2.1, L(rgb(112, 132, 146), 0, 0.5), 16), k.box('conc', -2577, y0, 4772, 1, 0.25, 1, 0.55, L(rgb(140, 138, 132)));
    for (let i = 0; i < 4; i++) { const q = g.xz(9 + i * 2.6, -3.4); k.tube('metal', q[0], q[1], 0.16, y0, y0 + 0.9, L(STEEL), 10), k.tube('metal', q[0], q[1], 0.24, y0 + 0.9, y0 + 1.02, L(shade(STEEL, 0.8)), 10); }
    const q = r.xz(0.9, -1.2); k.tube('metal', q[0], q[1], 0.045, H2 - 0.3, H2 + 5.4, L(rgb(196, 198, 200)), 8);
    const fl = new Face(k, q, [q[0] + 1.0, q[1] - 0.5]), P = (u: number, y: number): V3 => fl.at(u, y, Math.sin(u * 5) * 0.07);
    for (let i = 0; i < 6; i++) for (const [c, a, b] of [[blue, 4.3, 4.85], [PALE, 4.05, 4.3]] as const) { const u = i * 0.2, d = u * 0.35; k.quad('metal', P(u, H2 + a - d), P(u + 0.2, H2 + a - d - 0.07), P(u + 0.2, H2 + b - d - 0.07), P(u, H2 + b - d), L(c)); }
  });
  // ---- small things on the walls: the white pipe up the right block, drains, meters, cameras, the hand-over door for cash
  { const q = r.xz(5.1, 0.1); k.detail(() => { k.tube('metal', q[0], q[1], 0.06, 2.6, H2 - 1.1, L(rgb(192, 194, 190)), 10), k.tube('metal', q[0], q[1], 0.1, H2 - 1.1, H2 - 0.9, L(rgb(192, 194, 190)), 10); for (let y = 3.4; y < H2 - 1.4; y += 1.8) r.box('metal', 5.02, 5.18, y, y + 0.05, 0, 0.17, L(STEEL)); }); }
  drain(l, l.len - 0.25, 0, H - 0.5, 0, rgb(98, 56, 46)), drain(g, 0.5, 0, H - 0.5, 0, rgb(98, 56, 46)), drain(g, g.len - 0.5, 0, H - 0.5, 0, rgb(98, 56, 46));
  for (const [f, u, y] of [[l, 2.7, 4.6], [r, 0.5, 4.4], [g, 12, 4.4]] as const) camera(f, u, y);
  camera(m, 0.4, 3.1, back + 0.42), meters(g, 3.4, 1.5, 2), gas(g, 5, 0.9, 3.4);
  k.detail(() => {
    const s = new Face(k, p[8], p[9]); s.box('metal', 3.2, 4.3, 0.05, 2.2, -0.02, 0.06, L(rgb(108, 112, 112))), s.box('metal', 4.12, 4.2, 1, 1.12, 0.06, 0.12, L(STEEL)), s.box('conc', 3, 4.5, 0, 0.12, 0, 0.9, L(rgb(140, 138, 132)));
    for (const u of [7, 9.6, 12.2]) s.box('metal', u, u + 0.5, 0.5, 0.95, 0, 0.05, L(rgb(92, 96, 98), 0, 0.07));
    r.plate('metal', Array.from({ length: 14 }, (_, i) => [2.45 + Math.cos(i * 0.4488) * 0.34, 3.9 + Math.sin(i * 0.4488) * 0.34] as V2), 0.01, 0.06, L(blue)), r.letters(N('ydp_p'), 2.45, 3.72, 0.36, { col: PALE, d: 0.06, t: 0.01, day: 0.04, night: 0.3 });
  });
  // ---- before it: a bed of clipped shrubs in granite, a tree of box, lamps in the soffit's light, bollards at the forecourt's edge
  l.box('stone', 0.1, l.len - 0.2, 0, 0.42, 0.3, 1.5, L(granite, 1, 0.42)), k.cap('conc', [l.xz(0.22, 0.42), l.xz(l.len - 0.32, 0.42), l.xz(l.len - 0.32, 1.38), l.xz(0.22, 1.38)], 0.425, L(rgb(74, 62, 50)));
  k.detail(() => {
    for (let i = 0; i < 9; i++) { const c = l.xz(0.55 + (i % 5) * 1.05 + (i > 4 ? 0.5 : 0), i > 4 ? 1.12 : 0.72); k.shrub(c[0], 0.38, c[1], 0.52 + R() * 0.14, 70 + i); }
    const c = l.xz(4.2, 1); k.shrub(c[0], 0.5, c[1], 1.05, 91), k.shrub(c[0] + 0.3, 1.0, c[1] + 0.1, 0.85, 92);
    for (const u of [0.9, 2.7, 4.3]) r.box('stone', u - 0.35, u + 0.35, 0.05, 0.6, 0.3, 0.95, L(granite, 0.7, 0.55)), k.shrub(...r.at(u, 0.55, 0.62), 0.4, 120 + Math.round(u));
    // the sign for the car park on its post
    const q = l.xz(-0.3, 1.2); k.tube('metal', q[0], q[1], 0.035, 0, 2.6, L(STEEL), 8); const s = new Face(k, l.xz(-0.6, 1.25), l.xz(0, 1.25)); s.box('metal', 0, s.len, 1.9, 2.6, -0.02, 0.02, L(blue), true), s.letters(N('ydp_p'), s.len / 2, 2.05, 0.4, { col: PALE, d: 0.02, t: 0.01, day: 0.04, night: 0.2 });
  });
  for (const u of [4.4, 11.8]) cone(k, ...m.xz(u, 1.25));
  // after dark: what the soffit's lamps throw on the steps, the cheeks and the tile under the board
  for (const f of [in0, in1]) f.wash(0, f.len, HEAD, 5, 0.02, rgb(58, 44, 34));
  t.wash(0.2, t.len - 0.2, H - 0.36, H - 1.6, 0.31, rgb(44, 42, 38));
}
