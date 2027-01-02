// The tower's two insides (inplan.ts has their measures, walk.ts what one walks on): the lobby on the pavement and the storey one
// looks out from, 466 m up. After photographs of both (docs/districts/jamsil.md): a lobby of pale stone under a ceiling of timber
// slats with lines of light, the core in dark stone; up there a dark floor and ceiling so that the glass wall is all one sees, slim
// white mullions that lean in with the wall, a floor of glass at the edge, glasses on posts, a café, a shop, the name to stand by.
// Nobody stands in it: people are the crowd's.
import { disc, I, table } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { blocks, C0, C1, CAR, COL_IN, COL_R, COLS, CORE0, CORE1, F0, F1, GLASSFLOOR, isDoor, PASS, R0, R1, reach as R, turned, uv } from './inplan';
import { ring, type P2, type Pt } from './towerplan';

const T = (a: number, b: number, y: number): V3 => { const p = uv(a, b); return [p[0], y, p[1]]; };
const YAW = (() => { const o = uv(0, 0), e = uv(1, 0); return Math.atan2(-(e[1] - o[1]), e[0] - o[0]); })();
const NONE: [V2, V2, V2, V2] = [[0, 0], [0, 0], [0, 0], [0, 0]];
const WHITE = rgb(168, 171, 172), STEEL = rgb(132, 136, 140), TIMBER = rgb(122, 98, 78), LEATHER = rgb(92, 64, 50), WARM = rgb(255, 238, 208);
/** A box of the tower's own frame: its middle, foot, half sizes along a and b. */
const bx = (k: Kit, a: number, b: number, y: number, ha: number, h: number, hb: number, l: Look, m: 'inn' | 'metal' = 'inn') => { const p = uv(a, b); k.box(m, p[0], y, p[1], ha, h, hb, YAW, l, true); };
/** A wall from (a, b) to (a, b) that looks towards `to`. */
const face = (k: Kit, p: P2, q: P2, to: P2) => { const f = new Face(k, uv(...p), uv(...q)), m = uv((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), t = uv(...to); return f.n[0] * (t[0] - m[0]) + f.n[1] * (t[1] - m[1]) > 0 ? f : new Face(k, uv(...q), uv(...p)); };
const both = (k: Kit, m: 'pane' | 'inn', a: V3, b: V3, c: V3, d: V3, l: Look) => { k.quad(m, a, b, c, d, l, m === 'inn' ? NONE : undefined), k.quad(m, d, c, b, a, l, m === 'inn' ? NONE : undefined); };
const polar = (d: number, r: number): P2 => [r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)];
const inner = (Q: Pt[], d: number): V2[] => Q.filter((p) => p.k === 0).map((p) => { const l = Math.hypot(p.a, p.b); return uv(p.a * (1 - d / l), p.b * (1 - d / l)); });
/** Where the line b = const lies inside an outline: from a to a. */
function chord(Q: Pt[], b: number): P2 | null {
  const xs: number[] = [];
  for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if (p.b > b !== q.b > b) xs.push(p.a + ((q.a - p.a) * (b - p.b)) / (q.b - p.b)); }
  return xs.length < 2 ? null : [Math.min(...xs), Math.max(...xs)];
}
/** The wall of glass seen from inside: a white mullion at every corner of the outline and one between, the glass itself, rails across. */
function glazing(k: Kit, y0: number, y1: number, rails: number[], doors = false) {
  const T0 = ring(y0 + 0.01), A = turned(T0), B = turned(ring(y1 - 0.01)), n = A.length, same = A.length === B.length;
  for (let i = 0; i < n; i++) {
    const p = A[i], q = A[(i + 1) % n]; if (p.k || q.k) continue;
    const P = same ? B[i] : p, Q = same ? B[(i + 1) % n] : q, at = (t: number, s: number, o = 0.22): V3 => { const a = (p.a + (q.a - p.a) * t) * (1 - s) + (P.a + (Q.a - P.a) * t) * s, b = (p.b + (q.b - p.b) * t) * (1 - s) + (P.b + (Q.b - P.b) * t) * s, l = Math.hypot(a, b); return T(a * (1 - o / l), b * (1 - o / l), y0 + (y1 - y0) * s); };
    const door = doors && isDoor(T0[i], T0[(i + 1) % n]), lo = door ? 3.1 / (y1 - y0) : 0;
    both(k, 'pane', at(0, lo, 0.1), at(1, lo, 0.1), at(1, 1, 0.1), at(0, 1, 0.1), { col: [1, 1, 1], aux: [0.05, 1, 0] });
    for (const t of doors ? [0, 0.5] : [0]) k.bar('metal', at(t, lo), at(t, 1), 0.07, 0.2, { col: WHITE, aux: [0, 0, 0] });
    for (const r of rails) { const s = (r - y0) / (y1 - y0); k.bar('metal', at(0, s), at(1, s), 0.09, 0.16, { col: WHITE, aux: [0, 0, 0] }); }
    if (door) {
      // a portal of dark steel, two leaves of glass with long handles, a mat
      k.bar('metal', at(0, lo), at(1, lo), 0.3, 0.3, { col: rgb(60, 62, 66), aux: [0, 0, 0] });
      for (const t of [0.02, 0.98]) k.bar('metal', at(t, 0), at(t, lo), 0.16, 0.3, { col: rgb(60, 62, 66), aux: [0, 0, 0] });
      for (const t of [0.46, 0.54]) k.bar('metal', at(t, 0.09 * lo), at(t, 0.45 * lo), 0.04, 0.12, { col: STEEL, aux: [0, 0, 0] });
      k.quad('inn', at(0.05, 0, 0.5), at(0.95, 0, 0.5), at(0.95, 0, 2.6), at(0.05, 0, 2.6), I(rgb(52, 50, 48), 1), NONE);
    }
  }
}
/** The passage into the core with the lift's car at its end: walls of soft light, the car in brushed steel, the name over its mouth. */
function passage(k: Kit, y: number, hb: number, top: number, name: 'jamsil_sky' | 'jamsil_f117') {
  const h = 3, glow = I(rgb(150, 172, 204), 2, 1.1);
  for (const s of [-1, 1]) {
    const f = face(k, [s * PASS, hb], [s * PASS, CAR[1]], [0, (hb + CAR[1]) / 2]);
    f.rect('inn', 0, f.len, y, y + h, 0.02, I(rgb(40, 44, 52), 2));
    for (let u = 0.25; u + 0.9 < f.len; u += 1.15) f.rect('inn', u, u + 0.9, y + 0.35, y + h - 0.35, 0.04, glow);
    // (the car's sides)
    const g = face(k, [s * PASS, CAR[1]], [s * PASS, CAR[0]], [0, 5]);
    g.rect('inn', 0, g.len, y, y + h, 0.02, I(STEEL, 3, 0.1)), g.box('inn', 0.2, g.len - 0.2, y + 0.95, y + 1.02, 0.02, 0.1, I(rgb(90, 92, 96), 3));
  }
  const back = face(k, [-PASS, CAR[0]], [PASS, CAR[0]], [0, 8]);
  back.rect('inn', 0, back.len, y, y + h, 0.02, I(STEEL, 3, 0.1)), back.rect('inn', 0.5, back.len - 0.5, y + 1.1, y + 2.5, 0.04, I(rgb(120, 150, 196), 3, 1.4));
  k.quad('inn', T(-PASS, hb, y + h), T(PASS, hb, y + h), T(PASS, CAR[0], y + h), T(-PASS, CAR[0], y + h), I(rgb(60, 62, 68), 3), NONE);
  k.quad('inn', T(-1, CAR[0] + 0.5, y + h - 0.02), T(1, CAR[0] + 0.5, y + h - 0.02), T(1, CAR[1] - 0.5, y + h - 0.02), T(-1, CAR[1] - 0.5, y + h - 0.02), I(WARM, 9, 3), NONE);
  // the car's sill, the doors drawn back into their pockets, the floor's number over it
  k.quad('inn', T(-PASS, CAR[1] + 0.06, y + 0.012), T(PASS, CAR[1] + 0.06, y + 0.012), T(PASS, CAR[1] - 0.06, y + 0.012), T(-PASS, CAR[1] - 0.06, y + 0.012), I(rgb(170, 172, 174), 3), NONE);
  for (const s of [-1, 1]) bx(k, s * (PASS - 0.14), CAR[1], y, 0.14, 2.3, 0.05, I(rgb(168, 170, 172), 3, 0.1));
  bx(k, 0, CAR[1], y + 2.3, PASS, 0.7, 0.08, I(rgb(46, 48, 54), 3));
  // over the mouth of the passage: a lit band with the name
  const f = face(k, [-PASS - 1.2, hb], [PASS + 1.2, hb], [0, hb + 9]);
  f.box('inn', 0, f.len, y + h, y + h + 1.1, 0.02, 0.18, I(rgb(34, 38, 46), 1)), f.box('inn', 0, 0.2, y, y + h, 0.02, 0.18, I(rgb(34, 38, 46), 1)), f.box('inn', f.len - 0.2, f.len, y, y + h, 0.02, 0.18, I(rgb(34, 38, 46), 1));
  f.letters(name, f.len / 2, y + h + 0.32, 0.46, { col: rgb(236, 240, 244), d: 0.18, t: 0.03, day: 1.2, night: 1.6 });
  void top;
}

