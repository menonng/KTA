// The two towers with red columns outside their glass and the hotel at the far end of the department store (store*.ts).
import { rgb, shade, type Face, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { guest } from '../../indoors';
import { cap3, DARK, door, L, Plan, roofKit, skin, STEEL } from './parts';
import { HOTEL_A, HOTEL_B } from './storeplan';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, ribs } from './street';

const RED = rgb(142, 32, 36), WHITE = rgb(206, 208, 208), SKY = rgb(112, 136, 156), PLANK = rgb(196, 200, 202);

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
  seed: number;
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
    k.detail(() => {
      // a bar in every joint of the glass; the tower's braces, seen dimly through it between the bands
      ribs(k, f.at(0, y0, 0), f.at(f.len, y0, 0), f.at(f.len, H, 0), f.at(0, H, 0), nu, 1, { up: [0.06, main ? 0.11 : 0.07], l: L(rgb(150, 158, 164)) });
      if (!main || rear) return;
      for (let q = base; q + 9 * st < H; q += 9 * st) for (const e of [-1, 1]) {
        const A = f.len / 2 + e * f.len * 0.3, B = f.len / 2 + e * 0.5, t = L(rgb(126, 122, 140));
        k.quad('metal', f.at(A - 0.55, q, 0.025), f.at(A + 0.55, q, 0.025), f.at(B + 0.55, q + 9 * st, 0.025), f.at(B - 0.55, q + 9 * st, 0.025), t);
      }
      // blades before the plant storeys
      for (const i of plant) for (let y = base + i * st + 0.2; y < base + (i + 1) * st - 0.5; y += 0.42) f.box('metal', 0, f.len, y, y + 0.1, 0.06, 0.24, L(rgb(96, 88, 80)));
    });
    if (rear) continue;
    if (main) {
const front = c < a, m = f.len / 2, ends: [boolean, boolean] = front ? [true, true] : a === u0 ? [true, false] : [false, true];
      hall(f, 0.2, f.len - 0.2, 0.05, base - 0.5, { d: -1.4, deep: 8, open: ends, floor: rgb(168, 162, 152), wall: rgb(150, 138, 122), ceil: rgb(178, 172, 162), lights: 'lines', col: rgb(120, 126, 130), pane: 3, bars: [4.6, 7], turn: front ? [m - 3.6, m + 3.6] : [m - 1.4], doors: front ? [m] : [m + 1.5], seed: t.seed + (front ? 0 : a === u0 ? 1 : 2), people: front ? 7 : 3, desk: front ? m + 5 : NaN, lifts: front ? 4 : 0, gates: front ? 6 : 0, seats: front ? [m - 15] : [m - 9, m + 10], screen: front ? ['maru_screen', m + 12] : undefined, mirror: 1.25 });
      canopy(f, m - (front ? 7 : 3.6), m + (front ? 7 : 3.6), 3.5, front ? 2.7 : 3.2, rgb(150, 154, 156), { d: -1.3, ties: front ? 5 : 3 });
      k.detail(() => {
        // fins of glass that hold the tall panes, a heater's grille at their foot, cameras, light down the columns
        for (let u = 3.2; u < f.len - 2; u += 3) if (Math.abs(u - m) > (front ? 7 : 3.6)) f.box('metal', u - 0.03, u + 0.03, 0.1, base - 0.6, -1.9, -1.5, L(rgb(132, 148, 152)));
        f.box('metal', 0.3, f.len - 0.3, 0.02, 0.06, -1.3, -1.05, L(rgb(70, 72, 74), 0, 0.06));
        camera(f, m - 5, 8.7, -0.9), camera(f, m + 5, 8.7, -0.9);
        for (let u = 1.5; u < f.len; u += 3) f.box('lamp', u - 0.35, u + 0.35, base - 0.56, base - 0.52, -0.75, -0.6, L(rgb(255, 238, 210)), true);
      });
      f.k.quad('metal', f.at(0, base - 0.5, -1.4), f.at(f.len, base - 0.5, -1.4), f.at(f.len, base - 0.5, 0), f.at(0, base - 0.5, 0), L(shade(PLANK, 0.75)));
    } else {
      // (the cut corners let one see right through the two halls)
      f.pane(0, f.len, 0.05, base - 0.5, 0, 0.1, 1.25);
      k.detail(() => { for (let i = 0; i <= 3; i++) f.box('metal', Math.max(0, (i * f.len) / 3 - 0.04), Math.min(f.len, (i * f.len) / 3 + 0.04), 0, base - 0.5, -0.08, 0.06, L(rgb(120, 126, 130))); for (const y of [0.06, 2.7, 4.6, 7, base - 0.55]) f.box('metal', 0, f.len, y - 0.05, y + 0.05, -0.08, 0.06, L(rgb(120, 126, 130))); });
    }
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
    // the plates of the column are bolted every storey; its foot stands on a pad of dark stone, lit from the ground
    k.detail(() => {
      for (let y = base; y < top - 1; y += st) for (const a of [0, C - 0.75]) g.box('metal', a - 0.03, a + 0.78, y - 0.1, y + 0.1, 1.5, 1.54, L(shade(RED, 0.82)));
      g.box('stone', -0.15, C + 0.15, 0, 0.16, -0.5, 1.7, L(rgb(70, 68, 68), 1, 0));
      g.wash(0, C, 0.3, 12, 1.56, rgb(150, 52, 44));
    });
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
  k.detail(() => {
    // rails round the roof, the paint of the landing deck and its net, two cranes for the cleaners
    for (const [a, b, c, d] of w) { const f = p.face(a, b, c, d); for (const y of [0.55, 1.1]) f.box('metal', 0, f.len, H + y - 0.03, H + y + 0.03, -0.5, -0.44, L(STEEL)); for (let u = 0.3; u < f.len; u += 2) f.box('metal', u - 0.025, u + 0.025, H - 0.2, H + 1.1, -0.5, -0.45, L(STEEL)); }
    const D = H + 8.81, ring = (r: number, e: number, col: RGB) => { for (let i = 0; i < 24; i++) { const P = (q: number, j: number): V3 => p.p(cu + q * Math.cos((j / 24) * 6.2832), D, cv + q * Math.sin((j / 24) * 6.2832)); cap3(k, 'metal', [P(r, i), P(r + e, i), P(r + e, i + 1), P(r, i + 1)], [0, 1, 0], L(col)); } };
    ring(7.4, 0.5, rgb(204, 200, 184));
    for (const [a, b, c, d] of [[-1.7, -2.6, -1.7, 2.6], [1.7, -2.6, 1.7, 2.6], [-1.7, 0, 1.7, 0]]) k.bar('metal', p.p(cu + a, D, cv + b), p.p(cu + c, D, cv + d), 0.6, 0.02, L(rgb(204, 200, 184)));
    for (const [a, b, c, d] of [[-11, -11, 11, -11], [11, -11, 11, 11], [11, 11, -11, 11], [-11, 11, -11, -11]]) for (const [o, y] of [[1.06, 0.1], [1.12, 0.35]]) k.bar('metal', p.p(cu + a * o, D - 0.6 + y, cv + b * o), p.p(cu + c * o, D - 0.6 + y, cv + d * o), 0.1, 0.1, L(STEEL));
    for (const [u, d] of [[u0 + 9, -1], [u1 - 9, 1]]) { const q = p.xz(u, v0 + 27); crane(k, q[0], H - 0.2, q[1], [p.t[0] * d, p.t[1] * d], 11, 8); }
    for (const a of [-10, 10]) for (const b of [-10, 10]) k.box('face', ...p.p(cu + a, D, cv + b), 0.14, 0.2, 0.14, 0, { col: rgb(190, 70, 54), aux: [0.1, 2.2, 0] });
  });
  if (t.name) p.face(u1 - N, v0, u0 + N, v0).letters(t.name, (u1 - u0) / 2 - N, H - 4.3, 3.4, { col: rgb(214, 214, 210), d: 0.3, t: 0.3, day: 0, night: 1.6 });

  // the white shafts: two ribs and a slot of windows between them, wherever they are seen
  const V = v1 + 0.3;
  t.shafts.forEach(([a, b, h], i) => {
    const s = L(WHITE, 3, st / 3), m = (a + b) / 2, sl = (b - a) * 0.15, bk = t.back - (i === 1 ? 0 : 2.2);
    k.block('metal', p.rect(a, m - sl, V - 6, bk), 0, h, s);
    k.block('metal', p.rect(m + sl, b, V - 6, bk), 0, h, s);
    k.block('metal', p.rect(m - sl, m + sl, V - 6, bk - 1.6), 0, h - 1.4, L(shade(WHITE, 0.85)));
    const f = p.face(m - sl, bk - 1.55, m + sl, bk - 1.55), nf = Math.floor((h - 6) / st);
    skin(k, f.at(0, 5, 0), f.at(f.len, 5, 0), f.at(f.len, 5 + nf * st, 0), f.at(0, 5 + nf * st, 0), 3, nf, { col: SKY, line: 0.06 }, f.len / 3, st);
    for (let j = 0; j <= nf; j++) f.rect('metal', 0, f.len, 5 + j * st - 0.5, 5 + j * st + 0.7, 0.05, L(PLANK));
    k.detail(() => {
      ribs(k, f.at(0, 5, 0), f.at(f.len, 5, 0), f.at(f.len, 5 + nf * st, 0), f.at(0, 5 + nf * st, 0), 3, 1, { up: [0.08, 0.14], l: L(rgb(150, 158, 164)) });
      // the plant's louvres low on both ribs, a lamp over each, a pipe down the joint
      for (const [c, d] of [[a, m - sl], [m + sl, b]]) { const g = p.face(c, bk, d, bk), q = g.len; if (q < 2) continue; f.k.detail(() => { g.box('metal', q * 0.2, q * 0.8, 0.5, 3.1, 0, 0.06, L(rgb(150, 154, 156))); g.rect('metal', q * 0.2 + 0.1, q * 0.8 - 0.1, 0.6, 3, 0.07, L(rgb(84, 88, 90), 0, 0.16)); g.box('metal', q / 2 - 0.16, q / 2 + 0.16, 3.5, 3.66, 0, 0.24, L(DARK)); g.rect('lamp', q / 2 - 0.13, q / 2 + 0.13, 3.48, 3.5, 0.22, L(rgb(255, 238, 210))); }); }
    });
    // a door at the foot, and slots down the free flank
    f.k.detail(() => door(p.face(m - sl, bk - 1.5, m + sl, bk - 1.5), sl, 0, 0.02, 1.9, 2.5));
    if (i !== 1) {
      const g = i ? p.face(b, bk, b, V) : p.face(a, V, a, bk), out = (i ? 1 : -1) * (g.n[0] * p.t[0] + g.n[1] * p.t[1]) > 0 ? g : i ? p.face(b, V, b, bk) : p.face(a, bk, a, V), c = out.len / 2;
      skin(k, out.at(c - 1.1, 14, 0.05), out.at(c + 1.1, 14, 0.05), out.at(c + 1.1, h - 6, 0.05), out.at(c - 1.1, h - 6, 0.05), 2, Math.round((h - 20) / st), { col: SKY, line: 0.09 }, 1.1, st);
    }
  });
}

