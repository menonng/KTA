// The hall of 서울역 from within (2F 맞이방): along its southern side the ticket windows and machines, the soldiers' lounge, the goods of
// small makers, the travel centre, the two doorways to the tracks under their boards; along the northern side the shops under the gallery
// and the way to the outlet; seats, tubs of green, trolleys, the information desk; the outlet's floor behind. inplan.ts has where.
import { guest, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { FLOOR, INHALL, OUTLET, P, RACKS, ROOMS, SOUTH, at, gO, inRoom, quad } from './inplan';
import { BLUE, DARK, INK, STEEL, WHITE, WOOD, YELLOW, facing, g, person, pick, roomOf, sh, sheet, spots, strip, type Rnd } from './insides';

const up = (p: V2, y: number): V3 => [p[0], y, p[1]];
/** A face along the curve between two bays at a share of the hall, seen from the hall's middle. */
export const along = (k: Kit, i0: number, i1: number, t: number, south = t > 0.5) => new Face(k, P(south ? i1 : i0, t), P(south ? i0 : i1, t));
/** A board of the trains: dark, its head, rows in the colours of its lamps. */
export function trains(f: Face, u: number, y: number, w: number, h: number, d: number, seed: number, head: RGB = rgb(26, 44, 84), navy = false) {
  const n = Math.round((h - 0.45) / 0.19); f.box('inn', u - w / 2, u + w / 2, y, y + h, d - 0.16, d, g(navy ? rgb(28, 44, 76) : rgb(24, 27, 30), 0.15), true), f.rect('face', u - w / 2 + 0.06, u + w / 2 - 0.06, y + h - 0.36, y + h - 0.06, d + 0.01, sh(head, 0.35, 0.7));
  f.letters(navy ? 'seoulstn_in_dep2' : 'seoulstn_in_dep', u, y + h - 0.3, 0.2, { col: rgb(220, 222, 214), d: d + 0.015, t: 0, day: 0.6, night: 1.1 });
  for (let r = 0; r < n; r++) for (const [a, b, c] of [[0.03, 0.15, rgb(206, 180, 84)], [0.19, 0.36, rgb(112, 186, 112)], [0.42, 0.52, rgb(206, 180, 84)], [0.57, 0.78, rgb(112, 186, 112)], [0.84, 0.95, rgb(196, 96, 70)]] as const) f.rect('face', u - w / 2 + a * w, u - w / 2 + (b - (((r * 7 + seed) % 4) * 0.018)) * w, y + 0.1 + r * 0.19, y + 0.2 + r * 0.19, d + 0.01, sh(navy ? rgb(190, 200, 212) : c, 0.55, 1));
}
/** A hung sign over a way: yellow for out, navy for the tracks. */
export function wayOver(f: Face, u: number, y: number, w: number, d: number, out: boolean) {
  f.box('face', u - w / 2, u + w / 2, y, y + 0.55, d - 0.14, d, sh(out ? YELLOW : rgb(44, 40, 96), 0.4, 0.75), true); const c = out ? rgb(40, 38, 32) : rgb(216, 218, 224);
  f.letters(out ? 'seoulstn_in_out' : 'seoulstn_in_go', u - w * 0.08, y + 0.17, 0.27, { col: c, d: d + 0.005, t: 0, day: 0.4, night: 0.9 }), f.letters(out ? 'seoulstn_in_out2' : 'seoulstn_in_go2', u + w * 0.33, y + 0.19, 0.15, { col: c, d: d + 0.005, t: 0, day: 0.4, night: 0.9 });
  for (let i = 0; i < 3; i++) f.rect('face', u - w * 0.46 + i * 0.36, u - w * 0.46 + i * 0.36 + 0.28, y + 0.16, y + 0.4, d + 0.005, sh(out ? rgb(70, 60, 40) : [rgb(170, 176, 190), rgb(86, 140, 86), rgb(86, 140, 86)][i], 0.4, 0.9));
}
/** Lockers in two or three rows, a screen in the middle. */
export function lockers(k: Kit, f: Face, u0: number, u1: number, y: number, d0: number, d1: number) {
  f.box('inn', u0, u1, y, y + 2.02, d0, d1, g(rgb(188, 186, 172), 0.22)), f.box('inn', u0 - 0.03, u1 + 0.03, y + 2.02, y + 2.12, d0, d1 + 0.04, g(rgb(84, 86, 88), 0.15)), f.box('inn', u0, u1, y, y + 0.1, d0, d1 + 0.01, g(DARK, 0.1));
  const n = Math.round((u1 - u0) / 0.42), m = Math.floor(n / 2), w = (u1 - u0) / n;
  for (let i = 0; i < n; i++) { const a = u0 + i * w; if (i === m) { f.rect('inn', a + 0.03, a + w - 0.03, y + 0.3, y + 1.9, d1 + 0.012, g(rgb(110, 114, 116), 0.2)), f.rect('face', a + 0.07, a + w - 0.07, y + 1.15, y + 1.6, d1 + 0.02, sh(rgb(64, 130, 84), 0.5, 0.9)); continue; } const rows = i % 5 === 4 ? 4 : 2; for (let j = 0; j < rows; j++) { const b = y + 0.12 + (j * 1.88) / rows, h = 1.88 / rows; f.rect('inn', a, a + w, b - 0.008, b + 0.008, d1 + 0.006, g(rgb(110, 108, 100), 0.1)), f.rect('inn', a + w * 0.68, a + w * 0.82, b + h * 0.3, b + h * 0.7, d1 + 0.008, g(DARK, 0.06)); } f.rect('inn', a - 0.007, a + 0.007, y + 0.1, y + 2, d1 + 0.006, g(rgb(110, 108, 100), 0.1)); }
}
const plant = (k: Kit, x: number, y: number, z: number, r: number, s: number) => { for (let i = 0; i < 3; i++) k.shrub(x + Math.cos(i * 2.1 + s) * r * 0.25, y + i * r * 0.42, z + Math.sin(i * 2.1 + s) * r * 0.25, r * (1 - i * 0.16), s * 7 + i); };

/** The southern side and the floor's own things. */
export function hallSouth(k: Kit) {
  const R = rng(611), y = FLOOR, H = 3.3;
  for (const [j, r] of ROOMS.filter((q) => q.y === FLOOR && q.t === SOUTH).entries()) {
    if (['forces', 'goods', 'travel'].includes(r.kind)) { const f = roomOf(k, r, H, 20 + j, { fascia: 0.75, sign: 0.42 }); k.detail(() => { if (r.kind === 'forces') f.letters('seoulstn_in_forces2', r.w / 2, y + H + 0.18, 0.2, { col: INK, d: 0.12, t: 0.02, day: 0.1, night: 0.6 }); if (r.kind === 'travel') f.letters('seoulstn_in_travel2', r.w / 2, y + H + 0.2, 0.3, { col: rgb(52, 130, 138), d: 0.12, t: 0.03, day: 0.4, night: 1 }); }); continue; }
    const f = new Face(k, r.a, r.b), w = r.w, V = (u: number, v: number, h: number): V3 => up(inRoom(r, u, v), y + h), yaw = facing(f);
    const back = (d: number, c: RGB, top = H) => f.rect('inn', 0, w, y, y + top, -d, g(c, 0.22));
    if (r.kind === 'ticket') { // windows in a row: a counter on a navy foot, clear glass with a slot, clerks, their screens; the board of names over them
      back(4, rgb(186, 192, 196)), sheet(k, V(0, 0, H - 0.02), V(0, 4, H - 0.02), V(w, 4, H - 0.02), V(w, 0, H - 0.02), g(WHITE, 0.3), 3000), sheet(k, V(0, 4, 0.01), V(0, 0, 0.01), V(w, 0, 0.01), V(w, 4, 0.01), g(rgb(110, 114, 120), 0.1), 1000);
      for (const u of [0, w]) { const q = u ? new Face(k, f.xz(w, -4), f.xz(w, 0)) : new Face(k, f.xz(0, 0), f.xz(0, -4)); q.rect('inn', 0, 4, y, y + H, 0, g(WHITE, 0.2)); }
      f.box('inn', 0.4, w - 0.4, y, y + 1.02, -0.95, -0.15, g(rgb(46, 66, 104), 0.2)), f.box('inn', 0.3, w - 0.3, y + 1.02, y + 1.1, -1, -0.02, g(rgb(190, 192, 190), 0.3)), f.pane(0.4, w - 0.4, y + 1.3, y + 2.5, -0.5, 0.05, 0.9);
      f.box('face', 0, w, y + 2.55, y + 3.2, -0.2, 0.14, sh(rgb(34, 42, 78), 0.35, 0.65), true), f.letters('seoulstn_in_ticket', w / 2, y + 2.72, 0.33, { col: rgb(218, 220, 224), d: 0.15, t: 0.01, day: 0.5, night: 1.1 });
      k.detail(() => {
        const n = 12, s = (w - 0.8) / n;
        for (let i = 0; i <= n; i++) f.box('inn', 0.4 + i * s - 0.03, 0.4 + i * s + 0.03, y + 1.1, y + 2.55, -0.56, -0.44, g(STEEL, 0.2));
        for (let i = 0; i < n; i++) { const u = 0.4 + (i + 0.5) * s; f.rect('face', u - 0.24, u + 0.24, y + 2.2, y + 2.44, -0.43, sh(i % 4 === 3 ? rgb(130, 54, 44) : rgb(50, 110, 84), 0.5, 0.9)), f.box('inn', u + 0.25, u + 0.65, y + 1.12, y + 1.46, -0.9, -0.86, g(INK, 0.1)); if (i % 4 !== 3) person(k, V(u, 1.5, 0.62), yaw, R, true); if (R() < 0.6) person(k, V(u + 0.1, -0.5, 0), yaw + Math.PI, R); }
        for (let i = 0; i < 3; i++) f.rect('face', w * (0.2 + i * 0.3) - 1.1, w * (0.2 + i * 0.3) + 1.1, y + 1.5, y + 2.5, -3.98, sh([rgb(60, 92, 140), rgb(190, 180, 150), rgb(70, 110, 96)][i], 0.35, 0.6));
        // the ropes of the queue
        for (const v of [2.3, 3.6]) { for (let u = 2; u < w - 1.5; u += 2.1) { const p = f.xz(u, v); k.tube('inn', p[0], p[1], 0.035, y, y + 0.95, g(STEEL, 0.2), 6), k.tube('inn', p[0], p[1], 0.16, y, y + 0.03, g(STEEL, 0.15), 8); } for (let u = 2; u < w - 3.6; u += 2.1) if (Math.abs(u - w / 2) > 2) k.bar('inn', f.at(u, y + 0.88, v), f.at(u + 2.1, y + 0.88, v), 0.01, 0.05, g(rgb(44, 72, 132), 0.3)); }
        trains(f, w / 2, y + 3.7, 4.6, 1.5, 0.3, 3, rgb(60, 62, 50));
      });
    } else if (r.kind === 'machine') { // a long case, pale green, eight machines and four slim ones; the blue board over them
      f.box('inn', 0.2, w - 0.2, y, y + 2.35, -0.75, -0.35, g(rgb(130, 168, 138), 0.3)), f.box('inn', 0.2, w - 0.2, y + 2.25, y + 2.4, -0.75, 0.1, g(rgb(146, 182, 152), 0.35), true), back(0.74, WHITE);
      k.detail(() => {
        const n = 12, s = (w - 0.8) / n;
        for (let i = 0; i < n; i++) { const u = 0.4 + (i + 0.5) * s; if (i > 3 && i < 8) { f.box('inn', u - 0.1, u + 0.1, y, y + 1.05, -0.3, -0.2, g(WHITE, 0.25)), f.plate('inn', [[u - 0.24, y + 1.02], [u + 0.24, y + 1.02], [u + 0.24, y + 1.8], [u - 0.24, y + 1.8]], -0.25, -0.1, g(rgb(190, 192, 192), 0.3), g(WHITE, 0.2), 'inn'), f.rect('face', u - 0.19, u + 0.19, y + 1.12, y + 1.72, -0.09, sh(rgb(150, 154, 196), 0.5, 0.95)); } else { f.box('inn', u - 0.46, u + 0.46, y, y + 2, -0.5, 0, g(rgb(196, 200, 200), 0.3)), f.box('inn', u - 0.36, u + 0.36, y + 0.85, y + 1.75, -0.02, 0.02, g(rgb(40, 58, 94), 0.2)), f.rect('face', u - 0.28, u + 0.28, y + 1.15, y + 1.65, 0.03, sh(rgb(120, 156, 184), 0.5, 0.95)), f.box('inn', u - 0.3, u + 0.3, y + 0.9, y + 1.06, 0, 0.12, g(INK, 0.15)); } if (R() < 0.35) person(k, V(u, -0.75, 0), yaw + Math.PI, R); }
        for (const e of [0.2, 0.62]) f.box('face', w * e, w * e + 2.9, y + 2.6, y + 3.05, -0.2, 0, sh(INK, 0.3, 0.5), true), f.letters('seoulstn_in_buy', w * e + 1.45, y + 2.72, 0.2, { col: rgb(214, 216, 220), d: 0.01, t: 0, day: 0.5, night: 1 });
        f.box('face', 0.1, w - 0.1, y + 3.45, y + 5.1, 0.02, 0.12, sh(rgb(46, 92, 132), 0.3, 0.6)), f.letters('seoulstn_in_buy2', w / 2, y + 4.2, 0.62, { col: rgb(216, 220, 222), d: 0.13, t: 0, day: 0.45, night: 0.9 }), f.letters('seoulstn_in_buy3', w / 2, y + 3.7, 0.32, { col: rgb(216, 220, 222), d: 0.13, t: 0, day: 0.45, night: 0.9 });
      });
    } else { // lockers along the front; the way in to the toilets, the railway police and the lost goods
      const wc = r.kind === 'toilet', e = wc ? 0.55 : 0.5; f.rect('inn', 0, w * e, y, y + H, -0.78, g(WHITE, 0.22)), lockers(k, f, 0.2, w * e - 0.1, y, -0.76, 0);
      const q = new Face(k, f.xz(w * e + 0.1, -0.78), f.xz(w - 0.05, -0.78)), dd = wc ? 1.1 : 2.6; q.rect('inn', 0, q.len, y + 2.55, y + H, 0.02, g(WHITE, 0.22)), f.rect('inn', w * e, w, y, y + 2.6, -dd - 1.9, g(wc ? rgb(150, 164, 168) : rgb(176, 180, 180), 0.25)), f.box('inn', w * e - 0.06, w * e + 0.12, y, y + H, -dd - 1.9, 0, g(WHITE, 0.22)), f.box('inn', w - 0.1, w, y, y + H, -dd - 1.9, 0, g(WHITE, 0.22)), sheet(k, V(w * e, 0, 2.58), V(w * e, dd + 1.9, 2.58), V(w, dd + 1.9, 2.58), V(w, 0, 2.58), g(WHITE, 0.3), 3000);
      k.detail(() => {
        f.box('face', w * e - 0.3, w, y + 2.55, y + 3.15, -0.3, 0.16, sh(rgb(36, 72, 120), 0.35, 0.65), true), f.letters(wc ? 'seoulstn_in_wc' : 'seoulstn_in_police', w * (e + 1) / 2 - 0.1, y + 2.7, 0.3, { col: rgb(218, 222, 224), d: 0.17, t: 0, day: 0.5, night: 1 });
        f.box('face', 0.3, w * e - 0.3, y + 2.3, y + 2.75, -0.7, -0.5, sh(rgb(40, 76, 128), 0.3, 0.6)), f.letters('seoulstn_in_lock', w * e / 2, y + 2.4, 0.24, { col: rgb(218, 220, 224), d: -0.49, t: 0, day: 0.5, night: 1 });
        if (wc) for (const [u, c] of [[0.3, rgb(50, 84, 140)], [0.75, rgb(160, 66, 74)]] as const) f.rect('face', w * (e + u * (1 - e)) - 0.35, w * (e + u * (1 - e)) + 0.35, y + 1.2, y + 2.1, -dd - 1.88, sh(c, 0.4, 0.8));
        else { f.box('inn', w * 0.56, w - 0.6, y, y + 1.05, -3.3, -2.6, g(WOOD, 0.22)), person(k, V(w * 0.72, 3.7, 0), yaw, R), f.box('face', w * 0.1, w * 0.1 + 2.6, y + 3.6, y + 4.05, 0.05, 0.14, sh(BLUE, 0.3, 0.6)), f.letters('seoulstn_in_lost', w * 0.1 + 1.3, y + 3.7, 0.24, { col: rgb(218, 220, 224), d: 0.15, t: 0, day: 0.5, night: 1 }); }
        spots(k, f, w * e + 0.3, w, y + 2.56, 0.5, dd + 1.5, 1.5);
      });
    }
  }
  // ---- the two doorways: a white frame, signs over them, doors of glass standing open at the hall's own glass, boards, painted ground
  for (const i of [5, 11]) {
    const f = along(k, i, i + 1, SOUTH), w = f.len, q = new Face(k, gO[i + 1], gO[i]), W = q.len;
    f.box('inn', 0, w, y + 2.95, y + H, -0.5, 0.1, g(WHITE, 0.25), true); for (const u of [0.2, w / 2, w - 0.2]) f.box('inn', u - 0.2, u + 0.2, y, y + 3, -0.5, 0.02, g(WHITE, 0.24));
    sheet(k, up(P(i, SOUTH), y + H - 0.05), up(P(i, 1), y + H - 0.05), up(P(i + 1, 1), y + H - 0.05), up(P(i + 1, SOUTH), y + H - 0.05), g(WHITE, 0.3), 3000);
    k.detail(() => {
      wayOver(f, w * 0.26, y + 2.45, 3.6, 0.1, true), wayOver(f, w * 0.74, y + 2.45, 3.6, 0.1, false);
      trains(f, w * 0.5, y + 3.55, 3.5, 1.6, 0.34, i), trains(f, w * 0.17, y + 3.6, 3.1, 1.45, 0.3, i + 1, BLUE, true), f.box('inn', w * 0.83 - 1.45, w * 0.83 + 1.45, y + 3.6, y + 5.05, 0.14, 0.3, g(DARK, 0.1), true); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) f.rect('face', w * 0.83 - 1.4 + a * 1.41, w * 0.83 - 0.02 + a * 1.41, y + 3.65 + b * 0.69, y + 4.32 + b * 0.69, 0.31, sh([rgb(96, 150, 176), rgb(120, 168, 186), rgb(70, 110, 140), rgb(150, 176, 176)][a + b * 2], 0.5, 0.85));
      for (let a = 0; a < 2; a++) { // four leaves slid and swung back, closers, handles
        const u0 = a ? W - 5.3 : 0.9, u1 = a ? W - 0.9 : 5.3; for (const u of [u0, u1]) { q.box('inn', u - 0.06, u + 0.06, y, y + 2.65, -0.1, 0.1, g(STEEL, 0.25)); const l = new Face(k, q.xz(u, 0.1), q.xz(u, 1.15)); for (const s of [0, 1]) { const e = s ? new Face(k, l.b, l.a) : l; e.pane(0.05, e.len - 0.05, y + 0.1, y + 2.4, 0.01, 0.06, 0.9), e.box('inn', 0, e.len, y + 0.05, y + 0.2, -0.02, 0.02, g(STEEL, 0.25)), e.box('inn', 0, e.len, y + 2.4, y + 2.5, -0.02, 0.02, g(STEEL, 0.25)); } } q.box('inn', u0, u1, y + 2.6, y + 2.75, -0.1, 0.1, g(STEEL, 0.25), true);
      }
      for (const [u, c] of [[0.26, YELLOW], [0.74, BLUE]] as const) { const o = (a: number, d: number): V3 => f.at(w * u + a, y + 0.022, d); k.quad('inn', o(-1.9, 2.2), o(1.9, 2.2), o(1.9, 1), o(-1.9, 1), g(c, 0.3)); const e = u < 0.5 ? 1 : -1; k.tri('inn', o(-0.5, 1.6 - e * 0.25), o(0.5, 1.6 - e * 0.25), o(0, 1.6 + e * 0.4), g(u < 0.5 ? INK : WHITE, 0.3)), k.tri('inn', o(0.5, 1.6 - e * 0.25), o(-0.5, 1.6 - e * 0.25), o(0, 1.6 + e * 0.4), g(u < 0.5 ? INK : WHITE, 0.3)); }
      for (let j = 0; j < 4; j++) f.box('lamp', w * (0.14 + j * 0.24) - 0.5, w * (0.14 + j * 0.24) + 0.5, y + H - 0.1, y + H - 0.06, -3.6, -3.3, { col: rgb(255, 250, 238) }, true);
    });
  }
  // ---- on the floor: bands for the blind, the blue line to the other railway; boards hung across the hall, more on the white wall
  k.detail(() => {
    const yel = g(rgb(150, 118, 62), 0.1); strip(k, quad(1.5, 15, 0.775, 0.783), y + 0.02, yel), strip(k, quad(0.6, 15.4, 0.405, 0.412), y + 0.02, g(rgb(50, 86, 122), 0.1)), strip(k, quad(1, 15, 0.19, 0.198), y + 0.02, yel);
    for (const i of [5.25, 5.75, 11.25, 11.75]) strip(k, [P(i, 0.41), P(i, 1), P(i + 0.03, 1), P(i + 0.03, 0.41)].reverse() as V2[], y + 0.021, yel);
    for (const [i, t] of [[8.2, 0.47], [13.3, 0.42]] as const) { const f = new Face(k, P(i, t - 0.13), P(i, t + 0.13)), b = new Face(k, f.b, f.a); for (const [e, n] of [[f, 0], [b, 1]] as const) for (let j = 0; j < 3; j++) trains(e, e.len * (0.17 + j * 0.33), y + 5.1, 3.3, 2, 0.16, j + n, j === 1 ? BLUE : rgb(26, 44, 84), j === 1); for (const u of [0.6, f.len - 0.6]) k.bar('inn', f.at(u, y + 7), f.at(u, 24.6), 0.07, 0.07, g(STEEL)); }
    for (const [i, n] of [[3.4, 1], [13.1, 2]] as const) { const f = along(k, i - 0.25, i + 0.25, SOUTH); trains(f, f.len / 2, y + 3.65, 3, 1.5, 0.3, n); }
    for (const [i, t, hx, hz, h, what] of INHALL) {
      const f = new Face(k, P(i - 0.1, t), P(i + 0.1, t)), m = f.len / 2, yaw = facing(f);
      if (what === 0) { f.box('inn', m - hx, m + hx, y + 0.1, y + 0.16, -0.03, 0.03, g(STEEL, 0.25), true); const s = t > 0.27 ? 1 : -1; for (let j = 0; j < 6; j++) { const u = m - hx + 0.32 + j * 0.64; f.box('inn', u - 0.27, u + 0.27, y + 0.4, y + 0.46, s > 0 ? -0.05 : -0.45, s > 0 ? 0.45 : 0.05, g(rgb(74, 92, 118), 0.25), true), f.box('inn', u - 0.27, u + 0.27, y + 0.46, y + 0.86, s > 0 ? -0.1 : 0.05, s > 0 ? -0.05 : 0.1, g(rgb(74, 92, 118), 0.25), true); if (R() < 0.45) person(k, f.at(u, y + 0.47, s * 0.14), yaw + (s > 0 ? 0 : Math.PI), R, true); } for (const u of [-hx + 0.3, hx - 0.3]) f.box('inn', m + u - 0.03, m + u + 0.03, y, y + 0.4, -0.25, 0.25, g(STEEL, 0.2)); }
      else if (what === 1) { const p = f.xz(m); k.tube('inn', p[0], p[1], 0.72, y, y + 0.95, g(rgb(158, 112, 68), 0.2), 18); for (let a = 0; a < 18; a++) { const c = (a * Math.PI) / 9; k.bar('inn', [p[0] + Math.cos(c) * 0.725, y, p[1] + Math.sin(c) * 0.725], [p[0] + Math.cos(c) * 0.725, y + 0.95, p[1] + Math.sin(c) * 0.725], 0.02, 0.02, g(rgb(96, 64, 40), 0.1)); } k.tube('inn', p[0], p[1], 0.66, y + 0.9, y + 0.96, g(rgb(70, 54, 42), 0.1), 14), plant(k, p[0], y + 0.95, p[1], 0.85, i); }
      else if (what === 2) { f.box('inn', m - hx, m + hx, y + 0.1, y + h, -0.03, 0.03, g(WHITE, 0.3), true), f.box('inn', m - hx - 0.05, m + hx + 0.05, y, y + 0.06, -0.16, 0.16, g(DARK), true); for (const s of [0, 1]) { const e = s ? new Face(k, f.b, f.a) : f; e.rect('face', e.len / 2 - hx + 0.05, e.len / 2 + hx - 0.05, y + h - 0.4, y + h - 0.06, 0.035, sh(BLUE, 0.3, 0.5)); for (let j = 0; j < 7; j++) e.rect('inn', e.len / 2 - hx + 0.1, e.len / 2 + hx - 0.12 - (j % 3) * 0.1, y + 0.4 + j * 0.14, y + 0.45 + j * 0.14, 0.035, g(rgb(110, 114, 122), 0.2)); } }
      else if (what === 3) for (let j = 0; j < 7; j++) { const u = m - hx + 0.25 + j * 0.45, l = g(STEEL, 0.25); f.box('inn', u - 0.03, u + 0.55, y + 0.22, y + 0.27, -0.28, 0.28, l, true); for (const d of [-0.26, 0.26]) k.bar('inn', f.at(u, y + 0.2, d), f.at(u - 0.1, y + 1, d), 0.035, 0.035, l); k.bar('inn', f.at(u - 0.1, y + 1, -0.26), f.at(u - 0.1, y + 1, 0.26), 0.04, 0.04, g(rgb(150, 60, 50), 0.3)); }
      else { const p = f.xz(m); k.tube('inn', p[0], p[1], hx, y, y + 1, g(rgb(44, 70, 122), 0.25), 24), k.tube('inn', p[0], p[1], hx + 0.08, y + 1, y + 1.08, g(WHITE, 0.3), 24), k.tube('inn', p[0], p[1], 0.14, y + 1.08, y + 3.4, g(STEEL, 0.2), 10), k.tube('inn', p[0], p[1], 0.9, y + 2.9, y + 3.5, g(rgb(44, 70, 122), 0.3), 20); for (let a = 0; a < 4; a++) { const c = a * 1.571 + 0.4, e = new Face(k, [p[0] + Math.cos(c) * 0.92 + Math.sin(c), p[1] + Math.sin(c) * 0.92 - Math.cos(c)], [p[0] + Math.cos(c) * 0.92 - Math.sin(c), p[1] + Math.sin(c) * 0.92 + Math.cos(c)]), b = new Face(k, e.b, e.a); b.letters('seoulstn_in_i', 1, y + 3, 0.4, { col: rgb(222, 224, 226), d: 0.03, t: 0.02, day: 0.5, night: 1.1 }); } for (const c of [0.6, 3.6]) person(k, [p[0] + Math.cos(c) * 0.75, y, p[1] + Math.sin(c) * 0.75], Math.PI / 2 - c, R); }
    }
  });
  void guest, void I, void shade, void at, void pick;
}