export function lobby(k: Kit) {
  const stone = rgb(176, 171, 162), dark = rgb(74, 70, 66), pale = rgb(152, 148, 140);
  k.cap('inn', inner(R0, -0.5), F0, I(stone, 3));
  k.detail(() => {
    const Q = R0.filter((p) => p.k === 0);
    // a band of dark stone round the core, the ceiling of timber with slats under it and a line of light in every fourth gap
    for (const [a0, a1, b0, b1] of [[-CORE0[0] - 3, CORE0[0] + 3, CORE0[1], CORE0[1] + 3], [-CORE0[0] - 3, CORE0[0] + 3, -CORE0[1] - 3, -CORE0[1]], [-CORE0[0] - 3, -CORE0[0], -CORE0[1], CORE0[1]], [CORE0[0], CORE0[0] + 3, -CORE0[1], CORE0[1]]]) k.quad('inn', T(a0, b1, F0 + 0.006), T(a1, b1, F0 + 0.006), T(a1, b0, F0 + 0.006), T(a0, b0, F0 + 0.006), I(rgb(98, 94, 90), 4), NONE);
    k.cap('inn', inner(R0, 0.3), C0 + 0.35, I(rgb(70, 52, 38), 6), true);
    let n = 0;
    for (let b = -40; b <= 40; b += 1.25, n++) {
      const c = chord(Q, b); if (!c || c[1] - c[0] < 3) continue;
      const lit = n % 4 === 0;
      k.bar('inn', T(c[0] + 0.8, b, C0 + 0.16), T(c[1] - 0.8, b, C0 + 0.16), 0.5, 0.3, I(TIMBER, 5));
      if (lit) k.quad('inn', T(c[0] + 1, b + 0.5, C0 + 0.3), T(c[1] - 1, b + 0.5, C0 + 0.3), T(c[1] - 1, b + 0.75, C0 + 0.3), T(c[0] + 1, b + 0.75, C0 + 0.3), I(WARM, 9, 3), NONE);
    }
    glazing(k, 0, 14, [4.6, 9.2], true);
    // ---- the core: dark stone in courses, lift doors of brushed steel along its long sides with a lamp over each
    for (const [a0, a1, b0, b1] of blocks(CORE0)) bx(k, (a0 + a1) / 2, (b0 + b1) / 2, F0, (a1 - a0) / 2, C0 + 0.3 - F0, (b1 - b0) / 2, I(dark, 5));
    for (const s of [-1, 1]) {
      const f = face(k, [s * CORE0[0], -CORE0[1]], [s * CORE0[0], CORE0[1]], [s * 40, 0]);
      for (let i = 0; i < 6; i++) {
        const u = 2.4 + i * 3.84;
        f.box('inn', u - 1.2, u + 1.2, F0, F0 + 2.75, 0.0, 0.08, I(rgb(54, 52, 50), 5)), f.rect('inn', u - 1.02, u - 0.01, F0, F0 + 2.55, 0.09, I(STEEL, 5, 0.12)), f.rect('inn', u + 0.01, u + 1.02, F0, F0 + 2.55, 0.09, I(STEEL, 5, 0.12));
        f.rect('inn', u - 0.22, u + 0.22, F0 + 2.9, F0 + 3.06, 0.03, I(rgb(255, 206, 120), 9, 3)), f.box('inn', u + 1.34, u + 1.46, F0 + 1.05, F0 + 1.32, 0, 0.03, I(rgb(150, 152, 154), 5, 0.2));
      }
      // a belt of light along the core over the doors
      f.rect('inn', 0.6, f.len - 0.6, F0 + 4.1, F0 + 4.22, 0.03, I(WARM, 9, 2.4));
    }
    passage(k, F0, CORE0[1], C0, 'jamsil_sky');
    // ---- the desk before the core's far side, the tower's name behind it
    {
      const f = face(k, [-CORE0[0], -CORE0[1]], [CORE0[0], -CORE0[1]], [0, -40]), m = f.len / 2;
      f.box('inn', m - 7, m + 7, F0, F0 + 5.2, 0, 0.12, I(rgb(150, 108, 70), 4, 0.1));
      for (let u = m - 6.8; u < m + 6.9; u += 0.4) f.box('inn', u, u + 0.12, F0 + 0.1, F0 + 5.1, 0.12, 0.2, I(TIMBER, 4, 0.1));
      f.letters('jamsil_tower', m, F0 + 3.5, 0.5, { col: rgb(232, 226, 210), d: 0.2, t: 0.05, day: 0.9, night: 1.2 });
      f.box('inn', m - 5, m + 5, F0, F0 + 1.08, 2.6, 3.5, I(pale, 3)), f.box('inn', m - 5.1, m + 5.1, F0 + 1.08, F0 + 1.14, 2.5, 3.6, I(rgb(120, 86, 58), 3));
      f.box('inn', m - 5, m + 5, F0 + 0.1, F0 + 0.16, 3.5, 3.53, I(WARM, 9, 2.2));
      for (const u of [-3.4, -1.1, 1.2, 3.5]) f.box('inn', m + u - 0.28, m + u + 0.28, F0 + 1.14, F0 + 1.52, 2.8, 2.84, I(rgb(30, 32, 36), 3, 0.5)), f.box('inn', m + u - 0.08, m + u + 0.08, F0 + 1.14, F0 + 1.2, 2.74, 2.9, I(rgb(40, 40, 44), 3));
      for (const u of [-2.2, 0, 2.3]) f.box('inn', m + u - 0.24, m + u + 0.24, F0, F0 + 0.5, 1.5, 1.98, I(rgb(46, 46, 50), 4)), f.box('inn', m + u - 0.22, m + u + 0.22, F0 + 0.5, F0 + 1, 1.5, 1.58, I(rgb(46, 46, 50), 4));
    }
    // ---- the eight great columns: pale stone on a dark foot, a bench of leather round each
    for (const d of COLS) {
      const [a, b] = polar(d, R(1, d) - COL_IN);
      bx(k, a, b, F0, COL_R, C0 + 0.3 - F0, COL_R, I(pale, 3)), bx(k, a, b, F0, COL_R + 0.03, 0.3, COL_R + 0.03, I(dark, 3));
      for (const [ea, eb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bx(k, a + ea * (COL_R + 0.32), b + eb * (COL_R + 0.32), F0, ea ? 0.3 : COL_R, 0.44, eb ? 0.3 : COL_R, I(LEATHER, 3));
      bx(k, a, b, F0 + 3.4, COL_R + 0.02, 0.08, COL_R + 0.02, I(WARM, 9, 2));
    }
    // ---- the gates to the office lifts, either side of the core: pedestals of steel with leaves of glass between
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
      const b = -6 + i * 2, a = s * (CORE0[0] + 5.5);
      bx(k, a, b, F0, 0.75, 1.0, 0.14, I(rgb(156, 158, 160), 4, 0.08)), bx(k, a, b, F0 + 1.0, 0.75, 0.03, 0.15, I(rgb(40, 42, 46), 4)), bx(k, a - 0.5, b, F0 + 1.03, 0.06, 0.012, 0.06, I(rgb(90, 220, 140), 9, 3));
      if (i < 6) both(k, 'pane', T(a, b + 0.16, F0 + 0.15), T(a, b + 0.98, F0 + 0.15), T(a, b + 0.98, F0 + 1.0), T(a, b + 0.16, F0 + 1.0), { col: [1, 1, 1], aux: [0.1, 1, 0] }), both(k, 'pane', T(a, b + 1.84, F0 + 0.15), T(a, b + 1.02, F0 + 0.15), T(a, b + 1.02, F0 + 1.0), T(a, b + 1.84, F0 + 1.0), { col: [1, 1, 1], aux: [0.1, 1, 0] });
    }
    // ---- along the glass: planters of timber with shrubs, and between them sofas round low tables on rugs
    const rnd = rng(77);
    for (let d = 0; d < 360; d += 15) {
      if (d % 45 === 0 || (d > 20 && d < 104)) continue;
      const r = R(1, d) - 3, [a, b] = polar(d, r), p = uv(a, b), yaw = YAW - ((d + 90) * Math.PI) / 180;
      if ((d / 15) % 2) {
        k.box('inn', p[0], F0, p[1], 1.5, 0.55, 0.32, yaw, I(TIMBER, 2), true);
        for (const e of [-1, 0, 1]) { const q = uv(...polar(d + (e * 52) / r, r)); k.shrub(q[0], F0 + 0.5, q[1], 0.55 + rnd() * 0.15, d * 7 + e); }
      } else {
        const [ra, rb] = polar(d, r - 2.2), c = uv(ra, rb);
        k.box('inn', c[0], F0, c[1], 2.6, 0.012, 2.2, yaw, I(rgb(112, 96, 84), 3), true);
        table(k, c[0], F0, c[1], 0.55, 0.42, rgb(64, 50, 40), 3);
        for (const e of [-1, 1]) {
          const q = uv(...polar(d + (e * 86) / r, r - 2.2)), t = yaw + (e * Math.PI) / 2;
          const l = Math.hypot(q[0] - c[0], q[1] - c[1]), o = [(q[0] - c[0]) / l, (q[1] - c[1]) / l];
          k.box('inn', q[0], F0, q[1], 0.95, 0.42, 0.42, t, I(LEATHER, 3), true), k.box('inn', q[0] + o[0] * 0.36, F0 + 0.42, q[1] + o[1] * 0.36, 0.95, 0.4, 0.09, t, I(shade(LEATHER, 0.9), 3), true);
        }
      }
    }
    // ---- a swarm of small lamps hung over the desk's forecourt
    for (let i = 0; i < 46; i++) { const a = -9 + rnd() * 18, b = -30 + rnd() * 9, y = 6 + rnd() * 5.5; k.bar('inn', T(a, b, y), T(a, b, C0 + 0.1), 0.012, 0.012, I(rgb(60, 60, 60), 6)); bx(k, a, b, y - 0.16, 0.08, 0.16, 0.08, I(WARM, 9, 2.6)); }
    // ---- the floor's slabs: joints every three metres both ways
    {
      const sw = Q.map((p) => ({ a: p.b, b: p.a, k: p.k })), J = I(rgb(124, 120, 113), 3), y = F0 + 0.004;
      for (let b = -39; b <= 39; b += 3) { const c = chord(Q, b); if (c) k.quad('inn', T(c[0] + 0.5, b + 0.012, y), T(c[1] - 0.5, b + 0.012, y), T(c[1] - 0.5, b - 0.012, y), T(c[0] + 0.5, b - 0.012, y), J, NONE); }
      for (let a = -39; a <= 39; a += 3) { const c = chord(sw, a); if (c) k.quad('inn', T(a - 0.012, c[1] - 0.5, y), T(a + 0.012, c[1] - 0.5, y), T(a + 0.012, c[0] + 0.5, y), T(a - 0.012, c[0] + 0.5, y), J, NONE); }
    }
    // ---- before the passage: the line one waits in (posts with belts, four rows), the ticket desk and the machines on the core's wall
    for (let r = 0; r < 4; r++) {
      const b = CORE0[1] + 3.2 + r * 1.5;
      for (let i = 0; i <= 8; i++) {
        const a = -6 + i * 1.5;
        bx(k, a, b, F0, 0.16, 0.025, 0.16, I(rgb(60, 62, 66), 3)), bx(k, a, b, F0, 0.025, 0.95, 0.025, I(rgb(150, 152, 156), 3));
        if (i < 8 && !(r % 2 ? i === 0 : i === 7)) k.bar('inn', T(a, b, F0 + 0.9), T(a + 1.5, b, F0 + 0.9), 0.008, 0.05, I(rgb(40, 52, 84), 3));
      }
    }
    {
      const f = face(k, [-CORE0[0], CORE0[1]], [CORE0[0], CORE0[1]], [0, 40]), m = f.len / 2;
      for (const sgn of [-1, 1]) f.pic('jamsil_view', m + sgn * 8 - 4.6, m + sgn * 8 + 4.6, F0 + 5.2, F0 + 7.4, 0.04, 0.8), f.box('inn', m + sgn * 8 - 4.75, m + sgn * 8 + 4.75, F0 + 5.05, F0 + 5.2, 0.02, 0.1, I(rgb(40, 42, 46), 4)), f.box('inn', m + sgn * 8 - 4.75, m + sgn * 8 + 4.75, F0 + 7.4, F0 + 7.55, 0.02, 0.1, I(rgb(40, 42, 46), 4));
      // the ticket desk on the left of the passage: a counter of timber under a lit head with the prices
      f.box('inn', m - 12, m - 4, F0, F0 + 1.08, 1.3, 2.0, I(TIMBER, 2), true), f.box('inn', m - 12.1, m - 3.9, F0 + 1.08, F0 + 1.13, 1.22, 2.08, I(rgb(150, 146, 138), 2), true);
      f.box('inn', m - 12, m - 4, F0 + 2.6, F0 + 3.5, 0.02, 0.3, I(rgb(36, 40, 48), 2)), f.letters('jamsil_ticket', m - 8, F0 + 2.88, 0.34, { col: rgb(236, 240, 244), d: 0.3, t: 0.03, day: 1.2, night: 1.6 });
      f.pic('jamsil_guide', m - 11.6, m - 9.8, F0 + 1.0, F0 + 2.4, 0.04, 0.8);
      for (const u of [-10.6, -8, -5.4]) f.box('inn', m + u - 0.25, m + u + 0.25, F0 + 1.13, F0 + 1.5, 1.5, 1.54, I(rgb(30, 32, 36), 2, 0.5)), f.box('inn', m + u + 0.45, m + u + 0.6, F0 + 1.13, F0 + 1.3, 1.6, 1.75, I(rgb(60, 62, 66), 2));
      // ticket machines on the right: dark cases, a lit screen in each
      for (let i = 0; i < 6; i++) { const u = m + 4.6 + i * 1.25; f.box('inn', u - 0.32, u + 0.32, F0, F0 + 1.75, 0.02, 0.4, I(rgb(46, 50, 58), 2)), f.rect('inn', u - 0.24, u + 0.24, F0 + 1.0, F0 + 1.6, 0.41, I(rgb(120, 156, 208), 9, 1.5)), f.rect('inn', u - 0.12, u + 0.12, F0 + 0.72, F0 + 0.8, 0.41, I(rgb(24, 24, 26), 2)); }
    }
    // ---- the tower itself at a hundred-and-eightieth under a case of glass, on a plinth of stone
    {
      const ca = -22, cb = 25, s = 1 / 180, y0 = F0 + 0.9, lv = [0, 80, 170, 250, 330, 410, 486];
      bx(k, ca, cb, F0, 0.7, 0.9, 0.7, I(rgb(96, 92, 88), 2)), bx(k, ca, cb, F0 + 0.9, 0.72, 0.02, 0.72, I(WARM, 9, 1.2));
      for (let j = 0; j + 1 < lv.length; j++) for (let d = 0; d < 360; d += 15) {
        const P = (dd: number, y: number): V3 => { const [a, b] = polar(dd, R(y, dd) * s); return T(ca + a, cb + b, y0 + 0.02 + y * s); };
        k.quad('inn', P(d + 15, lv[j]), P(d, lv[j]), P(d, lv[j + 1]), P(d + 15, lv[j + 1]), I(rgb(150, 162, 172), 2, 0.25), NONE);
      }
      for (const sg of [-1, 1]) { const [a, b] = polar(sg > 0 ? 45 : 225, 0.035); k.bar('inn', T(ca + a, cb + b, y0 + 486 * s), T(ca + a, cb + b, y0 + 554 * s), 0.05, 0.03, I(rgb(176, 180, 184), 2, 0.4)); }
      for (const [ea, eb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) both(k, 'pane', T(ca + ea * 0.68 - eb * 0.68, cb + eb * 0.68 - ea * 0.68, y0), T(ca + ea * 0.68 + eb * 0.68, cb + eb * 0.68 + ea * 0.68, y0), T(ca + ea * 0.68 + eb * 0.68, cb + eb * 0.68 + ea * 0.68, y0 + 3.3), T(ca + ea * 0.68 - eb * 0.68, cb + eb * 0.68 - ea * 0.68, y0 + 3.3), { col: [1, 1, 1], aux: [0.05, 1, 0] });
    }
    // ---- a piece of sculpture on the other side: rods of steel of many heights on a round step, a lamp on each
    {
      const ca = 22, cb = 25, p = uv(ca, cb), sr = rng(5);
      k.tube('inn', p[0], p[1], 2.2, F0, F0 + 0.3, I(rgb(70, 68, 66), 2), 24);
      for (let i = 0; i < 26; i++) { const t = i * 2.4, r = 0.25 + 0.07 * i, h = 1.2 + sr() * 5.2, q = uv(ca + Math.cos(t) * r, cb + Math.sin(t) * r); k.tube('inn', q[0], q[1], 0.035, F0 + 0.3, F0 + 0.3 + h, I(rgb(140, 144, 148), 2, 0.1), 6); k.box('inn', q[0], F0 + 0.3 + h, q[1], 0.06, 0.12, 0.06, 0, I(WARM, 9, 2.4), true); }
    }
    // ---- along both sides, past the gates: standing panels that tell of the tower (a picture over a dark foot, a lamp over each)
    for (const sg of [-1, 1]) for (let i = 0; i < 5; i++) {
      const b = -10 + i * 5, f = face(k, [sg * 29, b - 1.7], [sg * 29, b + 1.7], [0, b]);
      f.box('inn', 0, f.len, F0, F0 + 2.7, -0.07, 0.07, I(rgb(44, 46, 52), 2), true), f.pic('jamsil_view', 0.12, f.len - 0.12, F0 + 1.3, F0 + 2.1, 0.075, 0.8), f.pic('jamsil_guide', 0.5, f.len - 0.5, F0 + 0.25, F0 + 1.2, 0.075, 0.6);
      f.box('inn', 0.1, f.len - 0.1, F0 + 2.7, F0 + 2.74, -0.07, 0.3, I(WARM, 9, 2));
    }
    // ---- boards that say where things are, by each pair of doors
    for (const d of [32, 62, 92]) { const [a, b] = polar(d + 7.5, R(1, d) - 4.5), f = face(k, [a - 0.5, b], [a + 0.5, b], [0, 0]); f.box('inn', 0, f.len, F0, F0 + 2, -0.06, 0.06, I(rgb(40, 44, 50), 2), true); f.pic('jamsil_lobby', 0.05, f.len - 0.05, F0 + 1.45, F0 + 1.85, 0.065, 0.8); f.pic('jamsil_guide', 0.08, f.len - 0.08, F0 + 0.45, F0 + 1.35, 0.065, 0.7); }
  });
}

export function deck(k: Kit) {
  const carpet = rgb(62, 62, 68), wood = rgb(112, 90, 72), black = rgb(34, 36, 40);
  const gf = (d: number) => d > GLASSFLOOR.from - 1 && d < GLASSFLOOR.to + 1;
  const ds = Array.from({ length: (GLASSFLOOR.to - GLASSFLOOR.from) / 5 + 1 }, (_, i) => GLASSFLOOR.from + i * 5);
  const edge = (d: number, inn: number, y = F1) => T(...polar(d, R(F1, d) - inn), y);
  const hole: V2[] = [...ds.map((d) => uv(...polar(d, R(F1, d) - 0.5))), ...[...ds].reverse().map((d) => uv(...polar(d, R(F1, d) - GLASSFLOOR.in)))];
  k.cap('inn', inner(R1, 0.05), F1, I(carpet, 3), false, [hole]);
  k.cap('inn', inner(R1, 0.05), C1, I(rgb(44, 46, 52), 6), true);
  k.detail(() => {
    glazing(k, F1, C1 + 0.2, [F1 + 0.12, C1]);
    // ---- the floor of glass: panes in a frame of white steel, the beams under it, nothing else down to the street
    for (let i = 0; i + 1 < ds.length; i++) {
      const a = ds[i], b = ds[i + 1];
      for (const [r0, r1] of [[0.5, 2.35], [2.35, GLASSFLOOR.in]]) both(k, 'pane', edge(a, r1, F1 + 0.02), edge(b, r1, F1 + 0.02), edge(b, r0, F1 + 0.02), edge(a, r0, F1 + 0.02), { col: [1, 1, 1], aux: [0.04, 1, 0] });
      for (const r of [0.5, 2.35, GLASSFLOOR.in]) k.bar('metal', edge(a, r, F1 + 0.02), edge(b, r, F1 + 0.02), 0.08, 0.05, { col: WHITE, aux: [0, 0, 0] }), k.bar('metal', edge(a, r, F1 - 0.3), edge(b, r, F1 - 0.3), 0.2, 0.45, { col: rgb(120, 124, 128), aux: [0, 0, 0] });
    }
    for (const d of ds) k.bar('metal', edge(d, 0.5, F1 + 0.02), edge(d, GLASSFLOOR.in, F1 + 0.02), 0.08, 0.05, { col: WHITE, aux: [0, 0, 0] }), k.bar('metal', edge(d, 0.4, F1 - 0.3), edge(d, GLASSFLOOR.in + 0.2, F1 - 0.3), 0.2, 0.45, { col: rgb(120, 124, 128), aux: [0, 0, 0] });
    // ---- a band of timber boards along the glass, a rail of steel before it, a cove of light and small lamps like stars overhead
    for (let d = 0; d < 360; d += 5) {
      const e = d + 5;
      if (!gf(d + 2.5)) k.quad('inn', edge(d, 0.3, F1 + 0.006), edge(d, 1.5, F1 + 0.006), edge(e, 1.5, F1 + 0.006), edge(e, 0.3, F1 + 0.006), I(wood, 1), NONE);
      k.bar('metal', edge(d, 0.62, F1 + 1.05), edge(e, 0.62, F1 + 1.05), 0.05, 0.05, { col: STEEL, aux: [0, 0, 0] }), k.bar('metal', edge(d, 0.62, F1), edge(d, 0.62, F1 + 1.05), 0.04, 0.04, { col: STEEL, aux: [0, 0, 0] });
      k.quad('inn', edge(d, 2.1, C1 - 0.03), edge(e, 2.1, C1 - 0.03), edge(e, 2.4, C1 - 0.03), edge(d, 2.4, C1 - 0.03), I(rgb(190, 208, 240), 9, 2.2), NONE);
    }
    const rnd = rng(466);
    for (let i = 0; i < 90; i++) { const d = rnd() * 360, r = 8 + rnd() * (R(F1, d) - 11.5); disc(k, T(...polar(d, r), C1 - 0.03), 0.045, I(WARM, 9, 4), 6); }
    // ---- the core in timber boards on a black foot, a line of light under its head
    for (const [a0, a1, b0, b1] of blocks(CORE1)) bx(k, (a0 + a1) / 2, (b0 + b1) / 2, F1, (a1 - a0) / 2, C1 - F1, (b1 - b0) / 2, I(wood, 6)), bx(k, (a0 + a1) / 2, (b0 + b1) / 2, F1, (a1 - a0) / 2 + 0.03, 0.18, (b1 - b0) / 2 + 0.03, I(black, 6));
    passage(k, F1, CORE1[1], C1, 'jamsil_f117');
    // ---- the café on the core's far side: what is on its back wall, the counter with its machines and cakes under glass, the menu
    {
      const f = face(k, [-CORE1[0], -CORE1[1]], [CORE1[0], -CORE1[1]], [0, -40]), m = f.len / 2, y = F1;
      f.box('inn', m - 5.6, m + 5.6, y, y + 0.9, 0.02, 0.62, I(rgb(70, 56, 46), 5)), f.box('inn', m - 5.7, m + 5.7, y + 0.9, y + 0.94, 0.02, 0.66, I(rgb(176, 172, 164), 5));
      for (const u of [-4.6, -3.2]) f.box('inn', m + u - 0.35, m + u + 0.35, y + 0.94, y + 1.44, 0.1, 0.56, I(rgb(156, 158, 162), 5, 0.1)), f.box('inn', m + u - 0.25, m + u + 0.25, y + 1.44, y + 1.5, 0.14, 0.5, I(rgb(60, 60, 64), 5));
      for (const u of [-2.2, -1.8]) f.box('inn', m + u - 0.09, m + u + 0.09, y + 0.94, y + 1.36, 0.2, 0.38, I(rgb(40, 40, 44), 5));
      for (let i = 0; i < 7; i++) f.box('inn', m - 0.9 + i * 0.26, m - 0.72 + i * 0.26, y + 0.94, y + 1.06 + (i % 3) * 0.04, 0.24, 0.42, I(rgb(178, 176, 170), 5));
      for (let r = 0; r < 2; r++) { f.box('inn', m + 1.4, m + 5.2, y + 1.55 + r * 0.5, y + 1.58 + r * 0.5, 0.02, 0.3, I(wood, 5)); for (let i = 0; i < 12; i++) f.box('inn', m + 1.55 + i * 0.3, m + 1.72 + i * 0.3, y + 1.58 + r * 0.5, y + 1.8 + r * 0.5 + (i % 2) * 0.06, 0.08, 0.24, I([rgb(150, 92, 58), rgb(176, 170, 156), rgb(84, 96, 72)][(i + r) % 3], 5)); }
      f.pic('jamsil_menu', m - 4.2, m + 0.2, y + 2.1, y + 3.3, 0.04, 1.1);
      f.rect('inn', m - 5.6, m + 5.6, y + 3.5, y + 3.58, 0.04, I(WARM, 9, 2.4));
      // the counter, 3.4 m out
      f.box('inn', m - 5, m + 5, y, y + 1.02, 3.1, 3.75, I(wood, 4), true), f.box('inn', m - 5.1, m + 5.1, y + 1.02, y + 1.07, 3.02, 3.83, I(rgb(178, 174, 166), 4), true);
      f.box('inn', m - 5, m + 5, y + 0.08, y + 0.12, 3.75, 3.78, I(WARM, 9, 2));
      f.box('inn', m - 4.4, m - 3.9, y + 1.07, y + 1.42, 3.2, 3.5, I(rgb(40, 42, 46), 4, 0.3)), f.box('inn', m - 3.4, m - 3.1, y + 1.07, y + 1.27, 3.3, 3.5, I(rgb(150, 152, 156), 4));
      // (cakes under a case of glass)
      for (let i = 0; i < 9; i++) f.box('inn', m + 0.5 + i * 0.44, m + 0.8 + i * 0.44, y + 1.09, y + 1.19, 3.25, 3.55, I([rgb(184, 150, 108), rgb(120, 70, 50), rgb(190, 176, 150), rgb(170, 84, 80)][i % 4], 4, 0.2));
      for (const [d0, d1] of [[3.15, 3.15], [3.68, 3.68]]) both(k, 'pane', f.at(m + 0.3, y + 1.07, d0), f.at(m + 4.6, y + 1.07, d1), f.at(m + 4.6, y + 1.5, d1), f.at(m + 0.3, y + 1.5, d0), { col: [1, 1, 1], aux: [0.05, 1, 0] });
      both(k, 'pane', f.at(m + 0.3, y + 1.5, 3.15), f.at(m + 4.6, y + 1.5, 3.15), f.at(m + 4.6, y + 1.5, 3.68), f.at(m + 0.3, y + 1.5, 3.68), { col: [1, 1, 1], aux: [0.05, 1, 0] });
      for (const u of [-3, 0, 3]) { k.bar('inn', f.at(m + u, C1, 3.4), f.at(m + u, y + 2.5, 3.4), 0.015, 0.015, I(black, 6)); const p = f.at(m + u, y + 2.25, 3.4); k.box('inn', p[0], p[1], p[2], 0.16, 0.25, 0.16, 0, I(WARM, 9, 2.4), true); }
    }
    // (its tables with stools, either side of the glass floor)
    for (const d of [205, 218, 231, 309, 322, 335]) for (const r of [3.2, 5.6]) {
      const [a, b] = polar(d, R(F1, d) - r), p = uv(a, b);
      table(k, p[0], F1, p[1], 0.38, 0.74, rgb(170, 150, 124), 2);
      for (let s = 0; s < 3; s++) { const q: V3 = [p[0] + Math.cos(s * 2.1 + d) * 0.72, F1, p[1] + Math.sin(s * 2.1 + d) * 0.72]; k.tube('inn', q[0], q[2], 0.17, F1 + 0.42, F1 + 0.47, I(LEATHER, 2), 10), k.tube('inn', q[0], q[2], 0.03, F1, F1 + 0.42, I(black, 2), 6); }
    }
    // ---- glasses on posts along the wall, a lectern with the map of what one sees between them
    for (let d = 10; d < 360; d += 20) {
      if (gf(d)) continue;
      const [a, b] = polar(d, R(F1, d) - 1.25), p = uv(a, b), yaw = YAW - ((d + 90) * Math.PI) / 180;
      k.tube('inn', p[0], p[1], 0.06, F1, F1 + 1.22, I(rgb(70, 72, 78), 1), 8), k.tube('inn', p[0], p[1], 0.2, F1, F1 + 0.03, I(rgb(70, 72, 78), 1), 10);
      k.box('inn', p[0], F1 + 1.22, p[1], 0.17, 0.2, 0.26, yaw, I(rgb(150, 152, 156), 1, 0.06), true), k.box('inn', p[0], F1 + 1.27, p[1], 0.19, 0.1, 0.06, yaw, I(black, 1), true);
      const d2 = d + 10; if (gf(d2)) continue;
      const f = face(k, polar(d2 - 2.6, R(F1, d2) - 1.5), polar(d2 + 2.6, R(F1, d2) - 1.5), [0, 0]), s = k.page.at('jamsil_view'), w = f.len;
      f.box('inn', w / 2 - 0.05, w / 2 + 0.05, F1, F1 + 0.86, -0.05, 0.05, I(black, 1), true);
      k.quad('pic', f.at(0.1, F1 + 0.82, 0.22), f.at(w - 0.1, F1 + 0.82, 0.22), f.at(w - 0.1, F1 + 1.02, -0.2), f.at(0.1, F1 + 1.02, -0.2), { col: [1, 1, 1], aux: [0.7, 1, 1] }, [[s.u0, s.v1], [s.u1, s.v1], [s.u1, s.v0], [s.u0, s.v0]]);
      k.quad('inn', f.at(w - 0.1, F1 + 0.8, 0.22), f.at(0.1, F1 + 0.8, 0.22), f.at(0.1, F1 + 1.0, -0.2), f.at(w - 0.1, F1 + 1.0, -0.2), I(black, 1), NONE);
    }
    // ---- the shop on the core's east side: shelves of small towers and boxes, two islands, its till
    {
      const f = face(k, [CORE1[0], -CORE1[1]], [CORE1[0], CORE1[1]], [40, 0]);
      for (let bay = 0; bay < 4; bay++) {
        const u0 = 0.5 + bay * 3.05, u1 = u0 + 2.8;
        f.box('inn', u0, u1, F1 + 0.2, F1 + 2.5, 0.02, 0.08, I(rgb(140, 136, 128), 5)), f.rect('inn', u0, u1, F1 + 2.52, F1 + 2.58, 0.1, I(WARM, 9, 2.4));
        for (let r = 0; r < 4; r++) {
          const y = F1 + 0.45 + r * 0.52; f.box('inn', u0, u1, y - 0.03, y, 0.08, 0.4, I(wood, 5));
          for (let i = 0; i < 11; i++) { const u = u0 + 0.14 + i * 0.245, tw = (i + r + bay) % 3 === 0; f.box('inn', u, u + (tw ? 0.07 : 0.17), y, y + (tw ? 0.36 : 0.16 + ((i * 3 + r) % 3) * 0.05), 0.14, tw ? 0.21 : 0.34, I(tw ? rgb(160, 166, 170) : [rgb(84, 96, 116), rgb(150, 138, 112), rgb(128, 86, 80), rgb(96, 112, 102)][(i + bay * 2 + r) % 4], 5)); }
        }
      }
      for (const u of [3.4, 9.2]) { f.box('inn', u - 1.1, u + 1.1, F1, F1 + 0.85, 2.4, 3.5, I(rgb(176, 172, 164), 4), true); for (let i = 0; i < 12; i++) f.box('inn', u - 0.95 + (i % 6) * 0.33, u - 0.75 + (i % 6) * 0.33, F1 + 0.85, F1 + 0.97 + (i % 4) * 0.05, 2.6 + Math.floor(i / 6) * 0.5, 2.85 + Math.floor(i / 6) * 0.5, I([rgb(160, 166, 170), rgb(84, 96, 116), rgb(150, 138, 112)][i % 3], 4)); }
      f.letters('jamsil_shop', f.len / 2, F1 + 2.8, 0.3, { col: rgb(232, 226, 210), d: 0.03, t: 0.03, day: 1, night: 1.4 });
    }
    // ---- the name to be photographed by, on the west side: letters a metre tall on a black step, lit from within
    {
      const f = face(k, [-CORE1[0] - 3.2, -3.6], [-CORE1[0] - 3.2, 3.6], [-40, 0]);
      f.box('inn', 0, f.len, F1, F1 + 0.3, -0.45, 0.45, I(black, 3), true);
      f.letters('jamsil_sky', f.len / 2, F1 + 0.3, 1.0, { col: rgb(240, 240, 236), d: -0.14, t: 0.28, day: 1.1, night: 1.6 });
      const g = face(k, [-CORE1[0], -CORE1[1]], [-CORE1[0], CORE1[1]], [-40, 0]);
      g.pic('jamsil_view', 1, g.len - 1, F1 + 1.1, F1 + 2.5, 0.04, 0.9), g.box('inn', 0.9, g.len - 0.9, F1 + 1, F1 + 1.1, 0.02, 0.1, I(black, 5)), g.box('inn', 0.9, g.len - 0.9, F1 + 2.5, F1 + 2.6, 0.02, 0.1, I(black, 5));
      g.letters('jamsil_high', g.len / 2, F1 + 2.85, 0.28, { col: rgb(232, 226, 210), d: 0.03, t: 0.03, day: 1, night: 1.4 });
    }
    // ---- benches of timber between the core and the glass
    for (const d of [20, 70, 110, 160, 200, 340]) { const [a, b] = polar(d, R(F1, d) - 4.6), p = uv(a, b), yaw = YAW - ((d + 90) * Math.PI) / 180; k.box('inn', p[0], F1, p[1], 0.9, 0.1, 0.22, yaw, I(black, 2), true), k.box('inn', p[0], F1 + 0.1, p[1], 1.0, 0.36, 0.26, yaw, I(wood, 2), true); }
  });
}
