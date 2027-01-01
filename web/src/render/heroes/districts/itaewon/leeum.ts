// The museum on the hill: the terracotta drum, the rusted steel boxes and the folded black box
// (docs/districts/itaewon.md 1-7..9). Plans from the map's outlines, heights off the photographs.
import { Face, rgb, type Kit, type V2, type V3 } from '../../kit';
import { ball } from '../../indoors';
import { bollard, camera, coping, door, grille, pipe, roofKit, sconce, unit, win } from './extras';
import { foot, L, sheet, skin } from './parts';

const run = (k: Kit, r: V2[], fn: (f: Face, i: number) => void, open = false) => r.forEach((p, i) => {
  if (open && i === r.length - 1) return;
  fn(new Face(k, p, r[(i + 1) % r.length]), i);
});

/** Drum and block of long terracotta tiles. */
export function drum(k: Kit) {
  const C: V2 = [6477, 2073], T = L(rgb(124, 78, 63), 0.24, 0.6), T2 = L(rgb(110, 69, 57), 0.24, 0.6), H = 15, N = 56, R = (y: number) => 11.5 + (1.9 * y) / H;
  const P = (j: number, y: number, r = R(y)): V3 => [C[0] + Math.cos((-j / N) * 6.2832) * r, y, C[1] + Math.sin((-j / N) * 6.2832) * r];
  foot(k, Array.from({ length: 28 }, (_, i) => [C[0] + Math.cos(i * 0.2244) * 11.7, C[1] + Math.sin(i * 0.2244) * 11.7] as V2), 3, L(rgb(168, 160, 146), 0.9, 0.9));
  // courses of tiles, each leaning a finger's breadth out over the one below
  const rows = 25, h = H / rows, arc = (13 * 6.2832) / N;
  for (let i = 0; i < rows; i++) {
    const y = i * h, row = (yy: number, r: number) => Array.from({ length: N }, (_, j) => P(j, yy, r));
    const uv = (v: number) => Array.from({ length: N }, (_, j) => [j * arc, v] as V2);
    skin(k, 'brick', [row(y, R(y)), row(y + h, R(y + h) + 0.07)], i % 2 ? T : T2, { closed: true, uv: [uv(i * 0.6), uv(i * 0.6 + 0.6)] });
    k.detail(() => skin(k, 'brick', [row(y + h, R(y + h) + 0.07), row(y + h, R(y + h))], T2, { closed: true, flip: true }));
  }
  const top = Array.from({ length: N }, (_, j) => { const q = P(j, 0, R(H) + 0.18); return [q[0], q[2]] as V2; });
  k.block('metal', top, H, H + 0.22, L(rgb(70, 62, 58)), true, L(rgb(150, 146, 140)));
  // the block: six stepped cuts in the top of the wall, pines on the roof
  const ring: V2[] = [[6440, 2075], [6446.2, 2083.4], [6467, 2077.2], [6481.5, 2060.5], [6480.8, 2059.6]], B = 16.6;
  run(k, ring, (f, i) => {
    if (i === 2) return;
    const cuts = i === 1 ? [5.2, 8.6, 12, 15.4, 18.8] : i === 4 ? [6, 11, 16, 21, 26, 31, 36] : [];
    const w = f.len, edge: V2[] = [[0, 0], [w, 0], [w, B]];
    for (const u of [...cuts].reverse()) edge.push([u + 0.45, B], [u + 0.45, B - 1.5], [u + 0.75, B - 1.5], [u + 0.75, B - 2.6], [u + 1.1, B - 2.6], [u + 1.1, B - 3.4], [u - 1.1, B - 3.4], [u - 1.1, B - 2.6], [u - 0.75, B - 2.6], [u - 0.75, B - 1.5], [u - 0.45, B - 1.5], [u - 0.45, B]);
    edge.push([0, B]);
    sheet(k, f, 'brick', edge, [], T);
    for (const u of cuts) {
      f.rect('brick', u - 1.1, u + 1.1, B - 3.4, B, -1.5, T2);
      // (at the back of every cut a tall window of the gallery behind, a lamp in its floor)
      win(k, f, { u0: u - 0.34, u1: u + 0.34, y0: B - 3.2, y1: B - 0.5 }, { deep: 0.05, m: 'brick', wall: T2, col: rgb(86, 96, 100), nu: 1, nv: 3, use: 3, d: -1.44 });
      k.detail(() => { const c = f.at(u, B - 3.39, -0.7); k.box('lamp', c[0], c[1], c[2], 0.08, 0.03, 0.08, 0, { col: rgb(255, 214, 158) }, true); f.wash(u - 1.05, u + 1.05, B - 3.35, B - 0.8, -1.38, rgb(70, 42, 22)); });
      for (const [a, b, x] of [[B - 3.4, B - 2.6, 1.1], [B - 2.6, B - 1.5, 0.75], [B - 1.5, B, 0.45]]) for (const s of [-1, 1]) {
        const q: [V3, V3, V3, V3] = [f.at(u + s * x, a, 0), f.at(u + s * x, a, -1.5), f.at(u + s * x, b, -1.5), f.at(u + s * x, b, 0)];
        k.quad('brick', ...(s < 0 ? q : (q.reverse() as typeof q)), T2);
      }
      k.quad('brick', f.at(u - 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, 0), f.at(u + 1.1, B - 3.4, -1.5), f.at(u - 1.1, B - 3.4, -1.5), T);
      for (const [x, y] of [[0.75, B - 2.6], [0.45, B - 1.5]]) k.quad('brick', f.at(u - x - 0.35, y, -1.5), f.at(u + x + 0.35, y, -1.5), f.at(u + x + 0.35, y, 0), f.at(u - x - 0.35, y, 0), T2);
    }
    k.detail(() => {
      for (let y = 0.9; y < B - 3.5; y += 0.6) f.box('brick', 0, w, y, y + 0.2, 0, 0.07, y % 1.2 < 0.6 ? T : T2);
      f.wash(0, w, 1, 11, 0.09, rgb(60, 32, 18));
    });
  });
  k.cap('conc', ring, B - 0.06, L(rgb(120, 122, 104), 1.2, 1.2));
  // on the drum: paving, the round skylight of the stair hall under a glass cone, smaller lights round it, a rail back from the edge
  const ro = (r: number, n = 24): V2[] => Array.from({ length: n }, (_, j) => [C[0] + Math.cos((-j / n) * 6.2832) * r, C[1] + Math.sin((-j / n) * 6.2832) * r] as V2);
  k.cap('stone', ro(R(H) - 0.5, 32), H + 0.235, L(rgb(112, 108, 100), 0.9, 0.9));
  k.block('metal', ro(3.4), H + 0.2, H + 0.85, L(rgb(88, 86, 82), 1, 0), true);
  for (let j = 0, q = ro(3.3); j < 24; j++) { const a = q[j], b = q[(j + 1) % 24], m = (H + 0.85) as number; k.tri('glass', [b[0], m, b[1]], [a[0], m, a[1]], [C[0], m + 1.2, C[1]], { col: rgb(104, 122, 128), aux: [0.02, 0, 0] }); }
  k.detail(() => {
    for (let j = 0, q = ro(3.3); j < 24; j += 2) k.bar('metal', [q[j][0], H + 0.87, q[j][1]], [C[0], H + 2.07, C[1]], 0.05, 0.06, L(rgb(92, 92, 90)));
    for (let j = 0, q = ro(7.2, 12); j < 12; j++) k.tube('metal', q[j][0], q[j][1], 0.45, H + 0.2, H + 0.55, L(rgb(96, 94, 90)), 12), ball(k, 'lamp', [q[j][0], H + 0.55, q[j][1]], 0.4, { col: rgb(206, 198, 176) }, 12, 0.35);
    const q = ro(R(H) - 1.1, 36); for (const y of [0.55, 1.05]) for (let j = 0; j < 36; j++) k.bar('metal', [q[j][0], H + 0.2 + y, q[j][1]], [q[(j + 1) % 36][0], H + 0.2 + y, q[(j + 1) % 36][1]], 0.03, 0.03, L(rgb(66, 62, 60)));
    for (const p of q) k.tube('metal', p[0], p[1], 0.02, H + 0.2, H + 1.25, L(rgb(66, 62, 60)), 5);
  });
  { // the ribbed grey slip between drum and block, grass and low lamps along the foot, the staff's door in the long back wall
    const bk = new Face(k, ring[4], ring[0]), lf = new Face(k, ring[0], ring[1]), fr = new Face(k, ring[1], ring[2]), GR = L(rgb(104, 112, 108));
    for (const [f, a, b] of [[fr, fr.len - 1.5, fr.len - 0.2]] as [Face, number, number][]) { f.box('metal', a, b, 0, 12.4, 0, 0.16, L(rgb(78, 86, 84)), true); k.detail(() => { for (let u = a + 0.05; u < b; u += 0.17) f.box('metal', u, u + 0.06, 0.1, 12.3, 0.16, 0.24, GR, true); }); }
    door(k, bk, bk.len - 5, bk.len - 3.1, 0.03, 2.3, 0.1, { leaves: 2, col: rgb(84, 62, 54), bar: 'push', kick: 0.9 }), bk.box('metal', bk.len - 5.05, bk.len - 3.05, 0, 2.35, 0.05, 0.09, L(rgb(70, 52, 46)), true);
    sconce(k, bk, bk.len - 5.4, 2.3, { d: 0.07 }), camera(k, bk, bk.len - 2.6, 3.4, 0.07), grille(k, bk, 8, 9.6, 0.8, 1.7, 0.07, rgb(96, 70, 60)), grille(k, bk, 12, 13.6, 0.8, 1.7, 0.07, rgb(96, 70, 60));
    for (const u of [0.5, 20, bk.len - 1]) pipe(k, bk, u, 0, B - 0.2, { d: 0.07, col: rgb(98, 66, 56) });
    unit(k, lf, 2, 0.1, 0.07), unit(k, lf, 3.1, 0.1, 0.07), camera(k, fr, 1.2, 4.2, 0.07);
    for (const f of [bk, lf, fr]) coping(k, f, B, { col: rgb(80, 66, 60) });
    roofKit(k, bk, 4, 30, -7, -3, B - 0.06, 71, 6);
    // the two mouths of the underground galleries' air, cut aslant, slats across them; a planted bed round the foot
    for (const [u, d, r, h] of [[3.2, 1.5, 0.62, 2.3], [5.1, 1.35, 0.5, 1.7]] as [number, number, number, number][]) {
      const q = fr.xz(u, d), n = 20, c = (y: number, cut: number): V3[] => Array.from({ length: n }, (_, j) => { const a = (-j / n) * 6.2832, x = Math.cos(a) * r, z = Math.sin(a) * r; return [q[0] + x, y - cut * (x * fr.n[0] + z * fr.n[1]), q[1] + z]; });
      skin(k, 'metal', [c(0, 0), c(h, 1)], L(rgb(84, 90, 96), 1, 0), { closed: true });
      k.detail(() => { for (let v = -0.9; v <= 0.9; v += 0.15) { const w = Math.sqrt(1 - v * v) * r, x = v * r, a = (s: number): V3 => [q[0] + fr.n[0] * x + fr.t[0] * s * w, h - x - 0.05, q[1] + fr.n[1] * x + fr.t[1] * s * w]; k.bar('metal', a(-1), a(1), 0.05, 0.07, L(rgb(50, 54, 58))); } });
    }
    for (let j = 0; j < N; j++) { const a = P(j, 0, 11.75), b = P(j + 1, 0, 11.75), c = P(j + 1, 0, 13.0), d = P(j, 0, 13.0), m: V2 = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2]; if (Math.hypot(m[0] - C[0], m[1] - C[1]) > 11 && j > 1 && j < 55) k.cap('conc', [a, b, c, d].map((t) => [t[0], t[2]] as V2), 0.05, L(rgb(70, 82, 52), 0, 0)); }
    k.detail(() => {
      for (let u = 0.8; u < fr.len - 2; u += 1.05) { const p = fr.xz(u, 0.45 + ((u * 7) % 1) * 0.25); k.shrub(p[0], 0.05, p[1], 0.28 + ((u * 3) % 1) * 0.2, Math.round(u * 13)); }
      for (let u = 1.5; u < fr.len - 2; u += 2.6) { const p = fr.at(u, 0.05, 0.95); k.box('metal', p[0], 0, p[2], 0.13, 0.1, 0.13, 0, L(rgb(48, 46, 46)), true), k.box('lamp', p[0], 0.1, p[2], 0.1, 0.015, 0.1, 0, { col: rgb(255, 206, 148) }); }
      for (let j = 0; j < N; j++) if (j % 3 === 0) { const p = P(j, 0, 12.5); k.box('metal', p[0], 0, p[2], 0.12, 0.09, 0.12, 0, L(rgb(48, 46, 46)), true), k.box('lamp', p[0], 0.09, p[2], 0.09, 0.015, 0.09, 0, { col: rgb(255, 206, 148) }); } else if (Math.sin(j * 9.1) > -0.35) { const p = P(j, 0, 12.35 + Math.sin(j * 5.3) * 0.2); k.shrub(p[0], 0.05, p[2], 0.26 + Math.abs(Math.sin(j * 3.7)) * 0.2, j * 17); }
    });
    for (const j of [4, 10, 46, 52]) { const p = P(j, 0, 13.3); bollard(k, p[0], 0, p[2], { h: 0.7, r: 0.05, col: rgb(84, 70, 64), lit: true }); }
  }
  k.detail(() => {
    const f = new Face(k, ring[1], ring[2]);
    for (let u = 3; u < 20; u += 2.9) { const q = f.xz(u, -2.2); k.shrub(q[0], B - 0.06, q[1], 1.05, Math.round(u * 31)); }
    // dusk light over the drum from its foot
    const b = k.buf('wash'), Y: [number, number][] = [[0.3, 1], [2.8, 0.55], [6.5, 0.22], [13, 0]];
    for (let j = 0; j < N; j++) for (let i = 0; i < 3; i++) {
      const [y0, a] = Y[i], [y1, c] = Y[i + 1], v = (q: number, y: number, s: number) => {
        const p = P(q, y, R(y) + 0.12);
        b.vert([p[0] - k.cx, p[1], p[2] - k.cz], [0, 1, 0], [0, 0], [0.15 * s, 0.068 * s, 0.025 * s], [0, 0, 0]);
      };
      v(j, y0, a), v(j + 1, y0, a), v(j + 1, y1, c), v(j, y0, a), v(j + 1, y1, c), v(j, y1, c);
    }
  });
}
