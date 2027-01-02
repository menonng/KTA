// 라떼월드몰 at the tower's foot: the two great blocks the map has (west of the tower and north-east of it). After the user's own
// photograph of the wet forecourt at night and the photographs of the outside (docs/districts/jamsil.md): a skin of pale metal
// quilted in tall diamonds whose seams are dull by day and lines of light after dark, a long dark window cut into the long sides,
// and under it all three storeys of shop glass behind white fins with a lit canopy over them.
import { outward, rgb, type Face, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';

const QUILT = rgb(172, 175, 178), WHITE = rgb(196, 198, 198), SEAM = rgb(150, 156, 236), SHOP = rgb(176, 160, 126), DARK = rgb(70, 80, 90);
const metal = (c: RGB, a = 0, b = 0): Look => ({ col: c, aux: [a, b, 0] });
const SHOPH = 11.5, CAN = 1.1;
function glass(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, col: RGB, pw: number, ph: number, use: number, line = 0.07) {
  const nu = Math.max(1, Math.round((u1 - u0) / pw)), nv = Math.max(1, Math.round((y1 - y0) / ph));
  k.quad('glass', f.at(u0, y0, d), f.at(u1, y0, d), f.at(u1, y1, d), f.at(u0, y1, d), { col, aux: [line / pw, line / ph, use] }, [[0, 0], [nu, 0], [nu, nv], [0, nv]]);
}
/** A block of the mall on an outline of the map, `h` tall; the name on its longest side. */
function block(k: Kit, pts: V2[], h: number, name: boolean, seed: number) {
  const ring = outward(pts), F = k.faces(ring), long = F.reduce((m, f) => (f.len > m.len ? f : m), F[0]);
  F.forEach((f, fi) => {
    const L = f.len;
    if (L < 0.3) return;
    // ---- the shops' three storeys: warm glass, a white fin every three metres, the canopy with its lit underside
    glass(k, f, 0, L, 0.4, SHOPH, 0, SHOP.map((v) => v * (0.9 + 0.1 * ((fi * 7 + seed) % 3))) as RGB, 1.5, (SHOPH - 0.4) / 3, 2, 0.08);
    f.rect('stone', 0, L, 0, 0.4, 0.02, metal(rgb(96, 94, 92), 2, 0));
    if (L > 6) {
      f.box('metal', 0, L, SHOPH, SHOPH + CAN, 0, 1.6, metal(WHITE, 3, 0));
      k.quad('face', f.at(L, SHOPH - 0.01, 0.1), f.at(0, SHOPH - 0.01, 0.1), f.at(0, SHOPH - 0.01, 1.5), f.at(L, SHOPH - 0.01, 1.5), { col: rgb(250, 244, 226), aux: [0.6, 2.2, 0] });
    }
    // ---- the quilt: panels, and over them the diamonds' seams (each a flat strip standing a little proud)
    const y0 = SHOPH + (L > 6 ? CAN : 0), rows = Math.max(2, Math.round((h - y0) / 5.2)), dy = (h - y0) / rows, n = Math.max(1, Math.round(L / 3.1)), du = L / n;
    f.rect('metal', 0, L, y0, h, 0, metal(QUILT.map((v) => v * (0.94 + 0.06 * ((fi + seed) % 3))) as RGB, du * 2, dy * 2));
    const win = L > 44 ? { u0: L * 0.14, u1: L * 0.86, y0: y0 + dy * Math.round(rows * 0.42), y1: y0 + dy * Math.round(rows * 0.72) } : null;
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      const up = (r + c) % 2 === 0, ua = c * du, ub = ua + du, ya = y0 + r * dy, yb = ya + dy;
      if (win && ua >= win.u0 - 0.01 && ub <= win.u1 + 0.01 && ya >= win.y0 - 0.01 && yb <= win.y1 + 0.01) continue;
      const p = (u: number, y: number): V3 => f.at(u, y, 0.05), [s, e] = up ? [ya, yb] : [yb, ya], w = 0.15;
      k.quad('face', p(ua, s - w), p(ub, e - w), p(ub, e + w), p(ua, s + w), { col: SEAM, aux: [0.26, 1.9, 0] });
    }
    if (win) {
      // the long window: dark glass deep in a white reveal
      glass(k, f, win.u0, win.u1, win.y0, win.y1, 0.07, DARK, 2.2, dy, 2, 0.1);
      f.box('metal', win.u0 - 0.5, win.u1 + 0.5, win.y0 - 0.5, win.y0, 0.05, 0.45, metal(WHITE)), f.box('metal', win.u0 - 0.5, win.u1 + 0.5, win.y1, win.y1 + 0.5, 0.05, 0.45, metal(WHITE));
      f.box('metal', win.u0 - 0.5, win.u0, win.y0, win.y1, 0.05, 0.45, metal(WHITE)), f.box('metal', win.u1, win.u1 + 0.5, win.y0, win.y1, 0.05, 0.45, metal(WHITE));
    }
    if (name && f === long) f.letters('jamsil_mall', L / 2, h - dy * 1.45, 2.6, { col: rgb(214, 60, 56), d: 0.1, t: 0.25, day: 0.5, night: 1.6 });
    k.detail(() => {
      // the fins before the shop glass, the doors (a dark portal every 24 m on sides long enough)
      for (let u = 1.5; u < L - 1; u += 3) k.bar('metal', f.at(u, 0.4, 0.28), f.at(u, SHOPH, 0.28), 0.12, 0.5, metal(WHITE));
      if (L > 20) for (let u = 12; u < L - 6; u += 24) { f.box('metal', u - 2.6, u + 2.6, 3.2, 3.6, 0, 0.9, metal(rgb(60, 62, 66))); for (const e of [-2.6, 2.45]) f.box('metal', u + e, u + e + 0.15, 0.4, 3.2, 0, 0.9, metal(rgb(60, 62, 66))); f.rect('face', u - 2.4, u + 2.4, 0.4, 3.2, 0.06, { col: rgb(250, 236, 204), aux: [0.5, 1.6, 0] }); }
    });
  });
  k.roof('metal', ring, h, 1.3, 0.5, metal(WHITE, 3, 0), { col: rgb(120, 122, 124) });
  // plant on the roof: a few louvred boxes about its middle
  const cx = ring.reduce((t, p) => t + p[0], 0) / ring.length, cz = ring.reduce((t, p) => t + p[1], 0) / ring.length;
  for (let i = 0; i < 5; i++) k.box('metal', cx + ((i * 37 + seed) % 50) - 25, h - 1.3, cz + ((i * 53 + seed) % 40) - 20, 6 + (i % 3) * 2, 3.2, 4, 0.4, metal(rgb(138, 140, 142), 0.3, 0));
}
const WEST: V2[] = [[15623.95, 4832.05], [15634.1, 4868.2], [15625.7, 4872.35], [15617.25, 4878.0], [15609.25, 4884.95], [15601.2, 4892.4], [15595.15, 4900.65], [15590.4, 4907.85], [15587.35, 4912.9], [15591.8, 4930.2], [15593.95, 4938.15], [15596.4, 4947.2], [15597.3, 4950.15], [15601.7, 4961.75], [15605.45, 4970.4], [15598.5, 4975.75], [15560.05, 5000.4], [15534.0, 4960.55], [15528.3, 4950.05], [15525.05, 4940.8], [15522.75, 4929.5], [15522.4, 4916.45], [15528.9, 4912.35], [15531.8, 4900.65], [15534.95, 4880.85], [15542.65, 4871.9], [15550.55, 4865.0], [15559.4, 4859.7]];
const EAST: V2[] = [[15660.85, 4814.75], [15777.8, 4765.2], [15780.4, 4771.45], [15793.45, 4765.85], [15798.4, 4768.5], [15801.5, 4761.55], [15808.25, 4755.05], [15821.75, 4747.7], [15836.9, 4742.15], [15846.05, 4740.7], [15854.85, 4742.9], [15863.25, 4749.25], [15870.75, 4764.0], [15885.35, 4797.65], [15888.6, 4810.3], [15888.55, 4821.95], [15883.75, 4829.2], [15871.85, 4836.9], [15854.0, 4844.4], [15837.25, 4846.3], [15827.45, 4841.4], [15829.05, 4848.8], [15818.35, 4853.35], [15817.95, 4861.6], [15811.7, 4866.2], [15778.3, 4880.35], [15756.1, 4887.55], [15744.4, 4891.6], [15740.2, 4882.65], [15731.75, 4871.55], [15718.8, 4860.85], [15705.6, 4854.75], [15691.5, 4851.6], [15676.9, 4851.8], [15668.4, 4854.05], [15655.6, 4825.2], [15653.2, 4820.35]];
export const mallWest = (k: Kit) => block(k, WEST, 61, true, 3);
export const mallEast = (k: Kit) => block(k, EAST, 78, false, 8);
