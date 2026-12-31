// What the tall fronts of 서대문 and 충정로 share: walls pierced by rows of windows, curtain walls with spandrels, screens on the roof.
import { Face, rgb, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { L, DARK } from './parts';

export type Grid = {
  u0: number; u1: number; y0: number;
  /** Storeys and their height; `cols` the middles of the windows, `w` their width, `lo`-`hi` sill and head above each floor. */
  n: number; h: number; cols: number[]; w: number; lo: number; hi: number;
  look: Look; m?: 'stone' | 'conc' | 'metal' | 'brick'; d?: number; col?: RGB; use?: number;
  /** Bars across a window, as shares of its width. */
  bars?: number[]; frame?: RGB; night?: boolean;
  /** Panel instead of glass where this says so. */
  shut?: (i: number, j: number) => RGB | undefined;
};
const r2 = (v: number) => +v.toFixed(3);

/** A wall of `n` storeys with a window at every column: one strip of glass behind each column, bands and piers before it. */
export function grid(k: Kit, f: Face, g: Grid) {
  const m = g.m ?? 'stone', d = g.d ?? 0.22, C = [...g.cols].sort((a, b) => a - b), top = r2(g.y0 + g.n * g.h);
  for (const c of C) f.glass(c - g.w / 2, c + g.w / 2, g.y0, top, -d + 0.01, { nu: 1, nv: g.n, col: g.col ?? rgb(84, 98, 108), line: 0, dark: true, use: g.use ?? 0 });
  let y = g.y0;
  for (let j = 0; j < g.n; j++) {
    const a = r2(g.y0 + j * g.h + g.lo), b = r2(g.y0 + j * g.h + g.hi);
    f.rect(m, g.u0, g.u1, y, a, 0, g.look);
    let u = g.u0;
    for (const c of C) {
      if (c - g.w / 2 > u + 0.001) f.rect(m, u, c - g.w / 2, a, b, 0, g.look);
      const h: Hole = { u0: c - g.w / 2, u1: c + g.w / 2, y0: a, y1: b }, s = g.shut?.(C.indexOf(c), j);
      f.reveal(m, h, d, g.look);
      if (s) f.rect('metal', h.u0, h.u1, a, b, -d + 0.03, L(s, 0, 0.14));
      u = c + g.w / 2;
    }
    if (g.u1 > u + 0.001) f.rect(m, u, g.u1, a, b, 0, g.look);
    y = b;
  }
  if (top > y) f.rect(m, g.u0, g.u1, y, top, 0, g.look);
  k.detail(() => {
    const l = L(g.frame ?? DARK);
    for (let j = 0; j < g.n; j++) for (const c of C) {
      const a = g.y0 + j * g.h + g.lo, b = g.y0 + j * g.h + g.hi;
      for (const s of g.bars ?? []) f.rect('metal', c - g.w / 2 + g.w * s - 0.03, c - g.w / 2 + g.w * s + 0.03, a, b, -d + 0.05, l);
      f.rect('metal', c - g.w / 2, c + g.w / 2, a, a + 0.06, -d + 0.05, l);
      f.rect('metal', c - g.w / 2, c + g.w / 2, b - 0.06, b, -d + 0.05, l);
    }
  });
}

/** `n` window middles spread between two ends. */
export const spread = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n);

export type Skin = { n: number; h: number; pitch: number; col: RGB; band?: number; bandLook?: Look; d?: number; line?: number; use?: number; fin?: number; finLook?: Look; dark?: boolean };
/** Glass from slab to slab with a spandrel at every floor, and upright fins if asked for. */
export function curtain(k: Kit, f: Face, u0: number, u1: number, y0: number, s: Skin) {
  const d = s.d ?? 0, top = y0 + s.n * s.h, nu = Math.max(1, Math.round((u1 - u0) / s.pitch));
  f.glass(u0, u1, y0, top, d, { nu, nv: s.n, col: s.col, line: s.line ?? 0.025, dark: s.dark ?? true, use: s.use ?? 0 });
  if (s.band) for (let j = 0; j <= s.n; j++) f.rect('metal', u0, u1, Math.max(y0, y0 + j * s.h - s.band / 2), Math.min(top, y0 + j * s.h + s.band / 2), d + 0.03, s.bandLook ?? L(rgb(120, 130, 134)));
  if (s.fin) for (let i = 0; i <= nu; i++) { const u = u0 + ((u1 - u0) * i) / nu; f.box('metal', u - 0.04, u + 0.04, y0, top, d, d + s.fin, s.finLook ?? L(rgb(150, 156, 158))); }
}

/** An open screen of bars around a roof: posts and rails, seen against the sky. */
export function screen(k: Kit, pts: V2[], y0: number, y1: number, rows: number, step: number, look: Look, t = 0.12) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step));
    for (let j = 0; j <= rows; j++) { const y = y0 + ((y1 - y0) * j) / rows; k.bar('metal', [a[0], y, a[1]], [b[0], y, b[1]], t, t, look); }
    for (let j = 0; j < n; j++) k.bar('metal', [a[0] + ((b[0] - a[0]) * j) / n, y0, a[1] + ((b[1] - a[1]) * j) / n], [a[0] + ((b[0] - a[0]) * j) / n, y1, a[1] + ((b[1] - a[1]) * j) / n], t, t, look);
  }
}
