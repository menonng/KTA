// 신촌기차역, the station of 2006 behind the little old one (docs/districts/sinchon.md).
import { Face, outward, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { plant } from '../../station';
import { bicycle, BRIGHT, camera, chamber, condenser, doors, roofUnit, shops, drain, inside, shut } from '../ydp/fittings';
import { DARK, G, L, STEEL } from './parts';

const TEAL = rgb(92, 118, 116), PANEL = rgb(166, 174, 184);

/**
 * Halls of green glass over the tracks, from a row of small vents up to the roof, thin ledges across them; at the corner a slab of white
 * panels, taller, its left half the same glass behind close fins, the name over both; from it an open frame of white runs along the
 * roof, flags on poles behind. The ground floor is hidden by the old station in every photograph: its rooms here are a guess.
 */
export function newStation(k: Kit) {
  const m: V2[] = [[1575.75, -288.25], [1575.65, -283.5], [1575.95, -272.45], [1576.15, -271.7], [1571.9, -271.5], [1572.25, -260.15], [1531.85, -258.8], [1531.95, -256.6], [1521.6, -256.2], [1521.6, -310], [1530.35, -310.15], [1530.4, -308.15], [1570.6, -309.25], [1571.1, -299.3], [1571.4, -288.95], [1575.7, -289.1]];
  const ring = outward(m), H = 18.6, g0 = 6.9, g1 = 7.9, top = 17.5, P = L(PANEL, 1.4, 1.05), R = rng(77), ledge = L(rgb(150, 172, 170)), stone = L(rgb(126, 128, 127), 1.2, 0.6), frame = L(rgb(150, 156, 160)), dim = L(rgb(56, 64, 66));
  const upper = (f: Face, u0: number, u1: number) => {
    // a row of small dark vents in white, over it five heights of glass
    f.rect('metal', u0, u1, g0, g1, 0, P), f.glass(u0, u1, g1, top, 0.02, { nu: Math.max(1, Math.round((u1 - u0) / 1.9)), nv: 5, col: TEAL, line: 0.022, dark: false, use: 0 });
    f.box('metal', u0, u1, g1 - 0.12, g1 + 0.06, 0, 0.2, frame), f.box('metal', u0, u1, 13.5, 13.8, 0, 0.16, L(rgb(64, 84, 84)));
    k.detail(() => {
      for (let u = u0 + 0.3; u + 1.3 < u1; u += 1.9) f.box('metal', u, u + 1.3, g0 + 0.16, g1 - 0.2, 0, 0.05, frame), f.rect('metal', u + 0.07, u + 0.63, g0 + 0.23, g1 - 0.27, 0.055, dim), f.rect('metal', u + 0.69, u + 1.23, g0 + 0.23, g1 - 0.27, 0.055, dim);
      for (let i = 1; i < 10; i++) f.box('metal', u0, u1, g1 + i * 0.96 - 0.03, g1 + i * 0.96 + 0.03, 0.02, i % 2 ? 0.1 : 0.26, ledge);
      for (let u = u0; u < u1 + 0.1; u += 3.8) f.box('metal', u - 0.035, u + 0.035, g1, top, 0.02, 0.2, ledge);
    });
  };
  for (const f of k.faces(ring)) {
    const W = f.len, south = f.n[1] > 0.9 && W > 30, west = f.n[0] < -0.9 && W > 30;
    if (W > 8) upper(f, 0, W); else f.rect('metal', 0, W, g0, top, 0, P);
    f.box('metal', 0, W, top, H, -0.3, 0.2, P);
    if (south) { front(f); continue; }
    f.rect('stone', 0, W, 0, 1.2, 0, stone), f.rect('metal', 0, W, 1.2, g0, 0, P);
    if (W > 8 && !west) {
      for (let u = 1.2; u < W - 1; u += 11) drain(f, u, 0.1, 17.3, 0.04, rgb(122, 128, 130), 0.06);
      // the back and the east end: louvres, a door with its lid, pipes along the wall, condensers on a shelf
      k.detail(() => {
        for (let u = 2.4, i = 0; u + 3 < W; u += 5.4, i++) {
          if (i % 3 === 1) f.box('metal', u, u + 1.1, 0.12, 2.35, 0, 0.06, L(rgb(104, 110, 114))), f.box('metal', u + 0.92, u + 1, 1.05, 1.18, 0.06, 0.13, L(BRIGHT)), f.box('conc', u - 0.2, u + 1.3, 0, 0.12, 0, 1, L(rgb(138, 136, 130))), f.box('metal', u - 0.2, u + 1.3, 2.6, 2.67, 0, 0.9, frame, true), f.box('lamp', u + 0.3, u + 0.8, 2.44, 2.52, 0, 0.1, L(rgb(240, 236, 220)));
          else { f.box('metal', u, u + 2.6, 2.9, 4.6, 0, 0.06, dim); for (let y = 2.98; y < 4.55; y += 0.17) f.box('metal', u + 0.06, u + 2.54, y, y + 0.05, 0.06, 0.13, L(rgb(126, 132, 134))); }
        }
        for (const [y, r] of [[5.4, 0.09], [5.75, 0.06]]) f.wire('metal', [[0.4, y, 0.16], [W - 0.4, y, 0.16]], r * 2, L(rgb(132, 138, 140)));
        for (let u = 1; u < W; u += 3) f.box('metal', u, u + 0.06, 5.25, 5.9, 0, 0.26, L(STEEL));
      });
      if (W > 14) for (let i = 0; i < 3; i++) condenser(f, 3 + i * 1.5, 0.15, 0, true);
      camera(f, W - 1, 4.9);
    }
  }
  k.roof('metal', ring, H, 0.9, 0.3, P);
  plant(k, [[1538, -300], [1562, -300], [1562, -280], [1538, -279]], H - 0.9, 5);

  /** The long wall behind the old station: a waiting hall, a shop, a cafe, the way in for goods. */
  function front(f: Face) {
    const W = f.len, sill = 0.15, hd = 3.9, d = -0.35, bays: [number, number][] = [[3, 15], [15.9, 26.2], [27.1, 33.2]];
    const all = [...bays, [34.4, 38.8] as [number, number]];
    f.wall('metal', 0, W, 0, g0, all.map(([a, b]) => ({ u0: a, u1: b, y0: 0, y1: hd })), P);
    for (const [a, b] of all) f.reveal('metal', { u0: a, u1: b, y0: 0, y1: hd }, -d + 0.02, L(rgb(120, 127, 132)));
    let u = 0; for (const [a, b] of [...all, [W, W]]) { f.box('stone', u, a, 0, 0.6, 0, 0.05, stone); u = b; }
    for (const [i, [a, b]] of bays.entries()) {
      const n = Math.round((b - a) / 1.5), s = (b - a) / n;
      f.pane(a, b, sill, hd, d, 0.16, 1.2), f.box('stone', a, b, 0, sill, d - 0.1, 0.5, stone);
      for (let j = 0; j <= n; j++) f.box('metal', a + j * s - 0.03, a + j * s + 0.03, sill, hd, d - 0.04, d + 0.08, frame);
      for (const y of [sill, 2.5, hd - 0.05]) f.box('metal', a, b, y, y + 0.05, d - 0.04, d + 0.07, frame);
      const c = a + Math.floor(n / 2) * s; doors(f, c - s + 0.04, c + s - 0.04, sill + 0.01, 2.48, d + 0.02);
      k.detail(() => { f.rect('face', a, b, 1.42, 1.49, d + 0.006, G(rgb(186, 190, 188), 0.05, 0.12)); f.box('metal', c - s, c + s, 0.15, 0.17, d + 0.1, 0.45, L(DARK)); });
    }
    // the canopy along them, its slats and lamps, a board over each
    f.box('metal', 2.6, 33.6, 4.1, 4.28, 0, 1.9, L(rgb(168, 176, 184), 1.5, 0), true), f.box('metal', 2.6, 33.6, 4.28, 4.42, 1.7, 1.9, L(PANEL));
    k.detail(() => {
      for (let v = 3; v < 33.5; v += 1.55) { f.box('metal', v, v + 0.05, 3.98, 4.1, 0, 1.8, frame); k.quad('lamp', f.at(v + 0.6, 4.09, 0.8), f.at(v + 0.85, 4.09, 0.8), f.at(v + 0.85, 4.09, 1.05), f.at(v + 0.6, 4.09, 1.05), L(rgb(255, 240, 214))); }
      for (let v = 2.7; v < 34; v += 5.1) k.bar('metal', f.at(v, 4.4, 1.7), f.at(v, 5.9, 0), 0.05, 0.05, L(STEEL));
    });
    const board = (a: number, b: number, c: RGB, t: string, h: number, ink: RGB) => { f.box('metal', a, b, 4.24, 5.04, 1.91, 2.07, L(shade(c, 0.8)), true), f.rect('face', a + 0.04, b - 0.04, 4.28, 5, 2.075, G(c, 0.04, 0.5)), f.letters(t as never, (a + b) / 2, 4.64 - h / 2, h, { col: ink, d: 2.08, t: 0.05, day: 0.04, night: 1.1 }); };
    board(6.2, 11.8, rgb(40, 66, 110), 'sc_toTrain', 0.5, rgb(212, 214, 212)), board(18, 24, rgb(38, 92, 76), 'sc_gg', 0.52, rgb(214, 214, 208)), board(28, 32.4, rgb(74, 52, 40), 'sc_coffee', 0.46, rgb(214, 200, 168));
    for (const [a, b] of all) f.wash(a, b, 5.3, 7, 0.012, rgb(40, 44, 48));
    camera(f, 15.45, 3.6), camera(f, 33.8, 3.6);
    // ---- the waiting hall: benches, ticket machines, the list of trains, a lift, a window with its clerk
    const [a, b] = bays[0], q = inside(k, f, sill, d - 0.05, 41), dark = rgb(38, 40, 44);
    chamber(k, f, a, b, sill, hd, d - 0.05, 9, { floor: rgb(150, 148, 142), wall: rgb(184, 184, 178), ceil: rgb(206, 207, 204), lamps: 'grid' });
    k.detail(() => {
      q.box(a + 0.3, a + 4.4, 0, 1.05, 7.4, 7.8, rgb(96, 100, 104)), q.box(a + 0.3, a + 4.4, 1.05, 1.1, 7.3, 7.85, rgb(206, 204, 196)), q.box(a + 0.3, a + 4.4, 1.1, 2.3, 7.58, 7.6, rgb(150, 176, 180), 0.2), q.box(a + 0.3, a + 4.4, 2.3, 2.75, 7.4, 7.8, rgb(44, 72, 116), 0.5), q.who(a + 1.4, 8.4, true, 0), q.who(a + 3.2, 8.4, true, 0), q.who(a + 1.5, 6.6, false, 3.1);
      for (let i = 0; i < 3; i++) { const u = a + 5.3 + i * 1.05; q.box(u, u + 0.8, 0, 1.75, 8.2, 8.9, rgb(132, 140, 146)), q.box(u + 0.1, u + 0.7, 0.95, 1.45, 8.16, 8.2, rgb(70, 130, 176), 1.2), q.box(u, u + 0.8, 1.75, 2, 8.15, 8.9, rgb(44, 72, 116), 0.5); } q.who(a + 6.7, 7.5, false, 3.2);
      q.box(b - 2.6, b - 0.9, 0, 2.5, 8.85, 8.97, rgb(150, 152, 150)), q.box(b - 2.45, b - 1.05, 0, 2.3, 8.82, 8.86, rgb(186, 188, 186)), q.box(b - 1.76, b - 1.74, 0, 2.3, 8.8, 8.82, dark), q.box(b - 2, b - 1.5, 2.6, 2.78, 8.84, 8.95, rgb(206, 120, 70), 1.4);
      q.box(a + 4.9, a + 8.3, 2.55, 3.25, 4.4, 4.5, dark); for (let i = 0; i < 4; i++) q.box(a + 5.05, a + 8.15 - (i % 2) * 0.7, 2.64 + i * 0.14, 2.7 + i * 0.14, 4.38, 4.4, i === 3 ? rgb(190, 206, 210) : rgb(214, 150, 70), 1.3); for (const u of [a + 5.2, a + 8]) q.bar([u, 3.25, 4.45], [u, hd - sill, 4.45], 0.03, dark);
      for (const [u, v] of [[a + 1.2, 2.4], [b - 3.6, 2.4], [b - 3.6, 4.6]]) { q.box(u, u + 2.5, 0.4, 0.46, v, v + 0.5, rgb(150, 156, 160)), q.box(u, u + 2.5, 0.46, 0.85, v + 0.5, v + 0.54, rgb(150, 156, 160)); for (const e of [0.2, 2.25]) q.box(u + e, u + e + 0.06, 0, 0.4, v + 0.1, v + 0.45, dark); q.who(u + 0.5 + q.R() * 1.4, v + 0.25, true, 0); }
      q.who(b - 1.6, 7.2, false, 3.1), q.who(a + 5.2, 3.2, false, 0.5), q.box(a + 5.6, a + 5.95, 0.05, 0.62, 3.1, 3.4, rgb(62, 78, 98)), q.box(a + 0.3, a + 1, 0, 1.9, 1, 1.8, rgb(150, 60, 52)), q.box(a + 1, a + 1.02, 0.8, 1.75, 1.05, 1.75, rgb(214, 214, 206), 0.9);
    });
    shops(k, f, bays[1][0], bays[1][1], sill, hd, d - 0.05, ['market'], 12, rgb(196, 196, 192)), shops(k, f, bays[2][0], bays[2][1], sill, hd, d - 0.05, ['cafe'], 8, rgb(150, 112, 86));
    // goods: a shutter, a door, meters
    shut(f, 34.5, 38.7, 0.05, hd, d, rgb(138, 144, 148), 15), f.box('conc', 34.4, 38.8, 0, 0.05, -0.4, 0.5, L(rgb(128, 126, 120)));
    k.detail(() => { f.box('metal', 39.05, 39.75, 1, 1.9, 0, 0.16, L(rgb(150, 156, 158)), true), f.box('metal', 33.45, 33.95, 1.3, 1.95, 0, 0.12, L(rgb(130, 52, 46))); });
    // ---- before it: paving, a strip for canes, benches, tubs with shrubs, bicycles, bollards
    f.box('stone', 2, W, 0, 0.04, 0, 4.2, L(rgb(140, 138, 132), 0.6, 0.3));
    k.detail(() => {
      f.box('conc', 2, W - 1, 0.04, 0.05, 2.5, 2.8, L(rgb(176, 148, 62), 0.3, 0.3));
      for (const u of [4.2, 14.2, 25.6, 31.6]) { f.box('conc', u, u + 1.5, 0, 0.55, 3.2, 3.9, L(rgb(122, 120, 114)), true), f.box('conc', u + 0.07, u + 1.43, 0.55, 0.56, 3.27, 3.83, L(rgb(62, 52, 44))); for (let i = 0; i < 3; i++) { const p = f.xz(u + 0.3 + i * 0.45, 3.55); k.shrub(p[0], 0.52, p[1], 0.5, 300 + Math.round(u) + i); } }
      for (const u of [7, 20]) { f.box('stone', u, u + 1.8, 0.4, 0.46, 3.25, 3.7, L(rgb(118, 88, 64), 0, 0.12)); for (const e of [0.2, 1.52]) f.box('metal', u + e, u + e + 0.08, 0, 0.4, 3.3, 3.65, L(rgb(70, 74, 76))); }
      for (let i = 0; i < 4; i++) { const p = f.xz(34.8 + i * 0.75, 2.6); bicycle(k, p[0], p[1], 0.1, [rgb(70, 88, 104), rgb(120, 58, 50), rgb(66, 92, 78), rgb(150, 150, 146)][i]); f.wire('metal', [[34.6 + i * 0.75, 0, 3.1], [34.6 + i * 0.75, 0.75, 3.1], [35 + i * 0.75, 0.75, 3.1], [35 + i * 0.75, 0, 3.1]], 0.04, L(STEEL)); }
      for (let u = 11; u < W; u += 2.9) { const p = f.xz(u, 4.05); k.tube('metal', p[0], p[1], 0.06, 0, 0.8, L(rgb(150, 154, 156)), 10), k.tube('metal', p[0], p[1], 0.064, 0.62, 0.7, L(rgb(176, 150, 62)), 10); }
    });
  }

  // ---- the corner slab, taller than the rest: glass behind fins at its left and round the side, white panels right, the name over both
  const s = k.faces([[1521.5, -256.1], [1533.9, -255.9], [1533.9, -266], [1521.5, -266]]), T = 23.2, ink = rgb(70, 80, 104);
  for (const f of s) {
    const south = f.n[1] > 0.9, west = f.n[0] < -0.9, g = south ? 6.5 : west ? f.len : 0;
    f.rect('metal', g, f.len, 0, top, 0.06, P), f.rect('metal', 0, f.len, top, T, 0.06, P);
    if (g) {
      f.rect('metal', 0, g, 0, 4.4, 0.06, P), f.glass(0, g, 4.4, top, 0.06, { nu: Math.round(g / 1.3), nv: 7, col: rgb(74, 98, 96), line: 0.04, dark: true, use: 0 });
      k.detail(() => { for (let y = 4.5; y < top; y += 0.62) f.box('metal', south ? -0.3 : 0, west ? g + 0.3 : g, y, y + 0.06, 0.06, 0.4, L(rgb(136, 158, 156))); for (let u = 0; u <= g + 0.01; u += g / Math.round(g / 2.6)) f.box('metal', u - 0.04, u + 0.04, 4.4, top, 0.06, 0.32, L(rgb(110, 130, 130))); });
      f.box('metal', g - 0.12, g, 4.4, top, 0.06, 0.42, frame), f.box('metal', 0, g, 4.28, 4.42, 0.06, 0.42, frame), f.box('metal', 0, g, top, top + 0.12, 0.06, 0.44, frame);
    }
    if (south) {
      f.letters('sc_station', f.len / 2, 20.2, 2, { col: ink, side: rgb(52, 58, 74), d: 0.36, t: 0.25, day: 0.02, night: 1.0, track: 0.34 });
      f.letters('sc_station_en', f.len / 2 - 1.5, 18.75, 0.68, { col: ink, side: rgb(52, 58, 74), d: 0.22, t: 0.12, day: 0.02, night: 0.9 }), f.letters('sc_station_han', f.len / 2 + 4.3, 18.65, 0.8, { col: ink, side: rgb(52, 58, 74), d: 0.22, t: 0.12, day: 0.02, night: 0.9 });
      f.wash(0.3, f.len - 0.3, top + 0.1, T - 0.2, 0.075, rgb(34, 38, 46));
      // at street level: the board of trains and a pair of posters in frames, a staff door
      k.detail(() => {
        f.box('metal', 7.6, 9.3, 0.9, 3.2, 0.06, 0.16, L(rgb(96, 102, 108)), true), f.pic('sc_poster', 7.68, 9.22, 0.98, 3.12, 0.165, 0.2);
        f.box('metal', 10.2, 11.3, 0.05, 2.35, 0.06, 0.12, L(rgb(120, 127, 132))), f.box('metal', 11.08, 11.18, 1.05, 1.18, 0.12, 0.2, L(BRIGHT)), f.box('metal', 10, 11.5, 2.6, 2.67, 0.06, 0.9, frame, true);
      });
      drain(f, f.len - 0.35, 0.1, 17, 0.1, rgb(150, 157, 164), 0.06), camera(f, 7.1, 4.1, 0.06);
    }
  }
  k.cap('metal', s.map((f) => f.a), T, P);
  // ---- the open frame on the roof, flags behind it
  const z = (x: number) => -258.6 - ((x - 1534) * 1.3) / 38;
  k.bar('metal', [1534, 20, z(1534)], [1572, 20, z(1572)], 0.9, 0.9, L(PANEL, 0, 1.4));
  for (let x = 1536.6; x < 1572; x += 4.7) k.box('metal', x, H - 0.4, z(x), 0.62, 1.5, 0.4, 0, L(shade(PANEL, 0.92)));
  k.detail(() => {
    for (let i = 0; i < 3; i++) {
      const x = 1540 + i * 3, f = new Face(k, [x, -263], [x + 1, -262.8]), c = [rgb(206, 206, 204), rgb(66, 92, 138), rgb(66, 112, 90)][i], v = (u: number, y: number): V3 => f.at(u, H + y - u * 0.3, Math.sin(u * 4.5 + i) * 0.1);
      k.tube('metal', x, -263, 0.055, H - 0.8, H + 7, L(rgb(186, 189, 190)), 8); for (let j = 0; j < 5; j++) { const a = j * 0.32, b = a + 0.32; k.quad('metal', v(a, 5.7), v(b, 5.7), v(b, 6.8), v(a, 6.8), L(c)), k.quad('metal', v(b, 5.7), v(a, 5.7), v(a, 6.8), v(b, 6.8), L(c)); }
    }
    // rails and a ladder on the roof
    const e = k.faces(ring).find((f) => f.n[1] > 0.9 && f.len > 30)!;
    for (const y of [0.5, 1]) e.wire('metal', [[2, H + y, -2.2], [e.len - 0.6, H + y, -2.2]], 0.04, L(STEEL)); for (let u = 2; u < e.len; u += 2.4) e.box('metal', u - 0.02, u + 0.02, H - 0.9, H + 1, -2.22, -2.18, L(STEEL));
    for (let i = 0; i < 5; i++) roofUnit(e, 22 + i * 1.5, H - 0.9, -6); R();
  });
}
