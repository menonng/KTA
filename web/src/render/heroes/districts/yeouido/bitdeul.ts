// What stands where the old broadcaster did: three towers of homes woven of white bars, the office tower of blue-green glass
// beside them, the garden with its pond between all four (docs/districts/yeouido.md section 9).
import { fitOut, type Trade } from '../../trades';
import { disc, I } from '../../indoors';
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bench, bollards, camera, crane, hall, paving, post } from './street';
import { curtain, facing, top, tree } from './blocks';
import { DARK, L, Plan, roofKit, STEEL } from './parts';

const WHITE = rgb(176, 175, 169), PANE = rgb(40, 50, 54), BROWN = rgb(52, 46, 44), AQUA = rgb(26, 62, 70);

/** The weave: lying bars two bays long, three to a block, beside standing ones three storeys high, every block shifted over the one below. */
function weave(f: Face, y0: number, y1: number, seed: number, out: boolean) {
  const k = f.k, nb = Math.max(2, Math.round(f.len / 3.02)), B = f.len / nb, ns = Math.round((y1 - y0) / 3.1), H = (y1 - y0) / ns, R = rng(seed), w = L(WHITE, 3.02, 3.1), b = Math.min(0.5, B * 0.17);
  f.rect('metal', 0, f.len, y0, y1, 0, w);
  const cells: [number, number, number, number, boolean][] = [];
  for (let j = 0; j < ns; j += 3) {
    const r = Math.min(3, ns - j), s = Math.floor(R() * 3);
    for (let i = -s; i < nb; i += 3) {
      const a = Math.max(0, i), c = Math.min(nb, i + 2);
      if (c > a) for (let q = 0; q < r; q++) cells.push([a * B, c * B, y0 + (j + q) * H, y0 + (j + q + 1) * H, c - a > 1]);
      if (i + 2 >= 0 && i + 2 < nb) cells.push([(i + 2) * B, (i + 3) * B, y0 + j * H, y0 + (j + r) * H, false]);
    }
  }
  for (const [a, c, e, g, lying] of cells) f.glass(a + b, c - b, e + b, g - b, 0.1, { nu: lying ? 4 : 2, nv: Math.max(1, Math.round((g - e) / H)), col: PANE, use: 1, line: 0.0115, dark: true });
  k.detail(() => {
    // near by the bars stand before the glass, and a leaf or two of each window is a brown louvre
    for (const [a, c, e, g, lying] of cells) {
      const D = 0.34, h = { u0: a + b, u1: c - b, y0: e + b, y1: g - b };
      for (const q of [[a, c, e, e + b], [a, c, g - b, g], [a, a + b, e + b, g - b], [c - b, c, e + b, g - b]]) f.rect('metal', q[0], q[1], q[2], q[3], D, w);
      f.reveal('metal', h, D - 0.1, w, D);
      const p = (c - a - 2 * b) / (lying ? 4 : 2), i = Math.floor(R() * (lying ? 4 : 2)), rows = Math.round((g - e) / H), t = (g - e - 2 * b) / rows;
      for (let q = 0; q < rows; q++) f.rect('metal', a + b + i * p, a + b + (i + 1) * p, e + b + q * t, e + b + (q + 1) * t, 0.17, L(BROWN, 0, 0.16));
    }
    // (the corners of the near skin)
    for (const u of [0, f.len]) { const P = [f.at(u, y0, u ? 0.34 : 0), f.at(u, y0, u ? 0 : 0.34), f.at(u, y1, u ? 0 : 0.34), f.at(u, y1, u ? 0.34 : 0)] as const; k.quad('metal', ...P, w); }
  });
  // white boxes that stand out of it, a balcony in each
  if (out) for (const [a, c, e, g, lying] of cells) {
    if (!lying || R() > 0.13 || g > y0 + (y1 - y0) * 0.72) continue;
    const t = 1.5; f.box('metal', a, c, e - 0.1, e + 0.35, 0, t, w), f.box('metal', a, c, g - 0.35, g + 0.1, 0, t, w), f.box('metal', a, a + 0.35, e + 0.35, g - 0.35, 0, t, w), f.box('metal', c - 0.35, c, e + 0.35, g - 0.35, 0, t, w);
    k.detail(() => { f.pane(a + 0.35, c - 0.35, e + 0.35, e + 1.4, t - 0.1, 0.1, 1), f.box('metal', a + 0.35, c - 0.35, e + 1.4, e + 1.46, t - 0.14, t - 0.06, L(STEEL)); });
  }
}
interface Home { ring: V2[]; H: number; seed: number; sign: [number, number]; garden: [number, number]; shops: Trade[] }
/** One of the towers: shops and doors between broad white piers, two storeys of wide frames, the weave, an open frame at the head. */
function homes(k: Kit, t: Home) {
  const F = k.faces(t.ring), LOW = 5.2, MID = 14.6, HEAD = t.H - 6.2, w = L(WHITE, 3, 1.55), gardens = F.filter((f) => f.n[0] * t.garden[0] + f.n[1] * t.garden[1] > 0.6), name = facing(F, t.sign[0], t.sign[1], 12);
  let shops = 0;
  F.forEach((f, q) => {
    const inner = gardens.includes(f), n = Math.max(1, Math.round(f.len / 6.2)), B = f.len / n;
    weave(f, MID, HEAD, t.seed + q * 17, inner);
    // the head: a frame through which one sees the sky, a band of dark glass behind it
    for (let i = 0; i <= n * 2; i++) { const u = (i * B) / 2; f.box('metal', Math.max(0, u - 0.3), Math.min(f.len, u + 0.3), HEAD, t.H, -0.7, 0.34, w, true); }
    f.box('metal', 0, f.len, t.H - 0.9, t.H, -0.7, 0.34, w, true), f.box('metal', 0, f.len, HEAD - 0.1, HEAD + 0.5, -0.7, 0.34, w, true);
    // the two storeys over the ground: wide frames of stone, brown louvres in some
    for (let i = 0; i < n; i++) for (const [a, b] of [[LOW + 0.9, 9.9], [10.5, MID - 0.3]]) { const u = i * B + 0.55, v = (i + 1) * B - 0.55; if ((i + q + (a > 10 ? 1 : 0)) % 4 === 1) { f.rect('metal', u, v, a, b, -0.45, L(BROWN, 0, 0.22)); } else f.glass(u, v, a, b, -0.45, { nu: 4, nv: 2, col: PANE, use: 1 }); f.reveal('stone', { u0: u, u1: v, y0: a, y1: b }, 0.45, w, 0.34); }
    f.wall('stone', 0, f.len, LOW, MID, Array.from({ length: n }, (_, i) => [[LOW + 0.9, 9.9], [10.5, MID - 0.3]].map(([y0, y1]) => ({ u0: i * B + 0.55, u1: (i + 1) * B - 0.55, y0, y1 }))).flat(), w, 0.34);
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * B - 0.55), Math.min(f.len, i * B + 0.55), 0, LOW, -0.5, 0.34, L(shade(WHITE, 0.94), 1.5, 1.1));
    for (let i = 0; i < n; i++) {
      const u = i * B + 0.55, v = (i + 1) * B - 0.55;
      if (inner && shops < 7) {
        const door = shops === 1; shops++;
        if (door) { hall(f, u, v, 0.05, 4.4, { d: -0.45, deep: 6.5, floor: rgb(176, 168, 156), wall: rgb(150, 124, 96), ceil: rgb(212, 206, 196), lights: 'discs', col: rgb(60, 56, 52), doors: [(u + v) / 2], desk: NaN, lifts: 2, gates: 0, people: 1, seed: t.seed }); }
        else { fitOut(k, f, u, v, 0.05, 3.7, -0.45, t.shops, t.seed + shops); k.detail(() => { const c = L(rgb(54, 50, 48)); for (let s = 0; s <= 3; s++) f.box('metal', u + ((v - u) * s) / 3 - 0.035, u + ((v - u) * s) / 3 + 0.035, 0, 3.7, -0.5, -0.36, c); f.box('metal', u, v, 0.03, 0.16, -0.5, -0.36, c), f.box('metal', u, v, 2.5, 2.58, -0.5, -0.36, c); f.box('metal', u, v, 3.7, 4.4, -0.45, -0.25, L(rgb(44, 42, 42), 3, 0)), f.sign(['bd_shop1', 'bd_shop2', 'bd_shop3'][shops % 3], (u + v) / 2, 4.05, 0.5, -0.24), f.box('metal', u + 0.9, u + 1, 1, 1.6, -0.36, -0.28, L(rgb(196, 198, 198))); }); }
        k.detail(() => f.wash(u, v, 4.5, 2.6, -0.2, rgb(110, 90, 64)));
      } else if ((i + q) % 3 === 0) f.rect('metal', u, v, 0, 4.4, -0.35, L(BROWN, 0, 0.18)); else { f.glass(u, v, 0.1, 4.4, -0.45, { nu: 3, nv: 1, col: rgb(74, 78, 78), use: 2 }); k.detail(() => f.box('metal', u, v, 2.5, 2.6, -0.45, -0.34, L(DARK))); }
      f.rect('metal', u, v, 4.4, LOW, -0.3, L(rgb(70, 66, 62), 1.5, 0));
    }
    f.box('stone', 0, f.len, LOW - 0.5, LOW + 0.3, 0, inner ? 2.2 : 0.5, L(WHITE, 3, 0), true);
    if (inner) k.detail(() => { f.pane(0.1, f.len - 0.1, LOW + 0.3, LOW + 1.3, 2.1, 0.08, 1), f.box('metal', 0, f.len, LOW + 1.3, LOW + 1.36, 2.06, 2.14, L(STEEL)); for (let u = 1.2; u < f.len - 1; u += 2.2) k.shrub(...f.at(u, LOW + 0.25, 1.2), 0.5, t.seed + Math.round(u * 9)); for (let u = 1.5; u < f.len; u += 3) disc(k, f.at(u, LOW - 0.52, 1.2), 0.11, I(rgb(255, 232, 196), 0.3, 3), 8); });
  });
  name.letters('yeouido_bitdeul', name.len / 2, t.H - 4.4, 2.5, { col: rgb(210, 208, 200), d: 0.42, t: 0.25, night: 1.7, day: 0.1, fit: Math.min(name.len - 2, 14) });
  k.cap('conc', t.ring, HEAD + 0.1, L(rgb(120, 122, 118)));
  // the core over the roof, dark panels, its gear
  const X = t.ring.reduce((a, p) => a + p[0], 0) / t.ring.length, Z = t.ring.reduce((a, p) => a + p[1], 0) / t.ring.length;
  k.box('metal', X, HEAD, Z, 7, 5.4, 5.5, -0.127, L(rgb(70, 72, 74), 1.5, 1.8)), k.detail(() => { k.box('metal', X + 1, HEAD + 5.4, Z, 2, 1.4, 1.6, -0.127, L(rgb(170, 172, 168))); crane(k, X - 9, HEAD, Z, [-0.99, -0.12], 7, 6); });
}
const A: V2[] = [[428.4, 3666.4], [426.5, 3680.7], [434.5, 3681.8], [432.6, 3695.3], [441.4, 3696.5], [439.8, 3708.2], [400.9, 3703.1], [402.1, 3694.5], [392.9, 3693.3], [395.4, 3674.3], [411.1, 3676.3], [412.6, 3664.3]];
const B: V2[] = [[387.6, 3701.9], [384.8, 3722.8], [396.9, 3724.5], [394.5, 3742.1], [368.7, 3738.7], [369.9, 3729.7], [353.6, 3727.4], [355.4, 3714.6], [364.3, 3715.8], [366.6, 3699.2]];
const C: V2[] = [[366.8, 3663.2], [369.6, 3641.2], [351.8, 3638.9], [357.2, 3596.7], [380.7, 3599.7], [378.1, 3619.8], [400.4, 3622.7], [394.6, 3666.7]];
export const homesA = (k: Kit) => {
  homes(k, { ring: A, H: 166, seed: 5, sign: [0.13, -1], garden: [-1, -0.13], shops: ['cafe', 'clothes', 'bakery'] });
  // the glazed bridge to the next tower, on the level of the terraces
  const a: V2 = [401.6, 3700.5], b: V2 = [393.6, 3724.2], f = new Face(k, a, b), g = new Face(k, f.xz(f.len, -3.2), f.xz(0, -3.2));
  for (const e of [f, g]) { curtain(e, 0, e.len, 6.9, 10.1, 0, { w: 2, h: 3.2, col: rgb(54, 62, 66), fin: [0.12, 0.1], finCol: rgb(66, 66, 66) }); for (const y of [6.2, 10.1]) e.box('metal', 0, e.len, y, y + 0.7, -0.2, 0.15, L(rgb(70, 70, 70), 2, 0)); }
  const r = [f.xz(0), f.xz(f.len), f.xz(f.len, -3.2), f.xz(0, -3.2)]; k.cap('metal', r, 6.2, L(rgb(120, 116, 108), 1, 1), true), k.cap('metal', r, 10.8, L(rgb(110, 112, 110)));
};
export const homesB = (k: Kit) => homes(k, { ring: B, H: 169, seed: 61, sign: [-0.13, 1], garden: [0.13, -1], shops: ['bakery', 'beauty', 'cafe'] });
export const homesC = (k: Kit) => homes(k, { ring: C, H: 157, seed: 113, sign: [-1, -0.13], garden: [-0.13, 1], shops: ['books', 'cafe', 'clothes'] });

