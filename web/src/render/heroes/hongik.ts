// The buildings on the way from the station to the university and round it, one by one after
// photographs of them (docs/implementation-plan.md (136); looked at only, never used as images).
import * as THREE from 'three';
import { landOf } from './hongdae/land';
import { fitOut } from './trades';
import { Face, inset, Kit, outward, rgb, rng, shade, type Hole, type Look, type RGB, type V2, type V3 } from './kit';
import { plant } from './station';
import { aBoard, cables, camera, coffee, cone, doors, drain, flat, gas, meters, outTable, put, roofUnit, seatIn, tub } from './hongdae/parts';
import { ball, disc, I, room } from './indoors';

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
  const c = rgb(172, 112, 100), P = L(c, 3, 0), in_ = shade(c, 0.86), OUT = 1.25, H = 9.7, deck = 9.3, WOOD: Look = { col: rgb(116, 74, 60) };
  const body = inset(ring, OUT), g = -0.5;
  // (its foot goes down the slope of 홍익로 in the same render as its walls)
  k.ring('conc', inset(ring, OUT - 0.42), -4, 0.04, P);
  k.cap('conc', inset(ring, OUT - 0.42), 0.04, P);
  const south = (f: Face) => f.n[1] > 0.6, land = landOf('coralBank');
  for (const f of k.faces(body)) {
    // glazed: the front, the cut corners and the side on 홍익로
    const front = f.n[0] > 0.2 && south(f) && f.len > 8, side = f.n[0] < -0.6 && f.n[1] > 0.5, cut = f.len < 3.4 && (south(f) || f.n[0] < -0.9);
    if (!front && !side && !cut) {
      f.rect('conc', 0, f.len, 0, 7.9, 0, P);
      // towards the neighbours: a door for goods, louvres, pipes, meters, the machines in a row
      drain(f, 0.4, 0, 7.8, 0, rgb(132, 88, 80)), camera(f, f.len * 0.5, 4.4);
      if (f.len > 9) { meters(f, 1.4, 1.2, 5), gas(f, 4, 1, 3.6), cables(f, 1, f.len - 1, 3.9, 0, 3, 4), k.detail(() => { for (let q = 0; q < 4; q++) roofUnit(f, f.len - 7 + q * 1.3, 0, 0.1); f.box('metal', 5, 6.1, 0, 2.15, 0, 0.05, L(rgb(120, 82, 74))), f.box('metal', 5.9, 5.95, 0.95, 1.15, 0.05, 0.12, L(rgb(150, 152, 152))), f.box('metal', 7, 9.2, 4.8, 6.4, 0, 0.1, L(rgb(118, 80, 72), 0, 0.14)); }); }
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
        fitOut(k, f, a + 0.08, b - 0.08, lo.y0, 3.76, g, ['beauty'], Math.round(a) + 3, rgb(196, 142, 128));
        if (door) doors(f, a + 0.2, b - 0.2, 0.04, 2.46, g + 0.02, L(DARK)); else f.box('conc', a, b, 0, 0.4, g - 0.1, g + 0.12, P);
      }
      fitOut(k, f, a + 0.08, b - 0.08, 5.3, 7.3, g, ['beauty', 'cafe'], Math.round(a), rgb(196, 142, 128));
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
    // spots let into the brow over every pier, their light down the coral; the barrier of straps along the shop's queue
    for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.3, Math.max(0.3, i * w)); f.wash(u - 0.5, u + 0.5, 7.8, 4.6, 0.17, rgb(104, 66, 54)), k.detail(() => disc(k, f.at(u, 7.79, 0.55), 0.08, I(rgb(255, 232, 210), 0, 3), 10)); }
    if (front || side) k.detail(() => { for (let u = 0.8; u < f.len - 1; u += 1.9) { const q = f.xz(u, 1.0), y = land(...q); k.tube('metal', q[0], q[1], 0.16, y, y + 0.03, L(BLACK), 12), k.tube('metal', q[0], q[1], 0.028, y, y + 0.95, L(BLACK), 8); if (u + 1.9 < f.len - 1 && Math.round(u / 1.9) % 4 !== 2) k.bar('metal', f.at(u, y + 0.865, 1), f.at(u + 1.9, land(...f.xz(u + 1.9, 1)) + 0.865, 1), 0.02, 0.05, L(rgb(36, 34, 36))); } });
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
    // (the brow is of sheets a bay long: their joints, a bead along its lower edge)
    k.detail(() => { const b = new Face(k, R[i], R[j]), n = Math.max(1, Math.round(b.len / 3)); for (let m = 1; m < n; m++) b.box('metal', (m * b.len) / n - 0.012, (m * b.len) / n + 0.012, 8.6, H, 0, 0.006, L(rgb(92, 58, 52))); b.box('metal', 0, b.len, 8.57, 8.63, -0.02, 0.02, L(rgb(132, 84, 76))); });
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
    s.box('conc', 1.5, 5.6, deck, deck + 0.75, -4.6, -3.8, L(rgb(168, 166, 160)));
    // the roof garden: tables out on the boards, chairs, tubs, a string of lamps to the top storey
    for (const [u, d] of [[3, -7.6], [6.2, -2.6], [9.6, -3.4], [13.4, -3], [17, -3.2], [20.4, -2.8]]) outTable(s, u, d, deck, 4, rgb(166, 164, 158), rgb(150, 148, 144), u);
    for (const [u, d] of [[1, -6], [8, -1.8], [15.3, -1.8], [22.6, -2], [24, -5.2]]) tub(k, s.xz(u, d)[0], deck, s.xz(u, d)[1], 0.34, 300 + Math.round(u), rgb(150, 96, 86), 0.5);
    for (const q of [3, 11, 19]) for (let i = 0; i < 9; i++) { const t = i / 8, y = H + 2.9 + (TOP - H - 2.9) * t - 4 * t * (1 - t) * 0.5, p = s.at(q, y, -0.6 - t * 9.8); ball(k, 'lamp', p, 0.045, L(rgb(255, 226, 180)), 6); if (i) { const u = (i - 1) / 8, a = s.at(q, H + 2.9 + (TOP - H - 2.9) * u - 4 * u * (1 - u) * 0.5, -0.6 - u * 9.8); k.bar('metal', a, p, 0.014, 0.014, L(BLACK)); } }
    for (const f of k.faces(inset(pent, 0.1))) if (f.len > 10 && f.n[1] > 0) f.pane(8, f.len - 0.4, TOP + 0.35, TOP + 1.2, 0, 0.03, 0.5);
    // banners on the brow's edge: one at each side of the corner, then one a bay
    const F = new Face(k, R[R.findIndex((p) => p[0] === -218.79)], [-202.31, 349.63]), A = new Face(k, [-222.3, 354.93], [-218.79, 355.49]);
    const at = [A.xz(0.1, -0.2), ...[0.1, 3.3, 6.4, 9.5].map((u) => F.xz(u, -0.2)), s.xz(18.4, -0.2), s.xz(15.2, -0.2)];
    for (const p of at) {
      k.tube('metal', p[0], p[1], 0.035, H - 0.4, H + 3.0, L(rgb(200, 200, 198)), 6);
      // (they all hang square to the corner)
      const b = new Face(k, p, [p[0] + A.t[0] * 0.6, p[1] + A.t[1] * 0.6]);
      b.box('metal', 0.04, 0.72, H + 0.35, H + 3.0, -0.012, 0.0, L(rgb(168, 62, 62)), true), b.sign('mwo_v', 0.38, H + 1.68, 2.5, 0.008, [0.92, 0.55, 0.55], 0.35), k.bar('metal', b.at(0, H + 3.0, 0), b.at(0.74, H + 3.0, 0), 0.03, 0.03, L(rgb(190, 190, 188)));
    }
  });
}

