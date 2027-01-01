// The court of 황궁우: the gate of three brick arches with its stair of beasts towards the hotel, the walls beside it stepping down, sand, the
// low rails of stone round it, the three stone drums (석고, 1902), what is left of the altar's own rails, the brick hearth, boards and trees.
// The frame: `a` metres east of the hall's middle, `b` towards the gate (pavements.ts). Widths and heights from photographs taken straight at
// the gate from both sides (docs/districts/sogong.md).
import { Face, rgb, rng, shade, type Kit, type V2, type V3 } from '../../kit';
import { tree } from '../itaewon/extras';
import { archBand, archWall, type Arch } from '../jongno/parts';
import { landFrom } from './land';
import { FRONT, MID, RAILS, SHRINE_ON } from './pavements';
import { GRANITE, IRON, L, LIT, PALE, RED, add, beast, block, drape, lathe, limb, mid, pic, post, rail, saddle } from './timber';

const T = landFrom(SHRINE_ON);
const P = (a: number, b: number): V2 => [MID[0] + a * FRONT[1] + b * FRONT[0], MID[1] - a * FRONT[0] + b * FRONT[1]];
const at = (a: number, b: number, y: number): V3 => { const p = P(a, b); return [p[0], y, p[1]]; };
const g0 = (a: number, b: number) => T(...P(a, b));
const E: V2 = [FRONT[1], -FRONT[0]], W: V2 = [-E[0], -E[1]], F: V2 = FRONT, B: V2 = [-F[0], -F[1]];

const ST = L(GRANITE, 1.5, 0.5, 2), SM = L(shade(GRANITE, 1.08)), SLAB = L(shade(GRANITE, 0.98), 1.1, 0.7), BRICK = L(rgb(86, 79, 72), 0.3, 0.085, 0.5), SAND = L(rgb(150, 131, 102)), PAVE = L(rgb(122, 122, 118), 0.6, 0.6);
/** The gate: its middle `b`, half its depth, its floor over 0. */
export const GB = 31.8, GD = 0.95, GY = 0.62;
const WB = GB + 0.1;

export function court(k: Kit) {
  ground(k), gate(k), stair(k), walls(k), rails(k), drums(k), remains(k), hearth(k), boards(k), green(k);
}

function ground(k: Kit) {
  drape(k, 'conc', [P(-19.5, 31), P(14, 31), P(19.5, 21), P(17, 6), P(13, -4), P(7, -12), P(-3, -13.5), P(-10.5, -9), P(-14, -1), P(-15.3, 10), P(-20.5, 17.5)], T, 0.03, SAND);
  // the way from the gate to the stairs: grey slabs between lighter kerbs; the stone apron before the gate; the way along the wall
  const way = (a0: number, a1: number, b0: number, b1: number, h: number, l = PAVE) => drape(k, 'stone', [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)], T, h, l, 6);
  way(-1.05, 1.05, 12.2, 26.6, 0.055), way(-1.32, -1.05, 12.2, 26.6, 0.06, SM), way(1.05, 1.32, 12.2, 26.6, 0.06, SM), way(-19.5, -4.8, 27, 28.6, 0.055), way(4.8, 14, 27, 28.6, 0.055), way(-4.8, 4.8, 26.6, 30.4, 0.06, L(shade(PALE, 0.86), 0.9, 0.55, 2));
  // gutter of small stones round the terrace
  k.detail(() => { const R = rng(7); for (let i = 0; i < 90; i++) { const t = (i / 90) * 6.283, p = at(Math.sin(t) * 11.9, Math.cos(t) * 11.9, 0); k.box('conc', p[0], T(p[0], p[2]) - 0.02, p[2], 0.1 + 0.1 * R(), 0.07, 0.09, R() * 3, L(shade(GRANITE, 0.8 + 0.3 * R()))); } });
}

