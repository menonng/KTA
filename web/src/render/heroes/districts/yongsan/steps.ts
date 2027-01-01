// The way up into 용산역 from its square: broad granite steps in five flights under a dark mirror, the deck over them with its
// planted edge, the row of white columns, the moving stairs under glass at their left, the doors of exit 1 under a golden ceiling.
// The middle 15 m are the flight one walks up (stations/yongsan.json, exit 1); the rest is laid to the same steps.
import { Face, rng, type Kit, type V2, type V3 } from '../../kit';
import { guest } from '../../indoors';
import { bench, tree } from '../itaewon/extras';
import { COLS, MORE } from './lines';
import { land, landAt, P, P3, slab, STN_ON, W } from './land';
import { DARK, hedge, L, people, poster, railing, rgb, shade3, SOOT, STEEL } from './parts';

const GRAN = L(92, 95, 92, 1.2, 0), PALE = L(168, 168, 162, 1.2, 0.8), SKIN = L(178, 181, 181, 2.4, 0), COL = L(184, 183, 176);
/** The flight's middle, its foot and head along t; the deck's two levels. */
const MID = -39.8, FOOT = 71.6, HEAD = 37.8, D0 = 17.9, D1 = 19.9;
/** Height of the steps over the station's yard at t. */
export function stepAt(t: number) {
  let q = HEAD, y = 8.7;
  for (let i = 0; i < 5; i++) { if (t <= q + 5.5) return y - (1.74 * Math.max(0, t - q)) / 5.5; q += 5.5, y -= 1.74; if (t <= q + 1.55) return y; q += 1.55; }
  return 0;
}
/** The deck's outline: along the steps' left, over the square, back along the drum. */
const LEFT0: V2 = [-53.6, 41], LEFT1: V2 = [-43.2, 107.6], RIGHT1: V2 = [-23.6, 106.6];

export function steps(k: Kit) {
  const s0 = MID - 7.7, s1 = MID + 15.2, R = rng(5);
  // --- the steps, each run of them as the land lies
  let t = FOOT, y = 0;
  const at = (s: number, h: number, v: number): V3 => { const p = P(s, v); return [p[0], h + land(...p), p[1]]; };
  for (let f = 0; f < 5; f++) {
    for (let i = 0; i < 11; i++) {
      const h = 1.74 / 11, a = t - i * 0.5, b = a - 0.5 - (i === 10 && f < 4 ? 1.55 : 0);
      k.quad('stone', at(s0, y + 0.012, a), at(s1, y + 0.012, a), at(s1, y + h + 0.012, a), at(s0, y + h + 0.012, a), GRAN, [[0, 0], [s1 - s0, 0], [s1 - s0, h], [0, h]]);
      y += h;
      k.quad('stone', at(s0, y + 0.012, a), at(s1, y + 0.012, a), at(s1, y + 0.012, b), at(s0, y + 0.012, b), L(108, 111, 107, 1.2, 0), [[0, a], [s1 - s0, a], [s1 - s0, b], [0, b]]);
    }
    t -= 7.05;
  }
  const head = HEAD - 0.1; k.quad('stone', at(s0, 8.712, head), at(s1, 8.712, head), at(s1, 8.712, 34.6), at(s0, 8.712, 34.6), L(108, 111, 107, 1.2, 1.2));
  // a yellow strip of knobs before the lowest, benches of dark timber on the steps, people sitting about
  k.detail(() => {
    k.quad('stone', at(s0, 0.022, FOOT + 1), at(s1, 0.022, FOOT + 1), at(s1, 0.022, FOOT + 0.6), at(s0, 0.022, FOOT + 0.6), L(170, 138, 62, 0.3, 0.3));
    for (const [s, v] of [[-45.4, 62.9], [-44.6, 55.8], [-38.4, 48.8], [-34.5, 62.9], [-31.4, 55.8], [-29.6, 48.8], [-46, 48.8]]) {
      const p = P(s, v), q = P(s + 2.6, v), b = stepAt(v) + land(...p), w = new Face(k, p, q);
      w.box('metal', 0, w.len, b, b + 0.34, -0.45, 0, L(44, 40, 38), true), w.box('metal', -0.05, w.len + 0.05, b + 0.34, b + 0.42, -0.5, 0.05, L(104, 82, 62));
      if (R() < 0.8) for (const u of [0.5, 1.25, 2]) if (R() < 0.75) { const g = w.xz(u, -0.2); guest(k, g[0], b + 0.42, g[1], Math.atan2(w.n[0], w.n[1]) + (R() - 0.5), true, [rgb(58, 64, 76), rgb(150, 140, 128), rgb(112, 60, 58), rgb(86, 98, 88)][Math.floor(R() * 4)], rgb(26, 22, 20), 0.4); }
    }
    for (let i = 0; i < 9; i++) { const v = [66.6, 59.6, 52.5][i % 3] - 0.3, s = s0 + 1.4 + (i * 5.3) % 19, p = P(s, v), b = stepAt(v - 0.4) + land(...p); if (Math.abs(s - MID) > 2.4) guest(k, p[0], b + 0.05, p[1], 0.74 + R() - 0.5, true, [rgb(70, 76, 90), rgb(128, 120, 110), rgb(66, 82, 74)][i % 3], rgb(26, 22, 20), 0.4); }
  });
  flank(k);
  ceiling(k);
  moving(k);
  doors(k);
}

