// 영등포·문래·당산·대림: the department store's neighbours: the older block beside it, the old bank before both, and the brick
// office of the cotton mill that stood here (docs/districts/ydp.md).
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { fitOut } from '../../trades';
import { archBand, archWall, banner, DARK, L, lightbox, moulding, PALE, ROOF, run, STEEL, type Arch } from './parts';

/**
 * The older block, 41 m: two shafts of grey stone with a deep slot between, level pale joints every storey, one long banner and a
 * band of light high on the side. Measured on the photograph used for the bank (1 to 4 px).
 */
export function fashionBlock(k: Kit) {
  const A: V2 = [-1722.55, 4441.65], B: V2 = [-1735.1, 4408.95], C: V2 = [-1786.3, 4428.5], D: V2 = [-1775.15, 4457.6], E: V2 = [-1743.5, 4449.6], H = 41.2;
  const st = rgb(146, 146, 146), S = L(st, 1.4, 0.7, 2), f = new Face(k, A, B), side = new Face(k, B, C), line = L(rgb(196, 196, 192));
  const s0 = 13.2, s1 = 17.6;
  // the shafts
  for (const [a, b, h] of [[0, s0, H - 0.3], [s1, f.len, H]] as [number, number, number][]) {
    f.rect('stone', a, b, 6.4, h, 0, S);
    k.detail(() => { for (let y = 6.4; y < h; y += 4.35) f.box('stone', a, b, y - 0.06, y + 0.06, 0, 0.05, line); });
  }
  for (const [u, w] of [[s0, 1], [s1, 0]]) { const q = w ? new Face(k, f.xz(u), f.xz(u, -5)) : new Face(k, f.xz(u, -5), f.xz(u)); q.rect('stone', 0, 5, 0, H - 0.3, 0, S); }
  f.glass(s0, s1, 7.6, H - 2.4, -5, { nu: 4, nv: 18, col: rgb(74, 84, 88), line: 0.05, dark: true, use: 2 });
  k.quad('stone', f.at(s0, H - 2.4, -5), f.at(s1, H - 2.4, -5), f.at(s1, H - 2.4, -4), f.at(s0, H - 2.4, -4), S);
  // the way in under the slot: a black box
  f.box('metal', s0 - 0.6, s1 + 0.6, 3.9, 7.6, -5, 0.9, L(rgb(30, 31, 34)), true);
  f.letters('ydp_dept', (s0 + s1) / 2, 5.5, 0.75, { col: rgb(228, 226, 220), side: rgb(90, 90, 92), d: 0.9, day: 0.14, night: 1.2, fit: 4.4 });
  fitOut(k, f, s0, s1, 0.1, 3.9, -3.5, ['lobby'], 4);
  // shop windows in both shafts
  for (const [a, b, n] of [[1.2, s0 - 1, 3], [s1 + 1, f.len - 1.2, 4]] as [number, number, number][]) {
    const w = (b - a) / n, H1: Hole[] = Array.from({ length: n }, (_, i) => ({ u0: a + i * w + 0.25, u1: a + (i + 1) * w - 0.25, y0: 0.7, y1: 4.7 }));
    f.wall('stone', a - 1.3 < 0 ? 0 : a - 1, b + 1.2 > f.len ? f.len : b + 1, 0, 6.4, H1, S);
    for (const h of H1) f.reveal('stone', h, 0.35, L(shade(st, 0.5))), fitOut(k, f, h.u0, h.u1, h.y0, h.y1, -0.35, ['clothes', 'shoes', 'beauty'], Math.round(h.u0)), f.frame(h, -0.35, 0.09, 0.2, L(rgb(60, 60, 62)));
  }
  banner(f, 'ydp_b3', 22.8, 32.5, 12.3, 28.6, 0.12);
  f.letters('ydp_fash', 6.6, 32.6, 1.25, { col: rgb(222, 222, 218), side: rgb(100, 100, 100), day: 0.14, night: 1.1, fit: 10.4 });
  // the long side, its slot of light, darker courses above
  const slot: Hole = { u0: 12, u1: 30, y0: 29.3, y1: 30.9 };
  side.wall('stone', 0, side.len, 0, H, [slot], S);
  side.reveal('stone', slot, 0.8, L(shade(st, 0.5)));
  side.rect('face', slot.u0, slot.u1, slot.y0, slot.y1, -0.8, { col: rgb(214, 212, 152), aux: [0.2, 1.1, 0] });
  k.detail(() => {
    for (let u = 13.5; u < 30; u += 1.5) side.box('metal', u, u + 0.08, slot.y0, slot.y1, -0.8, -0.5, L(rgb(130, 130, 118)));
    const R = rng(8);
    for (let y = 6.4; y < H; y += 4.35) side.box('stone', 0, side.len, y - 0.06, y + 0.06, 0, 0.05, line);
    for (let i = 0; i < 90; i++) { const y = 7 + Math.floor(R() * 48) * 0.7, u = R() * (side.len - 6), w = 1.4 * (1 + Math.floor(R() * 4)); if (y > H - 1 || (y > 28 && y < 31.6)) continue; side.rect('stone', u, u + w, y, y + 0.68, 0.01, L(shade(st, R() < 0.6 ? 1.16 : 0.86), 1.4, 0.7, 2)); }
  });
  for (const g of run(k, [C, D, E, A])) g.rect('stone', 0, g.len, 0, H, 0, S);
  const ring: V2[] = [A, B, C, D, E];
  k.roof('stone', ring, H, 1.3, 0.6, L(PALE), ROOF);
  plant(k, inset(ring, 7), H - 1.3, 12);
}

