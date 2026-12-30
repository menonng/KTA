// The north entrance of 인사동길, after a photograph taken there and OpenStreetMap: the great brush on
// its round stone (way 1118577997), the dark paving laid askew with a drain across the mouth of the
// lane and a strip of rough setts before it, lantern posts, the boards on castors that close the lane
// to cars, blocks of granite, posts with a chain; behind them the grey house of three storeys with
// red awnings (way 355644299) and the office tower of 54 m in bands of grey panels and blue glass
// (way 355644303). Sizes other than outlines and the tower's height are estimates; names are made up.
import { Kit, grain, hash, rand, roofOf, slabs, wallsOf, type Hole, type PlaceMats, type V3 } from './placekit';
import type { Place } from './photoplaces';
import { pictures as common } from './placegwh';
import { padOf } from './terrain';

type P2 = [number, number];
export const HOUSE: P2[] = [[5101.4, -1973.1], [5111.4, -1978.6], [5117.5, -1970.3], [5105.7, -1964.8]];
const TOWER: P2[] = [[5076.8, -1962.4], [5100.7, -1974.1], [5116.9, -1941.3], [5122.3, -1943.9], [5126.9, -1934.8], [5107.8, -1925.5], [5102.3, -1936.8], [5098.4, -1934.9], [5092.2, -1947.4], [5085.7, -1944.2]];
const RING = { x: 5089.5, z: -1988.7, r: 5.2 };
const Y = 0.07;

/** A level polygon, its picture turned by `yaw`. */
function ground(K: Kit, m: string, P: P2[], y: number, U: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cz = P.reduce((a, p) => a + p[1], 0) / P.length;
  const uv = ([x, z]: P2): [number, number] => [((x - 5000) * c + (z + 2000) * s) / U, ((x - 5000) * s - (z + 2000) * c) / U];
  const up: V3 = [0, 1, 0];
  let area = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; }
  for (let i = 0; i < P.length; i++) {
    let a = P[i], b = P[(i + 1) % P.length];
    if (area > 0) [a, b] = [b, a];
    const m0: P2 = [(a[0] + cx) / 2, (a[1] + cz) / 2], m1: P2 = [(b[0] + cx) / 2, (b[1] + cz) / 2], q = (p: P2): V3 => [p[0], y, p[1]];
    K.quad(m, q(a), q(b), q(m1), q(m0), [uv(a), uv(b), uv(m1), uv(m0)], 1, [up, up, up, up]);
    K.quad(m, q(m0), q(m1), q([cx, cz]), q([cx, cz]), [uv(m0), uv(m1), uv([cx, cz]), uv([cx, cz])], 1, [up, up, up, up]);
  }
}

function lantern(K: Kit, x: number, z: number, yaw: number) {
  K.frame(x, z, Math.cos(yaw), Math.sin(yaw));
  K.lathe('black', 0, 0, [[0.2, 0], [0.2, 0.12], [0.15, 0.18], [0.13, 0.62], [0.16, 0.68], [0.1, 0.78], [0.075, 1.0], [0.065, 4.2], [0.1, 4.26], [0.06, 4.34], [0.05, 4.62], [0.09, 4.7], [0.02, 4.84]], 12, 1);
  for (const q of [0, 1]) {
    const f = (u: number, y: number, w: number): V3 => (q ? [w, y, u] : [u, y, w]);
    K.tube('black', [f(-0.98, 4.42, 0), f(-0.7, 4.5, 0), f(0, 4.44, 0), f(0.7, 4.5, 0), f(0.98, 4.42, 0)], 0.028, 6);
    for (const s of [-1, 1]) {
      K.tube('black', [f(s * 0.06, 4.1, 0), f(s * 0.3, 4.2, 0), f(s * 0.42, 4.44, 0)], 0.018, 5);
      // the lantern: four panes in a black frame under a small roof
      const c = f(s * 0.86, 0, 0), h = 0.17;
      K.box('lantern', c[0] - h, c[0] + h, 3.82, 4.2, c[2] - h, c[2] + h, 0.36, 1, 'tu');
      K.box('black', c[0] - 0.22, c[0] + 0.22, 4.2, 4.25, c[2] - 0.22, c[2] + 0.22, 1, 1, '');
      K.box('black', c[0] - 0.12, c[0] + 0.12, 4.25, 4.31, c[2] - 0.12, c[2] + 0.12, 1, 1, '');
      K.box('black', c[0] - 0.19, c[0] + 0.19, 3.78, 3.82, c[2] - 0.19, c[2] + 0.19, 1, 1, '');
      K.tube('black', [[c[0], 4.3, c[2]], [c[0], 4.46, c[2]]], 0.012, 4);
    }
  }
}

