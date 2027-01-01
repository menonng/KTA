// The insurer's tower (세종대로 163): blue glass between deep stone fins that step sideways from storey to storey, a ledge at each
// floor. Over a thin roof and a strip of glass stand three tall storeys, seven low ones, seven rows of close louvres over the plant,
// and open fins for a crown. 56.6 m (the map says 57.9). Under it a tall dark hall behind granite piers. Ledges read off a panorama
// of 2023-12-03 (529223962837016) at the north-east corner: 7.4, 8.9, 13.9, 19.7, 25.4 m, then 2.6 m apart (docs/districts/gwanghwamun.md).
import { guest, room } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2 } from '../../kit';
import type { NameId } from '../../letters';
import { chair, coffee, inside } from '../itaewon/rooms';
import { camera, condenser } from '../ydp/fittings';
import { back, bollards, BLACK, DECK, facing, fins, front, L, notice, revolver, roofPlant, soffit, STEEL, stoneFloor } from './lib';

export function insurer(k: Kit) {
  const ring: V2[] = [[4491.55, -1494.45], [4462.55, -1493.55], [4451.75, -1512.0], [4450.95, -1528.9], [4490.1, -1530.25]];
  const st = rgb(114, 116, 112), F = L(st, 0, 2.6), LG = L(shade(st, 0.86), 1.12, 0), T = 56.6, D = 0.62, fw = 0.52, R = rng(163);
  const Y = [8.9, 13.9, 19.7, 25.4, ...Array.from({ length: 7 }, (_, i) => 25.4 + (i + 1) * 2.614)], a = Y[10], b = T - 4.4;
  const core = back(ring, D), pale = L(rgb(176, 180, 178));
  for (const f of k.faces(core)) {
    const W = f.len, m = Math.max(4, Math.round(W / 2.24)), p = W / m, q = (W - fw - 0.45) / (m - 1), seen = f.n[0] > 0.5 || f.n[1] < -0.9;
    f.glass(0, W, 7.75, Y[0], 0, { nu: m, nv: 1, col: rgb(44, 60, 70), line: 0.04, use: 0 });
    for (let j = 0; j < 10; j++) {
      const y = Y[j], h = Y[j + 1] - y, s = j % 2 ? 0.44 : 0, tall = h > 4;
      // (each storey: a strip of painted glass over the floor, the pane, its blind)
      f.glass(0, W, y + 0.1, y + (tall ? 1.1 : 0.55), 0, { nu: m * 2, nv: 1, col: rgb(44, 60, 66), line: seen ? 0.03 : 0.011, use: 4 });
      f.glass(0, W, y + (tall ? 1.1 : 0.55), y + h, 0, { nu: m * 2, nv: 1, col: R() > 0.5 ? rgb(38, 60, 78) : rgb(32, 50, 66), line: seen ? 0.03 : 0.011, use: 0 });
      fins(f, 'stone', s, m, q, fw, y, y + h, 0, D, F);
      f.box('stone', 0, W, y - 0.13, y + 0.1, 0, D + 0.12, LG, true);
      if (seen) k.detail(() => {
        if (tall) for (const e of [1.1, 1.32]) f.box('metal', 0, W, y + e, y + e + 0.06, 0, 0.1, pale);
        else f.box('metal', 0, W, y + 0.55, y + 0.61, 0, 0.1, pale);
        for (let i = 0; i < m; i++) { const u = s + i * q; f.box('stone', u - 0.05, u + fw + 0.05, y - 0.17, y + 0.16, D, D + 0.17, LG, true); }
      });
    }
    // the plant floors: ledges close together before louvres
    f.rect('metal', 0, W, a, b, 0, L(rgb(66, 76, 84), 1.12, 0.2));
    for (let i = 0; i < 7; i++) { const y = a + (i * (b - a)) / 7, h = (b - a) / 7; f.box('stone', 0, W, y - 0.1, y + 0.1, 0, D + 0.12, LG, true), fins(f, 'stone', i % 2 ? 0.44 : 0, m, q, fw, y, y + h, 0, D, F); }
    // the crown: open fins under a lid
    f.box('stone', 0, W, b - 0.1, b + 0.7, -0.2, D + 0.1, L(rgb(140, 141, 136), 2.24, 0), true);
    fins(f, 'stone', 0.05, m + 1, (W - 0.3) / m, 0.2, b + 0.7, T - 0.25, -1.2, D, F);
    f.box('stone', 0, W, T - 0.25, T, -1.4, D + 0.16, L(shade(st, 1.05), 2.24, 0), true);
    const g = new Face(k, f.xz(W, -1.3), f.xz(0, -1.3));
    f.rect('metal', 0, W, b + 0.7, T - 0.25, -1.4, L(rgb(120, 124, 122), 0.5, 0)), g.rect('metal', 0, W, b, T - 0.25, 0.12, L(rgb(120, 124, 122), 0.5, 0));
    for (let u = p * 2; u < W - 1; u += p * 4) f.wash(u - 1.4, u + 1.4, b + 0.8, T - 0.3, -1.36, rgb(70, 66, 54));
  }
  k.cap('conc', back(core, 1.4), T - 3.2, DECK);
  // ---- the thin roof over the pavement, lamps in it; granite piers; the hall a stride and a half behind them
  for (const f of k.faces(ring)) f.box('metal', -0.9, f.len + 0.9, 7.3, 7.75, -0.7, 0.9, L(rgb(108, 106, 100), 2.24, 0), true), k.detail(() => f.box('metal', -0.95, f.len + 0.95, 7.75, 7.81, -0.6, 0.95, L(rgb(70, 70, 68)), true));
  k.cap('stone', ring, 7.32, L(rgb(112, 108, 100), 1.12, 1.12), true);
  const hall = back(ring, 3.4), dark = L(rgb(76, 76, 74), 1.1, 1.4), F0 = 0.16, H = 7.3;
  for (const f of k.faces(hall)) {
    const east = f.n[0] > 0.9, north = f.n[1] < -0.9, W = f.len;
    if (!east && !north) { stoneFloor(f, 0, W, H, dark, { step: 4.6, w: 2.9, sill: 1, head: 5.8, glass: rgb(40, 50, 54), not: (i) => f.len > 12 && i === 1 }); camera(f, 1, 5, 0); continue; }
    // east: one tall room for the insurer, its walls of warm stone; north: the café by the corner first (the corner belongs to the hall)
    const a0 = north ? 8.6 : 0.3, a1 = north ? W - 12 : W - 0.3;
    room(k, f, a0, a1, F0, H, -0.06, 8, { floor: rgb(112, 108, 102), wall: rgb(150, 138, 120), ceil: rgb(96, 94, 90), lamps: 'spots', lit: 0.85 });
    f.pane(a0, a1, F0, H, 0, 0.2, 1.3), f.rect('stone', 0, a0, 0, H, 0.01, dark), f.rect('stone', a1, W, 0, H, 0.01, dark);
    const q = inside(k, f, F0, 0), mid = (a0 + a1) / 2, O2: [number, number] = [mid - 2.1, mid + 2.1];
    k.detail(() => {
      const n = Math.round((a1 - a0) / 1.45);
      for (let i = 0; i <= n; i++) { const u = a0 + ((a1 - a0) * i) / n; if (u > O2[0] && u < O2[1]) f.box('metal', u - 0.03, u + 0.03, 2.9, H, -0.05, 0.12, L(BLACK)); else f.box('metal', u - 0.03, u + 0.03, F0, H, -0.05, 0.12, L(BLACK)); }
      for (const y of [F0, 2.9, 5.1]) f.box('metal', a0, a1, y, y + 0.07, -0.05, 0.1, L(BLACK));
      // a wall of slats with the way to the lifts through it, a long desk, gates, seats about low tables, somebody waiting
      for (let u = a0 + 0.2; u < a1 - 0.2; u += 0.36) if (Math.abs(u - mid) > 2.6) q.box(u, u + 0.16, 0, 6.6, 7.55, 7.8, shade(rgb(92, 76, 62), 0.85 + R() * 0.3));
      for (const e of [-1.2, 0.2]) q.box(mid + e, mid + e + 1, 0, 2.2, 7.8, 7.9, rgb(150, 152, 154), 0.06);
      q.box(mid - 2.6, mid + 2.6, 2.5, 6.7, 7.6, 7.85, rgb(70, 74, 78)), q.box(mid - 1.9, mid + 1.9, 3.4, 5.6, 7.55, 7.6, rgb(84, 118, 130), 0.5);
      for (let i = 0; i < 6; i++) q.box(mid - 1.7 + i * 0.6, mid - 1.3 + i * 0.6, 3.6 + (i % 3) * 0.35, 4.3 + ((i * 5) % 4) * 0.3, 7.53, 7.55, [rgb(160, 176, 168), rgb(190, 166, 120), rgb(110, 140, 150)][i % 3], 0.5);
      for (let i = 0; i < 5; i++) q.box(mid - 2.4 + i * 1.15, mid - 2.18 + i * 1.15, 0, 1, 4.9, 6.2, rgb(150, 154, 156), 0.03), q.box(mid - 2.34 + i * 1.15, mid - 2.24 + i * 1.15, 1, 1.02, 5, 5.2, rgb(90, 160, 120), 1.2);
      const d0 = a0 + (mid - a0) * 0.3; q.box(d0, d0 + 4, 0, 1.06, 5.4, 6.1, rgb(92, 88, 82)), q.box(d0 - 0.05, d0 + 4.05, 1.06, 1.12, 5.35, 6.15, rgb(196, 190, 178)), q.who(d0 + 1, 6.6, 0.1), q.who(d0 + 2.9, 6.6, -0.2, false, 0.44, 2), q.who(d0 + 2, 4.7, 3.1, false, 0.44, 4);
      for (const c of [mid + (a1 - mid) * 0.4, mid + (a1 - mid) * 0.78]) { q.table(c, 3, 0.5, 0.42, rgb(150, 120, 88)); for (const [u, v, t] of [[-1.1, 3, 2], [1.1, 3, 3], [0, 4.1, 0]] as const) chair(q, c + u, v, t, rgb(74, 82, 84), 0.42), q.box(c + u - 0.3, c + u + 0.3, 0.3, 0.44, v - 0.3, v + 0.3, rgb(74, 82, 84)); q.who(c - 1.08, 3, 1.57, true, 0.44, Math.round(c)); }
      q.who(mid + 0.4, 3.2, 0.3, false, 0.44, 3), q.who(mid - 0.8, 4.2, 3.2, false, 0.44, 5);
      for (let u = a0 + 1.6; u < a1 - 1; u += 2.9) if (Math.abs(u - mid) > 2) q.drop(u, 4.1 + (Math.round(u) % 3) * 0.35, 3, H - F0, 0.2, rgb(255, 232, 196), 1.8);
    });
    revolver(f, mid, F0, 2.6, 0.35, 1.3, rgb(70, 72, 74)), front(f, O2[0] - 1.9, O2[0], F0, 2.97, 0, { doors: [O2[0] - 1.9], dw: 1.85, transom: 2.4, step: 2 });
    f.box('metal', O2[0], O2[1], 2.8, 2.97, -0.1, 0.5, L(rgb(70, 72, 74)), true), notice(f, O2[1] + 0.3, 1.5, 0.4, 0.6, 0.02), camera(f, O2[1] + 1.4, 4.6, 0.1);
    k.detail(() => f.box('conc', O2[0] - 1.8, O2[1] + 0.2, 0.1, 0.13, 1.6, 3.2, L(rgb(54, 54, 54))));
    if (north) {
      const c0 = W - 11.6, c1 = W - 0.4; // the café at the west end of this side
      coffee(k, f, [c0, c1, F0, 4.3], -0.06, 164, { deep: 6.5, people: 0.5, wall: rgb(124, 112, 96), wood: rgb(112, 82, 58) }), f.rect('stone', a1, W, 0, H, -0.02, dark);
      f.wall('stone', a1, W, 0, H, [{ u0: c0, u1: c1, y0: F0, y1: 4.3 }], dark, 0.02), f.pane(c0, c1, F0, 4.3, 0, 0.1, 1.15), front(f, c0, c1, F0, 4.3, 0, { doors: [c0 + 3], transom: 2.6, step: 1.4, col: rgb(60, 56, 50) });
      f.letters('gb_forest' as NameId, (c0 + c1) / 2, 4.62, 0.46, { col: rgb(196, 190, 174), side: rgb(80, 78, 72), d: 0.06, t: 0.06, day: 0.04, night: 1 });
    }
  }
  for (const f of k.faces(ring)) {
    const n = Math.max(2, Math.round(f.len / 6.72)), s = (f.len - 1.1) / n;
    for (let i = 0; i <= n; i++) { const u = i * s; f.box('stone', u, u + 1.1, 0, 7.32, -1.2, -0.1, dark, true), k.detail(() => f.box('stone', u - 0.04, u + 1.14, 0, 0.22, -1.24, -0.06, L(rgb(54, 54, 52)))); f.wash(u + 0.05, u + 1.05, 0.25, 6, -0.08, rgb(46, 42, 34)); }
    soffit(f, 1.5, f.len - 1.5, 7.3, -2.2, Math.round(f.len / 3.3), { wall: -60, r: 0.12 });
  }
  // ---- to the north a lower roof over the cars' door; before it all beds of clipped green in rough concrete, benches, posts
  const n2 = facing(k, ring, 0, -1), f = facing(k, ring, 1, 0), box = (g: Face, u0: number, u1: number, d: number, seed: number) => { g.box('conc', u0, u1, 0, 0.46, d, d + 1.1, L(rgb(150, 142, 118), 0, 0.15), true); k.detail(() => { for (let u = u0 + 0.4; u < u1 - 0.2; u += 0.62) { const p = g.xz(u, d + 0.35 + (Math.round(u * 7) % 3) * 0.2); k.shrub(p[0], 0.4, p[1], 0.4 + (Math.round(u * 5) % 3) * 0.1, seed + Math.round(u * 9)); } }); };
  n2.box('metal', 5, 16, 4.3, 4.62, 0, 3.4, L(rgb(136, 134, 126), 1.3, 0), true), soffit(n2, 5.5, 15.5, 4.3, 1.8, 5, { wall: -60 });
  for (const u of [5.5, 15.5]) { const p = n2.xz(u, 3.1); k.tube('metal', p[0], p[1], 0.1, 0, 4.3, L(STEEL), 10); }
  box(f, 1.5, 9, 2.2, 810), box(f, 25.5, 33.8, 2.2, 830), box(n2, 21, 28, 2, 850);
  k.detail(() => {
    for (const u of [10.3, 23.2]) { const g = f.part(u, u + 1.9, 2.4); for (let i = 0; i < 5; i++) g.box('conc', 0, 1.9, 0.4, 0.45, i * 0.1, i * 0.1 + 0.08, L(rgb(120, 96, 72)), true); for (const a of [0.15, 1.6]) g.box('metal', a, a + 0.1, 0, 0.4, 0, 0.5, L(rgb(70, 72, 74)), true); }
    const p = f.at(20.6, 0.1, 1.6), q = f.at(13.4, 0.1, 2.9); guest(k, p[0], p[1], p[2], 1.5, false, rgb(54, 60, 72), rgb(26, 23, 22), 0.4), guest(k, q[0], q[1], q[2], 4.4, false, rgb(100, 90, 80), rgb(26, 23, 22), 0.4);
  });
  bollards(f, [12.9, 14.6, 16.3, 18, 19.7, 21.4], 4);
  const w = facing(k, hall, 0, 1); for (let i = 0; i < 4; i++) condenser(w, 7 + i * 1.3, 0.2, 0.02, true);
  k.cap('stone', back(ring, -0.4), 0.1, L(rgb(142, 140, 134), 0.9, 0.9));
  // ---- the roof behind the crown; the name, a letter to a bay, after an amber square with a notch cut in it
  roofPlant(k, f, 6, 30, -30, -6, T - 3.2, 163, 2.8);
  const bay = (f.len - 2 * D) / Math.round((f.len - 2 * D) / 2.24), y = T - 6.5, u0 = f.len - 7.2 * bay;
  [...'한누리해상'].forEach((t, i) => f.letters({ t, f: 'extra' }, u0 + (i + 1.15) * bay, y, 1.35, { col: rgb(206, 208, 204), side: rgb(120, 122, 122), d: 0.12, t: 0.18, day: 0.03, night: 1.1 }));
  f.plate('face', [[-0.8, 0], [0.8, 0], [0.8, 1.5], [0.28, 1.5], [0.28, 0.95], [-0.28, 0.95], [-0.28, 1.5], [-0.8, 1.5]].map(([x, h]) => [u0 + x, y - 0.1 + h] as V2), 0.12, 0.3, { col: rgb(190, 132, 62), aux: [0.05, 1, 0] });
}
