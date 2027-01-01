// The bank tower at the 서대문 crossing (docs/districts/sinchon.md).
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { I } from '../../indoors';
import { bankHall, BRIGHT, camera, chamber, condenser, doors, roofUnit, inside, shut } from '../ydp/fittings';
import { DARK, G, L, STEEL } from './parts';
import { curtain, screen } from './towers';

/**
 * Twenty storeys. A skin of blue glass bent in a quarter round hangs before floors that show their edges, its lower edge a dark line
 * climbing from the second floor at the south end to the seventh at the north; two fat columns under it with the bank's board between
 * them, the banking hall behind, the offices' lobby next to it; a crown of open bars. What stands before it is from photographs of the
 * pavement in 2020 (red bricks, clipped hedges, pines, a white low wall with its rail); the plan of the ground floor is a guess.
 */
export function bankTower(k: Kit) {
  const R: V2[] = [[3694.45, -969.3], [3705.15, -974.65], [3708.05, -971.1], [3710.1, -972.75], [3713.9, -969.5], [3717.15, -966.35], [3740.15, -937.7], [3727.05, -931.5], [3725.35, -933.6], [3720, -929.3], [3721.2, -927.85], [3709.85, -922.55], [3708.35, -923.9], [3706.9, -925.3], [3705.25, -927.05], [3703.7, -928.9], [3702.7, -930.15], [3701.6, -931.65], [3700.75, -932.95], [3699.6, -934.75], [3698.55, -936.6], [3697.45, -938.85], [3696.7, -940.45], [3696.1, -941.9], [3695.1, -944.75], [3694.45, -946.9], [3694.05, -948.55], [3693.65, -950.25], [3693.45, -951.55], [3693.2, -953.15], [3692.95, -954.95], [3692.85, -956.35], [3692.75, -958.25], [3696.5, -961.25]];
  const face = (a: V2, b: V2) => { const f = new Face(k, a, b), c: V2 = [3712, -950]; return f.n[0] * (a[0] - c[0]) + f.n[1] * (a[1] - c[1]) > 0 ? f : new Face(k, b, a); };
  const H = 89.4, n = 20, h = 4.2, foot = H - n * h, col = rgb(92, 112, 124), skin = rgb(84, 110, 138), teal = L(rgb(66, 98, 100), 1.05, 0), band = L(rgb(112, 126, 130), 1.5, 0), dk = L(rgb(50, 60, 67)), n0 = R.length, Z = rng(75);
  // the skin runs from corner 11 (south) to 29; how high its edge hangs goes with the way along the wall
  const S0 = 11, S1 = 29, way: number[] = [0]; for (let i = S0; i < S1; i++) way.push(way[way.length - 1] + Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]));
  const seam = (i: number) => 8.2 + (21.8 * way[i - S0]) / way[way.length - 1], glow = rgb(40, 46, 46);
  for (let i = 0; i < n0; i++) {
    const a = R[i], b = R[(i + 1) % n0], f = face(a, b), w = f.len, on = i >= S0 && i < S1, bend = i >= S0 && i < 32, left = Math.hypot(f.a[0] - a[0], f.a[1] - a[1]) < 0.01;
    if (bend || i >= 32 || i === 0) {
      // floors with their edges in teal glass between two dark ledges, tall clear panes between
      const y1 = on ? Math.max(seam(i), seam(i + 1)) : H, m = on ? Math.max(1, Math.ceil((y1 - foot) / h)) : n, d = on ? -0.7 : 0, nu = Math.max(1, Math.round(w / 1.05));
      f.glass(0, w, foot, foot + m * h, d, { nu, nv: m, col, line: 0.03, dark: true, use: 0 });
      for (let j = 0; j <= m; j++) {
        const y = foot + j * h; if (y > H - 0.2) continue;
        f.rect('metal', 0, w, y, y + 0.8, d + 0.03, j % 4 === 2 ? L(rgb(92, 112, 112), 1.05, 0) : teal);
        for (const q of [0, 0.8]) f.box('metal', -0.02, w + 0.02, y + q - 0.05, y + q + 0.05, d, d + 0.36, dk);
        k.detail(() => { f.box('metal', 0, w, y + 2.95, y + 3.0, d, d + 0.05, dk); });
      }
      k.detail(() => { for (let u = 0; u < nu; u++) f.box('metal', (u * w) / nu - 0.02, (u * w) / nu + 0.02, foot + 0.8, Math.min(H, foot + m * h), d, d + 0.07, dk); });
      if (on) {
        const ya = seam(i), yb = seam(i + 1), hang = Math.max(ya, yb), pa = left ? ya : yb, pb = left ? yb : ya, sn = Math.max(1, Math.round(w / 1.05)), j0 = Math.ceil((hang - foot) / h), y2 = foot + j0 * h;
        f.glass(0, w, y2, H, 0.12, { nu: sn, nv: n - j0, col: skin, line: 0.014, dark: false, use: 0 });
        if (y2 > hang + 0.01) f.glass(0, w, hang, y2, 0.12, { nu: sn, nv: 1, col: skin, line: 0.014, dark: false, use: 0 });
        k.tri('glass', ...((pa < pb ? [f.at(0, pa, 0.12), f.at(w, pb, 0.12), f.at(0, hang, 0.12)] : [f.at(0, pa, 0.12), f.at(w, pb, 0.12), f.at(w, hang, 0.12)]) as [V3, V3, V3]), { col: skin, aux: [-0.02, 0.05, 0] });
        k.quad('metal', f.at(0, pa, 0.13), f.at(0, pa, -0.7), f.at(w, pb, -0.7), f.at(w, pb, 0.13), dk), k.bar('metal', f.at(0, pa, 0.14), f.at(w, pb, 0.14), 0.3, 0.22, dk);
        k.detail(() => {
          // each storey of the skin: a paler edge of slab behind it, two thin joints, now and then a sash tipped open
          for (let j = j0; j < n; j++) {
            const y = foot + j * h;
            f.rect('metal', 0, w, y + 0.3, y + 0.75, 0.128, L(j % 4 === 2 ? rgb(78, 102, 112) : rgb(66, 90, 110), w / sn, 0));
            for (const q of [0.28, 0.77]) f.rect('metal', 0, w, y + q - 0.025, y + q + 0.025, 0.135, L(rgb(52, 64, 74)));
            if (Z() < 0.07) { const u = Math.floor(Z() * sn) * (w / sn); k.quad('metal', f.at(u + 0.05, y + 1.4, 0.45), f.at(u + w / sn - 0.05, y + 1.4, 0.45), f.at(u + w / sn - 0.05, y + 2.5, 0.15), f.at(u + 0.05, y + 2.5, 0.15), L(rgb(44, 58, 68))); }
          }
        });
      }
      if (i === S1 - 1) { const u = left ? w - 0.14 : 0; f.box('metal', u, u + 0.14, seam(S1), H, -0.7, 0.16, dk); }
      if (i === S0) { const u = left ? 0 : w - 0.14; f.box('metal', u, u + 0.14, seam(S0), H, -0.7, 0.16, dk); }
      if (!bend) {
        // round the north end: clear glass over a kerb of stone, a low light on it
        f.glass(0, w, 0.5, foot - 0.5, -0.5, { nu: Math.max(1, Math.round(w / 1.6)), nv: 2, col: rgb(74, 88, 92), line: 0.04, dark: true, use: 3 }), f.box('stone', 0, w, 0, 0.5, -0.7, -0.35, L(rgb(96, 97, 96), 1.2, 0));
        f.box('metal', 0, w, foot - 0.5, foot, -0.6, 0.04, dk), f.wash(0, w, 0.5, 4, -0.48, glow);
      }
    } else {
      // back and south flank: bands of panel and glass, a stone foot with what a back has
      curtain(k, f, 0, w, foot, { n, h, pitch: 1.4, col, band: 1.5, bandLook: band });
      f.rect('stone', 0, w, 0, foot, 0, L(rgb(112, 115, 114), 1.2, 0.8));
      k.detail(() => { const q = Math.max(1, Math.round(w / 1.4)); for (let u = 0; u <= q; u++) f.box('metal', (u * w) / q - 0.025, (u * w) / q + 0.025, foot, H, 0.02, 0.1, dk); for (let j = 0; j <= n; j++) for (const s of [-0.75, 0.75]) { const y = foot + j * h + s; if (y > foot && y < H) f.box('metal', 0, w, y - 0.03, y + 0.03, 0.02, 0.12, dk); } });
    }
    f.box('metal', 0, w, H - 0.15, H + 0.35, -0.4, 0.2, band);
  }
  // ---- the foot of the bend: three straight fronts set back under it, stone piers where they meet, a level soffit over all
  const P = [R[11], R[19], R[26], R[32]], fr = P.slice(1).map((q, i) => face(P[i], q)), back = -1.9, sof = foot - 0.02, stn = L(rgb(118, 119, 117), 1.2, 0.8), frame = L(rgb(66, 72, 76));
  k.cap('metal', [...R.slice(11, 33), ...[...fr].reverse().flatMap((f) => [f.xz(0, back - 1), f.xz(f.len, back - 1)])], sof, L(rgb(150, 154, 154), 1.5, 1.5), true);
  for (let i = S0; i < 32; i++) face(R[i], R[i + 1]).box('metal', 0, Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]), foot - 0.45, foot, i < S1 ? -0.75 : -0.1, i < S1 ? -0.6 : 0.05, dk);
  const ends = fr.map((f) => [1.8, f.len - 1.8] as V2), top = 4.3;
  fr.forEach((f, i) => {
    const [a, b] = ends[i], w = b - a, m = (a + b) / 2, d = back, g: RGB = rgb(168, 166, 160);
    f.rect('stone', -0.3, a, 0, foot, d, stn), f.rect('stone', b, f.len + 0.3, 0, foot, d, stn), f.box('metal', a, b, top, foot, d - 0.1, d + 0.14, L(rgb(60, 68, 72), 1.5, 0));
    k.cap('stone', [f.xz(-0.4, d), f.xz(f.len + 0.4, d), f.xz(f.len + 0.4, 1.6), f.xz(-0.4, 1.6)], 0.14, L(g, 0.9, 0.6)), f.box('stone', -0.4, f.len + 0.4, 0, 0.14, 1.5, 1.6, L(shade(g, 0.9), 1.2, 0)), f.box('stone', -0.4, f.len + 0.4, 0, 0.07, 1.6, 1.95, L(shade(g, 0.85), 1.2, 0));
    const s = w / Math.round(w / 1.45), N = Math.round(w / 1.45), c = Math.floor(N / 2) - 1, D0 = a + c * s, D1 = a + (c + 2) * s;
    if (i === 0) {
      bankHall(k, f, a, b, 0.15, top, d - 0.05, { deep: 9, col: rgb(44, 82, 72), name: 'sd_bank', atm: 4.2, right: true, seed: 19 });
      doors(f, b - 2 * s + 0.04, b - 0.04, 0.17, 2.6, d + 0.02);
    } else {
      const q = inside(k, f, 0.15, d - 0.05, 90 + i), dark = rgb(40, 40, 42), H2 = top - 0.15;
      chamber(k, f, a, b, 0.15, top, d - 0.05, 9, i === 1 ? { floor: rgb(164, 160, 150), wall: rgb(176, 168, 154), ceil: rgb(206, 205, 200), lamps: 'spots' } : { floor: rgb(128, 98, 70), wall: rgb(150, 138, 120), ceil: rgb(70, 68, 66), lamps: 'spots' });
      k.detail(() => {
        if (i === 1) {
          // the offices' lobby: a slab of stone with the desk before it, gates, lifts, somebody waiting
          q.box(m - 4, m - 0.4, 0, H2 - 0.5, 6.6, 6.8, rgb(92, 104, 108)), q.box(m - 4.1, m - 0.3, H2 - 0.5, H2 - 0.44, 6.4, 6.6, rgb(255, 232, 190), 1.3), q.box(m - 3.6, m - 0.8, 0, 1.06, 4.7, 5.3, rgb(74, 66, 60)), q.box(m - 3.7, m - 0.7, 1.06, 1.11, 4.6, 5.45, rgb(206, 203, 196)), q.who(m - 2.2, 6, false, 0.1), q.box(m - 1.7, m - 1.2, 1.12, 1.44, 5.15, 5.19, dark);
          f.letters('sd_bank', m - 2.2, 2.55, 0.42, { col: rgb(226, 226, 220), d: d - 6.62, t: 0.04, m: 'inn', ms: 'inn', day: 0.7, night: 6.5 });
          for (let j = 0; j < 4; j++) { const u = m + 0.9 + j * 1.05; q.box(u - 0.09, u + 0.09, 0, 1, 4.6, 6, rgb(178, 182, 184)), q.box(u - 0.03, u + 0.03, 0.86, 0.9, 4.58, 4.6, rgb(120, 200, 150), 1.5); if (j < 3) q.box(u + 0.12, u + 0.5, 0.2, 0.95, 5.2, 5.22, rgb(150, 176, 182), 0.15), q.box(u + 0.55, u + 0.93, 0.2, 0.95, 5.2, 5.22, rgb(150, 176, 182), 0.15); }
          for (let j = 0; j < 2; j++) { const u = m + 1.2 + j * 1.8; q.box(u, u + 1.3, 0, 2.5, 8.88, 8.97, rgb(140, 138, 132)), q.box(u + 0.1, u + 1.2, 0, 2.38, 8.84, 8.88, rgb(184, 184, 180)), q.box(u + 0.64, u + 0.66, 0, 2.38, 8.82, 8.84, dark), q.box(u + 0.45, u + 0.85, 2.62, 2.78, 8.86, 8.95, rgb(206, 120, 70), 1.4); }
          q.who(m + 1.5, 3.6, false, 3), q.who(m + 3.2, 7.4, false, 3.2), q.who(m - 0.2, 2, false, 0.4), q.who(a + 1, 3.1, false, 1.2);
          for (const u of [a + 0.5, b - 0.5]) { const p = q.at(u, 0, 1); k.tube('inn', p[0], p[2], 0.28, 0.15, 0.75, I(rgb(70, 70, 70), 1), 14), k.shrub(p[0], 0.72, p[2], 0.72, 410 + Math.round(u)); }
        } else {
          // a staff café: a counter with its machine and lit board, small tables, people
          q.box(a + 0.3, a + 4.2, 0, 1.05, 5.8, 6.4, rgb(112, 82, 58)), q.box(a + 0.2, a + 4.3, 1.05, 1.1, 5.7, 6.5, rgb(204, 200, 190)), q.box(a + 0.3, a + 4.2, 2.3, 3, 8.7, 8.8, dark), q.box(a + 0.5, a + 4, 2.4, 2.9, 8.67, 8.7, rgb(214, 206, 186), 0.9); for (let j = 0; j < 3; j++) q.box(a + 0.7 + j * 1.15, a + 1.5 + j * 1.15, 2.5, 2.54, 8.65, 8.67, rgb(90, 70, 52), 0.3), q.box(a + 0.7 + j * 1.15, a + 1.3 + j * 1.15, 2.66, 2.7, 8.65, 8.67, rgb(90, 70, 52), 0.3);
          q.box(a + 2.6, a + 3.5, 1.1, 1.6, 6, 6.4, rgb(180, 184, 186)), q.box(a + 0.5, a + 1.5, 1.1, 1.42, 5.8, 6.3, rgb(190, 206, 206), 0.4), q.who(a + 1.9, 7.1, false, 0), q.who(a + 1.7, 4.9, false, 3.1);
          for (const [u, v] of [[m + 0.4, 2], [m + 2.9, 2.2], [m + 1.6, 4.6], [b - 0.9, 5.6]]) { const p = q.at(u, 0, v); k.tube('inn', p[0], p[2], 0.36, 0.85, 0.89, I(rgb(196, 186, 168), v), 16), k.tube('inn', p[0], p[2], 0.03, 0.15, 0.85, I(dark, v), 8); for (const e of [-0.62, 0.62]) { q.box(u + e - 0.2, u + e + 0.2, 0.42, 0.46, v - 0.2, v + 0.2, rgb(70, 60, 52)), q.box(u + e - 0.02, u + e + 0.02, 0, 0.42, v - 0.02, v + 0.02, dark); if (Z() < 0.6) q.who(u + e, v, true, e < 0 ? -1.57 : 1.57); } q.bar([u, H2, v], [u, 2.5, v], 0.012, dark), q.box(u - 0.13, u + 0.13, 2.3, 2.5, v - 0.13, v + 0.13, rgb(255, 214, 150), 1.6); }
        }
      });
      doors(f, D0 + 0.04, D1 - 0.04, 0.17, 2.6, d + 0.02);
    }
    f.pane(a, b, 0.15, top, d, 0.16, 1.2);
    for (let j = 0; j <= N; j++) f.box('metal', a + j * s - 0.035, a + j * s + 0.035, 0.14, top, d - 0.05, d + 0.12, frame);
    for (const y of [0.14, 2.62, top - 0.06]) f.box('metal', a, b, y, y + 0.06, d - 0.05, d + 0.11, frame);
    k.detail(() => {
      f.rect('face', a, b, 1.42, 1.5, d + 0.006, G(rgb(186, 190, 188), 0.05, 0.12));
      for (let u = 1; u < f.len; u += 1.9) k.quad('lamp', f.at(u - 0.11, sof - 0.01, -1.1), f.at(u + 0.11, sof - 0.01, -1.1), f.at(u + 0.11, sof - 0.01, -0.88), f.at(u - 0.11, sof - 0.01, -0.88), L(rgb(255, 240, 214)));
      for (const u of [a - 0.9, b + 0.9]) f.box('metal', u - 0.09, u + 0.09, 2.5, 2.9, d, d + 0.13, L(DARK), true), f.wash(u - 0.6, u + 0.6, 2.9, 5, d + 0.012, rgb(74, 66, 52)), f.wash(u - 0.6, u + 0.6, 2.5, 0.3, d + 0.012, rgb(74, 66, 52));
      f.box('metal', b + 0.35, b + 1.35, 1.25, 1.85, d, d + 0.04, L(rgb(96, 100, 102)));
    });
    camera(f, a - 0.4, 4.6, d);
  });
  // ---- two fat columns up to the skin's edge, the bank's board between them
  const C = [14, 19].map((i) => { const f = face(R[i], R[i + 1]); return { p: f.xz(f.len / 2, -0.28), y: (seam(i) + seam(i + 1)) / 2 }; }), cl = L(rgb(146, 150, 150), 0, 3.2);
  for (const c of C) { k.tube('metal', c.p[0], c.p[1], 0.62, 0.1, c.y, cl, 24), k.tube('stone', c.p[0], c.p[1], 0.74, 0, 0.3, L(rgb(104, 106, 105)), 24); k.detail(() => { for (let y = 3.3; y < c.y; y += 3.2) k.tube('metal', c.p[0], c.p[1], 0.628, y, y + 0.04, L(rgb(84, 88, 90)), 24); }); }
  for (const i of [23, 27, 31]) { const f = face(R[i], R[i + 1]), p = f.xz(f.len / 2, -0.35); k.tube('metal', p[0], p[1], 0.45, 0.1, foot, cl, 18); }
  {
    const s = face(C[0].p, C[1].p), a = 0.62, b = s.len - 0.62, m = s.len / 2, bd = L(rgb(40, 58, 62), 1.6, 0);
    s.box('metal', a, b, 4.5, 6.2, -0.3, 0.75, bd, true), s.box('metal', a - 0.05, b + 0.05, 6.2, 6.3, -0.3, 0.85, L(rgb(120, 126, 128)), true);
    s.letters('sd_bank', m + 0.5, 4.98, 0.82, { col: rgb(216, 216, 210), side: rgb(90, 96, 98), d: 0.76, t: 0.12, day: 0.05, night: 1.15 });
    // its mark: a seed in a round field
    const r = (q: number, u: number, y: number, e = 1): V2[] => Array.from({ length: 20 }, (_, i) => [u + Math.cos(i * 0.3142) * q * e, y + Math.sin(i * 0.3142) * q]);
    s.plate('face', r(0.5, m - 2.75, 5.36), 0.76, 0.84, G(rgb(186, 140, 62), 0.04, 0.9)), s.plate('face', r(0.3, m - 2.75, 5.36, 0.55), 0.84, 0.88, G(rgb(216, 212, 200), 0.04, 1));
    k.detail(() => { for (let u = a + 0.6; u < b; u += 1.5) k.quad('lamp', s.at(u, 4.49, 0.1), s.at(u + 0.25, 4.49, 0.1), s.at(u + 0.25, 4.49, 0.35), s.at(u, 4.49, 0.35), L(rgb(255, 240, 214))); });
  }
  // ---- the back: a goods door and a shutter, a way out with its lid, louvres, condensers, a standpipe, cameras
  {
    const f = face(R[5], R[6]), g = face(R[10], R[11]);
    f.box('metal', 3, 8, 0, 3.6, -0.02, 0.03, dk), shut(f, 3.1, 7.9, 0.05, 3.5, 0.03, rgb(132, 138, 140), 12), f.box('metal', 2.6, 8.4, 3.9, 4.05, 0, 1.6, L(rgb(108, 114, 116)), true);
    k.detail(() => {
      for (const [q, u] of [[f, 11], [f, 30], [g, 6]] as [Face, number][]) q.box('metal', u, u + 1.1, 0.12, 2.3, 0, 0.06, L(rgb(92, 98, 100))), q.box('metal', u + 0.92, u + 1, 1.05, 1.18, 0.06, 0.13, L(BRIGHT)), q.box('conc', u - 0.2, u + 1.3, 0, 0.12, 0, 1, L(rgb(138, 136, 130))), q.box('metal', u - 0.25, u + 1.35, 2.6, 2.68, 0, 0.9, L(rgb(108, 114, 116)), true), q.box('lamp', u + 0.3, u + 0.8, 2.45, 2.52, 0, 0.1, L(rgb(240, 236, 220)));
      for (const u of [14, 17.2, 20.4, 23.6]) { f.box('metal', u, u + 2.6, 2.6, 4.6, 0, 0.06, L(rgb(84, 90, 93))); for (let y = 2.68; y < 4.55; y += 0.16) f.box('metal', u + 0.06, u + 2.54, y, y + 0.05, 0.06, 0.13, L(rgb(118, 124, 126))); }
      f.box('metal', 9.3, 10, 0.5, 1, 0, 0.1, L(STEEL)); for (const e of [9.48, 9.82]) f.box('metal', e - 0.06, e + 0.06, 0.66, 0.78, 0.1, 0.22, L(rgb(134, 58, 46)));
      for (let i = 0; i < 2; i++) f.box('metal', 1 + i * 0.8, 1.6 + i * 0.8, 0, 1.15, 0.3, 0.95, L([rgb(70, 92, 78), rgb(84, 88, 92)][i]), true), f.box('metal', 0.95 + i * 0.8, 1.65 + i * 0.8, 1.15, 1.22, 0.28, 1, L(rgb(54, 60, 62)), true);
    });
    for (const u of [26.4, 27.7]) condenser(f, u, 0.15, 0, true); camera(f, 9, 4.3), camera(g, 3, 4.3);
  }
  // ---- the crown: open bars over the roof, machines behind them, a mast
  k.cap('conc', R, H + 0.1, L(rgb(108, 112, 111), 3, 3));
  const bars = L(rgb(160, 172, 175));
  screen(k, [R[6], R[0], R[33]], H + 0.3, H + 9.4, 6, 1.9, bars), screen(k, [R[0], R[1], R[5], R[6]], H + 0.3, H + 9.4, 6, 1.9, bars), screen(k, [R[33], ...R.slice(11, 33).reverse()], H + 0.3, H + 5.6, 3, 1.9, bars);
  k.box('metal', 3714, H, -950, 9, 6, 9, 0.68, L(rgb(112, 125, 132), 1.5, 2));
  k.detail(() => {
    const q = face(R[11], R[32]), y = H + 0.1;
    for (let i = 0; i < 4; i++) { const p: V2 = [3706 + (i % 2) * 3.6, -937 - Math.floor(i / 2) * 3.6]; k.box('metal', p[0], y, p[1], 1.5, 2.6, 1.5, 0.68, L(rgb(152, 158, 158), 0.14, 0), true), k.tube('metal', p[0], p[1], 1.1, y + 2.6, y + 3.1, L(rgb(110, 116, 118)), 18); }
    for (let i = 0; i < 6; i++) roofUnit(q, 9 + i * 1.5, y, -9);
    k.tube('metal', 3714, -950, 0.1, H + 6, H + 15, L(rgb(186, 188, 186)), 8); for (const [dx, dy] of [[0.8, 10], [-0.8, 11.4], [0, 12.6]]) k.bar('metal', [3714 - dx, H + dy, -950], [3714 + dx, H + dy, -950], 0.05, 0.05, L(STEEL));
    for (let i = S0; i < 32; i += 2) { const f = face(R[i], R[i + 1]), p = f.xz(f.len / 2, -1.4); k.bar('metal', [p[0], y, p[1]], [...f.at(f.len / 2, H + 4, -0.1)] as V3, 0.1, 0.1, bars); }
    k.box('lamp', R[0][0], H + 9.5, R[0][1], 0.14, 0.3, 0.14, 0, L(rgb(200, 60, 44)));
  });
  const q = face(R[16], R[24]);
  q.letters('sd_bank', q.len / 2 + 0.8, H + 1.0, 2.3, { col: rgb(206, 208, 204), side: rgb(110, 116, 118), d: 1.7, t: 0.3, day: 0.03, night: 1.2 });
  q.plate('face', Array.from({ length: 20 }, (_, i) => [q.len / 2 - 5.4 + Math.cos(i * 0.3142) * 1.2, H + 2.1 + Math.sin(i * 0.3142) * 1.2] as V2), 1.7, 1.95, G(rgb(186, 140, 62), 0.03, 1));
  // ---- before it: red bricks, clipped hedges behind a kerb of little logs, pines, a white low wall with its rail, flags, a pylon
  {
    const brick = L(rgb(126, 84, 68), 0.2, 0.1, 0.5);
    for (const f of fr) k.cap('brick', [f.xz(-0.7, 1.95), f.xz(f.len + 0.7, 1.95), f.xz(f.len + 1.9, 6.4), f.xz(-1.9, 6.4)], 0.03, brick);
    k.detail(() => {
      const hedge = (f: Face, a: number, b: number, d: number, seed: number) => {
        f.box('conc', a - 0.1, b + 0.1, 0, 0.18, d - 0.62, d + 0.62, L(rgb(70, 58, 48)));
        for (let u = a; u < b; u += 0.16) { const p = f.xz(u, d + 0.66); k.tube('conc', p[0], p[1], 0.07, 0, 0.26 + (Math.round(u * 50) % 3) * 0.015, L(rgb(132, 120, 104)), 6); }
        for (let u = a + 0.25, i = 0; u < b; u += 0.5, i++) for (const e of [-0.28, 0.28]) { const p = f.xz(u, d + e); k.shrub(p[0], 0.15, p[1], 0.52, seed + i * 2 + (e > 0 ? 1 : 0)); }
      };
      hedge(fr[1], 0.4, 4.6, 4.2, 900), hedge(fr[1], 10.6, 14, 4.2, 940), hedge(fr[2], 0.8, 4.2, 4.2, 970);
      for (const [f, u, d, t] of [[fr[0], 1, 4.6, 8.4], [fr[0], -2.6, 2.4, 7.6], [fr[0], -5, 4.4, 9], [fr[1], 2.4, 4.2, 7.2], [fr[1], 12.4, 4.2, 7.8], [fr[2], 2.4, 4.2, 7]] as [Face, number, number, number][]) { const p = f.xz(f === fr[0] ? f.len - u : u, d); k.pine(p[0], 0, p[1], t, 60 + Math.round(u * 3)); }
      // the low wall at the south end
      const e = fr[0], W = new Face(k, e.xz(e.len + 1, 1.2), e.xz(e.len + 8, 0.2));
      W.box('stone', 0, W.len, 0, 0.9, -0.3, 0, L(rgb(178, 177, 172), 1.5, 0)), W.box('stone', -0.05, W.len + 0.05, 0.9, 0.97, -0.34, 0.04, L(rgb(166, 165, 160), 1.5, 0));
      for (let u = 0.2; u < W.len; u += 1.3) { const p = W.xz(u, -0.15); k.tube('metal', p[0], p[1], 0.022, 0.97, 1.75, L(STEEL), 8); } for (const y of [1.25, 1.5, 1.75]) W.wire('metal', [[0.2, y, -0.15], [W.len - 0.1, y, -0.15]], 0.035, L(STEEL));
      for (let i = 0; i < 7; i++) { const p = W.xz(0.6 + i, 0.45); k.shrub(p[0], 0, p[1], 0.48, 1000 + i); }
      // flags on two poles, a pylon with the name, bollards, two benches
      for (const [i, c] of [rgb(44, 82, 72), rgb(200, 202, 198)].entries()) { const p = fr[1].xz(6.6 + i * 1.7, 5.4); k.tube('stone', p[0], p[1], 0.3, 0, 0.3, L(rgb(130, 130, 127)), 14), k.tube('metal', p[0], p[1], 0.055, 0.3, 9.4, L(rgb(176, 179, 180)), 10); const g = new Face(k, p, [p[0] + 0.9, p[1] + 0.5]); for (let j = 0; j < 5; j++) { const v = (u: number, y: number): V3 => g.at(u, y - u * 0.35, Math.sin(u * 5) * 0.08); k.quad('metal', v(j * 0.3, 8.2), v(j * 0.3 + 0.3, 8.2), v(j * 0.3 + 0.3, 9.25), v(j * 0.3, 9.25), L(c)); } }
      const s = fr[0].part(7.4, 8.6, 5.6); s.box('metal', 0, 1.2, 0, 3.3, -0.16, 0.16, L(rgb(58, 72, 76), 0, 1.1)), s.letters('sd_bank', 0.6, 2.6, 0.24, { col: rgb(216, 216, 210), d: 0.17, t: 0.02, day: 0.05, night: 0.9 }); for (let i = 0; i < 4; i++) s.box('metal', 0.2, 1 - (i % 2) * 0.2, 1 + i * 0.24, 1.06 + i * 0.24, 0.16, 0.17, L(rgb(160, 164, 164)));
      for (const f of fr) for (let u = 0.8; u < f.len; u += 2.4) { const p = f.xz(u, 6.2); k.tube('stone', p[0], p[1], 0.11, 0, 0.72, L(rgb(124, 124, 121)), 12), k.tube('metal', p[0], p[1], 0.114, 0.55, 0.62, L(rgb(180, 176, 150)), 12); }
      for (const u of [5.6, 8.8]) { const g = fr[1]; g.box('conc', u, u + 1.6, 0.4, 0.47, 3.1, 3.55, L(rgb(110, 84, 62))); for (const e2 of [0.15, 1.37]) g.box('metal', u + e2, u + e2 + 0.08, 0, 0.4, 3.15, 3.5, L(rgb(60, 62, 64))); }
    });
  }
}
