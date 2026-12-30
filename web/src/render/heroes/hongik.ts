// The buildings on the way from the station to the university and round it, one by one after
// photographs of them (docs/implementation-plan.md (136); looked at only, never used as images).
import * as THREE from 'three';
import { fitOut } from './trades';
import { Face, inset, Kit, outward, rgb, rng, shade, type Hole, type Look, type RGB, type V2, type V3 } from './kit';
import { plant } from './station';

const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });
const WHITE = rgb(222, 222, 218), DARK = rgb(44, 46, 50), BLACK = rgb(26, 27, 29);

/**
 * 홍익로 18: the old bank in coral. Measured on photographs of its front and from the air: bays of 3 m
 * between slender piers, windows 0.4 to 3.8 and 5.3 to 7.3 m, a panel folded out between them, a brow
 * that hangs 1.25 m over (the map's outline is the brow's), a deck with a flight of seats up to a
 * long top storey at the back.
 */
export function coralBank(k: Kit) {
  const ring: V2[] = [[-202.31, 349.63], [-218.79, 355.49], [-222.3, 354.93], [-237.03, 339.1], [-237.17, 337.02], [-231.86, 331.87], [-225.1, 323.5], [-208.74, 340.49], [-205.5, 341.47]];
  const c = rgb(226, 176, 160), P = L(c), in_ = shade(c, 0.86), OUT = 1.25, H = 9.7, deck = 9.3, WOOD: Look = { col: rgb(116, 74, 60) };
  const body = inset(ring, OUT), g = -0.5;
  // (its foot goes down the slope of 홍익로 in the same render as its walls)
  k.ring('conc', inset(ring, OUT - 0.42), -4, 0.04, P);
  k.cap('conc', inset(ring, OUT - 0.42), 0.04, P);
  const south = (f: Face) => f.n[1] > 0.6;
  for (const f of k.faces(body)) {
    // glazed: the front, the cut corners and the side on 홍익로
    const front = f.n[0] > 0.2 && south(f) && f.len > 8, side = f.n[0] < -0.6 && f.n[1] > 0.5, cut = f.len < 3.4 && (south(f) || f.n[0] < -0.9);
    if (!front && !side && !cut) {
      f.rect('conc', 0, f.len, 0, 7.9, 0, P);
      continue;
    }
    const n = Math.max(1, Math.round(f.len / 3)), w = f.len / n, pw = 0.55;
    for (let i = 0; i < n; i++) {
      const a = i * w + pw / 2, b = (i + 1) * w - pw / 2, poster = front && i === n - 1, door = (front && i === n - 2) || (cut && south(f));
      const lo = { u0: a, u1: b, y0: door ? 0.04 : 0.4, y1: 3.76 }, hi = { u0: a, u1: b, y0: 5.3, y1: 7.3 };
      if (poster) {
        f.rect('conc', a, b, 0, 3.76, g + 0.12, P);
        k.detail(() => f.sign('ad_face2', (a + b) / 2, 2.05, 2.3, g + 0.16, [1, 1, 1], 0.55));
      } else {
        fitOut(k, f, a + 0.08, b - 0.08, lo.y0, 3.76, g, ['beauty'], Math.round(a) + 3, rgb(238, 186, 172));
        if (!door) f.box('conc', a, b, 0, 0.4, g - 0.1, g + 0.12, P);
      }
      fitOut(k, f, a + 0.08, b - 0.08, 5.3, 7.3, g, ['beauty', 'cafe'], Math.round(a), rgb(238, 186, 172));
      for (const h of poster ? [hi] : [lo, hi]) {
        f.reveal('conc', h, -g, L(in_));
        k.detail(() => {
          // the black frame, a post in the middle below, and a line of pink light inside it
          f.frame(h, g, 0.06, 0.08, L(DARK), { u: h === lo ? [(a + b) / 2] : [], y: h === lo && door ? [2.5] : [] });
          f.frame({ u0: h.u0 + 0.07, u1: h.u1 - 0.07, y0: h.y0 + 0.07, y1: h.y1 - 0.07 }, g - 0.1, 0.05, 0.03, L(rgb(255, 168, 160)), {}, 'lamp');
        });
      }
      // the panel between the floors comes out to the piers and leans back to the sill above
      const q: V2[] = [[3.76, g], [3.76, -0.1], [4.62, 0.02], [5.3, g + 0.04], [5.3, g - 0.05]];
      for (let j = 0; j + 1 < q.length; j++) k.quad('conc', f.at(a, q[j][0], q[j][1]), f.at(b, q[j][0], q[j][1]), f.at(b, q[j + 1][0], q[j + 1][1]), f.at(a, q[j + 1][0], q[j + 1][1]), P);
      f.rect('conc', a, b, 7.3, 7.9, -0.02, P);
      // tall pictures behind the glass, a strip of lettering in light at its edge
      if (!poster && !door)
        k.detail(() => {
          if (i % 2 === (front ? 1 : 0)) f.sign(['ad_face1', 'ad_face2', 'ad_face3'][i % 3], (a + b) / 2 + 0.35, 1.72, 2.1, g - 0.22, [1, 1, 1], 0.6);
          f.box('lamp', a + 0.1, a + 0.34, 0.5, 3.66, g - 0.16, g - 0.12, L(rgb(255, 150, 150)));
        });
    }
    for (let i = 0; i <= n; i++) f.box('conc', Math.max(0, i * w - pw / 2), Math.min(f.len, i * w + pw / 2), 0, 7.9, g - 0.1, 0.16, P);
    if (cut && south(f))
      k.detail(() => {
        for (const [y, h, z] of [[6.3, 0.2, g - 0.2], [3.2, 0.13, g + 0.1]] as const) {
          f.letters({ t: 'MWOSINSA', f: 'black' }, f.len / 2, y + h * 1.35, h * 1.05, { col: rgb(250, 250, 248), d: z, t: 0.05, day: 0.3, night: 1.2, fit: h * 8.6 });
          f.letters({ t: 'BEAUTY', f: 'black' }, f.len / 2, y, h * 1.05, { col: rgb(250, 250, 248), d: z, t: 0.05, day: 0.3, night: 1.2, fit: h * 6.8 });
        }
      });
    if (front) f.sign('mwo', f.len * 0.72, 8.05, 1.1, 0.86);
    if (side) f.sign('mwo', f.len * 0.6, 8.05, 1.1, 0.86);
  }
  // the brow: level under, slanting out, upright above
  const R = outward(ring), under = inset(ring, OUT - 0.5), wall = inset(ring, OUT + 0.6);
  for (let i = 0; i < R.length; i++) {
    const j = (i + 1) % R.length, q = (p: V2, y: number): V3 => [p[0], y, p[1]];
    k.quad('conc', q(wall[i], 7.85), q(wall[j], 7.85), q(under[j], 7.8), q(under[i], 7.8), P);
    k.quad('conc', q(under[i], 7.8), q(under[j], 7.8), q(R[j], 8.6), q(R[i], 8.6), P);
    k.quad('conc', q(R[i], 8.6), q(R[j], 8.6), q(R[j], H), q(R[i], H), P);
  }
  k.roof('conc', ring, H, H - deck, 0.35, P, WOOD);
  k.detail(() => {
    for (const f of k.faces(inset(ring, 0.18))) f.pane(0, f.len, H, H + 0.55, 0, 0.03, 0.5);
  });
  // the top storey along the back, a glazed bay beside the flight of seats that climbs to its roof
  const s = new Face(k, [-237.03, 339.1], [-222.3, 354.93]), TOP = 12.6;
  const pent: V2[] = [s.xz(-1.2, -10.6), s.xz(26.4, -10.6), s.xz(29.2, -17.4), s.xz(-1.2, -18.2)];
  k.ring('conc', pent, deck, TOP + 0.35, P);
  k.roof('conc', pent, TOP + 0.35, 0.35, 0.25, P, WOOD);
  const inner = s.part(-1.2, 26.4, -10.6), N = 8, u0 = 13.8, u1 = 24.6;
  inner.glass(9.0, 14.8, deck, TOP - 0.4, 0.03, { nu: 4, nv: 1, col: rgb(70, 92, 104), line: 0.03 });
  for (let i = 0; i < N; i++) s.box('conc', u0, u1 - i * 0.05, deck, deck + ((TOP + 0.2 - deck) * (N - i)) / N, -10.6 + (i * 4.7) / N, -10.6 + ((i + 1) * 4.7) / N, L(shade(c, 0.95)));
  // (the hall under it looks up through an opening in the deck)
  s.box('conc', 7.2, 13.2, deck, deck + 0.35, -10.4, -6.4, P);
  k.quad('glass', s.at(7.5, deck + 0.37, -6.7), s.at(12.9, deck + 0.37, -6.7), s.at(12.9, deck + 0.37, -10.1), s.at(7.5, deck + 0.37, -10.1), { col: rgb(52, 70, 80), aux: [0.03, 0.03, 0] }, [[0, 0], [4, 0], [4, 2], [0, 2]]);
  k.detail(() => {
    s.box('conc', 1.5, 5.6, deck, deck + 0.75, -4.6, -3.8, L(WHITE));
    for (const f of k.faces(inset(pent, 0.1))) if (f.len > 10 && f.n[1] > 0) f.pane(8, f.len - 0.4, TOP + 0.35, TOP + 1.2, 0, 0.03, 0.5);
    // banners on the brow's edge: one at each side of the corner, then one a bay
    const F = new Face(k, R[R.findIndex((p) => p[0] === -218.79)], [-202.31, 349.63]), A = new Face(k, [-222.3, 354.93], [-218.79, 355.49]);
    const at = [A.xz(0.1, -0.2), ...[0.1, 3.3, 6.4, 9.5].map((u) => F.xz(u, -0.2)), s.xz(18.4, -0.2), s.xz(15.2, -0.2)];
    for (const p of at) {
      k.tube('metal', p[0], p[1], 0.035, H - 0.4, H + 3.0, L(rgb(200, 200, 198)), 6);
      // (they all hang square to the corner)
      const b = new Face(k, p, [p[0] + A.t[0] * 0.6, p[1] + A.t[1] * 0.6]);
      b.sign('mwo_v', 0.34, H + 1.72, 2.4, 0.01, [1, 1, 1], 0.35);
    }
  });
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

/**
 * 홍익로5길 32: the brick hotel. Measured on a photograph taken square to its front: 16.8 m wide (the
 * map's width; a light truck in the drive gives the same), five arches 3.13 m apart, black panelling
 * below them to 5.4 m, a drive 6.2 m wide going right in under the house, the tower 5.4 m behind.
 */
export function brickHotel(k: Kit) {
  // the front stands before the map's outline, on the line of its neighbours
  const f = new Face(k, [-433.5, 402.53], [-421.25, 391.03]), W = f.len, T0 = -5.4, DEEP = -21.6;
  const br = rgb(166, 102, 80), B = L(br), bk = rgb(66, 69, 75), K = L(bk), RIM = L(shade(bk, 1.3)), IRON = L(BLACK);
  const low: V2[] = [f.xz(0), f.xz(W), f.xz(W, DEEP), f.xz(0, DEEP)];
  const belt = 5.1, sill = 5.42, spring = 8.3, cap = 10.08, H = 11.0;
  // under the house: paving, brick walls, black ceiling
  const drive: V2 = [4.42, 10.55], back = -10.5, ceil = 3.7;
  const floor = (a: number, b: number, d0: number, d1: number, l: Look) => k.quad('stone', f.at(a, 0.04, d1), f.at(b, 0.04, d1), f.at(b, 0.04, d0), f.at(a, 0.04, d0), l);
  k.cap('conc', low, 0.0, L(rgb(110, 108, 104)));
  k.ring('conc', low, -3, 0.03, L(rgb(110, 108, 104)));
  floor(0.1, drive[1] - 1.5, back, 0.3, L(rgb(104, 104, 104), 0.3, 0.6));
  floor(drive[1] - 1.5, W - 0.1, back, 0.3, L(rgb(150, 146, 138), 0.6, 0.6));
  k.quad('metal', f.at(0, ceil, back), f.at(W, ceil, back), f.at(W, ceil, 0), f.at(0, ceil, 0), L(rgb(30, 30, 33), 1.2, 1.2));
  f.rect('brick', 0.1, W - 0.1, 0.04, ceil, back, L(shade(br, 0.6)));
  k.quad('brick', f.at(0.12, 0, 0), f.at(0.12, 0, back), f.at(0.12, ceil, back), f.at(0.12, ceil, 0), L(shade(br, 0.8)));
  // the wall between the drive and the steak house, on both its sides
  f.box('brick', 10.9, 11.2, 0, ceil, back, -0.7, L(shade(br, 0.85)), true);
  // the lobby at the end of the drive: glass doors, light behind them, a line of lamps over the desk
  f.box('inn', 5.2, 9.6, 0.05, 3.0, back + 0.02, back + 0.06, { col: rgb(222, 178, 120), aux: [0.5, 1, 0] });
  k.detail(() => {
    for (const u of [5.2, 6.65, 8.1, 9.55]) f.box('metal', u - 0.05, u + 0.05, 0.05, 3.05, back + 0.06, back + 0.2, IRON);
    f.box('metal', 5.15, 9.6, 2.3, 2.4, back + 0.06, back + 0.2, IRON);
    f.box('metal', 5.15, 9.6, 3.0, 3.12, back + 0.06, back + 0.24, IRON);
    f.pane(5.25, 9.55, 0.05, 3.0, back + 0.16, 0.1);
    f.box('inn', 6.0, 9.1, 0.05, 1.05, back + 0.07, back + 0.1, { col: rgb(120, 84, 56), aux: [0.2, 1, 0] });
    for (const [u, c] of [[5.0, rgb(255, 92, 40)], [7.35, rgb(80, 230, 130)], [9.7, rgb(255, 92, 40)]] as const) f.box('lamp', u - 0.42, u + 0.42, 3.2, 3.38, back + 0.05, back + 0.12, L(c));
    for (let d = -1.6; d > back + 1; d -= 2.2)
      for (const u of [1.9, 5.6, 9.2]) {
        const p = f.xz(u, d);
        k.tube('lamp', p[0], p[1], 0.09, ceil - 0.06, ceil - 0.02, L(rgb(255, 226, 180)), 8);
      }
    // the chandelier near the way in, plants along the wall
    for (let i = 0; i < 14; i++) {
      const a = (i / 7) * Math.PI * 2, r = i < 7 ? 0.42 : 0.24, p = f.xz(8.9 + Math.cos(a) * r, -3 + Math.sin(a) * r);
      k.box('lamp', p[0], (i < 7 ? 3.1 : 2.86), p[1], 0.025, 0.12, 0.025, 0, L(rgb(255, 196, 120)));
    }
    k.tube('metal', ...f.xz(8.9, -3), 0.02, 3.2, ceil, IRON, 5);
    for (let i = 0; i < 5; i++) {
      const p = f.xz(10.45, -2.6 - i * 1.3);
      k.tube('conc', p[0], p[1], 0.2, 0.04, 0.45, L(rgb(52, 54, 58)), 9);
      k.shrub(p[0], 0.4, p[1], 0.36, 40 + i);
    }
    // columns down the drive's left side, cars stand beyond them
    for (const d of [-4.6, -8.6]) f.box('brick', 3.9, 4.4, 0.04, ceil, d - 0.25, d + 0.25, L(shade(br, 0.8)), true);
  });
  // the steak house's porch: steps up to a brick wall with its door, a pale notice over it
  f.rect('brick', 11.2, W - 0.1, 0.04, ceil, -2.4, L(shade(br, 0.95)));
  for (let i = 0; i < 3; i++) f.box('stone', 11.6, 15.4, 0.04, 0.04 + 0.16 * (3 - i), -2.4, -0.9 + i * -0.32, L(rgb(150, 146, 138)));
  k.detail(() => {
    f.box('metal', 13.3, 14.5, 0.5, 2.75, -2.4, -2.32, IRON);
    f.pane(13.4, 14.4, 0.6, 2.6, -2.3, 0.4);
    f.box('conc', 13.0, 14.3, 2.45, 3.3, -2.3, -2.26, L(rgb(216, 208, 190)), true);
    f.sign('steak', 13.65, 2.86, 0.3, -2.25, [0.2, 0.2, 0.2], 0);
    f.box('metal', 12.1, 12.7, 1.3, 2.5, -2.4, -2.33, IRON);
    // a rail beside the steps
    f.wire('metal', [[15.7, 1.0, 1.2], [15.7, 1.45, -1.2]], 0.045, L(rgb(120, 122, 126)));
    for (const [d, y] of [[1.2, 1.0], [0, 1.22], [-1.2, 1.45]]) f.box('metal', 15.68, 15.72, 0, y, d - 0.02, d + 0.02, L(rgb(120, 122, 126)));
  });
  // the arcade: black panelled piers, ribbed metal aprons between them
  const piers: V2[] = [[0, 0.72], [3.84, 4.42], [10.55, 11.5], [16.0, W]];
  for (const [a, b] of piers) {
    f.box('metal', a, b, 0, ceil, -0.7, 0.14, K);
    f.box('metal', a - 0.05, b + 0.05, 0, 0.9, -0.74, 0.2, K);
    k.detail(() => {
      f.frame({ u0: a + 0.12, u1: b - 0.12, y0: 1.05, y1: 2.6 }, 0.14, 0.05, 0.035, RIM);
      f.frame({ u0: a + 0.12, u1: b - 0.12, y0: 0.14, y1: 0.76 }, 0.2, 0.05, 0.035, RIM);
      // a round lamp on each
      const m = (a + b) / 2;
      f.box('metal', m - 0.09, m + 0.09, 2.92, 3.12, 0.14, 0.3, L(rgb(190, 192, 196)));
      f.box('lamp', m - 0.06, m + 0.06, 2.9, 2.92, 0.16, 0.28, L(rgb(255, 220, 170)));
    });
  }
  for (let i = 0; i < 3; i++) {
    const a = piers[i][1], b = piers[i + 1][0], n = Math.round((b - a) / 0.46);
    f.rect('metal', a, b, 2.77, ceil, -0.12, L(rgb(120, 122, 122)));
    k.quad('metal', f.at(a, 2.77, -0.5), f.at(b, 2.77, -0.5), f.at(b, 2.77, -0.12), f.at(a, 2.77, -0.12), L(rgb(80, 82, 84)));
    f.box('metal', a, b, 2.74, 2.82, -0.16, -0.06, K);
    k.detail(() => {
      for (let j = 0; j <= n; j++) f.box('metal', a + ((b - a) * j) / n - 0.025, a + ((b - a) * j) / n + 0.025, 2.8, 3.5, -0.12, -0.05, L(rgb(140, 142, 142)));
    });
  }
  // the pale edge of the canopy, the dark rail the signs stand on, the panelled band, the belt
  f.box('metal', -0.1, W + 0.1, 3.5, 3.78, -0.3, 0.62, L(rgb(150, 154, 158)));
  f.box('metal', 0, W, 3.78, belt, -0.3, 0.06, K);
  f.box('metal', 4.1, W + 0.9, 4.22, 4.44, 0.06, 0.24, L(rgb(40, 41, 45)));
  k.detail(() => {
    for (const [a, b] of [[0.2, 0.75], [1.0, 3.3], [3.5, 4.0], [4.2, 11.3], [11.6, 13.0], [13.2, 13.7]]) f.frame({ u0: a, u1: b, y0: 4.42, y1: belt - 0.08 }, 0.06, 0.05, 0.035, RIM);
  });
  f.box('metal', -0.12, W + 0.12, belt, belt + 0.12, -0.3, 0.3, K);
  f.box('metal', -0.22, W + 0.22, belt + 0.12, sill, -0.3, 0.46, K);
  f.letters('ninebrick', 7.75, 4.46, 0.62, { col: rgb(204, 168, 104), side: rgb(120, 92, 48), d: 0.1, t: 0.12, day: 0.06, night: 0.9, fit: 6.4 });
  f.letters('steak', 15.95, 4.6, 0.48, { col: rgb(236, 236, 234), side: rgb(70, 70, 72), d: 0.12, t: 0.12, day: 0.1, night: 1, fit: 2.7 });
  k.detail(() => {
    // the steak house's round mark: a ring in three colours
    const c: V2 = [14.35, 4.86], N = 24;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, P = (t: number, r: number): V2 => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r];
      f.plate('face', [P(a, 0.36), P(a, 0.46), P(b, 0.46), P(b, 0.36)], 0.1, 0.22, L(rgb(232, 232, 230), 0.1, 0.9));
      f.plate('face', [[c[0], c[1]], P(a, 0.36), P(b, 0.36)], 0.12, 0.16, L([rgb(150, 60, 56), rgb(70, 62, 60), rgb(196, 188, 180)][Math.floor(i / 8)], 0.06, 0.6));
    }
  });
  // the arched windows between brick piers
  const p0 = 0.7, pitch = 3.125;
  for (let i = 0; i < 5; i++) {
    const c = p0 + pitch * (i + 0.5), r = 1.27, ri = 1.09;
    const a0 = i ? c - pitch / 2 : 0, a1 = i < 4 ? c + pitch / 2 : W;
    const shape = new THREE.Shape([new THREE.Vector2(a0, sill), new THREE.Vector2(a1, sill), new THREE.Vector2(a1, cap), new THREE.Vector2(a0, cap)]);
    const arc = (q: number, N = 20): V2[] => [[c - q, sill], [c + q, sill], ...Array.from({ length: N + 1 }, (_, j) => [c + Math.cos((Math.PI * j) / N) * q, spring + Math.sin((Math.PI * j) / N) * q] as V2)];
    shape.holes.push(new THREE.Path(arc(r).map(([x, y]) => new THREE.Vector2(x, y))));
    flat(k, f, 'brick', shape, 0, B);
    // the black surround, standing proud, and a thinner one inside it
    const A = arc(r + 0.05), I = arc(r - 0.12), J = arc(ri);
    for (let j = 2; j + 1 < A.length; j++) {
      k.quad('metal', f.at(I[j][0], I[j][1], 0.14), f.at(A[j][0], A[j][1], 0.14), f.at(A[j + 1][0], A[j + 1][1], 0.14), f.at(I[j + 1][0], I[j + 1][1], 0.14), K);
      k.quad('metal', f.at(A[j][0], A[j][1], 0.14), f.at(A[j][0], A[j][1], 0), f.at(A[j + 1][0], A[j + 1][1], 0), f.at(A[j + 1][0], A[j + 1][1], 0.14), K);
      k.quad('metal', f.at(I[j + 1][0], I[j + 1][1], 0.14), f.at(I[j + 1][0], I[j + 1][1], 0), f.at(I[j][0], I[j][1], 0), f.at(I[j][0], I[j][1], 0.14), K);
      k.quad('metal', f.at(J[j][0], J[j][1], 0), f.at(I[j][0], I[j][1], 0), f.at(I[j + 1][0], I[j + 1][1], 0), f.at(J[j + 1][0], J[j + 1][1], 0), RIM);
      k.quad('metal', f.at(J[j + 1][0], J[j + 1][1], 0), f.at(J[j + 1][0], J[j + 1][1], -0.22), f.at(J[j][0], J[j][1], -0.22), f.at(J[j][0], J[j][1], 0), K);
    }
    for (const s of [-1, 1]) {
      const x = (q: number) => c + s * q, lo = (p: number, q: number): V2 => (s < 0 ? [x(q), x(p)] : [x(p), x(q)]);
      f.box('metal', ...lo(r - 0.12, r + 0.05), sill, spring, 0, 0.14, K);
      f.box('metal', ...lo(ri, r - 0.12), sill, spring, -0.22, 0, RIM);
    }
    // the panel under the glass, a sill over it
    f.rect('metal', c - ri, c + ri, sill, 6.62, -0.06, K);
    f.box('metal', c - ri, c + ri, 6.62, 6.74, -0.2, 0.05, K);
    k.detail(() => {
      f.frame({ u0: c - ri + 0.14, u1: c + ri - 0.14, y0: sill + 0.22, y1: 6.42 }, -0.06, 0.07, 0.05, RIM);
      f.frame({ u0: c - ri + 0.26, u1: c + ri - 0.26, y0: sill + 0.34, y1: 6.3 }, -0.06, 0.03, 0.03, K);
    });
    // six panes by five of old brownish glass, a fan of two rows in the head
    const tint = rgb(112, 104, 92);
    f.glass(c - ri, c + ri, 6.74, spring, -0.2, { nu: 6, nv: 5, col: tint, line: 0.022, dark: false, use: 1 });
    const N = 16, G: Look = { col: tint, aux: [-0.001, 0.001, 1] }, C = (t: number, q: number, d = -0.2): V3 => f.at(c + Math.cos(t) * q, spring + Math.sin(t) * q, d);
    for (let j = 0; j < N; j++) k.tri('glass', C(0, 0), C((Math.PI * j) / N, ri), C((Math.PI * (j + 1)) / N, ri), G, [[i + 0.5, 4.5], [i + 0.5, 4.6], [i + 0.6, 4.6]]);
    f.box('metal', c - ri, c + ri, spring - 0.05, spring + 0.05, -0.2, -0.08, K);
    k.detail(() => {
      const bar = L(rgb(150, 150, 146));
      for (let j = 1; j < 10; j++) k.bar('metal', C((Math.PI * j) / 10, 0.34, -0.18), C((Math.PI * j) / 10, ri, -0.18), 0.03, 0.03, bar);
      for (const q of [0.34, 0.74]) for (let j = 0; j < 14; j++) k.bar('metal', C((Math.PI * j) / 14, q, -0.18), C((Math.PI * (j + 1)) / 14, q, -0.18), 0.03, 0.03, bar);
    });
  }
  for (let i = 0; i <= 5; i++) {
    const c = p0 + pitch * i;
    f.box('brick', c - 0.17, c + 0.17, sill, cap, 0, 0.13, B);
    k.detail(() => {
      f.box('metal', c - 0.07 - 0.02, c + 0.07 - 0.02, 8.34, 8.62, 0.13, 0.3, IRON);
      for (const y of [8.32, 8.62]) f.box('lamp', c - 0.07, c + 0.03, y, y + 0.012, 0.15, 0.28, L(rgb(250, 210, 140)));
    });
  }
  // the cornice in three steps, the pale parapet, the glazed lean-to up to the tower
  f.box('metal', -0.12, W + 0.12, cap, cap + 0.12, -0.3, 0.24, K);
  f.box('metal', -0.26, W + 0.26, cap + 0.12, cap + 0.3, -0.3, 0.42, K);
  f.box('metal', -0.38, W + 0.38, cap + 0.3, cap + 0.46, -0.3, 0.6, L(rgb(84, 88, 96)));
  f.box('metal', 0.1, W - 0.1, cap + 0.46, H, -0.4, 0.14, L(rgb(126, 124, 134), 3.2, 0));
  const lean = (a: number, b: number) => k.quad('glass', f.at(a, H, -0.2), f.at(b, H, -0.2), f.at(b, H + 1.0, T0 + 0.8), f.at(a, H + 1.0, T0 + 0.8), { col: rgb(104, 110, 112), aux: [0.02, 0.01, 1] }, [[0, 0], [Math.round(b - a), 0], [Math.round(b - a), 1], [0, 1]]);
  lean(1.3, W - 1.3);
  k.quad('glass', f.at(1.3, H + 1.0, T0 + 0.8), f.at(W - 1.3, H + 1.0, T0 + 0.8), f.at(W - 1.3, H + 1.0, T0), f.at(1.3, H + 1.0, T0), { col: rgb(70, 72, 74), aux: [0.02, 0.02, -1] }, [[0, 0], [8, 0], [8, 1], [0, 1]]);
  f.box('metal', 1.3, W - 1.3, H + 0.9, H + 1.05, T0 + 0.7, T0 + 0.9, IRON);
  k.cap('conc', low, H - 0.15, L(rgb(116, 112, 106)));
  // the other sides of the house
  for (const g of k.faces(low)) if (g.n[0] * f.n[0] + g.n[1] * f.n[1] < 0.9) g.rect('brick', 0, g.len, 0, H, 0, B);
  // the tower: windows of three widths in the brick, the same on every floor, pipes between them
  const T: V2[] = [f.xz(0, T0), f.xz(W, T0), f.xz(W, DEEP), f.xz(0, DEEP)], ROOF = 55.2, fh = 3.2, y0 = 14.8;
  for (const g of k.faces(T)) {
    const fr = g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9, along: [number, number][] = [[2.35, 3.45], [4.6, 5.25], [6.5, 7.9], [10.45, 11.1], [11.6, 12.15], [13.6, 15.1]], holes: Hole[] = [];
    for (let i = 0; i < 12; i++)
      for (const [a, b] of along) {
        if (!fr && b - a < 0.7) continue;
        holes.push({ u0: a, u1: b, y0: y0 + i * fh, y1: y0 + i * fh + 1.75 });
      }
    g.wall('brick', 0, g.len, H - 0.3, ROOF, holes, B);
    for (const h of holes) {
      g.reveal('brick', h, 0.22, L(shade(br, 0.8)));
      const nu = h.u1 - h.u0 > 1 ? 2 : 1;
      g.glass(h.u0, h.u1, h.y0, h.y1, -0.22, { nu, nv: 1, col: rgb(120, 124, 126), line: 0.05, use: 1 });
    }
    k.detail(() => {
      for (const u of [5.86, 9.84]) g.box('metal', u - 0.05, u + 0.05, H, ROOF - 0.4, 0, 0.12, L(rgb(70, 74, 80)));
      for (const h of holes) g.box('conc', h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.1, h.y0, -0.05, 0.05, L(rgb(120, 112, 106)));
    });
  }
  k.roof('brick', T, ROOF, 1.0, 0.3, B);
  plant(k, inset(T, 4), ROOF - 0.9, 32);
  // planters before the arcade, wire-mesh posts and arches with creepers, small steel butterflies
  k.detail(() => {
    const pot = (a: number, b: number, d: number, seed: number, tall: number) => {
      const n = Math.max(1, Math.round((b - a) / 1.12)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        f.box('conc', a + i * w + 0.04, a + (i + 1) * w - 0.04, 0, 0.62, d - 0.42, d + 0.42, L(rgb(62, 65, 70)), true);
        for (const q of [0.28, 0.74]) {
          const p = f.xz(a + (i + q) * w, d);
          k.shrub(p[0], 0.56, p[1], tall * (0.9 + 0.2 * Math.sin(i * 2.3 + q * 5)), seed + i * 2 + (q > 0.5 ? 1 : 0));
        }
      }
    };
    pot(-1.9, 3.7, 1.7, 60, 0.52);
    pot(11.0, W + 0.8, 1.5, 80, 0.66);
    const wire = L(rgb(34, 35, 38)), y1 = 4.3, mesh = (a: number, b: number, lo: number, hi: number, d: number) => {
      const nu = Math.max(1, Math.round((b - a) / 0.14)), nv = Math.max(1, Math.round((hi - lo) / 0.16));
      for (let i = 0; i <= nu; i++) f.box('metal', a + ((b - a) * i) / nu - 0.005, a + ((b - a) * i) / nu + 0.005, lo, hi, d - 0.005, d + 0.005, wire);
      for (let i = 0; i <= nv; i++) f.box('metal', a, b, lo + ((hi - lo) * i) / nv - 0.005, lo + ((hi - lo) * i) / nv + 0.005, d - 0.005, d + 0.005, wire);
    };
    const posts: V2[] = [[-2.0, -1.4], [3.0, 3.9], [11.7, 12.7], [16.6, 17.4]];
    posts.forEach(([a, b], n) => {
      for (const d of [1.25, 1.95]) mesh(a, b, 0.6, y1, d);
      for (let i = 0; i < (n === 2 ? 10 : 6); i++) {
        const p = f.xz(a + (b - a) * (0.5 + 0.45 * Math.sin(i * 2.4 + n)), 1.6);
        k.shrub(p[0], 0.7 + i * (n === 2 ? 0.38 : 0.4), p[1], 0.3 + 0.1 * Math.sin(i * 1.7 + n), 100 + n * 20 + i);
      }
    });
    // (the band across the top and the arches under it)
    for (const d of [1.25, 1.95]) mesh(-2.0, 17.4, 3.75, y1, d);
    for (let j = 0; j + 1 < posts.length; j++) {
      const a = posts[j][1], b = posts[j + 1][0], N = 16;
      for (const d of [1.25, 1.95])
        for (let i = 0; i < N; i++) {
          const y = (t: number) => 3.75 - 0.95 * (1 - Math.sin(Math.PI * t)) ** 2, at = (t: number): V3 => f.at(a + (b - a) * t, y(t), d);
          k.bar('metal', at(i / N), at((i + 1) / N), 0.02, 0.02, wire);
          if (y((i + 0.5) / N) < 3.7) k.bar('metal', at((i + 0.5) / N), f.at(a + ((b - a) * (i + 0.5)) / N, 3.75, d), 0.01, 0.01, wire);
        }
    }
    const R = rng(77);
    for (let i = 0; i < 34; i++) {
      const u = -1.8 + R() * 19, y = 3.7 + R() * 0.65, s = 0.11 + R() * 0.05, l = L(rgb(176, 180, 184)), tilt = R() * 0.8 - 0.4;
      for (const e of [-1, 1]) f.plate('metal', ([[0, 0], [e * 1.1, 0.75], [e * 0.95, -0.1], [e * 0.6, -0.7]] as V2[]).map(([x, v]) => [u + (x * Math.cos(tilt) - v * Math.sin(tilt)) * s, y + (x * Math.sin(tilt) + v * Math.cos(tilt)) * s]), 2.0, 2.01, l);
    }
    // the hotel's board on the post beside the drive, two easels on the pavement
    f.box('conc', 12.0, 12.7, 1.5, 2.15, 2.0, 2.06, L(rgb(226, 214, 184)), true);
    f.sign('ninebrick', 12.35, 1.8, 0.14, 2.07, [0.3, 0.3, 0.3], 0);
    f.box('conc', 12.03, 12.67, 0.9, 1.44, 2.0, 2.05, L(rgb(58, 92, 120)), true);
    for (const u of [2.7, 11.3]) {
      const p = [[-0.3, 0, 2.95], [0.3, 0, 2.95], [0.3, 1.0, 2.6], [-0.3, 1.0, 2.6]].map(([x, y, d]) => f.at(u + x, y, d)) as [V3, V3, V3, V3];
      k.quad('conc', ...p, L(rgb(44, 46, 48)));
      k.quad('conc', p[1], p[0], p[3], p[2], L(rgb(44, 46, 48)));
      f.box('metal', u - 0.28, u - 0.24, 0, 0.95, 2.3, 2.34, IRON, true);
      f.box('metal', u + 0.24, u + 0.28, 0, 0.95, 2.3, 2.34, IRON, true);
    }
  });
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

