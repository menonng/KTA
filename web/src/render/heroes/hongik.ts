// The buildings on the way from the station to the university and round it, one by one after
// photographs of them (docs/implementation-plan.md (136); looked at only, never used as images).
import * as THREE from 'three';
import { fitOut } from './trades';
import { Face, inset, Kit, outward, rgb, rng, shade, type Hole, type Look, type RGB, type V2, type V3 } from './kit';
import { plant } from './station';

const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
const WHITE = rgb(222, 222, 218), DARK = rgb(44, 46, 50), BLACK = rgb(26, 27, 29);

/** 홍익로 18: the old bank in coral: slender piers, bulging panels between two rows of windows, a wide brow, banners on the roof. */
export function coralBank(k: Kit) {
  const D: V2 = [-257.15, 346.3], A: V2 = [-239.1, 365.6], B: V2 = [-252.9, 377.8], C: V2 = [-266.7, 362.9];
  // the corner between the two streets is cut
  const cut = (p: V2, q: V2, d: number): V2 => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [p[0] + ((q[0] - p[0]) / l) * d, p[1] + ((q[1] - p[1]) / l) * d];
  };
  const ring: V2[] = [cut(D, A, 4.4), A, B, C, cut(D, C, 4.4)];
  const c = rgb(230, 182, 166), P = L(c, 0, 0), in_ = shade(c, 0.86);
  const H = 9.6, body = inset(ring, 1.1);
  // (its foot goes down the slope of 홍익로 in the same render as its walls)
  k.ring('conc', inset([D, A, B, C], -0.05), -4, 0.02, P);
  k.cap('conc', inset([D, A, B, C], -0.05), 0.02, P);
  for (const f of k.faces(body)) {
    const back = f.n[1] > 0.5 && f.n[0] < 0.75 && f.n[0] > 0.2;
    const n = f.len < 8 ? 1 : Math.round(f.len / 2.85), w = f.len / n, pw = 0.5;
    if (back) {
      f.rect('conc', 0, f.len, 0, H, 0, P);
      continue;
    }
    for (let i = 0; i < n; i++) {
      const a = i * w + pw / 2, b = (i + 1) * w - pw / 2;
      fitOut(k, f, a + 0.1, b - 0.1, 0.45, 4.0, -0.55, ['beauty'], Math.round(a), rgb(238, 186, 172));
      fitOut(k, f, a + 0.1, b - 0.1, 6.0, 8.4, -0.55, ['beauty', 'cafe'], Math.round(a), rgb(238, 186, 172));
      f.rect('conc', a, b, 0, 0.45, -0.45, P);
      for (const h of [{ u0: a, u1: b, y0: 0.45, y1: 4.0 }, { u0: a, u1: b, y0: 6.0, y1: 8.4 }]) {
        f.reveal('conc', h, 0.55, L(in_));
        // a line of pink light round each window
        k.detail(() => f.frame({ u0: h.u0 + 0.1, u1: h.u1 - 0.1, y0: h.y0, y1: h.y1 - 0.05 }, -0.53, 0.07, 0.03, L(rgb(255, 176, 160)), {}, 'lamp'));
        k.detail(() => f.box('metal', (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, h.y0, h.y1, -0.55, -0.48, L(DARK)));
      }
      // the bulging panel between the floors
      const q: [number, number][] = [[4.0, -0.12], [4.5, 0.12], [5.5, 0.12], [6.0, -0.12]];
      for (let j = 0; j < 3; j++) k.quad('conc', f.at(a, q[j][0], q[j][1]), f.at(b, q[j][0], q[j][1]), f.at(b, q[j + 1][0], q[j + 1][1]), f.at(a, q[j + 1][0], q[j + 1][1]), P);
      if (i % 2 === 0 && f.len > 8) f.sign(['ad_face1', 'ad_face2', 'ad_face3'][(i / 2) % 3], (a + b) / 2, 1.9, 2.7, -0.4, [1, 1, 1], 0.7);
      f.rect('conc', a, b, 8.4, H, -0.02, P);
    }
    for (let i = 0; i <= n; i++) f.box('conc', Math.max(0, i * w - pw / 2), Math.min(f.len, i * w + pw / 2), 0, H, -0.55, 0.42, P);
  }
  // the brow: slanting out from the wall, upright above
  const o = outward(ring), brow = inset(ring, -0.6), under = inset(ring, 0.6);
  for (let i = 0; i < o.length; i++) {
    const j = (i + 1) % o.length;
    const q = (p: V2, y: number): V3 => [p[0], y, p[1]];
    k.quad('conc', q(under[i], 8.7), q(under[j], 8.7), q(brow[j], 10.0), q(brow[i], 10.0), P);
    k.quad('conc', q(brow[i], 10.0), q(brow[j], 10.0), q(brow[j], 11.6), q(brow[i], 11.6), P);
  }
  k.cap('conc', body, 8.7, P, true);
  k.roof('conc', brow, 11.6, 0.5, 0.35, P, { col: rgb(112, 74, 62) });
  // glass rail, and the stair of seats up to the upper deck
  k.detail(() => {
    for (const f of k.faces(inset(ring, -0.2))) f.glass(0, f.len, 11.6, 12.5, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: rgb(170, 190, 196), line: 0.02, dark: false, use: -1 });
  });
  const back = new Face(k, C, B), left = new Face(k, A, D);
  const hut: V2[] = [back.xz(0.8, -0.8), back.xz(back.len - 0.6, -0.8), back.xz(back.len - 0.6, -12), back.xz(back.len * 0.62, -12), back.xz(back.len * 0.62, -7.6), back.xz(0.8, -7.6)];
  k.block('conc', hut, 11.1, 14.4, P, false, { col: rgb(112, 74, 62) });
  for (const f of k.faces(hut)) if (f.n[0] < 0 && f.len > 3) f.glass(0.5, f.len - 0.5, 11.6, 13.7, 0.03, { nu: Math.max(1, Math.round(f.len / 1.6)), nv: 1, col: rgb(70, 92, 104) });
  for (let i = 0; i < 11; i++) {
    const g = back.part(1.0, back.len * 0.6, -7.6 - i * 0.72);
    g.box('conc', 0, g.len, 11.1, 14.4 - i * 0.3, -0.72, 0, L(shade(rgb(226, 160, 112), 0.95)));
  }
  // banners along the roof's edge
  k.detail(() => {
    const w = new Face(k, D, C);
    for (const [f, us] of [[left, [2, 8, 14, 20]], [w, [4, 11]]] as const)
      for (const u of us) {
        const p = f.xz(u, 0.2);
        k.tube('metal', p[0], p[1], 0.05, 11.6, 16.6, L(rgb(200, 200, 198)), 6);
        // (they all hang square to the corner)
        const q = new Face(k, ring[0], ring[ring.length - 1]);
        const b = new Face(k, p, [p[0] + q.t[0] * 0.95, p[1] + q.t[1] * 0.95]);
        b.sign('mwo_v', 0.5, 14.2, 4.2, 0.01, [1, 1, 1], 0.35);
        const e = new Face(k, b.b, b.a);
        e.sign('mwo_v', 0.45, 14.2, 4.2, 0.01, [1, 1, 1], 0.35);
      }
  });
  for (const f of k.faces(brow)) {
    if (f.len > 15) f.sign('mwo', f.len * 0.5, 10.8, 1.25, 0.06);
    else if (f.len > 3 && f.len < 8) new Face(k, f.a, f.b).sign('mwo', f.len / 2, 7.2, 0.62, -1.2);
  }
}

