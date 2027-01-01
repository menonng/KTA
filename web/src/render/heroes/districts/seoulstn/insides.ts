// The rooms inside 서울역 (inplan.ts ROOMS) drawn: walls, ceiling and lamps, a front of glass or none, the name over it, and what stands
// in them by trade: the same pieces that walk.ts makes one walk round.
import { disc, guest, I, shelves } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { DOOR, fit, inRoom, type Room } from './inplan';

export type Rnd = () => number;
/** A colour less strong and darker (the picture's own curve puts both back). */
const calm = (c: RGB, s: number, k: number): RGB => { const m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [(m + (c[0] - m) * s) * k, (m + (c[1] - m) * s) * k, (m + (c[2] - m) * s) * k]; };
/** Something indoors with its own share of the lamps' light. */
export const g = (c: RGB, glow = 0.2, deep = 4): Look => I(calm(c, 0.72, 0.78), deep, glow * 0.5);
export const sh = (c: RGB, day = 0.45, night = 0.95): Look => ({ col: calm(c, 0.85, 0.9), aux: [day * 0.62, night * 0.85, 0] });
export const WHITE = rgb(198, 198, 194), INK = rgb(34, 38, 48), WOOD = rgb(168, 130, 88), STEEL = rgb(164, 168, 170), DARK = rgb(44, 46, 50), BLUE = rgb(40, 64, 118), YELLOW = rgb(190, 150, 58);
const COATS: RGB[] = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(70, 86, 74), rgb(190, 184, 174), rgb(96, 44, 48), rgb(54, 72, 110)], HAIR: RGB[] = [rgb(24, 21, 20), rgb(44, 33, 28), rgb(74, 54, 40)];
export const pick = <T,>(r: Rnd, l: readonly T[]) => l[Math.floor(r() * l.length) % l.length];
/** Somebody there; of the seats only a part is taken (a figure is some 700 triangles). */
export const person = (k: Kit, p: V3, yaw: number, r: Rnd, sits = false) => void ((!sits || r() < 0.45) && guest(k, p[0], p[1], p[2], yaw, sits, pick(r, COATS), pick(r, HAIR), 3));
export const facing = (f: Face) => Math.atan2(f.n[0], f.n[1]);