/** Corners of a flat ring rounded: `r` metres at each, or 0 to keep one sharp. */
function rounded(p: [number, number, number][]): V2[] {
  return p.flatMap((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    if (!c[2]) return [[c[0], c[1]] as V2];
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]), q = Math.min(c[2], la * 0.45, lb * 0.45);
    const A: V2 = [c[0] + ((a[0] - c[0]) / la) * q, c[1] + ((a[1] - c[1]) / la) * q], B: V2 = [c[0] + ((b[0] - c[0]) / lb) * q, c[1] + ((b[1] - c[1]) / lb) * q];
    return [0, 1, 2, 3, 4, 5, 6].map((n) => {
      const s = n / 6, u = 1 - s;
      return [A[0] * u * u + 2 * c[0] * u * s + B[0] * s * s, A[1] * u * u + 2 * c[1] * u * s + B[1] * s * s] as V2;
    });
  });
}

/** One wall of the concrete net: half bays `du` wide, a floor `st` high, struts `w` thick, `t` deep. */
const NET = { y1: 3.8, st: 4.25, w: 1.23, t: 0.5, band: 29.1, top: 30.67 };
/**
 * `nu` half bays along the face. Knots stand where column and floor add up to an odd number (counting
 * from `odd`), openings between them; `foot` is the wall's lower edge from its left corner to its right.
 */
