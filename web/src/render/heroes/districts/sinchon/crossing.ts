// The 서대문 crossing: the bank with the bent glass face, the hotel over against it, the stone office with blue seams, the long brown one.
import { Face, outward, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { plant } from '../../station';
import { L } from './parts';
import { curtain, grid, screen, spread } from './towers';

const mid = (r: V2[]): V2 => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
/** A face seen from outside between two corners of a building that holds `c`. */
const face = (k: Kit, a: V2, b: V2, c: V2) => { const f = new Face(k, a, b); return f.n[0] * (a[0] - c[0]) + f.n[1] * (a[1] - c[1]) > 0 ? f : new Face(k, b, a); };

/** A tall hotel: charcoal, white and straw fields each with its own columns of windows over a white foot, a dark screen round the top. */
export function hotel(k: Kit) {
  const R: V2[] = [[3624.35, -870.65], [3625.7, -869.7], [3629.25, -871], [3642.45, -878.35], [3646.15, -879.65], [3655.55, -883.25], [3660.8, -868.9], [3647.6, -864.05], [3647.75, -863.55], [3632.2, -857.85], [3632, -858.35], [3630.85, -857.95], [3628.85, -859.35], [3627.9, -857.95], [3619.55, -863.8]];
  const char = L(rgb(100, 95, 92), 1.2, 0.6), pale = L(rgb(202, 197, 188), 1.6, 0.8), straw = L(rgb(166, 157, 128), 1.6, 0.8), brown = L(rgb(106, 95, 86), 1.2, 0.6), green = L(rgb(74, 82, 78), 1.5, 0), grey = L(rgb(146, 140, 132), 1.2, 0.6);
  const h = 3.27, foot = 9.6, H = foot + 24 * h, win = rgb(74, 76, 78), W = 1.85, frame = rgb(56, 54, 52);
  // the street front as one plane, from its north end; the map's small kinks lie within 0.9 m of it
  const f = face(k, [3625.7, -869.7], [3655.55, -883.25], [3640, -868]), w = f.len, rev = f.a[0] > 3640, U = (m: number) => (rev ? m : w - m);
  const part = (a: number, b: number) => [Math.min(U(a), U(b)), Math.max(U(a), U(b))] as const;
  const G0 = (a: number, b: number, y0: number, n: number, cols: number[], look: typeof char, d = 0.2, w0 = W) => { const [p, q] = part(a, b); grid(k, f, { u0: p, u1: q, y0, n, h, cols: cols.map(U), w: w0, lo: 0.95, hi: 2.6, look, col: win, use: 1, bars: [0.66], frame, d }); };
  const dark = [2.1, 5.3, 8.6, 11.9, 15.2], y4 = foot + 4 * h;
  G0(0, 17.6, y4, 20, dark, char);
  G0(17.6, 21.4, y4, 20, [19.5], pale);
  G0(0, 21.4, foot, 4, [...dark, 19.5], pale, 0.2, 2.2);
  G0(21.4, w, foot, 24, [23.7, 28.2], straw);
  // sills of paler board under the windows of the charcoal field, a groove beside each colour
  k.detail(() => { for (let j = 0; j < 20; j++) for (const c of dark) { const u = U(c); f.box('metal', u - W / 2 - 0.05, u + W / 2 + 0.3, y4 + j * h + 0.12, y4 + j * h + 0.95, 0, 0.07, L(rgb(140, 133, 124))); } });
  for (const m of [17.6, 21.4]) f.box('metal', U(m) - 0.09, U(m) + 0.09, foot, H, 0, 0.12, L(rgb(168, 160, 148)));
  // the end toward the crossing's far side, the back, the flank
  const rest = [[R[5], R[6]], [R[6], R[9]], [R[9], R[14]], [R[14], R[0]], [R[0], R[1]]] as [V2, V2][];
  for (const [i, [a, b]] of rest.entries()) {
    const g = face(k, a, b, i === 4 ? [3625, -865] : [3640, -870]), n = Math.max(2, Math.floor(g.len / 3.6));
    grid(k, g, { u0: 0, u1: g.len, y0: foot, n: 24, h, cols: i >= 3 ? [] : spread(0.6, g.len - 0.6, n), w: W, lo: 0.95, hi: 2.6, look: [grey, straw, brown, brown, brown][i], col: win, use: 1, bars: [0.66], frame });
    g.rect('stone', 0, g.len, 0, foot, 0, L(rgb(120, 116, 110), 1.2, 0.6));
  }
  const ring = outward([R[0], R[1], R[5], R[6], R[9], R[14]]);
  // two storeys of dark stone and glass at the pavement, a canopy, the lounge, a café
  const g0 = L(rgb(84, 86, 84), 1.4, 0.7);
  f.box('metal', 0, w, 8.6, foot, 0, 0.5, green);
  f.box('metal', 0, w, 0, 0.12, -0.02, 0.05, g0);
  const n = 7, p = w / n;
  for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * p - 0.4), Math.min(w, i * p + 0.4), 0, 8.6, -0.6, 0.05, g0);
  for (let i = 0; i < n; i++) {
    const a = i * p + 0.4, b = (i + 1) * p - 0.4;
    f.glass(a, b, 4.7, 8.6, -0.4, { nu: 3, nv: 2, col: rgb(70, 80, 82), line: 0.03, dark: true, use: 3 });
    f.box('metal', a, b, 4.1, 4.7, -0.5, -0.1, green);
    fitOut(k, f, a, b, 0.12, 4.1, -0.45, [i < 3 ? 'cafe' : i === 3 ? 'lobby' : i === 4 ? 'lobby' : 'bakery'], 40 + i, rgb(196, 178, 148));
  }
  f.box('metal', 3.4 * p, 4.6 * p + p * 0.4, 4.15, 4.5, -0.4, 2.2, L(rgb(64, 66, 66)));
  f.letters('sd_hotel_s' as never, 4.2 * p, 5.2, 0.42, { col: rgb(222, 216, 202), d: -0.36, t: 0.05, day: 0.04, night: 0.9 });
  f.letters('sd_cafe' as never, 1.5 * p, 4.24, 0.34, { col: rgb(222, 216, 202), d: -0.09, t: 0.04, day: 0.04, night: 0.9 });
  // the screen on top: dark posts, a heavy brow, the name under it
  const brow = L(rgb(58, 60, 60));

  f.box('metal', -0.3, w + 0.3, H + 3.1, H + 4.6, -0.5, 0.5, brow);
  for (let i = 0; i <= 9; i++) f.box('stone', Math.max(0, (i * w) / 9 - 0.25), Math.min(w, (i * w) / 9 + 0.25), H, H + 3.1, -0.4, 0.02, L(rgb(176, 168, 152)));
  for (const [a, b] of rest.slice(0, 4)) { const g = face(k, a, b, [3640, -870]); g.box('metal', -0.2, g.len + 0.2, H + 3.1, H + 4.6, -0.5, 0.2, brow); for (let i = 1; i < 5; i++) g.box('stone', (i * g.len) / 5 - 0.2, (i * g.len) / 5 + 0.2, H, H + 3.1, -0.4, 0, L(rgb(150, 142, 130))); }
  const [na, nb] = part(1.5, 14.5);
  f.letters('sd_hotel' as never, (na + nb) / 2, H - 0.75, 1.75, { col: rgb(214, 212, 204), side: rgb(120, 118, 112), d: 0.25, t: 0.25, day: 0.03, night: 1.1, fit: 12.4 });
  k.cap('conc', ring, H + 0.02, L(rgb(128, 126, 120)));
  plant(k, [[3630, -867], [3648, -874], [3651, -868], [3633, -861]], H, 21);
}

