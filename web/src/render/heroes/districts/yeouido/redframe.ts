// The two towers with red columns outside their glass, the department store hung from red masts behind them,
// and the hotel at its far end.
import { rgb, shade, type Kit, type RGB, type V3 } from '../../kit';
import { cap3, DARK, door, L, lobby, Plan, roofKit, skin, STEEL } from './parts';

const RED = rgb(164, 36, 40), WHITE = rgb(206, 208, 208), SKY = rgb(112, 136, 156), PLANK = rgb(196, 200, 202);

interface Red {
  p: Plan;
  /** Glazed body: u, v, roof. */
  u: [number, number];
  v: [number, number];
  H: number;
  /** White shafts behind it: from u, to u, top; and how far back they go. */
  shafts: [number, number, number][];
  back: number;
  /** Plant storeys. */
  dark: number[];
  name?: string;
}
/** One tower. Its floors 4.6 m, with a pale band of 1.5; the corners cut back 4.8 m, a red column on each side of the cut. */
function redTower(k: Kit, t: Red) {
  const { p, H } = t, [u0, u1] = t.u, [v0, v1] = t.v, N = 4.8, C = 2.9, base = 10, fl = 4.6, col = SKY;
  const n = Math.floor((H - base) / fl), st = (H - base) / n, plant = t.dark.map((y) => Math.round((y - base) / st));
  // the outline: every glass wall as [from, to] with the right side out
  const w: [number, number, number, number, number][] = [
    [u1 - N, v0, u0 + N, v0, 1], [u0, v0 + N, u0, v1 - N, 1], [u1, v1 - N, u1, v0 + N, 1],
    [u0 + N, v0, u0 + N, v0 + N, 0], [u0 + N, v0 + N, u0, v0 + N, 0], [u1, v0 + N, u1 - N, v0 + N, 0], [u1 - N, v0 + N, u1 - N, v0, 0],
    [u0, v1 - N, u0 + N, v1 - N, 0], [u0 + N, v1 - N, u0 + N, v1, 0], [u1 - N, v1, u1 - N, v1 - N, 0], [u1 - N, v1 - N, u1, v1 - N, 0], [u0 + N, v1, u1 - N, v1, 1],
  ];
  for (const [a, b, c, d, main] of w) {
    const f = p.face(a, b, c, d), nu = Math.max(1, Math.round(f.len / 1.5)), rear = b === v1 && d === v1;
    const y0 = rear ? Math.min(...t.shafts.map((s) => s[2])) - 4 : base;
    skin(k, f.at(0, y0, 0), f.at(f.len, y0, 0), f.at(f.len, H, 0), f.at(0, H, 0), nu, Math.round((H - y0) / st), { col, line: 0.035 }, f.len / nu, st);
    for (let i = 0; i <= n; i++) {
      const y = base + i * st;
      if (y < y0 - 0.1) continue;
      if (plant.includes(i) && main) {
        f.rect('metal', 0, f.len, y, y + st, 0.06, L(rgb(62, 64, 68), 0, 0.32));
        continue;
      }
      const h = i === n ? 1.2 : 1.45, e = main ? 0.16 : 0.08;
      f.rect('metal', 0, f.len, y - 0.5, y - 0.5 + h, e, L(PLANK, main ? 3 : 0, 0));
      k.quad('metal', f.at(0, y - 0.5, 0), f.at(f.len, y - 0.5, 0), f.at(f.len, y - 0.5, e), f.at(0, y - 0.5, e), L(shade(PLANK, 0.7)));
      if (main) k.quad('metal', f.at(0, y - 0.5 + h, e), f.at(f.len, y - 0.5 + h, e), f.at(f.len, y - 0.5 + h, 0), f.at(0, y - 0.5 + h, 0), L(PLANK));
    }
    if (rear) continue;
    if (main) {
      lobby(f, 0.2, f.len - 0.2, 0.05, base - 0.5, { d: -1.4, deep: 8, open: true, wall: rgb(188, 186, 180), pane: 3, bars: [4.6, 7], doors: [f.len / 2 - 6, f.len / 2, f.len / 2 + 6], col: STEEL });
      f.k.quad('metal', f.at(0, base - 0.5, -1.4), f.at(f.len, base - 0.5, -1.4), f.at(f.len, base - 0.5, 0), f.at(0, base - 0.5, 0), L(shade(PLANK, 0.75)));
    } else f.glass(0, f.len, 0.05, base - 0.5, 0, { nu: 3, nv: 3, col, use: 3 });
  }
  // columns: a flange, a web set back between two edges
  const top = H + 3.2;
  const column = (u: number, v: number, du: number, dv: number) => {
    // (du, dv): the way it faces
    const f = du ? p.face(u, v - (C / 2) * du, u, v + (C / 2) * du) : p.face(u + (C / 2) * dv, v, u - (C / 2) * dv, v);
    const g = f.n[0] * (du * p.t[0] - dv * p.t[1]) + f.n[1] * (du * p.t[1] + dv * p.t[0]) > 0 ? f : du ? p.face(u, v + (C / 2) * du, u, v - (C / 2) * du) : p.face(u - (C / 2) * dv, v, u + (C / 2) * dv, v);
    g.box('metal', 0, 0.75, 0, top, -0.5, 1.5, L(RED, 0, st));
    g.box('metal', C - 0.75, C, 0, top, -0.5, 1.5, L(RED, 0, st));
    g.rect('metal', 0.75, C - 0.75, 0, top, 0.9, L(shade(RED, 0.72), 0, st));
    k.quad('metal', g.at(0, top, 1.5), g.at(C, top, 1.5), g.at(C, top, -0.5), g.at(0, top, -0.5), L(RED));
  };
  const ends = [...t.dark.map((y) => base + Math.round((y - base) / st) * st + 0.6), H + 1.2];
  for (const s of [0, 1]) {
    const u = s ? u1 : u0, q = s ? 1 : -1;
    column(u - q * (N + C / 2 - 0.4), v0, 0, -1);
    column(u, v0 + N + C / 2 - 0.4, q, 0);
    column(u, v1 - N - C / 2 + 0.4, q, 0);
    // ties across the cut corners at the plant storeys and the head
    for (const y of ends) {
      k.bar('metal', p.p(u - q * (N + 0.6), y, v0 - 0.4), p.p(u + q * 0.4, y, v0 + N + 0.6), 1.5, 2.6, L(RED));
      k.bar('metal', p.p(u + q * 0.3, y, v1 - N - 1), p.p(u - q * N, y, v1 - 0.4), 1.5, 2.6, L(RED));
    }
    column(u - q * (N + C / 2 - 0.4), v1, 0, 1);
  }
  // the roof, a parapet of glass, the landing deck
  k.cap('metal', [p.xz(u0 + N, v0), p.xz(u1 - N, v0), p.xz(u1 - N, v0 + N), p.xz(u1, v0 + N), p.xz(u1, v1 - N), p.xz(u1 - N, v1 - N), p.xz(u1 - N, v1), p.xz(u0 + N, v1), p.xz(u0 + N, v1 - N), p.xz(u0, v1 - N), p.xz(u0, v0 + N), p.xz(u0 + N, v0 + N)], H - 0.2, L(rgb(120, 122, 122), 2, 2));
  roofKit(p, u0 + 8, u1 - 8, v0 + 6, v0 + 22, H - 0.2, H);
  const cu = (u0 + u1) / 2 + (t.shafts[0][2] > t.shafts[2][2] ? 9 : -9), cv = v1 - 13;
  k.block('metal', p.rect(cu - 11, cu + 11, cv - 11, cv + 11), H + 8, H + 8.8, L(rgb(58, 60, 62), 1.5, 0));
  for (const a of [-8, 8]) for (const b of [-8, 8]) k.bar('metal', p.p(cu + a, H - 0.2, cv + b), p.p(cu + a, H + 8, cv + b), 0.5, 0.5, L(STEEL));
  k.detail(() => {
    for (const s of [-1, 1]) {
      k.bar('metal', p.p(cu - 8, H, cv + 8 * s), p.p(cu + 8, H + 8, cv + 8 * s), 0.25, 0.25, L(STEEL));
      k.bar('metal', p.p(cu + 8 * s, H, cv + 8), p.p(cu + 8 * s, H + 8, cv - 8), 0.25, 0.25, L(STEEL));
    }
  });
  if (t.name) p.face(u1 - N, v0, u0 + N, v0).letters(t.name, (u1 - u0) / 2 - N, H - 4.3, 3.4, { col: rgb(214, 214, 210), d: 0.3, t: 0.3, day: 0, night: 1.6 });

  // the white shafts: two ribs and a slot of windows between them, wherever they are seen
  const V = v1 + 0.3;
  t.shafts.forEach(([a, b, h], i) => {
    const s = L(WHITE, 1.5, st / 3), m = (a + b) / 2, sl = (b - a) * 0.15, bk = t.back - (i === 1 ? 0 : 2.2);
    k.block('metal', p.rect(a, m - sl, V - 6, bk), 0, h, s);
    k.block('metal', p.rect(m + sl, b, V - 6, bk), 0, h, s);
    k.block('metal', p.rect(m - sl, m + sl, V - 6, bk - 1.6), 0, h - 1.4, L(shade(WHITE, 0.85)));
    const f = p.face(m - sl, bk - 1.55, m + sl, bk - 1.55), nf = Math.floor((h - 6) / st);
    skin(k, f.at(0, 5, 0), f.at(f.len, 5, 0), f.at(f.len, 5 + nf * st, 0), f.at(0, 5 + nf * st, 0), 3, nf, { col: SKY, line: 0.06 }, f.len / 3, st);
    for (let j = 0; j <= nf; j++) f.rect('metal', 0, f.len, 5 + j * st - 0.5, 5 + j * st + 0.7, 0.05, L(PLANK));
    // a door at the foot, and slots down the free flank
    f.k.detail(() => door(p.face(m - sl, bk - 1.5, m + sl, bk - 1.5), sl, 0, 0.02, 1.9, 2.5));
    if (i !== 1) {
      const g = i ? p.face(b, bk, b, V) : p.face(a, V, a, bk), out = (i ? 1 : -1) * (g.n[0] * p.t[0] + g.n[1] * p.t[1]) > 0 ? g : i ? p.face(b, V, b, bk) : p.face(a, bk, a, V), c = out.len / 2;
      skin(k, out.at(c - 1.1, 14, 0.05), out.at(c + 1.1, 14, 0.05), out.at(c + 1.1, h - 6, 0.05), out.at(c - 1.1, h - 6, 0.05), 2, Math.round((h - 20) / st), { col: SKY, line: 0.09 }, 1.1, st);
    }
  });
}