function netWall(k: Kit, f: Face, nu: number, odd: number, foot: (o: { du: number; hx: number; hy: number; y: (j: number) => number; run: number }) => [number, number, number][], ends: [number, number], l: Look) {
  const { st, w, t, band, top } = NET, du = f.len / nu, sl = Math.hypot(du, st), hx = du - ((w / 2) * sl) / st, hy = st - ((w / 2) * sl) / du;
  const y = (j: number) => NET.y1 + (j - 1) * st, R = 0.95;
  const dia = (i: number, j: number) => {
    const c = [i * du, y(j)];
    if (j < 7) return rounded([[c[0], c[1] + hy, R], [c[0] - hx, c[1], R], [c[0], c[1] - hy, R], [c[0] + hx, c[1], R]]);
    const x = hx - ((band - c[1]) * hx) / hy; // the top row is cut flat by the band
    return rounded([[c[0] - (band > c[1] ? x : hx), band, 0.6], [c[0], c[1] - hy, R], [c[0] + (band > c[1] ? x : hx), band, 0.6]]);
  };
  const hole = (i: number, j: number) => (i + j + odd) % 2 === 0;
  const low = foot({ du, hx, hy, y, run: du / st }), pts: V2[] = rounded(low), holes: V2[][] = [];
  // up the right corner and down the left one, round the openings that turn the corner
  const notch = (i: number, up: boolean) => {
    for (let q = 0; q < 6; q++) {
      const j = up ? q + 1 : 6 - q;
      if (j < ends[i ? 1 : 0] || !hole(i, j)) continue;
      const d = dia(i, j).filter((p) => (i ? p[0] <= i * du + 1e-6 : p[0] >= -1e-6)).sort((a, b) => (up ? a[1] - b[1] : b[1] - a[1]));
      pts.push(...d.map(([a, b]) => [Math.min(f.len, Math.max(0, a)), b] as V2));
    }
  };
  notch(nu, true);
  pts.push([f.len, top], [0, top]);
  notch(0, false);
  const under = (u: number, v: number) => {
    let n = false;
    for (let i = 0, m = pts.length - 1; i < pts.length; m = i++) if (pts[i][1] > v !== pts[m][1] > v && u < ((pts[m][0] - pts[i][0]) * (v - pts[i][1])) / (pts[m][1] - pts[i][1]) + pts[i][0]) n = !n;
    return n;
  };
  for (let j = 1; j <= 7; j++) for (let i = 1; i < nu; i++) if (hole(i, j) && dia(i, j).every(([a, b]) => under(a, b))) holes.push(dia(i, j));
  const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
  flat(k, f, 'conc', sh, 0, l);
  flat(k, new Face(k, f.xz(f.len, 0), f.xz(0, 0)), 'conc', mirror(sh, f.len), t, l);
  const side = (a: V2, b: V2) => k.quad('conc', f.at(a[0], a[1], 0), f.at(b[0], b[1], 0), f.at(b[0], b[1], -t), f.at(a[0], a[1], -t), l);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], edge = (a[0] < 0.01 && b[0] < 0.01) || (a[0] > f.len - 0.01 && b[0] > f.len - 0.01);
    if (!edge && Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-3) side(b, a);
  }
  for (const h of holes) for (let i = 0; i < h.length; i++) side(h[(i + 1) % h.length], h[i]);
}
function mirror(s: THREE.Shape, len: number) {
  const m = (v: THREE.Vector2[]) => v.map((p) => new THREE.Vector2(len - p.x, p.y)), o = new THREE.Shape(m(s.getPoints()));
  for (const h of s.holes) o.holes.push(new THREE.Path(m(h.getPoints())));
  return o;
}

/**
 * 와우산로 83, the concrete net by the playground. Measured on three photographs at once
 * (tools/photo/folded.py): 13.7 m wide and 30.7 m high, seven storeys of 4.25 m; a flat net 0.5 m deep
 * in front of the slabs, its openings turning the corners, one long leg on each street; glass at the
 * slab's edge on the second floor, drawn back behind glass rails above.
 */
export function foldedNet(k: Kit) {
  const E0: V2 = [-187.5, 602.7], E1: V2 = [-183.9, 589.45], N: V2 = [-202.9, 585.8], SW: V2 = [-206.0, 597.45], S: V2 = [-195.4, 600.55];
  const C = L(rgb(194, 194, 189)), IN = L(rgb(172, 172, 167)), { st, top } = NET, lv = (j: number) => NET.y1 + (j - 1) * st;
  const front = new Face(k, E0, E1), north = new Face(k, E1, N), south = new Face(k, S, E0), west = new Face(k, N, SW), blank = new Face(k, SW, S);
  // the front: the leg runs from the second knot on the right down to the left; nothing under the right corner
  netWall(k, front, 4, 0, ({ du, hx, hy, y, run }) => {
    const x0 = 4 * du - (y(2) + hy) * run;
    return [[0, y(1) - 0.95, 0], [0.35, y(1) - 0.95, 0], [du - hx, y(1), 0.5], [du, y(1) + hy, 0.95], [du + hx, y(1), 0.5], [du + hx - (y(1) + 0.3) * run, -0.3, 0], [x0 - 0.3 * run, -0.3, 0], [4 * du, y(2) + hy, 0]];
  }, [2, 3], C);
  // along the lane: its mirror image, and the net going on to the back corner
  netWall(k, north, 4, 0, ({ du, hx, hy, y, run }) => [[0, y(2) + hy, 0], [(y(2) + hy + 0.3) * run, -0.3, 0], [3 * du - hx + (y(1) + 0.3) * run, -0.3, 0], [3 * du - hx, y(1), 0.5], [3 * du, y(1) + hy, 0.95], [3 * du + hx, y(1), 0.5], [4 * du - 0.9, -0.3, 0], [4 * du, -0.3, 0]], [3, 2], C);
  netWall(k, south, 2, 0, ({ du, hx, hy, y, run }) => [[0, y(1) + 0.2, 0], [(y(1) + 0.2 - 0.8) * run, 0.8, 0], [du - hx + (y(1) - 0.8) * run, 0.8, 0], [du - hx, y(1), 0.5], [du, y(1) + hy, 0.95], [du + hx, y(1), 0.5], [2 * du - 0.35, y(1) - 0.95, 0], [2 * du, y(1) - 0.95, 0]], [2, 2], C);
  // plain concrete to the neighbour and at the back, up to the stair and lift behind the parapet
  const HUT = 34.4;
  blank.rect('conc', 0, blank.len, -0.5, top, -0.45, C);
  blank.rect('conc', 0, blank.len, top, HUT, -0.45, C);
  k.quad('conc', blank.at(blank.len, 0, 0), blank.at(blank.len, 0, -0.45), blank.at(blank.len, top, -0.45), blank.at(blank.len, top, 0), C);
  west.wall('conc', 0, west.len, -0.5, top, [1, 2, 3, 4, 5, 6].map((j) => ({ u0: 1.2, u1: 5.4, y0: lv(j) + 0.35, y1: lv(j) + 3.3 })), C);
  for (let j = 1; j <= 6; j++) {
    west.reveal('conc', { u0: 1.2, u1: 5.4, y0: lv(j) + 0.35, y1: lv(j) + 3.3 }, 0.4, IN);
    k.detail(() => west.pane(1.2, 5.4, lv(j) + 0.35, lv(j) + 1.45, -0.2, 0.1, 0.9));
  }
  const hut: V2[] = [south.xz(south.len - 2.3, -0.45), south.xz(south.len - 2.3, -3.35), blank.xz(0.1, -3.35), blank.xz(0.1, -0.45)];
  const hr = outward(hut);
  k.ring('conc', hr, top - 1.2, HUT, C);
  k.cap('conc', hr, HUT, IN);
  k.detail(() => {
    const p = south.xz(south.len - 4.2, -1.8), q = south.xz(south.len - 2.0, -4.1);
    k.tube('metal', p[0], p[1], 0.035, HUT, HUT + 2.7, L(rgb(190, 190, 188)), 6);
    k.tube('metal', q[0], q[1], 0.12, top - 0.9, top + 1.7, L(rgb(196, 198, 198)), 8);
  });
  // slabs, half a metre inside the net
  const full: V2[] = [E0, E1, N, SW, S], slab = outward(inset(outward(full), 0.52));
  for (let j = 1; j <= 6; j++) k.block('conc', slab, lv(j) - 0.4, lv(j) + 0.35, C, true, IN);
  k.cap('conc', outward(inset(outward(full), 0.3)), NET.band + 0.02, IN, true);
  k.cap('conc', outward(inset(outward(full), 0.4)), top - 1.0, L(rgb(150, 150, 146)));
  for (const f of [front, north, west, south]) f.box('conc', 0, f.len, top - 1.05, top, -0.42, -0.4, C);
  for (const f of [front, north, south, west]) k.quad('conc', f.at(0, top, 0), f.at(f.len, top, 0), f.at(f.len - 0.3, top, -0.42), f.at(0.3, top, -0.42), C);
  // glazing: 1F under the slab, 2F at its edge, the rest behind balconies that turn the corner
  const P = (u: number, back: number): V2 => front.xz(u, -back);
  const walls = (b: number, n: number, s: number, deep: number): Face[] => {
    const a = P(s, b), c = P(front.len - n, b), d = P(front.len - n + deep * 0.08, deep), e = P(s, deep);
    return [new Face(k, a, c), new Face(k, c, d), new Face(k, e, a)];
  };
  const bars = (f: Face, y0: number, y1: number, n: number, u0 = 0, u1 = f.len) =>
    k.detail(() => {
      for (let i = 0; i <= n; i++) f.box('metal', u0 + ((u1 - u0) * i) / n - 0.03, u0 + ((u1 - u0) * i) / n + 0.03, y0, y1, -0.02, 0.07, L(DARK));
      f.box('metal', u0, u1, y0, y0 + 0.08, -0.02, 0.07, L(DARK));
      f.box('metal', u0, u1, y1 - 0.08, y1, -0.02, 0.07, L(DARK));
    });
  for (let j = 1; j <= 6; j++) {
    const y0 = lv(j) + 0.35, y1 = lv(j + 1) - (j === 6 ? 0.2 : 0.4), [fr, no, so] = j === 1 ? walls(0.62, 0.62, 0.62, 17.6) : walls(2.05, 2.05, 0.7, 14.2);
    fitOut(k, fr, 0, fr.len, y0, y1, 0, j === 1 ? ['clothes'] : j === 2 ? ['cafe'] : j === 6 ? ['beauty'] : ['office'], j + 2);
    bars(fr, y0, y1, 5);
    fitOut(k, no, 0, no.len, y0, y1, 0, j === 1 ? ['clothes'] : j === 2 ? ['cafe'] : ['office'], j + 5);
    bars(no, y0, y1, 7);
    const sg = so.len - 7.2;
    fitOut(k, so, sg, so.len - (j === 1 ? 0 : 0.9), y0, y1, 0, ['office'], j + 9);
    if (j > 1) so.rect('conc', so.len - 0.9, so.len, y0, y1, 0.02, IN);
    bars(so, y0, y1, 4, sg, so.len - 0.9);
    // round the back of the glass, a terrace in the open net
    if (j > 1) {
      const back = new Face(k, no.xz(no.len, 0), P(2.9, 14.2));
      fitOut(k, back, 0, back.len, y0, y1, 0, ['office'], j);
      bars(back, y0, y1, 4);
    }
    // columns of concrete behind the net
    for (const [u, b] of [[3.55, 2.4], [11.1, 2.4], [11.1, 9.5], [11.6, 15.6]] as const) {
      const p = P(u, b);
      k.box('conc', p[0], y0, p[1], 0.28, y1 - y0, 0.28, Math.atan2(front.n[0], front.n[1]), IN);
    }
    if (j > 1)
      k.detail(() => {
        // clear glass standing in the slab's edge, a slim joint every metre and a half
        const rail = (F: Face) => {
          F.pane(0, F.len, y0, y0 + 1.2, 0, 0.1, 0.9);
          F.box('metal', 0, F.len, y0, y0 + 0.07, -0.02, 0.02, L(rgb(150, 152, 152)));
          for (let u = 1.5; u < F.len - 0.4; u += 1.5) F.box('metal', u - 0.008, u + 0.008, y0, y0 + 1.2, -0.01, 0.01, L(rgb(120, 134, 134)));
          F.box('metal', 0, F.len, y0 + 1.19, y0 + 1.2, -0.008, 0.008, L(rgb(150, 172, 170)));
        };
        rail(new Face(k, front.xz(0.6, -0.6), front.xz(front.len - 0.6, -0.6)));
        rail(new Face(k, front.xz(front.len - 0.6, -0.6), north.xz(north.len - 0.6, -0.6)));
        rail(new Face(k, south.xz(south.len - 2.2, -0.6), south.xz(south.len - 0.6, -0.6)));
      });
  }
  // the ground floor: shops 1.5 m back, a pier at the lane's corner, the car park's ramp behind it
  const g = new Face(k, P(0.6, 1.55), P(12.0, 1.55)), y1 = lv(1) - 0.4;
  fitOut(k, g, 0, 6.6, 0.05, y1, 0, ['cafe'], 4);
  fitOut(k, g, 6.6, 11.0, 0.05, y1, 0, ['clothes'], 7);
  g.rect('conc', 11.0, 11.4, 0, y1, 0.04, C);
  k.detail(() => {
    const M = L(rgb(222, 222, 218));
    for (const u of [0, 1.15, 3.1, 4.9, 6.6, 8.75, 11]) g.box('metal', u - 0.07, u + 0.07, 0, y1, -0.05, 0.1, M);
    g.frame({ u0: 6.65, u1: 8.7, y0: 0.02, y1: 2.32 }, 0.02, 0.09, 0.08, M, { u: [7.67] });
    g.frame({ u0: 0.05, u1: 1.1, y0: 0.02, y1: 2.32 }, 0.02, 0.09, 0.08, M);
    for (const u of [7.55, 7.8]) g.box('metal', u - 0.015, u + 0.015, 0.95, 1.5, 0.1, 0.14, L(rgb(150, 152, 154)));
    // lights in the slab over the pavement
    for (let u = 1; u < 13; u += 2) {
      const p = front.xz(u, -1.0);
      k.box('lamp', p[0], y1 - 0.02, p[1], 0.07, 0.015, 0.07, 0, L(rgb(255, 238, 208)), true);
    }
  });
  const ret = new Face(k, P(12.0, 1.55), P(12.0, 4.9)), bay = new Face(k, P(12.0, 4.9), P(12.6, 19.0));
  fitOut(k, ret, 0.15, 1.9, 0.05, 2.4, 0, ['cafe'], 5);
  ret.rect('conc', 0.15, 1.9, 2.4, y1, 0, C);
  ret.rect('conc', 1.9, ret.len, 0, y1, 0, C);
  ret.rect('conc', 0, 0.15, 0, y1, 0, C);
  bay.rect('conc', 0, bay.len, 0, y1, -2.4, L(rgb(120, 118, 114)));
  k.cap('conc', [P(9.4, 4.9), P(12.9, 4.9), P(12.9, 18.8), P(10.2, 18.8)], 0.03, L(rgb(120, 120, 118)));
  // the ramp's kerb wall climbs with the lane
  const q = (u: number, y: number, d: number) => north.at(u, y, d), w0 = 1.1, w1 = 9.4, h0 = 1.25, h1 = 2.05;
  k.quad('conc', q(w0, -0.5, -0.35), q(w1, -0.5, -0.35), q(w1, h1, -0.35), q(w0, h0, -0.35), C);
  k.quad('conc', q(w1, -0.5, -0.6), q(w0, -0.5, -0.6), q(w0, h0, -0.6), q(w1, h1, -0.6), C);
  k.quad('conc', q(w0, h0, -0.35), q(w1, h1, -0.35), q(w1, h1, -0.6), q(w0, h0, -0.6), C);
  k.quad('conc', q(w0, -0.5, -0.6), q(w0, -0.5, -0.35), q(w0, h0, -0.35), q(w0, h0, -0.6), C);
  k.detail(() => {
    k.bar('conc', q(2.3, y1, -1.5), q(5.4, 1.2, -1.5), 1.1, 0.4, C, [north.n[0], 0, north.n[1]]);
    for (const z of [0.55, 1.1]) k.bar('metal', q(w0, h0 + z, -0.48), q(w1, h1 + z * 0.7, -0.48), 0.02, 0.02, L(DARK));
    north.box('metal', 1.25, 1.75, 0.62, 1.05, -0.34, -0.3, L(rgb(40, 104, 176)));
  });
  // a low wall of rubble with a hedge toward the neighbour
  const gx = new Face(k, south.xz(0.4, 0.05), south.xz(6.6, 0.05));
  gx.box('stone', 0, gx.len, -0.5, 0.95, -0.35, 0, L(rgb(142, 136, 128), 0.45, 0.28), true);
  k.detail(() => {
    for (let i = 0; i < 9; i++) {
      const p = gx.at(0.4 + i * 0.68, 1.15 + (i % 3) * 0.14, -0.5);
      k.shrub(p[0], p[1], p[2], 0.5 + (i % 2) * 0.1, i + 3);
    }
  });
}