/** 홍익대 정문: five floors of teal glass, bowed a little, over a gate over thirty metres wide; pale stone piers, a wing in red bands, a tower behind. */
export function gate(k: Kit) {
  // along the front, from the left end as one comes up to it
  const g = new Face(k, [-24.5, 483.1], [-97.9, 557.9]), len = g.len, st = rgb(178, 177, 172), S = L(st, 1.25, 0.85), teal = rgb(92, 142, 146);
  // (measured from a photograph, tools/photo/gate.py: the bar's underside 18.2 m up and its top 37.9, storeys of 3.7 m)
  const p0 = 57, p1 = 95.8, w1 = 51.7, w0 = 32, s1 = 98.5, soffit = 18.2, glass0 = 19.8, fh = 3.7, top = 37.92, deep = 20;
  // (it stands level with the ground before its near wing; the land falls 2 m to the far pier, rises behind)
  const land = landOf('gate'), lay = (u: number, d: number) => land(...g.xz(u, d));
  const at = (u0: number, u1: number, d0: number, d1: number): V2[] => [g.xz(u0, d1), g.xz(u1, d1), g.xz(u1, d0), g.xz(u0, d0)];
  // the far pier, its stair tower higher than the glass
  k.block('stone', at(p1, len, -deep, 0), -4.5, soffit + 2, S);
  k.block('stone', at(95.2, 101.2, -12, 0.9), -4,  41.3, S);
  k.block('stone', at(101, 103.9, -11, 0.3), -4, 40, S);
  // the near pier with the name down it
  k.block('stone', at(w1, p0, -deep, 0), -1.5, soffit + 2, S);
  // 弘藝大學校: bronze characters one under the other, stood off the stone (the photograph spaces them 1.6 of their height)
  g.letters('univ', w1 + 3.6, 14.9, 0.92, { col: rgb(62, 54, 44), side: rgb(38, 33, 27), d: 0.07, t: 0.09, day: 0, night: 0, down: 1.6, m: 'metal' });
  // the wing: four floors of stone and windows between red bands
  const w = g.part(w0, w1, 0.4), red = L(rgb(142, 84, 74), 1.4, 0.7), bh = 3.88, b0 = 8.25;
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
  fitOut(k, w, 0, w.len, 0.5, 5.2, -3.2, ['lobby', 'cafe', 'lobby'], 1), w.box('stone', 0, w.len, -0.8, 0.5, -3.3, -3.05, L(rgb(122, 120, 114), 1.2, 0));
  k.quad('metal', w.at(0, 5.2, -3.2), w.at(w.len, 5.2, -3.2), w.at(w.len, 5.2, 0.2), w.at(0, 5.2, 0.2), L(rgb(170, 168, 160)));
  w.rect('stone', 0, w.len, 5.2, b0, 0, S);
  for (let i = 0; i <= 4; i++) {
    const p = w.xz(0.6 + ((w.len - 1.2) * i) / 4, -0.4);
    k.tube('conc', p[0], p[1], 0.5, -0.8, 5.2, L(st));
  }
  k.block('stone', at(w0, w1, -deep, -2.8), 0, b0 + 3 * bh, S);
  k.block('stone', at(w0, w1, -deep, 0.4), b0 + 3 * bh + 0.95, b0 + 3 * bh + 1.2, S, true);
  { // the way in: a curled sheet of dark metal with a pale rim, hung from the wall on red rods; under it a white porch of glass doors with its name in gold
    const u0 = w.len - 5, HW = 5.2, N = 12, y = (x: number) => 4.35 + 1.1 * (Math.abs(x) / HW) ** 2.2, out = (x: number) => 4.6 - 0.9 * (Math.abs(x) / HW) ** 2, Q = (x: number, d: number, h = 0): V3 => w.at(u0 + x, y(x) + h + (d > 1 ? 0 : 0.5), d);
    for (let i = 0; i < N; i++) { const a = -HW + (2 * HW * i) / N, b = -HW + (2 * HW * (i + 1)) / N; k.quad('metal', Q(b, out(b)), Q(a, out(a)), Q(a, 0.2), Q(b, 0.2), L(rgb(96, 94, 92), 1.1, 1.6)), k.quad('metal', Q(a, out(a), 0.16), Q(b, out(b), 0.16), Q(b, 0.2, 0.16), Q(a, 0.2, 0.16), L(rgb(150, 152, 152), 1.1, 1.6)), k.bar('metal', Q(a, out(a), 0.08), Q(b, out(b), 0.08), 0.3, 0.24, L(rgb(182, 184, 184))); }
    for (const x of [-HW, HW]) k.bar('metal', Q(x, out(x), 0.08), Q(x, 0.2, 0.08), 0.24, 0.24, L(rgb(182, 184, 184)));
    k.detail(() => { const rd = L(rgb(132, 40, 46)); for (const x of [-4, -1.4, 1.4, 4]) k.bar('metal', w.at(u0 + x * 0.55, 8.9, 0.25), Q(x, out(x) - 0.5, 0.2), 0.12, 0.12, rd), w.box('metal', u0 + x * 0.55 - 0.16, u0 + x * 0.55 + 0.16, 8.7, 9.1, 0.2, 0.32, rd, true); for (const x of [-3, -1, 1, 3]) disc(k, Q(x, 2.6, -0.02), 0.11, I(rgb(255, 244, 224), 0, 2.4), 10); });
    const a = u0 - 3.7, b = u0 + 3.7, d = 1.2, wh = L(rgb(178, 179, 176), 1.5, 0);
    w.box('metal', a, b, 2.75, 3.85, -0.6, d, wh, true); for (const q of [a, b - 0.32]) w.box('metal', q, q + 0.32, -0.8, 2.75, -0.6, d, wh, true);
    // (its paving comes down to the forecourt in a shallow slope)
    { const e = d + 2.4, P = (u: number, y: number, o: number): V3 => w.at(u, y, o), y = Math.min(lay(w0 + a, e), lay(w0 + b, e)) - 0.06, pv = L(rgb(132, 130, 124), 0.6, 0.6); k.quad('stone', P(a, y, e), P(b, y, e), P(b, 0.06, d), P(a, 0.06, d), pv), k.quad('stone', P(a, 0.06, d), P(b, 0.06, d), P(b, 0.06, -0.6), P(a, 0.06, -0.6), pv); for (const [u, s] of [[a, 1], [b, -1]]) s > 0 ? k.tri('stone', P(u, y - 0.4, d), P(u, y, e), P(u, 0.06, d), pv) : k.tri('stone', P(u, y, e), P(u, y - 0.4, d), P(u, 0.06, d), pv); }
    fitOut(k, w, a + 0.32, b - 0.32, 0.06, 2.75, d - 0.1, ['lobby'], 4);
    k.detail(() => { for (const q of [a + 1.1, a + 3.1, a + 4.3, a + 6.3]) w.box('metal', q - 0.05, q + 0.05, 0.06, 2.75, d - 0.12, d, wh); w.letters('hongye', u0, 3.0, 0.62, { col: rgb(176, 142, 66), side: rgb(98, 76, 32), d: d + 0.02, t: 0.1, day: 0.06, night: 0.7, track: 0.12 });
      w.box('metal', a - 1.1, a - 0.35, 1.0, 1.75, 0.3, 0.36, L(rgb(70, 92, 116))), w.box('metal', b + 0.5, b + 1.3, 0.2, 2.1, 0.5, 0.6, L(rgb(120, 124, 126)), true), w.pic('film2', b + 0.55, b + 1.25, 0.9, 2.05, 0.605, 0.2, 0, 'sign'); });
    doors(w, a + 1.15, a + 3.05, 0.06, 2.55, d - 0.08, wh), doors(w, a + 4.35, a + 6.25, 0.06, 2.55, d - 0.08, wh), camera(w, a + 0.2, 3.55, d);
    w.wash(a - 0.4, b + 0.4, 3.9, 1.0, d + 0.02, rgb(70, 62, 48));
  }
  // red pines on both sides of it, in beds edged with stone, hedges at their feet; the college's stone by the far bed
  for (const [a, b, n, sd] of [[24, 41.5, 9, 1], [97.5, 105, 6, 30]] as const) {
    // (in lengths, each level a little over the land at its high end)
    const m = Math.round((b - a) / 2.9), s = (b - a) / m, bed = (u: number) => { const i = Math.max(0, Math.min(m - 1, Math.floor((u - a) / s))), p = a + i * s; return Math.max(lay(p, 1.3), lay(p + s, 1.3)) + 0.3; };
    for (let i = 0; i < m; i++) { const p = a + i * s, y = bed(p + 0.1); g.box('stone', p, p + s, Math.min(lay(p, 3.9), lay(p + s, 3.9)) - 0.5, y, 1.3, 3.9, L(rgb(122, 118, 110), 0.9, 0), true), k.cap('conc', outward([g.xz(p + 0.08, 1.45), g.xz(p + s - 0.08, 1.45), g.xz(p + s - 0.08, 3.75), g.xz(p + 0.08, 3.75)]), y + 0.01, L(rgb(66, 58, 46))); }
    for (let i = 0; i < n; i++) { const u = a + 0.9 + ((b - a - 1.8) * i) / (n - 1), q = g.xz(u, 2.1 + ((i * 7) % 3) * 0.55); const tree = () => k.pine(q[0], bed(u) - 0.07, q[1], 8.5 + ((i * 5) % 4) * 1.3, sd + i); if (i % 2) k.detail(tree); else tree(); }
    k.detail(() => { for (let i = 0; i < (b - a) / 1.15; i++) { const u = a + 0.7 + i * 1.15, q = g.xz(u, 3.2 + (i % 2) * 0.15); k.shrub(q[0], bed(u) - 0.06, q[1], 0.66, 500 + sd * 40 + i); } });
  }
  const ny = lay(100.8, 4.2);
  g.box('stone', 99, 102.6, ny - 0.6, ny + 1.5, 3.95, 4.25, L(rgb(70, 66, 62), 0, 0), true), k.detail(() => g.letters('univ', 100.8, ny + 0.72, 0.42, { col: rgb(170, 140, 78), d: 4.26, t: 0.03, day: 0.05, night: 0.3, track: 0.1, m: 'metal' }));
  // the keeper's hut by the near pier under the bridge, posts along both piers, lamps that climb the stone
  { const h = at(p0 + 1.2, p0 + 3.4, -8.4, -6), hs = k.faces(h), y = lay(p0 + 2.3, -7.2); k.cap('metal', outward(inset(h, -0.35)), y + 2.75, L(rgb(150, 152, 150)), true), k.block('metal', outward(inset(h, -0.35)), y + 2.75, y + 2.95, L(rgb(150, 152, 150)));
    for (const f of hs) f.rect('metal', 0, f.len, y - 0.5, y + 0.95, 0, L(rgb(168, 170, 166), 0.9, 0)), f.glass(0, f.len, y + 0.95, y + 2.45, 0, { nu: 2, nv: 1, col: rgb(104, 128, 134), line: 0.04, use: 3 }), f.rect('metal', 0, f.len, y + 2.45, y + 2.75, 0, L(rgb(168, 170, 166))); }
  k.detail(() => { for (const u of [p0 + 0.7, p1 - 0.7]) for (let i = 0; i < 7; i++) { const q = g.xz(u, -1 - i * 2.8), y = land(...q); k.tube('metal', q[0], q[1], 0.07, y - 0.1, y + 0.9, L(rgb(70, 72, 76)), 10), k.tube('metal', q[0], q[1], 0.073, y + 0.66, y + 0.76, L(rgb(170, 138, 62)), 10); } });
  for (const u of [w1 + 1.2, w1 + 4.2, p1 + 1.6, p1 + 5.4]) g.wash(u - 1.3, u + 1.3, 0.2, 14, 0.03, rgb(74, 62, 44));
  w.wash(0.5, w.len - 0.5, 5.3, 8.2, 0.03, rgb(40, 34, 26));
  // (joints catch the rain: pipes and machines behind the piers, a door in each)
  for (const f of [new Face(k, g.xz(p0, 0), g.xz(p0, -deep)), new Face(k, g.xz(p1, -deep), g.xz(p1, 0))]) { const y = land(...f.xz(8.5, 0.4)); f.box('metal', 8, 9.1, y, y + 2.15, 0, 0.05, L(rgb(112, 114, 114))), k.detail(() => f.box('metal', 8.92, 8.97, y + 0.95, y + 1.15, 0.05, 0.12, L(rgb(150, 152, 152)))), drain(f, 0.5, -2, soffit - 0.5, 0, rgb(150, 150, 146)), camera(f, 7.4, y + 4, 0), f.box('lamp', 8.2, 8.9, y + 2.4, y + 2.48, 0, 0.2, L(rgb(255, 240, 214))); }
  // the low part to its left, and the campus side behind
  k.block('stone', at(0.4, w0, -deep, -0.6), -0.5, 11.6, S);
  for (let i = 0; i < 2; i++) for (let q = 0; q < 6; q++) g.glass(1.4 + q * 4.4, 4.6 + q * 4.4, 1.6 + i * 5, 4.8 + i * 5, -0.55, { nu: 2, nv: 2, col: rgb(104, 150, 156), dark: false });
  k.block('stone', at(6, 54, -46, -deep), -2, 27, S);
  // the underside of the bridge: a deep coffer with splayed ends
  const tan = L(rgb(168, 154, 134), 1.5, 1.5), P = (u: number, y: number, d: number): V3 => g.at(u, y, d), hi = soffit + 1.5;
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
  k.block('metal', bar(0), hi, glass0, L(rgb(178, 181, 178), 2.0, 1.0), true);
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
    f.box('metal', 0, f.len, top, top + 0.95, 0, 0.55, L(rgb(178, 181, 178), 2.0, 0));
  }
  k.roof('metal', bar(0), top + 0.95, 0.9, 0.4, L(rgb(178, 181, 178)));
  // the tower behind: pale panels, square windows, dark glass at its top floors, an open frame on its shoulder
  const T = at(39.7, 58.6, -60, -40), TH = 54.6;
  for (const f of k.faces(T)) {
    const n = Math.round(f.len / 2.8), cw = f.len / n, holes: Hole[] = [];
    for (let i = 0; i < 14; i++) for (let q = 0; q < n; q++) holes.push({ u0: q * cw + 0.45, u1: (q + 1) * cw - 0.45, y0: 6.6 + i * 3.4, y1: 8.6 + i * 3.4 });
    f.wall('metal', 0, f.len, -6, TH, holes, L(rgb(178, 180, 176), 1.4, 1.03));
    for (const h of holes) {
      f.reveal('metal', h, 0.2, L(rgb(188, 190, 188)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 1, nv: 1, col: rgb(86, 130, 146) });
    }
  }
  k.roof('metal', T, TH, 1.2, 0.4, L(rgb(178, 180, 176)));
  for (let i = 0; i < 6; i++) roofUnit(g, 60 + i * 1.8, top, -12), roofUnit(g, 43 + i * 1.6, TH - 1.1, -50);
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
  const H = 59.8, st = rgb(186, 180, 170), S = L(st, 1.25, 0.62), J = L(st, 1.6, 0.55), lip = L(shade(st, 0.82)), white = L(rgb(216, 216, 213)), front = new Face(k, [-568.55, 27.3], [-599.65, -5.2]);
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
      const side = Math.abs(f.a[0] + 580.8) < 0.1, lane = Math.abs(f.a[0] + 599.65) < 0.1, hall: Hole = { u0: f.len - 7.4, u1: f.len - 2.2, y0: 0.05, y1: 4.9 };
      f.wall('stone', 0, f.len, 0, 17, side ? [hall] : [], J);
      if (side) { // a tall dark portal by the corner, a café behind it
        f.reveal('stone', hall, 0.4, lip), fitOut(k, f, hall.u0, hall.u1, 0.05, 3.6, -0.4, ['cafe'], 6), f.glass(hall.u0, hall.u1, 3.7, 4.9, -0.4, { nu: 4, nv: 1, col: rgb(52, 62, 70), line: 0.02, use: 2 });
        k.detail(() => f.frame(hall, -0.4, 0.08, 0.12, L(BLACK), { u: [1, 2, 3].map((q) => hall.u0 + q * 1.3), y: [2.55, 3.65] })), doors(f, hall.u0 + 1.65, hall.u0 + 3.55, 0.05, 2.5, -0.38, L(BLACK));
        f.wash(hall.u0 - 1, hall.u0 - 0.1, 0.1, 6, 0.02, rgb(70, 60, 44));
      } else if (lane) { // the restaurant's front on the side street: ribbed black sheet, its name in gold, steps and a ramp with a rail
        const a = 3, b = 13.4, c = 8.6; f.box('metal', a, b, -0.3, 4.3, 0, 0.22, L(rgb(54, 56, 60), 0.16, 0)), f.box('metal', a - 0.05, b + 0.05, 4.3, 4.42, 0, 0.3, L(rgb(40, 42, 44)));
        fitOut(k, f, c, c + 2.6, 0.62, 3.0, 0.24, ['lobby'], 8), f.box('metal', c - 0.12, c + 2.72, 3.0, 3.16, 0.2, 0.55, L(rgb(40, 42, 44)), true), doors(f, c + 0.35, c + 2.25, 0.62, 2.9, 0.27, L(rgb(150, 124, 76)));
        for (let i = 0; i < 4; i++) f.box('stone', c - 0.4, c + 3, -0.4, 0.155 * (4 - i), 0.22, 1.2 + i * 0.3, L(rgb(140, 138, 132), 1, 0));
        k.detail(() => { const g = { col: rgb(176, 140, 70), side: rgb(96, 74, 34), d: 0.24, t: 0.07, day: 0.06, night: 1 }; f.letters('steak', 5.4, 3.25, 0.55, { ...g, fit: 3.6 }); const Q = (u: number, y: number): V3 => f.at(u, y, 1.15); k.quad('stone', f.at(a, 0.02, 1.2), f.at(c - 0.4, 0.62, 1.2), f.at(c - 0.4, 0.62, 0.22), f.at(a, 0.02, 0.22), L(rgb(120, 92, 72), 0.3, 0)), k.tri('stone', f.at(a, 0, 1.2), f.at(c - 0.4, 0, 1.2), f.at(c - 0.4, 0.62, 1.2), L(rgb(140, 138, 132))); for (const h of [0.45, 0.9]) k.bar('metal', Q(a, 0.02 + h), Q(c - 0.4, 0.62 + h), 0.04, 0.04, L(rgb(70, 72, 76))); for (let u = a; u < c - 0.3; u += 1.25) k.bar('metal', Q(u, 0), Q(u, 0.95 + ((u - a) * 0.6) / (c - 0.4 - a)), 0.04, 0.04, L(rgb(70, 72, 76))); });
        for (let i = 0; i < 8; i++) f.wash(a + 0.3 + i * 1.3, a + 1.3 + i * 1.3, 4.25, 2.8, 0.225, rgb(88, 74, 50));
      } else {
        // the back: a gate for goods, doors, louvres, pipes, the kitchens' machines
        if (f.len > 14) { f.rect('metal', 2, 6.6, 0, 3.8, 0.03, L(rgb(120, 124, 126), 0, 0.12)), f.box('stone', 1.6, 7, 3.9, 4.2, 0, 1.4, lip, true), f.box('metal', 7.6, 8.7, 0, 2.15, 0, 0.05, L(rgb(92, 96, 98))), f.box('metal', f.len - 5.6, f.len - 2, 5.2, 7.4, 0, 0.1, L(rgb(116, 116, 112), 0, 0.14)), meters(f, 9.6, 1.3, 6), gas(f, 12.4, 0.8, 5), k.detail(() => { f.frame({ u0: 2, u1: 6.6, y0: 0, y1: 3.8 }, 0.03, 0.12, 0.08, L(DARK)); for (let i = 0; i < 4; i++) roofUnit(f, f.len - 7 + i * 1.35, 0, 0.1); }); f.wash(1.8, 6.8, 3.85, 0.6, 0.04, rgb(60, 52, 38)); }
        cables(f, 0.6, f.len - 0.6, 4.6, 0, 3, 7);
      }
      drain(f, 0.35, 0, H - 1, 0, rgb(166, 160, 150)), camera(f, f.len * 0.45, 4.9, 0.02);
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
    const door: Hole = { u0: 31.3 * X, u1: 41.6 * X, y0: 0, y1: 4.35 }, last: Hole = { u0: 42.2 * X, u1: 43.8 * X, y0: 0.35, y1: 10.55 };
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
      if (j < 10) f.wash(h.u1 + 0.1, h.u1 + 1.15, 3.6, 10.4, 0.02, rgb(84, 70, 48)), f.wash(h.u1 + 0.1, h.u1 + 1.15, 2.5, 0.3, 0.02, rgb(84, 70, 48));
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
    // the way in, as photographed: five frames of stone, each a hand narrower and further in, then bronze: a drum door at its left, a wide pane, a pair of leaves
    const g0 = door, N = 5, st2 = L(shade(st, 0.95), 1.15, 0.58), step = (i: number): Hole => ({ u0: g0.u0 + i * 0.34, u1: g0.u1 - i * 0.34, y0: 0, y1: g0.y1 - i * 0.24 });
    for (let i = 0; i < N; i++) {
      const o = step(i), n = step(i + 1), d = -0.2 * (i + 1);
      f.reveal('stone', o, 0.2, L(shade(st, 0.72)), -0.2 * i), f.rect('stone', o.u0, n.u0, 0, o.y1, d, st2), f.rect('stone', n.u1, o.u1, 0, o.y1, d, st2), f.rect('stone', n.u0, n.u1, n.y1, o.y1, d, st2);
    }
    const q = step(N), D = -0.2 * N, da = q.u0 + 0.7, db = q.u1 - 0.7, TP = 3.25, BZ = L(rgb(74, 66, 60)), m0 = da + 2.85, m1 = db - 2.5;
    f.reveal('stone', q, 0.25, S, D), f.rect('stone', q.u0, da, 0, q.y1, D - 0.05, st2), f.rect('stone', db, q.u1, 0, q.y1, D - 0.05, st2), f.box('metal', da, db, TP, q.y1, D - 0.3, D - 0.02, BZ);
    fitOut(k, f, m0, db, 0.05, TP, D - 0.2, ['lobby'], 1), room(k, f, da, m0, 0.05, TP, D - 0.3, 6.5, { floor: rgb(150, 142, 130), wall: rgb(150, 124, 96), ceil: rgb(206, 200, 188), lamps: 'spots' });
    doors(f, m1, m1 + 1.9, 0.05, 2.5, D - 0.18, BZ);
    { // the drum
      const c = f.xz(da + 1.42, D - 0.55), R = 1.3, P = (x: number, r: number, y: number): V3 => [c[0] + Math.cos(x) * r, y, c[1] + Math.sin(x) * r], out = Math.atan2(f.n[1], f.n[0]);
      k.tube('metal', c[0], c[1], R + 0.08, 2.55, TP - 0.12, BZ, 20), k.cap('metal', Array.from({ length: 16 }, (_, i) => { const p = P((i * Math.PI) / 8, R + 0.08, 0); return [p[0], p[2]] as V2; }), 2.55, L(rgb(150, 140, 126)), true);
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = out + s * (0.72 + i * 0.5), b = a + s * 0.5, [u, v] = s > 0 ? [b, a] : [a, b]; k.quad('pane', P(u, R, 0.06), P(v, R, 0.06), P(v, R, 2.55), P(u, R, 2.55), { col: [1, 1, 1], aux: [0.25, 1, 0] }); }
      k.detail(() => { for (const s of [1, -1]) for (const a of [0.72, 1.4, 2.22]) { const p = P(out + s * a, R, 0); k.tube('metal', p[0], p[2], 0.05, 0.05, 2.55, BZ, 8); } for (let i = 0; i < 3; i++) { const a = out + 0.35 + i * 2.094, p = P(a, R - 0.08, 0.1), w = P(a, R - 0.08, 2.5), o = P(a, 0.05, 0.1), z = P(a, 0.05, 2.5); k.quad('pane', o, p, w, z, { col: [1, 1, 1], aux: [0.2, 0.7, 0] }), k.bar('metal', p, w, 0.06, 0.06, BZ), k.bar('metal', o, p, 0.06, 0.16, BZ), k.bar('metal', z, w, 0.06, 0.09, BZ), k.bar('metal', P(a, 0.3, 1.05), P(a, R - 0.2, 1.05), 0.035, 0.035, L(rgb(168, 140, 92))); } });
    }
    k.detail(() => {
      for (const u of [m0, m1 - 0.04, m1 + 1.94, db - 0.05]) f.box('metal', u - 0.05, u + 0.05, 0.05, TP, D - 0.2, D - 0.08, BZ);
      f.box('metal', m0, db, 2.5, 2.6, D - 0.2, D - 0.08, BZ), f.box('metal', m0, db, 0.05, 0.14, D - 0.2, D - 0.1, BZ);
      for (let i = 0; i < 6; i++) disc(k, f.at(da + 0.5 + i * 0.95, q.y1 - 0.02, D + 0.1), 0.07, I(rgb(255, 232, 190), 0, 2.6), 10);
      // the name over it, a bronze plate at its left, two dark strips in the paving, a grating, the yellow guide
      const nm = { col: rgb(104, 100, 94), side: rgb(70, 66, 60), d: 0.06, t: 0.06, day: 0, night: 0.5, align: 'left' as const, m: 'metal' as const };
      f.letters('amanti', (door.u0 + door.u1) / 2 - 2.2, 4.62, 0.42, { ...nm, fit: 1.9 }), f.letters({ t: 'HOTEL SEOUL', f: 'semi' }, (door.u0 + door.u1) / 2 - 0.15, 4.62, 0.3, { ...nm, fit: 2.3 });
      f.box('metal', door.u0 - 0.75, door.u0 - 0.2, 1.5, 1.95, 0, 0.05, L(rgb(134, 92, 58)));
      for (const u of [da - 0.4, da + 1.3]) f.box('conc', u, u + 0.16, -0.02, 0.012, D, 2.4, L(rgb(70, 72, 74)));
      for (let i = 0; i < 6; i++) f.box('metal', da + 3.4 + i * 0.13, da + 3.45 + i * 0.13, 0, 0.014, 1.2 - i * 0.02, 1.75, L(rgb(44, 44, 46)));
      for (let i = 0; i < 9; i++) f.box('conc', m1 + 0.8, m1 + 1.1, 0, 0.014, D + 0.2 + i * 0.31, D + 0.49 + i * 0.31, L(rgb(176, 142, 58)));
      // clipped shrubs before the piers
      for (let i = 0; i < 9; i++) {
        const p = f.xz((3.4 + i * 2.795) * X, 1.5);
        k.box('stone', p[0], -0.1, p[1], 0.34, 0.3, 0.34, Math.atan2(-f.t[1], f.t[0]), L(rgb(128, 124, 116), 0, 0)), k.shrub(p[0], 0.18, p[1], 0.42 + (i % 3) * 0.09, 700 + i);
      }
    });
    f.letters('amanti', 28.6 * X, 55.75, 2.3, { col: rgb(244, 244, 240), side: rgb(150, 150, 146), d: 0.08, t: 0.16, day: 0.12, night: 1, track: 0.02, align: 'left', fit: 11.6 * X });
    f.letters('amanti_ko', 41 * X, 56.1, 1.5, { col: rgb(244, 244, 240), d: 0.08, t: 0.12, day: 0.12, night: 1, align: 'left' });
  }
  front.wash(0.3, front.len - 0.3, H - 0.5, H - 9, 0.02, rgb(46, 42, 34));
  k.roof('stone', ring, H, 1.1, 0.4, S);
  plant(k, inset(ring, 6), H - 1, 31);
  for (let i = 0; i < 6; i++) roofUnit(front, 22 + i * 1.6, H - 1, -9);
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
  f.wall('brick', 0.1, W - 0.1, 0.04, ceil, [{ u0: 5.2, u1: 9.6, y0: 0.05, y1: 3.0 }], L(shade(br, 0.6)), back);
  k.quad('brick', f.at(0.12, 0, 0), f.at(0.12, 0, back), f.at(0.12, ceil, back), f.at(0.12, ceil, 0), L(shade(br, 0.8)));
  // the wall between the drive and the steak house, on both its sides
  f.box('brick', 10.9, 11.2, 0, ceil, back, -0.7, L(shade(br, 0.85)), true);
  // the lobby at the end of the drive: glass doors, light behind them, a line of lamps over the desk
  // (a barrel vault of old brick, arched niches down its left, chandeliers, the desk on the right)
  {
    const a = 5.2, b = 9.6, z0 = back + 0.15, D = 6.5, m = (a + b) / 2, hw = (b - a) / 2, sp = 1.55, N = 12, tan = rgb(150, 104, 72), q = put(k, f, 0.05, z0 - 0.06), P = (u: number, y: number, v: number): V3 => f.at(u, y, z0 - v), T = (o: number, r: V2[]) => r.map(([x, y]) => [x + o, y] as V2) as [V2, V2, V2, V2];
    k.quad('inn', P(a, 0.05, 0), P(b, 0.05, 0), P(b, 0.05, D), P(a, 0.05, D), I(rgb(82, 62, 48), 2.4), T(1000, [[a, 0], [b, 0], [b, D], [a, D]]));
    for (const [u, v0, v1] of [[a, 0, D], [b, D, 0]]) k.quad('inn', P(u, 0.05, v0), P(u, 0.05, v1), P(u, sp, v1), P(u, sp, v0), I(tan, 2.5, 0.05, -1), T(2000, [[v0, 0], [v1, 0], [v1, sp], [v0, sp]]));
    const V = (t: number, v: number): V3 => P(m - Math.cos(t) * hw, sp + Math.sin(t) * 1.4, v);
    for (let i = 0; i < N; i++) { const t0 = (Math.PI * i) / N, t1 = (Math.PI * (i + 1)) / N; for (const [v0, v1, g] of [[0, 2.2, 0.1], [2.2, 4.4, 0.16], [4.4, D, 0.08]]) k.quad('inn', V(t0, v0), V(t0, v1), V(t1, v1), V(t1, v0), I(shade(tan, 0.75 + 0.3 * Math.sin((t0 + t1) / 2)), 2 + v0 / 2, g, -1), T(2000, [[v0, i * 0.45], [v1, i * 0.45], [v1, i * 0.45 + 0.45], [v0, i * 0.45 + 0.45]])); }
    f.rect('inn', a, b, 0.05, 3.0, z0 - D, I(shade(tan, 0.8), D, 0.05)), f.rect('inn', m - 0.6, m + 0.6, 0.05, 2.1, z0 - D + 0.02, I(rgb(34, 28, 26), D));
    k.detail(() => {
      for (let i = 0; i < 4; i++) { const v = 0.9 + i * 1.5; for (let j = 0; j < 8; j++) { const t0 = (Math.PI * j) / 8, t1 = (Math.PI * (j + 1)) / 8; k.quad('inn', P(a + 0.01, 1.5, v + 0.5), P(a + 0.01, 1.5 + Math.sin(t0) * 0.5, v + 0.5 - Math.cos(t0) * 0.5 - 0), P(a + 0.01, 1.5 + Math.sin(t1) * 0.5, v + 0.5 - Math.cos(t1) * 0.5), P(a + 0.01, 1.5, v + 0.5), I(rgb(44, 34, 28), v)); } q.box(a, a + 0.03, 0.2, 1.45, v, v + 1, rgb(40, 32, 28)); q.box(a + 0.03, a + 0.09, 1.3, 1.42, v + 1.2, v + 1.26, rgb(255, 214, 150), 3); }
      for (const v of [1.5, 4.0]) { for (const [n, r, h] of [[12, 0.42, 2.2], [8, 0.24, 2.38]]) for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832, p = q.at(m + Math.cos(t) * r, h, v + Math.sin(t) * r); k.box('inn', p[0], p[1], p[2], 0.018, 0.09, 0.018, 0, I(rgb(255, 210, 140), v, 3.4)); const o = q.at(m + Math.cos(t + 6.2832 / n) * r, h - 0.03, v + Math.sin(t + 6.2832 / n) * r); k.bar('inn', [p[0], p[1] - 0.03, p[2]], o, 0.025, 0.03, I(rgb(96, 72, 44), v)); } q.bar([m, 2.4, v], [m, 2.9, v], 0.03, rgb(70, 54, 36)); }
      q.box(b - 1.5, b - 0.9, 0, 1.05, 2.0, 5.0, rgb(58, 42, 34)), q.box(b - 1.55, b - 0.85, 1.05, 1.1, 1.95, 5.05, rgb(120, 92, 66)), q.box(b - 1.4, b - 1.0, 1.15, 1.45, 2.5, 2.54, rgb(90, 150, 170), 1.2), q.who(b - 0.55, 3.4, -1.57), q.who(b - 1.95, 3.0, 1.57, false, 0, 2), q.who(a + 1.1, 1.6, 2.6, false, 0, 4);
      q.box(a + 0.2, a + 0.9, 0, 0.42, 3.2, 4.6, rgb(74, 44, 34)), q.box(a + 0.2, a + 0.4, 0.42, 0.85, 3.2, 4.6, rgb(74, 44, 34));
    });
    f.pane(a + 0.05, b - 0.05, 0.05, 3.0, back + 0.16, 0.1);
  }
  k.detail(() => {
    for (const u of [5.2, 6.65, 8.1, 9.55]) f.box('metal', u - 0.05, u + 0.05, 0.05, 3.05, back + 0.06, back + 0.2, IRON);
    f.box('metal', 5.15, 9.6, 2.3, 2.4, back + 0.06, back + 0.2, IRON);
    f.box('metal', 5.15, 9.6, 3.0, 3.12, back + 0.06, back + 0.24, IRON);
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
  doors(f, 6.72, 8.02, 0.05, 2.3, back + 0.2, L(rgb(176, 144, 84)));
  // the steak house's window beside its door, its tables behind it; lamps, a menu stand, cameras; light down the piers and up the arches
  fitOut(k, f, 11.35, 12.95, 0.95, 2.35, -2.38, ['cafe'], 7), k.detail(() => f.frame({ u0: 11.35, u1: 12.95, y0: 0.95, y1: 2.35 }, -2.38, 0.07, 0.1, IRON, { u: [12.15] }));
  aBoard(f, 11.9, 0.55, 0, 'menu'), camera(f, 4.15, 3.3, 0.14), camera(f, 11, 3.3, 0.14);
  for (const u of [0.36, 4.13, 11.02, 16.4]) f.wash(u - 0.32, u + 0.32, 2.9, 0.6, 0.21, rgb(120, 92, 56));
  for (let i = 0; i <= 5; i++) f.wash(0.7 + 3.125 * i - 0.3, 0.7 + 3.125 * i + 0.3, 8.62, 10.0, 0.14, rgb(110, 78, 44)), f.wash(0.7 + 3.125 * i - 0.3, 0.7 + 3.125 * i + 0.3, 8.34, 6.4, 0.14, rgb(110, 78, 44));
  f.wash(4.5, 11, 4.0, 5.1, 0.07, rgb(64, 50, 30));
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
  for (const g of k.faces(low)) if (g.n[0] * f.n[0] + g.n[1] * f.n[1] < 0.9) {
    g.rect('brick', 0, g.len, 0, H, 0, B);
    const E = g.len; drain(g, 0.4, 0, H, 0, rgb(84, 86, 90)), drain(g, E - 0.4, 0, H, 0, rgb(84, 86, 90)), meters(g, E * 0.5, 1.2, 5), gas(g, E * 0.5 + 2.2, 1, 3.8), cables(g, 1, E - 1, 3.3, 0, 3, 8), camera(g, E * 0.3, 3);
    k.detail(() => { for (let i = 0; i < 4; i++) roofUnit(g, 1.4 + i * 1.3, 0, 0.08); for (const y of [4.4, 7.6]) for (const q of [0.25, 0.7]) g.box('metal', E * q, E * q + 1.6, y, y + 0.9, 0, 0.1, L(rgb(80, 84, 88), 0, 0.12)); g.box('metal', E * 0.42, E * 0.42 + 1, 0, 2.1, 0, 0.05, L(rgb(76, 80, 84))), g.box('metal', E * 0.42 + 0.84, E * 0.42 + 0.89, 0.95, 1.15, 0.05, 0.12, L(rgb(150, 152, 152))); });
  }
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
  for (let i = 0; i < 5; i++) roofUnit(f, 2.5 + i * 1.4, ROOF - 1, T0 - 3);
  f.letters('ninebrick', W / 2, 53.2, 1.3, { col: rgb(188, 156, 98), side: rgb(96, 74, 40), d: T0 + 0.1, t: 0.2, day: 0.06, night: 1 });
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

/** A floor as it was let, seen behind its glass: bare concrete, tubes of light in rows, an air conditioner, red and grey pipes, a desk or two with somebody at them. */
function bare(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, seed: number, people = 1) {
  const R = rng(seed * 7 + 5), H = y1 - y0, deep = 5, q = put(k, f, y0, 0), w = u1 - u0, grey = rgb(150, 147, 138);
  room(k, f, u0, u1, y0, y1, -0.05, deep, { floor: rgb(142, 139, 130), wall: grey, ceil: rgb(128, 126, 118), lamps: 'none' });
  f.pane(u0, u1, y0, y1, 0, 0.1, 1.1);
  k.detail(() => {
    for (let v = 0.9; v < deep; v += 1.5) q.box(u0 + 0.3, u1 - 0.3, H - 0.34, H - 0.29, v, v + 0.06, rgb(255, 244, 222), 2.8);
    for (const v of [0.45, 2.1]) q.box(u0, u1, H - 0.16, H - 0.1, v, v + 0.06, v < 1 ? rgb(124, 48, 42) : rgb(150, 152, 150));
    if (w > 3) q.box(u0 + w * 0.5 - 0.42, u0 + w * 0.5 + 0.42, H - 0.3, H - 0.24, 2.6, 3.4, rgb(190, 192, 188)), q.box(u0 + 0.5 + R() * 0.4, u0 + 2.3, 0.7, 0.75, 1.3, 2.0, rgb(150, 116, 82)), q.box(u0 + 1.1, u0 + 1.6, 0.85, 1.15, 1.6, 1.63, rgb(34, 36, 40)), q.box(u0 + 0.7, u0 + 0.75, 0, 0.7, 1.35, 1.95, rgb(44, 44, 46)), q.box(u0 + 2.1, u0 + 2.15, 0, 0.7, 1.35, 1.95, rgb(44, 44, 46));
    if (people && w > 3) q.who(u0 + 1.4, 2.35, 0, true), R() < 0.5 && q.who(u1 - 1.3, 1.1 + R(), 2.6 + R(), false, 0, seed);
  });
}

/**
 * 와우산로 83, the concrete net by the playground. Measured on three photographs at once
 * (tools/photo/folded.py): 13.7 m wide and 30.7 m high, seven storeys of 4.25 m; a flat net 0.5 m deep
 * in front of the slabs, its openings turning the corners, one long leg on each street; glass at the
 * slab's edge on the second floor, drawn back behind glass rails above.
 */
export function foldedNet(k: Kit) {
  const E0: V2 = [-187.5, 602.7], E1: V2 = [-183.9, 589.45], N: V2 = [-202.9, 585.8], SW: V2 = [-206.0, 597.45], S: V2 = [-195.4, 600.55];
  const C = L(rgb(166, 166, 160)), IN = L(rgb(146, 146, 140)), { st, top } = NET, lv = (j: number) => NET.y1 + (j - 1) * st;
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
    if (j === 1) fitOut(k, fr, 0, fr.len, y0, y1, 0, ['clothes'], 3); else if (j === 2) coffee(k, fr, [0, fr.len, y0, y1], 0, 8, { deep: 5.5, wall: rgb(150, 147, 138), ceil: rgb(128, 126, 118) }), fr.pane(0, fr.len, y0, y1, 0, 0.1, 1.1); else bare(k, fr, 0, fr.len, y0, y1, j);
    bars(fr, y0, y1, 5);
    bare(k, no, 0, no.len, y0, y1, j + 20, j % 2);
    bars(no, y0, y1, 7);
    const sg = so.len - 7.2;
    bare(k, so, sg, so.len - (j === 1 ? 0 : 0.9), y0, y1, j + 40, 0);
    if (j > 1) so.rect('conc', so.len - 0.9, so.len, y0, y1, 0.02, IN);
    bars(so, y0, y1, 4, sg, so.len - 0.9);
    // round the back of the glass, a terrace in the open net
    if (j > 1) {
      const back = new Face(k, no.xz(no.len, 0), P(2.9, 14.2));
      bare(k, back, 0, back.len, y0, y1, j + 60, 0);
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
  // lines of light in the underside of each slab, as at dusk; they wash the inside of the net
  for (let j = 2; j <= 7; j++) for (const [f, a, b] of [[front, 0.9, front.len - 0.9], [north, 0.9, 11]] as const) {
    const y = j === 7 ? NET.band : lv(j) - 0.42; k.detail(() => f.box('lamp', a, b, y - 0.04, y, -1.3, -1.24, L(rgb(255, 224, 170)), true));
    const r = new Face(k, f.xz(b, -0.52), f.xz(a, -0.52)); r.wash(0, r.len, y, y - 2.6, 0.02, rgb(92, 72, 42));
  }
  // the roof: turf in two beds, glass rails on the parapet, machines in a row by the stair, a hatch
  k.detail(() => {
    const G0 = L(rgb(82, 92, 56)), bed = (a: number, b: number, c: number, d: number, seed: number) => { front.box('conc', a, b, top - 1, top - 0.72, c, d, L(rgb(128, 126, 118)), true); k.cap('conc', outward([front.xz(a + 0.1, c + 0.1), front.xz(b - 0.1, c + 0.1), front.xz(b - 0.1, d - 0.1), front.xz(a + 0.1, d - 0.1)]), top - 0.7, G0); for (let i = 0; i < 9; i++) k.shrub(...front.at(a + 0.4 + ((b - a - 0.8) * ((i * 5) % 9)) / 9, top - 0.75, c + 0.4 + ((d - c - 0.8) * i) / 9), 0.4, seed + i); };
    bed(3.4, 6.4, -4.4, -1.4, 400), bed(3.2, 11.6, -11.4, -9, 420);
    for (let i = 0; i < 5; i++) roofUnit(front, 4 + i * 1.5, top - 1, -13.6);
    for (const f of [front, north]) f.pane(0.4, f.len - 0.4, top, top + 0.75, -0.25, 0.1, 0.9), new Face(k, f.xz(f.len - 0.4, -0.25), f.xz(0.4, -0.25)).pane(0, f.len - 0.8, top, top + 0.75, 0, 0.1, 0.9), f.box('metal', 0.4, f.len - 0.4, top + 0.74, top + 0.78, -0.27, -0.23, L(rgb(150, 152, 152)), true);
  });
  // the lot behind: painted bays, two conifers by the ramp, bollards, a drain, pipes and meters on the plain wall
  k.detail(() => {
    for (let i = 0; i < 4; i++) { const a = P(9.7, 6.4 + i * 3), b = P(12.7, 6.4 + i * 3), ln = new Face(k, a, b); k.cap('conc', outward([ln.xz(0, 0), ln.xz(ln.len, 0), ln.xz(ln.len, 0.1), ln.xz(0, 0.1)]), 0.036, L(rgb(190, 190, 184))); }
    for (let i = 0; i < 3; i++) { const q = front.xz(1.2 + i * 5.3, 0.25); k.tube('metal', q[0], q[1], 0.06, -0.3, 0.85, L(rgb(60, 62, 66)), 10), k.tube('metal', q[0], q[1], 0.063, 0.6, 0.72, L(rgb(176, 142, 62)), 10); }
  });
  for (const [u, s] of [[9.9, 1], [10.9, 2]]) { const q = north.xz(u, -1.1); k.detail(() => { for (let i = 0; i < 6; i++) k.shrub(q[0], i * 0.42, q[1], 0.62 - i * 0.085, 440 + s * 10 + i); }); }
  drain(blank, blank.len - 0.6, 0, top, -0.45, rgb(140, 140, 136)), drain(blank, 0.5, 0, top, -0.45, rgb(140, 140, 136)), meters(blank, 3, 1.2, 6, -0.45), gas(blank, 6, 1, 4, -0.45), cables(blank, 1, blank.len - 1, 3.2, -0.45, 3, 7), camera(front, 9.6, 3.1, -1.6), camera(north, 11.6, 3.2, -0.5);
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
  doors(g, 6.72, 8.63, 0.05, 2.28, 0.02, L(rgb(186, 186, 182))), aBoard(g, 5.6, 0.9, 0, 'menu'), g.wash(0.2, 10.8, y1, 1.4, 0.11, rgb(60, 50, 34));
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
  gx.box('stone', 0, gx.len, -0.9, 0.95, -0.35, 0, L(rgb(142, 136, 128), 0.45, 0.28), true);
  k.detail(() => {
    for (let i = 0; i < 9; i++) {
      const p = gx.at(0.4 + i * 0.68, 1.15 + (i % 3) * 0.14, -0.5);
      k.shrub(p[0], p[1], p[2], 0.5 + (i % 2) * 0.1, i + 3);
    }
  });
}

/**
 * 와우산로 179, the braced tower. Measured on two photographs at once (tools/photo/brace.py): nine
 * storeys of 3.8 m over a plinth, walls that fold round the corner of the street, slabs 0.6 m deep with one
 * strut a storey zigzagging between them (none stands at the corners: the openings go round), the roof
 * rising from 33 m at the lane to 35.8 m, the top two storeys drawn back from the north wall.
 */
export function braceTower(k: Kit) {
  const P0: V2 = [519.89, 70.02], P1: V2 = [523.04, 64.86], T: V2 = [520.46, 59.89], P2: V2 = [519.51, 58.36], P3: V2 = [516.45, 56.55], SW: V2 = [510.8, 64.8], T3: V2 = [517.02, 57.86];
  const c = rgb(188, 189, 186), C = L(c), IN = L(rgb(160, 158, 152)), S = (i: number) => 5.15 + 3.79 * (i - 1), th = 0.305, base = 1.24, W = L(rgb(224, 226, 226)), top3 = 28.63;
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
  // light from the floors on the undersides at night, up the plinth from lamps in the pavement
  for (const [f, a, b] of [[A, A.len - 3.1, A.len], [B, 0.1, B.len - 0.1]] as const) f.wash(a, b, -0.05, base + 0.3, 0.02, rgb(92, 78, 56));
  camera(south, south.len - 0.6, 3.4), camera(N, 0.5, 3.9);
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
  // the joints between its pours, the ties' holes, pipes and meters towards the neighbours
  k.detail(() => {
    const dk = L(rgb(112, 114, 112));
    for (const [f, y0] of [[south, 3], [west, 0], [N, 0]] as const) {
      for (let i = 1; i <= 7; i++) f.box('conc', 0, f.len, S(i) - 0.012, S(i) + 0.012, 0, 0.004, dk);
      for (let y = y0 + 1.2; y < top3 - 0.6; y += 1.9) for (let u = 0.9; u < f.len - 0.4; u += 1.8) f.plate('conc', Array.from({ length: 8 }, (_, i) => [u + 0.035 * Math.cos(i * 0.7854), y + 0.035 * Math.sin(i * 0.7854)] as V2), 0, 0.003, L(rgb(84, 86, 84)));
    }
    for (let i = 1; i < 8; i += 2) for (const u of [west.len - 1.1, west.len - 0.7]) west.box('metal', u, u + 0.24, S(i) + 2.2, S(i) + 2.44, 0, 0.1, L(rgb(168, 170, 170)));
  });
  drain(west, west.len - 0.25, 0, top3 - 0.4, 0, rgb(166, 168, 166)), meters(west, 1.2, 1.3, 5), gas(west, 3.6, 0.8, 3.4), cables(west, 0.5, west.len - 0.4, 4.1, 0, 3, 6);
  west.box('metal', west.len - 2.9, west.len - 1.95, 0.02, 2.15, 0, 0.05, L(rgb(120, 124, 126))), k.detail(() => west.box('metal', west.len - 2.12, west.len - 2.07, 0.95, 1.15, 0.05, 0.12, L(rgb(170, 172, 172))));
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
  // a floor as the photographs show them: bare concrete over a pale floor, beams across it, a cooler let in; on some a long table, a grey curtain
  const bare = (f: Face, y0: number, y1: number, seed: number) => {
    const H = y1 - y0, deep = Math.min(4.6, 2.2 + f.len * 0.5), con = rgb(158, 158, 153), q = put(k, f, y0, 0);
    room(k, f, 0, f.len, y0, y1, -0.06, deep, { floor: rgb(190, 187, 179), wall: rgb(212, 205, 192), ceil: rgb(154, 150, 142), lamps: 'none', lit: 1 });
    k.detail(() => {
      for (let v = 0.95; v < deep; v += 1.5) q.box(0.02, f.len - 0.02, H - 0.34, H - 0.01, v, v + 0.22, con);
      for (let u = f.len * 0.3; u < f.len; u += 1.9) q.box(u, u + 0.2, H - 0.34, H - 0.01, 0.2, deep, shade(con, 0.94));
      if (f.len > 2.6) q.box(f.len * 0.5 - 0.42, f.len * 0.5 + 0.42, H - 0.44, H - 0.34, 1.5, 2.34, rgb(206, 207, 204)), q.box(f.len * 0.5 - 0.3, f.len * 0.5 + 0.3, H - 0.455, H - 0.44, 1.62, 2.22, rgb(120, 122, 122));
      if (seed % 2 && f.len > 2.6) {
        const c = f.len * 0.48, wd = rgb(112, 76, 54), ch = rgb(54, 52, 52);
        q.box(c - 1.1, c + 1.1, 0.7, 0.75, 1.1, 1.9, wd); for (const u of [c - 1, c + 0.94]) for (const v of [1.15, 1.8]) q.box(u, u + 0.06, 0, 0.7, v, v + 0.05, BLACK);
        for (const u of [c - 0.7, c, c + 0.7]) for (const [v, s] of [[0.78, 1], [2.2, 0]] as V2[]) seatIn(q, u, v, s, ch);
        q.who(c + 0.7, s2(seed), 3.1, true, 0.44, seed), q.who(f.len - 0.6, 2.5, 1.2, false, 0, seed + 3);
        for (let i = 0; i < 9; i++) q.box(0.05 + i * 0.1, 0.13 + i * 0.1, 0.03, H - 0.36, 0.1 + (i % 2) * 0.05, 0.17 + (i % 2) * 0.05, rgb(140, 140, 140));
        const p = q.at(f.len - 0.45, 0, 0.5); k.tube('inn', p[0], p[2], 0.17, y0, y0 + 0.36, I(rgb(196, 194, 188), 0.5)), k.shrub(p[0], y0 + 0.35, p[2], 0.55, 600 + seed);
      }
    });
    f.pane(0, f.len, y0, y1, 0, 0.08, 1.05);
  };
  const s2 = (seed: number) => (seed % 4 === 1 ? 2.2 : 0.78);
  const glaze = (p: V2, q: V2, y0: number, y1: number, n: number, kind: Parameters<typeof fitOut>[7], seed: number) => {
    const f = new Face(k, p, q);
    if (kind[0] === 'cafe' && f.len > 3) coffee(k, f, [0, f.len, y0, Math.min(y1, y0 + 4.2)], 0, seed, { deep: 3.4, wall: rgb(196, 194, 188), floor: rgb(186, 180, 170), ceil: rgb(150, 150, 146), wood: rgb(122, 96, 76) }), f.pane(0, f.len, y0, y1, 0, 0.08, 1.05);
    else bare(f, y0, y1, seed);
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
    // a bell with its plate, post boxes, two lamps in the soffit, a mat
    A.box('metal', 0.42, 0.62, 1.3, 1.62, -2.56, -2.52, L(rgb(70, 74, 78))), A.box('metal', s0 - 0.5, s0 - 0.46, 0.9, 1.5, -2.5, -2.46, L(rgb(190, 192, 192)));
    for (const u of [0.55, 1.15]) disc(k, A.at(u, S(1) - th - 0.03, -1.2), 0.09, I(rgb(255, 236, 206), 0, 2.6), 10);
    for (const d of [-1.4, -3]) A.box('lamp', s0 + 0.2, s0 + 0.9, S(1) - th - 0.05, S(1) - th - 0.01, d - 0.03, d + 0.03, L(rgb(255, 232, 198)));
    A.box('conc', 0.35, s0 - 0.3, 0.1, 0.12, -2.4, -1.7, L(rgb(58, 56, 54)));
    // steel nosings, the rail's feet
    for (let i = 0; i < n; i++) A.box('metal', s0 + 0.04, s1 - 0.04, 0.17 * (i + 1) - 0.012, 0.17 * (i + 1) + 0.006, -0.28 * i - 0.045, -0.28 * i + 0.006, L(rgb(120, 122, 122)));
    for (const [y, d] of [[0.6, -0.4], [1.9, -2.5], [2.6, -3.6]] as V2[]) k.bar('metal', A.at(s1 - 0.08, y - 0.2, d), A.at(s1 - 0.08, y + 0.75, d), 0.03, 0.03, L(rgb(200, 202, 202)));
    k.bar('metal', A.at(s1 - 0.08, 1.0, 0), A.at(s1 - 0.08, 3.4, -4), 0.04, 0.04, L(rgb(200, 202, 202)));
  });
}
