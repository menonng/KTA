// The square before Yongsan station and the head of its broad steps, filled from the user's
// photograph (looked at only) after an inventory of what is in it: benches, tactile band, stepped wall
// with bamboo over it, coloured panels, posts, shelters, taxis, booth, garden, people, pigeons.
// Where the ground runs beyond the photograph: OpenStreetMap (ODbL). The paintings, the sculpture (a
// pomegranate where the photograph has another work) and the posters are our own; the names are
// docs/brand-bible.md 3.18. Sizes read off the photograph, good to about 10 %.
import * as THREE from 'three';
import { Atlas, Mesher, fill, grain, heading, leaves, onMap, sheetMats, text, type Ctx, type Frame, type P3, type UV } from './kit';
import { rng } from '../station';
import { lazyCanvasTexture } from '../bmtex';
import { snowTop } from '../topsnow';
import { pigeon, pigeonTiles } from './pigeon';
import type { Folk, SceneParts } from './index';

/** Foot of the steps and the way up them; l grows up the steps, o to the left looking up. */
export const FRAME: Frame = { f: [3498.79, 3129.65], d: [-0.67403, -0.7387] };
const TOP = 8.7, RUN = 4.65, PER = 6.2, UP = 1.74, HEAD = 29.45, TREADS = 11;
/** Height of the tread at l. */
export const stepY = (l: number) => {
  if (l <= 0) return 0;
  const k = Math.floor(l / PER), r = l - k * PER;
  return Math.min(TOP, k * UP + (r >= RUN ? UP : (Math.ceil((r / RUN) * TREADS) / TREADS) * UP));
};
const ramp = (l: number) => { const k = Math.floor(Math.max(0, l) / PER), r = Math.max(0, l) - k * PER; return Math.min(TOP, k * UP + (Math.min(r, RUN) / RUN) * UP); };

const C = { teal: '#1f8fb0', violet: '#7a52a8', tomato: '#dd4a2e', lime: '#b7cc45', amber: '#e8b433', rose: '#c93a80', navy: '#2b3f8c', peach: '#efb894', cream: '#f3efe4', leaf: '#4d9a57' };

