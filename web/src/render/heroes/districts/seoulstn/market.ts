// The corner of 남대문시장 facing the gate: four storeys with a rounded corner. Shops in a row, a barbecue house over them, a billiard
// hall, a strip of glass with an agency's board. Bay by bay from one close photograph (docs/districts/seoulstn.md).
import { Face, rgb, shade, type Hole, type Kit, type Look, type RGB, type V2 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { cables, inside, shut } from '../ydp/fittings';
import { flight } from '../itaewon/parts';
import { coffee, room } from '../itaewon/rooms';
import { bollard, cable, camera, condenserUnit, door, easel, grille, meters, notice, pipe, sconce, tree, win } from './bits';
import { DARK, DECK, L, STEEL, every, rail, roofTop, rounded } from './parts';

const conc = L(rgb(128, 124, 117), 1.1, 0.55), grey = L(rgb(86, 86, 87), 2.4, 0), board = L(rgb(52, 50, 50), 2.6, 0), pale = L(rgb(178, 180, 178), 2.4, 0), ALU = rgb(150, 154, 156), INK = rgb(212, 212, 206);
const glow = (c: RGB, day = 0.1, night = 0.75): Look => ({ col: c, aux: [day, night, 0] });

/** A canvas awning on two arms, its edge hanging down. */
function awning(k: Kit, f: Face, a: number, b: number, y: number, out: number, c: RGB, stripe?: RGB) {
  k.detail(() => {
    const n = stripe ? Math.round((b - a) / 0.3) : 1;
    for (let i = 0; i < n; i++) {
      const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, l = L(shade(stripe && i % 2 ? stripe : c, 0.76));
      k.quad('metal', f.at(p, y - 0.42, out), f.at(q, y - 0.42, out), f.at(q, y, 0.06), f.at(p, y, 0.06), l), k.quad('metal', f.at(q, y - 0.44, out), f.at(p, y - 0.44, out), f.at(p, y - 0.02, 0.06), f.at(q, y - 0.02, 0.06), l);
      f.box('metal', p, q, y - 0.62, y - 0.42, out - 0.012, out, l, true);
    }
    for (const u of [a + 0.05, b - 0.05]) k.bar('metal', f.at(u, y - 0.5, 0.06), f.at(u, y - 0.44, out), 0.03, 0.03, L(ALU));
  });
}
/** A sheet-metal sign with a lit face, its writing and lamps over it. */
function sign(f: Face, a: number, b: number, y0: number, y1: number, c: RGB, id: string, h: number, ink: RGB, o: { y?: number; fit?: number; u?: number; out?: number; lamps?: boolean } = {}) {
  const k = f.k, e = o.out ?? 0.24;
  f.box('metal', a, b, y0, y1, 0, e, L(rgb(70, 72, 74)), true), f.rect('face', a + 0.04, b - 0.04, y0 + 0.04, y1 - 0.04, e + 0.005, glow(shade(c, 0.76)));
  k.detail(() => f.letters(id as any, o.u ?? (a + b) / 2, o.y ?? (y0 + y1) / 2 - h / 2, h, { col: ink, d: e + 0.006, t: 0.03, day: 0.12, night: 1.1, ...(o.fit ? { fit: o.fit } : {}) }));
  if (o.lamps) k.detail(() => { for (const u of every(a + 0.3, b - 0.3, 2)) f.wire('metal', [[u, y1, 0.05], [u, y1 + 0.16, 0.3], [u, y1 + 0.1, 0.5]], 0.025, L(DARK)), f.box('lamp', u - 0.07, u + 0.07, y1 + 0.03, y1 + 0.09, 0.44, 0.58, { col: rgb(255, 236, 206) }, true); });
}
/** A lit disc of glass with a ring of bulbs: one billiard ball on each window of the hall. */
function ball(f: Face, u: number, y: number, r: number, c: RGB, d: number) {
  const C = (q: number): V2[] => Array.from({ length: 20 }, (_, i) => [u + Math.cos(i * 0.31416) * q, y + Math.sin(i * 0.31416) * q]);
  f.plate('face', C(r), d, d + 0.02, glow(rgb(176, 180, 176), 0.1, 0.9)), f.plate('face', C(r * 0.86), d + 0.02, d + 0.03, glow(c, 0.16, 0.9));
  f.plate('face', [[u - r * 0.5, y + r * 0.05], [u - r * 0.1, y - r * 0.1], [u + r * 0.3, y + r * 0.5], [u - r * 0.1, y + r * 0.62]], d + 0.03, d + 0.032, glow([Math.min(1, c[0] * 1.7), Math.min(1, c[1] * 1.7), Math.min(1, c[2] * 1.7)], 0.2, 0.9));
}
const BALLS = [rgb(158, 62, 66), rgb(176, 178, 62), rgb(56, 112, 164), rgb(52, 138, 82)];

export function marketCorner(k: Kit) {
  const A: V2 = [4477.6, -319.3], ring = rounded([[4490.6, -312.4], [4487.75, -312.35], [4486.35, -317.35], A, [4472.65, -311.7], [4470.1, -306.3], [4466.6, -297.1], [4474.75, -299.3], [4484.8, -302.3], [4492.6, -304.45]], (i) => (i === 6 ? 2.4 : 0), 6);
  const TOP = 14.6, F = k.faces(ring), at = (x: number, z: number) => F.find((f) => Math.hypot(f.a[0] - x, f.a[1] - z) < 0.05)!;
  const S1 = at(...A), S2 = at(4472.65, -311.7), S3 = at(4470.1, -306.3), N2 = at(4474.75, -299.3), N3 = at(4484.8, -302.3), street = new Set([S1, S2, S3, N2, N3]);
  const curve = F.filter((f) => !street.has(f) && f.a[0] < 4474.5 && f.a[1] > -302), N1 = curve[curve.length - 1]; // (the last piece runs on to the lane's side)
  curve.pop(), street.add(N1);
  const q3 = S3.len / 8.5; // (the photograph's bays, less the rounding)
  // ---- what runs round all of it: the roof's pale edge, the strip of glass, the dark band, the hall's concrete, the restaurant's board
  for (const f of [S1, S2, S3, ...curve, N1, N2, N3]) {
    const right = f !== S1 && f !== S2, lo = right ? 11.6 : 11.95, short = f.len < 1.5, n = Math.max(1, Math.round(f.len / 1.3)), film = right ? rgb(112, 134, 132) : rgb(168, 186, 182), e = { nu: n, nv: 1, line: 0.035, use: 0, dark: false };
    f.box('metal', 0, f.len, 14.3, TOP, -0.4, 0.24, pale), f.rect('metal', 0, f.len, 14.14, 14.3, 0.05, L(rgb(120, 122, 122)));
    f.glass(0, f.len, lo + 0.75, 14.14, 0.02, { ...e, col: film }), f.glass(0, f.len, lo, lo + 0.7, 0.02, { ...e, col: rgb(92, 112, 112) });
    f.box('metal', 0, f.len, lo + 0.69, lo + 0.76, 0, 0.07, L(ALU)), f.box('metal', 0, f.len, lo - 0.08, lo, 0, 0.12, L(ALU));
    f.rect('metal', 0, f.len, 10.8, lo, 0.1, grey), k.detail(() => f.box('metal', 0, f.len, 10.76, 10.84, 0, 0.16, grey));
    f.box('metal', 0, f.len, 6.5, 7.5, -0.1, 0.34, board), f.rect('conc', 0, f.len, 7.5, 8.1, 0.03, conc), f.rect('conc', 0, f.len, 3.85, 4.6, 0, conc);
    k.detail(() => {
      // lamps over the board, their light on it; streaks of old pipes
      for (const u of short ? [] : every(0, f.len, Math.max(1, Math.round(f.len / 1.5)), true)) f.box('metal', u - 0.07, u + 0.07, 7.5, 7.6, 0.2, 0.4, L(rgb(180, 180, 174)), true), f.wash(u - 0.6, u + 0.6, 7.48, 6.5, 0.355, rgb(120, 100, 76));
    });
  }
  // ---- the billiard hall: windows between concrete piers, a real room behind, maroon and white heads with balls
  const hall = (f: Face, hs: [number, number][], low: boolean, s: number, deep: number) => {
    const H: Hole[] = hs.map(([a, b]) => ({ u0: a, u1: b, y0: 8.1, y1: 10.8 }));
    f.wall('conc', 0, f.len, 8.1, 10.8, H, conc, 0.02);
    room(k, f, 0.02, f.len - 0.02, 7.9, 10.75, -0.24, deep, { floor: rgb(88, 74, 64), wall: rgb(150, 168, 164), ceil: rgb(196, 200, 196), lamps: 'lines' });
    const q = inside(k, f, 7.9, -0.24, 11 + s);
    k.detail(() => {
      for (let u = 1.7; u + 1.3 < f.len; u += 3.4) { q.box(u - 1.3, u + 1.3, 0.62, 0.84, 1.6, 3, rgb(96, 58, 40)), q.box(u - 1.18, u + 1.18, 0.84, 0.85, 1.72, 2.88, rgb(42, 112, 92), 0.15); for (const e of [-1.1, 1]) for (const v of [1.7, 2.75]) q.box(u + e, u + e + 0.12, 0, 0.62, v, v + 0.12, rgb(70, 44, 32)); q.box(u - 1, u + 1, 2.1, 2.16, 2.2, 2.4, rgb(240, 240, 226), 2.2); for (const [a, b, c] of [[-0.5, 2.1, 0], [0.3, 2.5, 1], [0.7, 2.2, 3]]) q.box(u + a, u + a + 0.07, 0.85, 0.92, b, b + 0.07, BALLS[c]); q.who(u + (s % 2 ? 1.5 : -1.5), 1.3, false, 2.4); }
    });
    H.forEach((h, i) => {
      const white = (i + s) % 2 === 1, d = -0.16, u = (h.u0 + h.u1) / 2, w = h.u1 - h.u0;
      f.reveal('conc', h, 0.2, conc, 0.02), f.pane(h.u0, h.u1, h.y0, h.y1, d, 0.22, 1.4);
      f.rect('metal', h.u0, h.u1, 10.28, 10.8, d + 0.02, L(white ? rgb(198, 198, 194) : rgb(98, 40, 46))), ball(f, u, 9.6, 0.4, BALLS[(i * 3 + s) % 4], d + 0.012);
      k.detail(() => {
        f.frame(h, d, 0.06, 0.08, L(ALU), { y: low ? [8.5] : [], u: [] });
        if (low) f.box('metal', u - 0.03, u + 0.03, 8.1, 8.5, d, d + 0.08, L(ALU));
        if (white) for (let j = 0; j < 4; j++) f.plate('metal', Array.from({ length: 8 }, (_, t) => [u + (j - 1.5) * w * 0.2 + Math.cos(t * 0.7854) * 0.11, 10.54 + Math.sin(t * 0.7854) * 0.11] as V2), d + 0.02, d + 0.03, L(BALLS[(j + i) % 4]));
        else f.letters('seoulstn_mk_cue' as any, u, 10.44, 0.2, { col: INK, d: d + 0.022, t: 0.01, day: 0.1, night: 0.5, fit: w * 0.82 });
      });
    });
  };
  hall(S1, [[0.3, 1.9], [2.2, 4.05], [4.6, 6.55], [6.85, 8.85]], true, 0, 5), hall(S2, [[0.2, 2.75], [3.1, 5.55]], true, 0, 5), hall(S3, [[0.3, 2.95], [3.05, 5.65], [5.75, 8.45]].map(([a, b]) => [a * q3, b * q3]), false, 0, 4), hall(N1, [[0.15, N1.len / 2 - 0.1], [N1.len / 2 + 0.1, N1.len - 0.15]], false, 1, 2.6);
  hall(N2, every(0, N2.len, 4).slice(0, 4).map((u) => [u + 0.2, u + N2.len / 4 - 0.1]), true, 1, 3.4);
  // ---- its restaurant: dark glass between piers, a rail across
  const dark = rgb(46, 52, 56), eat = (f: Face, hs: [number, number][]) => {
    const H: Hole[] = hs.map(([a, b]) => ({ u0: a, u1: b, y0: 4.6, y1: 6.5 }));
    f.wall('conc', 0, f.len, 4.6, 6.5, H, conc, 0.02);
    for (const h of H) win(k, f, h, { deep: 0.2, m: 'conc', wall: conc, col: dark, nu: Math.max(1, Math.round((h.u1 - h.u0) / 2.2)), use: 0, sill: null, d: 0.02 }), k.detail(() => f.box('metal', h.u0, h.u1, 5.1, 5.15, -0.17, -0.08, L(ALU)));
  };
  eat(S1, [[0.2, 4.2], [4.6, 6.55], [6.85, 8.85]]), eat(S2, [[0.25, 2.7]]), eat(S3, [[0.3, 2.9], [3, 5.6], [5.7, 8.45]].map(([a, b]) => [a * q3, b * q3])), eat(N1, [[0.15, N1.len / 2 - 0.1], [N1.len / 2 + 0.1, N1.len - 0.15]]), eat(N2, every(0, N2.len, 4).slice(0, 4).map((u) => [u + 0.15, u + N2.len / 4 - 0.15])), eat(N3, [[0.6, 2.8], [4, 6.4]]), hall(N3, [[0.5, 2.7], [3.9, 6.5]], true, 0, 3);
  for (const f of curve) {
    f.glass(0, f.len, 8.1, 10.28, -0.02, { nu: 1, nv: 1, col: rgb(104, 142, 138), line: 0.02, use: 2 }), f.rect('metal', 0, f.len, 10.28, 10.8, 0, L(rgb(198, 198, 194)));
    f.glass(0, f.len, 4.6, 6.5, 0, { nu: 1, nv: 1, col: dark, line: 0.03, use: 2 });
  }
  // the names on the board, and letters standing on the ledge under the windows
  const on = (f: Face, id: string, u: number, y: number, h: number, o = {}) => void f.letters(id as any, u, y, h, { col: INK, side: rgb(110, 110, 106), d: 0.38, t: 0.07, night: 1.1, day: 0.1, ...o });
  on(S3, 'seoulstn_mk_meat', 1.55, 6.72, 0.46), on(S3, 'seoulstn_mk_beef', S3.len - 1.35, 6.78, 0.3, { fit: 2.1 }), on(S1, 'seoulstn_mk_meat', 2.5, 6.72, 0.52), on(S1, 'seoulstn_mk_cold', 6.4, 6.76, 0.36), on(N2, 'seoulstn_mk_meat', N2.len / 2, 6.72, 0.52);
  on(S1, 'seoulstn_mk_beef', 7.5, 4.2, 0.28, { d: 0.1, t: 0.05 }), on(S3, 'seoulstn_mk_bbq', S3.len / 2, 4.08, 0.26, { d: 0.1, t: 0.05 });
  // ---- the agency behind the strip of glass
  S3.box('metal', 0.1, S3.len, 12.37, 13.35, 0.05, 0.1, L(rgb(44, 50, 110))), S3.rect('face', 0.1, S3.len, 12.37, 13.35, 0.105, glow(rgb(44, 50, 110), 0.05, 0.3)), on(S3, 'seoulstn_mk_job', S3.len / 2, 12.6, 0.55, { d: 0.11, t: 0.02, fit: S3.len - 1 });
  curve.forEach((f, i) => i > 3 && f.rect('face', 0, f.len, 12.1, 14, 0.06, glow(rgb(44, 50, 110), 0.05, 0.3)));
  // ---- the restaurant's stairs: pale slats with its name down them, a dark mouth under it, the agency's sign, storey lamps
  { const a = 3.2, b = 5.55, wood = rgb(118, 92, 80);
    S2.rect('metal', a, b, 2.55, 6.5, 0.12, L(rgb(140, 138, 134)));
    k.detail(() => { for (let u = a; u < b; u += 0.27) S2.box('metal', u, u + 0.1, 2.55, 6.5, 0.12, 0.3, L(wood), true); });
    S2.letters('seoulstn_mk_down' as any, 4.4, 5.35, 0.78, { col: rgb(206, 204, 194), side: rgb(90, 84, 76), d: 0.3, t: 0.08, day: 0.1, night: 1, down: 1.35 });
    S2.box('metal', a, b, 2.1, 2.55, 0, 0.22, L(rgb(44, 42, 44)), true), S2.letters('seoulstn_mk_job' as any, 4.38, 2.2, 0.24, { col: rgb(206, 180, 100), d: 0.225, t: 0.01, day: 0.1, night: 0.9 });
    room(k, S2, a, b, 0.02, 2.1, -0.1, 3.6, { floor: rgb(70, 68, 66), wall: rgb(92, 86, 80), ceil: rgb(60, 58, 56), lamps: 'spots' });
    const s = new Face(k, S2.xz(4.3, -3.6), S2.xz(4.3, -0.9)); k.detail(() => flight(s, 2.6, 0.2, 0.02, 2, -1.1, 1.1, 'inn', { col: rgb(84, 82, 78), aux: [0, 2, 1] }, true));
    for (const [i, y] of [4, 3.62, 3.24, 2.86].entries()) S2.box('metal', 5.62, 5.92, y - 0.17, y + 0.17, 0, 0.3, L(DARK), true), S2.plate('face', Array.from({ length: 14 }, (_, t) => [5.77 + Math.cos(t * 0.4488) * 0.14, y + Math.sin(t * 0.4488) * 0.14] as V2), 0.3, 0.31, glow(BALLS[[0, 1, 3, 2][i]], 0.3, 1));
    k.detail(() => { for (let i = 0; i < 9; i++) S2.rect('face', 5.66, 5.9, 0.9 + i * 0.16, 1.02 + i * 0.16, 0.06, glow(i % 3 ? rgb(196, 194, 188) : rgb(150, 60, 58), 0.05, 0.2)); }); }
  // ---- the shops
  /** A shop's glazed front between its jambs: a stall riser, a door at one side, things on the glass. */
  const shop = (f: Face, a: number, b: number, o: { trade?: Trade; fr?: RGB; riser?: number; side?: number; wall?: RGB; inn?: () => void; h?: number; seed: number }) => {
    const top = o.h ?? 2.62, d = -0.45, fr = o.fr ?? ALU, left = (o.side ?? 1) < 0, p = left ? a + 0.12 : b - 1.12, r = o.riser ?? 0.35;
    f.rect('conc', a, b, top, 3.85, 0, conc);
    for (const u of [a, b - 0.1]) f.box('metal', u, u + 0.1, 0, top, d, 0.03, L(fr));
    if (o.inn) o.inn(), f.pane(a + 0.1, b - 0.1, 0.02, top, d, 0.08, 1.05);
    else fitOut(k, f, a + 0.1, b - 0.1, 0.02, top, d, [o.trade ?? 'market'], o.seed, o.wall);
    const [x0, x1] = left ? [a + 1.16, b - 0.1] : [a + 0.1, b - 1.16];
    f.box('metal', x0, x1, 0, r, d - 0.05, d + 0.12, L(fr, 0.8, 0)), k.quad('conc', f.at(a, 0.014, 0.05), f.at(b, 0.014, 0.05), f.at(b, 0.014, d), f.at(a, 0.014, d), L(rgb(118, 116, 112), 0.4, 0.4));
    k.detail(() => f.frame({ u0: x0, u1: x1, y0: r, y1: top }, d, 0.05, 0.08, L(fr), { u: every(x0, x1, Math.max(1, Math.round((x1 - x0) / 1.2))).slice(1, -1), y: [2.2] }));
    door(k, f, p, p + 1, 0, 2.15, d, { col: fr }), notice(k, f, x0 + 0.15, 1.2, 0.3, 0.42, d + 0.02), notice(k, f, p + 0.3, 1.2, 0.2, 0.28, d + 0.07, rgb(190, 84, 70), rgb(230, 222, 200));
    k.detail(() => f.box('lamp', a + 0.5, b - 0.5, top - 0.05, top - 0.02, -0.3, -0.22, { col: rgb(255, 242, 220) }, true));
  };
  const crates = (f: Face, a: number, b: number, d: number, s: number) => { const q = [rgb(150, 62, 56), rgb(62, 92, 140), rgb(196, 186, 160), rgb(74, 110, 80), rgb(190, 150, 74)]; k.detail(() => { f.box('metal', a, b, 0.5, 0.54, d, d + 0.6, L(ALU), true); for (const u of [a + 0.05, b - 0.09]) for (const e of [d + 0.05, d + 0.52]) f.box('metal', u, u + 0.04, 0, 0.5, e, e + 0.04, L(ALU)); for (let u = a + 0.05, i = s; u < b - 0.3; u += 0.34, i++) for (const e of [0.04, 0.32]) f.box('metal', u, u + 0.3, 0.54, 0.66 + ((i * 7 + e * 50) % 5) * 0.035, d + e, d + e + 0.25, L(q[Math.floor(i * 3 + e * 9) % 5]), true); }); };
  // cameras: a long blue board; the small digital one; the shop that is shut
  shop(S1, 0.05, 4.2, { trade: 'market', seed: 4 }), sign(S1, 0, 4.15, 2.72, 3.85, rgb(38, 66, 128), 'seoulstn_mk_0', 0.56, INK, { u: 1.7, lamps: true }), awning(k, S1, 0.1, 4.1, 2.72, 1.2, rgb(52, 84, 140));
  notice(k, S1, 3.1, 2.95, 0.9, 0.7, 0.26, rgb(44, 72, 134), INK);
  shop(S1, 4.3, 6.45, { trade: 'shoes', seed: 9, riser: 0.9 }), sign(S1, 4.3, 6.4, 2.95, 4.15, rgb(62, 132, 176), 'seoulstn_mk_6', 0.4, INK, { fit: 1.7 }), sign(S1, 4.35, 6.4, 2.45, 2.9, rgb(176, 176, 170), 'seoulstn_mk_7', 0.22, rgb(56, 58, 62), { fit: 1.5, out: 0.14 });
  S1.rect('conc', 6.5, 8.95, 2.62, 3.85, 0, conc), shut(S1, 6.6, 8.9, 0.02, 2.62, -0.2, rgb(150, 150, 146), 5), sign(S1, 6.5, 8.95, 2.95, 4.15, rgb(188, 190, 186), 'seoulstn_mk_1', 0.42, rgb(96, 70, 112)), awning(k, S1, 6.55, 8.9, 2.95, 0.7, rgb(56, 76, 112));
  // lottery tickets: red from top to bottom, notices all over
  shop(S2, 0.05, 3.1, { trade: 'market', seed: 13, fr: rgb(150, 44, 46), side: -1, riser: 0.95, wall: rgb(190, 176, 160) }), sign(S2, 0, 3.1, 2.95, 4.05, rgb(168, 42, 46), 'seoulstn_mk_2', 0.5, INK, { y: 3.42, fit: 2.5 }), awning(k, S2, 0.05, 3.05, 2.95, 1, rgb(128, 70, 78));
  S2.letters('seoulstn_mk_lot' as any, 1.55, 3.06, 0.2, { col: rgb(212, 196, 130), d: 0.25, t: 0.01, day: 0.1, night: 1 });
  k.detail(() => { for (const [u, y, w, h, c] of [[1.4, 1.1, 0.5, 0.34, rgb(168, 42, 46)], [2, 1.5, 0.4, 0.5, rgb(196, 190, 176)], [2.45, 1, 0.45, 0.3, rgb(168, 42, 46)], [1.35, 1.6, 0.5, 0.25, rgb(190, 160, 70)], [2.5, 1.45, 0.4, 0.5, rgb(168, 42, 46)]] as const) notice(k, S2, u, y, w, h, -0.42, c, rgb(226, 218, 200)); S2.box('metal', 0.05, 0.75, 0, 2.1, 0.35, 0.5, L(rgb(158, 44, 46)), true); });
  notice(k, S2, 0.1, 1.2, 0.6, 0.8, 0.51, rgb(176, 50, 50), rgb(222, 206, 150));
  // the yellow cafe: its own front of sheet, an arched sign, a cream awning, a hatch to order at
  { const y = L(rgb(176, 140, 66), 1.5, 0), a = 0.2, b = 5.65 * q3;
    shop(S3, a, b, { seed: 0, fr: rgb(178, 140, 62), riser: 0.5, inn: () => coffee(k, S3, [a + 0.1, b - 0.1, 0.02, 2.62], -0.45, 7, { deep: 4.6, wall: rgb(196, 176, 130), wood: rgb(168, 128, 70) }) });
    S3.box('metal', a, b, 2.7, 4.05, 0, 0.42, y, true), S3.rect('face', a + 0.1, b - 0.6, 2.95, 3.95, 0.425, glow(rgb(206, 170, 92), 0.1, 0.55)), S3.box('metal', b - 0.55, b, 0, 2.7, -0.1, 0.25, y);
    S3.letters('seoulstn_mk_3' as any, (a + b) / 2 - 0.25, 3.2, 0.42, { col: rgb(74, 52, 34), d: 0.43, t: 0.04, day: 0.04, night: 0.1 }), awning(k, S3, a + 0.05, b - 0.6, 2.95, 1.35, rgb(200, 190, 162)), easel(k, S3, 1.2, 1.9, 0.3);
    k.detail(() => { for (const u of every(a + 0.3, b - 0.8, 3)) S3.box('lamp', u - 0.06, u + 0.06, 4.05, 4.1, 0.5, 0.62, { col: rgb(255, 228, 180) }, true); }); }
  { const f = S3, a = 5.75 * q3, b = S3.len; shop(f, a, b, { trade: 'clothes', seed: 2, fr: DARK, riser: 0.12 }), sign(f, a, b, 2.85, 3.95, rgb(160, 162, 162), 'seoulstn_mk_4', 0.44, rgb(146, 48, 52)), awning(k, f, a + 0.05, b - 0.05, 2.85, 1.1, rgb(44, 50, 76)); }
  // round the corner: glass on a low wall, the sign going on; along the lane five more, one of them open wide with its tables
  for (const f of curve) f.box('metal', 0, f.len, 2.85, 3.95, 0, 0.24, L(rgb(160, 162, 162))), f.rect('conc', 0, f.len, 0, 0.5, 0, conc), f.pane(0, f.len, 0.5, 2.85, -0.05, 0.3, 1.4), f.rect('inn', 0, f.len, 0.5, 2.85, -0.9, { col: rgb(150, 142, 132), aux: [0.1, 1, 1] }), k.detail(() => f.box('metal', -0.03, 0.03, 0.5, 2.85, -0.05, 0.04, L(DARK)));
  { const w = N2.len / 3, T: Trade[] = ['market', 'bakery', 'shoes'], C = [rgb(160, 48, 46), rgb(176, 120, 58), rgb(66, 104, 84)], I = ['seoulstn_mk_8', 'seoulstn_mk_9', 'seoulstn_mk_5'];
    { const e = N1.len - 0.75; shop(N1, 0.1, e, { trade: 'clothes', seed: 40, fr: DARK, riser: 0.12 }), sign(N1, 0, e, 2.85, 3.95, rgb(160, 162, 162), 'seoulstn_mk_4', 0.44, rgb(146, 48, 52)), awning(k, N1, 0.1, e, 2.85, 1.1, rgb(44, 50, 76)), N1.rect('conc', e, N1.len, 0, 3.85, 0, conc), pipe(k, N1, N1.len - 0.2, 0, 14.2), meters(k, N1, e + 0.2, 1.5, 1, 0, false), condenserUnit(N1, 1.4, 4.02, false, 0.1); }
    T.forEach((t, i) => (shop(N2, i * w + 0.05, (i + 1) * w - 0.05, { trade: t, seed: 20 + i * 3, side: i % 2 ? 1 : -1, fr: i === 1 ? rgb(96, 70, 52) : ALU }), sign(N2, i * w + 0.05, (i + 1) * w - 0.05, 2.9, 3.85, C[i], I[i], 0.44, INK, { fit: 2.3, lamps: i === 0 }), awning(k, N2, i * w + 0.1, (i + 1) * w - 0.1, 2.85, 1, C[(i + 1) % 3], i === 0 ? rgb(196, 192, 180) : undefined)));
    shop(N3, 0.3, 3.8, { trade: 'books', seed: 31 }), sign(N3, 0.3, 3.8, 2.9, 3.85, rgb(54, 84, 108), 'seoulstn_mk_10', 0.44, INK), N3.rect('conc', 0, 0.3, 0, 3.85, 0, conc), N3.rect('conc', 3.8, N3.len, 0, 3.85, 0, conc), N3.box('metal', 4.6, 5.6, 0, 2.1, 0, 0.05, L(rgb(96, 104, 108), 0.5, 0)), condenserUnit(N3, 6.7, 0.1), meters(k, N3, 6.2, 1.9, 3);
    crates(N2, 0.3, 2, 0.15, 1), crates(N2, 2 * w + 1.3, 3 * w - 0.3, 0.15, 5), crates(S3, 6.1 * q3, 7.3 * q3, 0.12, 3), crates(S1, 1.5, 3.9, 0.1, 8); }
  // ---- the walls: coolers on the ledge, pipes, cables, a camera, a small lamp post's wires
  for (const [f, u] of [[S1, 0.9], [S1, 2.9], [S2, 0.8], [N2, 2.2], [N2, 6.2], [N3, 2]] as const) condenserUnit(f, u, 4.02, false, 0.1);
  pipe(k, S1, S1.len - 0.15, 0, 14.1, { col: rgb(120, 122, 120) }), pipe(k, S2, S2.len - 0.08, 4.3, 14.1, { col: rgb(120, 122, 120) }), cables(S1, 0.2, 8.8, 4.35, 0.02, 3, 4), cables(S3, 0.2, S3.len - 0.2, 4.4, 0.02, 2, 9), cables(N2, 0.2, N2.len - 0.3, 4.4, 0.02, 4, 12);
  camera(k, S3, 0.3, 11.1, 0.1), camera(k, S2, 3, 4.3), sconce(k, S3, 5.66, 4.4, { d: 0.02 }), cable(k, S2.at(1, 12, 0.1), S2.at(5, 7.8, 0.4), 0.5), cable(k, S1.at(1, 12, 0.1), S1.at(8, 7.9, 0.4), 0.7);
  // ---- the lane's ends and the back: bare concrete, small windows, coolers, a stair of steel
  for (const f of F) if (!street.has(f) && !curve.includes(f) && f !== N1) {
    const hs: Hole[] = f.len > 2.6 ? [4.9, 8.5, 11.9].flatMap((y) => every(0, f.len, Math.max(1, Math.round(f.len / 3.6)), true).map((u) => ({ u0: u - 0.7, u1: u + 0.7, y0: y, y1: y + 1.3 }))) : [];
    f.wall('conc', 0, f.len, 0, TOP, hs, conc);
    for (const h of hs) win(k, f, h, { deep: 0.16, m: 'conc', wall: conc, col: rgb(84, 98, 100), nu: 2, use: 0, frame: ALU });
    if (f.len > 4) condenserUnit(f, 1.2, 0.1), condenserUnit(f, f.len - 1, 7.2, false), condenserUnit(f, f.len - 1, 10.6, false), pipe(k, f, 0.4, 0, TOP), grille(k, f, f.len / 2, f.len / 2 + 1, 2.6, 3.2), f.box('metal', f.len / 2 - 1.1, f.len / 2 - 0.1, 0, 2.1, 0, 0.05, L(rgb(92, 98, 100), 0.5, 0)), cables(f, 0.3, f.len - 0.3, 3.9, 0.02, 3, 6);
  }
  // ---- the roof: a pitched shed of boards, tall flues, a round railing with coolers behind it, a water tank
  k.cap('conc', ring, 14.1, L(DECK));
  { const sh: V2[] = [[4473.8, -310.4], [4477.2, -316.8], [4484, -315.2], [4480.4, -306.2]], g = L(rgb(112, 114, 108), 0.4, 0), m: V2 = [4475.4, -313.6], n: V2 = [4482.2, -310.7];
    k.ring('metal', sh, 14.1, 15.7, g); const P = (p: V2, y: number): [number, number, number] => [p[0], y, p[1]], tin = L(rgb(104, 108, 106), 0.5, 0);
    k.quad('metal', P(sh[0], 15.7), P(sh[3], 15.7), P(n, 17), P(m, 17), tin), k.quad('metal', P(sh[2], 15.7), P(sh[1], 15.7), P(m, 17), P(n, 17), tin), k.tri('metal', P(sh[1], 15.7), P(sh[0], 15.7), P(m, 17), g), k.tri('metal', P(sh[3], 15.7), P(sh[2], 15.7), P(n, 17), g);
    k.block('metal', [[4474.6, -317.4], [4476.2, -317.9], [4476.8, -316.2], [4475.2, -315.7]], 14.1, 16.9, L(rgb(140, 142, 138), 0.6, 0)); }
  for (const [x, z, h] of [[4473.9, -314.6, 17.6], [4473.5, -313.8, 17.2]]) k.tube('metal', x, z, 0.16, 14.1, h, L(STEEL), 10), k.tube('metal', x, z, 0.26, h, h + 0.12, L(STEEL), 10);
  for (const f of [S3, ...curve]) rail(f, 0, f.len, 14.6, -0.15, 0.85, L(rgb(140, 142, 142)), 0.45);
  for (const u of [2, 3.1, 4.2]) condenserUnit(new Face(k, S3.xz(0, -1.2), S3.xz(8, -1.2)), u, 14.2);
  k.tube('metal', 4486.6, -306.6, 0.9, 14.1, 15.9, L(rgb(84, 112, 134), 0, 0.3), 16), roofTop(k, ring, 14.61, 14.1, 5, { gear: 0 });
  // ---- before it: two great round pots with their trees, steel posts
  for (const [u, s] of [[0.2, 3], [S3.len + 0.2, 8]] as const) { const p = (s === 3 ? S1 : S3).xz(u, 4.2); k.tube('metal', p[0], p[1], 0.95, 0, 0.95, L(rgb(64, 66, 68), 0.75, 0), 20), k.tube('conc', p[0], p[1], 0.86, 0.93, 0.96, L(rgb(70, 58, 46)), 20), k.detail(() => tree(k, p[0], 0.9, p[1], 4.9, s, 1.25)); }
  for (let i = 0; i < 9; i++) { const f = i < 4 ? S1 : S3, p = f.xz(i < 4 ? 1.6 + i * 2.1 : (i - 4) * 1.7, 5.2); bollard(k, p[0], 0, p[1], { r: 0.06, h: 0.95, col: DARK }); }
}
