// 을지로·명동·시청: what several of its buildings have in common.
import * as THREE from 'three';
import { Face, rgb, type Kit, type LetterLook, type Look, type Mat, type RGB, type V2, type V3 } from '../../kit';
import names from './names.json';

const NAMES = names as Record<string, { t: string; f: string }>;

export const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
export const G = (col: RGB, day = 0.14, night = 0.9): Look => ({ col, aux: [day, night, 0] });
export const DARK = rgb(36, 38, 41), STEEL = rgb(158, 161, 163), PALE = rgb(206, 207, 204);

/** A cut-out name of names.json on a wall. */
export const put = (f: Face, id: string, u: number, y: number, h: number, o: Partial<LetterLook> = {}) => f.letters(NAMES[`euljiro_${id}`], u, y, h, { col: rgb(244, 245, 244), day: 0.14, night: 1.1, ...o });

/** Mirror glass of any outline on a wall, its panes pw x ph metres counted from (u, y) = (0, y0). */
export function glassPlate(k: Kit, f: Face, pts: V2[], d: number | ((u: number, y: number) => number), pw: number, ph: number, col: RGB, o: { line?: number; dark?: boolean; use?: number; y0?: number } = {}) {
  const s = o.dark === false ? 1 : -1, lw = o.line ?? 0.03, D = typeof d === 'number' ? () => d : d;
  const e = Math.floor(Math.abs(f.a[0] * 7.3 + f.a[1] * 3.1)) % 997;
  let a = 0;
  pts.forEach((p, i) => (a += p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1]));
  const r = a > 0 ? pts : [...pts].reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
    const q = t.map((i) => r[i]);
    k.tri('glass', f.at(...q[0], D(...q[0])), f.at(...q[1], D(...q[1])), f.at(...q[2], D(...q[2])), { col, aux: [(s * lw) / pw, lw / ph, o.use ?? 0] }, q.map(([u, y]) => [e + u / pw, (y - (o.y0 ?? 0)) / ph]) as [V2, V2, V2]);
  }
}

/** A flat many-sided piece of sheet standing in the world, both of its sides seen. */
export function sheet(k: Kit, m: Mat, p: V3[], l: Look) {
  for (let i = 1; i + 1 < p.length; i++) k.tri(m, p[0], p[i], p[i + 1], l), k.tri(m, p[0], p[i + 1], p[i], l);
}

/** A round column of brushed metal, or of stone. */
export const column = (k: Kit, p: V2, r: number, y0: number, y1: number, l: Look = L(rgb(172, 174, 172)), m: Mat = 'metal') => k.tube(m, p[0], p[1], r, y0, y1, l, 16);

/** Doors of glass in a dark frame: `n` leaves from u0 to u1. */
export function doors(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, n: number) {
  k.detail(() => {
    const w = (u1 - u0) / n;
    f.box('metal', u0 - 0.08, u1 + 0.08, y1, y1 + 0.12, d, d + 0.1, L(STEEL));
    for (let i = 0; i <= n; i++) f.box('metal', u0 + i * w - 0.03, u0 + i * w + 0.03, y0, y1, d, d + 0.08, L(STEEL));
    for (let i = 0; i < n; i++) {
      const h = u0 + (i + (i % 2 ? 0.14 : 0.86)) * w;
      f.box('metal', h - 0.018, h + 0.018, y0 + 0.7, y0 + 1.6, d + 0.05, d + 0.1, L(rgb(196, 198, 196)));
    }
  });
}

/** A trough of low shrubs along a wall. */
export function hedge(k: Kit, f: Face, u0: number, u1: number, d0: number, d1: number, h: number, seed: number, l: Look = L(rgb(168, 164, 158), 1.2, 0), m: Mat = 'stone') {
  f.box(m, u0, u1, 0, h, d0, d1, l);
  k.detail(() => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.75)), r = (d1 - d0) * 0.62;
    for (let i = 0; i < n; i++) {
      const p = f.xz(u0 + ((i + 0.5) * (u1 - u0)) / n, (d0 + d1) / 2);
      k.shrub(p[0], h, p[1], Math.max(0.42, r), seed + i);
    }
  });
}