/** 홍익대 정문: five floors of teal glass, bowed a little, over a gate over thirty metres wide; pale stone piers, a wing in red bands, a tower behind. */
export function gate(k: Kit) {
  // along the front, from the left end as one comes up to it
  const g = new Face(k, [-24.5, 483.1], [-97.9, 557.9]), len = g.len, st = rgb(222, 221, 217), S = L(st, 1.25, 0.85), teal = rgb(112, 178, 182);
  // (measured from a photograph, tools/photo/gate.py: the bar's underside 18.2 m up and its top 37.9, storeys of 3.7 m)
  const p0 = 57, p1 = 95.8, w1 = 51.7, w0 = 32, s1 = 98.5, soffit = 18.2, glass0 = 19.8, fh = 3.7, top = 37.92, deep = 20;
  const at = (u0: number, u1: number, d0: number, d1: number): V2[] => [g.xz(u0, d1), g.xz(u1, d1), g.xz(u1, d0), g.xz(u0, d0)];
  // the far pier, its stair tower higher than the glass
  k.block('stone', at(p1, len, -deep, 0), 0, soffit + 2, S);
  k.block('stone', at(95.2, 101.2, -12, 0.9), 0, 41.3, S);
  k.block('stone', at(101, 103.9, -11, 0.3), 0, 40, S);
  // the near pier with the name down it
  k.block('stone', at(w1, p0, -deep, 0), 0, soffit + 2, S);
  // 弘藝大學校: bronze characters one under the other, stood off the stone (the photograph spaces them 1.6 of their height)
  g.letters('univ', w1 + 3.6, 14.9, 0.92, { col: rgb(62, 54, 44), side: rgb(38, 33, 27), d: 0.07, t: 0.09, day: 0, night: 0, down: 1.6, m: 'metal' });
  // the wing: four floors of stone and windows between red bands
  const w = g.part(w0, w1, 0.4), red = L(rgb(176, 98, 84), 1.4, 0.7), bh = 3.88, b0 = 8.25;
  for (let i = 0; i < 4; i++) {
    const y = b0 + i * bh, n = 9, cw = w.len / n;
    w.box('stone', 0, w.len, y, y + 0.95, -0.4, 0.2, red);
    if (i === 3) break;
    const holes: Hole[] = Array.from({ length: n }, (_, q) => (q % 4 === 0 ? { u0: q * cw + 0.06, u1: (q + 1) * cw - 0.06, y0: y + 0.96, y1: y + 3.62 } : { u0: q * cw + cw * 0.27, u1: q * cw + cw * 0.73, y0: y + 0.96, y1: y + 3.62 }));
    w.wall('stone', 0, w.len, y + 0.95, y + bh, holes, S);
    for (const h of holes) {
      w.reveal('stone', h, 0.3, S);
      w.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: h.u1 - h.u0 > 1.8 ? 2 : 1, nv: 2, col: rgb(104, 164, 168), line: 0.035, dark: false });
    }
  }
  // its ground floors: a lit hall behind columns
  fitOut(k, w, 0, w.len, 0.1, 5.2, -3.2, ['lobby', 'cafe', 'lobby'], 1);
  k.quad('metal', w.at(0, 5.2, -3.2), w.at(w.len, 5.2, -3.2), w.at(w.len, 5.2, 0.2), w.at(0, 5.2, 0.2), L(rgb(170, 168, 160)));
  w.rect('stone', 0, w.len, 5.2, b0, 0, S);
  for (let i = 0; i <= 4; i++) {
    const p = w.xz(0.6 + ((w.len - 1.2) * i) / 4, -0.4);
    k.tube('conc', p[0], p[1], 0.5, 0, 5.2, L(st));
  }
  k.block('stone', at(w0, w1, -deep, -2.8), 0, b0 + 3 * bh, S);
  k.block('stone', at(w0, w1, -deep, 0.4), b0 + 3 * bh + 0.95, b0 + 3 * bh + 1.2, S, true);
  k.detail(() => {
    // the pointed canopy over the door
    const u = w.len - 5;
    for (const flip of [0, 1]) {
      const a = w.at(u - 3, 4.2, 3.4), b = w.at(u + 3, 4.2, 3.4), c = w.at(u, 5.6, 0.3);
      if (flip) k.tri('metal', b, a, c, L(rgb(130, 46, 42)));
      else k.tri('metal', a, b, c, L(rgb(178, 62, 54)));
    }
    for (const s of [-2.8, 2.8]) k.bar('metal', w.at(u + s, 0, 3.2), w.at(u + s, 4.2, 3.2), 0.12, 0.12, L(rgb(200, 200, 198)));
  });
  // the low part to its left, and the campus side behind
  k.block('stone', at(0.4, w0, -deep, -0.6), 0, 11.6, S);
  for (let i = 0; i < 2; i++) for (let q = 0; q < 6; q++) g.glass(1.4 + q * 4.4, 4.6 + q * 4.4, 1.6 + i * 5, 4.8 + i * 5, -0.55, { nu: 2, nv: 2, col: rgb(104, 150, 156), dark: false });
  k.block('stone', at(6, 54, -46, -deep), 0, 27, S);
  // the underside of the bridge: a deep coffer with splayed ends
  const tan = L(rgb(206, 186, 160), 1.5, 1.5), P = (u: number, y: number, d: number): V3 => g.at(u, y, d), hi = soffit + 1.5;
  k.quad('metal', P(p0 + 2.4, hi, -deep), P(p1 - 2.4, hi, -deep), P(p1 - 2.4, hi, 0), P(p0 + 2.4, hi, 0), tan);
  k.quad('metal', P(p0, soffit, 0), P(p0, soffit, -deep), P(p0 + 2.4, hi, -deep), P(p0 + 2.4, hi, 0), tan);
  k.quad('metal', P(p1, soffit, -deep), P(p1, soffit, 0), P(p1 - 2.4, hi, 0), P(p1 - 2.4, hi, -deep), tan);
  for (const d of [-6.5, -13.5]) g.box('metal', p0 + 1, p1 - 1, soffit + 0.8, hi, d - 0.5, d + 0.5, L(rgb(178, 158, 134)), true);
  for (const [a, b] of [[p0, p0 + 2.4], [p1, p1 - 2.4]]) k.tri('stone', a < b ? P(a, soffit, 0) : P(b, hi, 0), a < b ? P(b, hi, 0) : P(a, soffit, 0), P(a, hi, 0), S);
  k.detail(() => {
    for (let i = 0; i < 5; i++) for (const d of [-3.4, -10, -16.6]) g.box('lamp', p0 + 5 + i * ((p1 - p0 - 10) / 4) - 0.5, p0 + 5 + i * ((p1 - p0 - 10) / 4) + 0.5, hi - 0.1, hi, d - 0.5, d + 0.5, L(rgb(240, 226, 200)), true);
  });
  // the glass bar, its front bowed
  const bow = (x: number) => 0.3 + 2.4 * Math.sin((Math.PI * (x - w0)) / (s1 - w0)), N = 10;
  const bar = (o: number): V2[] => [g.xz(w0, -deep), g.xz(s1, -deep), ...Array.from({ length: N + 1 }, (_, i) => { const x = s1 - ((s1 - w0) * i) / N; return g.xz(x, bow(x) + o); })];
  k.block('metal', bar(0), hi, glass0, L(rgb(222, 225, 222), 2.0, 1.0), true);
  for (const f of k.faces(bar(0))) {
    const n = Math.max(1, Math.round(f.len / 1.9)), front = f.n[0] * g.n[0] + f.n[1] * g.n[1] > 0.8;
    const course = (y0: number, y1: number, d: number, clear: boolean) => {
      f.glass(0, f.len, y0, y1, d, clear ? { nu: n * 2, nv: 1, col: rgb(84, 136, 152), line: 0.04, dark: false, use: 0 } : { nu: n, nv: 2, col: teal, line: 0.05, dark: false, use: -1 });
      if (front) k.detail(() => f.box('metal', 0, f.len, y1 - 0.06, y1 + 0.06, d, d + 0.24, L(rgb(206, 214, 211))));
    };
    // one low storey set back, then four: two metres of pale teal panel, 1.7 of clear ribbon, a band of panel on top
    course(glass0, 21.65, -0.25, true);
    f.box('metal', 0, f.len, 21.65, 22.17, -0.25, 0.42, L(rgb(170, 174, 168)), true);
    for (let i = 0; i < 4; i++) {
      const y = 22.17 + i * fh;
      course(y, y + 2, 0.4, false);
      course(y + 2, y + fh, 0.4, true);
    }
    course(36.97, top, 0.4, false);
    if (front) k.detail(() => { for (let q = 0; q <= n * 2; q++) f.box('metal', (f.len * q) / (n * 2) - 0.035, (f.len * q) / (n * 2) + 0.035, 22.17, top, 0.4, q % 2 ? 0.5 : 0.62, L(rgb(206, 214, 211))); });
    f.box('metal', 0, f.len, top, top + 0.95, 0, 0.55, L(rgb(222, 225, 222), 2.0, 0));
  }
  k.roof('metal', bar(0), top + 0.95, 0.9, 0.4, L(rgb(222, 225, 222)));
  // the tower behind: pale panels, square windows, dark glass at its top floors, an open frame on its shoulder
  const T = at(39.7, 58.6, -60, -40), TH = 54.6;
  for (const f of k.faces(T)) {
    const n = Math.round(f.len / 2.8), cw = f.len / n, holes: Hole[] = [];
    for (let i = 0; i < 14; i++) for (let q = 0; q < n; q++) holes.push({ u0: q * cw + 0.45, u1: (q + 1) * cw - 0.45, y0: 6.6 + i * 3.4, y1: 8.6 + i * 3.4 });
    f.wall('metal', 0, f.len, 0, TH, holes, L(rgb(222, 224, 220), 1.4, 1.03));
    for (const h of holes) {
      f.reveal('metal', h, 0.2, L(rgb(188, 190, 188)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 1, nv: 1, col: rgb(86, 130, 146) });
    }
  }
  k.roof('metal', T, TH, 1.2, 0.4, L(rgb(222, 224, 220)));
  const tf = new Face(k, g.xz(39.7, -40), g.xz(58.6, -40));
  k.detail(() => {
    for (let i = 0; i < 4; i++) k.bar('metal', tf.at(tf.len + 0.4, TH - 14.5 + i * 4, 0), tf.at(tf.len + 2.2 - i * 0.3, TH - 14.5 + i * 4, 0), 0.4, 0.4, L(WHITE));
    k.bar('metal', tf.at(tf.len + 2.4, TH - 18, 0), tf.at(tf.len + 1.2, TH, 0), 0.6, 0.6, L(WHITE));
  });
  tf.box('metal', tf.len * 0.42, tf.len + 1.4, TH - 1.4, TH - 0.8, 0, 1.6, L(WHITE), true);
}

/**
 * The pale hotel on 월드컵북로. Measured from a photograph (tools/photo/amanti.py), its width the map's: ten floors
 * of rooms 3.34 m apart, eleven windows 4.18 m apart, five wide panes, sixteen tall ones, sixteen slots with awnings.
 */
