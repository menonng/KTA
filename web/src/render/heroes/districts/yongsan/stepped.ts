// The stepped white tower on the avenue before 용산역: ribbons of dark glass between white panels, its shoulders stepping
// up to a house-shaped crown with raked glazing, and at its foot a white block hung over the drive.
import { Face, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { guest } from '../../indoors';
import { fitOut } from '../../trades';
import { DARK, hedge, inset, L, plant, railing, rgb, SOOT, STEEL } from './parts';
import { between } from './towers';

const STAR: V2[] = [[3704.8, 3204.3], [3730.55, 3224.1], [3775.65, 3217.8], [3781.35, 3222.4], [3769.45, 3237.85], [3771.8, 3256.25], [3699.25, 3266.5], [3693.35, 3262.2], [3704.95, 3246.25], [3700.2, 3210.5]];
const W = L(182, 185, 189, 1.5, 0.82), G = rgb(52, 62, 76), CAP = L(158, 161, 165), SILL = L(120, 124, 130), DEEP = -0.34;

/** Storeys of panels with a ribbon of windows each, the glass a hand's length and a half behind the panels. */
function ribbons(k: Kit, fs: Face[], y0: number, y1: number, n: number, blank: number[] = []) {
  const s = (y1 - y0) / n, win = 1.35;
  for (const f of fs) {
    if (f.len < 0.3) continue;
    for (let i = 0; i < n; i++) {
      const y = y0 + i * s, no = blank.some((b) => b >= y && b < y + s), g = y + s - win;
      f.rect('metal', 0, f.len, y, no ? y + s : g, 0, no ? L(138, 142, 146, 1.5, 0.4) : W);
      if (no) continue;
      f.glass(0, f.len, g, y + s, DEEP, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: G, line: 0.045, use: 0 });
      // sill and head
      k.quad('metal', f.at(0, g, 0), f.at(f.len, g, 0), f.at(f.len, g, DEEP), f.at(0, g, DEEP), SILL);
      k.quad('metal', f.at(0, y + s, DEEP), f.at(f.len, y + s, DEEP), f.at(f.len, y + s, 0), f.at(0, y + s, 0), SILL);
      // here and there a blind half down behind it
      if (f.len > 6) for (let j = 0; j < f.len / 1.5 - 1; j++) if ((i * 7 + j * 13 + Math.round(f.a[0])) % 11 === 0) f.rect('inn', j * 1.5 + 0.1, j * 1.5 + 1.4, y + s - 0.3 - ((i + j) % 4) * 0.2, y + s, DEEP + 0.012, { col: rgb(150, 150, 146), aux: [0.3, 0.2, 0] });
    }
  }
}
/** A hinged leaf pair with long handles in a glass front. */
function doors(f: Face, u: number, w: number, h: number, d: number) {
  for (const e of [u - w, u, u + w]) f.box('metal', e - 0.05, e + 0.05, 0.02, h, d - 0.04, d + 0.07, DARK);
  f.box('metal', u - w, u + w, h - 0.05, h + 0.06, d - 0.04, d + 0.08, DARK);
  for (const e of [u - 0.16, u + 0.16]) f.box('metal', e - 0.02, e + 0.02, 0.75, 1.75, d + 0.07, d + 0.11, L(188, 190, 190), true);
  f.box('metal', u - w, u + w, 0, 0.03, d - 0.3, d + 0.9, L(96, 98, 98, 0.1, 0));
}
/** Panelled white with openings, each with its reveals. */
function pierced(k: Kit, f: Face, y1: number, H: { u0: number; u1: number; y0: number; y1: number }[], deep = 0.34) {
  f.wall('metal', 0, f.len, 0, y1, H, W);
  for (const h of H) f.reveal('metal', h, deep, SILL);
}

/**
 * Plan and height (121.6 m) from the map, the front from Mapillary photograph 786086116772704 (2024-03, from the hotel) and
 * the crown from a press photograph; the sides away from the avenue were seen in neither: their halls are a guess.
 */
