// 양화로 156: the apartments over shops with the gable and its round window.
import { Face, inset, outward, rgb, shade, type Hole, type Kit, type V2, type V3 } from '../kit';
import { plant } from '../station';
import { fitOut } from '../trades';
import { landOf } from './land';
import { cables, camera, doors, drain, gas, L, meters, roofUnit, sash, STEEL, tub } from './parts';

/** Is p inside the ring? */
const within = (p: V2, r: V2[]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/** 양화로 156: blue glass in pale stone bands, round bays at its north end, gardens on the stepped top, a gable with a round window. */
export function palace156(k: Kit) {
  const ring: V2[] = [[-167.25, 99.3], [-145.55, 122.65], [-182.5, 158.45], [-195.7, 163.2], [-209.85, 147.95], [-205.8, 133.55], [-174.3, 104.1]];
  const stone = rgb(166, 152, 140), blue = rgb(74, 104, 130), S = L(stone, 1.3, 0.9), fh = 3.7;
  const r = outward(ring);
  // four commercial floors on heavy piers
  const land = landOf('palace156'), IR = L(rgb(58, 60, 64)), SL = L(shade(stone, 0.78)), street = (f: Face) => f.n[0] < 0 && f.n[1] < 0.35;
  for (const f of k.faces(r)) {
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n, open = street(f), long = f.len > 30;
    const shops: Hole[] = Array.from({ length: n }, (_, i) => ({ u0: i * w + 0.8, u1: (i + 1) * w - 0.8, y0: 0, y1: 4.6 })), upper: Hole[] = shops.flatMap((h) => [0, 1, 2].map((q) => ({ ...h, y0: 6 + q * 3.7, y1: 8.5 + q * 3.7 })));
    f.wall('stone', 0, f.len, 0, 17, [...(open ? shops : []), ...upper], S);
    upper.forEach((h, i) => {
      if (open) sash(f, h, { wall: S, r: 0.5, nu: 3, w: 0.06, frame: rgb(66, 70, 74), col: rgb(82, 102, 118), use: 2, sill: SL, open: i % 7 === 4 ? 1 : undefined });
      else f.reveal('stone', h, 0.4, SL), f.glass(h.u0, h.u1, h.y0, h.y1, -0.4, { nu: 3, nv: 1, col: rgb(74, 96, 116), use: 2 });
    });
    if (open) shops.forEach((h, i) => {
      // (up the side street every shop has its floor at its own pavement)
      const y = Math.max(0.08, land(...f.xz(h.u0, 0.2)) + 0.05, land(...f.xz(h.u1, 0.2)) + 0.05);
      f.reveal('stone', h, 0.5, SL), f.box('stone', h.u0, h.u1, -0.5, y, -0.55, 0.02, L(rgb(96, 90, 86), 0.9, 0));
      fitOut(k, f, h.u0, h.u1, y, 3.5, -0.5, [(['beauty', 'cafe', 'lobby', 'clothes', 'office', 'shoes', 'bank', 'market'] as const)[i % 8]], i + 3);
      // a dark fascia with the shop's name over the glass, its frame, its door, a light for each sign
      f.box('metal', h.u0, h.u1, 3.5, 4.6, -0.5, -0.12, L([rgb(50, 52, 56), rgb(66, 56, 50), rgb(54, 66, 62)][i % 3], 1.5, 0), true);
      k.detail(() => {
        const c = (h.u0 + h.u1) / 2, q = (h.u1 - h.u0) / 4; for (let m = 0; m <= 4; m++) if (m !== 2) f.box('metal', h.u0 + q * m - 0.035, h.u0 + q * m + 0.035, y, 3.5, -0.52, -0.38, IR); for (const b of [y + 0.04, y + 2.42, 3.46]) f.box('metal', h.u0, h.u1, b - 0.035, b + 0.035, -0.52, -0.4, IR);
        if (long || i) f.letters((['mwo', 'black', 'lz', 'sport', 'edu', 'shoes', 'bank_ko', 'hongdae'] as const)[i % 8], c, 3.84, 0.42, { col: rgb(206, 204, 196), side: rgb(70, 70, 70), d: -0.1, t: 0.08, day: 0.14, night: 1.2, fit: Math.min(3.6, h.u1 - h.u0 - 0.6) });
        f.box('lamp', c - 1.2, c + 1.2, 3.46, 3.49, -0.3, -0.24, L(rgb(255, 240, 214)));
      });
      doors(f, (h.u0 + h.u1) / 2 - 0.95, (h.u0 + h.u1) / 2 + 0.95, y, y + 2.38, -0.48);
      if (i % 2 === 0) { f.wash(h.u0 - 0.7, h.u0 - 0.05, 4.9, 1.6, 0.02, rgb(74, 60, 42)); k.detail(() => f.box('metal', h.u0 - 0.5, h.u0 - 0.26, 4.9, 5.3, 0, 0.18, IR, true)); }
      if (long && i % 3 === 1) { const p = f.xz(h.u0 - 0.4, 0.6); tub(k, p[0], land(...p) - 0.02, p[1], 0.34, 190 + i, rgb(112, 104, 96), 0.55); }
    });
    else {
      // the sides behind: goods' gate, doors, louvres, pipes, the shops' machines
      const y = Math.max(0, land(...f.xz(2, 0.3)), land(...f.xz(9.5, 0.3))), e = Math.max(0, land(...f.xz(f.len - 12, 0.3)), land(...f.xz(f.len - 3, 0.3)));
      f.box('stone', 0, f.len, 0, 1.2 + y, 0, 0.06, L(rgb(96, 90, 86), 1.3, 0));
      if (f.len > 12) { f.rect('metal', 2, 7.4, y, y + 3.8, 0.07, L(rgb(118, 122, 124), 0, 0.12)), meters(f, 10, y + 1.4, 6, 0.06), gas(f, 13.6, 1, 4.6, 0.06), cables(f, 1, f.len - 1, 4.9, 0, 4, 3), camera(f, 8.2, 4.2), f.wash(1.8, 7.6, 4.4, 0.8, 0.09, rgb(52, 46, 36)); k.detail(() => { f.frame({ u0: 2, u1: 7.4, y0: y, y1: y + 3.8 }, 0.07, 0.14, 0.08, IR); for (let q = 0; q < 7; q++) roofUnit(f, f.len - 12 + q * 1.3, e, 0.15); f.box('metal', 8.4, 9.5, y, y + 2.15, 0.06, 0.1, L(rgb(92, 96, 98))), f.box('metal', 9.3, 9.35, y + 0.95, y + 1.15, 0.1, 0.17, L(STEEL)); }); }
      drain(f, 0.5, 0, 68, 0.02, rgb(128, 120, 112));
    }
    f.box('stone', 0, f.len, 16.4, 17.1, 0, 0.5, S);
  }
  // the body, storey by storey: each a band of stone and one of glass; the upper ones step back
  // from both ends of the front and leave gardens
  const front = [...k.faces(r)].sort((a, b) => b.len - a.len).find((f) => f.n[0] < 0 && f.n[1] < 0)!;
  const cut = (d0: number, d1: number): V2[] => {
    // the ring kept between two lines square to the front
    let p = r;
    for (const [d, s] of [[d0, 1], [front.len - d1, -1]] as const) {
      const side = (q: V2) => ((q[0] - front.a[0]) * front.t[0] + (q[1] - front.a[1]) * front.t[1] - d) * s;
      const o: V2[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], x = side(a), y = side(b);
        if (x >= 0) o.push(a);
        if (x >= 0 !== y >= 0) o.push([a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]);
      }
      p = o;
    }
    return p;
  };
  const floors = 14;
  let was = r;
  for (let i = 0; i < floors; i++) {
    const y = 17 + i * fh, up = Math.max(0, i - 8);
    const p = up ? cut(up * 1.6 - 1, -6 + up * 5) : r;
    if (up) {
      k.cap('conc', was, y + 0.02, L(rgb(132, 128, 118)));
      k.detail(() => {
        const g = new Face(k, front.xz(front.len + 6 - (up - 1) * 5, 0), front.xz(front.len + 6 - up * 5, 0));
        for (let j = 0; j < 4; j++) {
          const q = g.xz(1.2 + j * 0.2, -1.6 - j * 4.2);
          if (within(q, was)) k.shrub(q[0], y, q[1], 1.3 + ((j * 7 + i) % 3) * 0.35, i * 31 + j);
        }
      });
    }
    was = p;
    for (const f of k.faces(p)) {
      const n = Math.max(1, Math.round(f.len / 1.5));
      f.box('stone', 0, f.len, y, y + 1.55, 0, 0.14, S);
      f.glass(0, f.len, y + 1.55, y + fh, -0.02, { nu: n, nv: 1, col: blue, line: street(f) ? 0.025 : 0.0119, dark: false, use: 1 });
      // round bays up the north half of the front
      if (f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.99 && f.len > 12) {
        const from = front.len * 0.42 - ((f.a[0] - front.a[0]) * front.t[0] + (f.a[1] - front.a[1]) * front.t[1]);
        for (let u = Math.max(1, from); u + 5.4 < f.len - 0.5; u += 6.2) {
          const N = 6, w = 5.4, d = 1.5;
          const q = Array.from({ length: N + 1 }, (_, j) => f.xz(u + (w * j) / N, Math.sin((Math.PI * j) / N) * d + 0.1));
          for (let j = 0; j < N; j++) {
            const b = new Face(k, q[j], q[j + 1]);
            b.rect('stone', 0, b.len, y, y + 1.55, 0.05, S);
            b.glass(0, b.len, y + 1.55, y + fh, 0, { nu: 1, nv: 1, col: blue, line: 0.03, dark: false, use: 1 });
          }
          k.cap('stone', q, y + 1.55, S);
          k.cap('stone', q, y, S, true);
        }
      }
    }
  }
  const top = 17 + floors * fh;
  k.ring('stone', was, top, top + 1.1, S);
  k.roof('stone', was, top + 1.1, 1.0, 0.4, S);
  // the gable over the south end of the front, a round window in it
  const g0 = front.len * 0.16, g1 = front.len * 0.46, gm = (g0 + g1) / 2, y0 = 17 + 9 * fh, y1 = top + 6.5;
  const P = (u: number, y: number, d: number): V3 => front.at(u, y, d);
  for (const [d, flip] of [[0.5, false], [-1.2, true]] as const) {
    const q = [P(g0, y0, d), P(g1, y0, d), P(g1, top + 1, d), P(gm, y1, d), P(g0, top + 1, d)];
    if (flip) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) k.tri('stone', q[0], q[i], q[i + 1], S);
  }
  k.quad('stone', P(g0, y0, -1.2), P(g0, y0, 0.5), P(g0, top + 1, 0.5), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(g1, y0, 0.5), P(g1, y0, -1.2), P(g1, top + 1, -1.2), P(g1, top + 1, 0.5), S);
  k.quad('stone', P(g0, top + 1, 0.5), P(gm, y1, 0.5), P(gm, y1, -1.2), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(gm, y1, 0.5), P(g1, top + 1, 0.5), P(g1, top + 1, -1.2), P(gm, y1, -1.2), S);
  const cy = top - 1.2, R = 2.3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2;
    k.tri('metal', P(gm, cy, 0.53), P(gm + Math.cos(a) * R, cy + Math.sin(a) * R, 0.53), P(gm + Math.cos(b) * R, cy + Math.sin(b) * R, 0.53), L(rgb(38, 44, 52)));
    const e = (x: number, q: number, d: number) => P(gm + Math.cos(x) * q, cy + Math.sin(x) * q, d);
    k.quad('stone', e(a, R + 0.45, 0.72), e(b, R + 0.45, 0.72), e(b, R, 0.72), e(a, R, 0.72), L(shade(stone, 1.08)));
    k.quad('stone', e(b, R + 0.45, 0.5), e(b, R + 0.45, 0.72), e(a, R + 0.45, 0.72), e(a, R + 0.45, 0.5), S);
  }
  // blue bands across the gable below the window
  for (let i = 9; i < 12; i++) front.glass(g0 + 0.8, g1 - 0.8, 17 + i * fh + 1.55, 17 + (i + 1) * fh, 0.52, { nu: 6, nv: 1, col: blue, dark: false, use: 1 });
  for (const u of [g0 + 1.5, gm, g1 - 1.5]) front.wash(u - 2, u + 2, y0 + 0.2, y0 + 9, 0.56, rgb(60, 48, 34));
  front.wash(0.5, front.len - 0.5, 17.1, 18.5, 0.16, rgb(40, 34, 26));
  for (let i = 0; i < 6; i++) roofUnit(front, gm + 4 + i * 1.5, top + 0.1, -9);
  front.sign('lz', gm, 18.4, 1.2, 0.3, [1, 1, 1], 0.3);
  front.sign('eye', front.len * 0.7, 9.7, 0.8, 0.12);
  front.sign('oriental', front.len * 0.3, 13.4, 0.8, 0.12);
  // more of the clinics' names on rails between the floors
  k.detail(() => { for (const [id, t, y] of [['skin', 0.12, 9.6], ['dental', 0.5, 13.3], ['pilates', 0.86, 13.3], ['clinic', 0.5, 9.6]] as const) { const u = front.len * t; front.box('metal', u - 2.6, u + 2.6, y - 0.1, y - 0.03, 0.16, 0.24, L(rgb(56, 56, 58))), front.letters(id, u, y, 0.6, { col: rgb(206, 206, 200), side: rgb(70, 70, 74), d: 0.16, t: 0.12, day: 0.12, night: 1.2, fit: 4.4 }); for (const q of [-2, 2]) front.box('metal', u + q - 0.03, u + q + 0.03, y - 0.09, y - 0.04, 0, 0.16, L(rgb(56, 56, 58))); } });
  plant(k, inset(was, 5), top + 0.1, 156);
}