const ARCH: Arch[] = [{ u0: 0.55, u1: 2.3, y0: 0, y1: 2.06, spring: 1.18 }, { u0: 2.87, u1: 4.83, y0: 0, y1: 2.26, spring: 1.28 }, { u0: 5.4, u1: 7.15, y0: 0, y1: 2.06, spring: 1.18 }];
function gate(k: Kit) {
  const len = 7.7, H = ARCH.map((a) => ({ ...a, y0: GY, y1: a.y1 + GY, spring: a.spring + GY })), side = 2.62 + GY, top = 3.06 + GY, V0 = 2.2, V1 = 5.5;
  const out = new Face(k, P(-len / 2, GB + GD), P(len / 2, GB + GD)), inn = new Face(k, P(len / 2, GB - GD), P(-len / 2, GB - GD));
  const stone = L(shade(GRANITE, 0.94), 0.9, 0.55), thick = 0.42;
  for (const f of [out, inn]) {
    archWall(k, f, 'brick', 0, len, -0.9, side, H, BRICK, thick, stone), f.rect('brick', V0, V1, side, top, 0, BRICK);
    // granite up to where the arches spring, rings of wedge stones over them
    const pier = [[0, ARCH[0].u0], [ARCH[0].u1, ARCH[1].u0], [ARCH[1].u1, ARCH[2].u0], [ARCH[2].u1, len]];
    for (const [u0, u1] of pier) f.box('stone', u0, u1, -0.9, GY + 1.18, 0, 0.05, stone);
    for (const [i, a] of H.entries()) {
      archBand(f, a, i === 1 ? 0.4 : 0.34, 0.05, 'stone', L(shade(GRANITE, 1.05), 0, 0));
      k.detail(() => { const c = (a.u0 + a.u1) / 2, r = (a.u1 - a.u0) / 2, q = a.y1 - a.spring, w = i === 1 ? 0.4 : 0.34; for (let j = 0; j <= 9; j++) { const t = (Math.PI * j) / 9, e = (z: number, d: number) => f.at(c + Math.cos(t) * (r + z), a.spring + Math.sin(t) * (q + z), d); k.bar('conc', e(0.01, 0.052), e(w - 0.01, 0.052), 0.015, 0.008, L(shade(GRANITE, 0.5)), [f.n[0], 0, f.n[1]]); } });
    }
    k.quad('stone', f.at(0, GY - 0.02, 0.05), f.at(0, GY - 0.02, 0.05), f.at(0, GY - 0.02, 0.05), f.at(0, GY - 0.02, 0.05), SM);
    // rows of brick stepping out under each of the three roofs
    for (const [u0, u1, y] of [[-0.12, V0, side], [V1, len + 0.12, side], [V0 - 0.1, V1 + 0.1, top]]) for (let j = 0; j < 4; j++) f.box('brick', u0 - (u0 === V1 ? 0 : j * 0.05), u1 + (u1 === V0 ? 0 : j * 0.05), y - 0.3 + j * 0.085, y - 0.3 + (j + 1) * 0.085, 0, 0.06 + j * 0.07, L(shade(BRICK.col, j % 2 ? 0.8 : 1.15), 0.2, 0));
  }
  for (const s of [0, 1]) { const f = s ? new Face(k, P(len / 2, GB + GD), P(len / 2, GB - GD)) : new Face(k, P(-len / 2, GB - GD), P(-len / 2, GB + GD)); f.rect('brick', 0, GD * 2, GY + 1.18, side, 0, BRICK), f.rect('stone', 0, GD * 2, -0.9, GY + 1.18, 0.03, stone); const q = s ? new Face(k, P(V1 - 3.85, GB + GD), P(V1 - 3.85, GB - GD)) : new Face(k, P(V0 - 3.85, GB - GD), P(V0 - 3.85, GB + GD)); q.rect('brick', 0, GD * 2, side, top, 0, BRICK); }
  // within each: walls of stone, boards with clouds and a dragon for a ceiling, two red leaves thrown open, studs on them
  for (const a of H) {
    const c = (a.u0 + a.u1) / 2 - 3.85, hw = (a.u1 - a.u0) / 2, b0 = GB - GD + thick, b1 = GB + GD - thick, yc = a.y1 + 0.02;
    k.quad('stone', at(c - hw, b1 + thick, GY), at(c + hw, b1 + thick, GY), at(c + hw, b0 - thick, GY), at(c - hw, b0 - thick, GY), SLAB);
    for (const s of [-1, 1]) {
      const g = s < 0 ? new Face(k, P(c - hw, b1), P(c - hw, b0)) : new Face(k, P(c + hw, b0), P(c + hw, b1));
      g.rect('stone', 0, g.len, GY, yc, 0, stone);
      const d = s < 0 ? new Face(k, P(c - hw + 0.1, b1 + 0.02), P(c - hw + 0.34, b0 - 0.5)) : new Face(k, P(c + hw - 0.34, b0 - 0.5), P(c + hw - 0.1, b1 + 0.02)), h = a.y1 - GY - 0.34;
      d.box('conc', 0, d.len, GY + 0.05, GY + h, 0, 0.06, L(shade(RED, 1.1), 0.24, 0), true);
      k.detail(() => { for (const y of [0.3, h * 0.5, h - 0.22]) { d.box('metal', 0.02, d.len - 0.02, GY + y - 0.05, GY + y + 0.05, 0.07, 0.085, L(IRON)); for (let i = 0; i < 7; i++) lathe(k, 'metal', ...d.at(0.12 + (i * (d.len - 0.24)) / 6, GY + y - 0.05, 0.115), [[0.001, 0], [0.05, 0.03], [0.05, 0.07], [0.001, 0.1]], L(IRON), 6); } });
    }
    pic(k, 'so_ceiling', at(c - hw, b0, yc), at(c + hw, b0, yc), at(c + hw, b1, yc), at(c - hw, b1, yc), 1, undefined, LIT * 1.2);
  }
  // roofs: the middle one higher, all three with a ridge between two dragons
  saddle(k, ...P(0, GB), E, 1.85, 1.35, top + 0.1, 0.5, { raft: 0, thick: 0.08, rows: 2, n: 6, heads: 0.52, sag: 0.06, rh: 0.26 });
  for (const s of [-1, 1]) saddle(k, ...P(s * 2.78, GB), E, 1.18, 1.33, side + 0.1, 0.46, { raft: 0, thick: 0.08, rows: 2, n: 4, heads: 0.46, sag: 0.04, rh: 0.22 });
  k.detail(() => { // (light from lamps in the ground, both sides)
    for (const f of [out, inn]) for (const u of [0.28, 2.58, 5.12, 7.42]) f.wash(u - 0.6, u + 0.6, GY + 0.05, GY + 2.5, 0.07, rgb(104, 82, 52));
  });
  // two steps in from the court
  const h = (GY - g0(0, GB - 2.4) - 0.06) / 3;
  for (const [u0, u1] of [[0.35, 2.45], [2.6, 5.1], [5.25, 7.35]]) for (let j = 0; j < 3; j++) inn.box('stone', u0, u1, -0.6, GY - j * h, 0, 0.36 * (j + 1), L(shade(GRANITE, 0.98), 1.3, 0));
}