/** What stands at both sides of the steps: on the left boxes of stone going up with bamboo in them, on the right the wall with the big picture. */
function flank(k: Kit) {
  for (let i = 0; i < 9; i++) {
    const t1 = 73 - i * 3.9, t0 = t1 - 3.9, h = stepAt(t0) + 0.75, b = land(...P(-48.5, t1));
    slab(k, 'stone', -49.3, t0, -47.55, t1, b - 0.4, b + h, PALE, false, L(150, 150, 144, 1.2, 0.8));
    k.detail(() => {
      slab(k, 'conc', -49.1, t0 + 0.2, -47.75, t1 - 0.15, b + h - 0.02, b + h + 0.02, L(66, 52, 42), false);
      if (i) for (let j = 0; j < 2; j++) { const p = P(-48.5 + (j % 2) * 0.3, t0 + 1 + j * 1.7); tree(k, p[0], b + h, p[1], 3.2 + ((i * 3 + j) % 4) * 0.35, 40 + i * 2 + j, 0.95); }
      else { const p = P(-48.4, t0 + 2); k.shrub(p[0], b + h, p[1], 0.7, 12); }
    });
  }
  // the wall beside the steps under the drum: stone panels, its top leaning to the steps, a lit picture on the end that faces the square
  const w0 = land(...P(-23, 70)) - 0.4, A = sq2(-24.6, 42, -20.4, 69.4);
  k.block('stone', A, w0, 13.6, L(186, 184, 176, 2, 1.1), true, L(140, 140, 134));
  const f = W(k, -24.6, 69.4, -20.4, 69.4); poster(f, 'yongsan_dopa', 0.35, 3.85, w0 + 4.4, w0 + 10.6, 0.35, { night: 0.75, frame: L(28, 30, 34) });
  const g = W(k, -24.6, 42, -24.6, 69.4); k.detail(() => { for (const u of [12, 20]) poster(g, 'yongsan_week', u, u + 2.4, stepAt(42 + u) + w0 + 2.4, stepAt(42 + u) + w0 + 5.6, 0.14, { night: 0.7 }); });
  k.detail(() => { const r = W(k, -24.6, 42, -24.6, 69.4); r.wash(1, r.len - 1, 13.4, 7, 0.05, [0.35, 0.3, 0.22]); });
  const p0 = P(-22.6, 74.5), b = land(...p0); k.detail(() => { slab(k, 'stone', -24.4, 70.2, -20.6, 73, b - 0.3, b + 0.7, PALE, false); hedge(k, P(-24, 71.6), P(-21, 71.6), b + 0.65, 0.6, 31); });
}
const sq2 = (a: number, b: number, c: number, d: number): V2[] => [P(a, b), P(c, b), P(c, d), P(a, d)];

