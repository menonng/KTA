// The shopping blocks on both sides of 용산역's steps (한강대로23길 55), measured in an aerial of 2026-05-27 tied to
// the map and to the drum (docs/districts/yongsan.md): the tall block left of the steps, the lower one right of them with
// the round corner, the glass link over the steps' head, the deck on columns that runs from there over the square to its
// planted concrete tower. The hall, the steps and the drum are the station's own (render/greathall.ts, surfacedrum.ts).
import { Face, type Kit, type V2 } from '../../kit';
import { curtain, dir, hedge, inset, L, louvres, off, plant, poster, railing, rgb, shops, SOOT, STEEL } from './parts';

const A: V2 = [3441.6, 3179.05], B: V2 = [3481.1, 3132.15], C: V2 = [3545.4, 3098.75], E: V2 = [3593.75, 3056.75];
export const uL = dir(A, B), uR = dir(C, E);
/** The fronts' own lines, left end and right end. */
export const LEFT: [V2, V2] = [off(A, uL, -4), off(A, uL, 63.2)], RIGHT: [V2, V2] = [off(C, uR, -2), off(C, uR, 54.5)];
export const TOWER: V2 = [3520.4, 3154.2], CORNER: [number, number, number] = [3588.8, 3048.4, 10];
/** Columns of the deck on the square. */
export const COLUMNS: V2[] = [[3534, 3141.2], [3526, 3134.3], [3510.6, 3143.4], [3502.4, 3136.8]];
const PANEL = L(182, 184, 182, 1.5, 1), WARM = L(181, 178, 169, 1.5, 1), PIER = L(176, 170, 158, 1.4, 0.9), COPE = L(158, 160, 160), BROWN = L(52, 46, 42), BLUE = rgb(44, 78, 106), NAVY = L(58, 76, 98, 2, 1.2), CONC = L(186, 183, 173, 3, 2.6);

/** The pillared front at a block's foot: `n` bays, dark fins over the shops, a thick head. */
function arcade(k: Kit, f: Face, u0: number, u1: number, out: number, top: number, n: number, seed: number) {
  const w = (u1 - u0) / n, g = f.part(u0, u1, out), W = u1 - u0, y1 = 5.4;
  f.box('stone', u0, u1, top - 2.1, top, 0, out + 0.25, PIER);
  k.quad('stone', f.at(u0, 0, 0), f.at(u0, 0, out), f.at(u0, top, out), f.at(u0, top, 0), PIER);
  k.quad('stone', f.at(u1, 0, out), f.at(u1, 0, 0), f.at(u1, top, 0), f.at(u1, top, out), PIER);
  for (let i = 0; i <= n; i++) {
    const a = Math.max(0, w * i - 0.55), b = Math.min(W, w * i + 0.55);
    g.box('stone', a, b, 0, top - 2.1, -1.1, 0.2, PIER);
  }
  g.box('metal', 0, W, y1, y1 + 0.9, -1, -0.25, L(66, 62, 58));
  for (let i = 0; i < n; i++) {
    const a = w * i + 0.55, b = w * (i + 1) - 0.55;
    // hanging fins of bronzed metal before the wall
    g.rect('metal', a, b, y1 + 0.9, top - 2.1, -0.85, SOOT);
    for (let j = 0, m = 11; j < m; j++) {
      const u = a + ((b - a) * (j + 0.5)) / m;
      g.box('metal', u - 0.07, u + 0.07, y1 + 0.9, top - 2.1, -0.85, -0.35, BROWN);
    }
    if (i === Math.floor(n / 2) - 1) {
      // the way in: glass doors under a lit head
      g.pane(a, b, 0, y1, -0.8, 0.25);
      g.rect('room', a, b, 0, y1, -0.9, { col: rgb(236, 226, 206), aux: [9, y1, 1] });
      k.detail(() => {
        for (let q = 0; q <= 4; q++) g.box('metal', a + ((b - a) * q) / 4 - 0.05, a + ((b - a) * q) / 4 + 0.05, 0, 3, -0.8, -0.68, STEEL);
        g.box('metal', a, b, 3, 3.5, -0.8, -0.6, STEEL);
      });
    } else shops(k, g, a, b, 0.05, y1, -0.8, ['clothes', 'beauty', 'shoes', 'cafe'], seed + i);
  }
  f.k.cap('conc', [f.xz(u0, 0), f.xz(u1, 0), f.xz(u1, out + 0.2), f.xz(u0, out + 0.2)], top + 0.01, L(140, 138, 130));
}