/** The square's granite, 9.6 x 9.6 m: slabs of several greys in courses, dark joints, paired white drain slots. */
const paveTex = () => { const t = lazyCanvasTexture(1024, 1024, (g) => {
  const r = rng(7001), k = 1024 / 9.6;
  fill(g, '#5b5d5e', 1024, 1024);
  for (let j = 0; j < 16; j++) {
    let x = -r() * 1.2;
    const tone = r();
    while (x < 9.6) {
      const w = 0.6 + Math.floor(r() * 3) * 0.3, v = 96 + tone * 22 + r() * 34;
      g.fillStyle = `rgb(${v},${v + 1},${v + 1})`;
      g.fillRect(x * k + 1, j * 0.6 * k + 1, w * k - 2, 0.6 * k - 2);
      x += w;
    }
  }
  grain(g, r, 1024, 1024, 26000, 0.12, 1.6);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,38,34,${0.04 + 0.05 * r()})`; g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = r() < 0.5 ? 'rgba(30,30,30,0.5)' : 'rgba(225,222,214,0.5)'; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + 1.6 * r(), 0, 7); g.fill(); }
  g.fillStyle = '#e4e5e2';
  g.fillRect(0, 0, 0.1 * k, 1024);
  g.fillRect(0.32 * k, 0, 0.08 * k, 1024);
  g.fillRect(0, 4.8 * k, 1024, 0.07 * k);
  g.fillStyle = '#3c3e3f';
  g.fillRect(0.13 * k, 0, 0.16 * k, 1024);
  g.fillStyle = '#e4e5e2';
  for (let y = 0; y < 1024; y += 9) g.fillRect(0.14 * k, y, 0.14 * k, 2.5);
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/** A flower, a ring, a cross of petals: the figures of the wall and the panels. */
const figure = (g: Ctx, kind: number, x: number, y: number, s: number, c: string, bg = '#d3d2c0') => {
  g.fillStyle = g.strokeStyle = c;
  g.save();
  g.translate(x, y);
  if (kind === 0) { g.lineWidth = s * 0.28; g.beginPath(); g.arc(0, 0, s * 0.36, 0.5, 6.5); g.stroke(); }
  else if (kind === 1) { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(Math.cos(i * 1.257) * s * 0.28, Math.sin(i * 1.257) * s * 0.28, s * 0.25, s * 0.18, i * 1.257, 0, 7); g.fill(); } g.fillStyle = bg; g.beginPath(); g.arc(0, 0, s * 0.11, 0, 7); g.fill(); }
  else if (kind === 2) { for (const a of [0.8, 2.37, 3.94, 5.5]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.32, -s * 0.24, s * 0.55, 0); g.quadraticCurveTo(s * 0.32, s * 0.24, 0, 0); g.fill(); g.restore(); } }
  else if (kind === 3) { g.beginPath(); g.moveTo(-s * 0.4, s * 0.4); g.quadraticCurveTo(-s * 0.5, -s * 0.4, s * 0.45, -s * 0.45); g.quadraticCurveTo(s * 0.4, s * 0.45, -s * 0.4, s * 0.4); g.fill(); g.strokeStyle = bg; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(-s * 0.3, s * 0.3); g.lineTo(s * 0.25, -s * 0.25); g.stroke(); }
  else { g.beginPath(); g.arc(0, 0, s * 0.42, Math.PI, 0); g.fill(); g.beginPath(); g.arc(0, s * 0.06, s * 0.42, 0, Math.PI); g.globalAlpha = 0.55; g.fill(); }
  g.restore();
};

/** The stepped wall's boards: u along the climb (25.2 m), v up from the steps' line (-0.2 .. 2.2 m). */
const WALL = { l0: 1.4, n: 18, w: 1.4, o: -7.62, low: -0.3, high: 2.1 };
const wallTex = () => lazyCanvasTexture(4096, 512, (g) => {
  const r = rng(7019), L = WALL.n * WALL.w, k = 4096 / L, h = 512 / (WALL.high - WALL.low);
  fill(g, '#d2d1c0', 4096, 512);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,88,70' : '250,250,240'},${0.03 + 0.05 * r()})`; g.fillRect(r() * 4096, r() * 512, 40 + r() * 300, 60 + r() * 400); }
  const Y = (y: number) => 512 - (y - WALL.low) * h;
  // the lettering and the figures between, spaced along the climb
  g.save();
  text(g, 'DASOL', 9.6 * k, Y(0.72), 1.02 * h, '#8d9a92', '800');
  text(g, 'YARD', 14.3 * k, Y(0.72), 1.02 * h, '#8d9a92', '800');
  text(g, '다솔 마당', 21.2 * k, Y(0.52), 0.6 * h, '#66776f', '800');
  g.restore();
  const K: [number, number, number, number, string][] = [[2.6, 1.05, 0.62, 0, C.navy], [3.9, 0.6, 0.55, 1, C.rose], [5.3, 1.2, 0.5, 2, C.violet], [6.4, 0.5, 0.5, 3, C.leaf], [12, 1.35, 0.5, 4, C.amber], [16.9, 1.2, 0.72, 1, '#c0487c'], [17.9, 0.55, 0.5, 0, C.teal], [18.9, 1.45, 0.55, 2, '#6d57a0'], [23.3, 1.25, 0.85, 0, '#3a55a0'], [24.2, 0.75, 0.8, 1, '#cf87a8'], [7.8, 1.4, 0.42, 1, C.tomato], [20.2, 1.5, 0.4, 3, C.teal]];
  for (const [x, y, s, n, c] of K) figure(g, n, x * k, Y(y), s * k, c);
  for (let i = 0; i < WALL.n; i++) {
    const x = i * WALL.w * k;
    g.fillStyle = 'rgba(70,70,58,0.7)';
    g.fillRect(x, 0, 2.5, 512);
    g.fillStyle = 'rgba(255,255,248,0.35)';
    g.fillRect(x + 2.5, 0, 2, 512);
    g.fillStyle = 'rgba(80,78,66,0.75)';
    for (const y of [0.1, 0.8, 1.5]) for (const e of [0.08, WALL.w - 0.08]) { g.beginPath(); g.arc(x + e * k, Y(y), 3, 0, 7); g.fill(); }
    if (i % 3 === 1) { g.strokeStyle = '#56645c'; g.lineWidth = 3; g.beginPath(); g.arc(x + 0.46 * k, Y(1.02), 0.07 * k, 0, 7); g.stroke(); text(g, '다솔건축', x + 0.8 * k, Y(1.06), 17, '#56645c'); text(g, 'DASOL BUILD', x + 0.8 * k, Y(0.96), 10, '#56645c', '500'); }
    if (r() < 0.4) { g.fillStyle = 'rgba(246,246,240,0.9)'; g.fillRect(x + r() * 1.1 * k, Y(1.3 + 0.3 * r()), 12, 9); }
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(74,68,50,${0.04 + 0.08 * r()})`; g.fillRect(r() * 4096, Y(0.4 * r()), 2 + r() * 30, 512); }
  grain(g, r, 4096, 512, 5000, 0.12);
});

/** Dry stems and leaves on the great post: 14.8 m round, 14 m up, see-through between. */
const ivyTex = () => lazyCanvasTexture(1024, 1024, (g) => {
  const r = rng(7027), k = 1024 / 14;
  g.clearRect(0, 0, 1024, 1024);
  const stem = (x: number, y: number, a: number, len: number, w: number) => {
    for (let i = 0; i < len; i++) {
      const nx = x + Math.cos(a) * 9, ny = y - Math.sin(a) * 9;
      g.strokeStyle = r() < 0.5 ? '#6d5a45' : '#85725b';
      g.lineWidth = w * (1 - (i / len) * 0.7);
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny;
      a += (r() - 0.5) * 0.7 + (Math.PI / 2 - a) * 0.05;
      if (w > 1.3 && r() < 0.16) stem(x, y, a + (r() < 0.5 ? 0.8 : -0.8), len * 0.4, w * 0.6);
      if (r() < 0.12) { g.fillStyle = ['#8f7a3c', '#a06a34', '#6f7a3c', '#7a4c2c'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x + (r() - 0.5) * 12, y + (r() - 0.5) * 12, 5, 3.4, r() * 3, 0, 7); g.fill(); }
    }
  };
  for (let i = 0; i < 24; i++) stem(((i + r()) / 24) * 1024, 1022, Math.PI / 2 + (r() - 0.5), 14 + r() * 34, 2 + r() * 2.4);
  // rust run down from the ledges
  for (const y of [4.6, 9.2]) for (let i = 0; i < 44; i++) {
    const x = r() * 1024, top = 1024 - y * k, l = 20 + r() * 80, q = g.createLinearGradient(0, top, 0, top + l);
    q.addColorStop(0, 'rgba(120,72,36,0.9)'); q.addColorStop(1, 'rgba(120,72,36,0)');
    g.fillStyle = q;
    g.fillRect(x, top, 3 + r() * 16, l);
  }
});

/** Everything's picture. */
const sheet = (A: Atlas) => {
  const plain = (c: string, n = 900, s = 128) => A.tile(s, s, (g, w, h, r) => { fill(g, c, w, h); grain(g, r, w, h, n); });
  const T = {
    wood: A.tile(512, 128, (g, w, h, r) => { fill(g, '#2a211a', w, h); for (let i = 0; i < 8; i++) { const v = r() * 22; g.fillStyle = `rgb(${132 + v},${112 + v},${94 + v})`; g.fillRect(0, i * 16 + 2, w, 13); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(50,36,26,${0.1 + 0.2 * r()})`; g.fillRect(r() * w, i * 16 + 3 + r() * 10, 20 + r() * 120, 1); } for (const x of [40, 256, 472]) { g.fillStyle = '#3a3a3a'; g.fillRect(x, i * 16 + 8, 3, 3); } } }),
    tact: A.tile(256, 256, (g, w, h, r) => { fill(g, '#5e4c3a', w, h); g.fillStyle = '#a3845f'; g.fillRect(3, 3, w - 6, h - 6); grain(g, r, w, h, 2600, 0.2); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = (i + 0.5) * w / 6, y = (j + 0.5) * h / 6, q = g.createRadialGradient(x - 4, y - 4, 2, x, y, 14); q.addColorStop(0, '#d3b186'); q.addColorStop(0.7, '#9d7c56'); q.addColorStop(1, '#4e3d2c'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); } }),
    dome: plain('#b08e66', 900, 64),
    slab: A.tile(512, 512, (g, w, h, r) => { fill(g, '#17181a', w, h); for (const [x, y, a, b] of [[0, 0, 340, 256], [340, 0, 172, 256], [0, 256, 200, 256], [200, 256, 312, 256]]) { const v = 82 + r() * 14; g.fillStyle = `rgb(${v + 1},${v + 1},${v})`; g.fillRect(x + 3, y + 3, a - 6, b - 6); } grain(g, r, w, h, 14000, 0.4, 2); for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(8,8,8,0.22)'; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 30, 5 + r() * 14, r() * 3, 0, 7); g.fill(); } }),
    paint: A.tile(256, 256, (g, w, h, r) => { fill(g, '#ecebe6', w, h); grain(g, r, w, h, 1600, 0.08); g.fillStyle = 'rgba(120,112,96,0.25)'; for (let i = 0; i < 12; i++) g.fillRect(r() * w, r() * h * 0.5, 1 + r() * 3, 40 + r() * 100); }),
    black: plain('#1b1c1e'), steel: plain('#8d9396'), dark: plain('#3a3e41'), yellow: plain('#d9a92f', 500, 64), rock: plain('#7b776d', 2600),
    soil: A.tile(128, 128, (g, w, h, r) => { fill(g, '#4d4030', w, h); grain(g, r, w, h, 2400, 0.4, 4); }),
    stone: A.tile(256, 128, (g, w, h, r) => { fill(g, '#a9a9a3', w, h); grain(g, r, w, h, 5000, 0.3); g.fillStyle = 'rgba(40,40,38,0.7)'; for (const x of [0, 128]) g.fillRect(x, 0, 2, h); }),
    // the pomegranate: dark red panels between ribs, seeds in the split
    rind: A.tile(512, 512, (g, w, h, r) => { fill(g, '#6a2429', w, h); for (let i = 0; i < 16; i++) for (let j = 0; j < 10; j++) { const v = r() * 20; g.fillStyle = `rgb(${98 + v},${30 + v * 0.5},${36 + v * 0.5})`; g.fillRect(i * 32 + 1.5, j * 51.2 + 1.5, 29, 48); } g.fillStyle = 'rgba(255,190,170,0.14)'; for (let i = 0; i < 16; i++) g.fillRect(i * 32 + 4, 0, 5, h); grain(g, r, w, h, 4000, 0.2); g.fillStyle = '#efd9c9'; g.beginPath(); g.moveTo(230, 60); g.quadraticCurveTo(300, 200, 262, 400); g.quadraticCurveTo(200, 240, 230, 60); g.fill(); for (let i = 0; i < 46; i++) { const y = 100 + r() * 260, x = 246 + (r() - 0.5) * 44 * Math.sin(((y - 60) / 340) * 3.1); g.fillStyle = r() < 0.5 ? '#a81f38' : '#c94257'; g.beginPath(); g.ellipse(x, y, 7, 9, r(), 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,220,0.6)'; g.fillRect(x - 2, y - 4, 2, 3); } }),
    plinth: A.tile(256, 128, (g, w, h, r) => { fill(g, '#e9e9e5', w, h); grain(g, r, w, h, 700, 0.08); g.fillStyle = '#c9cac6'; g.fillRect(0, 96, w, 3); text(g, '석류 · Pomegranate', 128, 50, 17, '#4b4b4b'); text(g, '다솔 마당', 128, 72, 12, '#7a7a7a', '500'); }),
    notice: A.tile(128, 192, (g, w, h, r) => { fill(g, '#f3f3ef', w, h); text(g, '공사 안내', 64, 24, 20, '#2d3a44'); g.fillStyle = '#5c6a72'; for (let i = 0; i < 12; i++) g.fillRect(12, 46 + i * 10, 60 + r() * 44, 3); g.fillStyle = '#c14b38'; g.fillRect(12, 172, 104, 8); }),
    rack: A.tile(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); fill(g, '#26282a', w, h); text(g, '오늘의', 64, 44, 24, '#e8e2d2'); text(g, '행사', 64, 78, 30, '#e8b433'); g.fillStyle = '#d8d2c2'; for (let i = 0; i < 9; i++) g.fillRect(18, 108 + i * 14, 92 - (i % 3) * 20, 4); }),
    sign: A.tile(256, 128, (g, w, h) => { fill(g, '#e6b63a', w, h); g.strokeStyle = '#2a2a26'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); text(g, '택시 승강장', 128, 46, 36, '#2a2a26'); text(g, 'TAXI  →', 128, 92, 30, '#2a2a26'); }),
    stop: A.tile(128, 256, (g, w, h) => { fill(g, '#f1f1ec', w, h); g.fillStyle = '#2b5fa8'; g.fillRect(0, 0, w, 54); text(g, '용산역', 64, 27, 26, '#fff'); const R = [['100', '#2b62b5'], ['149', '#2b62b5'], ['505', '#2b62b5'], ['750', '#2b62b5'], ['2016', '#3f8f4a'], ['용산03', '#3f8f4a']]; R.forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(14, 64 + i * 30, 100, 24); text(g, t, 64, 77 + i * 30, 18, '#fff'); }); }),
    shutter: A.tile(256, 256, (g, w, h, r) => { fill(g, '#a7abab', w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(60,64,66,0.45)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y + 3, w, 2); } grain(g, r, w, h, 900, 0.15); }),
    fascia: A.tile(512, 96, (g, w, h) => { fill(g, '#2c3b4b', w, h); text(g, '용산 알뜰 장터', 256, 40, 44, '#f1efe6'); text(g, '매주 토 · 일 11:00 – 18:00', 256, 76, 18, '#c8d2da', '500'); }),
    hoard: A.tile(1024, 128, (g, w, h, r) => { fill(g, '#2f5cb0', w, h); g.fillStyle = '#e9edf4'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 172, h); g.quadraticCurveTo(i * 172 + 90, 34 + (i % 2) * 30, i * 172 + 172, h * 0.7); g.lineTo(i * 172 + 172, h); g.fill(); } g.fillRect(0, 0, w, 8); for (const x of [170, 512, 854]) text(g, '새 단장 중', x, 40, 34, '#f4f6fa'); grain(g, r, w, h, 700, 0.1); }),
    stripe: A.tile(256, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#eceef0' : '#33527f'; g.fillRect(i * 16, 0, 16, h); } }),
    glass: A.tile(256, 128, (g, w, h, r) => { fill(g, '#aebdc2', w, h); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(90, 0); g.lineTo(30, h); g.lineTo(0, h); g.fill(); grain(g, r, w, h, 200, 0.2); }),
    lawnrail: plain('#5a5348', 700, 64), rubber: plain('#222324', 300, 64), ...pigeonTiles(A),
    litter: A.tile(64, 64, (g, w, h, r) => { fill(g, '#6b4a2b', w, h); grain(g, r, w, h, 300, 0.4); }),
    lens: A.tile(64, 64, (g, w, h) => { fill(g, '#2a2a2a', w, h); const q = g.createRadialGradient(32, 32, 2, 32, 32, 28); q.addColorStop(0, '#fff6dc'); q.addColorStop(1, '#3a352a'); g.fillStyle = q; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); }),
    lid: A.tile(128, 128, (g, w, h, r) => { fill(g, '#8d8e8c', w, h); g.fillStyle = '#4b4d4e'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#6e7071'; g.lineWidth = 3; for (let i = 10; i < 58; i += 9) { g.beginPath(); g.arc(64, 64, i, 0, 7); g.stroke(); } grain(g, r, w, h, 600, 0.2); }),
    head: A.tile(64, 160, (g, w, h) => { fill(g, '#1a1c1d', w, h); for (const [y, c] of [[28, '#5a1a18'], [80, '#5a4614'], [132, '#49c98a']] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(32, y, 20, 0, 7); g.fill(); } }),
    domeW: A.tile(256, 128, (g, w, h, r) => { fill(g, '#eceeee', w, h); g.strokeStyle = 'rgba(130,140,144,0.7)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } grain(g, r, w, h, 400, 0.08); }),
  };
  const post = (n: number) => A.tile(192, 288, (g, w, h, r) => {
    const bg = ['#d2407f', '#e4633c', '#c93a68', '#5b4aa0'][n];
    fill(g, bg, w, h);
    if (n % 2 === 0) { g.fillStyle = 'rgba(255,255,255,0.14)'; for (let i = 0; i < 7; i++) { g.save(); g.translate(96, 150); g.rotate(i * 0.9); g.fillRect(0, -14, 220, 28); g.restore(); } g.fillStyle = '#7d1230'; g.beginPath(); g.roundRect(70, 104, 52, 130, 12); g.fill(); g.fillRect(84, 74, 24, 36); g.fillStyle = '#f6e6d8'; g.fillRect(74, 146, 44, 46); text(g, '붉은술', 96, 169, 15, '#7d1230'); text(g, n ? '겨울엔 붉게' : '열매청 붉은술', 96, 38, 27, '#fff', '800', 180); text(g, '열매로 담근 한 병', 96, 262, 15, '#fff', '600'); }
    else { for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); } text(g, '첫눈', 96, 90, 58, '#fff', '800'); text(g, '마당', 96, 150, 58, '#ffe9a8', '800'); text(g, '12.1 – 1.31', 96, 214, 22, '#fff'); text(g, '다솔파크몰 광장', 96, 246, 17, '#fff', '600'); }
  });
  const F = [C.teal, C.cream, C.violet, C.tomato, C.navy, C.tomato, C.rose, C.amber, C.violet, C.peach, C.cream, C.rose, C.cream, C.navy, C.lime, C.tomato];
  const G: [number, string][] = [[2, C.navy], [4, C.teal], [2, C.lime], [3, C.amber], [4, C.cream], [0, C.navy], [1, C.cream], [2, C.tomato], [3, C.cream], [4, C.tomato], [-1, ''], [0, C.cream], [3, C.lime], [4, C.peach], [1, C.tomato], [2, C.amber]];
  const panels = F.map((c, i) => A.tile(160, 128, (g, w, h, r) => { fill(g, c, w, h); if (G[i][0] < 0) { text(g, 'DASOL', 80, 52, 34, '#4a4f55', '800'); text(g, 'YARD', 80, 84, 26, '#4a4f55', '600'); } else figure(g, G[i][0], w * (0.35 + 0.3 * r()), h * 0.52, 104, G[i][1], c); grain(g, r, w, h, 300, 0.05); }));
  const bam = [0, 1, 2].map((i) => A.tile(256, 256, leaves(['#3f5a28', '#567236', '#6f8a45', '#8a9a58', '#33491f', '#a09a5c'], 190, 0.2, 0.026, '#6a6a3c')));
  const shrub = [0, 1].map(() => A.tile(256, 256, leaves(['#46592c', '#5b6c36', '#74804a', '#7a6a3a', '#34451f'], 260, 0.085, 0.05, '#4c4030')));
  const rust = [0, 1].map(() => A.tile(256, 256, leaves(['#a5682c', '#c08a3a', '#8c5a2c', '#7a7438', '#b79c4c'], 170, 0.11, 0.05, '#5c4630')));
  const reed = [0, 1].map(() => A.tile(256, 256, leaves(['#b79a5c', '#cbb070', '#a08447', '#d6c08a', '#8f7a48'], 130, 0.34, 0.012, '#94804e')));
  return { ...T, posters: [0, 1, 2, 3].map(post), panels, bam, shrub, rust, reed };
};