const MOUTH = { x: 5096.4, z: -2003.2, ux: Math.cos(-0.12), uz: Math.sin(-0.12) };
function* street(K: Kit): Generator<void> {
  K.frame(0, 0);
  // the court and the mouth of the lane
  ground(K, 'ipave', [[5077.2, -1964.6], [5077.4, -1975.1], [5083.2, -1996.1], [5085.6, -2001.6], [5088.0, -2003.6], [5106.6, -2003.2], [5113.8, -1996.6], [5117.0, -1990.8], [5112.0, -1984.6], [5101.0, -1978.6], [5089.0, -1970.6]], Y, 3.2, 0.78);
  yield;
  const { x, z, ux, uz } = MOUTH;
  K.frame(x, z, ux, uz);
  K.flat('isett', -7.6, 8.6, -2.6, -0.45, Y + 0.012, 2.4);
  K.flat('igrate', -5.4, 5.6, 0.0, 0.42, Y + 0.02, 0.42);
  K.flat('granite', -7.6, 8.6, -0.45, 0, Y + 0.01, 1.5);
  K.flat('granite', -7.6, 8.6, 0.42, 0.72, Y + 0.01, 1.5);
  // pale bands crossing the dark stone
  K.frame(5100, -1995, Math.cos(0.9), Math.sin(0.9));
  K.flat('granite', -9, 9, -0.2, 0.2, Y + 0.008, 1.5);
  K.flat('granite', -9, 9, 3.4, 3.7, Y + 0.008, 1.5);
  yield;
  // the round stone: two low steps
  const C = RING;
  K.frame(C.x, C.z);
  K.lathe('granite', 0, 0, [[C.r, -0.1], [C.r, 0.4], [C.r - 0.06, 0.43]], 56, 1.5);
  K.ring('granite', 0, 0.43, 0, 2.6, C.r - 0.06, 1.5, 56);
  K.lathe('graniteD', 0, 0, [[2.6, 0.43], [2.6, 0.6]], 40, 1.5);
  K.disc('istone', 0, 0.6, 0, 2.6, 40);
  yield;
  // the brush, upright on its spread tip: hair, ferrule, handle with its knob; a heavy bronze gone black
  const B: [number, number][] = [[0.755, 0.58], [0.784, 0.68], [0.725, 0.86], [0.688, 1.3], [0.666, 1.9], [0.636, 2.35], [0.592, 2.72], [0.614, 2.78], [0.614, 2.9], [0.562, 2.96], [0.518, 3.6], [0.474, 4.4], [0.429, 5.2], [0.392, 5.9], [0.348, 6.3], [0.281, 6.55], [0.222, 6.66], [0.215, 6.8], [0.252, 6.88], [0.237, 7.0], [0.178, 7.06], [0.178, 7.16], [0.244, 7.3], [0.244, 7.5], [0.178, 7.64], [0, 7.68]];
  K.lathe('ibrush', 0, 0, B, 28, 2);
  // the stroke it has drawn: a long smear of black over the stone
  const S: V3[] = [[0.6, 0.62, 0.5], [2.0, 0.63, 1.2], [3.2, 0.47, 1.0], [4.2, 0.46, 0.2]];
  for (let i = 0; i + 1 < S.length; i++) {
    const a = S[i], b = S[i + 1], w = 0.5 - i * 0.12, v = 0.5 - (i + 1) * 0.12;
    K.quad('ibrush', [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + v], [b[0], b[1], b[2] - v], [a[0], a[1], a[2] - w]);
  }
  for (let k = 0; k < 40; k++) {
    // hairs of the tip, a little apart
    const a = (k / 40) * 6.283, r = 0.76, s = 0.06;
    K.tube('ibrush', [[Math.cos(a) * 0.68, 1.4, Math.sin(a) * 0.68], [Math.cos(a) * (r - 0.02), 0.95, Math.sin(a) * (r - 0.02)], [Math.cos(a + s) * (r + 0.06 + 0.06 * hash(k)), 0.6, Math.sin(a + s) * (r + 0.06)]], [0.03, 0.045, 0.015], 5);
  }
  yield;
  for (const [i, [a, b]] of ([[5103.2, -1990.6], [5107.5, -1985.2], [5095.6, -1979.5], [5083.4, -1980.8], [5112.8, -1991.8]] as P2[]).entries()) {
    lantern(K, a, b, 0.35 + i * 0.9);
    yield;
  }
  // blocks of granite to sit on, rounded at the edges
  for (const [a, b, h, l, yaw] of [[5102.0, -1992.6, 0.46, 0.75, 0.5], [5104.4, -1993.2, 0.46, 0.75, 0.62], [5106.2, -1992.0, 0.46, 0.7, 0.9], [5087.0, -1998.6, 0.5, 0.35, 0.2], [5099.2, -1984.0, 0.42, 0.8, -0.5], [5096.4, -1982.4, 0.42, 0.8, -0.5]]) {
    K.frame(a, b, Math.cos(yaw), Math.sin(yaw));
    K.box('granite', -l, l, 0, h - 0.04, -0.3, 0.3, 1.5);
    K.box('granite', -l + 0.03, l - 0.03, h - 0.04, h, -0.27, 0.27, 1.5);
  }
  // posts either side of the lane, a chain from one to the first board
  K.frame(x, z, ux, uz);
  for (const s of [-5.6, 6.3]) {
    K.box('igrey', s - 0.09, s + 0.09, 0, 1.12, 0.95, 1.13, 1);
    K.box('igrey', s - 0.1, s + 0.1, 1.12, 1.15, 0.94, 1.14, 1, 1.1);
  }
  yield;
  // three boards on castors, pushed together across half the lane
  for (let i = 0; i < 3; i++) {
    const cx = -1.2 + i * 1.5, cz = 3.6 - i * 1.15, a = -0.55; // (nearer to the right, one overlapping the next)
    K.frame(x + ux * cx - uz * cz, z + uz * cx + ux * cz, Math.cos(a), Math.sin(a));
    const w = 0.9, t = 0.022;
    K.tube('steel', [[-w, 0.2, 0], [-w, 1.32, 0], [-w + 0.1, 1.42, 0], [w - 0.1, 1.42, 0], [w, 1.32, 0], [w, 0.2, 0]], t, 8, 1, 0.9);
    K.tube('steel', [[-w, 0.32, 0], [w, 0.32, 0]], t, 8, 1, 0.9);
    K.quad('iboard', [w - 0.03, 0.35, -0.008], [-w + 0.03, 0.35, -0.008], [-w + 0.03, 1.4, -0.008], [w - 0.03, 1.4, -0.008]);
    K.card('iboard', -w + 0.03, w - 0.03, 0.35, 1.4, 0.008);
    for (const s of [-0.62, 0.62]) {
      K.box('igrey', s - 0.035, s + 0.035, 0.13, 0.2, -0.42, 0.42, 1);
      for (const q of [-0.38, 0.38]) {
        K.box('black', s - 0.03, s + 0.03, 0.07, 0.14, q - 0.03, q + 0.03);
        K.tube('ired', [[s - 0.022, 0.05, q], [s + 0.022, 0.05, q]], 0.05, 10, 1, 1, true);
      }
    }
    yield;
  }
  // the sign over the carriageway, on its arm
  K.frame(5108.8, -2008.4, -1, 0);
  K.lathe('igrey', 0, 0, [[0.2, 0], [0.2, 0.3], [0.13, 0.36], [0.1, 6.6]], 12, 1);
  K.tube('igrey', [[0, 6.3, 0], [2, 6.55, 0], [8.6, 6.6, 0]], [0.08, 0.07, 0.05], 8);
  K.box('steel', 4.1, 7.1, 5.4, 7.2, -0.03, 0.03, 1, 0.6);
  K.card('isign', 4.1, 7.1, 5.4, 7.2, 0.035);
  K.quad('isign', [7.1, 5.4, -0.035], [4.1, 5.4, -0.035], [4.1, 7.2, -0.035], [7.1, 7.2, -0.035]);
  yield;
}