/** The deck over the steps: a dark rippled mirror below, a rounded edge, columns, the garden and the tower on it. */
function ceiling(k: Kit) {
  const arc: V2[] = []; for (let a = -14; a >= -96; a -= 8) { const q = (a * Math.PI) / 180; arc.push([-10.45 + Math.sin(q) * 23.1, 62.35 + Math.cos(q) * 23.1]); }
  const o: V2[] = [LEFT0, LEFT1, RIGHT1, ...arc], ring = o.map((p) => P(...p)), R = rng(9);
  // (the mirror: a net of 2 m, each corner's normal a little out of true, so that the sun and the square swim in it)
  const inn = (s: number, t: number) => { let q = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][1] > t !== o[j][1] > t && s < ((o[j][0] - o[i][0]) * (t - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) q = !q; return q; };
  const N = new Map<string, V3>(), nr = (i: number, j: number): V3 => { const q = `${i},${j}`; let v = N.get(q); if (!v) { const a = (R() - 0.5) * 0.34, b = (R() - 0.5) * 0.5, l = Math.hypot(a, 1, b); N.set(q, (v = [a / l, -1 / l, b / l])); } return v; };
  const mir = { col: rgb(19, 20, 21), aux: [0, 0, 0] as V3 }, st = 2.6;
  k.cap('metal', ring, D0 + 0.05, L(18, 19, 20), true);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 28; j++) {
    const a = -56 + i * st, b = 38 + j * st; if (![[a, b], [a + st, b], [a, b + st], [a + st, b + st]].every(([s, t]) => inn(s, t))) continue;
    const p = [P3(a, D0, b), P3(a + st, D0, b), P3(a + st, D0, b + st), P3(a, D0, b + st)], n = [nr(i, j), nr(i + 1, j), nr(i + 1, j + 1), nr(i, j + 1)];
    k.tri('metal', p[0], p[1], p[2], mir, undefined, [n[0], n[1], n[2]]), k.tri('metal', p[0], p[2], p[3], mir, undefined, [n[0], n[2], n[3]]);
  }
  k.cap('stone', ring, D1, L(158, 155, 146, 0.9, 0.9));
  const edge = (a: V2, b: V2, rail = true) => {
    const f = new Face(k, P(...a), P(...b)), Q: V2[] = [[D0, 0], [D0 + 0.3, 0.62], [D0 + 0.85, 0.95], [D0 + 1.35, 0.9], [D0 + 1.8, 0.5], [D1 + 0.15, 0]];
    for (let i = 0; i + 1 < Q.length; i++) k.quad('metal', f.at(-0.3, Q[i][0], Q[i][1]), f.at(f.len + 0.3, Q[i][0], Q[i][1]), f.at(f.len + 0.3, Q[i + 1][0], Q[i + 1][1]), f.at(-0.3, Q[i + 1][0], Q[i + 1][1]), SKIN);
    if (rail) railing(k, [f.xz(0.3, -0.35), f.xz(f.len - 0.3, -0.35)], D1, 1.25);
  };
  edge(LEFT0, LEFT1), edge(LEFT1, RIGHT1), edge(RIGHT1, arc[0]);
  // the row along the steps and two on the square, leaning a little as the photographs show them
  for (const [s, t] of [...COLS, ...MORE]) {
    const p = P(s, t), y0 = Math.max(0, t < FOOT + 2 && s < -47 ? stepAt(t) * 0 : 0) + land(...p) - 0.3;
    k.tube('conc', p[0], p[1], 0.66, y0, D0, COL, 18), k.tube('metal', p[0], p[1], 0.9, D0 - 0.3, D0, L(70, 72, 73), 18);
    k.detail(() => k.tube('metal', p[0], p[1], 0.7, y0, y0 + 0.5, L(150, 152, 150), 18));
  }
  k.detail(() => {
    for (let j = 0; j < 7; j++) for (const s of [-46, -38, -31]) { const t = 44 + j * 9; if (inn(s, t) && inn(s + 1, t + 1)) { const p = P(s, t); k.box('lamp', p[0], D0 - 0.05, p[1], 0.28, 0.06, 0.28, 0.74, { col: rgb(255, 236, 206) }, true); } }
    for (const t of [52, 72, 92]) { const f = W(k, -46, t, -30, t); f.box('metal', 0, 16, D0 - 0.1, D0 - 0.01, -0.06, 0.06, SOOT, true); }
  });
  garden(k);
  tower(k);
}
function garden(k: Kit) {
  const box = L(140, 136, 126, 1.2, 0);
  for (const [a, b] of [[[-51.2, 44], [-43.6, 92]], [[-33.9, 50], [-30.4, 72]], [[-29.4, 76], [-20.6, 85.6]]] as [V2, V2][]) {
    const f = new Face(k, P(...a), P(...b)), n = Math.round(f.len / 3.1);
    f.box('stone', 0, f.len, D1, D1 + 0.55, -1.5, 0, box, true);
    k.detail(() => { f.rect('conc', 0, 0.01, 0, 0.01, 0, box); for (let i = 0; i < n; i++) { const p = f.xz((f.len * (i + 0.5)) / n, -0.75); if (i % 3 === 1) k.shrub(p[0], D1 + 0.5, p[1], 0.9, 60 + i); else tree(k, p[0], D1 + 0.5, p[1], 3 + ((i * 5) % 4) * 0.45, 70 + i, 1.15); } });
  }
  k.detail(() => {
    // parasols and tables where the deck widens, people along the rail
    for (const [s, t] of [[-41, 76], [-37, 80], [-42, 84], [-36, 72], [-40, 68]]) parasol(k, P(s, t), D1);
    people(k, [[...P(-38, 88), 0.8], [...P(-36.8, 88.4), 3.6], [...P(-42, 95), 1], [...P(-33, 92), 2.2], [...P(-30.5, 97), 0.7], [...P(-39, 62), 4], [...P(-40, 56), 1.4]], D1 + 0.02);
  });
}
/** A white parasol over a round table and two chairs. */
export function parasol(k: Kit, [x, z]: V2, y: number, r = 1.35, c = rgb(208, 207, 200)) {
  const n = 8, q = (i: number, e: number, h: number): V3 => [x + Math.cos((i / n) * 6.2832) * e, y + h, z + Math.sin((i / n) * 6.2832) * e], l = { col: c, aux: [0, 0, 0] as V3 };
  k.tube('metal', x, z, 0.035, y, y + 2.7, STEEL, 6);
  for (let i = 0; i < n; i++) k.tri('metal', q(i + 1, r, 2.2), q(i, r, 2.2), [x, y + 2.75, z], l), k.tri('metal', q(i, r, 2.19), q(i + 1, r, 2.19), [x, y + 2.7, z], { col: shade3(c, 0.7), aux: [0, 0, 0] });
  k.tube('metal', x, z, 0.38, y + 0.7, y + 0.74, L(70, 64, 58), 10);
  for (const a of [0.6, 3.7]) k.box('metal', x + Math.cos(a) * 0.75, y, z + Math.sin(a) * 0.75, 0.2, 0.45, 0.2, a, L(52, 48, 46));
}
/** The round concrete stair at the deck's corner, planted in rings, and the lattice beside it with a screen. */
function tower(k: Kit) {
  const [x, z] = P(-40.4, 104.2), g = land(x, z) - 0.3, c = L(190, 187, 177, 3, 2.6), seg = 24;
  for (const [y0, y1, r] of [[g, 5, 2.85], [5, 10.2, 2.7], [10.2, 15.6, 2.85], [15.6, 18, 2.5], [D1 - 0.4, 24, 2.35], [24, 29.6, 2.5]]) k.tube('conc', x, z, r, y0, y1, c, seg);
  k.tube('metal', x, z, 2, 29.6, 29.66, SOOT, 20);
  for (const [i, y] of [5, 10.2, 15.6, 21.6].entries()) {
    k.tube('conc', x, z, 3.1, y - 0.55, y, L(160, 155, 142), seg);
    k.detail(() => { for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.2832 + i; k.shrub(x + Math.cos(a) * 2.95, y - 0.2 - (j % 3) * 0.25, z + Math.sin(a) * 2.95, 0.26 + ((j * 7 + i) % 5) * 0.11, 700 + i * 20 + j); } });
  }
  k.detail(() => { const f = W(k, -42, 107, -38.8, 107); f.box('metal', 0.7, 2.5, g + 0.3, g + 2.6, -0.3, 0.06, L(96, 99, 102)); f.box('metal', 1.58, 1.62, g + 0.3, g + 2.6, 0.06, 0.08, DARK); });
  const q = W(k, -37.6, 105.4, -24.4, 105.2), w = q.len, white = L(204, 206, 203);
  for (let i = 0; i <= 5; i++) q.box('metal', (w * i) / 5 - 0.1, (w * i) / 5 + 0.1, i % 5 ? 8 : D0 - 10, D0, -0.24, 0, white, true);
  for (let y = 8; y < 17.5; y += 1.9) q.box('metal', 0, w, y, y + 0.18, -0.24, 0, white, true);
  poster(q, 'yongsan_deck', 4.1, w - 0.7, 8.8, 16.7, 0.35, { night: 0.6, frame: L(196, 198, 196) });
}