/**
 * The old bank: five storeys, 23 m by the photograph (the map has 17). A front of white granite, two broad piers and a beam round a
 * tall screen of bronze glass; three doors between thin posts under it, a glass porch; the sides in buff tile with small windows.
 */
export function oldBank(k: Kit) {
  const A: V2 = [-1734.7, 4399.7], B: V2 = [-1742.4, 4379.5], C: V2 = [-1755.5, 4384.75], D: V2 = [-1751.35, 4406.35], H = 23.2;
  const f = new Face(k, A, B), w = f.len, gr = rgb(190, 189, 184), S = L(gr, 1.3, 0.55, 2), IN = L(shade(gr, 0.6)), bz = L(rgb(92, 78, 62)), buff = rgb(164, 146, 128), T = L(buff, 0.9, 0.9), a = 4.7, b = w - 4.5;
  const mid: Hole = { u0: a, u1: b, y0: 0, y1: 20.8 };
  f.wall('stone', 0, w, 0, H, [mid, { u0: w - 2.4, u1: w - 1.1, y0: 0, y1: 2.5 }], S);
  f.reveal('stone', mid, 1.3, IN);
  f.box('metal', w - 2.4, w - 1.1, 0, 2.5, -0.5, -0.4, L(DARK));
  // three square recesses in the beam
  k.detail(() => { for (let i = 0; i < 3; i++) { const u = a + ((b - a) * (i + 0.5)) / 3; for (const [x0, x1, y0, y1] of [[u - 1.2, u + 1.2, 21.3, 21.4], [u - 1.2, u + 1.2, 22.5, 22.6], [u - 1.25, u - 1.15, 21.3, 22.6], [u + 1.15, u + 1.25, 21.3, 22.6]]) f.box('stone', x0, x1, y0, y1, 0, 0.06, L(shade(gr, 0.7))); } });
  // the bronze screen: eight bays of upright fins, a panel at each floor
  const n = 9, s = (b - a) / n, y0 = 8.4, y1 = 20.8;
  f.box('stone', a, b, y0 - 1.1, y0, -1.3, -0.5, L(rgb(140, 116, 98), 1.4, 0));
  f.box('stone', a, b, y1 - 1.5, y1, -1.3, -0.5, L(rgb(140, 116, 98), 1.4, 0));
  for (let j = 0; j < 4; j++) {
    const y = y0 + j * 2.72;
    f.glass(a, b, y, y + 0.7, -1, { nu: n, nv: 1, col: rgb(74, 62, 48), line: 0.05, dark: true, use: -1 });
    f.glass(a, b, y + 0.7, y + 2.72, -1, { nu: n, nv: 1, col: rgb(64, 60, 50), line: 0.05, dark: true, use: 0 });
  }
  k.detail(() => { for (let i = 0; i <= n; i++) for (const e of i % 3 ? [0] : [-0.13, 0.13]) f.box('metal', a + i * s + e - 0.07, a + i * s + e + 0.07, y0, y1 - 1.5, -1, -0.45, bz); for (let j = 1; j < 4; j++) f.box('metal', a, b, y0 + j * 2.72 - 0.06, y0 + j * 2.72 + 0.06, -1, -0.8, bz); });
  // the ground floor: two posts, tall doors
  for (const i of [1, 2]) { const u = a + ((b - a) * i) / 3; f.box('stone', u - 0.35, u + 0.35, 0, y0 - 1.1, -1.3, -0.45, S); }
  fitOut(k, f, a, b, 0.5, 4.4, -1.4, ['bank'], 6);
  f.glass(a, b, 4.4, y0 - 1.1, -1.38, { nu: 9, nv: 1, col: rgb(62, 58, 50), line: 0.05, dark: true, use: 2 });
  f.box('metal', a, b, 4.3, 4.5, -1.4, -1.2, bz);
  k.detail(() => { for (let i = 0; i <= 9; i++) f.box('metal', a + (i * (b - a)) / 9 - 0.05, a + (i * (b - a)) / 9 + 0.05, 0.4, 7.3, -1.4, -1.25, bz); });
  // steps and the glass porch
  for (let i = 0; i < 3; i++) f.box('stone', a - 0.3 + i * 0.3, b - i * 0.3, 0, 0.17 * (i + 1), -1.5, -0.1 - i * 0.3, L(rgb(176, 175, 170)));
  const pr = f.part(w / 2 - 1.6, w / 2 + 1.6, 0.1);
  for (const q of [pr, new Face(k, pr.xz(0, -1.4), pr.xz(0)), new Face(k, pr.xz(3.2), pr.xz(3.2, -1.4))]) q.pane(0, q.len, 0.5, 3.1, 0, 0.3, 1), q.frame({ u0: 0, u1: q.len, y0: 0.5, y1: 3.1 }, -0.05, 0.09, 0.1, bz, q === pr ? { u: [1.6] } : {});
  pr.box('metal', -0.1, 3.3, 3.1, 3.45, -1.5, 0.15, bz, true);
  lightbox(f, a - 0.2, b + 0.2, 7.35, 8.25, -0.45, -0.3, rgb(52, 74, 104), { night: 0.7 });
  f.letters('ydp_bankold', w / 2, 7.55, 0.5, { col: rgb(232, 232, 228), d: -0.29, t: 0.03, day: 0.14, night: 1.1 });
  // the north side: buff tile, four rows of small windows, white corners
  const wn = (q: Face, us: V2[], floors: number[]) => {
    const Hs: Hole[] = floors.flatMap((y) => us.map(([u, x]) => ({ u0: u, u1: u + x, y0: x < 0.9 ? y + 0.4 : y, y1: y + 1.45 })));
    q.wall('stone', 0, q.len, 0, H - 0.2, Hs, T);
    for (const h of Hs) q.reveal('stone', h, 0.16, L(shade(buff, 0.55))), q.glass(h.u0, h.u1, h.y0, h.y1, -0.16, { nu: 2, nv: 1, col: rgb(60, 66, 70), line: 0.05, dark: true, use: 0 });
  };
  const north = new Face(k, B, C);
  wn(north, [[1.6, 1.5], [3.7, 1.5], [9.2, 0.6], [11.4, 1.4]], [5.2, 9.2, 13.2, 17.2]);
  north.box('stone', -0.02, 1, 0, H, -0.2, 0.12, S), north.box('stone', north.len - 0.9, north.len, 0, H, -0.2, 0.12, S);
  wn(new Face(k, C, D), [[2, 1.5], [6, 1.5], [10, 1.5], [15, 1.5]], [5.2, 9.2, 13.2, 17.2]);
  wn(new Face(k, D, A), [[2, 1.5], [6, 1.5], [11, 1.5]], [5.2, 9.2, 13.2, 17.2]);
  k.roof('stone', [A, B, C, D], H, 1.1, 0.5, S, ROOF);
  // on the roof: a stair head and the round aerial
  k.box('conc', -1747, H - 1.1, 4394, 3.4, 3, 2.6, -0.4, L(rgb(170, 166, 158)), true);
  k.detail(() => {
    const c = f.xz(w - 2, -2.4), y = H + 0.9;
    k.tube('metal', c[0], c[1], 0.12, H - 1.1, y, L(STEEL), 8);
    const q = f.part(w - 3.1, w - 0.9, -2.2), r = Array.from({ length: 16 }, (_, i) => [1.1 + Math.cos(i * 0.3927) * 1.1, y + Math.sin(i * 0.3927) * 1.1] as V2);
    q.plate('metal', r, 0, 0.12, L(rgb(204, 204, 200)));
    q.wire('metal', [[1.1, y, 0.1], [1.1, y, 0.8]], 0.05, L(STEEL));
  });
}

