// The fronts of 종로 at 종각, after two photographs taken in the street and OpenStreetMap's outlines
// and heights (ways 840120858/9, 223158459, 1203371664/5, 1215686484/5, 1360124552):
//
//   - the pair of black towers north of the crossing (120 m): a cage of black metal in front of dark
//     blue glass, its uprights shifted by half a bay every storey, over a tall glazed foot
//   - the white tower west of the crossing (95 m) on its low glass wing: tiles of pale stone, upright
//     bands of blue glass
//   - west of it the pair of glass towers (105 m) on a low front of shops with upright slats of
//     timber colour, and before it on the pavement the planted strip, the slatted cabinet, the
//     information pillar and the sign of the bus lanes
// Divisions are from the photographs, sizes between the outlines are estimates. The low front stands
// some 10 m nearer to the road than it does: the map still has the old houses' walls there.
import { Kit, grain, hash, rand, roofOf, slabs, tint, wallsOf, type Hole, type PlaceMats } from './placekit';
import type { Place } from './photoplaces';
import { clump, pictures as common } from './placegwh';
import { padOf } from './terrain';

type P2 = [number, number];
const A: P2[] = [[5098.1, -1615.2], [5113.8, -1615.1], [5113.8, -1620.3], [5133.8, -1620.2], [5133.5, -1564.3], [5115.0, -1564.4], [5115.0, -1560.8], [5097.7, -1560.9]];
const B: P2[] = [[5151.6, -1569.1], [5209.3, -1568.9], [5209.2, -1556.2], [5201.9, -1556.4], [5202.6, -1536.8], [5147.7, -1537.0], [5147.8, -1549.2], [5151.3, -1549.1]];
const WHITE: P2[] = [[4992.5, -1543.8], [5051.3, -1541.8], [5050.0, -1506.7], [4991.8, -1509.0]];
const WING: P2[] = [[4995.7, -1470.5], [4985.7, -1481.8], [4987.0, -1509.0], [5046.9, -1506.8], [5046.6, -1498.3], [5022.5, -1475.4], [5017.2, -1473.6]];
const TWIN: P2[][] = [
  [[4909.0, -1571.0], [4965.3, -1572.2], [4965.3, -1525.1], [4909.4, -1524.6]],
  [[4909.5, -1506.5], [4965.4, -1506.9], [4965.2, -1465.0], [4909.2, -1465.0]],
];
const FRONT: P2[] = [[4904.3, -1449.2], [4904.3, -1465.0], [4986.5, -1465.0], [4986.5, -1448.9]];

/** The cage: a sheet of glass with its pattern, bars at every floor, uprights in two shifted rows. */
function* black(K: Kit, O: P2[], H: number): Generator<void> {
  const pad = padOf(O.flat()), F = 4.4, foot = 13.2, bay = 3.0;
  for (const w of wallsOf(O)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, n = Math.max(1, Math.round(L / bay)), b = L / n, floors = Math.round((H - foot) / F), f = (H - foot) / floors;
    // the foot: glass three storeys tall, set back behind dark posts
    K.face('jshop', 0, L, 0, foot, -0.6, b * 4, foot, 0.9);
    K.box('jblack', 0, L, foot - 0.9, foot, -0.7, 0.32, 3);
    K.box('jblack', 0, L, 4.3, 4.7, -0.6, 0.1, 3);
    for (let i = 0; i <= n; i += 2) K.box('jblack', i * b - 0.22 * (i ? 1 : -0.2), i * b + 0.22, -1, foot, -0.6, 0.12, 2);
    yield;
    K.face('jcage', 0, L, foot, H, 0, b * 8, f * 6);
    // (bars and every other upright stand out, the finer ones are in the picture)
    for (let j = 0; j <= floors; j++) {
      K.box('jblack', 0, L, foot + j * f - 0.16, foot + j * f + 0.16, 0, 0.34, 3, 1, 'b');
      if (j % 6 === 5) yield;
    }
    for (let i = 0; i <= n; i++) {
      K.box('jblack', Math.max(0, i * b - 0.1), Math.min(L, i * b + 0.1), foot, H, 0, 0.3, 3, 1, 'btu');
      if (i % 8 === 7) yield;
    }
    K.box('jblack', 0, L, H, H + 1.6, -0.3, 0.34, 3);
    yield;
  }
  roofOf(K, 'concrete', O, H, pad);
  yield;
}