/** The stair towards the hotel: a landing with rails before the arches, two lying beasts and a slab with a pair of dragons between them. */
function stair(k: Kit) {
  const b0 = GB + GD, out = new Face(k, P(-3.85, b0), P(3.85, b0)), LY = GY - 0.46, D = 2.9, HW = 2.5, lane = g0(0, b0 + D + 1.8);
  // three flights up to the arches, the landing
  for (const [u0, u1] of [[0.35, 2.45], [2.6, 5.1], [5.25, 7.35]]) for (let j = 0; j < 3; j++) out.box('stone', u0, u1, LY - 0.05, GY - (j * 0.46) / 3, 0, 0.3 * (j + 1), L(shade(GRANITE, 0.98), 1.3, 0));
  out.box('stone', 3.85 - HW - 1.5, 3.85 + HW + 1.5, lane - 0.4, LY, 0, D, ST);
  k.quad('stone', at(-HW - 1.5, b0 + D, LY + 0.004), at(HW + 1.5, b0 + D, LY + 0.004), at(HW + 1.5, b0, LY + 0.004), at(-HW - 1.5, b0, LY + 0.004), L(shade(PALE, 0.9), 0.9, 0.55, 2));
  const f = new Face(k, P(-HW, b0 + D), P(HW, b0 + D)), N = 4, r = (LY - lane) / N, go = 0.42, run = go * N, m = HW;
  for (let j = 0; j < N - 1; j++) f.box('stone', 0.2, HW * 2 - 0.2, lane - 0.3, LY - (j + 1) * r, 0, (j + 1) * go, L(shade(GRANITE, 0.95 + (j % 2) * 0.07), 1.3, 0));
  f.box('stone', 0.2, HW * 2 - 0.2, lane - 0.3, lane + 0.05, 0, run + 0.3, SM);
  const sl = (u: number, d: number, h: number) => f.at(u, LY + h - (d / run) * (LY - lane), d);
  // the slab: two dragons after one pearl
  pic(k, 'so_relief', sl(m - 0.52, run + 0.05, 0.16), sl(m + 0.52, run + 0.05, 0.16), sl(m + 0.52, 0, 0.16), sl(m - 0.52, 0, 0.16), 1, undefined, 0.05);
  for (const s of [-1, 1]) { const u = m + s * 0.52, q: [V3, V3, V3, V3] = [sl(u, 0, -0.2), sl(u, run + 0.05, -0.3), sl(u, run + 0.05, 0.16), sl(u, 0, 0.16)]; if (s > 0) q.reverse(); k.quad('stone', ...q, SM); }
  k.quad('stone', sl(m - 0.52, run + 0.05, -0.3), sl(m + 0.52, run + 0.05, -0.3), sl(m + 0.52, run + 0.05, 0.16), sl(m - 0.52, run + 0.05, 0.16), SM);
  for (const s of [-1, 1]) {
    const u = m + s * 1.02, body = L(shade(GRANITE, 1.02));
    limb(k, 'conc', [sl(u, -0.15, 0.1), sl(u, 0.05, 0.3), sl(u, 0.5, 0.36), sl(u, 1.0, 0.34), sl(u, 1.35, 0.3), sl(u, 1.6, 0.34), sl(u, 1.85, 0.3), sl(u, 2.02, 0.22)], [0.1, 0.2, 0.25, 0.25, 0.22, 0.27, 0.2, 0.08], body, 10, 0.95);
    k.detail(() => {
      for (const e of [-1, 1]) lathe(k, 'conc', ...sl(u + e * 0.13, 1.72, 0.48), [[0.001, 0], [0.055, 0.03], [0.05, 0.08], [0.001, 0.1]], L(shade(GRANITE, 1.2)), 7), limb(k, 'conc', [sl(u + e * 0.2, 1.55, 0.5), sl(u + e * 0.22, 1.35, 0.58)], [0.06, 0.02], body, 6), limb(k, 'conc', [sl(u + e * 0.22, 1.5, 0.2), sl(u + e * 0.27, 1.85, 0.04), sl(u + e * 0.27, 2.05, 0.02)], [0.09, 0.08, 0.05], body, 6);
      // scales: small ridges across its back; the row of its teeth
      for (let i = 0; i < 9; i++) for (let j = -2; j <= 2; j++) { const t = (j + (i % 2) * 0.5) * 0.42, d = 0.2 + i * 0.125; if (Math.abs(t) > 1.05) continue; k.bar('conc', sl(u + Math.sin(t - 0.16) * 0.245, d, 0.35 + Math.cos(t - 0.16) * 0.235), sl(u + Math.sin(t + 0.16) * 0.245, d, 0.35 + Math.cos(t + 0.16) * 0.235), 0.05, 0.03, L(shade(GRANITE, 0.84))); }
      for (let i = 0; i < 6; i++) k.box('conc', ...sl(u - 0.11 + i * 0.044, 2.0, 0.2), 0.016, 0.05, 0.014, 0, L(shade(GRANITE, 1.25)), true);
    });
  }
  // rails: down both sides, round the landing; a beast on every post
  const yaw = Math.atan2(FRONT[0], FRONT[1]);
  for (const s of [-1, 1]) {
    const a = s * (HW + 0.0), e = s * (HW + 1.32), q = (x: number, b: number, y: number, h = 1.05) => { const p = P(x, b); post(k, p[0], y, p[1], h, 0.16, yaw, F, SM); return [p[0], y, p[1]] as V3; };
    const p0 = q(a, b0 + D - 0.2, LY), p1 = q(a, b0 + D + run + 0.1, lane, 1.1), p2 = q(e, b0 + D - 0.2, LY), p3 = q(e, b0 + 0.5, LY);
    rail(k, p0, p2, 1, 0.62, SM), rail(k, p2, p3, 2, 0.62, SM), k.bar('conc', add(p0, [0, 0.58, 0]), add(p1, [0, 0.66, 0]), 0.19, 0.18, SM);
    k.detail(() => { const c = mid(p0, p1, 0.5); lathe(k, 'conc', c[0], c[1] + 0.06, c[2], [[0.17, 0], [0.1, 0.22], [0.2, 0.5]], SM, 8); });
    for (const o of [-0.18, 0.18]) { const t: [V3, V3, V3, V3] = [f.at(m + a + o, lane - 0.3, 0), f.at(m + a + o, lane - 0.3, run + 0.28), f.at(m + a + o, lane + 0.16, run + 0.28), f.at(m + a + o, LY + 0.12, 0)]; if (o > 0) t.reverse(); k.quad('stone', ...t, SM); }
    k.quad('stone', f.at(m + a - 0.18, lane + 0.16, run + 0.28), f.at(m + a + 0.18, lane + 0.16, run + 0.28), f.at(m + a + 0.18, LY + 0.12, 0), f.at(m + a - 0.18, LY + 0.12, 0), SM), f.box('stone', m + a - 0.3, m + a + 0.3, lane - 0.3, lane + 0.16, run + 0.28, run + 0.75, SM);
    const ball = f.at(m + a, lane + 0.14, run + 0.52); k.detail(() => lathe(k, 'conc', ...ball, [[0.1, 0], [0.22, 0.08], [0.24, 0.2], [0.16, 0.34], [0.001, 0.4]], SM, 9));
  }
}

