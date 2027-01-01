// 양화로 171: the electronics hall behind its veil of dots.
import { lampHall } from '../halls';
import { disc, guest, I, room, shelves } from '../indoors';
import { Face, inset, rgb, rng, shade, type Kit, type RGB, type V2 } from '../kit';
import { plant } from '../station';
import { BLACK, cables, camera, condenser, doors, drain, G, gas, L, meters, put, rail, roofUnit, spots, STEEL, tub } from './parts';

const WHITE = rgb(200, 201, 197);
/** An upper floor of the shop seen through clear glass: honey walls, small lamps all over the ceiling, white tables of telephones. */
function upstairs(k: Kit, f: Face, a: number, b: number, y0: number, y1: number, d: number, seed: number) {
  const deep = 7, H = y1 - y0, R = rng(seed), q = put(k, f, y0, d), w = b - a;
  room(k, f, a, b, y0, y1, d - 0.05, deep, { floor: rgb(176, 160, 134), wall: rgb(196, 172, 122), ceil: rgb(206, 184, 138), lamps: 'none' });
  f.pane(a, b, y0, y1, d, 0.06, 1);
  k.detail(() => {
    for (let v = 0.8; v < deep; v += 1.15) for (let u = a + 0.5; u < b - 0.2; u += 1.1) disc(k, q.at(u, H - 0.03, v), 0.075, I(rgb(255, 232, 180), v, 5), 6);
    shelves(k, f, a + 0.3, a + w * 0.45, y0 + 0.3, y0 + 2.6, d - deep + 0.1, 5, 'g_game', seed, rgb(206, 188, 150), 0.4, deep), q.box(a + w * 0.52, b - 0.4, 0.9, 2.7, deep - 0.14, deep - 0.06, rgb(24, 26, 30)), f.pic(seed % 2 ? 'dev_a' : 'dev_b', a + w * 0.55, b - 0.6, y0 + 1, y0 + 2.6, d - deep + 0.1, 0.9, deep);
    for (let u = a + 1.3, i = 0; u < b - 0.9; u += 2.7, i++) for (const v of [1.3, 3.6]) {
      q.box(u - 0.9, u + 0.9, 0.82, 0.88, v - 0.35, v + 0.35, rgb(214, 210, 200)); for (const s of [-0.8, 0.76]) q.box(u + s, u + s + 0.05, 0, 0.82, v - 0.3, v + 0.3, rgb(190, 184, 172));
      for (let j = 0; j < 5; j++) q.box(u - 0.72 + j * 0.34, u - 0.63 + j * 0.34, 0.9, 1.06, v - 0.06, v - 0.045, [rgb(40, 44, 60), rgb(150, 140, 170), rgb(190, 190, 186)][(i + j) % 3]), q.box(u - 0.71 + j * 0.34, u - 0.64 + j * 0.34, 0.92, 1.04, v - 0.064, v - 0.06, rgb(130, 170, 200), 1.1);
      if (R() < 0.65) { const p = q.at(u + (R() - 0.5), 0, v + (v < 2 ? 0.75 : -0.75)); guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + (v < 2 ? 0 : 3.14) + R() - 0.5, false, rgb(60, 66, 80), rgb(26, 22, 20), v); }
    }
  });
}

/**
 * The glass box at the crossing behind a veil of white dots, a phone maker's shop. Measured from a photograph
 * (tools/photo/dotted.py), the side towards the crossing from a second: eleven bays of 3.5 m, storeys at 5.98, 11.15, 15.9 and 20.67 m; clear glass at its right.
 */
