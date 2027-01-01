// 연남·연희·홍대 나머지, at the crossings of the inner streets: the house under the folded zinc roof, the dark granite café corner, the
// orange brick estate agent's and the grey house with gridded windows. Measured on the 360° walk of 2025-06-13 (docs/districts/yeonnam.md).
import { Face, inset, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { archBand, archHead, archWall, blade, cooler, DARK, G, L, lightbox, roofGear, type Arch } from './parts';

/** The face between two corners of a ring, looking out. */
const between = (k: Kit, ring: V2[], a: V2, b: V2) => {
  const near = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const r = outward(ring), i = r.findIndex((p, j) => { const q = r[(j + 1) % r.length]; return (near(p, a) && near(q, b)) || (near(p, b) && near(q, a)); });
  return new Face(k, r[i], r[(i + 1) % r.length]);
};
/**
 * The estate agent's corner: five storeys of orange brick, cut corners, steel windows behind black frames, a collar of dark green tiles for a roof; at its
 * back a round stair with a gable. Round the foot a yellow board and a blue one under it, a green awning on the side street.
 */
export function orangeBrick(k: Kit) {
  const ring: V2[] = [[-466.9, -453.7], [-466.1, -451.95], [-464.55, -452.6], [-460.35, -446.35], [-468.3, -441.05], [-472.0, -446.75], [-471.35, -450.5]];
  const br = rgb(128, 90, 66), B = L(br), H = 14.2, tile = L(rgb(46, 66, 58), 0.3, 0.22), gls = rgb(76, 104, 100), IR = L(DARK), R = rng(1793);
  const A = between(k, ring, [-471.35, -450.5], [-466.9, -453.7]), C = between(k, ring, [-472, -446.75], [-471.35, -450.5]), D = between(k, ring, [-468.3, -441.05], [-472, -446.75]);
  for (const f of k.faces(ring)) {
    const is = (g: Face) => Math.hypot(g.a[0] - f.a[0], g.a[1] - f.a[1]) < 0.1, street = is(A) || is(C) || is(D), n = f.len < 2.5 ? 0 : is(D) ? 2 : is(A) ? 2 : 1, w = f.len / Math.max(1, n), holes: Hole[] = [];
    for (let i = 0; i < n; i++) for (const [j, y] of [4.6, 7.35, 10.1, 12.35].entries()) {
      const ww = is(C) ? 1.9 : is(D) && i === (0) ? 1.0 : 1.55, hh = j === 3 ? 1.15 : 1.45;
      holes.push({ u0: (i + 0.5) * w - ww / 2, u1: (i + 0.5) * w + ww / 2, y0: y, y1: y + hh });
    }
    f.wall('brick', 0, f.len, street ? 3.3 : 0, H, holes, B);
    for (const h of holes) {
      f.reveal('brick', h, 0.16, L(shade(br, 0.6)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.14, { nu: 2, nv: 1, col: gls, line: 0.04, dark: true, use: 1 });
      k.detail(() => {
        f.frame({ u0: h.u0 - 0.05, u1: h.u1 + 0.05, y0: h.y0 - 0.05, y1: h.y1 + 0.05 }, 0, 0.06, 0.05, IR);
        // a grille over the lower half, a course of standing bricks over the head
        for (const y of [0.16, 0.34, 0.52]) f.box('metal', h.u0, h.u1, h.y0 + y, h.y0 + y + 0.02, 0.04, 0.06, IR);
        for (let u = h.u0; u < h.u1; u += 0.16) f.box('metal', u, u + 0.018, h.y0, h.y0 + 0.54, 0.04, 0.06, IR);
        f.box('brick', h.u0 - 0.12, h.u1 + 0.12, h.y1 + 0.08, h.y1 + 0.3, 0, 0.03, L(shade(br, 0.85)));
        if (street && R() < 0.3) cooler(f, h.u1 + 0.5, h.y0 - 0.3, 0.02);
      });
    }
    if (street) k.detail(() => {
      // the corners' toothed bricks, course on course
      for (const u of [0, f.len]) for (let y = 3.6; y < H - 0.3; y += 0.3) f.box('brick', Math.max(0, u - 0.28), Math.min(f.len, u + 0.28), y, y + 0.15, 0, 0.04, L(shade(br, 0.92)));
      for (const y of [6.7, 9.45, 12.05]) f.box('brick', 0, f.len, y, y + 0.14, 0, 0.05, L(shade(br, 1.12)));
    });
    // the collar of tiles, steep
    const e = 0.45;
    k.quad('metal', f.at(-0.2, H - 0.1, e), f.at(f.len + 0.2, H - 0.1, e), f.at(f.len, H + 0.95, -0.1), f.at(0, H + 0.95, -0.1), tile);
    k.quad('metal', f.at(0, H - 0.1, 0), f.at(f.len, H - 0.1, 0), f.at(f.len + 0.2, H - 0.1, e), f.at(-0.2, H - 0.1, e), L(rgb(120, 116, 106)));
  }
  k.roof('brick', ring, H + 0.9, 0.7, 0.2, B);
  // the round stair with its gable at the back end of the front
  {
    const f = A, flip = Math.hypot(f.a[0] + 471.35, f.a[1] + 450.5) < 0.5, c = flip ? f.len - 1.0 : 1.0, p = f.xz(c, -0.5), r = 1.35;
    k.tube('brick', p[0], p[1], r, 3.3, H + 1.4, B, 18);
    for (const y of [6, 9, 12]) { const q = 0.0; f.glass(c - 0.4 + q, c + 0.4 + q, y, y + 1.3, r - 0.48, { nu: 1, nv: 2, col: gls, line: 0.05, dark: true, use: 3 }); }
    const a: Arch = { u0: c - 0.42, u1: c + 0.42, y0: H + 1.5, y1: H + 2.9, spring: H + 2.4 };
    archWall(k, f, 'brick', c - 1.35, c + 1.35, H + 1.3, H + 3.2, [a], B, 0.3, L(shade(br, 0.7)), r - 0.55);
    archHead(k, f, a, r - 0.8, gls);
    f.glass(a.u0, a.u1, a.y0, a.spring, r - 0.8, { nu: 1, nv: 1, col: gls, line: 0.05, dark: true, use: 3 });
    archBand(f, { u0: c - 1.35, u1: c + 1.35, y0: H + 1.4, y1: H + 4.0, spring: H + 3.2 }, 0.16, r - 0.4, 'conc', L(rgb(150, 142, 128)));
    f.plate('brick', [[c - 1.35, H + 3.2], [c + 1.35, H + 3.2], ...Array.from({ length: 11 }, (_, i) => [c + 1.35 * Math.cos((i * Math.PI) / 10), H + 3.2 + 0.8 * Math.sin((i * Math.PI) / 10)] as V2)], r - 0.85, r - 0.55, B, B, 'brick');
  }
  // ---- the foot: glass between brick piers, the boards round the corner
  const yel = rgb(196, 166, 66), blu = rgb(48, 70, 140);
  for (const [f, id, kind, ink] of [[A, 'y_estate', 'office', rgb(60, 58, 110)], [C, 'y_land', 'office', rgb(170, 60, 54)], [D, 'y_gim', 'cafe', rgb(236, 232, 214)]] as [Face, string, 'office' | 'cafe', RGB][]) {
    const green = f === D;
    for (const u of [0, f.len - 0.5]) f.box('brick', u, u + 0.5, 0, 3.4, -0.4, 0.02, L(shade(br, 0.8)));
    f.box('stone', 0, f.len, 0, 0.12, -0.4, 0.1, L(rgb(140, 138, 132)));
    f.rect('metal', 0, f.len, 2.6, 3.4, -0.1, L(DARK));
    fitOut(k, f, 0.5, f.len - 0.5, 0.12, 2.65, -0.12, [kind], 1793 + Math.round(f.len));
    if (green) {
      k.quad('metal', f.at(0.1, 2.5, 1.0), f.at(f.len - 0.1, 2.5, 1.0), f.at(f.len - 0.1, 3.5, 0.05), f.at(0.1, 3.5, 0.05), L(rgb(48, 112, 76)));
      f.box('metal', 0.1, f.len - 0.1, 2.25, 2.5, 0.97, 1.0, L(rgb(48, 112, 76)), true);
      f.letters(id, f.len / 2, 3.62, 0.5, { col: ink, side: rgb(40, 70, 52), d: 0.08, t: 0.1, day: 0.15, night: 1.0, fit: 3 });
    } else {
      lightbox(f, -0.05, f.len + 0.05, 3.2, 4.15, 0.02, 0.28, yel, { day: 0.1, night: 0.6 });
      lightbox(f, -0.05, f.len + 0.05, 2.8, 3.2, 0.02, 0.3, blu, { day: 0.1, night: 0.6 });
      f.letters(id, f === A ? f.len / 2 + (Math.hypot(f.a[0] + 471.35, f.a[1] + 450.5) < 0.5 ? -0.85 : 0.85) : f.len / 2, 3.42, 0.52, { col: ink, d: 0.29, t: 0.03, day: 0.12, night: 0.4, fit: f === A ? 3 : Math.min(f.len * 0.8, 3.6) });
      f.letters('y_sale', f.len / 2, 2.89, 0.22, { col: rgb(236, 236, 232), d: 0.31, t: 0.01, day: 0.2, night: 0.8, fit: f.len * 0.62 });
    }
    k.detail(() => {
      f.frame({ u0: 0.5, u1: f.len - 0.5, y0: 0.12, y1: 2.65 }, -0.14, 0.06, 0.1, L(rgb(170, 172, 172)), { u: [f.len / 2] });
      // listings taped over the glass
      if (!green) for (let i = 0; i < 6; i++) f.rect('face', 0.65 + (i % 3) * 0.34, 0.93 + (i % 3) * 0.34, 1.2 + Math.floor(i / 3) * 0.45, 1.58 + Math.floor(i / 3) * 0.45, -0.06, G(rgb(232, 230, 222), 0.1, 0.25)), f.rect('face', 0.65 + (i % 3) * 0.34, 0.93 + (i % 3) * 0.34, 1.5 + Math.floor(i / 3) * 0.45, 1.58 + Math.floor(i / 3) * 0.45, -0.055, G(rgb(170, 70, 60), 0.1, 0.25));
    });
  }
  const f = C;
  blade(k, f, f.len - 0.3, 4.2, 6.6, 0.2, 0.72, yel, (s) => { s.letters('y_estate_v', s.len / 2, 5.85, 0.6, { col: rgb(170, 60, 54), d: 0.004, t: 0.01, day: 0.12, night: 0.6, down: 1.15 }); });
  k.detail(() => {
    // the standing board, a mail box, meters and pipes on the side
    f.box('metal', 0.4, 1.0, 0, 1.25, 1.3, 1.6, L(yel), true);
    f.letters('y_estate_v', 0.7, 0.8, 0.3, { col: rgb(170, 60, 54), d: 1.605, t: 0.01, day: 0.12, night: 0.4, down: 1.2 });
    for (const g of [A, D]) g.wire('metal', [[g.len - 0.7, 3.5, 0.05], [g.len - 0.7, H - 0.2, 0.05]], 0.09, L(rgb(170, 168, 160)));
  });
}

/**
 * The grey house at the junction: walls of big dull panels, blank at the corner, then two bays of windows six panes each through three storeys; along
 * the side street a dark curtain; a paler top floor set with black dormer boxes, a white board over a restaurant below.
 */
export function gridGrey(k: Kit) {
  const ring: V2[] = [[-442.7, -369.3], [-433.2, -376.85], [-428.15, -369.8], [-429.1, -364.75], [-435.65, -360.15]];
  const gp = rgb(80, 82, 83), P = L(gp, 2.3, 0.86), H = 13.9, H2 = 16.9, sky = rgb(56, 78, 102), IR = L(rgb(30, 32, 35)), pale = L(rgb(136, 138, 138), 2.3, 0.86);
  const main = between(k, ring, [-433.2, -376.85], [-428.15, -369.8]), side = between(k, ring, [-442.7, -369.3], [-433.2, -376.85]);
  const near = Math.hypot(main.a[0] + 433.2, main.a[1] + 376.85) < 0.5, U = (a: number, b: number): V2 => (near ? [a, b] : [main.len - b, main.len - a]);
  for (const f of k.faces(ring)) {
    const m = Math.hypot(f.a[0] - main.a[0], f.a[1] - main.a[1]) < 0.1, s = Math.hypot(f.a[0] - side.a[0], f.a[1] - side.a[1]) < 0.1, holes: Hole[] = [];
    const bays: V2[] = m ? [U(2.7, 5.3), U(5.75, 8.35)] : s ? [[0.5, f.len / 2 - 0.15], [f.len / 2 + 0.15, f.len - 1.6]] : f.len > 4 ? [[f.len / 2 - 0.9, f.len / 2 + 0.9]] : [];
    if (m || s) for (const [a, b] of bays) for (const y of [4.45, 7.65, 10.85]) holes.push({ u0: a, u1: b, y0: y, y1: y + 2.55 });
    else for (const [a, b] of bays) for (const y of [4.8, 8, 11.2]) holes.push({ u0: a, u1: b, y0: y, y1: y + 1.5 });
    f.wall('metal', 0, f.len, m || s ? 3.3 : 0, H, holes, P);
    for (const h of holes) {
      f.reveal('metal', h, 0.2, L(shade(gp, 0.55)));
      const w = Math.max(2, Math.round((h.u1 - h.u0) / 0.95));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.18, { nu: w, nv: 2, col: s ? shade(sky, 0.6) : sky, line: 0.05, dark: true, use: 0 });
      k.detail(() => f.frame(h, -0.18, 0.09, 0.1, IR, { u: Array.from({ length: w - 1 }, (_, i) => h.u0 + ((i + 1) * (h.u1 - h.u0)) / w), y: [h.y0 + 1.3] }));
    }
    if (m || s) k.detail(() => { for (const y of [3.85, 7.05, 10.25]) f.box('metal', m ? U(2.6, 8.45)[0] : 0.4, m ? U(2.6, 8.45)[1] : f.len - 1.5, y + 3.18, y + 3.26, 0, 0.09, IR); });
    // the top floor, a hand's breadth in, black boxes with glass standing out of it
    f.box('metal', 0, f.len, H, H + 0.14, -0.4, 0.16, L(rgb(60, 62, 64)));
    f.wall('metal', 0, f.len, H, H2, [], pale, -0.14);
    if (m || s) for (const [a, b] of m ? [U(1.6, 3.3), U(5.0, 6.2)] : [[2, 4.6], [6.4, 9]] as V2[]) {
      f.box('metal', a, b, H + 0.5, H2 + 0.35, -0.2, 0.25, IR);
      f.glass(a + 0.1, b - 0.1, H + 0.6, H2 + 0.25, 0.26, { nu: 2, nv: 2, col: sky, line: 0.05, dark: true, use: 1 });
    }
  }
  k.roof('metal', inset(ring, 0.14), H2, 0.4, 0.2, pale);
  // ---- the foot: the way in under the corner, the restaurant's dark front with its white board
  for (const [f, a, b, kind] of [[main, ...U(2.5, main.len - 0.1), 'cafe'], [side, 0.3, side.len - 2.2, 'cafe']] as [Face, number, number, 'cafe'][]) {
    f.rect('metal', 0, f.len, 0, 3.4, -2.3, L(rgb(60, 60, 62), 0.9, 0.9));
    k.quad('metal', f.at(0, 3.3, -2.3), f.at(f.len, 3.3, -2.3), f.at(f.len, 3.3, 0), f.at(0, 3.3, 0), L(rgb(90, 92, 94), 1.2, 0.3));
    for (const u of [a, b]) f.box('metal', u - 0.12, u + 0.12, 0, 3.3, -2.3, 0.0, L(rgb(52, 46, 42)), true);
    f.box('metal', a, b, 2.75, 3.3, -0.4, -0.02, L(rgb(44, 40, 38)), true);
    f.box('conc', a, b, 0, 0.75, -0.42, -0.1, L(rgb(86, 48, 36)), true);
    fitOut(k, f, a + 0.12, b - 0.12, 0.05, 2.75, -0.24, [kind], 1881 + Math.round(f.len));
    k.detail(() => {
      f.frame({ u0: a + 0.12, u1: b - 0.12, y0: 0.75, y1: 2.75 }, -0.24, 0.06, 0.12, L(rgb(60, 48, 40)), { u: [a + (b - a) * 0.34, a + (b - a) * 0.67] });
      for (const t of [0.17, 0.5, 0.84]) {
        const u = a + (b - a) * t;
        f.wire('metal', [[u, 4.5, 0.02], [u, 4.62, 0.4]], 0.03, IR);
        f.box('metal', u - 0.12, u + 0.12, 4.5, 4.62, 0.34, 0.62, L(rgb(190, 160, 90)));
      }
    });
  }
  const [a, b] = U(3.1, 7.7);
  main.box('metal', a, b, 3.2, 4.3, 0.0, 0.14, L(rgb(200, 198, 192)));
  main.letters('y_yuna', (a + b) / 2, 3.52, 0.5, { col: rgb(40, 40, 42), side: rgb(20, 20, 22), d: 0.14, t: 0.05, day: 0.02, night: 0.1, fit: 1.5 });
  k.detail(() => {
    main.frame({ u0: (a + b) / 2 - 0.95, u1: (a + b) / 2 + 0.95, y0: 3.36, y1: 4.16 }, 0.14, 0.04, 0.03, IR);
    for (const u of [a + 0.8, b - 0.8]) main.wash(u - 0.6, u + 0.6, 4.3, 3.2, 0.15, rgb(120, 104, 74));
    for (let i = 0; i < 3; i++) cooler(side, side.len - 1.4, 0.1 + i * 0.75, 0.02);
    main.wire('metal', [[U(0.3, 0.3)[0], 0.1, 0.06], [U(0.3, 0.3)[0], H, 0.06]], 0.08, L(rgb(96, 98, 100)));
  });
}

/**
 * The upholsterer's: a brown brick house of four floors with a cut corner, small white windows, three humped dormers on the roof; red boards round the
 * foot over a sagging cream awning, rolls of cloth and a settee put out before them.
 */
export function upholstery(k: Kit) {
  const ring: V2[] = [[-474.6, -432.3], [-482.2, -425.8], [-486.2, -430.4], [-484.75, -431.6], [-489.2, -437.25], [-484.35, -440.85], [-480.05, -440.15]];
  const br = rgb(78, 58, 50), B = L(br), H = 13.1, IN = L(shade(br, 0.6)), wh = L(rgb(190, 190, 184)), gl = rgb(66, 84, 92);
  const cut = between(k, ring, [-484.35, -440.85], [-480.05, -440.15]), main = between(k, ring, [-489.2, -437.25], [-484.35, -440.85]), long = between(k, ring, [-480.05, -440.15], [-474.6, -432.3]);
  const same = (a: Face, b: Face) => Math.hypot(a.a[0] - b.a[0], a.a[1] - b.a[1]) < 0.1;
  for (const f of k.faces(ring)) {
    const street = [cut, main, long].some((g) => same(g, f)), H0: [number, number, number, number][] = [];
    if (same(f, main)) H0.push([0.8, 3.6, 4.5, 1.25], [0.9, 3.7, 7.1, 1.25], [0.9, 1.9, 9.9, 1.0], [2.4, 3.9, 9.8, 1.1]);
    else if (same(f, cut)) H0.push([1.2, 3.0, 4.6, 1.15], [1.1, 2.7, 7.2, 1.15], [0.9, 1.4, 10.4, 0.5]);
    else if (same(f, long)) for (const y of [4.6, 7.3, 10]) H0.push([1.2, 2.6, y, 1.2], [4.6, 6.2, y, 1.2], [7.4, 8.4, y, 1.2]);
    else if (f.len > 4) for (const y of [4.6, 7.3, 10]) H0.push([f.len / 2 - 0.7, f.len / 2 + 0.7, y, 1.2]);
    const holes = H0.map(([u0, u1, y, h]) => ({ u0, u1, y0: y, y1: y + h }));
    f.wall('brick', 0, f.len, street ? 3.0 : 0, H, holes, B);
    for (const h of holes) {
      f.reveal('brick', h, 0.14, IN);
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.12, { nu: h.u1 - h.u0 > 2 ? 3 : 2, nv: 1, col: gl, line: 0.05, dark: false, use: 1 });
      k.detail(() => f.frame(h, -0.1, 0.05, 0.07, wh));
    }
    f.box('conc', -0.05, f.len + 0.05, H, H + 0.16, -0.3, 0.14, L(rgb(84, 80, 76)));
    if (!street) continue;
    // ---- the foot
    for (const u of [0, f.len - 0.35]) f.box('brick', u, u + 0.35, 0, 3.0, -0.4, 0.02, B);
    f.rect('metal', 0, f.len, 2.55, 3.0, -0.08, L(DARK));
    fitOut(k, f, 0.35, f.len - 0.35, 0.05, 2.6, -0.12, ['clothes'], 1871 + Math.round(f.len));
    if (same(f, long)) continue;
    lightbox(f, 0.02, f.len - 0.02, 3.0, 3.85, 0.02, 0.3, rgb(146, 42, 46), { day: 0.05, night: 0.5 });
    f.letters('y_deco', f.len / 2, 3.33, 0.42, { col: rgb(220, 214, 204), d: 0.305, t: 0.03, day: 0.15, night: 1.0, fit: f.len * 0.72 });
    f.letters('y_deco2', f.len / 2, 3.07, 0.16, { col: rgb(220, 214, 204), d: 0.305, t: 0.01, day: 0.15, night: 1.0, fit: f.len * 0.5 });
    const aw = rgb(172, 152, 106), n = Math.round(f.len / 0.8);
    for (let i = 0; i < n; i++) {
      const a = (i * f.len) / n, b = ((i + 1) * f.len) / n, sag = (u: number) => 2.32 + 0.05 * Math.sin(u * 2.4), c = L(shade(aw, i % 2 ? 1 : 0.93));
      k.quad('metal', f.at(a, sag(a), 1.5), f.at(b, sag(b), 1.5), f.at(b, 2.98, 0.05), f.at(a, 2.98, 0.05), c);
      k.quad('metal', f.at(a, sag(a) - 0.26, 1.5), f.at(b, sag(b) - 0.26, 1.5), f.at(b, sag(b), 1.5), f.at(a, sag(a), 1.5), c);
    }
    f.letters('y_deco3', f.len / 2, 2.13, 0.16, { col: rgb(74, 58, 40), d: 1.51, t: 0.005, day: 0.02, night: 0.05, fit: f.len * 0.7 });
    k.detail(() => {
      const R = rng(Math.round(f.len * 100));
      for (const u of [0.1, f.len - 0.1]) f.wire('metal', [[u, 2.3, 1.48], [u, 1.9, 0.05]], 0.04, L(rgb(120, 118, 112)));
      // rolls of cloth on end, leaning on the glass
      for (let i = 0; i < 11; i++) {
        const u = 0.5 + i * 0.17, p = f.xz(u, 0.2 + R() * 0.08);
        k.tube('conc', p[0], p[1], 0.065, 0, 1.3 + R() * 0.55, L([rgb(150, 60, 56), rgb(172, 150, 104), rgb(66, 84, 100), rgb(108, 116, 82), rgb(190, 182, 166), rgb(120, 84, 60)][Math.floor(R() * 6)]), 8);
      }
    });
  }
  {
    // the settee at the corner, under its sheet
    const f = cut, s = L(rgb(170, 168, 160));
    k.detail(() => {
      f.box('conc', 0.9, 2.9, 0.1, 0.45, 1.5, 2.3, s, true);
      f.box('conc', 0.9, 2.9, 0.45, 0.85, 1.5, 1.72, s, true);
      for (const u of [0.9, 2.7]) f.box('conc', u, u + 0.2, 0.45, 0.65, 1.7, 2.3, s, true);
    });
    const end = Math.hypot(cut.a[0] + 480.05, cut.a[1] + 440.15) < 0.5 ? 0.12 : cut.len - 0.12;
    blade(k, f, end, 6.6, 9.4, 0.2, 0.75, rgb(190, 190, 184), (q) => { q.letters('y_noraebang', q.len / 2, 8.6, 0.36, { col: rgb(50, 54, 72), d: 0.004, t: 0.01, day: 0.1, night: 0.6, down: 1.35 }); });
  }
  k.roof('conc', ring, H + 0.1, 0.4, 0.2, L(rgb(84, 80, 76)));
  for (const [f, u] of [[cut, cut.len / 2], [main, 1.6], [main, 4.4]] as [Face, number][]) {
    const a: Arch = { u0: u - 0.5, u1: u + 0.5, y0: H + 0.35, y1: H + 1.15, spring: H + 0.8 };
    archWall(k, f, 'conc', u - 0.65, u + 0.65, H + 0.1, H + 1.3, [a], L(rgb(96, 94, 90)), 0.2, L(rgb(70, 68, 66)), -0.2);
    archHead(k, f, a, -0.4, gl);
    f.glass(a.u0, a.u1, a.y0, a.spring, -0.4, { nu: 2, nv: 1, col: gl, line: 0.06, dark: false, use: 1 });
    archBand(f, { u0: u - 0.65, u1: u + 0.65, y0: H, y1: H + 1.5, spring: H + 1.1 }, 0.1, 0, 'metal', L(rgb(52, 52, 54)));
    f.box('conc', u - 0.65, u + 0.65, H + 0.1, H + 1.28, -2.2, -0.42, L(rgb(80, 78, 76)));
  }
}
