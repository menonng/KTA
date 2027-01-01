// The river-side twins of the electronics group: two stone egg-crates with stepped corners, a glass hall like a
// stepped crystal between them.
import { rgb, shade, type Face, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, Plan, roofKit, skin, STEEL } from './parts';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, poles, post, ribs } from './street';

const STONE = rgb(190, 181, 168), WIN = rgb(66, 74, 84), STEP = 3, FL = 3.86;

/** A wall of deep square windows: ribs 3 m apart, sills and heads between them, the glass 0.75 m back. */
function crate(k: Kit, f: Face, y0: number, floors: number) {
  const n = Math.max(1, Math.round(f.len / STEP)), w = f.len / n, H = floors * FL, c = L(STONE, 0, 0), dark = L(shade(STONE, 0.72));
  skin(k, f.at(0, y0, -0.75), f.at(f.len, y0, -0.75), f.at(f.len, y0 + H, -0.75), f.at(0, y0 + H, -0.75), n, floors, { col: WIN, line: 0.03 }, w, FL);
  // (the sash: a post in the middle of every window, a rail over its hopper, both of dark metal)
  k.detail(() => ribs(k, f.at(w / 2, y0, -0.75), f.at(f.len - w / 2 + 0.01, y0, -0.75), f.at(f.len - w / 2 + 0.01, y0 + H, -0.75), f.at(w / 2, y0 + H, -0.75), Math.max(1, n - 1), 1, { up: [0.09, 0.1], l: L(rgb(52, 54, 58)) }));
  if (floors > 1) k.detail(() => { for (let j = 0; j < floors; j++) f.box('metal', 0, f.len, y0 + j * FL + 1.25, y0 + j * FL + 1.33, -0.75, -0.66, L(rgb(52, 54, 58))); });
  for (let i = 0; i <= n; i++) {
    const u = i * w, a = Math.max(0, u - 0.44), b = Math.min(f.len, u + 0.44);
    f.rect('stone', a, b, y0, y0 + H, 0, c);
    if (i < n) k.quad('stone', f.at(b, y0, 0), f.at(b, y0, -0.75), f.at(b, y0 + H, -0.75), f.at(b, y0 + H, 0), dark);
    if (i) k.quad('stone', f.at(a, y0, -0.75), f.at(a, y0, 0), f.at(a, y0 + H, 0), f.at(a, y0 + H, -0.75), dark);
  }
  for (let j = 0; j <= floors; j++) {
    const y = y0 + j * FL, a = Math.max(y0, y - 0.62), b = Math.min(y0 + H, y + 0.66);
    f.rect('stone', 0, f.len, a, b, -0.02, c);
    if (j) k.quad('stone', f.at(0, a, -0.75), f.at(f.len, a, -0.75), f.at(f.len, a, -0.02), f.at(0, a, -0.02), dark);
    if (j < floors) k.quad('stone', f.at(0, b, -0.02), f.at(f.len, b, -0.02), f.at(f.len, b, -0.75), f.at(0, b, -0.75), c);
  }
}

