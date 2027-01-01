// 신촌기차역: the mall over the railway and, beside it, the stair hall up to the station's concourse (docs/districts/sinchon.md).
import { Face, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { I } from '../../indoors';
import type { NameId } from '../../letters';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { chamber, bicycle, camera, chair, roofUnit, doors, drain, inside, meters, roll, shut } from '../ydp/fittings';
import { DARK, G, L, lightbox, PALE } from './parts';

export const PANEL = rgb(166, 174, 184);
const N = (id: string) => id as NameId, STEEL = L(rgb(170, 174, 176)), DIM = L(rgb(92, 98, 104));

/** A young tree of the square: a thin trunk, boughs, leaves in loose tufts. */
export function sapling(k: Kit, x: number, z: number, h: number, seed: number) {
  const R = rng(seed), bark = L(rgb(84, 76, 66)), lx = (R() - 0.5) * 0.3, lz = (R() - 0.5) * 0.3;
  roll(k, 'conc', [x, 0, z], [x + lx, h * 0.72, z + lz], 0.065, bark, 7);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + R(), t = 0.42 + i * 0.05, r = h * 0.3 * (1.1 - Math.abs(t - 0.6)) * (0.5 + R() * 0.5), b: V3 = [x + lx * t, h * t * 0.8, z + lz * t], c: V3 = [b[0] + Math.cos(a) * r, h * (t + 0.08), b[2] + Math.sin(a) * r];
    k.bar('conc', b, c, 0.035, 0.035, bark), k.shrub(c[0], c[1] - 0.3, c[2], h * (0.11 + R() * 0.05), seed * 20 + i);
  }
  k.tube('conc', x, z, 0.42, 0, 0.03, L(rgb(72, 64, 54)), 12);
}
/** A clipped cone of evergreen in its tub. */
const conifer = (k: Kit, x: number, z: number, seed: number, tall = true) => {
  k.detail(() => {
  k.tube('stone', x, z, 0.3, 0, 0.14, L(rgb(96, 92, 86)), 12), k.tube('stone', x, z, 0.37, 0.14, 0.44, L(rgb(118, 112, 104)), 12);
  for (let i = 0; i < (tall ? 4 : 1); i++) k.shrub(x, 0.4 + i * 0.26, z, 0.4 - i * 0.085, seed + i);
  });
};

