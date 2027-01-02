// 강남역·신논현: what its towers share — a site's own axes, skins of glass with lines across or fins upright, boxes pushed out of one
// another with a dark band between, crowns, halls behind two storeys of glass (docs/districts/gangnam.md).
import { Face, rgb, shade, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { coping, DARK, L, roofRow, STEEL, topGear } from '../gongdeok/parts';
import { pad } from '../yeouido/blocks';
import { bed, bench, bollards, camera, canopy, hall, paving, post, racks, type Hall } from '../yeouido/street';
import { apron, down, hut, rail, strip, tree } from '../guro/parts';
import type names from './names.json';

export { apron, bed, bench, bollards, camera, canopy, coping, DARK, down, hall, hut, L, pad, paving, post, racks, rail, roofRow, STEEL, strip, topGear, tree };
export type Name = keyof typeof names;
export type At = (s: number, t: number) => V2;
/** A site's own axes: s along `a` from `o`, t to its left hand seen from above with z down (east when a runs south). */
export const frame = (o: V2, a: V2): At => { const n = Math.hypot(a[0], a[1]), S: V2 = [a[0] / n, a[1] / n]; return (s, t) => [o[0] + S[0] * s + S[1] * t, o[1] + S[1] * s - S[0] * t]; };
export const rect = (P: At, s0: number, s1: number, t0: number, t1: number): V2[] => [P(s0, t0), P(s0, t1), P(s1, t1), P(s1, t0)];
/** Which way a wall looks in a site's axes: -s 'n', +s 's', +t 'e', -t 'w'. */
export const side = (P: At, f: Face): 'n' | 's' | 'e' | 'w' => { const o = P(0, 0), a = P(1, 0), b = P(0, 1), s = f.n[0] * (a[0] - o[0]) + f.n[1] * (a[1] - o[1]), t = f.n[0] * (b[0] - o[0]) + f.n[1] * (b[1] - o[1]); return Math.abs(s) > Math.abs(t) ? (s > 0 ? 's' : 'n') : t > 0 ? 'e' : 'w'; };

export interface Wall {
  /** Lines across at every floor ('h'), fins upright ('v'), or plain panes ('p'). */
  kind: 'h' | 'v' | 'p';
  glass: RGB;
  metal: RGB;
  /** Storey height and pane width. */
  fl?: number;
  w?: number;
  /** How far the fins or ledges stand out. */
  out?: number;
  use?: number;
}
/** A curtain wall: storeys of mirror glass; a pale band with a ledge at every floor, or fins from foot to top. */
export function skin(f: Face, u0: number, u1: number, y0: number, y1: number, o: Wall, d = 0) {
  if (u1 - u0 < 0.3 || y1 - y0 < 0.5) return;
  const k = f.k, fl = o.fl ?? 4.4, n = Math.max(1, Math.round((y1 - y0) / fl)), h = (y1 - y0) / n, m = Math.max(1, Math.round((u1 - u0) / (o.w ?? 1.5))), W = (u1 - u0) / m, out = o.out ?? (o.kind === 'v' ? 0.38 : 0.24), ml = L(o.metal, 0, 0);
  f.glass(u0, u1, y0, y1, d, { nu: m, nv: o.kind === 'v' ? n : n * 2, col: o.glass, line: o.kind === 'v' ? 0.022 : 0.03, use: o.use ?? 0 });
  if (o.kind === 'h') {
    for (let j = 0; j < n; j++) f.rect('metal', u0, u1, y0 + j * h, y0 + j * h + 0.7, d + 0.03, L(o.metal, W * 2, 0));
    k.detail(() => { for (let j = 0; j < n; j++) f.box('metal', u0, u1, y0 + j * h + 0.7, y0 + j * h + 0.78, d, d + out, ml); for (let i = 1; i < m; i += 2) f.rect('metal', u0 + i * W - 0.03, u0 + i * W + 0.03, y0, y1, d + 0.05, L(shade(o.metal, 0.8))); });
  } else if (o.kind === 'v') {
    const fin = (i: number) => { const u = u0 + i * W, a = Math.max(u0, u - 0.06), b = Math.min(u1, u + 0.06), P = (x: number, y: number, e: number) => f.at(x, y, e); f.rect('metal', a, b, y0, y1, d + out, ml), k.quad('metal', P(a, y0, d), P(a, y0, d + out), P(a, y1, d + out), P(a, y1, d), ml), k.quad('metal', P(b, y0, d + out), P(b, y0, d), P(b, y1, d), P(b, y1, d + out), ml); };
    for (let i = 0; i <= m; i += 2) fin(i);
    k.detail(() => { for (let i = 1; i <= m; i += 2) fin(i); for (let j = 1; j < n; j++) f.rect('metal', u0, u1, y0 + j * h - 0.14, y0 + j * h + 0.14, d + 0.03, L(shade(o.metal, 0.62), W, 0)); });
  }
}
/** A box of curtain wall on a ring from y0 to y1: its walls, its underside if it hangs out, a deck. */
export function volume(k: Kit, ring: V2[], y0: number, y1: number, o: Wall, x: { under?: boolean; deck?: RGB; skip?: (f: Face) => boolean; each?: (f: Face) => Wall } = {}) {
  for (const f of k.faces(ring)) if (!x.skip?.(f)) skin(f, 0, f.len, y0, y1, x.each?.(f) ?? o);
  if (x.under) k.cap('metal', ring, y0, L(rgb(62, 66, 70), 1.5, 1.5), true);
  k.cap('conc', ring, y1, L(x.deck ?? rgb(112, 112, 108)));
}
/** The dark band where one box sits on another: louvres, set in. */
export function band(k: Kit, ring: V2[], y0: number, y1: number, col: RGB = rgb(44, 48, 52)) {
  for (const f of k.faces(ring)) { f.rect('metal', 0, f.len, y0, y1, 0, L(col, 1.5, 0)); k.detail(() => { for (let y = y0 + 0.2; y < y1 - 0.1; y += 0.4) f.box('metal', 0, f.len, y, y + 0.06, 0, 0.12, L(shade(col, 1.5))); }); }
}
/** The crown of a box: its skin goes on as a dark band set in, a thin slab over it to the wall's line; a rail near by. */
export function crown(k: Kit, ring: V2[], y: number, h: number, col: RGB, o: Wall) {
  for (const f of k.faces(ring)) {
    f.rect('metal', 0, f.len, y, y + h - 0.5, -1, L(rgb(50, 54, 58), 1.5, 0)); f.box('metal', -0.05, f.len + 0.05, y + h - 0.5, y + h, -1.6, 0.25, L(col, 3, 0), true); f.box('metal', 0, f.len, y, y + 0.3, -1, 0.05, L(col, 3, 0));
    k.detail(() => { const n = Math.max(1, Math.round(f.len / 3)); for (let i = 0; i <= n; i++) f.box('metal', (i * f.len) / n - 0.07, (i * f.len) / n + 0.07, y + 0.3, y + h - 0.5, -0.4, 0.05, L(o.metal)); });
  }
}
export interface Lobby extends Hall { name?: Name; sub?: Name; top?: number; seed: number; door?: boolean; stone?: RGB; board?: boolean }
/** Two storeys of clear glass round a tower's foot with its hall behind, round piers, a band over it; on the door's side a canopy and the name. */
export function lobby(k: Kit, f: Face, o: Lobby) {
  const l = f.len, top = o.top ?? 9.6, y1 = top - 1.3, mid = l / 2, st = L(o.stone ?? rgb(150, 148, 142), 1.2, 0.6), door = o.door ?? false;
  if (l < 5) { f.rect('stone', 0, l, 0, top, 0, st); return; }
  hall(f, 0.9, l - 0.9, 0.05, y1, { d: -0.7, deep: Math.min(9, l * 0.4), doors: door ? [mid - 4.2, mid + 4.2] : [], turn: door ? [mid] : [], lifts: door ? 4 : 0, gates: door ? 5 : 0, desk: door ? mid + 7 : NaN, lights: 'discs', floor: rgb(148, 144, 136), wall: rgb(164, 154, 140), ceil: rgb(172, 168, 160), col: rgb(118, 122, 126), people: 0, piers: 9, bars: [4.4], seats: door && l > 40 ? [mid - 12] : [], ...o });
  for (const [a, b] of [[0, 0.9], [l - 0.9, l]]) f.box('stone', a, b, 0, y1, -0.9, 0, st);
  f.box('metal', 0, l, y1, top, -0.9, 0.12, L(rgb(118, 126, 132), 1.5, 0)); k.quad('metal', f.at(0, y1, -0.7), f.at(l, y1, -0.7), f.at(l, y1, 0.12), f.at(0, y1, 0.12), L(rgb(96, 100, 104)));
  f.box('stone', 0, l, -0.6, 0.05, -0.7, 0.05, L(rgb(96, 94, 90), 1.2, 0));
  k.detail(() => { f.wash(1, l - 1, y1 - 0.05, y1 - 4, -0.66, rgb(70, 66, 56)); for (let u = 4.5; u < l; u += 9) k.quad('lamp', f.at(u - 0.15, y1 - 0.01, -0.5), f.at(u + 0.15, y1 - 0.01, -0.5), f.at(u + 0.15, y1 - 0.01, -0.2), f.at(u - 0.15, y1 - 0.01, -0.2), L(rgb(255, 226, 186))); camera(f, 1.4, y1 - 0.5, -0.66), camera(f, l - 1.4, y1 - 0.5, -0.66); });
  if (!door) return;
  canopy(f, mid - 7, mid + 7, 4.6, 4.2, rgb(150, 156, 160), { glass: true, ties: 4, d: -0.7 });
  if (o.name) f.letters(o.name, mid, y1 + 0.32, 0.62, { col: rgb(224, 226, 226), d: 0.14, t: 0.08, day: 0.12, night: 1.5 });
  k.detail(() => {
    if (o.sub) f.letters(o.sub, mid - 9.5, 1.5, 0.3, { col: rgb(60, 62, 66), d: 0.72, t: 0.03 }), f.box('stone', mid - 11.6, mid - 7.4, 0, 2.2, 0.5, 0.7, L(rgb(120, 118, 112), 1.2, 0.55), true);
    if (o.board) f.pic('gn_board', mid + 8, mid + 9.2, 0.6, 2.8, 0.55, 0.5, 0, 'sign'), f.box('metal', mid + 7.9, mid + 9.3, 0, 2.9, 0.4, 0.54, L(DARK), true);
    bollards(k, f.xz(mid - 6, 5.4), f.xz(mid + 6, 5.4), 7);
  });
}
