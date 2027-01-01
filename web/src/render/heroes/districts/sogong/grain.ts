// 회현동: the office tower whose north side is a screen of steel posts that shift from storey to storey (2011, 24 storeys, 107 m), with pines along
// 퇴계로 and the sunken way to the station (docs/districts/sogong.md section 8).
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { curtain, pad, top } from '../yeouido/blocks';
import { DARK, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, camera, hall, post } from '../yeouido/street';
import { downlights, drape, rows, seq, shopFront, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { GRAIN_ON } from './pavements';

const R: V2[] = [[5045.8, -338], [5045.9, -313.2], [5051.1, -298.6], [5071.8, -307.5], [5094.6, -308], [5093.2, -342.1]];
const ZINC = rgb(112, 116, 120), INK = rgb(34, 50, 60), SKY = rgb(92, 118, 136), PALE = rgb(150, 158, 158);

export function grainTower(k: Kit) {
  const Y0 = 8.3, H = 107, M = 8.3, N = 11, T = Y0 + M * N, land = landOf('grain', GRAIN_ON), rnd = rng(14), E = (i: number) => new Face(k, R[i], R[(i + 1) % R.length]), west = E(0), sw = E(1), s1 = E(2), s2 = E(3), east = E(4), north = E(5);
  // ---- the north: dark glass, rails every second storey, posts 3 m apart that jog at each rail and lean in the lowest four
  {
    const f = north, n = 16, w = f.len / n, Z = L(ZINC, 0, 4.15), fin = (u0: number, u1: number, y0: number, y1: number, d: number) => { const P = (u: number, y: number, e: number) => f.at(u, y, e), t = 0.17; k.quad('metal', P(u0 - t, y0, d), P(u0 + t, y0, d), P(u1 + t, y1, d), P(u1 - t, y1, d), Z), k.quad('metal', P(u0 - t, y0, 0.05), P(u0 - t, y0, d), P(u1 - t, y1, d), P(u1 - t, y1, 0.05), Z), k.quad('metal', P(u0 + t, y0, d), P(u0 + t, y0, 0.05), P(u1 + t, y1, 0.05), P(u1 + t, y1, d), Z); };
    curtain(f, 0, f.len, Y0, T, 0, { w: w / 2, h: M / 4, col: INK, line: 0.03, rail: [0.09, 0.08], railCol: rgb(70, 80, 86), use: 0 });
    for (let j = 0; j < N; j++) for (let q = 0; q < n * 2; q++) if (rnd() < 0.3) { const y = Y0 + j * M + (rnd() < 0.5 ? 0 : M / 2); f.glass((q * w) / 2 + 0.05, ((q + 1) * w) / 2 - 0.05, y + 0.3, y + 3.6, 0.03, { nu: 1, nv: 2, col: rnd() < 0.5 ? rgb(70, 92, 102) : rgb(20, 30, 38), line: 0.02 }); }
    for (let j = 0; j <= N; j++) {
      const y = Y0 + j * M, top0 = j === N, y1 = top0 ? H : y + M; f.box('metal', 0, f.len, y - 0.22, y + 0.22, 0, 0.85, Z); const o = top0 ? 0 : 0.42 * Math.sin(j * 2.1), lean = j < 4 ? -0.55 : 0;
      for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.2, Math.max(0.2, i * w + (i && i < n ? o : 0))); fin(Math.min(f.len - 0.2, Math.max(0.2, u - (i && i < n ? lean : 0))), u, y + 0.2, y1 - 0.2, 0.78); }
      if (!top0) k.detail(() => slats(f, w / 2 + o, n, w, 0.1, y + 0.2, y1 - 0.2, 0, 0.3, L(rgb(84, 90, 96))));
    }
    // the open head: rafters back to the wall, the sky between them
    f.box('metal', 0, f.len, H - 0.5, H, 0.1, 0.9, Z); for (let i = 0; i <= n; i++) k.bar('metal', f.at(Math.min(f.len - 0.2, i * w), H - 0.25, 0.5), f.at(Math.min(f.len - 0.2, i * w), H - 0.25, -3.4), 0.2, 0.4, Z);
  }
  // ---- the east and the south: pale glass in a wide frame, one dark line of vents from foot to head
  for (const [f, g] of [[east, 1], [s1, 0], [s2, 0], [sw, 0]] as const) {
    curtain(f, 0, f.len, Y0, H - 1, 0, { w: 1.5, h: M / 4, col: SKY, line: 0.025, rail: [0.07, 0.07], railCol: rgb(140, 150, 152), fin: [0.05, 0.08], finCol: rgb(150, 158, 160) }), rows(f, 0, f.len, seq(Y0 - 0.2, N * 2 + 2, M / 2), 0.34, 0, 0.12, L(PALE, 1.5, 0)), slats(f, 0, Math.floor(f.len / 4.5) + 1, 4.5, 0.22, Y0, H, 0, 0.16, L(PALE));
    if (g) for (const u of [f.len - 12.4, f.len - 17]) f.rect('metal', u, u + 0.9, Y0, H - 1, 0.14, L(rgb(74, 66, 62), 0, 0.3)), f.rect('metal', u + 1.2, u + 1.5, Y0, H - 1, 0.14, L(rgb(74, 66, 62), 0, 0.3));
  }
  // ---- the west: a great frame two storeys a step, cut by a long brace; right of the brace the posts stand close
  {
    const f = west, n = 8, w = f.len / n, Z = L(ZINC, 0, 4.15), P = (u: number, y: number, d: number) => f.at(u, y, d); curtain(f, 0, f.len, Y0, T, 0, { w: w / 2, h: M / 4, col: rgb(76, 98, 114), line: 0.03, rail: [0.07, 0.07], railCol: rgb(120, 130, 134) }); f.glass(0, f.len, T, H, 0, { nu: n * 2, nv: 2, col: SKY, line: 0.04, use: -1 });
    for (let j = 0; j <= N + 1; j++) f.box('metal', 0, f.len, Math.min(H - 0.4, Y0 + j * M - 0.25), Math.min(H, Y0 + j * M + 0.2), 0, 0.5, Z); for (let i = 0; i <= n; i++) { const u = Math.min(f.len - 0.18, Math.max(0.18, i * w)); f.box('metal', u - 0.18, u + 0.18, Y0, H, 0, 0.45, Z); }
    const a = 0.45, yb = (u: number) => 62 - ((u - a * f.len) * 53) / (f.len * (1 - a)); k.bar('metal', P(a * f.len, 62, 0.5), P(f.len, 9, 0.5), 0.55, 0.7, Z); for (let u = a * f.len + 0.7; u < f.len; u += 0.95) { const y = Math.max(Y0, yb(u)); f.box('metal', u - 0.09, u + 0.09, y, H, 0, 0.62, L(rgb(122, 126, 128), 0, 4.15)); }
    sw.box('metal', 0, sw.len, Y0 - 0.25, Y0 + 0.2, 0, 0.5, Z);
  }
  top(k, R, H - 1, 2.6, rgb(120, 124, 126)); const p = new Plan(k, [5045.8, -338], [5093.2, -342.1]); k.cap('conc', R, H - 3.6, L(rgb(70, 116, 84), 2, 2)), pad(k, p.xz(13, 15), 6.4, H - 2.6, p.yaw), roofKit(p, 24, 44, 9, 26, H - 3.5, 43);
  // ---- the foot: dark and set back on the street sides, white lines of a portal; shops under the east side
  k.cap('metal', R, Y0 - 0.05, L(rgb(80, 82, 84), 1.5, 1.5), true); const DK = L(rgb(46, 48, 52), 1.5, 1.4);
  for (const [f, doors, turn, seed] of [[west, [14.5, 19], [], 71], [north, [29], [33], 72]] as const) { hall(f, 0.3, f.len - 0.3, 0.03, Y0 - 0.6, { d: -1.4, deep: 8, doors: [...doors], turn: [...turn], seed, wall: rgb(150, 146, 138), floor: rgb(120, 118, 114), ceil: rgb(96, 92, 88), lights: 'lines', lifts: f === north ? 4 : 0, gates: f === north ? 5 : 0, people: f === north ? 5 : 2, desk: f === north ? 24 : NaN, bars: [4.4], open: f === west ? [false, true] : [true, false] }); for (let i = 0, n = Math.round(f.len / 5.9); i <= n; i++) f.box('stone', Math.max(0, (i * f.len) / n - 0.4), Math.min(f.len, (i * f.len) / n + 0.4), -3.2, Y0, -1.6, 0.05, DK); f.rect('stone', 0, f.len, -3.2, 0.03, 0.05, DK), downlights(f, 1, f.len - 1, -1.2, -0.2, Y0 - 0.06, Math.round(f.len / 3), 1); }
  for (const u of [12.6, 21]) west.box('metal', u - 0.25, u + 0.25, 0, 3.7, -1.5, 1.2, L(rgb(196, 198, 196)), true); west.box('metal', 12.35, 21.25, 3.7, 4.2, -1.5, 1.2, L(rgb(196, 198, 196)), true);
  shopFront(east, 12, east.len - 0.4, 0.05, 4.6, -0.3, ['cafe', 'bank', 'cafe'], 12, { doors: [17, 27] }), east.rect('metal', 0, east.len, 4.6, Y0, -0.05, DK), east.rect('stone', 0, 12, -3, 4.6, 0, DK); for (const f of [sw, s1, s2, east]) f.rect('stone', 0, f.len, -3.2, f === east ? 0.05 : Y0, 0, DK);
  k.detail(() => { for (const f of [s1, s2]) for (let u = 2; u < f.len - 4; u += 6) f.box('metal', u, u + 3.4, 1.2, 4.2, 0, 0.1, L(rgb(96, 100, 104), 0, 0.12), true); for (const f of [west, north, east]) camera(f, 1, 5, 0.06); north.wash(1, north.len - 1, 0.1, 7, 0.06, rgb(56, 52, 44)), west.wash(1, 24, 0.1, 7, 0.06, rgb(56, 52, 44)); });
  north.letters('sogong_grain', 8, 5.2, 0.7, { col: rgb(206, 206, 200), d: 0.1, t: 0.1, night: 1.3 }), west.letters('sogong_grainen', 17, 4.55, 0.42, { col: rgb(206, 206, 200), d: 0.06, t: 0.06, night: 1.2 });
  // ---- 퇴계로: pines in two ragged rows over grass, a hedge, a rail of steel; at the corner the glass hood of the sunken way and a box of zinc
  const q = new Plan(k, [5093.2, -342.1], [5045.8, -338]); yard(q, -3, 50, 0, 2.6, land, rgb(150, 148, 142), { slab: 0.6, band: 6 }), yard(q, -3, 42, 2.6, 7.4, land, rgb(96, 104, 66), { slab: 0, m: 'conc', y: 0.06 });
  drape(k, land, () => {
    for (let i = 0; i < 11; i++) { const c = q.xz(1 + i * 3.7 + rnd(), 3.8 + (i % 2) * 2.3); k.pine(c[0], 0, c[1], 8 + 2.4 * rnd(), 300 + i); }
    k.detail(() => { for (let u = -2; u < 41; u += 1.1) k.shrub(...xz3(q, u, 6.9), 0.42, Math.round(u * 21)); for (let u = -2.6; u < 41; u += 1.9) { const a = q.p(u, 0, 7.6), b = q.p(u + 1.9, 0, 7.6); k.bar('metal', a, [a[0], 0.85, a[2]], 0.05, 0.05, L(STEEL)); for (const h of [0.45, 0.85]) k.bar('metal', [a[0], h, a[2]], [b[0], h, b[2]], 0.04, 0.04, L(STEEL)); } for (const u of [8, 20, 32]) bench(k, q.xz(u, 2.9), q.xz(u + 2, 2.9), { wood: true }); for (const u of [3, 27, 45]) post(k, ...q.xz(u, 2.5), 5, q.yaw + 1.57); });
    // the zinc porch and a bed by it, off the north-east corner
    const c = new Plan(k, q.xz(-6.2, -1), q.xz(-2.2, -1)); for (const u of [0, 3.7]) k.block('metal', c.rect(u, u + 0.3, -6, 0), -0.6, 3.5, L(rgb(92, 98, 104), 1, 1.2)); k.block('metal', c.rect(-0.2, 4.2, -6.3, 0.3), 3.5, 3.9, L(rgb(100, 106, 112), 1, 1), true), downlights(c.face(0, 0, 4, 0), 0.5, 3.5, -5, -0.5, 3.5, 2, 3);
    bed(k, q.rect(-9.6, -7, -12, -2), { h: 0.5, seed: 33, pines: [5], dense: 1.3, col: rgb(120, 120, 116) });
  }), void DARK;
}
const xz3 = (p: Plan, u: number, v: number): V3 => p.p(u, 0, v);
