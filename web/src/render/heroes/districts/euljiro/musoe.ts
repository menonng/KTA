// 수하동: the steel maker's tower (2010, 28 storeys, 128 m): two blades of blue-green glass with a dark slot between them, the lower one cut off in a slope, a
// bent fin of rusted steel down the slot, a low house under a brown eave at its foot (docs/districts/euljiro.md section 10).
import { Face, rgb, rng, type Kit, type V2, type V3 } from '../../kit';
import { curtain, pad, tree } from '../yeouido/blocks';
import { cap3, L, Plan, roofKit, STEEL } from '../yeouido/parts';
import { bed, bench, bollards, camera, canopy, hall, post } from '../yeouido/street';
import { downlights, drape, rows, seq, shopFront, slats, yard } from '../jongno/downtown';
import { landOf } from '../jongno/downland';
import { MUSOE_ON } from './pavements';

const TEAL = rgb(36, 76, 88), DARK = rgb(22, 38, 48), LINE = rgb(74, 104, 112), RUST = rgb(108, 66, 46), EAVE = rgb(92, 62, 46), STONE = rgb(140, 136, 128);

export function musoe(k: Kit) {
  const FH = 4.2, Y0 = 9.4, H = 128, land = landOf('musoe', MUSOE_ON), rnd = rng(37);
  // ---- the north blade: 43 by 17 m, one sheet, a narrow opening window in every storey near both ends and a wide clear strip between
  const N: V2[] = [[5138, -1094], [5181.3, -1093.7], [5181, -1078], [5138, -1078.3]], nf = new Face(k, N[1], N[0]), T = Y0 + 27 * FH;
  for (const f of k.faces(N)) {
    curtain(f, 0, f.len, Y0, T, 0, { w: 1.45, h: FH / 2, col: TEAL, line: 0.02, rail: [0.06, 0.06], railCol: LINE, fin: [0.04, 0.05], finCol: LINE }), f.glass(0, f.len, T, H, 0, { nu: Math.round(f.len / 1.45), nv: 2, col: rgb(58, 98, 108), line: 0.02, use: -1 });
    if (f.len > 30) for (let j = 0; j < 26; j++) { const y = Y0 + j * FH + 1.1; for (const [a, b] of [[6, 7.6], [f.len - 9.2, f.len - 7.6], [13, 26]]) f.glass(a, b, y, y + 1.7, 0.03, { nu: Math.round((b - a) / 1.5), nv: 1, col: rnd() < 0.3 ? rgb(70, 106, 112) : DARK, line: 0.04, use: 0 }), b - a < 3 && k.detail(() => f.frame({ u0: a, u1: b, y0: y, y1: y + 1.7 }, 0.03, 0.07, 0.07, L(LINE))); }
    k.detail(() => { for (let u = 2.9; u < f.len; u += 5.8) slats(f, u, 1, 1, 0.07, Y0, H, 0, 0.1, L(rgb(96, 126, 132))); });
  }
  nf.rect('metal', 11, 29, 117.4, 120.4, 0.05, L(rgb(20, 22, 26), 0, 0.3)), nf.letters('euljiro_musoe', 20, 122.6, 2.6, { col: rgb(204, 176, 176), side: rgb(120, 40, 40), d: 0.12, t: 0.22, day: 0.25, night: 1.6 });
  k.roof('metal', N, H, 4, 0.3, L(LINE, 1.45, 0)); const p = new Plan(k, N[0], N[1]); roofKit(p, 4, 30, 3, 13, H - 4, 81), pad(k, p.xz(34, 7.8), 5.6, H + 0.1, p.yaw);
  // ---- the slot: black glass three metres back, and the rusted fin in its east end, which bows out as it comes down
  const slot: V2[] = [[5141, -1078.2], [5178, -1078], [5177.6, -1075.2], [5141, -1075.4]]; for (const f of k.faces(slot)) if (f.len < 6) curtain(f, 0, f.len, Y0, 116, 0, { w: 1.4, h: FH, col: rgb(12, 16, 20), fin: [0.05, 0.06] }); k.cap('metal', slot, 116, L(rgb(40, 44, 48)));
  const bow = (y: number) => 0.6 + 3.1 * Math.max(0, 1 - y / 46) ** 2; for (let i = 0; i < 26; i++) { const a = i * 4.2, b = (i + 1) * 4.2, P = (y: number, e: number, z: number): V3 => [5177.6 + e, y, z]; for (const [z, t] of [[-1078.1, -1], [-1077.3, 1]] as const) { const q: [V3, V3, V3, V3] = [P(a, 0, z), P(a, bow(a) + 0.9, z), P(b, bow(b) + 0.9, z), P(b, 0, z)]; t > 0 ? k.quad('metal', ...q, L(RUST, 0, 2.1)) : k.quad('metal', q[1], q[0], q[3], q[2], L(RUST, 0, 2.1)); } k.quad('metal', P(a, bow(a) + 0.9, -1077.3), P(a, bow(a) + 0.9, -1078.1), P(b, bow(b) + 0.9, -1078.1), P(b, bow(b) + 0.9, -1077.3), L(RUST, 0, 2.1)); }
  // ---- the south blade: dark glass in strong level bands, its head a slope from 108 m at the slot to 92 at the street
  const S: V2[] = [[5122.4, -1057], [5129.6, -1075.4], [5179, -1075], [5180.4, -1059.6]], yAt = (z: number) => 108 - ((z + 1075.4) * 16) / 18.4;
  for (const f of k.faces(S)) {
    const n = Math.max(1, Math.round(f.len / 4.4)); for (let i = 0; i < n; i++) { const a = (i * f.len) / n, b = ((i + 1) * f.len) / n, h0 = yAt(f.xz(a)[1]), h1 = yAt(f.xz(b)[1]), lo = Y0 + Math.floor((Math.min(h0, h1) - Y0) / FH) * FH; f.glass(a, b, Y0, lo, 0, { nu: Math.max(1, Math.round((b - a) / 1.45)), nv: Math.round((lo - Y0) / FH) * 2, col: DARK, line: 0.025 }), k.quad('glass', f.at(a, lo, 0), f.at(b, lo, 0), f.at(b, h1, 0), f.at(a, h0, 0), { col: TEAL, aux: [-0.03, 0.03, -1] }, [[0, 0], [3, 0], [3, 1], [0, 1]]), k.bar('metal', f.at(a, h0, 0), f.at(b, h1, 0), 0.35, 0.4, L(rgb(70, 78, 82))); }
    rows(f, 0, f.len, seq(Y0, 20, FH), 0.5, 0, 0.16, L(rgb(54, 66, 72), 1.45, 0)), k.detail(() => slats(f, 0, Math.round(f.len / 2.9) + 1, f.len / Math.round(f.len / 2.9) - 0.002, 0.06, Y0, 91, 0, 0.1, L(rgb(70, 90, 98))));
  }
  cap3(k, 'metal', S.map(([x, z]) => [x, yAt(z) - 0.1, z] as V3), [0, 1, 0.4], L(rgb(62, 92, 100), 1.45, 2)); k.box('metal', 5154, 99, -1070.4, 14, 11.6, 3.6, 0, L(rgb(54, 62, 68), 1.5, 0.3));
  // ---- the foot: stone piers and a hall on the south and west; the low house to the north-east under its brown eave
  const DK = L(STONE, 1.3, 0.8), sf = new Face(k, S[0], S[3]), wf = new Face(k, S[1], S[0]), wn = new Face(k, N[0], N[3]), nn = nf;
  for (const [f, doors, turn, seed] of [[sf, [16, 27, 46], [21.5], 101], [wf, [12], [], 102]] as const) { hall(f, 0.2, f.len - 0.2, 0.04, Y0 - 0.7, { d: -0.8, deep: f === sf ? 10 : 7, doors: [...doors], turn: [...turn], seed, wall: rgb(160, 148, 130), ceil: rgb(150, 112, 82), lights: 'lines', bars: [4.8], lifts: f === sf ? 4 : 0, desk: f === sf ? 32 : NaN, gates: f === sf ? 5 : 0, people: f === sf ? 4 : 1, seats: [], open: f === sf ? [true, false] : [false, true] }); for (let i = 0, n = Math.round(f.len / 7.2); i <= n; i++) f.box('stone', Math.max(0, (i * f.len) / n - 0.5), Math.min(f.len, (i * f.len) / n + 0.5), -1, Y0, -1, 0.05, DK); f.rect('stone', 0, f.len, -1, 0.04, 0.05, DK), f.rect('metal', 0, f.len, Y0 - 0.7, Y0, 0, L(rgb(70, 76, 80), 1.45, 0)), downlights(f, 1, f.len - 1, -0.7, -0.1, Y0 - 0.7, Math.round(f.len / 3), 1); }
  canopy(sf, 13.5, 29.5, 4.4, 2.2, rgb(78, 82, 86), { ties: 4 }), sf.letters('euljiro_musoeko', 38, 5.6, 0.85, { col: rgb(206, 202, 194), d: 0.1, t: 0.1, night: 1.3 });
  for (const f of [wn, nn.part(29, nn.len), new Face(k, [5138, -1078.3], [5129.6, -1075.4])]) f.rect('stone', 0, f.len, -1, Y0, 0, DK), k.detail(() => { for (let u = 1.4; u < f.len - 3; u += 4.6) f.box('metal', u, u + 2.8, 0.5, 3.2, 0, 0.08, L(rgb(96, 102, 106), 0, 0.12), true); });
  const low: V2[] = [[5190.4, -1059.4], [5180.6, -1059.6], [5181.4, -1094], [5152, -1094.2], [5152, -1102.2], [5158, -1102.6], [5162.9, -1112.6], [5190.2, -1107.2], [5189.6, -1101.4]], LH = 9.2;
  for (const f of k.faces(low)) { const m = f.xz(f.len / 2), inner = (Math.abs(m[0] - 5181) < 1.2 && m[1] > -1094) || (Math.abs(m[1] + 1094.1) < 0.4 && m[0] > 5152.5); if (inner) continue;
    f.rect('stone', 0, f.len, -1, 0.05, 0.04, DK); if (f.len > 9) { const e = Math.min(f.len - 0.4, 21); f.len > 20 ? shopFront(f, 0.4, e, 0.05, 4.4, -0.1, ['cafe', 'bakery', 'clothes'], 51 + Math.round(f.len), { doors: [5, 14], col: rgb(60, 48, 40) }) : f.rect('stone', 0, f.len, 0.05, 4.4, 0, DK); if (f.len - e > 1) f.glass(e, f.len, 0.05, 4.4, -0.1, { nu: Math.round((f.len - e) / 1.5), nv: 2, col: rgb(54, 50, 44), line: 0.05, use: 2 }); f.glass(0, f.len, 4.9, LH - 1, -0.3, { nu: Math.round(f.len / 1.4), nv: 1, col: rgb(150, 112, 62), line: 0.05, use: 3 }), slats(f, 0.1, Math.floor(f.len / 0.7), 0.7, 0.12, 4.9, LH - 0.9, -0.3, 0.1, L(rgb(120, 88, 62))); f.box('metal', 0, f.len, 4.4, 4.9, -0.2, 0.3, L(rgb(70, 52, 42), 2, 0), true); } else f.rect('stone', 0, f.len, 0.05, LH - 1, 0, DK);
    f.box('metal', -0.9, f.len + 0.9, LH - 0.9, LH, -0.3, 1.5, L(EAVE, 2.4, 0), true), k.detail(() => { f.wash(0.5, f.len - 0.5, LH - 1, 5, 0.12, rgb(120, 84, 48)), camera(f, 0.8, 4.2, 0.1); }); }
  cap3(k, 'metal', low.map(([x, z]) => [x, LH - 0.05, z] as V3).slice(0, 1).concat([]), [0, 1, 0], L(EAVE)), k.cap('metal', low, LH - 0.02, L(EAVE, 2.4, 0.6)); k.detail(() => { for (let i = 0; i < 4; i++) k.box('metal', 5184.6, LH, -1068 - i * 6, 1.3, 1.3, 1.7, 0, L(rgb(140, 142, 140), 0.16, 0)); });
  // ---- round it: the plaza at the west point with trees in beds, benches, lamps
  const q = new Plan(k, [5121.4, -1056.8], [5180.6, -1059.4]); yard(q, 0, 69, 0.2, 3.2, land, rgb(154, 150, 142), { slab: 0.6, band: 7 }); yard(new Plan(k, [5129.2, -1076.4], [5121.8, -1057.4]), 0, 20, 0.3, 2.4, land, rgb(154, 150, 142), { slab: 0.6 });
  drape(k, land, () => { bed(k, [[5130.6, -1077.6], [5137.2, -1079.8], [5137, -1088], [5131.8, -1087.4]], { h: 0.5, seed: 61, pines: [7, 6.4], dense: 1 }); for (const [i, u] of [6, 20, 34, 48, 62].entries()) tree(k, ...q.xz(u, 2.4), 7 + (i % 2), 440 + i); k.detail(() => { bench(k, [5130.4, -1081], [5130.4, -1083.2], { wood: true }), post(k, 5125.6, -1070, 5, 2.6), bollards(k, q.xz(1, 2.9), q.xz(14, 2.9), 8); }); }), void STEEL;
}
