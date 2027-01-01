// The department store's shops as places: each bay of a storey, its wall towards the mall, who has it (storenames.ts).
import { Face, type Kit, type V2 } from '../../kit';
import { A5, B6, BAYS, BAYS6, CEIL, deepAt, ENDS, F6, FL, ov, S, WAY, Z0, ZB } from './storefloors';
import { SHOPS, type Shop } from './storenames';
export type { Kind, Shop } from './storenames';

export interface Bay { f: Face; w: number; deep: number; y: number; top: number; shop: Shop; n: number; floor: number }
/** A wall from a to b (o, v) that looks towards `to`. */
export function toward(k: Kit, a: V2, b: V2, to: V2): Face {
  const A = ov(...a), B = ov(...b), T = ov(...to), f = new Face(k, A, B);
  return (T[0] - A[0]) * f.n[0] + (T[1] - A[1]) * f.n[1] > 0 ? f : new Face(k, B, A);
}
/** Every shop of floor i. */
export function bays(k: Kit, i: number): Bay[] {
  const out: Bay[] = [], y = FL[i], top = CEIL[i], L = SHOPS[i];
  const put = (a: V2, b: V2, to: V2, deep: number, n: number) => { const f = toward(k, a, b, to); out.push({ f, w: f.len, deep, y, top, shop: L[n], n, floor: i }); };
  if (i === 5) { [-1, 1].forEach((s, j) => BAYS6.forEach(([a, b], n) => put([s * F6, a], [s * F6, b], [0, (a + b) / 2], B6 - F6 - 0.3, j * 12 + n))); return out; }
  [-1, 1].forEach((s, j) => {
    BAYS.forEach(([a0, b], n) => { if (i === 4 && b <= A5 + 1) return; const a = i === 4 ? Math.max(a0, A5) : a0; put([s * S(a), a], [s * S(b), b], [0, (a + b) / 2], deepAt((a + b) / 2) - 0.3, j * 13 + n); });
    if (i) put([s * S(WAY[0]), WAY[0]], [s * S(WAY[1]), WAY[1]], [0, 52], 7.7, 31 + j);
  });
  if (i < 4) ENDS.forEach(([a, b], n) => put([a, Z0], [b, Z0], [(a + b) / 2, 100], ZB - Z0 - 0.3, 26 + n));
  return out;
}