/** The taller: 318 m to the head of its middle shaft, glass to 298. */
export function redA(k: Kit) {
  redTower(k, { p: new Plan(k, [109.95, 3374.2], [152.65, 3340.5]), u: [1.4, 53], v: [1.6, 52], H: 298, back: 74, shafts: [[0.5, 14, 263], [14, 30, 318], [30, 44, 207]], dark: [85, 173, 267], name: 'yeouido_maru' });
}
/** The lower, its shafts the other way round: 246 m, glass to 231. */
export function redB(k: Kit) {
  redTower(k, { p: new Plan(k, [165.7, 3330.2], [211.5, 3297]), u: [3, 52.6], v: [8.4, 51], H: 231, back: 65.5, shafts: [[10, 22.5, 203], [22.5, 37.5, 246], [37.5, 50.5, 143]], dark: [86, 175] });
}

/** A red boat of a truss from the hall's edge out over the street and up; ropes from its tip to an arm at the pavement. */
function boat(k: Kit, p: Plan, v: number, inn: number, out: number, y: number) {
  const s = Math.sign(out - inn), c = L(RED), N = 7, L0 = Math.abs(out - inn);
  const top = (i: number, e: number): V3 => p.p(inn + ((out - inn) * i) / N, y + 3 + (9.5 * i) / N, v + e * 2.1 * Math.sin((Math.PI * (i + 0.12)) / (N + 0.24)));
  const low = (i: number): V3 => p.p(inn + ((out - inn) * i) / N, y + 3 + (9.5 * i) / N - 4.6 * Math.sin((Math.PI * i) / N), v);
  for (let i = 0; i < N; i++) {
    k.bar('metal', top(i, -1), top(i + 1, -1), 0.55, 0.55, c), k.bar('metal', top(i, 1), top(i + 1, 1), 0.55, 0.55, c), k.bar('metal', low(i), low(i + 1), 0.7, 0.7, c);
    if (i) k.detail(() => {
      k.bar('metal', top(i, -1), low(i), 0.28, 0.28, c), k.bar('metal', top(i, 1), low(i), 0.28, 0.28, c);
      k.bar('metal', low(i), top(i + 1, 1), 0.24, 0.24, c), k.bar('metal', low(i), top(i + 1, -1), 0.24, 0.24, c), k.bar('metal', top(i, -1), top(i, 1), 0.24, 0.24, c);
    });
  }
  // its foot on the roof, the ropes, the arm they pull on
  k.bar('metal', p.p(inn + s * L0 * 0.62, y - 1, v), low(Math.round(N * 0.62)), 0.9, 0.9, c);
  const arm = p.p(out + s * 0.6, 7.4, v), rope = L(rgb(196, 112, 92));
  for (const e of [-0.45, 0.45]) k.bar('metal', top(N, 0), [arm[0] + p.t[1] * -e, arm[1], arm[2] + p.t[0] * e], 0.11, 0.11, rope), k.bar('metal', p.p(out - s * 2.4, y + 9.4, v + e * 3), [arm[0], arm[1], arm[2]], 0.11, 0.11, rope);
  for (const e of [-1.5, 1.5]) k.bar('metal', p.p(out - s * 2.6, 0.2, v + e), arm, 0.5, 0.5, c), k.bar('metal', p.p(out - s * 4.4, 8.6, v + e), arm, 0.5, 0.5, c);
  k.bar('metal', arm, p.p(out + s * 0.6, 0.1, v), 0.36, 0.36, c);
}