/** A box of pale metal panels 100 m long, squares of ochre scattered over it, a glazed corner; a stair hall beside it. */
export function stationMall(k: Kit) {
  const ring: V2[] = [[1482, -311.8], [1490.3, -312], [1490.35, -308.75], [1508.35, -309.1], [1508.3, -311], [1509.75, -311], [1509.65, -246.5], [1440.75, -244.5], [1440.7, -244.85], [1405.7, -243.95], [1404.15, -299.3], [1441.7, -300.4], [1441.5, -308.6], [1462.55, -309.25], [1462.55, -311.2], [1470.7, -311.45], [1470.75, -308.3], [1482.05, -308.6]];
  const H = 41.1, P = L(PANEL, 1.9, 0.62, 0.5), joint = L(shade(PANEL, 0.82), 1.9, 0), R = rng(2006), stone = L(rgb(164, 168, 172), 1.9, 0.62, 0.5), board = L(rgb(150, 155, 164), 1.2, 0), base = 11.3;
  for (const f of k.faces(ring)) {
    if (f.n[1] > 0.9 && f.len > 60) front(f);
    else if (f.n[1] > 0.9 && f.len > 30) front2(f);
    else if (f.n[0] > 0.9 && f.len > 40) side(f);
    else back(f);
    f.box('metal', -0.05, f.len + 0.05, H - 0.3, H, -0.35, 0.12, L(shade(PANEL, 0.94), 1.9, 0));
  }
  k.roof('metal', ring, H - 0.01, 1.4, 0.4, P, L(rgb(126, 128, 126)));
  plant(k, [[1420, -290], [1500, -292], [1500, -262], [1420, -260]], H - 1.4, 7);
  // on the roof: rows of cooling units, ducts over them, a rail, the light over each stair head
  { const g = new Face(k, [1405.7, -243.95], [1509.65, -246.5]);
    for (let i = 0; i < 9; i++) roofUnit(g, 14 + i * 1.5, H - 1.4, -9), i < 5 && roofUnit(g, 62 + i * 1.5, H - 1.4, -12);
    k.detail(() => { for (const u of [30, 44, 58]) { const p = g.xz(u, -14); k.tube('metal', p[0], p[1], 1.5, H - 1.4, H + 0.9, L(rgb(150, 154, 156), 0, 0.3), 18), k.tube('metal', p[0], p[1], 1.1, H + 0.9, H + 1.3, L(DARK), 16); } for (const d of [-10.6, -11.4]) g.box('metal', 12, 74, H - 0.6, H + 0.1, d - 0.3, d + 0.3, L(rgb(160, 164, 164), 2, 0), true); }); }

  /** A strip of pale green glass, the flights of a stair showing behind it. */
  function strip(f: Face, u0: number, u1: number, y0: number, y1: number) {
    const n = Math.max(2, Math.round((u1 - u0) / 1.35)), h: Hole = { u0, u1, y0, y1 }, rows = Math.round((y1 - y0) / 1.75);
    f.reveal('metal', h, 0.3, DIM);
    f.glass(u0, u1, y0, y1, -0.28, { nu: n, nv: rows, col: rgb(98, 118, 122), line: 0.03, dark: true, use: -1 });
    k.detail(() => {
      for (let i = 0; i * 4.4 + y0 + 4.4 < y1; i++) for (const [a, b] of [[u0 + 0.3, u1 - 0.3], [u1 - 0.3, u0 + 0.3]].slice(i % 2, (i % 2) + 1)) f.wire('metal', [[a, y0 + i * 4.4 + 0.3, -0.262], [b, y0 + i * 4.4 + 4.1, -0.262]], 0.16, L(rgb(132, 148, 150))), f.wire('metal', [[a, y0 + i * 4.4 + 1.2, -0.262], [b, y0 + i * 4.4 + 5, -0.262]], 0.05, L(rgb(146, 160, 162)));
      for (let i = 1; i < rows; i++) f.box('metal', u0, u1, y0 + ((y1 - y0) * i) / rows - 0.025, y0 + ((y1 - y0) * i) / rows + 0.025, -0.28, -0.2, L(rgb(150, 160, 162)));
      for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; f.box('metal', u - 0.03, u + 0.03, y0, y1, -0.28, -0.16, L(rgb(150, 160, 162))); }
    });
    return h;
  }
  /** `u` runs from the mall's west; the photograph is measured from its east corner. */
  function front(f: Face) {
    const w = f.len, e = (m: number) => w - m, holes: Hole[] = [];
    holes.push(strip(f, e(4.4), e(0.12), base + 0.4, 34.9), strip(f, e(58.6), e(51.2), base + 0.8, 32.3));
    f.wall('metal', 0, w, base + 0.4, H, holes, P);
    f.box('metal', 0, w, base - 0.15, base + 0.12, 0, 0.35, joint), f.box('metal', 0, w, base + 0.12, base + 0.4, 0, 0.22, L(shade(PANEL, 0.92), 1.9, 0));
    // ---- the foot: smooth stone; five wide bays boarded up under a ledge, blinds down behind the panes over it; the hall at the west
    const hall: Hole = { u0: e(62.5), u1: e(52), y0: 0.1, y1: 5.4 }, up: Hole = { u0: e(62.5), u1: e(52), y0: 6.4, y1: 9.9 }, low: Hole[] = [], high: Hole[] = [];
    for (let i = 0; i < 5; i++) low.push({ u0: e(49 - i * 6.6), u1: e(43.1 - i * 6.6), y0: 0.02, y1: 5.3 }), high.push({ u0: e(49 - i * 6.6), u1: e(43.4 - i * 6.6), y0: 6.3, y1: 9.9 });
    f.wall('stone', 0, w, 0, base - 0.15, [hall, up, ...low, ...high], stone);
    for (const h of [up, ...high]) {
      f.reveal('stone', h, 0.45, L(rgb(140, 142, 146)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: h === up ? 7 : 4, nv: 2, col: rgb(92, 98, 100), line: 0.04, dark: true, use: -1 });
      f.frame(h, -0.4, 0.08, 0.12, L(rgb(120, 124, 128)), { u: Array.from({ length: h === up ? 6 : 3 }, (_, i) => h.u0 + ((i + 1) * (h.u1 - h.u0)) / (h === up ? 7 : 4)), y: [8.1] });
    }
    for (const [i, h] of low.entries()) {
      f.reveal('stone', h, 0.3, L(rgb(140, 142, 146))), f.rect('metal', h.u0, h.u1, 1.05, h.y1, -0.27, board), f.rect('metal', h.u0, h.u1, 0, 1.05, -0.24, L(rgb(176, 179, 186), 2.4, 0));
      k.detail(() => {
        f.box('metal', h.u0, h.u1, 1.03, 1.07, -0.27, -0.22, L(rgb(122, 127, 134)));
        for (let u = h.u0 + 1.2; u < h.u1 - 0.2; u += 1.2) for (const y of [0.35, 1.5, 3, 4.6]) f.box('metal', u - 0.05, u - 0.03, y, y + 0.02, -0.27, -0.25, L(rgb(96, 100, 106)));
        if (i === 4) f.box('metal', h.u1 + 0.3, h.u1 + 0.55, 1.5, 1.66, 0, 0.02, L(PALE));
        if (i === 1 || i === 3) f.sign('sc_notice', h.u0 + 1.6, 1.95, 0.72, -0.26, [0.6, 0.6, 0.6], 0);
        if (i === 2) f.box('metal', h.u1 - 1.3, h.u1 - 0.3, 0.04, 2.1, -0.24, -0.19, L(rgb(140, 145, 153))), f.box('metal', h.u1 - 1.18, h.u1 - 1.12, 1, 1.12, -0.19, -0.13, L(DARK));
      });
    }
    // the ledge and its soffit, lamps in it
    f.box('metal', e(50.2), e(15.3), 5.5, 6.05, -0.05, 1.7, L(shade(PANEL, 0.96), 2.4, 0), true), f.box('metal', e(50.2), e(15.3), 6.05, 6.12, -0.05, 1.76, L(shade(PANEL, 0.85)), true);
    k.detail(() => { for (let u = e(48.5); u < e(16); u += 3.3) f.box('lamp', u, u + 0.24, 5.485, 5.5, 0.8, 1.04, L(rgb(255, 242, 220)), true); });
    for (let i = 0; i < 5; i++) f.wash(low[i].u0, low[i].u1, 5.3, 1.2, -0.262, rgb(74, 70, 62));
    // ---- the entrance hall: two moving stairs at the back between rails of glass, a desk, the list of floors, lifts at the side
    const u0 = hall.u0, u1 = hall.u1, W = u1 - u0, d = -0.5, q = inside(k, f, 0.1, d - 0.05, 51), m = (u0 + u1) / 2;
    f.reveal('stone', hall, 0.5, L(rgb(140, 142, 146)));
    chamber(k, f, u0, u1, 0.1, 5.4, d - 0.05, 13, { floor: rgb(150, 146, 138), wall: rgb(188, 184, 174), ceil: rgb(206, 206, 202), lamps: 'discs' });
    k.detail(() => {
      for (const s of [m - 0.2, m + 1.5]) {
        for (let i = 0; i < 16; i++) q.box(s, s + 1.05, 0, 0.1 + i * 0.27, 6 + i * 0.4, 6.4 + i * 0.4, i % 2 ? rgb(70, 74, 78) : rgb(88, 92, 96));
        for (const x of [s - 0.12, s + 1.08]) { q.bar([x + 0.03, 0.95, 5.4], [x + 0.03, 5.2, 12.4], 0.09, rgb(32, 33, 35)); for (let i = 0; i < 8; i++) q.box(x, x + 0.03, 0.1 + i * 0.54, 0.95 + i * 0.58, 5.7 + i * 0.82, 6.5 + i * 0.82, rgb(150, 168, 170), 0.12); q.box(x - 0.02, x + 0.07, 0, 0.95, 5.3, 5.7, rgb(160, 164, 166)); }
      }
      q.who(m + 0.3, 7.5, false, 3.14), q.who(m + 2.05, 6.3, false, 0.1);
      // the desk, its clerk, the board of floors standing by it
      q.box(u0 + 1.1, u0 + 3.5, 0, 1.02, 4.2, 4.8, rgb(150, 122, 92)), q.box(u0 + 1.0, u0 + 3.6, 1.02, 1.08, 4.1, 4.95, rgb(214, 212, 206)), q.box(u0 + 1.3, u0 + 3.3, 0.35, 0.5, 4.17, 4.2, rgb(232, 210, 170), 1.4), q.box(u0 + 2.6, u0 + 3, 1.1, 1.38, 4.5, 4.54, rgb(40, 42, 46)), q.who(u0 + 2.1, 5.4, false, 0.1);
      q.box(u1 - 2.3, u1 - 1.2, 0, 2.3, 2.95, 3.1, rgb(60, 64, 70)), f.pic('sc_floors', u1 - 2.24, u1 - 1.26, 0.55, 2.3, d - 2.99, 0.9, 2.9);
      for (let i = 0; i < 2; i++) { const a = u0 + 0.7 + i * 1.9; q.box(a, a + 1.3, 0, 2.4, 12.88, 12.97, rgb(150, 154, 156)), q.box(a + 0.1, a + 1.2, 0, 2.28, 12.84, 12.88, rgb(178, 182, 184)), q.box(a + 0.64, a + 0.66, 0, 2.28, 12.82, 12.84, rgb(70, 72, 76)), q.box(a + 0.45, a + 0.85, 2.5, 2.66, 12.86, 12.95, rgb(190, 90, 60), 1.4); }
      q.who(u0 + 1.9, 11.6, false, 3.3), q.who(u1 - 2.6, 2.2, false, 2.8), q.who(m - 1, 2.6, false, 0.3);
      for (const a of [u0 + 0.5, u1 - 0.5]) { const c = q.at(a, 0, 1.2); k.tube('inn', c[0], c[2], 0.26, 0.1, 0.62, I(rgb(70, 72, 74), 1), 12), k.shrub(c[0], 0.6, c[2], 0.6, 300 + Math.round(a)); }
      for (const a of [m - 2.6, m + 3.4]) { const c = q.at(a, 0, 4.8); k.tube('inn', c[0], c[2], 0.32, 0.1, 5.4, I(rgb(198, 198, 194), 4.5), 16); }
      // a hanging sign: this way to the train
      q.box(m - 2.1, m + 0.1, 3.55, 4.0, 2.1, 2.2, rgb(44, 78, 128), 0.5), f.letters(N('sc_toTrain'), m - 1, 3.76, 0.2, { col: PALE, d: d - 2.13, t: 0.01, m: 'inn', ms: 'inn', day: 1, night: 2 }); for (const a of [m - 1.9, m - 0.1]) q.bar([a, 4, 2.15], [a, 5.3, 2.15], 0.02, rgb(120, 122, 124));
    });
    f.pane(u0, u1, 0.1, 5.4, d, 0.12, 1.3);
    f.frame(hall, d, 0.1, 0.14, L(rgb(120, 124, 128)), { u: [u0 + 2.1, u0 + 4.2, u0 + 6.3, u0 + 8.4], y: [2.62] });
    doors(f, u0 + 2.15, u0 + 4.15, 0.12, 2.6, d + 0.04), doors(f, u0 + 6.35, u0 + 8.35, 0.12, 2.6, d + 0.04);
    f.box('stone', u0 - 0.4, u1 + 0.4, 0, 0.1, d, 1.3, L(rgb(150, 149, 144), 1.2, 0.6));
    f.box('metal', u0 - 0.5, u1 + 0.5, 5.5, 6.1, 0, 2.2, L(shade(PANEL, 0.9), 2.1, 0), true), f.letters(N('sc_seum'), m, 5.58, 0.42, { col: rgb(74, 78, 84), side: rgb(120, 124, 128), d: 2.2, t: 0.1, day: 0.05, night: 1 });
    k.detail(() => { for (let i = 0; i < 5; i++) f.box('lamp', u0 + 0.8 + i * 2.1, u0 + 1.1 + i * 2.1, 5.485, 5.5, 1, 1.3, L(rgb(255, 242, 220)), true); });
    camera(f, hall.u0 - 0.5, 4.9), camera(f, e(16), 4.9);
    // ---- the framed field, two upright panels in it, the board box, pipes stepping across the top
    const line = (a: number, b: number, y0: number, y1: number, t = 0.22) => { const l = L(rgb(104, 108, 112)); f.box('metal', a, b, y1 - t, y1, 0, 0.16, l), f.box('metal', a, a + t, y0, y1, 0, 0.16, l), f.box('metal', b - t, b, y0, y1, 0, 0.16, l); };
    line(e(49.2), e(14.6), 12.2, 33.2), line(e(24.9), e(18), 12.3, 29.2), line(e(47.7), e(41.8), 13.4, 28.2);
    for (const [a, b, y] of [[e(24.7), e(18.2), 12.3], [e(47.5), e(42), 13.4]]) f.box('metal', a, b, y - 0.02, y + 0.16, 0, 0.14, L(rgb(188, 190, 192)));
    f.box('metal', e(40), e(27.8), 16.2, 25.7, 0, 1.3, L(rgb(124, 126, 128), 1.2, 0), true);
    f.rect('face', e(39.4), e(28.4), 16.9, 25.1, 1.31, G(rgb(196, 198, 198), 0.03, 0.35)), f.frame({ u0: e(40), u1: e(27.8), y0: 16.2, y1: 25.7 }, 1.3, 0.6, 0.12, L(rgb(136, 138, 140)));
    for (const [i, id] of ['sc_ad1', 'sc_ad2', 'sc_ad3'].entries()) f.letters(N(id), e(33.9), 22.4 - i * 2.2, 1.15, { col: rgb(66, 72, 80), d: 1.31, t: 0.02, day: 0, night: 0.1 });
    k.detail(() => f.letters(N('sc_seum'), e(33.9), 17.3, 0.4, { col: rgb(120, 52, 48), d: 1.31, t: 0.02, day: 0, night: 0.1 }));
    const red = L(rgb(112, 74, 66));
    for (const t of [0, 1.15]) f.wire('metal', [[e(54), 30.4 - t, 0.35], [e(40.5), 30.4 - t, 0.35], [e(40.5), 31.2 - t, 0.35], [e(31), 31.2 - t, 0.35], [e(31), 32.4 - t, 0.35], [e(24.5), 32.4 - t, 0.35], [e(24.5), 33.6 - t, 0.35], [e(14.7), 33.6 - t, 0.35]], 0.3, red);
    for (const y of [25.4, 20.6, 15.8]) f.box('metal', e(56.4), e(49), y, y + 0.3, 0.1, 0.4, L(rgb(150, 152, 156)));
    k.detail(() => { for (let m2 = 15; m2 < 53; m2 += 3.4) { const y = m2 < 24.5 ? 33.6 : m2 < 31 ? 32.4 : m2 < 40.5 ? 31.2 : 30.4; f.box('metal', e(m2) - 0.05, e(m2) + 0.05, y - 1.3, y + 0.15, 0, 0.22, L(rgb(110, 112, 116))); } });
    // squares of coloured panel on the grid, dense in two drifts: orange to the west, ochre to olive to the east
    const C: RGB[] = [rgb(178, 138, 66), rgb(182, 156, 70), rgb(178, 112, 74), rgb(168, 98, 78), rgb(146, 148, 84), rgb(188, 176, 128)];
    const sq = (m2: number, y: number, s: number, c: RGB) => f.box('metal', e(m2), e(m2 - s), y, y + s, 0, 0.04, L(c, s > 1.4 ? s / 2 : 0, s > 1.4 ? s / 3 : 0));
    for (const [m2, y, s, c] of [[18.6, 25.2, 3.0, 4], [27.0, 15.6, 3.0, 1], [40.4, 26.2, 1.6, 2], [28.6, 26.8, 1.7, 1], [20.9, 23.4, 1.8, 1], [24.2, 19.6, 1.4, 1], [50, 14.8, 2.4, 3], [47.4, 18.8, 1.3, 2], [31.9, 14, 1.7, 0], [22.2, 22.0, 1.0, 1], [17.6, 13.3, 1.0, 3], [21.6, 26.4, 0.8, 1]] as [number, number, number, number][]) sq(m2, y, s, C[c]);
    for (let i = 0; i < 70; i++) { const left = i % 2, t = R(), m2 = left ? 49 - t * 13 + R() * 2 : 29 - t * 13, y = left ? 14 + t * 14 + R() * 4 - 2 : 15 + t * 12 + R() * 4 - 2, s = 0.35 + R() * R() * 0.9; if (!(m2 < 40.6 && m2 - s > 27.2 && y < 26.2 && y + s > 15.8) && y > 12.6 && y < 29.6) sq(m2, y, s, C[left ? [2, 3, 0, 2][Math.floor(R() * 4)] : [1, 4, 5, 1][Math.floor(R() * 4)]]); }
    // ---- the tall poster in its frame, lamps along its head; the owner's name along the top
    f.box('metal', e(12.9), e(5.4), 14, 33.4, 0, 0.3, L(rgb(70, 72, 76))), f.sign('sc_poster', e(9.15), 23.7, 19, 0.31, [0.62, 0.62, 0.62], 0.35), f.frame({ u0: e(12.9), u1: e(5.4), y0: 14, y1: 33.4 }, 0.3, 0.14, 0.08, L(rgb(120, 122, 126)));
    k.detail(() => { for (let i = 0; i < 4; i++) { const u = e(12) + i * 1.95; f.wire('metal', [[u, 33.5, 0], [u, 34, 0.9]], 0.05, L(DARK)), f.box('metal', u - 0.2, u + 0.2, 33.9, 34.05, 0.8, 1.1, L(DARK), true), f.box('lamp', u - 0.16, u + 0.16, 33.88, 33.9, 0.83, 1.07, L(rgb(255, 244, 224)), true); } });
    f.wash(e(12.7), e(5.6), 33.3, 20, 0.32, rgb(60, 56, 48));
    f.letters(N('sc_seum1'), e(21.4), 36.2, 2.6, { col: rgb(126, 46, 44), side: rgb(84, 40, 40), d: 0.25, t: 0.6, day: 0.02, night: 0.8, align: 'left' }), f.letters(N('sc_seum2'), e(13.1), 36.2, 2.6, { col: rgb(70, 74, 80), side: rgb(120, 124, 128), d: 0.25, t: 0.6, day: 0.02, night: 0.8, align: 'left' });
    k.detail(() => { for (const u of [e(48), e(30), e(12)]) for (let i = 0; i < 5; i++) f.rect('metal', u + i * 2.2, u + i * 2.2 + 0.05, H - 3 - R() * 3, H - 0.4, 0.006, L(shade(PANEL, 0.88))); });
    drain(f, e(14.2), 0, base - 0.2, 0, rgb(150, 154, 160));
    square(f, e);
  }
  /** Before it: paving in bands, tubs of evergreen, a rack of bicycles, a table with chairs, white-topped lamps, young trees in a row. */
  function square(f: Face, e: (m: number) => number) {
    const w = f.len, pave = (u0: number, u1: number, d0: number, d1: number, c: RGB, x: number, z: number, y = 0.03) => f.box('stone', u0, u1, 0, y, d0, d1, L(c, x, z));
    pave(0, w, 0.01, 1.9, rgb(146, 142, 136), 0.9, 0.6), pave(0, w, 1.9, 2.2, rgb(112, 108, 104), 0.6, 0.3), pave(0, w, 2.2, 5.2, rgb(150, 138, 126), 0.6, 0.3);
    k.detail(() => {
      for (const [m, t] of [[13.2, 1], [10.9, 0], [7.7, 1], [7, 1], [2.2, 1], [0.6, 1]]) conifer(k, ...f.xz(e(m), 1.1), 800 + Math.round(m * 7), !!t);
      for (let i = 0; i < 6; i++) { const p = f.xz(e(5.9 - i * 0.55), 1.15); bicycle(k, p[0], p[1], Math.atan2(f.n[0], f.n[1]) - 1.57 + (i % 2) * 0.1, [rgb(60, 62, 66), rgb(110, 48, 44), rgb(70, 88, 104), rgb(150, 152, 152)][i % 4], 0.1); }
      for (let i = 0; i < 7; i++) f.wire('metal', [[e(6.2 - i * 0.55), 0, 0.75], [e(6.2 - i * 0.55), 0.75, 0.75], [e(6.2 - i * 0.55), 0.75, 1.15], [e(6.2 - i * 0.55), 0, 1.15]], 0.04, STEEL);
      const t = f.xz(e(33.5), 1.5); k.tube('metal', t[0], t[1], 0.38, 0.7, 0.73, L(rgb(96, 98, 100)), 16), k.tube('metal', t[0], t[1], 0.035, 0.03, 0.7, L(DARK), 8), k.tube('metal', t[0], t[1], 0.24, 0.03, 0.05, L(DARK), 14);
      const y = Math.atan2(f.t[1], f.t[0]); chair(k, ...f.xz(e(34.4), 1.5), y + 1.5, rgb(58, 46, 42)), chair(k, ...f.xz(e(32.6), 1.45), y - 1.5, rgb(58, 46, 42));
      for (const m of [60, 46, 31, 18.5]) { const p = f.xz(e(m), 4.7); k.tube('metal', p[0], p[1], 0.075, 0, 3, L(rgb(52, 54, 56)), 10), k.tube('metal', p[0], p[1], 0.1, 2.9, 3.1, L(rgb(52, 54, 56)), 10), k.tube('face', p[0], p[1], 0.085, 3.1, 4.8, G(rgb(196, 196, 190), 0.05, 1.1), 10); }
      for (const [i, m] of [55, 49.5, 42, 36, 28.5, 23].entries()) sapling(k, ...f.xz(e(m), 3.9), 5.2 + (i % 3) * 0.5, 40 + i);
      for (const m of [39, 25.5]) { f.box('conc', e(m), e(m) + 1.7, 0.4, 0.46, 3.3, 3.75, L(rgb(112, 84, 62), 0, 0), true); for (const s of [0.15, 1.45]) f.box('metal', e(m) + s, e(m) + s + 0.08, 0.03, 0.4, 3.35, 3.7, L(rgb(60, 62, 64))); }
      f.box('metal', e(16.2), e(15.5), 0.03, 0.95, 1.2, 1.7, L(rgb(84, 92, 92), 0.1, 0), true), f.box('metal', e(16.25), e(15.45), 0.95, 1.02, 1.15, 1.75, L(rgb(60, 66, 66)), true);
    });
  }
  function front2(f: Face) {
    // the west wing (not in any photograph): two strips of glass over four shops
    const w = f.len, h = [strip(f, w - 7, w - 1.5, 12, 32.3), strip(f, 6, 12, 12, 32.3)], g: Hole[] = [0, 1, 2, 3].map((i) => ({ u0: 2 + i * 8.1, u1: 8.9 + i * 8.1, y0: 0.06, y1: 4.1 })), up: Hole[] = g.map((o) => ({ ...o, y0: 6.3, y1: 9.9 }));
    f.wall('metal', 0, w, base, H, h, P), f.wall('stone', 0, w, 0, base, [...g, ...up], stone), f.box('metal', 0, w, base - 0.15, base + 0.4, 0, 0.35, joint);
    for (const o of up) f.reveal('stone', o, 0.45, L(rgb(140, 142, 146))), f.glass(o.u0, o.u1, o.y0, o.y1, -0.4, { nu: 5, nv: 2, col: rgb(84, 92, 96), line: 0.04, dark: true, use: 1 }), f.frame(o, -0.4, 0.08, 0.12, L(rgb(120, 124, 128)), { u: [1, 2, 3, 4].map((i) => o.u0 + i * 1.38), y: [8.1] });
    const S: [string, 'market' | 'cafe' | 'books' | '', RGB, RGB][] = [['sc_gg', 'market', rgb(52, 92, 118), PALE], ['sc_coffee', 'cafe', rgb(66, 48, 40), rgb(206, 184, 138)], ['', '', PANEL, PALE], ['sc_book', 'books', rgb(178, 172, 158), rgb(60, 84, 74)]];
    g.forEach((o, i) => {
      const [id, trade, bg, ink] = S[i], m = (o.u0 + o.u1) / 2, fr = L(rgb(70, 74, 78));
      f.reveal('stone', o, 0.5, L(rgb(140, 142, 146)));
      if (!trade) { shut(f, o.u0, m, 0.06, 4.1, -0.3, rgb(140, 144, 146), 8), shut(f, m, o.u1, 0.06, 4.1, -0.3, rgb(140, 144, 146), 9); return; }
      fitOut(k, f, o.u0, o.u1, 0.06, 3.3, -0.4, [trade], 30 + i), lightbox(f, o.u0 - 0.1, o.u1 + 0.1, 3.3, 4.2, -0.35, 0.16, bg, { rim: rgb(110, 114, 118), day: 0.02, night: 0.5 }), f.letters(N(id), m, 3.52, 0.48, { col: ink, d: 0.17, t: 0.06, day: 0.06, night: 1 });
      f.frame({ u0: o.u0, u1: o.u1, y0: 0.06, y1: 3.3 }, -0.4, 0.07, 0.1, fr, { u: [m - 2.1, m - 0.9, m + 0.9, m + 2.1], y: [2.5] }), doors(f, m - 0.86, m + 0.86, 0.08, 2.48, -0.37, L(rgb(120, 124, 126)));
      f.box('stone', o.u0, o.u1, 0, 0.06, -0.4, 0.5, L(rgb(150, 149, 144), 1.2, 0.5));
      for (const s of [0.5, 6.3]) conifer(k, ...f.xz(o.u0 + s, 0.75), 900 + i * 9 + s, s > 1);
    });
    f.box('stone', 0, w, 0, 0.03, 0.01, 2.4, L(rgb(146, 142, 136), 0.9, 0.6));
    for (const u of [9.45, 17.55, 25.65]) camera(f, u, 4.7), drain(f, u + 0.2, 0, base - 0.2, 0, rgb(150, 154, 160));
    f.wash(0.5, w - 0.5, base - 0.2, 6, 0.02, rgb(40, 40, 42));
  }
  function side(f: Face) {
    // over the stair hall: a row of small dark windows in fours near the top, pairs lower down, boards on two of them
    const w = f.len, up = f.a[1] > f.b[1], U = (u: number) => (up ? u : w - u), H1: Hole[] = [], at = (u: number, s: number, y0: number, y1: number) => { const a = U(u), b = U(u + s); H1.push({ u0: Math.min(a, b), u1: Math.max(a, b), y0, y1 }); };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) at(9 + i * 14 + j * 1.45, 1.25, 35.4, 37.3);
    for (const u of [8, 11.5, 24, 27.5, 31, 34.5, 48, 51.5]) at(u, 2, 25.6, 27.8);
    const a = U(0.12), b = U(4.2), g = { u0: Math.min(a, b), u1: Math.max(a, b), y0: 11.7, y1: 34.9 };
    strip(f, g.u0, g.u1, g.y0, g.y1), f.wall('metal', 0, w, 0, H, [...H1, g], P);
    for (const h of H1) f.reveal('metal', h, 0.3, DIM), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 1, nv: 2, col: rgb(58, 66, 72), line: 0.05, dark: true, use: 0 }), f.box('metal', h.u0 - 0.04, h.u1 + 0.04, h.y0 - 0.08, h.y0, -0.28, 0.06, L(shade(PANEL, 0.86)));
    for (const [u, id] of [[7.6, 'sc_seum'], [23.5, 'sc_hall']] as const) { const p = U(u), q = U(u + 7), x = Math.min(p, q); f.box('metal', x, x + 7, 30, 31.8, 0, 0.12, L(rgb(186, 188, 190))), k.detail(() => f.letters(N(id), x + 3.5, 30.5, 0.85, { col: rgb(68, 72, 80), d: 0.12, t: 0.05, day: 0.02, night: 0.3 })); }
    f.box('metal', 0, w, base - 0.15, base + 0.4, 0, 0.35, joint), drain(f, U(5), 12, H - 0.5, 0, rgb(150, 154, 160)), drain(f, U(40), 12, H - 0.5, 0, rgb(150, 154, 160));
  }
  function back(f: Face) {
    // the back over the tracks and the west end (neither photographed): panels with bands of louvres, doors for deliveries
    const big = f.len > 30, rows: Hole[] = [], win: Hole[] = [], dock: Hole[] = [];
    if (f.len > 8) for (const y of [14, 22, 30]) for (let u = 2; u + 5 < f.len; u += 9) (big && u > 18 && u < 46 ? win : rows).push({ u0: u, u1: u + 5, y0: y, y1: y + (big && u > 18 && u < 46 ? 2.4 : 1.6) });
    if (big) for (const u of [8, 14, 20]) dock.push({ u0: u, u1: u + 4.4, y0: 0.05, y1: 4.2 });
    f.wall('metal', 0, f.len, base, H, [...rows, ...win], P), f.wall('stone', 0, f.len, 0, base, dock, stone);
    for (const h of rows) { f.reveal('metal', h, 0.25, DIM), f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.24, L(rgb(70, 76, 80))); k.detail(() => { for (let y = h.y0 + 0.1; y < h.y1; y += 0.2) k.quad('metal', f.at(h.u0, y, -0.06), f.at(h.u1, y, -0.06), f.at(h.u1, y + 0.16, -0.2), f.at(h.u0, y + 0.16, -0.2), L(rgb(120, 126, 130))); }); }
    for (const h of win) f.reveal('metal', h, 0.3, DIM), f.glass(h.u0, h.u1, h.y0, h.y1, -0.28, { nu: 4, nv: 1, col: rgb(70, 82, 88), line: 0.05, dark: true, use: 0 }), f.box('metal', h.u0, h.u1, h.y0 - 0.08, h.y0, -0.28, 0.06, L(shade(PANEL, 0.86)));
    if (f.len > 8) f.box('metal', 0, f.len, base - 0.1, base + 0.4, 0, 0.35, joint);
    for (const h of dock) f.reveal('stone', h, 0.5, DIM), shut(f, h.u0, h.u1, 0.05, 4.2, -0.4, rgb(128, 134, 138), Math.round(h.u0)), f.box('metal', h.u0 - 0.3, h.u1 + 0.3, 4.5, 4.65, 0, 1.3, L(rgb(132, 136, 140)), true), k.detail(() => { for (const u of [h.u0 - 0.18, h.u1 + 0.05]) f.box('metal', u, u + 0.13, 0, 0.9, 0, 0.14, L(rgb(170, 142, 60), 0, 0.15)); f.box('lamp', (h.u0 + h.u1) / 2 - 0.3, (h.u0 + h.u1) / 2 + 0.3, 4.48, 4.5, 0.5, 0.7, L(rgb(255, 242, 220)), true); });
    if (big) meters(f, 27, 1.4, 4), camera(f, 13.2, 5), [34, 35.4, 36.8, 38.2].forEach((u) => roofUnit(f, u, 0.15, 0.1)), k.detail(() => { for (const u of [45, 45.5]) roll(k, 'metal', f.at(u, 3, 0.35), f.at(u, H + 0.6, 0.35), 0.03, STEEL, 6); for (let y = 3; y < H; y += 0.34) f.box('metal', 45, 45.5, y, y + 0.03, 0.33, 0.37, STEEL); });
    for (let u = 1; u < f.len && f.len > 8; u += 16) drain(f, u, 0, H - 0.5, 0, rgb(150, 154, 160));
  }

  stairs(k);
}