export function dottedBox(k: Kit) {
  const ring: V2[] = [[-150.8, -21.95], [-140.0, -34.55], [-121.55, -49.75], [-103.75, -30.75], [-132.35, -4.9]];
  const H = 25.4, frit = rgb(112, 121, 114), rows = [0, 5.98, 11.15, 15.9, 20.67, H - 0.4], bar = L(rgb(158, 164, 162));
  const front = new Face(k, [-132.35, -4.9], [-103.75, -30.75]);
  for (const f of k.faces(ring)) {
    const isF = f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.95 && f.len > 20, n = isF ? 11 : Math.max(1, Math.round(f.len / 3.5)), w = f.len / n;
    const street = f.n[0] * front.n[0] + f.n[1] * front.n[1] > -0.3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < n; j++) {
        const clear = isF && j >= 8 - (i === 1 ? 0 : i === 4 ? -1 : 0) && i > 0;
        if (isF && i === 0 && j >= n - 4) continue;
        if (!street) f.rect('metal', j * w, (j + 1) * w, rows[i], rows[i + 1], 0, L(rgb(140, 143, 142), 1.5, 2.6));
        else if (clear && i < 3) continue;
        else if (clear) {
          // (a floor of the shop behind it, its lamps on)
          f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, { nu: 1, nv: 1, col: rgb(134, 144, 150), line: 0.02, dark: false, use: 2 });
        } else f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, { nu: 1, nv: 1, col: shade(frit, 0.88 + ((i * 3 + j * 5) % 4) * 0.07), line: 0.02, dark: false, use: 4 });
      }
    k.detail(() => {
      // slim steel fins on the joints, and a glass hinge plate where they cross
      for (let j = 0; j <= n; j++) {
        const y0 = isF && j > n - 4 && j < n ? rows[1] : 0;
        f.box('metal', j * w - 0.045, j * w + 0.045, y0, H - 0.4, 0, 0.2, bar);
        for (let i = 1; i < 5; i++) if (rows[i] > y0) f.box('metal', j * w - 0.11, j * w + 0.11, rows[i] - 0.11, rows[i] + 0.11, 0, 0.09, bar);
      }
      for (let i = 1; i < 5; i++) f.box('metal', 0, f.len, rows[i] - 0.05, rows[i] + 0.05, 0, 0.13, bar);
      // the glass is held by four clips a pane, its foot in a steel channel with slots for the air
      if (street) for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) for (const s of [0.32, 0.68]) for (const y of [rows[i] + 0.1, rows[i + 1] - 0.1]) if (!(isF && j >= n - 4 && i < 3)) f.box('metal', (j + s) * w - 0.06, (j + s) * w + 0.06, y - 0.03, y + 0.03, 0, 0.05, bar);
      for (let j = 0; j < (isF ? n - 4 : n); j++) f.box('metal', j * w + 0.05, (j + 1) * w - 0.05, 0, 0.28, 0, 0.1, L(rgb(112, 116, 116), 0.08, 0));
    });
    // floodlights in the pavement at its foot, one under every other fin
    if (street && f.len > 12) for (let j = 0; j < (isF ? n - 4 : n); j += 1) { f.wash((j + 0.12) * w, (j + 0.88) * w, 0.3, 5.9, 0.03, rgb(64, 76, 70)); if (j % 2 === 0) { const p = f.xz((j + 0.5) * w, 0.35); k.detail(() => (k.tube('metal', p[0], p[1], 0.11, -0.05, 0.02, L(STEEL), 12), k.tube('lamp', p[0], p[1], 0.07, 0.02, 0.025, L(rgb(230, 244, 232)), 10))); } }
    if (!street) {
      // the back: louvres of its machines, doors, pipes, outdoor units in a row behind a low screen
      for (let i = 1; i < 5; i += 1) for (let j = 1; j < n; j += 3) f.box('metal', j * w + 0.3, (j + 1) * w - 0.3, rows[i] + 0.8, rows[i] + 2.3, 0, 0.1, L(rgb(96, 102, 102), 0, 0.12));
      if (f.len > 9) { doors(f, f.len * 0.5, f.len * 0.5 + 1.7, 0, 2.2, 0.03, L(rgb(120, 126, 128))), k.detail(() => (f.rect('metal', f.len * 0.5, f.len * 0.5 + 1.7, 0, 2.2, 0.02, L(rgb(104, 110, 112))), f.box('metal', f.len * 0.5 - 0.3, f.len * 0.5 + 2, 2.5, 2.58, 0, 1, L(STEEL), true), f.box('lamp', f.len * 0.5 + 0.7, f.len * 0.5 + 1, 2.44, 2.5, 0.3, 0.45, L(rgb(255, 238, 210))))); for (let j = 0; j < 4; j++) condenser(f, 1.2 + j * 1.25, 0.1, 0, true); meters(f, f.len * 0.5 + 2.4, 1.1, 4), gas(f, f.len - 1.4, 1, 3.4), camera(f, f.len * 0.5 - 0.5, 2.9); }
      drain(f, 0.4, 0, H - 0.5, 0, rgb(128, 132, 132)), cables(f, 0.6, f.len - 0.5, 3.2, 0, 3, 7);
    }
    // on the side towards the crossing the veil is left open over two bays by the corner, two storeys of it
    if (!isF && street && f.len > 24) for (const i of [1, 2]) upstairs(k, f, (n - 2) * w + 0.15, f.len - w * 0.24, rows[i] + 0.7, rows[i + 1] - (i === 1 ? 0.45 : 0.95), 0.014, 40 + i);
    if (isF) {
      const a = (n - 4) * w, b = (n - 2) * w + 0.12;
      lampHall(k, f, a, b - 0.12, 5.93);
      // the two floors over it behind clear glass: things on tables under the same small lamps, people trying them
      upstairs(k, f, (n - 4) * w + 0.05, f.len - 0.05, rows[1] + 0.05, rows[2] - 0.05, 0, 21), upstairs(k, f, (n - 3) * w + 0.05, f.len - 0.05, rows[2] + 0.05, rows[3] - 0.05, 0, 22);
      // glass doors at the back of the porch, a mat, a stand of leaflets, the hours on the jamb; benches and tubs under the veil
      doors(f, b + 3.3, b + 5.0, 0.1, 2.5, -2.48, L(STEEL)), spots(f, [b + 1, b + 2.6, b + 4.2], 5.4, -1.3, 0.1), camera(f, b + 0.4, 5.1, -0.1);
      k.detail(() => {
        f.box('conc', b + 0.3, b + 4.9, 0.1, 0.115, -1.5, -0.2, L(rgb(62, 64, 66), 0.12, 0)), f.rect('face', b - 0.16, b + 0.0, 1.35, 1.75, 0.145, G(rgb(70, 74, 80), 0.05, 0.1)); for (let i = 0; i < 4; i++) f.rect('face', b - 0.14, b - 0.02, 1.4 + i * 0.08, 1.43 + i * 0.08, 0.15, G(rgb(190, 192, 190), 0.1, 0.4));
        for (const u of [6, 15.4]) { f.box('metal', u, u + 2.1, 0.4, 0.46, 1.1, 1.55, L(rgb(122, 92, 66), 0, 0.11), true); for (const q of [u + 0.2, u + 1.84]) f.box('metal', q, q + 0.06, 0, 0.4, 1.12, 1.53, L(rgb(70, 72, 76)), true); }
      });
      for (let i = 0; i < 3; i++) { const p = f.xz(3.4 + i * 7.3, 1.35); tub(k, p[0], 0, p[1], 0.36, 130 + i, rgb(128, 128, 124), 0.55); }
      // the white portal at the corner, the entrance set back in it
      f.box('metal', b, f.len, 5.42, 5.93, -2.6, 0.14, L(WHITE), true);
      f.box('metal', b - 0.22, b + 0.06, 0, 5.93, -2.6, 0.14, L(WHITE), true);
      f.box('metal', f.len - 1.9, f.len - 0.35, 0, 5.42, -2.6, 0.1, L(WHITE), true);
      lampHall(k, f, b, f.len - 1.9, 5.42, -2.5);
      // two cases by the door: one white with a picture, one dark with things on lit shelves
      f.box('metal', b + 0.3, b + 1.5, 0.1, 2.7, -2.3, -1.7, L(WHITE));
      f.pic('dev_a', b + 0.38, b + 1.42, 0.7, 2.4, -1.695, 0.8, 0.2);
      f.box('metal', b + 1.7, b + 3.1, 0.1, 3.0, -2.3, -1.9, L(BLACK));
      shelves(k, f, b + 1.8, b + 3.0, 0.5, 2.7, -1.89, 5, 'g_game', 71, rgb(210, 214, 216), 0.8, 0.3);
      // the maker's name in deep letters over the top row, the new telephone right across three bays: solid, folded
      // half open, its other half behind it, a pale card at its back
      f.letters('elec', 33.1, 22.55, 1.0, { col: rgb(246, 247, 248), side: rgb(120, 124, 128), d: 0.24, t: 0.3, day: 0.12, night: 1.2, fit: 6 });
      f.letters('phone_ad', 27, 18.05, 1.25, { col: rgb(250, 250, 252), side: rgb(170, 172, 176), d: 0.16, t: 0.06, day: 0.25, night: 1.2, align: 'left', fit: 7.4 });
      f.plate('metal', [[27.35, 9.4], [30.7, 9.4], [29.9, 16.75], [27.45, 17]], 0.12, 0.15, L(rgb(214, 206, 226)));
      const slab = (q: V2[], d: number, id: string, rim: RGB) => {
        f.plate('metal', q, d, d + 0.26, L(rgb(20, 21, 25)), L(rim));
        const s = k.page.at(id), m: V2 = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], p = q.map(([u, y]) => f.at(m[0] + (u - m[0]) * 0.965, m[1] + (y - m[1]) * 0.965, d + 0.268));
        k.quad('sign', p[0], p[1], p[2], p[3], { col: [1, 1, 1], aux: [0.55, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
      };
      slab([[29.6, 6.35], [33.62, 8.85], [31.2, 13.6], [26.85, 11.6]], 0.16, 'ad_fold', rgb(190, 194, 200));
      slab([[29.95, 6.52], [33.89, 9.26], [31.44, 13.98], [27.08, 11.95]], 0.45, 'ad_phone', rgb(206, 210, 216));
      slab([[30.75, 13.7], [31.95, 15.7], [30.25, 16.85], [28.75, 15.0]], 0.3, 'ad_fold', rgb(60, 62, 68));
    }
  }
  k.ring('metal', inset(ring, -0.1), H - 0.4, H + 0.05, L(rgb(204, 206, 204), 3.5, 0));
  k.roof('metal', inset(ring, -0.1), H + 0.05, 1.0, 0.35, L(rgb(204, 206, 204)));
  plant(k, inset(ring, 6), H - 0.8, 165);
  { const g = inset(ring, 1.1), q = k.faces(g); for (const f of q) rail(k, f, [[0, H - 0.9, 0], [f.len, H - 0.9, 0]], 1.1, L(STEEL), 2, 2.4); for (let i = 0; i < 6; i++) roofUnit(front, 8 + i * 1.5, H - 0.95, -5.5); }
}