/**
 * The store: 109 x 146 m, 39 m high (its front on the avenue is 3.7 times as long as high on a level photograph; the
 * map has 27). Pavement glass to 7 m, a louvred screen to 22.5, glass to 30, a grey box over it all.
 */
export function store(k: Kit) {
  const p = new Plan(k, [187.65, 3459.25], [262, 3400.5]), H = 39, U0 = 1, U1 = 108.4, V0 = -15.5, V1 = 125.6, conc = rgb(158, 158, 156), grey = rgb(142, 146, 150);
  const piers = [2, 38, 73, 108];
  const G = rgb(112, 128, 126), scr = [rgb(86, 122, 108), rgb(116, 140, 120), rgb(78, 104, 114), rgb(158, 134, 86)];
  const side = (f: ReturnType<Plan['face']>, at: number[]) => {
    const l = f.len;
    f.k.quad('metal', f.at(0, 7, -1.2), f.at(l, 7, -1.2), f.at(l, 7, 1), f.at(0, 7, 1), L(rgb(150, 150, 148)));
    // shops at the pavement
    lobby(f, 0.3, l - 0.3, 0.05, 6.9, { d: -1.2, deep: 7, open: true, wall: rgb(206, 180, 132), pane: 2.4, bars: [4.6], doors: Array.from({ length: Math.round(l / 24) }, (_, i) => 12 + i * 24) });
    // the screen: a picture of hills in woven slats, laid over glass
    f.rect('metal', 0, l, 7, 22.5, 0.15, L(rgb(96, 104, 104), 0, 0.5));
    f.glass(0, l, 22.5, 30, -0.5, { nu: Math.round(l / 1.5), nv: 2, col: G, line: 0.05, use: 3 });
    f.box('metal', 0, l, 22.3, 22.9, -0.5, 1.1, L(grey));
    f.box('metal', 0, l, 29.8, H, -0.6, 1.2, L(rgb(118, 122, 126), 3, 3.1));
    f.box('metal', 0, l, 31.6, 34.8, 1.2, 1.25, L(rgb(84, 88, 92), 0, 0.4));
    const hill = (x: number, a: number) => 14 + 4.2 * Math.sin(x * 0.075 + a * 2.1) + 1.8 * Math.sin(x * 0.19 + a * 4.7);
    const m = 20, h = 15.4 / m, bay = 3;
    for (let j = 0; j < m; j++) {
      const y = 7 + j * h;
      // (every slat a shelf that catches light; runs of one colour in one piece)
      let from = 0, last = -1;
      const n = Math.round(l / bay);
      for (let i = 0; i <= n; i++) {
        const x = (i * l) / n, q = i === n ? -2 : y > hill(x, 0) + 3 ? 0 : y > hill(x + 40, 1) ? 1 : y > hill(x + 90, 2) - 4 ? 2 : (Math.floor(i / 5) * 7) % 3 ? 1 : 3;
        if (q !== last) {
          if (last >= 0) k.quad('face', f.at(from, y + 0.04, 0.95), f.at(x, y + 0.04, 0.95), f.at(x, y + h * 0.78, 0.55), f.at(from, y + h * 0.78, 0.55), { col: scr[last], aux: [0, 0.16, 0] });
          from = x, last = q;
        }
      }
    }
    // concrete piers between the bays, a glass lift box at each head
    for (const v of at) {
      f.box('conc', v - 3, v + 3, 0, 33, -0.6, 1.9, L(conc, 3, 3));
      f.glass(v - 2, v + 2, 25, H - 1, 2.6, { nu: 3, nv: 5, col: rgb(96, 128, 134), line: 0.08, use: 3 });
      f.box('metal', v - 2.2, v + 2.2, H - 1, H + 0.6, 0.8, 2.8, L(DARK)), f.box('metal', v - 2.2, v + 2.2, 24.3, 25, 0.8, 2.8, L(DARK));
      f.box('metal', v - 2.2, v - 2, 25, H - 1, 0.8, 2.7, L(DARK)), f.box('metal', v + 2, v + 2.2, 25, H - 1, 0.8, 2.7, L(DARK));
    }
  };
  const A = p.face(U0, V0, U0, V1), B = p.face(U1, V1, U1, V0);
  side(A.n[0] * p.t[0] + A.n[1] * p.t[1] < 0 ? A : p.face(U0, V1, U0, V0), piers.map((v) => (A.n[0] * p.t[0] + A.n[1] * p.t[1] < 0 ? v - V0 : V1 - v)));
  side(B.n[0] * p.t[0] + B.n[1] * p.t[1] > 0 ? B : p.face(U1, V0, U1, V1), piers.map((v) => (B.n[0] * p.t[0] + B.n[1] * p.t[1] > 0 ? V1 - v : v - V0)));
  side(p.face(U0, V1, U1, V1), []);
  side(p.face(U1, V0, U0, V0), []);
  // the name on both street fronts and over the end by the station
  for (const f of [A, B]) {
    const s = f === A ? -1 : 1, g = (f.n[0] * p.t[0] + f.n[1] * p.t[1]) * s > 0 ? f : f === A ? p.face(U0, V1, U0, V0) : p.face(U1, V0, U1, V1);
    g.letters('yeouido_store', g.len / 2, 35.2, 3.2, { col: rgb(214, 212, 206), d: 1.3, t: 0.3, day: 0, night: 1.6, track: 0.05 });
  }
  p.face(U0, V1, U1, V1).letters('yeouido_store', 28, 35.2, 3, { col: rgb(214, 212, 206), d: 1.3, t: 0.3, day: 0, night: 1.6, track: 0.05 });

  // the roof: wings of solar panels, a planted hall in three bays with a light in the middle of each, glass between
  k.cap('conc', p.rect(U0, U1, V0, V1), H, L(rgb(132, 132, 128), 3, 3));
  const h0 = 29, h1 = 80;
  k.block('glass', p.rect(h0 - 3.4, h1 + 3.4, V0 + 6, V1 - 12), H, H + 2.2, { col: rgb(120, 132, 134), aux: [-0.04, 0.05, 3] });
  for (let i = 0; i < 3; i++) {
    const a = V0 + 8 + i * 40, b = a + 37, R = p.rect(h0, h1, a, b), q = p.rect((h0 + h1) / 2 - 5, (h0 + h1) / 2 + 5, (a + b) / 2 - 5, (a + b) / 2 + 5), y = H + 2.4, t = y + 2.4;
    for (let j = 0; j < 4; j++) {
      const r0 = R[j], r1 = R[(j + 1) % 4], s0 = q[j], s1 = q[(j + 1) % 4];
      cap3(k, 'conc', [[r0[0], y, r0[1]], [r1[0], y, r1[1]], [s1[0], t, s1[1]], [s0[0], t, s0[1]]], [0, 1, 0], L(rgb(98, 88, 66), 1.7, 0));
      k.bar('metal', [r0[0], y + 0.2, r0[1]], [s0[0], t + 0.2, s0[1]], 1.3, 0.4, L(rgb(196, 198, 196)));
    }
    k.block('glass', q, t - 0.2, t + 1.8, { col: rgb(150, 164, 166), aux: [-0.05, 0.05, 3] });
  }
  k.detail(() => {
    for (const s of [0, 1]) for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) {
      const v = V0 + 8 + i * 12, u = s ? U1 - 6.5 - j * 10 : U0 + 6.5 + j * 10;
      const c: V3[] = [p.p(u - 4.4, H + 1, v), p.p(u + 4.4, H + 1, v), p.p(u + 4.4, H + 1.5, v + 9), p.p(u - 4.4, H + 1.5, v + 9)];
      cap3(k, 'metal', c, [0, 1, 0], L(rgb(54, 66, 92), 1.1, 0));
    }
    for (const v of [V0 + 3, V1 - 7]) for (const u of [34, 48, 62, 76]) k.box('metal', ...p.p(u, H, v), 3.2, 2.6, 1.8, p.yaw, L(rgb(170, 172, 170), 0.8, 0));
  });
  yellowRoof(k, p);
  for (const v of piers) boat(k, p, v, h0 - 3, U0 - 3.4, H), boat(k, p, v, h1 + 3, U1 + 3.4, H);
}

