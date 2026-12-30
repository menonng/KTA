// The court, steps and grounds of the national museum (render/museum.ts), filled from published
// photographs (looked at only) after an inventory: bowls of flowers, rope posts, boards, bamboo in
// pots, sunshades on the terrace, stone lanterns and pagodas on the lawn, visitors. The boards show
// exhibitions of our own invention, and no stone here copies a real piece. Sizes by eye: estimates.
import * as THREE from 'three';
import { Atlas, Mesher, fill, grain, leaves, sheetMats, text, type Frame, type P3 } from './kit';
import { rng } from '../station';
import { C, PAD, U } from '../museum';
import { terrainT } from '../terrain';
import { pigeon, pigeonTiles } from './pigeon';
import type { Folk, SceneParts } from './index';

/** l to the east, o to the south, from the middle of the court. */
export const FRAME: Frame = { f: [4790, 3700], d: [1, 0] };
type P2 = [number, number];
const loc = (x: number, z: number): P2 => [x - FRAME.f[0], z - FRAME.f[1]];
/** The front steps' middle line (render/museum.ts FRONT) with heights over PAD: foot and head of each flight. */
const FOOT = terrainT(4694.47, 3797.59) - PAD || -0.45;
const LINE: [number, number, number][] = [[4694.47, 3797.59, 0], [4702.27, 3787.5, 1], [4710.32, 3780.67, 1], [4724.15, 3771.87, 2], [4731.15, 3769.15, 2], [4747.2, 3762.6, 3]];

/** Height over PAD of what one stands on at (x, z); null: the land. */
const level = (x: number, z: number): number | null => {
  if (z < 3671.2 && z > 3640.5 && x > 4764 && x < 4850) return U;
  if (z < 3684.5 && z >= 3671.2 && x > 4763 && x < 4808) return C + ((U - C) * Math.ceil(((3684.5 - z) / 13.5) * 40)) / 40;
  if (z >= 3684.5 && z < 3768 && x > 4749 && x < 4809) return C;
  if (z > 3718 && z < 3751.2 && x >= 4809 && x < 5021) return C;
  const f = terrainT(4694.47, 3797.59) - PAD;
  for (let i = 0; i + 1 < LINE.length; i++) {
    const [ax, az, a] = LINE[i], [bx, bz, b] = LINE[i + 1], L = Math.hypot(bx - ax, bz - az), t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L / L, d = Math.abs(((x - ax) * (bz - az) - (z - az) * (bx - ax)) / L);
    if (t >= -0.02 && t <= 1.02 && d < 8) return f + ((C - f) * (a + (b - a) * Math.min(1, Math.max(0, a === b ? 0 : Math.ceil(t * 9) / 9)))) / 3;
  }
  return null;
};
export const over = (x: number, z: number) => { const y = level(x, z); return y === null ? undefined : y + PAD - terrainT(x, z); };

