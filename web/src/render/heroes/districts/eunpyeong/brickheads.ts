// 은평: the brick centre by 구파발역 with its pairs of tall heads.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { fitOut } from '../../trades';
import { box4, cutWall, G, L, pierced, rail, shapeGlass, tree } from './parts';

/**
 * Four brick volumes 5.45 m wide in a row of 29 m, a glazed bay with black drum-fronted balconies set back between each two. Every
 * volume ends in two heads of unequal height with a slit between them; its windows are slices of a circle in fields of pierced
 * brick. At its south end a free-standing brick frame with one great square opening, balconies in the gap. Front view measured
 * from the architects' elevation photograph (23.4 m to the highest head), depth from their plan.
 */
export function brickHeads(k: Kit) {
  const f = new Face(k, [-575.5, -8880], [-573.0, -8848]), D = 15.5, br = rgb(142, 77, 57), B = L(br), IN = L(shade(br, 0.72)), blk = L(rgb(30, 31, 34)), glass = rgb(56, 68, 76), W = 5.45, P = 7.87;
  const R = (u0: number, u1: number, d0: number, d1: number): V2[] => [f.xz(u0, d0), f.xz(u1, d0), f.xz(u1, d1), f.xz(u0, d1)];
  const A = 0.62, Z = 4.83, C = (A + Z) / 2, RI = 1.13;
  /** A slice of a circle on its chord (dome) or hanging from it (bowl). */
  const slice = (o: number, y: number, up: boolean, w = Z - A - 0.24): V2[] => {
    const r = (w * w) / 8 / RI + RI / 2, a = Math.asin(w / 2 / r), n = 12;
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = a - (2 * a * i) / n, h = r * Math.cos(t) - r + RI;
      return [o + C + r * Math.sin(t), up ? y + h : y + RI - h] as V2;
    });
  };
  type Op = { t: 'dome' | 'bowl' | 'slot' | 'field'; y: number; open?: boolean };
  type Vol = { l: number; r: number; slit: number; ops: Op[]; strips: V2[]; foot: 'pass' | 'shop' };
  const vols: Vol[] = [
    { l: 21.3, r: 20.5, slit: 17.02, ops: [{ t: 'slot', y: 15.87, open: true }, { t: 'dome', y: 8.63 }, { t: 'field', y: 5 }], strips: [[9.8, 15.8]], foot: 'pass' },
    { l: 20.2, r: 19.6, slit: 17.02, ops: [{ t: 'dome', y: 15.87 }, { t: 'field', y: 12.25 }, { t: 'bowl', y: 8.63 }, { t: 'dome', y: 5 }], strips: [[6.2, 8.6]], foot: 'shop' },
    { l: 20.6, r: 21.8, slit: 13.4, ops: [{ t: 'bowl', y: 12.25, open: true }, { t: 'field', y: 8.63 }, { t: 'bowl', y: 5 }], strips: [[2.85, 4.95]], foot: 'shop' },
    { l: 22.1, r: 23.4, slit: 17.02, ops: [{ t: 'dome', y: 15.87, open: true }, { t: 'slot', y: 12.25, open: true }, { t: 'bowl', y: 8.63 }, { t: 'dome', y: 5 }], strips: [], foot: 'shop' },
  ];
  const TOP = 17.02;
  vols.forEach((v, i) => {
    const o = i * P, sl = o + 2.55, sr = o + 2.89, Y = v.slit;
    const holes: V2[][] = v.ops.filter((q) => q.t !== 'field').map((q) => (q.t === 'slot' ? box4(o + A, o + Z, q.y, q.y + RI) : slice(o, q.y, q.t === 'dome')));
    const g = v.foot === 'pass' ? { u0: o + 0.44, u1: o + 4.97, y0: 0, y1: 2.78 } : { u0: o + 0.5, u1: o + 4.95, y0: 0.02, y1: 2.78 };
    const deepIn = (q: Op) => (q.open ? 1.3 : 0.22);
    // front: below the slit one wall, above it the two heads
    f.wall('brick', o, o + W, 0, 4.8, [{ u0: g.u0, u1: g.u1, y0: 0, y1: g.y1 }], B);
    const hy = (r: V2[]) => Math.min(...r.map((p) => p[1]));
    const low = holes.filter((h) => hy(h) < Y - 0.3), cut = Math.min(Y, TOP);
    cutWall(k, f, 'brick', o, o + W, 4.8, cut, low, B, 0.22, IN);
    for (const [a, b, t, off] of [[o, sl, v.l, 0.02], [sr, o + W, v.r, 0]] as const) {
      const ring = R(a, b, 0, -D), F = k.faces(ring);
      for (const q of F) {
        const front = q.n[0] * f.n[0] + q.n[1] * f.n[1] > 0.99, side = q.n[0] * f.t[0] + q.n[1] * f.t[1], out = Math.abs(side) < 0.1 || (side < 0 ? a === o : b === o + W);
        q.rect('brick', 0, q.len, front ? cut : out ? 0 : 13.3, t + (front ? off : 0), 0, B);
      }
      k.roof('brick', ring, t, i > 1 ? 3 : 1.4, 0.3, B, L(rgb(104, 104, 100)));
    }
    // the slit: dark glass at its back, its floor
    f.rect('metal', sl, sr, Y - 0.1, Math.max(v.l, v.r) - 1.2, -1.4, L(rgb(48, 34, 30)));
    f.rect('brick', sl, sr, 0, Y, -D, B);
    if (i === 3) {
      // (the slit goes on down to the slot below)
      f.rect('conc', sl, sr, 13.38, 15.9, 0.004, L(rgb(58, 32, 25)));
    }
    if (i === 1 || i === 2) f.glass(sl, sr, Y, 18.3, -0.5, { nu: 1, nv: i === 2 ? 5 : 1, col: rgb(150, 166, 172), line: 0.02, use: 0 });
    for (const q of v.ops) {
      if (q.t === 'field') {
        pierced(k, f, o + A - 0.02, o + Z + 0.02, q.y, q.y + 1.16);
        continue;
      }
      const ring = q.t === 'slot' ? box4(o + A, o + Z, q.y, q.y + RI) : slice(o, q.y, q.t === 'dome');
      if (q.t !== 'slot') {
        const w = Z - A - 0.24, r = (w * w) / 8 / RI + RI / 2;
        pierced(k, f, o + A, o + Z, q.y, q.y + RI + 0.04, (u, y) => {
          const h = q.t === 'dome' ? y - q.y : q.y + RI - y;
          return Math.hypot(u - o - C, h - RI + r) > r + 0.09;
        });
      }
      if (q.open) {
        // a hollow behind the wall: its floor, sides and glass a good way in
        const e = -deepIn(q), a = o + A, b = o + Z, y1 = q.y + RI;
        for (const [m, s] of [[a, 1], [b, -1]] as V2[]) k.quad('brick', ...((s > 0 ? [f.at(m, q.y, -0.2), f.at(m, q.y, e), f.at(m, y1, e), f.at(m, y1, -0.2)] : [f.at(m, q.y, e), f.at(m, q.y, -0.2), f.at(m, y1, -0.2), f.at(m, y1, e)]) as [V3, V3, V3, V3]), IN);
        k.quad('brick', f.at(a, y1, e), f.at(b, y1, e), f.at(b, y1, -0.2), f.at(a, y1, -0.2), IN);
        k.quad('brick', f.at(a, q.y, -0.2), f.at(b, q.y, -0.2), f.at(b, q.y, e), f.at(a, q.y, e), IN);
        f.glass(a, b, q.y, y1, e, { nu: 5, nv: 1, col: glass, line: 0.03, use: 0 });
      } else {
        shapeGlass(k, f, ring, -0.18, glass, 0.98, 0, 0.025);
        k.detail(() => {
          for (const s of [-1, 1]) {
            const u = o + C + s * 1.42, tip = o + C + s * 1.98, y = q.t === 'dome' ? q.y : q.y + RI, y2 = q.t === 'dome' ? q.y + 0.5 : y - 0.5;
            f.plate('metal', [[u, y], [tip, y], [u, y2]], -0.18, -0.15, L(rgb(168, 172, 174)));
          }
        });
      }
    }
    for (const [a, b] of v.strips) pierced(k, f, o + 2.52, o + 2.94, a, b, undefined, 0.004, 0.13);
    if (v.foot === 'shop') {
      f.reveal('brick', g, 0.35, IN);
      fitOut(k, f, g.u0, g.u1, 0.05, g.y1, -0.35, [(['cafe', 'office', 'books'] as const)[i - 1]], 40 + i);
      k.detail(() => f.frame(g, -0.38, 0.05, 0.05, L(rgb(150, 154, 156)), { u: [1, 2, 3].map((n) => g.u0 + (n * (g.u1 - g.u0)) / 4) }));
    } else {
      // the way through under the first volume
      f.reveal('brick', g, 5, IN);
      f.rect('metal', g.u0, g.u1, 0, g.y1, -5, L(rgb(44, 44, 46), 1.5, 0));
      f.rect('glass', g.u0 + 2.2, g.u1 - 0.9, 0.05, 2.5, -4.98, { col: glass, aux: [-0.03, 0.03, 3] }, 0);
      k.detail(() => { for (let n = 0; n < 3; n++) k.quad('lamp', f.at(g.u0 + 1, 2.77, -1 - n * 1.4), f.at(g.u0 + 1.2, 2.77, -1 - n * 1.4), f.at(g.u0 + 1.2, 2.77, -0.8 - n * 1.4), f.at(g.u0 + 1, 2.77, -0.8 - n * 1.4), L(rgb(255, 236, 206))); });
    }
  });
  // the bays between them
  const back = -1.95;
  const drum = (u0: number, u1: number, y0: number, y1: number, d: number, out: number) => {
    const n = 8, c = (y0 + y1) / 2, h = (y1 - y0) / 2, q = (i: number): V2 => [c + Math.cos((Math.PI * i) / n) * h, d + out * Math.sin((Math.PI * i) / n) ** 0.7];
    for (let i = 0; i < n; i++) {
      const [ya, da] = q(i), [yb, db] = q(i + 1);
      k.quad('metal', f.at(u0, yb, db), f.at(u1, yb, db), f.at(u1, ya, da), f.at(u0, ya, da), blk);
    }
  };
  const bays: { top: number; bands: V2[]; roof: number }[] = [
    { top: 19, bands: [[9.55, 11.2], [2.75, 4.1]], roof: 19 },
    { top: 13.1, bands: [[13, 14.7], [6.05, 7.5]], roof: 14.7 },
    { top: 19.9, bands: [[9.55, 11.2], [2.75, 4.1]], roof: 17.6 },
  ];
  bays.forEach((b, i) => {
    const u0 = i * P + W, u1 = (i + 1) * P;
    const cuts = [0.05, ...[...b.bands].reverse().flatMap(([a, c]) => [a, c]), b.top].filter((v, n, a) => n === 0 || v > a[n - 1] || n === a.length - 1);
    for (let n = 0; n + 1 < cuts.length; n += 2) if (cuts[n + 1] - cuts[n] > 0.3) f.glass(u0, u1, cuts[n], cuts[n + 1], back, { nu: 2, nv: Math.max(1, Math.round((cuts[n + 1] - cuts[n]) / 1.05)), col: glass, line: 0.035, use: 0 });
    for (const [a, c] of b.bands) {
      drum(u0, u1, a, c, back, 1.35);
      // glass rail and planting over the drum
      k.detail(() => {
        f.rect('pane', u0, u1, c - 0.1, c + 0.95, back + 0.95, { col: [1, 1, 1], aux: [0.1, 1, 0] });
        f.box('metal', u0, u1, c + 0.93, c + 0.98, back + 0.93, back + 0.97, blk);
        for (let j = 0; j < 3; j++) { const p = f.xz(u0 + 0.5 + j * 0.7, back + 0.55); k.shrub(p[0], c - 0.1, p[1], 0.32, 70 + i * 9 + j); }
      });
    }
    k.cap('conc', R(u0, u1, back, -D), b.roof, L(rgb(120, 118, 112)));
    f.rect('metal', u0, u1, 0, 0.05, back, blk);
    const e = new Face(k, f.xz(u1, -D), f.xz(u0, -D));
    e.glass(0, u1 - u0, 0.3, b.roof - 0.6, 0, { nu: 2, nv: 14, col: glass, line: 0.04, use: 0 });
    e.rect('brick', 0, u1 - u0, b.roof - 0.6, b.roof, 0.01, B);
    if (i === 1) k.detail(() => [[1.1, 4], [0.9, 8]].forEach(([a, c], j) => { const p = f.xz(u0 + a, back - c); tree(k, p[0], 14.7, p[1], 3.4, 300 + j); }));
    if (i === 2) {
      k.detail(() => f.frame({ u0, u1, y0: 17.6, y1: 19.9 }, back + 0.02, 0.06, 0.06, blk, { u: [(u0 + u1) / 2] }));
      f.box('metal', u0 + 0.2, u1 - 0.2, 0.05, 2.5, back, back + 0.06, L(rgb(122, 126, 128)));
      f.glass(u0 + 0.28, u1 - 0.28, 0.1, 2.42, back + 0.07, { nu: 2, nv: 1, col: glass, line: 0.05, dark: false, use: 3 });
    }
  });
  // the south end: windows and pierced brick in the last wall, balconies, and the frame
  const E = 3 * P + W, s = new Face(k, f.xz(E, 0), f.xz(E, -D));
  pierced(k, s, 4.6, 10.6, 19.4, 20.7);
  s.glass(1.7, 5.4, 0.1, 15.5, 0.02, { nu: 3, nv: 12, col: glass, line: 0.05, use: 0 });
  s.glass(7.4, 13, 9.2, 13.6, 0.02, { nu: 5, nv: 3, col: glass, line: 0.05, use: 0 });
  const q = new Face(k, f.xz(E + 3, -1.5), f.xz(E + 3, -D)), T = 0.62, H = 16.7, w = q.len;
  const ho = { u0: 0.26 * w, u1: 0.82 * w, y0: 8.9, y1: 13.9 }, slot = { u0: 1.9, u1: 3.1, y0: 0, y1: 6.5 }, door = { u0: 6.2, u1: 9.4, y0: 0, y1: 2.6 };
  q.wall('brick', 0, w, 0, H, [ho, slot, door], B);
  for (const h of [ho, slot, door]) q.reveal('brick', h, T, IN);
  const qi = new Face(k, q.xz(w, -T), q.xz(0, -T));
  qi.wall('brick', 0, w, 0, H, [ho, slot, door].map((h) => ({ u0: w - h.u1, u1: w - h.u0, y0: h.y0, y1: h.y1 })), B);
  for (const u of [0, w]) k.quad('brick', ...((u ? [q.at(u, 0, 0), q.at(u, 0, -T), q.at(u, H, -T), q.at(u, H, 0)] : [q.at(u, 0, -T), q.at(u, 0, 0), q.at(u, H, 0), q.at(u, H, -T)]) as [V3, V3, V3, V3]), B);
  k.cap('brick', [q.xz(0), q.xz(w), q.xz(w, -T), q.xz(0, -T)], H, B);
  pierced(k, q, 0.4 * w, 0.8 * w, 4.8, 6.3);
  for (const y of [6.9, 13.1]) {
    // a black tub from the wall to the frame, plants over its edge
    drum(E, E + 3 - T, y - 1.1, y + 0.35, -2.4, 1.3);
    k.cap('metal', R(E, E + 3 - T, -2.3, -9), y - 0.2, blk);
    k.cap('metal', R(E, E + 3 - T, -2.3, -9), y - 0.5, blk, true);
    rail(k, f, [[E, y + 0.3, -1.5], [E + 3 - T, y + 0.3, -1.5]], 1, L(rgb(120, 122, 124)), 4, 0.8);
    k.detail(() => { for (let j = 0; j < 4; j++) { const p = f.xz(E + 0.35 + j * 0.55, -1.9); k.shrub(p[0], y + 0.2, p[1], 0.5, 90 + j + y); } });
  }
  // a small white balcony seen in the great opening
  s.box('metal', 9.6, 11.4, 9.5, 9.6, 0, 1.2, L(rgb(190, 192, 192)));
  k.detail(() => { for (let j = 0; j < 13; j++) s.box('metal', 9.6 + j * 0.147, 9.63 + j * 0.147, 9.6, 10.7, 1.16, 1.19, L(rgb(196, 198, 198))); });
  // night: lamps at the foot of the volumes
  for (let i = 1; i < 4; i++) f.wash(i * P + 0.5, i * P + 4.95, 2.8, 3.8, 0.01, [0.05, 0.035, 0.02]);
}
