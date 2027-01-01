// The lower end of 마포대로: the hotel by the bridge.
import { Face, inset, rgb, rng, type Kit, type Look, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, doors } from '../ydp/fittings';
import { awning, coping, fin, floors, grid, L, parapet, roofRow, service, skin, slat, spans, STEEL, topGear, WARM, WHITE } from './parts';

/** 마포대로 8: a tall blade of glass and white fins, slit open below its crown, the crown's round end lying over a lower white wing. */
export function riverHotel(k: Kit) {
  const A: V2 = [1649.8, 2184.3], B: V2 = [1638.85, 2239.05], round: V2[] = [[1639.25, 2242], [1640.75, 2244.65], [1643, 2246.65], [1645.85, 2247.7]], SE: V2 = [1675.75, 2253.6], NE: V2 = [1686.05, 2202.2], n3: V2 = [1682.2, 2197.9], n2: V2 = [1678, 2194.4], n1: V2 = [1665.05, 2191.8], n0: V2 = [1665.9, 2187.5];
  const F = new Face(k, A, B), w = F.len, T = 100, P = 21.5, y0 = 82.4, y1 = 86.2, v0 = 10.8, q0 = 38, FL = 3.32;
  const sky = rgb(112, 136, 158), white = L(rgb(184, 187, 188), 0, 3.32), panel = L(rgb(178, 178, 174), 1.3, 0.8), dk = L(rgb(72, 80, 88));
  /** Glass by the storey with a white fin at each bay. */
  const wall = (f: Face, u0: number, u1: number, a: number, b: number, step = 3) => {
    const c = Math.max(1, Math.round((u1 - u0) / step));
    skin(f, u0, u1, a, b, (u1 - u0) / c, FL, sky, { d: -0.25, use: 1, line: 0.05, dark: false });
    for (let i = 0; i <= c; i++) fin(f, Math.max(u0 + 0.08, Math.min(u1 - 0.08, u0 + ((u1 - u0) * i) / c)), 0.16, a, b, -0.25, 0.32, white);
    k.detail(() => {
      for (let i = 0; i < c; i++) fin(f, u0 + ((u1 - u0) * (i + 0.5)) / c, 0.07, a, b, -0.25, 0.08, white);
      for (let y = a + FL; y < b - 0.5; y += FL) slat(f, u0, u1, y - 0.32, y + 0.05, -0.24, -0.1, dk);
    });
  };
  wall(F, 0, v0, P, T);
  wall(F, v0, q0, P, y0);
  wall(F, v0, w, y1, T);
  // the crown carried round the end
  const ends = [B, ...round].slice(0, -1).map((p, i) => new Face(k, p, [B, ...round][i + 1])), last = new Face(k, round[3], SE);
  for (const f of ends) wall(f, 0, f.len, y1, T, 2.6);
  wall(last, 0, last.len, y1, T);
  const lid = [F.xz(v0), B, ...round, SE, [SE[0] + (NE[0] - SE[0]) * 0.32, SE[1] + (NE[1] - SE[1]) * 0.32] as V2, F.xz(v0, -28)];
  k.cap('metal', lid, y1, L(rgb(150, 140, 130)), true);
  // the open storey: a floor, lit round posts, the core behind
  k.cap('stone', [F.xz(v0), F.xz(w), last.a, last.b, F.xz(v0, -28)], y0, L(rgb(134, 128, 122), 1.2, 0.8));
  F.part(v0, w, -8).rect('face', 0, w - v0, y0, y1, 0, { col: rgb(120, 104, 120), aux: [0, 0.7, 0] });
  new Face(k, F.xz(v0, -8), F.xz(v0, 0)).rect('metal', 0, 8, y0, y1, 0, dk);
  for (let i = 0; i < 6; i++) {
    const p = F.xz(v0 + 4 + i * 6.8, -1.6);
    k.tube('metal', p[0], p[1], 0.42, y0, y1, { col: rgb(186, 178, 188), aux: [0, 0.8, 0] }, 12);
  }
  k.detail(() => F.pane(v0, w, y0, y0 + 1.2, -0.3, 0.05, 1));

  // the white wing under the crown, a step proud of the glass
  const W: V2[] = [F.xz(q0 + 1.2, 1.3), F.xz(w - 1, 1.3), [1644, 2248.9], SE, [SE[0] + (NE[0] - SE[0]) * 0.4, SE[1] + (NE[1] - SE[1]) * 0.4], F.xz(q0 + 1.2, -26)];
  for (let i = 0; i < 5; i++) {
    const f = new Face(k, W[i], W[i + 1]), c = Math.max(1, Math.round(f.len / 6.4));
    grid(k, f, 0, f.len, 15.6, y0 - 1.2, f.len < 9 && i !== 0 ? [] : spans(0.7, f.len - 0.7, c * 2, 2.5), floors(16.4, 20, FL - 0.06, 0.9, 2.5), { m: 'stone', look: panel, r: 0.22, out: 0, glass: () => ({ nu: 1, nv: 1, col: rgb(66, 82, 98), line: 0.06, use: 1 }) });
    f.box('stone', -0.1, f.len + 0.1, y0 - 1.2, y0 - 0.6, -0.4, 0.25, panel);
    if (i < 4) {
      f.glass(0, f.len, 9.4, 15, -0.4, { nu: Math.max(2, Math.round(f.len / 2)), nv: 1, col: rgb(92, 110, 122), use: 3, line: 0.05 });
      f.box('metal', -0.2, f.len + 0.2, 15, 15.6, -0.6, 0.5, white);
      f.box('metal', -0.2, f.len + 0.2, 8.8, 9.4, -0.6, 0.5, white);
    }
  }
  new Face(k, W[5], W[0]).rect('stone', 0, 27.3, P, y0 - 0.6, 0, panel);
  F.rect('metal', q0 - 0.1, q0 + 1.6, 4.4, y0, -0.42, dk); // (the joint between hall and wing)
  k.cap('conc', W, y0 - 0.6, L(rgb(140, 138, 134)));
  k.cap('stone', W, 15.6, panel, true);

  // the north edge: the glass lift shaft, then a plain return and the back in white panels
  const N0 = new Face(k, n0, A);
  skin(N0, 0, N0.len, 0, T + 2.5, 2, FL, rgb(88, 122, 142), { d: 0.05, use: 3, line: 0.05, dark: false });
  k.detail(() => {
    for (let y = FL; y < T; y += FL) slat(N0, 0, N0.len, y - 0.1, y + 0.1, 0.05, 0.25, white);
  });
  for (const [a, b] of [[n1, n0], [n2, n1], [n3, n2], [NE, n3], [SE, NE]] as [V2, V2][]) {
    const f = new Face(k, a, b), top = b === NE ? T : T, c = Math.round(f.len / 4.4);
    if (c < 2) f.rect('stone', 0, f.len, 0, top, 0, panel);
    else grid(k, f, 0, f.len, 0, top, spans(0.8, f.len - 0.8, c, 2.4), floors(P, 23, FL, 0.9, 2.5), { look: panel, r: 0.2, out: 0, glass: () => ({ nu: 1, nv: 1, col: rgb(66, 82, 98), line: 0.05, use: 1 }) });
  }
  const top = [A, B, ...round, SE, NE, n3, n2, n1, n0];
  topGear(k, inset(parapet(k, 'metal', top, T, 1.4, 0.4, white), 5), T - 1.4, 44, { col: rgb(170, 174, 176), h: 4 });
  F.box('metal', 2, 16, T, T + 3, -9, -2.4, L(rgb(150, 160, 166)));

  // the podium: a tall glazed hall, white ribs bending out over it like staves, a slab on top
  fitOut(k, F, 0.6, q0, 0.1, 4.4, -1.4, ['lobby', 'office', 'lobby', 'cafe', 'lobby'], 1);
  F.glass(0.6, q0, 4.4, 9, -1.3, { nu: 18, nv: 1, col: rgb(120, 112, 96), use: 3, line: 0.05 });
  F.rect('metal', 0, 0.6, 0, 9, 0, white);
  F.box('metal', 0, q0, 9, 9.6, -1.6, 0.9, white);
  skin(F, 0, q0, 9.6, P - 0.8, 2, 5.6, rgb(96, 116, 128), { d: -0.3, use: 1, line: 0.05, dark: false });
  F.box('metal', -0.2, q0 + 1.2, P - 0.8, P, -0.6, 2.3, white);
  F.rect('metal', 0, q0, 15, 15.5, -0.2, white);
  for (let i = 0; i <= 15; i++) {
    const u = 0.3 + (i * (q0 - 0.6)) / 15, r: [number, number][] = [[9.6, 0.5], [12.6, 0.62], [15.4, 1.05], [P - 0.8, 2.1]];
    for (let j = 0; j < 3; j++) {
      const [a, d] = r[j], [b, e] = r[j + 1];
      for (const s of [-0.13, 0.13]) {
        const c: V3[] = [F.at(u + s, a, -0.2), F.at(u + s, a, d), F.at(u + s, b, e), F.at(u + s, b, -0.2)];
        if (s > 0) c.reverse();
        k.quad('metal', c[0], c[1], c[2], c[3], white);
      }
      k.quad('metal', F.at(u - 0.13, a, d), F.at(u + 0.13, a, d), F.at(u + 0.13, b, e), F.at(u - 0.13, b, e), white);
    }
  }
  // the ground floor under the wing, all glass, a porch over its doors
  for (let i = 0; i < 5; i++) {
    const p = [F.xz(q0, 0), B, round[1], round[3], SE, NE][i], r = [B, round[1], round[3], SE, NE][i], f = new Face(k, p, r);
    if (i === 4) continue;
    if (i === 1 || i === 2) f.glass(0, f.len, 0.1, 4.4, -1.2, { nu: Math.max(2, Math.round(f.len / 1.4)), nv: 1, col: rgb(84, 80, 72), use: 2, line: 0.05 }); else fitOut(k, f, 0, f.len, 0.1, 4.4, -1.2, ['lobby', 'lobby', 'office'], 2);
    f.glass(0, f.len, 4.4, 8.8, -1.1, { nu: Math.max(2, Math.round(f.len / 2)), nv: 1, col: rgb(120, 112, 96), use: 3, line: 0.05 });
    f.box('metal', 0, 0.4, 0, 8.8, -1.2, -0.1, white);
  }
  awning(k, F, 40, 52, 5, 0.6, 3, white, 1);
  F.part(0, q0, 0.95).letters('gongdeok_yeoul', 8, 9.05, 0.5, { col: rgb(72, 76, 82), d: 0, t: 0.08, day: 0, night: 0.8 });
  // at the ground: mullions and doors of the hall, a stone step, tubs, lamps under both slabs; the back and the roof
  k.detail(() => {
    for (const [f, a, b, d] of [[F, 0.6, q0, -1.4], [F, q0 + 0.4, w, -1.2]] as [Face, number, number, number][]) { const c = Math.round((b - a) / 1.7); for (let i = 0; i <= c; i++) { const u = a + ((b - a) * i) / c; f.box('metal', Math.max(a, u - 0.035), Math.min(b, u + 0.035), 0.1, 4.4, d, d + 0.1, L(rgb(96, 100, 104))); } for (const y of [0.14, 2.75, 4.36]) f.box('metal', a, b, y - 0.035, y + 0.035, d, d + 0.09, L(rgb(96, 100, 104))); }
    F.box('stone', 0, w, 0, 0.1, -1.4, 0.5, L(rgb(132, 130, 126), 1.2, 0)), F.box('conc', 43.2, 48.8, 0.1, 0.115, -0.9, 1.4, L(rgb(50, 52, 54)));
    for (const u of [4, 14, 24, 34, 41, 51]) { const p = F.xz(u, 0.2); k.box('conc', p[0], 0.1, p[1], 0.32, 0.6, 0.32, 0.3, L(rgb(104, 102, 98))), k.shrub(p[0], 0.66, p[1], 0.56, Math.floor(u * 11)); }
    for (let u = 1.6; u < q0; u += 2.5) k.quad('lamp', F.at(u - 0.1, 8.99, -0.1), F.at(u + 0.1, 8.99, -0.1), F.at(u + 0.1, 8.99, 0.1), F.at(u - 0.1, 8.99, 0.1), L(WARM));
  });
  doors(F, 43.6, 45.9, 0.12, 2.75, -1.1, L(STEEL)), doors(F, 46.1, 48.4, 0.12, 2.75, -1.1, L(STEEL)), doors(F, 17, 19.2, 0.12, 2.75, -1.3, L(STEEL)), F.wash(40.5, 51.5, 4.9, 0.4, -1.08, rgb(52, 46, 34)), F.wash(1, q0 - 1, 8.9, 4.6, -1.2, rgb(40, 36, 28));
  { const e = new Face(k, SE, NE); service(k, e, P, { col: rgb(150, 150, 146) }), coping(e, T, white), coping(F, T, white), roofRow(k, e, 6, 30, T - 1.4, -3, 711); } camera(F, 39.2, 5.2), camera(F, 53, 5.2);
  F.letters('gongdeok_yeoul', 5.4, T - 3, 1.5, { col: WHITE, side: rgb(140, 144, 148), d: 0.35, t: 0.2, day: 0.14, night: 1.3 });
}
