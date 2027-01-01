// The business federation's tower, every storey of it folded like a bellows, and the glass egg beside it.
import { inset, outward, rgb, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { guest, I } from '../../indoors';
import { BLACK, cap3, DARK, L, lobby, Plan, roofKit, skin } from './parts';
import { bed, bench, bollards, camera, hall, paving, post } from './street';

const RING: V2[] = [[-528.65, 3888.5], [-476.7, 3847.7], [-452.75, 3878.45], [-504.85, 3919.1]];

/**
 * 246 m, fifty storeys, 66 x 39 m (the map's; the architects' plan agrees). A lobby of clear glass 13.9 m high; above it
 * storeys of 4.55 m in two leaves: glass 3.1 m that leans out by 15 degrees, a panel 1.45 m that comes back in by 30
 * (their section), panes 1.5 m wide. Four dark patches of louvres where the pictures show them.
 */
export function facets(k: Kit) {
  const r = outward(RING), y0 = 13.9, fh = 4.55, N = 51, H = y0 + N * fh, gh = 3.1, out = -0.35, in0 = 0.48;
  const wide = inset(r, out), slim = inset(r, in0);
  const silver = rgb(158, 176, 186), cell = rgb(84, 94, 112), pale = rgb(166, 178, 184), louvre = rgb(66, 74, 80);
  for (let s = 0; s < 4; s++) {
    const a0 = slim[s], b0 = slim[(s + 1) % 4], a1 = wide[s], b1 = wide[(s + 1) % 4], len = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
    const nx = -(b1[1] - a1[1]) / len, nz = (b1[0] - a1[0]) / len, long = len > 50;
    const at = (a: V2, b: V2, t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
    const north = nz < 0, n = long ? 44 : 26;
    // (patches: from and to along the wall, storeys down from the top)
    const dark: number[][] = long ? (north ? [[0, 0.27, 0, 10], [0.79, 1, 18, 24]] : [[0.73, 1, 0, 9], [0.1, 0.32, 22, 27]]) : nx > 0 ? [[0.86, 1, 0, 8], [0, 0.55, 12, 21]] : [[0, 0.3, 2, 9]];
    const sunny = nx < 0 || nz > 0;
    for (let i = 0; i < N; i++) {
      const y = y0 + i * fh, down = N - 1 - i, cuts = [0, 1];
      const here = dark.filter((d) => down >= d[2] && down < d[3]);
      for (const d of here) cuts.push(d[0], d[1]);
      cuts.sort((p, q) => p - q);
      for (let c = 0; c + 1 < cuts.length; c++) {
        const t0 = cuts[c], t1 = cuts[c + 1];
        if (t1 - t0 < 1e-3) continue;
        const patch = here.some((d) => (t0 + t1) / 2 > d[0] && (t0 + t1) / 2 < d[1]), w = Math.max(1, Math.round(n * (t1 - t0)));
        const g = { col: patch ? louvre : silver, line: patch ? 0.09 : 0.035, dark: patch, use: patch ? -1 : 0 };
        const m = 0.62 / gh, mix = (t: number, e: number): V3 => {
          const p = at(a0, b0, t, 0), q = at(a1, b1, t, 0);
          return [p[0] + (q[0] - p[0]) * e, y + gh * e, p[2] + (q[2] - p[2]) * e];
        };
        // the low light with the hoppers in it, the big pane, the leaf that comes back in
        skin(k, mix(t0, 0), mix(t1, 0), mix(t1, m), mix(t0, m), w, 1, g, 1.5, 0.62);
        skin(k, mix(t0, m), mix(t1, m), mix(t1, 1), mix(t0, 1), w, 1, g, 1.5, 2.5);
        skin(k, at(a1, b1, t0, y + gh), at(a1, b1, t1, y + gh), at(a0, b0, t1, y + fh), at(a0, b0, t0, y + fh), w, 1, { col: sunny ? cell : pale, line: 0.05, dark: false, use: -1 }, 1.5, 1.45);
        if (!patch && i % 2 === (s & 1)) k.detail(() => {
          // a hopper open here and there
          for (let q = 1; q < w; q += 2 + ((i * 7 + q * 3) % 3)) {
            const t = t0 + ((q + 0.5) / w) * (t1 - t0), e = 0.45 / len, A = mix(t - e, 0.03), B = mix(t + e, 0.03), C = mix(t + e, m * 0.9), D = mix(t - e, m * 0.9), o = 0.05;
            const f = (p: V3): V3 => [p[0] + nx * o, p[1], p[2] + nz * o];
            k.quad('metal', f(A), f(B), f(C), f(D), L(BLACK));
          }
        });
      }
    }
    // the soffit over the lobby's glass
  }
  k.cap('metal', wide, y0 + 0.02, L(rgb(170, 172, 170), 1.5, 1.5), true);
  k.cap('metal', wide, 0.02, L(rgb(120, 118, 112), 1.2, 1.2));
  for (const f of k.faces(r)) {
    const long = f.len > 50, n = long ? 3 : 1, m = f.len / 2;
    lobby(f, 0, f.len, 0.1, y0, { d: -0.6, deep: 10, open: true, wall: rgb(196, 176, 146), floor: rgb(168, 162, 150), pane: 3, bars: [5.4, 8.2, 11], col: DARK, doors: long ? [m - 5, m - 2.6, m + 2.6, m + 5] : [m] });
    for (let i = 0; i <= n + 1; i++) {
      const u = 1.6 + ((f.len - 3.2) * i) / (n + 1), q = f.xz(u, -2.2);
      k.box('metal', q[0], 0, q[1], 0.75, y0, 0.75, Math.atan2(-f.t[1], f.t[0]), L(rgb(56, 58, 62), 0, 2.4));
    }
    if (long) {
      f.box('metal', m - 9, m + 9, 4.3, 4.6, -0.6, 3.6, L(rgb(74, 78, 82), 1.5, 0));
      for (const u of [m - 8, m, m + 8]) f.k.bar('metal', f.at(u, 4.6, 3.3), f.at(u, 7.6, -0.5), 0.07, 0.07, L(DARK));
      f.letters('yeouido_inds', m, 4.75, 0.62, { col: rgb(206, 208, 206), d: 3.3, t: 0.08, night: 0.9 });
    }
    f.box('stone', 0, f.len, 0, 0.12, -0.6, 0.5, L(rgb(150, 148, 142), 1.2, 0));
  }
  // the roof: screens a storey high behind the last fold, rows of panels tilted to the sun over the plant
  const p = new Plan(k, RING[0], RING[1]), W = Math.hypot(RING[1][0] - RING[0][0], RING[1][1] - RING[0][1]);
  k.cap('conc', slim, H - 3.2, L(rgb(150, 152, 150)));
  for (const f of k.faces(slim)) k.quad('metal', f.at(f.len, H - 3.2, -0.2), f.at(0, H - 3.2, -0.2), f.at(0, H, -0.2), f.at(f.len, H, -0.2), L(rgb(150, 156, 158), 1.5, 0));
  roofKit(p, 14, W - 14, 9, 30, H - 3.2, 5);
  for (let i = 0; i < 8; i++) for (const v of [2.5, 31.5]) {
    const u = 6 + i * 6.8;
    k.quad('metal', p.p(u, H - 1.6, v + 5), p.p(u + 6, H - 1.6, v + 5), p.p(u + 6, H - 0.2, v), p.p(u, H - 0.2, v), L(rgb(46, 54, 72), 1, 1));
  }
}

/** The map's outline of the egg, and the way its long axis runs. */
const EGG: V2[] = [[-432.3, 3827.55], [-422.75, 3837.15], [-414.5, 3846.8], [-407.05, 3858.35], [-400.85, 3869.7], [-398.85, 3875.4], [-398.55, 3880.1], [-400.8, 3885.8], [-404.45, 3889.9], [-409.1, 3893.2], [-412.5, 3895.1], [-416.1, 3896.15], [-418.0, 3896.4], [-419.9, 3896.35], [-424.6, 3894.25], [-431.3, 3889.85], [-440.95, 3880.85], [-450.2, 3869.75], [-456.85, 3859.75], [-461.95, 3850.25], [-465.6, 3839.95], [-466.0, 3838.3], [-465.95, 3837.0], [-465.3, 3834.75], [-457.65, 3825.4], [-450.9, 3820.0], [-446.95, 3817.8], [-446.3, 3817.7], [-442.75, 3819.0]];
/**
 * The hall: a glass egg 16 m high (the map's) that bulges over its foot, ribs of pale steel inside, grey panels over its
 * back and roof; at the park's end the shell runs on as a hood before a wall of glass with three lit floors behind.
 */
/** Beds round the shell: from and to which of its 48 points. */
export const EGGBEDS: [number, number][] = [[3, 8], [10, 15], [33, 38], [40, 45]];
export function egg(k: Kit) {
  const c: V2 = [-432.2, 3857.4], p = new Plan(k, c, [c[0] + 0.614, c[1] + 0.789]), H = 16;
  const loc = EGG.map(([x, z]) => [(x - c[0]) * p.t[0] + (z - c[1]) * p.t[1], -(x - c[0]) * p.t[1] + (z - c[1]) * p.t[0]] as V2);
  // its outline once every 7.5 degrees
  const M = 48, R = Array.from({ length: M }, (_, i) => {
    const a = (i / M) * Math.PI * 2, d: V2 = [Math.cos(a), Math.sin(a)];
    let best = 20;
    for (let j = 0; j < loc.length; j++) {
      const q = loc[j], e = loc[(j + 1) % loc.length], x = e[0] - q[0], y = e[1] - q[1], den = d[0] * y - d[1] * x;
      if (Math.abs(den) < 1e-6) continue;
      const t = (q[0] * y - q[1] * x) / den, s = (q[0] * d[1] - q[1] * d[0]) / den;
      if (t > 0 && s >= 0 && s <= 1) best = t;
    }
    return [d[0] * best, d[1] * best] as V2;
  });
  const S = (y: number) => (y < 7 ? Math.sqrt(1 - ((7 - y) / 12.4) ** 2) : Math.max(0, 1 - ((y - 7) / 9) ** 2.5) ** (1 / 2.5));
  const ys = [0, 2.3, 4.7, 7, 9.2, 11.2, 13, 14.5, 15.5, 16], cut = -27;
  const P = (i: number, y: number): V3 => p.p(R[i % M][0] * S(y), y, R[i % M][1] * S(y));
  // (the hood's rim leans back from its brow to the ground)
  const lim = (y: number) => (y > 13 ? -99 : -40 + (13 - y) * 0.95);
  const nrm = (i: number, y: number): V3 => {
    if (y > 15) return [0, 1, 0];
    const a = P(i + M - 1, y), b = P(i + 1, y), lo = P(i, Math.max(0, y - 0.6)), hi = P(i, Math.min(H - 0.02, y + 0.6));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const n: V3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n) || 1;
    const q = p.xz(R[i % M][0], R[i % M][1]), s = n[0] * (q[0] - c[0]) + n[2] * (q[1] - c[1]) + n[1] * (y > 7 ? 9 : 0) < 0 ? -1 : 1;
    return [(n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s];
  };
  const clad: RGB = rgb(142, 146, 150), white: RGB = rgb(208, 204, 196), g = rgb(120, 136, 138);
  for (let j = 0; j + 1 < ys.length; j++)
    for (let i = 0; i < M; i++) {
      const y0 = ys[j], y1 = ys[j + 1], u = (R[i][0] + R[(i + 1) % M][0]) / 2, v = (R[i][1] + R[(i + 1) % M][1]) / 2, x = u * S((y0 + y1) / 2);
      // the hood's mouth: nothing of the shell below its rim there
      if (x < lim(y0)) continue;
      const roof = y0 >= 13 || (v < -4 && u < 26 && y0 >= 4.7) || (x < cut && y0 >= 11);
      const A = P(i + 1, y0), B = P(i, y0), C = P(i, y1), D = P(i + 1, y1), N: V3[] = [nrm(i + 1, y0), nrm(i, y0), nrm(i, y1), nrm(i + 1, y1)];
      const lk = roof ? L(clad, 1.6, 1.2) : { col: g, aux: [0.16, 1.35, 0] as V3 }, m = roof ? 'metal' : 'pane';
      const t: V2[] = roof ? [[i * 3.2, y0], [i * 3.2 + 3.2, y0], [i * 3.2 + 3.2, y1], [i * 3.2, y1]] : [[i * 2, j * 2], [i * 2 + 2, j * 2], [i * 2 + 2, j * 2 + 2], [i * 2, j * 2 + 2]];
      k.tri(m, A, B, C, lk, [t[0], t[1], t[2]], [N[0], N[1], N[2]]);
      if (j + 2 < ys.length) k.tri(m, A, C, D, lk, [t[0], t[2], t[3]], [N[0], N[2], N[3]]);
      if (x < cut + 3 && roof) {
        // the hood from below: white boards
        const e = 0.35, I = (q: V3): V3 => [c[0] + (q[0] - c[0]) * 0.985, q[1] - e, c[1] + (q[2] - c[1]) * 0.985];
        k.quad('metal', I(B), I(A), I(D), I(C), L(white, 0, 0.4));
      }
    }
  // bars of steel in the seams of the glass: every second one from afar, all of them near by, and the levels between
  const o = (q: V3, e: number): V3 => [c[0] + (q[0] - c[0]) * e, q[1], c[1] + (q[2] - c[1]) * e], steel = L(rgb(112, 117, 121));
  const seam = (i: number, w: number) => { for (let j = 0; j + 2 < ys.length; j++) { const a = P(i, ys[j]), e = P(i, ys[j + 1]); if (R[i % M][0] * S(ys[j]) < lim(ys[j]) + 1) continue; k.bar('metal', o(a, 1.003), o(e, 1.003), w, 0.14, steel, [a[0] - c[0], 0, a[2] - c[1]]); } };
  const level = (j: number, w: number) => { for (let i = 0; i < M; i++) { if (Math.min(R[i][0], R[(i + 1) % M][0]) * S(ys[j]) < lim(ys[j]) + 1) continue; const a = P(i, ys[j]), e = P(i + 1, ys[j]); k.bar('metal', o(a, 1.003), o(e, 1.003), w, 0.12, steel, [0, 1, 0]); } };
  for (let i = 0; i < M; i += 2) seam(i, 0.13);
  for (const j of [2, 4]) level(j, 0.1);
  k.detail(() => { for (let i = 1; i < M; i += 2) seam(i, 0.08); for (const j of [1, 3, 5, 6, 7]) level(j, 0.08); });
  // inside: a shell of warm boards round the hall, two galleries with rails before it, people on the stairs' side
  const IN = (i: number, e: number, y: number): V3 => p.p(Math.max(-17.4, R[i % M][0] * S(y) * e), y, R[i % M][1] * S(y) * e), wood = rgb(164, 142, 114), slab = rgb(196, 190, 178);
  for (let i = 0; i < M; i++) {
    const t: V2[] = [[i * 3 + 3, 0], [i * 3, 0], [i * 3, 12], [i * 3 + 3, 12]], A = IN(i, 0.6, 0), B = IN(i + 1, 0.6, 0), up = (q: V3, y: number): V3 => [q[0], y, q[2]];
    if (Math.hypot(A[0] - B[0], A[2] - B[2]) > 0.05) k.quad('inn', B, A, up(A, 12.6), up(B, 12.6), I(wood, 4, 0.05), t as [V2, V2, V2, V2]);
    k.detail(() => {
      // joints of the boards, a slot of light in every fourth, doors on the ground and by the galleries
      const q = (e: number, h: number, t = 0): V3 => { const a = IN(i, e, h), b = IN(i + 1, e, h); return [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t]; }, out = (d: V3): V3 => [d[0] - c[0], 0, d[2] - c[1]];
      for (const t of [0, 0.5]) k.bar('inn', q(0.603, 0.06, t), q(0.603, 12.5, t), i % 4 || t ? 0.05 : 0.14, 0.04, i % 4 || t ? I(shade(wood, 0.55), 4) : I(rgb(255, 238, 208), 9, 1.8), out(A));
      for (const h of [3.2, 7.7, 12]) k.bar('inn', q(0.603, h), q(0.603, h, 1), 0.05, 0.05, I(shade(wood, 0.6), 4), [0, 1, 0]);
      if (i % 5 === 2) for (const h of [0.06, 4.6, 9]) { const a = q(0.606, h, 0.3), b = q(0.606, h, 0.7); k.bar('inn', [(a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2], [(a[0] + b[0]) / 2, h + 2.4, (a[2] + b[2]) / 2], 1.3, 0.08, I(rgb(92, 74, 58), 4), out(A)); }
    });
    for (const y of [0.06, 4.6, 9]) {
      const a = IN(i, 0.6, y), b = IN(i + 1, 0.6, y), d = IN(i + 1, y > 1 ? 0.9 : 0.985, y), e = IN(i, y > 1 ? 0.9 : 0.985, y);
      if (Math.hypot(e[0] - d[0], e[2] - d[2]) < 0.05) continue;
      const w = (q: V3, h: number): V3 => [q[0], q[1] + h, q[2]];
      cap3(k, 'inn', [a, b, d, e], [0, 1, 0], I(slab, 2));
      if (y < 1) continue;
      cap3(k, 'inn', [w(a, -0.4), w(b, -0.4), w(d, -0.4), w(e, -0.4)], [0, -1, 0], I(rgb(206, 198, 184), 2, 0.2));
      k.quad('inn', w(d, -0.4), w(e, -0.4), e, d, I(rgb(206, 200, 188), 1, 0.1));
      k.detail(() => { k.bar('inn', w(e, 1.05), w(d, 1.05), 0.05, 0.06, I(rgb(120, 122, 122), 1)); k.bar('inn', w(e, 0), w(e, 1.05), 0.04, 0.04, I(rgb(120, 122, 122), 1)); if (i % 2) { const m = IN(i, 0.75, y); k.box('inn', m[0], y - 0.44, m[2], 0.5, 0.03, 0.06, i, I(rgb(255, 240, 214), 9, 3)); } });
    }
  }
  k.detail(() => { for (const [i, e, y] of [[3, 0.8, 0.06], [7, 0.82, 4.6], [10, 0.78, 0.06], [13, 0.8, 9], [33, 0.82, 0.06], [36, 0.8, 4.6], [39, 0.82, 9], [42, 0.8, 0.06], [45, 0.8, 4.6], [5, 0.8, 0.06]]) { const q = IN(i, e, y); guest(k, q[0], y, q[2], i * 1.7, false, [rgb(44, 48, 60), rgb(150, 144, 134), rgb(96, 62, 54)][i % 3], rgb(26, 23, 21), 2); } });
  // the mouth: a wall of glass across the egg, three floors behind it
  const f0 = p.face(cut + 3, 20, cut + 3, -20), f = f0.n[0] * p.t[0] + f0.n[1] * p.t[1] < 0 ? f0 : p.face(cut + 3, -20, cut + 3, 20);
  const wAt = (y: number) => {
    // half the shell's width where the wall stands
    let lo = 0;
    for (let v = 0; v < 24; v += 0.25) {
      const s = S(y), q = Math.atan2(v / s, (cut + 3) / s), i = Math.round((((q / (Math.PI * 2)) * M) % M) + M) % M;
      if (Math.hypot(R[i][0], R[i][1]) * s >= Math.hypot(v, cut + 3)) lo = v;
    }
    return lo;
  };
  const m = f.len / 2, floor = [0.1, 4.6, 9, 13.2];
  for (let i = 0; i < 3; i++) {
    const w = (Math.min(wAt(floor[i] + 0.5), wAt(floor[i + 1] - 0.2)) || 6) - 1;
    hall(f, m - w, m + w, floor[i], floor[i + 1] - 0.3, { deep: 6, floor: rgb(186, 174, 156), wall: wood, ceil: rgb(206, 200, 188), lights: i ? 'discs' : 'lines', col: DARK, pane: 1.5, bars: i ? [floor[i] + 1.1] : [], doors: i ? [] : [m - 3.4, m + 3.4], turn: i ? [] : [m], seed: 81 + i, people: i ? 2 : 5, desk: i ? NaN : m + 6, lifts: 0, gates: 0, seats: i ? [m - w * 0.5] : [], mirror: 1.15 });
    f.box('metal', m - w, m + w, floor[i + 1] - 0.35, floor[i + 1], -0.3, 0.08, L(rgb(190, 188, 182)));
  }
  // pale tubes that carry the hood down to the ground
  for (let i = 16; i <= 32; i++) {
    const q = R[i];
    for (let j = 0; j < 7; j++) if (q[0] * S(ys[j]) > lim(ys[j]) - 1 && q[0] * S(ys[j]) < lim(ys[j]) + 4) k.bar('metal', p.p(q[0] * S(ys[j]) * 0.98, ys[j], q[1] * S(ys[j]) * 0.98), p.p(q[0] * S(ys[j + 1]) * 0.98, ys[j + 1], q[1] * S(ys[j + 1]) * 0.98), 0.45, 0.45, L(rgb(190, 192, 192)), [1, 0, 0]);
  }
  f.letters('yeouido_hall', m, 4.65, 0.7, { col: rgb(210, 208, 202), d: 0.25, t: 0.08, night: 0.8 });
  // the glazed bridge over to the tower
  const w = 2.2, u = -16.9, s0 = p.face(u - w, 18, u - w, 28.4), s1 = p.face(u + w, 28.4, u + w, 18);
  for (const s of [s0, s1]) {
    s.glass(0, s.len, 7.6, 11, 0, { nu: 5, nv: 1, col: rgb(150, 170, 172), line: 0.05, use: 3 });
    s.box('metal', 0, s.len, 7.2, 7.6, -0.2, 0.1, L(shade(clad, 0.8)));
    s.box('metal', 0, s.len, 11, 11.3, -0.2, 0.1, L(clad));
  }
  k.cap('metal', p.rect(u - w, u + w, 18, 28.4), 11.3, L(clad, 1.5, 1.5));
  k.cap('metal', p.rect(u - w, u + w, 18, 28.4), 7.2, L(white, 1.5, 1.5), true);
  // the ground round it: slabs before the mouth, beds that follow the shell, seats, lamps, posts
  paving(k, p.rect(-44, -23, -15, 15), rgb(150, 146, 138), 0.6, { lines: [-12, -6, 0, 6, 12].map((v) => [p.xz(-43.8, v), p.xz(-24, v)] as [V2, V2]), col: rgb(114, 110, 104), w: 0.3 });
  const arc = (i: number, e: number): V2 => { const r = R[i % M], l = Math.hypot(...r); return p.xz(r[0] * (1 + e / l), r[1] * (1 + e / l)); };
  for (const [a, b] of EGGBEDS) {
    const n: number[] = []; for (let i = a; i <= b; i++) n.push(i);
    bed(k, [...n.map((i) => arc(i, 1.2)), ...n.slice().reverse().map((i) => arc(i, 3.6))], { seed: 500 + a, h: 0.4, pines: [4.4, 3.6, 4], dense: 1, col: rgb(140, 137, 131) });
  }
  k.detail(() => {
    for (const i of [6, 12, 36, 42]) { const q = arc(i, 5), e = arc(i + 1, 4.6); bench(k, q, [q[0] + (e[0] - q[0]) * 0.55, q[1] + (e[1] - q[1]) * 0.55], { wood: true }); }
    bollards(k, p.xz(-43.4, -12), p.xz(-43.4, 12), 9, 0.1, 0.85, true);
    for (const v of [-13.6, 13.6]) { const q = p.xz(-36, v); post(k, q[0], q[1], 4.6, p.yaw, { col: rgb(52, 54, 56) }); }
    camera(f, m - 6.5, 4, 0.1), camera(f, m + 6.5, 4, 0.1);
  });
}