/** The shops under the gallery and the mouth of the way to the outlet. */
export function hallNorth(k: Kit) {
  for (const [j, r] of ROOMS.filter((q) => q.y === FLOOR && q.t === 0).entries()) { const f = roomOf(k, r, 3.9, 40 + j, { fascia: 1.05, sign: 0.5 }); if (j % 2) k.detail(() => { f.box('face', 0.35, 0.47, FLOOR + 1.9, FLOOR + 2.6, 0.1, 0.85, sh(pick(rng(j), [rgb(60, 88, 124), rgb(150, 66, 52), rgb(76, 108, 82)]), 0.4, 0.9), true); }); }
  const [i0, i1] = OUTLET.way, f = along(k, i0, i1, 0), w = f.len, y = FLOOR;
  // the way to the outlet: slats of timber to both sides, a lit white board with the red name, a screen on the corner
  f.box('face', 0.2, w - 0.2, y + 3, y + 3.9, -0.4, 0.08, sh(rgb(206, 206, 200), 0.55, 0.8), true), f.letters('seoulstn_st_all', w / 2, y + 3.2, 0.5, { col: rgb(160, 36, 40), d: 0.09, t: 0.02, day: 0.3, night: 0.6 });
  k.detail(() => { for (const s of [0, 1]) for (let j = 0; j < 9; j++) { const u = s ? w - 0.3 - j * 0.32 : 0.3 + j * 0.32; f.box('inn', u - 0.05, u + 0.05, y, y + 3, -0.35, -0.05, g(rgb(134, 96, 64), 0.22)); } f.box('inn', 3.3, 4.3, y + 0.3, y + 2.4, -0.3, 0, g(DARK, 0.1), true), f.rect('face', 3.36, 4.24, y + 0.5, y + 2.3, 0.01, sh(rgb(96, 130, 160), 0.5, 0.85)); });
  // the soffit of the gallery with its lamps
  strip(k, quad(1, 15, -0.01, 0.13), y + 3.95, g(rgb(74, 72, 72), 0.16), true, 3000);
  k.detail(() => { for (let i = 1.25; i < 15; i += 0.25) for (const t of [0.035, 0.095]) { const p = P(i, t); k.box('lamp', p[0], y + 3.9, p[1], i % 1 === 0.25 ? 0.5 : 0.12, 0.04, 0.12, 0, { col: rgb(255, 242, 218) }, true); } for (const i of [2.2, 7.2, 12.6]) { const q = new Face(k, P(i, 0.01), P(i, 0.12)), b = new Face(k, q.b, q.a); for (const e of [q, b]) e.box('face', 0.3, e.len - 0.3, y + 3.2, y + 3.7, 0, 0.08, sh(YELLOW, 0.4, 0.75)), e.letters('seoulstn_in_exit1', e.len / 2, y + 3.34, 0.22, { col: INK, d: 0.085, t: 0, day: 0.4, night: 0.8 }); } });
}