/**
 * 와우산로 81, pale stone, eight floors under a barrel vault, and its wing whose vault runs the other
 * way, along the street. Measured with its neighbour (tools/photo/folded.py): 14.1 m wide, the crown at
 * 29.9 m, windows every 3.03 m, the great window 8.2 m across with three rings stepping in to it.
 */
export function archTop(k: Kit) {
  const st = rgb(206, 203, 192), S = L(st, 1.2, 0.62), W = L(rgb(224, 223, 217)), g = 0.77; // (heights were taken from the neighbour's door, 0.77 m lower)
  const f = new Face(k, [-197.7, 623.95], [-193.95, 610.35]), wing = new Face(k, [-196.2, 609.6], [-194.12, 601.6]);
  const len = f.len, c = len / 2, r = c, H = 30.66 - g, spring = H - r, deep = 14.6, N = 28;
  const arc = (q: number, y = spring, n = N, a0 = 0, a1 = Math.PI): V2[] => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos(a0 + ((a1 - a0) * i) / n) * q, y + Math.sin(a0 + ((a1 - a0) * i) / n) * q]);
  const rows = [21.99, 18.96, 15.91, 12.88, 9.83].map((y) => y - g), wh = 1.08, wins: Hole[] = rows.flatMap((y) => [[-3.5, -0.58], [0.6, 3.5]].map(([a, b]) => ({ u0: c + a, u1: c + b, y0: y - wh, y1: y })));
  const wy = 23.33 - g, R0 = 4.12, R = 3.45, base = 8.35 - g;
  // the front over the shops, cut for the windows and the great arch
  const sh = new THREE.Shape([[0, base] as V2, [len, base] as V2, ...arc(r)].map(([x, y]) => new THREE.Vector2(x, y)));
  sh.holes.push(new THREE.Path(arc(R0, wy).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  for (const h of wins) sh.holes.push(new THREE.Path([[h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, f, 'stone', sh, 0, S);
  // two sashes to a window in white frames, a line of water under each sill
  wins.forEach((h, i) => {
    f.reveal('stone', h, 0.16, L(shade(st, 0.86)));
    f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.16, L(rgb(58, 66, 68)));
    f.glass(h.u0, h.u1, h.y0, h.y1, -0.13, { nu: 1, nv: 1, col: i % 3 ? rgb(70, 84, 88) : rgb(116, 138, 134), line: 0.01, dark: false });
    k.detail(() => {
      f.frame(h, -0.12, 0.075, 0.1, L(rgb(236, 236, 232)), { u: [(h.u0 + h.u1) / 2] });
      f.box('stone', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.1, h.y0, -0.1, 0.07, W);
    });
  });
  // between each pair a half drum, closed above and rounded off below
  for (const y of rows) {
    const q = Array.from({ length: 11 }, (_, j) => [Math.cos((Math.PI * (10 - j)) / 10) * 0.56, Math.sin((Math.PI * j) / 10) * 0.52] as V2);
    for (let j = 0; j < 10; j++) {
      const nn = (v: V2): V3 => {
        const l = Math.hypot(v[0], v[1]) || 1;
        return [(f.t[0] * v[0] + f.n[0] * v[1]) / l, 0, (f.t[1] * v[0] + f.n[1] * v[1]) / l];
      };
      const a = q[j], b = q[j + 1], y0 = y - 1.45, y1 = y + 0.1, A = f.at(c + a[0], y0, a[1]), B = f.at(c + b[0], y0, b[1]), D = f.at(c + a[0], y1, a[1]), E = f.at(c + b[0], y1, b[1]);
      k.tri('stone', A, B, E, S, undefined, [nn(a), nn(b), nn(b)]);
      k.tri('stone', A, E, D, S, undefined, [nn(a), nn(b), nn(a)]);
      const m = f.at(c, y0 - 0.16, 0);
      k.tri('stone', B, A, m, L(shade(st, 0.72)));
    }
    k.cap('stone', q.map(([a, d]) => f.xz(c + a, d)), y + 0.1, S);
  }
  // the great window: three rings stepping in, dark glass with blue bars, a stone sill between two small lights
  const P = (t: number, q: number, d: number) => f.at(c + Math.cos(t) * q, wy + Math.sin(t) * q, d);
  for (let i = 0; i < N; i++) {
    const a = (Math.PI * i) / N, b = (Math.PI * (i + 1)) / N;
    for (let s = 0; s < 3; s++) {
      const o = R0 - s * 0.223, n = o - 0.223, d0 = -s * 0.15, d1 = d0 - 0.15;
      k.quad('stone', P(a, o, d0), P(b, o, d0), P(b, o, d1), P(a, o, d1), L(shade(st, 0.66)));
      k.quad('stone', P(a, n, d1), P(a, o, d1), P(b, o, d1), P(b, n, d1), L(shade(st, 0.94 - s * 0.05)));
    }
    k.quad('stone', P(a, R, -0.45), P(b, R, -0.45), P(b, R, -0.75), P(a, R, -0.75), L(shade(st, 0.6)));
    k.tri('glass', f.at(c, wy, -0.72), P(a, R, -0.72), P(b, R, -0.72), { col: rgb(36, 46, 58), aux: [-0.001, 0.001, 0] }, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]]);
  }
  k.cap('stone', [f.xz(c - R0, 0), f.xz(c + R0, 0), f.xz(c + R0, -0.75), f.xz(c - R0, -0.75)], wy, L(shade(st, 0.9)));
  f.box('stone', c - 2.55, c + 2.45, wy, wy + 0.6, -0.7, -0.02, S);
  k.detail(() => {
    const B = L(rgb(52, 84, 134));
    for (const x of [-0.62, 0.5]) f.box('metal', c + x - 0.06, c + x + 0.06, wy + 0.6, wy + Math.sqrt(R * R - x * x) - 0.02, -0.72, -0.62, B);
    f.box('metal', c - 0.62, c + 0.5, wy + 1.62, wy + 1.72, -0.72, -0.62, B);
    f.box('metal', c - 0.62, c + 0.5, wy + 0.6, wy + 0.7, -0.72, -0.62, B);
    for (const [a, b] of [[-3.4, -2.6], [2.5, 3.4]]) f.frame({ u0: c + a, u1: c + b, y0: wy, y1: wy + 0.6 }, -0.68, 0.06, 0.08, B);
  });
  // its vault runs back over the whole depth
  const A = arc(r), BK = L(rgb(188, 182, 166), 1.2, 0.62);
  const nrm = (i: number): V3 => {
    const t = (Math.PI * i) / N;
    return [f.t[0] * Math.cos(t), Math.sin(t), f.t[1] * Math.cos(t)];
  };
  for (let i = 0; i < N; i++) {
    const a = f.at(A[i][0], A[i][1], 0), b = f.at(A[i][0], A[i][1], -deep), d = f.at(A[i + 1][0], A[i + 1][1], -deep), e = f.at(A[i + 1][0], A[i + 1][1], 0), s0 = (Math.PI * r * i) / N, s1 = (Math.PI * r * (i + 1)) / N;
    k.tri('stone', a, b, d, BK, [[0, s0], [deep, s0], [deep, s1]], [nrm(i), nrm(i), nrm(i + 1)]);
    k.tri('stone', a, d, e, BK, [[0, s0], [deep, s1], [0, s1]], [nrm(i), nrm(i + 1), nrm(i + 1)]);
  }
  const sideN = new Face(k, f.xz(len, 0), f.xz(len, -deep)), sideS = new Face(k, f.xz(0, -deep), f.xz(0, 0)), rear = new Face(k, f.xz(len, -deep), f.xz(0, -deep));
  sideN.rect('stone', 0, deep, -0.5, spring, 0, S);
  sideS.rect('stone', 0, deep, -0.5, spring, 0, S);
  flat(k, rear, 'stone', new THREE.Shape([[0, -0.5] as V2, [len, -0.5] as V2, ...arc(r)].map(([x, y]) => new THREE.Vector2(x, y))), 0, S);
  k.detail(() => {
    for (const y of [9.5, 12.5, 15.5, 18.5, 21.5]) for (const u of [2.5, 6, 9.5]) rear.pane(u, u + 1.6, y, y + 1.2, 0.02, 0.3);
    // aerials on the crown
    for (const [u, d, h] of [[c + 1.6, -5, 3.2], [c - 3.4, -7, 2.4]] as const) {
      const p = f.xz(u, d);
      k.tube('metal', p[0], p[1], 0.03, H - 1.6, H + h, L(rgb(150, 150, 148)), 6);
    }
  });
  // the shops: a black ribbed band, a glazed second floor, a brown band, a striped awning over the deck
  const sr = 10.73, y2 = 6.94 - g, y3 = 4.77 - g, y4 = 3.8 - g;
  f.box('stone', -0.1, len, base - 0.06, base + 0.2, -0.05, 0.22, W, true);
  f.rect('metal', 0, sr, y2, base - 0.06, 0.12, L(BLACK, 0.24, 0));
  f.box('metal', 0, sr, y2 - 0.08, y2, -0.3, 0.13, L(BLACK), true);
  fitOut(k, f, 0.35, 6.5, y3, y2 - 0.08, -0.35, ['music'], 2);
  fitOut(k, f, 7.7, sr - 0.15, y3, y2 - 0.08, -0.35, ['office'], 3);
  f.box('metal', 6.5, 7.7, y3, y2 - 0.08, -0.4, -0.12, L(rgb(74, 60, 54), 0.3, 0));
  f.rect('metal', 0, sr, y4, y3, -0.02, L(rgb(78, 58, 52)));
  f.box('metal', 0, sr, y4 - 0.06, y4, -0.7, 0, L(BLACK), true);
  fitOut(k, f, 0.35, sr - 0.15, 0.42, y4 - 0.06, -0.7, ['cafe'], 0);
  f.box('stone', 0, sr, -0.5, 0.42, -0.75, -0.5, L(rgb(120, 116, 110)));
  for (const u of [0.12, sr - 0.1]) f.box('stone', u - 0.24, u + 0.24, -0.5, y4, -0.7, 0, W);
  k.detail(() => {
    for (const u of [2.3, 4.4, 9.2]) f.box('metal', u - 0.04, u + 0.04, y3, y2 - 0.08, -0.36, -0.24, L(DARK));
    for (const u of [2.4, 4.6, 6.8, 8.8]) f.box('metal', u - 0.05, u + 0.05, 0.42, y4, -0.72, -0.58, L(rgb(96, 70, 54)));
  });
  f.sign('sound', 9.0, 7.6 - g, 0.72, 0.2);
  f.sign('black', 5.6, 4.27 - g, 0.5, 0.05);
  // the plain stone bay with its picture of a map and the way up
  f.wall('stone', sr, len, -0.5, base, [{ u0: 11.87, u1: 13.19, y0: 0, y1: 3.66 - g }], L(st, 1.2, 0.62));
  f.reveal('stone', { u0: 11.87, u1: 13.19, y0: 0, y1: 3.66 - g }, 0.9, S);
  f.rect('metal', 11.87, 13.19, 0, 3.66 - g, -0.9, L(rgb(56, 50, 46)));
  f.box('stone', 13.19, len + 0.02, -0.5, 0.72, -0.1, 0.03, L(rgb(52, 52, 54)));
  k.detail(() => {
    f.box('metal', 10.95, 14.0, 4.75 - g, 6.95 - g, 0, 0.05, L(rgb(232, 235, 233)));
    const T = L(rgb(38, 160, 146)), n: V3 = [f.n[0], 0, f.n[1]];
    for (const [a, b] of [[[11.3, 5.0], [12.6, 6.35]], [[12.6, 6.35], [14.0, 6.35]]] as V2[][]) k.bar('metal', f.at(a[0], a[1] - g, 0.06), f.at(b[0], b[1] - g, 0.06), 0.09, 0.02, T, n);
    f.box('metal', 13.4, 13.85, 4.95 - g, 5.4 - g, 0.05, 0.07, T);
    for (const u of [11.6, 12.05, 12.5, 12.95]) {
      f.box('metal', u - 0.012, u + 0.012, 7.15 - g, 7.95 - g, 0.1, 0.12, L(DARK));
      f.box('lamp', u - 0.07, u + 0.07, 7.0 - g, 7.16 - g, 0.05, 0.19, L(rgb(255, 226, 176)));
    }
    f.box('metal', 11.6, 13, 7.95 - g, 8.0 - g, 0, 0.14, L(DARK));
    // rubber stop-ends of the drains down the left edge
    f.box('metal', 0.28, 0.42, base + 0.4, 22.4, 0.02, 0.14, L(rgb(120, 118, 112)));
  });
  // the awning, orange then grey
  for (const [a, b, col] of [[3.2, 5.0, rgb(214, 112, 48)], [5.0, 8.4, rgb(88, 90, 96)]] as [number, number, RGB][]) {
    k.quad('metal', f.at(a, 2.36 - g, 1.7), f.at(b, 2.36 - g, 1.7), f.at(b, 3.43 - g, 0.05), f.at(a, 3.43 - g, 0.05), L(col));
    k.quad('metal', f.at(b, 2.36 - g, 1.7), f.at(a, 2.36 - g, 1.7), f.at(a, 3.43 - g, 0.05), f.at(b, 3.43 - g, 0.05), L(shade(col, 0.55)));
    k.quad('metal', f.at(a, 2.16 - g, 1.72), f.at(b, 2.16 - g, 1.72), f.at(b, 2.38 - g, 1.71), f.at(a, 2.38 - g, 1.71), L(col));
  }
  // the timber deck before it, two steps and a rail
  const WD = L(rgb(150, 96, 60)), RAIL = L(rgb(74, 52, 40)), dk = 0.42;
  f.box('metal', 0.1, 8.6, -0.4, dk, 0, 5.4, WD, true);
  k.detail(() => {
    for (let d = 0.3; d < 5.4; d += 0.3) f.box('metal', 0.1, 8.6, dk, dk + 0.004, d - 0.01, d + 0.01, L(rgb(96, 60, 40)));
    f.box('metal', 8.6, 9.0, -0.4, 0.22, 0.4, 3.6, WD, true);
    const post = (u: number, d: number) => k.bar('metal', f.at(u, dk, d), f.at(u, dk + 1.0, d), 0.06, 0.06, RAIL);
    for (let u = 0.2; u <= 8.5; u += 1.38) post(u, 5.3);
    for (let d = 0.6; d < 5.2; d += 1.56) post(0.2, d);
    for (const d of [3.7, 4.5]) post(8.5, d);
    for (const y of [0.35, 0.68, 1.0]) {
      k.bar('metal', f.at(0.2, dk + y, 5.3), f.at(8.5, dk + y, 5.3), 0.05, 0.05, RAIL);
      k.bar('metal', f.at(0.2, dk + y, 0.4), f.at(0.2, dk + y, 5.3), 0.05, 0.05, RAIL);
      k.bar('metal', f.at(8.5, dk + y, 3.7), f.at(8.5, dk + y, 5.3), 0.05, 0.05, RAIL);
    }
  });
  // the wing: a wall with one slit, bending back over the top into a vault along the street
  const wl = wing.len, wd = 8.7, q0 = wd / 2, wt = 28.6 - g, ws = wt - q0, BW = L(rgb(200, 190, 170), 1.2, 0.62), M = 14;
  wing.wall('stone', 0, wl, -0.5, ws, [{ u0: 3.3, u1: 3.62, y0: 9.1 - g, y1: 22.1 - g }], BW);
  wing.reveal('stone', { u0: 3.3, u1: 3.62, y0: 9.1 - g, y1: 22.1 - g }, 0.35, L(rgb(120, 112, 98)));
  wing.rect('metal', 3.3, 3.62, 9.1 - g, 22.1 - g, -0.35, L(rgb(44, 54, 60)));
  const wp = (i: number) => [-q0 + Math.cos((Math.PI * i) / M) * q0, ws + Math.sin((Math.PI * i) / M) * q0], wn = (i: number): V3 => [wing.n[0] * Math.cos((Math.PI * i) / M), Math.sin((Math.PI * i) / M), wing.n[1] * Math.cos((Math.PI * i) / M)];
  for (let i = 0; i < M; i++) {
    const [d0, y0] = wp(i), [d1, y1] = wp(i + 1), s0 = (Math.PI * q0 * i) / M, s1 = (Math.PI * q0 * (i + 1)) / M;
    k.tri('stone', wing.at(0, y0, d0), wing.at(wl, y0, d0), wing.at(wl, y1, d1), BW, [[0, s0], [wl, s0], [wl, s1]], [wn(i), wn(i), wn(i + 1)]);
    k.tri('stone', wing.at(0, y0, d0), wing.at(wl, y1, d1), wing.at(0, y1, d1), BW, [[0, s0], [wl, s1], [0, s1]], [wn(i), wn(i + 1), wn(i + 1)]);
  }
  // its gable to the north has the same round window, smaller
  const gb = new Face(k, wing.xz(wl, 0), wing.xz(wl, -wd)), gs = new THREE.Shape([[0, -0.5] as V2, [wd, -0.5] as V2, ...Array.from({ length: M + 1 }, (_, i) => [q0 + Math.cos((Math.PI * i) / M) * q0, ws + Math.sin((Math.PI * i) / M) * q0] as V2)].map(([x, y]) => new THREE.Vector2(x, y)));
  const gw = Array.from({ length: 17 }, (_, i) => [q0 + Math.cos((Math.PI * i) / 16) * 2.2, ws - 0.4 + Math.sin((Math.PI * i) / 16) * 2.2] as V2);
  gs.holes.push(new THREE.Path([...gw].reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  flat(k, gb, 'stone', gs, 0, BW);
  for (let i = 0; i < 16; i++) {
    k.tri('glass', gb.at(q0, ws - 0.4, -0.4), gb.at(gw[i][0], gw[i][1], -0.4), gb.at(gw[i + 1][0], gw[i + 1][1], -0.4), { col: rgb(36, 46, 58), aux: [-0.001, 0.001, 0] }, [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]]);
    k.quad('stone', gb.at(gw[i][0], gw[i][1], 0), gb.at(gw[i + 1][0], gw[i + 1][1], 0), gb.at(gw[i + 1][0], gw[i + 1][1], -0.4), gb.at(gw[i][0], gw[i][1], -0.4), L(shade(st, 0.7)));
  }
  gb.rect('stone', q0 - 2.2, q0 + 2.2, ws - 0.4, ws - 0.39, 0, BW);
  new Face(k, wing.xz(wl, -wd), wing.xz(0, -wd)).rect('stone', 0, wl, -0.5, ws, 0, BW);
  // the stair head behind the vault, a small barrel with air conditioners before it
  const hd = new Face(k, wing.xz(0.6, -8.9), wing.xz(5.2, -8.9)), hr = hd.len / 2, hy = 30.2 - g;
  const hs: V2[] = [[0, 22], [hd.len, 22], ...Array.from({ length: 13 }, (_, i) => [hr + Math.cos((Math.PI * i) / 12) * hr, hy + Math.sin((Math.PI * i) / 12) * hr] as V2)];
  flat(k, hd, 'stone', new THREE.Shape(hs.map(([x, y]) => new THREE.Vector2(x, y))), 0, S);
  for (let i = 0; i < hs.length; i++) {
    const a = hs[i], b = hs[(i + 1) % hs.length];
    k.quad('stone', hd.at(a[0], a[1], 0), hd.at(a[0], a[1], -4), hd.at(b[0], b[1], -4), hd.at(b[0], b[1], 0), S);
  }
  k.detail(() => {
    for (const u of [0.7, 2.9]) for (const y of [28.7, 29.75]) {
      hd.box('metal', u, u + 0.95, y, y + 0.95, 0.05, 0.45, L(rgb(214, 212, 204)));
      const p = hd.at(u + 0.4, y + 0.48, 0.47);
      k.bar('metal', [p[0] - hd.t[0] * 0.3, p[1], p[2] - hd.t[1] * 0.3], [p[0] + hd.t[0] * 0.3, p[1], p[2] + hd.t[1] * 0.3], 0.6, 0.02, L(rgb(70, 72, 74)), [hd.n[0], 0, hd.n[1]]);
    }
  });
  // the car park's way down under a green awning
  wing.rect('metal', 0.2, 4.4, -0.4, 2.7, 0.02, L(rgb(30, 30, 32)));
  k.detail(() => {
    const G = rgb(48, 98, 58);
    k.quad('metal', wing.at(-0.3, 2.99 - g, 1.9), wing.at(4.1, 2.99 - g, 1.9), wing.at(4.1, 4.2 - g, 0.05), wing.at(-0.3, 4.2 - g, 0.05), L(G));
    k.quad('metal', wing.at(4.1, 2.99 - g, 1.9), wing.at(-0.3, 2.99 - g, 1.9), wing.at(-0.3, 4.2 - g, 0.05), wing.at(4.1, 4.2 - g, 0.05), L(shade(G, 0.5)));
    for (const u of [-0.2, 4]) k.bar('metal', wing.at(u, 0, 1.85), wing.at(u, 2.99 - g, 1.85), 0.05, 0.05, L(rgb(180, 182, 184)));
  });
  // a round booth of the same stone at the corner by the garden
  const bc = wing.xz(5.7, 1.0);
  k.tube('stone', bc[0], bc[1], 1.35, -0.4, 4.9 - g, S, 18);
  k.tube('stone', bc[0], bc[1], 1.45, 4.9 - g, 5.1 - g, W, 18);
}

/**
 * 와우산로 179, the braced tower. Measured on two photographs at once (tools/photo/brace.py): nine
 * storeys of 3.8 m over a plinth, walls that fold round the corner of the street, slabs 0.6 m deep with one
 * strut a storey zigzagging between them (none stands at the corners: the openings go round), the roof
 * rising from 33 m at the lane to 35.8 m, the top two storeys drawn back from the north wall.
 */
export function braceTower(k: Kit) {
  const P0: V2 = [519.89, 70.02], P1: V2 = [523.04, 64.86], T: V2 = [520.46, 59.89], P2: V2 = [519.51, 58.36], P3: V2 = [516.45, 56.55], SW: V2 = [510.8, 64.8], T3: V2 = [517.02, 57.86];
  const c = rgb(178, 180, 178), C = L(c), IN = L(rgb(160, 158, 152)), S = (i: number) => 5.15 + 3.79 * (i - 1), th = 0.305, base = 1.24, W = L(rgb(224, 226, 226)), top3 = 28.63;
  const A = new Face(k, P0, P1), B = new Face(k, P1, T), D = new Face(k, T, P2), N = new Face(k, P2, P3), south = new Face(k, SW, P0), west = new Face(k, P3, SW);
  const ring: V2[] = [P0, P1, T, P2, P3, SW], upper: V2[] = [P0, P1, T, T3, [513.6, 60.1], SW];
  const roofAt: [V2, number][] = [[P0, 32.97], [P1, 34.43], [T, 35.8]];
  // the roof is one plane through the three corners measured on it
  const roofY = (p: V2) => {
    const [a, b, d] = roofAt, x1 = b[0][0] - a[0][0], z1 = b[0][1] - a[0][1], y1 = b[1] - a[1], x2 = d[0][0] - a[0][0], z2 = d[0][1] - a[0][1], y2 = d[1] - a[1], q = x1 * z2 - x2 * z1;
    const gx = (y1 * z2 - y2 * z1) / q, gz = (x1 * y2 - x2 * y1) / q;
    return Math.max(31, a[1] + gx * (p[0] - a[0][0]) + gz * (p[1] - a[0][1]));
  };
  for (let i = 1; i <= 7; i++) k.block('conc', outward(ring), S(i) - th, S(i) + th, C, true, IN);
  // struts: at the street corner the even floors and the plinth, at the other ends the odd ones
  const strut = (f: Face, u0: number, y0: number, u1: number, y1: number, t = 0.55) => {
    const s = (y1 - y0) / (u1 - u0), v = 0.3 * Math.hypot(1, s), q = (u: number, e: number, d: number) => f.at(u, y0 + s * (u - u0) + e, d);
    k.quad('conc', q(u0, -v, 0), q(u1, -v, 0), q(u1, v, 0), q(u0, v, 0), C, [[u0, y0 - v], [u1, y1 - v], [u1, y1 + v], [u0, y0 + v]]);
    k.quad('conc', q(u1, -v, -t), q(u0, -v, -t), q(u0, v, -t), q(u1, v, -t), IN);
    k.quad('conc', q(u0, v, 0), q(u1, v, 0), q(u1, v, -t), q(u0, v, -t), C);
    k.quad('conc', q(u1, -v, 0), q(u0, -v, 0), q(u0, -v, -t), q(u1, -v, -t), C);
  };
  const odd = (i: number) => (i <= 7 ? S(i) : 0);
  for (let i = 0; i <= 8; i += 2) {
    const at = i ? S(i) : base + 0.1;
    if (i) {
      strut(A, 0.13, odd(i - 1), A.len, at);
      strut(B, 0, at, B.len, odd(i - 1));
    }
    if (i < 8) {
      strut(A, 0.13, odd(i + 1), A.len, at);
      strut(B, 0, at, B.len, odd(i + 1));
    }
  }
  // the last two run up under the roof beam
  strut(A, 1.7, 32.65, A.len, S(8));
  strut(B, 0, S(8), 3.6, 34.35);
  // roof beam and its dark coping, level with nothing: it climbs round the building
  const up = outward(upper), uf = up.map((p, i) => new Face(k, p, up[(i + 1) % up.length]));
  for (const f of uf) {
    const a = roofY(f.a), b = roofY(f.b);
    const q = (u: number, y: number, d: number) => f.at(u, y, d), l = f.len;
    k.quad('conc', q(0, a - 1.02, 0), q(l, b - 1.02, 0), q(l, b - 0.4, 0), q(0, a - 0.4, 0), C);
    k.quad('conc', q(l, b - 1.02, -0.6), q(0, a - 1.02, -0.6), q(0, a - 0.4, -0.6), q(l, b - 0.4, -0.6), IN);
    k.quad('metal', q(-0.03, a - 0.4, 0.04), q(l + 0.03, b - 0.4, 0.04), q(l + 0.03, b, 0.04), q(-0.03, a, 0.04), L(rgb(150, 156, 160)));
    k.quad('metal', q(0, a - 0.45, 0.01), q(l, b - 0.45, 0.01), q(l, b - 0.38, 0.01), q(0, a - 0.38, 0.01), L(BLACK));
    k.quad('metal', q(-0.03, a, 0.04), q(l + 0.03, b, 0.04), q(l, b, -0.3), q(0, a, -0.3), L(rgb(150, 156, 160)));
  }
  const tilt = (pts: V2[], drop: number, down: boolean, l: Look) => {
    const o = inset(outward(pts), 0.05), m: V3 = [0, 0, 0];
    for (const p of o) (m[0] += p[0] / o.length), (m[2] += p[1] / o.length);
    m[1] = roofY([m[0], m[2]]) - drop;
    for (let i = 0; i < o.length; i++) {
      const p = o[i], q = o[(i + 1) % o.length], a: V3 = [p[0], roofY(p) - drop, p[1]], b: V3 = [q[0], roofY(q) - drop, q[1]];
      const n = (b[2] - a[2]) * (m[0] - a[0]) - (b[0] - a[0]) * (m[2] - a[2]);
      if (n > 0 === down) k.tri('conc', b, a, m, l);
      else k.tri('conc', a, b, m, l);
    }
  };
  tilt(upper, 1.0, true, IN);
  tilt(upper, 0.3, false, L(rgb(132, 134, 134)));
  // plain walls: the thin one at the lane hangs from the first floor, the north one stops at the terrace
  const full = (f: Face, y0: number, ya: number, yb: number, d = 0) => k.quad('conc', f.at(0, y0, d), f.at(f.len, y0, d), f.at(f.len, yb, d), f.at(0, ya, d), C);
  full(south, 3.0, roofY(SW) - 1.0, roofY(P0) - 1.0);
  south.rect('conc', 0, south.len - 2.6, -0.5, 3.0, 0, C);
  full(new Face(k, south.xz(south.len, -0.27), south.xz(0, -0.27)), 3.0, roofY(P0) - 1, roofY(SW) - 1);
  A.rect('conc', 0, 0.27, 3.0, roofY(P0) - 1, 0, C);
  k.quad('conc', A.at(0.27, 3.0, 0), A.at(0.27, 3.0, -2.6), A.at(0.27, S(1), -2.6), A.at(0.27, S(1), 0), C);
  k.quad('conc', A.at(0.27, S(1), 0), A.at(0.27, S(1), -2.6), A.at(0.27, 32, -2.6), A.at(0.27, 32, 0), IN);
  k.quad('conc', A.at(0, 3, 0), A.at(0.27, 3, 0), A.at(0.27, 3, -2.6), A.at(0, 3, -2.6), C);
  N.rect('conc', 0, N.len, -0.5, top3, 0, C);
  west.rect('conc', 0, west.len, -0.5, top3, 0, C);
  D.rect('conc', D.len - 0.36, D.len, base, top3, 0, C);
  k.quad('conc', D.at(D.len - 0.36, base, 0), D.at(D.len - 0.36, base, -0.4), D.at(D.len - 0.36, top3, -0.4), D.at(D.len - 0.36, top3, 0), C);
  new Face(k, N.xz(N.len, -0.3), N.xz(0, -0.3)).rect('conc', 0, N.len, base, top3, 0, IN);
  const wu = new Face(k, T3, [513.6, 60.1]), wv = new Face(k, [513.6, 60.1], SW);
  for (const f of [wu, wv]) full(f, S(7), roofY(f.a) - 1, roofY(f.b) - 1);
  k.cap('conc', outward([T, P2, P3, west.xz(west.len * 0.72), [513.6, 60.1], T3]), S(7) + th + 0.02, L(rgb(140, 142, 142)));
  k.detail(() => {
    // the terrace's rail of glass, two aerials
    N.pane(0, N.len, top3, top3 + 0.95, -0.12, 0.1, 0.9);
    N.box('metal', 0, N.len, top3 + 0.93, top3 + 0.96, -0.14, -0.1, L(rgb(170, 186, 188)));
    D.pane(0, D.len, S(7) + th, top3 + 0.95, -0.12, 0.1, 0.9);
    const p = B.xz(B.len, -3.2);
    k.tube('metal', p[0], p[1], 0.025, 34, 38.2, L(rgb(150, 152, 152)), 6);
    // air conditioners on brackets over the gap to the bookshop
    for (const [u, y] of [[0.1, 2.9], [0.1, 2.0], [1.2, 2.85], [1.2, 1.95]]) {
      N.box('metal', u, u + 0.82, y, y + 0.72, 0.12, 0.46, L(rgb(212, 212, 206)));
      N.box('metal', u + 0.1, u + 0.54, y + 0.12, y + 0.6, 0.46, 0.475, L(rgb(64, 66, 68)));
      N.box('metal', u, u + 0.82, y - 0.06, y - 0.02, 0, 0.5, L(rgb(120, 122, 124)));
    }
  });
  // glazing 0.75 m behind the edge of the slabs, white posts at its corners, open balconies past the last one
  const g = inset(outward([P0, P1, T, T3, SW]), 0.75), near = (p: V2) => g.reduce((a, b) => (Math.hypot(a[0] - p[0], a[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? a : b));
  const G0 = near(P0), G1 = near(P1), G2 = near(T), G3 = near(T3);
  const post = (p: V2, y0: number, y1: number) => k.box('metal', p[0], y0, p[1], 0.085, y1 - y0, 0.085, Math.atan2(A.n[0], A.n[1]), W);
  const light = (f: Face, y: number, seed: number) =>
    k.detail(() => {
      // a line of light bent across the ceiling, red pipes of the sprinklers under it
      const R = rng(seed), a = 0.6 + R() * 0.5, pts: V3[] = [f.at(a, y - 0.45, -2.6), f.at(a + 0.5, y - 0.45, -1.2), f.at(f.len - 1.2, y - 0.45, -1.0), f.at(f.len - 0.6, y - 0.45, -2.2)];
      for (let i = 0; i < 3; i++) k.bar('lamp', pts[i], pts[i + 1], 0.07, 0.05, L(rgb(255, 214, 164)));
      const red = L(rgb(176, 44, 40));
      for (const d of [-1.7, -3.1]) k.bar('metal', f.at(0.2, y - 0.25, d), f.at(f.len - 0.2, y - 0.25, d), 0.07, 0.07, red);
      for (let u = 0.8; u < f.len; u += 1.7) k.bar('metal', f.at(u, y - 0.25, -3.1), f.at(u, y - 0.25, -1.7), 0.05, 0.05, red);
    });
  const glaze = (p: V2, q: V2, y0: number, y1: number, n: number, kind: Parameters<typeof fitOut>[7], seed: number) => {
    const f = new Face(k, p, q);
    fitOut(k, f, 0, f.len, y0, y1, 0, kind, seed);
    k.detail(() => {
      for (let i = 1; i < n; i++) f.box('metal', (f.len * i) / n - 0.025, (f.len * i) / n + 0.025, y0, y1, -0.02, 0.05, W);
      f.box('metal', 0, f.len, y0, y0 + 0.07, -0.02, 0.05, W);
      f.box('metal', 0, f.len, y1 - 0.09, y1, -0.02, 0.05, W);
    });
    return f;
  };
  const lane = new Face(k, G0, G1), inner = lane.xz(0.05), cut = lane.xz(lane.len - 2.95);
  for (let i = 0; i <= 7; i++) {
    const y0 = i ? S(i) + th : base, y1 = S(i + 1) - th, kind = i === 0 ? (['cafe'] as const) : i === 7 ? (['cafe'] as const) : (['office'] as const);
    if (i === 7) {
      // two storeys in one behind the street front, the smaller floor over the lane
      light(glaze(inner, G1, y0, S(8) - th, 3, kind, 31), S(8) - th, 7);
      glaze(inner, G1, S(8) + 0.1, 32.1, 3, ['office'], 33);
      const f = glaze(G1, G2, y0, 33.2, 3, kind, 35), h = glaze(G2, G3, y0, 33.2, 4, ['lobby'], 36);
      k.detail(() => {
        for (const e of [f, h]) e.box('metal', 0, e.len, 31.15, 31.23, -0.02, 0.06, W);
        // the slanting strip of glass up to the roof
        k.quad('pane', f.at(0, 33.2, 0), f.at(f.len, 33.2, 0), f.at(f.len, 34.7, 0), f.at(0, 33.45, 0), { col: [1, 1, 1], aux: [0.3, 1.1, 0] });
      });
      for (const p of [G1, G2, G3]) post(p, y0, 34);
      continue;
    }
    const a = i ? inner : cut;
    light(glaze(a, G1, y0, y1, i ? 3 : 2, kind, i * 3 + 1), y1, i + 2);
    light(glaze(G1, G2, y0, y1, 3, kind, i * 3 + 2), y1, i + 20);
    glaze(G2, new Face(k, G2, G3).xz(2.6), y0, y1, 2, kind, i * 3 + 3);
    for (const p of i ? [G1, G2] : [cut, G1, G2]) post(p, y0, y1);
    // the open end: a rail of glass at the slab's edge
    k.detail(() => {
      D.pane(0.35, D.len - 0.36, y0, y0 + 1.1, -0.08, 0.1, 0.9);
      D.box('metal', 0.35, D.len - 0.36, y0 + 1.08, y0 + 1.11, -0.1, -0.06, L(rgb(176, 190, 192)));
    });
  }
  // the plinth with its low window and the fire brigade's inlets; it follows the slab's edge
  const p0 = A.len - 3.25, PL = L(rgb(196, 198, 196));
  const wh = [{ u0: p0 + 0.6, u1: p0 + 2.36, y0: 0.19, y1: 0.54 }];
  A.wall('conc', p0, A.len, -0.6, base, wh, PL);
  A.reveal('conc', wh[0], 0.12, PL);
  A.rect('metal', wh[0].u0, wh[0].u1, 0.19, 0.54, -0.12, L(rgb(44, 54, 58)));
  const bw = [{ u0: 0.55, u1: B.len - 1.0, y0: 0.19, y1: 0.54 }];
  B.wall('conc', 0, B.len, -0.6, base, bw, PL);
  B.reveal('conc', bw[0], 0.12, PL);
  B.rect('metal', bw[0].u0, bw[0].u1, 0.19, 0.54, -0.12, L(rgb(44, 54, 58)));
  D.rect('conc', 0, D.len, -0.6, base, 0, PL);
  k.cap('conc', outward([A.xz(p0), P1, T, P2, N.xz(1, -1), A.xz(p0, -5)]), base, PL);
  k.detail(() => {
    const red = L(rgb(186, 40, 38)), st = L(rgb(150, 154, 156));
    for (const u of [p0 + 1.03, p0 + 1.3]) {
      k.bar('metal', A.at(u, 0, 0.1), A.at(u, 0.72, 0.1), 0.06, 0.06, st);
      const q = A.at(u, 0.76, 0.14);
      k.box('metal', q[0], q[1] - 0.07, q[2], 0.08, 0.15, 0.06, Math.atan2(A.n[0], A.n[1]), red);
    }
  });
  // under the corner at the lane: a flight straight up from the pavement, a glass door further back
  const s0 = 1.72, s1 = p0, n = 15;
  for (let i = 0; i < n; i++) A.box('conc', s0, s1, -0.4, 0.17 * (i + 1), -0.28 * (i + 1) - 3 * (i === n - 1 ? 1 : 0), -0.28 * i, L(rgb(186, 188, 186)));
  A.box('conc', s0 - 0.16, s0, -0.4, 1.1, -4.6, 0, PL, true);
  k.quad('conc', A.at(s0 - 0.16, 1.1, 0), A.at(s0, 1.1, 0), A.at(s0, 3.7, -4.4), A.at(s0 - 0.16, 3.7, -4.4), PL);
  k.quad('conc', A.at(s0, 0, 0), A.at(s0, 0, -4.4), A.at(s0, 3.7, -4.4), A.at(s0, 1.1, 0), PL);
  k.quad('conc', A.at(s1, -0.4, -6), A.at(s1, -0.4, 0), A.at(s1, base, 0), A.at(s1, S(1), -6), IN);
  A.rect('conc', s0, s1, 2.4, S(1), -4.6, L(rgb(24, 24, 25)));
  A.rect('conc', -0.0, s0, 2.55, S(1), -2.6, IN);
  A.rect('pane', 0.25, s0 - 0.2, 0.1, 2.55, -2.6, { col: [1, 1, 1], aux: [0.55, 1.2, 0] });
  A.rect('metal', 0, s0, -0.3, 2.55, -2.72, L(rgb(70, 78, 80)));
  A.box('conc', 0, s0 - 0.16, -0.4, 0.1, -2.6, 0, L(rgb(150, 142, 134)), true);
  k.detail(() => {
    A.frame({ u0: 0.25, u1: s0 - 0.2, y0: 0.1, y1: 2.55 }, -2.6, 0.07, 0.08, L(rgb(120, 124, 126)), { y: [2.15] });
    k.bar('metal', A.at(s1 - 0.08, 1.0, 0), A.at(s1 - 0.08, 3.4, -4), 0.04, 0.04, L(rgb(200, 202, 202)));
  });
}

/**
 * The red corner building beside it, a bookshop on its two lower floors. Measured with the tower
 * (tools/photo/brace.py): 12.7 m high, a black shop front to 6.45 m, two floors of boxed windows under
 * gold half moons at 7.0 and 9.9 m.
 */
export function redCorner(k: Kit) {
  const R0: V2 = [520.84, 55.89], R1: V2 = [519.11, 48.64], R2: V2 = [510.4, 45.03], ring: V2[] = [R0, R1, R2, [508.0, 50.4], [520.35, 56.15]];
  const red = rgb(198, 98, 88), R = L(red, 0.24, 0.12), gold = rgb(208, 170, 98), H = 12.7, wood = L(rgb(70, 48, 44)), BK = L(rgb(40, 40, 44), 0.6, 0);
  const plan: { f: Face; s: number; box: [number, number][]; plain: [number, number][]; ledge: number[]; shop: [number, number, number][]; sign: string; su: number; aw: [number, number] }[] = [
    { f: new Face(k, R0, R1), s: 1.028, box: [[1.4, 3.73], [4.4, 6.7]], plain: [], ledge: [0, 1], shop: [[1.45, 6.65, 3.15]], sign: 'book1', su: 4.07, aw: [0.96, 7.25] },
    { f: new Face(k, R1, R2), s: 1.028, box: [[0.75, 2.94], [3.88, 6.23]], plain: [[6.86, 8.76]], ledge: [1], shop: [[0.54, 3.18, 3.1], [3.7, 6.39, 3.08], [6.93, 8.82, 4.17]], sign: 'book2', su: 3.8, aw: [0.5, 8.46] },
  ];
  const fronts = plan.map((p) => p.f);
  for (const f of k.faces(ring)) if (!fronts.some((g) => Math.hypot(g.n[0] - f.n[0], g.n[1] - f.n[1]) < 0.05 && f.len > 5)) f.rect('conc', 0, f.len, -0.5, H, 0, L(rgb(168, 150, 138), 1.2, 0));
  plan.forEach(({ f, s, box, plain, ledge, shop, sign, su, aw }, side) => {
    const holes: Hole[] = [];
    for (const y of [6.99, 9.87]) {
      for (const [a, b] of box) holes.push({ u0: a * s + 0.12, u1: b * s - 0.12, y0: y + 0.12, y1: y + 1.42 });
      for (const [a, b] of plain) holes.push({ u0: a * s, u1: b * s, y0: y + 0.07, y1: y + 1.28 });
    }
    f.wall('brick', 0, f.len, 6.45, H, holes, R);
    holes.forEach((h, i) => {
      const plainOne = plain.length > 0 && i % 3 === 2;
      f.reveal('brick', h, plainOne ? 0.14 : 0.06, L(shade(red, 0.6)));
      const d = plainOne ? -0.14 : 0.05, slide = plainOne || (i + side) % 4 === 1 || (side === 1 && i % 3 < 2 && i !== 4);
      f.glass(h.u0, h.u1, h.y0, h.y1, d, { nu: 1, nv: 1, col: i % 2 ? rgb(66, 82, 80) : rgb(84, 96, 88), line: 0.01, dark: false });
      if (slide) k.detail(() => f.frame(h, d + 0.02, 0.08, 0.07, plainOne ? L(rgb(60, 54, 54)) : L(rgb(224, 226, 226)), { u: [(h.u0 + h.u1) / 2] }));
      if (plainOne) return;
      const c = (h.u0 + h.u1) / 2, r = (h.u1 - h.u0) / 2 - 0.12, sy = h.y1 + 0.12, n = 16;
      // the box round it: dark wood, gold on the cheeks
      f.box('metal', h.u0 - 0.13, h.u0, h.y0 - 0.1, h.y1 + 0.04, 0, 0.24, L(gold));
      f.box('metal', h.u1, h.u1 + 0.13, h.y0 - 0.1, h.y1 + 0.04, 0, 0.24, L(gold));
      f.box('metal', h.u0 - 0.17, h.u1 + 0.17, h.y0 - 0.16, h.y0, 0, 0.27, wood, true);
      f.box('metal', h.u0 - 0.36, h.u1 + 0.36, h.y1 + 0.03, h.y1 + 0.13, 0, 0.34, L(shade(gold, 0.92)), true);
      f.box('metal', h.u0 - 0.38, h.u1 + 0.38, h.y1 - 0.01, h.y1 + 0.03, 0, 0.36, wood, true);
      const P = (t: number, q: number, e: number) => f.at(c + Math.cos(t) * q, sy + Math.sin(t) * q, e);
      for (let j = 0; j < n; j++) {
        const a = (Math.PI * j) / n, b = (Math.PI * (j + 1)) / n;
        k.tri('conc', f.at(c, sy, 0.2), P(a, r, 0.2), P(b, r, 0.2), L(gold));
        k.quad('metal', P(b, r + 0.04, 0), P(b, r + 0.04, 0.23), P(a, r + 0.04, 0.23), P(a, r + 0.04, 0), wood);
        k.quad('metal', P(a, r, 0.23), P(a, r + 0.04, 0.23), P(b, r + 0.04, 0.23), P(b, r, 0.23), wood);
      }
      k.detail(() => {
        // a little lantern in the middle of the moon
        f.box('metal', c - 0.05, c + 0.05, sy + r * 0.34, sy + r * 0.62, 0.2, 0.36, L(BLACK));
        f.box('metal', c - 0.1, c + 0.1, sy + r * 0.62, sy + r * 0.66, 0.2, 0.4, L(BLACK));
        f.box('lamp', c - 0.035, c + 0.035, sy + r * 0.37, sy + r * 0.56, 0.36, 0.37, L(rgb(255, 226, 170)));
        if (i < box.length + plain.length && ledge.includes(i)) {
          f.box('metal', c - 0.62, c + 0.62, 6.52, 6.86, 0.02, 0.42, wood, true);
          for (let u = -0.5; u < 0.55; u += 0.2) f.box('metal', c + u - 0.02, c + u + 0.02, 6.86, 7.0, 0.36, 0.4, wood);
        }
      });
    });
    // the black shop front: books to the ceiling behind the first floor's glass
    const sh: Hole[] = shop.map(([a, b, y]) => ({ u0: a * s, u1: b * s, y0: y, y1: 5.52 }));
    f.wall('metal', 0, f.len, 2.7, 6.45, sh, BK, 0.06);
    f.box('metal', 0, f.len, 6.4, 6.5, -0.1, 0.14, L(BLACK), true);
    f.box('metal', 0, f.len, 5.62, 5.68, 0.06, 0.12, L(BLACK));
    for (const h of sh) {
      f.reveal('metal', h, 0.14, L(BLACK), 0.06);
      fitOut(k, f, h.u0, h.u1, h.y0, h.y1, -0.08, ['books'], 5 + Math.round(h.u0));
      k.detail(() => f.frame(h, -0.04, 0.05, 0.05, L(rgb(150, 150, 148))));
    }
    f.sign(sign, su * s, 6.1, 0.44, 0.14);
    // the ground floor open to the street under a brown awning, stalls of books before it
    f.rect('metal', 0, aw[0] * s, -0.5, 2.7, 0.03, BK);
    f.rect('metal', aw[1] * s, f.len, -0.5, 2.7, 0.03, BK);
    fitOut(k, f, aw[0] * s, aw[1] * s, 0.05, 2.7, -0.5, ['books'], 9 + side);
    f.box('conc', aw[0] * s, aw[1] * s, -0.5, 0.05, -0.55, 0, L(rgb(120, 116, 112)), true);
    const a0 = aw[0] * s, a1 = aw[1] * s, br = rgb(96, 74, 70);
    k.quad('metal', f.at(a0, 2.38, 1.15), f.at(a1, 2.38, 1.15), f.at(a1, 2.84, 0.07), f.at(a0, 2.84, 0.07), L(br));
    k.quad('metal', f.at(a1, 2.38, 1.15), f.at(a0, 2.38, 1.15), f.at(a0, 2.84, 0.07), f.at(a1, 2.84, 0.07), L(shade(br, 0.5)));
    k.quad('metal', f.at(a0, 2.18, 1.16), f.at(a1, 2.18, 1.16), f.at(a1, 2.4, 1.15), f.at(a0, 2.4, 1.15), L(br));
    k.detail(() => {
      const rnd = rng(17 + side), cols = [rgb(226, 222, 212), rgb(206, 196, 176), rgb(150, 168, 186), rgb(176, 92, 80), rgb(108, 132, 116), rgb(222, 198, 130), rgb(88, 96, 116)];
      for (let u = a0 + 0.3; u < a1 - 1.1; u += 1.18) {
        if (side === 1 && u > 3 && u < 4.4) continue; // (the way in)
        f.box('metal', u, u + 1.05, 0, 0.42, 0.12, 0.82, L(rgb(120, 96, 74)));
        for (let x = 0; x < 4; x++)
          for (let z = 0; z < 2; z++) {
            const h = 0.12 + rnd() * 0.42, col = cols[Math.floor(rnd() * cols.length)];
            f.box('metal', u + 0.03 + x * 0.255, u + 0.25 + x * 0.255, 0.42, 0.42 + h, 0.16 + z * 0.33, 0.45 + z * 0.33, L(col, 0, 0.03));
          }
      }
      // price lists beside the window
      const pu = side ? [7.55, 8.6] : [0.02, 0.86], py = side ? [2.75, 3.95] : [3.69, 4.89];
      f.box('metal', pu[0] * s, pu[1] * s, py[0], py[1], 0.06, 0.09, L(rgb(220, 228, 234)));
      for (let r = 0; r < 4; r++) for (let x = 0; x < 3; x++) f.box('metal', (pu[0] + 0.08 + x * 0.25) * s, (pu[0] + 0.24 + x * 0.25) * s, py[1] - 0.22 - r * 0.27, py[1] - 0.12 - r * 0.27, 0.09, 0.094, L(x % 2 ? rgb(196, 70, 64) : rgb(70, 88, 130)));
    });
  });
  k.roof('brick', ring, H, 0.7, 0.22, R);
  k.detail(() => {
    k.box('conc', 513.4, H - 0.7, 50.4, 1.3, 1.9, 1.1, 0.4, L(rgb(196, 186, 176)));
    k.tube('metal', 514.6, 48.4, 0.02, H - 0.7, H + 1.1, L(rgb(120, 120, 120)), 5);
  });
}

/**
 * 와우산로18길 34: one sheet of concrete that rises from the street and bends back to a ridge along the far
 * side, its corner lifted off a glass hall; a plumb wall beside it with wavering grooves. Every corner was
 * found in space from two photographs (tools/photo/leaning.py) and written here as measured, then drawn 1.1
 * times as large: the map's outline gives a door of 1.8 m and a height of 19.8 m, its register 22.6 m.
 */
export function leaningSpa(k: Kit) {
  const Q = (x: number, y: number, z: number): V3 => [-130.5 + (x + 130.5) * 1.1, y * 1.1, 618 + (z - 618) * 1.1], q2 = (x: number, z: number): V2 => [Q(x, 0, z)[0], Q(x, 0, z)[2]];
  const C = L(rgb(150, 151, 150)), D = L(rgb(108, 109, 108)), G = L(rgb(44, 45, 46));
  // the sheet: z over (x, height), a surface through eighteen measured points (0.1 m off at the most)
  const sheet = (x: number, y: number) => {
    const u = (x + 130) / 6, v = (y - 10) / 9;
    return 617.856 + 0.311 * u + 4.747 * v - 0.798 * u * v - 0.445 * v * v - 0.295 * u * u + 0.482 * u * v * v + 0.235 * v * v * v;
  };
  const along = (t: [number, number][], y: number) => {
    let i = 0;
    while (i + 2 < t.length && y > t[i + 1][0]) i++;
    const [a, b] = [t[i], t[i + 1]], s = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
    return a[1] + (b[1] - a[1]) * s;
  };
  // its edges at each height: over the opening, up the plumb wall (waving in at 8 m), along the ridge
  const westT: [number, number][] = [[-0.6, -128.8], [1.2, -128.8], [2.2, -129.7], [3.0, -132], [3.6, -133.6], [4.2, -135.3], [4.6, -136.4], [4.77, -136.84], [5.6, -136.75], [6.7, -136.2], [7.7, -135.7], [8.25, -135.7], [9, -135.85], [10.05, -136.2], [11.1, -136.4], [12.4, -136.7], [14, -136.8], [18.06, -136.9]];
  const ridge: [number, number][] = [[18.06, -136], [18.18, -135.1], [18.53, -132.8], [19, -129.2], [19.47, -125.5], [19.75, -122.7]];
  const west = (y: number) => (y > 18.06 ? along(ridge, y) : along(westT, y)), east = (y: number) => along([[-0.6, -124.95], [0.86, -124.79], [5.84, -123.55], [11.3, -123.2], [19.75, -122.7]], y);
  const holes: V2[][] = [
    [[-125.23, 14.99], [-125.17, 18.73], [-130.87, 17.94], [-131.05, 15.14]],
    [[-126.96, 11.09], [-126.7, 12.93], [-129.21, 12.98], [-129.47, 11.12]],
    [[-130.35, 7.94], [-129.75, 9.8], [-132.35, 9.72], [-132.85, 7.97]],
    [[-125.23, 8.53], [-125.16, 9.36], [-126.18, 9.38], [-126.32, 8.51]],
    [[-128.62, 4.92], [-128.76, 5.83], [-130.14, 5.85], [-129.95, 4.74]],
    [[-123.78, 5.83], [-123.76, 6.29], [-124.12, 6.31], [-124.17, 5.82]],
    [[-135.31, 15.26], [-135.44, 15.58], [-135.85, 15.63], [-135.79, 15.31]],
  ];
  const sN = (x: number, y: number, h = 0.05): V3 => {
    const zx = (sheet(x + h, y) - sheet(x - h, y)) / (2 * h), zy = (sheet(x, y + h) - sheet(x, y - h)) / (2 * h), l = Math.hypot(zx, zy, 1);
    return [zx / l, zy / l, -1 / l];
  };
  const P = (x: number, y: number, back = 0): V3 => {
    const n = sN(x, y);
    return Q(x - n[0] * back, y - n[1] * back, sheet(x, y) - n[2] * back);
  };
  // drawn in level rows broken at every corner of an opening, so that their edges come out clean
  const cuts = [...new Set([-0.6, ...westT.map((t) => t[0]), ...ridge.map((t) => t[0]), ...holes.flat().map((p) => p[1]), ...Array.from({ length: 56 }, (_, i) => 0.3 + i * 0.35)])].filter((y) => y <= 19.75).sort((a, b) => a - b);
  const span = (h: V2[], y: number): [number, number] => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 4; i++) {
      const a = h[i], b = h[(i + 1) % 4];
      if ((a[1] <= y && b[1] >= y) || (b[1] <= y && a[1] >= y)) {
        const x = Math.abs(a[1] - b[1]) < 1e-6 ? a[0] : a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
        (lo = Math.min(lo, x)), (hi = Math.max(hi, x));
      }
    }
    return [lo, hi];
  };
  const put = (a: V2, b: V2, c: V2, d: V2) => {
    const uv = (p: V2): V2 => [p[0] * 1.1, p[1] * 1.25];
    k.tri('conc', P(...a), P(...c), P(...b), C, [uv(a), uv(c), uv(b)], [sN(...a), sN(...c), sN(...b)]);
    k.tri('conc', P(...a), P(...d), P(...c), C, [uv(a), uv(d), uv(c)], [sN(...a), sN(...d), sN(...c)]);
  };
  for (let i = 0; i + 1 < cuts.length; i++) {
    const y0 = cuts[i], y1 = cuts[i + 1], e = 1e-5;
    if (y1 - y0 < 1e-3) continue;
    const ym = (y0 + y1) / 2, act = holes.filter((h) => Math.min(...h.map((p) => p[1])) < ym && Math.max(...h.map((p) => p[1])) > ym).sort((a, b) => a[2][0] - b[2][0]);
    const edges: [number, number][] = [[west(y0 + e), west(y1 - e)]];
    for (const h of act) {
      const a = span(h, y0 + e), b = span(h, y1 - e);
      edges.push([a[0], b[0]], [a[1], b[1]]);
    }
    edges.push([east(y0), east(y1)]);
    for (let j = 0; j < edges.length; j += 2) {
      const [a, b] = [edges[j], edges[j + 1]], n = Math.max(1, Math.round((b[0] - a[0]) / 0.7));
      for (let m = 0; m < n; m++) {
        const x = (r: number, t: number) => a[r] + ((b[r] - a[r]) * t) / n;
        put([x(0, m), y0], [x(0, m + 1), y0], [x(1, m + 1), y1], [x(1, m), y1]);
      }
    }
  }
  // the little horn where the plumb wall runs past the ridge
  k.tri('conc', P(-136.9, 18.06), P(-136.95, 18.3), P(-136, 18.06), C);
  // openings: cheeks 0.35 m deep, dark frames, glass; the big one is a roof terrace open to the sky
  holes.forEach((h, i) => {
    const o = h.map((p) => P(...p)), b = h.map((p) => P(p[0], p[1], i ? 0.32 : 0.45));
    for (let j = 0; j < 4; j++) {
      const m = (j + 1) % 4;
      k.quad('conc', o[j], o[m], b[m], b[j], D);
      k.quad('conc', o[m], o[j], b[j], b[m], D);
    }
    if (i === 0) return;
    const gl: Look = { col: i === 2 ? rgb(116, 88, 66) : rgb(150, 172, 184), aux: [-0.02, 0.02, 1] };
    k.quad('glass', b[0], b[3], b[2], b[1], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.quad('glass', b[3], b[0], b[1], b[2], gl, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    k.detail(() => {
      for (let j = 0; j < 4; j++) k.bar('metal', b[j], b[(j + 1) % 4], 0.07, 0.07, G);
    });
  });
  // the glass box standing out of the third one: plumb in front, level on top
  {
    const [a, , , d] = holes[2], y0 = 7.94, y1 = 9.76, zf = sheet(-131.5, 7.94) - 0.12, z1 = sheet(-131, 9.76), xa = a[0], xb = d[0] + 0.1;
    const v = [Q(xa, y0, zf), Q(xb, y0, zf), Q(xb, y1, zf), Q(xa, y1, zf), Q(xa, y1, z1), Q(xb, y1, z1)], g = { col: [1, 1, 1] as RGB, aux: [0.16, 1.1, 0] as V3 };
    k.quad('pane', v[0], v[1], v[2], v[3], g);
    k.quad('pane', v[3], v[2], v[5], v[4], g);
    k.tri('pane', v[1], v[5], v[2], g);
    k.tri('pane', v[4], v[0], v[3], g);
    k.detail(() => {
      for (const [p, r] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [2, 5], [4, 5], [1, 5], [0, 4]]) k.bar('metal', v[p], v[r], 0.08, 0.08, G);
    });
  }
  // the plumb wall: from the far corner to the sheet's edge, or to the opening's below it
  const wx = -136.92, sz = 622.6, openT: [number, number][] = [[0, 1.45], [1.85, 3.95], [3.5, 6.4], [4.62, 7.95], [4.77, 8.66]];
  const uE = (y: number) => (y < 4.77 ? along(openT, Math.max(0, y)) + 0.48 : sz - sheet(west(Math.min(y, 18.06)), Math.min(y, 18.06)));
  // near its edge it swings in and out with the sheet
  const bulge = (y: number) => {
    if (y < 4.77) return 0.35 * Math.sin(Math.min(1, Math.max(0, y) / 4.77) * Math.PI);
    return west(Math.min(y, 18.06)) - wx;
  };
  const W = (u: number, y: number, d = 0): V3 => {
    const e = uE(y), t = Math.max(0, 1 - (e - u) / 3.1), w = t * t * (3 - 2 * t);
    return Q(wx + bulge(y) * w - d, y, sz - u);
  };
  const wN = (u: number, y: number): V3 => {
    const q = 0.12, a = W(u - q, y), b = W(u + q, y), c = W(u, y - q), d = W(u, y + q), v: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const n: V3 = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]], l = Math.hypot(...n) || 1, g = n[0] > 0 ? -1 : 1;
    return [(n[0] / l) * g, (n[1] / l) * g, (n[2] / l) * g];
  };
  const rowsW = [...new Set([-0.6, 0, ...openT.map((t) => t[0]), ...westT.map((t) => t[0]).filter((y) => y > 4.77), 10.25, 11.04, 18.3, ...Array.from({ length: 60 }, (_, i) => i * 0.3)])].sort((a, b) => a - b);
  for (let i = 0; i + 1 < rowsW.length; i++) {
    const y0 = rowsW[i], y1 = rowsW[i + 1], n = 20, win = y0 >= 10.24 && y1 <= 11.05 ? 1.4 : 0;
    for (let j = 0; j < n; j++) {
      const at = (y: number, t: number) => win + (uE(y) - win) * t, a = at(y0, j / n), b = at(y0, (j + 1) / n), c = at(y1, (j + 1) / n), d = at(y1, j / n);
      const A = W(a, y0), B = W(b, y0), Cc = W(c, y1), Dd = W(d, y1), na = wN(a, y0), nb = wN(b, y0), nc = wN(c, y1), nd = wN(d, y1);
      k.tri('conc', B, A, Dd, C, [[b, y0], [a, y0], [d, y1]], [nb, na, nd]);
      k.tri('conc', B, Dd, Cc, C, [[b, y0], [d, y1], [c, y1]], [nb, nd, nc]);
    }
  }
  k.detail(() => {
    // grooves, longer and shorter, following the swell
    const r = rng(34), endT: [number, number][] = [[2.2, 4.2], [2.5, 3.4], [3.1, 2.8], [3.6, 3], [4.5, 3.8], [5.2, 2.2], [6, 2.8], [6.6, 2.1], [6.9, 1.3], [7.4, 3.1], [7.9, 3.6], [8.9, 3.4], [9.6, 4.3], [10.3, 5]];
    for (let i = 0; i < 31; i++) {
      const y = 2.2 + i * 0.27, e = uE(y) - (y < 4.77 ? 0.2 : 0.02), s = Math.min(e - 0.4, along(endT, y) + (r() - 0.5) * 1.1), n = Math.max(3, Math.round((e - s) / 0.16));
      const w = (u: number) => y - 0.16 * Math.sin(((e - u) / Math.max(1.5, e - s)) * Math.PI * 1.15 + 0.2);
      for (let j = 0; j < n; j++) {
        const a = s + ((e - s) * j) / n, b = s + ((e - s) * (j + 1)) / n;
        k.quad('metal', W(b, w(b) - 0.035, 0.035), W(a, w(a) - 0.035, 0.035), W(a, w(a) + 0.035, 0.035), W(b, w(b) + 0.035, 0.035), L(rgb(38, 39, 40)));
      }
    }
  });
  // a window that turns the far corner
  k.quad('glass', W(1.4, 10.25, -0.15), W(0, 10.25, -0.15), W(0, 11.04, -0.15), W(1.4, 11.04, -0.15), { col: rgb(176, 196, 206), aux: [-0.02, 0.02, 1] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  k.quad('conc', W(1.4, 10.25, -0.3), W(0, 10.25, -0.3), W(0, 10.25), W(1.4, 10.25), D);
  // the opening's rim, a band of brown metal
  const rim = L(rgb(96, 84, 72)), low: V3[] = [], lowI: V3[] = [];
  for (const y of [0, 1.2, 2.2, 3.0, 3.6, 4.2, 4.6, 4.77]) low.push(P(west(y), y, -0.02)), lowI.push(P(west(y), y, 0.5));
  for (const y of [4.7, 4.62, 3.5, 2.7, 1.85, 0.9, 0]) low.push(W(uE(y), y, 0.02)), lowI.push(W(uE(y), y, -0.45));
  for (let i = 0; i + 1 < low.length; i++) {
    k.quad('metal', low[i], low[i + 1], lowI[i + 1], lowI[i], rim);
    k.quad('metal', low[i + 1], low[i], lowI[i], lowI[i + 1], rim);
    k.bar('metal', low[i], low[i + 1], 0.12, 0.07, rim);
  }
  // the far side and the east one, plumb; a terrace at 15 m behind the big opening
  const both = (a: V3, b: V3, c: V3, d: V3, l = C) => (k.quad('conc', a, b, c, d, l), k.quad('conc', b, a, d, c, l));
  const top = (x: number) => {
    for (let i = 0; i + 1 < ridge.length; i++) if (x <= ridge[i + 1][1]) return ridge[i][0] + ((ridge[i + 1][0] - ridge[i][0]) * (x - ridge[i][1])) / (ridge[i + 1][1] - ridge[i][1]);
    return 19.75;
  };
  const xs = [wx, -136, -134, -132.8, -131, -129.2, -127.2, -125.2, -123.9, -122.7], tf = 14.9;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], ta = Math.max(18.06, top(a)), tb = Math.max(18.06, top(b)), open = a >= -131.01 && b <= -125.1;
    both(Q(b, -0.6, sz), Q(a, -0.6, sz), Q(a, open ? tf : ta, sz), Q(b, open ? tf : tb, sz));
    if (open) both(Q(b, tb - 1.0, sz), Q(a, ta - 1.0, sz), Q(a, ta, sz), Q(b, tb, sz));
    both(Q(a, ta, sheet(a, ta)), Q(b, tb, sheet(b, tb)), Q(b, tb, sz), Q(a, ta, sz));
    if (open) both(Q(a, ta - 1.0, sheet(a, ta - 1) + 0.3), Q(b, tb - 1.0, sheet(b, tb - 1) + 0.3), Q(b, tb - 1.0, sz), Q(a, ta - 1.0, sz), D);
  }
  both(Q(-125.2, tf, sheet(-125.2, tf) + 0.2), Q(-131, tf, sheet(-131, tf) + 0.2), Q(-131, tf, sz), Q(-125.2, tf, sz), L(rgb(134, 132, 126)));
  for (const x of [-125.2, -131.03]) both(Q(x, tf, sheet(x, tf) + 0.1), Q(x, tf, sz), Q(x, top(x), sz), Q(x, top(x), sheet(x, top(x)) + 0.1));
  for (let i = 0; i < 24; i++) {
    const y0 = -0.6 + (i * 20.35) / 24, y1 = -0.6 + ((i + 1) * 20.35) / 24, a = Q(east(y0), y0, sheet(east(y0), y0)), b = Q(east(y1), y1, sheet(east(y1), y1));
    both(Q(-122.7, y0, sz), a, b, Q(-122.7, y1, sz));
  }
  // the hall: glass set back from both edges, a beam of timber, a room above it in the corner's peak
  const hn = new Face(k, q2(-128.9, 614.55), q2(-135.7, 614.55)), hw = new Face(k, q2(-136.25, 615.1), q2(-136.25, 620.7)), hc = new Face(k, q2(-135.7, 614.55), q2(-136.25, 615.1)), y1 = 3.32, fl = 0.16;
  fitOut(k, hn, 0, hn.len, fl, y1, 0, ['lobby'], 2);
  fitOut(k, hw, 0, hw.len, fl, y1, 0, ['cafe'], 6);
  hc.pane(0, hc.len, fl, y1, 0, 0.1, 1);
  // what closes the hall off behind the low end of the sheet, and over it
  both(Q(-128.86, -0.6, 613.45), Q(-128.86, -0.6, sz), Q(-128.86, 3.6, sz), Q(-128.86, 3.6, 615.2), D);
  both(Q(-128.86, -0.6, 613.45), Q(-128.86, 3.6, 615.2), Q(-128.86, 1.6, 613.5), Q(-128.86, 1.0, 613.42), D);
  k.cap('conc', outward([q2(-128.86, 614.6), q2(-135.8, 614.6), q2(-136.2, 615), q2(-136.4, sz), q2(-128.86, sz)]), y1 + 0.02, L(rgb(150, 146, 138)), true);
  const un = new Face(k, q2(-133.4, 615.4), q2(-136.2, 615.4)), uw = new Face(k, q2(-136.3, 615.2), q2(-136.3, 617.2));
  fitOut(k, un, 0, un.len, 3.95, 5.5, 0, ['cafe'], 3);
  fitOut(k, uw, 0, uw.len, 3.95, 5.2, 0, ['cafe'], 4);
  const T = L(rgb(136, 82, 52), 0.3, 0);
  const bm = [q2(-132.4, 613.95), q2(-136.5, 613.95), q2(-136.6, 614.3), q2(-136.6, 617.1)];
  for (let i = 0; i < 3; i++) {
    const f = new Face(k, bm[i], bm[i + 1]);
    f.rect('metal', 0, f.len, 3.36, 3.92, 0, T);
  }
  k.cap('metal', outward([bm[0], bm[1], bm[2], bm[3], q2(-134, 617.1), q2(-132.4, 615)]), 3.36, T, true);
  k.cap('metal', outward([bm[0], bm[1], bm[2], bm[3], q2(-134, 617.1), q2(-132.4, 615)]), 3.93, T);
  k.detail(() => {
    for (const u of [1.1, 2.6, 4.1, 5.4, 6.6]) hn.box('metal', u - 0.025, u + 0.025, fl, y1, 0, 0.06, G);
    for (const u of [0.05, 1.2, 2.3, 3.45, 4.6]) hw.box('metal', u - 0.025, u + 0.025, fl, y1, 0, 0.06, G);
    hw.frame({ u0: 2.32, u1: 3.4, y0: fl, y1: 2.45 }, 0.02, 0.07, 0.07, G);
    hw.box('metal', 3.2, 3.24, 1.0, 1.45, 0.07, 0.12, L(rgb(150, 150, 148)));
    hn.box('metal', 0, hn.len, fl, fl + 0.06, 0, 0.06, G);
    // the round window in the hall's far wall
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12, b = ((i + 1) * Math.PI) / 12, c = 4.7, z = -3.4;
      k.tri('inn', hn.at(c, 1.65, z), hn.at(c + Math.cos(a) * 0.95, 1.65 + Math.sin(a) * 0.95, z), hn.at(c + Math.cos(b) * 0.95, 1.65 + Math.sin(b) * 0.95, z), { col: i < 12 ? rgb(150, 132, 106) : rgb(92, 70, 52), aux: [2, 0, 0] });
    }
  });
  // the pier of concrete between the two glazed sides and the block with the fire plug
  k.box('conc', q2(-136.0, 0)[0], fl, q2(0, 614.85)[1], 0.3, y1 - fl, 0.3, 0.6, L(rgb(134, 142, 140)));
  const hb = q2(-137.05, 616.2);
  k.box('conc', hb[0], -0.2, hb[1], 0.32, 0.86, 0.36, 0, L(rgb(150, 152, 150)));
  k.detail(() => k.box('metal', hb[0] - 0.33, 0.42, hb[1], 0.02, 0.14, 0.07, 0, L(rgb(184, 40, 38))));
  // a smooth floor out to the kerb, black rails along the higher pavement
  k.cap('conc', outward([q2(-128.4, 613.2), q2(-134.6, 611.9), q2(-138.6, 612.6), q2(-138.1, 621.2), q2(-136.6, 621.2), q2(-129, 616)]), fl - 0.02, L(rgb(142, 132, 120), 0.8, 1.6));
  k.ring('conc', outward([q2(-128.4, 613.2), q2(-134.6, 611.9), q2(-138.6, 612.6), q2(-138.1, 621.2), q2(-136.6, 621.2), q2(-129, 616)]), -0.6, fl - 0.02, L(rgb(150, 148, 142)));
  k.detail(() => {
    const f = new Face(k, q2(-126.6, 612.5), q2(-134.4, 611.6)), n = Math.round(f.len / 1.5);
    for (let i = 0; i <= n; i++) k.bar('metal', f.at((f.len * i) / n, -0.1), f.at((f.len * i) / n, 1.12), 0.05, 0.05, L(BLACK));
    for (const y of [0.35, 0.72, 1.12]) k.bar('metal', f.at(0, y), f.at(f.len, y), 0.04, 0.04, L(BLACK));
    const p = q2(-125, 622.4);
    k.tube('metal', p[0], p[1], 0.035, 21, 24.6, L(rgb(170, 170, 168)), 6);
    for (const x of [-132.6, -133.1, -134]) {
      const t = Q(x, top(x), sheet(x, top(x)) + 0.1);
      k.box('metal', t[0], t[1], t[2], 0.05, 0.22, 0.05, 0, L(rgb(52, 52, 54)));
    }
  });
}
