// The museum on the hill: the terracotta drum, the rusted steel boxes and the folded black box
// (docs/districts/itaewon.md 1-7..9). Plans from the map's outlines, heights off the photographs.
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { DARK, foot, L, sheet, skin, slab } from './parts';

const run = (k: Kit, r: V2[], fn: (f: Face, i: number) => void, open = false) => r.forEach((p, i) => {
  if (open && i === r.length - 1) return;
  fn(new Face(k, p, r[(i + 1) % r.length]), i);
});

/** Drum and block of long terracotta tiles. */
export function drum(k: Kit) {
  const C: V2 = [6477, 2073], T = L(rgb(124, 78, 63)), T2 = L(rgb(108, 68, 56)), H = 15, N = 56, R = (y: number) => 11.5 + (1.9 * y) / H;
  const P = (j: number, y: number, r = R(y)): V3 => [C[0] + Math.cos((-j / N) * 6.2832) * r, y, C[1] + Math.sin((-j / N) * 6.2832) * r];
  foot(k, Array.from({ length: 28 }, (_, i) => [C[0] + Math.cos(i * 0.2244) * 11.7, C[1] + Math.sin(i * 0.2244) * 11.7] as V2), 3, L(rgb(168, 160, 146), 0.9, 0.9));
  // courses of tiles, each leaning a finger's breadth out over the one below
  const rows = 25, h = H / rows, arc = (13 * 6.2832) / N;
  for (let i = 0; i < rows; i++) {
    const y = i * h, row = (yy: number, r: number) => Array.from({ length: N }, (_, j) => P(j, yy, r));
    const uv = (v: number) => Array.from({ length: N }, (_, j) => [(j * arc) / 2.6, v] as V2);
    skin(k, 'brick', [row(y, R(y)), row(y + h, R(y + h) + 0.07)], i % 2 ? T : T2, { closed: true, uv: [uv(i * 0.22), uv(i * 0.22 + 0.2)] });
    k.detail(() => skin(k, 'brick', [row(y + h, R(y + h) + 0.07), row(y + h, R(y + h))], T2, { closed: true, flip: true }));
  }
  const top = Array.from({ length: N }, (_, j) => { const q = P(j, 0, R(H) + 0.18); return [q[0], q[2]] as V2; });
  k.block('metal', top, H, H + 0.22, L(rgb(70, 62, 58)), true, L(rgb(150, 146, 140)));
  // the block: six stepped cuts in the top of the wall, pines on the roof
  const ring: V2[] = [[6440, 2075], [6446.2, 2083.4], [6467, 2077.2], [6481.5, 2060.5], [6480.8, 2059.6]], B = 16.6;
  run(k, ring, (f, i) => {
    if (i === 2) return;
    const cuts = i === 1 ? [5.2, 8.6, 12, 15.4, 18.8] : i === 4 ? [6, 11, 16, 21, 26, 31, 36] : [];
    const w = f.len, edge: V2[] = [[0, 0], [w, 0], [w, B]];
    for (const u of [...cuts].reverse()) edge.push([u + 0.45, B], [u + 0.45, B - 1.5], [u + 0.75, B - 1.5], [u + 0.75, B - 2.6], [u + 1.1, B - 2.6], [u + 1.1, B - 3.4], [u - 1.1, B - 3.4], [u - 1.1, B - 2.6], [u - 0.75, B - 2.6], [u - 0.75, B - 1.5], [u - 0.45, B - 1.5], [u - 0.45, B]);
    edge.push([0, B]);
    sheet(k, f, 'brick', edge, [], T);
    for (const u of cuts) {
      f.rect('brick', u - 1.1, u + 1.1, B - 3.4, B, -1.5, T2);
      for (const [a, b, x] of [[B - 3.4, B - 2.6, 1.1], [B - 2.6, B - 1.5, 0.75], [B - 1.5, B, 0.45]]) for (const s of [-1, 1]) {
        const q: [V3, V3, V3, V3] = [f.at(u + s * x, a, 0), f.at(u + s * x, a, -1.5), f.at(u + s * x, b, -1.5), f.at(u + s * x, b, 0)];
        k.quad('brick', ...(s < 0 ? q : (q.reverse() as typeof q)), T2);
      }
      k.quad('brick', f.at(u - 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, -1.5), f.at(u - 1.1, B - 3.4, -1.5), T);
      for (const [x, y] of [[0.75, B - 2.6], [0.45, B - 1.5]]) k.quad('brick', f.at(u - x - 0.35, y, -1.5), f.at(u + x + 0.35, y, -1.5), f.at(u + x + 0.35, y, 0), f.at(u - x - 0.35, y, 0), T2);
    }
    k.detail(() => {
      for (let y = 0.9; y < B - 3.5; y += 0.6) f.box('brick', 0, w, y, y + 0.2, 0, 0.07, y % 1.2 < 0.6 ? T : T2);
      f.wash(0, w, 1, 11, 0.09, rgb(60, 32, 18));
    });
  });
  k.cap('conc', ring, B - 0.06, L(rgb(120, 122, 104), 1.2, 1.2));
  k.detail(() => {
    const f = new Face(k, ring[1], ring[2]);
    for (let u = 3; u < 20; u += 2.9) { const q = f.xz(u, -2.2); k.shrub(q[0], B - 0.06, q[1], 1.05, Math.round(u * 31)); }
    // dusk light over the drum from its foot
    const b = k.buf('wash'), Y: [number, number][] = [[0.3, 1], [2.8, 0.55], [6.5, 0.22], [13, 0]];
    for (let j = 0; j < N; j++) for (let i = 0; i < 3; i++) {
      const [y0, a] = Y[i], [y1, c] = Y[i + 1], v = (q: number, y: number, s: number) => {
        const p = P(q, y, R(y) + 0.12);
        b.vert([p[0] - k.cx, p[1], p[2] - k.cz], [0, 1, 0], [0, 0], [0.12 * s, 0.055 * s, 0.022 * s], [0, 0, 0]);
      };
      v(j, y0, a), v(j + 1, y0, a), v(j + 1, y1, c), v(j, y0, a), v(j + 1, y1, c), v(j, y1, c);
    }
  });
}
