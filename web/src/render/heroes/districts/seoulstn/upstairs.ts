// 서울역 from within, over the shops: the white gallery round the hall (3F) with its lounge in a copper frame, seats, bakery, coffee,
// burgers and food court, the moving stairs to it, and the street of restaurants over that (4F) looking down into the hall.
import { Face, rgb, rng, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { along } from './hallin';
import { F3, F4, FLOOR, LANES, LOUNGE, P, ROOMS, UP, quad } from './inplan';
import { DARK, INK, STEEL, WHITE, YELLOW, chair, facing, g, person, roomOf, sh, sheet, spots, strip } from './insides';
import { escalator } from './station';

const up = (p: V2, y: number): V3 => [p[0], y, p[1]], COPPER = rgb(88, 64, 50);
/** Glass rail on a curve's edge, a round rail of steel on it. */
function railing(k: Kit, i0: number, i1: number, t: number, y: number, h = 1.1) {
  const q = quad(i0, i1, t, t), n = q.length / 2;
  for (let j = 0; j + 1 < n; j++) { const f = new Face(k, q[j], q[j + 1]), b = new Face(k, q[j + 1], q[j]); f.pane(0, f.len, y, y + h, 0, 0.06, 1), b.pane(0, b.len, y, y + h, 0, 0.06, 1), k.bar('inn', up(q[j], y + h), up(q[j + 1], y + h), 0.06, 0.06, g(STEEL, 0.3)); k.detail(() => { for (let u = 0; u < f.len; u += 1.5) f.box('inn', u - 0.02, u + 0.02, y, y + h, -0.03, 0.03, g(STEEL, 0.25)); }); }
}
/** A wall on the curve seen from the hall (or from behind too). */
const curved = (k: Kit, i0: number, i1: number, t: number, y0: number, y1: number, c: RGB, glow = 0.26, back = false) => { const q = quad(i0, i1, t, t), n = q.length / 2; for (let j = 0; j + 1 < n; j++) { new Face(k, q[j], q[j + 1]).rect('inn', 0, Math.hypot(q[j + 1][0] - q[j][0], q[j + 1][1] - q[j][1]), y0, y1, 0, g(c, glow, 3), 2000 + j * 9); if (back) { const f = new Face(k, q[j + 1], q[j]); f.rect('inn', 0, f.len, y0, y1, 0.02, g(c, glow, 3)); } } };

/** What is seen of it from outside too: the floors, the white band of the gallery, the edge of the street over it (part of the hall's shell). */
export function slabs(k: Kit) {
  const fl = g(rgb(172, 170, 164), 0.16), soft = g(rgb(196, 194, 188), 0.24);
  strip(k, quad(1, 15, -0.37, 0.13), F3, fl), strip(k, quad(4.57, 5.4, 0.13, 0.216), F3, fl), strip(k, quad(11.4, 12.23, 0.13, 0.216), F3, fl);
  curved(k, 1, 4.57, 0.13, FLOOR + 3.95, F3 + 0.1, WHITE), curved(k, 5.4, 11.4, 0.13, FLOOR + 3.95, F3 + 0.1, WHITE), curved(k, 12.23, 15, 0.13, FLOOR + 3.95, F3 + 0.1, WHITE);
  for (const [a, b] of [[4.57, 5.4], [11.4, 12.23]] as const) { curved(k, a, b, 0.216, F3 - 0.7, F3 + 0.1, WHITE), strip(k, quad(a, b, 0.13, 0.216), F3 - 0.7, soft, true, 3000); for (const i of [a, b]) { const f = new Face(k, P(i, 0.13), P(i, 0.216)), q = new Face(k, f.b, f.a); for (const e of [f, q]) e.rect('inn', 0, e.len, F3 - 0.7, F3, 0, g(WHITE, 0.26)); } }
  for (const [a, b, c, d] of [[1, 15, -0.37, -0.13], [1, 8.7, -0.13, -0.02], [10.1, 15, -0.13, -0.02]] as const) strip(k, quad(a, b, c, d), F4, fl), strip(k, quad(a, b, c, d), F4 - 1.1, soft, true, 3000);
  curved(k, 1, 15, -0.02, F4 - 1.1, F4 + 0.1, rgb(196, 192, 184)), curved(k, 8.7, 10.1, -0.13, F4 - 1.1, F4 + 0.05, WHITE);
  for (const i of [8.7, 10.1]) { const f = new Face(k, P(i, -0.13), P(i, -0.02)), q = new Face(k, f.b, f.a); for (const e of [f, q]) e.rect('inn', 0, e.len, F4 - 1.1, F4, 0, g(WHITE, 0.24)); }
  strip(k, quad(1, 15, -0.37, 0.0), 19.9, g(rgb(186, 184, 178), 0.22), true, 3000), curved(k, 1, 15, 0, 19.9, 24.6, WHITE, 0.24), curved(k, 1, 15, -0.37, F3, 19.9, rgb(150, 142, 130), 0.2);
  for (const i of [1, 15]) for (const s of [0, 1]) { const a = P(i, -0.37), b = P(i, 0), f = s ? new Face(k, b, a) : new Face(k, a, b); f.rect('inn', 0, f.len, FLOOR, 24.6, 0, g(WHITE, 0.22), 2000); }
  for (const [a, b] of [[0, 1], [15, 16]] as const) curved(k, a, b, 0, FLOOR, 24.6, WHITE, 0.24);
  curved(k, 1, 9.6, -0.26, FLOOR, F3 - 0.2, rgb(120, 112, 102), 0.16), curved(k, 11.6, 15, -0.26, FLOOR, F3 - 0.2, rgb(120, 112, 102), 0.16);
}

/** The third floor and the moving stairs of the hall. */
export function gallery(k: Kit) {
  const R = rng(641), y = F3;
  for (const l of LANES) escalator(k, [l.p[0], l.yp, l.p[1]], [l.q[0], l.yq, l.q[1]], 1.05);
  for (const [a, b] of [[1, 4.57], [5.4, LOUNGE.i0], [LOUNGE.i1, 11.4], [12.23, 15]] as const) railing(k, a, b, 0.129, y);
  for (const [a, b] of [[4.57, 5.4], [11.4, 12.23]] as const) railing(k, a, b, 0.214, y);
  for (const [j, r] of ROOMS.filter((q) => q.y === F3).entries()) {
    const f = roomOf(k, r, 4, 60 + j, { fascia: r.open ? 0.7 : 1.05, sign: r.open ? 0.4 : 0.5 });
    if (r.kind === 'wait') k.detail(() => { // white domes of cloth hung over the seats
      for (const u of [0.25, 0.75]) { const p = f.at(f.len * u, y + 2.7, -4.6), n = 14; for (let m = 0; m < 4; m++) for (let i = 0; i < n; i++) { const q = (e: number, h: number): V3 => { const c = (e / n) * 6.2832, w = (h / 4) * 1.5708; return [p[0] + Math.cos(c) * 2 * Math.cos(w), p[1] + Math.sin(w) * 1.05, p[2] + Math.sin(c) * 2 * Math.cos(w)]; }; k.quad('inn', q(i + 1, m), q(i, m), q(i, m + 1), q(i + 1, m + 1), g(rgb(206, 202, 192), 0.5)); } }
    });
  }
  // the members' lounge: a box of glass in a deep copper frame that leans out over the hall, lines of light in it, its door behind
  {
    const L = LOUNGE, n = 5, H = 3.35, cop = g(COPPER, 0.28), dk = g(rgb(70, 48, 36), 0.14), F = Array.from({ length: n }, (_, i) => new Face(k, P(L.i0 + ((L.i1 - L.i0) * i) / n, L.t1), P(L.i0 + ((L.i1 - L.i0) * (i + 1)) / n, L.t1)));
    for (const [i, f] of F.entries()) {
      const w = f.len; f.box('inn', 0, w, y, y + 0.35, -0.3, 0.25, cop), f.box('inn', 0, w, y + 2.7, y + 2.9, -0.2, 0.3, dk, true), f.pane(0, w, y + 0.35, y + 2.7, 0.06, 0.16, 1.1);
      k.quad('inn', f.at(0, y + 2.85, 0.28), f.at(w, y + 2.85, 0.28), f.at(w, y + 3.7, 0.75), f.at(0, y + 3.7, 0.75), cop), k.quad('inn', f.at(0, y + 3.7, 0.75), f.at(w, y + 3.7, 0.75), f.at(w, y + 3.75, -0.2), f.at(0, y + 3.75, -0.2), dk), k.quad('inn', f.at(w, y + 2.85, 0.2), f.at(0, y + 2.85, 0.2), f.at(0, y + 3.7, 0.66), f.at(w, y + 3.7, 0.66), dk);
      for (const u of [0, w / 3, (2 * w) / 3, w]) f.box('inn', Math.max(0, u - 0.07), Math.min(w, u + 0.07), y + 0.3, y + 2.75, -0.08, 0.14, cop, true); void i;
    }
    strip(k, quad(L.i0, L.i1, L.t0, L.t1), y + 0.02, g(rgb(150, 152, 156), 0.2)), strip(k, quad(L.i0, L.i1, L.t0, L.t1), y + H, g(rgb(196, 194, 188), 0.3), true, 3000), strip(k, quad(L.i0, L.i1, L.t0, L.t1), y + H + 0.35, g(COPPER, 0.2));
    for (const i of [L.i0, L.i1]) for (const s of [0, 1]) { const a = P(i, L.t0), b = P(i, L.t1), f = s ? new Face(k, b, a) : new Face(k, a, b); f.rect('inn', 0, f.len, y, y + H + 0.35, 0, cop, 2000); }
    const d0 = L.i0 + 0.48, back = (a: number, b: number) => { const f = new Face(k, P(b, L.t0), P(a, L.t0)), q = new Face(k, f.b, f.a); for (const e of [f, q]) { e.rect('inn', 0, e.len, y, y + H + 0.35, 0, e === f ? cop : g(WHITE, 0.24), 2000); } k.detail(() => { for (let u = 0.15; u < f.len; u += 0.36) f.box('inn', u - 0.05, u + 0.05, y, y + H + 0.35, 0.01, 0.1, dk); f.box('inn', 0, f.len, y, y + 0.14, 0.02, 0.13, g(DARK, 0.06), true); }); return f; };
    back(L.i0, d0), back(d0 + 0.3, L.i1); { const f = new Face(k, P(d0 + 0.3, L.t0), P(d0, L.t0)); f.box('inn', 0, f.len, y + 2.5, y + H + 0.35, -0.02, 0.02, cop, true), f.box('face', 0.1, f.len - 0.1, y + 2.6, y + 3.1, 0.02, 0.1, sh(rgb(40, 62, 110), 0.4, 0.8)), f.letters('seoulstn_in_member', f.len / 2, y + 2.74, 0.24, { col: rgb(218, 220, 224), d: 0.105, t: 0, day: 0.5, night: 1 }); }
    k.detail(() => {
      for (let i = L.i0 + 0.15; i < L.i1; i += 0.24) { const a = P(i, 0.02), b = P(i + 0.05, 0.11); k.bar('lamp', up(a, y + H - 0.03), up(b, y + H - 0.03), 0.1, 0.04, { col: rgb(250, 250, 255) }); }
      for (const i of [6.9, 7.3, 7.7]) { const f = new Face(k, P(i - 0.1, 0.085), P(i + 0.1, 0.085)), w = f.len, t = facing(f); f.box('inn', 0, w, y + 0.66, y + 0.72, -0.3, 0.3, g(rgb(176, 146, 106), 0.25), true), f.box('inn', w / 2 - 0.05, w / 2 + 0.05, y, y + 0.66, -0.05, 0.05, g(DARK, 0.1)); for (const [u, s] of [[w * 0.25, 1], [w * 0.75, 1], [w * 0.25, -1], [w * 0.75, -1]]) { const p = f.at(u, y, -s * 0.62); chair(k, p[0], y, p[2], t + (s > 0 ? 0 : Math.PI), rgb(64, 66, 72)); if (R() < 0.3) person(k, [p[0], y + 0.47, p[2]], t + (s > 0 ? 0 : Math.PI), R, true); } }
      for (let i = 6.2; i < 8.1; i += 0.32) { const p = P(i, 0.122); k.box('inn', p[0], y, p[1], 0.22, 0.42, 0.22, 0, g(rgb(60, 70, 96), 0.15)); }
    });
  }
  k.detail(() => {
    for (const t of [-0.1, 0.118]) strip(k, quad(1, 15, t, t + 0.007), y + 0.012, g(rgb(128, 112, 96), 0.1)); for (let i = 1.5; i < 15; i += 1) strip(k, [P(i, -0.1), P(i + 0.035, -0.1), P(i + 0.035, 0.118), P(i, 0.118)], y + 0.01, g(rgb(128, 112, 96), 0.1));
    for (const q of UP.filter((e) => e[6] === F3)) thing(k, q, R);
    spots(k, along(k, 1, 15, -0.03), 2, 120, F4 - 1.14, 0, 3.6, 3.4, 0.13);
    for (const [i, id, c] of [[8.6, 'seoulstn_in_exit1', INK], [5.6, 'seoulstn_in_exit3', INK]] as const) { const f = new Face(k, P(i, -0.02), P(i, 0.1)), b = new Face(k, f.b, f.a); for (const e of [f, b]) e.box('face', 0.3, e.len - 0.3, y + 3, y + 3.5, 0, 0.06, sh(YELLOW, 0.4, 0.75)), e.letters(id, e.len / 2, y + 3.14, 0.22, { col: c, d: 0.065, t: 0, day: 0.4, night: 0.8 }); for (const u of [0.6, f.len - 0.6]) k.bar('inn', f.at(u, y + 3.5), f.at(u, y + 4), 0.03, 0.03, g(STEEL)); }
    for (let n = 0; n < 7; n += 2) { const p = P([1.8, 3.9, 5.2, 9, 9.7, 11.9, 13.9][n], [0.1, 0.1, 0.11, 0.1, 0.11, 0.17, 0.1][n]); person(k, up(p, y), (n % 3) * 0.5 - 0.4, R); } // (leaning on the rail, looking down)
    for (let i = 0; i < 12; i++) { const f = along(k, 1.3 + i * 1.1, 1.5 + i * 1.1, 0.131, false), w = f.len / 2; if (i % 4 === 3) continue; k.bar('inn', f.at(w, FLOOR + 4.5, 0), f.at(w, FLOOR + 4.45, 0.3), 0.13, 0.13, g(WHITE, 0.35)), k.bar('inn', f.at(w, FLOOR + 4.45, 0.3), f.at(w, FLOOR + 4.445, 0.33), 0.1, 0.1, g(INK, 0.05)); } // (cameras under the band)
  });
}
function thing(k: Kit, [i, t, hx, hz, h, what, y]: (typeof UP)[number], R: () => number) {
  const f = new Face(k, P(i - 0.05, t), P(i + 0.05, t)), m = f.len / 2, yaw = facing(f);
  if (what === 0) { f.box('inn', m - hx, m + hx, y + h - 0.04, y + h, -hz, hz, g(rgb(60, 58, 58), 0.25), true), f.box('inn', m - 0.04, m + 0.04, y, y + h, -0.04, 0.04, g(DARK, 0.1)); for (const s of [-1, 1]) { const p = f.at(m + s * 0.78, y); chair(k, p[0], y, p[2], yaw - s * 1.571, rgb(48, 48, 50)); if (R() < 0.25) person(k, [p[0], y + 0.47, p[2]], yaw - s * 1.571, R, true); } f.box('inn', m - 0.2, m + 0.15, y + h, y + h + 0.03, -0.15, 0.15, g(WHITE, 0.3)); }
  else if (what === 1) { f.box('inn', m - hx, m + hx, y, y + h * 0.62, -hz, hz, g(rgb(168, 164, 156), 0.24), true); for (let u = -hx + 0.3, n = 0; u < hx; u += 0.45, n++) { const p = f.at(m + u, y + h * 0.58, 0); k.shrub(p[0], p[1], p[2], 0.42 + R() * 0.25, Math.floor(i * 31) + n); } }
  else { const l = g(rgb(168, 130, 88), 0.24); f.box('inn', m - hx, m + hx, y + 0.06, y + 0.16, -hz, hz, l, true); for (const q of [0.3, 0.44, 0.58]) f.box('inn', m - hx, m + hx, y + q, y + q + 0.05, -hz, -hz + 0.05, l, true); for (const e of [0, 1]) { const c = g(e ? rgb(46, 66, 112) : rgb(70, 72, 78), 0.22); f.box('inn', m - hx + 0.04 + e * hx, m - 0.04 + e * hx, y + 0.16, y + 0.42, -hz + 0.06, hz, c, true), f.box('inn', m - hx + 0.04 + e * hx, m - 0.04 + e * hx, y + 0.42, y + 0.74, -hz + 0.06, -hz + 0.24, c, true); } if (R() < 0.4) person(k, f.at(m - 0.4, y + 0.44, 0.05), yaw, R, true); }
}

/** The fourth floor: six restaurants along a street, tables with a view of the hall, troughs of green. */
export function restaurants(k: Kit) {
  const R = rng(651), y = F4;
  railing(k, 1, 8.7, -0.022, y), railing(k, 10.1, 15, -0.022, y), railing(k, 8.7, 10.1, -0.131, y);
  { const f = new Face(k, P(8.7, -0.13), P(8.7, -0.02)); f.pane(0, f.len, y, y + 1.1, 0, 0.06, 1), k.bar('inn', f.at(0, y + 1.1), f.at(f.len, y + 1.1), 0.06, 0.06, g(STEEL, 0.3)); }
  for (const [j, r] of ROOMS.filter((q) => q.y === F4).entries()) { const f = roomOf(k, r, 3.7, 80 + j, { fascia: 0.95, sign: 0.46 }); if (j % 2 === 0) k.detail(() => { f.box('inn', 0.5, 1.3, y, y + 1.2, 0.3, 0.36, g(DARK), true), f.rect('face', 0.55, 1.25, y + 0.5, y + 1.15, 0.37, sh(rgb(196, 180, 146), 0.35, 0.7)); }); }
  k.detail(() => {
    for (const q of UP.filter((e) => e[6] === F4)) thing(k, q, R);
    for (let i = 1.3; i < 15; i += 0.28) { const p = P(i, -0.175); k.box('lamp', p[0], 19.86, p[1], 0.11, 0.03, 0.11, 0, { col: rgb(255, 240, 214) }, true); } // (round lamps of the street)
    for (let i = 1.5; i < 14.8; i += 0.5) if (i < 8.5 || i > 10.2) { const p = P(i, -0.065); k.bar('inn', up(p, 19.9), up(p, 18.6), 0.015, 0.015, g(DARK)), k.box('inn', p[0], 18.35, p[1], 0.17, 0.25, 0.17, i, { col: rgb(255, 226, 172), aux: [1.7, 9, 1] }); }
    for (let n = 0; n < 5; n++) person(k, up(P(1.9 + n * 1.9 + R() * 0.6, -0.15 - R() * 0.05), y), n % 2 ? 1.5 : -1.5, R);
  });
}