function left(k: Kit) {
  const f = new Face(k, ...LEFT), W = f.len, D = 22.5, top = 55.7, band = 47.6, r: V2[] = [f.xz(0), f.xz(W), f.xz(W, -D), f.xz(0, -D)];
  // --- the front: large pale panels, hanging clear of the ground at both ends
  const poster0 = [1.6, 10.6, 16.6, 35.4];
  f.wall('metal', 0, W, 14, band, [], PANEL);
  f.wall('metal', 13, W, 7, 14, [], PANEL);
  k.quad('metal', f.at(13, 7, -5), f.at(13, 7, 0), f.at(13, 14, 0), f.at(13, 14, -5), PANEL);
  k.cap('metal', [f.xz(0), f.xz(13), f.xz(13, -6), f.xz(0, -6)], 14, L(70, 72, 74), true);
  k.cap('metal', [f.xz(13), f.xz(W), f.xz(W, -6), f.xz(13, -6)], 7, L(70, 72, 74), true);
  // the dark storeys under it: bands of black louvres and glass
  f.rect('metal', 5, W, 0, 14, -4, L(38, 40, 43, 0, 0));
  new Face(k, f.xz(5, -D), f.xz(5, -4)).rect('conc', 0, D - 4, 0, 14, 0, L(120, 120, 116, 3, 2.4));
  k.cap('conc', [f.xz(0), f.xz(5.2), f.xz(5.2, -D), f.xz(0, -D)], 13.99, L(70, 72, 74), true);
  for (let y = 1.2; y < 13.8; y += 2.1) f.box('metal', 5, y < 6.5 ? W : 13, y, y + 0.5, -4, -3.2, L(58, 60, 62));
  // a projecting lip, then the upper screen a little behind it with its long slot
  f.box('metal', 0, W, band - 0.35, band, 0, 0.7, COPE);
  const s = { u0: 20.3, u1: 56.4, y0: 48.9, y1: 53.1 };
  f.wall('metal', 0, W, band, top, [s], PANEL, -0.5);
  f.reveal('metal', s, 0.5, COPE, -0.5);
  for (let i = 1; i < 7; i++) f.box('metal', s.u0 + ((s.u1 - s.u0) * i) / 7 - 0.2, s.u0 + ((s.u1 - s.u0) * i) / 7 + 0.2, s.y0, s.y1, -1.1, -0.7, PANEL, true);
  for (const y of [49.9, 50.9, 51.9]) f.box('metal', s.u0, s.u1, y, y + 0.28, -1, -0.75, L(196, 198, 197), true);
  // the roof yard behind it, blue walls, the cooling towers in two rows
  k.roof('metal', r, top, 7.9, 1, COPE, L(132, 134, 130));
  const inn = [f.xz(1.2, -1.2), f.xz(W - 1.2, -1.2), f.xz(W - 1.2, -D + 1.2), f.xz(1.2, -D + 1.2)];
  for (let i = 0; i < 4; i++) new Face(k, inn[(i + 1) % 4], inn[i]).rect('metal', 0, Math.hypot(inn[(i + 1) % 4][0] - inn[i][0], inn[(i + 1) % 4][1] - inn[i][1]), 47.8, 55, 0.05, NAVY);
  for (let i = 0; i < 11; i++) for (const d of [8, 13]) {
    const [x, z] = f.xz(23 + i * 3.3, -d);
    k.tube('metal', x, z, 1.35, 48, 52.2, L(200, 201, 198), 14);
    k.detail(() => k.tube('metal', x, z, 1.05, 52.2, 52.9, L(120, 122, 122), 14));
  }
  plant(k, [f.xz(3, -9), f.xz(19, -9), f.xz(19, -20), f.xz(3, -20)], 47.9, 41, 7);
  plant(k, [f.xz(23, -15.4), f.xz(62, -15.4), f.xz(62, -21), f.xz(23, -21)], 47.9, 42, 10);
  // the name box on the corner
  const b = f.part(1.3, 19.3, -0.4), bw = b.len, slate = L(58, 64, 70, 3, 1.6);
  b.box('metal', 0, bw, top, 67.2, -6.2, 0, slate, true);
  k.detail(() => {
    for (let i = 0; i < 14; i++) b.box('metal', 0.4 + (i * (bw - 0.8)) / 14, 0.4 + ((i + 0.55) * (bw - 0.8)) / 14, 67.2, 67.9, -5.8, -0.4, L(150, 152, 152));
  });
  b.letters('yongsan_rail', bw / 2, 61.9, 3.3, { col: rgb(226, 228, 228), d: 0.06, t: 0.35, day: 0.14, night: 1.1 });
  b.letters('yongsan_mall', bw / 2, 57.4, 2.8, { col: rgb(226, 228, 228), d: 0.06, t: 0.35, day: 0.14, night: 1.1 });
  const side = new Face(k, b.xz(bw, 0), b.xz(bw, -6.2));
  side.letters('yongsan_rp', 3.1, 60, 3, { col: rgb(196, 62, 52), t: 0.2, day: 0.12 });
  // letters, bars, the poster
  f.letters('yongsan_rpdc', 9, 44.4, 2.6, { col: rgb(222, 224, 224), side: rgb(120, 122, 122), d: 0.08, t: 0.3, day: 0.1, night: 0.9 });
  f.box('metal', 51.5, 58.2, 41.9, 44.9, 0, 0.45, L(36, 37, 40));
  f.box('metal', 58.2, 64.6, 41.9, 44.9, 0, 0.45, L(170, 44, 42));
  f.letters('yongsan_duty1', 50.7, 42.5, 1.6, { col: rgb(44, 46, 50), align: 'right', t: 0.25, day: 0, night: 0.9 });
  f.letters('yongsan_duty2', 54.85, 42.6, 1.6, { col: rgb(226, 226, 224), d: 0.46, t: 0.12, day: 0.12 });
  f.letters('yongsan_duty3', 61.4, 42.6, 1.6, { col: rgb(226, 226, 224), d: 0.46, t: 0.12, day: 0.12 });
  for (const y of [36.4, 30.3, 24.6]) f.box('metal', 33, 56.6, y - 0.22, y + 0.22, 0, 0.55, L(150, 150, 146));
  f.wire('metal', [[14.5, 21, 0.06], [14.5, 37, 0.06], [30, 37, 0.06]], 0.12, L(140, 142, 142));
  poster(f, 'yongsan_fair', poster0[0], poster0[1], poster0[2], poster0[3], 0.35);
  arcade(k, f, 13.2, 57.2, 5.2, 18.2, 8, 310);
  // --- its other sides
  for (const [i, y0] of [[0, 14], [2, 0]] as const) {
    const g = i === 0 ? new Face(k, r[3], r[0]) : new Face(k, r[1], r[2]);
    g.rect('metal', 0, g.len, i ? 7 : y0, top, 0, PANEL);
    g.box('metal', 0, g.len, band - 0.35, band, 0, 0.5, COPE);
    if (i) {
      // beside the steps: glass at street level, the slats of the escalator hall over it
      g.rect('metal', 0, g.len, 0, 7, -1, L(38, 40, 43));
      louvres(g, 3, 19, 20, 23, 0.02, 0.6, L(168, 170, 168), 4);
      louvres(g, 3, 19, 30, 33, 0.02, 0.6, L(168, 170, 168), 4);
    } else for (const y of [16, 20.5, 25, 29.5, 34]) louvres(g, 9, g.len - 1.5, y, y + 1.9, 0.02, 0.5, L(150, 152, 150), 3);
  }
  new Face(k, r[2], r[3]).rect('metal', 0, W, 0, top, 0, PANEL);
  // the lower part behind, up to the halls over the tracks
  const back: V2[] = [r[3], r[2], [3466.6, 3106.9], [3415.2, 3154.2]];
  k.block('metal', back, 0, 40, WARM, false, L(126, 128, 122));
}