/** The hotel: 98 m of green glass in five bays of red posts, white slabs to 111 m at both ends, a landing deck on top. */
export function redHotel(k: Kit) {
  const p = new Plan(k, [286.5, 3546.65], [336.65, 3508.7]), u0 = -4.2, u1 = 47.2, V: [number, number] = [2.5, 32], H = 98, fl = 3.4, g = rgb(74, 98, 96), white = rgb(204, 205, 204);
  for (const f of [p.face(u0, V[1], u1, V[1]), p.face(u1, V[0], u0, V[0])]) {
    const l = f.len, n = Math.round((H - 28.6) / fl), st = (H - 28.6) / n, bay = l / 5;
    lobby(f, 0.2, l - 0.2, 0.05, 9.6, { d: -2.6, deep: 9, wall: rgb(150, 122, 92), pane: 2, bars: [5.2], doors: [l / 2 - 5, l / 2, l / 2 + 5] });
    k.quad('metal', f.at(0, 9.6, -2.6), f.at(l, 9.6, -2.6), f.at(l, 9.6, 0), f.at(0, 9.6, 0), L(shade(white, 0.8)));
    f.glass(0, l, 10.4, 21.6, -0.1, { nu: 35, nv: 4, col: rgb(104, 128, 134), use: 3 });
    f.rect('metal', 0, l, 22.4, 28, -0.1, L(rgb(110, 114, 110), 0, 0.35));
    for (const y of [9.6, 15.6, 21.6, 28]) f.box('metal', 0, l, y, y + 0.75, -0.1, 0.35, L(white));
    f.glass(0, l, 28.7, H, 0, { nu: 35, nv: n, col: g, line: 0.05, use: 1 });
    for (let i = 1; i < n; i++) f.rect('metal', 0, l, 28.7 + i * st - 0.28, 28.7 + i * st + 0.28, 0.07, L(rgb(120, 132, 128)));
    k.detail(() => {
      for (let i = 0; i < 5; i++) for (let j = 1; j < 7; j++) f.box('metal', i * bay + (j * bay) / 7 - 0.05, i * bay + (j * bay) / 7 + 0.05, 28.7, H, 0, 0.16, L(rgb(132, 142, 138)));
    });
    for (let i = 0; i <= 5; i++) {
      const u = Math.min(l - 0.5, Math.max(0.5, i * bay));
      f.box('metal', u - 0.5, u + 0.5, 9.4, H + 0.6, 0, 1.25, L(RED, 0, st));
      // (the feet lean back to the wall)
      k.bar('metal', f.at(u, 9.6, 0.7), f.at(u, 0, i % 5 ? -1.2 : 0.7), 1.0, 1.1, L(RED));
    }
    // red slats leaning over the top floors
    k.quad('metal', f.at(0, H - 4, 1.9), f.at(l, H - 4, 1.9), f.at(l, H + 1.4, -1.8), f.at(0, H + 1.4, -1.8), L(rgb(132, 46, 46), 0, 0.5));
    k.quad('metal', f.at(l, H - 4, 1.86), f.at(0, H - 4, 1.86), f.at(0, H + 1.4, -1.84), f.at(l, H + 1.4, -1.84), L(rgb(90, 40, 40)));
  }
  // the glass canopy over the drive
  const f = p.face(u0, V[1], u1, V[1]), l = f.len;
  for (let i = 0; i < 5; i++) {
    const a = i * (l / 5) + 0.3, b = a + l / 5 - 0.6;
    k.quad('pane', f.at(a, 5.7, 1.3), f.at(b, 5.7, 1.3), f.at(b, 6.5, 6.5), f.at(a, 6.5, 6.5), { col: [1, 1, 1], aux: [0.35, 1.5, 0] });
    for (const u of [a, b]) k.bar('metal', f.at(u, 5.6, 0.9), f.at(u, 6.5, 6.6), 0.16, 0.34, L(white));
    k.bar('metal', f.at(a, 6.5, 6.55), f.at(b, 6.5, 6.55), 0.16, 0.3, L(white));
  }
  f.letters('yeouido_redhotel', l / 2, 6.75, 0.8, { col: rgb(206, 200, 186), d: 6.7, t: 0.08, day: 0.05, night: 1.6 });
  // end slabs, each split by a slot; joints of big panels
  for (const [a, b] of [[-10.6, u0], [u1, 53.5]]) {
    k.block('metal', p.rect(a, b, 8, 19), 0, 111, L(white, 1.6, 3.4));
    k.block('metal', p.rect(a, b, 22, 33.8), 0, 108, L(white, 1.6, 3.4));
    k.block('metal', p.rect(a + 1, b - 1, 19, 22), 0, 106, L(rgb(120, 126, 128), 0, 3.4));
    const o = a < 0 ? p.face(a + 0.9, 19, a + 0.9, 22) : p.face(b - 0.9, 22, b - 0.9, 19), e = (o.n[0] * p.t[0] + o.n[1] * p.t[1]) * (a < 0 ? -1 : 1) > 0 ? o : a < 0 ? p.face(a + 0.9, 22, a + 0.9, 19) : p.face(b - 0.9, 19, b - 0.9, 22);
    e.glass(0.1, 2.9, 4, 104, 0.03, { nu: 2, nv: 29, col: g, line: 0.06, use: 1 });
    // on the long sides a slot too, as the photograph from the drive shows
    const s = p.face(a, 33.8, b, 33.8);
    s.rect('metal', 3.1, 3.5, 10, 107, 0.03, L(rgb(92, 98, 100), 0, 3.4));
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) k.quad('metal', ...(s > 0 ? [p.p(u, 0, V[1]), p.p(u, 0, V[0]), p.p(u, H, V[0]), p.p(u, H, V[1])] : [p.p(u, 0, V[0]), p.p(u, 0, V[1]), p.p(u, H, V[1]), p.p(u, H, V[0])]) as [V3, V3, V3, V3], L(white, 1.6, 3.4));
  k.cap('conc', p.rect(u0, u1, V[0], V[1]), H, L(rgb(128, 128, 124), 2, 2));
  roofKit(p, u0 + 3, u1 - 3, V[0] + 3, V[1] - 3, H, 21);
  const c = p.xz(24, 17);
  k.tube('metal', c[0], c[1], 11, H + 7.6, H + 8.3, L(rgb(150, 154, 154)), 28);
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 11 * Math.cos((i / 28) * 6.2832), c[1] + 11 * Math.sin((i / 28) * 6.2832)] as [number, number]), H + 8.3, L(rgb(104, 108, 108)));
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 11 * Math.cos((i / 28) * 6.2832), c[1] + 11 * Math.sin((i / 28) * 6.2832)] as [number, number]), H + 7.6, L(RED), true);
  for (let i = 0; i < 6; i++) k.bar('metal', [c[0] + 6 * Math.cos(i * 1.047), H, c[1] + 6 * Math.sin(i * 1.047)], [c[0] + 8 * Math.cos(i * 1.047), H + 7.7, c[1] + 8 * Math.sin(i * 1.047)], 0.4, 0.4, L(STEEL));
}