/** Floor, ceiling or wall pieces with the indoor material's tiles (1000), panels (2000), laid ceiling (3000). */
export const sheet = (k: Kit, a: V3, b: V3, c: V3, d: V3, l: Look, o: 0 | 1000 | 2000 | 3000 = 0) => {
  const w = Math.hypot(b[0] - a[0], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), fl = o === 1000 || o === 3000, x = (q: V3): V2 => [o + (fl ? q[0] - 3900 : 0), fl ? q[2] - 250 : 0];
  k.quad('inn', a, b, c, d, l, fl ? [x(a), x(b), x(c), x(d)] : o ? [[o, 0], [o + w, 0], [o + w, h], [o, h]] : undefined);
};
/** A flat polygon as floor or ceiling (convex along a strip: pairs from both long sides). */
export function strip(k: Kit, q: V2[], y: number, l: Look, down = false, m = 1000 as 1000 | 3000) {
  const n = q.length / 2; for (let i = 0; i + 1 < n; i++) { const a = q[i], b = q[i + 1], c = q[q.length - 2 - i], d = q[q.length - 1 - i], V = (p: V2): V3 => [p[0], y, p[1]]; if (down) sheet(k, V(a), V(b), V(c), V(d), l, m); else sheet(k, V(d), V(c), V(b), V(a), l, m); }
}
/** The light a lamp throws on the floor under it: strongest in the middle, gone at r (mats.ts `wash`: after dark). */
export function pool(k: Kit, x: number, y: number, z: number, r: number, c: RGB) {
  const b = k.buf('wash'), up: V3 = [0, 1, 0], v = (a: number, q: number, s: number) => b.vert([x + Math.cos(a) * r * q - k.cx, y, z + Math.sin(a) * r * q - k.cz], up, [0, 0], shade(c, s * 0.3), [0, 0, 0]), n = 10;
  for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, e = ((i + 1) / n) * 6.2832; v(p, 0, 1), v(e, 0.5, 0.5), v(p, 0.5, 0.5), v(p, 0.5, 0.5), v(e, 0.5, 0.5), v(e, 1, 0), v(p, 0.5, 0.5), v(e, 1, 0), v(p, 1, 0); }
}
/** A chair (or stool) turned by yaw. */
export function chair(k: Kit, x: number, y: number, z: number, yaw: number, c: RGB, back = true) {
  const C = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): V2 => [x + a * C + b * s, z - a * s + b * C];
  k.box('inn', x, y + 0.42, z, 0.2, 0.05, 0.2, yaw, g(c)); if (back) { const p = at(0, -0.19); k.box('inn', p[0], y + 0.47, p[1], 0.19, 0.38, 0.02, yaw, g(c)); }
  for (const [a, b] of [[-0.16, -0.16], [0.16, 0.16], [-0.16, 0.16], [0.16, -0.16]]) { const p = at(a - 0.014, b - 0.014), q = at(a + 0.014, b + 0.014); k.quad('inn', [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.42, q[1]], [p[0], y + 0.42, p[1]], g(DARK, 0.1)); } // (legs as slips: the material is seen from both sides)
}
/** Hung lamps of a ceiling, every so often. */
export function spots(k: Kit, f: Face, u0: number, u1: number, y: number, d0: number, d1: number, s: number, r = 0.11) { for (let d = d0; d < d1; d += s) for (let u = u0 + s / 2; u < u1; u += s) disc(k, f.at(u, y, -d), r, I(rgb(255, 244, 222), 9, 3), 6); }
/** A lit name on a board: its board and the letters. */
export function named(f: Face, id: string, u: number, y: number, h: number, c: RGB, o: { board?: RGB; w?: number; bh?: number; d?: number; glow?: number } = {}) {
  const d = o.d ?? 0.1; if (o.board) f.box('face', u - (o.w ?? 3) / 2, u + (o.w ?? 3) / 2, y - 0.14, y - 0.14 + (o.bh ?? h + 0.28), d - 0.08, d, sh(o.board, 0.3, 0.55));
  f.letters(id, u, y, h, { col: c, d, t: o.board ? 0.01 : 0.05, day: o.glow ?? 0.45, night: 1.1, fit: undefined });
}

