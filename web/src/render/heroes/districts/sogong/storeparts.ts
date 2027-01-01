// What the company's three stores on 남대문로 share: white panels with strips of dark glass, a shelf of green glass over a foot of brown granite.
import { rgb, rng, shade, type Face, type Kit, type Look, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { camera, door, glass, planter } from './street';
import { shut } from '../ydp/fittings';
import { L } from './timber';

export const TAN = L(rgb(146, 131, 110), 1.5, 0.9), WHITE = L(rgb(188, 186, 178), 2.4, 1.2), JADE = rgb(116, 142, 132), FRAME = L(rgb(150, 156, 154));

export const arcOf = (u0: number, u1: number, y: number, rise: number, n = 7): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [u0 + (u1 - u0) * t, y + rise * 4 * t * (1 - t)] as V2; });

/** A plain white wall: belts of a warmer stone each few storeys, strips of glass from top to bottom ([middle, width]), one big picture. */
export function panels(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, o: { strips?: number[][]; ad?: [string, number, number, number, number]; white?: Look }, seed: number) {
  const r = rng(seed), W = o.white ?? WHITE;
  f.wall('stone', u0, u1, y0, y1, (o.strips ?? []).map(([m, w]) => ({ u0: m - w / 2, u1: m + w / 2, y0: y0 + 1, y1: y1 - 3 })), W);
  for (let y = y0 + 4.4; y < y1 - 2; y += 9.4) { let a = u0; for (const [m, w] of [...(o.strips ?? [])].sort((p, q) => p[0] - q[0])) f.box('stone', a, m - w / 2, y, y + 0.5, 0, 0.05, L(shade(TAN.col, 1.15), 2.4, 0)), (a = m + w / 2); f.box('stone', a, u1, y, y + 0.5, 0, 0.05, L(shade(TAN.col, 1.15), 2.4, 0)); }
  for (const [m, w] of o.strips ?? []) {
    const a = m - w / 2, b = m + w / 2, n = Math.round((y1 - y0 - 4) / 4.2);
    f.reveal('stone', { u0: a, u1: b, y0: y0 + 1, y1: y1 - 3 }, 0.35, W);
    for (let j = 0; j < n; j++) { const q = y0 + 1 + ((y1 - y0 - 4) * j) / n, h = (y1 - y0 - 4) / n; glass(f, a, b, q, q + h - 0.5, -0.3, { nu: 3, nv: 2, col: shade(rgb(60, 78, 80), 0.8 + 0.5 * r()), line: 0.05, use: 2 }), f.rect('metal', a, b, q + h - 0.5, q + h, -0.28, FRAME); }
  }
  f.box('stone', u0, u1, y1 - 1.1, y1, 0, 0.3, W);
  if (o.ad) { const [id, a, b, c, d] = o.ad; f.box('metal', a - 0.25, b + 0.25, c - 0.25, d + 0.25, 0, 0.3, L(rgb(110, 112, 110))), f.pic(id, a, b, c, d, 0.32, 0.1, 0, 'sign'); k.detail(() => { for (let u = a + 1; u < b; u += 2.6) k.bar('metal', f.at(u, d + 0.4, 0.3), f.at(u, d + 1, 1.6), 0.07, 0.07, FRAME), f.box('lamp', u - 0.2, u + 0.2, d + 0.9, d + 1, 1.5, 1.7, { col: rgb(255, 240, 214) }, true); }); }
}

/** The foot of a store along the avenue: piers of brown granite, shop windows or roller gates of steel bars between them, a lintel of lit green glass with
 * the name, a shelf of green glass over all of it, a portal where one goes in. */