export function beigeHotel(k: Kit) {
  const ring: V2[] = [[-624.35, 8.6], [-615.5, 0.2], [-599.65, -5.2], [-568.55, 27.3], [-580.8, 38.25], [-600.45, 34.65]];
  const H = 59.8, st = rgb(204, 199, 191), S = L(st), J = L(st, 1.6, 0.55), lip = L(shade(st, 0.82)), white = L(rgb(232, 232, 230)), front = new Face(k, [-568.55, 27.3], [-599.65, -5.2]);
  for (const f of k.faces(ring)) {
    const main = f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.9 && f.len > 40;
    if (!main) {
      // the ends: a slit at each floor; the long back: windows as in front, plainer
      const holes: Hole[] = [], n = f.len > 22 ? Math.round(f.len / 4.2) : 1;
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < n; j++) {
          const u = (f.len * (j + 0.5)) / n, w = n > 1 ? 1.2 : 0.38;
          holes.push({ u0: u - w, u1: u + w, y0: 24.5 + i * 3.34, y1: 25.85 + i * 3.34 });
        }
      f.wall('stone', 0, f.len, 17, H, holes, S);
      f.rect('stone', 0, f.len, 0, 17, 0, J);
      for (const h of holes) {
        f.reveal('stone', h, 0.16, lip);
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.16, { nu: 2, nv: 1, col: rgb(70, 92, 118), line: 0.04, use: 1 });
      }
      f.box('stone', 0, f.len, H - 0.42, H, 0, 0.12, L(shade(st, 1.08)));
      continue;
    }
    const X = f.len / 45, rooms: Hole[] = [], wide: Hole[] = [], tall: Hole[] = [], slots: Hole[] = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 11; j++) rooms.push({ u0: (1.17 + j * 4.18) * X, u1: Math.min(3.76 + j * 4.18, 44.6) * X, y0: 24.52 + i * 3.34, y1: 25.86 + i * 3.34 });
    for (const [a, b] of [[1.25, 8.3], [9.75, 16.7], [18.1, 25.2], [26.4, 33.2], [34.8, 44.4]]) wide.push({ u0: a * X, u1: b * X, y0: 17.42, y1: 21.05 });
    for (let j = 0; j < 16; j++) tall.push({ u0: (1.22 + j * 2.795) * X, u1: (2.62 + j * 2.795) * X, y0: 13, y1: 15.53 });
    for (let j = 0; j < 11; j++) slots.push({ u0: (1.22 + j * 2.795) * X, u1: (2.78 + j * 2.795) * X, y0: 0.35, y1: 10.55 });
    const door: Hole = { u0: 32.4 * X, u1: 39.3 * X, y0: 0.35, y1: 4.1 }, last: Hole = { u0: 42.2 * X, u1: 43.8 * X, y0: 0.35, y1: 10.55 };
    f.wall('stone', 0, f.len, 16.6, H, [...rooms, ...wide], S);
    f.wall('stone', 0, f.len, 0, 16.6, [...tall, ...slots, door, last], J);
    f.box('stone', 0, f.len, H - 0.42, H, 0, 0.14, L(shade(st, 1.08)));
    f.box('stone', 0, f.len, 16.5, 16.68, 0, 0.07, S);
    for (const [q, h] of rooms.entries()) {
      const j = q % 11, narrow = (h.u1 - h.u0) * 0.36, at = j === 10 ? (h.u0 + h.u1) / 2 : j === 0 || j % 2 ? h.u1 - narrow : h.u0 + narrow, right = at > (h.u0 + h.u1) / 2;
      f.reveal('stone', h, 0.14, lip);
      // (a wide pane of sky, a narrow sash with a screen in it)
      f.glass(right ? h.u0 : at, right ? at : h.u1, h.y0, h.y1, -0.14, { nu: 1, nv: 1, col: rgb(74, 108, 152), line: 0.001, use: 1 });
      f.glass(right ? at : h.u0, right ? h.u1 : at, h.y0, h.y1, -0.14, { nu: 1, nv: 1, col: rgb(48, 56, 64), line: 0.001, use: 1 });
      k.detail(() => f.frame(h, -0.14, 0.1, 0.09, white, { u: [at] }));
    }
    for (const h of wide) {
      f.reveal('stone', h, 0.3, lip);
      const n = Math.round((h.u1 - h.u0) / 0.71);
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: n, nv: 1, col: rgb(70, 104, 146), line: 0.035, use: 2 });
      k.detail(() => f.frame(h, -0.3, 0.08, 0.1, L(BLACK), { u: Array.from({ length: n - 1 }, (_, i) => h.u0 + ((h.u1 - h.u0) * (i + 1)) / n) }));
    }
    for (const h of tall) {
      f.reveal('stone', h, 0.28, lip);
      f.glass(h.u0, h.u1, 14.34, h.y1, -0.28, { nu: 1, nv: 1, col: rgb(84, 116, 156), line: 0.001, use: 2 });
      f.glass(h.u0, h.u1, h.y0, 14.34, -0.28, { nu: 2, nv: 1, col: rgb(88, 98, 106), line: 0.03, use: 2 });
      k.detail(() => {
        f.frame(h, -0.28, 0.06, 0.08, L(DARK), { y: [14.34] });
        f.box('metal', (h.u0 + h.u1) / 2 - 0.025, (h.u0 + h.u1) / 2 + 0.025, h.y0, 14.34, -0.28, -0.21, L(DARK));
      });
    }
    slots.push(last);
    for (const [j, h] of slots.entries()) {
      f.reveal('stone', h, 0.4, lip);
      fitOut(k, f, h.u0, h.u1, h.y0, 3.9, -0.4, ['cafe', 'lobby', 'bakery'], j);
      f.glass(h.u0, h.u1, 5.8, h.y1, -0.4, { nu: 1, nv: 3, col: rgb(58, 70, 80), line: 0.03, use: 2 });
      f.rect('metal', h.u0, h.u1, 3.9, 5.8, -0.4, L(BLACK));
      // a tall awning of black cloth: steep, its sides closed, a mark in white on its skirt
      const cloth = L(rgb(26, 25, 28)), a = h.u0 + 0.02, b = h.u1 - 0.02;
      k.quad('conc', f.at(a, 4.05, 0.62), f.at(b, 4.05, 0.62), f.at(b, 5.86, 0.02), f.at(a, 5.86, 0.02), cloth);
      k.quad('conc', f.at(a, 3.74, 0.64), f.at(b, 3.74, 0.64), f.at(b, 4.05, 0.62), f.at(a, 4.05, 0.62), cloth);
      for (const [u, s] of [[a, 1], [b, -1]]) {
        const P = f.at(u, 3.9, 0), Q = f.at(u, 4.05, 0.62), T = f.at(u, 5.86, 0.02);
        if (s > 0) k.tri('conc', P, Q, T, cloth);
        else k.tri('conc', Q, P, T, cloth);
      }
      k.detail(() => {
        f.box('metal', (a + b) / 2 - 0.22, (a + b) / 2 + 0.22, 3.86, 3.92, 0.64, 0.65, L(rgb(206, 206, 202)));
        f.frame({ ...h, y1: 3.9 }, -0.4, 0.07, 0.1, L(BLACK), { y: [2.7] });
        // a lamp on each pier
        if (j < 10) f.box('metal', h.u1 + 0.53, h.u1 + 0.71, 2.5, 3.6, 0, 0.16, L(BLACK));
      });
    }
    // the way in: a deep porch under a stepped slab
    f.reveal('stone', door, 0.9, lip);
    fitOut(k, f, door.u0, door.u1, door.y0, 3.3, -0.9, ['lobby'], 1);
    f.rect('metal', door.u0, door.u1, 3.3, 4.1, -0.9, L(BLACK));
    f.box('stone', 31.4 * X, 41.7 * X, 4.15, 4.6, 0, 2.4, S, true);
    f.box('stone', 31.7 * X, 41.4 * X, 4.6, 5.05, 0, 2.1, S, true);
    for (const u of [31.7, 40.6]) f.box('stone', u * X, (u + 0.8) * X, 0, 4.15, 1.5, 2.3, J);
    k.detail(() => {
      for (let i = 0; i <= 6; i++) f.box('metal', door.u0 + ((door.u1 - door.u0) * i) / 6 - 0.04, door.u0 + ((door.u1 - door.u0) * i) / 6 + 0.04, 0.35, 3.3, -0.9, -0.8, L(BLACK));
      for (let i = 0; i < 3; i++) f.box('lamp', (33.6 + i * 2.3) * X, (33.9 + i * 2.3) * X, 4.1, 4.14, 0.9, 1.2, L(rgb(255, 232, 190)));
      // clipped shrubs before the piers
      for (let i = 0; i < 9; i++) {
        const p = f.xz((3.4 + i * 2.795) * X, 1.5);
        k.shrub(p[0], 0, p[1], 0.42 + (i % 3) * 0.09, 700 + i);
      }
    });
    f.letters('amanti', 28.6 * X, 55.75, 2.3, { col: rgb(244, 244, 240), side: rgb(150, 150, 146), d: 0.08, t: 0.16, day: 0.12, night: 1, track: 0.02, align: 'left', fit: 11.6 * X });
    f.letters('amanti_ko', 41 * X, 56.1, 1.5, { col: rgb(244, 244, 240), d: 0.08, t: 0.12, day: 0.12, night: 1, align: 'left' });
  }
  k.roof('stone', ring, H, 1.1, 0.4, S);
  plant(k, inset(ring, 6), H - 1, 31);
  k.detail(() => {
    for (let i = 0; i < 9; i++) {
      const p = front.xz(front.len * (0.22 + i * 0.045), -1.6);
      k.shrub(p[0], H - 0.8, p[1], 0.9 + (i % 3) * 0.3, 310 + i);
    }
  });
}

