// 은평: the transfer car park beside 구파발역.
import { Face, outward, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { DARK, G, L, rail, STEEL } from './parts';

/**
 * A car park 75 m long wrapped in pierced and slatted aluminium that runs round its corners: one skin from 4 m to 12.5 m at the
 * north, parting towards the station into an upper ribbon (7.4 to 12.5 m) and a lower one (4.1 to 6.2 m) with the open deck
 * between them. Columns in the open under the south end, shops under the north one. Heights measured against the brick centre
 * next door in the same photograph; its back towards the hill is estimated.
 */
export function carPark(k: Kit) {
  const col = rgb(118, 121, 127), dark = L(rgb(26, 27, 30)), slab = L(rgb(150, 147, 142));
  // the west front with a round corner at each end (map outline, the arcs drawn larger as photographed)
  const arc = (c: V2, r: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
  const west: V2[] = [[-580.6, -8966.6], ...arc([-573.4, -8957.9], 6.9, Math.PI, Math.PI, 0), ...arc([-570, -8900.2], 7.6, Math.PI * 0.985, Math.PI / 2, 7), [-537.4, -8892.4]];
  west[0] = [-573.6, -8964.9];
  west.splice(1, 1, ...arc([-573.4, -8958], 6.9, -Math.PI / 2, -Math.PI * 1.012, 5));
  const path: V2[] = [];
  for (let i = 0; i + 1 < west.length; i++) {
    const [a, b] = [west[i], west[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.95));
    for (let j = 0; j < n; j++) path.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  path.push(west[west.length - 1]);
  const ring: V2[] = [...west, [-540.7, -8966.6]];
  // decks: lids of the slabs, a dark core well inside
  const lay = (y: number, t: number) => { k.cap('conc', ring, y, slab); k.cap('conc', ring, y - t, L(rgb(120, 116, 110)), true); k.ring('conc', ring, y - t, y, slab); };
  lay(4.1, 0.5), lay(7.4, 0.5), lay(11.3, 0.4);
  const core: V2[] = [[-569, -8952], [-566, -8906], [-543, -8905], [-546, -8957]];
  k.ring('conc', core, 0, 11, dark);
  const s0 = path.length - 1;
  let run = 0;
  const F = path.slice(0, -1).map((p, i) => { const f = new Face(k, p, path[i + 1]), g = { f, s: run }; run += f.len; return g; });
  const P = (f: Face) => (f.a[1] + f.b[1]) / 2;
  const mesh = (f: Face, y0: number, y1: number, d: number, kind: 'fine' | 'square' | 'slat' | 'brace', s: number) => {
    const c = kind === 'fine' ? L(col, 0.975, 0.62) : kind === 'square' ? L(col, 0.21, 0.21, 1) : L(col);
    if (kind === 'slat') {
      f.rect('metal', 0, f.len, y0, y1, d - 0.16, L(rgb(74, 78, 84)));
      k.detail(() => { const n = Math.round(f.len / 0.24); for (let i = 0; i < n; i++) f.box('metal', ((i + 0.3) * f.len) / n, ((i + 0.62) * f.len) / n, y0, y1, d - 0.05, d, c); });
      f.box('metal', 0, 0.06, y0, y1, d - 0.12, d + 0.01, L(rgb(170, 173, 176)));
    } else f.rect('metal', 0, f.len, y0, y1, d, c, s);
    if (kind === 'square') f.rect('metal', 0, f.len, y0, y1, d - 0.14, L(rgb(66, 69, 74)));
  };
  F.forEach(({ f, s }, i) => {
    const z = P(f), south = z > -8914 || i > s0 - 20, slant = Math.max(0, Math.min(1, (z + 8930) / 12)), e = 0.5;
    mesh(f, 11.4, 12.5, e, 'fine', s);
    mesh(f, 10.2, 11.4, e, 'square', s);
    mesh(f, 9.0, 10.2, e, 'slat', s);
    if (!south) {
      // the skin comes down in one, folding out over the shops
      const m = 7.4 - 0.9 * (1 - slant);
      mesh(f, m, 9, e, 'fine', s);
      mesh(f, 5.4, m, e, 'slat', s);
      k.quad('metal', f.at(0, 4.1, e + 0.7), f.at(f.len, 4.1, e + 0.7), f.at(f.len, 5.4, e), f.at(0, 5.4, e), L(col, 0.975, 0.62));
    } else {
      mesh(f, 7.4, 9, e, 'fine', s);
      f.rect('conc', 0, f.len, 7.0, 7.4, e, L(rgb(132, 130, 126)));
      mesh(f, 5.1, 6.2, e, 'slat', s);
      mesh(f, 4.1, 5.1, e, 'fine', s);
      f.rect('conc', 0, f.len, 3.6, 4.1, 0.02, slab);
    }
    f.box('metal', 0, f.len, 12.5, 12.56, e - 0.35, e + 0.02, L(rgb(168, 171, 174)));
    if (i % 1 === 0) k.detail(() => {
      f.box('metal', 0, 0.04, 12.5, 13.5, e - 0.3, e - 0.26, L(rgb(120, 123, 126)));
      for (const y of [13.0, 13.46]) f.box('metal', 0, f.len, y, y + 0.04, e - 0.3, e - 0.26, L(rgb(120, 123, 126)));
    });
  });
  // the lamps of the deck seen through the gap, at the south end
  for (const { f } of F) if (P(f) > -8920) f.rect('lamp', 0.4, 1.4, 6.93, 6.98, -2.5, L(rgb(120, 112, 96)));
  // columns: two rows round the open end
  const R = 0.52;
  for (const [x, z] of [[-574.8, -8896.8], [-577, -8910], [-566, -8894.6], [-555, -8893.8], [-571, -8903.5], [-560, -8902]] as V2[]) {
    k.tube('conc', x, z, R, 0, 7.2, L(rgb(160, 160, 158)), 14);
    k.tube('conc', x, z, R + 0.01, 1.5, 1.9, L(rgb(150, 128, 84)), 14);
  }
  // a glass rail along the pavement under the open end, bicycles behind it
  const w = new Face(k, [-578.1, -8914], [-577.5, -8900]);
  rail(k, w, [[0, 0, -0.6], [w.len - 1, 0, -0.6]], 1.15, L(STEEL), 1, 1.6);
  w.rect('pane', 0, w.len - 1, 0.12, 1.02, -0.6, { col: [1, 1, 1], aux: [0.16, 1, 0] });
  k.detail(() => {
    const r = rng(70);
    for (let i = 0; i < 9; i++) {
      const x = -573.6 + i * 0.62, z = -8894.3 - (i % 2) * 0.2, c = L([rgb(60, 62, 66), rgb(150, 60, 50), rgb(70, 96, 90), rgb(196, 190, 176)][Math.floor(r() * 4)]);
      for (const e of [-0.52, 0.52]) for (let n = 0; n < 10; n++) { const a = n * 0.6283, b = a + 0.6283; k.bar('metal', [x, 0.34 + Math.sin(a) * 0.32, z + e + Math.cos(a) * 0.32], [x, 0.34 + Math.sin(b) * 0.32, z + e + Math.cos(b) * 0.32], 0.03, 0.03, L(DARK)); }
      const V = (y: number, d: number): V3 => [x, y, z + d];
      for (const [a, b] of [[V(0.34, -0.52), V(0.8, -0.2)], [V(0.8, -0.2), V(0.86, 0.36)], [V(0.86, 0.36), V(0.34, 0.52)], [V(0.8, -0.2), V(0.32, 0.02)], [V(0.32, 0.02), V(0.86, 0.36)], [V(0.32, 0.02), V(0.34, -0.52)], [V(0.32, 0.02), V(0.98, -0.24)]]) k.bar('metal', a, b, 0.035, 0.035, c);
    }
  });
  // shops under the north half: fascia with name boards, awnings, a room to each
  const sh = new Face(k, [-580.2, -8957], [-578.05, -8913.5]), names = ['eunpyeong_sup', 'eunpyeong_gim', 'eunpyeong_pharm', 'eunpyeong_cof', 'eunpyeong_rice', 'eunpyeong_fruit', 'eunpyeong_phone'] as const, tint = [rgb(196, 190, 176), rgb(188, 70, 52), rgb(60, 118, 90), rgb(70, 58, 50), rgb(204, 160, 80), rgb(82, 122, 66), rgb(52, 74, 112)];
  const n = names.length, sw = sh.len / n;
  names.forEach((id, i) => {
    const a = i * sw, b = a + sw, dk = i % 3 === 0;
    sh.box('conc', a, a + 0.3, 0, 3.9, -0.6, 0, L(rgb(146, 142, 136)));
    k.detail(() => fitOut(k, sh, a + 0.3, b, 0.12, 2.75, -0.35, [(['market', 'cafe', 'beauty', 'cafe', 'bakery', 'market', 'office'] as const)[i]], 60 + i));
    sh.rect('conc', a + 0.3, b, 0, 0.12, -0.34, L(rgb(120, 118, 114)));
    sh.box('metal', a + 0.35, b - 0.05, 2.8, 3.55, -0.3, 0.12, L(dk ? tint[i] : rgb(202, 200, 194)));
    sh.letters(id, (a + b) / 2 + 0.15, 2.98, 0.4, { col: dk ? rgb(214, 212, 204) : tint[i], d: 0.13, t: 0.05, day: 0.12, night: 0.9 });
    k.detail(() => { sh.frame({ u0: a + 0.3, u1: b, y0: 0.12, y1: 2.75 }, -0.36, 0.05, 0.04, L(rgb(96, 98, 100)), { u: [a + sw * 0.36, a + sw * 0.68] }); });
    if (i % 2) k.quad('metal', sh.at(a + 0.35, 2.55, 1.15), sh.at(b - 0.05, 2.55, 1.15), sh.at(b - 0.05, 2.95, 0.14), sh.at(a + 0.35, 2.95, 0.14), L(tint[i]));
  });
  sh.rect('conc', 0, sh.len, 3.55, 4.1, -0.3, slab);
  // the name on the round corner, letter by letter, and over the shops
  const put = (id: 'eunpyeong_P' | 'eunpyeong_transfer', y: number, h: number, at: number, step: number, c: [number, number, number], th: number) => {
    const t = id === 'eunpyeong_P' ? ['eunpyeong_P'] : ['eunpyeong_t0', 'eunpyeong_t1', 'eunpyeong_t2', 'eunpyeong_t3', 'eunpyeong_t4', 'eunpyeong_t5', 'eunpyeong_t6', 'eunpyeong_t7', 'eunpyeong_t8', 'eunpyeong_t9'];
    t.forEach((q, i) => {
      const s = at + i * step + (i > 3 ? 0.5 : 0), g = F.find((f) => s >= f.s && s < f.s + f.f.len);
      if (g) g.f.letters(q as never, s - g.s, y, h, { col: c, side: rgb(120, 124, 130), d: 0.52, t: th, day: 0.05, night: 0.7 });
    });
  };
  const mid = F.find(({ f }) => f.a[1] > -8898.6)!.s;
  put('eunpyeong_P', 10.6, 1.45, mid - 1.2, 0, rgb(52, 84, 126), 0.24);
  put('eunpyeong_transfer', 10.75, 0.82, mid + 0.6, 1.02, rgb(92, 95, 100), 0.12);
  sh.letters('eunpyeong_P', sh.len - 9.5, 4.35, 1.5, { col: rgb(52, 84, 126), d: 1.1, t: 0.2, day: 0.05, night: 0.7 });
  k.detail(() => sh.letters('eunpyeong_transfer', sh.len - 5, 4.5, 0.75, { col: rgb(60, 62, 66), d: 1.15, t: 0.1, day: 0.03, night: 0.4 }));
  // the back and north end
  for (const f of k.faces(outward([[-574, -8964.8], [-537.4, -8892.5], [-540.7, -8966.6]]))) if (f.n[0] > 0.5) f.rect('metal', 0, f.len, 4.1, 12.5, 0.02, L(col, 0.975, 1.2));
  k.cap('conc', [[-575, -8955], [-572, -8900], [-540, -8899], [-543, -8960]], 11.31, L(rgb(118, 118, 116)));
  void G;
}