/** One twin: 54 x 36 m, 135.6 m high, 34 storeys; `at` lays (from the stepped corner along, back) on the ground. */
function twin(k: Kit, at: (a: number, b: number) => V2, p: Plan, mid: [number, number], seed: number) {
  const W = 53.8, D = 36, base = 7.6, H = 135.6, cut = 6, ring = (n: number): V2[] => {
    const r: V2[] = [];
    for (let i = 0; i < n; i++) r.push(at(i * STEP, (n - i) * STEP), at((i + 1) * STEP, (n - i) * STEP));
    r.push(at(n * STEP, 0), at(W, 0), at(W, D), at(0, D));
    return r;
  };
  const floors = Math.round((H - base) / FL), body = floors - cut;
  for (const f of k.faces(ring(5))) crate(k, f, base, body);
  // each of the last storeys gives up one more step of the corner
  for (let i = 0; i < cut; i++) {
    const y = base + (body + i) * FL, r = ring(6 + i);
    k.cap('stone', ring(5 + i), y, L(rgb(150, 146, 138), 1.5, 0));
    for (const f of k.faces(r)) crate(k, f, y, 1);
  }
  k.cap('conc', ring(5 + cut), H - 0.4, L(rgb(136, 134, 128), 2, 2));
  for (const f of k.faces(ring(5 + cut))) f.box('stone', 0, f.len, H - 0.6, H + 0.9, -0.5, 0, L(STONE, 1.5, 0));
  roofKit(p, mid[0] - 12, mid[0] + 12, mid[1] - 8, mid[1] + 8, H - 0.4, 31, rgb(170, 164, 154));
  k.detail(() => {
    // joints of the stone, a rail on the parapet, the cleaners' crane, lights for the airmen
    for (const f of k.faces(ring(5 + cut))) { f.box('metal', 0, f.len, H + 1.5, H + 1.56, -0.3, -0.24, L(STEEL)); for (let u = 0.4; u < f.len; u += 2.2) f.box('metal', u - 0.025, u + 0.025, H + 0.9, H + 1.5, -0.3, -0.25, L(STEEL)); }
    const g = p.xz(mid[0] - 14, mid[1]); crane(k, g[0], H - 0.4, g[1], [-p.t[0], -p.t[1]], 12, 8);
    for (const a of [-11, 11]) k.box('face', ...p.p(mid[0] + a, H + 3.3, mid[1]), 0.16, 0.24, 0.16, 0, { col: rgb(190, 70, 54), aux: [0.1, 2.2, 0] });
  });
  // the foot: square piers before a glass lobby
  for (const f of k.faces(ring(5))) {
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.7), Math.min(f.len, i * w + 0.7), 0, base, -1.4, 0, L(STONE, 1.4, 0.75));
    k.quad('stone', f.at(0, base, -2.2), f.at(f.len, base, -2.2), f.at(f.len, base, 0), f.at(0, base, 0), L(shade(STONE, 0.75), 1.5, 0));
if (f.len > 10) {
      const side = Math.abs(f.n[0] * p.t[0] + f.n[1] * p.t[1]) > 0.9, long = f.len > 35 && !side, m = f.len / 2;
      hall(f, 0.7, f.len - 0.7, 0.05, base, { d: -1.6, deep: 7, open: [true, true], floor: rgb(172, 164, 152), wall: rgb(150, 139, 124), ceil: rgb(196, 190, 178), lights: long ? 'lines' : 'discs', col: DARK, pane: 2, bars: [4.4], turn: long ? [m] : [], doors: long ? [m - 2.6, m + 2.6] : [m], seed: seed + Math.round(f.len), people: long ? 6 : 3, desk: long ? m + 9 : NaN, lifts: long ? 3 : 0, gates: long ? 5 : 0, seats: long ? [m - 12, m - 18] : [m - 7], mirror: 1.2 });
      if (long) canopy(f, m - 5, m + 5, 3.6, 3.4, rgb(84, 86, 88), { d: -1.5 });
      k.detail(() => {
        // a plinth of dark stone round every pier, a lamp on it, the joints of its blocks
        for (let i = 0; i <= n; i++) { const a = Math.max(0, i * w - 0.7), b = Math.min(f.len, i * w + 0.7); f.box('stone', a - 0.05, b + 0.05, 0, 0.45, -1.45, 0.06, L(rgb(112, 106, 98), 1, 0)); f.box('metal', (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 3.3, 3.8, 0, 0.16, L(DARK)); f.wash(a, b, 3.8, 7.4, 0.02, rgb(118, 100, 74)), f.wash(a, b, 3.3, 0.5, 0.02, rgb(118, 100, 74)); if (i % 2 && i < n) f.box('lamp', i * w + w / 2 - 0.3, i * w + w / 2 + 0.3, base - 0.05, base - 0.02, -1.1, -0.8, L(rgb(255, 238, 208)), true); }
        f.box('stone', 0, f.len, base - 0.18, base + 0.12, 0, 0.14, L(shade(STONE, 1.03), 1.5, 0));
        camera(f, 0.7, 4.6, 0.02), camera(f, f.len - 0.7, 4.6, 0.02);
      });
      // (the side the glass hall stands against has none of it)
      if (side && f.len > 30) continue;
      // a strip of slabs, hedges and pines along it, seats
      const out = 4.4, rect = (a: number, b: number, c: number, d: number): V2[] => [f.xz(a, c), f.xz(a, d), f.xz(b, d), f.xz(b, c)], B: V2[] = long ? [[2, m - 7], [m + 7, f.len - 2]] : [[2, m - 3.5], [m + 3.5, f.len - 2]];
      paving(k, rect(0, f.len, -1.6, out), rgb(150, 145, 136), 0.6, { lines: Array.from({ length: n + 1 }, (_, i) => [f.xz(i * w, 0.1), f.xz(i * w, out)] as [V2, V2]), col: rgb(108, 104, 98), w: 0.3 });
      B.forEach(([a, b], i) => { if (b - a < 3) return; bed(k, rect(a, b, 0.9, 2.7), { seed: seed * 3 + i * 5 + Math.round(f.len), h: 0.45, pines: long ? [4, 3.4, 3.7] : [3.4], dense: 1.4, col: rgb(150, 143, 131) }); k.detail(() => bench(k, f.xz((a + b) / 2 - 1.2, 3.3), f.xz((a + b) / 2 + 1.2, 3.3), { wood: true })); });
    }
    else f.glass(0, f.len, 0.05, base, -1.0, { nu: 2, nv: 3, col: rgb(84, 96, 102), use: 3 });
  }
}

