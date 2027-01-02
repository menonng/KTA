// 너울타워 (docs/districts/gangnam.md 2): every floor the same oblong of blue glass, pushed along one diagonal by up to three
// metres, two and a half waves from foot to top; dark fins follow the wave. A stone porch and shops at its foot.
import { rgb, shade, type Face, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { apron, bench, bollards, L, lobby, pad, strip, topGear, tree } from './parts';

const Q: V2[] = [[8872.6, 6524.95], [8886.75, 6562.7], [8857.3, 6573.6], [8843.15, 6535.9]];
const G = 10, H = 124, TOP = 130, N = 24, FL = (H - G) / N, GLASS = rgb(58, 86, 118), FIN = rgb(34, 38, 44), STONE = rgb(138, 138, 134);
const DG = (() => { const x = Q[2][0] - Q[0][0], z = Q[2][1] - Q[0][1], n = Math.hypot(x, z); return [x / n, z / n] as V2; })();
/** How far a floor at y stands along the diagonal. */
const sway = (y: number) => (y <= G ? 0 : 3 * Math.sin(((y - G) / 48) * 2 * Math.PI));
const at = (f: Face, u: number, y: number, d = 0): V3 => { const p = f.at(u, y, d), a = sway(y); return [p[0] + DG[0] * a, y, p[2] + DG[1] * a]; };

export function waveTower(k: Kit) {
  const F = k.faces(Q);
  for (const f of F) {
    const l = f.len, m = Math.round(l / 1.5), w = l / m, o = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 900;
    // the glass, a strip a floor; fins every other pane from afar, all of them near by
    for (let j = 0; j < N + 1; j++) {
      const y0 = G + j * FL, y1 = j === N ? TOP - 2.5 : y0 + FL, P = [at(f, 0, y0), at(f, l, y0), at(f, l, y1), at(f, 0, y1)], look = { col: GLASS, aux: [-0.025 / w, 0.03 / (FL / 2), j === N ? -1 : 0] as V3 }, uv: V2[] = [[o, j * 2], [o + m, j * 2], [o + m, j * 2 + 2], [o, j * 2 + 2]];
      k.tri('glass', P[0], P[1], P[2], look, [uv[0], uv[1], uv[2]]), k.tri('glass', P[0], P[2], P[3], look, [uv[0], uv[2], uv[3]]);
    }
    const fin = (u: number, step: number) => {
      for (let y = G; y < TOP - 0.01; y += step) {
        const y1 = Math.min(TOP, y + step), a = u - 0.07, b = u + 0.07, e = 0.42, c = L(FIN), edge = L(rgb(66, 72, 80));
        k.quad('metal', at(f, a, y, e), at(f, b, y, e), at(f, b, y1, e), at(f, a, y1, e), edge), k.quad('metal', at(f, a, y, 0), at(f, a, y, e), at(f, a, y1, e), at(f, a, y1, 0), c), k.quad('metal', at(f, b, y, e), at(f, b, y, 0), at(f, b, y1, 0), at(f, b, y1, e), c);
      }
    };
    for (let i = 0; i <= m; i += 2) fin(i * w, FL);
    k.detail(() => { for (let i = 1; i <= m; i += 2) fin(i * w, FL); });
    // the foot: a porch of grey stone on the street's side with the name, shops round the corner, a band over them
    const south = f.n[1] > 0.5, east = f.n[0] > 0.5 && !south;
    if (south || east) lobby(k, f, { seed: 131 + Math.round(l), door: south, top: G, name: south ? 'gn_wave' : undefined, sub: south ? 'gn_wave2' : undefined, stone: STONE, board: south });
    else {
      const n = Math.round(l / 8);
      for (let i = 0; i < n; i++) { const a = (i * l) / n + 0.5, b = ((i + 1) * l) / n - 0.5; fitOut(k, f, a, b, 0.1, 4.6, -0.6, [(['cafe', 'bakery', 'market', 'beauty', 'bank'] as const)[(i + Math.round(l)) % 5]], 140 + i + Math.round(l)); f.box('stone', a - 1, a, 0, 4.6, -0.8, 0.05, L(STONE, 1.2, 0.6)); k.detail(() => { f.letters((['gn_cafe', 'gn_gg24', 'gn_bank', 'gn_salad'] as const)[(i + Math.round(l)) % 4], (a + b) / 2, 4.85, 0.44, { col: rgb(226, 226, 220), d: 0.14, t: 0.06, night: 1.5, fit: Math.min(5, b - a - 1) }); f.wash(a, b, 4.55, 1.5, -0.58, rgb(76, 70, 58)); }); }
      f.box('stone', l - 0.5, l, 0, 4.6, -0.8, 0.05, L(STONE, 1.2, 0.6)); f.box('stone', 0, l, 4.6, 5.6, -0.8, 0.1, L(shade(STONE, 0.8), 1.2, 0), true);
      f.glass(0, l, 5.6, G, -0.3, { nu: m, nv: 2, col: shade(GLASS, 0.9), use: 2 });
    }
    if (south) {
      f.box('stone', l / 2 - 9, l / 2 + 9, 4.9, 6.3, -0.7, 4.6, L(STONE, 1.5, 0.7), true); for (const e of [-8.6, 8.6]) f.box('stone', l / 2 + e - 0.4, l / 2 + e + 0.4, 0, 4.9, 3.8, 4.6, L(STONE, 1.5, 0.7), true);
      k.detail(() => { f.letters('gn_wave2', l / 2 + 5.4, 5.25, 0.7, { col: rgb(214, 216, 216), d: 4.62, t: 0.08, day: 0.12, night: 1.6 }); for (const e of [-6, -2, 2, 6]) k.quad('lamp', f.at(l / 2 + e - 0.12, 4.89, 2), f.at(l / 2 + e + 0.12, 4.89, 2), f.at(l / 2 + e + 0.12, 4.89, 2.3), f.at(l / 2 + e - 0.12, 4.89, 2.3), L(rgb(255, 226, 186))); });
      // the square before it: trees in rings of stone, benches
      apron(k, f, 14, rgb(128, 128, 124), 0.6);
      for (const [u, d, h] of [[4, 8, 8], [10, 11, 9], [21, 11, 8.4], [27, 8, 9]]) { const p = f.xz(u, d); tree(k, p[0], p[1], h, 150 + u); k.detail(() => k.tube('stone', p[0], p[1], 1.1, 0, 0.42, L(rgb(70, 72, 74), 0.6, 0), 14)); }
      k.detail(() => { bench(k, f.xz(13, 9), f.xz(16, 9)), bench(k, f.xz(17, 12.4), f.xz(20, 12.4)); bollards(k, f.xz(2, 13.6), f.xz(l - 2, 13.6), 12); });
    } else { apron(k, f, 4, rgb(128, 128, 124), 0.6); if (east) strip(k, f, 3, l - 3, 3, 4, 151, { trees: 4, th: 6.5 }); }
  }
  // the roof moves with the top floor
  const a = sway(H), top = Q.map(([x, z]) => [x + DG[0] * a, z + DG[1] * a] as V2);
  k.cap('conc', top, H, L(rgb(112, 112, 108))); k.cap('conc', Q, G, L(rgb(100, 102, 104)));
  topGear(k, top.map((p, i) => { const c = [(top[0][0] + top[2][0]) / 2, (top[0][1] + top[2][1]) / 2]; void i; return [c[0] + (p[0] - c[0]) * 0.6, c[1] + (p[1] - c[1]) * 0.6] as V2; }), H, 152, { h: 4, mast: 5 });
  pad(k, [(top[0][0] + top[2][0]) / 2 + 6, (top[0][1] + top[2][1]) / 2 + 8], 5, H + 4.4, 0.36);
}