function right(k: Kit) {
  const f = new Face(k, ...RIGHT), W = f.len, D = 20, top = 41.5, band = 37.3;
  const r: V2[] = [f.xz(0), f.xz(W), f.xz(W, -D), f.xz(0, -D)];
  f.wall('metal', 0, W, 8.6, band, [], WARM);
  k.cap('metal', [f.xz(0), f.xz(W), f.xz(W, -5), f.xz(0, -5)], 8.6, L(70, 72, 74), true);
  f.rect('metal', 0, W, 0, 8.6, -3, L(38, 40, 43));
  for (const y of [2, 4.2, 6.4]) f.box('metal', 0, 12, y, y + 0.45, -3, -2.4, L(60, 62, 64));
  f.box('metal', 0, W, band - 0.3, band, 0, 0.6, COPE);
  f.rect('metal', 0, W, band, top, -0.4, WARM);
  f.box('metal', 0, W, top - 0.5, top, -0.4, 0.1, L(214, 213, 208));
  k.roof('metal', r, top, 1.2, 0.8, COPE, L(168, 166, 158));
  // the raised frame on the wall, the screen, the names
  for (const [a, b] of [[[27, 29.6], [51, 29.6]], [[51, 29.6], [51, 16.4]]] as const) f.wire('metal', [[a[0], a[1], 0.05], [b[0], b[1], 0.05]], 0.14, L(150, 148, 142));
  f.wire('metal', [[2, 9.5, 0.05], [2, band - 0.5, 0.05]], 0.14, L(150, 148, 142));
  poster(f, 'yongsan_screen', 9.6, 26.4, 19.8, 31, 0.5, { night: 0.5 });
  f.letters('yongsan_stn', 44.6, 38, 2.5, { col: rgb(38, 84, 146), d: -0.3, t: 0.3, day: 0.08, night: 1 });
  f.letters('yongsan_stn_en', 44.6, 36.2, 0.8, { col: rgb(38, 84, 146), d: 0.05, t: 0.12, day: 0.08, night: 1 });
  f.letters('yongsan_czv', 40, 31.4, 2, { col: rgb(188, 42, 40), align: 'left', t: 0.3, day: 0.1 });
  f.letters('yongsan_max', 46.6, 31.4, 1.9, { col: rgb(36, 74, 128), align: 'left', t: 0.3, day: 0.08 });
  arcade(k, f, 12.2, 56.4, 3.9, 15.1, 8, 350);
  // --- between it and the drum: three storeys of louvres, decks standing out under each
  const g = f.part(-11, 0, -2.4), white = L(206, 207, 203, 1.4, 1.2);
  g.rect('metal', 0, 11, 13.6, 38.4, -0.5, white);
  for (let i = 0; i < 3; i++) {
    const y = 15.4 + i * 7.6;
    g.box('metal', -1, 11, y - 1.5, y - 0.5, -0.5, 2.2, white);
    louvres(g, 1.6, 10.2, y + 0.5, y + 5, 0.05, 0.62, L(126, 126, 120), 2);
  }
  g.box('metal', -1, 11, 37.4, 38.5, -0.5, 1.2, white);
  k.block('metal', [g.xz(0, -0.55), g.xz(11, -0.55), g.xz(11, -14), g.xz(0, -14)], 13.6, 38.2, white, true, L(126, 128, 122));
  hedge(k, g.xz(1, -3), g.xz(10, -3), 38.2, 1.5, 88);
  // --- its left side, and what stands behind it: a terrace with trees, then the cinemas over the tracks
  new Face(k, r[3], r[0]).rect('metal', 0, D, 0, top, 0, WARM);
  new Face(k, r[2], r[3]).rect('metal', 0, W, 30, top, 0, WARM);
  const low: V2[] = [r[3], r[2], [3581.5, 3041], [3580.8, 3029.6], [3595, 3015.4], [3585.2, 3005.6], [3519.3, 3066.9]];
  k.block('metal', low, 0, 33, WARM, false, L(150, 148, 140));
  hedge(k, [3534.5, 3079], [3560, 3056], 33, 1.9, 91);
  hedge(k, [3529, 3070], [3548, 3053], 33, 1.6, 92);
  const c: V2[] = [[3518.9, 3067.2], [3579.2, 3012.2], [3493, 2918.2], [3433, 2973]];
  k.block('metal', c, 12.2, 50, WARM, true, L(140, 142, 136));
  for (const q of k.faces(c)) {
    for (const [y0, y1] of [[24, 25.6], [35.4, 37.4], [41.2, 42.2]]) q.box('metal', 0, q.len, y0, y1, 0, 0.1, L(84, 112, 138, 3, 0));
    q.box('metal', -0.2, q.len + 0.2, 49.5, 50.4, 0, 0.3, COPE);
  }
  k.box('metal', 3527, 50, 3042, 6, 6.5, 2.4, 0.735, L(202, 204, 201, 1.5, 1));
  k.box('metal', 3540, 50, 3020, 14, 0.4, 9, 0.735, L(112, 114, 88));
  k.box('metal', 3508, 50, 2990, 12, 0.4, 8, 0.735, L(112, 114, 88));
  plant(k, [[3500, 3040], [3520, 3022], [3480, 2978], [3460, 2996]], 50, 77, 9);
  const sg = new Face(k, off([3527, 3042], uR, -6, 2.45), off([3527, 3042], uR, 6, 2.45));
  sg.letters('yongsan_stn', 6, 52.4, 2.4, { col: rgb(38, 84, 146), t: 0.2, day: 0.08, night: 1 });
  // --- the round corner: blue glass, the painted drum of the big shop below on top
  const [x, z, R] = CORNER, n = 28, ang = (i: number) => (i / n) * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const q = new Face(k, [x + Math.cos(ang(i + 1)) * R, z + Math.sin(ang(i + 1)) * R], [x + Math.cos(ang(i)) * R, z + Math.sin(ang(i)) * R]);
    if (q.n[0] * -uR[1] + q.n[1] * uR[0] < -0.75) continue;
    q.rect('stone', 0, q.len, 0, 0.6, 0, PIER);
    q.glass(0, q.len, 0.6, 5.2, 0, { nu: 1, nv: 2, col: rgb(60, 92, 116), use: 2 });
    for (let s = 0; s < 8; s++) {
      q.rect('metal', 0, q.len, 5.2 + s * 4.5, 5.9 + s * 4.5, 0.12, STEEL);
      q.glass(0, q.len, 5.9 + s * 4.5, 9.7 + s * 4.5, 0, { nu: 2, nv: 2, col: BLUE, use: 0, dark: false });
    }
    q.rect('metal', 0, q.len, 41.2, 43, 0.12, STEEL);
  }
  const Y = L(226, 184, 52, 2.4, 2.4);
  k.tube('metal', x, z, R + 0.7, 43, 53.6, Y, 36);
  k.cap('metal', Array.from({ length: 36 }, (_, i) => [x + Math.cos((i / 36) * Math.PI * 2) * (R + 0.7), z + Math.sin((i / 36) * Math.PI * 2) * (R + 0.7)] as V2), 43, STEEL, true);
  // its name, letter by letter round the drum, to the square and to the avenue
  for (const mid of [1.95, 0.35]) ['yongsan_m1', 'yongsan_m2', 'yongsan_m3'].forEach((id, i) => {
    const a = mid + (1 - i) * 0.5, p: V2 = [x + Math.cos(a) * (R + 0.72), z + Math.sin(a) * (R + 0.72)], t: V2 = [Math.sin(a), -Math.cos(a)];
    new Face(k, off(p, t, -2.4), off(p, t, 2.4)).letters(id, 2.4, 46.2, 4.3, { col: rgb(44, 42, 40), d: 0.1, t: 0.25, day: 0, night: 0.7 });
  });
}