function* white(K: Kit): Generator<void> {
  const pad = padOf(WHITE.flat()), H = 95, F = 4.3;
  for (const [i, w] of wallsOf(WHITE).entries()) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, n = Math.max(2, Math.round(L / 8.4)), b = L / n;
    // stone between, glass in upright bands; the end bays are stone
    const cut: number[] = [0];
    for (let q = 0; q < n; q++) cut.push((q + 0.5) * b - 1.7, (q + 0.5) * b + 1.7);
    cut.push(L);
    for (let q = 0; q + 1 < cut.length; q++) {
      const [x0, x1] = [cut[q], cut[q + 1]];
      if (q & 1) {
        K.face('jblue', x0, x1, 5, H - 4, -0.3, 3.4, F * 2);
        K.box('jwhite', x0, x1, 4.4, 5, -0.4, 0.02, 4.8);
        K.face('jwhite', x0, x1, H - 4, H, 0, 4.8);
        K.quad('jwhite', [x1, 5, 0], [x1, 5, -0.3], [x1, H - 4, -0.3], [x1, H - 4, 0], [[0, 0], [0.06, 0], [0.06, 18], [0, 18]], 0.8);
        K.quad('jwhite', [x0, 5, -0.3], [x0, 5, 0], [x0, H - 4, 0], [x0, H - 4, -0.3], [[0, 0], [0.06, 0], [0.06, 18], [0, 18]], 0.8);
        for (let y = 5 + F; y < H - 5; y += F) K.box('steel', x0, x1, y - 0.5, y, -0.3, -0.14, 1, 0.7, 'bu');
      } else K.face('jwhite', x0, x1, -1, H, 0, 4.8);
      yield;
    }
    const hs: Hole[] = [];
    if (i === 1) for (let q = 0; q < n; q++) hs.push([q * b + 0.8, (q + 1) * b - 0.8, 0.1, 4.2]);
    for (const h of hs) K.window(h, 0.02, 'shop', 'black', h[0] * 3, [0.25, 0.5, 0.75], [0.7], 0.06);
  }
  roofOf(K, 'concrete', WHITE, H - 1.2, pad);
  // the plant rooms on the roof
  K.frame(5021, -1525, 1, -0.034, pad);
  K.box('jwhite', -16, 14, H - 1.3, H + 4, -9, 9, 4.8);
  yield;
  const p2 = padOf(WING.flat());
  for (const w of wallsOf(WING)) {
    K.frame(w.x, w.z, w.ux, w.uz, p2);
    const L = w.L, n = Math.max(1, Math.round(L / 4.2)), b = L / n, hs: Hole[] = [];
    for (let q = 0; q < n; q++) hs.push([q * b + 0.35, (q + 1) * b - 0.35, 0.15, 4.6], [q * b + 0.35, (q + 1) * b - 0.35, 5.9, 13.2]);
    K.holed('jwhite', 0, L, -1, 15, 0, hs, 4.8);
    for (const [q, h] of hs.entries()) {
      K.reveal('jwhite', h, 0, 0.35, 4.8);
      if (q & 1) (K.face('jblue', h[0], h[1], h[2], h[3], -0.35, 3.4, 8.6), K.box('black', (h[0] + h[1]) / 2 - 0.05, (h[0] + h[1]) / 2 + 0.05, h[2], h[3], -0.35, -0.2));
      else K.window(h, -0.35, 'shop', 'black', q * 5 + L, [0.33, 0.67], [0.76], 0.06);
      if (q % 8 === 7) yield;
    }
    yield;
  }
  roofOf(K, 'concrete', WING, 14.6, p2);
  yield;
}