const PANEL = { l: -12.0, o0: 6.3, dw: 2.02, y0: 7.7, dh: 1.2 };

export function* build(ground: (l: number, o: number) => number, high: boolean): Generator<void, SceneParts, void> {
  const g = new THREE.Group(), F = FRAME, A = new Atlas(2048), T = sheet(A), r = rng(7100);
  g.matrixAutoUpdate = false;
  yield* A.paint();
  const M = { solid: new Mesher(F), shiny: new Mesher(F), glow: new Mesher(F), glass: new Mesher(F), leaf: new Mesher(F) }, S = M.solid;
  /** Boxes one cannot walk through: l, o, yaw, half sizes, top. */
  const hard: number[] = [];
  const block = (l: number, o: number, hl: number, ho: number, top: number, yaw = 0) => { const p = onMap(F, l, o); hard.push(p[0], p[1], Math.atan2(F.d[0], F.d[1]) + yaw, ho, hl, top); };
  const gy = (l: number, o: number) => (l > 0 && Math.abs(o) < 7.6 ? stepY(l) : ground(l, o));

  // ---- the landing and the head of the steps, in the dark under the roof
  const D = 0.42;
  for (let l = HEAD; l < 40; l += 2.4) for (let o = -7.5; o < 7.4; o += 2.4) { const a = Math.min(2.4, 40 - l), b = Math.min(2.4, 7.5 - o); S.quad([T.slab[0], T.slab[1], T.slab[0] + (T.slab[2] - T.slab[0]) * (a / 2.4), T.slab[1] + (T.slab[3] - T.slab[1]) * (b / 2.4)], [l, TOP + 0.012, o + b], [l + a, TOP + 0.012, o + b], [l + a, TOP + 0.012, o], [l, TOP + 0.012, o], D); }
  // the upper treads: the same dark stone, each with its paler nosing, lighter towards the open
  for (let k = 2; k < 5; k++) for (let i = 0; i < TREADS; i++) {
    const l0 = k * PER + (i * RUN) / TREADS, l1 = i === TREADS - 1 ? (k + 1) * PER : l0 + RUN / TREADS, y = stepY((l0 + l1) / 2);
    if (y >= TOP - 0.01) break;
    const e = 0.3 + 0.4 * Math.min(1, (HEAD - l0) / 16);
    for (let o = -7.5; o < 7.4; o += 2.4) { const b = Math.min(2.4, 7.5 - o), v = T.slab[1] + (T.slab[3] - T.slab[1]) * r() * 0.8; S.quad([T.slab[0], v, T.slab[2], v + (T.slab[3] - T.slab[1]) * 0.17], [l0 + 0.05, y + 0.008, o + b], [l1, y + 0.008, o + b], [l1, y + 0.008, o], [l0 + 0.05, y + 0.008, o], e); }
  }
  const TL = HEAD + 0.55;
  for (let i = 0; i < 2; i++) for (let k = 0; k < 50; k++) { const l = TL + i * 0.3, o = -7.5 + k * 0.3; S.quad(T.tact, [l, TOP + 0.018, o + 0.3], [l + 0.3, TOP + 0.018, o + 0.3], [l + 0.3, TOP + 0.018, o], [l, TOP + 0.018, o], 0.46); if (high) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) S.lathe(T.dome, l + 0.025 + a * 0.05, TOP + 0.018, o + 0.025 + b * 0.05, [[0.017, 0], [0.011, 0.006], [0, 0.0065]], 6, 0.48); if (k % 10 === 9) yield; }
  // benches: slats on a frame
  const bench = (l: number, o: number, len: number, wide: number, y: number, h: number, s: number) => {
    for (let k = 0; k < 6; k++) { const e = l - wide / 2 + (k + 0.5) * (wide / 6); S.box([T.wood[0], T.wood[1] + (T.wood[3] - T.wood[1]) * 0.02, T.wood[2], T.wood[1] + (T.wood[3] - T.wood[1]) * 0.11], e, y + h - 0.045, o, wide / 6 - 0.012, 0.045, len, 0, s); }
    for (const e of [-1, 1]) { S.box(T.black, l, y, o + e * (len / 2 - 0.12), wide - 0.06, h - 0.05, 0.06, 0, s); S.box(T.wood, l + e * (wide / 2 - 0.02), y + h - 0.2, o, 0.03, 0.15, len, 0, s * 0.8); }
  };
  const seat1 = { l: 28.75, y: stepY(28.3), h: 8.83 - stepY(28.3) };
  bench(seat1.l, 0.35, 3.1, 0.9, seat1.y, seat1.h, 0.55);
  bench(24.3, 1.5, 3, 0.8, 6.96, 0.45, 0.62);
  bench(11.8, -2.4, 3.2, 0.8, 3.48, 0.45, 0.8);
  // scraps, leaves
  for (let i = 0; i < 26; i++) { const l = i < 10 ? HEAD + 0.2 + r() * 4 : r() * 28, o = -6.8 + r() * 13, a = r() * 6.3, w = 0.02 + r() * 0.05; S.box(T.litter, l, gy(l, o) + 0.013, o, w * 2, 0.006, w, a, 0.6); }
  // the board at the right edge, the wire bin, a notice stand
  for (const e of [-1, 1]) { const [a, b] = e < 0 ? [0.45, 1.05] : [1.05, 0.45]; S.quad(T.rack, [30.9 + e * 0.28, TOP, a], [30.9 + e * 0.28, TOP, b], [30.9 + e * 0.02, TOP + 0.98, b], [30.9 + e * 0.02, TOP + 0.98, a], 0.5, true); }
  { const [l, o] = [27.3, -2.8], y = stepY(l); for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.283; S.bar(T.steel, [l + Math.sin(a) * 0.2, y, o + Math.cos(a) * 0.2], [l + Math.sin(a) * 0.26, y + 0.82, o + Math.cos(a) * 0.26], 0.008, 0.7); } S.lathe(T.steel, l, y + 0.78, o, [[0.25, 0], [0.275, 0.02], [0.275, 0.05], [0.25, 0.05]], 18, 0.8); S.lathe(T.paint, l, y + 0.06, o, [[0.18, 0], [0.22, 0.6], [0.2, 0.6]], 12, 0.75); }
  yield;

  // ---- the ceiling's fittings: beam with spots, the slot, a finer line
  S.box(T.black, 29.9, 13.25, -0.5, 0.5, 0.55, 18, 0, 0.6);
  for (const o of [6, 4.1, 2.2, 0.4, -1.6, -3.6, -5.6]) { S.bar(T.black, [29.4, 13.1, o], [29.4, 12.95, o], 0.05, 0.8); S.lathe(T.dark, 29.28, 12.62, o, [[0, 0], [0.1, 0], [0.105, 0.3], [0.06, 0.36], [0, 0.36]], 14, 0.55); M.glow.quad(T.lens, [29.36, 12.61, o - 0.08], [29.2, 12.61, o - 0.08], [29.2, 12.61, o + 0.08], [29.36, 12.61, o + 0.08], 1, true); }
  S.box(T.black, 15.8, 13.8, 0.4, 0.13, 0.12, 10.8, 0, 0.5);
  S.box(T.black, 2, 13.84, 0.6, 0.06, 0.08, 9, 0, 0.5);

  // ---- the stepped wall, bamboo over it
  const wallM = new Mesher(F), L = WALL.n * WALL.w, wu = (l: number) => (l - WALL.l0) / L, wv = (y: number, l: number) => (y - ramp(l) - WALL.low) / (WALL.high - WALL.low);
  for (let i = 0; i < WALL.n; i++) {
    const l0 = WALL.l0 + i * WALL.w, l1 = l0 + WALL.w, y1 = ramp(l1 - 0.2) + 1.62, [b0, b1] = [ramp(l0) - 0.25, ramp(l1) - 0.25], o = WALL.o, m = (l0 + l1) / 2;
    // (the picture is laid along the slope, so its lettering climbs with the steps)
    const V: [P3, UV][] = [[[l0, b0, o], [0, 0, 0, 0]], [[l1, b1, o], [0, 0, 0, 0]], [[l1, y1, o], [0, 0, 0, 0]], [[l0, y1, o], [0, 0, 0, 0]]];
    const uv = V.map(([p]) => [wu(p[0]), Math.min(0.999, wv(p[1], p[0]))]);
    wallM.quad([0, 0, 1, 1], V[0][0], V[1][0], V[2][0], V[3][0], 0.92);
    const U = wallM.U, n = U.length - 12;
    [0, 1, 2, 0, 2, 3].forEach((q, j) => { U[n + j * 2] = uv[q][0]; U[n + j * 2 + 1] = uv[q][1]; });
    S.box(T.paint, m, b0 - 0.1, o - 0.07, WALL.w, y1 - b0 + 0.1, 0.11, 0, 0.62);
    S.box(T.steel, m, y1, o - 0.05, WALL.w, 0.03, 0.14, 0, 0.9);
    block(m, o - 0.06, WALL.w / 2, 0.08, y1);
    // earth behind, and what grows in it
    S.box(T.stone, m, -0.1, o - 2, WALL.w, y1 - 0.55, 3.7, 0, 0.8);
    S.quad(T.soil, [l0, y1 - 0.54, o - 0.15], [l1, y1 - 0.54, o - 0.15], [l1, y1 - 0.54, o - 3.85], [l0, y1 - 0.54, o - 3.85], 0.8);
    for (let k = 0; k < (high ? 5 : 3); k++) { const q = r(); M.leaf.bush(q < 0.7 ? T.bam : q < 0.97 ? T.shrub : T.rust, l0 + r() * WALL.w, y1 - 0.75 + r() * 0.2, o - 0.55 - r() * 3, 0.8, 1.7 + r() * 1.2, 0.8, high ? 70 : 22, r, 0.62, high ? 0.42 : 0.62); }
    if (i % 4 === 3) yield;
  }
  { const [l, o] = [WALL.l0, WALL.o]; S.box(T.paint, l + 0.03, 0, o - 1.9, 0.06, 2.1, 3.9, 0, 0.95); S.quad(T.notice, [l - 0.02, 0.75, o - 1.1], [l - 0.02, 0.75, o - 0.5], [l - 0.02, 1.65, o - 0.5], [l - 0.02, 1.65, o - 1.1]); block(l, o - 1.9, 0.08, 1.9, 2.1); }
  for (const [l, o, s] of [[-0.6, -8.6, 0.8], [-1.6, -9.4, 0.9], [-0.4, -10.4, 1], [-2.6, -10.8, 0.7], [0.4, -11.6, 1.1]]) { M.leaf.bush(T.shrub, l, ground(l, o), o, s * 0.75, s * 1.3, s * 0.75, 40, r, 1, 0.5); block(l, o, 0.35, 0.35, 0.8); }
  yield;

  // ---- the panels under the canopy's front edge
  { const { l, o0, dw, y0, dh } = PANEL;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const o = o0 - i * dw, y = y0 + (3 - j) * dh; M.glow.quad(T.panels[j * 4 + i], [l + 0.05, y + 0.05, o - 0.06], [l + 0.05, y + 0.05, o - dw + 0.06], [l + 0.05, y + dh - 0.05, o - dw + 0.06], [l + 0.05, y + dh - 0.05, o - 0.06], 0.95, true); }
    for (let i = -1; i <= 6; i++) S.box(T.paint, l, i < 0 ? 7.6 : 6.4 + (i > 4 ? 0 : 1.2), o0 - i * dw, 0.12, 13.9 - (i < 0 ? 7.6 : 6.4 + (i > 4 ? 0 : 1.2)), 0.1, 0, 1);
    for (let j = 0; j <= 5; j++) S.box(T.paint, l, y0 + j * dh - 0.04, o0 - 2.5 * dw, 0.1, 0.09, 7 * dw, 0, 1);
    for (const j of [-1]) S.box(T.paint, l, y0 + j * dh, o0 - 5 * dw, 0.1, 0.09, 2 * dw, 0, 1); }
  // two slender columns on the left; plants and stems on the great post
  for (const [l, o] of [[-11.9, 7.15], [-11.9, 9]]) { S.lathe(T.paint, l, ground(l, o) - 0.1, o, [[0.36, 0], [0.36, 14]], 20); block(l, o, 0.33, 0.33, 13.9); }
  const TW = { l: -12, o: -6, r: 2.35 };
  { const iv = new Mesher(F); iv.lathe([0, 0, 1, 1], TW.l, 0, TW.o, [[TW.r + 0.02, 0], [TW.r + 0.02, 7], [TW.r + 0.02, 14]], 40);
    const m = iv.mesh('stems', new THREE.MeshStandardMaterial({ map: ivyTex(), alphaTest: 0.4, roughness: 0.95, vertexColors: true }), false); g.add(m);
    for (const [y, n, a0, a1] of [[4.82, 16, 0, 6.28], [9.42, 26, 1.2, 4.6]]) for (let k = 0; k < n; k++) { const a = a0 + (a1 - a0) * r(); M.leaf.bush(r() < 0.75 ? T.rust : T.shrub, TW.l + Math.sin(a) * (TW.r + 0.06), y - 0.05, TW.o + Math.cos(a) * (TW.r + 0.06), 0.26, 0.35 + r() * 0.55, 0.26, 9, r, 1, 0.38); }
    S.lathe(T.stone, TW.l, 0, TW.o, [[TW.r + 0.75, 0], [TW.r + 0.75, 0.2], [TW.r + 0.55, 0.22], [TW.r + 0.55, 0.12]], 32);
    S.lathe(T.soil, TW.l, 0.12, TW.o, [[TW.r + 0.56, 0], [TW.r - 0.1, 0.02]], 32);
    for (let k = 0; k < 16; k++) { const a = r() * 6.28; M.leaf.bush(r() < 0.5 ? T.rust : T.shrub, TW.l + Math.sin(a) * (TW.r + 0.25), 0.1, TW.o + Math.cos(a) * (TW.r + 0.25), 0.25, 0.4 + r() * 0.3, 0.25, 8, r, 0.9, 0.35); } }
  yield;

  // ---- the pomegranate
  { const l = 5.5, o = 5.45, y = 1.74, R: [number, number][] = [[0, 0], [0.75, 0.06], [1.25, 0.42], [1.55, 1], [1.6, 1.5], [1.4, 2.05], [1.0, 2.42], [0.62, 2.6], [0.5, 2.68]];
    S.lathe(T.plinth, l, y - 0.6, o, [[1.35, 0], [1.35, 0.84], [1.25, 0.88], [0, 0.88]], 28, 0.95);
    M.shiny.lathe(T.rind, l, y + 0.26, o, R, 32, 0.8, 2.2, 2.2 + 6.2832);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283, b = ((k + 0.86) / 7) * 6.283, m = (a + b) / 2, p = (q: number, w: number, h: number): P3 => [l + Math.sin(w) * q, y + 0.26 + h, o + Math.cos(w) * q]; const T2: UV = [T.rind[0], T.rind[1], T.rind[0] + 0.02, T.rind[1] + 0.05]; M.shiny.quad(T2, p(0.52, a, 2.62), p(0.52, b, 2.62), p(0.78, b - 0.1, 3), p(0.78, a + 0.1, 3), 0.85, true); M.shiny.quad(T2, p(0.78, a + 0.1, 3), p(0.78, b - 0.1, 3), p(1.0, m, 3.42), p(1.0, m, 3.42), 0.85, true); }
    block(l, o, 1.2, 1.2, 5); }

  // ---- the square: paving, lids, bollards
  const pave = new Mesher(F), Q = [[-8, -73], [-58, -65], [-64, -54], [-61, -24], [-59, -13], [-53, -7], [-45, 2], [-41, 24], [-38, 39], [-34, 73], [-12, 62], [36, 30], [36, -14], [6, -14], [8, -23], [4, -60], [2, -73]];
  { const V = Q.map(([l, o]) => new THREE.Vector2(l, o)), k = 9.6;
    for (const t of THREE.ShapeUtils.triangulateShape(V, [])) {
      const [a, b, c] = t.map((i) => V[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0, [m, n] = up ? [b, c] : [c, b], p = (v: THREE.Vector2): P3 => [v.x, 0.05, v.y];
      pave.quad([0, 0, 0, 0], p(a), p(m), p(n), p(n), 1);
      const U = pave.U, e = U.length - 12;
      [a, m, n, a, n, n].forEach((v, j) => { U[e + j * 2] = (v.x + 1.2) / k; U[e + j * 2 + 1] = v.y / k; });
    } }
  for (const [l, o, w] of [[-16, 3.4, 0.36], [-21.5, -9.5, 0.36], [-30, 4, 0.4], [-27, -4, 0.3], [-38, -9, 0.36], [-9, 13, 0.36]]) S.quad(T.lid, [l - w, 0.056, o + w], [l + w, 0.056, o + w], [l + w, 0.056, o - w], [l - w, 0.056, o - w]);
  // (the kerb line of the square, by OpenStreetMap: rail between square and lanes, open at the shelters and crossings)
  const kerb: [number, number][] = [[-39, 39], [-41.5, 24], [-45.5, 3], [-53.5, -7], [-59.5, -13], [-61.5, -24]];
  const rail = (a: [number, number], b: [number, number]) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8)), at = (k: number, y: number): P3 => { const l = a[0] + ((b[0] - a[0]) * k) / n, o = a[1] + ((b[1] - a[1]) * k) / n; return [l, ground(l, o) + y, o]; }; for (let k = 0; k <= n; k++) S.bar(T.black, at(k, 0), at(k, 1.0), 0.06); for (let k = 0; k < n; k++) { for (const y of [0.25, 0.6, 0.96]) S.bar(T.black, at(k, y), at(k + 1, y), 0.045); for (const e of [0.25, 0.5, 0.75]) S.bar(T.black, at(k + e, 0.25), at(k + e, 0.96), 0.02); } const m = at(n / 2, 0); block(m[0], m[2], 0.06, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 1, Math.atan2(b[0] - a[0], b[1] - a[1])); };
  rail(kerb[0], kerb[1]);
  rail([-46.6, 1.6], kerb[3]);
  rail(kerb[4], kerb[5]);
  for (let k = 0; k < 7; k++) { const l = -53.8 - k * 0.95, o = -7.6 - k * 0.9; S.lathe(T.steel, l, ground(l, o), o, [[0.09, 0], [0.09, 0.82], [0.05, 0.9], [0, 0.9]], 12); block(l, o, 0.08, 0.08, 0.9); }
  yield;

  // ---- shelters with their posters, signs
  const shelter = (l: number, o: number, len: number, yaw: number, n: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): [number, number] => [l + c * a + s * b, o - s * a + c * b], y = ground(l, o), H = 2.75;
    const bx = (t: UV, a: number, b: number, y0: number, la: number, h: number, lb: number, to = S) => { const p = at(a, b); to.box(t, p[0], y + y0, p[1], la, h, lb, yaw); };
    bx(T.dark, 0, 0, H, 2.1, 0.16, len + 0.6);
    M.glow.box(T.paint, ...((q: [number, number]) => [q[0], y + H - 0.02, q[1]] as P3)(at(0.1, 0)), 0.12, 0.03, len - 1, yaw);
    for (let k = 0; k <= 5; k++) bx(T.dark, 0.8, -len / 2 + (k * len) / 5, 0, 0.1, H, 0.1);
    bx(T.glass, 0.82, 0, 0.35, 0.02, 2.1, len, M.glass);
    bx(T.wood, 0.45, 0, 0.42, 0.4, 0.05, len * 0.6);
    for (const e of [-0.25, 0.25]) bx(T.dark, 0.45, e * len, 0, 0.3, 0.42, 0.06);
    [-len / 2 - 0.05, len / 2 + 0.05].forEach((b, i) => { bx(T.dark, 0.1, b, 0.12, 1.5, 2.4, 0.16); for (const e of [-1, 1]) { const p = (a: number, h: number): P3 => { const q = at(0.1 + a, b + e * 0.09); return [q[0], y + h, q[1]]; }; M.glow.quad(T.posters[(n + i) % 4], p(-0.66 * e, 0.3), p(0.66 * e, 0.3), p(0.66 * e, 2.38), p(-0.66 * e, 2.38), 1, true); } const q = at(0.1, b); block(q[0], q[1], 0.75, 0.1, 2.5, yaw); });
    const w = at(0.82, 0); block(w[0], w[1], 0.06, len / 2, 2.5, yaw);
    const p = at(-0.9, len / 2 + 1.2); S.bar(T.steel, [p[0], y, p[1]], [p[0], y + 2.9, p[1]], 0.07); S.box(T.stop, p[0], y + 1.9, p[1], 0.05, 1, 0.5, yaw); block(p[0], p[1], 0.06, 0.06, 2.9);
  };
  shelter(-44.6, -5.2, 11, 0.55, 0);
  shelter(-41.6, 9.8, 8.5, -0.14, 1);
  shelter(-38.6, 28, 8.5, -0.14, 2);
  shelter(-58.2, -20.5, 7, 0.1, 3);
  { const [l, o] = [-40.2, 3.6], y = ground(l, o); S.bar(T.steel, [l, y, o], [l, y + 1.9, o], 0.06); S.box(T.sign, l, y + 1.1, o, 0.05, 0.75, 1.5); block(l, o, 0.06, 0.7, 1.9); }
  // lamps, lights
  const lamp = (l: number, o: number, h = 8.5) => { const y = ground(l, o); S.lathe(T.steel, l, y, o, [[0.12, 0], [0.11, 1], [0.07, 1.05], [0.055, h]], 10); for (const e of [-1, 1]) { S.bar(T.steel, [l, y + h - 0.1, o], [l + e * 1.5, y + h + 0.25, o], 0.05); S.box(T.dark, l + e * 1.75, y + h + 0.2, o, 0.7, 0.09, 0.24); M.glow.box(T.paint, l + e * 1.75, y + h + 0.17, o, 0.5, 0.03, 0.16); } block(l, o, 0.12, 0.12, h); };
  for (const [l, o] of [[-43, 14.5], [-42, 34], [-55.5, -11], [-37, -20], [-27, 21], [-62.6, -34]]) lamp(l, o);
  for (const [l, o] of [[-63.2, -19], [-60.8, -52]]) { const y = ground(l, o); S.lathe(T.steel, l, y, o, [[0.11, 0], [0.08, 6.4]], 10); S.bar(T.steel, [l, y + 6.2, o], [l - 4, y + 6.5, o], 0.08); for (const e of [1.6, 3.6]) S.box(T.head, l - e, y + 5.6, o, 0.9, 0.36, 0.2); S.box(T.head, l, y + 2.3, o + 0.2, 0.25, 0.7, 0.18); block(l, o, 0.11, 0.11, 6); }

  // ---- the booth and its hoarding; the garden
  { const l = -17.2, o = -24, yaw = -0.62, y = ground(l, o), c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): [number, number] => [l + c * a + s * b, o - s * a + c * b];
    S.box(T.shutter, l, y, o, 3.2, 2.6, 7, yaw); S.box(T.steel, l, y + 2.6, o, 3.7, 0.18, 7.5, yaw); S.box(T.fascia, ...((p) => [p[0], y + 2.05, p[1]] as P3)(at(1.64, 0)), 0.06, 0.5, 5.2, yaw);
    S.quad(T.stripe, [at(1.7, -2.6)[0], y + 2.0, at(1.7, -2.6)[1]], [at(1.7, -0.6)[0], y + 2.0, at(1.7, -0.6)[1]], [at(1.7, -0.6)[0], y + 2.6, at(1.7, -0.6)[1]], [at(1.7, -2.6)[0], y + 2.6, at(1.7, -2.6)[1]], 1, true);
    block(l, o, 1.6, 3.5, 2.6, yaw);
    for (const [a0, b0, a1, b1] of [[3.4, -5, 3.4, 5], [3.4, 5, -2.6, 5], [3.4, -5, -2.6, -5]]) { const p = at(a0, b0), q = at(a1, b1), len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 2); for (let k = 0; k < n; k++) { const e = (k + 0.5) / n, f0 = (k % 3) / 3; S.box([T.hoard[0] + (T.hoard[2] - T.hoard[0]) * f0, T.hoard[1], T.hoard[0] + (T.hoard[2] - T.hoard[0]) * (f0 + 0.333), T.hoard[3]], p[0] + (q[0] - p[0]) * e, y + 0.06, p[1] + (q[1] - p[1]) * e, len / n - 0.05, 1.15, 0.05, yaw + (a0 === a1 ? Math.PI / 2 : 0), 1); } block((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, len / 2, 0.06, 1.2, yaw + (a0 === a1 ? Math.PI / 2 : 0)); } }
  // a round bed with a clipped cone; the garden of pines, low shrubs and rocks on a mound
  S.lathe(T.stone, -30, 0, -17.5, [[2.3, 0], [2.3, 0.42], [2.0, 0.42], [2.0, 0.3]], 28);
  S.lathe(T.soil, -30, 0.3, -17.5, [[2.02, 0], [0, 0.12]], 28);
  for (let k = 0; k < 26; k++) M.leaf.bush(T.shrub, -30 + (r() - 0.5) * 0.3, 0.3 + k * 0.13, -17.5 + (r() - 0.5) * 0.3, 0.95 * (1 - k / 27), 0.5, 0.95 * (1 - k / 27), 8, r, 0.8, 0.42);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; M.leaf.bush(k % 3 ? T.shrub : T.rust, -30 + Math.sin(a) * 1.5, 0.3, -17.5 + Math.cos(a) * 1.5, 0.45, 0.6, 0.45, 16, r, 0.95, 0.4); }
  block(-30, -17.5, 1.7, 1.7, 0.45);
  yield;
  const bed = [[-22, -34], [-29, -24], [-40, -25], [-50, -33], [-55, -44], [-50, -56], [-32, -62], [-14, -58], [-10, -42]];
  { const V = bed.map(([l, o]) => new THREE.Vector2(l, o)), mid = new THREE.Vector2(-33, -44);
    V.forEach((a, i) => { const b = V[(i + 1) % V.length], p = (v: THREE.Vector2, k: number, y: number): P3 => [mid.x + (v.x - mid.x) * k, y, mid.y + (v.y - mid.y) * k]; const s = (b.x - a.x) * (mid.y - a.y) - (b.y - a.y) * (mid.x - a.x) > 0;
      for (const [k0, y0, k1, y1] of [[1, 0.3, 0.55, 0.9], [0.55, 0.9, 0.001, 1.2]]) { const q: P3[] = [p(a, k0, y0), p(b, k0, y0), p(b, k1, y1), p(a, k1, y1)]; S.quad(T.soil, ...((s ? [q[1], q[0], q[3], q[2]] : q) as [P3, P3, P3, P3])); S.quad(T.soil, ...((s ? q : [q[1], q[0], q[3], q[2]]) as [P3, P3, P3, P3])); }
      const n = Math.ceil(a.distanceTo(b) / 1.2); for (let k = 0; k < n; k++) { const m = a.clone().lerp(b, (k + 0.5) / n); S.box(T.stone, m.x, 0, m.y, a.distanceTo(b) / n - 0.02, 0.4, 0.3, -Math.atan2(b.y - a.y, b.x - a.x)); } const m = a.clone().lerp(b, 0.5); block(m.x, m.y, a.distanceTo(b) / 2, 0.15, 0.4, -Math.atan2(b.y - a.y, b.x - a.x)); });
    const inside = (l: number, o: number) => { let c = false; for (let i = 0, j = V.length - 1; i < V.length; j = i++) if (V[i].y > o !== V[j].y > o && l < ((V[j].x - V[i].x) * (o - V[i].y)) / (V[j].y - V[i].y) + V[i].x) c = !c; return c; };
    for (let k = 0, n = 0; k < 400 && n < (high ? 70 : 36); k++) { const l = -56 + r() * 48, o = -63 + r() * 40; if (!inside(l, o)) continue; n++; const near = Math.hypot(l + 33, o + 44) / 20, y = 0.35 + 0.8 * Math.max(0, 1 - near); if (r() < 0.16) S.lathe(T.rock, l, y - 0.2, o, [[0.55, 0], [0.5, 0.3], [0.3, 0.5], [0, 0.56]], 7, 0.8 + 0.3 * r(), 0, 6.283, 0.7); else M.leaf.bush(r() < 0.6 ? T.shrub : r() < 0.5 ? T.rust : T.reed, l, y - 0.1, o, 0.7, 0.7 + r() * 0.5, 0.7, 20, r, 1, 0.55); if (n % 20 === 0) yield; } }
  // the white dome among the trees at the right
  S.lathe(T.domeW, -30, 0, -51, [[4, 0], [4, 1], [3.6, 2.4], [2.6, 3.6], [1.3, 4.3], [0, 4.5]], 28, 1);
  block(-30, -51, 3.2, 3.2, 4);

  // ---- across the street: fence, grasses and hedges of the lawn; bicycles at its edge
  const lawn: [number, number][] = [[-89, 26], [-83.5, 16], [-94, -46], [-103, -53]];
  for (let i = 0; i + 1 < lawn.length; i++) { const [a, b] = [lawn[i], lawn[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 2.2), at = (k: number, y: number): P3 => { const l = a[0] + ((b[0] - a[0]) * k) / n - 0.6, o = a[1] + ((b[1] - a[1]) * k) / n; return [l, ground(l, o) + y, o]; }; for (let k = 0; k <= n; k++) S.bar(T.lawnrail, at(k, 0), at(k, 0.95), 0.1); for (let k = 0; k < n; k++) { for (const y of [0.45, 0.85]) S.bar(T.lawnrail, at(k, y), at(k + 1, y), 0.06); if (k % 2 === 0) { const p = at(k + 0.5, 0); M.leaf.bush(k % 6 ? T.reed : T.shrub, p[0] - 2 - r() * 3, p[1], p[2], 1.1, 0.9 + r() * 0.5, 0.8, 16, r, 1, 0.8); } } }
  for (let k = 0; k < 36; k++) { const l = -100 - r() * 44, o = -34 + r() * 54; M.leaf.bush(T.reed, l, ground(l, o), o, 1.6, 1 + r() * 0.7, 1.6, 16, r, 1, 1); }
  for (let k = 0; k < 9; k++) { const l = -81.6 - (k % 2) * 0.05, o = 12 - k * 0.75, y = ground(l, o); const w = (e: number) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = ((i + 1) / 12) * 6.283; S.bar(T.rubber, [l + e + Math.cos(a) * 0.32, y + 0.33 + Math.sin(a) * 0.32, o], [l + e + Math.cos(b) * 0.32, y + 0.33 + Math.sin(b) * 0.32, o], 0.035); } }; w(-0.52); w(0.52); const fr = k % 3 ? T.paint : T.yellow; for (const [a, b] of [[[-0.52, 0.33], [-0.2, 0.78]], [[-0.2, 0.78], [0.38, 0.8]], [[-0.05, 0.3], [0.38, 0.8]], [[-0.05, 0.3], [-0.2, 0.92]], [[0.38, 0.95], [0.52, 0.33]]] as [[number, number], [number, number]][]) S.bar(fr, [l + a[0], y + a[1], o], [l + b[0], y + b[1], o], 0.035); S.box(T.black, l - 0.2, y + 0.92, o, 0.24, 0.05, 0.14); S.bar(T.black, [l + 0.38, y + 1.0, o - 0.26], [l + 0.38, y + 1.0, o + 0.26], 0.03); }
  yield;

  const mats = sheetMats(A.tex);
  mats.leaf.map = A.tex;
  const own = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters) => snowTop(new THREE.MeshStandardMaterial({ map, vertexColors: true, ...o }));
  g.add(pave.mesh('paving', own(paveTex(), { roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false));
  yield;
  g.add(wallM.mesh('stepped wall', own(wallTex(), { roughness: 0.6 }), false));
  yield;
  for (const [k, m] of Object.entries(M)) { if (m.empty) continue; const q = m.mesh(`dressing ${k}`, mats[k as keyof typeof mats], k !== 'glass' && k !== 'glow'); if (k === 'glass') q.renderOrder = 3; g.add(q); yield; }
  return { group: g, hard, birds: { geo: pigeon(T.bird, T.beak), mat: new THREE.MeshStandardMaterial({ map: A.tex, vertexColors: true, roughness: 0.6 }), at: BIRDS } };
}

/** Pigeons: l, y, o, turn. */
const BIRDS: [number, number, number, number][] = [[28.7, 8.83, -0.65, 1.9], [28.85, 8.83, -1.0, 2.6], [24.2, 7.41, 2.9, 4], [14.5, stepY(14.5), 4, 1], [-3, 0.05, 2, 0.4], [-3.4, 0.05, 2.5, 2.2], [-2.6, 0.05, 2.9, 5], [-4.1, 0.05, 1.6, 3.6], [-19, 0.05, 6, 1.2], [-19.5, 0.05, 6.6, 4.4]];

/** The paving lies over the town's footways (4.6 cm). */
export const lift = 0.05;

/** Who is about: standing, seated or on their way (points l, o; there and back). */
export const folk: Folk[] = [
  // near the camera of the photograph, dark against the square
  { at: [[28.55, 0.75]], to: [-1, 0.12], sit: 8.83, shade: 0.16, seed: 0.31, act: 'text1' },
  { at: [[26.6, 4.9]], to: [-1, 0.3], shade: 0.16, seed: 0.72, stoop: true },
  { at: [[24.3, 1.5]], to: [-1, -0.2], sit: 7.41, shade: 0.3, seed: 0.13, act: 'text' },
  { at: [[11.8, -1.7]], to: [-1, 0], sit: 3.93, shade: 0.7, seed: 0.45 },
  { at: [[11.8, -2.6]], to: [-1, 0.2], sit: 3.93, shade: 0.7, seed: 0.58, act: 'talk' },
  // family going down, others up and down
  { at: [[30, -5.4], [0.5, -5.4], [-30, -2], [-38.2, 5]], v: 1.05, seed: 0.21, start: 0.36 },
  { at: [[30, -4.8], [0.5, -4.8], [-30, -1.4], [-37.8, 5.6]], v: 1.05, seed: 0.84, start: 0.36 },
  { at: [[30, -5.1], [0.6, -5.1], [-30, -1.7], [-37.6, 5.1]], v: 1.05, seed: 0.5, start: 0.355, child: true },
  { at: [[31, -3.6], [0, -3.6], [-26, -14], [-52, -18]], v: 1.3, seed: 0.93, start: 0.3 },
  { at: [[31, 2.8], [0, 2.8], [-36, 6]], v: 1.25, seed: 0.09, start: 0.62 },
  { at: [[31, -0.8], [0, -0.8], [-40, -6]], v: 1.35, seed: 0.66, start: 0.78 },
  { at: [[-1, 1.4], [-42, -4.8]], v: 1.2, seed: 0.35, start: 0.42 },
  { at: [[-4, 4.4], [-18, 4.6], [-36, 17]], v: 1.15, seed: 0.77, start: 0.7 },
  { at: [[-2, -4], [-60, -28]], v: 1.3, seed: 0.02, start: 0.33 },
  { at: [[-2, -4.8], [-60, -28.8]], v: 1.3, seed: 0.41, start: 0.33 },
  { at: [[-20, 30], [-24, -10], [-56, -30]], v: 1.25, seed: 0.62, start: 0.5 },
  // standing about
  { at: [[-7.4, -10.6]], to: [0.4, 1], seed: 0.28, act: 'talk' }, { at: [[-6.8, -11.6]], to: [0.2, -1], seed: 0.88, look: true }, { at: [[-7.9, -11.3]], to: [1, 0.3], seed: 0.55 },
  { at: [[-9.9, -5.6 + 3.4]], to: [1, -0.2], seed: 0.17, act: 'text' },
  { at: [[-17.6, -0.9]], to: [-1, 0.6], seed: 0.97, act: 'text1' }, { at: [[-21, 0.8]], to: [-0.4, 1], seed: 0.23, act: 'call' },
  { at: [[-26.7, -13.9]], to: [0.3, -1], seed: 0.69 }, { at: [[-13.8, -15.9]], to: [-0.2, -1], seed: 0.39, act: 'smoke' },
  { at: [[-44.2, -2.6]], to: [-1, -0.4], seed: 0.15, act: 'text1' }, { at: [[-45, -6.4]], to: [-1, -0.2], seed: 0.52 }, { at: [[-42.4, 8.2]], to: [-1, 0.2], seed: 0.81, act: 'text' }, { at: [[-42.2, 11.4]], to: [-1, 0], seed: 0.06 }, { at: [[-39.3, 27]], to: [-1, 0.2], seed: 0.48, act: 'call' }, { at: [[-59, -19]], to: [-1, 0], seed: 0.74 }, { at: [[-59.3, -22]], to: [-1, 0.2], seed: 0.32, act: 'text1' },
  { at: [[-60.5, -50]], to: [-1, -0.2], seed: 0.19 }, { at: [[-60.2, -51.4]], to: [-1, 0.1], seed: 0.91, act: 'text1' }, { at: [[-61, -48.8]], to: [-1, 0], seed: 0.44 },
  { at: [[-84, 10], [-91, -30]], v: 1.2, seed: 0.6, start: 0.2 }, { at: [[-90, -26], [-84, 12]], v: 1.1, seed: 0.27, start: 0.5 },
];

/** Vehicles standing: type (render/traffic.ts), place, heading along the lane, colour. */
export const cars: { t: number; at: [number, number]; to: [number, number]; color: number; route?: number }[] = [
  ...[[-47, 7.5], [-46.2, 13], [-45.4, 18.6], [-44.6, 24.2], [-43.8, 29.8]].map(([l, o], i) => ({ t: 3, at: [l, o] as [number, number], to: [-0.14, -1] as [number, number], color: [0xe9732c, 0xdedede, 0xdedede, 0xe9732c, 0x2f3338][i] })),
  { t: 5, at: [-51.5, -1], to: [-0.6, -1], color: 0x2f66b5, route: 1 }, { t: 5, at: [-49.6, 16], to: [-0.14, -1], color: 0x3f9a50, route: 3 },
  { t: 2, at: [-48.8, 29], to: [-0.14, -1], color: 0xeeeeee }, { t: 8, at: [-63.4, -31], to: [-0.1, -1], color: 0xd8dadb }, { t: 0, at: [-63, -39], to: [-0.1, -1], color: 0x24272b },
];
export const trees = {
  /** [l, o, height scale, turn]: pines of the garden; bare trees of the lawn. */
  pine: [[-24, -36, 1, 0], [-31, -30, 0.9, 1], [-38, -31, 1.05, 2], [-44, -38, 1.1, 3], [-41, -50, 0.95, 4], [-22, -52, 1.05, 5], [-48, -47, 1, 1.5], [-16, -47, 0.9, 2.5]],
  bare: [[-92, 12, 1, 0], [-93, 2, 0.9, 1], [-95, -9, 1, 2], [-97, -20, 0.95, 3], [-98, -32, 1, 4], [-104, 6, 1.1, 5], [-108, -14, 1, 6], [-112, -28, 0.95, 1.2], [-118, 14, 1.05, 2.2], [-126, -20, 1, 3.3], [-101, -44, 0.9, 4.1], [-88, 21, 0.9, 5.2], [-36, 45, 0.8, 1], [-38, -13.5, 0.75, 2]],
};
export { heading };