/** Walls of grey brick with pale joints on blocks of granite, in three steps down from the gate, tiles on them. */
function walls(k: Kit) {
  const piece = (a0: number, a1: number, h: number, base: number, end: 0 | 1 | 2) => {
    const lo = Math.min(g0(a0, WB - 1), g0(a1, WB - 1), g0(a0, WB + 1), g0(a1, WB + 1)), y0 = Math.max(g0(a0, WB), g0(a1, WB)), L0 = a1 - a0;
    for (const s of [1, -1]) {
      const f = s > 0 ? new Face(k, P(a0, WB + 0.26), P(a1, WB + 0.26)) : new Face(k, P(a1, WB - 0.26), P(a0, WB - 0.26));
      f.box('stone', 0, L0, lo - 0.4, y0 + base, 0, 0.05, L(rgb(164, 162, 154), 0.95, 0.42, 2));
      const n = Math.max(1, Math.round(L0 / 1.9)), rows = Math.max(1, Math.round((h - base) / 0.95));
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const u0 = (i * L0) / n, u1 = ((i + 1) * L0) / n, v0 = y0 + base + ((h - base) * j) / rows, v1 = y0 + base + ((h - base) * (j + 1)) / rows; pic(k, 'so_huiwall', f.at(u0, v0, 0), f.at(u1, v0, 0), f.at(u1, v1, 0), f.at(u0, v1, 0), 1, undefined, 0.06); }
    }
    for (const e of [0, 1]) if (end & (e + 1) || end === 0) { const f = e ? new Face(k, P(a1, WB + 0.26), P(a1, WB - 0.26)) : new Face(k, P(a0, WB - 0.26), P(a0, WB + 0.26)); f.rect('stone', 0, 0.52, lo - 0.4, y0 + h, 0, L(rgb(150, 148, 142), 0.5, 0.3)); }
    const c = P((a0 + a1) / 2, WB); saddle(k, c[0], c[1], E, L0 / 2 + 0.06, 0.56, y0 + h - 0.02, 0.36, { raft: 0, thick: 0.07, rows: 1, n: Math.max(2, Math.round(L0 / 4)), heads: 0.4, rw: 0.2, rh: 0.16 });
  };
  for (const s of [-1, 1]) for (const [i, h] of [2.5, 2.2, 1.9].entries()) { const a = 3.9 + i * 1.05, b = a + 1.05; s > 0 ? piece(a, b, h, 0.5, 0) : piece(-b, -a, h, 0.5, 0); }
  piece(7.05, 13.6, 1.45, 0.2, 0), piece(-20.6, -7.05, 1.45, 0.2, 0);
}