/** 홍익로5길 32: old red brick with five arched windows over a black arcade, a glazed lean-to on top, a brick tower set back behind. */
export function brickHotel(k: Kit) {
  const ring: V2[] = [[-438.5, 367.6], [-415.75, 351.15], [-400.35, 371.95], [-422.45, 387.95]];
  const tower: V2[] = [[-418.8, 357.2], [-403.8, 373.2], [-421.55, 389.7], [-436.6, 373.7]];
  const br = rgb(166, 102, 80), B = L(br), bk = rgb(58, 60, 66), K = L(bk);
  const f = new Face(k, [-422.45, 387.95], [-400.35, 371.95]), y1 = 6.0, H = 15.2;
  for (const g of k.faces(ring)) {
    if (g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9) continue;
    g.rect('brick', 0, g.len, 0, H, 0, B);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.glass(2 + j * (g.len / 4.4), 3.3 + j * (g.len / 4.4), 7 + i * 2.8, 8.6 + i * 2.8, 0.03, { nu: 2, nv: 1, col: rgb(60, 70, 78), use: 1 });
  }
  // the arcade: piers and flat arches in black panelling, the drive in the middle
  const bays: [number, number][] = [[1.6, 6.2], [8.0, 18.4], [20.0, f.len - 1.4]];
  let u = 0;
  for (const [a, b] of bays) {
    f.box('metal', u, a, 0, 4.4, -0.8, 0.1, K);
    k.detail(() => f.frame({ u0: u + 0.25, u1: a - 0.25, y0: 1.2, y1: 4.0 }, 0.1, 0.07, 0.05, L(shade(bk, 1.25))));
    u = b;
    // ribbed panel under a shallow arch
    const N = 10;
    for (let i = 0; i < N; i++) {
      const s = a + ((b - a) * i) / N, t = a + ((b - a) * (i + 1)) / N, h = (x: number) => 3.35 + 0.75 * Math.sin((Math.PI * (x - a)) / (b - a));
      k.quad('metal', f.at(s, h(s), 0), f.at(t, h(t), 0), f.at(t, 4.4, 0), f.at(s, 4.4, 0), L(rgb(96, 98, 102), 0.45, 0));
      k.quad('metal', f.at(s, h(s) - 0.12, 0.12), f.at(t, h(t) - 0.12, 0.12), f.at(t, h(t), 0.12), f.at(s, h(s), 0.12), K);
    }
    k.quad('conc', f.at(a, 0.04, -9), f.at(a, 0.04, 0), f.at(b, 0.04, 0), f.at(b, 0.04, -9), L(rgb(120, 118, 114), 0.6, 0.6));
    k.quad('brick', f.at(a, 0, 0), f.at(a, 0, -9), f.at(a, 4.4, -9), f.at(a, 4.4, 0), L(shade(br, 0.7)));
    k.quad('brick', f.at(b, 0, -9), f.at(b, 0, 0), f.at(b, 4.4, 0), f.at(b, 4.4, -9), L(shade(br, 0.7)));
    f.rect('brick', a, b, 0.05, 4.4, -9, L(shade(br, 0.45)));
    k.quad('metal', f.at(a, 4.4, -9), f.at(b, 4.4, -9), f.at(b, 4.4, 0), f.at(a, 4.4, 0), L(BLACK));
    k.detail(() => {
      for (let i = 0; i < Math.round((b - a) / 2.4); i++) {
        const p = f.xz(a + 1.2 + i * 2.4, -4);
        k.box('lamp', p[0], 4.3, p[1], 0.12, 0.08, 0.12, 0, L(rgb(250, 214, 150)));
      }
    });
  }
  f.box('metal', u, f.len, 0, 4.4, -0.8, 0.1, K);
  f.box('metal', 0, f.len, 4.4, y1, -0.4, 0.15, K);
  f.box('metal', -0.2, f.len + 0.2, y1, y1 + 0.35, -0.4, 0.45, K);
  k.detail(() => {
    for (let i = 0; i < 6; i++) f.frame({ u0: 0.4 + i * (f.len / 6), u1: (i + 1) * (f.len / 6) - 0.2, y0: 4.6, y1: y1 - 0.15 }, 0.15, 0.06, 0.04, L(shade(bk, 1.25)));
  });
  f.sign('ninebrick', f.len * 0.46, 5.2, 0.95, 0.26, [1, 1, 1], 0.7);
  f.sign('steak', f.len * 0.86, 5.2, 0.62, 0.26, [1, 1, 1], 0.7);
  // black planters of shrubs before the arcade, wire posts with creepers over the way in, small lamps on the piers
  k.detail(() => {
    const shrub = (u: number, y: number, d: number, w: number, h: number) => {
      const s = k.page.at('shrub');
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4 + u, c = f.xz(u, d), x = (Math.cos(a) * w) / 2, z = (Math.sin(a) * w) / 2, P = (e: number, q: number): V3 => [c[0] + x * e, y + q * h, c[1] + z * e];
        for (const e of [1, -1]) k.quad('sign', P(-e, 0), P(e, 0), P(e, 1), P(-e, 1), { col: [0.8, 0.8, 0.8], aux: [0, 0, 0] }, [[s.u0, s.v0], [s.u1, s.v0], [s.u1, s.v1], [s.u0, s.v1]]);
      }
    };
    for (const [a, b] of [[-0.4, 6.6], [18.8, f.len + 0.4]]) {
      const n = Math.round((b - a) / 1.15), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        f.box('metal', a + i * w + 0.03, a + (i + 1) * w - 0.03, 0, 0.55, 1.9, 2.5, L(rgb(52, 55, 60)), true);
        for (const q of [0.3, 0.72]) shrub(a + (i + q) * w, 0.42, 2.2, 0.95 + 0.2 * Math.sin(i * 2.3 + q), 0.75 + 0.22 * Math.sin(i * 1.7 + q * 4));
      }
    }
    for (const u of [7.1, 19.2]) {
      for (const [x, d] of [[-0.45, 1.5], [0.45, 1.5], [-0.45, 2.3], [0.45, 2.3]]) f.box('metal', u + x - 0.02, u + x + 0.02, 0, 4.1, d, d + 0.04, L(BLACK));
      for (let y = 0.3; y < 4.1; y += 0.3) for (const d of [1.5, 2.3]) f.box('metal', u - 0.45, u + 0.45, y, y + 0.012, d, d + 0.012, L(BLACK));
      for (let i = 0; i < 6; i++) shrub(u + 0.2 * Math.sin(i * 2.1), 0.3 + i * 0.6, 1.9, 0.85, 0.8);
    }
    // the wire arch from post to post
    const N = 14;
    for (const d of [1.55, 2.25]) for (let i = 0; i < N; i++) {
      const at = (t: number): V3 => f.at(7.1 + 12.1 * t, 3.9 + 0.75 * Math.sin(Math.PI * t), d);
      k.bar('metal', at(i / N), at((i + 1) / N), 0.03, 0.03, L(BLACK));
      if (d < 2 && i % 3 === 1) shrub(7.1 + (12.1 * i) / N, 3.75 + 0.7 * Math.sin((Math.PI * i) / N), 1.9, 0.6, 0.5);
    }
    for (let i = 0; i <= 5; i++) {
      const u = 0.7 + ((f.len - 1.4) * i) / 5;
      f.box('metal', u - 0.07, u + 0.07, 9.7, 10.1, 0.1, 0.26, L(BLACK));
      f.box('lamp', u - 0.05, u + 0.05, 9.68, 9.7, 0.12, 0.24, L(rgb(255, 214, 150)));
    }
  });
  // the arched windows between brick piers
  const n = 5, m = 0.7, w = (f.len - m * 2) / n, sill = y1 + 0.35, cap = 13.6;
  for (let i = 0; i < n; i++) {
    const c = m + w * (i + 0.5), r = w * 0.38, spring = 11.0;
    const shape = new THREE.Shape([new THREE.Vector2(c - w / 2, sill), new THREE.Vector2(c + w / 2, sill), new THREE.Vector2(c + w / 2, cap), new THREE.Vector2(c - w / 2, cap)]);
    const arc = (q: number, N = 18): V2[] => [[c - q, sill], [c + q, sill], ...Array.from({ length: N + 1 }, (_, j) => [c + Math.cos((Math.PI * j) / N) * q, spring + Math.sin((Math.PI * j) / N) * q] as V2)];
    const hole = arc(r);
    shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y))));
    flat(k, f, 'brick', shape, 0, B);
    // the black surround, standing proud
    const A = arc(r), I = arc(r - 0.24);
    for (let j = 2; j + 1 < A.length; j++) {
      k.quad('metal', f.at(I[j][0], I[j][1], 0.14), f.at(A[j][0], A[j][1], 0.14), f.at(A[j + 1][0], A[j + 1][1], 0.14), f.at(I[j + 1][0], I[j + 1][1], 0.14), K);
      k.quad('metal', f.at(I[j + 1][0], I[j + 1][1], 0.14), f.at(I[j + 1][0], I[j + 1][1], -0.4), f.at(I[j][0], I[j][1], -0.4), f.at(I[j][0], I[j][1], 0.14), K);
    }
    for (const s of [-1, 1]) f.box('metal', c + s * r - (s > 0 ? 0.24 : 0), c + s * r + (s > 0 ? 0 : 0.24), sill, spring, -0.4, 0.14, K);
    f.rect('metal', c - r, c + r, sill, sill + 1.7, -0.1, K);
    k.detail(() => f.frame({ u0: c - r + 0.45, u1: c + r - 0.45, y0: sill + 0.35, y1: sill + 1.4 }, -0.1, 0.06, 0.05, L(shade(bk, 1.25))));
    // small panes, a fan in the head
    f.glass(c - r + 0.2, c + r - 0.2, sill + 1.7, spring, -0.3, { nu: 6, nv: 5, col: rgb(74, 72, 68), line: 0.035, use: 1 });
    const N = 14, R = r - 0.2, G: Look = { col: rgb(74, 72, 68), aux: [-0.001, 0.001, 1] };
    for (let j = 0; j < N; j++) k.tri('glass', f.at(c, spring, -0.3), f.at(c + Math.cos((Math.PI * j) / N) * R, spring + Math.sin((Math.PI * j) / N) * R, -0.3), f.at(c + Math.cos((Math.PI * (j + 1)) / N) * R, spring + Math.sin((Math.PI * (j + 1)) / N) * R, -0.3), G, [[i + 0.5, 4.5], [i + 0.5, 4.6], [i + 0.6, 4.6]]);
    k.detail(() => {
      f.box('metal', c - R, c + R, spring - 0.07, spring + 0.07, -0.3, -0.18, K);
      for (let j = 1; j < 8; j++) k.bar('metal', f.at(c + Math.cos((Math.PI * j) / 8) * 0.5, spring + Math.sin((Math.PI * j) / 8) * 0.5, -0.24), f.at(c + Math.cos((Math.PI * j) / 8) * R, spring + Math.sin((Math.PI * j) / 8) * R, -0.24), 0.05, 0.05, K);
      for (let j = 0; j < 10; j++) k.bar('metal', f.at(c + Math.cos((Math.PI * j) / 10) * R * 0.62, spring + Math.sin((Math.PI * j) / 10) * R * 0.62, -0.24), f.at(c + Math.cos((Math.PI * (j + 1)) / 10) * R * 0.62, spring + Math.sin((Math.PI * (j + 1)) / 10) * R * 0.62, -0.24), 0.05, 0.05, K);
    });
  }
  for (const [a, b] of [[0, m], [f.len - m, f.len]]) f.rect('brick', a, b, sill, cap, 0, B);
  for (let i = 0; i <= n; i++) {
    const c = m + w * i;
    f.box('brick', Math.max(0, c - 0.27), Math.min(f.len, c + 0.27), sill, cap, 0, 0.2, B);
    k.detail(() => {
      f.box('metal', c - 0.09, c + 0.09, 10.4, 10.9, 0.2, 0.42, L(BLACK));
      f.box('lamp', c - 0.06, c + 0.06, 10.36, 10.4, 0.24, 0.38, L(rgb(250, 210, 140)));
    });
  }
  // cornice and the glazed lean-to over it
  f.box('metal', -0.2, f.len + 0.2, cap, cap + 0.3, -0.4, 0.5, K);
  f.box('metal', -0.5, f.len + 0.5, cap + 0.3, cap + 0.65, -0.4, 0.95, K);
  f.box('metal', -0.1, f.len + 0.1, cap + 0.65, H, -0.4, 0.3, L(rgb(96, 95, 102)));
  k.quad('glass', f.at(1.6, H, -0.2), f.at(f.len - 1.6, H, -0.2), f.at(f.len - 1.6, H + 1.1, -4), f.at(1.6, H + 1.1, -4), { col: rgb(84, 88, 94), aux: [0.03, 0.02, 1] }, [[0, 0], [12, 0], [12, 1], [0, 1]]);
  k.cap('conc', ring, H - 0.2, L(rgb(116, 112, 106)));
  // the tower
  const T = inset(tower, 2.5);
  for (const g of k.faces(T)) {
    const holes: Hole[] = [], c = Math.round(g.len / 4.2), cw = g.len / c;
    for (let i = 0; i < 7; i++) for (let j = 0; j < c; j++) {
      const wide = (j + i) % 2 === 0;
      holes.push({ u0: j * cw + (wide ? 0.8 : 1.4), u1: j * cw + (wide ? 3.0 : 2.4), y0: 16.6 + i * 2.95, y1: 18.5 + i * 2.95 });
    }
    g.wall('brick', 0, g.len, H - 0.3, 37, holes, B);
    for (const h of holes) {
      g.reveal('brick', h, 0.25, L(shade(br, 0.8)));
      g.glass(h.u0, h.u1, h.y0, h.y1, -0.25, { nu: h.u1 - h.u0 > 1.5 ? 2 : 1, nv: 1, col: rgb(150, 152, 150), line: 0.05, use: 1 });
    }
    k.detail(() => {
      for (let j = 1; j < c; j++) g.box('metal', j * cw - 0.06, j * cw + 0.06, H, 37, 0, 0.13, L(DARK));
    });
  }
  k.roof('brick', T, 37, 1.0, 0.35, B);
  plant(k, inset(T, 5), 36.1, 32);
}

