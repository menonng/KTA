// The green glass office of 충정로 and its hall of clear glass (docs/districts/sinchon.md).
import { Face, outward, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { bankHall, BRIGHT, camera, doors, roofUnit, drain, shut } from '../ydp/fittings';
import { along, face, span } from './avenue';
import { DARK, L, roofGear, STEEL } from './parts';
import { grid } from './towers';

/** The green glass house: white bands along the lane, four kinds of glass to the avenue, a clear hall and a folded canopy at the corner. */
export function greenGlass(k: Kit) {
  /** What the plain sides have at the ground: louvres, doors with a lid, a shutter, pipes, condensers, a camera. */
  const rear = (f: Face, u0: number, u1: number) => {
    if (u1 - u0 < 4) return;
    drain(f, u0 + 0.2, 0.1, y0, 0.03, rgb(120, 126, 128), 0.055), camera(f, u1 - 0.3, 4.4);
    for (let u = u0 + 1, i = 0; u + 3.6 < u1; u += 4.8, i++) {
      if (i % 4 === 2) { shut(f, u, u + 3.2, 0.05, 3, 0.02, rgb(122, 128, 130), 30 + i), f.box('metal', u - 0.2, u + 3.4, 3.3, 3.42, 0, 0.9, L(rgb(108, 114, 116)), true); continue; }
      k.detail(() => {
        if (i % 4 === 1) f.box('metal', u, u + 1.1, 0.12, 2.35, 0, 0.06, L(rgb(92, 98, 100))), f.box('metal', u + 0.92, u + 1, 1.05, 1.18, 0.06, 0.13, L(BRIGHT)), f.box('conc', u - 0.2, u + 1.3, 0, 0.12, 0, 1, L(rgb(134, 132, 126))), f.box('metal', u - 0.2, u + 1.3, 2.6, 2.67, 0, 0.9, L(rgb(108, 114, 116)), true), f.box('lamp', u + 0.3, u + 0.8, 2.44, 2.52, 0, 0.1, L(rgb(240, 236, 220)));
        else { f.box('metal', u, u + 2.8, 3, 4.8, 0, 0.06, L(rgb(58, 63, 65))); for (let y = 3.08; y < 4.75; y += 0.18) f.box('metal', u + 0.06, u + 2.74, y, y + 0.05, 0.06, 0.13, L(rgb(116, 122, 124))); }
      });
      if (i % 4 === 3) roofUnit(f, u + 0.4, 0.12, 0), roofUnit(f, u + 1.9, 0.12, 0);
    }
  };
  const c13: V2 = [3558, -753.7], c8: V2 = [3546.45, -726.05], c7: V2 = [3570.1, -713.05], c5: V2 = [3591.2, -704.65], c0: V2 = [3596.6, -721.2], c17: V2 = [3602.85, -732.8], C: V2 = [3575, -730];
  const out = new Face(k, c13, c8), fr = out.n[0] < 0 ? out : new Face(k, c8, c13), n0 = fr.n, back = (p: V2, d: number): V2 => [p[0] - n0[0] * d, p[1] - n0[1] * d];
  const p13 = back(c13, 3.2), p8 = back(c8, 3.2), y0 = 10.8, h = 3.76, n = 14, H = y0 + n * h, teal = rgb(92, 128, 130), sea = rgb(120, 150, 138), white = L(rgb(196, 199, 202), 1.5, 0), mul = L(rgb(150, 164, 162));
  const front = face(k, p13, p8, C), M = along(front, p13), w = front.len;
  const seg = (a: number, b: number) => span(M, a, b);
  // teal glass, a dark slit, white panels with louvred windows, glass behind close rails, an edge of green
  { const [a, b] = seg(0, 11.8); front.glass(a, b, y0, H, 0, { nu: 9, nv: n * 3, col: teal, line: 0.035, dark: false, use: 0 }); for (let j = 0; j <= n; j++) front.box('metal', a, b, y0 + j * h - 0.05, y0 + j * h + 0.05, 0, 0.07, mul); }
  { const [a, b] = seg(11.8, 13.4); front.reveal('metal', { u0: a, u1: b, y0, y1: H }, 0.6, L(rgb(84, 98, 98))); front.glass(a, b, y0, H, -0.55, { nu: 1, nv: n, col: rgb(60, 84, 84), line: 0.03, dark: true, use: 0 }); }
  { const [a, b] = seg(13.4, 17); grid(k, front, { u0: a, u1: b, y0, n, h, cols: [(a + b) / 2], w: 2.6, lo: 1.2, hi: 2.9, m: 'metal', look: white, shut: (_, j) => (j % 3 === 2 ? undefined : rgb(74, 84, 86)), col: rgb(104, 118, 116) }); }
  {
    const [a, b] = seg(17, w - 1.4);
    front.glass(a, b, y0, H, 0, { nu: 8, nv: n * 2, col: rgb(104, 122, 134), line: 0.03, dark: true, use: 0 });
    for (let j = 0; j < n; j++) { front.box('metal', a, b, y0 + j * h - 0.1, y0 + j * h + 0.55, 0, 0.12, white); for (const q of [1.5, 2.1, 2.7]) front.box('metal', a, b, y0 + j * h + q, y0 + j * h + q + 0.08, 0.1, 0.42, mul); }
    k.detail(() => { for (let u = a; u <= b + 0.01; u += (b - a) / 8) front.box('metal', u - 0.04, u + 0.04, y0, H, 0, 0.4, mul); });
  }
  { const [a, b] = seg(w - 1.4, w); front.glass(a, b, y0, H, 0.02, { nu: 1, nv: n * 2, col: sea, line: 0.04, dark: false, use: 0 }); }
  // the lane side: white bands and teal ones; the far sides the same, plainer
  const lane = face(k, p13, c17, C), rest = [[c17, c0], [c0, c5], [c5, c7], [c7, p8]].map(([a, b]) => face(k, a as V2, b as V2, C));
  for (const f of [lane, ...rest]) {
    const m = f === lane ? along(f, p13) : (v: number) => v, q0 = f === lane ? 3.2 : 0, [a, b] = span(m, q0, f.len);
    if (q0) { const [p, q] = span(m, 0, q0); f.glass(p, q, y0, H, 0, { nu: 2, nv: n * 3, col: teal, line: 0.035, dark: false, use: 0 }); }
    f.glass(a, b, y0, H, 0, { nu: Math.round((b - a) / 1.5), nv: n, col: teal, line: 0.03, dark: false, use: 0 });
    for (let j = 0; j < n; j++) f.box('metal', a, b, y0 + j * h - 0.1, y0 + j * h + 1.45, 0, 0.06, white);
    if (f === lane) {
      // under the bands: a colonnade, dark stone further in
      const [p, q] = span(m, 12, f.len);
      f.rect('stone', p, q, 0, y0, 0, L(rgb(72, 76, 78), 1.2, 0.6));
      const [s, t] = span(m, 3, 11.8);
      // the bank's branch behind the piers: its hall, glass to the soffit, doors, a board
      const gd = -2, hd = 4.4, st = Math.min(s, t), en = Math.max(s, t), mid = (st + en) / 2, pl = L(rgb(120, 130, 130));
      f.rect('stone', ...span(m, 0, 3), 0, y0, 0, L(rgb(92, 96, 96), 1.2, 0.6)), f.glass(st, en, hd + 0.4, y0, gd, { nu: 6, nv: 3, col: rgb(92, 108, 106), line: 0.03, dark: false, use: 0 }), f.box('metal', st, en, hd, hd + 0.4, gd - 0.1, gd + 0.1, pl);
      bankHall(k, f, st, en, 0.15, hd, gd, { deep: 6.5, col: rgb(44, 82, 72), name: 'sd_bank', atm: 2.9, seed: 27 }), f.pane(st, en, 0.15, hd, gd, 0.16, 1.2);
      for (let i = 0; i <= 6; i++) { const u = st + ((en - st) * i) / 6; f.box('metal', u - 0.03, u + 0.03, 0.15, y0, gd - 0.05, gd + 0.1, pl); } for (const y of [0.15, 2.6]) f.box('metal', st, en, y, y + 0.06, gd - 0.05, gd + 0.09, pl);
      const dw = (en - st) / 6; doors(f, mid + dw + 0.04, mid + 3 * dw - 0.04, 0.17, 2.6, gd + 0.02), f.box('stone', st, en, 0, 0.15, gd, 0.3, L(rgb(140, 139, 134), 1, 0));
      f.box('metal', mid - 2, mid + 2, hd + 0.5, hd + 1.3, gd + 0.1, gd + 0.3, L(rgb(40, 58, 62)), true), f.letters('sd_bank', mid, hd + 0.64, 0.5, { col: rgb(214, 214, 208), d: gd + 0.31, t: 0.06, day: 0.04, night: 1.15 });
      for (const u of [st - 0.35, mid, en + 0.35]) { const c = f.xz(u, -0.4); k.tube('stone', c[0], c[1], 0.36, 0, y0, L(rgb(150, 153, 152), 0, 1.5), 18); }
      for (const u of [st - 0.02, en + 0.02]) k.quad('stone', f.at(u, 0, 0), f.at(u, 0, gd), f.at(u, y0, gd), f.at(u, y0, 0), L(rgb(92, 96, 96), 1.2, 0.6)), k.quad('stone', f.at(u, 0, gd), f.at(u, 0, 0), f.at(u, y0, 0), f.at(u, y0, gd), L(rgb(92, 96, 96), 1.2, 0.6));
      k.detail(() => { for (let u = st + 0.7; u < en; u += 1.6) k.quad('lamp', f.at(u, y0 - 0.01, -1.2), f.at(u + 0.25, y0 - 0.01, -1.2), f.at(u + 0.25, y0 - 0.01, -0.95), f.at(u, y0 - 0.01, -0.95), L(rgb(255, 240, 214))); for (const u of [p + 1, q - 2]) f.wash(u - 0.6, u + 0.6, 2.8, 6, 0.012, rgb(70, 64, 52)), f.box('metal', u - 0.09, u + 0.09, 2.45, 2.8, 0, 0.13, L(DARK), true); });
      rear(f, p + 2, q - 1);
      k.quad('metal', f.at(s, y0, 0), f.at(t, y0, 0), f.at(t, y0, -2), f.at(s, y0, -2), white);
    } else f.rect('stone', 0, f.len, 0, y0, 0, L(rgb(92, 96, 96), 1.2, 0.6)), rear(f, 1, f.len - 1);
  }
  const ring = outward([p13, p8, c7, c5, c0, c17]);
  k.roof('metal', ring, H + 0.9, 0.9, 0.3, white, L(rgb(124, 128, 126)));
  for (const f of k.faces(ring)) f.rect('metal', 0, f.len, H, H + 0.9, 0, white);
  plant(k, [[3566, -740], [3578, -734], [3590, -716], [3568, -722]], H, 17);
  // the hall before the tower: clear glass on thin mullions, shops behind, lit names hung inside
  const F = along(fr, c13), hall = [4.6, 21.2] as const, top = 10.4, [ha, hb] = span(F, ...hall);
  fr.glass(ha, hb, 4.6, top, 0, { nu: 8, nv: 2, col: rgb(112, 128, 122), line: 0.018, dark: false, use: 3 });
  const wd = (hb - ha) / 4;
  for (let i = 0; i < 4; i++) fitOut(k, fr, ha + i * wd + 0.05, ha + (i + 1) * wd - 0.05, 0.1, 4.6, -0.02, [(['shoes', 'cafe', 'lobby', 'beauty'] as const)[i]], 31 + i, rgb(190, 188, 178));
  fr.box('metal', ha, hb, top - 0.2, top + 0.15, -3.2, 0.12, mul);
  fr.box('metal', ha, hb, 4.5, 4.75, -0.1, 0.06, mul);
  k.detail(() => { for (let i = 0; i <= 8; i++) { const u = ha + ((hb - ha) * i) / 8; fr.box('metal', u - 0.05, u + 0.05, 0, top, -0.05, 0.1, L(rgb(110, 122, 120))); } });
  for (const s of [ha, hb]) { const a = fr.xz(s, 0), b = fr.xz(s, -3.2), g = face(k, a, b, fr.xz((ha + hb) / 2, -1.6)); g.glass(0, g.len, 0.1, top, 0, { nu: 2, nv: 3, col: rgb(112, 128, 122), line: 0.03, dark: false, use: 3 }); }
  fr.letters('cj_ginseng' as never, (ha + hb) / 2 - wd * 0.6, 4.95, 0.5, { col: rgb(196, 176, 122), d: 0.1, t: 0.06, day: 0.05, night: 1 });
  fr.letters('cj_cafe2' as never, (ha + hb) / 2 + wd * 1.1, 4.95, 0.45, { col: rgb(150, 62, 58), d: 0.1, t: 0.06, day: 0.05, night: 1.1 });
  // right of it a flat canopy of slats on one post
  { const [a, b] = span(F, 21.2, fr.len); fr.box('metal', a, b, 8.3, 8.75, -3, 0.3, L(rgb(170, 172, 172)), true); const [p, q] = span(F, 21.4, fr.len - 0.2); for (let i = 0; i < 6; i++) fr.box('metal', p + ((q - p) * i) / 6, p + ((q - p) * i) / 6 + 0.35, 8.05, 8.3, -2.6, 0.1, L(rgb(70, 74, 74)), true); const c = fr.xz((a + b) / 2 + 2, -0.3); k.tube('metal', c[0], c[1], 0.16, 0, 8.3, L(rgb(180, 182, 182)), 10); front.glass(...seg(22, w), 0.2, y0, 0, { nu: 6, nv: 4, col: rgb(104, 122, 120), line: 0.025, dark: false, use: 3 }); }
  // the folded canopy at the corner: a white edge, dark under it, on a square white pillar
  {
    const u0 = Math.min(F(0), F(4.6)), u1 = Math.max(F(0), F(4.6)), a = fr.at(u0 - (F(0) < F(1) ? 1.4 : 0), 9.4, 0.7), b = fr.at(u1 + (F(0) < F(1) ? 0 : 1.4), 9.4, 0.7), c = lane.at(along(lane, p13)(6.5), 7.2, 1.2), d = fr.at((u0 + u1) / 2, 9.4, -3), drop = (p: V3): V3 => [p[0], p[1] - 0.75, p[2]];
    const under = L(rgb(52, 62, 60));
    for (const [p, q, s] of [[a, b, d], [F(0) < F(1) ? a : b, d, c]] as [V3, V3, V3][]) { k.tri('metal', p, q, s, white); k.tri('metal', q, p, s, white); k.tri('metal', drop(p), drop(q), drop(s), under); k.tri('metal', drop(q), drop(p), drop(s), under); }
    const corner = F(0) < F(1) ? a : b;
    for (const [p, q] of [[a, b], [corner, c]] as [V3, V3][]) { k.quad('metal', drop(p), drop(q), q, p, white); k.quad('metal', drop(q), drop(p), p, q, white); }
    const pil = fr.xz(F(1.0), -0.8);
    k.box('metal', pil[0], 0, pil[1], 0.55, 8.7, 0.55, Math.atan2(-fr.t[1], fr.t[0]), white);
    fr.letters('sd_bank' as never, (u0 + u1) / 2, 8.8, 0.45, { col: rgb(58, 74, 104), d: 0.72, t: 0.1, day: 0.03, night: 1 });
  }
  // ---- sashes tipped open here and there, and behind the hall's glass the steel that holds it up
  k.detail(() => {
    const [a, b] = seg(0, 11.8), s = (b - a) / 9, Z = rng(23);
    for (let j = 0; j < n; j++) for (let i = 0; i < 9; i++) if (Z() < 0.09) { const u = a + i * s, y = y0 + j * h + 1.3; k.quad('metal', front.at(u + 0.05, y, 0.4), front.at(u + s - 0.05, y, 0.4), front.at(u + s - 0.05, y + 1.1, 0.1), front.at(u + 0.05, y + 1.1, 0.1), L(rgb(46, 66, 66))); }
    for (let i = 0; i <= 4; i++) { const u = ha + 0.1 + ((hb - ha - 0.2) * i) / 4; for (const y of [5.4, 6.9, 8.4, 9.9]) k.bar('metal', fr.at(u, y, 0.02), fr.at(u, y + 0.3, -0.5), 0.05, 0.05, mul); }
    for (const y of [6.2, 7.7, 9.1]) fr.wire('metal', [[ha, y, 0.06], [hb, y, 0.06]], 0.025, L(STEEL));
    // rails round the roof and what stands there
    for (const e of k.faces(ring)) if (e.len > 6) for (const y of [0.45, 0.9]) e.wire('metal', [[0.4, H + 0.9 + y, -0.5], [e.len - 0.4, H + 0.9 + y, -0.5]], 0.04, L(STEEL));
    for (let i = 0; i < 6; i++) roofUnit(front, 8 + i * 1.5, H, -5);
    roofGear(k, front, front.len / 2 + 7, -9, H, 5);
  });
  fr.wash(ha, hb, 4.8, top, 0.03, rgb(30, 36, 34));
  // ---- the forecourt: pale slabs, tall pines in beds edged with brick, hedges, a pylon, two white vents, benches, bollards
  {
    fr.box('stone', 0, fr.len, 0, 0.05, 0, 7.6, L(rgb(140, 139, 134), 0.9, 0.6));
    k.detail(() => {
      const red = L(rgb(112, 70, 56), 0.2, 0.08, 1), at = (m: number) => F(m), bed = (m0: number, m1: number, d0: number, d1: number, seed: number) => {
        const [a, b] = span(F, m0, m1); fr.box('brick', a, b, 0, 0.42, d0, d1, red, true), fr.box('stone', a - 0.03, b + 0.03, 0.42, 0.48, d0 - 0.03, d1 + 0.03, L(rgb(140, 138, 132), 1, 0)), fr.box('conc', a + 0.14, b - 0.14, 0.48, 0.5, d0 + 0.14, d1 - 0.14, L(rgb(60, 50, 42)));
        for (let u = a + 0.4, i = 0; u < b - 0.2; u += 0.52, i++) { const p = fr.xz(u, (d0 + d1) / 2 + (i % 2 ? 0.25 : -0.25)); k.shrub(p[0], 0.46, p[1], 0.5, seed + i); }
      };
      bed(4.8, 9.6, 5.2, 6.6, 1200), bed(13.4, 18.4, 5.2, 6.6, 1230), bed(21.6, 27.4, 5.2, 6.6, 1260);
      for (const [m, t] of [[5.6, 11.5], [8.7, 9.6], [15.8, 12.4], [22.6, 10.8], [26, 13]] as V2[]) { const p = fr.xz(at(m), 5.9); k.pine(p[0], 0.45, p[1], t, Math.round(m * 7)); }
      for (const m of [1.4, 3]) { const u = at(m); fr.box('metal', u - 0.6, u + 0.6, 0, 1.5, 4.6, 5.5, L(rgb(150, 156, 148)), true), fr.box('metal', u - 0.64, u + 0.64, 1.5, 1.56, 4.56, 5.54, L(rgb(120, 126, 120)), true); for (let y = 0.3; y < 1.35; y += 0.13) fr.box('metal', u - 0.48, u + 0.48, y, y + 0.05, 5.5, 5.54, L(rgb(96, 102, 96))); }
      { const u = at(11.4); fr.box('metal', u - 0.45, u + 0.45, 0, 3.4, 5.7, 5.95, L(rgb(52, 84, 74), 0, 1.1)), fr.letters('sd_bank', u, 2.7, 0.2, { col: rgb(214, 214, 208), d: 5.955, t: 0.02, day: 0.05, night: 0.9 }); for (let i = 0; i < 4; i++) fr.box('metal', u - 0.32, u + 0.3 - (i % 2) * 0.18, 1.1 + i * 0.24, 1.16 + i * 0.24, 5.95, 5.96, L(rgb(168, 176, 170))); }
      for (const m of [10, 19]) { const u = at(m); fr.box('stone', u - 0.9, u + 0.9, 0.4, 0.47, 3.6, 4.05, L(rgb(112, 84, 62), 0, 0.12)); for (const e of [-0.7, 0.62]) fr.box('metal', u + e, u + e + 0.08, 0, 0.4, 3.65, 4, L(rgb(60, 64, 66))); }
      for (let m = 0.8; m < fr.len; m += 2.6) { const p = fr.xz(at(m), 7.35); k.tube('stone', p[0], p[1], 0.11, 0, 0.72, L(rgb(128, 128, 124)), 12), k.tube('metal', p[0], p[1], 0.114, 0.55, 0.62, L(rgb(176, 150, 62)), 12); }
      // lamps under both canopies
      for (const m of [22.4, 24.4, 26.4, 28.4]) if (m < fr.len) { const u = at(m); k.quad('lamp', fr.at(u - 0.15, 8.04, -1.3), fr.at(u + 0.15, 8.04, -1.3), fr.at(u + 0.15, 8.04, -1), fr.at(u - 0.15, 8.04, -1), L(rgb(255, 240, 214))); }
    });
  }
}
