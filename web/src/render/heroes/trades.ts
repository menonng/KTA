// Shops behind glass, by trade: what stands in each is what such shops along 양화로 and 홍익로 have in
// street photographs (clothes on rails, a counter and tables, a bank's desks ...). `fitOut` fills a stretch of
// glazing with them, a party wall every few metres.
import { ball, disc, guest, I, room, shelves, table } from './indoors';
import { Face, rgb, rng, shade, type Kit, type RGB } from './kit';

export type Trade = 'clothes' | 'cafe' | 'beauty' | 'bakery' | 'bank' | 'office' | 'market' | 'shoes' | 'books' | 'lobby' | 'music';

const COATS: RGB[] = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(70, 86, 74), rgb(196, 190, 180), rgb(96, 44, 48), rgb(54, 72, 110), rgb(160, 150, 140)];
const HAIR: RGB[] = [rgb(24, 21, 20), rgb(24, 21, 20), rgb(44, 33, 28), rgb(86, 60, 42)];
const WEAR: RGB[] = [rgb(34, 36, 42), rgb(228, 224, 216), rgb(150, 132, 108), rgb(72, 84, 104), rgb(118, 122, 110), rgb(170, 70, 60), rgb(196, 176, 150), rgb(92, 104, 88)];

export function fitOut(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, d: number, trades: readonly Trade[], seed: number, tint?: RGB) {
  const w = u1 - u0, n = Math.max(1, Math.round(w / 7)), s = w / n;
  for (let i = 0; i < n; i++) shop(k, f, u0 + i * s + (i ? 0.06 : 0), u0 + (i + 1) * s - (i < n - 1 ? 0.06 : 0), y0, y1, d, trades[(seed + i) % trades.length], seed * 31 + i * 7, tint);
  f.pane(u0, u1, y0, y1, d, 0.1, 1.15);
}

