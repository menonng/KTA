// The entertainment company's two houses by the river road (희우정로1길): the silver shell of 2020 and the
// bare concrete one of 2010 beside it (docs/districts/hapjeong.md 1, 2).
import { guest, I, room } from '../../indoors';
import { Face, rgb, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { DARK, G, L, line, mix, pine, sheet, skin } from './parts';
import { ALU, bed, bench, bin, bollard, cable, caged, camera, can, fit, grate, guard, INK, leaf, louvre, manhole, pipe, pot, power, sheetOf, shopfront, spots, vent } from './street';

const SILVER = rgb(150, 151, 160), FRAME = rgb(84, 86, 98), PALE = rgb(206, 200, 194), LINE = rgb(222, 216, 204), PAVE = rgb(126, 120, 114);
/** Street front, its east end first (the map's frame, 6.4 m north of OSM's as its neighbours are). */
export const SOUND_A: V2 = [-1534.1, 907.8], SOUND_B: V2 = [-1601.2, 901.8];
const LEN = 67.4, DEEP = -42, SOFFIT = 7;

/** Points of the shell's section at u: along the soffit, round, up the street, over the ridge, down the river side. */
const CORNER = 5;
function section(u: number, w = 0): V2[] {
  const df = line([[0, -7.7], [44, 0], [LEN, 0]], u), kn = mix(26.5, 31, u / LEN), top = line([[0, 38], [30, 40.4], [54, 42], [63, 45], [LEN, 45]], u);
  // (w: that much smaller all round)
  const raw: [number, number, number][] = [[df - 9, SOFFIT + w, 0], [df - w, SOFFIT + w, 1.8 - w * 0.4], [df - w, kn - w * 0.26, 4.5], [df - 0.6 * (df - DEEP) - w * 0.35, top - w, 3.2], [DEEP + w, top - 2 - w, 1.5], [DEEP + w, SOFFIT + w, 0.8], [DEEP + 7, SOFFIT + w, 0]];
  const out: V2[] = [];
  raw.forEach(([d, y, r], i) => {
    if (!r) return void out.push([d, y]);
    const [a, , b] = [raw[i - 1], 0, raw[i + 1]], la = Math.hypot(a[0] - d, a[1] - y), lb = Math.hypot(b[0] - d, b[1] - y);
    const p: V2 = [d + ((a[0] - d) / la) * r, y + ((a[1] - y) / la) * r], q: V2 = [d + ((b[0] - d) / lb) * r, y + ((b[1] - y) / lb) * r];
    for (let j = 0; j < CORNER; j++) {
      const t = j / (CORNER - 1), s = 1 - t;
      out.push([s * s * p[0] + 2 * s * t * d + t * t * q[0], s * s * p[1] + 2 * s * t * y + t * t * q[1]]);
    }
  });
  return out;
}
const memo = new Map<number, { p: V2[]; s: number[] }>();
const sec = (u: number, w = 0) => {
  const key = Math.round(u * 1e4) + w * 1e-3;
  let m = memo.get(key);
  if (!m) {
    const p = section(u, w), s = [0];
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    memo.set(key, (m = { p, s }));
  }
  return m;
};
/** Depth, height and length along the skin at u and section place j. */
const on = (u: number, j: number, w = 0) => {
  const { p, s } = sec(u, w), i = Math.min(p.length - 2, Math.max(0, Math.floor(j))), t = j - i;
  return { d: mix(p[i][0], p[i + 1][0], t), y: mix(p[i][1], p[i + 1][1], t), s: mix(s[i], s[i + 1], t) };
};
/** The section place of a height on the street side (5: top of the lower round, 6: foot of the knee). */
const J_RIDGE1 = 15, J_EAVE1 = 20, J_BACK = 21, J_END = 26;
const jOf = (u: number, y: number) => {
  const p = sec(u).p;
  return y < p[5][1] ? 1 + (4 * (y - SOFFIT)) / (p[5][1] - SOFFIT) : 5 + (y - p[5][1]) / (p[6][1] - p[5][1]);
};

export function soundHouse(k: Kit) {
  const f = new Face(k, SOUND_A, SOUND_B), C = 2.4;
  // near the ends the section draws in: the shell's corners are cut at 45 degrees and rounded
  const draw = (u: number) => (u < C ? 1 - Math.sqrt(1 - ((C - u) / C) ** 2 * 0.98) : u > LEN - C ? 1 - Math.sqrt(1 - ((u - LEN + C) / C) ** 2 * 0.98) : 0) * C;
  const P = (u: number, j: number, off = 0): V3 => {
    const q = on(u, j, draw(u) - off);
    return f.at(u, q.y, q.d);
  };
  const patch = (m: 'metal' | 'glass', l: Look, a: (j: number) => number, b: (j: number) => number, js: number[], nu: number, off = 0, pane?: V2) => {
    const J = (j: number) => {
      const i = Math.min(js.length - 2, Math.max(0, Math.floor(j)));
      return mix(js[i], js[i + 1], j - i);
    };
    const U = (i: number, j: number) => mix(a(J(j)), b(J(j)), i / nu);
    skin(k, m, nu, js.length - 1, (i, j) => P(U(i, j), J(j), off), (i, j) => {
      const u = U(i, j), s = on(u, J(j)).s;
      return pane ? [u / pane[0] + 40, s / pane[1]] : [u, s];
    }, l);
  };
  const seq = (a: number, b: number, n = 0) => {
    const r: number[] = [a];
    for (let j = Math.floor(a) + 1; j < b; j++) r.push(j);
    r.push(b);
    if (n) for (let i = 1; i < n; i++) r.push(mix(a, b, i / n));
    return [...new Set(r)].sort((x, y) => x - y);
  };

  // --- the glazed hall: a slanting four-sided opening from the soffit to the ridge, dark reveals round it ---
  const outL = (j: number) => line([[1, 17], [5, 16.4], [6, 10.4], [10, 10.6], [11, 17.5], [15, 19]], j), outR = (j: number) => line([[1, 39], [5, 39.8], [6, 50], [10, 51], [11, 55], [15, 55.5]], j);
  const inL = (j: number) => line([[1, 18.4], [5, 18.2], [6, 14.2], [10, 14.6], [11, 21.4], [15, 22.6]], j), inR = (j: number) => line([[1, 37], [5, 37.6], [6, 45], [10, 46], [11, 51], [15, 51.6]], j);
  const skinL: Look = L(SILVER, 2.55, 2.0), dark: Look = L(FRAME, 2.55, 2.0), front = seq(0, J_RIDGE1, 3);
  // corners in fine steps, the flat of the shell in long ones
  for (const [a, b] of [[0, C], [LEN - C, LEN]]) patch('metal', skinL, () => a, () => b, front, 5);
  patch('metal', skinL, () => C, outL, front, 4);
  patch('metal', skinL, outR, () => LEN - C, front, 4);
  patch('metal', skinL, () => 0, () => LEN, seq(0, 1), 24);
  // (reveals: from the skin in to the glass 0.9 m behind it)
  const reveal = (o: (j: number) => number, i: (j: number) => number, right: boolean) => {
    const js = seq(1, J_RIDGE1, 3), J = (j: number) => mix(js[Math.min(js.length - 2, Math.max(0, Math.floor(j)))], js[Math.min(js.length - 1, Math.max(1, Math.floor(j) + 1))], j - Math.min(js.length - 2, Math.max(0, Math.floor(j))));
    skin(k, 'metal', 1, js.length - 1, (x, j) => {
      const t = right ? 1 - x : x, q = J(j);
      return P(mix(o(q), i(q), t), q, -0.9 * t);
    }, (x, j) => [x * 3, on(o(J(j)), J(j)).s], dark);
  };
  reveal(outL, inL, false);
  reveal(outR, inR, true);
  // the glass, and its bars
  const js = seq(1.4, J_RIDGE1, 3), glassAt = (t: number, j: number) => P(mix(inL(j), inR(j), t), j, -0.9);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j + 1 < js.length; j++) k.quad('pane', glassAt(i / 8, js[j]), glassAt((i + 1) / 8, js[j]), glassAt((i + 1) / 8, js[j + 1]), glassAt(i / 8, js[j + 1]), { col: [1, 1, 1], aux: [0.42, 2, 0] });
  const bar = L(rgb(58, 62, 70)), out: V3 = [f.n[0], 0.4, f.n[1]];
  k.detail(() => {
    // (uprights every 2.5 m stand upright and are cut off by the slant)
    for (let u = 12.5; u < 52; u += 2.5) {
      let last: V3 | null = null;
      for (let j = 1.4; j <= 15; j += 0.2) {
        const p = u > inL(j) + 0.05 && u < inR(j) - 0.05 ? P(u, j, -0.88) : null;
        if (p && last && (Math.abs(j % 1) < 0.01 || j > 6 || j < 5)) (k.bar('metal', last, p, 0.07, 0.14, bar, out), (last = p));
        else if (p && !last) last = p;
        else if (!p && last) last = null;
      }
    }
    for (let y = 9.4; y < 28; y += 1.95) {
      const j = jOf(30, y), n = 6;
      for (let i = 0; i < n; i++) k.bar('metal', glassAt(i / n, j), glassAt((i + 1) / n, j), 0.07, 0.12, bar, out);
    }
    for (let j = 7; j < 15.1; j += j < 10 ? 1 : 0.5) for (let i = 0; i < 6; i++) k.bar('metal', glassAt(i / 6, j), glassAt((i + 1) / 6, j), 0.07, 0.12, bar, out);
  });
  // a broad dark band where the upright glass meets the leaning one
  for (let i = 0; i < 8; i++) k.bar('metal', glassAt(i / 8, 6.2), glassAt((i + 1) / 8, 6.2), 0.5, 0.2, L(FRAME), out);

  // --- the hall behind it: slabs, white columns, stairs crossing, the numbered boxes ---
  const W = L(rgb(214, 214, 212)), floorY = (i: number) => SOFFIT + 1 + i * 4.1;
  const inn = (c: [number, number, number], glow: number, deep: number): Look => ({ col: c, aux: [glow, deep, 1] });
  f.rect('inn', 3, 63, SOFFIT, 33, -24, inn(rgb(112, 122, 128), 0.06, 9));
  k.quad('inn', f.at(3, SOFFIT + 0.6, -7), f.at(62, SOFFIT + 0.6, -2), f.at(62, SOFFIT + 0.6, -24), f.at(3, SOFFIT + 0.6, -24), inn(rgb(150, 146, 140), 0.1, 5));
  for (let i = 1; i < 6; i++) {
    const y = floorY(i);
    f.box('inn', 3, 62, y - 0.32, y, -24, -17, inn(rgb(196, 200, 200), 0.16, 5));
    f.rect('inn', 4, 61, y - 0.5, y - 0.38, -16.98, inn(rgb(255, 226, 180), 0.9, 3));
    f.rect('inn', 4, 61, y, y + 1, -17.1, inn(rgb(84, 112, 116), 0.1, 4));
  }
  for (const u of [17, 27, 37, 47]) k.tube('inn', ...f.xz(u, -14), 0.45, SOFFIT, 29.5, inn(rgb(214, 218, 218), 0.14, 4), 12);
  for (let i = 0; i < 5; i++) {
    const a = i % 2 ? 35 : 25, b = i % 2 ? 27 : 33.5, y = floorY(i);
    k.bar('inn', f.at(a, y, -12.4), f.at(b, y + 4.1, -12.4), 1.6, 0.5, inn(rgb(232, 232, 230), 0.4, 4));
    k.bar('inn', f.at(a, y + 1, -11.5), f.at(b, y + 5.1, -11.5), 0.08, 0.9, inn(rgb(196, 214, 212), 0.4, 4));
    const c = [23, 30, 41][i % 3], q = y + 0.8;
    if (i > 0) {
      f.box('inn', c - 2, c + 2, q, q + 3.2, -13, -10.5, inn(rgb(228, 230, 230), 0.35, 3));
      f.box('inn', c - 1.3, c + 1.3, q + 0.6, q + 2.6, -10.5, -10.4, inn(rgb(214, 232, 230), 0.8, 3));
      f.letters({ t: `S${i + 2}`, f: 'semi' }, c, q + 1.1, 1, { col: rgb(120, 128, 132), d: -10.39, t: 0, m: 'inn', day: 0.2, night: 0.3 });
    }
  }

  // --- the line of light over the shell, and the pricked dots under it ---
  const ribbon = (pts: V2[], js?: number[]) => {
    const Q: V3[] = [];
    pts.forEach(([u, y], i) => {
      if (i) for (let t = 1; t < 4; t++) Q.push(P(mix(pts[i - 1][0], u, t / 4), jOf(mix(pts[i - 1][0], u, t / 4), mix(pts[i - 1][1], y, t / 4)), 0.05));
      Q.push(P(u, jOf(u, y), 0.05));
    });
    if (js) for (const j of js) Q.push(P(pts[pts.length - 1][0], j, 0.05));
    for (let i = 0; i + 1 < Q.length; i++) k.bar('face', Q[i], Q[i + 1], 0.16, 0.12, { col: LINE, aux: [0.05, 0.8, 0] }, out);
  };
  const right: V2[] = [[40.2, 8], [40.8, 10.5], [43.4, 17.4], [45.4, 19.2], [62.4, 25], [64.2, 26.8]], left: V2[] = [[1.2, 18], [3, 16.6], [12.6, 13.4], [14.4, 11.4], [16.2, 8]];
  ribbon(right, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  ribbon(left);
  k.detail(() => {
    const dot = (u: number, y: number) => {
      const j = jOf(u, y), a = P(u - 0.032, j, 0.012), b = P(u + 0.032, j, 0.012), h = 0.065;
      k.quad('face', a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], { col: rgb(214, 208, 200), aux: [0.02, 0.7, 0] });
    };
    let n = 7;
    for (const [pts, u0, u1] of [[right, 42.5, 64], [left, 1.5, 15.4]] as [V2[], number, number][])
      for (let u = u0; u < u1; u += 0.42) {
        const lim = line(pts, u) - 0.5;
        for (let y = 9.1; y < lim; ) {
          n = (n * 48271) % 2147483647;
          const run = 1 + (n % 4), gap = 0.34 + ((n >> 4) % 5) * 0.3;
          for (let i = 0; i < run && y < lim; i++, y += 0.24) dot(u, y);
          y += gap;
        }
      }
  });

  // --- roof and river side ---
  patch('metal', skinL, () => 0, () => LEN, seq(J_RIDGE1, J_EAVE1), 27);
  const blue = rgb(58, 92, 138), sky: Look = { col: blue, aux: [-0.014, 0.012, 0] }, cell: Look = { col: rgb(40, 52, 82), aux: [-0.012, 0.012, -1] }, B = seq(J_EAVE1, J_BACK, 12);
  // (seen from the river, west on the left: u runs down)
  const back = (m: 'metal' | 'glass', l: Look, a: (y: number) => number, b: (y: number) => number, off = 0, pane?: V2) => {
    const Y = (j: number) => mix(sec(30).p[20][1], sec(30).p[21][1], j - J_EAVE1);
    patch(m, l, (j) => a(Y(j)), (j) => b(Y(j)), B, 4, off, pane);
  };
  const g0 = (y: number) => line([[7, 12.5], [10, 12.5], [12, 10], [30, 10], [33, 12.8], [45, 13.5]], y), g1 = (y: number) => line([[7, 24], [26, 18.3], [45, 27]], y), g2 = (y: number) => line([[7, 41.8], [22, 47.6], [45, 42.6]], y), g3 = (y: number) => line([[7, 51.6], [10, 51.6], [15, 58], [32, 63], [36, 54], [45, 51.6]], y);
  back('metal', skinL, () => C, (y) => g0(y) - 6, 0);
  back('glass', cell, (y) => g0(y) - 6, g0, 0.02, [1.6, 1.6]);
  back('glass', sky, g0, g1, 0, [1.7, 2.1]);
  back('glass', { col: rgb(44, 74, 112), aux: [-0.014, 0.012, 0] }, g1, g2, -1.8, [1.7, 2.1]);
  back('glass', sky, g2, (y) => Math.min(g3(y), 51.6), 0, [1.7, 2.1]);
  back('glass', cell, (y) => Math.min(g3(y), 51.6), g3, 0.02, [1.6, 1.6]);
  back('metal', skinL, g3, () => LEN - C, 0);
  for (const [a, b] of [[0, C], [LEN - C, LEN]]) patch('metal', skinL, () => a, () => b, seq(J_EAVE1, J_END), 4);
  patch('metal', dark, () => C, () => LEN - C, seq(J_BACK, J_END), 6);
  const rb = (g: (y: number) => number, w: number, y0 = 7.4, y1 = 37.4) => {
    for (let i = 0; i < 12; i++) {
      const a = mix(y0, y1, i / 12), b = mix(y0, y1, (i + 1) / 12);
      k.bar('metal', f.at(g(a), a, DEEP - 0.06), f.at(g(b), b, DEEP - 0.06), w, 0.24, L(LINE), [-f.n[0], 0, -f.n[1]]);
    }
  };
  rb(g0, 0.22), rb(g3, 0.22), rb(g1, 0.5), rb(g2, 0.5);
  for (const g of [g1, g2])
    for (let i = 0; i < 12; i++) {
      const a = mix(7.4, 37.4, i / 12), b = mix(7.4, 37.4, (i + 1) / 12);
      k.quad('metal', f.at(g(b), b, DEEP), f.at(g(a), a, DEEP), f.at(g(a), a, DEEP + 1.8), f.at(g(b), b, DEEP + 1.8), L(PALE));
    }
  // balconies: thin wedges, wide at the west, a glass rail with a bent hand rail
  for (let i = 0; i < 8; i++) {
    const y = 9.6 + i * 3.75, a = g1(y) + 0.2, b = g2(y) - 0.2, w = b - a, s: V2[] = [[a, DEEP + 1.8], [b, DEEP + 1.8], [b, DEEP - 1.7], [b - w * 0.42, DEEP - 1.7], [b - w * 0.55, DEEP - 0.5], [a, DEEP + 0.1]];
    k.block('metal', s.map(([u, d]) => f.xz(u, d)), y - 0.42, y, L(rgb(150, 142, 136)), true);
    k.detail(() => {
      const r: V3[] = [[b - 0.2, y + 1.1, DEEP - 1.6], [b - w * 0.42, y + 1.1, DEEP - 1.6], [b - w * 0.55, y + 0.3, DEEP - 0.45]];
      f.wire('metal', r, 0.09, L(PALE));
      f.rect('pane', b - w * 0.42, b - 0.2, y, y + 1.05, DEEP - 1.6, { col: [1, 1, 1], aux: [0.1, 0.8, 0] });
      for (const u of [b - 0.2, b - w * 0.2]) k.bar('metal', f.at(u, y, DEEP - 1.6), f.at(u, y + 1.1, DEEP - 1.6), 0.05, 0.05, L(PALE));
    });
  }

  // --- the ends: a deep slanting recess, meshed; plain toward the older house ---
  for (const west of [true, false]) {
    const u = west ? LEN : 0, e = west ? new Face(k, f.xz(LEN, 0), f.xz(LEN, DEEP)) : new Face(k, f.xz(0, DEEP), f.xz(0, 0));
    const ring: V2[] = Array.from({ length: J_END + 1 }, (_, j) => {
      const p = P(u, j), d = (p[0] - f.a[0]) * f.n[0] + (p[2] - f.a[1]) * f.n[1];
      return [west ? -d : d - DEEP, p[1]] as V2;
    });
    const hole: V2[] = [[12.4, 10], [11, 11], [6.8, 22], [7.2, 25], [17, 35.6], [19, 36.8], [26, 37.6], [27.4, 36.8], [28, 35.6], [28, 11.4], [26.8, 10]];
    sheet(k, e, 'metal', ring, west ? [hole] : [], 0, L(west ? PALE : SILVER, 2.6, 2.1));
    if (!west) continue;
    const c: V2 = [18.5, 23.5], low = hole.map(([x, y]) => [mix(x, c[0], 0.16), mix(y, c[1], 0.08)] as V2);
    hole.forEach((p, i) => {
      const n = (i + 1) % hole.length;
      k.quad('metal', e.at(...p, 0), e.at(...hole[n], 0), e.at(...low[n], -1.7), e.at(...low[i], -1.7), L(shade(PALE, 0.86)));
    });
    sheet(k, e, 'glass', low, [], -2.1, { col: rgb(96, 88, 80), aux: [0.02, 0.02, 0] });
    sheet(k, e, 'metal', low, [], -1.7, { col: rgb(186, 170, 152), aux: [0.2, 0.2, 1] });
  }

  // --- ground: glazed hall set back under the shell, columns, the river side's V legs ---
  const g = (a: V2, b: V2, n: number, use = 3, col = rgb(196, 206, 200)) => {
    const s = new Face(k, f.xz(...a), f.xz(...b));
    if (use === 3) {
      s.room(0, s.len, 0.1, SOFFIT, 0, 7, 6.8, 5, rgb(170, 160, 144));
      for (let i = 0; i <= n; i++) s.box('metal', (s.len * i) / n - 0.04, (s.len * i) / n + 0.04, 0, SOFFIT, 0, 0.12, L(rgb(120, 124, 126)));
      for (const y of [3.1, SOFFIT - 0.3]) s.box('metal', 0, s.len, y, y + 0.1, 0, 0.12, L(rgb(120, 124, 126)));
    } else s.glass(0, s.len, 0, SOFFIT, 0, { nu: n, nv: 2, col, line: 0.03, dark: false, use });
  };
  g([4, -13], [38, -9.5], 18);
  g([38, -9.5], [38, -13], 2);
  g([38, -13], [58, -13], 9, 4, rgb(168, 184, 180));
  g([58, -13], [58, -34], 9, 4, rgb(168, 184, 180));
  g([58, -34], [4, -34], 22, 0, rgb(120, 140, 150));
  g([4, -34], [4, -13], 8, 0, rgb(120, 140, 150));
  for (const [u, d] of [[41, -3], [51.5, -3], [62, -3], [62, -14], [62, -25], [62, -37]]) k.tube('conc', ...f.xz(u, d), 0.62, 0, SOFFIT + 0.1, L(rgb(176, 178, 178), 0, 3.4), 16);
  k.tube('conc', ...f.xz(25, -7), 0.55, 0, SOFFIT + 0.1, L(rgb(176, 178, 178)), 16);
  for (const u of [16, 30, 44]) for (const s of [-1, 1]) k.bar('conc', f.at(u, 0, DEEP + 4), f.at(u + s * 2.6, SOFFIT + 0.1, DEEP + 4), 0.8, 0.6, L(rgb(196, 194, 190)));
  // spots in the soffit
  k.detail(() => {
    for (let u = 6; u < 64; u += 4.4) for (const d of [-9.6, -5.4]) if (d < on(u, 1).d - 2) k.quad('lamp', f.at(u, SOFFIT - 0.02, d), f.at(u, SOFFIT - 0.02, d + 0.3), f.at(u + 0.3, SOFFIT - 0.02, d + 0.3), f.at(u + 0.3, SOFFIT - 0.02, d), { col: rgb(255, 232, 196), aux: [0, 0, 0] });
  });
  // --- the forecourt: paving, two long beds of pines, the gate house and its barrier, the light strip ---
  k.block('stone', [[-1, -13], [LEN + 1, -13], [LEN + 1, 6.4], [-1, 6.4]].map((p) => f.xz(p[0], p[1])), 0, 0.05, L(PAVE, 0.6, 0.6));
  const bed = (a: number, b: number, d0: number, d1: number, n: number, seed: number) => {
    k.block('conc', [[a, d0], [b, d0], [b, d1], [a, d1]].map((p) => f.xz(p[0], p[1])), 0, 0.75, L(rgb(118, 108, 100), 2.4, 0), false, L(rgb(92, 88, 58)));
    k.detail(() => {
      for (let i = 0; i < n; i++) {
        const u = mix(a + 1.6, b - 1.6, (i + 0.5) / n), d = mix(d0, d1, i % 2 ? 0.68 : 0.36);
        pine(k, ...f.xz(u, d), 5 + ((i * 37) % 5) * 0.35, seed + i, 0.7);
        const q = f.xz(u + 0.7, d + 0.8);
        k.box('metal', q[0], 0.75, q[1], 0.09, 0.22, 0.09, 0, L(DARK));
        k.quad('lamp', [q[0] - 0.07, 0.975, q[1] - 0.07], [q[0] - 0.07, 0.975, q[1] + 0.07], [q[0] + 0.07, 0.975, q[1] + 0.07], [q[0] + 0.07, 0.975, q[1] - 0.07], { col: rgb(255, 206, 140), aux: [0, 0, 0] });
      }
    });
  };
  bed(25, 62, 2.2, 6, 11, 11);
  bed(-1, 5, 2.6, 6, 2, 71);
  const lodge = f.xz(8.4, 1.2);
  k.box('metal', lodge[0], 0, lodge[1], 1.5, 2.5, 1.1, f.t[0] ? Math.atan2(-f.t[1], f.t[0]) : 0, L(rgb(74, 74, 82)));
  f.glass(7.2, 9.6, 0.9, 2.2, 2.32, { nu: 2, nv: 1, col: rgb(60, 72, 76), use: 3 });
  // (portal over the way in: a flat rounded band of dark metal, a light under it)
  const band = (y: number, w: number, l: Look, m: 'metal' | 'face') => f.wire(m, [[2, 0.1, -1.2], [2, y - 0.8, -1.2], [2.6, y, -1.2], [23.4, y, -1.2], [24, y - 0.8, -1.2], [24, 0.1, -1.2]], w, l);
  band(3.4, 0.42, L(rgb(96, 92, 92)), 'metal');
  band(3.16, 0.1, G(rgb(255, 240, 214), 0.12, 1.3), 'face');
  k.detail(() => {
    for (const u of [15.4, 17.4]) {
      f.box('metal', u - 0.35, u + 0.35, 0, 1.1, 2.6, 3.2, L(DARK));
      f.rect('face', u - 0.12, u + 0.12, 0.75, 0.95, 3.21, G(rgb(116, 206, 150), 0.2, 1.2));
    }
    f.wire('metal', [[17.7, 0.95, 2.9], [21.6, 0.95, 2.9]], 0.09, L(rgb(206, 78, 52)));
    // river side: the company's name in thin white letters, high at the west
    const s = new Face(k, f.xz(LEN, DEEP), f.xz(0, DEEP));
    s.letters('hapjeong_sori', 8.2, 38, 0.95, { col: rgb(214, 212, 206), d: 0.08, t: 0.12, day: 0.12, night: 1 });
    // low wall round the lot
    f.box('conc', 63.4, 68.4, 0, 1.2, 4.6, 5, L(rgb(140, 136, 130), 1.2, 0));
  });
}

