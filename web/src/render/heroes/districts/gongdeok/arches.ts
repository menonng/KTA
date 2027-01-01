// 마포대로 47: tall strips of blue glass between beige piers, over three storeys of arches with a clinic, a salon or an eating house in each;
// a round corner with a café looking both ways.
import { Face, inset, rgb, rng, shade, type Kit, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import type { NameId } from '../../letters';
import { fitOut } from '../../trades';
import { coffee, salon } from '../itaewon/rooms';
import { boardLamp, camera, condenser, doors, drain, gas, meters } from '../ydp/fittings';
import { back, coping, grid, hedge, L, parapet, roofRow, STEEL, topGear, WARM, WHITE } from './parts';

const N = (id: string) => `gongdeok_${id}` as NameId;

/** Plan from the map, its corner drawn as the quarter circle it is; heights and bays from three photographs of 2022-11 (the top is in none). */
export function archClinics(k: Kit) {
  const C: V2 = [1913.88, 1904.69], R = 4.38, A0 = -0.733, A1 = -2.295, ARC = R * (A0 - A1), G = 12, H = 3.4, n = 13, T = 57.4;
  /** On the round corner: s along it from 삼개로 to 마포대로, d out of it. */
  const P = (s: number, d = 0): V2 => { const a = A0 + ((A1 - A0) * s) / ARC; return [C[0] + (R + d) * Math.cos(a), C[1] + (R + d) * Math.sin(a)]; };
  const W: V2 = [1888.6, 1921.6], E: V2 = [1924.6, 1910.2], F = new Face(k, P(ARC), W), w = F.len;
  const beige = L(rgb(172, 162, 144), 1.5, 0.85), grey = L(rgb(150, 142, 130), 1.5, 0.62), pink = L(rgb(136, 116, 109)), light = L(rgb(172, 164, 150)), cor = L(rgb(150, 138, 122), 1.6, 0), coal = L(rgb(46, 48, 52)), wood = L(rgb(70, 54, 46), 1.4, 0);
  const blue = rgb(44, 62, 108), dk = rgb(30, 34, 58), frame = L(rgb(66, 68, 72));
  const at3 = (s: number, y: number, d: number): V3 => { const p = P(s, d); return [p[0], y, p[1]]; }, nr = (s: number): V3 => { const p = P(s, 1), q = P(s); return [p[0] - q[0], 0, p[1] - q[1]]; };
  /** A curved strip of wall; `th`: with a top and an underside back to d - th. */
  const hoop = (m: Mat, s0: number, s1: number, y0: number, y1: number, d: number, l: Look, th = 0, uv?: (s: number, y: number) => V2) => {
    const c = Math.max(1, Math.round((s1 - s0) / 0.58)), U = uv ?? ((s: number, y: number): V2 => [s, y]);
    for (let i = 0; i < c; i++) {
      const a = s0 + ((s1 - s0) * i) / c, b = s0 + ((s1 - s0) * (i + 1)) / c, q = [at3(a, y0, d), at3(b, y0, d), at3(b, y1, d), at3(a, y1, d)];
      k.tri(m, q[0], q[1], q[2], l, [U(a, y0), U(b, y0), U(b, y1)], [nr(a), nr(b), nr(b)]), k.tri(m, q[0], q[2], q[3], l, [U(a, y0), U(b, y1), U(a, y1)], [nr(a), nr(b), nr(a)]);
      if (th) k.quad(m, at3(a, y1, d), at3(b, y1, d), at3(b, y1, d - th), at3(a, y1, d - th), l), k.quad(m, at3(a, y0, d - th), at3(b, y0, d - th), at3(b, y0, d), at3(a, y0, d), l);
    }
    if (th) for (const [s, e, g] of [[s0, d - th, d], [s1, d, d - th]]) k.quad(m, at3(s, y0, e), at3(s, y0, g), at3(s, y1, g), at3(s, y1, e), l);
  };
  const bent = (s0: number, s1: number, y0: number, y1: number, d: number, pw: number, col: RGB, use = 0, line = 0.03) => hoop('glass', s0, s1, y0, y1, d, { col, aux: [-line / pw, line / (y1 - y0), use] }, 0, (s, y) => [700 + (s - s0) / pw, Math.round(y0 * 3) + (y - y0) / (y1 - y0)]);
  /** Letters one by one round the corner. */
  const round = (t: string, f: string, y: number, h: number, mid: number, step: number, o: { col: RGB; d: number; t: number; day?: number; night?: number; side?: RGB }) => {
    const c = [...t], tot = c.reduce((a, q) => a + (q === ' ' ? 0.5 : 1) * step, 0);
    let s = mid - tot / 2;
    for (const q of c) { const e = (q === ' ' ? 0.5 : 1) * step; if (q !== ' ') { const g = new Face(k, P(s + e / 2 - 0.3), P(s + e / 2 + 0.3)); g.letters({ t: q, f }, g.len / 2, y, h, o); } s += e; }
  };

  // ---- the tower: strips of glass all the way up, each storey a vent, a window, a darker panel
  const strip = (pane: (y0: number, y1: number, nu: number, col: RGB, use: number) => void, i: number) => {
    for (let j = 0; j < n; j++) {
      const y = G + j * H;
      if (y > T - 3) break;
      pane(y, y + 0.45, 2, blue, 0), pane(y + 0.45, y + 1.75, 1, (i * 5 + j * 3) % 13 ? blue : rgb(78, 74, 82), 0), pane(y + 1.75, Math.min(y + H, T - 1.8), 1, (i * 3 + j * 7) % 11 ? dk : rgb(54, 46, 50), -1);
    }
  };
  const cols = Array.from({ length: 8 }, (_, i) => [1.58 + i * 2.96, 3.33 + i * 2.96] as V2), top = T - 1.8;
  F.wall('stone', 0, w, G, T, cols.map(([a, b]) => ({ u0: a, u1: b, y0: G, y1: top })), beige);
  cols.forEach(([a, b], i) => {
    F.reveal('stone', { u0: a, u1: b, y0: G, y1: top }, 0.3, beige);
    strip((y0, y1, nu, col, use) => F.glass(a, b, y0, y1, -0.3, { nu, nv: 1, col, line: 0.011, use }), i);
    k.detail(() => {
      for (let j = 0; G + j * H < top - 1; j++) for (const [y, h] of [[0, 0.03], [0.45, 0.025], [1.75, 0.035]]) F.box('metal', a, b, G + j * H + y - h, G + j * H + y + h, -0.3, -0.22, frame);
      for (let j = 0; G + j * H < top - 1; j++) F.box('metal', (a + b) / 2 - 0.025, (a + b) / 2 + 0.025, G + j * H, G + j * H + 0.45, -0.3, -0.22, frame);
      for (const u of [a, b]) F.box('metal', Math.max(a, u - 0.04), Math.min(b, u + 0.04), G, top, -0.3, -0.21, frame);
    });
  });
  { let s0 = 0; const st: V2[] = [[0.35, 1.5], [2.45, 4.15], [5, 6.5]];
    for (const [i, [a, b]] of st.entries()) {
      hoop('stone', s0, a, G, T, 0, beige), (s0 = b), hoop('stone', a, b, top, T, 0, beige);
      strip((y0, y1, nu, col, use) => bent(a, b, y0, y1, -0.25, (b - a) / nu, col, use, 0.04), i + 3);
      for (const [s, e, g] of [[a, 0, -0.25], [b, -0.25, 0]]) k.quad('stone', at3(s, G, e), at3(s, G, g), at3(s, top, g), at3(s, top, e), beige);
    }
    hoop('stone', s0, ARC, G, T, 0, beige); }

  // ---- three storeys of arches
  const r0 = 8.85, rise = 0.9, S3 = 7.35, seg = 12, D = -0.5, X = Array.from({ length: 4 }, (_, i) => 3.55 + i * 5.9), h2 = 2.2, end = 23.6;
  const arch = (c: number, h: number, q: (x: number, y: number, d: number) => V3) => {
    const pt = (j: number): V2 => [c - h * Math.cos((j * Math.PI) / seg), r0 + rise * Math.sin((j * Math.PI) / seg) ** 0.8];
    for (let j = 0; j < seg; j++) {
      const [x0, p0] = pt(j), [x1, p1] = pt(j + 1), o = (x: number, p: number): V2 => [x + ((x - c) / h) * 0.24, p + 0.26];
      k.quad('stone', q(x0, p0, 0), q(x1, p1, 0), q(x1, G - 0.6, 0), q(x0, G - 0.6, 0), light, [[x0, p0], [x1, p1], [x1, G - 0.6], [x0, G - 0.6]]);
      k.quad('stone', q(x1, p1, 0.1), q(x0, p0, 0.1), q(x0, p0, D), q(x1, p1, D), cor);
      const e0 = o(x0, p0), e1 = o(x1, p1);
      k.quad('stone', q(x0, p0, 0.1), q(x1, p1, 0.1), q(...e1, 0.1), q(...e0, 0.1), cor), k.quad('stone', q(...e0, 0.1), q(...e1, 0.1), q(...e1, 0), q(...e0, 0), cor);
    }
  };
  const onF = (x: number, y: number, d: number) => F.at(x, y, d), onC = (s: number, y: number, d: number) => at3(s, y, d);
  /** Blocks of two other stones in courses over an arch, as they are laid there. */
  const blocks = (q: (x: number, y: number, d: number) => V3, a: number, b: number, c: number, sd: number) => k.detail(() => {
    const r = rng(sd), bw = 0.72, bh = 0.44;
    for (let j = 0; j < 4; j++) for (let i = -1; a + i * bw < b; i++) {
      const y = 9.66 + j * bh, x0 = Math.max(a, a + i * bw + (j % 2) * 0.36), x1 = Math.min(b, a + (i + 1) * bw + (j % 2) * 0.36), m = Math.abs((x0 + x1) / 2 - c);
      if (x1 - x0 < 0.1 || (j === 0 && m < 1.3)) continue;
      const l = Math.abs(m - 1.1 - j * 0.25) < 0.55 || r() < 0.12 ? pink : L(shade(light.col, 0.9 + 0.2 * r()));
      const e = 0.012, N0 = q === onC ? Math.max(1, Math.round((x1 - x0) / 0.4)) : 1;
      for (let z = 0; z < N0; z++) { const p = x0 + e + ((x1 - x0 - 2 * e) * z) / N0, t = x0 + e + ((x1 - x0 - 2 * e) * (z + 1)) / N0; k.quad('stone', q(p, y + e, 0.014), q(t, y + e, 0.014), q(t, y + bh - e, 0.014), q(p, y + bh - e, 0.014), l); }
    }
  });
  const S0 = 0.6, S1 = 6.25, SM = (S0 + S1) / 2;
  X.forEach((c, i) => { arch(c, h2, onF), blocks(onF, c - 2.95, c + 2.95, c, 20 + i), F.box('stone', c - 0.2, c + 0.2, r0 + rise - 0.1, r0 + rise + 0.62, 0, 0.3, cor), F.box('metal', c - 0.13, c + 0.13, r0 + rise - 0.2, r0 + rise - 0.1, 0.02, 0.26, coal); });
  arch(SM, (S1 - S0) / 2, onC), blocks(onC, 0.05, ARC - 0.05, SM, 29), hoop('stone', SM - 0.2, SM + 0.2, r0 + rise - 0.1, r0 + rise + 0.62, 0.3, cor, 0.3);
  // piers: coursed stone with a plinth and a moulding where the arches spring
  const piers: V2[] = [[0, X[0] - h2], ...X.slice(0, 3).map((c, i): V2 => [c + h2, X[i + 1] - h2]), [X[3] + h2, end + 0.9]];
  for (const [a, b] of piers) {
    F.rect('stone', a, b, 0, G - 0.6, 0, grey);
    F.box('stone', a - (a ? 0.03 : 0), b + 0.03, 0, 0.55, 0, 0.06, L(rgb(110, 104, 98), 1.5, 0)), F.box('stone', a - (a ? 0.05 : 0), b + 0.05, r0 - 0.24, r0, -0.1, 0.13, cor);
    for (const [u, e, g] of [[a, D, 0], [b, 0, D]]) if (u) new Face(k, F.xz(u, e), F.xz(u, g)).rect('stone', 0, -D, 0, r0 + 0.05, 0, grey);
  }
  for (const [a, b] of [[0, S0], [S1, ARC]]) hoop('stone', a, b, 0, G - 0.6, 0, grey), hoop('stone', a, b, 0, 0.55, 0.06, L(rgb(110, 104, 98), 1.5, 0), 0.06), hoop('stone', a, b, r0 - 0.24, r0, 0.13, cor, 0.13);
  for (const [s, e, g] of [[S0, 0, -1.2], [S1, -1.2, 0]]) k.quad('stone', at3(s, 0, e), at3(s, 0, g), at3(s, r0 + 0.05, g), at3(s, r0 + 0.05, e), grey);
  // the cornice between arches and tower, round the corner too
  for (const [y0, y1, d] of [[G - 0.6, G - 0.3, 0.3], [G - 0.3, G, 0.52]]) F.box('stone', 0, w + 0.1, y0, y1, 0, d, cor), hoop('stone', 0, ARC, y0, y1, d, cor, d);
  // the plain end, with the way down to the rooms under it
  F.rect('stone', end + 0.9, w, 0, G - 0.6, 0, beige), F.box('stone', end + 0.9, w, 0, 0.5, 0, 0.05, L(rgb(110, 104, 98), 1.5, 0));

  // ---- behind the glass. Third floor: the ear clinic in every arch, its name a letter a window, a blue strip along the sill
  const strip3 = L(rgb(40, 56, 104)), strip4 = L(rgb(58, 118, 156));
  X.forEach((c, i) => {
    const a = c - h2, b = c + h2;
    F.glass(a, b, S3, r0 + rise, D, { nu: 2, nv: 1, col: rgb(66, 74, 92), line: 0.05, use: 2 });
    F.box('stone', a, b, S3 - 0.15, S3, D - 0.05, -0.05, cor);
    k.detail(() => {
      F.rect('metal', a + 0.05, a + 2.7, S3 + 0.08, S3 + 0.38, D + 0.035, strip3), F.rect('metal', a + 2.7, b - 0.05, S3 + 0.08, S3 + 0.38, D + 0.035, strip4);
      F.letters(N('ent_en'), a + 1.37, S3 + 0.16, 0.13, { col: WHITE, d: D + 0.04, t: 0, day: 0.05, night: 0.3 }), F.letters(N('ent'), b - 0.85, S3 + 0.16, 0.14, { col: WHITE, d: D + 0.04, t: 0, day: 0.05, night: 0.3 });
      const t = ['이비', '인후', '인후', '과'][i];
      [...t].forEach((q, j) => F.letters({ t: q, f: 'extra' }, c + (t.length > 1 ? (j - 0.5) * 1.9 : -0.95), 8.15, 0.66, { col: rgb(214, 218, 220), d: D + 0.04, t: 0, day: 0.06, night: 0.4 }));
    });
  });
  bent(S0, S1, S3, r0 + rise, D + 0.1, 1.9, rgb(66, 74, 92), 2, 0.04), hoop('stone', S0, S1, S3 - 0.15, S3, -0.05, cor, 0.4);
  k.detail(() => { hoop('metal', S0 + 0.05, 3.9, S3 + 0.08, S3 + 0.4, D + 0.13, strip3), hoop('metal', 3.9, S1 - 0.05, S3 + 0.08, S3 + 0.4, D + 0.13, strip4), round('이비인후과', 'extra', 8.1, 0.66, SM, 1.02, { col: rgb(214, 218, 220), d: D + 0.14, t: 0, day: 0.06, night: 0.4 }); });

  // second floor: the café round the corner and in the first bay, a salon, the surgeon's drawn curtains
  const Y = 4, Y1 = 6.05;
  const Q = new Face(k, P(S0, -0.1), P(S1, -0.1));
  for (const [y, m, dn] of [[Y, rgb(124, 104, 84), false], [Y1, rgb(86, 82, 78), true]] as [number, RGB, boolean][]) k.cap('inn', Array.from({ length: 11 }, (_, i) => P(S0 + ((S1 - S0) * i) / 10, -0.12)), y, { col: m, aux: [0, 0.8, 1] }, dn);
  coffee(k, Q, [0, Q.len, Y, Y1], 0.05, 471, { deep: 5, wall: rgb(146, 132, 116), people: 0.3, bar: [2.9, 5.2] });
  hoop('pane', S0, S1, Y, Y1, -0.12, { col: [1, 1, 1], aux: [0.22, 1.5, 0] });
  for (let i = 0; i <= 4; i++) { const s = S0 + ((S1 - S0) * i) / 4; hoop('metal', s - 0.035, s + 0.035, Y, Y1, -0.04, frame, 0.1); }
  hoop('metal', S0, S1, Y, Y + 0.08, -0.03, frame, 0.1);
  const glaze = (a: number, b: number, y0: number, y1: number, c: number, l: Look = frame, tr?: number) => { for (let i = 0; i <= c; i++) { const u = a + ((b - a) * i) / c; F.box('metal', Math.max(a, u - 0.03), Math.min(b, u + 0.03), y0, y1, D, D + 0.09, l); } for (const y of [y0 + 0.035, y1 - 0.035, ...(tr ? [tr] : [])]) F.box('metal', a, b, y - 0.035, y + 0.035, D, D + 0.08, l); };
  { const [a, b] = [X[0] - h2, X[0] + h2];
    fitOut(k, F, a, b, Y, Y1, D, ['cafe'], 4), F.pane(a, b, Y, Y1, D + 0.01, 0.3, 1.6), glaze(a, b, Y, Y1, 2);
    k.detail(() => { F.rect('metal', a + 0.04, b - 0.04, Y + 0.06, Y + 0.62, D + 0.03, L(rgb(122, 42, 46))); for (const s of [-1.05, 1.1]) F.letters(N(s < 0 ? 'cafe' : 'cafe2'), X[0] + s, Y + 0.22, 0.24, { col: rgb(214, 204, 200), d: D + 0.035, t: 0, day: 0.04, night: 0.3 }); }); }
  { const [a, b] = [X[1] - h2, X[1] + h2];
    salon(k, F, [a, b, Y, Y1], D, 473, 4.6), F.pane(a, b, Y, Y1, D, 0.2, 1.4), glaze(a, b, Y, Y1, 2), glaze(a + 3.3, b, Y, Y1, 1);
    k.detail(() => F.letters(N('hair'), X[1] - 0.4, Y + 0.5, 0.2, { col: rgb(206, 208, 206), d: D + 0.012, t: 0, day: 0.04, night: 0.3 })); }
  for (const i of [2, 3]) {
    const a = X[i] - h2, b = X[i] + h2, r = rng(480 + i), g = i === 2 ? rgb(138, 146, 118) : rgb(152, 156, 140);
    F.rect('inn', a, b, Y, Y1, D - 0.32, { col: shade(g, 0.5), aux: [0.05, 2, 1] });
    // (curtains in folds right behind the glass, lit from the rooms)
    k.detail(() => { for (let u = a; u < b - 0.01; u += 0.11) { const z = D - 0.14 - 0.07 * r(), c = shade(g, 0.72 + 0.4 * r()), q = (p: number, e: number, y: number) => F.at(p, y, e); k.quad('inn', q(u, z, Y + 0.04), q(u + 0.06, z + 0.05, Y + 0.04), q(u + 0.06, z + 0.05, Y1 - 0.05), q(u, z, Y1 - 0.05), { col: c, aux: [0.03, 0.6, 1] }), k.quad('inn', q(u + 0.06, z + 0.05, Y + 0.04), q(Math.min(b, u + 0.11), z, Y + 0.04), q(Math.min(b, u + 0.11), z, Y1 - 0.05), q(u + 0.06, z + 0.05, Y1 - 0.05), { col: shade(c, 0.85), aux: [0.03, 0.6, 1] }); } });
    F.pane(a, b, Y, Y1, D, 0.14, 1.5), glaze(a, b, Y, Y1, i === 2 ? 2 : 3);
    if (i === 2) k.detail(() => { F.letters(N('breast'), X[2], Y + 1.3, 0.34, { col: rgb(96, 152, 62), d: D + 0.012, t: 0, day: 0.08, night: 0.4 }), F.letters(N('b3'), X[2], Y + 0.35, 0.19, { col: rgb(206, 212, 200), d: D + 0.012, t: 0, day: 0.05, night: 0.35 }); });
  }

  // ---- the boards, each of its own make
  const board = (a: number, b: number, y0: number, y1: number, d0: number, d1: number, l: Look) => { F.box('metal', a, b, y0, y1, d0, d1, l); k.detail(() => { for (const [p, q, e, f] of [[a, b, y0 - 0.02, y0 + 0.03], [a, b, y1 - 0.03, y1 + 0.02]]) F.box('metal', p - 0.02, q + 0.02, e, f, d1 - 0.02, d1 + 0.02, L(shade(l.col, 0.6))); }); };
  hoop('metal', 0.1, ARC, 6.1, 7.2, 0.3, coal, 0.75), F.box('metal', 0, X[0] + h2 + 0.5, 6.1, 7.2, -0.45, 0.3, coal);
  round('가비 커피', 'extra', 6.4, 0.5, 2.9, 0.72, { col: WHITE, side: rgb(112, 40, 42), d: 0.32, t: 0.08, day: 0.14, night: 1.2 });
  k.detail(() => { F.letters(N('cafe2'), 1.4, 6.56, 0.2, { col: rgb(206, 206, 200), d: 0.31, t: 0.02, day: 0.1, night: 0.9 }), round('GABI COFFEE', 'semi', 6.5, 0.17, 5.6, 0.17, { col: rgb(206, 206, 200), d: 0.31, t: 0.01, day: 0.1, night: 0.8 }); });
  { const a = X[1] - 2.35, b = X[1] + 2.9; board(a, b, 6.1, 7.15, -0.45, 0.34, coal); k.detail(() => { const s = L(rgb(150, 152, 156)); for (const [p, q, e, f] of [[a, b, 6.1, 6.2], [a, b, 7.05, 7.15], [a, a + 0.1, 6.1, 7.15], [b - 0.1, b, 6.1, 7.15]]) F.box('metal', p, q, e, f, 0.3, 0.42, s); });
    F.plate('face', Array.from({ length: 18 }, (_, i) => [a + 0.75 + Math.cos(i * 0.349) * 0.3, 6.62 + Math.sin(i * 0.349) * 0.3] as V2), 0.34, 0.38, { col: rgb(186, 188, 190), aux: [0.1, 0.9, 0] }), F.letters(N('hair'), X[1] + 0.65, 6.42, 0.42, { col: rgb(206, 208, 210), side: rgb(70, 72, 76), d: 0.35, t: 0.06, day: 0.1, night: 1.1 }); }
  board(X[2] - h2, X[3] + h2, 6.15, 7.05, -0.45, 0.28, coal), F.letters(N('b3'), (X[2] + X[3]) / 2, 6.38, 0.46, { col: WHITE, side: rgb(70, 110, 66), d: 0.29, t: 0.07, day: 0.12, night: 1.15, track: 0.12 });
  // over the arches: the pain clinic's green letters, the ear clinic's with its red shell, both on dark rails
  for (const [a, b] of [[X[0] - 2.5, X[0] + 2.5], [X[1] - 1.9, X[2] + 2.5]]) F.box('metal', a, b, 10.42, 10.52, 0.05, 0.2, coal), F.box('metal', a, b, 10.72, 10.8, 0.05, 0.2, coal);
  F.letters(N('pain'), X[0], 10.38, 0.47, { col: rgb(86, 168, 84), side: rgb(40, 62, 42), d: 0.2, t: 0.12, day: 0.1, night: 1.1, fit: 4.9 });
  F.letters(N('ent'), X[1] + 3.35, 10.34, 0.66, { col: rgb(206, 198, 180), side: rgb(84, 72, 58), d: 0.2, t: 0.14, day: 0.08, night: 1.05, track: 0.12 });
  F.plate('face', Array.from({ length: 16 }, (_, i) => [X[1] - 1.35 + Math.cos(i * 0.3927) * (0.36 + 0.05 * Math.cos(i * 1.18)), 10.68 + Math.sin(i * 0.3927) * 0.34] as V2), 0.2, 0.34, { col: rgb(176, 66, 48), aux: [0.1, 1, 0] }, L(rgb(96, 40, 32)));
  hoop('metal', 1.2, ARC - 0.6, 10.05, 10.33, 0.2, strip3, 0.18), round('맑은치과의원', 'extra', 10.42, 0.66, 3.8, 0.9, { col: rgb(186, 176, 156), side: rgb(84, 76, 62), d: 0.1, t: 0.16, day: 0.05, night: 1 });
  k.detail(() => { round('맑은치과의원', 'extra', 10.13, 0.13, 3.9, 0.17, { col: WHITE, d: 0.21, t: 0, day: 0.1, night: 0.6 }); });
  // windows of the clinic over them
  k.detail(() => { for (const [i, id] of [[0, 't3'], [2, 't2'], [3, 't1'], [5, 't2']] as [number, string][]) F.letters(N(id), (cols[i][0] + cols[i][1]) / 2, G + 0.85, 0.5, { col: rgb(196, 200, 204), d: -0.285, t: 0, day: 0.06, night: 0.4 }); });

  // ---- the street: noodles, pharmacy beside the stairs, beef, the house's own door under its slab
  const M = 2.55, doorIn = (a: number, b: number, l: Look = L(STEEL)) => doors(F, a, b, 0.1, 2.2, D + 0.04, l), sill = (a: number, b: number) => F.box('stone', a, b, 0, 0.1, D - 0.05, 0.08, L(rgb(118, 114, 106), 0.9, 0));
  { const [a, b] = [X[0] - h2, X[0] + h2]; sill(a, b), fitOut(k, F, a, b, 0.1, M, D, ['cafe'], 0, rgb(122, 92, 70)), glaze(a, b, 0.1, M, 4, L(rgb(50, 44, 42)), 2.24), doorIn(a + 1.1, a + 3.3);
    board(a - 0.35, b + 0.05, M, 3.9, -0.55, 0.32, coal), F.letters(N('b4'), X[0] - 0.35, 2.95, 0.56, { col: WHITE, d: 0.33, t: 0.07, day: 0.14, night: 1.2, lean: 0.12 }), F.box('face', b - 1.0, b - 0.3, 2.9, 3.5, 0.32, 0.36, { col: rgb(156, 46, 42), aux: [0.1, 0.9, 0] }), k.detail(() => void F.letters(N('open24'), b - 0.65, 3.08, 0.25, { col: WHITE, d: 0.365, t: 0.01, day: 0.12, night: 1.1 }));
    F.box('metal', a - 0.4, b + 0.1, 3.86, 3.98, -0.5, 0.55, coal); for (let i = 0; i < 5; i++) boardLamp(F, a + 0.3 + i * 0.95, 3.9, 0.34, 0.34);
    k.detail(() => { F.box('metal', b - 1, b - 0.12, 0.9, 1.95, D + 0.02, D + 0.05, L(rgb(178, 170, 158))), F.pic('menu', b - 0.96, b - 0.16, 0.95, 1.9, D + 0.055, 0.2, 0, 'sign');
      for (const [u, h] of [[a + 0.35, 0.5], [a + 0.85, 0.42], [b - 0.3, 0.46]]) { const p = F.xz(u, 0.35); k.tube('conc', p[0], p[1], 0.17, 0, h, L(rgb(186, 184, 178)), 12), k.shrub(p[0], h - 0.03, p[1], 0.36, Math.round(u * 90)); } }); }
  { const [a, b] = [X[1] - h2, X[1] + h2], m = a + 1.85; sill(a, b);
    // the stairs up: a dark hall with a poster stand, then the chemist behind his green door
    fitOut(k, F, a, m, 0.1, M, D, ['lobby'], 1, rgb(150, 128, 104)), glaze(a, m, 0.1, M, 1, frame, 2.24), fitOut(k, F, m + 0.08, b, 0.1, 2.3, D, ['beauty'], 2), glaze(m + 0.08, b, 0.1, 2.3, 2, L(rgb(38, 84, 64)));
    F.box('metal', m, m + 0.08, 0, M, D - 0.02, D + 0.14, L(rgb(38, 84, 64))), F.box('metal', m, b, 2.28, 2.72, -0.45, 0.02, L(rgb(36, 84, 62))), k.detail(() => void F.letters(N('b5'), (m + b) / 2, 2.38, 0.24, { col: WHITE, d: 0.02, t: 0.03, day: 0.12, night: 1.1 }));
    F.box('metal', m + 0.1, m + 1.25, 0.12, 2.22, D + 0.05, D + 0.12, L(rgb(44, 96, 74))), F.letters(N('med'), m + 0.68, 1.05, 0.72, { col: WHITE, side: rgb(40, 84, 64), d: D + 0.12, t: 0.03, day: 0.1, night: 0.9 }), k.detail(() => void F.letters(N('b5'), m + 0.68, 0.4, 0.17, { col: rgb(206, 214, 206), d: D + 0.12, t: 0, day: 0.06, night: 0.6 }));
    board(m, b + 0.15, 2.74, 3.96, -0.5, 0.34, L(rgb(170, 162, 142))), k.detail(() => void F.letters(N('hair'), m + 1.72, 3.22, 0.24, { col: rgb(92, 88, 104), d: 0.345, t: 0.02, day: 0.05, night: 0.6 })), F.plate('face', Array.from({ length: 18 }, (_, i) => [m + 0.42 + Math.cos(i * 0.349) * 0.3, 3.35 + Math.sin(i * 0.349) * 0.3] as V2), 0.34, 0.37, { col: rgb(122, 126, 168), aux: [0.05, 0.7, 0] });
    board(a, m - 0.05, 2.74, 3.96, -0.5, 0.26, coal);
    for (const [u, y] of [[a + 0.9, 2.78], [a + 0.05, 3.36]]) F.box('metal', u, u + 0.84, y, y + 0.56, 0.26, 0.28, L(rgb(146, 46, 46)));
    k.detail(() => void F.letters(N('cafe'), a + 0.5, 3.0, 0.17, { col: WHITE, d: 0.265, t: 0.01, day: 0.1, night: 0.9 }));
    k.detail(() => { for (const [u, d, c] of [[a + 0.5, 0.5, rgb(150, 52, 48)], [a + 1.15, 0.75, rgb(174, 158, 84)], [m + 0.05, 0.55, rgb(176, 178, 174)]] as [number, number, RGB][]) { F.plate('metal', [[u - 0.3, 0.05], [u + 0.3, 0.05], [u + 0.3, 1.45], [u - 0.3, 1.45]], d, d + 0.03, L(c)); for (let i = 0; i < 5; i++) F.box('metal', u - 0.2, u + 0.2 - (i % 3) * 0.08, 0.4 + i * 0.19, 0.46 + i * 0.19, d + 0.03, d + 0.034, L(rgb(206, 202, 194))); F.wire('metal', [[u - 0.25, 1.3, d], [u - 0.25, 0.02, d - 0.35]], 0.025, frame), F.wire('metal', [[u + 0.25, 1.3, d], [u + 0.25, 0.02, d - 0.35]], 0.025, frame); } }); }
  { const [a, b] = [X[2] - h2, X[2] + h2]; sill(a, b), fitOut(k, F, a, b, 0.1, M, D, ['cafe'], 7, rgb(112, 82, 60)), glaze(a, b, 0.1, M, 5, L(rgb(150, 148, 142)), 2.24), doorIn(a + 0.1, a + 1.75);
    F.box('conc', a - 0.05, b + 0.05, M, 3.95, -0.55, 0.3, wood); k.detail(() => { for (let y = 2.72; y < 3.9; y += 0.2) F.box('metal', a - 0.05, b + 0.05, y, y + 0.02, 0.3, 0.315, L(rgb(44, 34, 30))); });
    F.letters(N('beef'), X[2] - 0.6, 2.95, 0.52, { col: rgb(206, 200, 188), side: rgb(40, 32, 28), d: 0.33, t: 0.08, day: 0.1, night: 1.1, lean: 0.08 });
    k.detail(() => { F.wire('metal', [[X[2] - 1.5, 3.72, 0.35], [X[2] - 1.3, 3.58, 0.35], [X[2] + 0.1, 3.58, 0.35], [X[2] + 0.3, 3.72, 0.35]], 0.05, L(rgb(120, 62, 52)));
      F.box('metal', b - 0.35, b + 0.35, 0.1, 1.75, 0.3, 0.36, L(rgb(44, 38, 38)), true), F.pic('menu', b - 0.31, b + 0.31, 0.2, 1.7, 0.365, 0.15, 0, 'sign'), F.box('metal', a - 0.95, a - 0.3, 0.5, 2.3, 0, 0.03, L(rgb(178, 174, 164))), F.letters(N('hair'), a - 0.62, 1.98, 0.14, { col: rgb(74, 70, 84), d: 0.032, t: 0, down: 1.3, day: 0.02, night: 0.1 }), F.box('metal', a - 0.9, a - 0.35, 0.56, 0.72, 0.03, 0.034, L(rgb(122, 126, 168)));
      for (const u of [a + 2.5, a + 3.2]) { const p = F.xz(u, 0.35); k.tube('conc', p[0], p[1], 0.2, 0, 0.42, L(rgb(90, 86, 82)), 12), k.shrub(p[0], 0.4, p[1], 0.55, Math.round(u * 70)); } }); }
  { const [a, b] = [X[3] - h2, X[3] + h2], m = X[3]; F.box('stone', a - 0.7, end + 0.9, M + 0.1, 3.95, D, 1.25, L(rgb(118, 104, 92), 1.5, 0.66)); sill(a, b), F.box('stone', a, b, 0, 0.1, 0.08, 0.9, L(rgb(128, 122, 114), 0.9, 0.5));
    fitOut(k, F, a, b, 0.1, M + 0.1, D - 0.6, ['lobby'], 3, rgb(150, 142, 128)); for (const [u, e, g] of [[a, D - 0.6, D], [b, D, D - 0.6]]) new Face(k, F.xz(u, e), F.xz(u, g)).rect('stone', 0, 0.6, 0, M + 0.1, 0, grey);
    k.detail(() => { const g = F.part(a, b, -0.6); for (const u of [0, 0.85, 3.55, 4.4]) g.box('metal', Math.max(0, u - 0.035), Math.min(4.4, u + 0.035), 0.1, M, D, D + 0.09, L(STEEL)); g.box('metal', 0, 4.4, 2.2, 2.28, D, D + 0.09, L(STEEL)); for (const u of [0.85, 2.2]) doors(g, u, u + 1.35, 0.1, 2.2, D + 0.05, L(STEEL));
      for (const u of [a + 0.6, m, b - 0.6]) k.quad('lamp', F.at(u - 0.16, M + 0.09, 0.3), F.at(u + 0.16, M + 0.09, 0.3), F.at(u + 0.16, M + 0.09, 0.62), F.at(u - 0.16, M + 0.09, 0.62), L(WARM));
      F.box('metal', a - 1.0, a - 0.62, 1.95, 2.25, 0, 0.03, L(rgb(42, 74, 116))), F.letters(N('no47'), a - 0.81, 2.02, 0.16, { col: WHITE, d: 0.032, t: 0.004, day: 0.03, night: 0.15 }), F.box('metal', a - 1.05, a - 0.55, 1.35, 1.8, 0, 0.03, L(rgb(112, 108, 98))); });
    F.letters(N('mokryeon'), m, 3.1, 0.44, { col: rgb(168, 138, 88), side: rgb(90, 70, 40), d: 1.26, t: 0.07, day: 0.02, night: 0.55, track: 0.2 });
    F.wash(a, b, M, 0.2, D + 0.1, rgb(40, 34, 24)); }
  // the corner under the café: an open porch, a stone wall set back with the bar's dark door, its posters in cases
  { const g = new Face(k, P(S0, -1.15), P(S1, -1.15)), l = g.len, floor = Array.from({ length: 11 }, (_, i) => P(S0 + ((S1 - S0) * i) / 10));
    k.cap('stone', [...floor, P(S1, -1.15), P(S0, -1.15)], 0.06, L(rgb(120, 116, 108), 0.6, 0.6)), k.cap('metal', [...floor, P(S1, -1.15), P(S0, -1.15)], M, L(rgb(116, 112, 104), 1.2, 0.3), true);
    g.wall('stone', 0, l, 0, M, [{ u0: 1.3, u1: 2.9, y0: 0.06, y1: 2.25 }], L(rgb(128, 114, 98), 0.9, 0.45)), g.reveal('stone', { u0: 1.3, u1: 2.9, y0: 0.06, y1: 2.25 }, 0.2, grey), fitOut(k, g, 1.3, 2.9, 0.1, 2.25, -0.2, ['lobby'], 5, rgb(70, 54, 50)), g.pane(1.3, 2.9, 0.1, 2.25, -0.19, 0.4, 1), doors(g, 1.3, 2.9, 0.1, 2.25, -0.16, L(rgb(120, 104, 76)));
    k.detail(() => { for (const [u, c] of [[3.35, rgb(166, 164, 158)], [4.15, rgb(150, 62, 58)]] as [number, RGB][]) { g.box('metal', u, u + 0.65, 0.5, 2.0, 0, 0.12, L(rgb(58, 54, 52))), g.rect('face', u + 0.05, u + 0.6, 0.55, 1.95, 0.125, { col: c, aux: [0.05, 0.5, 0] }); for (let i = 0; i < 6; i++) g.rect('metal', u + 0.12, u + 0.52 - (i % 3) * 0.1, 0.75 + i * 0.14, 0.79 + i * 0.14, 0.128, L(rgb(74, 66, 60))); }
      for (const s of [1.6, 3.4, 5.2]) { const p = P(s, -0.5); k.quad('lamp', [p[0] - 0.1, M - 0.01, p[1] - 0.1], [p[0] + 0.1, M - 0.01, p[1] - 0.1], [p[0] + 0.1, M - 0.01, p[1] + 0.1], [p[0] - 0.1, M - 0.01, p[1] + 0.1], L(WARM)); }
      for (const s of [1.2, 3.4, 5.6]) { const p = P(s, 2.1); k.tube('metal', p[0], p[1], 0.06, 0, 0.85, L(rgb(38, 40, 44)), 10), k.tube('metal', p[0], p[1], 0.065, 0.66, 0.76, L(rgb(176, 174, 166)), 10); } });
    hoop('metal', 0.1, ARC - 0.1, M, 3.95, 0.3, coal, 0.7), round('달무리 라운지', 'extra', 3.0, 0.5, SM, 0.72, { col: rgb(190, 166, 118), side: rgb(104, 86, 56), d: 0.31, t: 0.1, day: 0.08, night: 1.1 }); }
  // the end: a gilt board, a glass barrel over the stairs down, a low bed along the wall
  { const a = end + 1.7, b = w - 0.6; board(a, b, 2.95, 3.75, 0, 0.22, L(rgb(150, 118, 66))), F.letters(N('vip'), (a + b) / 2, 3.14, 0.44, { col: WHITE, side: rgb(110, 84, 44), d: 0.23, t: 0.07, day: 0.12, night: 1.1 });
    const s0 = a + 0.2, s1 = b - 0.7, br = 1.45, ht = 1.35, bow = (i: number): V2 => { const t = (i / 6) * 1.5708; return [br * Math.sin(t), ht + 0.95 * Math.cos(t)]; };
    for (let i = 0; i < 6; i++) { const [d0, y0] = bow(i), [d1, y1] = bow(i + 1), pn: Look = { col: rgb(120, 134, 134), aux: [-0.03, 0.03, -1] }; k.quad('glass', F.at(s0, y1, d1), F.at(s1, y1, d1), F.at(s1, y0, d0), F.at(s0, y0, d0), pn, [[0, 0], [3, 0], [3, 1], [0, 1]]), k.quad('glass', F.at(s1, y1 - 0.01, d1), F.at(s0, y1 - 0.01, d1), F.at(s0, y0 - 0.01, d0), F.at(s1, y0 - 0.01, d0), pn, [[0, 0], [3, 0], [3, 1], [0, 1]]);
      k.detail(() => { for (let j = 0; j <= 3; j++) k.bar('metal', F.at(s0 + ((s1 - s0) * j) / 3, y0, d0), F.at(s0 + ((s1 - s0) * j) / 3, y1, d1), 0.05, 0.05, L(STEEL)); }); }
    F.box('stone', s0, s1, 0, 0.75, br - 0.12, br + 0.06, L(rgb(150, 140, 126), 1.2, 0)), F.box('stone', s1 - 0.1, s1 + 0.06, 0, 0.75, 0, br, L(rgb(150, 140, 126), 1.2, 0)), F.rect('pane', s0, s1, 0.75, ht, br, { col: [1, 1, 1], aux: [0.1, 1, 0] });
    F.rect('metal', s0 + 0.2, s1 - 0.1, 0, 2.15, 0.01, L(rgb(44, 42, 44))), k.detail(() => { for (let i = 0; i < 6; i++) F.box('stone', s0 + 0.5 + i * 0.32, s0 + 0.82 + i * 0.32, 0.02, 0.05 + i * 0.001, 0.2, 1.3, L(shade(rgb(120, 114, 106), 1 - i * 0.14))); F.wire('metal', [[s0 + 0.1, 0.9, 1.2], [s1 - 0.2, 0.35, 1.2]], 0.04, L(STEEL)); });
    k.detail(() => void F.letters(N('vip'), s0 + 1.2, 1.5, 0.2, { col: rgb(190, 166, 118), d: 0.03, t: 0.02, day: 0.06, night: 0.9 }));
    hedge(k, F, s1 + 0.15, w - 0.05, 0.1, 0.8, L(rgb(132, 126, 116), 0.9, 0), 475, 0.35, 0.42), F.wash(a, b, 2.92, 0.8, 0.02, rgb(44, 36, 20)); }
  camera(F, X[0] + h2 + 0.7, 5.3), camera(F, X[2] + h2 + 0.75, 5.3), camera(F, w - 1, 5);

  // ---- 삼개로's side: plain stone with slits, one over the other; the back
  const NE = new Face(k, E, P(0)), ne: V2[] = Array.from({ length: 15 }, (_, i) => [4.9 + i * 3.4, 6.1 + i * 3.4]);
  grid(k, NE, 0, NE.len, 0, T, [[3.2, 3.75], [NE.len - 2.2, NE.len - 1.65]], ne.filter((r) => r[1] < T - 1), { look: beige, r: 0.22, out: 0, glass: () => ({ nu: 1, nv: 1, col: blue, line: 0.05, use: 0 }) });
  k.detail(() => { for (const [, y] of ne) if (y < T - 1) for (const u of [3.2, NE.len - 2.2]) NE.box('stone', u - 0.06, u + 0.61, y - 1.28, y - 1.2, 0, 0.07, cor); });
  NE.box('stone', 0, NE.len, 0, 1.1, 0, 0.5, L(rgb(122, 112, 102), 1.2, 0.55)), NE.box('metal', 1.2, 4.6, 0.35, 0.9, 0.5, 0.53, L(rgb(70, 66, 62), 0, 0.08)), drain(NE, NE.len - 0.5, 1.1, T - 1, 0, rgb(150, 138, 118)), condenser(NE, 7.2, 1.15, 0.02);
  const rest: V2[] = [W, [1894.25, 1927.9], [1895.75, 1928.9], [1897.5, 1929.2], [1899.35, 1929.1], [1902.3, 1927.15], [1906.3, 1923.7], [1907.6, 1925.15], [1908.65, 1925.15], E];
  for (let i = 0; i + 1 < rest.length; i++) {
    const f = new Face(k, rest[i], rest[i + 1]);
    if (f.len > 7) {
      back(k, f, 0, T, 16, beige, blue);
      k.detail(() => { f.box('metal', 0.5, 1.5, 0.05, 2.15, 0, 0.06, L(rgb(104, 110, 108), 0.5, 0)), f.box('metal', 0.3, 1.7, 2.4, 2.48, 0, 0.7, coal); });
      for (let j = 0; j < 2; j++) condenser(f, 9.6 + j * 2.2, 0.1, 0.02, true);
      k.detail(() => { for (let j = 0; j < 6; j++) { const u = 3 + (j % 3) * 4.9, y = 11 + Math.floor(j / 3) * 7.18; f.box('metal', u - 0.4, u + 0.4, y, y + 0.58, 0.06, 0.38, L(rgb(178, 178, 172)), true), f.rect('metal', u - 0.34, u + 0.16, y + 0.05, y + 0.53, 0.385, L(rgb(58, 62, 64), 0, 0.05)); } });
      meters(f, 2.2, 1.2, 4), gas(f, 5, 0.8, 7), drain(f, 0.2, 0, T - 1, 0, rgb(150, 138, 118)), camera(f, 2, 3);
    } else f.rect('stone', 0, f.len, 0, T, 0, beige);
  }
  const ring: V2[] = [...Array.from({ length: 9 }, (_, i) => P((ARC * i) / 8)), ...rest];
  topGear(k, inset(parapet(k, 'stone', ring, T, 1.2, 0.4, beige), 3), T - 1.2, 47, { col: rgb(176, 162, 140), h: 3.2, mast: 3 });
  coping(F, T, L(rgb(120, 112, 100))), roofRow(k, F, 5, 24, T - 1.2, -2.2, 476);
}