function shop(k: Kit, f: Face, a: number, b: number, y0: number, y1: number, d: number, trade: Trade, seed: number, tint?: RGB) {
  const R = rng(seed + 11), H = y1 - y0, w = b - a, deep = trade === 'office' ? 5.5 : 6.5, z = (v: number) => d - 0.06 - v;
  const look: Record<Trade, [RGB, RGB, RGB, 'lines' | 'spots' | 'grid' | 'discs']> = {
    clothes: [rgb(150, 122, 94), rgb(226, 222, 214), rgb(70, 70, 72), 'spots'],
    cafe: [rgb(118, 96, 78), rgb(150, 112, 86), rgb(60, 56, 54), 'spots'],
    beauty: [rgb(206, 204, 200), rgb(236, 230, 226), rgb(232, 230, 226), 'grid'],
    bakery: [rgb(140, 112, 84), rgb(206, 176, 134), rgb(90, 74, 60), 'spots'],
    bank: [rgb(170, 170, 168), rgb(222, 222, 218), rgb(230, 230, 226), 'grid'],
    office: [rgb(110, 114, 118), rgb(206, 206, 202), rgb(220, 220, 216), 'lines'],
    market: [rgb(196, 196, 192), rgb(226, 226, 222), rgb(226, 226, 222), 'lines'],
    shoes: [rgb(120, 118, 116), rgb(214, 212, 208), rgb(48, 48, 50), 'spots'],
    books: [rgb(140, 108, 78), rgb(120, 88, 62), rgb(206, 198, 184), 'spots'],
    lobby: [rgb(176, 170, 160), rgb(196, 188, 174), rgb(222, 218, 210), 'discs'],
    music: [rgb(110, 84, 62), rgb(176, 150, 118), rgb(84, 76, 68), 'spots'],
  };
  const [floor, wall, ceil, lamps] = look[trade];
  room(k, f, a, b, y0, y1, z(0), deep, { floor, wall: tint ?? wall, ceil, lamps });
  const box = (m0: number, m1: number, h0: number, h1: number, v0: number, v1: number, c: RGB, g = 0) => f.box('inn', m0, m1, y0 + h0, y0 + h1, z(v1), z(v0), I(c, v0, g));
  const who = (u: number, v: number, sits: boolean, turn: number, seat = 0.44) => {
    const p = f.at(u, y0 + (sits ? seat : 0), z(v));
    guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + turn, sits, COATS[Math.floor(R() * COATS.length)], HAIR[Math.floor(R() * HAIR.length)], v);
  };
  const back = z(deep) + 0.02, top = Math.min(2.5, H - 0.3);
  k.detail(() => {
    if (trade === 'clothes') {
      const rail = (m0: number, m1: number, v: number) => {
        box(m0, m1, 1.5, 1.53, v, v + 0.03, rgb(30, 30, 32));
        for (const m of [m0, m1]) box(m - 0.015, m + 0.015, 0, 1.53, v, v + 0.03, rgb(30, 30, 32));
        let c = WEAR[Math.floor(R() * WEAR.length)];
        for (let m = m0 + 0.06; m < m1 - 0.06; m += 0.075) {
          if (R() < 0.22) c = WEAR[Math.floor(R() * WEAR.length)];
          const l = 0.62 + R() * 0.3;
          box(m, m + 0.05, 1.46 - l, 1.46, v - 0.2, v + 0.22, shade(c, 0.85 + R() * 0.25));
        }
      };
      rail(a + 0.5, a + w * 0.44, 1.9);
      rail(a + w * 0.56, b - 0.5, 2.6);
      rail(a + 0.4, b - 0.4, deep - 0.5);
      // a table of folded things, two figures in the window
      box(a + w * 0.36, a + w * 0.64, 0.72, 0.78, 3.4, 4.4, rgb(196, 170, 134));
      for (let i = 0; i < 8; i++) box(a + w * (0.38 + (i % 4) * 0.065), a + w * (0.43 + (i % 4) * 0.065), 0.78, 0.86 + R() * 0.12, 3.5 + Math.floor(i / 4) * 0.45, 3.85 + Math.floor(i / 4) * 0.45, WEAR[Math.floor(R() * WEAR.length)]);
      for (const q of [0.14, 0.24]) {
        const p = f.at(a + w * q, y0 + 0.15, z(0.7));
        const c = WEAR[Math.floor(R() * WEAR.length)];
        guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]), false, c, rgb(226, 220, 212), 0.7);
        f.box('inn', a + w * q - 0.3, a + w * q + 0.3, y0, y0 + 0.15, z(1), z(0.4), I(rgb(226, 224, 220), 0.6));
      }
      who(a + w * (0.5 + R() * 0.3), 2.0 + R(), false, R() * 6);
    } else if (trade === 'cafe' || trade === 'bakery' || trade === 'music') {
      // the counter at the back, a lit board over it
      box(a + w * 0.4, b - 0.3, 0, 1.05, deep - 1.7, deep - 1.1, shade(wall, 0.7));
      box(a + w * 0.4, b - 0.3, 1.05, 1.1, deep - 1.75, deep - 1.05, rgb(226, 222, 214));
      if (trade === 'cafe') f.pic('menu', a + w * 0.45, b - 0.5, y0 + Math.min(1.75, H - 1.1), y0 + Math.min(2.55, H - 0.3), back, 0.9, deep);
      else if (trade === 'bakery') for (const [p, q] of [[a + 0.4, a + w * 0.4], [a + w * 0.46, b - 0.4]] as const) shelves(k, f, p, q, y0 + 0.5, y0 + top - 0.2, back, 4, 'g_bakery', seed + 3, rgb(150, 112, 76), 0.35, deep);
      else {
        // guitars in two rows on the wall
        for (let i = 0; i * 0.62 < w - 1; i++) for (const y of [1.0, 2.05]) {
          if (y > H - 1) continue;
          const u = a + 0.5 + i * 0.62, c = [rgb(150, 74, 34), rgb(28, 26, 28), rgb(206, 160, 92), rgb(120, 30, 34), rgb(222, 214, 200)][Math.floor(R() * 5)];
          f.plate('inn', [[-0.15, 0], [-0.17, 0.14], [-0.1, 0.24], [-0.13, 0.36], [0, 0.42], [0.13, 0.36], [0.1, 0.24], [0.17, 0.14], [0.15, 0]].map(([x, q]) => [u + x, y0 + y - 0.35 + q]), back + 0.05, back + 0.1, I(c, deep, 0.05), I(shade(c, 0.6), deep), 'inn');
          f.box('inn', u - 0.025, u + 0.025, y0 + y + 0.05, y0 + y + 0.62, back + 0.06, back + 0.09, I(rgb(72, 48, 32), deep));
        }
      }
      if (trade !== 'music') {
        const n = Math.max(1, Math.floor(w / 2.1));
        for (let i = 0; i < n; i++) {
          const u = a + ((i + 0.5) * w) / n, v = 1.2 + (i % 2) * 1.6, p = f.at(u, 0, z(v));
          table(k, p[0], y0, p[2], 0.36, 0.72, rgb(196, 160, 116), v);
          for (const s of [-1, 1]) {
            box(u + s * 0.62 - 0.2, u + s * 0.62 + 0.2, 0.4, 0.45, v - 0.2, v + 0.2, rgb(46, 42, 40));
            box(u + s * 0.82 - 0.02, u + s * 0.82 + 0.02, 0.45, 0.85, v - 0.2, v + 0.2, rgb(46, 42, 40));
            for (const q of [-0.17, 0.17]) box(u + s * 0.62 + q - 0.015, u + s * 0.62 + q + 0.015, 0, 0.4, v - 0.02, v + 0.02, rgb(30, 30, 30));
            if (R() < 0.62) who(u + s * 0.62, v, true, s * 1.57);
          }
          // a lamp on a wire over each
          const c = f.at(u, y0 + Math.min(2.2, H - 0.5), z(v));
          ball(k, 'inn', c, 0.11, I(rgb(255, 224, 170), v, 3.2), 8);
          k.bar('inn', c, [c[0], y1, c[2]], 0.012, 0.012, I(rgb(20, 20, 20), v));
        }
      }
      who(a + w * 0.7, deep - 0.8, false, 0);
    } else if (trade === 'beauty' || trade === 'market' || trade === 'shoes') {
      const g = trade === 'beauty' ? 'g_beauty' : 'g_game', c = trade === 'shoes' ? rgb(70, 68, 66) : rgb(236, 234, 228);
      shelves(k, f, a + 0.25, b - 0.25, y0 + 0.2, y0 + top, back, 6, g, seed + 5, c, trade === 'beauty' ? 0.5 : 0.2, deep);
      const n = Math.max(1, Math.floor(w / 2.4));
      for (let i = 0; i < n; i++) {
        const p = a + 0.3 + (i * (w - 0.6)) / n, q = p + (w - 0.6) / n - 0.5;
        shelves(k, f, p, q, y0 + 0.1, y0 + 1.45, z(2.6 + (i % 2) * 1.2), 4, g, seed + 20 + i, c, 0.12, 2.6 + (i % 2) * 1.2);
        box(p, q, 1.45, 1.5, 2.3 + (i % 2) * 1.2, 2.65 + (i % 2) * 1.2, shade(c, 0.9));
      }
      box(b - 1.5, b - 0.3, 0, 1.0, 1.4, 2.0, rgb(210, 206, 198));
      who(b - 0.9, 2.3, false, 0);
      who(a + w * R() * 0.6 + 0.4, 1.6, false, 3 * R());
    } else if (trade === 'bank') {
      box(a + 0.3, b - 0.3, 0, 1.0, deep - 2.2, deep - 1.6, rgb(196, 190, 178));
      box(a + 0.3, b - 0.3, 1.0, 1.05, deep - 2.3, deep - 1.5, rgb(240, 238, 232));
      for (let i = 0; i * 1.7 < w - 1; i++) {
        const u = a + 1.1 + i * 1.7;
        box(u - 0.03, u + 0.03, 1.05, 1.6, deep - 2.2, deep - 1.6, rgb(210, 220, 222));
        box(u + 0.3, u + 0.8, 1.15, 1.45, deep - 1.75, deep - 1.72, rgb(30, 34, 40));
        f.box('inn', u + 0.35, u + 0.85, y0 + 2.2, y0 + 2.42, z(deep - 1.5), z(deep - 1.55), I(rgb(60, 120, 200), deep - 1.5, 1.2));
        if (R() < 0.8) who(u + 0.55, deep - 1.1, true, 0, 0.72);
      }
      for (let i = 0; i * 0.62 < w * 0.6; i++) {
        box(a + 0.6 + i * 0.62, a + 1.12 + i * 0.62, 0.38, 0.46, 1.7, 2.15, rgb(56, 84, 120));
        box(a + 0.6 + i * 0.62, a + 1.12 + i * 0.62, 0.46, 0.85, 1.7, 1.76, rgb(56, 84, 120));
        if (R() < 0.35) who(a + 0.86 + i * 0.62, 1.95, true, 3.14);
      }
    } else if (trade === 'office') {
      const n = Math.max(1, Math.floor(w / 1.9));
      for (let i = 0; i < n; i++) for (const v of [1.1, 3.2]) {
        const u = a + ((i + 0.5) * w) / n;
        box(u - 0.75, u + 0.75, 0.7, 0.74, v, v + 0.7, rgb(206, 200, 188));
        box(u - 0.75, u + 0.75, 0.74, 1.15, v + 0.7, v + 0.73, rgb(120, 130, 136));
        box(u - 0.28, u + 0.28, 0.86, 1.2, v + 0.45, v + 0.48, rgb(26, 28, 32));
        if (R() < 0.5) who(u, v + 1.1, true, 0);
      }
      box(a + 0.3, a + 1.6, 0, Math.min(1.9, H - 0.4), deep - 0.5, deep - 0.05, rgb(170, 172, 172));
    } else if (trade === 'books') {
      const n = Math.max(1, Math.floor(w / 1.1)), rows = Math.max(2, Math.floor(top / 0.36));
      for (let i = 0; i < n; i++) {
        const p = a + 0.15 + (i * (w - 0.3)) / n, q = p + (w - 0.3) / n;
        f.box('inn', p - 0.02, p + 0.02, y0, y0 + top, back, back + 0.3, I(shade(wall, 0.8), deep));
        for (let r = 0; r < rows; r++) {
          const y = y0 + 0.1 + r * 0.36;
          f.box('inn', p, q, y - 0.02, y, back, back + 0.3, I(shade(wall, 0.9), deep));
          for (let u = p + 0.04; u < q - 0.05; ) {
            const t = 0.018 + R() * 0.03, h = 0.2 + R() * 0.1;
            if (R() < 0.94) f.rect('inn', u, u + t, y, y + h, back + 0.24, I([rgb(180, 60, 50), rgb(60, 84, 120), rgb(222, 214, 196), rgb(70, 100, 80), rgb(40, 40, 46), rgb(206, 160, 70), rgb(150, 140, 130)][Math.floor(R() * 7)], deep, 0.04));
            u += t + 0.003;
          }
        }
      }
      for (const m of [0.28, 0.72]) {
        box(a + w * m - 0.7, a + w * m + 0.7, 0.66, 0.74, 1.6, 2.6, rgb(170, 128, 86));
        for (const s of [-0.6, 0.6]) box(a + w * m + s - 0.04, a + w * m + s + 0.04, 0, 0.66, 1.7, 2.5, rgb(110, 80, 54));
        for (let i = 0; i < 10; i++) box(a + w * m - 0.6 + (i % 5) * 0.25, a + w * m - 0.4 + (i % 5) * 0.25, 0.74, 0.77 + R() * 0.16, 1.7 + Math.floor(i / 5) * 0.42, 1.98 + Math.floor(i / 5) * 0.42, WEAR[Math.floor(R() * WEAR.length)]);
      }
      who(a + w * 0.5, 2.4, false, 3 * R());
    } else {
      // a lobby: stone desk, a dark panel behind it, seats, lift doors
      box(a + w * 0.34, a + w * 0.66, 0, 1.08, deep - 1.9, deep - 1.2, rgb(120, 112, 104));
      box(a + w * 0.33, a + w * 0.67, 1.08, 1.13, deep - 1.95, deep - 1.15, rgb(236, 232, 224));
      f.rect('inn', a + w * 0.3, a + w * 0.7, y0, y0 + Math.min(3, H - 0.2), back, I(rgb(92, 72, 56), deep, 0.05));
      for (const q of [0.1, 0.86]) f.box('inn', a + w * q - 0.55, a + w * q + 0.55, y0, y0 + 2.2, back, back + 0.02, I(rgb(178, 180, 182), deep, 0.05));
      for (const q of [0.12, 0.8]) {
        box(a + w * q - 0.8, a + w * q + 0.8, 0.12, 0.42, 1.6, 2.3, rgb(86, 78, 70));
        box(a + w * q - 0.8, a + w * q + 0.8, 0.42, 0.78, 1.6, 1.75, rgb(86, 78, 70));
        if (R() < 0.7) who(a + w * q, 2.0, true, 3.14);
      }
      who(a + w * 0.5, deep - 0.9, false, 0);
      who(a + w * 0.6, 2.4, false, 2);
      disc(k, f.at(a + w * 0.5, y1 - 0.05, z(deep * 0.5)), 0.7, I(rgb(255, 244, 224), 9, 1.6), 18);
    }
  });
}