function* twins(K: Kit): Generator<void> {
  for (const [t, O] of TWIN.entries()) {
    const pad = padOf(O.flat()), H = 105, F = 4.2;
    for (const w of wallsOf(O)) {
      K.frame(w.x, w.z, w.ux, w.uz, pad);
      const L = w.L, n = Math.round(L / 1.5), b = L / n;
      K.face('jblue', 0, L, -1, H, 0, b * 4, F * 2, 1);
      for (let y = 5; y < H; y += F) {
        K.box('steel', 0, L, y - 0.32, y, 0, 0.12, 2, 0.75, 'bu');
        if (Math.round(y / F) % 8 === 0) yield;
      }
      for (let i = 0; i <= n; i += 2) {
        K.box('steel', Math.max(0, i * b - 0.05), i * b + 0.05, 5, H + 0.8, 0, 0.34, 2, 0.9, 'btu');
        if (i % 16 === 0) yield;
      }
    }
    roofOf(K, 'concrete', O, H - 0.3, pad);
    K.frame(O[0][0] + 28, t ? -1486 : -1548, 1, 0, pad);
    K.box('concrete', -14, 14, H - 0.4, H + 4, -9, 9, 4);
    yield;
  }
  // the link between them
  const link: P2[] = [[4913.1, -1524.6], [4960.1, -1524.9], [4959.8, -1506.9], [4913.2, -1506.5]], lp = padOf(link.flat());
  for (const w of wallsOf(link)) {
    K.frame(w.x, w.z, w.ux, w.uz, lp);
    if (w.L < 30) K.face('jblue', 0, w.L, -1, 30, 0, 6, 8.4);
  }
  roofOf(K, 'concrete', link, 30, lp);
  // the low front: shops behind glass under a pale canopy, three storeys of slats over them
  const pad = padOf(FRONT.flat());
  for (const [i, w] of wallsOf(FRONT).entries()) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, n = Math.max(2, Math.round(L / 6.9)), b = L / n, H = 19.5, y1 = 5.4, street = i !== 1, hs: Hole[] = [];
    if (!street) {
      K.face('concrete', 0, L, -1, H, 0, 4);
      continue;
    }
    for (let q = 0; q < n; q++) hs.push([q * b + 0.3, (q + 1) * b - 0.3, 0.1, 4.0]);
    K.holed('graniteD', 0, L, -1, y1, 0, hs, 1.5);
    for (const [q, h] of hs.entries()) {
      K.reveal('graniteD', h, 0, 0.5, 1.5);
      K.window(h, -0.5, 'shop', 'black', q * 7 + i * 3, [0.2, 0.4, 0.6, 0.8], [0.72], 0.05);
      if (q % 4 === 3) yield;
    }
    // canopies over some of the shops
    for (let q = 0; q < n; q++) if (q % 4 !== 2) (K.box('jwhite', q * b + 0.05, (q + 1) * b - 0.05, 4.15, 4.95, -0.02, 1.5, 4.8), K.box('steel', q * b + 0.05, (q + 1) * b - 0.05, 4.1, 4.15, 0, 1.5, 1, 0.6));
    if (i === 3) for (const [q, m] of [[1, 'jsign1'], [5, 'jsign2'], [8, 'jsign3']] as const) K.card(m, q * b + 0.7, q * b + 5.3, 4.28, 4.82, 1.51);
    // the upper part: glass with slats before it in groups, a dark joint at each floor, one stretch of copper panels
    K.face('glass', 0, L, y1, H, -0.35, 6, 6, 0.9);
    for (let j = 0; j <= 3; j++) K.box('jblack', 0, L, y1 + j * 4.7 - 0.25, y1 + j * 4.7 + 0.25, -0.4, 0.12, 3, 1, 'u');
    yield;
    for (let q = 0; q < n; q++) {
      const copper = q % 6 === 3;
      if (copper) {
        K.box('jcopper', q * b + 0.1, (q + 1) * b - 0.1, y1 - 1.2, H, -0.3, 0.16, 3);
        continue;
      }
      const m = 11;
      for (let s = 0; s < m; s++) if (hash(q * 31 + s * 7) > 0.18) {
        const x = q * b + ((s + 0.5) * b) / m, fl = Math.floor(hash(q * 13 + s * 5) * 3), y0 = y1 + (fl === 2 ? 4.7 : 0.2);
        K.box('jslat', x - 0.06, x + 0.06, y0, fl === 1 ? y1 + 9.4 : H, -0.05, 0.3, 1.2, 0.85 + 0.3 * hash(q * 5 + s), 'btu');
      }
      yield;
    }
    K.box('jwhite', 0, L, H, H + 0.7, -0.3, 0.2, 4.8);
  }
  roofOf(K, 'concrete', FRONT, 19.6, pad);
  yield;
}