/** The stair hall between the mall and the station: a broad flight up from the square under a deep canopy, a glazed roof climbing with it, the concourse at its head. */
function stairs(k: Kit) {
  const P = L(PANEL, 1.9, 0.62, 0.5), xa = 1509.9, xb = 1521.4, zf = -236.4, zt = -262, up = 9.6, S = L(rgb(150, 148, 142), 1.2, 0), wA = new Face(k, [xa, zf], [xb, zf]);
  const st = wA.n[1] > 0 ? wA : new Face(k, [xb, zf], [xa, zf]), n = 60, W = st.len, at = (u: number, y: number, d: number) => st.at(u, y, d), y = (d: number) => Math.max(0, Math.min(up, ((-2.2 - d) / 22) * up));
  for (let i = 0; i < n; i++) st.box('stone', 2.5, W - 2.6, (i * up) / n, ((i + 1) * up) / n, -2.2 - ((i + 1) * 22) / n, -2.2 - (i * 22) / n, i % 20 === 19 ? L(rgb(126, 124, 120)) : S);
  st.box('stone', 2.4, W - 2.5, 0, up, -25.6, -24.2, S);
  k.detail(() => { for (let i = 0; i < n; i++) st.box('metal', 2.5, W - 2.6, ((i + 1) * up) / n, ((i + 1) * up) / n + 0.006, -2.27 - (i * 22) / n, -2.2 - (i * 22) / n, L(rgb(86, 84, 80))); });
  // rails on posts: at each side and up the middle
  k.detail(() => { for (const u of [2.6, W / 2, W - 2.7]) { for (const h of [0.95, 0.65]) roll(k, 'metal', at(u, h, -2.2), at(u, up + h, -24.2), 0.03, STEEL, 8); for (let i = 0; i <= 11; i++) { const d = -2.2 - i * 2; roll(k, 'metal', at(u, y(d), d), at(u, y(d) + 0.95, d), 0.025, STEEL, 7); } roll(k, 'metal', at(u, 0.95, -2.2), at(u, 0.03, -1.9), 0.03, STEEL, 8); } });
  /** A moving stair between u and u + 1: its steps, skirts, glass and black belts. */
  const mover = (u: number) => {
    k.quad('metal', at(u, 0.3, -4), at(u + 1, 0.3, -4), at(u + 1, up, -24.2), at(u, up, -24.2), L(rgb(78, 82, 84), 0, 0)), st.box('metal', u - 0.12, u + 1.12, 0, 0.3, -4.1, -1.6, L(rgb(120, 124, 126)), true);
    k.detail(() => { for (let i = 0; i < 48; i++) { const d = -4 - (i * 20.2) / 48, h = 0.3 + (i * 9.3) / 48; st.box('metal', u + 0.05, u + 0.95, h, h + 0.2, d - 0.42, d, L(rgb(96, 100, 102), 0.05, 0), true), st.box('metal', u + 0.05, u + 0.95, h + 0.19, h + 0.205, d - 0.05, d + 0.002, L(rgb(160, 138, 64))); } });
    for (const s of [u - 0.06, u + 1.06]) {
      const p: V3[] = [[s, 0.3, -1.8], [s, 0.3, -4], [s, up, -24.2]]; for (const q of [p, [...p].reverse()]) for (let i = 0; i < 2; i++) { const [a, b] = [q[i], q[i + 1]]; k.quad('glass', at(a[0], a[1], a[2]), at(b[0], b[1], b[2]), at(b[0], b[1] + 0.9, b[2]), at(a[0], a[1] + 0.9, a[2]), { col: rgb(120, 138, 140), aux: [0.02, 0.02, -1] }); }
      k.detail(() => { const r: V3[] = [[s, 0.5, -1.55], [s, 0.95, -1.5], [s, 1.22, -1.8], [s, 1.25, -4], [s, up + 0.95, -24.2]]; for (let i = 0; i < 4; i++) roll(k, 'metal', at(...r[i]), at(...r[i + 1]), 0.045, L(DARK), 7); });
    }
  };
  mover(1.1), mover(W - 1.9);
  // the slope of concrete at the left, red bars before the moving stairs
  for (const s of [0.35, W - 0.5]) for (const q of [[at(s, 0, -1.6), at(s, 0, -24.2), at(s, up + 1.1, -24.2), at(s, 1.3, -1.6)], [at(s, 0, -24.2), at(s, 0, -1.6), at(s, 1.3, -1.6), at(s, up + 1.1, -24.2)]] as V3[][]) k.quad('conc', q[0], q[1], q[2], q[3], L(rgb(138, 138, 134), 2.4, 1.2));
  k.detail(() => { for (const u of [1.1, W - 1.9]) { for (const s of [u - 0.25, u + 1.25]) { const p = st.xz(s, -0.6); k.tube('metal', p[0], p[1], 0.05, 0, 0.9, L(rgb(190, 192, 192)), 10), k.tube('metal', p[0], p[1], 0.14, 0, 0.03, L(DARK), 12); } st.box('metal', u - 0.25, u + 0.2, 0.78, 0.84, -0.62, -0.58, L(rgb(138, 48, 46))), st.box('metal', u + 0.85, u + 1.25, 0.78, 0.84, -0.62, -0.58, L(rgb(138, 48, 46))); } });
  // ---- the canopy: thin at the lip, folded up at its west end, slats and lamps beneath
  const lip = L(rgb(164, 168, 172), 1.5, 0), F = 3, a0 = -2.6, a1 = W + 1.6;
  for (const q of [[at(a0 + 1.4, 5.9, F), at(a1, 5.9, F), at(a1, 6.9, F), at(a0, 6.9, F)], [at(a0, 6.9, F), at(a1, 6.9, F), at(a1, 7.6, -7), at(a0, 7.6, -7)], [at(a0 + 1.4, 6.5, -7), at(a1, 6.5, -7), at(a1, 5.9, F), at(a0 + 1.4, 5.9, F)], [at(a0 + 1.4, 6.5, -7), at(a0 + 1.4, 5.9, F), at(a0, 6.9, F), at(a0, 7.6, -7)], [at(a1, 5.9, F), at(a1, 6.5, -7), at(a1, 7.6, -7), at(a1, 6.9, F)]] as V3[][]) k.quad('metal', q[0], q[1], q[2], q[3], lip);
  k.detail(() => {
    for (let u = a0 + 1.9; u < a1; u += 0.62) k.bar('metal', at(u, 5.9, 2.9), at(u, 6.47, -6.9), 0.05, 0.05, L(rgb(128, 132, 136)));
    for (let i = 0; i < 5; i++) for (const d of [1.6, -1.6, -4.8]) { const u = 0.6 + i * 2.6, h = 5.9 + ((F - d) * 0.6) / 10 - 0.03; spot(u, h, d); }
    st.box('metal', a0 + 1.6, a1 - 0.2, 6.86, 6.94, 2.96, 3.06, L(rgb(196, 198, 200)), true);
  });
  function spot(u: number, h: number, d: number) { const p = at(u, h, d); k.tube('metal', p[0], p[2], 0.15, h - 0.02, h + 0.02, L(rgb(190, 192, 192)), 12), st.box('lamp', u - 0.09, u + 0.09, h - 0.03, h - 0.02, d - 0.09, d + 0.09, L(rgb(255, 244, 226)), true); }
  for (const u of [0.8, W - 0.8]) { const p = st.xz(u, -1); k.tube('metal', p[0], p[1], 0.28, 0, 6.3, L(rgb(178, 180, 182)), 18), k.tube('metal', p[0], p[1], 0.34, 0, 0.12, L(rgb(120, 122, 124)), 18); }
  st.letters(N('sc_station'), W - 2.6, 6.98, 1.0, { col: rgb(54, 84, 140), d: 2.7, t: 0.15, day: 0.04, night: 1.1, track: 0.2 });
  lightbox(st, 3, 8.5, 4.3, 5.15, -4.3, -4.05, rgb(44, 74, 124), { rim: rgb(60, 66, 74), day: 0.05, night: 0.7 }), st.letters(N('sc_stair'), 6.1, 4.58, 0.36, { col: PALE, d: -4.04, t: 0.01, day: 0.1, night: 1.2 });
  st.plate('face', Array.from({ length: 16 }, (_, i) => [3.5 + Math.cos(i * 0.3927) * 0.24, 4.72 + Math.sin(i * 0.3927) * 0.24] as V2), -4.045, -4.03, G(PALE, 0.1, 1.1)), k.detail(() => { for (const u of [3.3, 8.2]) st.box('metal', u - 0.02, u + 0.02, 5.15, 6.3, -4.2, -4.16, L(DARK)); });
  // ---- the climbing roof: panes on ribs and cross bars, trusses under it
  k.quad('glass', at(0.1, 7.4, -7), at(W - 0.1, 7.4, -7), at(W - 0.1, 15.5, -25), at(0.1, 15.5, -25), { col: rgb(96, 128, 134), aux: [-0.05, 0.05, 3] }, [[0, 0], [8, 0], [8, 10], [0, 10]]);
  k.quad('metal', at(W - 0.1, 7.35, -7), at(0.1, 7.35, -7), at(0.1, 15.45, -25), at(W - 0.1, 15.45, -25), L(rgb(130, 140, 142), 1.45, 0));
  for (let i = 0; i <= 8; i++) { const u = 0.1 + ((W - 0.2) * i) / 8, t = i % 4 ? 0.1 : 0.24; k.bar('metal', at(u, 7.5, -7), at(u, 15.6, -25), t, t * 1.5, L(rgb(150, 154, 156))); }
  k.detail(() => {
    for (let j = 0; j <= 11; j++) { const d = -7 - j * 1.636, h = 7.5 + j * 0.736; k.bar('metal', at(0.1, h, d), at(W - 0.1, h, d), 0.08, 0.1, L(rgb(150, 154, 156))); }
    for (let j = 0; j < 4; j++) { const d = -9 - j * 4.4, h = 8 + j * 1.98; for (const o of [0, -0.75]) roll(k, 'metal', at(0.2, h + o, d), at(W - 0.2, h + o, d), 0.06, STEEL, 8); for (let i = 0; i < 10; i++) roll(k, 'metal', at(0.3 + i * 1.1, h - (i % 2 ? 0 : 0.75), d), at(1.4 + i * 1.1, h - (i % 2 ? 0.75 : 0), d), 0.03, STEEL, 6); for (const u of [3, 8]) st.box('lamp', u, u + 1.3, h - 0.88, h - 0.84, d - 0.06, d + 0.06, L(rgb(244, 246, 240)), true); }
  });
  // ---- the concourse at the head of the stairs: waxed granite, a yellow strip, the yellow sign, a shop, machines, gates and who is about
  const hall: V2[] = [[xa, zt], [xb, zt], [xb, -316.5], [xa, -316.5]];
  for (const f of k.faces(hall)) {
    f.rect('metal', 0, f.len, 15.6, 17, 0, P), f.box('metal', -0.02, f.len + 0.02, 16.85, 17, -0.2, 0.1, L(shade(PANEL, 0.9)));
    if (f.n[1] < 0.9) { f.rect('metal', 0, f.len, 0, 15.6, 0, P); continue; }
    const w = f.len, q = inside(k, f, up, -0.1, 91), t = rgb(178, 146, 62);
    f.rect('stone', 0, w, 0, up, 0, L(rgb(120, 122, 122), 1.2, 0.6));
    chamber(k, f, 0.1, w - 0.1, up, 15.2, -0.1, 17, { floor: rgb(146, 146, 142), wall: rgb(168, 148, 122), ceil: rgb(196, 192, 182), lamps: 'grid' });
    k.detail(() => {
      q.box(0.1, w - 0.1, 0.002, 0.012, 2.2, 2.5, t); for (let i = 0; i < 6; i++) q.box(w / 2 - 0.15, w / 2 + 0.15, 0.003, 0.013, 2.6 + i * 1.6, 4.1 + i * 1.6, t); for (let i = 0; i < 6; i++) q.box(1.2 + (i % 3) * 3.6, 2 + (i % 3) * 3.6, 0.002, 0.01, 4 + Math.floor(i / 3) * 4, 4.8 + Math.floor(i / 3) * 4, rgb(64, 64, 66));
      q.box(2.2, 7.4, 3.2, 3.85, 3, 3.14, t, 0.7), f.letters(N('sc_out'), 4.8, up + 3.38, 0.3, { col: rgb(40, 40, 42), d: -3.07, t: 0.01, m: 'inn', ms: 'inn', day: 0, night: 3 }); for (const u of [2.5, 7.1]) q.bar([u, 3.85, 3.07], [u, 5.5, 3.07], 0.03, rgb(90, 92, 94));
      // (the kiosk at the right, its shelves; ticket machines at the left; gates right across)
      q.box(w - 4.2, w - 0.2, 2.6, 3.3, 6, 10, rgb(150, 62, 52), 0.35), f.letters(N('sc_gg'), w - 2.2, up + 2.78, 0.34, { col: PALE, d: -6.08, t: 0.01, m: 'inn', ms: 'inn', day: 0.9, night: 6 }), q.box(w - 4.2, w - 0.2, 0, 0.9, 6.2, 6.7, rgb(190, 186, 176)); for (let j = 0; j < 4; j++) for (let i = 0; i < 15; i++) q.box(w - 4 + i * 0.25, w - 3.8 + i * 0.25, 0.5 + j * 0.5, 0.75 + j * 0.5, 9, 9.3, [rgb(150, 70, 52), rgb(80, 110, 78), rgb(180, 150, 84), rgb(70, 92, 128), rgb(200, 196, 186)][(i * 3 + j) % 5], 0.25);
      for (let i = 0; i < 3; i++) q.box(0.3, 1.1, 0, 1.9, 5 + i * 1.3, 6.1 + i * 1.3, rgb(120, 128, 136)), q.box(1.1, 1.12, 1, 1.5, 5.2 + i * 1.3, 5.8 + i * 1.3, rgb(120, 168, 190), 1.1);
      for (let i = 0; i < 6; i++) q.box(1.4 + i * 1.05, 1.62 + i * 1.05, 0, 1, 11.6, 13.2, rgb(150, 156, 160)), q.box(1.4 + i * 1.05, 1.62 + i * 1.05, 0.9, 1.02, 11.56, 11.66, i % 2 ? rgb(90, 170, 120) : rgb(180, 84, 66), 1.3);
      q.who(3.1, 3.8, false, 3.3), q.who(w - 2.4, 7.3, false, 0.1), q.who(w - 3.4, 5.3, false, 3.0), q.who(1.9, 6.4, false, 4.6), q.who(5.2, 10.2, false, 0.2), q.who(w / 2 + 0.6, 1.2, false, 0.1);
    });
    f.pane(0, w, up, 15.6, 0, 0.1, 1.1), f.frame({ u0: 0, u1: w, y0: up, y1: 15.6 }, -0.02, 0.1, 0.16, L(rgb(140, 146, 150)), { u: Array.from({ length: 7 }, (_, i) => ((i + 1) * w) / 8), y: [up + 2.6, up + 4.2] });
    doors(f, w / 2 - 1.4, w / 2 + 1.38, up + 0.02, up + 2.58, 0.05);
  }
  k.cap('metal', hall, 17, L(rgb(140, 142, 142), 1.5, 0));
  // the covered bridge over the stairs from the mall to the station
  k.box('metal', 1515.7, 19.2, -259.5, 12.4, 1.7, 2.6, 0, L(shade(PANEL, 0.86), 2, 0)), k.detail(() => { for (const s of [-258.19, -260.81]) for (let i = 0; i < 6; i++) k.box('glass', 1510.9 + i * 1.95, 19.65, s, 1.7, 0.8, 0.02, 0, { col: rgb(78, 92, 98), aux: [0.02, 0.02, -1] }); });
  for (const q of k.faces([[xa, zf], [xb, zf], [xb, zf - 2], [xa, zf - 2]])) if (q.n[1] > 0.9) q.box('stone', 0, q.len, 0, 0.03, -1.6, 3.6, L(rgb(146, 142, 136), 0.9, 0.6));
}
