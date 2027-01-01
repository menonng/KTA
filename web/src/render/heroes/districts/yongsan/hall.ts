// Inside 용산역's great hall (the room itself, its glass roof and white trusses, its floor and gates: stations/yongsan.json,
// render/greathall.ts): what stands and hangs in it in photographs of 2021 and 2024. White and dark red petals in the floor, the round
// counter of the information under its mushroom roof, departures, a row of lit advertisements under the high windows, shops,
// seats, ticket machines, stands. Floor 8.7 m over the yard. Nothing here stops a walker: the boxes of the game stand on the street.
import { Face, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { ball, guest, I, room, shelves, table } from '../../indoors';
import { fitOut, type Trade } from '../../trades';
import { P, P3, W, YARD } from './land';
import { DARK, L, poster, rgb, SOOT, STEEL } from './parts';

const Y = YARD + 8.7, COATS: RGB[] = [rgb(40, 44, 54), rgb(112, 98, 82), rgb(74, 82, 74), rgb(168, 160, 148), rgb(86, 58, 56), rgb(64, 78, 110)];
const IN = (col: RGB, deep = 5, glow = 0) => I(col, deep, glow);

export function hallIn(k: Kit) {
  const R = rng(17);
  // --- the floor's petals: lens shapes of dark red granite in rings of white, between the walk from the steps and the trains
  const lens = (c: V2, a: number, l: number, w: number, col: RGB, lift: number) => { const n = 8, q: V2[] = []; for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n; q.push([t * l, w * (1 - t * t)]); } for (let i = n - 1; i > 0; i--) { const t = -1 + (2 * i) / n; q.push([t * l, -w * (1 - t * t)]); } k.cap('stone', q.map(([x, y]) => P(c[0] + Math.cos(a) * x - Math.sin(a) * y, c[1] + Math.sin(a) * x + Math.cos(a) * y)), Y + lift, { col, aux: [0, 0, 0] }); };
  const disc = (c: V2, r: number, col: RGB, lift: number) => k.cap('stone', Array.from({ length: 24 }, (_, i) => P(c[0] + Math.cos((i / 24) * 6.2832) * r, c[1] + Math.sin((i / 24) * 6.2832) * r)), Y + lift, { col, aux: [0, 0, 0] });
  for (const c of [[-15, 18], [-15, -12]] as V2[]) {
    disc(c, 13.4, rgb(178, 184, 176), 0.012), disc(c, 12.6, rgb(206, 208, 200), 0.016);
    for (let i = 0; i < 6; i++) lens(c, (i * Math.PI) / 6, 12.2, i % 2 ? 2.1 : 2.6, i % 2 ? rgb(150, 156, 150) : rgb(96, 46, 40), 0.02 + i * 0.0015);
  }
  for (const t of [-28, 3, 32]) lens([-15, t], 0, 22, 2.2, rgb(96, 46, 40), 0.014);
  // --- the information: a white counter leaning out, the roof like a mushroom on one round leg
  const c = P(-15, 18), ring = (r: number, i: number, y: number, n = 24): V3 => [c[0] + Math.cos((i / n) * 6.2832) * r, Y + y, c[1] + Math.sin((i / n) * 6.2832) * r];
  const white = IN(rgb(222, 224, 222), 4, 0.08), turn = (r0: number, y0: number, r1: number, y1: number, l: ReturnType<typeof I>) => { for (let i = 0; i < 24; i++) k.quad('inn', ring(r0, i + 1, y0), ring(r0, i, y0), ring(r1, i, y1), ring(r1, i + 1, y1), l); };
  turn(2.5, 0.02, 3.1, 1.12, white), turn(3.1, 1.12, 2.5, 1.12, IN(rgb(198, 200, 200))), turn(0.42, 0, 0.42, 3.4, IN(rgb(120, 124, 128)));
  turn(0.42, 3.2, 1.4, 4, IN(rgb(206, 208, 208), 4, 0.1)), turn(1.4, 4, 4.3, 4.35, IN(rgb(210, 212, 212), 4, 0.15)), turn(4.3, 4.35, 4.3, 4.7, white), turn(4.3, 4.7, 0.1, 5.1, white);
  k.detail(() => {
    for (let i = 0; i < 8; i++) { const p = ring(3.1, i * 3, 4.18); for (let j = 0; j < 8; j++) k.tri('inn', p, [p[0] + Math.cos(j * 0.785) * 0.3, p[1], p[2] + Math.sin(j * 0.785) * 0.3], [p[0] + Math.cos(j * 0.785 + 0.785) * 0.3, p[1], p[2] + Math.sin(j * 0.785 + 0.785) * 0.3], IN(rgb(255, 246, 228), 9, 2.5)); }
    for (let i = 0; i < 20; i++) { const a = ring(2.85, i * 1.2, 1.12); k.box('inn', a[0], a[1], a[2], 0.16, 0.24 + (i % 4) * 0.06, 0.04, i * 0.3, IN([rgb(190, 200, 210), rgb(210, 180, 120), rgb(150, 180, 160), rgb(200, 150, 140)][i % 4], 4, 0.05)); }
    const f = W(k, -18, 21.2, -12, 21.2), b = W(k, -12, 14.8, -18, 14.8); for (const q of [f, b]) q.letters('yongsan_info', 3, Y + 0.35, 0.4, { col: rgb(36, 62, 112), d: -0.28, t: 0.02, day: 0.2, night: 0.3, m: 'inn', ms: 'inn' });
    guest(k, c[0] + 1.4, Y, c[1] + 0.6, 1, false, rgb(44, 58, 92), rgb(26, 22, 20), 4), guest(k, c[0] - 1.3, Y, c[1] - 0.8, 4, false, rgb(44, 58, 92), rgb(26, 22, 20), 4);
  });
  // --- departures over the walk to the trains and on the end wall, clocks, blue ways to the platforms
  for (const [s0, s1, t, back] of [[-33, -21, -26.4, true], [-9, 3, -26.4, true], [-22, -8, 34.5, false]] as [number, number, number, boolean][]) {
    for (const q of back ? [W(k, s0, t, s1, t), W(k, s1, t - 0.5, s0, t - 0.5)] : [W(k, s1, t, s0, t)]) {
      const y = Y + 4.4; q.box('inn', -0.2, q.len + 0.2, y - 0.15, y + 3.1, -0.24, 0, IN(rgb(30, 32, 36)), true); q.pic('yongsan_board', 0, q.len, y, y + 2.95, 0.02, 1.25, 4);
      k.detail(() => { for (const u of [0.6, q.len - 0.6]) k.bar('inn', q.at(u, y + 3.1, -0.15), q.at(u, y + 9, -0.15), 0.08, 0.08, IN(rgb(150, 154, 156))); });
    }
  }
  k.detail(() => {
    for (const [s, t] of [[-29, -44.5], [-29, -62.5], [-29, -84]]) { const q = W(k, s - 3, t + 3.4, s + 3, t + 3.4), y = Y + 3.1; q.box('inn', 0, 6, y, y + 0.9, -0.1, 0, IN(rgb(36, 74, 132), 4, 0.5), true); q.letters('yongsan_way', 3, y + 0.28, 0.36, { col: rgb(230, 232, 232), d: 0, t: 0.01, day: 0.4, night: 0.5, m: 'inn', ms: 'inn' }); for (const u of [0.4, 5.6]) k.bar('inn', q.at(u, y + 0.9, -0.05), q.at(u, y + 5, -0.05), 0.05, 0.05, IN(rgb(150, 154, 156))); }
  });
  // --- the long walls: a belt of lit advertisements under the windows, the windows themselves, a ledge with brackets, shops below on the north one
  for (const [f, seed] of [[new Face(k, P(-47.6, -86), P(-47.6, -36)), 1], [new Face(k, P(17, -36), P(17, -86)), 2]] as [Face, number][]) {
    const n = 6, w = f.len / n, y = Y + 4.1;
    f.box('inn', 0, f.len, y - 0.35, y - 0.1, 0.16, 0.6, IN(rgb(120, 124, 126)), true);
    for (let i = 0; i < n; i++) {
      f.box('inn', i * w + 0.5, (i + 1) * w - 0.5, y, y + 1.9, 0.17, 0.3, IN(rgb(36, 38, 42)), true);
      const s = k.page.at('yongsan_ads'), a = (i * 3 + seed) % 4, u = s.u0 + ((s.u1 - s.u0) * a) / 4, v = s.u0 + ((s.u1 - s.u0) * (a + 1)) / 4;
      k.quad('pic', f.at(i * w + 0.6, y + 0.1, 0.32), f.at((i + 1) * w - 0.6, y + 0.1, 0.32), f.at((i + 1) * w - 0.6, y + 1.8, 0.32), f.at(i * w + 0.6, y + 1.8, 0.32), { col: [1, 1, 1], aux: [1.1, 4, 1] }, [[u, s.v0], [v, s.v0], [v, s.v1], [u, s.v1]]);
      for (let j = 0; j < 3; j++) f.rect('inn', i * w + 0.5 + (j * (w - 1)) / 3 + 0.06, i * w + 0.5 + ((j + 1) * (w - 1)) / 3 - 0.06, y + 3, y + 6.2, 0.18, IN(rgb(96, 128, 142), 2, 0.35));
      f.box('inn', i * w + 0.3, (i + 1) * w - 0.3, y + 2.75, y + 2.95, 0.16, 0.5, IN(rgb(196, 198, 198))), k.detail(() => { k.bar('inn', f.at(i * w, y + 3.2, 0.2), f.at(i * w, y + 6.6, 1.1), 0.24, 0.3, IN(rgb(184, 188, 188))); });
    }
  }
  const sh = W(k, 11, -36, 11, -86).len, g = new Face(k, P(11, -37), P(11, -85.5)), T: Trade[] = ['bakery', 'cafe', 'beauty', 'books', 'market', 'cafe'];
  void sh;
  for (let i = 0; i < 6; i++) {
    const u0 = i * 8.05, u1 = u0 + 7.9; k.detail(() => fitOut(k, g, u0 + 0.1, u1, Y + 0.03, Y + 2.9, 0, [T[i]], 40 + i));
    g.box('inn', u0, u1, Y + 2.9, Y + 3.7, -0.1, 0.18, IN([rgb(92, 66, 46), rgb(44, 50, 54), rgb(186, 176, 164), rgb(54, 72, 64), rgb(70, 92, 120), rgb(110, 46, 46)][i], 3, 0.1), true);
    k.detail(() => void g.letters((['yongsan_s3', 'yongsan_s1', 'yongsan_w3', 'yongsan_b2', 'yongsan_w2', 'yongsan_w1'] as const)[i], (u0 + u1) / 2, Y + 3.1, 0.4, { col: i === 2 ? rgb(60, 54, 50) : rgb(232, 228, 216), d: 0.19, t: 0.05, day: 0.6, night: 0.8, m: 'inn', ms: 'inn' }));
  }
  slabIn(k, 11, -86, 17, -36.5, Y + 3.7, Y + 3.85, rgb(140, 142, 142));
  // --- the far end: food over two storeys, lit windows, names
  const e = W(k, -47, -87.4, 17, -87.4); room(k, e, 1, 20, Y + 5, Y + 8.2, 0.3, 0.9, { floor: rgb(120, 96, 76), wall: rgb(214, 160, 96), ceil: rgb(80, 66, 54), lamps: 'spots' }), room(k, e, 24, 62, Y + 5, Y + 8.2, 0.3, 0.9, { floor: rgb(120, 96, 76), wall: rgb(220, 176, 112), ceil: rgb(80, 66, 54), lamps: 'spots' });
  k.detail(() => { e.letters('yongsan_s2', 10, Y + 8.6, 0.8, { col: rgb(220, 224, 226), d: 0.3, t: 0.1, day: 0.6, night: 1, m: 'inn', ms: 'inn' }), e.letters('yongsan_s1', 42, Y + 8.6, 0.8, { col: rgb(226, 196, 120), d: 0.3, t: 0.1, day: 0.6, night: 1, m: 'inn', ms: 'inn' }); });
  // --- seats in rows with travellers, bins, ticket machines, a stand of the mall, charging posts, plants
  k.detail(() => {
    for (let r = 0; r < 4; r++) for (const s0 of [-38, -4]) {
      const t = -31.4 + (r % 2) * 1.5 + Math.floor(r / 2) * 36, f = W(k, s0, t, s0 + 7, t), face = Math.atan2(f.n[0], f.n[1]) + (r % 2 ? 0 : Math.PI);
      f.box('inn', 0, 7, Y + 0.4, Y + 0.47, -0.25, 0.25, IN(rgb(70, 76, 84)), true), f.box('inn', 0, 7, Y + 0.62, Y + 0.95, r % 2 ? -0.3 : 0.24, r % 2 ? -0.24 : 0.3, IN(rgb(70, 76, 84)), true);
      for (const u of [0.5, 3.5, 6.5]) f.box('inn', u - 0.05, u + 0.05, Y, Y + 0.4, -0.2, 0.2, IN(rgb(150, 154, 156)));
      for (let i = 0; i < 9; i++) if (R() < 0.3) { const p = f.xz(0.5 + i * 0.75, 0); guest(k, p[0], Y + 0.47, p[1], face, true, COATS[Math.floor(R() * 6)], rgb(26, 22, 20), 4); if (R() < 0.5) { const q = f.xz(0.9 + i * 0.75, r % 2 ? 0.75 : -0.75); k.box('inn', q[0], Y + 0.06, q[1], 0.2, 0.55, 0.13, R() * 3, IN([rgb(52, 60, 78), rgb(150, 60, 56), rgb(170, 168, 160)][Math.floor(R() * 3)])); } }
    }
    for (let i = 0; i < 7; i++) { const f = W(k, -46.6 + 0, -2 + i * 1.3, -46.6, -3 + i * 1.3), p = f.xz(0.5, 0); k.box('inn', p[0], Y, p[1], 0.42, 1.75, 0.34, 0.74, IN(rgb(60, 92, 138), 3, 0.1)); const q = new Face(k, P(-46.2, -3 + i * 1.3), P(-46.2, -2 + i * 1.3)); q.rect('inn', 0.2, 0.8, Y + 1, Y + 1.5, 0.05, IN(rgb(150, 190, 214), 3, 1.1)); }
    // a stand of toys with a pale screen wall, glass cases, people round it
    const a: V2 = [-4, 4]; slabIn(k, a[0] - 4, a[1] - 3, a[0] + 4, a[1] + 3, Y, Y + 0.1, rgb(206, 196, 178)), slabIn(k, a[0] - 4, a[1] - 3, a[0] + 4, a[1] - 2.7, Y + 0.1, Y + 2.7, rgb(224, 206, 170));
    const w = W(k, a[0] - 3.8, a[1] - 2.68, a[0] + 3.8, a[1] - 2.68); shelves(k, w, 0.3, 3.4, Y + 0.3, Y + 2.1, 0.02, 4, 'g_game', 51, rgb(232, 222, 204), 0.5, 3), shelves(k, w, 4.1, 7.3, Y + 0.3, Y + 2.1, 0.02, 4, 'g_beauty', 52, rgb(232, 222, 204), 0.5, 3);
    for (const d of [-2.4, 0, 2.4]) { const p = P(a[0] + d, a[1] + 1); k.box('inn', p[0], Y + 0.1, p[1], 0.9, 0.9, 0.5, 0.74, IN(rgb(214, 186, 140), 3)), table(k, p[0], Y + 1, p[1], 0.5, 0.06, rgb(226, 220, 206), 3); for (let i = 0; i < 4; i++) ball(k, 'inn', [p[0] + (i - 1.5) * 0.25, Y + 1.2, p[1] + (i % 2) * 0.2], 0.13, IN([rgb(206, 150, 90), rgb(190, 120, 130), rgb(130, 170, 150)][i % 3], 3)); }
    for (const [s, t] of [[-26, 31], [-8, 32.5], [-31, 8], [2, 16], [-22, -3], [-10, -8], [-33, -20], [-25, 24], [-5, 27], [-19, 33], [-36, 26], [3, -20], [-37, 12], [-29, 15], [-8, 12], [-12, -18]]) { const p = P(s, t); guest(k, p[0], Y + 0.02, p[1], R() * 6.3, false, COATS[Math.floor(R() * 6)], rgb(26, 22, 20), 4); }
    for (const [s, t] of [[8, 20], [8, 8], [-45, 24], [-45, 12]]) { const p = P(s, t); k.tube('inn', p[0], p[1], 0.34, Y, Y + 0.75, IN(rgb(150, 152, 152)), 12), k.shrub(p[0], Y + 0.7, p[1], 0.7, Math.round(s * 7 + t)); }
    for (const t of [16, 4, -8, -20]) { const q = W(k, 7.9, t + 1.12, 10.1, t + 1.12); poster(q, 'yongsan_week', 0.4, 1.8, Y + 1, Y + 2.9, 0.2, { night: 0.8, frame: L(150, 152, 152) }); }
  });
  void DARK; void SOOT; void STEEL; void P3;
}
/** A level block indoors along the station's axes. */
function slabIn(k: Kit, s0: number, t0: number, s1: number, t1: number, y0: number, y1: number, c: RGB) { k.block('inn', [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], y0, y1, I(c, 4), true); }