/** The moving stairs left of the steps: two lanes between steel cheeks under a roof of glass on steel arms. */
function moving(k: Kit) {
  const s0 = -53.6, s1 = -49.6, line: V2[] = [[78.6, 0], [75.2, 0], [60.2, 8.7], [57.2, 8.7]], b = (t: number) => (t > 75 ? land(...P(-51.5, 79)) : t < 60.5 ? YARD0 : land(...P(-51.5, 79)) + ((75.2 - t) / 15) * (YARD0 - land(...P(-51.5, 79)))), at = (s: number, h: number, t: number): V3 => { const p = P(s, t); return [p[0], h + b(t), p[1]]; }, dark = L(40, 42, 44, 0, 0.4);
  for (let i = 0; i < 3; i++) {
    const [t0, y0] = line[i], [t1, y1] = line[i + 1];
    for (const s of [s0, s0 + 1.95, s1 - 0.1]) for (const e of [1, -1]) { const w = s + (e > 0 ? 0.1 : 0), A = [at(w, y0 - 1.1, t0), at(w, y1 - 1.1, t1), at(w, y1 + 0.95, t1), at(w, y0 + 0.95, t0)]; if (e < 0) A.reverse(); k.quad('metal', A[0], A[1], A[2], A[3], L(150, 153, 153, 2.2, 0)); }
    for (const s of [s0 + 0.1, s0 + 2.05]) k.quad('metal', at(s, y0 + 0.05, t0), at(s + 1.8, y0 + 0.05, t0), at(s + 1.8, y1 + 0.05, t1), at(s, y1 + 0.05, t1), dark);
    k.quad('metal', at(s1, y0 - 1.1, t0), at(s0, y0 - 1.1, t0), at(s0, y1 - 1.1, t1), at(s1, y1 - 1.1, t1), L(120, 122, 122, 1.5, 1.5));
    k.detail(() => { for (const s of [s0 + 0.05, s0 + 1.9, s0 + 2.1, s1 - 0.05]) k.bar('metal', at(s, y0 + 1.02, t0), at(s, y1 + 1.02, t1), 0.1, 0.08, L(26, 27, 29)); });
  }
  const RY = (t: number) => (t > 76 ? 3.7 : t < 59 ? 12.9 : 3.7 + ((76 - t) / 17) * 9.2);
  for (let i = 0; i < 9; i++) {
    const t0 = 80.4 - i * 2.9, t1 = t0 - 2.9, [y0, y1] = [RY(t0), RY(t1)], g = { col: [1, 1, 1] as V3, aux: [0.28, 1.2, 0] as V3 };
    k.quad('pane', at(-54.3, y0, t0), at(-48.9, y0, t0), at(-48.9, y1, t1), at(-54.3, y1, t1), g), k.quad('pane', at(-54.3, y1, t1), at(-48.9, y1, t1), at(-48.9, y0, t0), at(-54.3, y0, t0), g);
    k.bar('metal', at(-54.3, y0, t0), at(-48.9, y0, t0), 0.14, 0.2, STEEL);
    k.detail(() => { for (const s of [-54.2, -51.6, -49]) k.bar('metal', at(s, y0, t0), at(s, y1, t1), 0.1, 0.14, STEEL); for (const s of [-54, -49.4]) if (i % 2 === 0) k.bar('metal', at(s, i > 1 && i < 8 ? Math.max(0, y0 - 4.2) : 0, t0), at(s, y0, t0), 0.13, 0.13, STEEL), k.bar('metal', at(s, y0 - 1, t0), at(s + (s < -52 ? 0.8 : -0.8), y0, t0), 0.07, 0.07, STEEL); });
  }
  // the landing at their head, back to the doors: a slab, a rail over the steps
  slab(k, 'stone', -53.6, 41.2, -49.6, 57.4, 8.7 + YARD0 - 0.9, 8.7 + YARD0 - 0.005, L(150, 148, 142, 1.2, 1.2)), railing(k, [P(-49.65, 57.2), P(-49.65, 41.4)], 8.7 + YARD0, 1.1);
  // riders, and a yellow board at the foot
  k.detail(() => { for (const [s, t] of [[-52.6, 72], [-52.6, 68.5], [-52.4, 64], [-50.6, 70.5], [-50.6, 65]]) { const p = P(s, t); guest(k, p[0], ((75.2 - t) / 15) * 8.7 + b(t) + 0.1, p[1], Math.atan2(-0.674, -0.7388) + (s > -51 ? Math.PI : 0), false, rgb(66, 72, 84), rgb(26, 22, 20), 0.4); }
    const f = W(k, -49.9, 79.4, -49.2, 79.4), y = b(79); f.box('metal', 0, 0.6, y, y + 1, -0.04, 0, L(186, 150, 54), true); });
}