function deck(k: Kit) {
  // --- the glass link over the head of the steps
  const g = new Face(k, [3467.7, 3116.1], [3488.4, 3097.4]), W = g.len;
  g.box('metal', 0, W, 23.2, 24.4, -8, 0.3, STEEL);
  curtain(g, 0, W, 24.4, 45, 0, { storeys: 4, bay: 2.3, glass: BLUE, band: 1.1, bandLook: L(178, 182, 184, 2.3, 0), nv: 2, dark: false });
  k.block('metal', [g.xz(0, -0.05), g.xz(W, -0.05), g.xz(W, -8), g.xz(0, -8)], 24.4, 45, L(170, 172, 170, 1.5, 1), false, L(126, 128, 122));
  g.box('metal', 0, W, 45, 46.1, -0.5, 0.2, STEEL);
  // --- the deck: a rounded edge of steel panels, dark mirrors under it
  const cx = 3515, cz = 3097, r = 28.4, a0 = 1.56, a1 = 2.86, arc: V2[] = Array.from({ length: 11 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 10; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
  const FL: V2 = [3521.2, 3155], FR: V2 = [3536.4, 3142.2], BL: V2 = [3469.6, 3116], ring: V2[] = [FL, FR, ...arc, BL], y0 = 17.9, y1 = 19.9, skin = L(170, 173, 173, 2.4, 0);
  k.cap('metal', ring, y0, L(46, 47, 46, 1.2, 1.2), true);
  k.cap('stone', ring, y1, L(170, 166, 156, 0.6, 0.6));
  const edges: [V2, V2][] = [[BL, FL], [FL, FR], [FR, arc[0]]];
  for (const [a, b] of edges) {
    const f = new Face(k, a, b), P: [number, number][] = [[y0, 0], [y0 + 0.25, 0.6], [y0 + 0.8, 0.95], [y0 + 1.3, 0.9], [y0 + 1.8, 0.5], [y1 + 0.15, 0]];
    for (let i = 0; i + 1 < P.length; i++) k.quad('metal', f.at(-0.4, P[i][0], P[i][1]), f.at(f.len + 0.4, P[i][0], P[i][1]), f.at(f.len + 0.4, P[i + 1][0], P[i + 1][1]), f.at(-0.4, P[i + 1][0], P[i + 1][1]), skin);
    railing(k, [f.xz(0.6, -0.3), f.xz(f.len - 0.3, -0.3)], y1);
  }
  k.detail(() => {
    // lamps in the mirrors
    for (let i = 0; i < 6; i++) for (const o of [0.3, 0.7]) {
      const t = 0.06 + i * 0.15, a: V2 = [FL[0] + (BL[0] - FL[0]) * t, FL[1] + (BL[1] - FL[1]) * t];
      const p: V2 = [a[0] + (FR[0] - FL[0]) * o * (1 - t * 0.35), a[1] + (FR[1] - FL[1]) * o * (1 - t * 0.35)];
      k.box('lamp', p[0], y0 - 0.05, p[1], 0.3, 0.06, 0.3, 0.7, { col: rgb(255, 236, 206) }, true);
    }
  });
  for (const [x, z] of COLUMNS) {
    k.tube('conc', x, z, 0.62, 0, y0, L(200, 200, 194), 18);
    k.tube('metal', x, z, 0.85, y0 - 0.35, y0, STEEL, 18);
  }
  const f = new Face(k, off(BL, dir(BL, FL), 2, -1.6), off(BL, dir(BL, FL), 61, -1.6));
  k.detail(() => f.box('stone', 0, f.len - 6, y1, y1 + 0.55, -1.1, 0, L(150, 146, 136), true));
  hedge(k, f.xz(1, -0.5), f.xz(f.len - 7, -0.5), y1 + 0.5, 1.15, 61, 1.6);
  hedge(k, [cx + Math.cos(1.75) * 30, cz + Math.sin(1.75) * 30], [cx + Math.cos(2.4) * 30, cz + Math.sin(2.4) * 30], y1, 1.5, 62, 2);
  // --- the concrete tower at its corner, planted in rings
  const [x, z] = TOWER;
  k.tube('conc', x, z, 2.75, 0, 17.4, CONC, 26);
  k.tube('conc', x, z, 2.35, 17.4, 29.4, CONC, 26);
  k.tube('metal', x, z, 1.9, 29.4, 29.46, SOOT, 20);
  for (const [i, y] of [5.4, 10.2, 14.6, 20.2].entries()) {
    const R = y > 18 ? 2.35 : 2.75;
    k.tube('conc', x, z, R + 0.4, y - 0.5, y, L(150, 146, 134), 26);
    k.detail(() => {
      for (let j = 0; j < 11; j++) { const a = (j / 11) * Math.PI * 2 + i; k.shrub(x + Math.cos(a) * (R + 0.3), y - 0.25, z + Math.sin(a) * (R + 0.3), 0.24 + ((j * 7 + i) % 5) * 0.1, 700 + i * 20 + j); }
    });
  }
  // --- the frame between the tower and the front columns with a screen hung in it
  const q = new Face(k, off(TOWER, dir(FL, FR), 2.6), [3534, 3141.6]), w = q.len, white = L(206, 207, 204);
  for (let i = 0; i <= 5; i++) q.box('metal', (w * i) / 5 - 0.09, (w * i) / 5 + 0.09, i % 5 ? 7.4 : 0, y0, -0.2, 0, white, true);
  for (let y = 7.4; y < 17; y += 1.9) q.box('metal', 0, w, y, y + 0.16, -0.2, 0, white, true);
  poster(q, 'yongsan_deck', 4.6, w - 0.8, 8.4, 16.4, 0.3, { night: 0.55 });
}

/** What stands on the square: the glass roof over the moving stairs left of the steps, the raised bed before the shops. */
function square(k: Kit) {
  const a: V2 = [3493.8, 3139.6], t = dir(a, [3471.5, 3116.6]), at = (u: number, d: number): V2 => off(a, t, u, d), H = (u: number) => 3.6 + Math.max(0, u - 9) * 0.56, w = 3.1, l = 32;
  for (let u = 0; u < l; u += 3.2) {
    const [p, q, r, s] = [at(u, w), at(u + 3.2, w), at(u + 3.2, -w), at(u, -w)], [y0, y1] = [H(u), H(u + 3.2)];
    k.quad('pane', [p[0], y0, p[1]], [q[0], y1, q[1]], [r[0], y1, r[1]], [s[0], y0, s[1]], { col: [1, 1, 1], aux: [0.3, 1.2, 0] });
    k.quad('pane', [s[0], y0, s[1]], [r[0], y1, r[1]], [q[0], y1, q[1]], [p[0], y0, p[1]], { col: [1, 1, 1], aux: [0.3, 1.2, 0] });
    for (const [m, n] of [[p, q], [s, r]] as const) {
      k.bar('metal', [m[0], y0, m[1]], [n[0], y1, n[1]], 0.16, 0.24, STEEL);
      k.detail(() => k.bar('metal', [m[0], Math.max(0, y0 - 3.6), m[1]], [m[0], y0, m[1]], 0.12, 0.12, STEEL));
      // the solid flank of the climb
      if (u > 8) k.quad('metal', [m[0], 0, m[1]], [n[0], 0, n[1]], [n[0], y1 - 2.6, n[1]], [m[0], y0 - 2.6, m[1]], L(176, 178, 176, 1.6, 1.2)), k.quad('metal', [n[0], 0, n[1]], [m[0], 0, m[1]], [m[0], y0 - 2.6, m[1]], [n[0], y1 - 2.6, n[1]], L(176, 178, 176, 1.6, 1.2));
    }
    k.bar('metal', [p[0], y0, p[1]], [s[0], y0, s[1]], 0.12, 0.16, STEEL);
  }
  const bed: V2[] = [[3490.5, 3159.2], [3472.3, 3175.9], [3462.3, 3165.05], [3480.5, 3148.1]];
  k.ring('stone', bed, 0, 0.5, L(150, 148, 142, 1.2, 0.5));
  k.roof('stone', bed, 0.5, 0.08, 0.35, L(150, 148, 142), L(98, 104, 70));
  const i = inset(bed, 1);
  for (let j = 0; j < 4; j++) hedge(k, i[j], i[(j + 1) % 4], 0.4, 0.42, 500 + j * 40, 0.9);
}

export function mall(k: Kit) {
  square(k);
  left(k);
  right(k);
  deck(k);
}