/** Low beds before a flank, clear of its door; two seats. `f`: the flank, `out`: how far the red columns stand out. */
function flank(k: Kit, f: Face, beds: V2[], seed: number) {
  const rect = (a: number, b: number, c: number, d: number): V2[] => [f.xz(a, c), f.xz(a, d), f.xz(b, d), f.xz(b, c)];
  beds.forEach(([a, b], i) => {
    bed(k, rect(a, b, 1.9, 4), { seed: seed + i * 7, h: 0.42, pines: [3.8, 3.2], dense: 1.5, col: rgb(138, 134, 130) });
    k.detail(() => bench(k, f.xz((a + b) / 2 - 1.2, 4.6), f.xz((a + b) / 2 + 1.2, 4.6), { wood: true }));
  });
}
/** Three red poles that lean against each other, out of a bed. */
function reeds(k: Kit, p: Plan, u: number, v: number) {
  for (const [a, b, c, d, h] of [[-0.5, 0, 0.25, 0.3, 6.4], [0.35, -0.3, -0.1, 0.4, 5.4], [0.5, 0.45, 0.7, -0.2, 4.6]]) k.bar('metal', p.p(u + a, 0, v + b), p.p(u + c, h, v + d), 0.16, 0.16, L(RED));
}

/** The taller: 318 m to the head of its middle shaft, glass to 298. The way between the two towers is paved here too. */
export function redA(k: Kit) {
  const p = new Plan(k, [109.95, 3374.2], [152.65, 3340.5]);
  redTower(k, { p, u: [1.4, 53], v: [1.6, 52], H: 298, back: 74, shafts: [[0.5, 14, 263], [14, 30, 318], [30, 44, 207]], dark: [85, 173, 267], name: 'yeouido_maru', seed: 31 });
  flank(k, p.face(53, 47.2, 53, 6.4), [[2.5, 14], [26.5, 38]], 131);
  // the way in between: small slabs in pale strips, a low wall of granite with the name before pines
  const lines: [V2, V2][] = [];
  for (let v = 4; v < 72; v += 6) lines.push([p.xz(54.6, v), p.xz(73, v)]);
  for (const u of [58.4, 69.6]) lines.push([p.xz(u, 1), p.xz(u, 74)]);
  paving(k, p.rect(53.2, 73.9, 1, 74), rgb(138, 134, 130), 0.3, { lines, col: rgb(168, 164, 158), w: 0.3 });
  const oval = Array.from({ length: 20 }, (_, i) => p.xz(64 + 3.6 * Math.cos((i / 20) * 6.2832), 9 + 2.6 * Math.sin((i / 20) * 6.2832)));
  bed(k, oval, { seed: 151, h: 1.0, pines: [5.6, 4.2], dense: 1.1, col: rgb(112, 110, 108) });
  p.face(67, 6.3, 61, 6.3).letters('yeouido_maru', 3, 0.3, 0.62, { col: rgb(206, 206, 202), d: 0.06, t: 0.12, night: 1.5, day: 0.15, side: rgb(150, 150, 148) });
  reeds(k, p, 57.6, 4.6), reeds(k, p, 70.6, 4.6);
  k.detail(() => bollards(k, p.xz(56.5, 1.5), p.xz(71.5, 1.5), 9, 0.08, 0.8, true));
}
/** The lower, its shafts the other way round: 246 m, glass to 231. */
export function redB(k: Kit) {
  const p = new Plan(k, [165.7, 3330.2], [211.5, 3297]);
  redTower(k, { p, u: [3, 52.6], v: [8.4, 51], H: 231, back: 65.5, shafts: [[10, 22.5, 203], [22.5, 37.5, 246], [37.5, 50.5, 143]], dark: [86, 175], seed: 41 });
  flank(k, p.face(3, 13.2, 3, 46.2), [[1.5, 11], [22, 31.5]], 171);
}