export function stepped(k: Kit) {
  const F = k.faces(STAR), west = F[9].len > 30 ? F[9] : F.find((f) => f.len > 30 && f.n[0] < -0.9)!, side = F.find((f) => Math.hypot(f.a[0] - 3704.95, f.a[1] - 3246.25) < 0.1)!;
  const n = 20, s = (84 - 7.8) / n, T = 7.8 + s, halls = F.filter((f) => f !== west && f !== side);
  ribbons(k, halls, 7.8, T, 1);
  ribbons(k, F, T, 84, n - 1, [42.5]);
  k.cap('conc', STAR, 84, L(138, 139, 138, 2, 2));
  for (const [x0, x1, a, b, m] of [[3699.5, 3776, 84, 96.5, 3], [3708, 3772, 96.5, 104.5, 2]] as const) {
    const r = between(STAR, x0, x1);
    ribbons(k, k.faces(r), a, b, m);
    k.cap('metal', r, b, L(160, 162, 165, 1.2, 1.2));
    for (const f of k.faces(r)) if (f.len > 0.5) f.box('metal', 0, f.len, b - 0.3, b + 0.25, -0.35, 0.14, CAP, true);
  }
  // the shoulders: a parapet, the cleaning crane's rail and its feet, vents
  for (const f of F) if (f.len > 0.5 && (f.a[0] < 3712 || f.a[0] > 3766)) {
    f.box('metal', 0, f.len, 83.7, 84.9, -0.3, 0.14, CAP, true);
    k.detail(() => f.box('metal', 0.4, f.len - 0.4, 85.3, 85.36, -0.2, -0.14, STEEL, true));
  }
  k.detail(() => { for (const [x, z] of [[3697, 3262.6], [3702.3, 3209.5], [3778, 3222.5]]) k.box('metal', x, 84, z, 0.55, 1.1, 0.5, 0.15, L(150, 152, 152, 0.1, 0)), k.tube('metal', x + 1.1, z, 0.16, 84, 85.4, STEEL, 8); });

  crown(k);

  // --- the front to the avenue: dark glass turning round a white block that hangs over the way in
  const a = 9.6, b = west.len - 0.5, Y = 3.9, B = 10.15, row = T - 1.35, back = -4.2;
  pierced(k, west, T, [{ u0: 2.6, u1: a, y0: 0.35, y1: T }, { u0: a, u1: 19.4, y0: row, y1: T }, { u0: 22.6, u1: west.len - 0.05, y0: row, y1: T }, { u0: a, u1: b, y0: 0, y1: Y }]);
  west.glass(2.6, a, 0.35, T, DEEP, { nu: 5, nv: 8, col: G, line: 0.045, use: 2 });
  west.glass(a, 19.4, row, T, DEEP, { nu: 7, nv: 1, col: G, line: 0.045, use: 0 }), west.glass(22.6, west.len - 0.05, row, T, DEEP, { nu: 9, nv: 1, col: G, line: 0.045, use: 0 });
  const hole = { u0: 20.6, u1: 27.6, y0: 7.5, y1: 9 };
  west.part(0, west.len, 1.5).wall('metal', a, b, Y, B, [hole], W), west.part(0, west.len, 1.5).reveal('metal', hole, 0.3, SILL);
  west.glass(hole.u0, hole.u1, hole.y0, hole.y1, 1.2, { nu: 5, nv: 1, col: G, line: 0.045, use: 0 });
  for (const [u, l] of [[a, true], [b, false]] as const) { const p = [west.at(u, Y, l ? 0 : 1.5), west.at(u, Y, l ? 1.5 : 0), west.at(u, B, l ? 1.5 : 0), west.at(u, B, l ? 0 : 1.5)] as const; k.quad('metal', ...p, W); }
  k.quad('metal', west.at(a, B, 1.5), west.at(b, B, 1.5), west.at(b, B, 0), west.at(a, B, 0), CAP);
  k.quad('metal', west.at(a, Y, back), west.at(b, Y, back), west.at(b, Y, 1.5), west.at(a, Y, 1.5), L(150, 153, 156, 1.5, 1.4));
  // the porch: pale stone floor and ends, round columns, lamps in its ceiling
  k.quad('stone', west.at(a, 0.06, 1.5), west.at(b, 0.06, 1.5), west.at(b, 0.06, back), west.at(a, 0.06, back), L(122, 121, 118, 0.9, 0.9));
  k.quad('stone', west.at(a, 0, 1.5), west.at(b, 0, 1.5), west.at(b, 0.06, 1.5), west.at(a, 0.06, 1.5), L(140, 139, 136));
  const stone = L(158, 157, 153, 1.2, 0.8);
  k.quad('stone', west.at(a, 0, 0), west.at(a, 0, back), west.at(a, Y, back), west.at(a, Y, 0), stone), k.quad('stone', west.at(b, 0, back), west.at(b, 0, 0), west.at(b, Y, 0), west.at(b, Y, back), stone);
  for (let i = 0; i < 5; i++) { const p = west.xz(a + 1.1 + ((b - a - 2.2) * i) / 4, 0.7); k.tube('stone', p[0], p[1], 0.38, 0, Y, L(168, 168, 165), 14); }
  const q = west.part(a, b, back), c = (b - a) / 2;
  q.wall('stone', 0, q.len, 0, Y, [{ u0: c - 7, u1: c + 7, y0: 0.06, y1: 3.4 }], stone);
  k.detail(() => {
    fitOut(k, q, c - 7, c + 7, 0.06, 3.4, -0.1, ['lobby'], 811);
    for (let i = 0; i <= 8; i++) q.box('metal', c - 7 + i * 1.75 - 0.03, c - 7 + i * 1.75 + 0.03, 0.06, 3.4, -0.14, 0.02, DARK);
    q.box('metal', c - 7, c + 7, 2.5, 2.58, -0.14, 0.03, DARK), q.box('metal', c - 7, c + 7, 3.32, 3.46, -0.14, 0.05, DARK);
    for (const u of [c - 4.4, c + 4.4]) doors(q, u, 0.86, 2.5, 0);
    // a revolving door in the middle
    const m = q.xz(c, 0.35);
    k.tube('metal', m[0], m[1], 1.35, 2.42, 2.95, L(92, 96, 100), 20), k.tube('metal', m[0], m[1], 0.05, 0.06, 2.42, DARK, 8);
    const at = (r: number, t: number): V2 => [m[0] + Math.cos(t) * r, m[1] + Math.sin(t) * r], up = Math.atan2(q.n[1], q.n[0]);
    for (let i = 0; i < 4; i++) { const e = at(1.25, 0.5 + (i * Math.PI) / 2); k.bar('metal', [m[0], 1.1, m[1]], [e[0], 1.1, e[1]], 0.05, 0.05, STEEL), k.bar('metal', [e[0], 0.08, e[1]], [e[0], 2.42, e[1]], 0.05, 0.05, DARK); }
    for (const t0 of [0.7, -1.9]) for (let i = 0; i < 4; i++) { const e = at(1.33, up + t0 + i * 0.3), g = at(1.33, up + t0 + (i + 1) * 0.3); k.quad('pane', [e[0], 0.08, e[1]], [g[0], 0.08, g[1]], [g[0], 2.42, g[1]], [e[0], 2.42, e[1]], { col: [1, 1, 1], aux: [0.12, 0.6, 0] }); }
    q.letters('yongsan_mirae', c, 2.98, 0.34, { col: rgb(206, 208, 208), side: rgb(120, 122, 126), d: 0.42 + 1.02, t: 0.04, day: 0.15, night: 1 });
    for (let i = 0; i < 9; i++) for (const d of [0.4, -2.6]) { const u = a + 1.6 + (i * (b - a - 3.2)) / 8; west.box('lamp', u - 0.13, u + 0.13, Y - 0.04, Y + 0.01, d - 0.13, d + 0.13, { col: rgb(255, 236, 206) }); }
    // cameras under it, bollards along the drive, planters beside the doors, people
    for (const u of [a + 0.6, b - 0.6]) { const p = west.xz(u, 1); k.box('metal', p[0], Y - 0.22, p[1], 0.07, 0.14, 0.14, 0.4, L(196, 198, 198)); }
    for (let i = 0; i < 11; i++) { const p = west.xz(a + 2.2 + i * 2.15, 1.9); if (i % 5 !== 2) k.tube('metal', p[0], p[1], 0.085, 0, 0.9, L(150, 152, 153), 10), k.tube('metal', p[0], p[1], 0.09, 0.66, 0.76, L(70, 72, 74), 10); }
    for (const u of [c - 9.4, c + 9.4]) { const p = q.xz(u, 1); k.box('conc', p[0], 0.06, p[1], 1.5, 0.6, 0.5, Math.atan2(-q.t[1], q.t[0]), L(104, 104, 102)); for (const e of [-0.9, 0, 0.9]) { const g = q.xz(u + e, 1); k.shrub(g[0], 0.55, g[1], 0.48, 820 + Math.round(u + e)); } }
    for (const [u, d, t, sit] of [[a + 7, -1.4, 0.4, 0], [a + 7.9, -1.1, 3.4, 0], [b - 5.4, 0, 1.2, 0], [b - 1.9, -2.8, 0, 0]] as const) { const p = west.xz(u, d); guest(k, p[0], 0.07, p[1], Math.atan2(q.n[0], q.n[1]) + t, !!sit, rgb(58, 64, 76), rgb(26, 22, 20), 0.5); }
  });
  west.part(0, west.len, back).wash(a, b, 0.1, Y, 0.03, rgb(150, 132, 104));
  west.wash(a, b, Y, B, 1.52, rgb(96, 100, 106));

  // the wall beside it: two bands of glass, then plain panels
  pierced(k, side, T, [{ u0: 0.3, u1: 11.6, y0: 0.35, y1: 4 }, { u0: 0.3, u1: 11.6, y0: 5.5, y1: 9 }, { u0: 0.05, u1: side.len - 0.1, y0: row, y1: T }]);
  side.glass(0.3, 11.6, 5.5, 9, DEEP, { nu: 8, nv: 3, col: G, line: 0.045, use: 2 }), side.glass(0.05, side.len - 0.1, row, T, DEEP, { nu: 13, nv: 1, col: G, line: 0.045, use: 0 });
  k.detail(() => fitOut(k, side, 0.3, 5.94, 0.35, 4, DEEP, ['office'], 823));
  side.glass(5.94, 11.6, 0.35, 4, DEEP, { nu: 4, nv: 1, col: G, line: 0.045, use: 2 });
  for (let i = 0; i <= 8; i++) side.box('metal', 0.3 + i * 1.41 - 0.03, 0.3 + i * 1.41 + 0.03, 0.35, 4, DEEP - 0.04, DEEP + 0.06, STEEL);
  side.box('metal', 0.3, 11.6, 2.5, 2.56, DEEP - 0.04, DEEP + 0.07, STEEL), side.box('stone', 0, side.len, 0, 0.35, -0.1, 0.08, L(118, 117, 114, 1.2, 0));
  k.detail(() => {
    // a louvred door in the plain part, pipes of the sprinklers, a downpipe in the corner
    side.box('metal', 14, 15.9, 0.05, 2.3, 0, 0.06, L(128, 132, 136)), side.box('metal', 14.93, 14.97, 0.05, 2.3, 0.06, 0.075, SOOT);
    for (let y = 0.4; y < 1.3; y += 0.12) side.box('metal', 14.15, 14.8, y, y + 0.05, 0.06, 0.09, SILL), side.box('metal', 15.1, 15.75, y, y + 0.05, 0.06, 0.09, SILL);
    side.box('metal', 15.02, 15.06, 1, 1.16, 0.06, 0.13, L(190, 190, 188));
    for (const u of [17.2, 17.7]) { const p = side.xz(u, 0.25); k.tube('metal', p[0], p[1], 0.07, 0.2, 0.8, L(150, 56, 48), 8), k.box('metal', p[0], 0.74, p[1], 0.12, 0.16, 0.12, 0.6, L(156, 128, 70)); }
    const p = side.xz(0.12, 0.12); k.tube('metal', p[0], p[1], 0.06, 0, 84, SILL, 6);
  });

  // --- the other sides (no photograph): a tall hall of dark glass between white piers, two rooms to the side street
  halls.forEach((f) => {
    if (f.len < 9) { f.rect('metal', 0, f.len, 0, 7.8, 0, W); return; }
    const ne = f.n[1] < -0.3 && f.a[0] < 3760, m = Math.max(2, Math.round(f.len / 8)), w = f.len / m, H = Array.from({ length: m }, (_, i) => ({ u0: i * w + 0.55, u1: (i + 1) * w - 0.55, y0: 0.35, y1: 7 }));
    pierced(k, f, 7.8, H);
    f.box('stone', 0, f.len, 0, 0.35, -0.1, 0.08, L(118, 117, 114, 1.2, 0));
    H.forEach((h, i) => {
      const shop = ne && f.len < 40 && (i === 1 || i === 2);
      if (!shop) return f.glass(h.u0, h.u1, h.y0, h.y1, DEEP, { nu: 4, nv: 3, col: G, line: 0.05, use: 2 });
      f.glass(h.u0, h.u1, 4, 7, DEEP, { nu: 4, nv: 1, col: G, line: 0.05, use: 0 });
      k.detail(() => {
        fitOut(k, f, h.u0, h.u1, 0.35, 4, DEEP, [i === 1 ? 'bank' : 'cafe'], 830 + i);
        for (let j = 0; j <= 4; j++) f.box('metal', h.u0 + ((h.u1 - h.u0) * j) / 4 - 0.03, h.u0 + ((h.u1 - h.u0) * j) / 4 + 0.03, 0.35, 4, DEEP - 0.03, DEEP + 0.06, DARK);
        f.box('metal', h.u0, h.u1, 2.45, 2.52, DEEP - 0.03, DEEP + 0.07, DARK);
        doors(f, i === 1 ? h.u1 - 0.95 : h.u0 + 0.95, 0.85, 2.48, DEEP + 0.02);
        f.box('metal', h.u0, h.u1, 3.35, 4.05, DEEP, 0.16, i === 1 ? L(44, 66, 92) : L(66, 52, 44), true);
        f.letters(i === 1 ? 'yongsan_s2' : 'yongsan_s1', (h.u0 + h.u1) / 2, 3.5, 0.4, { col: rgb(210, 208, 200), d: 0.16, t: 0.05, day: 0.12, night: 1 });
        for (let j = 0; j < 2; j++) f.box('stone', h.u0, h.u1, j * 0.17, (j + 1) * 0.17, 0, 0.75 - j * 0.33, L(128, 127, 123));
      });
    });
    k.detail(() => { for (let i = 1; i < m; i++) f.box('lamp', i * w - 0.09, i * w + 0.09, 3, 3.5, 0, 0.1, { col: rgb(255, 230, 196) }); });
  });

  forecourt(k);
}