export function storeFoot(k: Kit, f: Face, u0: number, u1: number, lo: number, seed: number, o: { sign?: boolean; portal?: number; bay?: number; white?: Look } = {}) {
  const w = u1 - u0, n = Math.max(1, Math.round(w / (o.bay ?? 7.2))), s = w / n, door0 = o.portal === undefined ? -1 : Math.floor(n * o.portal), P = 1.5;
  f.rect('stone', u0, u1, lo, 0.05, 0.05, TAN), f.rect('stone', u0, u1, 6.5, 8.2, 0, TAN);
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(u0, u0 + i * s - P / 2), Math.min(u1, u0 + i * s + P / 2), 0, 6.5, -1, 0.12, TAN);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * s + P / 2, b = a + s - P, kind = i === door0 ? 2 : (i * 5 + seed) % 4 === 1 ? 1 : 0;
    f.box('metal', a, b, 4.9, 6.5, -1, -0.1, FRAME), f.box('face', a + 0.06, b - 0.06, 4.96, 6.3, -0.1, -0.02, { col: JADE, aux: [0.06, 0.7, 0] });
    k.quad('conc', f.at(a, 4.9, -1), f.at(b, 4.9, -1), f.at(b, 4.9, 0), f.at(a, 4.9, 0), L(rgb(140, 132, 118))), k.quad('stone', f.at(a, 0.04, 0.05), f.at(b, 0.04, 0.05), f.at(b, 0.04, -1), f.at(a, 0.04, -1), TAN);
    if (kind === 1) shut(f, a, b, 0.05, 4.9, -0.95, rgb(132, 128, 120), seed + i); else fitOut(k, f, a, b, 0.05, 4.9, -0.95, kind === 2 ? ['lobby'] : [(['beauty', 'clothes', 'shoes', 'clothes'] as const)[(i + seed) % 4]], seed + i * 3);
    k.detail(() => {
      f.frame({ u0: a, u1: b, y0: 0.05, y1: 4.9 }, -0.95, 0.07, 0.1, FRAME, { u: [(a + b) / 2], y: [3.1] });
      for (const u of [a + (b - a) * 0.25, a + (b - a) * 0.75]) f.box('lamp', u - 0.09, u + 0.09, 4.86, 4.89, -0.55, -0.37, { col: rgb(255, 236, 204) }, true);
      if (i % 2) f.box('face', u0 + i * s - 0.16, u0 + i * s + 0.16, 2.6, 4.4, 0.12, 0.34, { col: JADE, aux: [0.08, 0.9, 0] }); // a lamp like a long box on every other pier
    });
    if (kind === 2) for (const q of [-2.3, 0.1]) door(k, f, (a + b) / 2 + q, (a + b) / 2 + q + 2.2, 0.05, 2.7, -0.92, { leaves: 2, col: rgb(150, 126, 84) });
    if (o.sign && i === Math.floor(n * 0.3)) f.letters('sogong_latte', (a + b) / 2, 5.25, 0.72, { col: rgb(64, 52, 42), d: 0, t: 0.1, day: 0, night: 0.2 });
  }
  // the shelf of glass: a low band of green panes leaning out, steel over and under it
  for (const [y, h, d] of [[8.2, 4, 0.9]]) {
    const m = Math.round(w / 1.8), G = { col: rgb(120, 152, 140), aux: [0.03, 0.02, 4] as [number, number, number] };
    k.quad('glass', f.at(u0, y, d), f.at(u1, y, d), f.at(u1, y + h, d * 0.5), f.at(u0, y + h, d * 0.5), G, [[0, 0], [m, 0], [m, 2], [0, 2]]);
    f.box('metal', u0, u1, y - 0.25, y, 0, d + 0.1, FRAME), f.box('metal', u0, u1, y + h, y + h + 0.4, 0, d * 0.5 + 0.1, FRAME);
    k.detail(() => { for (let i = 0; i <= m; i++) { const u = u0 + (w * i) / m; k.bar('metal', f.at(u, y, d + 0.03), f.at(u, y + h, d * 0.5 + 0.03), 0.07, 0.07, FRAME); } for (let i = 0; i < n; i++) f.wash(u0 + i * s - 0.9, u0 + i * s + 0.9, 6.3, 1.2, 0.13, rgb(108, 92, 66)); });
  }
  if (w > 14) camera(k, f, u0 + 2.4, 7.4, 0.1);
  void planter;
}