/** A flat shape (x along the wall, y up) with holes, on a face at depth d. */
function flat(k: Kit, f: Face, m: 'brick' | 'stone' | 'conc', shape: THREE.Shape, d: number, l: Look, bend: (u: number, y: number) => number = () => 0) {
  const { shape: c, holes } = shape.extractPoints(1);
  if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
  for (const h of holes) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...c, ...holes.flat()];
  for (const [i, j, q] of THREE.ShapeUtils.triangulateShape(c, holes)) {
    const P = [i, j, q].map((s) => f.at(all[s].x, all[s].y, d + bend(all[s].x, all[s].y)));
    k.tri(m, P[0], P[1], P[2], l, [i, j, q].map((s) => [all[s].x, all[s].y] as V2) as [V2, V2, V2]);
  }
}

/**
 * The concrete net of the folded building: thick diagonals crossing at every second floor, the
 * openings between them rounded at their corners, `t` thick, folded in and out by `bend`.
 */
function net(k: Kit, f: Face, y0: number, y1: number, nu: number, step: number, w: number, t: number, l: Look, bend: (u: number, y: number) => number) {
  const du = f.len / nu, rows = Math.round((y1 - y0) / step);
  // openings: diamonds about (i, j) with i + j odd, cut by the wall's edges
  const clip = (q: V2[]): V2[] => {
    let p = q;
    const e: [(v: V2) => number][] = [[(v) => v[0] - w * 0.55], [(v) => f.len - w * 0.55 - v[0]], [(v) => v[1] - y0 - (y0 > 0 ? w * 0.6 : 0.02)], [(v) => y1 - w - v[1]]];
    for (const [s] of e) {
      const o: V2[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], x = s(a), y = s(b);
        if (x >= 0) o.push(a);
        if (x >= 0 !== y >= 0) o.push([a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]);
      }
      p = o;
    }
    return p;
  };
  const round = (p: V2[], r: number): V2[] =>
    p.flatMap((c, i) => {
      const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
      const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]), q = Math.min(r, la * 0.45, lb * 0.45);
      const A: V2 = [c[0] + ((a[0] - c[0]) / la) * q, c[1] + ((a[1] - c[1]) / la) * q], B: V2 = [c[0] + ((b[0] - c[0]) / lb) * q, c[1] + ((b[1] - c[1]) / lb) * q];
      return [0, 0.25, 0.5, 0.75, 1].map((s) => {
        const u = 1 - s;
        return [A[0] * u * u + 2 * c[0] * u * s + B[0] * s * s, A[1] * u * u + 2 * c[1] * u * s + B[1] * s * s] as V2;
      });
    });
  const sl = Math.hypot(du, step), hx = du - (w / 2) * (sl / step), hy = step - (w / 2) * (sl / du);
  const holes: V2[][] = [];
  for (let j = -1; j <= rows + 1; j++)
    for (let i = 0; i <= nu; i++) {
      if ((i + j) % 2 === 0) continue;
      const c: V2 = [i * du, y0 + j * step];
      const d = clip([[c[0] - hx, c[1]], [c[0], c[1] - hy], [c[0] + hx, c[1]], [c[0], c[1] + hy]]);
      if (d.length < 3) continue;
      let a = 0;
      for (let q = 0; q < d.length; q++) a += d[q][0] * d[(q + 1) % d.length][1] - d[(q + 1) % d.length][0] * d[q][1];
      if (Math.abs(a) < 1.2) continue;
      holes.push(round(d, 0.75));
    }
  // the plate is cut in rows a step high, so the folds fall on its edges
  const sh = new THREE.Shape();
  const N = rows * 2;
  sh.moveTo(0, y0);
  sh.lineTo(f.len, y0);
  for (let i = 1; i <= N; i++) sh.lineTo(f.len, y0 + ((y1 - y0) * i) / N);
  for (let i = N; i >= 1; i--) sh.lineTo(0, y0 + ((y1 - y0) * i) / N);
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, f, 'conc', sh, 0, l, bend);
  for (const h of holes)
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) continue;
      const da = bend(a[0], a[1]), db = bend(b[0], b[1]);
      k.quad('conc', f.at(b[0], b[1], db), f.at(a[0], a[1], da), f.at(a[0], a[1], da - t), f.at(b[0], b[1], db - t), l);
      k.quad('conc', f.at(a[0], a[1], da), f.at(b[0], b[1], db), f.at(b[0], b[1], db - t), f.at(a[0], a[1], da - t), l);
    }
}

/** 놀이터 옆 접힌 격자: eight floors behind a white concrete net folded in and out, standing on splayed legs. */
export function foldedNet(k: Kit) {
  const E0: V2 = [-192.8, 600.65], E1: V2 = [-189.05, 588.8], N1: V2 = [-200.95, 585.1], W1: V2 = [-205.85, 589.1], W0: V2 = [-208.0, 595.95];
  const ring: V2[] = [E1, E0, W0, W1, N1], C = L(rgb(214, 214, 210)), H = 30.5, fl = 3.6, y0 = 0, inner = inset(ring, 1.5);
  const tri = (y: number) => Math.abs((((y - y0) / 7.2) % 2) - 1); // 1 at every fourth floor, 0 between
  const bend = (_u: number, y: number) => 0.75 * tri(y) - 0.25;
  const faces = k.faces(ring), street = faces.filter((f) => f.len > 11 && (f.n[0] > 0.5 || f.n[1] < -0.5));
  // the net starts at the second floor; under it two splayed legs a face, those at the shared
  // corner running out of the net's own knot there
  const knot: V2 = E1;
  for (const f of street) {
    net(k, f, 7.2, 28.8, 4, fl, 0.95, 0.55, C, bend);
    const near = Math.hypot(f.a[0] - knot[0], f.a[1] - knot[1]) < 0.5, c = near ? 0 : f.len, s = near ? 1 : -1, n: V3 = [f.n[0], 0, f.n[1]];
    k.bar('conc', f.at(c + s * 5.6, 0, 0.35), f.at(c + s * 0.3, 7.9, 0.2), 1.05, 0.6, C, n);
    k.bar('conc', f.at(f.len - c - s * 2.6, 0, 0.2), f.at(f.len - c - s * 0.5, 7.9, 0.1), 0.95, 0.6, C, n);
    f.box('conc', 0, f.len, 3.35, 3.9, -0.6, 0.05, C, true);
  }
  // the parapet over it
  k.block('conc', inset(ring, -0.5), 28.8, H, C, true);
  for (const f of faces) if (!street.includes(f)) f.rect('conc', 0, f.len, 0, H, 0, C);
  // floors: slabs out to the net, glass behind rails
  for (let i = 1; i < 8; i++) k.block('conc', inset(ring, 0.35), i * fl - 0.32, i * fl, C, true);
  for (const f of k.faces(inner)) {
    if (!(f.n[0] > 0.5 || f.n[1] < -0.5)) continue;
    fitOut(k, f, 0, f.len, 0.1, fl - 0.4, 0, ['cafe', 'clothes'], 3);
    for (let i = 1; i < 8; i++) fitOut(k, f, 0, f.len, i * fl, (i + 1) * fl - 0.32, 0, i < 3 ? ['clothes', 'beauty'] : ['office'], i + 4);
    k.detail(() => {
      const n = Math.max(1, Math.round(f.len / 1.9));
      for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.03, (f.len * j) / n + 0.03, 0, 28.6, 0, 0.08, L(DARK));
    });
  }
  k.detail(() => {
    for (const f of k.faces(inset(ring, 0.55))) if (f.n[0] > 0.5 || f.n[1] < -0.5) for (let i = 1; i < 8; i++) f.glass(0, f.len, i * fl, i * fl + 1.05, 0, { nu: 8, nv: 1, col: rgb(168, 190, 196), line: 0.012, dark: false, use: -1 });
  });
  k.cap('conc', inset(ring, 0.3), H - 1.2, L(rgb(150, 150, 146)));
  k.block('conc', [[-207.2, 595.6], [-205.4, 589.8], [-201.6, 590.9], [-203.4, 596.8]], H - 1.2, H + 5, C);
  k.tube('metal', -202, 592, 0.05, H + 5, H + 8, L(rgb(180, 180, 178)), 6);
}