/** The outlet behind the shops: white polished tile, lines of light, racks and tables of clothes, names on the walls, figures. */
export function outlet(k: Kit) {
  const R = rng(631), o = OUTLET, y = FLOOR, H = 3.55, [i0, i1] = o.way, a = P(i0, -0.02), b = P(i1, -0.02), W0: V2 = [4006.5, o.z1], W1: V2 = [4023, o.z1], fl = g(rgb(196, 190, 178), 0.2), ce = g(rgb(206, 204, 198), 0.24);
  for (const [q, c, down] of [[y + 0.014, fl, false], [y + H, ce, true]] as const) for (const ring of [[a, b, W1, W0], [[o.x0, o.z1], [o.x1, o.z1], [o.x1, o.z0], [o.x0, o.z0]], [[o.x1, o.out[1]], [4055.6, o.out[1]], [4055.6, o.out[0]], [o.x1, o.out[0]]]] as V2[][]) { const v = ring.map((p) => up(p, q)); if (down) v.reverse(); sheet(k, v[3], v[2], v[1], v[0], c, down ? 3000 : 1000); }
  const C: RGB[] = [rgb(196, 190, 180), rgb(176, 166, 150), rgb(120, 104, 86), rgb(186, 190, 188)], wall = (p: V2, q: V2, c: RGB = C[0]) => { const f = new Face(k, p, q); f.rect('inn', 0, f.len, y, y + H, 0, g(c, 0.24), 2000); return f; };
  wall(a, W0), wall(W1, b), wall([4055.7, o.out[1]], [o.x1, o.out[1]]), wall([o.x1, o.out[0]], [4055.9, o.out[0]]);
  const S: Face[] = [wall([o.x0, o.z1], [o.x0, o.z0], C[1]), wall([o.x0, o.z0], [o.x1, o.z0], C[3]), wall([o.x1, o.z0], [o.x1, o.out[0]]), wall([o.x1, o.out[1]], [o.x1, o.z1], C[1]), wall(W0, [o.x0, o.z1], C[2]), wall([o.x1, o.z1], W1, C[2])];
  for (const z of [275, 282.2, 294, 306]) k.box('lamp', 4019, y + H - 0.04, z, 23, 0.05, 0.13, 0, { col: rgb(244, 246, 255) }, true); k.box('lamp', 4012, y + H - 0.04, 290, 0.13, 0.05, 24, 0, { col: rgb(244, 246, 255) }, true);
  const WEAR: RGB[] = [rgb(40, 42, 48), rgb(196, 188, 174), rgb(150, 130, 104), rgb(72, 84, 104), rgb(112, 118, 104), rgb(150, 76, 62), rgb(176, 150, 118), rgb(120, 128, 136)];
  const hang = (f: Face, u0: number, u1: number, h: number, d: number) => { k.bar('inn', f.at(u0, y + h, d), f.at(u1, y + h, d), 0.03, 0.03, g(STEEL, 0.2)); let c = pick(R, WEAR); for (let u = u0 + 0.08; u < u1 - 0.05; u += 0.13) { if (R() < 0.25) c = pick(R, WEAR); const l = 0.62 + R() * 0.3, q = g(shade(c, 0.85 + R() * 0.3), 0.22), p0 = (e: number, a: number, b: number): V3 => f.at(u + e, y + h - 0.06 - a * l, d + b * (a ? 0.2 : 0.17)); k.quad('inn', p0(0, 1, -1), p0(0, 1, 1), p0(0, 0, 1), p0(0, 0, -1), q), k.quad('inn', p0(0.07, 1, 1), p0(0.07, 1, -1), p0(0.07, 0, -1), p0(0.07, 0, 1), q), k.quad('inn', p0(0, 1, 1), p0(0.07, 1, 1), p0(0.07, 0, 1), p0(0, 0, 1), q); } };
  k.detail(() => {
    const names = ['w2', 'w3', 'w4', 'w1'];
    S.forEach((f, n) => { if (f.len < 5) return; for (let u = 1, j = n; u + 5 < f.len; u += 5.6, j++) { f.box('inn', u, u + 4.9, y, y + 2.6, 0, 0.05, g(shade(C[(j + 1) % 4], 0.9), 0.24)), hang(f, u + 0.3, u + 2.3, 1.7, 0.3), hang(f, u + 2.7, u + 4.6, j % 2 ? 1.7 : 1.05, 0.3), j % 2 || hang(f, u + 2.7, u + 4.6, 2.15, 0.3), f.letters(`seoulstn_in_${names[j % 4]}`, u + 2.45, y + 2.85, 0.34, { col: j % 4 === 3 ? rgb(166, 50, 44) : rgb(60, 56, 52), d: 0.06, t: 0.04, day: 0.2, night: 0.7 }), f.box('lamp', u + 0.2, u + 4.7, y + 2.6, y + 2.64, 0.02, 0.1, { col: rgb(255, 238, 208) }, true); } });
    for (const [x, z, hx, hz, what] of RACKS) {
      const f = new Face(k, [x - hx, z], [x + hx, z]);
      if (what === 0) { hang(f, 0, hx * 2, 1.45, 0); for (const u of [0, hx * 2]) k.bar('inn', f.at(u, y), f.at(u, y + 1.47), 0.035, 0.035, g(STEEL, 0.2)), f.box('inn', u - 0.02, u + 0.02, y, y + 0.04, -hz, hz, g(STEEL, 0.15)); }
      else if (what === 1) { f.box('inn', 0, hx * 2, y + 0.78, y + 0.84, -hz, hz, g(rgb(196, 176, 146), 0.24), true), f.box('inn', 0.1, hx * 2 - 0.1, y, y + 0.78, -hz + 0.1, hz - 0.1, g(rgb(150, 126, 98), 0.2)); for (let u = 0.08; u < hx * 2 - 0.3; u += 0.42) for (const d of [-0.42, 0.06]) { const c = pick(R, WEAR), m = 2 + Math.floor(R() * 4); for (let j = 0; j < m; j++) f.box('inn', u, u + 0.34, y + 0.84 + j * 0.045, y + 0.88 + j * 0.045, d, d + 0.34, g(shade(c, 0.85 + (j % 2) * 0.2), 0.22)); } const p = f.at(hx * 2 + 0.05, y, 0.2); guest(k, p[0], p[1], p[2], 0.3, false, pick(R, WEAR), rgb(214, 210, 204), 2); }
      else if (what === 2) k.box('inn', x, y, z, hx, H, hz, 0, g(rgb(206, 202, 194), 0.24)), k.box('face', x, y + 1.1, z, hx + 0.02, 1.1, hz * 0.7, 0, sh(rgb(120, 136, 150), 0.3, 0.6));
      else { f.box('inn', 0, hx * 2, y, y + 1.02, -hz, hz, g(rgb(110, 92, 74), 0.22), true), f.box('inn', -0.05, hx * 2 + 0.05, y + 1.02, y + 1.1, -hz - 0.05, hz + 0.05, g(WHITE, 0.28), true); for (const u of [0.7, 2.3]) f.box('inn', u - 0.18, u + 0.18, y + 1.12, y + 1.42, -0.03, 0.03, g(INK), true), person(k, f.at(u + 0.3, y, -0.85), 0, R); }
    }
    for (let i = 0; i < 9; i++) person(k, [3998 + R() * 42, y, 272 + Math.floor(R() * 4) * 12 - 3.4 + R() * 0.6], R() * 6.28, R);
    spots(k, new Face(k, [o.x0, o.z0 + 2], [o.x1, o.z0 + 2]), 1, 49, y + H - 0.02, -48, -1, 4, 0.14);
    // the doors under the round corner, standing open
    const f = new Face(k, [4055.35, 271], [4056.1, 267.2]); f.box('inn', 0, f.len, y + 2.6, y + 2.75, -0.1, 0.1, g(STEEL), true), f.box('face', 0.2, f.len - 0.2, y + 2.8, y + 3.3, -0.05, 0.05, sh(rgb(206, 206, 200), 0.5, 0.8), true), f.letters('seoulstn_st_out2', f.len / 2, y + 2.9, 0.3, { col: rgb(160, 36, 40), d: 0.06, t: 0.02, day: 0.3, night: 0.6 });
    for (const u of [0.05, f.len - 0.05]) f.box('inn', u - 0.05, u + 0.05, y - 0.6, y + 2.7, -0.1, 0.1, g(STEEL));
  });
}
