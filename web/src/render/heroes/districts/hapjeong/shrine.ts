// 절두산 순교성지: the museum and round chapel of 1967 on the rock over the river (docs/districts/hapjeong.md).
import { guest, I, room } from '../../indoors';
import { Face, rgb, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, sheet } from './parts';
import { aboard, ALU, bed, bench, bin, camera, can, fit, grate, guard, INK, IRON, leaf, louvre, OAK, pipe, pot, sheetOf, spots, tree, vent } from './street';

/**
 * Two flat roofs with turned-down eaves on pairs of round columns, a gallery all round; a nave of dark brick running out to a
 * drum under a roof like a wide hat; a concrete slab with a round hole where they meet.
 */
export function shrine(k: Kit) {
  const A: V2 = [-1200.25, 1427.05], B: V2 = [-1181.8, 1438.3], C: V2 = [-1198.1, 1467.45], D: V2 = [-1216.9, 1456.7];
  const con = rgb(166, 161, 150), K = L(con, 2.4, 1.2), S = L(shade(con, 0.82)), brick = L(rgb(96, 68, 60)), dk = L(rgb(62, 54, 48)), cream = L(rgb(168, 163, 152), 1.2, 3.2), pave = L(rgb(112, 84, 72), 0.3, 0.3), granite = L(rgb(146, 142, 134), 1.2, 0), roofL = L(rgb(178, 174, 164), 3, 3), glass = rgb(52, 58, 60);
  const lerp = (p: V2, q: V2, t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], box = (e: number): V2[] => {
    const u = e / 21.7, v = e / 33.4, at = (a: number, b: number) => lerp(lerp(A, B, a), lerp(D, C, a), b);
    return [at(u, v), at(1 - u, v), at(1 - u, 1 - v), at(u, 1 - v)];
  };
  // the museum: brick rooms well back, an open floor under them
  const Y = 4.1, E = 8.6, inner = box(5), slab = box(1.4), col = box(2.6), low = box(6.5);
  // (the front: the way in with its hall, the shop of books and a tea room, white panels beside them)
  const lows = k.faces(low), way: Hole = { u0: 3.4, u1: 17, y0: 0.15, y1: 3.1 };
  lows.forEach((f, i) => {
    void i;
    if (f.n[0] * 0.87 + f.n[1] * 0.49 > 0.9) {
      f.wall('brick', 0, f.len, 0, Y - 0.5, [way], brick);
      fit(k, f, way.u0, way.u1, way.y0, way.y1, -0.2, ['lobby', 'books'], 8, rgb(196, 190, 176)), f.reveal('brick', way, 0.2, brick);
      k.detail(() => { f.frame(way, -0.2, 0.07, 0.12, dk, { u: [5.1, 6.8, 8.5, 9.45, 10.4, 12.05, 13.7, 15.35], y: [2.45] }), f.box('metal', way.u0, way.u1, 0.1, 0.16, -0.2, 0.06, ALU); });
      leaf(k, f, 8.5, 9.45, 0.15, 2.45, -0.2, dk, 'l'), leaf(k, f, 9.45, 10.4, 0.15, 2.45, -0.2, dk, 'r');
      f.rect('conc', 0.2, 3.1, 0.1, 3.4, 0.02, cream), f.rect('conc', 17.3, f.len - 0.2, 0.1, 3.4, 0.02, cream);
      f.letters('hapjeong_shine_mu', 9.45, 3.17, 0.3, { col: rgb(206, 202, 190), d: 0.03, t: 0.05, day: 0.08, night: 0.9 });
      sheetOf(k, f, 'hj_info', 2.3, 1.1, 0.9, 0.02), sheetOf(k, f, 'hj_cctv', 18, 1.5, 0.32, 0.02), camera(k, f, 17.5, 3.0, 0.02), can(k, f, 3.2, 2.5, 0.02), can(k, f, 17.15, 2.5, 0.02);
      return;
    }
    const hh: Hole[] = [];
    for (let u = 1.6; u < f.len - 1.2; u += 3.1) hh.push({ u0: u, u1: u + 1.3, y0: 1.9, y1: 3.05 });
    f.wall('brick', 0, f.len, 0, Y - 0.5, hh, brick);
    for (const h of hh) f.reveal('brick', h, 0.18, brick), f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 2, nv: 1, col: glass, use: 0 }), k.detail(() => (f.frame(h, -0.18, 0.05, 0.09, dk, { u: [(h.u0 + h.u1) / 2] }), f.box('conc', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.07, h.y0, 0, 0.06, K, true)));
    f.box('metal', 0.5, 1.3, 0.1, 2.1, 0, 0.05, dk), f.box('metal', 1.18, 1.22, 1, 1.15, 0.05, 0.1, ALU);
    louvre(k, f, f.len - 1.5, f.len - 0.4, 0.4, 1.3), vent(k, f, f.len - 0.6, 2.8), pipe(k, f, f.len - 0.2, 0, 3.5);
  });
  k.block('conc', slab, Y - 0.55, Y, K, true);
  // (upstairs the galleries: pictures on white walls, cases lit from within, seen through glass doors between the brick)
  k.faces(inner).forEach((f, q) => {
    const long = f.len > 15, hh: Hole[] = [];
    for (let u = long ? 5.9 : 1.6; u < f.len - (long ? 5.5 : 1.5); u += 3.2) hh.push({ u0: u, u1: Math.min(u + 1.9, f.len - 0.6), y0: Y + 0.05, y1: Y + 3.1 });
    f.wall('brick', 0, f.len, Y, Y + 3.45, hh, brick);
    for (let u = long ? 5.6 : 0.1, i = 0; u < f.len - (long ? 5.6 : 1); u += long ? 6.1 : f.len - 0.2, i++) {
      const w = Math.min(long ? 6.1 : f.len - 0.2, f.len - 0.1 - u), deep = 5.2;
      room(k, f, u, u + w, Y + 0.03, E, -0.16, deep, { floor: rgb(132, 104, 78), wall: rgb(204, 200, 188), ceil: rgb(172, 168, 158), lamps: 'spots' });
      k.detail(() => {
        for (let j = 0; j < 4; j++) { const c = u + (w * (j + 0.5)) / 4, h = 0.9 + ((i + j) % 3) * 0.25; f.box('inn', c - 0.5, c + 0.5, Y + 1.3, Y + 1.3 + h, -deep - 0.1, -deep - 0.04, I(rgb(74, 56, 42), 4)), f.rect('inn', c - 0.43, c + 0.43, Y + 1.37, Y + 1.23 + h, -deep - 0.03, I([rgb(150, 126, 88), rgb(96, 104, 98), rgb(138, 92, 72), rgb(172, 164, 142)][(i + j + q) % 4], 4, 0.3)); }
        for (const t of [0.3, 0.72]) { const c = u + w * t; f.box('inn', c - 0.6, c + 0.6, Y + 0.03, Y + 0.85, -2.7, -2.1, I(rgb(92, 72, 54), 2)), f.box('inn', c - 0.58, c + 0.58, Y + 0.85, Y + 0.88, -2.68, -2.12, I(rgb(255, 238, 206), 2, 1.5)), f.box('inn', c - 0.2, c + 0.2, Y + 0.88, Y + 1.05, -2.5, -2.3, I(rgb(148, 118, 76), 2, 0.3)); const p = f.at(c + 0.9, Y + 0.03, -2.9); if ((i + q) % 2 || t > 0.5) guest(k, p[0], p[1], p[2], i * 1.9 + t * 4, false, [rgb(92, 84, 78), rgb(104, 108, 112)][i % 2], rgb(44, 33, 28), 2.8); }
      });
    }
    for (const h of hh) {
      const m = (h.u0 + h.u1) / 2;
      f.reveal('brick', h, 0.16, brick), f.pane(h.u0, h.u1, h.y0, h.y1, -0.15, 0.1, 1), k.detail(() => f.frame(h, -0.15, 0.07, 0.1, dk, { u: [m], y: [Y + 2.3] }));
    }
    for (const u of long ? [1.5, 3.4, f.len - 4.6, f.len - 2.7] : []) f.box('metal', u, u + 1.1, Y + 0.05, Y + 2.3, 0, 0.05, dk), k.detail(() => (f.frame({ u0: u, u1: u + 1.1, y0: Y + 0.05, y1: Y + 2.3 }, 0.05, 0.06, 0.05, L(rgb(84, 74, 66))), f.box('metal', u + 0.92, u + 0.96, Y + 0.95, Y + 1.15, 0.05, 0.11, ALU)));
    f.box('conc', 0, f.len, Y + 3.1, Y + 3.45, 0, 0.12, K); // lintel band, glass over it
    f.pane(0.1, f.len - 0.1, Y + 3.45, E, 0.02, 0.2, 1.1);
    k.detail(() => { f.frame({ u0: 0.1, u1: f.len - 0.1, y0: Y + 3.45, y1: E }, 0.02, 0.06, 0.08, dk, { u: Array.from({ length: Math.round(f.len / 1.6) - 1 }, (_, i) => 0.1 + ((i + 1) * (f.len - 0.2)) / Math.round(f.len / 1.6)) }); });
    for (let u = 2.2; u < f.len; u += 4.2) k.detail(() => (f.box('metal', u - 0.06, u + 0.06, E - 0.62, E - 0.3, 1.1, 1.22, INK, true), f.rect('lamp', u - 0.045, u + 0.045, E - 0.6, E - 0.4, 1.225, L(rgb(255, 222, 176)))));
    f.wash(0.1, f.len - 0.1, E - 0.9, Y + 0.2, 0.015, rgb(66, 46, 26));
  });
  for (const f of k.faces(col)) {
    // columns in pairs, short ones under the gallery, slim ones over it
    const n = Math.round(f.len / 5.6);
    for (let i = 0; i <= n; i++)
      for (const s of i === 0 ? [0.3] : i === n ? [-0.3] : [-0.45, 0.45]) {
        const p = f.xz((i / n) * f.len + s), g = f.xz((i / n) * f.len + s, -0.3);
        k.tube('conc', p[0], p[1], 0.17, Y, E, K, 12), k.tube('conc', g[0], g[1], 0.26, 0, Y - 0.5, K, 12);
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
  for (const f of k.faces(nave)) {
    // low windows in rust-brown frames near the floor, and great curved brackets holding the eave
    const hh: Hole[] = [];
    if (f.len > 9) for (let u = f.len > 18 ? 13.4 : 1.6; u < f.len - 2; u += 3.4) hh.push({ u0: u, u1: u + 2.1, y0: 0.75, y1: 1.35 });
    f.wall('brick', 0, f.len, 0, H - 0.6, hh, brick);
    for (const h of hh) f.reveal('brick', h, 0.14, L(rgb(96, 50, 40))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 2, nv: 1, col: glass, use: 0 }), k.detail(() => (f.frame(h, -0.14, 0.05, 0.16, L(rgb(104, 58, 46)), { u: [(h.u0 + h.u1) / 2] }), f.box('conc', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.08, h.y0, 0, 0.07, K, true)));
    k.detail(() => { for (let u = 1.3; u < f.len; u += 3.4) {
      const c = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 1.5708; return [0.02 + 1.5 * (1 - Math.cos(a)), H - 1.9 + 1.75 * Math.sin(a)] as V2; });
      for (const s of [-0.13, 0.13]) for (let i = 0; i < 6; i++) { const A = f.at(u + s, c[i][1], c[i][0]), B = f.at(u + s, c[i + 1][1], c[i + 1][0]), O0 = f.at(u + s, Math.min(H, c[i][1] + 0.5), 0), O1 = f.at(u + s, H, 0), T1 = f.at(u + s, H, c[i + 1][0]); if (s > 0) k.tri('conc', A, B, T1, K), k.tri('conc', A, T1, O1, K), k.tri('conc', A, O1, O0, K); else k.tri('conc', B, A, T1, K), k.tri('conc', T1, A, O1, K), k.tri('conc', O1, A, O0, K); }
      for (let i = 0; i < 6; i++) k.quad('conc', f.at(u - 0.13, c[i][1], c[i][0]), f.at(u + 0.13, c[i][1], c[i][0]), f.at(u + 0.13, c[i + 1][1], c[i + 1][0]), f.at(u - 0.13, c[i + 1][1], c[i + 1][0]), S);
    } });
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
  for (let i = 1; i < 15; i++) { k.detail(() => { W.box('conc', -0.5 + i * 0.035, 7.7 - i * 0.035, i * 1.38, i * 1.38 + 0.02, 0, 0.006, L(rgb(120, 116, 106))), V.box('conc', -0.5 + i * 0.035, 7.7 - i * 0.035, i * 1.38, i * 1.38 + 0.02, 0, 0.006, L(rgb(120, 116, 106))); }); }
  for (const u of [1, 3.6, 6.2]) k.detail(() => (k.box('lamp', ...W.at(u, 9.55, 0.9), 0.14, 0.05, 0.09, 0, L(rgb(255, 226, 180))), W.wash(u - 1, u + 1, 9.6, 17, 0.02, rgb(92, 76, 50))));

  // up to the gallery: a broad flight of granite along the north side, a sloping wall of concrete on each hand,
  // square concrete arms and a rope of steel between them
  const N = new Face(k, B, A), M = 24, go = 0.39, u0 = -1.9, rise = Y / M, top = u0 + M * go;
  for (let i = 0; i < M; i++) k.box('stone', ...N.at(u0 + (i + 0.5) * go, i * rise, 0.85), go / 2 + 0.02, rise, 1.35, Math.atan2(-N.t[1], N.t[0]), granite), k.detail(() => k.box('stone', ...N.at(u0 + (i + 0.02) * go, (i + 1) * rise - 0.035, 0.85), 0.03, 0.036, 1.36, Math.atan2(-N.t[1], N.t[0]), L(rgb(168, 164, 156))));
  for (const d of [-0.66, 2.36]) {
    const z = d < 0 ? [d, d + 0.16] : [d - 0.16, d];
    for (const [e, flip] of [[z[1], true], [z[0], false]] as const) { const q = (u: number, y: number) => N.at(u, y, e), p: V3[] = [q(top, Y - 0.9), q(u0 - 0.3, -0.05), q(u0 - 0.3, 0.9), q(top, Y + 1.0)]; if (flip) p.reverse(); k.quad('conc', p[0], p[1], p[2], p[3], K); }
    k.quad('conc', N.at(u0 - 0.3, 0.9, z[1]), N.at(top, Y + 1, z[1]), N.at(top, Y + 1, z[0]), N.at(u0 - 0.3, 0.9, z[0]), K), k.quad('conc', N.at(u0 - 0.3, 0, z[0]), N.at(u0 - 0.3, 0, z[1]), N.at(u0 - 0.3, 0.9, z[1]), N.at(u0 - 0.3, 0.9, z[0]), K);
    k.detail(() => { for (let i = 0; i < 4; i++) { const u = u0 + 1 + i * 2.4, y = (u - u0) / go * rise; N.box('conc', u - 0.13, u + 0.13, y, y + 1.55, z[0] - 0.05, z[1] + 0.05, K, true), N.box('metal', u - 0.05, u + 0.05, y + 1.3, y + 1.42, z[0] - 0.05 - 0.02, z[1] + 0.07, IRON); } });
  }
  k.bar('conc', N.at(u0 + 1, 2.0 + rise, -0.58), N.at(top, Y + 1.5, -0.58), 0.16, 0.14, K), k.bar('conc', N.at(u0 + 1, 2.0 + rise, 2.28), N.at(top, Y + 1.5, 2.28), 0.16, 0.14, K);
  k.block('conc', [N.xz(top - 0.02, 2.36), N.xz(top + 2.6, 2.36), N.xz(top + 2.6, -1.5), N.xz(top - 0.02, -1.5)], Y - 0.55, Y + 0.0, K, true, pave), k.ring('conc', [N.xz(top + 0.1, 2.2), N.xz(top + 2.5, 2.2), N.xz(top + 2.5, 1.9), N.xz(top + 0.1, 1.9)], 0, Y - 0.5, K);
  N.box('conc', top, top + 2.6, Y, Y + 1.05, 2.2, 2.36, K, true), new Face(k, N.xz(top + 2.6, 2.36), N.xz(top + 2.6, -1.2)).box('conc', 0, 3.56, Y, Y + 1.05, -0.16, 0, K, true);
  k.detail(() => { const p = N.at(top + 1.4, Y, 1), q = N.at(u0 + 3.7, 9.5 * rise, 0.9); guest(k, p[0], p[1], p[2], Math.atan2(N.n[0], N.n[1]), false, rgb(104, 92, 84), rgb(44, 33, 28), 0.5), guest(k, q[0], q[1], q[2], Math.atan2(N.t[0], N.t[1]), false, rgb(70, 78, 86), rgb(24, 21, 20), 0.5); });

  // the walk beside the nave: tiles of dark brick, a low white wall winding along its edge, stones and green below it
  const F = new Face(k, C, B), fy = Math.atan2(F.n[0], F.n[1]), nf = k.faces(nave).find((f) => f.len > 18)!;
  k.block('stone', [nf.xz(-0.5, 0), nf.xz(-0.5, 2.9), nf.xz(nf.len - 2, 2.9), nf.xz(nf.len - 2, 0)], 0, 0.06, pave);
  const wv = (u: number) => 2.5 + 0.38 * Math.sin(u * 0.62);
  for (let u = -0.4; u < 13; u += 0.55) {
    const d0 = wv(u), d1 = wv(u + 0.55), p = (a: number, d: number, y: number) => nf.at(a, y, d);
    k.quad('conc', p(u, d0 + 0.15, 0), p(u + 0.55, d1 + 0.15, 0), p(u + 0.55, d1 + 0.15, 0.95), p(u, d0 + 0.15, 0.95), cream), k.quad('conc', p(u + 0.55, d1 - 0.15, 0), p(u, d0 - 0.15, 0), p(u, d0 - 0.15, 0.95), p(u + 0.55, d1 - 0.15, 0.95), cream);
    k.quad('conc', p(u, d0 + 0.2, 0.97), p(u + 0.55, d1 + 0.2, 0.97), p(u + 0.55, d1 - 0.2, 0.97), p(u, d0 - 0.2, 0.97), L(rgb(176, 171, 160))), k.quad('conc', p(u, d0 + 0.2, 0.89), p(u + 0.55, d1 + 0.2, 0.89), p(u + 0.55, d1 + 0.2, 0.97), p(u, d0 + 0.2, 0.97), L(rgb(176, 171, 160)));
  }
  k.detail(() => {
    for (let i = 0; i < 46; i++) { const u = -0.3 + i * 0.3, t = (i * 0.618) % 1; k.box('stone', ...nf.at(u, -0.08, wv(u) + 0.5 + t * 0.25), 0.15 + t * 0.07, 0.3 + t * 0.2, 0.16, i * 1.3, L(shade(rgb(122, 116, 106), 0.8 + t * 0.35))); }
    for (let i = 0; i < 22; i++) k.shrub(...nf.at(i * 0.62, 0, wv(i * 0.62) + 1.15), 0.42 + ((i * 7) % 4) * 0.05, 700 + i);
  });
  bench(k, ...nf.xz(5, 0.5), Math.atan2(nf.n[0], nf.n[1]), 1.8, 0.06), bench(k, ...nf.xz(9.5, 0.5), Math.atan2(nf.n[0], nf.n[1]), 1.8, 0.06);

  // the garden before the front: paving to the door, banks of azalea with a stone edge, pines, a name cut in a low wall
  k.block('stone', [F.xz(12.3, 4.6), F.xz(19.6, 4.6), F.xz(19.6, -6.3), F.xz(12.3, -6.3)], 0, 0.07, granite), k.block('stone', [F.xz(2, -2.4), F.xz(31, -2.4), F.xz(31, -6.3), F.xz(2, -6.3)], 0, 0.06, pave);
  for (const [a, b2, sd] of [[2.4, 11.9, 5], [20, 31, 6]]) bed(k, F, a, b2, -2.2, 1.4, 0.5, sd, { l: L(rgb(134, 130, 122), 0.7, 0.25), m: 'stone', r: 0.62, gap: 1.05 }), bed(k, F, a, b2, 1.4, 3.4, 0.3, sd + 2, { l: L(rgb(134, 130, 122), 0.7, 0.3), m: 'stone', r: 0.5, gap: 1.05 });
  for (const [u, d, h] of [[4.2, 0.4, 5.2], [8.8, 1.2, 4.4], [21, 0.6, 5.4], [25.2, 1.3, 4.5], [29.4, 0.2, 5.8]]) k.pine(...F.at(u, 0.3, d), h, Math.round(u * 10));
  F.box('stone', 20.2, 25.6, 0, 1.15, 3.5, 3.95, granite, true), F.letters('hapjeong_shine_ko', 22.9, 0.38, 0.46, { col: rgb(58, 54, 48), d: 3.955, t: 0.02, day: 0.02, night: 0.25, fit: 4.6 }), F.wash(20.4, 25.4, 0.1, 1.1, 3.97, rgb(96, 76, 46));
  for (const u of [12.8, 19.1]) for (const d of [3.9, 0.9, -2]) k.detail(() => { k.tube('metal', ...F.xz(u, d), 0.06, 0.06, 0.75, INK, 8), k.tube('lamp', ...F.xz(u, d), 0.062, 0.6, 0.7, L(rgb(255, 222, 172)), 8); });
  bench(k, ...F.xz(12.4, -4.6), fy, 1.8, 0.07), bin(k, ...F.xz(19.4, -4.4), 0.07), pot(k, ...F.xz(13.2, -5.9), 0.4, 0.55, 61, L(rgb(142, 138, 128)), 0.07, 1.3), pot(k, ...F.xz(18, -5.9), 0.4, 0.55, 62, L(rgb(142, 138, 128)), 0.07, 1.3);
  aboard(k, ...F.xz(13.4, 1.2), fy + 0.3, 'hj_p1', OAK, 1, 0.07), grate(k, ...F.xz(15.95, -1.9), Math.atan2(-F.t[1], F.t[0]), 6.6, 0.24, 0.07);
  spots(k, [4, 8, 12, 16, 20, 24, 28].flatMap((u) => [F.at(u, Y - 0.56, -3.4), F.at(u, E - 0.01, -3.2)]), 0.08);
  tree(k, ...F.xz(-0.9, 3.2), 6.5, 3), tree(k, ...F.xz(32.4, 2.6), 7, 9);
  k.detail(() => { const p = F.xz(14.2, 1.6), q = F.xz(15.4, 2.2); guest(k, p[0], 0.07, p[1], fy + 2.6, false, rgb(84, 92, 84), rgb(44, 33, 28), 0.5), guest(k, q[0], 0.07, q[1], fy + 0.4, false, rgb(128, 108, 96), rgb(24, 21, 20), 0.5); });

  // the drum: joints in its brim, a door, ribs under the hat, a rail over the walk; roofs: gear, a hatch, lightning rods
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 6.28319, q = (r: number, y: number): V3 => [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r]; k.bar('conc', q(8, 6.3), q(10.5, 6.88), 0.16, 0.3, S, [0, 1, 0]); }
  guard(k, Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 6.28319; return [c[0] + Math.cos(a) * 9.85, 2.4, c[1] + Math.sin(a) * 9.85] as V3; }), 0.4, IRON, 2, 1);
  k.detail(() => {
    for (let i = 0; i < 40; i += 2) { const a = ((i + 0.5) / 40) * 6.28319; k.bar('metal', [c[0] + Math.cos(a) * 8.0, 6.2, c[1] + Math.sin(a) * 8.0], [c[0] + Math.cos(a) * 8.0, 6.9, c[1] + Math.sin(a) * 8.0], 0.07, 0.07, dk); }
    const l = box(3);
    for (let i = 0; i < 3; i++) k.box('metal', l[3][0] + 3 + i * 1.5, E + 0.8, l[3][1] - 1 - i * 0.9, 0.5, 0.95, 0.38, 0.5, L(rgb(168, 170, 166))), k.tube('metal', l[3][0] + 3 + i * 1.5, l[3][1] - 1 - i * 0.9, 0.3, E + 1.75, E + 1.82, INK, 12);
    k.tube('metal', c[0], c[1], 0.02, 9.4, 11.2, ALU, 6), k.tube('metal', ...box(6)[0], 0.03, E + 0.8, E + 3, ALU, 6);
  });
}