const sheet = (A: Atlas) => ({
  bowl: A.tile(256, 96, (g, w, h, r) => { fill(g, '#a9a498', w, h); grain(g, r, w, h, 900, 0.16); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0.2)'); q.addColorStop(1, 'rgba(30,26,20,0.35)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }),
  soil: A.tile(64, 64, (g, w, h, r) => { fill(g, '#3a2f25', w, h); grain(g, r, w, h, 300, 0.3); }),
  flower: A.tile(256, 256, (g, w, h, r) => {
    leaves(['#41602f', '#567539', '#33502a', '#6d8a44'], 150, 0.13, 0.055)(g, w, h, r);
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.4, x = w * (0.5 + Math.cos(a) * q), y = h * (0.5 + Math.sin(a) * q), c = ['#b5486a', '#d9a3ad', '#c96b52', '#e6dcc6'][Math.floor(r() * 4)]; g.fillStyle = c; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + 4 * Math.cos(k * 1.257), y + 4 * Math.sin(k * 1.257), 3.6, 0, 7); g.fill(); } g.fillStyle = '#e0c66a'; g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  }),
  bamboo: A.tile(256, 256, leaves(['#4f7030', '#688a3c', '#3c5a26', '#7f9a4a'], 300, 0.15, 0.028, '#8a8a4c')),
  bamboo2: A.tile(256, 256, leaves(['#456529', '#5f7f38', '#7a8a48'], 260, 0.17, 0.026, '#7f8446')),
  cane: A.tile(32, 256, (g, w, h) => { fill(g, '#7d8a45', w, h); g.fillStyle = '#c3c08a'; for (let y = 10; y < h; y += 34) g.fillRect(0, y, w, 4); g.fillStyle = 'rgba(30,34,12,0.35)'; g.fillRect(w * 0.7, 0, w * 0.3, h); }),
  needles: A.tile(256, 256, leaves(['#2f4a2b', '#3e5c33', '#527040', '#26401f'], 330, 0.1, 0.018, '#5a4632')),
  bark: A.tile(64, 128, (g, w, h, r) => { fill(g, '#6a4c38', w, h); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '30,20,14' : '150,110,84'},0.4)`; g.fillRect(r() * w, r() * h, 4 + r() * 8, 3 + r() * 9); } }),
  pot: A.tile(128, 96, (g, w, h, r) => { fill(g, '#5b3a2a', w, h); g.fillStyle = 'rgba(20,10,6,0.35)'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 3, h); g.fillStyle = '#7a5240'; g.fillRect(0, 0, w, 10); grain(g, r, w, h, 300, 0.2); }),
  post: A.tile(32, 128, (g, w, h) => { fill(g, '#b8a47a', w, h); g.fillStyle = 'rgba(255,248,220,0.6)'; g.fillRect(w * 0.3, 0, 5, h); g.fillStyle = '#4a4234'; g.fillRect(0, 0, w, 8); }),
  rope: A.tile(64, 32, (g, w, h) => { fill(g, '#a2512f', w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h * 0.7, w, h * 0.3); }),
  steel: A.tile(64, 128, (g, w, h, r) => { fill(g, '#a5a9a8', w, h); grain(g, r, w, h, 200, 0.12); }),
  dark: A.tile(64, 64, (g, w, h, r) => { fill(g, '#2e3132', w, h); grain(g, r, w, h, 160, 0.2); }),
  white: A.tile(64, 64, (g, w, h, r) => { fill(g, '#e4e2da', w, h); grain(g, r, w, h, 120, 0.06); }),
  stone: A.tile(256, 256, (g, w, h, r) => { fill(g, '#a39b89', w, h); grain(g, r, w, h, 2600, 0.24, 3); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '58,54,44' : '118,122,86'},${0.1 + 0.14 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 26, 4 + r() * 16, r() * 3, 0, 7); g.fill(); } }),
  stele: A.tile(128, 256, (g, w, h, r) => { fill(g, '#6f6552', w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '38,34,28' : '150,136,108'},0.35)`; g.lineWidth = 2 + r() * 7; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y - 14, w * 0.7, y + 18, w, y - 6); g.stroke(); } g.fillStyle = 'rgba(30,26,22,0.45)'; for (let c = 0; c < 6; c++) for (let k = 0; k < 17; k++) g.fillRect(18 + c * 17, 16 + k * 14, 5 + r() * 4, 6); grain(g, r, w, h, 900, 0.25); }),
  granite: A.tile(128, 128, (g, w, h, r) => { fill(g, '#9c9a93', w, h); grain(g, r, w, h, 1500, 0.22); }),
  cone: A.tile(64, 96, (g, w, h, r) => { fill(g, '#cf5226', w, h); g.fillStyle = '#ebe8df'; g.fillRect(0, h * 0.36, w, h * 0.18); grain(g, r, w, h, 120); }),
  board: A.tile(320, 320, (g, w, h) => {
    fill(g, '#efe9dc', w, h);
    g.fillStyle = '#a4583c'; g.beginPath(); g.moveTo(w * 0.36, h * 0.9); g.bezierCurveTo(w * 0.1, h * 0.75, w * 0.18, h * 0.5, w * 0.36, h * 0.46); g.lineTo(w * 0.36, h * 0.4); g.lineTo(w * 0.62, h * 0.4); g.lineTo(w * 0.62, h * 0.46); g.bezierCurveTo(w * 0.82, h * 0.5, w * 0.9, h * 0.75, w * 0.62, h * 0.9); g.fill();
    g.strokeStyle = '#efe0c4'; g.lineWidth = 5; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.24, h * (0.58 + i * 0.07)); g.quadraticCurveTo(w * 0.5, h * (0.64 + i * 0.07), w * 0.78, h * (0.58 + i * 0.07)); g.stroke(); }
    text(g, '흙과 불', w / 2, h * 0.16, 62, '#3b2b25'); text(g, '질그릇 오백 년', w / 2, h * 0.3, 26, '#6d5548', '500');
  }),
  board2: A.tile(256, 320, (g, w, h) => {
    fill(g, '#24454a', w, h);
    g.strokeStyle = '#d8c08a'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(w / 2, h * 0.62, 14 + i * 13, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    text(g, '별을 새긴 돌', w / 2, h * 0.16, 36, '#f0e4c4'); text(g, '상설 1층', w / 2, h * 0.28, 22, '#c8d2c4', '500');
    text(g, '무료 관람', w / 2, h * 0.86, 28, '#f0e4c4');
  }),
  sign: A.tile(224, 320, (g, w, h) => {
    fill(g, '#3a3f42', w, h);
    ['상설전시', '특별전시', '어린이 전시', '거울못', '석조물 정원', '지하철'].forEach((s, i) => { text(g, s, w * 0.42, 36 + i * 50, 26, '#ecebe4'); text(g, i % 2 ? '→' : '←', w * 0.86, 36 + i * 50, 28, '#d9b45c'); });
  }),
  label: A.tile(96, 64, (g, w, h) => { fill(g, '#d9d8d2', w, h); g.fillStyle = '#55585a'; for (let i = 0; i < 5; i++) g.fillRect(8, 10 + i * 10, 70 - (i * 17) % 30, 3); }),
  banner: A.tile(96, 512, (g, w, h) => { fill(g, '#ede7da', w, h); g.fillStyle = '#3a6470'; g.fillRect(0, h * 0.62, w, h * 0.38); g.save(); g.translate(w / 2, h * 0.3); [...'흙과불'].forEach((c, i) => text(g, c, 0, -70 + i * 72, 60, '#44322b')); g.restore(); text(g, '~2.28', w / 2, h * 0.8, 28, '#f1ecdf'); }),
  lamp: A.tile(64, 128, (g, w, h) => { fill(g, '#f3ecd6', w, h); g.fillStyle = 'rgba(120,112,96,0.4)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 32, w, 2); }),
  cloth: A.tile(128, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#e9e4d8'); q.addColorStop(0.5, '#fbf8f0'); q.addColorStop(1, '#d3cdc0'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,84,72,0.4)'; g.strokeRect(0, 0, w, h); }),
  wood: A.tile(256, 64, (g, w, h, r) => { fill(g, '#8c6442', w, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(50,30,16,${0.16 * r()})`; g.fillRect(0, r() * h, w, 1 + r() * 2); } g.fillStyle = 'rgba(20,12,6,0.6)'; for (let i = 1; i < 4; i++) g.fillRect(0, i * 16 - 1, w, 2); }),
  lid: A.tile(128, 128, (g, w, h, r) => { g.clearRect(0, 0, w, h); g.fillStyle = '#6d6c67'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, 7); g.fill(); g.strokeStyle = '#494843'; g.lineWidth = 3; for (const q of [0.44, 0.3, 0.15]) { g.beginPath(); g.arc(w / 2, h / 2, w * q, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w * (0.5 + 0.44 * Math.cos(i * 0.5236)), h * (0.5 + 0.44 * Math.sin(i * 0.5236))); g.stroke(); } void r; }),
  stain: A.tile(256, 256, (g, w, h, r) => { for (let k = 0; k < 9; k++) { const x = w * (0.25 + 0.5 * r()), y = h * (0.25 + 0.5 * r()), R = 20 + r() * 52, q = g.createRadialGradient(x, y, 2, x, y, R); q.addColorStop(0, `rgba(44,38,30,${0.16 * r()})`); q.addColorStop(1, 'rgba(44,38,30,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(36,32,28,${0.3 * r()})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + 2 * r(), 0, 7); g.fill(); } }),
  reed: A.tile(128, 256, (g, w, h, r) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = ['#a08a56', '#b79f68', '#7f7446', '#8c8a52'][i % 4]; g.lineWidth = 1.4 + r() * 1.6; const x = w * (0.1 + 0.8 * r()); g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (r() - 0.5) * 20, h * 0.5, x + (r() - 0.5) * 60, h * (0.05 + 0.4 * r())); g.stroke(); } }),
  ...pigeonTiles(A),
});

export function* build(_ground: (l: number, o: number) => number, high: boolean): Generator<void, SceneParts, void> {
  const A = new Atlas(2048, 1536), T = sheet(A), group = new THREE.Group(), mats = sheetMats(A.tex), hard: number[] = [], r = rng(8117);
  yield* A.paint();
  // on the building's level, and on the land
  const mk = (pad: number | null) => ({ solid: new Mesher(FRAME, pad), shiny: new Mesher(FRAME, pad), glow: new Mesher(FRAME, pad), leaf: new Mesher(FRAME, pad), stain: new Mesher(FRAME, pad) });
  const B = mk(PAD), W = mk(null);
  type Set = typeof B;
  const put = (x: number, z: number, hx: number, hz: number, h: number, yaw = 0) => { const y = level(x, z); hard.push(x, z, yaw, hx, hz, h + (y === null ? 0 : y + PAD - terrainT(x, z))); };
  const bowl = (M: Set, x: number, y: number, z: number, R: number) => {
    const [l, o] = loc(x, z);
    M.solid.lathe(T.bowl, l, y, o, [[R * 0.42, 0], [R * 0.5, 0.05], [R * 0.86, 0.28], [R, 0.5], [R, 0.56], [R * 0.93, 0.56], [R * 0.9, 0.48]], 20);
    M.solid.lathe(T.soil, l, y + 0.47, o, [[R * 0.92, 0], [0.01, 0.05]], 14);
    M.leaf.bush([T.flower], l, y + 0.4, o, R * 0.86, 0.5, R * 0.86, high ? 26 : 12, r, 1, 0.5);
    put(x, z, R * 0.8, R * 0.8, 0.6);
  };

  // --- flowers before the opening, two groups; a row up the middle of the steps
  for (const [x, z] of [[4763, 3727], [4801, 3726]]) for (const [a, b] of [[-2, 0.2], [-0.7, -0.6], [0.1, 0.9], [1.3, -0.1], [2.5, 0.6]]) bowl(B, x + a, C, z + b, 0.72);
  LINE.forEach(([x, z, h], i) => { if (i % 2) return; const [x1, z1] = LINE[i + 1], y = (t: number) => FOOT + ((C - FOOT) * (h + Math.ceil(t * 9) / 9)) / 3; for (const t of [0.17, 0.5, 0.84]) bowl(B, x + (x1 - x) * t, y(t) - 0.03, z + (z1 - z) * t, 0.62); });
  yield;
  // --- bamboo in brown pots west of the opening, a hedge of it along the court's south edge
  const cane = (x: number, z: number, y: number, h: number, w: number, n: number) => {
    const [l, o] = loc(x, z);
    for (let i = 0; i < n; i++) { const a = (r() - 0.5) * w, b = (r() - 0.5) * w * 0.6, e = h * (0.7 + 0.4 * r()); B.solid.bar(T.cane, [l + a, y, o + b], [l + a + (r() - 0.5) * 0.7, y + e, o + b + (r() - 0.5) * 0.7], 0.035); B.leaf.bush([T.bamboo, T.bamboo2], l + a, y + e * 0.16, o + b, 0.7, e * 0.92, 0.62, high ? 16 : 6, r, 0.85, 0.85); }
  };
  for (let i = 0; i < 14; i++) { const x = 4754.5 + (i % 2) * 1.5, z = 3719.6 + Math.floor(i / 2) * 1.75, [l, o] = loc(x, z); B.solid.box(T.pot, l, C, o, 1.3, 0.72, 1.3); B.solid.box(T.soil, l, C + 0.72, o, 1.16, 0.02, 1.16); cane(x, z, C + 0.7, 5.2, 1.1, high ? 5 : 3); put(x, z, 0.66, 0.66, 0.8); }
  for (let x = 4753; x < 4807; x += 2.2) { const z = 3767 - ((x - 4749) / 60) * 1.5 - 0.75, [l, o] = loc(x, z); B.solid.box(T.pot, l, C, o, 2.15, 0.45, 0.8); cane(x, z, C + 0.45, 2.6, 1.9, high ? 5 : 3); }
  put(4780, 3766.2, 27.5, 0.45, 0.6, 0.025);
  yield;
  // --- rope posts, boards, brass stand, bins, cones by the doors
  const posts: P2[] = Array.from({ length: 11 }, (_, i) => [4783 + i * 1.9, 3700.4 - i * 0.12]);
  posts.forEach(([x, z], i) => {
    const [l, o] = loc(x, z), g = posts[i + 1];
    B.shiny.lathe(T.post, l, C, o, [[0.17, 0], [0.17, 0.02], [0.03, 0.04], [0.025, 0.95], [0.04, 0.96], [0.04, 1], [0, 1.01]], 10);
    if (g && i !== 5) { const [l1, o1] = loc(...g); let p: P3 = [l, C + 0.93, o]; for (let k = 1; k <= 5; k++) { const t = k / 5, q: P3 = [l + (l1 - l) * t, C + 0.93 - 0.08 * Math.sin(t * Math.PI), o + (o1 - o) * t]; B.solid.bar(T.rope, p, q, 0.012, 1, 0.05); p = q; } }
    put(x, z, 0.12, 0.12, 1);
  });
  const board = (x: number, z: number, yaw: number, w: number, h: number, t: keyof typeof T, y = C) => {
    const [l, o] = loc(x, z), c = Math.cos(yaw), n = Math.sin(yaw), at = (a: number, q: number, e: number): P3 => [l + c * a + n * e, y + q, o - n * a + c * e];
    B.solid.box(T.white, l, y, o, w + 0.1, h + 0.12, 0.14, yaw);
    for (const e of [1, -1]) B.solid.quad(T[t], at((-e * w) / 2, 0.06, e * 0.075), at((e * w) / 2, 0.06, e * 0.075), at((e * w) / 2, h + 0.06, e * 0.075), at((-e * w) / 2, h + 0.06, e * 0.075));
    put(x, z, w / 2, 0.12, h, yaw);
  };
  board(4803.4, 3702.6, -1.15, 3, 2.6, 'board');
  board(4800.6, 3708.4, -0.95, 1.7, 2.1, 'board2');
  board(4770.4, 3694, 0.9, 2.4, 1.3, 'board2');
  board(4771.8, 3691.4, 1.15, 1.4, 1.1, 'sign');
  for (const [x, z] of [[4802.6, 3699.2], [4783.4, 3737], [4770, 3752], [4850, 3748.6]]) { const [l, o] = loc(x, z); B.shiny.box(T.post, l, C, o, 0.5, 1.75, 0.08, 0.6); B.solid.quad(T.label, [l - 0.2, C + 1.1, o + 0.17], [l + 0.18, C + 1.1, o - 0.09], [l + 0.18, C + 1.55, o - 0.09], [l - 0.2, C + 1.55, o + 0.17], 1, true); put(x, z, 0.25, 0.12, 1.7, 0.6); }
  for (const [x, z] of [[4798.7, 3701.5], [4767.6, 3715.4], [4812, 3749.4], [4900, 3749]]) { const [l, o] = loc(x, z); B.shiny.lathe(T.steel, l, C, o, [[0.2, 0], [0.22, 0.03], [0.22, 0.78], [0.17, 0.8], [0.16, 0.74]], 16); put(x, z, 0.2, 0.2, 0.8); }
  for (const [x, z] of [[4806.8, 3716], [4809.6, 3718.4], [4811.5, 3714.8]]) { const [l, o] = loc(x, z); B.solid.box(T.dark, l, C, o, 0.36, 0.03, 0.36, 0.3); B.solid.lathe(T.cone, l, C + 0.03, o, [[0.15, 0], [0.03, 0.66], [0, 0.67]], 14); }
  yield;
  // --- the court's floor: drains, stains; benches, light posts, banners
  for (const [x, z] of [[4775, 3716], [4793, 3733], [4760, 3747], [4840, 3746], [4884, 3747.5], [4931, 3747]]) { const [l, o] = loc(x, z); B.stain.quad(T.lid, [l - 0.35, C + 0.012, o + 0.35], [l + 0.35, C + 0.012, o + 0.35], [l + 0.35, C + 0.012, o - 0.35], [l - 0.35, C + 0.012, o - 0.35]); }
  for (let i = 0; i < 90; i++) { const far = i > 52, x = far ? 4815 + r() * 195 : 4756 + r() * 50, z = far ? 3741 + r() * 9 : 3688 + r() * 74, w = 1.5 + r() * 3, [l, o] = loc(x, z), y = C + 0.007 + (i % 7) * 0.0006; if (!far && x > 4802 && z > 3752) continue; B.stain.quad(T.stain, [l - w, y, o + w], [l + w, y, o + w], [l + w, y, o - w], [l - w, y, o - w]); }
  for (const [x, z] of [[4822, 3739], [4842, 3740.4], [4862, 3741.8], [4884, 3743.2], [4906, 3744.8], [4930, 3746.4]]) { const [l, o] = loc(x, z - 0.6); B.solid.box(T.stone, l, C, o, 2.1, 0.44, 0.5, -0.07); put(x, z - 0.6, 1.05, 0.25, 0.44, -0.07); }
  const post = (M: Set, x: number, y: number, z: number, h: number) => { const [l, o] = loc(x, z); M.solid.lathe(T.dark, l, y, o, [[0.13, 0], [0.13, 0.06], [0.055, 0.09], [0.05, h - 0.7]], 8); M.glow.lathe(T.lamp, l, y + h - 0.7, o, [[0.1, 0], [0.1, 0.62], [0.02, 0.7]], 10); put(x, z, 0.12, 0.12, h); };
  for (const [x, z] of [[4760, 3762.6], [4786, 3761.6], [4752.6, 3738], [4830, 3749.6], [4866, 3748.8], [4902, 3748], [4938, 3747.4], [4975, 3746.6]]) post(B, x, C, z, 4.6);
  for (const [x, z] of [[4680, 3800], [4701, 3812], [4660, 3835], [4690, 3850], [4640, 3856], [4705, 3880]]) post(W, x, 0.08, z, 4.6);
  { const [l, o] = loc(4757.6, 3759.6); B.shiny.lathe(T.steel, l, C, o, [[0.36, 0], [0.36, 9.4], [0, 9.42]], 20); B.glow.lathe(T.lamp, l, C + 7.4, o, [[0.37, 0], [0.37, 1.7]], 20); put(4757.6, 3759.6, 0.36, 0.36, 9); }
  for (const [x, z] of [[4805.5, 3738.5], [4753.2, 3750]]) { const [l, o] = loc(x, z); B.shiny.bar(T.steel, [l, C, o], [l, C + 7.6, o], 0.1); B.solid.bar(T.steel, [l, C + 7.45, o], [l + 1.3, C + 7.45, o], 0.05); B.solid.quad(T.banner, [l + 0.12, C + 1.9, o], [l + 1.25, C + 1.9, o], [l + 1.25, C + 7.4, o], [l + 0.12, C + 7.4, o], 1, true); B.solid.box(T.granite, l, C, o, 0.7, 0.35, 0.7); put(x, z, 0.35, 0.35, 7); }
  yield;
  // --- the terrace: sunshades over tables, benches facing the hill, planter
  for (const [x, z] of [[4771.5, 3661], [4776.2, 3658.6], [4781.4, 3661.4]]) {
    const [l, o] = loc(x, z);
    B.shiny.bar(T.steel, [l, U, o], [l, U + 2.6, o], 0.06);
    for (let i = 0; i < 4; i++) { const p = (k: number): P3 => { const a = (k * Math.PI) / 2 + 0.785; return [l + Math.sin(a) * 2.1, U + 2.25, o + Math.cos(a) * 2.1]; }, a = p(i), b = p(i + 1), top: P3 = [l, U + 2.95, o]; B.solid.quad(T.cloth, a, b, top, top, 1, true); B.solid.quad(T.cloth, [a[0], a[1] - 0.22, a[2]], [b[0], b[1] - 0.22, b[2]], b, a, 0.94, true); }
    B.solid.lathe(T.white, l, U + 0.72, o, [[0.45, 0], [0.45, 0.03], [0, 0.031]], 16);
    for (const [a, b] of [[0.8, 0.1], [-0.75, 0.3], [0.1, -0.8]]) { B.solid.box(T.wood, l + a, U + 0.42, o + b, 0.42, 0.04, 0.42); for (const [e, f] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) B.solid.bar(T.dark, [l + a + e * 0.17, U, o + b + f * 0.17], [l + a + e * 0.17, U + 0.42, o + b + f * 0.17], 0.03); }
    put(x, z, 0.6, 0.6, 2.4);
  }
  for (const x of [4792, 4798, 4804, 4818, 4826]) { const [l, o] = loc(x, 3643); B.solid.box(T.wood, l, U + 0.38, o, 1.9, 0.07, 0.5); for (const e of [-0.7, 0.7]) B.solid.box(T.granite, l + e, U, o, 0.25, 0.38, 0.45); put(x, 3643, 0.95, 0.25, 0.45); }
  for (const x of [4812, 4833, 4842]) bowl(B, x, U, 3646, 0.72);
  yield;
  // --- low junipers and winter shrubs along both walls of the front steps
  LINE.forEach(([x, z], i) => { if (i % 2) return; const [x1, z1] = LINE[i + 1], L = Math.hypot(x1 - x, z1 - z), nx = -(z1 - z) / L, nz = (x1 - x) / L; for (const v of [-9.4, 5.9]) for (let s = 0; s <= L; s += 1.1) { const px = x + ((x1 - x) * s) / L + nx * v, pz = z + ((z1 - z) * s) / L + nz * v, [l, o] = loc(px, pz); if (level(px, pz) === null) W.leaf.bush([T.needles, T.bamboo2], l, 0, o, 0.8, 1.15, 0.75, high ? 18 : 8, r, 0.85, 0.5); } });
  // --- the lawn's stones (our own drawing), their lamps and labels; climbers at the wall's foot
  const G = C + 0.14, stone = (x: number, z: number, kind: number) => {
    const [l, o] = loc(x, z), S = B.solid;
    S.box(T.granite, l, G, o, 2.4, 0.12, 2.4);
    if (kind === 0) {
      // a pagoda of `n` storeys: body and spreading roof, smaller each time
      let y = G + 0.12, w = 1.5;
      S.box(T.stone, l, y, o, w + 0.3, 0.3, w + 0.3); y += 0.3;
      for (let i = 0; i < 4; i++) { const h = i ? 0.42 : 0.9; S.box(T.stone, l, y, o, w * 0.72, h, w * 0.72, 0, 0.95); y += h; S.lathe(T.stone, l, y, o, [[w * 0.55, 0], [w * 0.78, 0.13], [w * 0.8, 0.2], [w * 0.42, 0.36]], 4, 1, Math.PI / 4, Math.PI / 4 + Math.PI * 2); y += 0.34; w *= 0.8; }
      S.lathe(T.stone, l, y, o, [[0.16, 0], [0.2, 0.1], [0.08, 0.2], [0.12, 0.32], [0, 0.5]], 10);
    } else if (kind === 3) {
      // a tall stele: plain block, dark banded slab with lines cut in it, a roof-shaped cap
      S.box(T.stone, l, G + 0.12, o, 1.9, 0.7, 1.3); S.box(T.stele, l, G + 0.82, o, 1.15, 2.5, 0.34); S.box(T.stone, l, G + 3.32, o, 1.5, 0.22, 0.62); S.lathe(T.stone, l, G + 3.54, o, [[1.02, 0], [0.96, 0.1], [0.35, 0.42], [0, 0.46]], 4, 1, Math.PI / 4, Math.PI / 4 + Math.PI * 2);
    } else if (kind === 1) S.lathe(T.stone, l, G + 0.12, o, [[0.62, 0], [0.62, 0.18], [0.4, 0.34], [0.19, 0.45], [0.17, 1.35], [0.42, 1.55], [0.44, 1.65], [0.3, 1.66], [0.3, 2.15], [0.72, 2.25], [0.7, 2.33], [0.2, 2.66], [0.13, 2.7], [0.16, 2.86], [0, 3]], 8);
    else { S.lathe(T.stone, l, G + 0.12, o, [[0.75, 0], [0.75, 0.25], [0.55, 0.36], [0.55, 0.62], [0.72, 0.7], [0.5, 0.8], [0.62, 1.15], [0.5, 1.5], [0.86, 1.62], [0.8, 1.72], [0.25, 2.02], [0.2, 2.2], [0, 2.45]], 14); }
    put(x, z, 1.2, 1.2, 2.5);
    S.quad(T.label, [l - 0.3, G + 0.42, o + 1.75], [l + 0.3, G + 0.42, o + 1.75], [l + 0.3, G + 0.62, o + 1.42], [l - 0.3, G + 0.62, o + 1.42]); S.box(T.granite, l, G, o + 1.58, 0.5, 0.4, 0.2);
    for (const e of [-1.7, 1.6]) { S.box(T.dark, l + e, G, o + 1.3, 0.05, 0.16, 0.05); S.lathe(T.dark, l + e, G + 0.14, o + 1.3, [[0.05, 0], [0.09, 0.09], [0.09, 0.16], [0, 0.16]], 8); }
  };
  [[4822, 3731], [4839, 3732.2], [4858, 3734.4], [4882, 3735.6], [4909, 3737.4], [4938, 3738.6], [4957, 3740]].forEach(([x, z], i) => stone(x, z, [0, 1, 2, 3, 1, 2, 3][i]));
  for (const x of [4824, 4846, 4872, 4890, 4916]) { const z = 3721.33 + ((x - 4819) * 12.43) / 184.6 + 0.35; for (let k = 0; k < (high ? 60 : 26); k++) { const [l, o] = loc(x + (r() + r() - 1) * 4.5, z); B.leaf.bush([T.bamboo, T.bamboo2], l, C + r() * r() * 5, o, 0.3, 0.7, 0.12, 1, r, 0.8, 0.8); } }
  yield;
  // --- on the slope and at the pond: clipped pines, reeds at the kerb, the footbridge, a signpost
  const pine = (x: number, z: number, R: number) => { const [l, o] = loc(x, z); W.solid.bar(T.bark, [l, 0, o], [l + 0.3, 0.9, o + 0.1], 0.16); W.solid.bar(T.bark, [l + 0.3, 0.9, o + 0.1], [l - 0.3, 1.7, o - 0.2], 0.12); for (const [a, y, b, q] of [[0.8, 0.8, 0.2, 0.9], [-0.9, 1.15, -0.2, 0.95], [0.1, 1.6, 0.3, 0.9], [-0.2, 2, -0.3, 0.7]]) W.leaf.bush([T.needles], l + a * R, y * R, o + b * R, q * R, 0.55, q * R, high ? 26 : 12, r, 0.95, 0.75); put(x, z, 0.3, 0.3, 1.6); };
  for (const [x, z] of [[4678, 3776], [4690.5, 3771], [4704, 3763.5], [4722, 3760], [4676, 3790]]) pine(x, z, 1.25);
  for (const [x, z] of [[4716, 3808], [4724, 3802], [4752, 3794.6], [4781, 3795.6], [4711, 3834], [4727, 3856], [4760, 3872], [4834, 3846], [4829, 3832], [4826, 3868]]) for (let k = 0; k < (high ? 12 : 6); k++) { const [l, o] = loc(x + (r() - 0.5) * 5, z + (r() - 0.5) * 2.4), a = r() * 3; W.leaf.quad(T.reed, [l - Math.cos(a) * 0.6, 0, o - Math.sin(a) * 0.6], [l + Math.cos(a) * 0.6, 0, o + Math.sin(a) * 0.6], [l + Math.cos(a) * 0.7, 1.5, o + Math.sin(a) * 0.7], [l - Math.cos(a) * 0.7, 1.5, o - Math.sin(a) * 0.7], 1, true, [0, 1, 0]); }
  { const [l, o] = loc(4789.6, 3873.6), [l1, o1] = loc(4791.2, 3880.6); W.solid.bar(T.wood, [l, 0.34, o], [l1, 0.34, o1], 2, 1, 0.12); for (const e of [-0.95, 0.95]) { W.solid.bar(T.wood, [l + e, 1.2, o], [l1 + e, 1.2, o1], 0.08); for (let i = 0; i <= 5; i++) W.solid.bar(T.wood, [l + e + ((l1 - l) * i) / 5, 0.3, o + ((o1 - o) * i) / 5], [l + e + ((l1 - l) * i) / 5, 1.2, o + ((o1 - o) * i) / 5], 0.07); } }
  for (const [x, z] of [[4686, 3818], [4722, 3866]]) { const [l, o] = loc(x, z); W.solid.box(T.dark, l, 0.08, o, 0.95, 2.1, 0.12, 0.5); const c = Math.cos(0.5), n = Math.sin(0.5), at = (a: number, y: number, e: number): P3 => [l + c * a + n * e, y, o - n * a + c * e]; for (const e of [1, -1]) W.solid.quad(T.sign, at(-0.4 * e, 0.8, 0.065 * e), at(0.4 * e, 0.8, 0.065 * e), at(0.4 * e, 2, 0.065 * e), at(-0.4 * e, 2, 0.065 * e)); put(x, z, 0.48, 0.1, 2, 0.5); }
  yield;
  for (const M of [B, W]) for (const [k, m] of Object.entries(M)) { if (m.empty) continue; const q = m.mesh(`museum ${k}`, mats[k as keyof typeof mats], k === 'solid' || k === 'leaf' || k === 'shiny'); if (k === 'stain') q.renderOrder = 1; group.add(q); yield; }
  const at: [number, number, number, number][] = [[4777, 3724], [4778.1, 3724.8], [4776.4, 3725.6], [4788.6, 3714.8], [4789.5, 3714], [4679, 3828], [4680.2, 3829.1], [4678.3, 3829.6], [4681.6, 3827.7], [4682, 3830.4]].map(([x, z], i) => [...loc(x, z), i] as [number, number, number]).map(([l, o, i]) => [l, 0, o, i * 1.9]);
  return { group, hard, birds: { geo: pigeon(T.bird, T.beak), mat: new THREE.MeshStandardMaterial({ map: A.tex, vertexColors: true, roughness: 0.6 }), at } };
}

const F = (at: P2[], o: Partial<Folk> & { seed: number }): Folk => ({ at: at.map(([x, z]) => loc(x, z)), hours: [8, 21], ...o });
export const folk: Folk[] = [
  F([[4783.5, 3712.5]], { seed: 0.42, to: [0, -1], act: 'photo' }),
  F([[4777.4, 3705.2]], { seed: 0.13, to: [0.2, 1], act: 'text1' }),
  F([[4789.6, 3695.5]], { seed: 0.66, to: [-1, 0.2], act: 'text' }),
  F([[4803.5, 3705.6]], { seed: 0.21, to: [-1, 0.1] }), F([[4805.2, 3696.2]], { seed: 0.88, to: [-1, 0.1], look: true }),
  F([[4798, 3704]], { seed: 0.35, to: [1, -0.4], act: 'read' }), F([[4797.4, 3705.4]], { seed: 0.71, to: [1, -0.5] }),
  F([[4785, 3645], [4785, 3668], [4785, 3687], [4784, 3700], [4776, 3732], [4746.4, 3760.6], [4730.3, 3767.1], [4723.1, 3769.9], [4709, 3778.9], [4700.7, 3786], [4692.7, 3796.2], [4688, 3808], [4672, 3840]], { v: 1.1, seed: 0.55, start: 0.12 }),
  F([[4781, 3645], [4784, 3668], [4785.9, 3700], [4778, 3732], [4746, 3759.6], [4730, 3766.2], [4722.6, 3769.1], [4708.5, 3778.1], [4699.9, 3785.3], [4691.9, 3795.6], [4687, 3808], [4674, 3841]], { v: 1.1, seed: 0.18, start: 0.12 }),
  F([[4803.4, 3700.4], [4786, 3716], [4774, 3742], [4748, 3764.5], [4731.9, 3771], [4725.1, 3773.6], [4711.5, 3782.3], [4703.7, 3788.9], [4696.1, 3798.8], [4686, 3822]], { v: 1.2, seed: 0.77, start: 0.4 }),
  F([[4801.6, 3701.4], [4785, 3718], [4773, 3744], [4748.3, 3765.4], [4732.3, 3771.9], [4725.6, 3774.5], [4712.1, 3783.1], [4704.5, 3789.6], [4696.8, 3799.4], [4687, 3821]], { v: 1.2, seed: 0.09, start: 0.42 }),
  F([[4688, 3812], [4691.1, 3795], [4699.2, 3784.6], [4707.9, 3777.3], [4722.1, 3768.2], [4729.6, 3765.3], [4745.6, 3758.7], [4790, 3744], [4990, 3746.4]], { v: 1.25, seed: 0.93, start: 0.2 }),
  F([[4687, 3813], [4690.5, 3794.5], [4698.6, 3784.1], [4707.4, 3776.6], [4721.7, 3767.5], [4729.3, 3764.5], [4745.3, 3758], [4790, 3745], [4990, 3747.4]], { v: 1.25, seed: 0.3, start: 0.2, child: true }),
  F([[4690, 3809], [4693.1, 3796.6], [4701, 3786.3], [4709.3, 3779.3], [4723.3, 3770.4], [4730.5, 3767.6], [4746.6, 3761], [4776, 3740], [4776, 3688], [4776, 3668], [4788, 3648]], { v: 1, seed: 0.61, start: 0.55 }),
  F([[4771, 3687], [4771, 3668], [4785, 3665.5], [4800, 3650]], { v: 0.9, seed: 0.05, start: 0.3 }), F([[4796, 3687], [4794, 3668], [4786, 3648]], { v: 0.95, seed: 0.48, start: 0.6 }),
  F([[4787.5, 3681.4]], { seed: 0.26, to: [0, 1], sit: 0.15, act: 'text1' }), F([[4789, 3681.4]], { seed: 0.83, to: [0, 1], sit: 0.15 }), F([[4773.6, 3677.6]], { seed: 0.51, to: [0, 1], sit: 0.15, act: 'read' }),
  F([[4790.6, 3641.7]], { seed: 0.97, to: [0, -1], act: 'photo' }), F([[4796, 3641.8]], { seed: 0.39, to: [0.1, -1], look: true }), F([[4797, 3641.8]], { seed: 0.15, to: [-0.1, -1], act: 'talk' }), F([[4814.6, 3642]], { seed: 0.7, to: [0, -1] }), F([[4823, 3641.8]], { seed: 0.02, to: [0, -1], act: 'photo' }),
  F([[4818, 3643]], { seed: 0.57, to: [0, 1], sit: 0.45, act: 'text1' }), F([[4804.4, 3643]], { seed: 0.23, to: [0, 1], sit: 0.45 }),
  F([[4772.3, 3661.1]], { seed: 0.8, to: [-1, 0], sit: 0.45, act: 'text' }), F([[4775.45, 3658.9]], { seed: 0.33, to: [1, -0.2], sit: 0.45 }),
  F([[4761.8, 3730.2]], { seed: 0.64, to: [0.2, -1], look: true }), F([[4763.2, 3730.4]], { seed: 0.11, to: [-0.3, -1], act: 'talk' }), F([[4790, 3752], [4756, 3700]], { v: 1.2, seed: 0.45, start: 0.3 }),
  F([[4842, 3739.8]], { seed: 0.91, to: [0, 1], sit: 0.44 }), F([[4841.2, 3739.8]], { seed: 0.52, to: [0, 1], sit: 0.44, act: 'text1' }), F([[4884.4, 3742.6]], { seed: 0.27, to: [0, 1], sit: 0.44, act: 'read' }),
  F([[4858.4, 3738.4]], { seed: 0.74, to: [0, -1], act: 'photo' }), F([[4910, 3741.6]], { seed: 0.06, to: [-0.1, -1], look: true }),
  F([[4660, 3850], [4700, 3866], [4742, 3900]], { v: 1.2, seed: 0.6, start: 0.4 }), F([[4668, 3826]], { seed: 0.84, to: [1, -0.4], act: 'call' }), F([[4640, 3850], [4682, 3816]], { v: 1.3, seed: 0.37, start: 0.5 }), F([[4684.8, 3819.4]], { seed: 0.16, to: [0.4, -1] }),
];
export const trees = {
  pine: ([[4668, 3772, 1.1, 0], [4664, 3786, 1, 1], [4660, 3800, 1.15, 2], [4682, 3762, 1, 3], [4696, 3758, 1.1, 4], [4733, 3757.6, 0.8, 5], [4830, 3773, 1, 2.2], [4856, 3771, 0.95, 1.1], [4722, 3789, 1.1, 0.4], [4738, 3784, 1, 3.4], [4756, 3782, 1.1, 5.2], [4775, 3783, 1, 2]] as [number, number, number, number][]).map(([x, z, h, a]) => [...loc(x, z), h, a]),
};