/** Low rails round the court, closed buds on their posts. */
function rails(k: Kit) {
  const line = (pts: V2[], gap = 2.5) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(d / gap)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), p = (j: number): V3 => { const x = a[0] + ((b[0] - a[0]) * j) / n, z = a[1] + ((b[1] - a[1]) * j) / n; return [x, T(x, z), z]; };
      for (let j = 0; j < n; j++) post(k, ...p(j), 0.82, 0.13, yaw, 'bud', SM), rail(k, p(j), p(j + 1), 1, 0.5, SM, 0.075);
      if (i + 2 === pts.length) post(k, ...p(n), 0.82, 0.13, yaw, 'bud', SM);
    }
  };
  for (const l of RAILS) line(l);
  // the small gate in the western rail: red posts under tiles, its leaves open
  const c: V2 = [4781.9, -824.8], d: V2 = [0.42, -0.907], y = T(...c), n: V2 = [-d[1], d[0]];
  for (const s of [-1, 1]) for (const e of [-1, 1]) { const x = c[0] + d[0] * 1.25 * s + n[0] * 0.5 * e, z = c[1] + d[1] * 1.25 * s + n[1] * 0.5 * e; block(k, 'stone', x, y - 0.3, z, 0.2, 0.17, 0.5, 0.4, SM), k.box('conc', x, y + 0.2, z, 0.1, 2.15, 0.1, Math.atan2(-d[1], d[0]), L(RED)); }
  for (const e of [-1, 1]) { const f = e > 0 ? new Face(k, [c[0] - d[0] * 1.35 + n[0] * 0.6, c[1] - d[1] * 1.35 + n[1] * 0.6], [c[0] + d[0] * 1.35 + n[0] * 0.6, c[1] + d[1] * 1.35 + n[1] * 0.6]) : new Face(k, [c[0] + d[0] * 1.35 - n[0] * 0.6, c[1] + d[1] * 1.35 - n[1] * 0.6], [c[0] - d[0] * 1.35 - n[0] * 0.6, c[1] - d[1] * 1.35 - n[1] * 0.6]); pic(k, 'so_beam', f.at(0, y + 2.2, 0), f.at(f.len, y + 2.2, 0), f.at(f.len, y + 2.46, 0), f.at(0, y + 2.46, 0)); }
  for (const s of [-1, 1]) { const a: V2 = [c[0] + d[0] * 1.15 * s, c[1] + d[1] * 1.15 * s], b: V2 = [a[0] - n[0] * 1.05 - d[0] * 0.1 * s, a[1] - n[1] * 1.05 - d[1] * 0.1 * s]; for (const f of [new Face(k, a, b), new Face(k, b, a)]) f.rect('conc', 0, f.len, y + 0.22, y + 2.15, 0.03, L(RED, 0.2, 0)); }
  saddle(k, c[0], c[1], d, 1.9, 1.35, y + 2.5, 0.85, { raft: 0.3, thick: 0.12, rows: 2, n: 5, lime: true, heads: 0.5, sag: 0.1, rh: 0.26 });
}

