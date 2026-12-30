// Three buildings of 양화로 and 홍익로6길 made to measure: the camera of each photograph was worked out from
// the building's own lines (tools/photo/README.md), and every height, bay and depth below was read off
// the photograph with it, in metres. People in the pictures come out at 1.65-1.7 m.
import { Face, inset, rgb, rng, shade, type Hole, type Kit, type Look, type RGB, type V2, type V3 } from './kit';
import { ball, deckOf, disc, guest, I, room, shelves, table } from './indoors';
import { plant } from './station';
import { fitOut } from './trades';

const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
const G = (col: RGB, day = 0.25, night = 1): Look => ({ col, aux: [day, night, 0] });
const BLACK = rgb(24, 24, 26), WHITE = rgb(236, 236, 232), STEEL = rgb(150, 152, 152);

/** A light box: a sheet-metal case with a lit face set in its rim. */
function lightbox(f: Face, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, face: RGB, o: { rim?: RGB; day?: number; night?: number; w?: number } = {}) {
  const rim = o.rim ?? rgb(196, 198, 200), w = o.w ?? 0.035;
  f.box('metal', u0, u1, y0, y1, d0, d1 - 0.02, L(rim));
  f.frame({ u0, u1, y0, y1 }, d1 - 0.02, w, 0.03, L(rim));
  f.rect('face', u0 + w, u1 - w, y0 + w, y1 - w, d1 - 0.012, G(face, o.day ?? 0.2, o.night ?? 0.8));
}

/**
 * 양화로 165: a tower of pinkish granite, one deep window to a floor in each corner, a flat sheet of mirror glass hung between
 * them; at the third floor six deep openings in a stone frame, two bands hung with the clinics' names, and under them a porch two
 * storeys high. Measured on a photograph of the avenue whose camera the neighbours fix (tools/photo/pier.py): storeys 3.98 m,
 * windows 4.6 x 2.7 m set 1 m deep, the glass 7.5 to 19.8 m along a front of 27.3 m.
 */
export function pierTower(k: Kit) {
  const ring: V2[] = [[-161.5, -7.45], [-146.25, 8.65], [-165.65, 26.85], [-184.1, 7.4], [-174.0, -2.1], [-170.75, 1.25]];
  const H = 65, fh = 3.98, y3 = 11.1, st = rgb(158, 144, 137), S = L(st, 1.95, 0.99), IN = L(shade(st, 0.72), 1.95, 0.99), SOFFIT = L(rgb(62, 54, 50)), sill = L(rgb(168, 170, 172)), BAR = L(rgb(150, 152, 152));
  const map = new Face(k, [-165.65, 26.85], [-146.25, 8.65]), over = (27.3 - map.len) / 2, main = map.part(-over, map.len + over);
  /** One of the deep windows: reveals, a dark frame, the glass, a glass rail with a bright bar across its foot. */
  const window = (f: Face, h: Hole, use: 0 | 1 = 1) => {
    f.reveal('stone', h, 1.0, IN);
    f.glass(h.u0 + 0.12, h.u1 - 0.12, h.y0, h.y1 - 0.1, -0.98, { nu: Math.max(2, Math.round((h.u1 - h.u0) / 1.2)), nv: 1, col: rgb(74, 104, 124), line: 0.025, use });
    k.detail(() => {
      f.frame(h, -0.99, 0.12, 0.08, L(rgb(38, 38, 42)));
      f.box('metal', h.u0, h.u1, h.y0 + 0.5, h.y0 + 0.57, -0.86, -0.78, sill, true);
      f.pane(h.u0, h.u1, h.y0, h.y0 + 0.5, -0.82, 0.25, 0.8);
    });
  };
  const rows = Array.from({ length: 13 }, (_, i) => y3 + i * fh);
  for (const f of [main, ...k.faces(ring).filter((q) => q.n[0] * main.n[0] + q.n[1] * main.n[1] < 0.99)]) {
    const front = f === main;
    if (front) {
      for (const [a, w0, w1, b] of [[0, 0.93, 5.48, 6.42], [20.88, 21.82, 26.37, 27.3]]) {
        const holes = rows.map((y) => ({ u0: w0, u1: w1, y0: y, y1: y + 2.72 }));
        f.wall('stone', a, b, 9.45, H, holes, S);
        for (const h of holes) window(f, h);
        // the flank, turned in to the glass, and the stubs of beam that run on behind it
        const e = a === 0 ? b : a, s = a === 0 ? 1 : -1;
        k.quad('stone', ...((s > 0 ? [f.at(e, 9.45, 0), f.at(e, 9.45, -2.2), f.at(e, H, -2.2), f.at(e, H, 0)] : [f.at(e, 9.45, -2.2), f.at(e, 9.45, 0), f.at(e, H, 0), f.at(e, H, -2.2)]) as [V3, V3, V3, V3]), S);
        for (const y of [...rows.slice(1), H + 1.26]) f.box('stone', Math.min(e, e + s * 0.75), Math.max(e, e + s * 0.75), y - 1.26, Math.min(y, H), -2.2, -0.02, S);
        for (const y of rows) f.box('metal', Math.min(e, e + s * 1.2), Math.max(e, e + s * 1.2), y + 0.56, y + 0.7, -2.0, 0.3, BAR);
      }
      f.rect('metal', 6.42, 20.88, 9.45, H, -2.2, L(rgb(24, 24, 27)));
      // the sheet of glass, a bright bar at each floor and a thin joint between
      const g0 = 7.5, g1 = 19.8, gb = 13.6;
      f.glass(g0, g1, gb, 11.66 + 13 * fh, 0.36, { nu: 11, nv: 25, col: rgb(116, 134, 134), line: 0.012, dark: true, use: 1 });
      f.box('metal', g0, g1, 11.66 + 13 * fh, 64, 0, 0.4, L(rgb(120, 122, 120), 1.2, 0), true);
      for (const [u, t] of [[g0, 1], [g1, -1]] as V2[]) k.quad('metal', ...((t > 0 ? [f.at(u, gb, -2), f.at(u, gb, 0.36), f.at(u, 64, 0.36), f.at(u, 64, -2)] : [f.at(u, gb, 0.36), f.at(u, gb, -2), f.at(u, 64, -2), f.at(u, 64, 0.36)]) as [V3, V3, V3, V3]), L(rgb(40, 44, 48), 0, fh));
      for (const y of rows) f.box('metal', g0 - 0.02, g1 + 0.02, y + 0.53, y + 0.67, 0.3, 0.46, BAR);
    } else {
      // the other sides: the same deep windows, a bay to each five metres
      const n = Math.max(1, Math.round(f.len / 6.4)), w = f.len / n, holes: Hole[] = [];
      for (const y of [4.6, 8.3, ...rows]) for (let j = 0; j < n; j++) holes.push({ u0: j * w + 0.85, u1: (j + 1) * w - 0.85, y0: y, y1: y + 2.72 });
      f.wall('stone', 0, f.len, 0, H, f.len > 5 ? holes : [], S);
      if (f.len > 5) for (const h of holes) window(f, h);
    }
  }
  k.roof('stone', [main.xz(0), main.xz(27.3), ...[ring[0], ring[5], ring[4], ring[3]]], H, 1.2, 0.5, S);
  plant(k, inset(ring, 6), H - 1.2, 165);

  // ---- the frame at the foot of the glass, 0.6 m proud: six deep openings, a band over and one under
  const f = main, F0 = 5.3, F1 = 22, D = 0.6;
  const open: Hole[] = [6.39, 9, 11.61, 14.24, 16.84, 19.35].map((u) => ({ u0: u, u1: u + 1.65, y0: 11.1, y1: 13.8 }));
  f.wall('stone', F0, F1, 9.45, 15.1, open, S, D);
  for (const h of open) f.reveal('stone', h, 1.7, L(shade(st, 0.55)), D);
  f.rect('metal', F0, F1, 11, 14, D - 1.72, SOFFIT);
  k.detail(() => { for (const h of open) f.box('metal', h.u0, h.u1, 11.85, 11.91, D - 0.5, D - 0.46, sill, true); });
  for (const [u, s] of [[F0, 1], [F1, -1]] as V2[]) k.quad('stone', ...((s > 0 ? [f.at(u, 0, -0.1), f.at(u, 0, D), f.at(u, 15.1, D), f.at(u, 15.1, -0.1)] : [f.at(u, 0, D), f.at(u, 0, -0.1), f.at(u, 15.1, -0.1), f.at(u, 15.1, D)]) as [V3, V3, V3, V3]), S);
  k.quad('stone', f.at(F0, 15.1, D), f.at(F1, 15.1, D), f.at(F1, 15.1, -2.2), f.at(F0, 15.1, -2.2), S);
  k.quad('stone', f.at(F0, 9.45, -3.4), f.at(F1, 9.45, -3.4), f.at(F1, 9.45, D), f.at(F0, 9.45, D), SOFFIT);
  // the porch: three piers two storeys high, the shops' glass 3 m behind them
  for (const [a, b] of [[F0, 6.66], [13.08, 14.18], [20.65, F1]]) f.box('stone', a, b, 0, 9.45, -1.2, D, S, true);
  f.glass(6.42, 20.88, 5.2, 9.45, -3.2, { nu: 12, nv: 3, col: rgb(78, 92, 96), line: 0.035, use: 2 });
  f.box('metal', 6.42, 20.88, 4.35, 5.2, -3.3, -2.9, L(rgb(46, 44, 46), 1.2, 0));
  for (const [u, s] of [[6.42, 1], [20.88, -1]] as V2[]) k.quad('stone', ...((s > 0 ? [f.at(u, 0, 0), f.at(u, 0, -3.3), f.at(u, 9.45, -3.3), f.at(u, 9.45, 0)] : [f.at(u, 0, -3.3), f.at(u, 0, 0), f.at(u, 9.45, 0), f.at(u, 9.45, -3.3)]) as [V3, V3, V3, V3]), S);
  fitOut(k, f.part(6.42, 20.88, -3.2), 0, 14.46, 0.1, 4.35, 0, ['cafe', 'lobby', 'beauty'], 165);
  f.box('stone', 6.42, 20.88, 0, 0.1, -3.4, D + 0.4, L(rgb(150, 148, 146), 0.9, 0.9));
  // each side of it a shop under a tall window
  for (const [a, b, kind] of [[0, F0, 'clothes'], [F1, 27.3, 'cafe']] as const) {
    const h: Hole = { u0: a + 0.97, u1: b - 0.75, y0: 0.1, y1: 9 };
    if (a > 0) (h.u0 = a + 0.6), (h.u1 = b - 0.97);
    f.wall('stone', a, b, 0, 9.45, [h], S);
    f.reveal('stone', h, 0.9, IN);
    f.glass(h.u0, h.u1, 5.3, 9, -0.85, { nu: 3, nv: 2, col: rgb(84, 100, 106), line: 0.03, use: 2 });
    f.box('metal', h.u0, h.u1, 4.2, 5.3, -0.9, -0.2, L(rgb(30, 31, 34)));
    fitOut(k, f, h.u0, h.u1, 0.1, 4.2, -0.9, [kind], a > 0 ? 166 : 164);
  }
  // ---- the names: white letters on the stone, each over a thin lit line that turns up at its start
  const name = (id: Parameters<Face['letters']>[0], u0: number, u1: number, y: number, d: number, h = 0.56) => {
    f.letters(id, u0 + 0.75, y, h, { col: rgb(244, 244, 242), side: rgb(70, 72, 86), d: d + 0.04, t: 0.12, day: 0.3, night: 1.3, align: 'left', fit: u1 - u0 - 1.15 });
    const w: Look = { col: rgb(246, 246, 244), aux: [0.35, 1.2, 0] };
    k.detail(() => {
      f.box('face', u0, u1, y - 0.13, y - 0.08, d, d + 0.07, w);
      f.box('face', u0, u0 + 0.05, y - 0.13, y + 0.5, d, d + 0.07, w);
      f.box('face', u0, u0 + 0.28, y + 0.45, y + 0.5, d, d + 0.07, w);
    });
  };
  for (const [i, id] of (['clinic', 'eye', 'oriental', 'pilates'] as const).entries()) name(id, F0 + 0.4 + i * 4.07, F0 + 4.1 + i * 4.07, 14.25, D);
  for (const [i, id] of (['dental', 'edu', 'skin', 'steak'] as const).entries()) name(id, F0 + 0.4 + i * 4.07, F0 + 4.1 + i * 4.07, 10.05, D);
  name('sound', 0.9, 5.0, 14.3, 0);
  name('innis', 1.4, 4.2, 9.9, 0, 0.7);
  name('clinic', 22.4, 26.9, 14.2, 0, 0.5);
  name('star', 22.4, 27.0, 10.0, 0, 0.46);
  f.letters('black', 24.3, 4.55, 0.46, { col: rgb(244, 244, 242), d: -0.18, t: 0.05, day: 0.4, night: 1.4 });
  f.letters('shoes', 2.8, 4.5, 0.52, { col: rgb(244, 244, 242), d: -0.18, t: 0.05, day: 0.4, night: 1.4 });
  // the boards that stand out from its left corner, one over the other
  for (const [y0, y1, col, id] of [[12.2, 17.9, rgb(52, 92, 156), 'edu'], [18.4, 24.6, rgb(58, 58, 104), 'dental'], [25.1, 32.4, rgb(26, 24, 48), 'clinic'], [32.9, 39.4, rgb(120, 120, 136), 'oriental']] as const) {
    f.box('metal', -0.42, -0.08, y0, y1, 0.15, 1.35, L(rgb(196, 196, 198)), true);
    for (const s of [new Face(k, f.xz(-0.44, 0.2), f.xz(-0.44, 1.3)), new Face(k, f.xz(-0.06, 1.3), f.xz(-0.06, 0.2))]) {
      s.rect('face', 0, s.len, y0 + 0.06, y1 - 0.06, 0, G(col, 0.2, 0.7));
      s.letters(id, s.len / 2, y1 - 1.15, 0.62, { col: rgb(244, 244, 240), d: 0.004, t: 0.02, day: 0.4, night: 1.3, down: 1.22 });
    }
  }
}

