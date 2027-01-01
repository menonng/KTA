// Small things of this district beside those it takes from 이태원's and 영등포's: a flag on its staff, aerials, a cooler in a yard.
import { rgb, type Face, type Kit, type RGB, type V2 } from '../../kit';
import { cooler } from '../itaewon/parts';
import { L } from './parts';

export { ashtray, bench, bike, bollard, cable, camera, coping, door, grille, notice, number, pipe, planter, pot, racks, roofKit, sconce, tree, unit, win, easel, meters } from '../itaewon/extras';
export const condenserUnit = (f: Face, u: number, y: number, big = true, d = 0) => f.k.detail(() => cooler(f, u, y, d, big));

/** A flag leaning out from a wall, its cloth in three folds. */
export function flag(k: Kit, f: Face, u: number, y: number, c: RGB) {
  k.detail(() => {
    k.bar('metal', f.at(u, y, 0.36), f.at(u, y + 3.6, 1.5), 0.05, 0.05, L(rgb(176, 178, 178)));
    const at = (i: number, t: number) => f.at(u + i * 0.34, y + 3.45 - i * 0.1 - t * 1.0, 1.44 - t * 0.3 + (i % 2) * 0.16);
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const q = [at(i, 1), at(i + 1, 1), at(i + 1, 0), at(i, 0)]; if (s) q.reverse(); k.quad('metal', q[0], q[1], q[2], q[3], L(c)); }
  });
}
/** Aerials on a roof: a post with long flat cases, or a mast with lamps and a camera. */
export function mast(k: Kit, p: V2, y: number, h: number, cam = false) {
  k.detail(() => {
    k.tube('metal', p[0], p[1], 0.05, y, y + h, L(rgb(168, 170, 170)), 7);
    if (cam) for (const [a, t] of [[0.5, 0.95], [-0.5, 0.86]]) k.bar('metal', [p[0], y + h * t, p[1]], [p[0], y + h * t, p[1] + a], 0.05, 0.05, L(rgb(168, 170, 170))), k.box('metal', p[0], y + h * t - 0.1, p[1] + a, 0.16, 0.24, 0.12, 0.3, L(rgb(196, 196, 190)), true);
    else for (let i = 0; i < 2; i++) k.box('metal', p[0] + (i ? 0.16 : -0.16), y + h - 1.9, p[1], 0.09, 1.9, 0.07, i * 0.9, L(rgb(206, 207, 204)), true);
  });
}
