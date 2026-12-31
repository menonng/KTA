// The theatre at 한강진: a long box in blue-green glass strips over a pale glass ground floor
// (docs/districts/itaewon.md 1-10). Plan from the map, heights off the photographs; the block behind it is an estimate.
import { Face, rgb, rng, type Kit, type RGB, type V2 } from '../../kit';
import { DARK, foot, L, roofGear } from './parts';

const ALU = L(rgb(176, 174, 166)), R = rng(4711);
const TONE: RGB[] = [rgb(60, 90, 98), rgb(68, 98, 106), rgb(54, 80, 92), rgb(76, 106, 112), rgb(58, 86, 102)], DEEP: RGB[] = [rgb(42, 68, 74), rgb(48, 76, 82), rgb(38, 62, 70)];

/** One wall of glass strips; rows: [y0, y1, dark]. */
function strips(k: Kit, f: Face, rows: [number, number, boolean][], bands: number[], gap: [number, number, number, number] | null) {
  const n = Math.round(f.len / 1.15), w = f.len / n;
  for (const [y0, y1, dark] of rows) {
    for (let i = 0; i < n; ) {
      const m = Math.min(n - i, 1 + Math.floor(R() * 3)), u = i * w, inGap = gap && u + w * 0.5 > gap[0] && u + w * 0.5 < gap[1] && y0 > gap[2] - 0.1 && y1 < gap[3] + 0.1;
      const c = inGap ? rgb(22, 38, 44) : (dark ? DEEP : TONE)[Math.floor(R() * (dark ? 3 : 5))];
      f.glass(u, u + w * m, y0, y1, 0, { nu: m, nv: 1, col: c, line: 0.035, use: dark ? -1 : R() < 0.55 ? 3 : 0 });
      i += m;
    }
    if (!dark) k.detail(() => {
      // pairs of slim opening lights, and the blue of the strips by night
      for (let u = 3 + R() * 4; u < f.len - 4; u += 5.5 + R() * 5) for (const a of [0, w]) f.box('metal', u + a, u + a + w - 0.12, y0 + 1.5, y0 + 2.05, 0, 0.03, L(rgb(20, 34, 40)));
      for (let i = 0; i < n; i++) if (R() < 0.5) f.wash(i * w, (i + 1) * w, y0, y1 + (y1 - y0), 0.02, rgb(8, 24, 40));
    });
  }
  for (const y of bands) f.box('metal', -0.1, f.len + 0.1, y - 0.1, y + 0.1, -0.05, 0.13, ALU, true);
}