/** The bank tower: a skin of blue glass bent in a quarter round over storeys that show their floors, a crown of open bars. */
export function bankTower(k: Kit) {
  const R: V2[] = [[3694.45, -969.3], [3705.15, -974.65], [3708.05, -971.1], [3710.1, -972.75], [3713.9, -969.5], [3717.15, -966.35], [3740.15, -937.7], [3727.05, -931.5], [3725.35, -933.6], [3720, -929.3], [3721.2, -927.85], [3709.85, -922.55], [3708.35, -923.9], [3706.9, -925.3], [3705.25, -927.05], [3703.7, -928.9], [3702.7, -930.15], [3701.6, -931.65], [3700.75, -932.95], [3699.6, -934.75], [3698.55, -936.6], [3697.45, -938.85], [3696.7, -940.45], [3696.1, -941.9], [3695.1, -944.75], [3694.45, -946.9], [3694.05, -948.55], [3693.65, -950.25], [3693.45, -951.55], [3693.2, -953.15], [3692.95, -954.95], [3692.85, -956.35], [3692.75, -958.25], [3696.5, -961.25]];
  const c = mid(R), H = 89.4, n = 20, h = 4.2, foot = H - n * h, col = rgb(96, 114, 128), skin = rgb(108, 128, 146), band = L(rgb(118, 132, 136)), dk = L(rgb(58, 70, 78)), n0 = R.length;
  // where the smooth skin begins and how high its lower edge hangs: low at the far end, seven storeys up at the seam
  const S0 = 11, S1 = 29, seam = (i: number) => 13.5 + ((i - S0) / (S1 - S0)) ** 1.15 * 16.5;
  for (let i = 0; i < n0; i++) {
    const a = R[i], b = R[(i + 1) % n0], f = face(k, a, b, c), w = f.len, bend = i >= S0 && i < 32, on = i >= S0 && i < S1;
    if (bend || i >= 32 || i === 0) {
      // floors with double lines of sunshade, clear glass between
      const y1 = on ? seam(i + (i < 12 ? 0.5 : 1)) : H, m = on ? Math.ceil((y1 - foot) / h) : n;
      f.glass(0, w, foot, foot + m * h, on ? -0.7 : 0, { nu: Math.max(1, Math.round(w / 1.6)), nv: m, col, line: 0.02, dark: true, use: 0 });
      for (let j = 0; j <= m; j++) {
        const y = foot + j * h;
        f.rect('metal', 0, w, y, y + 0.75, on ? -0.66 : 0.03, j % 4 === 2 ? L(rgb(132, 142, 138)) : L(rgb(86, 100, 108)));
        if (j < m || !on) for (const q of [0, 0.75]) f.box('metal', -0.02, w + 0.02, y + q - 0.05, y + q + 0.05, on ? -0.7 : 0, on ? -0.35 : 0.38, dk);
      }
      if (on) {
        // the skin: flat panes in storey-high rows, thin joints, its edge a dark line running down
        const ya = seam(i), yb = seam(i + 1), hang = Math.max(ya, yb);
        const rows = Math.round((H - hang) / h), left = f.a === a || (f.a[0] === a[0] && f.a[1] === a[1]), pa = left ? ya : yb, pb = left ? yb : ya;
        f.glass(0, w, hang, H, 0.12, { nu: 1, nv: rows, col: skin, line: 0.012, dark: false, use: 0 });
        k.tri('glass', ...((pa < pb ? [f.at(0, pa, 0.12), f.at(w, pb, 0.12), f.at(0, hang, 0.12)] : [f.at(0, pa, 0.12), f.at(w, pb, 0.12), f.at(w, hang, 0.12)]) as [V3, V3, V3]), { col: skin, aux: [-0.02, 0.05, 0] });
        k.quad('metal', f.at(0, pa, 0.13), f.at(0, pa, -0.7), f.at(w, pb, -0.7), f.at(w, pb, 0.13), dk);
        k.bar('metal', f.at(0, pa, 0.14), f.at(w, pb, 0.14), 0.3, 0.2, dk);
        k.detail(() => { for (let j = 1; j < (H - hang) / h; j++) f.rect('metal', 0, w, hang + j * h, hang + j * h + 0.1, 0.135, L(rgb(140, 152, 158))); });
      }
      if (i === S1 - 1) f.box('metal', w - 0.12, w, seam(S1), H, -0.7, 0.14, dk), f.box('metal', 0, 0.12, seam(S1), H, -0.7, 0.14, dk);
      // two storeys of clear glass at the ground behind round columns
      f.glass(0, w, 0.4, foot, -0.9, { nu: 1, nv: 2, col: rgb(74, 88, 92), line: 0.03, dark: true, use: 3 });
      f.rect('stone', 0, w, 0, 0.4, -0.9, L(rgb(104, 104, 102)));
      k.quad('metal', f.at(0, foot, on ? -0.7 : 0.03), f.at(0, foot, -0.9), f.at(w, foot, -0.9), f.at(w, foot, on ? -0.7 : 0.03), dk);
      if (bend && i % 4 === 0) { const p = f.xz(w / 2, -0.35); k.tube('metal', p[0], p[1], 0.42, 0, on ? seam(i) + 0.3 : foot, L(rgb(150, 154, 154)), 14); }
    } else {
      // back and flank: blind blue-grey panels, windows in the long ones
      curtain(k, f, 0, w, foot, { n, h, pitch: 1.7, col, band: 1.2, bandLook: band });
      f.rect('stone', 0, w, 0, foot, 0, L(rgb(120, 122, 120), 1.2, 0.8));
    }
    f.box('metal', 0, w, H - 0.15, H + 0.35, -0.4, 0.2, band);
  }
  k.cap('conc', R, H + 0.1, L(rgb(122, 126, 126)));
  const bars = L(rgb(170, 182, 184));
  screen(k, [R[6], R[0], R[33]].map((p) => p), H + 0.3, H + 9.4, 6, 1.9, bars);
  screen(k, [R[0], R[1], R[5], R[6]], H + 0.3, H + 9.4, 6, 1.9, bars);
  screen(k, [R[33], ...R.slice(11, 33).reverse()], H + 0.3, H + 5.6, 3, 1.9, bars);
  k.box('metal', 3714, H, -950, 9, 6, 9, 0.68, L(rgb(120, 134, 142), 1.5, 1));
  plant(k, [[3706, -940], [3720, -936], [3724, -942], [3708, -946]], H, 23);
  // the name on the brow of the bend, the banking hall's board at the ground
  const q = face(k, R[16], R[24], c);
  q.letters('sd_bank' as never, q.len / 2, H + 1.0, 2.3, { col: rgb(206, 208, 204), side: rgb(110, 116, 118), d: 1.7, t: 0.3, day: 0.03, night: 1.2 });
  const s = face(k, R[29], R[32], c);
  s.box('metal', 0, s.len, 3.6, 4.5, -0.8, 0.3, L(rgb(46, 66, 74)));
  s.letters('sd_bank' as never, s.len / 2, 3.8, 0.45, { col: rgb(222, 220, 212), d: 0.31, t: 0.04, day: 0.05, night: 1 });
}