/**
 * The cotton mill's office of 1936: one storey of red brick under a low gable of slate, a band of granite over the windows, two
 * porches with round arches of dressed stone and thick flat lids. The map gives it 13.8 m; the photographs say about 7.
 */
export function millOffice(k: Kit) {
  const A: V2 = [-1845.85, 4468.65], B: V2 = [-1850.05, 4458.15], C: V2 = [-1877.9, 4469.3], D: V2 = [-1873.7, 4479.75];
  const br = rgb(134, 90, 78), BR = L(br), gr = L(rgb(188, 182, 170), 1.2, 0.5), IN = L(shade(br, 0.6)), eave = 4.4, ridge = 7, wd = L(rgb(52, 48, 44)), pane = { nu: 2, nv: 3, col: rgb(66, 76, 74), line: 0.05, dark: true, use: 0 };
  const south = new Face(k, D, A), north = new Face(k, B, C), east = new Face(k, A, B), west = new Face(k, C, D), Z = rng(36);
  const rows = (f: Face, us: V2[], sill = 1.2, head = 3) => {
    const H: Hole[] = us.map(([u, n]) => ({ u0: u, u1: u + n * 1.05, y0: sill, y1: head }));
    f.wall('brick', 0, f.len, 0.5, eave, H, BR);
    f.box('stone', 0, f.len, 0, 0.5, -0.1, 0.05, L(rgb(140, 134, 126), 1.2, 0));
    for (const h of H) {
      const n = Math.round((h.u1 - h.u0) / 1.05);
      f.reveal('brick', h, 0.2, IN);
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { ...pane, nu: n * 2 });
      f.box('stone', h.u0 - 0.3, h.u1 + 0.3, h.y1, h.y1 + 0.24, -0.1, 0.05, gr);
      f.box('stone', h.u0 - 0.1, h.u1 + 0.1, h.y0 - 0.12, h.y0, -0.1, 0.07, gr);
      k.detail(() => f.frame(h, -0.2, 0.07, 0.07, wd, { u: Array.from({ length: n - 1 }, (_, i) => h.u0 + (i + 1) * 1.05), y: [h.y0 + (h.y1 - h.y0) * 0.55] }));
    }
  };
  rows(south, [[2.2, 2], [10.2, 2], [17.2, 2], [26, 2]]);
  rows(north, [[2.5, 2], [7, 2], [11.5, 2], [16, 2], [20.5, 2], [25.5, 2]]);
  for (const f of [east, west]) {
    rows(f, [[f.len * 0.45, 3]]);
    // the gable, its top a little off the middle
    const m = f.len * 0.52;
    f.plate('brick', [[0, eave], [f.len, eave], [m, ridge - 0.12]], -0.2, 0, BR);
    f.box('metal', m - 1.2, m - 0.9, 5, 5.35, 0, 0.02, L(DARK));
    for (const [u0, y0, u1, y1] of [[-0.5, eave - 0.22, m, ridge], [m, ridge, f.len + 0.5, eave - 0.22]]) f.plate('conc', [[u0, y0], [u1, y1], [u1, y1 + 0.26], [u0, y0 + 0.26]], -0.1, 0.42, L(rgb(180, 176, 166)));
  }
  // bare creeper over the end wall
  k.detail(() => {
    for (let i = 0; i < 150; i++) {
      let u = 0.2 + Z() * (west.len - 0.4), y = 0.3;
      const h = 2 + Z() * 3.4;
      if (u > west.len * 0.42 && u < west.len * 0.78 && h > 1) y = Z() < 0.6 ? 3.3 : 0.3;
      const lid = eave + (1 - Math.abs(u / west.len - 0.52) / 0.52) * 2.4, e = Math.min(lid, y === 0.3 && u > west.len * 0.42 && u < west.len * 0.78 ? 1.1 : y + h);
      for (let a = y; a < e; a += 0.55) { const v = u + (Z() - 0.5) * 0.3; west.wire('conc', [[u, a, 0.03], [v, Math.min(e, a + 0.55), 0.03]], 0.028, L(rgb(84, 66, 54))); if (Z() < 0.4) west.wire('conc', [[u, a, 0.03], [u + (Z() - 0.5) * 1.1, Math.min(e, a + 0.3), 0.04]], 0.018, L(rgb(96, 74, 60))); u = v; }
    }
  });
  // the roof in slate, its eaves carried out
  const O = 0.55, m = 0.5, P = (f: Face, u: number, y: number, d: number): V3 => f.at(u, y, d), slate = L(rgb(104, 104, 104), 0.5, 0.22, 2);
  const r0 = east.xz(east.len * (1 - m) - 0, 0.42), r1 = west.xz(west.len * m, 0.42);
  for (const [f, a, b] of [[south, r1, r0], [north, r0, r1]] as [Face, V2, V2][]) {
    k.quad('stone', P(f, -0.42, eave - 0.05, O), P(f, f.len + 0.42, eave - 0.05, O), [b[0], ridge + 0.2, b[1]], [a[0], ridge + 0.2, a[1]], slate);
    k.quad('metal', P(f, f.len + 0.42, eave - 0.05, O), P(f, -0.42, eave - 0.05, O), P(f, -0.42, eave - 0.05, 0), P(f, f.len + 0.42, eave - 0.05, 0), L(rgb(150, 142, 130)));
    k.detail(() => f.box('metal', -0.4, f.len + 0.4, eave - 0.18, eave - 0.04, O - 0.1, O + 0.06, L(rgb(70, 72, 74)), true));
  }
  // the porches (on the map as boxes of their own)
  for (const [p, q] of [[[-1868.55, 4480.3], [-1864.25, 4478.7]], [[-1855.1, 4474.85], [-1850.85, 4473.15]]] as [V2, V2][]) {
    const f = new Face(k, p, q), w = f.len, c = w / 2, a: Arch = { u0: c - 0.85, u1: c + 0.85, y0: 0.32, y1: 2.75, spring: 1.95 }, top = 3.35, D1 = 2.45;
    archWall(k, f, 'brick', 0, w, 0.32, top, [a], BR, 0.4, gr);
    archBand(f, a, 0.24, 0.05, 'stone', gr, 1.6);
    for (const [u, s] of [[0, 1], [w, 0]]) {
      const g = s ? new Face(k, f.xz(u, -D1), f.xz(u)) : new Face(k, f.xz(u), f.xz(u, -D1)), o: Arch = { u0: D1 / 2 - 0.32, u1: D1 / 2 + 0.32, y0: 1.3, y1: 2.3, spring: 1.98 };
      archWall(k, g, 'brick', 0, D1, 0.32, top, [o], BR, 0.3, IN);
      archBand(g, o, 0.12, 0.03, 'stone', gr);
    }
    f.box('stone', -0.1, w + 0.1, 0, 0.32, -D1, 0.12, L(rgb(168, 164, 154), 1.2, 0));
    f.box('stone', c - 1.1, c + 1.1, 0, 0.16, 0.1, 0.5, L(rgb(168, 164, 154)));
    f.rect('conc', 0, w, 0.32, top, -D1 + 0.05, L(rgb(196, 192, 184)));
    f.box('metal', c - 0.5, c + 0.5, 0.32, 2.45, -D1 + 0.05, -D1 + 0.12, wd);
    f.glass(c - 0.36, c + 0.36, 1, 2.3, -D1 + 0.13, { nu: 1, nv: 2, col: rgb(60, 66, 62), line: 0.05, dark: true, use: 0 });
    moulding(f, 0, w, top, [[0.16, 0.12], [0.34, 0.34]], 'stone', gr);
    k.cap('stone', [f.xz(-0.34, 0.34), f.xz(w + 0.34, 0.34), f.xz(w + 0.34, -D1), f.xz(-0.34, -D1)], top + 0.5, gr);
    for (const [u, s] of [[-0.34, 1], [w + 0.34, 0]]) { const g = s ? new Face(k, f.xz(u, -D1), f.xz(u, 0.34)) : new Face(k, f.xz(u, 0.34), f.xz(u, -D1)); g.rect('stone', 0, g.len, top + 0.16, top + 0.5, 0, gr); }
  }
  // clipped hedges along the front and by the gable
  k.detail(() => {
    for (let i = 0; i < 17; i++) { const u = 1.2 + i * 1.75; if ((u > 3.6 && u < 10) || (u > 18.5 && u < 25)) continue; const p = south.xz(u, 1.1); k.shrub(p[0], 0, p[1], 0.7, 70 + i); }
    for (let i = 0; i < 7; i++) { const p = west.xz(0.8 + i * 1.6, 1.3); if (i < 2 || i > 4) k.shrub(p[0], 0, p[1], 0.8, 90 + i); }
  });
}