/** The crown: a house of white panels, gables to the north and south, over a gallery; raked glazing on its western slope. */
function crown(k: Kit) {
  const a: V2 = [3718, 3213.8], b: V2 = [3771.5, 3217.4], c: V2 = [3770.8, 3256.6], d: V2 = [3718, 3264.2], y0 = 107.2, ye = 109, yr = 122.4;
  for (const f of k.faces(inset([a, b, c, d], 2.6))) f.glass(0, f.len, 104.5, y0, 0, { nu: Math.round(f.len / 1.6), nv: 1, col: G, line: 0.05, use: 0 });
  for (const f of k.faces(inset([a, b, c, d], 0.8))) for (let i = 0; i < 5; i++) { const p = f.xz((f.len * i) / 5); k.tube('metal', p[0], p[1], 0.35, 104.5, y0, W, 8); }
  railing(k, inset([a, b, c, d], 0.15), 104.75, 1.05, true);
  k.cap('metal', [a, b, c, d], y0, L(120, 122, 125, 1.5, 1.5), true);
  const m = (p: V2, q: V2, s: number): V2 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s], P = (p: V2, y: number): V3 => [p[0], y, p[1]];
  const north = new Face(k, b, a), south = new Face(k, d, c), l = north.len;
  north.plate('metal', [[0, y0], [l, y0], [l, ye], [l * 0.52 + 4, yr], [l * 0.52 - 4, yr], [0, ye]], -0.02, 0, W);
  south.plate('metal', [[0, y0], [south.len, y0], [south.len, ye], [south.len * 0.48 + 4, yr], [south.len * 0.48 - 4, yr], [0, ye]], -0.02, 0, W);
  new Face(k, a, d).rect('metal', 0, Math.hypot(d[0] - a[0], d[1] - a[1]), y0, ye, 0, W);
  new Face(k, c, b).rect('metal', 0, Math.hypot(c[0] - b[0], c[1] - b[1]), y0, ye, 0, W);
  const o = 4 / l, n0 = m(a, b, 0.48 - o), n1 = m(a, b, 0.48 + o), s0 = m(d, c, 0.48 - o), s1 = m(d, c, 0.48 + o);
  const slope = (p: V2, q: V2, r: V2, t: V2, look: Look) => { const w = Math.hypot(q[0] - p[0], q[1] - p[1]); k.quad('metal', P(p, ye), P(q, ye), P(r, yr), P(t, yr), look, [[0, 0], [w, 0], [w, 24], [0, 24]]); };
  slope(a, d, s0, n0, W), slope(c, b, n1, s1, W);
  k.quad('metal', P(n0, yr), P(s0, yr), P(s1, yr), P(n1, yr), CAP);
  // the glazing lies in ten rows like shingles, each row's ends sticking out of the white like teeth
  const g = (s: number, t: number, up = 0.12): V3 => { const e = m(a, d, s), r = m(n0, s0, s); return [e[0] + (r[0] - e[0]) * t - up * 0.45, ye + (yr - ye) * t + up, e[1] + (r[1] - e[1]) * t]; };
  const GL = { col: rgb(104, 120, 134), aux: [0.03, 0.05, 0] as V3 };
  for (let i = 0; i < 10; i++) {
    const t = 0.05 + i * 0.088, u = t + 0.084;
    k.quad('glass', g(0.46, t, 0.75), g(0.97, t, 0.75), g(0.955, u, 0.16), g(0.475, u, 0.16), GL, [[0, i], [17, i], [17, i + 1], [0, i + 1]]);
    k.quad('metal', g(0.46, t, 0.1), g(0.97, t, 0.1), g(0.97, t, 0.76), g(0.46, t, 0.76), CAP);
    k.tri('metal', g(0.46, t, 0.1), g(0.46, t, 0.76), g(0.475, u, 0.12), W), k.tri('metal', g(0.97, t, 0.76), g(0.97, t, 0.1), g(0.955, u, 0.12), W);
  }
  k.box('metal', 3745, yr, 3236, 5, 2.4, 8, 0.1, L(152, 154, 155, 1, 0.8));
  k.detail(() => {
    for (const [x, z] of [[3743, 3226], [3747, 3247]]) k.tube('metal', x, z, 0.05, yr, yr + 6.5, STEEL, 6), k.tube('metal', x, z, 0.14, yr + 4, yr + 5.4, L(176, 178, 178), 8);
    k.tube('lamp', 3745, 3236, 0.16, yr + 2.4, yr + 2.8, { col: rgb(170, 52, 44) }, 8);
  });
  north.letters('yongsan_mirae', l * 0.52, 110.4, 5.4, { col: rgb(62, 78, 116), side: rgb(60, 66, 80), t: 0.35, day: 0.08, night: 1 });
  north.wash(0, l, y0, ye + 1.5, 0.03, rgb(90, 94, 100)), south.wash(0, l, y0, ye + 1.5, 0.03, rgb(90, 94, 100));
  plant(k, [[3709.5, 3216], [3716.5, 3216], [3716.5, 3258], [3709.5, 3258]], 104.5, 21, 4);
}