/** The pale stone building with the arched top next to it: a round-headed window under the vault, five rows of paired windows, a blank wing half as wide. */
export function archTop(k: Kit) {
  const st = rgb(206, 204, 194), S = L(st, 1.3, 1.0);
  // the arch's front and the wing's, facing 와우산로
  const f = new Face(k, [-197.9, 624.7], [-193.8, 609.65]), g = new Face(k, [-196.3, 608.95], [-194.15, 601.25]);
  const deep = 14, H = 30.4, c = f.len / 2, r = f.len / 2, spring = H - r;
  const N = 24, arch = (q: number): V2[] => Array.from({ length: N + 1 }, (_, i) => [c + Math.cos((Math.PI * i) / N) * q, spring + Math.sin((Math.PI * i) / N) * q]);
  const holes: Hole[] = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) holes.push({ u0: c + (s < 0 ? -3.1 : 0.7), u1: c + (s < 0 ? -0.7 : 3.1), y0: 8.6 + i * 2.95, y1: 9.75 + i * 2.95 });
  const win = 4.0, wy = 23.6, sh = new THREE.Shape();
  sh.moveTo(0, 7.2);
  sh.lineTo(f.len, 7.2);
  for (const [x, y] of arch(r)) sh.lineTo(x, y);
  const semi: V2[] = [[c + win, wy], ...Array.from({ length: N - 1 }, (_, i) => [c + Math.cos((Math.PI * (i + 1)) / N) * win, wy + Math.sin((Math.PI * (i + 1)) / N) * win] as V2), [c - win, wy]];
  sh.holes.push(new THREE.Path(semi.map(([x, y]) => new THREE.Vector2(x, y))));
  for (const h of holes) sh.holes.push(new THREE.Path([[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, f, 'stone', sh, 0, S);
  for (const h of holes) {
    f.reveal('stone', h, 0.25, S);
    f.glass(h.u0, h.u1, h.y0, h.y1, -0.25, { nu: 2, nv: 1, col: rgb(98, 128, 122), line: 0.05, dark: false });
  }
  // rounded boxes between each pair
  k.detail(() => {
    for (let i = 0; i < 5; i++) {
      const y = 8.6 + i * 2.95, q = Array.from({ length: 7 }, (_, j) => f.xz(c + Math.cos((Math.PI * (6 - j)) / 6) * 0.6, Math.sin((Math.PI * j) / 6) * 0.55));
      for (let j = 0; j < 6; j++) new Face(k, q[j], q[j + 1]).rect('stone', 0, Math.hypot(q[j + 1][0] - q[j][0], q[j + 1][1] - q[j][1]), y - 0.1, y + 1.3, 0, S);
      k.cap('stone', q, y + 1.3, S);
      k.cap('stone', q, y - 0.1, S, true);
    }
  });
  // the round window: dark glass, three rings stepping in to it
  for (let q = 0; q < 3; q++) {
    const R0 = win + 0.75 - q * 0.28, R1 = R0 - 0.28, d = 0.16 - q * 0.1;
    for (let i = 0; i < N; i++) {
      const a = (Math.PI * i) / N, b = (Math.PI * (i + 1)) / N, P = (t: number, R: number, e: number) => f.at(c + Math.cos(t) * R, wy + Math.sin(t) * R, e);
      k.quad('stone', P(a, R0, d), P(b, R0, d), P(b, R1, d), P(a, R1, d), L(shade(st, 0.96 - q * 0.05)));
      k.quad('stone', P(b, R0, d - 0.12), P(b, R0, d), P(a, R0, d), P(a, R0, d - 0.12), S);
      k.quad('stone', P(a, R1, d), P(b, R1, d), P(b, R1, d - 0.4), P(a, R1, d - 0.4), L(shade(st, 0.8)));
    }
  }
  for (let i = 0; i < N; i++) k.tri('glass', f.at(c, wy, -0.3), f.at(c + Math.cos((Math.PI * i) / N) * win, wy + Math.sin((Math.PI * i) / N) * win, -0.3), f.at(c + Math.cos((Math.PI * (i + 1)) / N) * win, wy + Math.sin((Math.PI * (i + 1)) / N) * win, -0.3), { col: rgb(40, 52, 62), aux: [-0.001, 0.001, 0] }, [[0.5, 0.5], [0.5, 0.6], [0.6, 0.6]]);
  f.box('stone', c - win - 0.5, c + win + 0.5, wy - 0.35, wy, -0.3, 0.25, S);
  k.detail(() => {
    for (const x of [-1.4, 0, 1.4]) f.box('metal', c + x - 0.05, c + x + 0.05, wy, wy + Math.sqrt(win * win - x * x), -0.3, -0.2, L(DARK));
    f.box('metal', c - win, c + win, wy + 1.4, wy + 1.5, -0.3, -0.2, L(DARK));
  });
  // the vault running back
  const A = arch(r);
  for (let i = 0; i < N; i++) k.quad('stone', f.at(A[i][0], A[i][1], 0), f.at(A[i][0], A[i][1], -deep), f.at(A[i + 1][0], A[i + 1][1], -deep), f.at(A[i + 1][0], A[i + 1][1], 0), L(rgb(176, 172, 158), 2.2, 0));
  k.quad('stone', f.at(0, 0, -deep), f.at(0, 0, 0), f.at(0, spring, 0), f.at(0, spring, -deep), S);
  k.quad('stone', f.at(f.len, 0, 0), f.at(f.len, 0, -deep), f.at(f.len, spring, -deep), f.at(f.len, spring, 0), S);
  const rear = new Face(k, f.xz(f.len, -deep), f.xz(0, -deep));
  const bs = new THREE.Shape();
  bs.moveTo(0, 0);
  bs.lineTo(f.len, 0);
  for (const [x, y] of A) bs.lineTo(x, y);
  flat(k, rear, 'stone', bs, 0, S);
  // two shop floors: dark ribbed bands, a terrace with a deck
  fitOut(k, f, 0.5, f.len * 0.72, 0.1, 3.0, -0.5, ['cafe', 'music'], 0);
  fitOut(k, f, 0.5, f.len * 0.72, 3.9, 6.0, -0.3, ['music'], 2);
  f.rect('metal', 0.5, f.len * 0.72, 3.0, 3.9, -0.1, L(DARK, 0.25, 0));
  f.rect('metal', 0.5, f.len * 0.72, 6.0, 7.2, 0.05, L(BLACK, 0.22, 0));
  f.rect('stone', 0, 0.5, 0, 7.2, 0, S);
  f.wall('stone', f.len * 0.72, f.len, 0, 7.2, [{ u0: f.len * 0.78, u1: f.len * 0.9, y0: 0, y1: 3 }], L(rgb(222, 222, 216)));
  f.rect('metal', f.len * 0.78, f.len * 0.9, 0, 3, -0.4, L(BLACK));
  f.sign('sound', f.len * 0.52, 6.6, 0.8, 0.12);
  f.sign('black', f.len * 0.32, 3.45, 0.6, 0.0);
  k.detail(() => {
    // orange awning over the deck
    k.quad('metal', f.at(1, 2.5, 2.2), f.at(7, 2.5, 2.2), f.at(7, 3.0, 0), f.at(1, 3.0, 0), L(rgb(196, 118, 64)));
    k.quad('metal', f.at(7, 2.5, 2.2), f.at(1, 2.5, 2.2), f.at(1, 3.0, 0), f.at(7, 3.0, 0), L(rgb(150, 88, 48)));
    for (let u = 0.6; u < 8.4; u += 1.5) k.bar('metal', f.at(u, 0, 3.0), f.at(u, 1.0, 3.0), 0.07, 0.07, L(rgb(140, 92, 58)));
    for (const y of [0.55, 1.0]) k.bar('metal', f.at(0.6, y, 3.0), f.at(8.1, y, 3.0), 0.06, 0.09, L(rgb(140, 92, 58)));
    f.sign('rent', 0.9, 14, 0.9, 0.05);
  });
  // the wing: a quarter vault over a blank wall with one slit
  const gl = g.len, wt = 27.2, q0 = wt - gl * 0.62, M = 10, prof: V2[] = Array.from({ length: M + 1 }, (_, i) => [gl - gl * 0.62 * (1 - Math.cos((Math.PI * i) / 2 / M)), q0 + gl * 0.62 * Math.sin((Math.PI * i) / 2 / M)]);
  const ws = new THREE.Shape();
  ws.moveTo(0, 0);
  ws.lineTo(gl, 0);
  for (const [x, y] of prof) ws.lineTo(x, y);
  ws.lineTo(0, wt);
  ws.holes.push(new THREE.Path([[gl * 0.5, 9], [gl * 0.5 + 0.35, 9], [gl * 0.5 + 0.35, 24], [gl * 0.5, 24]].map(([x, y]) => new THREE.Vector2(x, y))));
  const wl = L(rgb(200, 192, 172), 1.1, 0.55);
  flat(k, g, 'stone', ws, -1.6, wl);
  g.rect('metal', gl * 0.5 - 0.6, gl * 0.5 + 0.95, 8.5, 24.5, -1.95, L(BLACK));
  g.glass(gl * 0.5, gl * 0.5 + 0.35, 9, 24, -1.75, { nu: 1, nv: 6, col: rgb(44, 54, 60) });
  for (let i = 0; i < M; i++) k.quad('stone', g.at(prof[i][0], prof[i][1], -1.6), g.at(prof[i][0], prof[i][1], -deep + 1), g.at(prof[i + 1][0], prof[i + 1][1], -deep + 1), g.at(prof[i + 1][0], prof[i + 1][1], -1.6), wl);
  k.quad('stone', g.at(0, wt, -1.6), g.at(prof[M][0], wt, -1.6), g.at(prof[M][0], wt, -deep + 1), g.at(0, wt, -deep + 1), wl);
  k.quad('stone', g.at(gl, 0, -1.6), g.at(gl, 0, -deep + 1), g.at(gl, q0, -deep + 1), g.at(gl, q0, -1.6), wl);
  const wr = new Face(k, g.xz(gl, -deep + 1), g.xz(0, -deep + 1));
  wr.rect('stone', 0, gl, 0, wt, 0, wl);
  // the green awning over the stair down
  k.quad('metal', g.at(0.4, 2.4, 0.6), g.at(gl - 1.2, 2.4, 0.6), g.at(gl - 1.2, 3.3, -1.6), g.at(0.4, 3.3, -1.6), L(rgb(48, 88, 58)));
  g.rect('metal', 0.5, gl - 1.3, 0, 2.5, -1.55, L(BLACK));
}

/** 와우산로 179: a slim eight-floor tower in bare concrete, one brace zigzagging from floor to floor round its three street sides. */
export function braceTower(k: Kit) {
  const ring: V2[] = [[508.85, 67.3], [515.4, 56.25], [522.45, 60.25], [523.55, 63.75], [518.25, 72.7]];
  const C = L(rgb(206, 207, 203)), H = 35.8, base = 5.0, fh = 3.55, r = outward(ring), body = inset(ring, 1.0);
  const faces = k.faces(ring), street = (f: Face) => f.n[0] > 0.1 && !(f.n[1] > 0.8 && f.n[0] < 0.55);
  const sb = faces.map((f) => (f.n[0] > 0.45 ? 1 : 0));
  // slabs right round at every floor
  for (let i = 0; i <= 8; i++) {
    const y = i === 0 ? 0.6 : base + (i - 1) * fh;
    k.block('conc', r, y - (i === 0 ? 0.6 : 0.42), y + 0.18, C, true);
  }
  faces.forEach((f, i) => {
    if (!sb[i]) {
      f.rect('conc', 0, f.len, 0, 32.4, 0, C);
      if (f.len > 9) for (let j = 1; j < 8; j++) f.glass(f.len * 0.12, f.len * 0.2, base + (j - 1) * fh + 0.6, base + j * fh - 0.9, 0.03, { nu: 1, nv: 1, col: rgb(52, 62, 70) });
      return;
    }
    const next = sb[(i + 1) % faces.length], prev = sb[(i + faces.length - 1) % faces.length];
    // corner posts only where the building ends; the braces meet at the corners between
    if (!prev) f.box('conc', 0, 0.55, 0, H - 1.6, -0.6, 0, C, true);
    if (!next) f.box('conc', f.len - 0.55, f.len, 0, H - 1.6, -0.6, 0, C, true);
    for (let j = 0; j < 9; j++) {
      const y0 = j === 0 ? 0.6 : base + (j - 1) * fh, y1 = j === 0 ? base : y0 + fh, up = (i + j) % 2 === 0;
      if (y1 > H - 0.4) continue;
      const w = 0.62, a = up ? 0.15 : f.len - 0.15, b = up ? f.len - 0.15 : 0.15;
      const n: V3 = [f.n[0], 0, f.n[1]];
      k.bar('conc', f.at(a, y0 + 0.1, -0.28), f.at(b, y1 - 0.2, -0.28), w, 0.56, C, n);
    }
  });
  // rooms behind, tall panes
  k.faces(body).forEach((f) => {
    if (!street(f)) return;
    for (let j = 0; j < 9; j++) {
      const y0 = j === 0 ? 0.75 : base + (j - 1) * fh + 0.18, y1 = j === 0 ? base - 0.42 : y0 + fh - 0.6;
      if (y1 > H) continue;
      fitOut(k, f, 0, f.len, y0, y1, 0, y0 < 3 ? ['cafe'] : ['office'], Math.round(y0));
    }
    k.detail(() => {
      const n = Math.max(1, Math.round(f.len / 2.0));
      for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.04, (f.len * j) / n + 0.04, 0.6, 32.6, 0, 0.09, L(rgb(176, 178, 178)));
    });
  });
  // the attic: a concrete edge over glass
  faces.forEach((f, i) => {
    if (!sb[i]) return;
    f.box('conc', 0, f.len, H - 0.5, H, -0.7, 0.02, C, true);
    f.glass(0.3, f.len - 0.3, base + 8 * fh + 0.1, H - 0.5, -0.9, { nu: 3, nv: 1, col: rgb(96, 122, 142), dark: false });
  });
  const attic = [r[0], r[1], r[2], r[3], r[4]];
  k.cap('conc', inset(attic, 0.2), 32.4, L(rgb(150, 150, 146)));
  k.block('conc', [[515.0, 58.0], [521.6, 61.5], [522.7, 63.8], [518.6, 70.6], [514.0, 67.8]], H - 0.45, H, C, true);
}

/** The red corner shop building beside it: windows under gold half-moons, black bookshop floors below. */
export function redCorner(k: Kit) {
  const ring: V2[] = [[508.0, 50.4], [510.5, 45.05], [518.95, 49.1], [520.75, 55.4], [520.35, 56.15]];
  const red = rgb(198, 72, 62), R = L(red, 0.24, 0.12), gold = rgb(206, 162, 62), H = 13.8, y1 = 6.6;
  for (const f of k.faces(ring)) {
    const street = f.n[1] < -0.3 || f.n[0] > 0.5;
    if (!street || f.len < 2) {
      f.rect('conc', 0, f.len, 0, H, 0, L(rgb(150, 142, 132)));
      continue;
    }
    fitOut(k, f, 0.2, f.len - 0.2, 0.3, 2.9, -0.05, ['books'], 5);
    f.rect('conc', 0, f.len, 0, 0.3, 0, L(BLACK));
    f.box('metal', 0, f.len, 2.9, 3.5, -0.1, 0.12, L(BLACK));
    fitOut(k, f, 0.4, f.len - 0.4, 3.5, 5.4, -0.05, ['books', 'cafe'], 8);
    f.box('metal', 0, f.len, 5.4, y1, -0.1, 0.2, L(BLACK));
    for (const [a, b] of [[0, 0.4], [f.len - 0.4, f.len]]) f.rect('metal', a, b, 0, 5.4, 0, L(BLACK));
    f.sign(f.len > 8 ? 'book1' : 'book2', f.len * 0.4, 6.0, 0.72, 0.24);
    const n = Math.max(2, Math.round(f.len / 2.8)), w = f.len / n, holes: Hole[] = [];
    for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) holes.push({ u0: j * w + w * 0.2, u1: j * w + w * 0.8, y0: y1 + 0.9 + i * 3.3, y1: y1 + 2.2 + i * 3.3 });
    f.wall('brick', 0, f.len, y1, H, holes, R);
    for (const h of holes) {
      const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2 + 0.12, N = 12;
      f.reveal('brick', h, 0.2, L(shade(red, 0.7)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 1, col: rgb(56, 66, 74), line: 0.06, use: 1 });
      k.detail(() => f.frame({ u0: h.u0 - 0.08, u1: h.u1 + 0.08, y0: h.y0 - 0.08, y1: h.y1 + 0.08 }, 0, 0.14, 0.14, L(rgb(74, 62, 40))));
      for (let i = 0; i < N; i++) {
        const a = (Math.PI * i) / N, b = (Math.PI * (i + 1)) / N, P = (t: number, q: number, d: number) => f.at(c + Math.cos(t) * q, h.y1 + 0.1 + Math.sin(t) * q * 0.62, d);
        k.tri('metal', P(0, 0, 0.12), P(a, r, 0.12), P(b, r, 0.12), L(gold));
        k.quad('metal', P(b, r, 0), P(b, r, 0.2), P(a, r, 0.2), P(a, r, 0), L(shade(gold, 0.7)));
      }
      f.box('brick', h.u0 - 0.15, h.u1 + 0.15, h.y0 - 0.42, h.y0 - 0.1, 0, 0.28, L(rgb(70, 58, 38)));
    }
    f.box('brick', 0, f.len, H - 0.3, H, -0.2, 0.08, L(shade(red, 0.8)));
  }
  k.roof('brick', ring, H, 0.8, 0.25, R);
  k.detail(() => k.box('metal', 514, H - 0.8, 51, 1.1, 1.8, 0.9, 0.4, L(rgb(196, 194, 186))));
}