/** The office tower, 31 storeys: its northern half 168 m, black panels that make current over its upper sides, the southern 138 m; the glass stands on round white columns. */
export function dotTower(k: Kit) {
  const p = new Plan(k, [314.1, 3637.1], [338.4, 3640.2]), FOOT = 11.2, H = 168, LOW = 138, tall = p.rect(0, 24.5, 0, 25.2), low: V2[] = [[24.5, 8.7], [43.8, 8.5], [43.8, 39.4], [12.2, 39.4], [12.2, 25.2], [24.5, 25.2]].map(([u, v]) => p.xz(u, v));
  const skinOf = (f: Face, a: number, b: number, y0: number, y1: number) => curtain(f, a, b, y0, y1, 0, { w: 1.5, h: 2.1, col: AQUA, fin: [0.07, 0.24], rail: [0.08, 0.1], finCol: rgb(150, 172, 176), rows: 2 });
  const inside = (f: Face, y: number, u = f.len / 2) => { const q = f.xz(u, 0.5), ring = y > LOW ? [] : [tall, low]; return ring.some((r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > q[1] !== r[j][1] > q[1] && q[0] < ((r[j][0] - r[i][0]) * (q[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }); };
  for (const f of k.faces(tall)) {
    // (where the lower half leans on it only what rises over that is seen)
    const hid = inside(f, 50, f.len * 0.25), hid2 = inside(f, 50, f.len * 0.75), y0 = FOOT;
    if (hid && hid2) skinOf(f, 0, f.len, LOW, H); else if (hid || hid2) { const c = hid ? (f.n[1] > 0.5 ? 12.3 : 16.7) : f.n[1] > 0.5 ? 12.2 : 8.7; if (hid) skinOf(f, 0, c, LOW, H), skinOf(f, c, f.len, y0, H); else skinOf(f, 0, c, y0, H), skinOf(f, c, f.len, LOW, H); } else skinOf(f, 0, f.len, y0, H);
    if (f.n[1] > 0.5 || f.n[0] < -0.5) { const s = f.n[1] > 0.5; for (const [a, b] of s ? [[0.4, 0.94]] : [[0.06, 0.2], [0.26, 0.9]]) { const c = f.len * a, e = f.len * b, n = Math.round((e - c) / 1.5), w = (e - c) / n; for (let i = 0; i < n; i++) f.box('metal', c + i * w + 0.06, c + (i + 1) * w - 0.06, LOW + 1.5, H - 6, 0, 0.16, L(rgb(28, 32, 40), 0.72, 1.05)); } }
    f.letters('yeouido_anchor', f.len * (f.n[0] < -0.5 ? 0.5 : 0.3), H - 4.4, 2, { col: rgb(212, 214, 212), d: 0.34, t: 0.25, night: 1.7, day: 0.12 });
  }
  const SL: [number, number] = [50.6, 54.8];
  for (const f of k.faces(low)) {
    if (inside(f, 50)) continue;
    skinOf(f, 0, f.len, FOOT, SL[0]), skinOf(f, 0, f.len, SL[1], LOW);
    // the storey cut open: a terrace with plants behind a rail of glass
    f.glass(0, f.len, SL[0], SL[1], -2.4, { nu: Math.round(f.len / 1.5), nv: 2, col: shade(AQUA, 0.6) });
    k.detail(() => { f.pane(0.1, f.len - 0.1, SL[0] + 0.2, SL[0] + 1.35, -0.1, 0.06, 1); f.box('metal', 0, f.len, SL[0] + 1.35, SL[0] + 1.42, -0.14, -0.06, L(STEEL)); for (let u = 1; u < f.len; u += 1.7) k.shrub(...f.at(u, SL[0] + 0.15, -0.9), 0.55, Math.round(u * 11)); });
  }
  const slotRing = low; k.cap('stone', slotRing, SL[0] + 0.1, L(rgb(150, 150, 146), 1.2, 1.2)), k.cap('metal', slotRing, SL[1], L(rgb(150, 152, 150), 1.5, 1.5), true);
  top(k, low, LOW + 0.9, 1, rgb(140, 158, 160)), top(k, tall, H + 1, 1.6, rgb(140, 158, 160)), roofKit(p, 3, 21, 4, 21, H - 0.6, 5), roofKit(p, 27, 42, 12, 36, LOW, 8);
  { const q = p.xz(21, 4); k.detail(() => { k.bar('metal', [q[0], H, q[1]], [q[0], H + 12, q[1]], 0.14, 0.14, L(STEEL)); const g = p.xz(5, 20); crane(k, g[0], H - 0.6, g[1], [-p.t[0], -p.t[1]], 8, 7); }); }
  // the foot: a soffit, round columns, the hall of glass two storeys high set back between them
  for (const r of [tall, low]) k.cap('metal', r, FOOT, L(rgb(196, 198, 194), 1.5, 1.5), true);
  const hallU: V2[] = [[3.4, 3.4], [21.1, 3.4], [21.1, 11.9], [40.4, 11.9], [40.4, 36], [15.6, 36], [15.6, 21.8], [3.4, 21.8]].map(([u, v]) => p.xz(u, v)), HF = k.faces(hallU);
  for (const f of HF) {
    if (f.len < 8) { curtain(f, 0, f.len, 0, FOOT, 0, { w: 2, h: 3.7, col: rgb(70, 86, 88), fin: [0.1, 0.16], finCol: rgb(140, 144, 142) }); continue; }
    const big = f.len > 20, m = f.len / 2, east = f.n[0] > 0.5, south = f.n[1] > 0.5;
    hall(f, 0.1, f.len - 0.1, 0.05, 6.4, { deep: 5.6, open: [true, true], floor: rgb(160, 156, 150), wall: rgb(186, 182, 172), ceil: rgb(206, 204, 198), lights: big ? 'zigzag' : 'lines', col: rgb(118, 122, 122), pane: 2, bars: [4.4], turn: big && (east || south) ? [m] : [], doors: big ? [m - 3, m + 3] : [m], seed: 200 + Math.round(f.len * 3), people: big ? 4 : 2, desk: south ? m : NaN, lifts: east ? 3 : 0, gates: east ? 4 : 0, seats: big ? [m * 0.35] : [] });
    curtain(f, 0, f.len, 6.5, FOOT, 0, { w: 2, h: 2.3, col: rgb(70, 86, 88), fin: [0.1, 0.16], finCol: rgb(140, 144, 142) });
    k.detail(() => { f.wash(0.3, f.len - 0.3, 6.4, 1, 0.1, rgb(96, 88, 70)), camera(f, f.len * 0.3, 5.2, 0.05); });
  }
  for (const [u, v] of [[1.3, 1.3], [12.2, 1.3], [23.2, 1.3], [1.3, 12.4], [1.3, 23.8], [13.7, 27], [13.7, 38], [24, 38], [33.4, 38], [42.3, 38], [42.3, 29], [42.3, 20], [42.3, 10.2], [33, 10.2]]) { const q = p.xz(u, v); k.tube('stone', q[0], q[1], 0.72, 0, FOOT, L(WHITE, 1.1, 1.4), 20), k.detail(() => k.tube('metal', q[0], q[1], 0.76, 0, 0.35, L(rgb(120, 122, 120)), 20)); }
  k.detail(() => { const c = p; for (let u = 2.4; u < 42; u += 3.2) for (const v of [10.1, 37.8]) if (v > 30 ? u > 14 : u > 24) disc(k, c.p(u, FOOT - 0.02, v), 0.14, I(rgb(255, 240, 214), 0.3, 4), 8); });
}

/** The garden: a pond with low jets, walks of pale slabs between beds with curved kerbs, young trees on props, round dark seats, steps in the lawn. */
export function bitdeulGarden(k: Kit) {
  const p = new Plan(k, [355, 3682], [386.7, 3686.1]);
  const blob = (u: number, v: number, a: number, b: number, n: number, s: number, t = 0): V2[] => Array.from({ length: n }, (_, i) => { const q = (i / n) * 6.2832, r = 1 + 0.16 * Math.sin(q * 3 + s) + 0.07 * Math.sin(q * 5 + s * 2); return p.xz(u + Math.cos(q + t) * a * r, v + Math.sin(q + t) * b * r); });
  paving(k, [[-3.6, 1.2], [5.8, 1.6], [5.8, 13], [10, 14.4], [31, 15.6], [38, 9], [38.4, -8], [12.6, -11.4], [12, -2], [-1, -0.9]].map(([u, v]) => p.xz(u, v)), rgb(152, 149, 142), 0.8);
  // pond: dark water in a kerb, six arcs of water
  const pond = blob(23.6, -1.6, 5.2, 3.4, 28, 0.6); k.ring('stone', pond, 0, 0.34, L(rgb(168, 165, 158), 1, 0)); const inner = blob(23.6, -1.6, 4.9, 3.1, 28, 0.6);
  k.cap('stone', pond, 0.34, L(rgb(176, 173, 166), 1, 0), false, [inner]), k.cap('glass', inner, 0.26, { col: rgb(40, 56, 60), aux: [0, 0, -1] });
  k.detail(() => { for (let i = 0; i < 6; i++) { const a = p.xz(20.4 + i * 1.3, 0.9 - (i % 2) * 0.5), b = p.xz(21.4 + i * 0.9, -3.4); let o: V3 | null = null; for (let j = 0; j <= 10; j++) { const t = j / 10, q: V3 = [a[0] + (b[0] - a[0]) * t, 0.3 + 4 * 1.25 * t * (1 - t), a[1] + (b[1] - a[1]) * t]; if (o) k.bar('face', o, q, 0.035, 0.035, { col: rgb(206, 216, 220), aux: [0.12, 0.5, 0] }); o = q; } } });
  const beds: [number, number, number, number, number][] = [[14, 6.6, 4.6, 3, 1], [29.5, 9.4, 4.8, 2.9, 2], [33.6, -2.6, 2.5, 4, 3], [15.6, -7, 2.4, 2.2, 4], [1.4, 7.6, 2.8, 4, 5]];
  beds.forEach(([u, v, a, b, s]) => {
    bed(k, blob(u, v, a, b, 22, s), { seed: s * 9, h: 0.46, col: rgb(176, 173, 166), dense: 0.9 });
    for (let i = 0; i < (a > 4 ? 3 : 2); i++) { const q = p.xz(u + Math.cos(i * 2.3 + s) * a * 0.5, v + Math.sin(i * 2.3 + s) * b * 0.5); tree(k, q[0], q[1], 5.4 + ((i + s) % 3) * 0.8, s * 5 + i, { props: true, y: 0.3 }); }
    k.detail(() => { for (const t of [0.6, 2.4]) { const q = p.xz(u + Math.cos(t + s) * (a + 0.55), v + Math.sin(t + s) * (b + 0.5)); k.tube('metal', q[0], q[1], 0.36, 0, 0.44, L(rgb(44, 54, 74)), 16); } });
  });
  k.detail(() => {
    for (const [u, v] of [[9.6, 3], [26, 4.6], [18.8, -4.6], [31, 3.4]]) { const q = p.xz(u, v); k.box('metal', q[0], 0, q[1], 0.16, 0.8, 0.1, p.yaw, L(rgb(34, 36, 38))), k.box('metal', q[0], 0.8, q[1], 0.2, 0.42, 0.04, p.yaw, L(rgb(200, 198, 190))); }
    for (const [u, v] of [[8, -0.6], [21, 8.6], [36.6, 4]]) { const q = p.xz(u, v); post(k, q[0], q[1], 4.2, p.yaw); }
    bench(k, p.xz(20, 12.4), p.xz(23, 12.8), { wood: true }), bench(k, p.xz(8, 9.6), p.xz(8.4, 12), { wood: true }), bollards(k, p.xz(-3, 2), p.xz(-3.2, 11), 4, 0.07, 0.8, true);
    // the slab with the name by the walk
    const f = new Face(k, p.xz(6.2, 1.4), p.xz(7.2, 1.5)); f.box('stone', 0, 1, 0, 2.3, -0.24, 0, L(rgb(158, 154, 146), 1, 0), true), f.letters('yeouido_bitdeul_ko', 0.5, 1.75, 0.16, { col: rgb(60, 58, 56), d: 0.005, t: 0.02, night: 0.3, day: 0 });
  });
}
