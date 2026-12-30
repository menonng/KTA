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
