// The red brick memorial on the canal and the hotel tower west of the arcade (docs/districts/jongno.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { L } from './parts';

/**
 * 전태일기념관 (2019): a box of red-brown brick over the map's outline, its south front one deep window with lines of handwriting in
 * white metal hung before the glass, the corner cut with a tall slit in it. Read off a picture square to the front (20.4 m wide) and two
 * from the sides. The writing here is only strokes: nothing of the real letter is copied. Its back is plain brick, unseen.
 */
export function letterHall(k: Kit) {
  const R: V2[] = [[5621.3, -1224.65], [5641.65, -1226.2], [5646, -1231.35], [5645.4, -1236.8], [5639.5, -1236.5], [5637.45, -1246.9], [5635.2, -1249.2], [5621.25, -1248.15], [5620, -1242.6]], H = 21;
  const BR = L(rgb(116, 74, 62)), DK = L(rgb(46, 48, 52)), GL = rgb(58, 66, 74), WH = L(rgb(202, 204, 204));
  for (const f of k.faces(R)) {
    const front = f.n[1] > 0.9 && f.len > 15, cut = f.n[0] > 0.5 && f.n[1] > 0.3 && f.len > 5;
    if (front) {
      const h: Hole = { u0: 3.15, u1: 18.1, y0: 3.3, y1: 18.5 }, g: Hole = { u0: 3.15, u1: 18.1, y0: 0.05, y1: 3.0 };
      f.wall('brick', 0, f.len, 0, H, [h, g], BR);
      // the frame steps in twice
      f.reveal('brick', { u0: h.u0, u1: h.u1, y0: 0, y1: h.y1 }, 0.5, L(shade(BR.col, 0.8)));
      f.box('metal', h.u0, h.u0 + 0.35, 0, h.y1, -1.0, -0.45, DK);
      f.box('metal', h.u1 - 0.35, h.u1, 0, h.y1, -1.0, -0.45, DK);
      f.box('metal', h.u0, h.u1, h.y1 - 0.4, h.y1, -1.0, -0.45, DK);
      f.box('metal', h.u0, h.u1, 2.95, 3.4, -1.0, 0.12, DK);
      f.glass(h.u0 + 0.3, h.u1 - 0.3, 3.4, h.y1 - 0.4, -0.95, { nu: 3, nv: 5, col: GL, line: 0.05, use: 0 });
      // the lines of writing: short strokes that wander along each line
      const r = rng(1970), P = (u: number, y: number): V3 => f.at(u, y, -0.38 + 0.08 * Math.sin(u * 9 + y));
      const stroke = (a: V2, b: V2, w: number) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / l) * w, y = ((b[0] - a[0]) / l) * w;
        k.quad('metal', P(a[0] - x, a[1] - y), P(b[0] - x, b[1] - y), P(b[0] + x, b[1] + y), P(a[0] + x, a[1] + y), WH);
      };
      for (let j = 0; j < 21; j++) {
        const y = 17.55 - j * 0.655, end = j === 20 ? 0.6 : 1;
        for (let u = h.u0 + 0.55 + (j === 20 ? 5.5 : r() * 0.3); u < h.u0 + 0.5 + (h.u1 - h.u0 - 1.1) * (j === 20 ? 1 : end); ) {
          const w = 0.24 + r() * 0.24, t = 0.028 + r() * 0.016, lean = 0.06;
          if (r() < 0.12) { u += 0.22; continue; }
          stroke([u, y + 0.34 + r() * 0.1], [u + w * 0.8, y + 0.36 + r() * 0.1], t);
          stroke([u + w * 0.6, y + 0.38], [u + w * 0.1 + r() * 0.1, y + 0.1 * r()], t);
          if (r() < 0.75) stroke([u + w + lean, y + 0.5], [u + w, y - 0.12 * r()], t);
          if (r() < 0.6) stroke([u + 0.02, y + 0.02 - r() * 0.08], [u + w * 1.1, y + r() * 0.08], t);
          if (r() < 0.4) stroke([u + w, y + 0.25], [u + w + 0.16, y + 0.3], t);
          u += w + 0.1 + r() * 0.1;
        }
      }
      k.detail(() => { for (let u = h.u0 + 1.2; u < h.u1 - 0.5; u += 1.42) f.box('metal', u - 0.012, u + 0.012, 3.4, h.y1 - 0.4, -0.5, -0.47, DK); });
      // the ground floor: clear glass, a café and the hall, planters before it
      fitOut(k, f, g.u0 + 0.35, g.u1 - 0.35, 0.05, 2.95, -0.6, ['books', 'lobby'], 19);
      k.detail(() => {
        for (let i = 1; i < 10; i++) f.box('metal', g.u0 + i * 1.5 - 0.025, g.u0 + i * 1.5 + 0.025, 0.05, 2.95, -0.62, -0.52, DK);
        for (let i = 0; i < 5; i++) {
          f.box('conc', 9.8 + i * 1.35, 11 + i * 1.35, 0, 0.42, 0.05, 0.45, L(rgb(104, 66, 50), 0.3, 0.14));
          const p = f.xz(10.4 + i * 1.35, 0.25);
          k.shrub(p[0], 0.36, p[1], 0.3, 40 + i);
        }
      });
      f.letters('jongno_jeon', 9.2, 2.98, 0.6, { col: rgb(214, 216, 216), d: 0.14, t: 0.08, day: 0.06, night: 1 });
    } else if (cut) {
      const h: Hole = { u0: f.len / 2 - 1.15, u1: f.len / 2 + 1.15, y0: 0.05, y1: 17.6 };
      f.wall('brick', 0, f.len, 0, H, [h], BR);
      f.reveal('brick', h, 0.45, L(shade(BR.col, 0.8)));
      f.glass(h.u0, h.u1, 3, h.y1, -0.45, { nu: 2, nv: 5, col: GL, line: 0.05, use: 0 });
      f.room(h.u0, h.u1, 0.05, 2.9, -0.45, 2.3, 2.9), f.pane(h.u0, h.u1, 0.05, 2.9, -0.44);
      f.box('metal', h.u0, h.u1, 2.9, 3.1, -0.46, -0.3, DK);
      // prints in the slit: plain sheets of grey and sepia
      k.detail(() => {
        const r = rng(7);
        for (let j = 0; j < 11; j++) for (let i = 0; i < 2; i++) if (r() < 0.8) f.box('conc', h.u0 + 0.12 + i * 1.08, h.u0 + 1.02 + i * 1.08, 4 + j * 1.18, 5.0 + j * 1.18, -0.42, -0.4, L(shade(rgb(150, 146, 138), 0.55 + r() * 0.55)));
      });
      const c = f.len / 2;
      f.box('metal', c - 1.1, c + 1.1, 18.35, 19.95, 0.02, 0.1, DK);
      f.box('metal', c - 1.0, c + 1.0, 18.45, 19.85, 0.1, 0.12, L(rgb(126, 78, 64)));
      f.letters('jongno_jeon2', c, 18.85, 0.56, { col: rgb(206, 206, 200), d: 0.12, t: 0.05, day: 0.05, night: 0.8 });
    } else {
      const n = f.len > 8 ? Math.floor(f.len / 6) : 0, hs: Hole[] = [];
      for (let s = 0; s < 5; s++) for (let i = 0; i < n; i++) hs.push({ u0: (i + 0.5) * (f.len / n) - 0.6, u1: (i + 0.5) * (f.len / n) + 0.6, y0: 4.6 + s * 3.4, y1: 6.2 + s * 3.4 });
      f.wall('brick', 0, f.len, 0, H, hs, BR);
      for (const h of hs) f.reveal('brick', h, 0.2, BR), f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: GL, line: 0.05, use: 0 });
    }
    f.box('metal', -0.03, f.len + 0.03, H, H + 0.12, -0.35, 0.04, DK);
    f.rect('brick', 0, f.len, H - 1, H, -0.35, BR);
  }
  k.cap('conc', inset(R, 0.3), H - 0.9, L(rgb(134, 134, 128), 1.4, 1.4));
  for (const f of k.faces(inset(R, 0.35))) k.quad('brick', f.at(f.len, H - 0.9, 0), f.at(0, H - 0.9, 0), f.at(0, H, 0), f.at(f.len, H, 0), L(shade(BR.col, 0.8)));
  // on the roof: a screen of blue glass to the west, a dark metal stair head to the east
  const b: V2[] = [[5622.2, -1226.4], [5629.6, -1227], [5629.1, -1233], [5621.8, -1232.4]];
  for (const f of k.faces(b)) f.glass(0, f.len, H - 0.9, H + 1.7, 0, { nu: Math.round(f.len / 0.9), nv: 3, col: rgb(56, 86, 110), line: 0.05, dark: false, use: -1 }), f.box('metal', 0, f.len, H + 2.3, H + 2.36, 0, 0.05, L(rgb(170, 172, 174)));
  k.block('metal', [[5636, -1229.5], [5640.5, -1229.9], [5640, -1236], [5635.6, -1235.6]], H - 0.9, H + 2.3, L(rgb(74, 78, 82), 0.6, 0));
}