/**
 * 양화로 151: the coffee shop's own building, eight storeys between two stone piers, its glass hidden by one great bill from the
 * fourth floor up, a red band and a screen on the roof. The foot was measured close by (tools/photo/hollys.py), the whole front
 * from a picture across the road (ukdo.py): 17.8 m wide, the glass 1.5 to 15.9 m along it, the bill 9.2 to 30.1 m up, the
 * screen 32.3 to 43 m.
 */
export function coffeeHall(k: Kit) {
  const ring: V2[] = [[-262.0, 116.4], [-273.8, 127.15], [-286.8, 113.1], [-280.9, 108.0], [-284.3, 104.1], [-278.1, 98.7]];
  const map = new Face(k, [-273.8, 127.15], [-262.0, 116.4]), over = (17.8 - map.len) / 2, main = map.part(-over, map.len + over);
  const H = 30.1, base = 12.4, st = rgb(172, 158, 148), S = L(st, 1.35, 0.9), WB = main.len;
  const plaster = rgb(188, 183, 188), dark = rgb(98, 95, 102), tile = rgb(226, 223, 220);
  // the two piers, the glass set back between them
  for (const [a, b, i] of [[0, 1.52, 1], [15.92, WB, -1]] as const) {
    main.box('stone', a, b, 0, H, -4, 0, S);
    const e = i > 0 ? b : a;
    k.detail(() => { for (let j = 1; j < 9; j++) main.box('stone', a, b, 5.3 + j * 3.1, 5.36 + j * 3.1, 0, 0.012, L(shade(st, 0.7))); });
    main.box('stone', Math.min(e, e + i * 0.5), Math.max(e, e + i * 0.5), 5.3, H, -0.5, -0.02, S);
  }
  main.glass(1.5, 15.94, base, H - 0.4, -0.3, { nu: 10, nv: 12, col: rgb(58, 84, 100), line: 0.03, use: 1 });
  for (const f of k.faces(ring)) {
    if (f.n[0] * main.n[0] + f.n[1] * main.n[1] > 0.99) continue;
    const n = Math.max(1, Math.floor(f.len / 4.4)), w = f.len / n, holes: Hole[] = [];
    for (let i = 1; i < 8; i++) for (let j = 0; j < n; j++) holes.push({ u0: j * w + w * 0.24, u1: j * w + w * 0.76, y0: 5.5 + (i - 1) * 3.45, y1: 7.3 + (i - 1) * 3.45 });
    f.wall('stone', 0, f.len, 0, H, holes, L(shade(st, 0.94), 1.35, 0.9));
    for (const h of holes) {
      f.reveal('stone', h, 0.2, L(shade(st, 0.8)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 3, nv: 1, col: rgb(60, 78, 88), line: 0.035, use: 1 });
    }
  }
  k.roof('stone', [...ring.slice(2), main.xz(WB, 0), main.xz(0, 0)], H, 0.9, 0.3, S);
  // the bill on its frame, the red band over it with a block at each end, the screen between
  main.box('metal', 0.42, WB - 0.42, 9.6, H, -0.1, 0.62, L(rgb(70, 72, 76), 2.8, 2.1));
  main.pic('film_wall', 0.46, WB - 0.46, 9.66, H, 0.64, 0.06, 0, 'sign');
  const RB = L(rgb(204, 32, 58));
  main.box('metal', 0.42, WB - 0.42, H, 31.7, -1.2, 0.72, RB, true);
  for (const a of [0.42, WB - 2.3]) main.box('metal', a, a + 1.88, H, 32.35, -1.2, 0.9, RB, true);
  main.box('metal', 1.13, 16.45, 31.7, 42.7, -1.1, -0.05, L(rgb(22, 24, 34), 1.92, 1.1), true);
  main.box('metal', 0.95, 16.63, 42.7, 43, -1.3, 0.5, L(rgb(34, 34, 40)), true);
  main.box('metal', 16.33, 16.45, 31.7, 42.7, -0.1, 0.3, L(rgb(120, 122, 140)), true);
  main.pic('film_sea', 2.6, 15, 32.45, 42.5, -0.03, 1.1, 0, 'sign');
  k.detail(() => {
    // the steel that holds it from behind
    for (const u of [2.2, 6.6, 11, 15.4]) {
      k.bar('metal', main.at(u, H - 0.6, -5.5), main.at(u, 41.6, -1.1), 0.16, 0.16, L(rgb(120, 124, 128)));
      k.bar('metal', main.at(u, H - 0.6, -3.2), main.at(u, 36.4, -1.1), 0.12, 0.12, L(rgb(120, 124, 128)));
    }
  });
  plant(k, inset(ring, 3), H - 0.9, 151);

  // ---- the front, up to the third floor. d = 0 is the face of the plaster frame
  // (measured from a point 4.58 m before its left edge)
  const f = main.part(-4.58, WB + 0.2), E0 = 4.58, len = E0 + WB, U = 6.3; // U: where the frame begins
  const B0 = 6.1, B1 = 20.5;
  // the second floor's glass over the tile band, its floor and what is behind it
  const G2 = -0.25, ys = [5.3, 7.45, 8.55, 10.6, base];
  for (const [a, b] of [[5.1, 7.45], [7.45, 8.55], [8.55, 10.6], [10.6, base]]) f.glass(B0 + 0.4, B1 - 0.4, a, b, G2, { nu: 7, nv: 1, col: rgb(70, 108, 116), line: 0.03, use: 2 });
  k.detail(() => {
    for (let i = 0; i <= 7; i++) f.box('metal', B0 + 0.4 + (13.6 * i) / 7 - 0.035, B0 + 0.4 + (13.6 * i) / 7 + 0.035, 5.3, base, G2, G2 + 0.12, L(rgb(52, 58, 62)));
    for (const y of ys.slice(1)) f.box('metal', B0 + 0.4, B1 - 0.4, y - 0.05, y + 0.05, G2, G2 + 0.12, L(rgb(52, 58, 62)));
    // the dark louvre that hides the slab
    for (let y = 7.55; y < 8.5; y += 0.14) f.box('metal', B0 + 0.4, B1 - 0.4, y, y + 0.05, G2 + 0.02, G2 + 0.1, L(rgb(44, 48, 50)));
  });
  // the band of white tile laid in bond, across the piers too
  f.box('stone', E0, len, 3.92, 5.32, -0.3, 0.53, L(tile, 0.29, 0.092, 2));
  f.box('metal', E0, len, 5.32, 5.36, -0.3, 0.56, L(rgb(120, 120, 122)));
  // its underside, dark, with a warm line of light along the edge
  f.rect('metal', E0, len, 3.86, 3.92, 0.5, L(rgb(58, 54, 54)));
  k.quad('metal', f.at(E0, 3.86, -0.5), f.at(len, 3.86, -0.5), f.at(len, 3.86, 0.5), f.at(E0, 3.86, 0.5), L(rgb(70, 66, 68)));
  f.rect('face', E0 + 0.1, len - 0.1, 3.885, 3.915, 0.545, G(rgb(255, 190, 90), 0.9, 2.2));
  f.box('metal', E0, len, 3.87, 3.89, 0.5, 0.6, L(rgb(64, 60, 60)));
  f.wash(E0 + 0.05, len - 0.05, 3.92, 4.62, 0.545, rgb(255, 176, 74));
  // the piers at the pavement: plaster, a darker foot, forward of the frame
  for (const [a, b] of [[E0, B0], [B1, len]]) {
    f.box('conc', a, b, 0, 0.95, -0.8, 0.5, L(dark));
    f.box('conc', a, b, 0.95, 3.88, -0.8, 0.48, L(plaster));
  }
  // the thick frame round the window
  const W = { u0: U + 0.52, u1: U + 8.46, y0: 0.6, y1: 3.35 }, F1 = U + 8.96;
  f.wall('conc', B0, F1, 0, 3.86, [W], L(plaster));
  f.reveal('conc', W, 0.47, L(shade(plaster, 0.9)));
  k.quad('conc', f.at(F1, 0, 0), f.at(F1, 0, -0.9), f.at(F1, 3.86, -0.9), f.at(F1, 3.86, 0), L(shade(plaster, 0.92)));
  const gd = -0.47, fr = L(rgb(46, 46, 50));
  k.detail(() => f.frame({ ...W }, gd - 0.04, 0.07, 0.1, fr, { u: [U + 2.82, U + 5.2, U + 7.4] }));
  f.pane(W.u0, W.u1, W.y0, W.y1, gd, 0.3, 0.9);
  // the entrance: glass each side of a red doorway, two steps of granite
  const D0 = U + 10.6, D1 = U + 13.0, E1 = B1;
  f.pane(F1, E1, 0.36, 3.86, gd, 0.26, 0.9);
  f.rect('conc', F1, E1, 0, 0.36, gd + 0.03, L(plaster));
  k.detail(() => {
    for (const u of [F1 + 0.04, D0 - 0.12, D1 + 0.12, E1 - 0.05]) f.box('metal', u - 0.04, u + 0.04, 0.36, 3.86, gd - 0.03, gd + 0.09, fr);
    f.box('metal', F1, E1, 3.3, 3.38, gd - 0.03, gd + 0.09, fr);
  });
  const gran = L(rgb(104, 104, 108), 0.9, 0);
  f.box('stone', D0 - 1.2, E1 - 0.02, 0, 0.18, gd, 1.25, gran);
  f.box('stone', D0 - 0.35, E1 - 0.02, 0.18, 0.36, gd, 0.8, gran);
  const red = L(rgb(196, 30, 40)), rd = L(rgb(170, 24, 34));
  f.box('metal', D0, D0 + 0.34, 0.36, 3.2, gd - 0.1, gd + 0.42, red);
  f.box('metal', D1 - 0.34, D1, 0.36, 3.2, gd - 0.1, gd + 0.42, red);
  f.box('metal', D0 + 0.34, D1 - 0.34, 2.9, 3.2, gd - 0.1, gd + 0.42, red);
  k.detail(() => {
    const m = (D0 + D1) / 2;
    for (const [a, b, s] of [[D0 + 0.34, m - 0.01, 1], [m + 0.01, D1 - 0.34, -1]] as const) {
      const h = { u0: a + (s > 0 ? 0.2 : 0.3), u1: b - (s > 0 ? 0.3 : 0.2), y0: 1.25, y1: 2.7 };
      f.wall('metal', a, b, 0.38, 2.9, [h], rd, gd + 0.16);
      f.reveal('metal', h, 0.05, rd, gd + 0.16);
      f.pane(h.u0, h.u1, h.y0, h.y1, gd + 0.13, 0.2);
      // the long steel handles
      const x = s > 0 ? b - 0.13 : a + 0.13;
      f.box('metal', x - 0.02, x + 0.02, 1.0, 2.5, gd + 0.21, gd + 0.25, L(rgb(208, 210, 212)));
      for (const y of [1.15, 2.35]) f.box('metal', x - 0.012, x + 0.012, y, y + 0.03, gd + 0.16, gd + 0.22, L(rgb(180, 182, 184)));
    }
    f.box('lamp', D0 + 0.7, D0 + 0.84, 2.88, 2.9, gd + 0.24, gd + 0.38, L(rgb(255, 236, 200)));
    f.box('lamp', D1 - 0.84, D1 - 0.7, 2.88, 2.9, gd + 0.24, gd + 0.38, L(rgb(255, 236, 200)));
    // the lamps on the plaster, a door bell
    for (const [u, y] of [[U + 0.28, 3.12], [E1 + 0.4, 3.2]] as const) {
      const z = u > E1 ? 0.48 : 0;
      f.box('metal', u - 0.05, u + 0.05, y, y + 0.12, z, z + 0.1, L(BLACK));
      f.box('metal', u - 0.13, u + 0.13, y - 0.06, y + 0.12, z + 0.1, z + 0.3, L(BLACK));
    }
  });

  // the café: a long room, dark, with a lit counter at the back
  const R = rng(77), wood = rgb(96, 66, 44);
  room(k, f, U + 0.3, E1, 0.36, 3.7, gd - 0.05, 8.2, { floor: rgb(92, 78, 66), wall: rgb(96, 72, 58), ceil: rgb(40, 38, 38), lamps: 'spots', lamp: rgb(255, 220, 168) });
  k.detail(() => {
    // the counter with its case of cakes, the menu over it
    f.box('inn', U + 4.6, U + 9.6, 0.36, 1.42, -7.6, -6.8, I(rgb(70, 48, 36), 6));
    f.box('inn', U + 4.6, U + 9.6, 1.42, 1.47, -7.7, -6.7, I(rgb(190, 184, 174), 6));
    f.box('inn', U + 5.0, U + 7.0, 1.0, 1.78, -6.9, -6.66, I(rgb(255, 226, 170), 6, 1.3));
    f.pic('menu', U + 4.8, U + 9.2, 2.15, 3.0, -8.1, 1.3, 8);
    f.rect('inn', U + 4.7, U + 9.3, 3.02, 3.36, -8.1, I(rgb(150, 34, 36), 8, 0.8));
    f.rect('inn', U + 4.8, U + 9.2, 1.5, 2.05, -8.15, I(rgb(255, 206, 120), 8, 0.7));
    for (let i = 0; i < 9; i++) {
      const u = U + 1 + i * 1.45, d = -2.0 - (i % 3) * 1.6;
      k.bar('inn', f.at(u, 3.7, d), f.at(u, 2.75, d), 0.012, 0.012, I(BLACK, 2));
      ball(k, 'inn', f.at(u, 2.68, d), 0.085, I(rgb(255, 206, 130), 2, 3.2), 8);
    }
    // tables, chairs, people
    const seats: [number, number, number][] = [[1.7, -2.0, 0], [3.5, -2.1, 1], [5.6, -2.0, 0], [7.2, -2.2, 1], [2.6, -4.2, 0], [5.0, -4.3, 1], [9.6, -3.2, 0], [12.4, -3.4, 1]];
    for (const [u, d, w] of seats) {
      const [x, , z] = f.at(U + u, 0, d);
      table(k, x, 0.36, z, 0.36, 0.72, w ? wood : rgb(196, 190, 180), -d);
      for (const s of [-1, 1]) {
        const p = f.at(U + u + s * 0.72, 0, d), yaw = Math.atan2(-s * f.t[0], -s * f.t[1]);
        k.box('inn', p[0], 0.78, p[2], 0.2, 0.04, 0.2, yaw, I(rgb(44, 40, 38), -d));
        k.box('inn', p[0] - Math.sin(yaw) * 0.2, 0.82, p[2] - Math.cos(yaw) * 0.2, 0.19, 0.42, 0.02, yaw, I(rgb(44, 40, 38), -d));
        for (const q of [-0.16, 0.16]) k.box('inn', p[0] + q * f.t[0], 0.36, p[2] + q * f.t[1], 0.012, 0.42, 0.012, yaw, I(BLACK, -d));
        if (R() < 0.62) guest(k, p[0], 0.82, p[2], yaw, true, [rgb(222, 220, 214), rgb(60, 66, 80), rgb(150, 130, 112), rgb(36, 36, 40), rgb(120, 140, 156)][Math.floor(R() * 5)], [rgb(26, 22, 20), rgb(48, 34, 26)][Math.floor(R() * 2)], -d);
      }
    }
    // the bench backs along the window, on their steel legs
    for (const [a, b] of [[0.7, 3.2], [3.5, 5.9], [6.1, 7.9]]) {
      f.box('inn', U + a, U + b, 0.98, 1.34, gd - 0.62, gd - 0.5, I(rgb(112, 114, 138), 0.3));
      for (const u of [U + a + 0.04, U + b - 0.04]) f.box('inn', u - 0.015, u + 0.015, 0.36, 1.36, gd - 0.6, gd - 0.56, I(BLACK, 0.3));
    }
    // black screens drawn half down, their bottom rods pale
    for (const [a, b, y] of [[0.6, 2.8, 1.74], [2.86, 5.16, 1.74], [5.24, 7.36, 1.2]] as const) {
      f.rect('inn', U + a, U + b, y, 3.34, gd - 0.14, I(rgb(30, 31, 33), 0.4, 0, 0.7));
      f.box('inn', U + a, U + b, y - 0.025, y, gd - 0.16, gd - 0.12, I(rgb(214, 214, 212), 0.1));
    }
  });
  // its name, white letters with dark sides standing off the tile
  f.letters('cafe', U + 0.79, 4.1, 0.47, { col: rgb(240, 242, 240), side: rgb(40, 42, 44), d: 0.57, t: 0.11, day: 0.3, night: 1.2, align: 'left', track: 0.045 });
  // and its mark: a red cup with three curls of steam
  const c0 = U + 11.6, cup = rgb(204, 28, 38), cs = L(rgb(70, 12, 16));
  f.plate('face', [[c0, 4.42], [c0 + 0.62, 4.42], [c0 + 0.52, 4.1], [c0 + 0.1, 4.1]], 0.57, 0.7, G(cup, 0.2, 1), cs);
  f.plate('face', [[c0 + 0.6, 4.38], [c0 + 0.76, 4.38], [c0 + 0.7, 4.2], [c0 + 0.56, 4.2]], 0.57, 0.68, G(cup, 0.2, 1), cs);
  for (let i = 0; i < 3; i++) f.plate('face', [[c0 + 0.1 + i * 0.17, 4.5], [c0 + 0.18 + i * 0.17, 4.5], [c0 + 0.22 + i * 0.17, 4.64], [c0 + 0.16 + i * 0.17, 4.78], [c0 + 0.1 + i * 0.17, 4.78], [c0 + 0.14 + i * 0.17, 4.64]], 0.57, 0.68, G(cup, 0.2, 1), cs);

  // ---- the bank's light box: white, a teal middle, on three posts
  const b0 = U + 1.92, b1 = U + 13.25, yb = 6.38, yt = 7.25, bd = 0.84, teal = rgb(14, 142, 132);
  lightbox(f, b0, b1, yb, yt, 0.5, bd, rgb(236, 238, 240), { rim: rgb(214, 216, 218), day: 0.16, night: 0.75 });
  f.rect('face', b0 + 2.25, b1 - 1.4, yb + 0.035, yt - 0.035, bd - 0.006, G(teal, 0.2, 0.9));
  f.rect('metal', b1 - 2.86, b1 - 2.83, yb + 0.035, yt - 0.035, bd - 0.002, L(WHITE));
  k.detail(() => {
    for (const u of [b0 + 1.1, b0 + 6.4, b1 - 0.75]) f.box('metal', u - 0.035, u + 0.035, 5.34, yb, 0.42, 0.49, L(rgb(220, 222, 222)));
    f.box('metal', b0, b1, yb + 0.1, yb + 0.16, 0.3, 0.5, L(rgb(90, 92, 94)));
    for (const u of [b0 + 0.6, b0 + 4, b1 - 4, b1 - 0.6]) f.box('metal', u - 0.03, u + 0.03, yb + 0.1, yb + 0.16, G2, 0.4, L(rgb(90, 92, 94)));
  });
  // (a mark of its own: a green leaf over a red dot)
  f.plate('face', [[b0 + 0.75, 6.98], [b0 + 1.55, 7.04], [b0 + 1.2, 6.9], [b0 + 1.14, 6.52], [b0 + 1.04, 6.54], [b0 + 1.08, 6.88]], bd - 0.006, bd + 0.004, G(rgb(20, 150, 116), 0.2, 0.9));
  f.plate('face', Array.from({ length: 12 }, (_, i) => [b0 + 1.12 + 0.07 * Math.cos(i * 0.5236), 7.12 + 0.07 * Math.sin(i * 0.5236)] as V2), bd - 0.006, bd + 0.004, G(rgb(216, 60, 84), 0.2, 0.9));
  const flat = { d: bd - 0.004, t: 0.012, day: 0.4, night: 1.3 };
  const nm = f.letters('bank_en', b0 + 2.6, 6.62, 0.4, { col: WHITE, align: 'left', ...flat });
  f.letters('bank_ko', nm.left + nm.w + 0.14, 6.6, 0.44, { col: WHITE, align: 'left', ...flat });
  f.letters('bank_br', b1 - 3.55, 6.5, 0.18, { col: WHITE, ...flat });
  f.letters('bank_vip', b1 - 2.0, 6.72, 0.17, { col: WHITE, ...flat });
  f.letters('bank_fx', b1 - 0.7, 6.92, 0.13, { col: rgb(60, 110, 104), ...flat });
  for (const [i, c] of [rgb(214, 84, 96), rgb(108, 184, 90), rgb(240, 160, 50), rgb(64, 84, 160)].entries()) f.plate('face', Array.from({ length: 10 }, (_, j) => [b1 - 0.98 + i * 0.19 + 0.07 * Math.cos(j * 0.6283), 6.68 + 0.07 * Math.sin(j * 0.6283)] as V2), bd - 0.006, bd + 0.006, G(c, 0.2, 0.9));

  // ---- the clinics' letters on black rails before the glass
  const rail = (u0: number, u1: number, y: number) => k.detail(() => {
    f.box('metal', u0, u1, y, y + 0.1, 0.36, 0.46, L(BLACK));
    f.box('metal', u0, u1, y + 0.34, y + 0.4, 0.38, 0.44, L(BLACK));
    for (let u = u0 + 0.4; u < u1; u += 2.2) f.box('metal', u - 0.03, u + 0.03, y + 0.02, y + 0.08, G2, 0.38, L(BLACK));
  });
  const chan = { side: rgb(30, 30, 32), d: 0.46, t: 0.13, day: 0.28, night: 1.25, col: rgb(240, 240, 236) };
  const tag = (u0: number, u1: number, y0: number, y1: number, c: RGB) => lightbox(f, u0, u1, y0, y1, 0.4, 0.6, c, { rim: rgb(60, 60, 64), day: 0.15, night: 0.7, w: 0.02 });
  rail(U - 0.1, U + 4.2, 7.66);
  f.letters('edu', U + 0.1, 7.72, 0.5, { ...chan, align: 'left', fit: 2.45 });
  tag(U + 2.7, U + 4.15, 7.7, 7.98, rgb(70, 72, 78));
  f.letters('f5', U + 3.7, 7.76, 0.15, { col: WHITE, d: 0.6, t: 0.01, day: 0.3, night: 1.2 });
  rail(U + 4.4, U + 9.2, 7.58);
  f.letters('dental', U + 5.05, 7.62, 0.52, { ...chan, col: rgb(236, 228, 208), align: 'left', fit: 3.95 });
  f.plate('face', [[U + 4.4, 7.7], [U + 4.56, 7.6], [U + 4.7, 7.7], [U + 4.86, 7.6], [U + 4.92, 8.0], [U + 4.78, 8.14], [U + 4.5, 8.14], [U + 4.36, 8.0]], 0.46, 0.58, G(rgb(60, 110, 200), 0.25, 1.1), L(BLACK));
  rail(U + 10.3, U + 14.9, 7.62);
  f.letters('pilates', U + 11.05, 7.66, 0.56, { ...chan, align: 'left', fit: 3.35 });
  f.wire('face', Array.from({ length: 14 }, (_, i) => [U + 10.66 + 0.26 * Math.cos(i * 0.4488), 7.95 + 0.3 * Math.sin(i * 0.4488), 0.52] as V3), 0.09, G(rgb(240, 240, 236), 0.28, 1.2), true);
  f.letters('f3', U + 14.6, 7.7, 0.26, { ...chan, t: 0.08 });
  rail(U + 4.7, U + 9.8, 8.86);
  f.letters('clinic', U + 5.5, 8.92, 0.64, { ...chan, align: 'left', fit: 3.4 });
  ball(k, 'face', f.at(U + 5.0, 9.24, 0.5), 0.36, G(rgb(176, 84, 160), 0.2, 0.9), 14);
  tag(U + 9.0, U + 10.1, 8.86, 9.3, rgb(224, 160, 206));
  f.letters('clinic8', U + 9.55, 8.98, 0.22, { col: rgb(120, 30, 90), d: 0.6, t: 0.01, day: 0.1, night: 0.3 });
  rail(U + 10.4, U + 14.6, 8.9);
  f.letters('oriental', U + 11.2, 8.94, 0.52, { ...chan, col: rgb(196, 220, 190), align: 'left', fit: 3.3 });
  f.plate('face', [[U + 10.6, 9.0], [U + 10.8, 9.5], [U + 10.92, 9.1], [U + 11.04, 9.4], [U + 11.06, 8.96]], 0.46, 0.58, G(rgb(60, 150, 90), 0.25, 1.1), L(BLACK));
}