function* house(K: Kit): Generator<void> {
  const pad = padOf(HOUSE.flat()), H = 11.2;
  for (const [i, w] of wallsOf(HOUSE).entries()) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    // (its front looks north-west over the court: the wall from (5101.4, -1973.1) to (5111.4, -1978.6))
    const L = w.L, front = Math.abs(Math.hypot(w.x - 5106.4, w.z + 1975.8) - 5.7) < 0.4 && Math.abs(L - 11.4) < 0.5 && w.z < -1973 + 0.5, hs: Hole[] = [];
    if (front) {
      hs.push([0.9, 8.6, 0.25, 2.75], [9.0, L - 0.35, 0.05, 2.5]);
      for (const [a, b] of [[0.9, 3.9], [4.8, 7.6], [8.6, L - 0.7]]) hs.push([a, b, 4.75, 6.6], [a, b, 8.15, 9.75]);
    } else if (L > 9) for (let q = 1.2; q + 2 < L; q += 3.6) hs.push([q, q + 1.8, 4.9, 6.5], [q, q + 1.8, 8.2, 9.7]);
    K.holed('irender', 0, L, -1, H, 0, hs, 4);
    for (const [q, h] of hs.entries()) {
      K.reveal('irender', h, 0, 0.18, 4);
      K.window(h, -0.18, front && q === 0 ? 'shop' : 'glass', 'black', q * 7 + i * 3, front && q === 0 ? [0.25, 0.5, 0.75] : front && q === 1 ? [] : [0.33, 0.7], front && q > 1 ? [0.35] : [], 0.05);
    }
    if (front) {
      K.box('inavy', 0.1, 8.8, 0, 0.25, 0, 0.12, 1);
      K.box('inavy', 0.1, 8.8, 2.8, 3.55, 0, 0.22, 1);
      K.box('inavy', 0.1, 0.85, 0.25, 2.8, 0, 0.12, 1);
      K.card('icvs', 0.5, 8.4, 2.88, 3.48, 0.23);
      K.box('jwhite2', 8.95, L - 0.1, 2.6, 3.4, 0, 0.16, 1);
      K.card('imeat', 9.0, L - 0.15, 2.66, 3.34, 0.17);
      // red awnings over the second floor's windows
      for (const [a, b] of [[0.6, 4.1], [4.5, 7.8], [8.35, L - 0.45]]) {
        K.quad('iawn', [a, 6.35, 0.75], [b, 6.35, 0.75], [b, 7.2, 0.02], [a, 7.2, 0.02], [[0, 0], [(b - a) / 1.2, 0], [(b - a) / 1.2, 1], [0, 1]]);
        K.quad('iawn', [b, 6.35, 0.75], [a, 6.35, 0.75], [a, 7.2, 0.02], [b, 7.2, 0.02], [[0, 0], [2, 0], [2, 1], [0, 1]], 0.4);
        K.quad('iawn', [a, 6.15, 0.75], [b, 6.15, 0.75], [b, 6.35, 0.75], [a, 6.35, 0.75], [[0, 0], [(b - a) / 1.2, 0], [(b - a) / 1.2, 0.2], [0, 0.2]], 0.85);
      }
      for (const [x, y] of [[8.95, 3.6], [8.95, 6.9]]) (K.box('jwhite2', x - 0.05, x + 0.05, y, y + 2.6, 0.05, 0.85, 1), K.box('ired', x - 0.055, x + 0.055, y + 0.1, y + 0.5, 0.1, 0.8, 1));
    }
    K.box('irender', -0.05, L + 0.05, H, H + 0.25, -0.25, 0.08, 4, 0.9);
    yield;
  }
  roofOf(K, 'concrete', HOUSE, H, pad);
  yield;
}

