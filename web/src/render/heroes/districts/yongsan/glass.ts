// The two glass towers on either side of the avenue south of the station: the blue hexagon with its white fins, and the
// dark one whose panes answer the sky, cut in two by a slit.
import { Face, rng, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { bed, curtain, DARK, front, inset, L, louvres, people, plant, railing, rgb, STEEL } from './parts';

/** Some lower lights of a curtain wall hung open, tipped out at their feet. */
function open(k: Kit, f: Face, u0: number, u1: number, y0: number, s: number, rows: number, band: number, bay: number, n: number, seed: number, col: RGB) {
  const R = rng(seed), m = Math.round((u1 - u0) / bay), w = (u1 - u0) / m;
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      const u = u0 + Math.floor(R() * m) * w, y = y0 + Math.floor(R() * rows) * s + band, h = 1, P = [f.at(u + 0.05, y + 0.1, 0.34), f.at(u + w - 0.05, y + 0.1, 0.34), f.at(u + w - 0.05, y + h, 0.05), f.at(u + 0.05, y + h, 0.05)] as const;
      k.quad('glass', ...P, { col, aux: [0.03, 0.03, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      k.quad('metal', P[1], P[0], P[3], P[2], DARK), f.rect('metal', u + 0.05, u + w - 0.05, y + 0.1, y + h, 0.015, L(18, 20, 23));
    }
  });
}
/** A revolving door standing in a front: drum, leaves, curved glass. */
function revolving(k: Kit, f: Face, u: number, y: number) {
  const m = f.xz(u, 0.3), t0 = Math.atan2(f.n[1], f.n[0]), at = (r: number, t: number): V2 => [m[0] + Math.cos(t) * r, m[1] + Math.sin(t) * r];
  k.tube('metal', m[0], m[1], 1.4, y + 2.42, y + 2.9, L(96, 100, 104), 20), k.tube('metal', m[0], m[1], 0.05, y, y + 2.42, DARK, 8);
  for (let i = 0; i < 4; i++) { const e = at(1.28, 0.6 + (i * Math.PI) / 2); k.bar('metal', [m[0], y + 1.05, m[1]], [e[0], y + 1.05, e[1]], 0.05, 0.05, STEEL), k.bar('metal', [e[0], y, e[1]], [e[0], y + 2.42, e[1]], 0.05, 0.05, DARK); }
  for (const s of [0.7, -1.9]) for (let i = 0; i < 4; i++) { const e = at(1.37, t0 + s + i * 0.3), g = at(1.37, t0 + s + (i + 1) * 0.3); k.quad('pane', [e[0], y, e[1]], [g[0], y, g[1]], [g[0], y + 2.42, g[1]], [e[0], y + 2.42, e[1]], { col: [1, 1, 1], aux: [0.12, 0.6, 0] }); }
}
interface Room {
  u: number;
  w: number;
  trade: 'lobby' | 'cafe' | 'bank' | 'bakery' | 'market' | 'office' | 'clothes' | 'books' | 'beauty';
  name?: string;
  fascia?: Look;
  awning?: Look;
  door?: number;
}
/** The ground floor of a glass tower: rooms where the list says, panes with the hall's light between them, on a stone sill. */
function ground(k: Kit, f: Face, d: number, y1: number, rooms: Room[], glass: RGB, seed: number) {
  const S = L(112, 112, 110, 1.2, 0);
  let u = 0;
  const plain = (a: number, b: number) => b - a > 0.3 && f.glass(a, b, 0.2, y1, d, { nu: Math.max(1, Math.round((b - a) / 1.6)), nv: 2, col: glass, line: 0.045, use: 2 });
  for (const r of rooms) {
    plain(u, r.u);
    u = r.u + r.w;
    front(k, f, r.u, u, 0.2, y1, d, [r.trade], seed + Math.round(r.u), { name: r.name, fascia: r.fascia, awning: r.awning, door: r.door ?? 0, out: 0.1 });
    for (const x of [r.u, u]) f.box('metal', x - 0.12, x + 0.12, 0.2, y1, d - 0.1, d + 0.14, DARK);
  }
  plain(u, f.len);
  f.box('stone', 0, f.len, 0, 0.2, d - 0.1, d + 0.5, S);
}

const HEX: V2[] = [[3641.6, 3344.75], [3638.5, 3379.75], [3627.75, 3394.6], [3603.95, 3377.55], [3606.05, 3342.45], [3616.3, 3327.55]];

/**
 * The blue hexagon (150 m on the map). Faces, crown and the folded white roof from two photographs from the avenue and one
 * from the station (mediahub 2025) and a night one (Mapillary 828854099197920, 2024-03). What is in its ground floor was
 * in none of them: the rooms are a guess.
 */
export function blue(k: Kit) {
  const top = 150, white = L(186, 190, 194), dark = rgb(40, 52, 64), sky = rgb(76, 118, 146), panel = L(182, 186, 190, 1.5, 1.2), n = 34, y0 = 12.3, s = (top - 6 - y0) / n, F = k.faces(HEX);
  const sw = F.find((f) => f.n[1] > 0.7 && f.n[0] < 0)!;
  F.forEach((f, q) => {
    const m = f.xz(f.len / 2), bright = m[1] > 3384 || m[0] > 3638, w = f === sw ? 9 : 0, R = rng(900 + q);
    curtain(f, w, f.len, y0, top - 6, 0, { storeys: n, bay: 1.5, glass: bright ? sky : dark, band: 0.85, bandLook: bright ? L(92, 124, 144, 1.5, 0) : L(50, 60, 70, 1.5, 0), use: 0, line: 0.03 });
    // a pale line at every floor; lit strips under some by night
    for (let i = 0; i <= n; i++) f.rect('metal', w, f.len, y0 + i * s - 0.06, y0 + i * s + 0.06, 0.1, bright ? white : L(92, 100, 108));
    if (w) {
      // the white wall at the corner: small windows two by two, each in its reveal
      const H = Array.from({ length: n * 2 }, (_, i) => i).filter((i) => ((i >> 1) * 7 + (i & 1) * 5) % 3).map((i) => ({ u0: 2.2 + (i & 1) * 4, u1: 3.1 + (i & 1) * 4, y0: 13.6 + (i >> 1) * s, y1: 15.3 + (i >> 1) * s }));
      const g = f.part(0, w, 0.3);
      for (const [a, b] of [[0, 4.2], [4.2, w]]) g.wall('metal', a, b, 5, top, H.filter((h) => h.u0 > a && h.u1 < b), panel);
      f.rect('glass', 1.9, 7.4, y0, top - 6, 0.1, { col: rgb(46, 56, 64), aux: [0, 0, 0] });
      k.detail(() => H.forEach((h) => g.reveal('metal', h, 0.2, white)));
      k.quad('metal', f.at(w, 5, 0.3), f.at(w, 5, 0), f.at(w, top, 0), f.at(w, top, 0.3), panel), k.quad('metal', f.at(0, 5, 0), f.at(0, 5, 0.3), f.at(0, top, 0.3), f.at(0, top, 0), panel);
    }
    // the fins: white ones at uneven steps on the bright sides, grey ones on the dark
    const c = Math.round((f.len - w) / 1.5);
    for (let i = 0; i <= c; i++) if (bright ? (i * 5) % 7 !== 3 : i % 2 === 0) { const u = w + ((f.len - w) * i) / c; f.box('metal', Math.max(w, u - 0.08), Math.min(f.len, u + 0.08), y0, top - 6, 0, bright ? 0.5 : 0.34, bright ? white : L(88, 96, 104)); }
    // a bronze panel here and there, as in the photographs
    k.detail(() => { for (let i = 0; i < (bright ? f.len * 1.3 : f.len * 0.4); i++) { const u = w + Math.floor(R() * c) * ((f.len - w) / c), y = y0 + Math.floor(R() * n) * s + 0.85; f.rect('metal', u + 0.1, u + (f.len - w) / c - 0.1, y, y + 1.1, 0.03, bright ? L(128, 112, 98) : L(66, 76, 86)); } });
    open(k, f, w, f.len, y0, s, n, 0.85, 1.5, bright ? 10 : 7, 910 + q, bright ? sky : dark);
    // the crown: blades with the plant behind them, warm light along its edge
    louvres(f, 0, f.len, top - 6, top - 0.6, 0, 0.9, bright ? white : L(108, 114, 120), Math.round(f.len / 6), L(54, 58, 62));
    f.box('metal', 0, f.len, top - 0.6, top + 0.1, -0.5, 0.35, white, true);
    f.box('lamp', 0.3, f.len - 0.3, top - 0.78, top - 0.66, -0.2, -0.08, { col: rgb(255, 214, 160) });
    f.wash(0, f.len, top - 0.7, top - 6, 0.06, rgb(140, 108, 66));
  });
  k.cap('conc', HEX, top - 5, L(128, 130, 130, 2, 2));
  plant(k, HEX, top - 5, 61, 8), railing(k, inset(HEX, 1.2), top - 5, 1.1, true);

  // --- the foot: a tall hall of clear glass between round columns
  const lit = rgb(84, 104, 112), name = (t: string, r: number, g: number, b: number, extra: Partial<Room> = {}) => ({ name: t, fascia: L(r, g, b), ...extra });
  F.forEach((f, q) => {
    const w = f === sw ? 9 : 0, g = f.part(w, f.len), R: Room[] = f === sw ? [{ u: 1.3, w: 7, trade: 'lobby', door: -1 }, { u: 20, w: 7, trade: 'cafe', ...name('yongsan_s1', 64, 52, 44) }]
      : f.n[0] < -0.95 ? [{ u: 3, w: 7, trade: 'bakery', ...name('yongsan_s3', 112, 86, 62, { awning: L(150, 128, 98) }) }, { u: 21, w: 7, trade: 'bank', ...name('yongsan_s2', 44, 66, 92, { door: 1 }) }]
      : f.n[0] < -0.5 ? [{ u: 5.5, w: 7, trade: 'market', ...name('yongsan_w2', 46, 84, 74) }] : [];
    ground(k, f, -0.9, 4.5, R, lit, 920 + q * 10);
    g.glass(0, g.len, 5, y0 - 0.8, -0.4, { nu: Math.max(1, Math.round(g.len / 1.5)), nv: 3, col: lit, line: 0.04, use: 2 });
    f.box('metal', 0, f.len, 4.5, 5, -1, w ? 0.3 : 0.15, white, true), f.box('metal', 0, f.len, y0 - 0.8, y0, -0.5, 0.3, white, true);
    for (let i = 1; i < Math.round(g.len / 5); i++) { const p = g.xz((g.len * i) / Math.round(g.len / 5), -0.3); k.tube('metal', p[0], p[1], 0.3, 0, 4.5, L(168, 172, 174), 12); }
    k.detail(() => { for (let u = 1; u < g.len; u += 2.4) g.box('lamp', u - 0.11, u + 0.11, 4.47, 4.5, -0.55, -0.33, { col: rgb(255, 240, 216) }); });
  });
  // the folded white roof over the way in from the avenue: two slopes of a thick sheet on thin posts
  const A = 0.3, M = 4.8, B = 9.3, E = 3, P = 7.4, out = 5;
  for (const [a, b] of [[A, M], [M, B]] as const) {
    const ya = a === M ? P : E, yb = b === M ? P : E, v = (u: number, y: number, d: number): V3 => sw.at(u, y, d);
    k.quad('metal', v(a, ya, out), v(b, yb, out), v(b, yb, 0), v(a, ya, 0), white), k.quad('metal', v(a, ya - 0.3, 0), v(b, yb - 0.3, 0), v(b, yb - 0.3, out), v(a, ya - 0.3, out), L(166, 169, 172, 1.4, 1.4));
    k.quad('metal', v(a, ya - 0.3, out), v(b, yb - 0.3, out), v(b, yb, out), v(a, ya, out), white);
  }
  for (const [u, l] of [[A, true], [B, false]] as const) k.quad('metal', sw.at(u, E - 0.3, l ? 0 : out), sw.at(u, E - 0.3, l ? out : 0), sw.at(u, E, l ? out : 0), sw.at(u, E, l ? 0 : out), white);
  for (const u of [A + 0.3, B - 0.3]) for (const d of [1, out - 0.3]) { const p = sw.xz(u, d); k.tube('metal', p[0], p[1], 0.09, 0, E - 0.2, white, 10); }
  k.detail(() => {
    revolving(k, sw.part(0, sw.len, -0.9), M, 0.2);
    for (const [u, y] of [[1.8, 4.1], [3.6, 5.8], [6, 5.8], [7.8, 4.1]]) for (const d of [1.4, 3.4]) sw.box('lamp', u - 0.12, u + 0.12, y - 0.05, y + 0.02, d, d + 0.24, { col: rgb(255, 238, 210) });
    sw.letters('yongsan_g1', 4.6, 9, 0.95, { col: rgb(70, 92, 112), d: 0.34, t: 0.12, day: 0.05, night: 1 });
    // mats, litter bins and bollards before it
    sw.box('metal', M - 2, M + 2, 0, 0.03, 0.2, 2.6, L(70, 72, 74));
    for (let i = 0; i < 8; i++) { const p = sw.xz(A + 0.6 + i * 1.12, out + 0.7); if (i !== 3 && i !== 4) k.tube('metal', p[0], p[1], 0.08, 0, 0.85, STEEL, 8); }
    const b = sw.xz(B + 0.9, 0.9); k.tube('metal', b[0], b[1], 0.26, 0, 0.85, L(88, 92, 96), 12);
  });
  const W = F.find((f) => f.n[0] < -0.95)!;
  for (const [u, v, e] of [[11, 15.6, 941], [16.6, 20.4, 942]] as const) bed(k, [W.xz(u, 2.2), W.xz(v, 2.2), W.xz(v, 3.9), W.xz(u, 3.9)], 0.45, e, 0.55);
  for (const [u, h, e] of [[13, 7.4, 943], [18.6, 6.4, 944]] as const) { const p = W.xz(u, 3.05); k.pine(p[0], 0.4, p[1], h, e); }
  const p = sw.xz(3.4, 2.8), q = sw.xz(6.9, 1.9), r = W.xz(7, 2.4);
  people(k, [[p[0], p[1], 2.4], [q[0], q[1], -0.6], [r[0], r[1], 1.4]]);
}

const GLASS: V2[] = [[3546.75, 3300.95], [3527.35, 3327.15], [3492.45, 3301.6], [3511.85, 3275.4]];

/**
 * The dark glass tower (155 m on the map). Its upper faces and the finned foot from three photographs (Mapillary
 * 786086116772704, 1346560619366849, 2024-03; mediahub 2025). The rooms at the pavement are a guess.
 */
export function darkglass(k: Kit) {
  const top = 155, sky = rgb(58, 76, 90), frame = L(164, 169, 173), sill = L(128, 135, 141), y0 = 13, low = rgb(44, 58, 68), n = 31, s = (top - 41) / n, F = k.faces(GLASS);
  F.forEach((f, q) => {
    const avenue = f.n[0] > 0.7, mid = f.len * 0.5;
    // the lower part draws back half a metre under a dark line; a slit splits the upper part
    curtain(f, 0, f.len, y0, 34, -0.5, { storeys: 6, bay: 1.5, glass: low, band: 1.05, bandLook: L(44, 54, 62, 1.5, 0), use: 0 });
    f.rect('metal', 0, f.len, 34, 36, -0.8, L(26, 29, 33));
    for (const [a, b] of [[0, mid - 0.9], [mid + 0.9, f.len]]) {
      curtain(f, a, b, 36, top - 5, 0, { storeys: n, bay: 1.5, glass: sky, band: 0.9, bandLook: L(62, 76, 88, 1.5, 0), use: 0, line: 0.03 });
      open(k, f, a, b, 36, s, n, 0.9, 1.5, 9, 950 + q * 2 + (a ? 1 : 0), sky);
      k.quad('metal', f.at(a ? a : b, 36, a ? -0.9 : 0), f.at(a ? a : b, 36, a ? 0 : -0.9), f.at(a ? a : b, top, a ? 0 : -0.9), f.at(a ? a : b, top, a ? -0.9 : 0), L(70, 76, 82));
    }
    f.rect('metal', mid - 0.9, mid + 0.9, 36, top, -0.9, L(26, 30, 34, 0, 3.7));
    for (let i = 0; i <= n; i++) if (avenue) f.box('metal', 0, f.len, 36 + i * s - 0.1, 36 + i * s + 0.1, 0, 0.5, sill, true); else f.rect('metal', 0, f.len, 36 + i * s - 0.05, 36 + i * s + 0.05, 0.08, L(104, 112, 118));
    for (const [a, b] of [[0, mid - 0.9], [mid + 0.9, f.len]]) f.glass(a, b, top - 5, top, 0.05, { nu: Math.round((b - a) / 1.5), nv: 2, col: rgb(78, 94, 108), line: 0.03, use: -1 });
    f.box('metal', 0, f.len, top - 0.35, top + 0.1, -0.3, 0.2, frame, true), f.box('metal', 0, f.len, 35.8, 36.1, -0.8, 0.12, frame, true);
    for (const u of [0, f.len]) f.box('metal', Math.max(0, u - 0.35), Math.min(f.len, u + 0.35), 36, top, -0.1, 0.3, frame);
    f.box('lamp', 0.5, f.len - 0.5, 35.66, 35.76, -0.5, -0.38, { col: rgb(226, 232, 236) });
    // the foot: a screen of pale upright fins before glass, a dark lid on it
    f.glass(0, f.len, 4.9, 12.2, 0, { nu: Math.round(f.len / 1.5), nv: 2, col: low, line: 0.04, use: 2 });
    f.box('metal', 0, f.len, 12.2, y0, -0.6, 0.85, L(52, 56, 60), true), f.box('metal', 0, f.len, 4.4, 4.9, -0.9, 0.85, L(52, 56, 60), true);
    for (let i = 0; i <= Math.round(f.len / 0.75); i++) { const u = (f.len * i) / Math.round(f.len / 0.75); f.box('metal', Math.max(0, u - 0.05), Math.min(f.len, u + 0.05), 4.9, 12.2, 0.2, 0.7, L(142, 156, 166)); }
    f.wash(0, f.len, 4.95, 12, 0.75, rgb(56, 64, 72));
    // the ground floor: what each side has, between stone piers
    const R: Room[] = avenue ? [{ u: 4, w: 7, trade: 'cafe', name: 'yongsan_w1', fascia: L(70, 58, 48), awning: L(96, 76, 62) }, { u: 21, w: 7, trade: 'clothes', name: 'yongsan_g3', fascia: L(40, 42, 46), door: 1 }]
      : f.n[1] < -0.7 ? [{ u: 7, w: 7, trade: 'bank', name: 'yongsan_b1', fascia: L(52, 82, 78) }, { u: 18, w: 7.2, trade: 'lobby', door: -1 }, { u: 29.5, w: 7, trade: 'books', name: 'yongsan_b2', fascia: L(62, 56, 50), door: 1 }] : [];
    ground(k, f, -0.9, 4.4, R, rgb(60, 72, 80), 970 + q * 10);
    for (let i = 0; i <= Math.round(f.len / 7.2); i++) { const u = (f.len * i) / Math.round(f.len / 7.2); if (!R.some((r) => u > r.u + 0.2 && u < r.u + r.w - 0.2)) f.box('stone', Math.max(0, u - 0.4), Math.min(f.len, u + 0.4), 0, 4.4, -0.9, 0.05, L(84, 86, 88, 0, 0.7)); }
    k.detail(() => { for (let u = 1.5; u < f.len; u += 3) f.box('lamp', u - 0.1, u + 0.1, 4.36, 4.4, -0.2, 0.02, { col: rgb(255, 238, 212) }); });
    if (!avenue && f.n[1] < -0.7) {
      // the way in: a canopy, the name over it, a revolving door
      f.box('metal', 17.4, 25.8, 3.9, 4.2, 0, 3.4, L(148, 154, 158), true);
      for (const u of [17.9, 25.3]) { const p = f.xz(u, 3.1); k.tube('metal', p[0], p[1], 0.14, 0, 3.9, L(132, 138, 142), 12); }
      f.box('metal', 19.2, 24, 4.2, 4.95, 3.1, 3.24, L(44, 48, 52), true);
      k.detail(() => {
        revolving(k, f.part(0, f.len, -0.9), 21.6, 0.2);
        f.letters('yongsan_g2', 21.6, 4.34, 0.46, { col: rgb(204, 208, 210), d: 3.25, t: 0.06, day: 0.12, night: 1 });
        for (const u of [19.4, 21.6, 23.8]) f.box('lamp', u - 0.14, u + 0.14, 3.86, 3.9, 1.5, 1.78, { col: rgb(255, 238, 210) });
        for (let i = 0; i < 7; i++) { const p = f.xz(17.6 + i * 1.33, 4.2); if (i !== 3) k.tube('metal', p[0], p[1], 0.08, 0, 0.85, STEEL, 8); }
      });
      for (const [a, b, e] of [[10, 16.4, 981], [26.8, 32, 982]] as const) bed(k, [f.xz(a, 2), f.xz(b, 2), f.xz(b, 3.4), f.xz(a, 3.4)], 0.45, e, 0.5);
      const p = f.xz(19.8, 2.2), r = f.xz(23.4, 1.6), o = f.xz(12, 1.2);
      people(k, [[p[0], p[1], 0.8], [r[0], r[1], 2.2], [o[0], o[1], -1.2]]);
    }
  });
  k.cap('metal', GLASS, 36, DARK, true), k.cap('metal', GLASS, 4.4, L(120, 122, 124, 1.4, 1.4), true);
  k.cap('conc', GLASS, top - 3.6, L(128, 130, 130, 2, 2));
  plant(k, GLASS, top - 3.6, 41, 9), railing(k, inset(GLASS, 1), top - 3.6, 1.2, true);
}