/** The mirror-glass tower over a dark hall: the cinema's doors, the way down to the game floor, a pier hung with light boxes; beyond it a shop two floors high. */
export function ilex(k: Kit) {
  const ring: V2[] = [[-316.0, 137.75], [-302.15, 125.95], [-292.65, 120.7], [-279.9, 138.4], [-298.35, 152.15], [-306.7, 150.9]];
  const H = 69.4, mirror = rgb(150, 178, 204), SOF = 5.24, SHOP = 13.0;
  const f = new Face(k, [-298.35, 152.15], [-279.9, 138.4]), len = f.len;
  const lines = [6.9, 9.86];
  while (lines[lines.length - 1] < H - 3.4) lines.push(lines[lines.length - 1] + 1.85);
  for (const g of k.faces(ring)) {
    const c = g.n[0] * f.n[0] + g.n[1] * f.n[1], front = c > 0.95 && g.len > 15;
    if (c < -0.1) g.rect('metal', 0, g.len, 0, H, 0, L(rgb(128, 132, 134), 1.5, 3.9));
    else {
      const nu = Math.max(1, Math.round(g.len / 1.75)), y0 = front ? SOF : 0;
      const ys = [y0, ...lines, H - 1.6];
      for (let i = 0; i + 1 < ys.length; i++) {
        if (front && ys[i + 1] <= 9.9) g.glass(0, SHOP, ys[i], ys[i + 1], 0, { nu: Math.round(SHOP / 1.75), nv: 1, col: mirror, line: 0.02 });
        else g.glass(0, g.len, ys[i], ys[i + 1], 0, { nu, nv: 1, col: mirror, line: 0.02 });
      }
      k.detail(() => {
        for (let i = 0; i <= nu; i++) g.box('metal', (g.len * i) / nu - 0.018, (g.len * i) / nu + 0.018, i * 1.75 > SHOP && front ? 9.86 : y0, H - 1.6, 0, 0.025, L(rgb(38, 44, 52)));
      });
    }
    g.box('metal', 0, g.len, H - 1.6, H, 0, 0.1, L(rgb(120, 128, 134), 1.75, 0));
  }
  k.roof('metal', ring, H, 1.3, 0.3, L(rgb(120, 128, 134)));
  plant(k, inset(ring, 5), H - 1.2, 147);

  // ---- from 35 m up the glass gives way to sheets of pale metal, folded into flat bands that cross one another on the slant,
  // a dark joint along each edge (tools/photo/ilex2.py; u here runs from the corner toward the shop's neighbour)
  const side = k.faces(ring).find((q) => Math.hypot(q.a[0] + 279.9, q.a[1] - 138.4) < 0.1 || Math.hypot(q.b[0] + 279.9, q.b[1] - 138.4) < 0.1 ? Math.abs(q.n[0] * f.n[0] + q.n[1] * f.n[1]) < 0.5 : false)!;
  const FOOT = 35, sheet = L(rgb(182, 189, 198), 3.5, 1.75), joint = L(rgb(84, 92, 104)), band = L(rgb(194, 200, 208));
  const skin = (g: Face, X: (u: number) => number, foot: V2[], bands: [V2, V2, number][], joints: V2[][], dark: V2[][]) => {
    g.plate('metal', [...foot, [g.len, H - 0.4], [0, H - 0.4]].map(([u, y]) => [X(u), y] as V2), 0.02, 0.22, sheet);
    for (const [a, b, w] of bands) {
      const dx = X(b[0]) - X(a[0]), dy = b[1] - a[1], l = Math.hypot(dx, dy), px = (-dy / l) * (w / 2), py = (dx / l) * (w / 2);
      const q: V2[] = [[X(a[0]) + px, a[1] + py], [X(a[0]) - px, a[1] - py], [X(b[0]) - px, b[1] - py], [X(b[0]) + px, b[1] + py]];
      g.plate('metal', q.map(([u, y]) => [Math.min(Math.max(u, 0), g.len), Math.min(y, H - 0.4)] as V2), 0.2, 0.34, band, L(rgb(120, 128, 140)));
    }
    for (const q of dark) g.plate('stone', q.map(([u, y]) => [X(u), y] as V2), 0.2, 0.245, L(rgb(20, 26, 40)));
    for (const q of joints) for (let i = 0; i + 1 < q.length; i++) k.bar('metal', g.at(X(q[i][0]), q[i][1], 0.24), g.at(X(q[i + 1][0]), q[i + 1][1], 0.24), 0.16, 0.05, joint, [g.n[0], 0, g.n[1]]);
  };
  const XF = (u: number) => len - u, atA = Math.hypot(side.a[0] + 279.9, side.a[1] - 138.4) < 0.1, XS = (u: number) => (atA ? u : side.len - u);
  skin(f, XF, [[0, FOOT], [len, FOOT]], [[[15.2, 69], [1.0, 45], 2.0], [[9.8, 35.05], [11.0, 45.6], 1.5]], [
    [[13.9, 68.1], [6.1, 54.1]], [[4.6, 51.6], [3.0, 49.1], [0.4, 45]], [[12.2, 61.5], [7.6, 53.8]], [[4.2, 48.6], [1, 43.8]], [[0.9, 62.1], [5.9, 53.9]], [[0.5, 51.1], [5.4, 53]], [[7.6, 53.8], [16, 56.9]], [[17.1, 57.4], [20, 58.5]],
    [[0.6, 50.1], [3, 49.1]], [[6.8, 52.4], [11.3, 46.6]], [[12.1, 46], [17.9, 43.9], [len, 42]], [[4.2, 48.6], [10.2, 46.3]], [[12.2, 61.5], [17, 57.5]], [[14.9, 67.2], [19.5, 63.5]], [[6.5, 67.3], [11, 62.7]], [[2.7, 66.5], [0.2, 63]], [[17.8, 56.6], [19.9, 54], [len, 51.5]],
    [[10.6, 35.1], [11.9, 45.1]], [[9, 35.3], [10.5, 46.2]],
  ], [[[19.6, 64.6], [16.2, 66.5], [16.2, 65.2], [18.0, 64.2]], [[13.2, 64.9], [13.2, 66.6], [7.9, 66.6], [9.6, 64.9]], [[7.2, 64.9], [4.0, 66.6], [3.0, 66.6], [4.4, 64.9]], [[1.9, 66.6], [1.0, 66.6], [1.1, 65.2]]]);
  f.letters('ilex', XF(9.2), 67.0, 1.3, { col: rgb(44, 74, 150), side: rgb(24, 38, 84), d: 0.24, t: 0.25, day: 0.15, night: 1.1, align: 'left', fit: 7 });
  // the side: its panels run down past the glass along a slant
  skin(side, XS, [[0, FOOT], [4.6, FOOT], [8.4, 29], [14.2, 18.4], [15.9, 15.2], [side.len, 15.2]], [[[17.9, 69], [8.9, 32.2], 1.1], [[0, 52], [17.8, 47], 0.7], [[0.2, 61], [16.4, 41], 0.7], [[11.8, 68.7], [17.6, 45], 0.6], [[0.3, 43], [16.3, 15.6], 0.6], [[1, 49.8], [19, 59], 0.6]], [
    [[0.2, 50.5], [10.3, 46.2]], [[11.9, 45.6], [16.9, 37]], [[16.9, 48.2], [side.len, 38]],
  ], [[[1.8, 64.6], [12.1, 64.6], [13.1, 66.3], [2.8, 66.3]], [[13.9, 64.6], [16.2, 64.6], [16.6, 66.3], [14.2, 66.3]]]);
  side.letters('ilex', XS(atA ? 1.4 : 9), 67.0, 1.2, { col: rgb(44, 74, 150), side: rgb(24, 38, 84), d: 0.24, t: 0.25, day: 0.15, night: 1.1, align: 'left', fit: 7 });

  // ---- the hall under the glass: its ceiling of dark slats 5.24 m up
  const P = (u: number, y: number, d: number): V3 => f.at(u, y, d), plum = rgb(40, 35, 36), soot = rgb(30, 28, 32);
  const HD = -2.2, DEEP = -5.4;
  f.box('metal', 0, len, SOF - 0.1, SOF + 0.04, -0.1, 0.05, L(rgb(70, 74, 80)));
  k.quad('metal', P(0, SOF, DEEP), P(SHOP, SOF, DEEP), P(SHOP, SOF, 0), P(0, SOF, 0), L(soot));
  k.detail(() => {
    for (let d = -0.3; d > DEEP; d -= 0.36) f.box('metal', 2.1, SHOP, SOF - 0.22, SOF - 0.04, d - 0.05, d, L(rgb(44, 40, 44)));
    for (let u = 2.8; u < SHOP; u += 1.9) disc(k, P(u, SOF - 0.23, -1.3), 0.07, I(rgb(255, 236, 206), 9, 4), 8);
  });
  // paving goes on under it
  k.quad('stone', P(5.6, 0.03, 0), P(SHOP, 0.03, 0), P(SHOP + 0.75, 0.03, HD), P(5.6, 0.03, HD), L(rgb(128, 126, 122), 0.6, 0.3));
  k.quad('stone', P(2.1, 0.03, 0), P(5.6, 0.03, 0), P(5.6, 0.03, -0.9), P(2.1, 0.03, -0.9), L(rgb(128, 126, 122), 0.6, 0.3));
  for (let i = 0; i < 9; i++) f.box('conc', 2.9 + i * 0.3, 3.18 + i * 0.3, 0.03, 0.045, -0.75, -0.46, L(rgb(214, 168, 52)));
  // the wall between it and the shop, plum-coloured sheet, splayed
  k.quad('metal', P(SHOP + 0.75, 0, HD), P(SHOP, 0, 0), P(SHOP, SOF, 0), P(SHOP + 0.75, SOF, HD), L(plum, 1.1, 0));
  f.box('metal', SHOP, SHOP + 0.12, 0, SOF, -0.1, 0.02, L(plum));
  f.rect('metal', SHOP, SHOP + 0.8, 0, SOF, -0.12, L(plum));

  // ---- the pier: beige stone tile, its light boxes
  const pd = 0.07, beige = L(rgb(178, 168, 150), 0.62, 0.44), p0 = 0.75, p1 = 2.1;
  f.box('stone', p0, p1, 0, SOF - 0.1, DEEP, pd, beige);
  const box = (u0: number, u1: number, y0: number, y1: number, face: RGB, rim: RGB) => {
    f.box('metal', u0, u1, y0, y1, pd, pd + 0.3, G(rim));
    f.box('face', u0 + 0.01, u1 - 0.01, y0 + 0.01, y1 - 0.01, pd + 0.28, pd + 0.33, G(face, 0.35, 1.1));
  };
  box(0.38, 1.83, 3.6, 4.93, rgb(226, 34, 40), rgb(150, 18, 26));
  // (a game controller, drawn by hand)
  const wh = G(rgb(250, 248, 244), 0.5, 1.6), e = pd + 0.332, cu = 1.1;
  const pad: V2[] = [[-0.36, 4.5], [-0.28, 4.62], [0.28, 4.62], [0.36, 4.5], [0.42, 4.2], [0.3, 4.14], [0.18, 4.28], [-0.18, 4.28], [-0.3, 4.14], [-0.42, 4.2]].map(([u, y]) => [cu + u, y]);
  f.plate('face', pad, e, e + 0.012, wh);
  f.box('face', cu - 0.26, cu - 0.12, 4.42, 4.46, e, e + 0.018, G(rgb(200, 30, 36), 0.3, 1));
  f.box('face', cu - 0.21, cu - 0.17, 4.37, 4.51, e, e + 0.018, G(rgb(200, 30, 36), 0.3, 1));
  for (const [u, y] of [[0.14, 4.4], [0.22, 4.48]]) f.box('face', cu + u, cu + u + 0.06, y, y + 0.06, e, e + 0.018, G(rgb(200, 30, 36), 0.3, 1));
  f.letters('game', cu, 3.72, 0.28, { col: rgb(250, 248, 244), d: e, t: 0.012, day: 0.5, night: 1.6 });
  box(0.44, 1.13, 2.72, 3.42, rgb(20, 146, 208), rgb(20, 60, 140));
  box(1.15, 1.85, 2.72, 3.42, rgb(150, 204, 40), rgb(90, 130, 30));
  f.letters('play', 0.79, 2.98, 0.18, { col: WHITE, d: e, t: 0.01, day: 0.4, night: 1.5 });
  f.plate('face', Array.from({ length: 14 }, (_, i) => [1.5 + 0.15 * Math.cos(i * 0.4488), 3.07 + 0.15 * Math.sin(i * 0.4488)] as V2), e, e + 0.01, wh);
  k.detail(() => {
    f.box('metal', p0 + 0.02, p1 - 0.08, 2.03, 2.46, pd, pd + 0.03, L(rgb(206, 212, 220)));
    f.box('metal', p0 + 0.02, p1 - 0.08, 1.58, 2.0, pd, pd + 0.03, L(rgb(206, 212, 220)));
    f.pic('plate_fin', p0 + 0.04, p1 - 0.1, 2.05, 2.44, pd + 0.033, 0.05, 0, 'sign');
    f.pic('plate_hours', p0 + 0.04, p1 - 0.1, 1.6, 1.98, pd + 0.033, 0.05, 0, 'sign');
    f.box('metal', 1.45, 2.12, 0.86, 1.52, pd, pd + 0.13, L(rgb(196, 190, 156)));
    f.box('metal', 1.47, 1.49, 1.1, 1.3, pd + 0.13, pd + 0.15, L(rgb(120, 116, 100)));
  });

  // ---- the way down: a tiled well (its depth is in the shader), railings, a line of light
  const s0 = 2.1, s1 = 5.6, sd = -0.9;
  const T = L(rgb(188, 180, 168), 0.3, 0.3);
  f.rect('stone', s0, s1, 0, SOF, DEEP, T);
  k.quad('stone', P(s0 + 0.001, 0, sd), P(s0 + 0.001, 0, DEEP), P(s0 + 0.001, SOF, DEEP), P(s0 + 0.001, SOF, sd), T);
  {
    const w = s1 - s0, l = sd - DEEP, n: V3 = [f.n[0], 0, f.n[1]], look: Look = { col: rgb(188, 180, 168), aux: [w, l, 0] };
    k.tri('pit', P(s0, 0.035, sd), P(s1, 0.035, sd), P(s1, 0.035, DEEP), look, [[0, 0], [w, 0], [w, l]], [n, n, n]);
    k.tri('pit', P(s0, 0.035, sd), P(s1, 0.035, DEEP), P(s0, 0.035, DEEP), look, [[0, 0], [w, l], [0, l]], [n, n, n]);
  }
  const redF = G(rgb(226, 30, 34), 0.45, 1.5), redS = rgb(110, 12, 16);
  // on the back wall: the club's own mark
  const mark = (u: number, y: number, h: number, d: number, t: number) => {
    for (let i = 0; i < 3; i++) {
      const y0 = y + h * (0.12 + i * 0.3), a = u + h * (0.3 - i * 0.28), b = u + h * 1.16 + h * 0.2 * (0.12 + i * 0.3);
      f.plate('face', [[a, y0], [b, y0], [b + h * 0.035, y0 + h * 0.17], [a - h * 0.12, y0 + h * 0.17]], d, d + t, redF, L(redS));
    }
    return f.letters('camp_id', u + h * 1.36, y, h, { col: rgb(226, 30, 34), side: redS, d, t, day: 0.45, night: 1.5, align: 'left', lean: 0.1 });
  };
  mark(s0 + 0.5, 3.15, 0.95, DEEP + 0.04, 0.12);
  f.pic('ticker', s0 + 0.02, s1 - 0.02, 2.36, 2.54, DEEP + 0.05, 1.2, 0, 'sign');
  f.box('metal', s0, s1, 2.33, 2.57, DEEP, DEEP + 0.045, L(rgb(120, 20, 24)));
  k.detail(() => {
    const blk = L(rgb(30, 30, 33)), rail = (u: number, hi: number) => {
      const pts = [0, 1, 2, 3].map((i) => i / 3);
      for (const t of pts) k.bar('metal', P(u, 0, sd - 0.05 - t * 3.6), P(u, hi - t * 0.55, sd - 0.05 - t * 3.6), 0.05, 0.05, blk);
      for (const o of [0, 0.45, 0.85]) k.bar('metal', P(u, hi - o, sd - 0.05), P(u, hi - o - 0.55, sd - 3.65), 0.045, 0.06, blk);
    };
    rail(s0 + 0.18, 1.05);
    rail(s1 - 0.12, 1.05);
    // the low wall beside it, clad in dark red glass
    f.box('metal', s1 - 0.02, s1 + 0.16, 0, 0.95, DEEP, sd, L(rgb(60, 20, 36), 0, 0));
  });

  // ---- the lobby's glass front, HD behind the building's face
  const q0 = s1 + 0.16, post = 8.0, q1 = SHOP + 0.75, top = 4.62;
  f.rect('metal', q0, q1, top, SOF, HD, L(soot));
  f.pane(q0, q1, 0.03, top, HD, 0.1, 0.75);
  f.box('metal', post - 0.12, post + 0.2, 0, SOF, HD - 0.1, HD + 0.25, L(rgb(58, 44, 66)));
  const fr = L(rgb(66, 64, 66)), dh = 2.62;
  k.detail(() => {
    f.box('metal', q0, q0 + 0.08, 0, top, HD - 0.04, HD + 0.06, fr);
    f.box('metal', q0, post, dh, dh + 0.07, HD - 0.03, HD + 0.05, fr);
    for (const u of [9.35, 10.3, 11.2, 12.5]) f.box('metal', u - 0.045, u + 0.045, 0, 3.6, HD - 0.05, HD + 0.08, fr);
    f.box('metal', post + 0.2, q1, dh, dh + 0.08, HD - 0.05, HD + 0.08, fr);
    f.box('metal', post + 0.2, q1, 0.03, 0.12, HD - 0.03, HD + 0.05, fr);
    // frosted below the waist, with handles
    for (const [a, b] of [[post + 0.2, 9.3], [9.4, 10.25], [10.35, 11.15], [11.25, 12.45], [12.55, q1]]) {
      f.rect('metal', a, b, 0.12, 1.02, HD - 0.005, L(rgb(160, 162, 158)));
      f.box('metal', b - 0.12, b - 0.08, 0.9, 1.5, HD + 0.04, HD + 0.08, L(rgb(196, 198, 200)));
    }
  });
  // the lobby: white ceiling with round lights, racks hung with strips of colour, an orange floor
  room(k, f, q0, q1 + 0.6, 0.03, 4.55, HD - 0.05, 7.5, { floor: rgb(196, 92, 44), wall: rgb(202, 196, 190), ceil: rgb(214, 212, 206), lamps: 'discs' });
  k.detail(() => {
    const R = rng(147), dl = HD - 3.4;
    for (let u = q0 + 0.2, i = 0; u < q1; u += 0.17, i++) {
      const c = [rgb(255, 232, 214), rgb(255, 150, 150), rgb(255, 214, 190)][i % 3];
      f.box('inn', u, u + 0.07, 3.1 + 0.12 * Math.sin(i * 0.9), 3.9, dl - 0.07, dl, I(c, 3, 2.4));
    }
    f.box('inn', q0, q1, 3.9, 4.02, dl - 0.2, dl + 0.1, I(rgb(60, 52, 50), 3));
    const tone = [rgb(230, 70, 120), rgb(236, 128, 52), rgb(170, 200, 60), rgb(240, 190, 70)];
    for (let i = 0; i < 7; i++) {
      const u = q0 + 0.3 + i * 1.12, c = tone[i % 4];
      for (let j = 0; j < 7; j++) f.rect('inn', u + j * 0.13, u + j * 0.13 + 0.1, 1.85, 2.9, dl - 0.6 - (j % 2) * 0.05, I(shade(c, 0.8 + R() * 0.4), 3.6, 0.7));
      shelves(k, f, u, u + 0.96, 0.1, 1.8, dl - 0.75, 4, 'g_game', 40 + i, rgb(240, 230, 210), 0.9, 4);
    }
    for (const [u, d, c] of [[9.8, -4.4, rgb(60, 60, 70)], [11.9, -5.0, rgb(196, 188, 176)], [6.6, -4.8, rgb(90, 40, 50)], [12.8, -3.7, rgb(40, 40, 44)]] as const) {
      const p = P(u, 0.03, d);
      guest(k, p[0], 0.03, p[2], u, false, c, rgb(28, 24, 22), -d + HD);
    }
  });
  // the cinema's name: seven boxes, a letter each
  const m0 = post + 0.32, mw = (q1 - 0.75 - m0) / 7, vio = rgb(44, 30, 104);
  [...'GIGABOX'].forEach((ch, i) => {
    const a = m0 + i * mw;
    f.box('metal', a + 0.02, a + mw - 0.02, 3.6, 4.52, HD + 0.05, HD + 0.3, L(rgb(40, 28, 84)));
    f.box('face', a + 0.03, a + mw - 0.03, 3.61, 4.51, HD + 0.29, HD + 0.32, G(vio, 0.3, 1));
    f.letters({ t: ch, f: 'slab' }, a + mw / 2, 3.78, 0.56, { col: rgb(244, 242, 236), side: rgb(120, 116, 130), d: HD + 0.32, t: 0.05, day: 0.35, night: 1.4 });
  });
  // the game floor's sign, hung from the slats on rods
  const zd = -0.86, zt = 0.12;
  const z = mark(3.2, 3.98, 0.62, zd, zt);
  const lt = f.letters('camp', z.left + z.w + 0.16, 4.2, 0.4, { col: rgb(232, 36, 36), side: redS, d: zd, t: zt, day: 0.5, night: 1.6, align: 'left' });
  lightbox(f, lt.left - 0.06, lt.left + lt.w + 0.06, 3.94, 4.13, zd - 0.02, zd + zt, rgb(214, 30, 34), { rim: rgb(110, 12, 16), day: 0.4, night: 1.2, w: 0.015 });
  f.pic('camp_sub', lt.left, lt.left + lt.w, 3.96, 4.11, zd + zt + 0.002, 0.8, 0, 'sign');
  k.detail(() => {
    f.box('metal', 3.3, lt.left + lt.w, 4.3, 4.36, zd - 0.08, zd - 0.02, L(BLACK));
    for (const u of [3.9, 5.4, lt.left + lt.w - 0.3]) k.bar('metal', P(u, SOF, zd - 0.05), P(u, 4.3, zd - 0.05), 0.03, 0.03, L(rgb(60, 60, 64)));
  });

  // ---- letters on black cases before the glass, and those stuck behind it higher up
  f.box('metal', 3.05, 7.95, 5.66, 5.94, 0.06, 0.32, L(BLACK));
  const pc = f.letters('pccafe', 3.45, 5.7, 0.36, { col: rgb(232, 40, 44), side: redS, d: 0.32, t: 0.08, day: 0.5, night: 1.5, align: 'left' });
  f.letters('console', pc.left + pc.w + 0.16, 5.7, 0.34, { col: rgb(240, 240, 238), side: rgb(60, 60, 64), d: 0.32, t: 0.08, day: 0.35, night: 1.3, align: 'left' });
  f.box('metal', 8.1, 11.2, 5.62, 5.88, 0.06, 0.32, L(rgb(52, 52, 58)));
  f.letters('ilex', 8.95, 5.72, 0.52, { col: rgb(206, 208, 212), side: rgb(90, 92, 98), d: 0.3, t: 0.1, day: 0.15, night: 1, align: 'left' });
  for (let i = 0; i < 3; i++) f.box('face', 8.3 + i * 0.17, 8.42 + i * 0.17, 5.72, 6.2 + (i === 1 ? 0.16 : 0), 0.3, 0.4, G(rgb(206, 208, 212), 0.15, 1));
  f.letters('never', 7.7, 14.5, 1.0, { col: rgb(240, 246, 248), d: 0.012, t: 0, day: 0.35, night: 1, align: 'left', track: 0.06 });

  // ---- the shop two floors high: clear glass, sticks of light hung in a swag, a rose doorway
  const c0 = SHOP + 0.12, tall = 9.86, col = [rgb(236, 168, 70), rgb(226, 84, 44), rgb(214, 60, 100)];
  f.pane(c0, len, 0.05, tall, 0, 0.14, 0.85);
  f.box('metal', c0, len, 0, 0.1, -0.1, 0.06, L(rgb(50, 52, 56)));
  room(k, f, SHOP + 0.79, len - 0.1, 0.06, tall, -0.06, 7, { floor: rgb(176, 166, 160), wall: rgb(214, 170, 168), ceil: rgb(190, 184, 182), lamps: 'spots' });
  k.detail(() => {
    const n = 5, w = (len - c0) / n, fr2 = L(rgb(56, 60, 66));
    for (let i = 0; i <= n; i++) f.box('metal', c0 + w * i - 0.03, c0 + w * i + 0.03, 0.1, tall, 0, 0.09, fr2);
    for (const y of [3.05, 6.4]) f.box('metal', c0, len, y - 0.035, y + 0.035, 0, 0.09, fr2);
    const m = 46;
    for (let i = 0; i < m; i++) {
      const u = c0 + 0.4 + ((len - c0 - 0.8) * i) / (m - 1), x = Math.abs(i / (m - 1) - 0.5) * 2, y1 = 7.0 + 0.5 * Math.cos(i * 0.5), y0 = 5.4 - 3.2 * x * x + 0.2 * Math.sin(i * 1.7), d = -0.7 - 0.5 * ((i * 7) % 3);
      for (let j = 0; j < 3; j++) f.box('inn', u - 0.035, u + 0.035, y1 - ((y1 - y0) * (j + 1)) / 3, y1 - ((y1 - y0) * j) / 3, d - 0.07, d, I(x > 0.55 && j ? col[1] : col[j], 1, 1.6));
    }
    // upright panels of light at the front, cubes with goods
    for (const [i, c] of [rgb(250, 236, 226), rgb(210, 40, 110), rgb(70, 200, 190), rgb(240, 190, 90)].entries()) f.box('inn', c0 + 0.5 + i * 0.75, c0 + 0.8 + i * 0.75, 0.1, 2.5, -1.1, -1.0, I(c, 1, 1.1));
    for (let i = 0; i < 6; i++) f.box('inn', c0 + 0.6 + i * 1.5, c0 + 1.3 + i * 1.5, 0.06, 0.8 + (i % 2) * 0.25, -3.4, -2.7, I(rgb(230, 224, 222), 3, 0.2));
    shelves(k, f, c0 + 0.4, len - 0.6, 0.3, 2.7, -6.9, 5, 'g_beauty', 19, rgb(250, 226, 220), 0.9, 6);
  });
  // its doorway: a rose box with round corners standing in the glass
  const dc = c0 + 6.1, rose = G(rgb(226, 62, 122), 0.25, 0.8);
  const arch = (r: number, h: number): V2[] => [[dc - r, 0], ...Array.from({ length: 7 }, (_, i) => [dc - r + 0.6 - 0.6 * Math.cos(i * 0.2618), h - 0.6 + 0.6 * Math.sin(i * 0.2618)] as V2), ...Array.from({ length: 7 }, (_, i) => [dc + r - 0.6 + 0.6 * Math.sin(i * 0.2618), h - 0.6 + 0.6 * Math.cos(i * 0.2618)] as V2), [dc + r, 0]];
  const A = arch(1.55, 3.3), Bq = arch(1.25, 3.0);
  for (let i = 0; i + 1 < A.length; i++) {
    k.quad('face', f.at(...A[i], 0.35), f.at(...Bq[i], 0.35), f.at(...Bq[i + 1], 0.35), f.at(...A[i + 1], 0.35), rose);
    k.quad('face', f.at(...A[i], -0.3), f.at(...A[i], 0.35), f.at(...A[i + 1], 0.35), f.at(...A[i + 1], -0.3), rose);
    k.quad('face', f.at(...Bq[i], 0.35), f.at(...Bq[i], -0.3), f.at(...Bq[i + 1], -0.3), f.at(...Bq[i + 1], 0.35), rose);
  }
  f.letters('cosme', dc, 3.5, 0.42, { col: rgb(250, 240, 236), side: rgb(150, 40, 84), d: 0.1, t: 0.1, day: 0.4, night: 1.4 });
}