type Dress = { wall: RGB; floor: RGB; ceil: RGB; band: RGB; ink: RGB; top: RGB; seat: RGB; wood?: boolean };
const D = (wall: RGB, floor: RGB, ceil: RGB, band: RGB, ink: RGB, top: RGB = WOOD, seat: RGB = DARK): Dress => ({ wall, floor, ceil, band, ink, top, seat });
const GRANITE = rgb(150, 146, 138), OAKF = rgb(150, 116, 78), PALE = rgb(200, 198, 192);
const LOOK: Record<string, Dress> = {
  seoulstn_st_cvs: D(WHITE, PALE, WHITE, rgb(104, 58, 130), rgb(222, 224, 216)), seoulstn_in_gift: D(rgb(196, 184, 164), OAKF, rgb(90, 80, 70), rgb(52, 60, 74), rgb(220, 206, 170)), seoulstn_st_cafe: D(rgb(104, 82, 66), rgb(118, 92, 68), rgb(56, 52, 50), rgb(36, 34, 34), rgb(216, 204, 182), rgb(120, 86, 58), rgb(70, 50, 38)),
  seoulstn_st_pastry: D(rgb(190, 166, 130), OAKF, rgb(86, 72, 60), rgb(30, 38, 52), rgb(216, 210, 196)), seoulstn_in_toys: D(rgb(202, 190, 176), rgb(170, 140, 104), WHITE, rgb(146, 104, 70), rgb(222, 218, 210)), seoulstn_st_food: D(rgb(150, 60, 50), rgb(120, 112, 106), rgb(60, 58, 58), rgb(32, 32, 34), rgb(200, 62, 54), rgb(196, 180, 156), rgb(156, 52, 44)),
  seoulstn_st_burger: D(rgb(196, 168, 76), rgb(140, 136, 130), rgb(66, 64, 62), rgb(34, 34, 36), rgb(214, 180, 66), rgb(176, 148, 104), rgb(60, 58, 56)), seoulstn_in_pharm: D(WHITE, PALE, WHITE, rgb(52, 110, 88), rgb(220, 224, 218)), seoulstn_in_books: D(rgb(130, 98, 68), OAKF, rgb(196, 190, 178), rgb(60, 72, 62), rgb(214, 206, 186)),
  seoulstn_st_noodle: D(rgb(186, 164, 130), rgb(126, 104, 80), rgb(80, 66, 54), rgb(70, 46, 34), rgb(222, 206, 170)), seoulstn_in_forces: D(rgb(200, 186, 166), rgb(150, 120, 90), WHITE, WHITE, rgb(70, 84, 112)), seoulstn_in_goods: D(WHITE, PALE, WHITE, WHITE, rgb(168, 64, 84)), seoulstn_in_travel: D(rgb(196, 204, 204), PALE, WHITE, WHITE, rgb(52, 130, 138)),
  seoulstn_in_bread: D(rgb(170, 140, 104), OAKF, rgb(76, 66, 58), rgb(56, 74, 64), rgb(222, 210, 180)), seoulstn_in_hollos: D(rgb(120, 110, 100), rgb(112, 92, 72), rgb(52, 50, 50), rgb(40, 38, 38), rgb(214, 196, 164), rgb(134, 96, 62)), seoulstn_in_queen: D(rgb(128, 60, 42), rgb(112, 104, 98), rgb(56, 52, 50), rgb(96, 52, 34), rgb(222, 196, 150), rgb(150, 104, 66), rgb(150, 66, 44)),
  seoulstn_in_mill: D(rgb(196, 182, 158), rgb(138, 110, 80), rgb(90, 76, 62), rgb(176, 158, 128), rgb(74, 52, 36)), seoulstn_in_naeng: D(rgb(186, 190, 186), rgb(140, 134, 124), rgb(70, 72, 74), rgb(40, 62, 84), rgb(222, 222, 214)), seoulstn_in_sushi: D(rgb(170, 140, 104), rgb(120, 92, 66), rgb(50, 46, 42), rgb(36, 34, 34), rgb(216, 190, 140), rgb(186, 148, 104)),
  seoulstn_in_beef: D(rgb(70, 66, 64), rgb(96, 90, 84), rgb(38, 38, 40), rgb(30, 30, 32), rgb(206, 176, 120), rgb(80, 60, 46)), seoulstn_in_peach: D(rgb(130, 52, 44), rgb(110, 88, 70), rgb(60, 44, 40), rgb(106, 34, 32), rgb(224, 196, 130), rgb(100, 60, 44)), seoulstn_in_middle: D(rgb(186, 178, 164), rgb(170, 166, 158), rgb(150, 146, 138), rgb(196, 190, 176), rgb(60, 52, 46), rgb(196, 176, 146), rgb(130, 96, 66)),
  seoulstn_in_court: D(rgb(196, 184, 164), GRANITE, rgb(186, 182, 172), rgb(66, 56, 48), rgb(222, 206, 170), rgb(186, 156, 116), rgb(150, 110, 72)), seoulstn_in_wait: D(rgb(190, 180, 164), rgb(162, 160, 154), rgb(190, 186, 178), rgb(120, 92, 66), rgb(222, 214, 196)),
};
const PLAIN = D(WHITE, GRANITE, WHITE, INK, rgb(222, 224, 226));
const WARES: RGB[] = [rgb(176, 70, 56), rgb(60, 88, 124), rgb(206, 196, 172), rgb(76, 108, 82), rgb(196, 158, 84), rgb(128, 90, 120), rgb(160, 150, 138)];