/**
 * The twins and their hall. The hall's middle is 15.7 m wide and 23 m high (1.47 to 1 on a level photograph), its long
 * bar 14.5 m; the glass net has squares of 3.1 m with a thin one between.
 */
const plan = (k: Kit) => new Plan(k, [258.35, 3288.4], [303, 3253.6]);
export function twinWest(k: Kit) {
  const p = plan(k);
  twin(k, (a, b) => p.xz(-3 + a, -15.1 + b), p, [32, 6], 61);
}
export function twinEast(k: Kit) {
  const p = plan(k);
  twin(k, (a, b) => p.xz(168.8 - a, 5.9 + b), p, [134, 27], 67);
}
export function twinHall(k: Kit) {
  const p = plan(k);
  const C = 83, col = rgb(122, 146, 160), frame = L(rgb(184, 190, 192)), v1 = 18.3;
  // (half width, front, height) from the middle outwards: every 3 m back it is 3 m wider and lower
  const T: [number, number, number][] = [[7.85, -9.6, 23], [11, -6.7, 20.8], [14.1, -3.8, 18.6], [17.2, -0.8, 16.6], [20.2, 2.2, 15.6], [23.2, 5.3, 15], [31.4, 8.3, 14.5]];
  const net = (f: Face, h: number, y0 = 0.05) => {
    const n = Math.max(1, Math.round(f.len / 3.1)), m = Math.max(1, Math.round((h - y0) / 3.6));
    f.glass(0, f.len, y0, h, 0, { nu: n, nv: m, col, line: 0.05, use: 3 });
    k.detail(() => {
      for (let i = 0; i <= n; i++) for (const e of [-0.28, 0.28]) {
        const u = Math.min(f.len - 0.05, Math.max(0.05, (i * f.len) / n + e));
        f.box('metal', u - 0.05, u + 0.05, y0, h, 0, 0.12, frame);
      }
      for (let j = 0; j <= m; j++) for (const e of [-0.28, 0.28]) {
        const y = Math.min(h - 0.05, Math.max(y0 + 0.05, y0 + (j * (h - y0)) / m + e));
        f.box('metal', 0, f.len, y - 0.05, y + 0.05, 0, 0.12, frame);
      }
    });
  };
  T.forEach(([w, v, h], i) => {
    const inner = i ? T[i - 1] : null, back = v1, glassTop = (u0: number, u1: number, a: number, b: number) => {
      // a roof of glass pyramids, 3.1 m each
      const nu = Math.max(1, Math.round((u1 - u0) / 3.1)), nv = Math.max(1, Math.round((b - a) / 3.1)), du = (u1 - u0) / nu, dv = (b - a) / nv;
      for (let x = 0; x < nu; x++) for (let z = 0; z < nv; z++) {
        const c = [[x, z], [x, z + 1], [x + 1, z + 1], [x + 1, z]].map(([q, r]) => p.p(u0 + q * du, h, a + r * dv)), t = p.p(u0 + (x + 0.5) * du, h + 0.9, a + (z + 0.5) * dv);
        for (let j = 0; j < 4; j++) {
          const g = c[j], e = c[(j + 1) % 4], up = (g[0] - t[0]) * (e[2] - t[2]) - (g[2] - t[2]) * (e[0] - t[0]) < 0;
          k.tri('glass', t, up ? g : e, up ? e : g, { col: shade(col, 0.8), aux: [-0.03, 0.03, 3] as V3 }, [[x * 3 + j, z], [x * 3 + j + 0.02, z + 0.02], [x * 3 + j + 0.9, z + 0.02]]);
        }
      }
    };
    if (!inner) {
      const f = p.face(C + w, v, C - w, v);
      // the way in: a deep dark hood over the doors at half height, clear glass over it
      const m = f.len / 2;
      f.pane(1.6, f.len - 1.6, 9.6, 15, 0.02, 0.2, 1.2);
      f.glass(0, f.len, 15.2, h, 0, { nu: 5, nv: 2, col, line: 0.05, use: 3 });
      for (const q of [0.4, 1.4, f.len - 1.4, f.len - 0.4]) f.box('metal', q - 0.08, q + 0.08, 0, h, 0, 0.16, frame);
      for (const y of [9.4, 15.1, 16, 19.2, 22.2, 22.9]) f.box('metal', 0, f.len, y - 0.09, y + 0.09, 0, 0.16, frame);
      for (let i = 1; i < 5; i++) for (const e of [-0.25, 0.25]) f.box('metal', (i * f.len) / 5 + e - 0.05, (i * f.len) / 5 + e + 0.05, 15.2, h, 0, 0.13, frame);
      f.box('metal', 0.4, f.len - 0.4, 7.2, 9.3, -0.2, 3.4, L(rgb(72, 76, 80), 1.6, 0));
      hall(f, 0.4, f.len - 0.4, 0.05, 7.2, { d: -0.6, deep: 10, floor: rgb(176, 170, 160), wall: rgb(158, 144, 124), ceil: rgb(190, 184, 172), lights: 'lines', col: DARK, pane: 2.2, bars: [4.8], doors: [m - 5, m + 5], turn: [m - 1.7, m + 1.7], seed: 71, people: 6, desk: m + 3.4, lifts: 0, gates: 0, seats: [], mirror: 1.15 });
      // the bright room over the hood
      k.quad('inn', f.at(1.6, 9.6, -5), f.at(f.len - 1.6, 9.6, -5), f.at(f.len - 1.6, 15, -5), f.at(1.6, 15, -5), { col: rgb(112, 118, 120), aux: [0.12, 2, 1] });
      for (const y of [10.9, 12.2, 13.5]) f.box('metal', 1.6, f.len - 1.6, y - 0.12, y + 0.12, -4.9, -4.6, L(rgb(196, 198, 196)));
      for (const q of [4.5, m, f.len - 4.5]) f.box('metal', q - 0.3, q + 0.3, 9.6, 15, -2.6, -2, L(rgb(200, 200, 196)));
      k.quad('inn', f.at(1.6, 9.6, 0), f.at(f.len - 1.6, 9.6, 0), f.at(f.len - 1.6, 9.6, -5), f.at(1.6, 9.6, -5), { col: rgb(150, 146, 140), aux: [0.05, 2, 1] });
      f.box('stone', 0, 0.4, 0, h, -5, -0.02, L(STONE)), f.box('stone', f.len - 0.4, f.len, 0, h, -5, -0.02, L(STONE));
      net(p.face(C - w, v, C - w, back), h), net(p.face(C + w, back, C + w, v), h), net(p.face(C - w, back, C + w, back), h);
      glassTop(C - w, C + w, v, back);
      return;
    }
    const W = inner[0];
    for (const s of [-1, 1]) {
      const a = C + s * W, b = C + s * w;
      const g = s > 0 ? p.face(b, v, a, v) : p.face(a, v, b, v), q = s > 0 ? g : p.face(a, v, b, v);
      void g;
      // (the wall facing the garden, the end wall, the wall to the yard behind)
      net(q.n[0] * -p.t[1] + q.n[1] * p.t[0] < 0 ? q : p.face(b, v, a, v), h);
      net(s > 0 ? p.face(b, back, b, v) : p.face(b, v, b, back), h);
      net(s > 0 ? p.face(a, back, b, back) : p.face(b, back, a, back), h);
      glassTop(Math.min(a, b), Math.max(a, b), v, back);
    }
  });
  // garden walls of rough stone on both sides of the path, hedges behind them
  for (const [a, b] of [[56, 73.4], [92.6, 110]]) {
    k.block('stone', p.rect(a, b, -15.2, -14.6), 0, 2.5, L(rgb(178, 170, 156), 0.6, 0.3));
    k.block('stone', p.rect(a - 0.1, b + 0.1, -15.3, -14.5), 2.5, 2.7, L(STONE, 1.2, 0));
    k.detail(() => {
      for (let i = 0; i < 9; i++) k.shrub(...p.p(a + 1 + i * ((b - a - 2) / 8), 1.7, -13.3), 1.25, i * 7 + a);
    });
  }
  // the garden before it: pale slabs, a path between two dark grids of low planting, pines in stepped kerbs, flagpoles
  const ln: [V2, V2][] = [];
  for (let u = 60; u < 110; u += 6) ln.push([p.xz(u, -24.4), p.xz(u, -15.4)]);
  paving(k, p.rect(55, 111, -24.6, -15.3), rgb(158, 150, 142), 0.6, { lines: ln, col: rgb(120, 114, 108), w: 0.3 });
  paving(k, p.rect(74.2, 91.8, -15.3, -9.7), rgb(158, 150, 142), 0.6);
  for (const s of [-1, 1]) {
    const g = p.rect(C + s * 5 - 2, C + s * 5 + 2, -22.6, -16.4);
    k.ring('stone', g, 0, 0.16, L(rgb(66, 66, 68), 1, 0)), k.cap('conc', g, 0.14, L(rgb(54, 54, 50)));
    k.detail(() => { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const q = p.p(C + s * 5 - 1.5 + i, 0.14, -22 + j); k.bar('metal', q, [q[0], 0.5, q[2]], 0.05, 0.05, L(rgb(150, 152, 150))); k.shrub(q[0] + 0.3, 0.05, q[2] + 0.2, 0.2, i * 9 + j); } });
    const a = C + s * 20, h = p.rect(a - 5, a + 5, -21.4, -17.2);
    bed(k, h, { seed: 401 + s, h: 0.5, pines: [5.2, 4.2, 4.6], dense: 1.2, col: rgb(96, 94, 92) });
    bed(k, p.rect(a - 3.4, a + 3.4, -20.6, -18), { seed: 411 + s, h: 0.9, pines: [], dense: 1.3, col: rgb(104, 101, 98) });
    k.detail(() => bench(k, p.xz(C + s * 12 - 1.3, -18.6), p.xz(C + s * 12 + 1.3, -18.6), { w: 0.6 }));
  }
  k.detail(() => {
    poles(k, p.xz(57.5, -22.8), p.xz(61.5, -22.8), 3, 11);
    bollards(k, p.xz(76, -24), p.xz(90, -24), 8, 0.08, 0.8, true);
    for (const u of [72.6, 93.4]) { const q = p.xz(u, -23); post(k, q[0], q[1], 5, p.yaw, { twin: true }); }
  });
}