export function playhouse(k: Kit) {
  const NW: V2 = [6771.9, 1782], SW: V2 = [6766.7, 1840], SE: V2 = [6821.5, 1845.2], NE: V2 = [6826.7, 1787];
  const ring = [NW, SW, SE, NE], H = 18.5;
  foot(k, ring, 5, L(rgb(140, 138, 132), 0.9, 0.9));
  ring.forEach((p, i) => {
    const f = new Face(k, p, ring[(i + 1) % 4]), w = f.len;
    strips(k, f, [[3.85, 5.5, true], [5.7, 10.2, false], [10.2, 11.5, true], [11.75, 15.7, false], [15.7, 17, true], [17.2, H, true]], [5.6, 11.62, 17.1], i === 1 ? [16, 33, 5.7, 11.5] : null);
    f.box('metal', -0.08, w + 0.08, H - 0.02, H + 0.12, -0.3, 0.08, ALU, true);
    // pale glass at the pavement, set back under the box
    f.glass(0.7, w - 0.7, 0.1, 3.7, -0.7, { nu: Math.round(w / 1.5), nv: 2, col: rgb(150, 176, 176), line: 0.05, use: 3 });
    f.rect('stone', 0.7, w - 0.7, 0, 0.12, -0.68, L(rgb(110, 110, 106)));
    k.quad('conc', f.at(0, 3.85, 0), f.at(0.7, 3.85, -0.7), f.at(w - 0.7, 3.85, -0.7), f.at(w, 3.85, 0), L(rgb(172, 172, 168), 1.2, 1.2));
    f.rect('stone', 0.7, w - 0.7, 3.7, 3.85, -0.7, L(rgb(110, 110, 106)));
    k.detail(() => {
      f.box('metal', 0.7, w - 0.7, 2.3, 2.42, -0.7, -0.62, ALU);
      for (let u = 6; u < w; u += 7.6) f.box('metal', u - 0.06, u + 0.06, 0.1, 3.7, -0.7, -0.55, ALU, true);
      f.wash(0.7, w - 0.7, 3.7, 0.4, -0.66, rgb(30, 38, 40));
    });
    if (i === 1) k.detail(() => {
      for (const u of [40, 43.2]) f.box('metal', u - 1.5, u + 1.5, 0.1, 2.5, -0.7, -0.5, L(DARK)), f.glass(u - 1.35, u + 1.35, 0.15, 2.4, -0.48, { nu: 2, nv: 1, col: rgb(150, 160, 156), line: 0.05, use: 3 });
      f.letters('itaewon_hall', 47.5, 1.5, 0.42, { col: rgb(70, 72, 76), d: -0.66, t: 0.05, day: 0, night: 0.5 });
    });
    if (i === 0) k.detail(() => {
      f.letters('itaewon_hall', w - 7.4, 15.7, 1.05, { col: rgb(46, 58, 70), d: 0.1, t: 0.14, day: 0, night: 1.3 });
      // hoardings for what is on
      const B: [number, number, RGB, RGB][] = [[31, 37.6, rgb(112, 34, 44), rgb(196, 158, 96)], [39, 43, rgb(42, 40, 62), rgb(172, 170, 178)], [44.6, 48.6, rgb(150, 148, 144), rgb(66, 64, 66)]];
      B.forEach(([a, b, c, d], j) => {
        f.box('stone', a, b, 5.7, 16.6, 0.05, 0.16, L(c), true);
        f.plate('stone', Array.from({ length: 20 }, (_, q) => [(a + b) / 2 + Math.cos(q * 0.314) * (b - a) * 0.3, 12.2 + Math.sin(q * 0.314) * (b - a) * 0.3 * (j === 1 ? 1.5 : 1)] as V2), 0.16, 0.17, L(d), L(d));
        for (let q = 0; q < 3; q++) f.box('stone', a + 0.5, b - 0.5 - q * 0.6, 8.1 - q * 0.7, 8.35 - q * 0.7, 0.16, 0.17, L(d));
      });
    });
  });
  k.cap('conc', ring, H - 0.35, L(rgb(142, 142, 136), 1.2, 1.2));
  // the fly tower and plant, set far back; shrubs along the roof's edge
  const s = new Face(k, SW, SE);
  s.box('metal', 14, 42, H - 0.4, H + 3.6, -46, -24, L(rgb(150, 154, 156)), true);
  roofGear(k, s, 8, -20, H - 0.35, 5, false);
  k.detail(() => {
    for (const [f, n] of [[s, 9], [new Face(k, NW, SW), 9]] as const) for (let i = 0; i < n; i++) { const q = f.xz(3 + i * 6.2, -1.1); k.shrub(q[0], H - 0.35, q[1], 0.62, i * 7 + 3); }
  });

  // the block and the low wing on the falling ground behind, in the same glass (only a corner of it is in a photograph)
  const B: V2[] = [[6831.4, 1844.3], [6830, 1859.3], [6829.2, 1868.4], [6828, 1880.9], [6840.4, 1882], [6844.4, 1878.8], [6844.6, 1876.4], [6860.4, 1863.2], [6862, 1846.4]], T = 12.6;
  B.forEach((p, i) => {
    const f = new Face(k, p, B[(i + 1) % B.length]);
    strips(k, f, [[-5.6, -4.2, true], [-4, 0.6, false], [0.6, 1.9, true], [2.1, 6.5, false], [6.5, 7.8, true], [8, 11.2, false], [11.2, T, true]], [-4.1, 2, 7.9], null);
    f.rect('stone', 0, f.len, -11, -5.6, 0, L(rgb(126, 124, 118), 0.9, 0.9));
  });
  k.block('metal', B, T, T + 0.12, ALU, false, L(rgb(142, 142, 136), 1.2, 1.2));
  const lw: V2[] = [[6793.6, 1856.2], [6792.8, 1865.6], [6829.3, 1868.4], [6830.1, 1859.4]];
  k.block('stone', lw, -6, 0.6, L(rgb(140, 134, 124), 0.9, 0.9), false, L(rgb(150, 146, 138), 0.9, 0.9));
  const l = new Face(k, lw[1], lw[2]);
  l.glass(1, l.len - 0.5, -2.6, 0.2, 0.04, { nu: 22, nv: 1, col: rgb(120, 142, 144), line: 0.06, use: 2 });
  l.box('metal', -0.2, l.len, 0.5, 0.75, -9.2, 0.6, ALU, true);
}