/** One room (not those of windows and machines, which hallin.ts draws whole): `H` its clear height. */
export function roomOf(k: Kit, r: Room, H: number, seed: number, o: { sign?: number; fascia?: number } = {}) {
  const R = rng(seed * 97 + 5), d = LOOK[r.name] ?? PLAIN, f = new Face(k, r.a, r.b), y = r.y, w = r.w, V = (u: number, v: number, h: number): V3 => { const p = inRoom(r, u, v); return [p[0], y + h, p[1]]; }, yaw = facing(f);
  const X = (u: number, v: number) => w / 2 + (u - w / 2) * (1 - v * r.q), bx = (u0: number, u1: number, v0: number, v1: number, h0: number, h1: number, c: RGB, glow = 0.2) => { const m = (v0 + v1) / 2; f.box('inn', X(u0, m), X(u1, m), y + h0, y + h1, -v1, -v0, g(c, glow, 2 + v0), true); };
  const who = (u: number, v: number, turn: number, sits = false, seat = 0.47) => { const p = V(u, v, sits ? seat : 0); person(k, p, yaw + turn, R, sits); };
  // ---- the shell: floor, three walls, ceiling, lamps
  sheet(k, V(0, r.d, 0.012), V(0, 0, 0.012), V(w, 0, 0.012), V(w, r.d, 0.012), g(d.floor, 0.12), 1000), sheet(k, V(0, 0, H), V(0, r.d, H), V(w, r.d, H), V(w, 0, H), g(d.ceil, 0.16), 3000);
  sheet(k, V(0, r.d, 0), V(w, r.d, 0), V(w, r.d, H), V(0, r.d, H), g(d.wall, 0.2), 2000), sheet(k, V(0, 0, 0), V(0, r.d, 0), V(0, r.d, H), V(0, 0, H), g(shade(d.wall, 0.92), 0.18), 2000), sheet(k, V(w, r.d, 0), V(w, 0, 0), V(w, 0, H), V(w, r.d, H), g(shade(d.wall, 0.92), 0.18), 2000);
  for (const u of [0, w]) f.box('inn', Math.max(0, u - 0.12), Math.min(w, u + 0.12), y, y + H, -0.3, 0.06, g(shade(d.band, 0.9), 0.16));
  k.detail(() => spots(k, f, 0.6, w - 0.6, y + H - 0.03, 0.9, r.d - 0.4, r.kind === 'conv' || r.kind === 'pharm' ? 1.7 : 2.1, r.kind === 'conv' ? 0.3 : 0.12));
  // ---- its front: the band with the name, glass to both sides of a wide doorway
  const top = o.fascia ?? 0.75, B = H - top;
  f.box('inn', 0, w, y + B, y + H, -0.25, 0.09, g(d.band, 0.18), true), f.letters(r.name, w / 2, y + B + top * 0.27, o.sign ?? Math.min(0.46, top * 0.55), { col: d.ink, d: 0.1, t: 0.03, day: 0.5, night: 1.15 }), f.box('lamp', 0.3, w - 0.3, y + B - 0.03, y + B, -0.12, -0.04, { col: rgb(255, 236, 200) }, true);
  if (!r.open) k.detail(() => {
    const fr = g(shade(d.band, 1.1), 0.14);
    for (const [a, b] of [[0.1, w / 2 - DOOR], [w / 2 + DOOR, w - 0.1]]) { f.pane(a, b, y + 0.1, y + B, 0, 0.06, 0.8), f.box('inn', a, b, y, y + 0.12, -0.06, 0.06, fr, true); const n = Math.max(1, Math.round((b - a) / 1.6)); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('inn', u - 0.035, u + 0.035, y, y + B, -0.06, 0.06, fr); } f.box('inn', a, b, y + 2.4, y + 2.46, -0.05, 0.05, fr, true); }
    for (const s of [-1, 1]) { const u = w / 2 + s * (DOOR + 0.55); f.rect('face', u - 0.3, u + 0.3, y + 1.1, y + 1.95, 0.03, sh(pick(R, WARES), 0.3, 0.6)), f.rect('face', u - 0.22, u + 0.22, y + 1.5, y + 1.86, 0.035, sh(rgb(214, 208, 196), 0.3, 0.6)); } // (a bill on the glass)
  });
  // ---- what stands in it
  const ware = r.kind === 'pharm' || r.kind === 'beauty' ? 'g_beauty' : r.kind === 'bakery' ? 'g_bakery' : 'g_game';
  k.detail(() => {
    for (const [what, u0, u1, v0, v1, h] of fit(r)) {
      const m = (u0 + u1) / 2, n = (v0 + v1) / 2;
      if (what === 'gond') {
        bx(m - 0.14, m + 0.14, v0, v1, 0, h, rgb(190, 190, 186)), bx(u0, u1, v0, v1, 0, 0.12, rgb(120, 122, 124));
        for (const s of [-1, 1]) { const a = inRoom(r, m + s * 0.14, s < 0 ? v1 : v0), b = inRoom(r, m + s * 0.14, s < 0 ? v0 : v1), q = new Face(k, a, b); shelves(k, q, 0.02, q.len - 0.02, y + 0.12, y + h, 0.01, 4, ware, seed + Math.floor(u0 * 3) + s, rgb(220, 218, 212), 0.3, 2); }
      } else if (what === 'wall' && r.kind === 'conv') { // the cold shelves: lit within, glass doors
        bx(u0, u1, v0, v1, h, h + 0.35, rgb(104, 58, 130), 0.5), shelves(k, f, X(u0, n), X(u1, n), y + 0.15, y + h, -v1 + 0.02, 5, 'g_game', seed + 3, rgb(226, 230, 228), 0.75, 2), bx(u0, u1, v0, v1, 0, 0.15, DARK), f.pane(X(u0, n), X(u1, n), y + 0.15, y + h, -v0, 0.05, 0.9);
        for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / Math.round((u1 - u0) / 0.8)) bx(u - 0.02, u + 0.02, v0 - 0.02, v0 + 0.02, 0.1, h, STEEL);
      } else if (what === 'wall' && r.kind === 'wait') { // shelves of books and plants, a screen in the middle
        bx(u0, u1, v0, v1, 0, 0.5, WOOD); for (let j = 1; j < 5; j++) bx(u0, u1, v0, v1, j * 0.5 - 0.02, j * 0.5 + 0.02, WOOD);
        for (let u = u0 + 0.3; u < u1 - 0.4; u += 0.5 + R() * 0.5) for (let j = 1; j < 4; j++) if (R() < 0.7) bx(u, u + 0.12 + R() * 0.3, v0 + 0.05, v1, j * 0.5 + 0.02, j * 0.5 + 0.2 + R() * 0.2, pick(R, WARES));
      } else if (what === 'wall' || what === 'side') {
        const q = what === 'wall' ? f.part(X(u0, n), X(u1, n), -v1 + 0.02) : u0 < w / 2 ? new Face(k, inRoom(r, u0, v0), inRoom(r, u0, v1)) : new Face(k, inRoom(r, u1, v1), inRoom(r, u1, v0));
        for (let a = 0, s = Math.max(1, Math.round(q.len / 2.4)); a < s; a++) shelves(k, q, (q.len * a) / s + 0.02, (q.len * (a + 1)) / s - 0.02, y + 0.1, y + h, 0, what === 'wall' ? 5 : 4, ware, seed * 3 + a + Math.floor(u0), r.kind === 'goods' || r.kind === 'pharm' ? rgb(222, 220, 214) : rgb(170, 134, 92), 0.42, 2);
        if (r.kind === 'toys') for (let a = 0.4; a < q.len - 0.3; a += 0.62) { const c = pick(R, [rgb(206, 170, 96), rgb(196, 130, 110), rgb(150, 168, 190), rgb(206, 198, 186)]); q.box('inn', a - 0.17, a + 0.17, y + h, y + h + 0.3, 0.05, 0.3, g(c, 0.3)), q.box('inn', a - 0.13, a + 0.13, y + h + 0.3, y + h + 0.54, 0.08, 0.28, g(c, 0.3)); } // (soft toys on top)
      } else if (what === 'tab') {
        bx(u0, u1, v0, v1, h - 0.06, h, d.top), bx(u0 + 0.1, u1 - 0.1, v0 + 0.1, v1 - 0.1, 0, h - 0.06, shade(d.top, 0.7));
        for (let a = u0 + 0.06; a < u1 - 0.2; a += 0.27) for (let b = v0 + 0.06; b < v1 - 0.2; b += 0.3) { const c = ware === 'g_bakery' ? pick(R, [rgb(190, 134, 74), rgb(168, 108, 56), rgb(206, 164, 104)]) : pick(R, WARES); bx(a, a + 0.2, b, b + 0.22, h, h + 0.06 + R() * (ware === 'g_bakery' ? 0.06 : 0.16), c, 0.28); }
        if (r.kind === 'bakery') f.pane(X(u0, n), X(u1, n), y + h, y + h + 0.42, -v0, 0.04, 0.8);
      } else if (what === 'till' || what === 'bar') {
        bx(u0, u1, v0, v1, 0, h - 0.06, what === 'bar' ? shade(d.band, 1.25) : shade(d.top, 1.05)), bx(u0 - 0.05, u1 + 0.05, v0 - 0.06, v1 + 0.06, h - 0.06, h, rgb(196, 190, 180), 0.24);
        for (let u = u0 + 0.7; u < u1 - 0.3; u += 2.4) { bx(u - 0.19, u + 0.19, n - 0.03, n + 0.03, h + 0.06, h + 0.36, INK), f.rect('face', X(u - 0.16, v0), X(u + 0.16, v0), y + h + 0.09, y + h + 0.33, -n + 0.045, sh(rgb(110, 150, 168))); who(u + 0.3, v1 + 0.45, 0); }
        if (what === 'bar') { // the kitchen behind it under the lit bill of fare
          const B2 = -r.d + 0.03, a = X(u0, r.d), b = X(u1, r.d);
          if (r.kind === 'court') { const j = Math.round((m - 0.8) / ((w - 1.6) / 5) - 0.5); f.box('inn', a - 0.1, b + 0.1, y + 2.45, y + 3.05, -v1 - 0.1, -v0 + 0.1, g([rgb(146, 66, 50), rgb(190, 130, 60), rgb(120, 40, 40), rgb(74, 92, 70), rgb(60, 70, 92)][j] ?? d.band, 0.3), true), f.letters(`seoulstn_in_c${j + 1}`, X(m, v0), y + 2.6, 0.32, { col: rgb(224, 216, 200), d: -v0 + 0.11, t: 0.01, day: 0.5, night: 1.1 }); }
          for (let u = a + 0.15, s = (b - a - 0.3) / Math.max(1, Math.round((b - a) / 2.6)); u < b - 0.3; u += s) f.pic('menu', u + 0.05, u + s - 0.05, y + 1.75, y + 2.35, B2, 0.8, 2);
          bx(u0, u1, r.d - 0.65, r.d - 0.05, 0, 0.92, STEEL); for (let u = u0 + 0.5; u < u1 - 0.5; u += 1.3) bx(u, u + 0.55, r.d - 0.6, r.d - 0.15, 0.92, 1.25 + R() * 0.3, pick(R, [STEEL, DARK, rgb(120, 124, 126)]));
          if (r.kind !== 'bakery') f.box('pane', X(u0, n) + 0.1, X(m, n), y + h, y + h + 0.36, -v1 + 0.05, -v0 - 0.05, { col: [1, 1, 1], aux: [0.05, 0.8, 0] }); for (let u = u0 + 0.2; u < m - 0.2; u += 0.28) bx(u, u + 0.2, n - 0.15, n + 0.15, h, h + 0.08, pick(R, [rgb(196, 150, 90), rgb(206, 196, 170), rgb(150, 70, 54)]), 0.35);
        }
      } else if (what === 'table') {
        const q = V(m, n, 0), four = r.kind === 'court'; bx(u0, u1, v0, v1, h - 0.04, h, d.top, 0.24), bx(m - 0.04, m + 0.04, n - 0.04, n + 0.04, 0, h - 0.04, DARK, 0.1), bx(m - 0.22, m + 0.22, n - 0.2, n + 0.2, 0, 0.03, DARK, 0.1);
        for (const s of [-1, 1]) for (const e of four ? [-0.27, 0.27] : [0]) { const p = four ? V(m + e, n + s * 0.68, 0) : V(m + s * 0.68, n, 0), t = Math.atan2(q[0] - p[0], q[2] - p[2]), a = four ? yaw + (s > 0 ? 0 : Math.PI) : t; chair(k, p[0], y, p[2], a, d.seat); if (R() < (r.kind === 'dine' ? 0.3 : 0.24)) person(k, [p[0], y + 0.47, p[2]], a, R, true); }
        if (R() < 0.6) bx(m - 0.14, m + 0.1, n - 0.1, n + 0.1, h, h + 0.04, rgb(206, 200, 188), 0.3);
        if (r.kind === 'dine' || r.kind === 'cafe') { const p = V(m, n, 2.15); k.bar('inn', p, [p[0], y + H, p[2]], 0.012, 0.012, g(DARK)), k.box('inn', p[0], p[1] - 0.1, p[2], 0.14, 0.14, 0.14, 0.6, I(rgb(255, 222, 166), 9, 2)); }
      } else if (what === 'sofa') { // oak frames with dark cushions, two and two
        bx(u0, u1, v0, v1, 0.06, 0.16, WOOD); for (const u of [u0, m, u1]) bx(u - 0.03, u + 0.03, v0, v1, 0, 0.6, WOOD, 0.24); for (const q of [0.3, 0.44, 0.58]) bx(u0, u1, v1 - 0.05, v1, q, q + 0.05, WOOD, 0.24);
        for (const [a, b, c] of [[u0, m, rgb(70, 72, 78)], [m, u1, rgb(46, 66, 112)]] as [number, number, RGB][]) bx(a + 0.05, b - 0.05, v0 + 0.02, v1 - 0.08, 0.16, 0.42, c), bx(a + 0.05, b - 0.05, v1 - 0.24, v1 - 0.06, 0.42, 0.74, c); if (R() < 0.45) who(u0 + 0.45, n - 0.05, 0, true, 0.42);
      } else if (what === 'desk') {
        bx(u0, u1, v0, v1, h - 0.07, h, rgb(206, 206, 200), 0.3), bx(u0, u0 + 0.12, v0, v1, 0, h, rgb(206, 206, 200), 0.3); for (let u = u0 + 0.7; u < u1 - 0.3; u += 0.95) { const p = V(u, v1 + 0.35, 0); chair(k, p[0], y, p[2], yaw, rgb(150, 116, 78)); if (R() < 0.5) person(k, [p[0], y + 0.47, p[2]], yaw, R, true); }
      }
    }
    if (r.kind === 'forces' || r.kind === 'travel') for (let i = 0; i < 3; i++) { const u = X(w * (0.2 + i * 0.3), r.d); f.box('inn', u - 0.95, u + 0.95, y + 1.9, y + 2.95, -r.d, -r.d + 0.06, g(INK)), f.rect('face', u - 0.9, u + 0.9, y + 1.95, y + 2.9, -r.d + 0.07, sh([rgb(54, 110, 74), rgb(48, 78, 140), rgb(40, 46, 62)][i], 0.5, 0.8)); for (let j = 0; j < 4; j++) f.rect('face', u - 0.7, u + 0.3 - j * 0.15, y + 2.05 + j * 0.2, y + 2.13 + j * 0.2, -r.d + 0.075, sh(rgb(206, 208, 200), 0.5, 0.8)); }
    if (['gift', 'toys', 'goods', 'books', 'pharm', 'conv'].includes(r.kind)) for (let i = 0; i < 2; i++) who(w / 2 + (i ? 0.9 : -1) * (0.3 + R() * 0.3), 1.2 + R() * (r.d - 4.4), R() * 6.28);
  });
  return f;
}
