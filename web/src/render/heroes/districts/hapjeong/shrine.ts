// 절두산 순교성지: the museum and round chapel of 1967 on the rock over the river (docs/districts/hapjeong.md).
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, rail, sheet } from './parts';

/**
 * Two flat roofs with turned-down eaves on pairs of round columns, a gallery all round; a nave of dark brick running out to a
 * drum under a roof like a wide hat; a concrete slab with a round hole where they meet.
 */
export function shrine(k: Kit) {
  const A: V2 = [-1200.25, 1427.05], B: V2 = [-1181.8, 1438.3], C: V2 = [-1198.1, 1467.45], D: V2 = [-1216.9, 1456.7];
  const con = rgb(172, 167, 156), K = L(con, 2.4, 1.2), S = L(shade(con, 0.82)), brick = L(rgb(106, 68, 58)), roofL = L(rgb(178, 174, 164), 3, 3), glass = rgb(52, 58, 60);
  const lerp = (p: V2, q: V2, t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], box = (e: number): V2[] => {
    const u = e / 21.7, v = e / 33.4, at = (a: number, b: number) => lerp(lerp(A, B, a), lerp(D, C, a), b);
    return [at(u, v), at(1 - u, v), at(1 - u, 1 - v), at(u, 1 - v)];
  };
  // the museum: brick rooms well back, an open floor under them
  const Y = 4.1, E = 8.6, inner = box(5), slab = box(1.4), col = box(2.6), low = box(6.5);
  k.ring('brick', low, 0, Y - 0.5, brick);
  for (const f of k.faces(low)) f.glass(f.len * 0.3, f.len * 0.7, 0.1, 2.9, 0.03, { nu: Math.round(f.len / 4), nv: 1, col: glass, use: 0 });
  k.block('conc', slab, Y - 0.55, Y, K, true);
  k.ring('brick', inner, Y, E, brick);
  for (const f of k.faces(inner)) {
    f.box('conc', 0, f.len, Y + 3.1, Y + 3.45, 0, 0.12, K); // lintel band, glass over it
    f.glass(0.3, f.len - 0.3, Y + 3.45, E, 0.02, { nu: Math.round(f.len / 2), nv: 1, col: glass, use: 0 });
    for (let u = 3.2; u < f.len - 1; u += 6.4) f.glass(u, u + 1.6, Y + 0.05, Y + 3.1, 0.03, { nu: 1, nv: 1, col: glass, use: 0 });
  }
  for (const f of k.faces(col)) {
    // columns in pairs, short ones under the gallery, slim ones over it
    const n = Math.round(f.len / 5.6);
    for (let i = 0; i <= n; i++)
      for (const s of i === 0 ? [0.3] : i === n ? [-0.3] : [-0.45, 0.45]) {
        const p = f.xz((i / n) * f.len + s), g = f.xz((i / n) * f.len + s, -0.3);
        k.tube('conc', p[0], p[1], 0.17, Y, E, K, 9), k.tube('conc', g[0], g[1], 0.26, 0, Y - 0.5, K, 9);
      }
    for (let i = 0; i <= n; i++) f.box('conc', (i / n) * f.len - 0.62, (i / n) * f.len + 0.62, Y - 0.95, Y - 0.55, -1.6, 1.3, K, true);
  }
  for (const f of k.faces(slab)) {
    f.box('conc', 0, f.len, Y + 0.02, Y + 0.3, -0.18, 0.02, K, true), f.box('conc', 0, f.len, Y + 0.85, Y + 1.12, -0.2, 0.05, K, true);
    k.detail(() => { for (let u = 0.6; u < f.len; u += 1.4) f.box('conc', u, u + 0.16, Y + 0.3, Y + 0.85, -0.16, 0, K, true); });
  }
  // its roof: thick, the edge turned down in a curve, slots in the soffit, a low lantern
  const eave = (p: V2[], y: number) => {
    k.cap('conc', p, y, S, true);
    for (const f of k.faces(p)) {
      const c: V2[] = [[0.0, y - 0.55], [0.1, y + 0.1], [-0.3, y + 0.55], [-1.1, y + 0.8]];
      for (let i = 0; i < 3; i++) k.quad('conc', f.at(-c[i][0] * -1 * 0, c[i][1], c[i][0]), f.at(f.len, c[i][1], c[i][0]), f.at(f.len, c[i + 1][1], c[i + 1][0]), f.at(0, c[i + 1][1], c[i + 1][0]), K);
      k.quad('conc', f.at(f.len, y - 0.55, -0.25), f.at(0, y - 0.55, -0.25), f.at(0, y, -0.4), f.at(f.len, y, -0.4), S), k.quad('conc', f.at(f.len, y - 0.55, 0), f.at(0, y - 0.55, 0), f.at(0, y - 0.55, -0.25), f.at(f.len, y - 0.55, -0.25), S);
    }
    k.cap('conc', p, y + 0.8, roofL);
  };
  eave(box(0), E);
  for (const f of k.faces(box(1.1))) for (let u = 1.6; u < f.len; u += 2.8) f.box('conc', u, u + 0.22, E - 0.35, E, -4, 0.5, S);
  k.block('conc', box(7.5), E + 0.8, E + 1.6, K, false, roofL);
  k.ring('metal', box(8.4), E + 1.6, E + 2.1, L(DARK)), k.block('conc', box(8), E + 2.1, E + 2.4, K, true, roofL);

  // the nave and the drum
  const c: V2 = [-1226.7, 1469], round = (r: number, n = 36): V2[] => Array.from({ length: n }, (_, i) => [c[0] + Math.cos((i / n) * 6.28319) * r, c[1] + Math.sin((i / n) * 6.28319) * r]);
  const nave: V2[] = [[-1225.2, 1447], [-1214.3, 1453.2], [-1212.2, 1460.6], [-1219, 1468], [-1235, 1466.2]], H = 6.3;
  k.ring('brick', nave, 0, H - 0.6, brick);
  for (const f of k.faces(nave)) {
    f.glass(0, f.len, H - 0.6, H, -0.1, { nu: Math.max(2, Math.round(f.len / 1.6)), nv: 1, col: glass, use: 0 });
    // the long cast relief on the cliff side: plain ribs here
    if (f.len > 18) {
      f.box('conc', 3, 12.5, 2.3, 4.3, 0, 0.14, L(rgb(132, 140, 130)));
      k.detail(() => { for (let u = 3.3; u < 12.3; u += 0.42) f.box('conc', u, u + 0.2, 2.45 + 0.35 * Math.abs(Math.sin(u * 1.7)), 4.15, 0.14, 0.26, L(rgb(120, 130, 122))); });
    }
  }
  eave([[-1226.6, 1443.6], [-1213, 1451.2], [-1209.6, 1461], [-1217.5, 1470.5], [-1237.6, 1467.5]], H);
  const drum = 8.1, D0 = round(drum, 40);
  let s = 0;
  D0.forEach((p, i) => {
    const q = D0[(i + 1) % 40], f = new Face(k, q, p);
    f.rect('brick', 0, f.len, 0, 6.2, 0, brick, s), s += f.len;
    f.rect('glass', 0, f.len, 6.2, 6.9, -0.15, { col: glass, aux: [0.02, 0.02, 0] });
  });
  // hat: a dish from the drum out to the brim, a shallow crown, a small raised lid
  const prof: V2[] = [[7.9, 6.7], [10.6, 6.95], [11, 7.25], [10.7, 7.6], [8.6, 7.95], [4.4, 8.3], [4.4, 8.75], [4.9, 8.85], [4.8, 9.15], [2, 9.35], [0.01, 9.4]], n = 48, P = (r: number, i: number, y: number): V3 => [c[0] + Math.cos((i / n) * 6.28319) * r, y, c[1] + Math.sin((i / n) * 6.28319) * r];
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < prof.length; j++) k.quad('conc', P(prof[j][0], i + 1, prof[j][1]), P(prof[j][0], i, prof[j][1]), P(prof[j + 1][0], i, prof[j + 1][1]), P(prof[j + 1][0], i + 1, prof[j + 1][1]), j < 2 ? S : L(con));
  // walk round the drum with its rail
  k.cap('conc', round(10), 1.5, roofL, false, [round(drum)]), k.cap('conc', round(10), 1.1, S, true), k.ring('conc', round(10), 1.1, 1.5, K);
  k.ring('conc', round(9.95), 2.1, 2.4, K), k.ring('conc', [...round(9.75)], 2.1, 2.4, K), k.cap('conc', round(9.95), 2.4, K, false, [round(9.75)]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28319; k.box('conc', c[0] + Math.cos(a) * 9.85, 1.5, c[1] + Math.sin(a) * 9.85, 0.1, 0.6, 0.1, -a, K); }

  // the slab with its round eye, a green cross on its edge
  const d: V2 = [-0.4866, 0.8736], m: V2 = [-1213.8, 1450.4], a: V2 = [m[0] - d[0] * 3.6, m[1] - d[1] * 3.6], b: V2 = [m[0] + d[0] * 3.6, m[1] + d[1] * 3.6], T = 20.5;
  const eye = (u: number, y: number, r: number, k2 = 1): V2[] => Array.from({ length: 24 }, (_, i) => [u + Math.cos((i / 24) * 6.28319) * r * k2, y + Math.sin((i / 24) * 6.28319) * r]);
  const W = new Face(k, a, b), th = 2.1, V = new Face(k, W.xz(7.2, -th), W.xz(0, -th));
  const out = (w: boolean): V2[] => { const q: V2[] = [[-0.5, 0], [7.7, 0], [7, T - 1.2], [6.2, T], [0.35, T]]; return w ? q : q.map(([u, y]) => [7.2 - u, y] as V2); };
  sheet(k, W, 'conc', out(true), [eye(3.3, T - 2.7, 0.75)], 0, K), sheet(k, V, 'conc', out(false), [eye(3.9, T - 2.7, 0.75)], 0, K);
  const o = out(true);
  o.forEach((p, i) => { const q = o[(i + 1) % o.length]; k.quad('conc', W.at(...p, 0), W.at(...p, -th), W.at(...q, -th), W.at(...q, 0), K); });
  const h = eye(3.3, T - 2.7, 0.75);
  h.forEach((p, i) => { const q = h[(i + 1) % 24]; k.quad('conc', W.at(...p, -th), W.at(...p, 0), W.at(...q, 0), W.at(...q, -th), S); });
  const x = L(rgb(88, 142, 124));
  W.box('metal', 0.5, 0.74, T, T + 2.6, -1.2, -0.96, x, true), W.box('metal', -0.05, 1.3, T + 1.65, T + 1.87, -1.18, -0.98, x, true);
  // way up: a broad flight beside the museum with square concrete rails
  const F = new Face(k, B, C);
  k.detail(() => rail(k, F, [[2, Y, -5.2], [8, Y, -5.2]], 1, L(rgb(120, 118, 112))));
}