function* tower(K: Kit): Generator<void> {
  const pad = padOf(TOWER.flat()), H = 54, F = 3.86, y0 = 7.9;
  for (const w of wallsOf(TOWER)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, front = L > 26 && w.z < -1960 && w.x < 5090 || (Math.abs(L - 26.6) < 0.6 && w.z < -1960), wide = L > 20, n = Math.max(1, Math.round(L / 1.45)), b = L / n;
    const e = wide ? 2.2 : L; // (closed corners; short returns are closed walls)
    const doors: Hole | null = front ? [L * 0.5, L * 0.5 + 6.2, 0.9, y0 - 0.6] : null;
    // the foot: dark granite, the entrance let into it
    K.holed('igran', 0, L, -1, y0, 0, doors ? [doors, [1.5, L * 0.5 - 1.2, 0.8, 3.8], [L * 0.5 + 7.4, L - 1.2, 0.8, 3.8]] : wide ? [[2, L - 2, 0.8, 3.8]] : [], 2.4);
    if (doors) {
      for (const h of [[1.5, L * 0.5 - 1.2, 0.8, 3.8], [L * 0.5 + 7.4, L - 1.2, 0.8, 3.8]] as Hole[]) (K.reveal('igran', h, 0, 0.35, 2.4), K.window(h, -0.35, 'shop', 'black', h[0] * 3, [0.2, 0.4, 0.6, 0.8], [0.7], 0.05));
      K.reveal('igran', doors, 0, 2.4, 2.4);
      K.window([doors[0], doors[1], 0.9, 3.6], -2.4, 'shop', 'black', 5, [0.2, 0.4, 0.6, 0.8], [0.72], 0.06);
      K.window([doors[0], doors[1], 4.3, y0 - 0.6], -2.4, 'glass', 'black', 9, [0.25, 0.5, 0.75], [], 0.06);
      K.box('jwhite2', doors[0], doors[1], 3.6, 4.3, -2.4, -1.5, 1, 0.8);
      K.card('ihall', doors[0] + 1.2, doors[1] - 1.2, 3.66, 4.24, -1.49);
      K.card('ipaper', doors[0] + 0.7, doors[1] - 0.7, y0 - 0.55, y0 + 0.2, 0.02);
      for (let s = 0; s < 5; s++) K.box('granite', doors[0] - 0.4, doors[1] + 0.4, -0.5, 0.9 - s * 0.18, s * 0.34, (s + 1) * 0.34, 1.5);
      K.card('icafe', L * 0.5 + 8.2, L - 2, 3.95, 4.75, 0.02);
    } else if (wide) K.window([2, L - 2, 0.8, 3.8], -0.2, 'glass', 'black', 17, [0.2, 0.4, 0.6, 0.8], [0.7], 0.05);
    yield;
    const fl = Math.round((H - y0) / F), f = (H - y0) / fl;
    for (let k = 0; k < fl; k++) {
      const y = y0 + k * f, s = y + f * 0.42, t = y + f * 0.94;
      // panels under the glass, a thin pale line, the ribbon, the head
      K.face('ipanel', 0, L, y, s, 0, 2.9, f * 0.42 * 2);
      K.face('ipanel', 0, L, t, y + f, 0, 2.9, f * 0.42 * 2, 0.8);
      if (wide) {
        K.face('ipanel', 0, e, s, t, 0, 2.9, f * 0.42 * 2, 0.95);
        K.face('ipanel', L - e, L, s, t, 0, 2.9, f * 0.42 * 2, 0.95);
        K.face('iblue', e, L - e, s, t, -0.12, b * 4, (t - s));
        K.box('steel', e, L - e, s - 0.05, s + 0.03, -0.12, 0.04, 1, 0.7, 'u');
        K.box('black', e, L - e, t - 0.03, t + 0.04, -0.12, 0.02, 1, 1, 't');
      } else K.face('ipanel', 0, L, s, t, 0, 2.9, f * 0.42 * 2, 0.95);
      if (k % 3 === 2) yield;
    }
    K.box('ipanel', 0, L, H, H + 1.1, -0.3, 0.02, 2.9);
    yield;
  }
  roofOf(K, 'concrete', TOWER, H, pad);
  K.frame(5103, -1951, Math.cos(-0.45), Math.sin(-0.45), pad);
  K.box('ipanel', -5, 5, H - 0.1, H + 4.5, -7, 7, 2.9);
  yield;
}