/** On the pavement before it: the strip under the plane trees, the cabinet, the pillar and the sign. */
function* street(K: Kit): Generator<void> {
  const z = -1445.4;
  K.frame(0, 0);
  for (let i = 0; i < 5; i++) {
    const x = 4908 + i * 14.5;
    K.flat('soil', x, x + 9.5, z - 0.75, z + 0.75, 0.1, 1);
    for (const [a, b, c, d] of [[x - 0.1, x + 9.6, z - 0.85, z - 0.75], [x - 0.1, x + 9.6, z + 0.75, z + 0.85], [x - 0.1, x, z - 0.75, z + 0.75], [x + 9.5, x + 9.6, z - 0.75, z + 0.75]]) K.box('graniteD', a, b, -0.1, 0.16, c, d, 1.5);
    for (let q = 0; q < 14; q++) {
      const s = i * 53 + q * 7;
      clump(K, hash(s) < 0.14 ? 'bloom' : 'leaf', x + 0.4 + 8.7 * ((q + hash(s + 1)) / 14), 0.08, z + (hash(s + 2) - 0.5) * 0.95, 0.42, hash(s + 3) < 0.2 ? 1.15 : 0.5, s, 7);
    }
    yield;
  }
  // the cabinet in brown slats
  K.box('jblack', 4938.4, 4940.4, 0.05, 0.2, z - 0.8, z + 0.8, 2);
  K.box('jbrown', 4938.45, 4940.35, 0.2, 1.5, z - 0.72, z + 0.72, 2, 0.45);
  for (let i = 0; i < 24; i++) for (const s of [1, -1]) K.box('jbrown', 4938.42 + i * 0.081, 4938.46 + i * 0.081, 0.2, 1.5, z + s * 0.78 - 0.04, z + s * 0.78 + 0.04, 2, 1, 'u');
  for (let i = 0; i < 19; i++) for (const s of [0, 1]) K.box('jbrown', 4938.36 + s * 2.0, 4938.44 + s * 2.0, 0.2, 1.5, z - 0.74 + i * 0.081, z - 0.7 + i * 0.081, 2, 1, 'u');
  K.box('jbrown', 4938.32, 4940.48, 1.5, 1.58, z - 0.86, z + 0.86, 2);
  // the pillar
  K.frame(4931.4, z, 1, 0);
  K.box('jblack', -0.5, 0.5, 0.05, 2.3, -0.16, 0.16, 2);
  K.card('jinfo', -0.44, 0.44, 0.35, 2.2, 0.165);
  K.quad('jinfo', [0.44, 0.35, -0.165], [-0.44, 0.35, -0.165], [-0.44, 2.2, -0.165], [0.44, 2.2, -0.165]);
  // the sign of the bus lanes, facing the traffic on either side, on its post with a striped foot
  K.frame(4948.6, z + 0.4, 0, 1);
  K.tube('steel', [[0, 0, 0], [0, 5.2, 0]], 0.1, 12, 1, 0.5, true);
  K.tube('jstripe', [[0, 0.12, 0], [0, 0.62, 0]], 0.115, 12, 1);
  K.box('steel', -0.6, 0.7, 3.2, 3.24, -0.05, 0.05, 1, 0.8);
  K.box('steel', -0.6, 0.7, 4.9, 4.94, -0.05, 0.05, 1, 0.8);
  K.card('jbus', -0.66, 0.74, 2.95, 5.05, 0.13);
  K.quad('jbus', [0.74, 2.95, -0.13], [-0.66, 2.95, -0.13], [-0.66, 5.05, -0.13], [0.74, 5.05, -0.13]);
  yield;
}

const word = (s: string, bg: string, fg: string, font: string) => [512, 64, (g, w, h) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, w / 2, h / 2 + 2, w - 20);
}] as [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];