/** 와우산로18길 34: one slab of concrete leaning back from the street and twisting to a point, its corner lifted off a glass hall. */
export function leaningSpa(k: Kit) {
  // corners at the ground: north-west (the entrance), north-east, south-east, south-west
  const NW: V2 = [-137.3, 614.05], NE: V2 = [-125.0, 611.9], SE: V2 = [-122.95, 621.35], SW: V2 = [-136.85, 622.4];
  const C = L(rgb(150, 151, 150)), D = L(rgb(112, 113, 112));
  const V = (p: V2, y: number): V3 => [p[0], y, p[1]];
  const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // the leaning face: from the ground at the north-east up to the ridge along the south; its low
  // west end is lifted to the apex over the door, its high west end pulls up to the point
  const apex = V([NW[0] + 0.6, NW[1] + 1.2], 6.6), peak = V([SW[0] + 0.2, SW[1] - 1.0], 24.6), top1 = V([SE[0] - 0.6, SE[1] - 1.6], 17.0), foot = V(NE, 0.0);
  // a hollow, twisted sheet between the west edge (apex to peak) and the east one (foot to ridge)
  const S = (s: number, t: number): V3 => {
    const w = mix(apex, peak, t), e = mix(foot, top1, t);
    const p = mix(w, e, s);
    const sag = Math.sin(Math.PI * s) * Math.sin(Math.PI * t);
    return [p[0], p[1] - sag * 0.9 - 1.5 * Math.sin(Math.PI * s) * t ** 4, p[2] + sag * 0.5];
  };
  // openings in it, skewed as the sheet leans: s0, s1, t0, t1, shear
  const op: [number, number, number, number, number][] = [
    [0.42, 0.92, 0.74, 0.93, 0.04],
    [0.46, 0.68, 0.48, 0.66, 0.05],
    [0.2, 0.38, 0.4, 0.53, 0.05],
    [0.8, 0.9, 0.4, 0.47, 0.03],
    [0.55, 0.66, 0.15, 0.24, 0.03],
    [0.86, 0.92, 0.2, 0.25, 0.02],
    [0.06, 0.12, 0.8, 0.83, 0.02],
  ];
  const hole = ([s0, s1, t0, t1, q]: number[]): V2[] => [[s0 - q, t0], [s1 - q, t0], [s1 + q, t1], [s0 + q, t1]];
  // drawn as a fine grid, the cells under an opening left out and cut to its edge
  const G = 44, Hh = 40;
  const polys = op.map(hole);
  const nrm = (s: number, t: number): V3 => {
    const a = S(Math.min(1, s + 0.01), t), b = S(Math.max(0, s - 0.01), t), c = S(s, Math.min(1, t + 0.01)), d = S(s, Math.max(0, t - 0.01));
    const u: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n: V3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
    const l = Math.hypot(...n) || 1, q = n[2] > 0 ? -1 : 1;
    return [(n[0] / l) * q, (n[1] / l) * q, (n[2] / l) * q];
  };
  const put = (m: 'conc', p: V2[], l: Look) => {
    const P = p.map(([s, t]) => S(s, t)), nn = p.map(([s, t]) => nrm(s, t));
    for (let i = 1; i + 1 < P.length; i++) {
      const a = P[0], b = P[i], c = P[i + 1];
      const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const uv = (v: V3): V2 => [v[0], v[1] * 1.2];
      if (nz < 0) k.tri(m, a, b, c, l, [uv(a), uv(b), uv(c)], [nn[0], nn[i], nn[i + 1]]);
      else k.tri(m, a, c, b, l, [uv(a), uv(c), uv(b)], [nn[0], nn[i + 1], nn[i]]);
    }
  };
  // rows of the grid follow the openings' slanting edges, so they come out clean
  const cutT = [...new Set([0, 1, ...op.flatMap((o) => [o[2], o[3]]), ...Array.from({ length: Hh }, (_, i) => i / Hh)])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < cutT.length; i++) {
    const t0 = cutT[i], t1 = cutT[i + 1];
    if (t1 - t0 < 1e-4) continue;
    const tm = (t0 + t1) / 2;
    const act = polys.filter((q) => q[0][1] < tm && q[2][1] > tm);
    const edge = (q: V2[], left: boolean, t: number) => {
      const [a, b] = left ? [q[0], q[3]] : [q[1], q[2]];
      return a[0] + ((b[0] - a[0]) * (t - a[1])) / (b[1] - a[1]);
    };
    const spans: [(t: number) => number, (t: number) => number][] = [];
    let from: (t: number) => number = () => 0;
    for (const q of act.sort((x, y) => x[0][0] - y[0][0])) {
      spans.push([from, (t) => edge(q, true, t)]);
      from = (t) => edge(q, false, t);
    }
    spans.push([from, () => 1]);
    for (const [a, b] of spans) {
      const n = Math.max(1, Math.round((b(tm) - a(tm)) * G * 0.6));
      for (let j = 0; j < n; j++) {
        const f = (t: number, x: number) => a(t) + (b(t) - a(t)) * x;
        put('conc', [[f(t0, j / n), t0], [f(t0, (j + 1) / n), t0], [f(t1, (j + 1) / n), t1], [f(t1, j / n), t1]], C);
      }
    }
  }
  // reveals and glass in the openings; the big one near the top is open to the sky
  polys.forEach((q, i) => {
    const off = (p: V3, t: number, s: number): V3 => {
      const n = nrm(s, t);
      return [p[0] - n[0] * 0.7, p[1] - n[1] * 0.7, p[2] - n[2] * 0.7];
    };
    const o = q.map(([s, t]) => S(s, t)), b = q.map(([s, t]) => off(S(s, t), t, s));
    for (let j = 0; j < 4; j++) {
      const m = (j + 1) % 4;
      k.quad('conc', o[j], o[m], b[m], b[j], D);
      k.quad('conc', o[m], o[j], b[j], b[m], D);
    }
    if (i === 0) return;
    const gl: Look = { col: rgb(120, 146, 160), aux: [-0.02, 0.02, 1] };
    k.quad('glass', b[1], b[0], b[3], b[2], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.quad('glass', b[0], b[1], b[2], b[3], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  });
  // the west wall: upright, from the lifted corner to the point, grooves waving across its middle
  const wf = new Face(k, NW, SW), W = (u: number, y: number, d = 0): V3 => wf.at(wf.len - u, y, d);
  const ul = wf.len, ua = ul - 1.2;
  // its slanting edges: from the point down to the apex (towards the street), then back down to the ground
  const edgeUp = (y: number) => 1.0 + ((ua - 1.0) * (24.6 - y)) / (24.6 - 6.6), edgeLo = (y: number) => ua * 0.38 + (ua - ua * 0.38) * (y / 6.6);
  const Y = 60;
  for (let i = 0; i < Y; i++) {
    const y0 = (24.6 * i) / Y, y1 = (24.6 * (i + 1)) / Y, e = (y: number) => (y < 6.6 ? edgeLo(y) : edgeUp(y));
    const u0 = (y: number) => (y > 22 ? ((y - 22) / 2.6) * 0.95 : 0);
    k.quad('conc', W(u0(y0), y0), W(e(y0), y0), W(e(y1), y1), W(u0(y1), y1), C, [[u0(y0), y0], [e(y0), y0], [e(y1), y1], [u0(y1), y1]]);
  }
  k.detail(() => {
    const r = rng(34);
    for (let i = 0; i < 30; i++) {
      const y = 7.0 + i * 0.36, e = edgeUp(y) - 0.05, len = 1.6 + r() * 2.2 + Math.sin(i * 0.33) * 0.8, n = 7;
      for (let j = 0; j < n; j++) {
        const a = e - (len * j) / n, b = e - (len * (j + 1)) / n, w = (u: number) => y + Math.sin((e - u) * 1.9 + i * 0.12) * 0.16 * (1 - (e - u) / len);
        k.bar('conc', W(b, w(b), 0.012), W(a, w(a), 0.012), 0.13, 0.03, L(rgb(52, 53, 54)), [wf.n[0], 0, wf.n[1]]);
      }
    }
    wf.glass(1.3, 2.3, 13.6, 15.2, 0.04, { nu: 1, nv: 1, col: rgb(150, 170, 182), use: 1 });
  });
  // back and east walls; behind the big opening the back is open too, under the ridge (a terrace)
  const R = (q: number): V3 => S(q, 1), Bk = (q: number, y: number): V3 => [SW[0] + (SE[0] - SW[0]) * q, y, SW[1] + (SE[1] - SW[1]) * q];
  const both = (a: V3, b: V3, c: V3, d: V3) => (k.quad('conc', a, b, c, d, C), k.quad('conc', b, a, d, c, C));
  for (let i = 0; i < 12; i++) {
    const a = i / 12, b = (i + 1) / 12, open = a > 0.38 && b < 0.96, r0 = R(a), r1 = R(b);
    both(Bk(a, 0), Bk(b, 0), Bk(b, open ? 12 : r1[1] - 1), Bk(a, open ? 12 : r0[1] - 1));
    // the ridge itself: a beam from the sheet to the back wall
    both(Bk(a, r0[1] - 1), Bk(b, r1[1] - 1), r1, r0);
    if (open) both([r0[0], r0[1] - 0.9, r0[2] - 0.3], [r1[0], r1[1] - 0.9, r1[2] - 0.3], r1, r0);
  }
  k.quad('conc', Bk(0.02, 11.9), Bk(0.98, 11.9), S(0.98, 0.7), S(0.35, 0.62), D);
  k.tri('conc', V(SE, 0), V(NE, 0), top1, C);
  k.tri('conc', V(NE, 0), V(SE, 0), top1, C);
  // the hall under the lifted corner: glass along the street and round to the side, a timber beam, a stair
  const in0: V2 = [NW[0] + 1.6, NW[1] + 2.4], h1: V2 = [NE[0] - 1.8, NE[1] + 1.6], h2: V2 = [SW[0] + 1.2, SW[1] - 3.2];
  const hf = new Face(k, h1, in0), hs = new Face(k, in0, h2);
  for (const f of [hf, hs]) {
    // cut to what stands under the sheet
    const n = 12;
    for (let i = 0; i < n; i++) {
      const u0 = (f.len * i) / n, u1 = (f.len * (i + 1)) / n, hAt = (u: number) => (f === hf ? Math.max(0.3, 7.0 * (u / f.len)) : Math.max(0.5, 7.0 * (1 - u / f.len)));
      const a = hAt(u0), b = hAt(u1), l: Look = { col: rgb(250, 228, 190), aux: [6, 4.4, 1] };
      k.quad('room', f.at(u0, 0.05), f.at(u1, 0.05), f.at(u1, Math.min(b, 4.3)), f.at(u0, Math.min(a, 4.3)), l, [[u0, 0], [u1, 0], [u1, Math.min(b, 4.3)], [u0, Math.min(a, 4.3)]]);
      if (Math.max(a, b) > 5) k.quad('room', f.at(u0, 5), f.at(u1, 5), f.at(u1, Math.max(5, b)), f.at(u0, Math.max(5, a)), { ...l, aux: [6, 3, 1] }, [[u0, 0], [u1, 0], [u1, Math.max(0, b - 5)], [u0, Math.max(0, a - 5)]]);
      if (Math.min(a, b) > 3.6) f.box('metal', u0, u1, 4.3, 5.0, -0.2, 0.12, L(rgb(126, 74, 46)));
    }
    k.detail(() => {
      for (let i = 1; i < 6; i++) f.box('metal', (f.len * i) / 6 - 0.035, (f.len * i) / 6 + 0.035, 0, Math.min(6.4, f === hf ? 7 * (i / 6) : 7 * (1 - i / 6)), 0, 0.08, L(BLACK));
    });
  }
  // the paving under it, and rails along the pavement
  k.cap('conc', [NW, NE, [NE[0] + 0.3, NE[1] + 2], [SW[0] + 0.5, SW[1] - 2]], 0.05, L(rgb(122, 122, 118), 1.2, 1.2));
  k.detail(() => {
    const f = new Face(k, [NE[0] - 1, NE[1] - 1.0], [NW[0] + 4, NW[1] - 1.0]);
    const n = Math.round(f.len / 1.4);
    for (let i = 0; i <= n; i++) k.bar('metal', f.at((f.len * i) / n, 0), f.at((f.len * i) / n, 1.0), 0.05, 0.05, L(BLACK));
    for (const y of [0.4, 0.7, 1.0]) k.bar('metal', f.at(0, y), f.at(f.len, y), 0.045, 0.045, L(BLACK));
    k.tube('metal', top1[0] - 3, top1[2], 0.04, 19, 23, L(rgb(170, 170, 168)), 6);
  });
}