const text = (w: number, h: number, bg: string, f: (g: CanvasRenderingContext2D) => void) => [w, h, (g) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  f(g);
}] as [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];
const FONT = '"Pretendard", "Noto Sans KR", sans-serif';

export function pictures(M: PlaceMats) {
  common(M);
  M.add({
    ipave: [1024, 1024, (g, w, h) => slabs(g, w, h, 8, 4, '#5a5b5b', '#3c3d3d', 0.2, 81, 0.5, 3, 40000)],
    isett: [1024, 1024, (g, w, h) => {
      const r = rand(82);
      g.fillStyle = '#6e6250';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) {
        const c = w / 11, q = h / 14, x = i * c + (j % 2) * c * 0.5, y = j * q, k = 0.84 + r() * 0.28;
        const p: P2[] = Array.from({ length: 9 }, (_, a) => [c / 2 + Math.cos((a / 9) * 6.28) * c * (0.44 + r() * 0.08), q / 2 + Math.sin((a / 9) * 6.28) * q * (0.42 + r() * 0.1)]);
        for (const o of [0, -w]) {
          const f = g.createLinearGradient(0, y, 0, y + q);
          f.addColorStop(0, `rgb(${168 * k},${156 * k},${136 * k})`);
          f.addColorStop(1, `rgb(${124 * k},${112 * k},${95 * k})`);
          g.fillStyle = f;
          g.beginPath();
          p.forEach(([a, b], t) => g[t ? 'lineTo' : 'moveTo'](x + o + a, y + b));
          g.fill();
        }
      }
      grain(g, w, h, 40000, 0.6, r);
    }],
    igrate: [128, 128, (g, w, h) => {
      g.fillStyle = '#23211f';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#6d6a66';
      g.lineWidth = 7;
      for (let i = -4; i < 12; i++) (g.beginPath(), g.moveTo(i * 16, 12), g.lineTo(i * 16 + 26, h / 2), g.lineTo(i * 16, h - 12), g.stroke());
      g.fillStyle = '#57534e';
      g.fillRect(0, 0, w, 11);
      g.fillRect(0, h - 11, w, 11);
    }],
    istone: [512, 512, (g, w, h) => (slabs(g, w, h, 3, 3, '#a7a39b', '#7d796f', 0.05, 83, 0, 3, 24000))],
    ibrush: [256, 256, (g, w, h) => {
      const r = rand(84);
      g.fillStyle = '#26282b';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) ((g.fillStyle = r() < 0.5 ? 'rgba(4,5,6,0.35)' : 'rgba(96,102,108,0.16)'), g.fillRect(r() * w, r() * h, 1 + r() * 2, 20 + r() * 90));
    }],
    igrey: [64, 64, (g, w, h) => ((g.fillStyle = '#4c5154'), g.fillRect(0, 0, w, h), grain(g, w, h, 500, 0.6, rand(85), 2))],
    ired: [32, 32, (g, w, h) => ((g.fillStyle = '#7d2a26'), g.fillRect(0, 0, w, h))],
    inavy: [32, 32, (g, w, h) => ((g.fillStyle = '#1b2536'), g.fillRect(0, 0, w, h))],
    jwhite2: [32, 32, (g, w, h) => ((g.fillStyle = '#c9c7c0'), g.fillRect(0, 0, w, h))],
    irender: [512, 512, (g, w, h) => ((g.fillStyle = '#5e5d5c'), g.fillRect(0, 0, w, h), grain(g, w, h, 30000, 0.6, rand(86), 24))],
    igran: [512, 512, (g, w, h) => slabs(g, w, h, 3, 2, '#323338', '#25262a', 0.08, 87, 0, 3, 24000)],
    ipanel: [512, 256, (g, w, h) => {
      g.fillStyle = '#827f79';
      g.fillRect(0, 0, w, h);
      const r = rand(88);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) ((g.fillStyle = `rgba(${r() < 0.5 ? '40,38,34' : '225,222,212'},${r() * 0.08})`), g.fillRect((i * w) / 2, (j * h) / 2, w / 2, h / 2));
      grain(g, w, h, 6000, 0.6, r, 6);
      g.fillStyle = '#4a4844';
      for (let i = 0; i < 2; i++) (g.fillRect((i * w) / 2, 0, 4, h), g.fillRect(0, (i * h) / 2, w, 4));
    }],
    iblue: [512, 256, (g, w, h) => {
      const r = rand(89);
      for (let i = 0; i < 4; i++) {
        const k = 0.85 + r() * 0.3, f = g.createLinearGradient(0, 0, w / 8, h);
        f.addColorStop(0, `rgb(${40 * k},${86 * k},${134 * k})`);
        f.addColorStop(1, `rgb(${22 * k},${52 * k},${88 * k})`);
        g.fillStyle = f;
        g.fillRect((i * w) / 4, 0, w / 4, h);
        if (r() < 0.6) ((g.fillStyle = 'rgba(210,216,216,0.18)'), g.fillRect((i * w) / 4, 0, w / 4, h * (0.2 + r() * 0.4)));
        g.fillStyle = '#10161c';
        g.fillRect((i * w) / 4, 0, 6, h);
      }
    }],
    iawn: [128, 128, (g, w, h) => {
      g.fillStyle = '#6f1c22';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(20,4,6,0.35)';
      for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 2, h);
      grain(g, w, h, 1500, 0.6, rand(90), 3);
    }],
    lantern: [128, 128, (g, w, h) => {
      g.fillStyle = '#e7dcc0';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1b1a19';
      g.lineWidth = 10;
      g.strokeRect(2, 2, w - 4, h - 4);
      g.lineWidth = 4;
      for (const i of [1, 2, 3]) (g.beginPath(), g.moveTo((i * w) / 4, 0), g.lineTo((i * w) / 4, h * 0.3), g.moveTo((i * w) / 4, h * 0.7), g.lineTo((i * w) / 4, h), g.stroke());
      g.strokeRect(w * 0.3, h * 0.3, w * 0.4, h * 0.4);
    }],
    iboard: text(768, 448, '#24262a', (g) => {
      g.fillStyle = '#a92f2a';
      g.beginPath();
      g.arc(110, 104, 66, 0, 7);
      g.fill();
      g.fillStyle = '#ece8df';
      g.fillRect(58, 88, 104, 32);
      g.fillStyle = '#d98a3c';
      g.font = `800 74px ${FONT}`;
      g.fillText('인사동길', 210, 74);
      g.fillText('보행전용거리', 210, 160);
      g.fillStyle = '#dcd8cf';
      g.font = `600 34px ${FONT}`;
      g.fillText('운영시간  매일 10시 ~ 밤 10시', 210, 246);
      g.font = `500 24px ${FONT}`;
      g.fillText('차 없는 거리를 천천히 걸어 보세요', 210, 300);
      g.fillText('물건을 싣는 차는 오전 10시 전에 들어올 수 있습니다', 60, 390);
    }),
    isign: text(768, 460, '#1f4f9e', (g) => {
      g.strokeStyle = '#eef0ee';
      g.lineWidth = 8;
      g.strokeRect(10, 10, 748, 440);
      g.fillStyle = '#a92f2a';
      g.beginPath();
      g.arc(180, 170, 120, 0, 7);
      g.fill();
      g.fillStyle = '#eef0ee';
      g.fillRect(84, 132, 192, 76);
      g.textAlign = 'center';
      g.fillStyle = '#23262b';
      g.font = `800 50px ${FONT}`;
      g.fillText('진입금지', 180, 172);
      g.fillStyle = '#eef0ee';
      g.font = `700 62px ${FONT}`;
      g.fillText('인사동길 진입금지', 535, 90, 420);
      g.font = `700 78px ${FONT}`;
      g.fillText('10:00~22:00', 535, 210, 420);
      g.font = `700 66px ${FONT}`;
      g.fillText('매일 차 없는 거리', 400, 375, 680);
    }),
    icvs: text(1024, 80, '#1b2536', (g) => {
      g.fillStyle = '#7fc3dc';
      g.fillRect(150, 16, 130, 48);
      g.fillRect(744, 16, 130, 48);
      g.fillStyle = '#e9e7e0';
      g.textAlign = 'center';
      g.font = `800 62px ${FONT}`;
      g.fillText('GG24', 512, 43);
    }),
    imeat: text(384, 128, '#e4e0d4', (g) => {
      g.fillStyle = '#23211f';
      g.textAlign = 'center';
      g.font = `800 78px "Nanum Myeongjo", serif`;
      g.fillText('붓골 불고기', 192, 68, 350);
    }),
    ihall: text(512, 80, '#c9c7c0', (g) => {
      g.fillStyle = '#26282c';
      g.textAlign = 'center';
      g.font = `800 56px ${FONT}`;
      g.fillText('한붓빌딩', 256, 42);
    }),
    ipaper: text(768, 128, '#2b2f36', (g) => {
      g.fillStyle = '#e6e4dc';
      g.textAlign = 'center';
      g.font = `700 82px ${FONT}`;
      g.fillText('새 물 결 신 문', 384, 66);
    }),
    icafe: text(768, 96, '#2b2723', (g) => {
      g.fillStyle = '#d8cfbc';
      g.textAlign = 'center';
      g.font = `600 54px Georgia, serif`;
      g.fillText('꽃마루 카페', 384, 50);
    }),
  }, {
    ipave: { pict: 'ipave', snow: true, bias: -2 },
    isett: { pict: 'isett', snow: true, bias: -3 },
    igrate: { pict: 'igrate', rough: 0.6, metal: 0.4, bias: -4 },
    istone: { pict: 'istone', snow: true },
    ibrush: { pict: 'ibrush', rough: 0.38, metal: 0.35, env: 0.9, snow: true },
    igrey: { pict: 'igrey', rough: 0.5, metal: 0.4 },
    ired: { pict: 'ired', rough: 0.6 },
    inavy: { pict: 'inavy', rough: 0.4 },
    jwhite2: { pict: 'jwhite2', rough: 0.6 },
    irender: { pict: 'irender' },
    igran: { pict: 'igran', rough: 0.35, env: 0.7 },
    ipanel: { pict: 'ipanel', rough: 0.55, metal: 0.15 },
    iblue: { pict: 'iblue', rough: 0.07, metal: 0.4, env: 1.2, lit: 0.6 },
    iawn: { pict: 'iawn', snow: true },
    lantern: { pict: 'lantern', rough: 0.4, lit: 2.4 },
    iboard: { pict: 'iboard', rough: 0.6 },
    isign: { pict: 'isign', rough: 0.45, lit: 0.4 },
    icvs: { pict: 'icvs', lit: 2 },
    imeat: { pict: 'imeat', lit: 1.4 },
    ihall: { pict: 'ihall', lit: 0.6 },
    ipaper: { pict: 'ipaper', lit: 0.8 },
    icafe: { pict: 'icafe', lit: 1.2 },
  });
}

export const PLACES: Place[] = [
  {
    id: 'insa', x: 5096, z: -1992, show: 240,
    *build(K, M) {
      pictures(M);
      yield* street(K);
    },
    boxes: [
      RING.x, RING.z, 0, 1.0, 1.0, 7, // (the round stone itself can be stepped on: play/climb.ts surfaces)
      5103.2, -1990.6, 0, 0.2, 0.2, 4.6, 5107.5, -1985.2, 0, 0.2, 0.2, 4.6, 5095.6, -1979.5, 0, 0.2, 0.2, 4.6, 5083.4, -1980.8, 0, 0.2, 0.2, 4.6, 5112.8, -1991.8, 0, 0.2, 0.2, 4.6,
      5108.8, -2008.4, 0, 0.2, 0.2, 6,
    ],
  },
  {
    id: 'insa-fronts', x: 5102, z: -1962, show: 700,
    *build(K, M) {
      pictures(M);
      yield* house(K);
      yield* tower(K);
    },
  },
];