/** The three drums of stone on their plot, a chain from post to post round them, stairs up to it. */
function drums(k: Kit) {
  const c: V2 = [4763.5, -832.9], d: V2 = [-0.24, 0.971], n: V2 = [0.971, 0.24], Q = (u: number, v: number): V2 => [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v], ring = (u: number, v0: number, v1: number): V2[] => [Q(-u, v0), Q(u, v0), Q(u, v1), Q(-u, v1)];
  const y = T(...c) + 0.5, lo = y - 1.1, yaw = Math.atan2(-d[1], d[0]);
  k.block('stone', ring(7.4, -4.6, 4.6), lo, y - 0.02, L(rgb(158, 148, 128), 1.5, 0.5)), k.cap('conc', ring(7.15, -4.35, 4.35), y + 0.02, L(rgb(84, 98, 52)));
  k.block('stone', ring(4.9, -1.35, 1.35), y - 0.1, y + 0.2, SLAB);
  const f = new Face(k, Q(7.4, 4.6), Q(-7.4, 4.6)), g = T(...Q(0, 6)), N = 4;
  for (let j = 0; j < N; j++) f.box('stone', 7.4 - 1.4, 7.4 + 1.4, lo, y - 0.02 - (j * (y - g)) / N, 0, 0.36 * (j + 1), SM);
  for (const s of [-1, 1]) { const u = 7.4 + s * 1.6; for (const o of [-0.17, 0.17]) { const t: [V3, V3, V3, V3] = [f.at(u + o, lo, 0), f.at(u + o, lo, 1.7), f.at(u + o, g + 0.2, 1.7), f.at(u + o, y + 0.18, 0)]; if (o > 0) t.reverse(); k.quad('stone', ...t, SM); } k.quad('stone', f.at(u - 0.17, g + 0.2, 1.7), f.at(u + 0.17, g + 0.2, 1.7), f.at(u + 0.17, y + 0.18, 0), f.at(u - 0.17, y + 0.18, 0), SM), f.box('stone', u - 0.24, u + 0.24, g - 0.3, g + 0.36, 1.7, 2.15, SM); }
  const R = 0.84, HT = 0.34, M = 28;
  for (const u0 of [-3.1, 0, 3.1]) {
    const m = Q(u0, 0), cy = y + 0.2 + 0.62 + R * 0.94, p = (t: number, v: number, r = R): V3 => { const a = Math.cos(t) * r, w = Q(u0 + a, v); return [w[0], cy + Math.sin(t) * r, w[1]]; };
    for (let i = 0; i < M; i++) {
      const a = (i / M) * 6.2832, b = ((i + 1) / M) * 6.2832, bulge = 0.05;
      // (the middle of its side swells a little)
      for (const [v0, v1, r0, r1, q0, q1] of [[-HT, 0, R, R + bulge, 0, 0.5], [0, HT, R + bulge, R, 0.5, 1]]) { const s = k.page.at('so_drumside'), U = (t: number) => s.u0 + (s.u1 - s.u0) * (t / 6.2832), V = (q: number) => s.v0 + (s.v1 - s.v0) * q, N = (t: number): V3 => [d[0] * Math.cos(t), Math.sin(t), d[1] * Math.cos(t)]; const A = p(a, v0, r0), Bp = p(b, v0, r0), C = p(b, v1, r1), D = p(a, v1, r1), l = { col: [1, 1, 1] as V3, aux: [0.12, 0, 0] as V3 }; k.tri('sign', A, D, C, l, [[U(a), V(q0)], [U(a), V(q1)], [U(b), V(q1)]], [N(a), N(a), N(b)]), k.tri('sign', A, C, Bp, l, [[U(a), V(q0)], [U(b), V(q1)], [U(b), V(q0)]], [N(a), N(b), N(b)]), k.tri('sign', A, C, D, l, [[U(a), V(q0)], [U(b), V(q1)], [U(a), V(q1)]]), 0; }
      const s = k.page.at('so_drumface'), uv = (t: number): V2 => [s.u0 + (s.u1 - s.u0) * (0.5 + 0.48 * Math.cos(t)), s.v0 + (s.v1 - s.v0) * (0.5 + 0.48 * Math.sin(t))], mu: V2 = [(s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2], r = R * 0.93;
      for (const v of [HT, -HT]) { const o: V3 = [Q(u0, v)[0], cy, Q(u0, v)[1]], x = p(a, v, r), z = p(b, v, r), x2 = p(a, v), z2 = p(b, v), l = { col: [1, 1, 1] as V3, aux: [0.1, 0, 0] as V3 }; v > 0 ? k.tri('sign', o, z, x, l, [mu, uv(b), uv(a)]) : k.tri('sign', o, x, z, l, [mu, uv(a), uv(b)]), v > 0 ? k.quad('conc', x2, x, z, z2, L(rgb(142, 135, 112))) : k.quad('conc', x, x2, z2, z, L(rgb(142, 135, 112))); }
    }
    // its stand: a lotus leaf of stone with a foot, rolled out to both faces
    const st = L(rgb(140, 133, 112)), leaf: V2[] = [[-0.72, 0], [0.72, 0], [0.56, 0.2], [0.5, 0.34], [0.92, 0.72], [0.66, 0.78], [0.3, 0.56], [0, 0.5], [-0.3, 0.56], [-0.66, 0.78], [-0.92, 0.72], [-0.5, 0.34], [-0.56, 0.2]], ff = new Face(k, Q(u0 + 1, HT + 0.12), Q(u0 - 1, HT + 0.12));
    ff.plate('conc', leaf.map(([a, b]) => [1 + a, y + 0.2 + b] as V2), -HT * 2 - 0.24, 0, st, st, 'conc'), new Face(k, Q(u0 - 1, -HT - 0.12), Q(u0 + 1, -HT - 0.12)).plate('conc', leaf.map(([a, b]) => [1 + a, y + 0.2 + b] as V2), 0, 0, st), void m;
    k.detail(() => { for (const v of [HT + 0.13, -HT - 0.13]) for (const s of [-1, 1]) limb(k, 'conc', [[...Q(u0 + s * 0.62, v), 0], [...Q(u0 + s * 0.3, v), 0], [...Q(u0, v), 0]].map((q, i) => [q[0], y + 0.2 + [0.66, 0.44, 0.36][i], q[1]] as V3), [0.09, 0.07, 0.05], st, 6); });
  }
  // eight squat posts with buds, white chain
  const posts = [[-4.75, 1.6], [-1.6, 1.6], [1.6, 1.6], [4.75, 1.6], [4.75, -1.6], [1.6, -1.6], [-1.6, -1.6], [-4.75, -1.6]].map(([u, v]) => Q(u, v));
  for (const [i, q] of posts.entries()) {
    block(k, 'stone', q[0], y - 0.05, q[1], 0.3, 0.26, 0.3, yaw, SM), block(k, 'conc', q[0], y + 0.25, q[1], 0.2, 0.15, 0.2, yaw, SM), block(k, 'conc', q[0], y + 0.45, q[1], 0.15, 0.25, 0.22, yaw, SM), lathe(k, 'conc', q[0], y + 0.67, q[1], [[0.2, 0], [0.23, 0.07], [0.18, 0.2], [0.001, 0.36]], SM, 10);
    const w = posts[(i + 1) % 8]; k.detail(() => { const a: V3 = [q[0], y + 0.62, q[1]], b: V3 = [w[0], y + 0.62, w[1]], n2 = 22, z = (t: number): V3 => add(mid(a, b, t), [0, -1.25 * t * (1 - t), 0]); for (let j = 0; j < n2; j++) k.bar('metal', z(j / n2), z((j + 0.86) / n2), j % 2 ? 0.075 : 0.03, j % 2 ? 0.03 : 0.075, L(rgb(190, 190, 184))); });
  }
  // pines and round shrubs behind, a hedge round the lawn
  for (const [u, v, h, s] of [[-5.9, -3.2, 3.6, 3], [5.6, -3.4, 4.2, 8], [0.8, -3.7, 3.4, 5]]) { const q = Q(u, v); k.detail(() => k.pine(q[0], y - 0.05, q[1], h, s)); }
  k.detail(() => { for (let i = 0; i < 17; i++) { const q = Q(-6.8 + i * 0.85, -4.0 + 0.25 * (i % 2)); k.shrub(q[0], y - 0.05, q[1], 0.5, 400 + i); } });
}

/** What was dug up of the altar's rails: rows of long stones, balusters standing in line, by the eastern rail. */
function remains(k: Kit) {
  const a: V2 = [4815.2, -848.2], d: V2 = [-0.42, -0.9075], n: V2 = [d[1], -d[0]], R = rng(44);
  k.detail(() => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const u = i * 1.9 + 0.95, v = 0.9 + r * 0.56, x = a[0] + d[0] * u + n[0] * v, z = a[1] + d[1] * u + n[1] * v; k.box('stone', x, T(x, z) - 0.1, z, 0.9, 0.3 + 0.05 * R(), 0.24, Math.atan2(-d[1], d[0]) + 0.03 * (R() - 0.5), L(shade(PALE, 0.86 + 0.2 * R())), false); }
    for (let i = 0; i < 17; i++) { const u = 0.3 + i * 0.68, v = 3.3, x = a[0] + d[0] * u + n[0] * v, z = a[1] + d[1] * u + n[1] * v; lathe(k, 'conc', x, T(x, z), z, [[0.17, 0], [0.18, 0.1], [0.1, 0.2], [0.13, 0.3], [0.22, 0.42], [0.2, 0.5], [0.001, 0.5]], L(shade(PALE, 0.86 + 0.14 * R())), 8); }
  });
}
/** The hearth of brick at the court's north-east: an arched hollow under a small roof, a seal and a meander laid in the brick. */
function hearth(k: Kit) {
  const c: V2 = [4808.9, -862.9], u: V2 = [-0.42, -0.9075], y = T(...c), w = 0.95, d = 0.66, f = new Face(k, [c[0] + u[0] * -w - u[1] * -d, c[1] + u[1] * -w + u[0] * -d], [c[0] + u[0] * w - u[1] * -d, c[1] + u[1] * w + u[0] * -d]);
  const n = f.n as V2, fr = n[0] * (MID[0] - c[0]) + n[1] * (MID[1] - c[1]) > 0 ? 1 : -1, t: V2 = fr > 0 ? u : [-u[0], -u[1]], m: V2 = [-t[1], t[0]], q = (a: number, b: number): V2 => [c[0] + t[0] * a + m[0] * b, c[1] + t[1] * a + m[1] * b];
  const front = new Face(k, q(-w, d), q(w, d)), R = k.faces([q(-w, -d), q(w, -d), q(w, d), q(-w, d)]), A: Arch = { u0: 0.38, u1: 1.52, y0: y + 0.14, y1: y + 1.72, spring: y + 1.15 }, br = L(rgb(92, 84, 78), 0.26, 0.075, 0.5);
  archWall(k, front, 'brick', 0, 2 * w, y - 0.3, y + 2.25, [A], br, 0.95, br);
  new Face(k, q(-w, d - 0.95), q(w, d - 0.95)).rect('brick', 0.3, 1.6, y, y + 1.8, 0, L(rgb(44, 40, 38), 0.26, 0.075, 0.5));
  for (const g of R) { if (g.n[0] * m[0] + g.n[1] * m[1] > 0.9) { for (const [a, b] of [[0, A.u0], [A.u1, 2 * w]]) g.box('stone', a, b, y - 0.3, y + 1.1, 0, 0.03, L(shade(GRANITE, 1.02), 0.6, 0.55)); continue; } g.rect('brick', 0, g.len, y - 0.3, y + 2.25, 0, br), g.rect('stone', 0, g.len, y - 0.3, y + 1.1, 0.03, L(shade(GRANITE, 1.02), 0.7, 0.55)); }
  archBand(front, A, 0.17, 0.03, 'stone', L(rgb(150, 142, 124)));
  k.detail(() => { for (const g of R) { if (Math.abs(g.len - 2 * d) < 0.05) pic(k, 'so_seal', g.at(g.len / 2 - 0.27, y + 1.32, 0.012), g.at(g.len / 2 + 0.27, y + 1.32, 0.012), g.at(g.len / 2 + 0.27, y + 2.02, 0.012), g.at(g.len / 2 - 0.27, y + 2.02, 0.012), 1, undefined, 0.06); for (let j = 0; j < 4; j++) g.box('brick', -j * 0.04, g.len + j * 0.04, y + 2.25 + j * 0.07, y + 2.32 + j * 0.07, -0.1, 0.03 + j * 0.05, L(shade(br.col, j % 2 ? 0.8 : 1.2), 0.15, 0)); } pic(k, 'so_meander', front.at(0.06, y + 2.02, 0.012), front.at(1.84, y + 2.02, 0.012), front.at(1.84, y + 2.22, 0.012), front.at(0.06, y + 2.22, 0.012), 1, undefined, 0.06); });
  saddle(k, c[0], c[1], u, 1.3, 1.08, y + 2.52, 0.5, { raft: 0, thick: 0.08, rows: 2, n: 3, heads: 0.45, rh: 0.24, sag: 0.05 });
}
/** Boards about the place, lamps in the ground, tubs. */
function boards(k: Kit) {
  const both = (c: V2, w: number, h: number, y: number, yaw: number, id: string) => { const q: V2 = [Math.cos(yaw) * w / 2, -Math.sin(yaw) * w / 2], a: V2 = [c[0] - q[0], c[1] - q[1]], b: V2 = [c[0] + q[0], c[1] + q[1]]; for (const f of [new Face(k, a, b), new Face(k, b, a)]) f.box('metal', 0, w, y, y + h, -0.05, 0.05, L(rgb(52, 54, 57)), true), pic(k, id, f.at(0.03, y + 0.05, 0.056), f.at(w - 0.03, y + 0.05, 0.056), f.at(w - 0.03, y + h - 0.03, 0.056), f.at(0.03, y + h - 0.03, 0.056), 1, undefined, 0.2); };
  k.detail(() => {
    for (const [a, b, r] of [[-3.2, 15.5, 0.5], [7.6, 12.6, -0.6]]) { const p = P(a, b); both(p, 0.72, 0.5, T(...p) + 0.72, r, 'so_board'), k.tube('metal', p[0], p[1], 0.035, T(...p), T(...p) + 0.74, L(IRON), 6); }
    for (const [x, z, r] of [[4771.8, -828.1, 1.3], [4778.0, -825.2, 0.3]]) both([x, z], 0.66, 1.9, T(x, z), r, 'so_board');
    // garden lamps along the western way: a lantern on a post
    for (const [x, z] of [[4769.8, -842.0], [4769.0, -852.1], [4771.4, -864.2], [4777.0, -874.1]]) { const y = T(x, z); k.tube('metal', x, z, 0.05, y, y + 2.9, L(IRON), 7), k.tube('metal', x, z, 0.1, y, y + 0.35, L(IRON), 8), lathe(k, 'metal', x, y + 3.3, z, [[0.24, 0], [0.16, 0.14], [0.001, 0.24]], L(IRON), 8), lathe(k, 'lamp', x, y + 2.9, z, [[0.09, 0], [0.19, 0.08], [0.21, 0.28], [0.14, 0.4]], { col: rgb(255, 232, 190) }, 8); }
  });
  for (const pts of [[[4769.2, -839.1], [4767.5, -844.1], [4766.6, -850.9], [4767.4, -856.4], [4769.4, -863.3], [4771.9, -866.9], [4773.7, -870.4], [4774.2, -874.2]], [[4778.8, -821.3], [4777.1, -824.8], [4773.9, -831.5], [4772.2, -832.5], [4769.2, -839.1]]] as V2[][]) for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: V2 = [(-(q[1] - p[1]) / l) * 1.25, ((q[0] - p[0]) / l) * 1.25]; drape(k, 'stone', [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]], T, 0.05, L(rgb(140, 138, 132), 0.45, 0.3, 2)); }
}
/** Two old ginkgos behind the hall, junipers and a hedge along the east, maples in the west. */
function green(k: Kit) {
  for (const [x, z, h, s, r] of [[4803.8, -879.1, 15, 3, 4.6], [4813.0, -868.2, 13.5, 9, 4.2], [4769.2, -874.2, 8, 21, 2.9], [4764.0, -858.6, 7.5, 33, 2.8]]) tree(k, x, T(x, z), z, h, s, r);
  k.detail(() => {
    for (let i = 0; i < 22; i++) { const t = i / 21, x = 4821.8 - 8.4 * t, z = -845.8 - 17.6 * t; k.shrub(x, T(x, z) - 0.1, z, 0.85 + (i % 3) * 0.08, 600 + i); }
    for (const [x, z, h, s] of [[4823.2, -849.1, 7.5, 12], [4820.2, -855.9, 8.2, 14], [4824.6, -844.2, 6.8, 17]]) k.pine(x, T(x, z), z, h, s);
  });
  void beast, W, B;
}