export function pictures(M: PlaceMats) {
  common(M);
  M.add({
    jwhite: [512, 512, (g, w, h) => slabs(g, w, h, 4, 4, '#bdbab3', '#8f8c86', 0.035, 71, 0, 3, 12000)],
    // two bays of four floors... the uprights of each floor stand half a bay off those under it
    jcage: [1024, 1024, (g, w, h) => {
      const r = rand(72), cols = 16, rows = 6, c = w / cols, q = h / rows;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = r(), x = i * c, y = j * q, f = g.createLinearGradient(x, y, x, y + q);
          const [a, b] = k < 0.16 ? ['#58708c', '#39506c'] : k < 0.5 ? ['#2a3c54', '#1b2838'] : ['#182230', '#0f1620'];
          f.addColorStop(0, a);
          f.addColorStop(1, b);
          g.fillStyle = f;
          g.fillRect(x, y, c, q);
        }
        g.fillStyle = '#0c0d0f';
        for (let i = 0; i < cols; i++) {
          const wide = (i * 7 + j * 3) % 5 === 0;
          g.fillRect(i * c + (j % 2 ? c * 0.5 : 0) - 5, j * q, wide ? c * 0.45 : 11, q);
        }
        g.fillRect(0, j * q - 8, w, 16);
        g.fillRect(0, j * q + q * 0.7, w, 7);
      }
    }],
    jblack: [128, 128, (g, w, h) => ((g.fillStyle = '#1b1c1f'), g.fillRect(0, 0, w, h), grain(g, w, h, 1500, 0.6, rand(73)))],
    jbrown: [128, 128, (g, w, h) => ((g.fillStyle = '#3a2a22'), g.fillRect(0, 0, w, h), grain(g, w, h, 1500, 0.6, rand(74)))],
    jslat: [64, 256, (g, w, h) => {
      const r = rand(75);
      g.fillStyle = '#8f7a5b';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 50; i++) ((g.fillStyle = r() < 0.5 ? 'rgba(60,40,20,0.2)' : 'rgba(220,186,130,0.16)'), g.fillRect(r() * w, 0, 1 + r() * 3, h));
    }],
    jcopper: [256, 256, (g, w, h) => {
      g.fillStyle = '#7a5a45';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) ((g.fillStyle = i & 1 ? tint('#7a5a45', 1.1) : tint('#7a5a45', 0.86)), g.fillRect((i * w) / 16, 0, w / 16 - 2, h));
      grain(g, w, h, 5000, 0.6, rand(76));
    }],
    jblue: [512, 512, (g, w, h) => {
      const r = rand(77);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
        const k = 0.84 + r() * 0.3, x = (i * w) / 4, y = (j * h) / 2, f = g.createLinearGradient(0, y, 0, y + h / 2);
        f.addColorStop(0, `rgb(${64 * k},${104 * k},${132 * k})`);
        f.addColorStop(0.7, `rgb(${38 * k},${70 * k},${96 * k})`);
        f.addColorStop(0.72, `rgb(${30 * k},${50 * k},${66 * k})`);
        f.addColorStop(1, `rgb(${34 * k},${56 * k},${74 * k})`);
        g.fillStyle = f;
        g.fillRect(x, y, w / 4, h / 2);
        g.fillStyle = 'rgba(16,24,30,0.9)';
        g.fillRect(x, y, 4, h / 2);
        g.fillRect(x, y + h * 0.355, w / 4, 5);
      }
    }],
    jshop: [512, 512, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#26343f');
      f.addColorStop(0.75, '#2f3a40');
      f.addColorStop(1, '#5c5446');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      const r = rand(78);
      for (let i = 0; i < 60; i++) ((g.fillStyle = `rgba(255,232,190,${0.1 + r() * 0.3})`), g.fillRect(r() * w, h * (0.35 + r() * 0.6), 4 + r() * 26, 2 + r() * 5));
      g.fillStyle = '#0d0f11';
      for (let i = 0; i <= 8; i++) g.fillRect((i * w) / 8 - 2, 0, 4, h);
      for (let j = 0; j < 6; j++) g.fillRect(0, (j * h) / 6 - 2, w, 4);
    }],
    jbus: [320, 480, (g, w, h) => {
      g.fillStyle = '#1f4f9e';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#eef0ee';
      g.strokeStyle = '#eef0ee';
      g.lineWidth = 7;
      g.strokeRect(9, 9, w - 18, h - 18);
      // solid lines either side, the bus and its arrow between
      for (const x of [34, w - 50]) g.fillRect(x, 40, 16, h - 190);
      g.beginPath();
      g.roundRect(82, 60, 156, 92, 14);
      g.fill();
      g.fillStyle = '#1f4f9e';
      for (let i = 0; i < 4; i++) g.fillRect(94 + i * 34, 76, 27, 30);
      for (const x of [112, 206]) (g.beginPath(), g.arc(x, 152, 15, 0, 7), g.fill());
      g.fillStyle = '#eef0ee';
      for (const x of [112, 206]) (g.beginPath(), g.arc(x, 154, 10, 0, 7), g.fill());
      g.beginPath();
      g.moveTo(160, 192);
      g.lineTo(196, 236);
      g.lineTo(172, 236);
      g.lineTo(172, 300);
      g.lineTo(148, 300);
      g.lineTo(148, 236);
      g.lineTo(124, 236);
      g.fill();
      g.textAlign = 'center';
      g.font = '700 54px "Pretendard", "Noto Sans KR", sans-serif';
      g.fillText('중앙차로', w / 2, h - 88);
      g.fillText('버스전용', w / 2, h - 30);
    }],
    jstripe: [128, 64, (g, w, h) => {
      g.fillStyle = '#1a1a1a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d8b228';
      for (let i = -2; i < 6; i++) (g.beginPath(), g.moveTo(i * 32, h), g.lineTo(i * 32 + 16, h), g.lineTo(i * 32 + 48, 0), g.lineTo(i * 32 + 32, 0), g.fill());
    }],
    jinfo: [256, 512, (g, w, h) => {
      g.fillStyle = '#15171c';
      g.fillRect(0, 0, w, h);
      const f = g.createLinearGradient(0, 40, 0, 330);
      f.addColorStop(0, '#24405f');
      f.addColorStop(1, '#7a5a6a');
      g.fillStyle = f;
      g.fillRect(16, 40, w - 32, 300);
      g.fillStyle = '#d9d2c0';
      g.font = '700 30px "Pretendard", sans-serif';
      g.fillText('종각 거리 안내', 30, 90);
      g.font = '500 17px "Pretendard", sans-serif';
      ['느린 저녁 음악회', '매주 금요일 19:00', '종각타워 앞마당'].forEach((s, i) => g.fillText(s, 30, 130 + i * 28));
      g.strokeStyle = '#8fa8b8';
      g.lineWidth = 3;
      for (let i = 0; i < 7; i++) (g.beginPath(), g.moveTo(24, 360 + i * 20), g.lineTo(60 + ((i * 53) % 150), 360 + i * 20), g.stroke());
    }],
    jsign1: word('RICE & SOUP HOUSE', '#e9e6de', '#2c4a34', '700 40px Georgia, serif'),
    jsign2: word('새벽커피', '#e9e6de', '#2a2320', '800 46px "Pretendard", sans-serif'),
    jsign3: word('참한그릇 비빔밥', '#e9e6de', '#6a2f22', '800 42px "Pretendard", sans-serif'),
  }, {
    jwhite: { pict: 'jwhite', snow: true },
    jcage: { pict: 'jcage', rough: 0.25, metal: 0.4, env: 0.8, lit: 0.7 },
    jblack: { pict: 'jblack', rough: 0.45, metal: 0.5, env: 0.6 },
    jbrown: { pict: 'jbrown', rough: 0.6, metal: 0.3 },
    jslat: { pict: 'jslat', rough: 0.7 },
    jcopper: { pict: 'jcopper', rough: 0.5, metal: 0.35 },
    jblue: { pict: 'jblue', rough: 0.08, metal: 0.4, env: 1.2, lit: 0.6 },
    jshop: { pict: 'jshop', rough: 0.08, metal: 0.2, env: 1, lit: 1.4 },
    jbus: { pict: 'jbus', rough: 0.5, lit: 0.5 },
    jstripe: { pict: 'jstripe', rough: 0.6 },
    jinfo: { pict: 'jinfo', rough: 0.25, lit: 1.6 },
    jsign1: { pict: 'jsign1', lit: 1.8 },
    jsign2: { pict: 'jsign2', lit: 1.8 },
    jsign3: { pict: 'jsign3', lit: 1.8 },
  });
}

export const PLACES: Place[] = [
  {
    id: 'jongno-towers', x: 5080, z: -1540, show: 1300,
    *build(K, M) {
      pictures(M);
      yield* black(K, A, 120);
      yield* black(K, B, 120);
      yield* white(K);
    },
    boxes: [5115.8, -1590.5, 0, 17.8, 29.5, 120],
  },
  {
    id: 'jongno-front', x: 4940, z: -1500, show: 1200,
    *build(K, M) {
      pictures(M);
      yield* twins(K);
    },
  },
  {
    id: 'jongno-street', x: 4940, z: -1446, show: 220,
    *build(K, M) {
      pictures(M);
      yield* street(K);
    },
    boxes: [4939.4, -1445.4, 0, 1.0, 0.8, 1.5, 4931.4, -1445.4, 0, 0.5, 0.16, 2.3, 4948.6, -1445.0, 0, 0.12, 0.12, 5],
  },
];