/**
 * The older house, seven storeys of bare concrete (measured against its neighbour in the same photographs): a lift tower with
 * a stack of small balconies cut into its corner, a leaning shell of concrete hung before dark glass on the street side, and
 * toward the river four glass floors in a pale frame on tall piers under a flying roof.
 */
export function soundOld(k: Kit) {
  const A: V2 = [-1516.65, 918.15], B: V2 = [-1531.05, 917.0], C: V2 = [-1533.7, 948.45], D: V2 = [-1519.25, 949.6];
  const f = new Face(k, A, B), w = new Face(k, B, C), s = new Face(k, C, D), e = new Face(k, D, A), H = 27.5, con = rgb(150, 145, 136), Q = L(con, 2.7, 1.35), R = L(shade(con, 0.72)), dark = L(rgb(38, 40, 44)), steel = L(rgb(150, 154, 158));
  const slab = (pts: V2[], y0: number, y1: number, l: Look = Q) => k.block('conc', pts.map(([u, d]) => f.xz(u, d)), y0, y1, l, true);
  // the tower: its side wall, the slab standing forward of the corner, the notch with the balconies between them
  w.wall('conc', 2.6, w.len - 6, 0, H, [{ u0: 9.6, u1: 11.6, y0: 19.9, y1: 20.5 }, { u0: 10.8, u1: 11.3, y0: 12.4, y1: 16.6 }, { u0: 9.4, u1: 11.2, y0: 8.4, y1: 9 }, { u0: 11, u1: 11.4, y0: 4.4, y1: 6 }], Q);
  for (const h of [{ u0: 9.6, u1: 11.6, y0: 19.9, y1: 20.5 }, { u0: 10.8, u1: 11.3, y0: 12.4, y1: 16.6 }, { u0: 9.4, u1: 11.2, y0: 8.4, y1: 9 }, { u0: 11, u1: 11.4, y0: 4.4, y1: 6 }]) w.reveal('conc', h, 0.3, R), w.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 1, nv: Math.max(1, Math.round((h.y1 - h.y0) / 1.5)), col: rgb(52, 60, 66), line: 0.03, use: 0 }), k.detail(() => (w.frame(h, -0.3, 0.05, 0.08, dark, { u: h.u1 - h.u0 > 1.5 ? [h.u0 + 0.7] : [], y: h.y1 - h.y0 > 3 ? [h.y0 + 1.4, h.y0 + 2.8] : [] }), w.box('metal', h.u0 - 0.04, h.u1 + 0.04, h.y0 - 0.03, h.y0, -0.3, 0.05, dark)));
  slab([[10.4, 0], [14.4, 0], [14.4, -0.9], [10.4, -0.9]], 0, H + 0.4);
  slab([[10.4, -0.9], [12.6, -0.9], [12.6, -2.6], [10.4, -2.6]], 0, H);
  slab([[10.4, -2.6], [14.4, -2.6], [14.4, -7], [10.4, -7]], H - 0.35, H + 0.4);
  slab([[10.4, -0.9], [14.4, -0.9], [14.4, -2.6], [10.4, -2.6]], H - 0.35, H + 0.4);
  const n = new Face(k, f.xz(12.6, -2.6), f.xz(14.4, -2.6));
  n.rect('conc', 0, 1.8, 0, H, 0, R);
  // (at its foot a stair hall behind dark glass, a long lamp burning in it)
  const sh = { u0: 0.9, u1: 2.6, y0: 0.15, y1: 8.55 };
  room(k, w, sh.u0, sh.u1, sh.y0, sh.y1, -0.14, 1.6, { floor: rgb(120, 118, 114), wall: rgb(150, 146, 138), ceil: rgb(190, 188, 182), lamps: 'spots' });
  w.pane(sh.u0, sh.u1, sh.y0, sh.y1, -0.08, 0.42, 1.5);
  w.box('inn', 1.62, 1.68, 1.2, 5.2, -1.2, -1.14, I(rgb(255, 206, 120), 1, 3));
  k.detail(() => {
    w.frame(sh, -0.1, 0.07, 0.14, dark, { u: [1.75], y: [2.45, 4.5, 6.5] });
    for (let q = 0; q < 2; q++) for (let j = 0; j < 9; j++) w.box('inn', 0.95 + (q ? 8 - j : j) * 0.17, 1.14 + (q ? 8 - j : j) * 0.17, 0.4 + q * 2.9 + j * 0.3, 0.46 + q * 2.9 + j * 0.3, -1.66, -0.95, I(rgb(168, 164, 156), 1.2));
    w.box('metal', 1.68, 1.71, 1, 2.1, 0.05, 0.08, ALU);
  });
  for (let i = 0; i < 6; i++) {
    const y = 8.8 + i * 3.05;
    slab([[12.6, -0.9], [14.4, -0.9], [14.4, -2.6], [12.6, -2.6]], y - 0.18, y);
    // (a pale board closes half of each balcony)
    w.box('metal', 1.75, 2.6, y + 0.05, y + 2.1, -0.12, -0.04, L(rgb(184, 188, 192), 0.1, 0), true);
    k.detail(() => {
      for (const q of [0.35, 0.7, 1.05]) w.wire('metal', [[0.95, y + q, -0.06], [1.75, y + q, -0.06]], 0.04, dark);
      for (let u = 0.95; u < 1.76; u += 0.115) w.box('metal', u, u + 0.018, y, y + 1.05, -0.08, -0.05, dark);
      w.wire('metal', [[0.95, y + 1.07, -0.06], [1.75, y + 1.07, -0.06]], 0.06, dark);
      // (the way out on to it, a round lamp, a drain spout)
      n.box('metal', 0.35, 1.2, y + 0.02, y + 2.1, 0, 0.05, L(rgb(92, 96, 98)), true), n.box('metal', 1.06, 1.1, y + 0.95, y + 1.1, 0.05, 0.12, ALU), n.box('lamp', 1.4, 1.56, y + 2.2, y + 2.3, 0, 0.07, L(rgb(255, 222, 176)), true);
      w.box('metal', 2.45, 2.5, y - 0.12, y - 0.07, -0.05, 0.14, ALU);
    });
  }
  // the middle block behind the shell
  const mid: V2[] = [[0, -3.4], [10.4, -3.4], [10.4, -7], [14.4, -7], [14.4, -31.4], [0, -31.4]];
  e.wall('conc', 0, e.len - 3.4, 0, 24.4, [], Q);
  const g = new Face(k, f.xz(0, -3.4), f.xz(10.4, -3.4));
  g.rect('conc', 0, 10.4, 22.2, 24.4, 0, Q);
  g.glass(0, 10.4, 5, 22.2, 0, { nu: 7, nv: 12, col: rgb(38, 50, 52), line: 0.04, use: 0 });
  // the way in under the shell: a desk and seats behind clear glass, a small café beside them
  const gh = { u0: 0.5, u1: 9.9, y0: 0.16, y1: 3.5 };
  g.wall('conc', 0, 10.4, 0, 5, [gh], Q);
  shopfront(k, g, gh, { trades: ['cafe', 'lobby'], seed: 4, d: -0.3, lining: R, posts: [2.1, 3.7, 5.3, 6.15, 7.0, 8.45], bars: [2.55], doors: [[5.3, 6.15, 'l'], [6.15, 7.0, 'r']], tint: rgb(176, 170, 160) });
  k.detail(() => {
    g.letters('hapjeong_old_no', 4.0, 3.9, 0.55, { col: rgb(206, 204, 198), d: 0.03, t: 0.06, day: 0.06, night: 1 });
    sheetOf(k, g, 'hj_hours', 7.6, 1.1, 0.72, -0.285, { rim: null, night: 0.2 });
    sheetOf(k, g, 'hj_n3', 10.15, 1.75, 0.24, 0), sheetOf(k, g, 'hj_cctv', 0.25, 1.5, 0.32, 0);
    // card reader and bell beside the doors, a standing notice
    g.box('metal', 9.98, 10.08, 1.05, 1.3, 0, 0.04, INK), g.rect('face', 10.0, 10.06, 1.2, 1.24, 0.045, G(rgb(110, 176, 138), 0.2, 1));
  });
  louvre(k, g, 7.2, 9.9, 3.9, 4.7);
  camera(k, g, 10.1, 3.3), camera(k, g, 0.25, 3.3, 0, 1);
  k.block('stone', [[0, 0.9], [10.3, 0.9], [10.3, -3.4], [0, -3.4]].map(([u, d]) => f.xz(u, d)), 0, 0.15, L(rgb(138, 136, 132), 0.9, 0.45));
  for (let i = 0; i < 2; i++) f.box('stone', 3.6, 7.8, 0, 0.15 - 0.075 * (i + 1) + 0.0, 0.9 + i * 0.3, 1.2 + i * 0.3, L(rgb(150, 148, 144), 0.9, 0));
  k.cap('conc', mid.map(([u, d]) => f.xz(u, d)), 24.4, L(rgb(120, 118, 112)));
  k.block('conc', [[0, -26], [0.4, -26], [0.4, -31], [0, -31]].map(([u, d]) => f.xz(u, d)), 24.4, 25.4, Q);
  // the shell: leans out going down, then rolls under onto two piers
  const prof: V2[] = [[-2.6, 22.2], [-2.2, 22.5], [-1.7, 22.2], [-0.6, 17], [0.6, 11.4], [1.0, 9.2], [0.7, 7.4], [-0.3, 6.1], [-1.8, 5.5], [-3.4, 5.3]].reverse() as V2[];
  const edge = (y: number) => line([[5.3, 7.2], [9, 7.9], [22.5, 10.3]], y), at = (i: number, j: number, off = 0): V3 => {
    const q = Math.min(prof.length - 2, Math.max(0, Math.floor(j))), t = j - q, d = mix(prof[q][0], prof[q + 1][0], t), y = mix(prof[q][1], prof[q + 1][1], t);
    return f.at(mix(0, edge(y), i / 3), y, d - off);
  };
  skin(k, 'conc', 3, prof.length - 1, at, (i, j) => [i * 3, at(i, j)[1]], Q);
  skin(k, 'conc', 3, prof.length - 1, (i, j) => at(3 - i, j, 0.4), (i, j) => [i * 3, at(i, j)[1]], R);
  for (let j = 0; j + 1 < prof.length; j++) for (const i of [0, 3]) {
    const a = at(i, j), b = at(i, j + 1), c = at(i, j + 1, 0.4), d = at(i, j, 0.4);
    i ? k.quad('conc', a, d, c, b, Q) : k.quad('conc', d, a, b, c, Q);
  }
  k.bar('metal', f.at(edge(15) - 0.2, 15.4, 0.12), f.at(edge(15) - 1.5, 15, 0.12), 0.36, 0.14, L(rgb(196, 200, 202)));
  k.bar('metal', f.at(1.2, 11.4, 0.75), f.at(3.4, 11.1, 0.75), 0.36, 0.14, L(rgb(196, 200, 202)));
  for (const u of [2, 6]) k.tube('conc', ...f.xz(u, -1.8), 0.4, 0, 5.6, Q, 18);
  // (lamps in the shell's curled foot, and at the foot of its piers)
  spots(k, [0.9, 3, 4.5, 7.2].flatMap((u) => [f.at(u, 5.28, -2.9)]));
  k.detail(() => { for (const u of [2, 6]) { const p = f.part(u - 0.5, u + 0.5, -1.38); p.wash(0.15, 0.85, 0.2, 3.4, 0, rgb(84, 62, 38)); k.box('lamp', ...f.at(u, 0.16, -1.2), 0.07, 0.02, 0.07, 0, L(rgb(255, 226, 180))); } });
  // river side: piers, a deep ledge, four floors of glass in a frame of pale metal, the roof that flies past it
  const P2 = L(rgb(206, 206, 204));
  s.box('metal', 0, s.len, 8, 8.7, -6, 0.5, P2, true);
  s.box('metal', 0, s.len, 24.2, 24.8, -6, 0.5, P2);
  for (const u of [0, s.len - 0.5]) s.box('metal', u, u + 0.5, 8.7, 24.2, -6, 0.5, P2);
  for (let i = 0; i < 4; i++) {
    const y = 8.7 + i * 3.875;
    s.glass(0.5, s.len - 0.5, y, y + 1.15, 0, { nu: 9, nv: 1, col: rgb(150, 160, 168), line: 0.03, dark: false, use: 4 });
    s.glass(0.5, s.len - 0.5, y + 1.15, y + 3.875, -0.8, { nu: 9, nv: 1, col: rgb(90, 108, 118), line: 0.05, dark: false, use: 0 });
    s.box('metal', 0.5, s.len - 0.5, y - 0.12, y, -0.85, 0.02, steel);
    s.box('metal', 0.5, s.len - 0.5, y + 1.1, y + 1.2, -0.85, 0.06, steel);
    k.detail(() => { for (let j = 1; j < 9; j++) s.box('metal', 0.5 + j * 1.5 - 0.04, 0.5 + j * 1.5 + 0.04, y, y + 3.875, -0.1, 0.05, steel); });
  }
  for (const u of [0.6, 5, 9.6, s.len - 1.1]) s.box('conc', u, u + 0.7, 0, 8, -2, -1.2, Q);
  // (behind the piers two floors of glass: a canteen, offices over it)
  for (const [a, b, tr] of [[0.12, 3.25, ['cafe', 'lobby']], [3.75, 7.9, ['office', 'office']]] as const) {
    const hh = { u0: 0.4, u1: s.len - 0.4, y0: a, y1: b };
    fit(k, s, hh.u0, hh.u1, a, b, -6, tr, 11);
    k.detail(() => s.frame(hh, -6, 0.06, 0.12, dark, { u: Array.from({ length: 8 }, (_, i) => 0.4 + ((i + 1) * (s.len - 0.8)) / 9), y: a < 1 ? [2.5] : [4.8] }));
  }
  s.rect('conc', 0, s.len, 3.25, 3.75, -5.98, R), s.rect('conc', 0, s.len, 7.9, 8, -5.98, R);
  leaf(k, s, 6.47, 7.96, 0.12, 2.5, -6, INK);
  for (const [a, b] of [[s.xz(0, -6), s.xz(0, 0)], [s.xz(s.len, 0), s.xz(s.len, -6)]] as [V2, V2][]) { const q = new Face(k, b, a); q.rect('conc', 0, 5, 3.5, 8, 0, R); }
  spots(k, [1.9, 4.4, 7.3, 10, 12.6].flatMap((u) => [s.at(u, 7.96, -3.4), s.at(u, 3.28, -3.6)]));
  k.block('stone', [[0, 0.6], [s.len, 0.6], [s.len, -6], [0, -6]].map(([u, d]) => s.xz(u, d)), 0, 0.1, L(rgb(142, 138, 132), 0.9, 0.9));
  bed(k, s, 0.8, 4.6, -0.3, 0.6, 0.5, 31), bed(k, s, 10, 13.6, -0.3, 0.6, 0.5, 37);
  for (const u of [6.2, 8.6]) bench(k, ...s.xz(u, -2.6), Math.atan2(s.n[0], s.n[1]), 1.7, 0.1, true);
  pot(k, ...s.xz(5.5, -4.9), 0.34, 0.5, 51, undefined, 0.1, 1.4), pot(k, ...s.xz(9, -4.9), 0.34, 0.5, 52, undefined, 0.1, 1.4);
  // the offices' rails and blinds rolled at different heights
  k.detail(() => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const y = 8.7 + i * 3.875 + 3.875, q = ((i * 5 + j * 3) % 7) * 0.22; if (q > 0.3) s.rect('metal', 0.62 + j * ((s.len - 1) / 9), 0.38 + (j + 1) * ((s.len - 1) / 9), y - 0.2 - q, y - 0.12, -0.72, L(rgb(186, 184, 176), 0.05, 0)); }
  });
  s.box('metal', -0.4, s.len + 0.4, 3.3, 3.5, -5, 0.2, steel, true);
  w.rect('conc', w.len - 6, w.len, 8.7, H - 3, 0, Q), w.rect('conc', w.len - 6, w.len - 5, 0, 8.7, 0, Q);
  const roof = [[s.len - 5.5, 1.6], [s.len + 0.6, 1.6], [s.len + 0.6, -15], [s.len - 2.4, -15]] as V2[];
  k.block('conc', roof.map(([u, d]) => s.xz(u, d)), 30.4, 30.9, L(rgb(92, 78, 68), 1.2, 1.2), true, steel);
  for (const [u, d] of [[s.len - 3.4, -0.6], [s.len - 0.4, -0.6], [s.len - 0.4, -9]]) k.bar('conc', s.at(s.len - 1.2, 24.4, -2.4), s.at(u, 30.4, d), 0.32, 0.32, P2);
  // plant on the tower's roof: a row of coolers behind a thin rail
  k.block('conc', [[10.4, -7], [14.4, -7], [14.4, -24], [10.4, -24]].map(([u, d]) => f.xz(u, d)), 24.4, H, Q);
  k.detail(() => {
    for (const [i, u] of [3.4, 4.55, 6.3, 7.45, 9.2, 10.35, 12.1, 13.25, 16].entries()) caged(k, w, u, H + 0.02, -0.35 - (i % 2) * 0.02);
    // pipes from them to a riser, a steel ladder up the stair head, two masts, lamps
    for (const q of [0.12, 0.22]) w.wire('metal', [[3.4, H + q, -1.42 - q], [19, H + q, -1.42 - q]], 0.07, L(rgb(188, 186, 178)));
    for (const [u, d, h] of [[1.2, -1.2, 2.6], [20, -1.8, 3.4]]) { const p = w.xz(u, d); k.tube('metal', p[0], p[1], 0.025, H, H + h, steel, 6); for (const y of [0.7, 0.85, 0.95]) k.bar('metal', w.at(u - 0.35 * y, H + h * y, d), w.at(u + 0.35 * y, H + h * y, d), 0.015, 0.015, steel); }
  });
  guard(k, [f.at(14.3, H + 0.4, -6.9), f.at(14.3, H + 0.4, -0.1), f.at(10.5, H + 0.4, -0.1), f.at(10.5, H + 0.4, -6.9)], 1.05, steel, 1.4);
  guard(k, [f.at(14.3, H, -7.1), f.at(14.3, H, -23.9), f.at(10.5, H, -23.9), f.at(10.5, H, -7.1)], 1.1, steel, 1.5);
  // the stair head on the lower roof, its door, a tank, a drum of cable, the parapet's coping
  k.block('conc', [[4.4, -9], [9, -9], [9, -14], [4.4, -14]].map(([u, d]) => f.xz(u, d)), 24.4, 27.3, Q);
  { const q = new Face(k, f.xz(4.4, -9), f.xz(9, -9)); leaf(k, q, 1.6, 2.5, 24.45, 26.5, 0, L(rgb(96, 102, 104))); can(k, q, 3.1, 26.5, 0); }
  k.roof('conc', mid.map(([u, d]) => f.xz(u, d)), 25, 0.58, 0.22, Q, L(rgb(118, 120, 112), 1.5, 1.5)), k.ring('conc', mid.map(([u, d]) => f.xz(u, d)), 24.35, 25, Q);
  k.detail(() => { const p = f.xz(3, -20); k.tube('metal', p[0], p[1], 0.95, 24.8, 26.9, L(rgb(178, 182, 180), 0.5, 0.5), 16); for (let i = 0; i < 4; i++) k.box('metal', ...f.at(2.1 + (i % 2) * 1.8, 24.4, -19.1 - (i >> 1) * 1.8), 0.06, 0.45, 0.06, 0, INK); });
  // the blind east side: rain pipes, vents, louvres and a door for goods
  pipe(k, e, 9, 0, 24.2), pipe(k, e, 21.5, 0, 24.2);
  louvre(k, e, 10.5, 13.5, 0.5, 2.6), louvre(k, e, 15, 16.6, 9.2, 10), louvre(k, e, 15, 16.6, 15.4, 16.2);
  e.box('metal', 17.2, 19.2, 0.05, 2.5, 0, 0.06, L(rgb(108, 112, 112), 0, 0.12)), e.box('metal', 17.1, 19.3, 2.62, 2.7, 0, 0.9, steel, true);
  for (let i = 0; i < 6; i++) vent(k, e, 23.2, 4.2 + i * 3.1), vent(k, e, 7.4, 4.2 + i * 3.1);
  can(k, e, 20, 2.9), power(k, e, 24.6, 1.1, 3), camera(k, e, 26.6, 3.4), cable(k, e.at(24.9, 3.1, 0.06), e.at(9.1, 3.3, 0.06), 0.06, 0.03);
  pipe(k, w, 21.6, 0, 20), vent(k, w, 7.2, 10.6), vent(k, w, 7.2, 13.7), vent(k, w, 7.2, 16.8), camera(k, w, 3.2, 3.6), can(k, w, 4.2, 3.2, 0, { down: 2.6 });
  // before the tower: the bed in dark boards with a wire fence round it, paving, posts
  bed(k, f, 9.9, 14.3, 0.9, 2.3, 0.8, 61, { l: L(rgb(74, 66, 62), 0, 0.16), m: 'metal', r: 0.48 });
  guard(k, [f.at(9.8, 0, 2.5), f.at(14.5, 0, 2.5), f.at(14.5, 0, 0.9)], 1.15, L(rgb(84, 84, 84)), 1.2, 4);
  k.block('stone', [[-0.3, 3], [14.6, 3], [14.6, 0], [-0.3, 0]].map(([u, d]) => f.xz(u, d)), 0, 0.05, L(rgb(128, 124, 118), 0.6, 0.3));
  for (const u of [0.3, 2, 8.4]) bollard(k, ...f.xz(u, 2.6));
  grate(k, ...f.xz(5.7, 2.2), Math.atan2(-f.t[1], f.t[0]), 4.4), manhole(k, ...f.xz(1.4, 2)), bin(k, ...f.xz(9.2, 0.2), 0.05);
  bed(k, f, 0.2, 3, 0.95, 1.7, 0.45, 67);
  k.detail(() => { const p = f.xz(7.6, -2.5); guest(k, p[0], 0.15, p[1], 0.4, false, rgb(60, 64, 70), rgb(24, 21, 20), 0.5); });
}
