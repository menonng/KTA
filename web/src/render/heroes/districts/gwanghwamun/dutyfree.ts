// The duty-free house (세종대로 149): a blue curtain wall whose edges are bitten by pale bands of uneven length on its front to the
// square, bands all the way along the other sides, round corners, a blank frieze with the name. 85.3 m. At its foot one tall hall
// behind dark glass and square stone columns, steps, globes of light, white tubs. Panoramas of 2023-12 (docs/districts/gwanghwamun.md).
import { ball, guest, room, shelves } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { rail } from '../itaewon/parts';
import { inside } from '../itaewon/rooms';
import { camera, condenser, drain } from '../ydp/fittings';
import { back, bed, DARK, DECK, facing, front, L, notice, parlour, roofPlant, soffit, STEEL, stoneFloor } from './lib';

const N = (id: string) => id as NameId;

export function dutyFree(k: Kit) {
  const c = 3.0, cor = (x: number, z: number, a: number): V2[] => [0, 1, 2, 3].map((i) => { const t = a + (i / 3) * (Math.PI / 2); return [x + Math.cos(t) * c, z + Math.sin(t) * c] as V2; });
  const ring: V2[] = [...cor(4486 - c, -1333.9 - c, 0), ...cor(4454.8 + c, -1333.2 - c, Math.PI / 2), ...cor(4453.7 + c, -1383.8 + c, Math.PI), ...cor(4485 - c, -1384.2 + c, Math.PI * 1.5)];
  const T = 85.3, y0 = 10.6, n = 18, fh = 3.8, blue = rgb(28, 50, 78), silver = L(rgb(174, 168, 159), 2.6, 0.95), grey = L(rgb(150, 150, 147), 1.3, 1.6), R = rng(149);
  const st = rgb(168, 163, 154), foot = L(st, 1.5, 0.85), dark = rgb(70, 72, 72), top = y0 + n * fh;
  for (const f of k.faces(ring)) {
    const w = f.len, round = w < 4, east = !round && f.n[0] > 0.9, south = !round && f.n[1] > 0.9;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * fh;
      if (east) {
        f.glass(0, w, y, y + fh, 0, { nu: 32, nv: 2, col: blue, line: 0.03, use: 0 });
        // bands from both edges, each in two steps
        const a = 5.2 + 2.6 * Math.sin(j * 1.9) + R() * 1.6, b = 5.2 + 2.6 * Math.sin(j * 1.9 + 2.2) + R() * 1.6;
        for (const e of [0, 1]) {
          const la = a - e * 2.4, lb = b - e * 2.4, p = y + (e ? 1.05 : 0), q = y + (e ? 1.9 : 1.05);
          f.box('metal', 0, la, p, q, 0, 0.12, silver), f.box('metal', w - lb, w, p, q, 0, 0.12, silver);
        }
      } else {
        const m = Math.max(1, Math.round(w / 1.35));
        f.glass(0, w, y + 1.9, y + fh, 0, { nu: m, nv: 1, col: rgb(44, 76, 98), line: f.n[0] < -0.9 ? 0.011 : 0.04, use: 0 });
        f.box('metal', 0, w, y, y + 1.9, 0, 0.12, silver);
        if (!round) k.detail(() => { f.box('metal', 0, w, y + 0.92, y + 0.98, 0.12, 0.16, L(rgb(120, 122, 120))); if (south) for (let u = 4.5; u < w; u += 9) f.box('metal', u, u + 0.5, y + 0.3, y + 0.5, 0.12, 0.14, L(rgb(84, 86, 86), 0, 0.05)); });
      }
    }
    f.rect('metal', 0, w, top, T, 0.12, east ? grey : silver), f.box('metal', 0, w, top - 0.12, top, 0, 0.3, L(rgb(132, 134, 132)), true);
    if (round) { f.rect('stone', 0, w, 0, y0, 0.12, foot), k.detail(() => f.box('stone', -0.02, w + 0.02, 0, 0.6, 0.1, 0.22, L(shade(st, 0.62)))); continue; }
    if (!east && !south) { // the back and the side to the lane
      stoneFloor(f, 0, w, 5.3, foot, { d: 0.12, step: 4.8, w: 3, sill: 1, head: 4.2, not: (i) => i % 4 === 2 }), f.rect('stone', 0, w, 5.3, y0, 0.12, foot);
      f.glass(4, w - 4, 5.8, 9.2, 0.14, { nu: Math.round((w - 8) / 1.9), nv: 2, col: rgb(46, 60, 66), line: 0.05, use: 0 }), k.detail(() => { f.frame({ u0: 4, u1: w - 4, y0: 5.8, y1: 9.2 }, 0.13, 0.12, 0.12, L(rgb(130, 132, 130))); for (let u = 11; u < w - 5; u += 19.2) f.box('metal', u, u + 3, 0, 3.4, 0.1, 0.2, L(rgb(112, 116, 118), 0, 0.13)), f.box('metal', u - 0.2, u + 3.2, 3.5, 3.62, 0.1, 1.4, L(DARK), true); });
      for (let i = 0; i < 4; i++) condenser(f, 15.5 + i * 1.3, 0.1, 0.14, true);
      drain(f, 1, 0, y0, 0.12, rgb(140, 136, 128), 0.07), camera(f, w - 2, 4.6, 0.12);
      continue;
    }
    if (south) {
      // ---- to the south: a bay of fine glazing bars from knee height to the beam, a low porch, then stone to the corner
      const a = 2.6, b = 19.4, F = 0.45, D = -0.5;
      f.wall('stone', 0, w, 0, y0, [{ u0: a, u1: b, y0: F, y1: 9.3 }], foot, 0.12), f.reveal('stone', { u0: a, u1: b, y0: F, y1: 9.3 }, 0.62, L(shade(st, 0.8)), 0.12);
      parlour(k, f, [a, 8, F, 4.5], D, 6.5, 'soap', 41), parlour(k, f, [8.2, 13.4, F, 4.5], D, 6.5, 'choc', 42), parlour(k, f, [13.6, b, F, 4.5], D, 7, 'lobby', 43);
      for (const [p, q] of [[a, 8], [8.2, 13.4], [13.6, b]]) f.pane(p, q, F, 4.5, D, 0.12, 1.2), front(f, p, q, F, 4.5, D, { doors: p > 13 ? [15.2, 17.2] : [], step: 1.05, transom: 2.5, col: dark });
      f.glass(a, b, 4.9, 9.3, D, { nu: 16, nv: 4, col: rgb(50, 64, 66), line: 0.035, use: 2 }), f.box('metal', a, b, 4.5, 4.9, D - 0.1, D + 0.14, L(dark), true);
      f.box('metal', 13.9, 20.6, 3.3, 3.55, D, 3.2, L(rgb(150, 150, 146), 1.3, 0), true), f.box('metal', 13.8, 20.7, 3.55, 3.66, D, 3.3, L(dark), true);
      for (const u of [14.4, 20.1]) { const p = f.xz(u, 2.9); k.tube('metal', p[0], p[1], 0.09, 0, 3.3, L(STEEL), 10); }
      soffit(f, 14.3, 20.2, 3.3, 1.4, 4, { wall: -60 });
      for (let i = 0; i < 3; i++) f.box('stone', 13.9, 20.6, 0, F - i * 0.15, 0, 0.9 + i * 0.34, L(rgb(150, 146, 138), 1.4, 0), true);
      bed(k, f, 2.6, 13.2, 0.9, 1.9, 71);
      k.detail(() => { f.box('metal', 22, 27.2, 2, 9, 0.12, 0.2, L(DARK), true), f.pic('ban_shop', 22.1, 27.1, 2.08, 8.92, 0.21, 0, 0.25, 'sign'); for (const u of [23, 26.2]) f.wash(u - 1.2, u + 1.2, 9, 4, 0.23, rgb(50, 46, 38)); });
      // the navy column with the name on it, out by the corner
      { const q = f.part(-3.5, -1.3, 4.6), navy = L(rgb(34, 46, 74), 0, 2.2); q.box('metal', 0, q.len, 0.3, 9.2, -0.7, 0, navy, true), q.box('stone', -0.2, q.len + 0.2, 0, 0.3, -0.9, 0.2, L(rgb(110, 108, 104)), true);
        q.letters(N('gb_dfs'), q.len / 2, 7.4, 1.15, { col: rgb(198, 198, 192), d: 0.02, t: 0.08, down: 1.22, day: 0.05, night: 1.1 }); }
      continue;
    }
    // ---- the front: columns of stone blocks, a hall 8.7 m high a stride behind them, its floor three steps up
    const e = 8.9, b = w - 3.2, F = 0.5, D = -1.7, H1 = 9.2, i = f.part(e, b, D), I = i.len, deep = 9;
    f.wall('stone', 0, w, 0, y0, [{ u0: e, u1: b, y0: 0, y1: H1 }], foot, 0.12), f.reveal('stone', { u0: e, u1: b, y0: 0, y1: H1 }, 1.82, foot, 0.12), f.box('stone', e, b, H1, H1 + 0.35, 0.1, 0.3, L(shade(st, 1.05), 1.5, 0), true);
    room(k, i, 0, I, F, H1, -0.06, deep, { floor: rgb(146, 140, 130), wall: rgb(150, 144, 134), ceil: rgb(120, 118, 112), lamps: 'spots', lit: 0.85 });
    i.pane(0, I, F, H1, 0, 0.2, 1.3);
    const q = inside(k, i, F, 0), doorA = 13.6, doorB = 19.4;
    k.detail(() => {
      for (let u = 0; u <= I + 0.01; u += I / 20) i.box('metal', Math.min(u, I - 0.05), Math.min(u + 0.05, I), F, H1, -0.03, 0.08, L(dark));
      for (const y of [F, 2.9, 5.0, 7.1, H1 - 0.06]) i.box('metal', 0, I, y, y + 0.06, -0.03, 0.07, L(dark));
      // booths of scent and skin care along the back under a lit band, glass counters before them, people between
      for (let m = 0; m < 6; m++) {
        const a = 0.5 + (m * (I - 0.6)) / 6, z = a + (I - 0.6) / 6 - 0.4, col = [rgb(44, 42, 46), rgb(150, 126, 112), rgb(58, 76, 72), rgb(120, 48, 46), rgb(190, 184, 172), rgb(52, 62, 92)][m];
        shelves(k, i, a + 0.15, z - 0.15, F + 0.5, F + 2.5, -deep + 0.5, 5, 'g_beauty', 60 + m, rgb(196, 190, 180), 0.45, deep - 0.5);
        q.box(a, z, 2.6, 3.3, deep - 1, deep - 0.3, col), q.box(a + 0.4, z - 0.4, 2.8, 3.1, deep - 1.03, deep - 1, rgb(226, 216, 196), 1.1), q.box(a, a + 0.14, 0, 2.6, deep - 1, deep - 0.3, col), q.box(z - 0.14, z, 0, 2.6, deep - 1, deep - 0.3, col);
        q.box(a + 0.5, z - 0.5, 0, 0.62, deep - 3, deep - 2.5, shade(col, 0.9)), q.box(a + 0.5, z - 0.5, 0.62, 0.98, deep - 3, deep - 2.5, rgb(206, 196, 176), 0.3), q.box(a + 0.45, z - 0.45, 0.98, 1.02, deep - 3.05, deep - 2.45, rgb(200, 202, 200));
        for (let t = 0; t < 9; t++) q.box(a + 0.7 + t * 0.38, a + 0.78 + t * 0.38, 1.02, 1.1 + ((t * 7) % 4) * 0.05, deep - 2.9, deep - 2.8, [rgb(190, 150, 120), rgb(110, 130, 140), rgb(190, 180, 160)][t % 3]);
        q.who((a + z) / 2, deep - 2, 0.1);
      }
      for (const [u, v, t] of [[3.5, 3.8, 2.8], [7.1, 2.4, 1.2], [10.6, 4.4, 3.3], [17, 4.2, 0.4], [23.4, 3.1, 2.2], [28.6, 4.6, 3.1], [30.4, 2.2, 5]]) q.who(Math.min(u, I - 1), v, t, false, 0.44, u);
      // long cloths hung behind the glass
      for (const [u, c] of [[2.0, rgb(62, 92, 122)], [5.0, rgb(120, 132, 136)], [8.0, rgb(150, 140, 118)], [24.2, rgb(62, 92, 122)], [27.6, rgb(120, 96, 76)]] as const) if (u + 2 < I) { q.flat(u, u + 1.9, 1.2, 7.6, 0.6, c, 0.05), q.flat(u + 0.25, u + 1.65, 5.6, 6.3, 0.58, shade(c, 1.7), 0.1); for (let t = 0; t < 7; t++) q.flat(u + 0.3, u + 0.9 + ((t * 5) % 4) * 0.22, 3 + t * 0.3, 3.1 + t * 0.3, 0.58, shade(c, 1.9), 0.1); }
      for (let u = 4.4; u < I; u += 5.7) for (const v of [2.6, 6]) { const p = i.xz(u, -v); k.tube('inn', p[0], p[1], 0.32, F, H1, { col: rgb(170, 164, 154), aux: [0, v, 1] }, 12); }
    });
    // the way in: a box of steel and glass three metres high through the sheet, doors on its face
    i.box('metal', doorA - 0.1, doorB + 0.1, F + 2.5, F + 2.85, -1.6, 1.25, L(STEEL, 1, 0), true);
    for (const u of [doorA, doorB]) { k.quad('pane', i.at(u, F, 0), i.at(u, F, 1.2), i.at(u, F + 2.5, 1.2), i.at(u, F + 2.5, 0), { col: [1, 1, 1], aux: [0.1, 1, 0] }), k.quad('pane', i.at(u, F, 1.2), i.at(u, F, 0), i.at(u, F + 2.5, 0), i.at(u, F + 2.5, 1.2), { col: [1, 1, 1], aux: [0.1, 1, 0] }); }
    i.pane(doorA, doorB, F, F + 2.5, 1.2, 0.06, 0.9), front(i, doorA, doorB, F, F + 2.5, 1.2, { doors: [doorA + 0.05, doorA + 1.95, doorA + 3.85], transom: 2.15, step: 1.9, col: rgb(120, 124, 124) });
    for (let u = 5.1, g = L(rgb(172, 168, 160), 0, 0.72); u < I; u += 5.75) { f.box('stone', e + u - 0.45, e + u + 0.45, 0, H1, -1.0, -0.1, g, true), k.detail(() => f.box('stone', e + u - 0.5, e + u + 0.5, 0, 0.55, -1.05, -0.05, L(shade(st, 0.7)))); f.wash(e + u - 0.6, e + u + 0.6, F, 6, -0.08, rgb(46, 42, 32)); }
    soffit(f, e + 0.5, b - 0.5, H1 - 0.02, -0.7, 12, { wall: -60, r: 0.12 });
    for (let s = 0; s < 3; s++) f.box('stone', e, b, 0, F - s * 0.165, D - 0.3, 0.2 + s * 0.36, L(rgb(154, 150, 142), 1.5, 0), true);
    // the ramp along the steps with its steel rails
    k.quad('stone', f.at(1.2, 0.02, 1.1), f.at(1.2, 0.02, 2.4), f.at(e, F, 2.4), f.at(e, F, 1.1), L(rgb(160, 156, 148), 1.2, 0.6)), k.quad('stone', f.at(1.2, 0, 2.4), f.at(e, 0, 2.4), f.at(e, F, 2.4), f.at(1.2, 0.02, 2.4), foot);
    for (const d of [1.15, 2.35]) rail(k, f, [[1.2, 0.02, d], [e, F, d]], 0.95, L(rgb(176, 178, 176)), 3, 1.1);
    f.box('stone', e, e + 1.7, 0, F, 0.1, 2.4, L(rgb(154, 150, 142), 1.5, 0), true);
    // white tubs with clipped green in two tiers, cubes to sit on, long troughs, two bunches of globes
    k.detail(() => {
      for (const [m, u] of [3, 8, 13, 17.5, 22.5, 30, 35, 40].entries()) { const p = f.xz(u, 5.2 + (m % 2) * 0.3); for (const [r, y, h] of [[0.5, 0, 0.14], [0.62, 0.14, 0.5], [0.68, 0.6, 0.12]]) k.tube('conc', p[0], p[1], r, y, y + h, L(rgb(178, 176, 170)), 16); k.shrub(p[0], 0.66, p[1], 0.66, 720 + m), k.shrub(p[0], 1.02, p[1], 0.42, 740 + m); }
      for (let m = 0; m < 10; m++) { const u = 11 + m * 1.9, d = 6.6 + (m % 2) * 0.95; f.box('stone', u, u + 0.55, 0, 0.5, d, d + 0.55, L(rgb(172, 169, 162), 0, 0), true); }
      for (const [u, v] of [[15.2, 17], [20, 21.8], [32, 33.8]]) { f.box('conc', u, v, 0, 0.72, 3.9, 4.5, L(rgb(156, 153, 146), 0.9, 0), true); for (let a = u + 0.3; a < v; a += 0.55) { const p = f.xz(a, 4.2); k.shrub(p[0], 0.64, p[1], 0.34, Math.round(a * 31)); } }
      for (const u of [12, 26]) for (const [a, h] of [[0, 4.3], [1.26, 3.3], [2.51, 3.7], [3.77, 3.1], [5.03, 3.5]]) { const r = a ? 0.45 : 0, p = f.xz(u + Math.cos(a) * r, 3.4 + Math.sin(a) * r); k.tube('metal', p[0], p[1], 0.05, 0, h, L(rgb(180, 182, 180)), 8), ball(k, 'face', [p[0], h + 0.2, p[1]], 0.22, { col: rgb(214, 208, 192), aux: [0.12, 1.5, 0] }, 10); }
      f.box('metal', 2.2, 7.6, 2.6, 9.0, 0.12, 0.2, L(rgb(150, 142, 128)), true), f.pic('ban_shop', 2.28, 7.52, 2.68, 8.92, 0.21, 0, 0.25, 'sign');
      const p = f.at(27.8, F, 0.1); guest(k, p[0], p[1], p[2], 1.2, false, rgb(40, 44, 56), rgb(24, 22, 22), 0.4);
    });
    notice(i, doorA - 1.2, F + 1.2, 0.5, 0.7, 0.02), camera(f, e - 0.6, 5, 0.12), camera(f, b + 0.6, 5, 0.12);
  }
  k.cap('metal', back(ring, -0.12), T, silver, false, [back(ring, 0.7)]);
  for (const f of k.faces(back(ring, 0.7))) { const b = new Face(k, f.xz(f.len, 0), f.xz(0, 0)); b.rect('metal', 0, b.len, T - 1.2, T, 0, silver); }
  k.cap('conc', back(ring, 0.68), T - 1.2, DECK);
  const f = facing(k, ring, 1, 0), no = facing(k, ring, 0, -1);
  // (the name stood in red letters at the left end of the frieze; an insurer's over the side to the crossing)
  f.letters('dfs', 11.2, top + 3.35, 2.1, { col: rgb(168, 62, 54), side: rgb(120, 40, 38), d: 0.14, t: 0.22, day: 0.05, night: 1.2 });
  f.letters('dfs2', 9.4, top + 0.75, 1.7, { col: rgb(64, 66, 72), side: rgb(48, 50, 54), d: 0.14, t: 0.18, day: 0, night: 0.9 });
  no.letters(N('gb_mutual'), no.len * 0.56, top + 2.1, 2.2, { col: rgb(62, 68, 70), side: rgb(48, 50, 54), d: 0.14, t: 0.2, day: 0, night: 1 });
  for (const s of [-1, 1]) no.plate('face', Array.from({ length: 12 }, (_, i) => { const a = (i / 11) * Math.PI, u = no.len * 0.56 - 8.4 + s * 0.08; return [u + s * Math.sin(a) * 0.85, top + 3.1 - Math.cos(a) * 1.25] as V2; }), 0.14, 0.34, { col: s > 0 ? rgb(70, 124, 78) : rgb(112, 150, 82), aux: [0.05, 1, 0] });
  roofPlant(k, f, 4, 40, -27, -5, T - 1.2, 197, 4.2);
  k.detail(() => { // the cradle's rails and arm
    for (const d of [-1.6, -2.8]) f.box('metal', 4, f.len - 4, T - 1.2, T - 1.06, d - 0.07, d + 0.07, L(STEEL), true);
    f.box('metal', 30, 33, T - 1, T + 1.3, -3.4, -1.1, L(rgb(168, 156, 112), 1, 0), true), f.wire('metal', [[31.5, T + 1.3, -2.2], [31.5, T + 2.6, -1.8], [31.5, T + 2.4, 0.8]], 0.28, L(rgb(168, 156, 112)));
  });
  k.cap('stone', back(ring, -0.1), 0.1, L(rgb(160, 156, 148), 0.9, 0.9));
}
