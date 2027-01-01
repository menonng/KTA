// 후암로98길: two slabs of 28 storeys side by side. Their flanks are dark grids of deep framed windows, their ends sheets of pale panes
// between dark bands, with one column of framed windows at the outer edge; an open frame crowns each; a teal glass hall with a garden
// on its roof under both (docs/districts/seoulstn.md: photographs, measures).
import { Face, rgb, type Kit, type V2 } from '../../kit';
import { glassRail } from '../itaewon/parts';
import { ashtray, bench, camera, mast, racks, sconce } from './bits';
import { backs, DECK, L, STEEL, every, front, kerb, roofPlant, roofTop } from './parts';

export function twinOffices(k: Kit) {
  const A: V2 = [4278.6, -62.5], f0 = new Face(k, A, [4334.7, -22.4]), H = 124, FH = 4.05, base = 13.4, N = 26, top = base + N * FH;
  const coal = L(rgb(54, 54, 57)), coal2 = L(rgb(70, 69, 70)), bevel = L(rgb(92, 90, 89)), glass = rgb(74, 88, 94), pale = rgb(130, 142, 148), slot = rgb(58, 74, 74);
  const at = (a: number, b: number, d0: number, d1: number): V2[] => [f0.xz(a, d1), f0.xz(b, d1), f0.xz(b, d0), f0.xz(a, d0)];
  /** A grid of framed windows over glass: posts and bands, and inside each opening four bevelled sides. */
  const grid = (f: Face, a: number, b: number, n: number, near = true) => {
    const s = (b - a) / n, w = 0.44, d = 0.42;
    f.glass(a, b, base, top, 0, { nu: n, nv: N, col: glass, line: 0.02, use: 0 });
    for (let i = 0; i <= n; i++) { const u = a + i * s, p = Math.max(a, u - w), q = Math.min(b, u + w); f.rect('metal', p, q, base, top, d, coal); if (i) k.quad('metal', f.at(p, base, 0), f.at(p, base, d), f.at(p, top, d), f.at(p, top, 0), coal2); if (i < n) k.quad('metal', f.at(q, base, d), f.at(q, base, 0), f.at(q, top, 0), f.at(q, top, d), coal2); }
    for (let i = 0; i <= N; i++) { const y = base + i * FH; f.rect('metal', a, b, Math.max(base, y - 0.5), y + 0.75, d + 0.02, coal), k.quad('metal', f.at(a, y + 0.75, d), f.at(b, y + 0.75, d), f.at(b, y + 0.75, 0), f.at(a, y + 0.75, 0), coal2); }
    if (near) k.detail(() => {
      for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) {
        const u0 = a + j * s + w, u1 = a + (j + 1) * s - w, y0 = base + i * FH + 0.75, y1 = base + (i + 1) * FH - 0.5, e = 0.2, D = d + 0.05, P = (u: number, y: number, z: number) => f.at(u, y, z);
        k.quad('metal', P(u0, y0, D), P(u1, y0, D), P(u1 - e, y0 + e, 0.03), P(u0 + e, y0 + e, 0.03), bevel);
        k.quad('metal', P(u0, y0, D), P(u0 + e, y0 + e, 0.03), P(u0 + e, y1 - e, 0.03), P(u0, y1, D), bevel);
      }
      // a groove along every band
      for (let i = 1; i <= N; i++) f.rect('metal', a, b, base + i * FH + 0.06, base + i * FH + 0.13, d + 0.03, L(rgb(30, 30, 32)));
    });
  };
  /** The pale sheet: a dark band with its posts at each floor, panes with their blinds down, a rail across. */
  const sheet = (f: Face, a: number, b: number) => {
    const n = Math.round((b - a) / 1.36);
    f.glass(a, b, base, top, 0.1, { nu: n, nv: N, col: pale, line: 0.018, use: 0 });
    for (let i = 0; i <= N; i++) { const y = base + i * FH; f.box('metal', a, b, Math.max(base, y - 0.38), y + 0.5, 0, 0.34, coal); }
    k.detail(() => {
      for (let i = 0; i < N; i++) { const y = base + i * FH; f.box('metal', a, b, y + 1.34, y + 1.4, 0.1, 0.2, L(rgb(168, 172, 174))), f.box('metal', a, b, y + 0.5, y + 0.56, 0.1, 0.42, coal2), f.rect('metal', a, b, y - 0.06, y + 0.05, 0.345, L(rgb(108, 108, 108)));
        for (let j = 0; j < n; j++) if ((i * 23 + j * 7) % 29 === 3) { const u = a + ((j + 0.1) * (b - a)) / n; k.quad('metal', f.at(u, y + 0.62, 0.42), f.at(u + 1.05, y + 0.62, 0.42), f.at(u + 1.05, y + 1.3, 0.14), f.at(u, y + 1.3, 0.14), L(rgb(70, 82, 88))); } }
      for (const u of every(a, b, n)) f.box('metal', u - 0.03, u + 0.03, base, top, 0.1, 0.2, L(rgb(140, 145, 148)));
    });
  };
  const dark = (f: Face, a: number, b: number) => { f.glass(a, b, base, top, -0.5, { nu: Math.max(1, Math.round((b - a) / 1.2)), nv: N, col: slot, line: 0.03, use: 0 }); for (const [u, r] of [[a, 1], [b, -1]]) { const q = [f.at(u, base, -0.5), f.at(u, base, 0.3), f.at(u, top, 0.3), f.at(u, top, -0.5)] as const; if (r > 0) k.quad('metal', q[1], q[0], q[3], q[2], coal); else k.quad('metal', q[0], q[1], q[2], q[3], coal); } };
  for (const [a, b, d, out] of [[0, 29.5, -1, 0], [33.5, 66, -3, 1]] as const) {
    const ring = at(a, b, -42, d);
    for (const f of k.faces(ring)) {
      const w = f.len, end = Math.abs(f.n[0] * f0.n[0] + f.n[1] * f0.n[1]) > 0.9, south = f.n[0] * f0.n[0] + f.n[1] * f0.n[1] > 0.9, left = south === (out === 0);
      if (end) {
        // (the framed column stands at the outer edge of the pair)
        if (left) grid(f, 0, 3, 1), dark(f, 3, 5.4), sheet(f, 5.4, w);
        else sheet(f, 0, w - 5.4), dark(f, w - 5.4, w - 3), grid(f, w - 3, w, 1);
      } else {
        const outer = (f.n[0] * f0.t[0] + f.n[1] * f0.t[1] > 0) === (out === 1);
        if (outer) grid(f, 0, w, 13);
        else { const e = f.n[0] * f0.t[0] + f.n[1] * f0.t[1] > 0; // towards the other slab: dark panes by the sheet's corner, the grid behind them
          if (e) dark(f, 0, 6), grid(f, 6, w, 11, false); else grid(f, 0, w - 6, 11, false), dark(f, w - 6, w); }
      }
      // the open crown: posts between two beams, square holes to the sky
      for (const [y, h] of [[top + 0.2, 0.7], [H - 1, 1]]) f.box('metal', 0, w, y, y + h, -0.9, 0.42, coal, true);
      for (const u of every(0.45, w - 0.45, Math.round(w / 3))) f.box('metal', u - 0.45, u + 0.45, top, H - 0.5, -0.9, 0.42, coal, true);
      k.detail(() => { f.box('metal', 0, w, H, H + 0.08, -1, 0.5, coal2, true); });
    }
    k.cap('conc', ring, top, L(DECK));
    const m = f0.xz((a + b) / 2, -22);
    roofPlant(k, m[0], m[1], top, 16, 24, 3.6, 0.6, 8 + a), mast(k, f0.xz((a + b) / 2 - 5, -20), top + 3.6, 5), mast(k, f0.xz((a + b) / 2 + 4, -26), top + 3.6, 4, true);
  }
  // ---- the hall they stand on: teal bands, panes with a pale frit upstairs, clear ones over the shops, a garden on the roof
  const hall = at(-0.5, 68, -44, 0), teal = L(rgb(50, 78, 88), 1.5, 0), shops = ['lobby', 'bakery', 'cafe', 'lobby', 'lobby', 'lobby', 'cafe', 'shoes', 'office', 'lobby'] as const;
  k.faces(hall).forEach((f) => {
    const south = f.n[0] * f0.n[0] + f.n[1] * f0.n[1] > 0.9, n = Math.round(f.len / 1.5), m = Math.round(f.len / 6.5);
    f.glass(0, f.len, 9.2, 12.5, 0, { nu: n, nv: 1, col: rgb(98, 126, 130), line: 0.03, use: 4 }), f.glass(0, f.len, 5.5, 8.5, 0, { nu: n, nv: 1, col: rgb(62, 86, 90), line: 0.03, use: 2 });
    for (const [y, h] of [[12.5, 0.95], [8.5, 0.7], [4.95, 0.55]]) f.box('metal', 0, f.len, y, y + h, -0.3, 0.14, teal);
    k.detail(() => { for (const y of [10.8, 7]) f.box('metal', 0, f.len, y, y + 0.05, 0, 0.1, L(rgb(120, 150, 154))); if (south) for (const u of every(0, f.len, n)) f.box('metal', u - 0.025, u + 0.025, 5.5, 12.5, 0, 0.16, L(rgb(132, 158, 160))); });
    if (south) front(k, f, 0, f.len, 0, 5, 10, 0.7, coal2, [...shops], 20, { d: -0.9, m: 'metal', door: [0, 2, 5, 9], frame: rgb(70, 76, 78) });
    else backs(f, 0, f.len, 0, 5, m, 0.7, coal2, 'metal');
    // the garden: a glass rail, long beds of grasses and low shrubs behind it
    glassRail(k, f, [[0.3, 13.45, -0.3], [f.len - 0.3, 13.45, -0.3]], 1.05, L(STEEL));
    if (south) k.detail(() => { f.box('conc', 1, f.len - 1, 13.4, 13.75, -0.95, -0.5, L(rgb(132, 128, 118), 1.2, 0), true); for (let i = 0; i * 2.3 < f.len - 3; i++) { const p = f.at(1.6 + i * 2.3, 13.7, -0.75); k.shrub(...p, 0.5 + ((i * 7) % 4) * 0.08, 400 + i); } });
  });
  k.cap('conc', hall, base, L(rgb(128, 124, 114), 0.9, 0.9));
  f0.box('metal', 29.5, 33.5, 0, base + 3, -40, -5, L(rgb(90, 94, 96), 1.5, 1.5)), f0.glass(29.7, 33.3, base + 0.2, base + 2.8, -4.96, { nu: 3, nv: 1, col: slot, line: 0.05, use: 2 }), roofTop(k, at(-0.5, 68, -44, 0), 13.46, base, 4, { gear: 0, col: rgb(62, 98, 108) });
  // ---- at the doors: two canopies of glass and steel, names over the shops, the number
  for (const [u, id] of [[3.1, 'seoulstn_of_a'], [37.5, 'seoulstn_of_b']] as const) {
    f0.box('metal', u - 2.9, u + 2.9, 3.9, 4.15, 0, 3, L(rgb(70, 72, 74), 1.5, 0), true), f0.letters(id as any, u, 4.22, 0.46, { col: rgb(208, 210, 208), d: 2.7, t: 0.07, day: 0.08, night: 1.1 });
    k.detail(() => { for (const e of [-2, 0, 2]) f0.box('lamp', u + e - 0.14, u + e + 0.14, 3.87, 3.9, 1.4, 1.68, { col: rgb(255, 234, 200) }, true); for (const e of [-2.7, 2.7]) k.bar('metal', f0.at(u + e, 4.95, 0.1), f0.at(u + e, 4.15, 2.7), 0.06, 0.06, L(STEEL)); });
  }
  const w = f0.len / 10; // (shops' names on the band over their doors)
  for (const [i, id, c] of [[1, 'seoulstn_of_c', rgb(206, 190, 150)], [2, 'seoulstn_shell_cafe', rgb(206, 208, 206)], [6, 'seoulstn_of_d', rgb(206, 208, 206)], [7, 'seoulstn_mk_5', rgb(206, 208, 206)]] as const) f0.letters(id as any, (i + 0.5) * w, 5.02, 0.4, { col: c, d: 0.15, t: 0.07, day: 0.08, night: 1.1, fit: id.endsWith('cafe') ? 4.6 : undefined });
  // ---- the forecourt: pines and hedges, benches, posts, lamps
  kerb(k, f0, 0, f0.len, 41, { beds: [[7.3, 12.6], [20.8, 26], [43, 47], [49, 54], [55.5, 60]], d: 0.5, post: 5.2, gap: 4.4, l: L(rgb(120, 122, 120), 1.2, 0) });
  k.detail(() => { for (const [u, h, s] of [[9, 7, 2], [22, 7.6, 5], [25.2, 6.4, 8], [45, 7.4, 14], [51, 6.8, 17], [57.5, 7.4, 20]]) { const p = f0.xz(u, 0.85); k.pine(p[0], 0.3, p[1], h, s); } });
  for (const u of [14, 34.5, 61.5]) bench(k, f0, u, u + 2.1, 1.6); ashtray(k, ...f0.at(16.8, 0, 1.2)), racks(k, f0, 17.8, 1.5, 4);
  for (let i = 0; i <= 10; i += 2) sconce(k, f0, Math.min(f0.len - 0.3, Math.max(0.3, i * w)), 3.5, { w: 0.07, up: true }); camera(k, f0, 6.9, 4.5), camera(k, f0, 62, 4.5, 0, -0.6);
}
