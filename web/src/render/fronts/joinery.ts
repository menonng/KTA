// The makes of a glazed shop front: timber with small lights over the transom and a boarded foot,
// thin dark steel, aluminium from floor to lintel, panes held at foot and head only, sashes that
// fold away. Each fills the opening u0..u1 from y to top and says where its door is.
import { F } from './tex';
import type { MB, Mat } from './geo';

type R = () => number;
export type Make = 'timber' | 'steel' | 'alu' | 'bare' | 'fold';
export interface JoinerySpec {
  make: Make;
  c: string;
  /** The door: shut, or standing open. */
  ajar: boolean;
  /** Height of the boarded foot (m; the make's own if left out). */
  foot?: number;
}
export interface Opened {
  door: [number, number];
  /** Top of the boarded foot over the floor: things on show stand from here. */
  foot: number;
}

export function joinery(m: MB, near: MB, gl: MB, q: JoinerySpec, u0: number, u1: number, y: number, top: number, r: R): Opened {
  const W = u1 - u0, H = top - y, wood = q.make === 'timber' || (q.make === 'fold' && r() < 0.5);
  const mat: Mat = { l: wood ? F.TIMBER : F.METAL, c: q.c }, dark: Mat = { ...mat, ao: 0.72 };
  const T = q.make === 'timber' ? 0.075 : q.make === 'alu' ? 0.052 : q.make === 'fold' ? 0.06 : 0.036;
  const foot = q.foot ?? (q.make === 'timber' ? 0.42 + 0.2 * r() : q.make === 'steel' ? (r() < 0.4 ? 0.45 : 0.14) : q.make === 'alu' ? 0.12 : 0.05);
  const two = W > 3.4 && q.make !== 'fold' && r() < 0.45, dw = Math.min(two ? 1.7 : 0.98, W * 0.5);
  const side = r(), du = u0 + (W - dw) * (side < 0.35 ? 0 : side < 0.7 ? 1 : 0.5);
  const o0 = -0.13, o1 = -0.13 + T * 1.5, g = (o0 + o1) / 2;
  // the line of the transom: over the door leaf, small lights above it if there is the height
  const tr = H > 2.42 ? y + 2.12 : top - T;
  const post = (u: number, a: number, b: number, w = T, out = 0) => m.m(mat).box(u - w / 2, a, o0, u + w / 2, b, o1 + out, 'td');
  const rail = (a: number, b: number, v: number, h = T, out = 0) => m.m(mat).box(a, v - h / 2, o0, b, v + h / 2, o1 + out, 'lr');
  if (q.make === 'timber') post(u0 + 0.05, y, top, 0.1, 0.05), post(u1 - 0.05, y, top, 0.1, 0.05);
  else post(u0 + T / 2, y, top), post(u1 - T / 2, y, top);
  rail(u0, u1, top - T / 2, T, 0.02);
  if (tr < top - 0.15) {
    rail(u0, u1, tr, T * 1.1, 0.015);
    // lights over the transom
    const step = q.make === 'timber' ? 0.2 + 0.16 * Math.floor(r() * 3) : 1.15;
    const n = Math.max(1, Math.round(W / step));
    for (let i = 1; i < n; i++) post(u0 + (W * i) / n, tr, top, T * 0.55);
    gl.m({ l: F.LIT }).face(u0, tr, u1, top, g);
  }
  // the fixed panes to either side of the door
  for (const [a, b] of [[u0, du], [du + dw, u1]]) {
    const w = b - a;
    if (w < 0.12) continue;
    const n = Math.max(1, Math.round(w / (q.make === 'timber' ? 1.05 : q.make === 'bare' ? 1.8 : q.make === 'fold' ? 0.72 : 1.3)));
    for (let i = 0; i <= n; i++) if (q.make !== 'bare') post(a + (w * i) / n, y, tr, i % n ? T * 0.8 : T);
    if (q.make === 'bare') for (let i = 1; i < n; i++) near.m({ l: F.LIT, c: '#c9dedb', glow: 0.1 }).box(a + (w * i) / n - 0.004, y + foot, g - 0.01, a + (w * i) / n + 0.004, tr, g + 0.01, 'td');
    if (foot > 0.3) {
      // the boarded foot: boards laid flat with a shadow gap, or a sunk panel a bay, and the sill
      m.m(dark).face(a, y, b, y + foot, o0 + 0.03);
      if (wood && r() < 0.6) {
        const k = 3;
        for (let i = 0; i < k; i++) m.m({ ...mat, ao: 0.86 + r() * 0.16 }).box(a, y + 0.03 + (i * (foot - 0.06)) / k, o0, b, y + 0.03 + ((i + 1) * (foot - 0.06)) / k - 0.014, o1 - 0.01, 'lr');
      } else for (let i = 0; i < n; i++) {
        const p = a + (w * i) / n + 0.1, t = a + (w * (i + 1)) / n - 0.1;
        m.m(mat).box(p, y + 0.12, o0, t, y + foot - 0.12, o0 + 0.055, '');
      }
      m.m(mat).box(a, y + foot - 0.02, o0, b, y + foot + 0.035, o1 + 0.06, 'lr');
    } else m.m(q.make === 'bare' ? { l: F.METAL, c: '#c9ccce' } : mat).box(a, y, o0, b, y + foot, o1, 'lrd');
    gl.m({ l: F.LIT }).face(a, y + foot, b, tr, g);
    if (q.make === 'fold') for (let i = 0; i < n; i++) near.m({ l: F.METAL, c: '#b9a36a' }).box(a + (w * (i + 0.5)) / n - 0.012, y + 0.95, o1, a + (w * (i + 0.5)) / n + 0.012, y + 1.1, o1 + 0.03, 'b');
    else if (q.make === 'timber' && r() < 0.35) rail(a, b, y + foot + (tr - y - foot) * 0.62, T * 0.5);
  }
  // the door leaves
  const leaves = two ? 2 : 1, lw = dw / leaves;
  for (let k = 0; k < leaves; k++) {
    const a = du + k * lw, hinge = k === 0 && (leaves === 2 || r() < 0.5) ? a : a + lw, d = hinge === a ? 1 : -1;
    const yaw = q.ajar ? d * 1.35 : 0;
    for (const M of [m, near, gl]) M.sub(hinge, y, g, yaw, () => {
      const p = d > 0 ? 0.01 : -lw + 0.01, t = p + lw - 0.02, h = tr - y - 0.03, s = q.make === 'bare' ? 0.02 : T * 1.15, kick = q.make === 'timber' ? Math.max(0.3, foot) : q.make === 'bare' ? 0.09 : 0.2;
      if (M === gl) return void M.m({ l: F.LIT }).face(p, 0.02, t, h, 0);
      if (M === m) {
        M.m(mat).box(p, 0.015, -0.025, p + s, h, 0.025, 'd').box(t - s, 0.015, -0.025, t, h, 0.025, 'd').box(p + s, h - s, -0.025, t - s, h, 0.025, 'lr').box(p + s, 0.015, -0.025, t - s, kick, 0.025, 'lr');
        if (q.make === 'timber') {
          M.box((p + t) / 2 - 0.014, kick, -0.018, (p + t) / 2 + 0.014, h - s, 0.018, 'td').box(p + s, kick + (h - kick) * 0.45, -0.018, t - s, kick + (h - kick) * 0.45 + 0.028, 0.018, 'lr');
          M.m(dark).box(p + s + 0.04, 0.08, 0.02, t - s - 0.04, kick - 0.06, 0.034, 'b');
        }
        return;
      }
      // the pull, the lock, the word on the glass
      const u = d > 0 ? t - s - 0.06 : p + s + 0.06, brass = q.make === 'timber' ? '#c39a45' : '#cfd3d5';
      M.m({ l: F.METAL, c: brass, glow: 0.15 }).bar([u, 0.82, 0.06], [u, 1.36, 0.06], 0.013).bar([u, 0.9, 0], [u, 0.9, 0.06], 0.009).bar([u, 1.28, 0], [u, 1.28, 0.06], 0.009);
      word(M, r, (p + t) / 2 - 0.2, 1.42, 0.4, 0.004, Math.floor(r() * 4));
    });
  }
  return { door: [du, du + dw], foot };
}

/** One of the words of the WORDS layer (2 across, 16 down) on the glass, w wide. */
export function word(m: MB, r: R, u: number, y: number, w: number, o: number, k: number, c?: string) {
  const i = k % 2, j = Math.floor(k / 2);
  m.m({ l: F.WORDS, c: c ?? (r() < 0.8 ? '#f4f2ec' : '#e3c26a'), glow: 0.25 }).face(u, y, u + w, y + w / 8, o, [i / 2 + 0.002, 1 - (j + 1) / 16 + 0.002, (i + 1) / 2 - 0.002, 1 - j / 16 - 0.002]);
}
/** Words per trade (rows of the WORDS layer from tex.ts); the first eight go on any door. */
export const WORDS_OF: Record<string, number[]> = {
  cafe: [8, 9, 10, 11], bakery: [10, 11, 12, 9], food: [13, 14, 15, 24], pub: [16, 17, 13, 24], salon: [18, 19, 24, 25], clothes: [20, 21, 25],
  cvs: [22, 23], pharmacy: [26, 27], laundry: [28, 29], office: [30, 31, 24], cosmetics: [21, 20], books: [25, 24],
};