/** The stone office: warm granite with square windows, folded blue glass running down two of its seams, glass attics, a timber-dark crown. */
export function blueSeam(k: Kit) {
  const c0: V2 = [3528.35, -1030.9], c1: V2 = [3549.15, -1004.6], c2: V2 = [3529.5, -989.5], c3: V2 = [3507.85, -1017.25], C = mid([c0, c1, c2, c3]);
  const st = L(rgb(162, 153, 139), 1.35, 0.72), lo = L(rgb(136, 129, 119), 1.35, 0.72), h = 3.58, foot = 13.9, nl = 13, nh = 17, Hl = foot + nl * h, Hh = foot + nh * h, pane = rgb(88, 98, 104), blue = rgb(92, 112, 132), brown = rgb(94, 78, 66), fr = rgb(66, 74, 80), r = rng(5);
  const rd = face(k, c0, c1, C), we = face(k, c3, c0, C), ba = face(k, c1, c2, C), no = face(k, c2, c3, C);
  // u measured from the corner c0 on both visible faces
  const from = (f: Face, p: V2) => (Math.hypot(f.a[0] - p[0], f.a[1] - p[1]) < 1 ? (m: number) => m : (m: number) => f.len - m), A = from(rd, c0), B = from(we, c0);
  const put = (f: Face, M: (m: number) => number, a: number, b: number, n: number, cols: number[], w = 1.6, shut?: (i: number, j: number) => typeof brown | undefined) => grid(k, f, { u0: Math.min(M(a), M(b)), u1: Math.max(M(a), M(b)), y0: foot, n, h, cols: cols.map(M), w, lo: 0.95, hi: 2.55, look: st, col: pane, use: 0, bars: [0.5], frame: fr, shut });
  put(rd, A, 0, 11.4, nl, [1.7, 4.3, 7.2, 9.8]);
  put(rd, A, 14.2, 33.5, nh, [16.2, 19.6, 23, 26.4, 29.8, 32.2], 1.7);
  put(we, B, 0, 10.6, nl, [2.1, 5.3, 8.5], 2.0);
  put(we, B, 13.2, we.len, nh, [15.2, 18.5, 21.8, 24.8], 2.0, () => (r() < 0.2 ? brown : undefined));
  // the seams: panes set at an angle, a pointed foot over the pavement
  for (const [f, M, a, b, H] of [[rd, A, 11.4, 14.2, Hh], [we, B, 10.6, 13.2, Hh]] as [Face, (m: number) => number, number, number, number][]) {
    const u0 = Math.min(M(a), M(b)), u1 = Math.max(M(a), M(b)), um = u0 + (u1 - u0) * 0.4, out = 1.0, yb = foot - 0.6, n = Math.round((H - yb) / 1.79);
    const gl = { col: blue, aux: [-0.03, 0.06, 0] as [number, number, number] };
    for (let j = 0; j < n; j++) {
      const y0 = yb + ((H - yb) * j) / n + 0.05, y1 = yb + ((H - yb) * (j + 1)) / n - 0.05;
      k.quad('glass', f.at(u0, y0, 0), f.at(um, y0, out), f.at(um, y1, out), f.at(u0, y1, 0), gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      k.quad('glass', f.at(um, y0, out), f.at(u1, y0, 0), f.at(u1, y1, 0), f.at(um, y1, out), gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    f.rect('metal', u0, u1, yb - 1.5, H, -0.05, L(rgb(48, 64, 80)));
    for (let j = 0; j <= n; j++) { const y = yb + ((H - yb) * j) / n; k.bar('metal', f.at(u0, y, 0), f.at(um, y, out), 0.1, 0.1, L(rgb(70, 92, 112))); k.bar('metal', f.at(um, y, out), f.at(u1, y, 0), 0.1, 0.1, L(rgb(70, 92, 112))); }
    k.bar('metal', f.at(um, yb, out), f.at(um, H, out), 0.12, 0.12, L(rgb(70, 92, 112)));
    k.tri('metal', f.at(u0, yb, 0), f.at(um, yb - 1.4, 0), f.at(um, yb, out), L(rgb(56, 72, 88)));
    k.tri('metal', f.at(um, yb - 1.4, 0), f.at(u1, yb, 0), f.at(um, yb, out), L(rgb(56, 72, 88)));
  }
  // the lower corner's glass attic
  const pt = (a: number, b: number): V2 => { const p = rd.xz(A(a), 0), q = we.xz(B(b), 0); return [p[0] + q[0] - c0[0], p[1] + q[1] - c0[1]]; };
  const att = [pt(0.8, 0.8), pt(11.6, 0.8), pt(11.6, 11), pt(0.8, 11)], at = Hl + 7.4;
  for (const f of k.faces(outward(att))) f.glass(0, f.len, Hl, at, 0, { nu: Math.round(f.len / 1.2), nv: 4, col: rgb(104, 126, 138), line: 0.03, dark: false, use: 0 }), f.box('metal', 0, f.len, at - 0.2, at + 0.2, -0.3, 0.25, L(rgb(96, 108, 116)));
  k.cap('metal', outward(att), at, L(rgb(112, 116, 118)));
  k.cap('stone', outward([pt(0, 0), pt(11.4, 0), pt(11.4, 10.6), pt(0, 10.6)]), Hl, lo);
  for (const [f, M, b] of [[rd, A, 11.4], [we, B, 10.6]] as [Face, (m: number) => number, number][]) f.box('stone', Math.min(M(0), M(b)), Math.max(M(0), M(b)), Hl - 0.1, Hl + 0.5, -0.4, 0.12, st);
  // walls of the higher part that rise behind the corner
  const e1 = face(k, pt(14.2, 0), pt(14.2, 12), pt(20, 6)), e2 = face(k, pt(0, 13.2), pt(13, 13.2), pt(8, 20));
  for (const f of [e1, e2]) f.rect('stone', 0, f.len, Hl, Hh, 0, st);
  // back faces plainer
  grid(k, ba, { u0: 0, u1: ba.len, y0: foot, n: nh, h, cols: spread(1, ba.len - 1, 6), w: 1.7, lo: 0.95, hi: 2.55, look: st, col: pane, bars: [0.5], frame: fr });
  grid(k, no, { u0: 0, u1: no.len, y0: foot, n: nh, h, cols: spread(1, no.len - 1, 9), w: 1.7, lo: 0.95, hi: 2.55, look: st, col: pane, bars: [0.5], frame: fr });
  const top = outward([pt(14.2, 0), c1, c2, c3, pt(0, 13.2), pt(13, 13.2)]);
  for (const f of k.faces(top)) f.box('stone', 0, f.len, Hh, Hh + 0.6, -0.4, 0.12, st);
  k.cap('conc', top, Hh, L(rgb(136, 130, 120)));
  // the crown: a stone brow on dark fins
  const cr = outward([pt(2.5, 13.7), pt(15, 13.7), pt(15, 22.5), pt(2.5, 22.5)]);
  for (const f of k.faces(cr)) { f.rect('metal', 0, f.len, Hh, Hh + 5, -0.6, L(rgb(64, 58, 54))); f.box('stone', -0.4, f.len + 0.4, Hh + 5, Hh + 6.6, -0.6, 0.4, st); for (let u = 0.4; u < f.len; u += 1.3) f.box('metal', u, u + 0.4, Hh, Hh + 5, -0.6, 0, L(rgb(88, 78, 70))); }
  k.cap('stone', cr, Hh + 6.5, lo);
  plant(k, [pt(18, 1.5), pt(31, 1.5), pt(31, 11), pt(18, 11)], Hh, 31);
  // the foot: heavy piers with slits of dark glass two storeys high, lobby and shops at the pavement, three flagstaffs
  for (const f of [rd, we, ba, no]) {
    const n = Math.round(f.len / 4.8), p = f.len / n, back = f === ba || f === no;
    f.rect('stone', 0, f.len, 12.6, foot, 0, lo);
    f.box('stone', 0, f.len, 12.5, 12.9, 0, 0.18, st);
    if (back) { f.rect('stone', 0, f.len, 0, 12.6, 0, lo); continue; }
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * p - 0.8), Math.min(f.len, i * p + 0.8), 0, 12.6, -0.9, 0, lo);
    for (let i = 0; i < n; i++) {
      const a = i * p + 0.8, b = (i + 1) * p - 0.8;
      f.glass(a, b, 4.9, 12.6, -0.8, { nu: 2, nv: 4, col: rgb(58, 74, 82), line: 0.05, dark: true, use: 0 });
      f.box('stone', a, b, 4.2, 4.9, -0.9, -0.05, lo);
      fitOut(k, f, a, b, 0.1, 4.2, -0.8, [f === rd && (i === 2 || i === 3) ? 'lobby' : (['cafe', 'office', 'bank', 'office', 'cafe'] as const)[i % 5]], 60 + i, rgb(190, 182, 168));
    }
  }
  k.detail(() => { for (const m of [8.4, 10, 11.6]) { const p = rd.xz(A(m), 1.6); k.tube('metal', p[0], p[1], 0.07, 0, 12, L(rgb(186, 188, 188)), 8); } });
  rd.letters('sd_seam' as never, A(20), 13.0, 0.7, { col: rgb(74, 70, 64), d: 0.02, t: 0.12, day: 0.02, night: 0.6 });
}

/** The long brown one: a tower woven of dark glass and stone slips, and beside it a low block of stone piers that runs on as an open frame. */
export function longBrown(k: Kit) {
  const c0: V2 = [3615.25, -1007.6], c1: V2 = [3541.25, -1102.6], T = 62, st = L(rgb(104, 97, 90), 1.2, 0.6), sd = L(rgb(96, 91, 86), 1.2, 0.6), h = 4.1, foot = 8.2, n = 24, H = foot + n * h, pane = rgb(92, 102, 112), black = rgb(48, 50, 54);
  const dir: V2 = [(c1[0] - c0[0]) / 120.42, (c1[1] - c0[1]) / 120.42], nin: V2 = [dir[1] < 0 ? -dir[1] : dir[1], dir[0]], P = (u: number, d: number): V2 => [c0[0] + dir[0] * u + nin[0] * d, c0[1] + dir[1] * u + nin[1] * d];
  const tw = [P(0, 0), P(T, 0), P(T, 28.2), P(0, 28.2)], tc = mid(tw);
  const front = face(k, tw[0], tw[1], tc), west = face(k, tw[1], tw[2], tc), rear = face(k, tw[2], tw[3], tc), east = face(k, tw[3], tw[0], tc);
  const near = (f: Face, p: V2) => (Math.hypot(f.a[0] - p[0], f.a[1] - p[1]) < 1 ? (m: number) => m : (m: number) => f.len - m);
  const F = near(front, tw[1]), W = near(west, tw[1]), pr = (M: (m: number) => number, a: number, b: number) => [Math.min(M(a), M(b)), Math.max(M(a), M(b))] as const;
  // front: by the corner glass in narrow stone, the rest a weave of slips, a storey split in three courses
  {
    const [a, b] = pr(F, 0, 14.4);
    grid(k, front, { u0: a, u1: b, y0: foot, n, h, cols: [1.6, 4.4, 7.2, 10, 12.8].map(F), w: 2.1, lo: 0.75, hi: 3.55, look: st, col: pane, bars: [0.5], frame: black });
    const [p, q] = pr(F, 14.4, T), N = Math.round((q - p) / 1.5), s = (q - p) / N;
    front.glass(p, q, foot, H, -0.25, { nu: N, nv: n * 3, col: rgb(74, 86, 98), line: 0.02, dark: true, use: 0 });
    for (let j = 0; j <= n * 3; j++) front.box('metal', p, q, foot + (j * h) / 3 - 0.13, foot + (j * h) / 3 + 0.13, -0.25, 0, L(rgb(112, 106, 100)));
    for (let j = 0; j < n * 3; j++) for (let i = 0; i < N; i++) { const u = p + (i + (j % 2 ? 0.5 : 0)) * s, y = foot + (j * h) / 3; if (u + 0.5 < q) front.rect('stone', u, u + 0.5, y + 0.13, y + h / 3 - 0.13, -0.02, st); }
    k.detail(() => { for (let j = 0; j < n * 3; j++) for (let i = 0; i < N; i += 1) { const u = p + (i + (j % 2 ? 0.5 : 0)) * s, y = foot + (j * h) / 3; if (u + 0.5 < q) k.quad('stone', front.at(u, y + 0.13, -0.25), front.at(u, y + 0.13, -0.02), front.at(u, y + h / 3 - 0.13, -0.02), front.at(u, y + h / 3 - 0.13, -0.25), sd); } });
  }
  // west end: ten columns, two dark slots of louvres, blind stone
  const [wa, wb] = pr(W, 0, 21.6), cols = spread(0.5, 21.4, 9);
  grid(k, west, { u0: wa, u1: wb, y0: foot, n, h, cols: cols.map(W), w: 1.45, lo: 0.7, hi: 3.3, look: st, col: pane, bars: [0.5], frame: black });
  const slot = [22.4, 25.2];
  grid(k, west, { u0: pr(W, 21.6, 28.2)[0], u1: pr(W, 21.6, 28.2)[1], y0: foot, n, h, cols: slot.map(W), w: 1.1, lo: 0.25, hi: 3.85, look: st, shut: () => black });
  for (const f of [rear, east]) grid(k, f, { u0: 0, u1: f.len, y0: foot, n, h, cols: spread(0.8, f.len - 0.8, Math.round(f.len / 2.9)), w: 1.7, lo: 0.7, hi: 3.3, look: st, col: pane, bars: [0.5], frame: black });
  // the top: walls run up as a row of open squares
  for (const f of [front, west, rear, east]) { f.box('stone', 0, f.len, H, H + 0.5, -0.5, 0, st); f.box('stone', 0, f.len, H + 2.9, H + 3.5, -0.5, 0, st); const m = Math.round(f.len / 2.6); for (let i = 0; i <= m; i++) f.box('stone', Math.max(0, (i * f.len) / m - 0.35), Math.min(f.len, (i * f.len) / m + 0.35), H + 0.5, H + 2.9, -0.5, 0, st); }
  k.cap('conc', outward(tw), H, L(rgb(124, 120, 114)));
  plant(k, [P(8, 6), P(54, 6), P(54, 22), P(8, 22)], H, 41);
  // tower's foot: stone piers, dark glass, the hall
  const shops = (f: Face, u0: number, u1: number, y1: number, step: number, seed: number) => {
    const m = Math.round((u1 - u0) / step), p = (u1 - u0) / m;
    for (let i = 0; i <= m; i++) f.box('stone', Math.max(u0, u0 + i * p - 0.45), Math.min(u1, u0 + i * p + 0.45), 0, y1, -1, 0, sd);
    for (let i = 0; i < m; i++) { const a = u0 + i * p + 0.45, b = u0 + (i + 1) * p - 0.45; fitOut(k, f, a, b, 0.1, 4, -0.9, [(['lobby', 'cafe', 'office', 'bakery', 'bank', 'market', 'lobby', 'beauty', 'cafe'] as const)[(i + seed) % 9]], seed * 10 + i); f.box('metal', a, b, 4, 4.8, -1, -0.5, L(rgb(70, 64, 58))); if (y1 > 5.2) f.glass(a, b, 4.8, y1, -0.9, { nu: 3, nv: 2, col: rgb(70, 78, 82), line: 0.04, dark: true, use: 0 }); }
  };
  shops(front, 0, front.len, foot, 6.2, 0);
  for (const f of [west, rear, east]) f.rect('stone', 0, f.len, 0, foot, 0, sd);
  // the low block
  const low = [P(T, 0), c1, [3553.15, -1111.7] as V2, [3556.55, -1113.45] as V2, [3568.8, -1097.75] as V2, [3573.25, -1101.15] as V2, [3587.5, -1082.9] as V2, P(T, 28)], lc = mid(low), Hl = 25.2;
  const lf = face(k, low[0], c1, lc), Q = near(lf, low[0]), wl = lf.len;
  // a glazed joint next to the tower, a little lower and set back
  {
    const [a, b] = pr(Q, 0, 11.5);
    lf.glass(a, b, foot, 20.6, -1.2, { nu: 8, nv: 6, col: rgb(104, 120, 126), line: 0.035, dark: false, use: 0 });
    lf.box('metal', a, b, 20.6, 21.1, -1.6, -1.0, L(rgb(120, 124, 124)));
    lf.rect('metal', a, b, foot - 0.4, foot, -1.2, L(rgb(90, 88, 84)));
  }
  const dk = L(rgb(62, 60, 60));
  {
    const [a, b] = pr(Q, 11.5, wl), m = 14, s = (b - a) / m;
    lf.glass(a, b, foot, 20.4, -0.55, { nu: m * 2, nv: 4, col: rgb(66, 76, 82), line: 0.03, dark: true, use: 0 });
    for (let j = 0; j <= 4; j++) lf.box('stone', a, b, foot + j * 3.05 - (j ? 0.35 : 0), foot + j * 3.05 + 0.35, -0.55, -0.12, j === 4 ? st : dk);
    // piers up through the open top storey
    for (let i = 0; i <= m; i++) { const u = a + i * s; lf.box('stone', Math.max(a, u - 0.75), Math.min(b, u + 0.75), foot - 0.6, Hl, -0.9, 0, st); }
    lf.box('stone', a, b, Hl - 0.55, Hl, -0.9, 0, st);
    lf.box('stone', a, b, foot - 0.6, foot + 0.1, -0.9, 0.05, st);
    shops(lf, a, b, foot - 0.6, s * 2, 3);
    fitOut(k, lf, ...pr(Q, 0.5, 11), 0.1, 4.5, -1.3, ['lobby'], 77, rgb(196, 184, 160));
    lf.rect('metal', ...pr(Q, 0, 11.5), 4.5, foot, -1.25, L(rgb(80, 78, 76)));
  }
  for (const f of k.faces(outward(low))) {
    if (Math.abs(f.n[0] - lf.n[0]) < 0.05 && Math.abs(f.n[1] - lf.n[1]) < 0.05 && f.len > 50) continue;
    if (f.len > 9) grid(k, f, { u0: 0, u1: f.len, y0: 5.2, n: 4, h: 3.9, cols: spread(0.5, f.len - 0.5, Math.round(f.len / 3.4)), w: 1.6, lo: 0.8, hi: 3.1, look: st, col: pane, bars: [0.5] }), f.rect('stone', 0, f.len, 0, 5.2, 0, sd);
    else f.rect('stone', 0, f.len, 0, 20.8, 0, st);
  }
  k.roof('conc', outward(low), 20.8, 0.3, 0.3, st, L(rgb(120, 116, 110)));
  const e = face(k, c1, [3553.15, -1111.7], lc);
  e.box('stone', 0, e.len, 20.8, Hl, -0.9, 0, st);
  plant(k, [P(80, 5), P(112, 5), P(112, 12), P(80, 12)], 20.8, 43);
  lf.letters('sd_long' as never, Q(30), foot - 0.45, 0.42, { col: rgb(214, 206, 190), d: 0.06, t: 0.06, day: 0.03, night: 0.8 });
  // behind the tower the block is lower (seen only from above in no picture: a plain box within the map's outline)
  const bk = outward([P(6, 28.2), P(50, 28.2), P(50, 36), P(6, 36)]);
  for (const f of k.faces(bk)) f.rect('stone', 0, f.len, 0, 14, 0, st);
  k.cap('conc', bk, 14, L(rgb(120, 116, 110)));

}
