// The river-side twins of the electronics group: two stone egg-crates with stepped corners, a glass hall like a
// stepped crystal between them.
import { rgb, shade, type Face, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, lobby, Plan, roofKit, skin } from './parts';

const STONE = rgb(190, 181, 168), WIN = rgb(66, 74, 84), STEP = 3, FL = 3.86;

/** A wall of deep square windows: ribs 3 m apart, sills and heads between them, the glass 0.75 m back. */
function crate(k: Kit, f: Face, y0: number, floors: number) {
  const n = Math.max(1, Math.round(f.len / STEP)), w = f.len / n, H = floors * FL, c = L(STONE, 0, 0), dark = L(shade(STONE, 0.72));
  skin(k, f.at(0, y0, -0.75), f.at(f.len, y0, -0.75), f.at(f.len, y0 + H, -0.75), f.at(0, y0 + H, -0.75), n, floors, { col: WIN, line: 0.03 }, w, FL);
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
function twin(k: Kit, at: (a: number, b: number) => V2, p: Plan, mid: [number, number]) {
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
  // the foot: square piers before a glass lobby
  for (const f of k.faces(ring(5))) {
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * w - 0.7), Math.min(f.len, i * w + 0.7), 0, base, -1.4, 0, L(STONE, 1.4, 0.75));
    k.quad('stone', f.at(0, base, -2.2), f.at(f.len, base, -2.2), f.at(f.len, base, 0), f.at(0, base, 0), L(shade(STONE, 0.75), 1.5, 0));
    if (f.len > 10) lobby(f, 0.7, f.len - 0.7, 0.05, base, { d: -1.6, deep: 7, open: true, wall: rgb(178, 160, 134), pane: 2, bars: [4.4], doors: [f.len / 2 - 1.2, f.len / 2 + 1.2], col: DARK });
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
  twin(k, (a, b) => p.xz(-3 + a, -15.1 + b), p, [32, 6]);
}
export function twinEast(k: Kit) {
  const p = plan(k);
  twin(k, (a, b) => p.xz(168.8 - a, 5.9 + b), p, [134, 27]);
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
      lobby(f, 0.4, f.len - 0.4, 0.05, 7.2, { d: -0.6, deep: 10, wall: rgb(186, 158, 120), pane: 2.2, bars: [4.8], doors: [m - 3, m, m + 3], col: DARK });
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
}
