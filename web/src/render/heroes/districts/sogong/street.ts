// Small things along the walls here, taken from other districts, and the plain towers of this one: storeys of windows between piers and bands.
import { Face, rgb, rng, shade, type Kit, type Look, type Pane, type RGB, type V2 } from '../../kit';
import { condenser } from '../ydp/fittings';
import { L } from './timber';

export { bench, bollard, camera, door, notice, pipe, planter, racks, roofKit, tree } from '../itaewon/extras';
export { backs, belt, front, rail, roofPlant, roofTop, rounded } from '../seoulstn/parts';
export const condenserOf = (f: Face, u: number, y: number, d: number) => condenser(f, u, y, d);

/** Glass whose bars are only painted on above `HIGH`: nobody sees from the street how far they stand out up there. */
const HIGH = 26;
export function glass(f: Face, u0: number, u1: number, y0: number, y1: number, d: number, p: Pane) {
  const k = f.k as unknown as { detail?: unknown };
  if (y0 > HIGH) k.detail = () => undefined;
  f.glass(u0, u1, y0, y1, d, p);
  if (y0 > HIGH) delete k.detail; // (the class's own again)
}
export interface Grid {
  y0: number;
  fh: number;
  n: number;
  /** Width of a bay, of what stands between windows, height of the band under them, how deep they lie. */
  bay: number;
  pier: number;
  band: number;
  deep: number;
  wall: Look;
  /** The band, if not of the wall's own stuff. */
  belt?: Look;
  glass: RGB;
  nu?: number;
  nv?: number;
  /** Piers stand this far before the bands. */
  out?: number;
  use?: number;
  line?: number;
  dark?: boolean;
}
/** Storeys on a wall: bands right along it, glass sunk behind them, piers from top to bottom. */
export function grid(f: Face, o: Grid, seed: number) {
  const k = f.k, w = f.len, n = Math.max(1, Math.round(w / o.bay)), s = w / n, R = rng(seed), b = o.belt ?? o.wall, y1 = o.y0 + o.n * o.fh;
  for (let j = 0; j < o.n; j++) {
    const y = o.y0 + j * o.fh, t = y + o.band;
    f.rect('stone', 0, w, y, t, 0, b), k.quad('stone', f.at(0, t, 0), f.at(w, t, 0), f.at(w, t, -o.deep), f.at(0, t, -o.deep), b), k.quad('stone', f.at(0, y, -o.deep), f.at(w, y, -o.deep), f.at(w, y, 0), f.at(0, y, 0), b);
    glass(f, 0, w, t, y + o.fh, -o.deep, { nu: n * (o.nu ?? 1), nv: o.nv ?? 1, col: shade(o.glass, 0.9 + 0.2 * R()), line: o.line ?? 0.035, dark: o.dark, use: o.use ?? 0 });
  }
  if (o.pier) for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * s - o.pier / 2), Math.min(w, i * s + o.pier / 2), o.y0, y1, -o.deep, o.out ?? 0.02, o.wall);
}
/** A point of a ring near (x, z): which of its walls looks most that way. */
export const towards = (F: Face[], x: number, z: number) => [...F].sort((a, b) => b.n[0] * x + b.n[1] * z - a.n[0] * x - a.n[1] * z)[0];
export const line = (k: Kit, p: V2[]) => p.slice(1).map((q, i) => new Face(k, p[i], q));
export const GREY = rgb(150, 150, 146);
export { L };