/**
 * The hotel tower behind 인사동 (24 storeys, 90.6 m): pale stone and green glass in three steps, a bowed bay of glass up the south front
 * with a dark cleft in its head, a lattice mast over it. The plan is the map's; steps and storeys are read off pictures from the south and the
 * south-east (2010 to 2024) scaled by the map's height, to about 2 m. The north side was not seen: it repeats the flanks.
 */
export function mastTower(k: Kit) {
  const R: V2[] = [[5442.3, -1716.7], [5448.5, -1717.4], [5466.15, -1716.6], [5472.85, -1716.4], [5472.55, -1730.2], [5477.6, -1730.3], [5477.9, -1748.7], [5476.2, -1757.7], [5473, -1767.25], [5452.7, -1757.85], [5452.75, -1756.1], [5443.05, -1756.35]];
  const M: V2[] = [[5444.8, -1718.2], [5470.4, -1717.6], [5470.2, -1732], [5474, -1732], [5473.6, -1752], [5454, -1752], [5445.4, -1752.6]], C: V2[] = [[5447, -1719.6], [5468.2, -1719.2], [5468, -1744], [5447.4, -1744.4]];
  const ST = rgb(204, 186, 166), GR = rgb(112, 134, 130), fh = 3.42, y0 = 8.6;
  /** Stone frames round groups of three panes. */
  const grid = (f: Face, a: number, b: number, glassy: boolean) => {
    if (f.len < 2.4) return void f.wall('stone', 0, f.len, a, b, [], L(ST, 1.1, fh / 2));
    const n = Math.max(1, Math.round(f.len / 3.9)), w = f.len / n, p = glassy ? 0.3 : 0.55, hs: Hole[] = [];
    for (let y = a; y < b - 1; y += fh) for (let i = 0; i < n; i++) hs.push({ u0: i * w + p, u1: (i + 1) * w - p, y0: y + (glassy ? 0.25 : 0.95), y1: Math.min(b - 0.3, y + fh - (glassy ? 0.1 : 0.45)) });
    f.wall('stone', 0, f.len, a, b, hs, L(ST, 1.1, fh / 2));
    for (const h of hs) f.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 3, nv: 1, col: GR, line: 0.07, dark: false, use: 1 });
    k.detail(() => {
      for (const h of hs) f.box('metal', h.u0, h.u1, h.y0 - 0.06, h.y0, -0.12, 0.06, L(rgb(178, 176, 168)));
      for (let y = a + fh; y < b; y += fh * 4) f.box('stone', 0, f.len, y - 0.1, y + 0.1, 0, 0.1, L(shade(ST, 0.93)));
    });
  };
  const H1 = y0 + fh * 14, H2 = y0 + fh * 20, H3 = y0 + fh * 22.4, south = (f: Face) => f.n[1] > 0.9;
  // (each step's south front leaves its middle to the bay)
  const step = (ring: V2[], a: number, b: number, glassy: boolean) => {
    for (const f of k.faces(ring)) {
      if (!(south(f) && f.len > 15)) { grid(f, a, b, glassy); continue; }
      const u = (x: number) => (x - f.a[0]) / f.t[0], p = u(5450), q = u(5465.4);
      if (p > 0.5) grid(f.part(0, p), a, b, true), grid(f.part(q, f.len), a, b, true);
    }
    k.cap('conc', ring, b, L(rgb(150, 146, 136), 1.4, 1.4));
    for (const f of k.faces(ring)) f.box('stone', 0, f.len, b - 0.2, b + 0.9, -0.3, 0.12, L(ST, 1.1, 0));
  };
  step(R, y0, H1, false);
  step(M, H1, H2, true);
  step(C, H2, H3, true);
  // the bay: a shallow bow, a sheet of glass for each storey with a dark band at the floor; the top eight storeys cleft down the middle
  const bow = (t: number, d = 0): V2 => [5450 + 15.4 * t, -1717.4 + 1.9 * (1 - (2 * t - 1) ** 2) + d], N = 12;
  for (let s = 0; s < 23; s++) for (let i = 0; i < N; i++) {
    const y = y0 + s * fh, top = Math.min(H3 + 2.6, y + fh), cleft = s >= 14 && (i === 5 || i === 6);
    const [a, b] = [bow(i / N), bow((i + 1) / N)];
    if (cleft) {
      const c = bow(0.5, -2.6), [e, g] = i === 5 ? [a, c] : [c, b];
k.quad('metal', [e[0], y, e[1]], [g[0], y, g[1]], [g[0], top, g[1]], [e[0], top, e[1]], L(rgb(34, 42, 42), 0, fh));
      continue;
    }
    k.quad('glass', [a[0], y + 0.5, a[1]], [b[0], y + 0.5, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], { col: GR, aux: [0.05, 0.03, 1] }, [[i * 2 + 200, s], [i * 2 + 202, s], [i * 2 + 202, s + 1], [i * 2 + 200, s + 1]]);
    k.quad('metal', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.5, b[1]], [a[0], y + 0.5, a[1]], L(rgb(92, 104, 102)));
  }
  const rimB = Array.from({ length: N + 1 }, (_, i) => bow(i / N)), back: V2[] = [[5465.4, -1722], [5450, -1722]];
  k.block('metal', [...rimB, ...back], H3 + 2.6, H3 + 3, L(rgb(196, 198, 194)));
  for (const f of [new Face(k, [5450, -1722], [5450, -1717.4]), new Face(k, [5465.4, -1717.4], [5465.4, -1722])]) f.glass(0, f.len, H2, H3 + 2.6, 0, { nu: 2, nv: 3, col: GR, line: 0.05, dark: false, use: 1 });
  // the crown: a curved blade of white metal over the core, letters on it, the mast
  for (const f of k.faces(inset(C, 0.6))) f.box('metal', 0, f.len, H3 + 0.9, H3 + 2.8, -0.3, 0, L(rgb(170, 184, 180), 1.5, 0));
  k.cap('conc', inset(C, 0.7), H3 + 2.2, L(rgb(140, 140, 134), 1.4, 1.4));
  const n0 = new Face(k, bow(0.02, 0.35), bow(0.42, 0.7)), n1 = new Face(k, bow(0.58, 0.7), bow(0.98, 0.35));
  n0.letters('jongno_soyo', n0.len / 2, H3 + 2.9, 1.7, { col: rgb(206, 208, 206), d: 0, t: 0.18, day: 0.06, night: 1, fit: 5.8 });
  n1.letters('jongno_suites', n1.len / 2, H3 + 2.9, 1.5, { col: rgb(206, 208, 206), d: 0, t: 0.18, day: 0.06, night: 1, fit: 5.8 });
  const mx = 5457.7, mz = -1722.5, mb = H3 + 2.2, WT = L(rgb(188, 190, 190)), q = (r: number, y: number, i: number): V3 => [mx + (i % 4 === 0 || i % 4 === 3 ? -r : r), y, mz + (i % 4 < 2 ? -r : r)];
  for (let j = 0; j < 5; j++) {
    const a = mb + j * 1.7, b = a + 1.7, ra = 1.7 - j * 0.12, rb = ra - 0.12;
    for (let i = 0; i < 4; i++) {
      k.bar('metal', q(ra, a, i), q(rb, b, i), 0.16, 0.16, WT);
      k.bar('metal', q(rb, b, i), q(rb, b, i + 1), 0.1, 0.1, WT);
      k.detail(() => (k.bar('metal', q(ra, a, i), q(rb, b, i + 1), 0.08, 0.08, WT), k.bar('metal', q(ra, a, i + 1), q(rb, b, i), 0.08, 0.08, WT)));
    }
  }
  for (let i = 0; i < 4; i++) k.bar('metal', q(1.1, mb + 8.5, i), [mx, mb + 12, mz], 0.1, 0.1, WT);
  k.bar('metal', [mx, mb + 11, mz], [mx, mb + 18, mz], 0.14, 0.14, WT);
  plant(k, [[5450, -1746], [5466, -1746], [5466, -1751], [5450, -1751]], H2, 77);
  // ---- the lower floors: darker stone, tall glass; the hotel's door on the west, a canopy
  for (const f of k.faces(R)) {
    if (f.len < 3) { f.wall('stone', 0, f.len, 0, y0, [], L(shade(ST, 0.86), 1.2, 0.8)); continue; }
    const n = Math.max(1, Math.round(f.len / 5.4)), w = f.len / n, west = f.n[0] < -0.9 && f.len > 30;
    f.wall('stone', 0, f.len, 0, y0, Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.6, u1: (i + 1) * w - 0.6, y0: 0.15, y1: 6.9 })), L(shade(ST, 0.86), 1.2, 0.8));
    for (let i = 0; i < n; i++) {
      const h: Hole = { u0: i * w + 0.6, u1: (i + 1) * w - 0.6, y0: 0.15, y1: 6.9 }, door = west && Math.abs(i - (n >> 1)) < 1;
      f.reveal('stone', h, 0.35, L(shade(ST, 0.7)));
      f.glass(h.u0, h.u1, 3.7, 6.9, -0.33, { nu: 3, nv: 1, col: GR, line: 0.06, dark: false, use: 0 });
      f.box('metal', h.u0, h.u1, 3.35, 3.7, -0.36, -0.1, L(rgb(84, 86, 84)));
      if (door || (south(f) && i < 3)) fitOut(k, f, h.u0, h.u1, 0.15, 3.35, -0.34, door ? ['lobby'] : ['cafe'], 31 + i);
      else f.glass(h.u0, h.u1, 0.15, 3.35, -0.33, { nu: 3, nv: 1, col: shade(GR, 0.7), line: 0.05, dark: false, use: 2 });
      if (door) f.box('metal', h.u0 - 0.8, h.u1 + 0.8, 3.7, 4.0, 0, 3, L(rgb(170, 172, 168), 1.2, 1.2)), f.letters('jongno_soyo', (h.u0 + h.u1) / 2, 4.05, 0.5, { col: rgb(120, 98, 62), d: 2.8, t: 0.06, day: 0.05, night: 1 });
    }
  }
}