/** Between the porch and the avenue: a drive round a planted island, a hedge, rocks and trees along the pavement. */
function forecourt(k: Kit) {
  const arc = (r: number, n: number, x = 3689, z = 3229): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [x + Math.cos(t) * r * 0.62, z + Math.sin(t) * r] as V2; });
  const isle = arc(7.2, 18);
  k.block('stone', isle, 0, 0.16, L(140, 139, 135), false, L(140, 139, 135));
  k.cap('pic', inset(isle, 0.2), 0.17, L(74, 84, 54));
  k.pine(3689.4, 0.15, 3229.4, 7.6, 841), k.pine(3687.8, 0.15, 3224.9, 6.2, 842), k.pine(3689.6, 0.15, 3234, 6.6, 843);
  hedge(k, [3686.6, 3224], [3686.6, 3235], 0.1, 0.55, 844, 1.4);
  // the strip along the pavement
  const e: V2[] = [[3678.9, 3217.4], [3672.2, 3226.6], [3674.4, 3228.2], [3681.1, 3219]], w: V2[] = [[3671.4, 3236.4], [3679.6, 3247.2], [3682, 3245.4], [3673.8, 3234.6]];
  for (const r of [e, w]) k.block('stone', r, 0, 0.3, L(132, 131, 127, 1, 0), false, L(92, 84, 70));
  hedge(k, [3679.6, 3218.6], [3673.6, 3226.8], 0.25, 0.62, 846, 1.3), hedge(k, [3673.1, 3236], [3680.4, 3245.8], 0.25, 0.6, 847, 1.3);
  k.pine(3680.4, 0.25, 3245.4, 9, 848), k.pine(3676.8, 0.25, 3222.6, 7, 849);
  k.detail(() => {
    // rocks: rough many-sided lumps set into the bed
    [[3672.1, 3237.6, 0.85], [3673.7, 3239.7, 0.6], [3675, 3241.3, 0.95], [3676.6, 3243.5, 0.7], [3678, 3245.3, 0.9]].forEach(([x, z, r], i) => {
      const ring = (y: number, q: number): V3[] => Array.from({ length: 7 }, (_, j) => { const t = (j / 7) * 6.283 + i, v = q * (0.78 + (((i * 5 + j * 3) % 7) / 7) * 0.4); return [x + Math.cos(t) * v, y * (0.86 + ((i + j * 2) % 4) * 0.09), z + Math.sin(t) * v] as V3; });
      const h = r * 0.9, c = L(104 + i * 3, 102 + i * 3, 97 + i * 2), up = [ring(0, r * 0.92), ring(h * 0.45, r), ring(h * 0.85, r * 0.7)];
      for (let j = 0; j < 7; j++) { const t = (j + 1) % 7; for (const m of [0, 1]) k.quad('stone', up[m][t], up[m][j], up[m + 1][j], up[m + 1][t], c); k.tri('stone', up[2][t], up[2][j], [x + r * 0.1, h, z], c); }
    });
    // the green mesh fence towards the side lane
    const a: V2 = [3681.4, 3248.6], b: V2 = [3690.2, 3260.4], n = 7;
    for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; k.bar('metal', [x, 0, z], [x, 1.9, z], 0.06, 0.06, L(40, 92, 66)); }
    for (const y of [0.12, 0.98, 1.84]) k.bar('metal', [a[0], y, a[1]], [b[0], y, b[1]], 0.04, 0.03, L(40, 92, 66));
    for (let i = 1; i < 74; i++) { const t = i / 74, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.bar('metal', [x, 0.1, z], [x, 1.86, z], 0.016, 0.016, L(46, 100, 72)); }
    for (const [x, z] of [[3683.6, 3219], [3684.2, 3243]]) k.tube('metal', x, z, 0.06, 0, 4.2, L(120, 124, 124), 8), k.tube('lamp', x, z, 0.2, 4.2, 4.55, { col: rgb(246, 232, 206) }, 10), k.tube('metal', x, z, 0.24, 4.55, 4.62, DARK, 10);
  });
}