/** The hotel: 92 m of green glass in five bays of red posts, at both ends a white slab in two halves up to 101 m (the architects' height) with a
 * braced red frame before it, a landing deck on top. Its slabs stand on the map's outline, its front 11 m back from the kerb. */
export function redHotel(k: Kit) {
  const p = new Plan(k, HOTEL_A, HOTEL_B), u0 = -4.2, u1 = 47.2, V: [number, number] = [2.5, 32], H = 92, fl = 3.4, g = rgb(74, 98, 96), st2 = 3.4, white = rgb(204, 205, 204);
  for (const f of [p.face(u0, V[1], u1, V[1]), p.face(u1, V[0], u0, V[0])]) {
    const l = f.len, n = Math.round((H - 28.6) / fl), st = (H - 28.6) / n, bay = l / 5;
const south = f.n[0] * p.t[1] - f.n[1] * p.t[0] < 0, m = l / 2;
    // the front room of the hotel: warm boards, round lamps, sofas in the windows, lifts behind the desk
    hall(f, 0.2, l - 0.2, 0.05, 9.6, { d: -2.6, deep: 9, floor: rgb(120, 108, 96), wall: rgb(124, 102, 80), ceil: rgb(96, 78, 62), lights: 'discs', col: DARK, pane: 2, bars: [5.2], turn: [m - 1.5], doors: [m + 1.5, m - 4.4], seed: south ? 52 : 53, people: south ? 7 : 3, desk: south ? m + 9 : NaN, lifts: south ? 4 : 0, gates: 0, seats: [m - 16, m - 10, m + 17], mirror: 1.2 });
    k.detail(() => {
      for (let i = 1; i < 35; i++) if (i % 7) f.box('metal', (i * l) / 35 - 0.04, (i * l) / 35 + 0.04, 10.4, 21.6, -0.1, 0.1, L(rgb(120, 130, 130)));
      // blades of the plant storey, curtains drawn by halves in the rooms over it
      for (let y = 22.6; y < 28; y += 0.36) f.box('metal', 0, l, y, y + 0.08, -0.1, 0.14, L(rgb(92, 96, 92)));
      for (let u = 0; u <= l; u += l / 10) f.box('metal', Math.max(0, u - 0.06), Math.min(l, u + 0.06), 22.4, 28, -0.1, 0.18, L(rgb(80, 84, 82)));
      for (let i = 0; i < 5; i++) camera(f, i * bay + 1.2, 8.9, -2.5);
      for (let u = 1.5; u < l; u += 3.4) f.box('lamp', u - 0.14, u + 0.14, 9.54, 9.58, -1.5, -1.2, L(rgb(255, 232, 196)), true);
    });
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
      k.detail(() => { for (let y = 15.6; y < H; y += 2 * st) f.box('metal', u - 0.54, u + 0.54, y - 0.1, y + 0.1, 1.24, 1.29, L(shade(RED, 0.8))); f.box('stone', u - 0.8, u + 0.8, 0, 0.14, i % 5 ? -2 : -0.2, i % 5 ? -0.5 : 1.4, L(rgb(70, 68, 68), 1, 0)); f.wash(u - 0.5, u + 0.5, 10, 26, 1.28, rgb(150, 50, 42)); });
    }
    // grey slats leaning over the top floors
    k.quad('metal', f.at(0, H - 4, 1.9), f.at(l, H - 4, 1.9), f.at(l, H + 1.4, -1.8), f.at(0, H + 1.4, -1.8), L(rgb(128, 134, 138), 0, 0.5));
    k.quad('metal', f.at(l, H - 4, 1.86), f.at(0, H - 4, 1.86), f.at(0, H + 1.4, -1.84), f.at(l, H + 1.4, -1.84), L(rgb(92, 98, 102)));
  }
  // the glass canopy over the drive
  const f = p.face(u0, V[1], u1, V[1]), l = f.len;
  for (let i = 0; i < 5; i++) {
    const a = i * (l / 5) + 0.3, b = a + l / 5 - 0.6;
    k.quad('pane', f.at(a, 5.7, 1.3), f.at(b, 5.7, 1.3), f.at(b, 6.5, 6.5), f.at(a, 6.5, 6.5), { col: [1, 1, 1], aux: [0.35, 1.5, 0] });
    for (const u of [a, b]) k.bar('metal', f.at(u, 5.6, 0.9), f.at(u, 6.5, 6.6), 0.16, 0.34, L(white));
    k.bar('metal', f.at(a, 6.5, 6.55), f.at(b, 6.5, 6.55), 0.16, 0.3, L(white));
  }
  k.detail(() => {
    for (let i = 0; i < 5; i++) for (let j = 1; j < 6; j++) { const u = i * (l / 5) + 0.3 + (j * (l / 5 - 0.6)) / 6; k.bar('metal', f.at(u, 5.74, 1.3), f.at(u, 6.52, 6.5), 0.05, 0.12, L(rgb(170, 174, 172))); }
    for (let i = 0; i <= 5; i++) { const u = Math.min(l - 0.3, Math.max(0.3, (i * l) / 5)); k.bar('metal', f.at(u, 6.6, 6.2), f.at(u, 9.4, 1.2), 0.06, 0.06, L(STEEL)); }
    // the drive under it: dark slabs with a pale kerb, planters of stone with clipped pines, balls of box at the doors, a porter's stand
    const sq = (u: number, d: number, e: number): V2[] => [f.xz(u - e, d - e), f.xz(u - e, d + e), f.xz(u + e, d + e), f.xz(u + e, d - e)];
    for (let i = 0; i < 4; i++) bed(k, sq(6.4 + i * 12.8, 6.9, 0.8), { seed: 211 + i, h: 1.05, pines: [2.9], dense: 1, col: rgb(164, 146, 122) });
    for (const u of [l / 2 - 6.6, l / 2 - 2.9, l / 2 + 3, l / 2 + 6.6, 2.4, l - 2.4]) { const c = f.xz(u, 0.2); k.tube('stone', c[0], c[1], 0.34, 0, 0.55, L(rgb(64, 62, 60), 0.5, 0), 14), k.shrub(c[0], 0.5, c[1], 0.5, Math.round(u * 9)); }
    bollards(k, f.xz(2, 8.4), f.xz(l - 2, 8.4), 12, 0.07, 0.75, true);
    const s = f.xz(l / 2 + 4.6, 1.4); k.box('metal', s[0], 0, s[1], 0.35, 1.15, 0.25, p.yaw, L(rgb(70, 52, 40))), k.box('metal', s[0], 1.15, s[1], 0.4, 0.05, 0.3, p.yaw, L(rgb(168, 140, 92)));
    for (const [u, e] of [[l / 2 + 4.9, 0.9], [l / 2 - 8, 4.6], [6, 3.5]]) { const c = f.xz(u, e); guest(k, c[0], 0.03, c[1], u, false, rgb(44, 44, 54), rgb(26, 23, 21), -1); }
  });
  paving(k, [f.xz(-5, -2.6), f.xz(-5, 8.7), f.xz(l + 5, 8.7), f.xz(l + 5, -2.6)], rgb(120, 117, 113), 0.6, { lines: Array.from({ length: 9 }, (_, i) => [f.xz(i * 6.4, -2.4), f.xz(i * 6.4, 7)] as [V2, V2]).concat([[f.xz(-5, 7.1), f.xz(l + 5, 7.1)]]), col: rgb(164, 160, 152), w: 0.26 });
  for (const u of [-3.4, l + 3.4]) for (const [a, b, c, d, h] of [[-0.5, 0, 0.25, 0.3, 6.4], [0.35, -0.3, -0.1, 0.4, 5.4]]) k.bar('metal', f.at(u + a, 0, 6.6 + b), f.at(u + c, h, 6.6 + d), 0.16, 0.16, L(RED));
  f.letters('yeouido_redhotel', l / 2, 7, 0.9, { col: rgb(206, 200, 186), d: 6.7, t: 0.08, day: 0.05, night: 1.6 });
  // end slabs, each split by a slot; joints of big panels
  for (const [a, b] of [[-10.6, u0], [u1, 53.5]]) {
    k.block('metal', p.rect(a, b, 10, 17.2), 0, 101, L(white, 1.6, 3.4));
    k.block('metal', p.rect(a, b, 19.4, 26.6), 0, 97.5, L(white, 1.6, 3.4));
    k.block('metal', p.rect(a + 1, b - 1, 17.2, 19.4), 0, 95, L(rgb(120, 126, 128), 0, 3.4));
    const o = a < 0 ? p.face(a + 0.9, 17.2, a + 0.9, 19.4) : p.face(b - 0.9, 19.4, b - 0.9, 17.2), e = (o.n[0] * p.t[0] + o.n[1] * p.t[1]) * (a < 0 ? -1 : 1) > 0 ? o : a < 0 ? p.face(a + 0.9, 19.4, a + 0.9, 17.2) : p.face(b - 0.9, 17.2, b - 0.9, 19.4);
    e.glass(0.1, 2.1, 4, 93, 0.03, { nu: 1, nv: 26, col: g, line: 0.06, use: 1 });
    // on the long sides a slot too, as the photograph from the drive shows
    const s = p.face(a, 26.6, b, 26.6);
    k.detail(() => {
      for (let y = 6.8; y < 97; y += 3.4) s.box('metal', 0, s.len, y - 0.03, y + 0.03, 0, 0.03, L(shade(white, 0.72)));
      s.box('metal', s.len * 0.3 - 0.55, s.len * 0.3 + 0.55, 0, 2.2, 0, 0.05, L(rgb(150, 154, 154))), s.box('metal', s.len * 0.3 + 0.35, s.len * 0.3 + 0.42, 0.9, 1.15, 0.05, 0.1, L(DARK)), s.box('metal', s.len * 0.3 - 0.2, s.len * 0.3 + 0.2, 2.5, 2.62, 0, 0.25, L(DARK)), s.rect('lamp', s.len * 0.3 - 0.16, s.len * 0.3 + 0.16, 2.47, 2.5, 0.22, L(rgb(255, 238, 210)));
      s.box('metal', s.len * 0.62, s.len * 0.92, 0.5, 2.6, 0, 0.06, L(rgb(140, 144, 144))), s.rect('metal', s.len * 0.62 + 0.1, s.len * 0.92 - 0.1, 0.6, 2.5, 0.07, L(rgb(86, 90, 90), 0, 0.15));
      s.box('metal', 0.5, 0.64, 0, 92, 0, 0.14, L(shade(white, 0.86)));
      s.wash(0.2, s.len - 0.2, 0.3, 14, 0.04, rgb(120, 116, 106));
    });
    s.rect('metal', 3.1, 3.5, 10, 96, 0.03, L(rgb(92, 98, 100), 0, 3.4));
  }
  // the braced frames: two red posts and five storeys of crossing ties over white panels, from the slab to the front
  for (const s of [-1, 1] as const) {
    const u = s < 0 ? u0 - 0.5 : u1 + 0.5, a = 27.3, b = V[1] - 0.2, P = (y: number, v: number): V3 => p.p(u + s * 0.35, y, v), c = L(RED, 0, st2), lv = [0, 14, 30, 46, 62, 78, H + 0.5];
    for (const v of [a, b]) k.bar('metal', P(0, v), P(H + 1, v), 1, 0.95, c);
    lv.slice(1).forEach((y, i) => { k.bar('metal', P(y, a), P(y, b), 0.9, 0.9, c); k.bar('metal', P(lv[i], i % 2 ? a : b), P(y, i % 2 ? b : a), 0.72, 0.72, c); });
    k.detail(() => { for (const y of lv) for (const v of [a, b]) { const q = P(y, v); k.box('metal', q[0], y - 0.7, q[2], 0.62, 1.4, 0.62, p.yaw, L(shade(RED, 0.82)), true); } });
  }
  // the name in script high on the slab by the avenue
  { const g = p.face(53.55, 17, 53.55, 10.2), q = (g.n[0] * p.t[0] + g.n[1] * p.t[1]) > 0 ? g : p.face(53.55, 10.2, 53.55, 17); q.letters('yeouido_redhotel', q.len / 2, 91.5, 1.1, { col: rgb(88, 90, 94), d: 0.08, t: 0.2, day: 0, night: 1.6 }); const o = p.face(-10.65, 10.2, -10.65, 17), w = (o.n[0] * p.t[0] + o.n[1] * p.t[1]) < 0 ? o : p.face(-10.65, 17, -10.65, 10.2); w.letters('yeouido_redhotel', w.len / 2, 91.5, 1.1, { col: rgb(88, 90, 94), d: 0.08, t: 0.2, day: 0, night: 1.6 }); }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) k.quad('metal', ...(s > 0 ? [p.p(u, 0, V[1]), p.p(u, 0, V[0]), p.p(u, H, V[0]), p.p(u, H, V[1])] : [p.p(u, 0, V[0]), p.p(u, 0, V[1]), p.p(u, H, V[1]), p.p(u, H, V[0])]) as [V3, V3, V3, V3], L(white, 1.6, 3.4));
  k.cap('conc', p.rect(u0, u1, V[0], V[1]), H, L(rgb(128, 128, 124), 2, 2));
  roofKit(p, u0 + 3, u1 - 3, V[0] + 3, V[1] - 3, H, 21);
  const c = p.xz(24, 17);
  k.tube('metal', c[0], c[1], 11, H + 7.6, H + 8.3, L(rgb(150, 154, 154)), 28);
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 11 * Math.cos((i / 28) * 6.2832), c[1] + 11 * Math.sin((i / 28) * 6.2832)] as [number, number]), H + 8.3, L(rgb(104, 108, 108)));
  k.cap('metal', Array.from({ length: 28 }, (_, i) => [c[0] + 11 * Math.cos((i / 28) * 6.2832), c[1] + 11 * Math.sin((i / 28) * 6.2832)] as [number, number]), H + 7.6, L(RED), true);
  k.detail(() => {
    const P = (r: number, i: number, y: number, n = 24): V3 => [c[0] + r * Math.cos((i / n) * 6.2832), y, c[1] + r * Math.sin((i / n) * 6.2832)];
    for (let i = 0; i < 24; i++) { cap3(k, 'metal', [P(7.4, i, H + 8.32), P(7.9, i, H + 8.32), P(7.9, i + 1, H + 8.32), P(7.4, i + 1, H + 8.32)], [0, 1, 0], L(rgb(204, 200, 184))); for (const [r, y] of [[11.6, 8.2], [12.1, 8.5]]) k.bar('metal', P(r, i, H + y), P(r, i + 1, H + y), 0.08, 0.08, L(STEEL)); if (i % 2) k.bar('metal', P(11, i, H + 8), P(12.1, i, H + 8.5), 0.07, 0.07, L(STEEL)); }
    for (const e of [-1.5, 1.5]) k.bar('metal', [c[0] + e, H + 8.33, c[1] - 2.4], [c[0] + e, H + 8.33, c[1] + 2.4], 0.55, 0.02, L(rgb(204, 200, 184)));
    k.bar('metal', [c[0] - 1.5, H + 8.33, c[1]], [c[0] + 1.5, H + 8.33, c[1]], 0.55, 0.02, L(rgb(204, 200, 184)));
    for (const v of [V[0] + 0.2, V[1] - 0.2]) for (const y of [0.9, 1.5]) k.bar('metal', p.p(u0, H + y, v), p.p(u1, H + y, v), 0.06, 0.06, L(STEEL));
    const g = p.xz(8, 24); crane(k, g[0], H, g[1], [-p.t[1], p.t[0]], 11, 9);
  });
  for (let i = 0; i < 6; i++) k.bar('metal', [c[0] + 6 * Math.cos(i * 1.047), H, c[1] + 6 * Math.sin(i * 1.047)], [c[0] + 8 * Math.cos(i * 1.047), H + 7.7, c[1] + 8 * Math.sin(i * 1.047)], 0.4, 0.4, L(STEEL));
}
