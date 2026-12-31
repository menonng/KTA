// 연남·연희·홍대 나머지: the brick and granite block of 연남로.
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { archBand, archHead, archWall, blade, cooler, DARK, G, L, lightbox, moulding, PALE, roofGear, type Arch } from './parts';

/**
 * Four storeys of brick over pale granite, moulded stone at the third and the fourth floor: a street wall 26 m long with a shop to each
 * two bays, white panels with stepped squares between its windows, and at the crossing a corner cut off for a great arch two
 * storeys high, the way in behind it. A bath-house on the lower floors, hence the boards.
 */
export function brickBlock(k: Kit) {
  const m: V2[] = [[-405.6, -290.75], [-415.2, -303.25], [-410.75, -306.65], [-401.25, -312.5], [-400.75, -315.9], [-411.85, -331.4], [-414.15, -333.9], [-409.15, -337.55], [-405.05, -340.75], [-402.45, -337.65], [-387.05, -316.25], [-383.05, -311.7], [-384.1, -307.1], [-388.4, -303.8], [-404.1, -292.95]];
  const ring = outward(m), H = 16.6, br = rgb(116, 72, 62), B = L(br), st = rgb(172, 167, 157), S = L(st, 1.25, 0.62), ST = L(rgb(196, 190, 178)), IN = L(shade(st, 0.7)), pane = rgb(84, 92, 96), R = rng(1949);
  const is = (f: Face, a: V2, b: V2) => [a, b].every((p) => [f.a, f.b].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.2));
  const belt = (f: Face, y: number) => moulding(f, 0, f.len, y, [[0.16, 0.06], [0.12, 0.16], [0.2, 0.24], [0.14, 0.34], [0.1, 0.4]], 'stone', ST);
  /** A row of round-headed windows in brick, white bands over them. */
  const heads = (f: Face, y0: number, y1: number, w0: number, w1: number, n: number) => {
    const w = f.len / n, A: Arch[] = Array.from({ length: n }, (_, i) => ({ u0: (i + 0.5) * w - 0.52, u1: (i + 0.5) * w + 0.52, y0: w0, y1: w1, spring: w1 - 0.5 }));
    archWall(k, f, 'brick', 0, f.len, y0, y1, A, B, 0.2, L(shade(br, 0.7)));
    for (const a of A) {
      f.glass(a.u0, a.u1, a.y0, a.spring, -0.18, { nu: 2, nv: 2, col: pane, line: 0.035, dark: true, use: 0 });
      archHead(k, f, a, -0.18, pane);
      k.detail(() => archBand(f, a, 0.2, 0.09, 'stone', L(PALE), 0.12));
      k.detail(() => f.box('stone', a.u0 - 0.1, a.u1 + 0.1, a.y0 - 0.12, a.y0, -0.1, 0.1, ST));
    }
  };
  for (const f of k.faces(ring)) {
    const long = is(f, [-402.45, -337.65], [-387.05, -316.25]), gate = is(f, [-383.05, -311.7], [-384.1, -307.1]), side = is(f, [-387.05, -316.25], [-383.05, -311.7]) || is(f, [-384.1, -307.1], [-388.4, -303.8]), far = is(f, [-405.05, -340.75], [-402.45, -337.65]) || is(f, [-409.15, -337.55], [-405.05, -340.75]);
    if (long) street(f);
    else if (gate || side) {
      // the cut corner: granite to the third floor, an arch in each side of it
      const w = gate ? 2.9 : 2.5, c = f.len / 2, a: Arch = { u0: c - w / 2, u1: c + w / 2, y0: 0.02, y1: 7.05, spring: 5.7 };
      archWall(k, f, 'stone', 0, f.len, 0, 8.7, [a], S, 0.7, IN);
      belt(f, 8.7);
      heads(f, 9.4, 12.8, 9.9, 11.95, 2);
      belt(f, 12.8);
      heads(f, 13.5, H, 13.75, 15.6, 2);
      f.rect('metal', a.u0, a.u1, 0, 7.05, -2.6, L(rgb(46, 42, 40), 1.1, 1.3));
      for (const [u, s] of [[a.u0, 1], [a.u1, -1]] as V2[]) k.quad('stone', ...((s > 0 ? [f.at(u, 0, -0.7), f.at(u, 0, -2.6), f.at(u, 7, -2.6), f.at(u, 7, -0.7)] : [f.at(u, 0, -2.6), f.at(u, 0, -0.7), f.at(u, 7, -0.7), f.at(u, 7, -2.6)]) as [V3, V3, V3, V3]), IN);
      k.quad('stone', f.at(a.u0, 7.0, -2.6), f.at(a.u1, 7.0, -2.6), f.at(a.u1, 7.0, -0.7), f.at(a.u0, 7.0, -0.7), L(rgb(90, 86, 80)));
      if (gate) {
        // the porch: a granite lintel with the house's name, glass doors, the bath's lit board
        f.box('stone', a.u0, a.u1, 3.1, 4.15, -1.5, -0.75, ST);
        f.letters('y_jinam', c, 3.42, 0.42, { col: rgb(190, 146, 66), side: rgb(110, 82, 36), d: -0.75, t: 0.05, day: 0.08, night: 0.25, fit: 1.9 });
        f.glass(a.u0, a.u1, 4.15, 6.9, -2.55, { nu: 4, nv: 3, col: rgb(40, 44, 48), line: 0.05, dark: true, use: 0 });
        f.glass(a.u0 + 0.05, c + 0.5, 0.35, 3.05, -1.45, { nu: 3, nv: 1, col: rgb(44, 50, 52), line: 0.06, dark: false, use: 3 });
        for (let i = 0; i < 2; i++) f.box('stone', a.u0 - 0.3, a.u1 + 0.3, 0, 0.32 - i * 0.16, -1.5, 0.15 + i * 0.32, L(rgb(160, 156, 148)));
        lightbox(f, c + 0.6, c + 1.15, 0.6, 3.0, -1.5, -1.3, rgb(34, 40, 62), { night: 0.6 });
        k.detail(() => {
          f.letters('y_sauna', c + 0.875, 1.95, 0.36, { col: rgb(224, 92, 74), d: -1.29, t: 0.01, day: 0.3, night: 1.4, down: 1.35 });
          f.box('conc', a.u0 + 0.35, a.u0 + 0.7, 0.3, 1.35, -0.55, -0.5, L(rgb(226, 224, 216)), true);
          f.letters('y_bathopen', a.u0 + 0.525, 1.1, 0.13, { col: rgb(50, 60, 90), d: -0.495, t: 0.005, day: 0, night: 0.1, down: 1.4 });
          // the barber's pole beside the arch
          for (let i = 0; i < 9; i++) f.box('lamp', a.u1 + 0.5, a.u1 + 0.68, 2.6 + i * 0.12, 2.72 + i * 0.12, 0.15, 0.33, L([rgb(206, 66, 62), rgb(236, 236, 234), rgb(70, 96, 170)][i % 3]));
        });
      } else {
        f.glass(a.u0, a.u1, 0.4, 3.4, -2.5, { nu: 3, nv: 2, col: rgb(48, 54, 56), line: 0.05, dark: false, use: 2 });
        // a brick bed full of shrubs before it
        f.box('brick', 0.2, f.len - 0.2, 0, 0.55, 0.1, 1.0, B, true);
        k.detail(() => { for (let i = 0; i < 6; i++) { const p = f.xz(0.6 + (i * (f.len - 1.2)) / 5, 0.55); k.shrub(p[0], 0.45, p[1], 0.5 + R() * 0.25, 190 + i); } });
      }
    } else if (far) {
      // the other end: granite with two tall windows a floor, stepped squares between them
      const n = 2, w = f.len / n, holes: Hole[] = [];
      for (let i = 0; i < n; i++) for (const [y0, y1] of [[1.2, 3.4], [5.4, 7.6]]) holes.push({ u0: (i + 0.5) * w - 0.5, u1: (i + 0.5) * w + 0.5, y0, y1 });
      f.wall('stone', 0, f.len, 0, 8.7, holes, S);
      for (const h of holes) f.reveal('stone', h, 0.2, IN), f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: 1, nv: 2, col: pane, line: 0.05, dark: true, use: 0 });
      for (let i = 0; i < n; i++) panel(f, (i + 0.5) * w, 3.65, 5.15, 1.1);
      belt(f, 8.7);
      heads(f, 9.4, 12.8, 9.9, 11.95, 2);
      belt(f, 12.8);
      heads(f, 13.5, H, 13.75, 15.6, 2);
    } else {
      const n = Math.floor(f.len / 2.6), holes: Hole[] = [];
      for (let i = 0; i < n; i++) for (const y of [1.6, 5.2, 9.6, 13.6]) holes.push({ u0: ((i + 0.5) * f.len) / n - 0.5, u1: ((i + 0.5) * f.len) / n + 0.5, y0: y, y1: y + 1.6 });
      f.wall('brick', 0, f.len, 0, H, holes, B);
      for (const h of holes) f.reveal('brick', h, 0.12, L(shade(br, 0.7))), f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: 2, nv: 1, col: pane, line: 0.03, dark: false, use: 0 });
      if (n) belt(f, 12.8);
    }
    // the crown: a rail of stone balusters
    moulding(f, 0, f.len, H, [[0.14, 0.12], [0.16, 0.26], [0.1, 0.34]], 'stone', ST);
  }
  k.roof('stone', ring, H + 0.4, 1.1, 0.3, ST);
  /** White panel, a square stepped into it three times. */
  function panel(f: Face, c: number, y0: number, y1: number, w: number) {
    const W = L(rgb(206, 205, 198));
    f.box('conc', c - w / 2, c + w / 2, y0, y1, 0, 0.07, W);
    k.detail(() => {
      for (let i = 0; i < 3; i++) f.box('conc', c - w * (0.36 - i * 0.1), c + w * (0.36 - i * 0.1), y0 + (y1 - y0) * (0.22 + i * 0.09), y0 + (y1 - y0) * (0.78 - i * 0.09), 0.07 + i * 0.025, 0.1 + i * 0.025, L(shade(rgb(206, 205, 198), 0.96 - i * 0.05)));
    });
  }
  function street(f: Face) {
    const W = f.len, n = 11, w = W / n, holes: Hole[] = [];
    for (let i = 0; i < n; i++) for (const [y0, y1] of [[4.75, 6.65], [8.75, 10.9]]) holes.push({ u0: (i + 0.5) * w - 0.62, u1: (i + 0.5) * w + 0.62, y0, y1 });
    f.wall('brick', 0, W, 4.3, 12.0, holes, B);
    for (const [i, h] of holes.entries()) {
      f.reveal('brick', h, 0.22, L(shade(br, 0.65)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: pane, line: 0.04, dark: true, use: 0 });
      k.detail(() => {
        f.box('stone', h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, -0.1, 0.1, ST);
        f.box('metal', h.u0, h.u1, h.y0 + 0.62, h.y0 + 0.68, -0.2, -0.12, L(rgb(60, 56, 52)));
        if (R() < 0.32) {
          f.box('metal', h.u0 + 0.1, h.u1 - 0.1, h.y0 - 0.16, h.y0 - 0.1, 0, 0.5, L(rgb(170, 170, 166)));
          cooler(f, (h.u0 + h.u1) / 2, h.y0 - 0.1, 0.02);
        }
        if (i % 7 === 2) f.wire('metal', [[h.u1 + 0.2, 4.4, 0.03], [h.u1 + 0.26, 9, 0.03], [h.u1 + 0.18, 12, 0.03]], 0.035, L(rgb(206, 200, 186)));
      });
    }
    for (let i = 0; i < n; i++) panel(f, (i + 0.5) * w, 6.85, 8.6, 1.24);
    belt(f, 12.0);
    heads(f, 12.72, H, 13.4, 15.4, n);
    // ---- the shops: granite piers, a board to each, real rooms behind
    const SH: [number, number, Parameters<typeof fitOut>[7][number], string, RGB, RGB][] = [
      [0.1, 2.6, 'market', '', DARK, DARK],
      [2.75, 6.6, 'market', 'y_dry', rgb(226, 226, 220), rgb(48, 64, 124)],
      [6.75, 11.0, 'beauty', 'y_hair', rgb(120, 122, 116), rgb(236, 234, 226)],
      [11.15, 14.9, 'cafe', 'y_kids', rgb(52, 78, 126), rgb(238, 232, 214)],
      [15.05, 18.7, 'office', 'y_interior', rgb(214, 210, 200), rgb(92, 74, 60)],
      [18.85, 22.4, 'office', 'y_land', rgb(226, 214, 176), rgb(120, 66, 40)],
      [22.55, W - 0.1, 'beauty', 'y_nail', rgb(228, 228, 226), rgb(60, 60, 64)],
    ];
    f.box('stone', 0, W, 0, 0.12, -0.3, 0.25, L(rgb(150, 146, 138)));
    let at = 0;
    for (const [a, b, kind, id, board, ink] of SH) {
      f.box('stone', at, a, 0, 4.3, -0.3, 0.02, S);
      at = b;
      if (!id) {
        // the bath's side door under its own boards
        f.rect('metal', a, b, 0, 4.3, -0.5, L(rgb(70, 58, 50)));
        f.glass(a + 0.4, b - 0.4, 0.15, 2.7, -0.46, { nu: 2, nv: 1, col: rgb(52, 50, 48), line: 0.05, use: 3 });
        for (const u of [a, b]) f.box('stone', u - 0.02, u + 0.02, 0, 4.3, -0.5, 0, S);
        f.box('stone', a, b, 3.3, 4.3, -0.5, 0.02, S);
        continue;
      }
      fitOut(k, f, a, b, 0.12, 3.05, -0.18, [kind], 300 + Math.round(a));
      f.rect('metal', a, b, 3.0, 4.3, -0.17, L(rgb(80, 60, 50)));
      lightbox(f, a - 0.02, b + 0.02, 3.1, 4.25, -0.1, 0.32, board, { day: 0.12, night: 0.6 });
      f.letters(id as 'y_dry', (a + b) / 2, 3.4, 0.5, { col: ink, d: 0.33, t: 0.03, day: 0.14, night: 0.5, fit: Math.min((b - a) * 0.78, 3.2) });
      k.detail(() => {
        // frames, a door, stickers on the glass, a lamp over the board
        f.frame({ u0: a, u1: b, y0: 0.12, y1: 3.05 }, -0.2, 0.07, 0.12, L(kind === 'cafe' ? rgb(110, 40, 36) : rgb(66, 62, 60)), { u: [a + (b - a) * 0.36, a + (b - a) * 0.68] });
        f.box('metal', a + (b - a) * 0.39, a + (b - a) * 0.42, 0.9, 1.6, -0.08, -0.03, L(rgb(190, 192, 192)));
        for (let j = 0; j < 4; j++) f.rect('face', a + 0.25 + j * 0.3, a + 0.48 + j * 0.3, 1.3 + (j % 2) * 0.4, 1.62 + (j % 2) * 0.4, -0.07, G([rgb(230, 228, 220), rgb(110, 160, 196), rgb(222, 180, 90), rgb(206, 110, 96)][(j + Math.round(a)) % 4], 0.12, 0.3));
        const c = (a + b) / 2;
        f.wire('metal', [[c, 4.6, 0.02], [c, 4.7, 0.7]], 0.03, L(DARK));
        f.box('metal', c - 0.14, c + 0.14, 4.6, 4.72, 0.6, 0.84, L(DARK));
      });
    }
    f.box('stone', at, W, 0, 4.3, -0.3, 0.02, S);
    // things out on the pavement: a red deck and chairs, a clothes rail under a sheet, boards on legs
    k.detail(() => {
      f.box('conc', 11.2, 14.9, 0, 0.16, 0.25, 1.25, L(rgb(122, 58, 48)));
      for (const u of [11.8, 12.5]) f.box('metal', u, u + 0.45, 0.55, 0.6, 0.45, 0.9, L(rgb(150, 154, 156))), f.box('metal', u, u + 0.45, 0.6, 1.0, 0.45, 0.49, L(rgb(150, 154, 156)));
      f.box('conc', 3.4, 5.2, 0.35, 1.5, 0.5, 1.0, L(rgb(96, 178, 190)));
      for (const [u, id, c] of [[24.6, 'y_nail', rgb(48, 72, 132)], [19.6, 'y_land', rgb(226, 178, 66)]] as const) {
        f.box('metal', u, u + 0.62, 0.12, 1.5, 0.75, 0.95, L(rgb(70, 72, 76)), true);
        for (const g of [new Face(k, f.xz(u - 0.004, 0.75), f.xz(u - 0.004, 0.95)), f.part(u, u + 0.62, 0.956)]) g.rect('face', 0.02, g.len - 0.02, 0.2, 1.45, 0, G(c, 0.14, 0.7));
        f.letters(id, u + 0.31, 0.95, 0.16, { col: rgb(244, 242, 236), d: 0.96, t: 0.005, day: 0.2, night: 1, fit: 0.5 });
      }
    });
    // the boards that stand out: the bath's tall blue one at the near end, green and navy at the far one
    blade(k, f, 0.35, 6.6, 10.9, 0.25, 0.95, rgb(58, 108, 186), (s) => { s.letters('y_seorim', s.len / 2, 9.95, 0.66, { col: rgb(244, 244, 240), d: 0.004, t: 0.01, day: 0.3, night: 1.2, down: 1.2 }); }, 0.24);
    blade(k, f, 0.35, 5.1, 6.45, 0.25, 0.95, rgb(120, 60, 48), (s) => { s.letters('y_paper', s.len / 2, 5.55, 0.42, { col: rgb(238, 206, 140), d: 0.004, t: 0.01, day: 0.3, night: 1.1 }); }, 0.24);
    blade(k, f, 0.35, 3.6, 4.95, 0.25, 0.95, rgb(196, 190, 170), (s) => { s.letters('y_cosme', s.len / 2, 4.1, 0.3, { col: rgb(80, 84, 76), d: 0.004, t: 0.01, day: 0.2, night: 0.8 }); }, 0.24);
    blade(k, f, W - 0.3, 4.6, 8.2, 0.2, 0.75, rgb(44, 122, 66), (s) => { s.letters('y_mart', s.len / 2, 7.5, 0.5, { col: rgb(240, 242, 236), d: 0.004, t: 0.01, day: 0.3, night: 1.2, down: 1.2 }); }, 0.2);
    blade(k, f, W - 0.3, 8.4, 10.0, 0.2, 0.75, rgb(200, 190, 160), (s) => { s.letters('y_land', s.len / 2, 9.05, 0.24, { col: rgb(90, 60, 40), d: 0.004, t: 0.01, day: 0.2, night: 0.9, fit: 0.62 }); }, 0.2);
    blade(k, f, W - 0.3, 10.2, 12.0, 0.2, 0.75, rgb(38, 44, 74), (s) => { s.letters('y_tax', s.len / 2, 11.35, 0.44, { col: rgb(240, 240, 238), d: 0.004, t: 0.01, day: 0.3, night: 1.2, down: 1.22 }); }, 0.2);
    roofGear(k, f, 7, -6, H - 0.7, 1949);
  }
}