/** The yellow roof on two trees of struts between the towers, before the way into the store. */
function yellowRoof(k: Kit, q: Plan) {
  const o = q.xz(44, -23), e = q.xz(60, -23), p = new Plan(k, o, e), Y = rgb(204, 156, 44), y = 9, c = L(Y);
  const u0 = -6, u1 = 26, v0 = -6, v1 = 8;
  for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]]) k.bar('metal', p.p(a[0], y, a[1]), p.p(b[0], y, b[1]), 0.4, 0.8, c);
  for (let i = 0; i < 40; i++) k.bar('metal', p.p(u0 + ((i + 0.5) * 32) / 40, y - 0.1, v0), p.p(u0 + ((i + 0.5) * 32) / 40, y - 0.1, v1), 0.42, 0.12, L(rgb(196, 160, 104)));
  for (const u of [5, 15]) {
    k.tube('metal', ...p.xz(u, 1), 0.42, 0, 3.4, L(rgb(52, 84, 120)), 14);
    for (const [a, b] of [[-9, -6], [-9, 6], [9, -6], [9, 6], [0, -6], [0, 6]]) k.bar('metal', p.p(u, 3.3, 1), p.p(Math.max(u0, Math.min(u1, u + a)), y - 0.3, 1 + b), 0.3, 0.3, c);
  }
}