/** The glass corner of the beauty store: a white cap round clear glass in 1.8 m panes, green rooms behind it, a dark band with the name. */
export function oliveCorner(k: Kit) {
  // the map cuts the corner off too deeply: 2.74 m in the photograph
  const A0: V2 = [-94.15, 63.45], A1: V2 = [-85.25, 72.9], B0: V2 = [-85.05, 77.2], B1: V2 = [-94.65, 85.35];
  const cross = (p: V2, q: V2, r: V2, s: V2): V2 => {
    const a = q[0] - p[0], b = q[1] - p[1], c = s[0] - r[0], d = s[1] - r[1], t = ((r[0] - p[0]) * d - (r[1] - p[1]) * c) / (a * d - b * c);
    return [p[0] + a * t, p[1] + b * t];
  };
  const X = cross(A0, A1, B0, B1), near = (p: V2): V2 => [X[0] + (p[0] - X[0]) * 0.637, X[1] + (p[1] - X[1]) * 0.637];
  const C0 = near(A1), C1 = near(B0), ring: V2[] = [C1, B1, [-105.15, 73.1], A0, C0];
  const y2 = 2.72, y3 = 3.7, y4 = 6.4, y5 = 7.35, y6 = 10.1, y7 = 11.2, y8 = 14.05, H = 15.9;
  const green = rgb(34, 200, 96), dk = L(rgb(38, 44, 50)), band = L(rgb(66, 60, 58), 2.4, 0), cap = L(rgb(236, 239, 243), 2.7, 0);
  const sash = rgb(150, 178, 190), glassY: [number, number][] = [[0.12, y2], [y3, y4], [y5, y6], [y7, y8]];
  const strips: { f: Face; near: number; len: number }[] = [];
  for (const f of k.faces(ring)) {
    if (f.n[0] < -0.2) {
      f.rect('metal', 0, f.len, 0, H - 0.05, 0, L(rgb(196, 198, 198), 1.2, 2.4));
      continue;
    }
    const cut = f.len < 6, n = cut ? 2 : 8, w = f.len / n;
    for (const [i, [a, b]] of glassY.entries()) if (!(cut && i === 0)) f.pane(0, f.len, a, b, 0, i === 3 ? 0.04 : 0.16, i === 0 ? 1.8 : 2.2);
    // painted glass over the slabs
    for (const [a, b] of [[y4, y5], [y6, y7]]) f.glass(0, f.len, a, b, 0, { nu: n, nv: 1, col: sash, line: 0.012, use: -1 });
    k.detail(() => {
      for (let j = 0; j <= n; j++) f.box('metal', j * w - 0.028, j * w + 0.028, y3, y8, -0.12, 0.045, dk);
      if (!cut) for (let j = 0; j <= n; j++) f.box('metal', j * w - 0.02, j * w + 0.02, 0.1, y2, -0.12, 0.03, dk);
      for (const y of [y3, y4, y5, y6, y7, y8]) f.box('metal', 0, f.len, y - 0.025, y + 0.025, -0.1, 0.045, dk);
    });
    // the band with the name, the corner of it steel
    f.box('metal', 0, f.len, y2, y3, -0.4, 0.14, cut ? L(rgb(168, 170, 168), 0.92, 0) : band);
    // the cap stands out over the glass and comes down the far end
    f.box('metal', -0.1, f.len + 0.1, y8, H, -0.6, 0.3, cap);
    if (cut) {
      const s = L(rgb(168, 170, 168), 0, 1.1), d0 = 0.57, d1 = 2.05;
      for (const [a, b] of [[0, d0], [d1, f.len]]) f.box('metal', a, b, 0, y2, -0.5, 0.14, s);
      f.box('metal', d0, d1, 2.3, y2, -0.5, 0.14, s);
      k.detail(() => {
        f.box('metal', d0, d1, 2.03, 2.3, -0.4, 0.05, L(BLACK));
        f.pic('town', d0 + 0.02, d1 - 0.02, 2.05, 2.28, 0.053, 0.5, 0, 'sign');
        const m = (d0 + d1) / 2;
        for (const [a, b] of [[d0, m], [m, d1]]) {
          f.frame({ u0: a, u1: b, y0: 0.05, y1: 2.03 }, -0.12, 0.07, 0.07, L(rgb(150, 152, 150)));
          f.rect('metal', a + 0.24, a + 0.5, 1.25, 1.62, -0.085, L(WHITE));
        }
        f.box('metal', m - 0.1, m - 0.06, 0.8, 1.5, -0.05, 0, L(rgb(200, 202, 204)));
        f.box('metal', m + 0.06, m + 0.1, 0.8, 1.5, -0.05, 0, L(rgb(200, 202, 204)));
      });
      f.pane(d0, d1, 0.05, 2.03, -0.1, 0.1);
      continue;
    }
    const at0 = f.n[1] > 0; // (is the corner at its left end?)
    strips.push({ f, near: at0 ? 1 : -1, len: f.len });
    k.detail(() => {
      const s = (v: number) => (at0 ? v : f.len - v), R = (a: number, b: number) => [Math.min(s(a), s(b)), Math.max(s(a), s(b))] as const;
      // green light: a thin stick by the corner, a broad sheet further on
      for (const [y0, y1] of glassY) {
        const [a, b] = R(0.34, 0.5), [c, d] = R(7.05, 8.1);
        f.box('inn', a, b, y0, y1, -0.35, -0.2, I(green, 0.4, 1.3));
        f.rect('inn', c, d, y0, y1, -0.3, I(green, 0.4, y0 > 11 ? 1.1 : 0.9));
      }
      // the top floor: green walls a step back from the glass, silver balloons before them
      for (let j = 0; j < 7; j++) {
        const [a, b] = R(0.7 + j * 1.8, 0.7 + j * 1.8 + (j === 4 ? 0.7 : 1.35));
        f.rect('inn', a, b, y7 + 0.02, y8 - 0.3 - (j % 3) * 0.35, -1.0 - (j % 2) * 0.35, I(green, 1, 0.95));
      }
      const q = rng(57 + f.len * 10);
      for (let j = 0; j < 11; j++) {
        const u = s(0.8 + q() * 11), r = 0.16 + q() * 0.32;
        ball(k, 'inn', f.at(u, y7 + r + 0.1 + q() * 1.9, -0.5 - q() * 0.35), r, I([rgb(206, 220, 216), rgb(150, 220, 170), rgb(232, 238, 120)][Math.floor(q() * 3)], 0.4, 0.3), 12);
      }
    });
    // the name: white letters with the round mark between them, a small framed word after
    const from = at0 ? 5.0 : f.len - 7.1, h = 0.42, yo = 3.0, look = { col: rgb(244, 244, 240), side: rgb(110, 110, 108), d: 0.17, t: 0.09, day: 0.4, night: 1.4, lean: 0.12, wide: 1.42 };
    const o = f.letters('olive_a', from, yo, h, { ...look, align: 'left' });
    const rc = o.left + o.w + 0.36, y0 = yo + h / 2 + 0.02;
    for (const [rad, d, c] of [[0.27, 0.24, rgb(150, 200, 40)], [0.25, 0.3, rgb(96, 170, 40)]] as const) f.wire('face', Array.from({ length: 20 }, (_, i) => [rc + rad * 0.82 * Math.cos(i * 0.31416), y0 + rad * Math.sin(i * 0.31416), d + 0.03 * Math.cos(i * 0.31416)] as V3), 0.075, G(c, 0.3, 1), true);
    ball(k, 'face', f.at(rc, y0 - 0.03, 0.24), 0.12, G(rgb(120, 180, 40), 0.25, 0.9), 10, 1.3);
    const p = f.letters('olive_b', rc + 0.34, yo, h, { ...look, align: 'left' });
    const g = p.left + p.w + 0.24;
    const hd = f.letters('hongdae', g + 0.05, yo + 0.1, 0.23, { col: rgb(244, 244, 240), d: 0.16, t: 0.03, day: 0.4, night: 1.4, align: 'left' });
    for (const y of [yo - 0.01, yo + 0.4]) f.box('face', g, g + hd.w + 0.1, y, y + 0.025, 0.14, 0.18, G(rgb(244, 244, 240), 0.4, 1.4));
  }
  const cr = inset(ring, -0.3);
  k.cap('metal', cr, y8, cap, true, [inset(ring, 0.02)]);
  k.roof('metal', cr, H, 1.1, 0.6, cap);
  plant(k, inset(ring, 2.5), H - 1, 57);

  // ---- the floors
  const slab = rgb(168, 170, 166), core = inset(ring, 6);
  const F = (c: RGB, g = 0) => (deep: number) => I(c, deep, g);
  deckOf(k, ring, 0.1, 0.05, F(rgb(110, 106, 100)));
  deckOf(k, ring, y2 + 0.35, 0.1, F(rgb(66, 66, 66)), true);
  deckOf(k, ring, y3 + 0.05, 0.1, F(rgb(150, 146, 138)));
  deckOf(k, ring, y4 - 0.02, 0.1, F(rgb(58, 60, 60)), true);
  deckOf(k, ring, y5 + 0.03, 0.1, F(rgb(176, 174, 168)));
  deckOf(k, ring, y6 - 0.02, 0.1, F(rgb(120, 124, 124)), true);
  deckOf(k, ring, y7 + 0.03, 0.1, F(rgb(120, 190, 130)));
  deckOf(k, ring, y8 - 0.02, 0.1, F(rgb(120, 200, 140)), true);
  k.ring('inn', core, 0, y3, I(rgb(70, 72, 70), 6));
  k.ring('inn', core, y3, y8, I(slab, 6));
  k.detail(() => {
    for (const { f, near } of strips) {
      const s = (v: number) => (near > 0 ? v : f.len - v), R = (a: number, b: number) => [Math.min(s(a), s(b)), Math.max(s(a), s(b))] as const;
      // ground floor: a painted wall behind the glass, shelves with lit backs, a counter
      const [a0, a1] = R(1.7, 4.9);
      f.pic('mural', a0, a1, 0.15, 2.6, -0.75, 0.35, 0.8);
      for (let i = 0; i < 4; i++) {
        const [a, b] = R(5.2 + i * 1.9, 6.8 + i * 1.9);
        shelves(k, f, a, b, 0.15, 2.3, -2.6, 5, 'g_beauty', 60 + i, rgb(120, 122, 118), 0.22);
      }
      for (let i = 0; i < 3; i++) f.box('inn', s(6 + i * 2.4) - 0.7, s(6 + i * 2.4) + 0.7, 0.1, 1.0, -1.7, -1.0, I(rgb(120, 118, 112), 1.3));
      // second floor: a ceiling of glowing squares on one side, rows of tubes on the other, racks
      if (near < 0)
        for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
          const u = s(1.0 + i * 1.02);
          k.quad('inn', f.at(u - 0.46, y4 - 0.08, -1.5 - j * 1.02), f.at(u + 0.46, y4 - 0.08, -1.5 - j * 1.02), f.at(u + 0.46, y4 - 0.08, -0.6 - j * 1.02), f.at(u - 0.46, y4 - 0.08, -0.6 - j * 1.02), I(rgb(238, 232, 180), 9, 1.5));
        }
      for (const [y, from] of [[y4, near < 0 ? 8.4 : 0.8], [y6, 0.8]] as const)
        for (let i = 0; i < 5; i++) {
          const [a, b] = R(from, f.len - 0.6), d = -0.9 - i * 1.0;
          k.quad('inn', f.at(a, y - 0.1, d), f.at(b, y - 0.1, d), f.at(b, y - 0.1, d + 0.06), f.at(a, y - 0.1, d + 0.06), I(rgb(250, 250, 244), 9, 3));
          f.rect('inn', a, b, y - 0.12, y - 0.08, d + 0.03, I(rgb(250, 250, 244), 9, 2));
        }
      for (let i = 0; i < 6; i++) {
        const [a, b] = R(1.4 + i * 2.0, 2.9 + i * 2.0);
        shelves(k, f, a, b, y3 + 0.1, y3 + 1.75, -2.4 - (i % 2) * 0.8, 4, 'g_beauty', 80 + i, rgb(60, 60, 62), 0.05);
        if (i % 2) shelves(k, f, a, b, y5 + 0.1, y5 + 1.5, -2.8, 4, 'g_beauty', 90 + i, rgb(236, 236, 230), 0.4);
      }
    }
    // a word drawn in white neon on the second floor's glass
    const f = strips.find((q) => q.near < 0)!.f;
    f.pic('neon_town', f.len - 5.65, f.len - 1.24, 4.1, 4.88, -0.18, 1.5, 0.2);
  });
}