/** The head of the steps: the golden ceiling, a wide screen over it, glass doors with the station's blue board, the glass link above. */
function doors(k: Kit) {
  const y = 8.7 + YARD0, f = W(k, -47.5, 36.9, -24.7, 36.9), w = f.len, gold = L(164, 122, 62, 1.1, 0);
  // the ceiling in strips, bent up to the square
  const q: V2[] = [[36.9, y + 4.3], [39, y + 4.5], [42, y + 5.3], [45, y + 6.6], [47.6, y + 8.4]];
  for (let i = 0; i + 1 < q.length; i++) k.quad('metal', P3(-47.5, q[i][1], q[i][0]), P3(-24.7, q[i][1], q[i][0]), P3(-24.7, q[i + 1][1], q[i + 1][0]), P3(-47.5, q[i + 1][1], q[i + 1][0]), gold);
  const s = W(k, -47.5, 47.7, -24.7, 47.7); s.box('metal', 0, w, y + 8.3, D0, -0.6, 0, L(30, 32, 36)), poster(s, 'yongsan_led', 2.2, w - 2.2, y + 8.5, y + 8.5 + 0.001 + (D0 - y - 8.7), 0.22, { night: 1, frame: L(24, 25, 27) });
  f.rect('metal', 0, w, y + 3.7, y + 4.4, 0.12, L(60, 62, 64));
  // what closes it in: a dark wall over the ceiling up to the link, stone at both sides of the landing
  W(k, -47.6, 36.8, -20.4, 36.8).rect('metal', 0, 27.2, y + 4.3, 22.6, 0, L(46, 48, 50, 2.4, 1.2));
  for (const q2 of [W(k, -47.6, 47.7, -47.6, 36.8), W(k, -24.6, 36.8, -24.6, 47.7), W(k, -24.6, 42, -20.4, 42)]) q2.rect('stone', 0, q2.len, 0, 22.6, 0, L(150, 148, 140, 2, 1.1));
  // (behind the moving stairs' head: the doors of the joyful station, mallin.ts)
  const jd = { u0: 2.6, u1: 5.6, y0: y + 0.01, y1: y + 2.85 }, jw = W(k, -55.6, 41.3, -47.6, 41.3); jw.wall('stone', 0, jw.len, y + 4, 22.6, [], L(150, 148, 140, 2, 1.1)), jw.wall('metal', 0, jw.len, 0, y + 4, [jd], L(86, 78, 69, 1.6, 0)), k.detail(() => { (['yongsan_i_fivef', 'yongsan_i_amor', 'yongsan_i_ninten', 'yongsan_i_plays'] as const).forEach((id, i) => jw.letters(id, 7, y + 2.4 - i * 0.34, 0.16, { col: [rgb(186, 70, 58), rgb(96, 156, 110), rgb(206, 200, 188), rgb(104, 140, 196)][i], d: 0.02, t: 0.03, day: 0.3, night: 1 })); jw.frame(jd, 0, 0.12, 0.12, DARK); jw.letters('yongsan_i_joy', 4.1, y + 3.2, 0.42, { col: rgb(222, 220, 214), d: 0.03, t: 0.06, day: 0.3, night: 1.1 }), jw.letters('yongsan_i_joyen', 4.1, y + 2.96, 0.16, { col: rgb(222, 220, 214), d: 0.03, t: 0.04, day: 0.3, night: 1 }); });
  f.box('metal', 7.4, 15.4, y + 2.95, y + 4.05, 0.1, 0.42, L(34, 72, 130), true);
  f.letters('yongsan_stn', 10.3, y + 3.36, 0.5, { col: rgb(230, 232, 232), d: 0.43, t: 0.03, day: 0.2, night: 1.1 }), f.letters('yongsan_stn_en', 10.3, y + 3.1, 0.16, { col: rgb(230, 232, 232), d: 0.43, t: 0.02, day: 0.2, night: 1.1 });
  f.letters('yongsan_exit', 13.6, y + 3.42, 0.24, { col: rgb(230, 232, 232), d: 0.43, t: 0.02, day: 0.2, night: 1.1 }), f.letters('yongsan_one', 14.8, y + 3.16, 0.62, { col: rgb(230, 232, 232), d: 0.43, t: 0.03, day: 0.2, night: 1.1 });
  k.detail(() => {
    // glass between the doors; the leaves stand open
    for (let i = 0; i < 8; i++) {
      const a = (w * i) / 8, b = a + w / 8, open = i % 2 === 1;
      f.box('metal', a - 0.06, a + 0.06, y, y + 3.7, -0.08, 0.1, L(96, 99, 102));
      if (!open) f.pane(a, b, y, y + 2.9, 0, 0.08, 1), f.box('metal', a, b, y, y + 0.12, -0.05, 0.05, STEEL), f.box('metal', a + 0.2, b - 0.2, y + 0.98, y + 1.02, 0.02, 0.06, STEEL);
      else for (const [u, v] of [[a + 0.06, a + 0.75], [b - 0.75, b - 0.06]]) f.pane(u, v, y, y + 2.9, -0.12, 0.1, 1), f.box('metal', u, v, y + 2.8, y + 2.9, -0.15, -0.09, STEEL), f.box('metal', u, v, y, y + 0.1, -0.15, -0.09, STEEL);
      f.pane(a, b, y + 2.95, y + 3.7, 0, 0.1, 1);
    }
    for (let i = 0; i < 9; i++) { const p = P3(-46 + i * 2.5, y + 4.75, 40.2); k.box('lamp', p[0], p[1], p[2], 0.1, 0.05, 0.1, 0, { col: rgb(255, 226, 180) }, true); const b0 = P3(-46 + i * 2.5, y + 5.2, 42.4), b1 = P3(-46 + i * 2.5, y + 7.2, 46.4); k.bar('metal', b0, b1, 0.07, 0.3, SOOT); }
  });
  // --- the glass link over it, storeys of blue glass between the left block and the drum, and on behind the drum to the right one: inside it
  // is the long hall of the upper floors (mallin.ts)
  const g = new Face(k, P(-53.9, 46.3), P(-24.2, 46.3)), W1 = g.len, top = 45, dr = { u0: 12.3, u1: 16.5, y0: 23.5, y1: 26.35 }, pane = (a: number, b: number, y0: number, y1: number, nv: number) => g.glass(a, b, y0, y1, 0, { nu: Math.max(1, Math.round((b - a) / 2.3)), nv, col: rgb(44, 84, 122), line: 0.035, use: 2, dark: false });
  g.box('metal', 0, W1, 22.6, 23.5, -0.6, 0.3, STEEL), pane(0, dr.u0, 23.5, 27.5, 1), pane(dr.u1, W1, 23.5, 27.5, 1), pane(dr.u0, dr.u1, dr.y1, 27.5, 1), k.detail(() => g.frame(dr, 0, 0.12, 0.14, DARK));
  for (const [y0, y1] of [[28.5, 32.5], [33.5, 38], [39, top]]) g.rect('metal', 0, W1, y0 - 1, y0, 0, L(178, 182, 184, 2.3, 0)), pane(0, W1, y0, y1, 1);
  g.box('metal', 0, W1, top, 46.1, -0.5, 0.2, STEEL);
  const e = L(170, 172, 170, 1.5, 1), low = L(70, 72, 74, 1.5, 1.5), back = W(k, 17.7, 38.3, -54, 38.3), gd = { u0: 61.8, u1: 69.6, y0: 23.5, y1: 26.35 };
  back.wall('metal', 0, back.len, 22.6, top, [gd], e), k.detail(() => back.frame(gd, 0, 0.14, 0.14, DARK, { u: [64.4, 67] }));
  W(k, 3.1, 46.3, 17.7, 46.3).rect('metal', 0, 14.6, 22.6, top, 0, e), W(k, 17.7, 46.3, 17.7, 38.3).rect('metal', 0, 8, 38.2, top, 0, e), W(k, -54, 38.3, -54, 46.3).rect('metal', 0, 8, 38.2, top, 0, e);
  k.cap('metal', [P(-54, 46.3), P(17.7, 46.3), P(17.7, 38.3), P(-54, 38.3)], top, L(126, 128, 122)), k.cap('metal', [P(-54, 46.3), P(-20.3, 46.3), P(-20.3, 38.3), P(-54, 38.3)], 22.6, low, true);
  W(k, -53.4, 46.35, -22.6, 46.35).rect('stone', 0, 30.8, D1 - 0.2, 22.6, 0, L(150, 148, 142, 1.5, 1.35));
  // the stair down from the garden's storey to the deck, its walls of glass
  const st = W(k, -41.6, 54.4, -37.4, 54.4), N = 21, rise = (23.5 - D1) / N, go = 6.6 / N; k.block('stone', [P(-41.6, 46.3), P(-37.4, 46.3), P(-37.4, 47.8), P(-41.6, 47.8)], D1, 23.5, L(108, 111, 107, 1.2, 1.2));
  for (let i = 0; i < N; i++) st.box('stone', 0, 4.2, D1 + i * rise, D1 + (i + 1) * rise, -6.65, -i * go, L(112, 114, 110, 1.2, 0));
  for (const u of [-0.1, 4.3]) k.detail(() => { const q = (d: number, h: number) => st.at(u, h, -d); for (const s of [0, 1]) { const A = [q(0, D1), q(6.6, 23.5), q(6.6, 24.5), q(0, D1 + 1)]; if (s) A.reverse(); k.quad('pane', A[0], A[1], A[2], A[3], { col: [1, 1, 1], aux: [0.12, 0.8, 0] }); } k.bar('metal', q(0, D1 + 1), q(6.6, 24.5), 0.07, 0.06, STEEL), k.bar('metal', q(6.6, 24.5), q(8.1, 24.5), 0.07, 0.06, STEEL); for (let i = 0; i <= 5; i++) { const d = (6.6 * i) / 5, h = D1 + ((23.5 - D1) * d) / 6.6; k.bar('metal', q(d, h), q(d, h + 1), 0.05, 0.05, STEEL); } });
  void bench;
}
const YARD0 = landAt(...P(-39.8, 36)) - landAt(...STN_ON);
