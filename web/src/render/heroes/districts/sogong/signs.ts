// 소공동: the page of what is painted or printed here: the colours of the old halls (단청), boards, screens.
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [2048, 1536];
type G = CanvasRenderingContext2D;
// (as the halls stand today: repainted some years ago, a little faded by the sun)
const C = { green: '#1c5f45', deep: '#123f33', mint: '#62a083', moss: '#2f5638', red: '#7c2c20', coral: '#b8613f', orange: '#b9662c', ochre: '#b98b3c', cream: '#d8ccae', blue: '#34498a', sky: '#7c97b4', ink: '#171a18', wood: '#5c231a' };
const fill = (g: G, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
const text = (g: G, t: string, x: number, y: number, px: number, c: string, w = 600, al: CanvasTextAlign = 'center', max?: number, font = 'Pretendard, "Noto Sans KR", sans-serif') => { g.font = `${w} ${px}px ${font}`, (g.fillStyle = c), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y, max); };
/** Weather: specks and streaks. */
function age(g: G, w: number, h: number, n: number, seed: number, a = 0.14) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) fill(g, r() < 0.6 ? `rgba(20,16,10,${a * r()})` : `rgba(235,225,200,${a * r()})`, r() * w, r() * h, 1 + r() * 14, 1 + r() * 2);
}
/** The bands of colour at the end of a beam, each with a waved edge. */
function ends(g: G, w: number, h: number, step: number, cs: string[]) {
  for (const d of [0, 1]) for (let i = cs.length - 1; i >= 0; i--) {
    const e = (y: number) => (i + 1) * step + step * 0.9 * Math.abs(Math.sin((y / h) * Math.PI * 2)), X = (v: number) => (d ? w - v : v);
    g.beginPath(), g.moveTo(X(0), 0);
    for (let y = 0; y <= h; y += h / 24) g.lineTo(X(e(y)), y);
    g.lineTo(X(0), h), (g.fillStyle = cs[i]), g.fill(), (g.strokeStyle = C.cream), (g.lineWidth = 2), g.stroke();
  }
}
const curl = (g: G, x: number, y: number, r: number, dir: number, c: string, w: number) => { (g.strokeStyle = c), (g.lineWidth = w), g.beginPath(); for (let t = 0; t <= 1; t += 0.05) { const a = dir * t * 5.4, q = r * (1 - t * 0.78); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); };
function flower(g: G, x: number, y: number, r: number, n: number, petal: string, core: string) {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; (g.fillStyle = petal), g.beginPath(), g.ellipse(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.42, r * 0.28, a, 0, 7), g.fill(); }
  (g.fillStyle = core), g.beginPath(), g.arc(x, y, r * 0.3, 0, 7), g.fill();
}
/** Clouds as they are painted on ceilings: knots of rings with tails. */
function cloud(g: G, x: number, y: number, r: number, a: string, b: string, flip = 1) {
  for (const [dx, dy, q] of [[0, 0, 1], [0.9, 0.2, 0.8], [-0.85, 0.25, 0.75], [0.2, -0.75, 0.7]]) { (g.fillStyle = b), g.beginPath(), g.arc(x + dx * r * flip, y + dy * r, r * q * 0.62, 0, 7), g.fill(); for (const [s, c] of [[0.5, a], [0.34, b], [0.2, C.cream]] as const) (g.fillStyle = c), g.beginPath(), g.arc(x + dx * r * flip, y + dy * r, r * q * s, 0, 7), g.fill(); }
  (g.strokeStyle = a), (g.lineWidth = r * 0.3), g.beginPath(), g.moveTo(x + r * flip, y + r * 0.5), g.quadraticCurveTo(x + r * 1.9 * flip, y + r * 0.9, x + r * 2.6 * flip, y + r * 0.2), g.stroke();
}
/** A long body with scales along a path, for reliefs (`c`: body, edge, scale) and the painted ceiling. */
function serpent(g: G, pts: [number, number][], w: number, c: [string, string, string], scale = 1) {
  const P = (t: number) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, p = (j: number) => pts[Math.max(0, Math.min(n, j))], q = (k: 0 | 1) => 0.5 * (2 * p(i)[k] + (p(i + 1)[k] - p(i - 1)[k]) * f + (2 * p(i - 1)[k] - 5 * p(i)[k] + 4 * p(i + 1)[k] - p(i + 2)[k]) * f * f + (3 * p(i)[k] - p(i - 1)[k] - 3 * p(i + 1)[k] + p(i + 2)[k]) * f * f * f); return [q(0), q(1)]; };
  for (const [e, col] of [[1.25, c[1]], [1, c[0]]] as const) for (let t = 0; t <= 1; t += 0.004) { const [x, y] = P(t), r = (w * e * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI))) / 2; (g.fillStyle = col), g.beginPath(), g.arc(x, y, r, 0, 7), g.fill(); }
  (g.strokeStyle = c[2]), (g.lineWidth = Math.max(1, 1.4 * scale));
  for (let t = 0.06; t < 0.94; t += 0.012) { const [x, y] = P(t), r = (w * 0.42 * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI))) / 2; g.beginPath(), g.arc(x, y, r, 0, 4.4), g.stroke(); }
  // head: jaws, horns, whiskers
  const [x, y] = P(1), [u, v] = P(0.94), a = Math.atan2(y - v, x - u);
  g.save(), g.translate(x, y), g.rotate(a), (g.fillStyle = c[0]), (g.strokeStyle = c[1]), (g.lineWidth = 2 * scale);
  g.beginPath(), g.moveTo(-w * 0.5, -w * 0.45), g.lineTo(w * 0.3, -w * 0.5), g.lineTo(w * 1.1, -w * 0.25), g.lineTo(w * 0.5, 0), g.lineTo(w * 0.95, w * 0.3), g.lineTo(w * 0.1, w * 0.5), g.lineTo(-w * 0.5, w * 0.4), g.closePath(), g.fill(), g.stroke();
  (g.strokeStyle = c[2]), g.beginPath(), g.moveTo(-w * 0.1, -w * 0.4), g.lineTo(-w * 0.9, -w * 1), g.moveTo(w * 0.1, -w * 0.45), g.lineTo(-w * 0.5, -w * 1.2), g.moveTo(w * 0.9, -w * 0.2), g.quadraticCurveTo(w * 1.5, -w * 0.9, w * 1.1, -w * 1.2), g.stroke();
  (g.fillStyle = c[1]), g.beginPath(), g.arc(w * 0.2, -w * 0.25, w * 0.11, 0, 7), g.fill(), g.restore();
}
const greySerpent: [string, string, string] = ['#a89f8c', '#6c6454', '#7d7564'];

export function drawSigns(p: SignPage) {
  // ---- members
  p.put('so_beam', 1024, 96, (g, w, h) => {
    fill(g, C.green, 0, 0, w, h);
    fill(g, C.mint, w * 0.34, h * 0.2, w * 0.32, h * 0.6), fill(g, '#2f7d64', w * 0.345, h * 0.25, w * 0.31, h * 0.5);
    for (let i = 0; i < 9; i++) { const x = w * (0.37 + i * 0.032); (g.strokeStyle = C.deep), (g.lineWidth = 2), g.beginPath(), g.moveTo(x - 20, h * 0.6), g.quadraticCurveTo(x, h * 0.4, x + 18, h * 0.55), g.stroke(), i % 3 === 1 && flower(g, x, h * 0.48, 11, 5, i % 2 ? C.cream : C.coral, C.ochre); }
    ends(g, w, h, 21, [C.red, C.coral, C.cream, C.blue, C.sky, C.ochre, C.red, C.mint]);
    for (const x of [w * 0.235, w * 0.765]) flower(g, x, h / 2, h * 0.4, 8, C.coral, C.blue), flower(g, x, h / 2, h * 0.22, 6, C.cream, C.red);
    fill(g, C.ink, 0, 0, w, 5), fill(g, C.cream, 0, 6, w, 3), fill(g, C.red, 0, h - 9, w, 9), fill(g, C.cream, 0, h - 12, w, 3), age(g, w, h, 300, 3);
  });
  p.put('so_lintel', 1024, 58, (g, w, h) => { fill(g, C.green, 0, 0, w, h), ends(g, w, h, 15, [C.blue, C.cream, C.coral, C.red, C.ochre, C.mint]), fill(g, C.ink, 0, 0, w, 4), fill(g, C.coral, 0, h - 8, w, 8); for (let i = 1; i < 12; i++) fill(g, C.mint, (i * w) / 12 - 14, h * 0.36, 28, 4); age(g, w, h, 200, 5); });
  p.put('so_frieze', 512, 120, (g, w, h) => {
    // between the brackets of the upper storeys: boards with a lotus of carved wood and a small painted field
    fill(g, C.deep, 0, 0, w, h);
    for (let i = 0; i < 3; i++) { const x = ((i + 0.5) * w) / 3; fill(g, C.blue, x - 46, 12, 92, 34), fill(g, C.cream, x - 46, 46, 92, 3); for (const s of [-1, 1]) curl(g, x + s * 40, h * 0.68, 24, s, C.mint, 7), curl(g, x + s * 40, h * 0.68, 24, s, C.cream, 2); flower(g, x, h * 0.72, 26, 7, C.coral, C.cream); }
    for (let i = 1; i < 3; i++) fill(g, C.red, (i * w) / 3 - 7, 0, 14, h), fill(g, C.coral, (i * w) / 3 - 3, 0, 4, h);
    fill(g, C.coral, 0, 0, w, 7), age(g, w, h, 200, 7);
  });
  p.put('so_bracket', 256, 128, (g, w, h) => {
    fill(g, C.green, 0, 0, w, h);
    for (let i = 0; i < 5; i++) { const x = 30 + i * 46, y = i % 2 ? h * 0.36 : h * 0.66; curl(g, x, y, 27, i % 2 ? 1 : -1, C.deep, 12), curl(g, x, y, 27, i % 2 ? 1 : -1, C.mint, 7), curl(g, x, y, 27, i % 2 ? 1 : -1, C.cream, 2), (g.fillStyle = C.coral), g.beginPath(), g.arc(x, y, 7, 0, 7), g.fill(); }
    fill(g, C.coral, 0, h - 9, w, 9), fill(g, C.cream, 0, h - 12, w, 3), age(g, w, h, 60, 9);
  });
  p.put('so_rafter', 256, 32, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#23533f'), q.addColorStop(0.5, '#3f7a5c'), q.addColorStop(1, '#23533f'), (g.fillStyle = q), g.fillRect(0, 0, w, h); [C.mint, C.cream, C.blue, C.ochre, C.coral, C.cream, C.red].forEach((c, i) => fill(g, c, w - 62 + i * 9, 0, 9, h)), fill(g, C.coral, 0, h * 0.42, w - 64, 4); });
  p.put('so_fly', 256, 26, (g, w, h) => { fill(g, '#2c6b50', 0, 0, w, h), fill(g, C.coral, 0, h * 0.35, w, h * 0.3), fill(g, C.cream, 0, h * 0.32, w, 2), [C.cream, C.red, C.cream, C.ochre].forEach((c, i) => fill(g, c, w - 40 + i * 10, 0, 10, h)); });
  p.put('so_rend', 48, 48, (g, w) => { fill(g, C.red, 0, 0, w, w), flower(g, w / 2, w / 2, w * 0.5, 6, C.coral, C.cream); });
  p.put('so_fend', 48, 48, (g, w) => { fill(g, C.ink, 0, 0, w, w), fill(g, '#39876a', 4, 4, w - 8, w - 8), flower(g, w / 2, w / 2, w * 0.34, 4, C.cream, C.red); });
  p.put('so_hip', 256, 40, (g, w, h) => { fill(g, C.green, 0, 0, w, h), [C.mint, C.cream, C.blue, C.ochre, C.coral, C.red].forEach((c, i) => fill(g, c, w - 84 + i * 14, 0, 14, h)), fill(g, C.coral, 0, h - 9, w - 84, 9); });
  p.put('so_edge', 128, 24, (g, w, h) => { fill(g, '#3a8066', 0, 0, w, h), fill(g, '#a04a30', 0, 0, w, h * 0.46), fill(g, C.cream, 0, h * 0.44, w, 2), age(g, w, h, 40, 11); });
  p.put('so_tile', 48, 48, (g, w) => { g.clearRect(0, 0, w, w), (g.fillStyle = '#7c7d7c'), g.beginPath(), g.arc(w / 2, w / 2, w / 2, 0, 7), g.fill(), (g.fillStyle = '#5b5c5d'), g.beginPath(), g.arc(w / 2, w / 2, w * 0.38, 0, 7), g.fill(), flower(g, w / 2, w / 2, w * 0.34, 8, '#8d8e8c', '#a3a39e'); });
  p.put('so_drip', 64, 40, (g, w, h) => { g.clearRect(0, 0, w, h), (g.fillStyle = '#67686a'), g.beginPath(), g.moveTo(0, 0), g.lineTo(w, 0), g.quadraticCurveTo(w * 0.86, h * 0.9, w / 2, h), g.quadraticCurveTo(w * 0.14, h * 0.9, 0, 0), g.fill(), flower(g, w / 2, h * 0.42, 11, 6, '#8d8e8c', '#a3a39e'); });
  // ---- joinery
  p.put('so_door', 512, 288, (g, w, h) => {
    // four leaves, three cells high on two: crossed bars with a flower on each crossing, a lotus in the foot
    fill(g, C.ink, 0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = (i * w) / 4 + 3, q = w / 4 - 6, f = h * 0.8;
      fill(g, '#1a5c41', x, 3, q, h - 6), fill(g, '#1a3a2d', x + 9, 12, q - 18, f - 20);
      g.save(), g.beginPath(), g.rect(x + 9, 12, q - 18, f - 20), g.clip(), (g.strokeStyle = '#337c5a'), (g.lineWidth = 4);
      for (let s = -h; s < w; s += 21) g.beginPath(), g.moveTo(x + s, 0), g.lineTo(x + s + h, h), g.moveTo(x + s + h, 0), g.lineTo(x + s, h), g.stroke();
      for (let yy = 0, r = 0; yy < f; yy += 10.5, r++) for (let xx = (r % 2) * 10.5; xx < q; xx += 21) flower(g, x + xx, yy + 2, 7, 6, '#489069', C.ochre);
      g.restore(), fill(g, '#124c36', x + 9, f - 2, q - 18, h - f - 10), flower(g, x + q / 2, f + (h - f) * 0.42, 20, 7, C.coral, C.cream), curl(g, x + 26, f + 24, 12, 1, C.mint, 4), curl(g, x + q - 26, f + 24, 12, -1, C.mint, 4), (g.strokeStyle = '#0f3d2c'), (g.lineWidth = 3), g.strokeRect(x, 3, q, h - 6);
    }
    age(g, w, h, 400, 13);
  });
  p.put('so_sill', 256, 40, (g, w, h) => { fill(g, '#782d21', 0, 0, w, h); for (let i = 0; i < 8; i++) { const x = ((i + 0.5) * w) / 8; (g.fillStyle = '#2b7a58'), g.beginPath(), g.moveTo(x - 13, h * 0.3), g.lineTo(x + 13, h * 0.3), g.lineTo(x + 10, h * 0.72), g.lineTo(x - 10, h * 0.72), g.fill(); } });
  p.put('so_window', 256, 96, (g, w, h) => {
    fill(g, '#782d21', 0, 0, w, h);
    for (let i = 0; i < 3; i++) { const x = (i * w) / 3 + 11, q = w / 3 - 22; fill(g, '#2b7a58', x, 12, q, h - 24), fill(g, '#16362b', x + 6, 18, q - 12, h - 36), (g.strokeStyle = '#4a9a75'), (g.lineWidth = 2.5), g.save(), g.beginPath(), g.rect(x + 6, 18, q - 12, h - 36), g.clip(); for (let s = -h; s < w; s += 11) g.beginPath(), g.moveTo(x + s, 0), g.lineTo(x + s + h, h), g.moveTo(x + s + h, 0), g.lineTo(x + s, h), g.stroke(); g.restore(); }
  });
  const fringe = (g: G, w: number, h: number, up: boolean) => {
    // carved scrolls hanging under the lintel and down the posts (낙양각), cut out
    g.clearRect(0, 0, w, h); const n = up ? Math.round(h / (w * 1.15)) : Math.round(w / (h * 1.15)), s = up ? h / n : w / n, t = up ? w : h;
    up ? fill(g, C.coral, 0, 0, t * 0.3, h) : fill(g, C.coral, 0, 0, w, t * 0.3), up ? fill(g, C.cream, t * 0.3, 0, t * 0.08, h) : fill(g, C.cream, 0, t * 0.3, w, t * 0.08);
    for (let i = 0; i < n; i++) { const a = (i + 0.5) * s, x = up ? t * 0.56 : a, y = up ? a : t * 0.56; for (const [r, c] of [[0.44, C.coral], [0.36, C.cream], [0.28, i % 2 ? '#2f8a63' : C.blue]] as const) (g.fillStyle = c), g.beginPath(), g.arc(x, y, r * t, 0, 7), g.fill(); curl(g, x, y, t * 0.24, i % 2 ? 1 : -1, C.cream, 3); }
  };
  p.put('so_fringe', 512, 40, (g, w, h) => fringe(g, w, h, false));
  p.put('so_fringeV', 36, 288, (g, w, h) => fringe(g, w, h, true));
  p.put('so_ceiling', 384, 288, (g, w, h) => {
    // under the gate of three arches: a dragon among clouds on black boards (not a copy of the one there)
    fill(g, '#201512', 0, 0, w, h); for (let y = 0; y < h; y += h / 7) fill(g, '#0c0807', 0, y, w, 3);
    for (const [x, y, r, a, b, f] of [[60, 50, 22, C.coral, C.ochre, 1], [300, 44, 24, '#2f8a63', C.mint, -1], [80, 226, 24, C.blue, C.sky, 1], [318, 232, 22, C.coral, C.orange, -1], [196, 262, 18, '#2f8a63', C.mint, 1], [190, 30, 17, C.blue, C.sky, -1]] as const) cloud(g, x, y, r, a, b, f);
    serpent(g, [[40, 130], [90, 190], [150, 130], [205, 190], [265, 190], [310, 130], [262, 88], [214, 118]], 34, ['#c08a3c', '#7c2c20', '#3f7a5c'], 1.2);
  });
  // ---- stone
  p.put('so_relief', 256, 192, (g, w, h) => { fill(g, '#968d7b', 0, 0, w, h), (g.strokeStyle = '#746b5a'), (g.lineWidth = 5), g.strokeRect(5, 5, w - 10, h - 10); for (const [x, y] of [[44, 44], [212, 46], [42, 150], [214, 150]]) curl(g, x, y, 20, 1, '#756c5b', 6), curl(g, x, y, 20, 1, '#b9b09c', 2); serpent(g, [[52, 96], [96, 60], [140, 130], [188, 130], [206, 84], [160, 54]], 21, greySerpent), serpent(g, [[60, 150], [40, 110], [84, 104], [120, 150], [160, 160]], 15, greySerpent), age(g, w, h, 400, 17, 0.2); });
  p.put('so_drumside', 1024, 110, (g, w, h) => { fill(g, '#8f8870', 0, 0, w, h); for (let i = 0; i < 26; i++) curl(g, (i + 0.5) * (w / 26), i % 2 ? 20 : h - 20, 15, i % 3 ? 1 : -1, '#6b644f', 6), curl(g, (i + 0.5) * (w / 26), i % 2 ? 20 : h - 20, 15, i % 3 ? 1 : -1, '#b0a88e', 2); for (let j = 0; j < 2; j++) serpent(g, Array.from({ length: 9 }, (_, i) => [(j + (i + 0.5) / 9.6) * (w / 2), h / 2 + (i % 2 ? 24 : -22)] as [number, number]), 26, ['#a39c84', '#5d5743', '#6f6853']); fill(g, '#7d765f', 0, 0, w, 5), fill(g, '#7d765f', 0, h - 5, w, 5), age(g, w, h, 500, 19, 0.2); });
  p.put('so_drumface', 128, 128, (g, w) => { const q = g.createRadialGradient(w * 0.4, w * 0.35, 4, w / 2, w / 2, w * 0.7); q.addColorStop(0, '#3f4349'), q.addColorStop(1, '#2c3036'), (g.fillStyle = q), g.fillRect(0, 0, w, w); const r = rng(5); (g.strokeStyle = 'rgba(30,33,38,0.55)'), (g.lineWidth = 1.2); for (let i = 0; i < 12; i++) { let x = r() * w, y = r() * w; g.beginPath(), g.moveTo(x, y); for (let j = 0; j < 8; j++) g.lineTo((x += (r() - 0.35) * 18), (y += (r() - 0.4) * 14)); g.stroke(); } });
  p.put('so_plaza', 160, 160, (g, w) => { fill(g, '#a9a69c', 0, 0, w, w), age(g, w, w, 900, 23, 0.25), text(g, '환구단 시민 광장', w / 2, 66, 17, '#2b2a27', 700, 'center', undefined, '"Nanum Myeongjo", "Noto Serif KR", serif'), text(g, '(圜丘壇 市民 廣場)', w / 2, 90, 13, '#3b3935', 600, 'center', undefined, '"Noto Serif KR", serif'); });
  p.put('so_words', 160, 160, (g, w) => { fill(g, '#a9a69c', 0, 0, w, w), age(g, w, w, 900, 24, 0.25); const r = rng(8); for (let i = 0; i < 9; i++) for (let x = 34; x < 122 - r() * 20; ) { const q = 5 + r() * 9; fill(g, 'rgba(52,50,46,0.8)', x, 50 + i * 8, q, 3), (x += q + 3); } });
  p.put('so_board', 128, 208, (g, w, h) => {
    fill(g, '#2f3236', 0, 0, w, h), text(g, '환구단', 12, 24, 20, '#dedfdc', 700, 'left'), text(g, '圜丘壇  사적', 12, 43, 10, '#b9bab6', 500, 'left'), fill(g, '#8d6a3a', 12, 53, 104, 2); const r = rng(31);
    for (let i = 0; i < 22; i++) for (let x = 12; x < 112 - (i % 7 === 6 ? 60 : 0); ) { const q = 3 + r() * 9; fill(g, i < 11 ? '#b6b7b3' : '#8b8d8c', x, 62 + i * 6.3, Math.min(q, 114 - x), 2.4), (x += q + 2.5); }
  });
  p.put('so_guide', 144, 96, (g, w, h) => { fill(g, '#d4d3cc', 0, 0, w, h); ['#8c4a3a', '#a8803f', '#44708a', '#4c7350'].forEach((c, i) => { (g.strokeStyle = c), (g.lineWidth = 4), g.beginPath(), g.moveTo(8, 50 + i * 5), g.bezierCurveTo(40, 30 + i * 5, 36, 84 + i * 3, 66, 72 + i * 4), g.bezierCurveTo(90, 60 + i * 5, 80, 36 + i * 5, 130, 60 + i * 5), g.stroke(); }), text(g, '환구단 가는 길', w / 2, 20, 17, '#44708a', 700), text(g, '안내 해설  매주 토요일', w / 2, 88, 8, '#4a4a46', 600); });
  p.put('so_huiwall', 256, 128, (g, w, h) => { const r = rng(9); fill(g, '#8f8c83', 0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 9; i++) { const q = 50 + 30 * r(); fill(g, `rgb(${q + 22},${q + 21},${q + 22})`, i * 32 + (j % 2) * 16 + 2.5, j * 16 + 2.5, 27, 11); } });
  p.put('so_green', 256, 128, (g, w, h) => { const r = rng(12); fill(g, '#0c2219', 0, 0, w, h); for (let j = 0; j < 9; j++) for (let i = 0; i < 20; i++) { const q = r(), x = (i * w) / 20, y = (j * h) / 9; fill(g, `rgb(${18 + 20 * q * q},${52 + 52 * q * q},${38 + 34 * q * q})`, x + 1, y + 1, w / 20 - 2, h / 9 - 2), q > 0.8 && fill(g, 'rgba(190,220,200,0.35)', x + 3, y + 3, 5, 2); } });
  p.put('so_seal', 96, 128, (g, w, h) => { fill(g, '#4a4541', 0, 0, w, h), (g.strokeStyle = '#b3a78d'), (g.lineWidth = 6), g.strokeRect(6, 6, w - 12, h - 12); for (const [a, b, c, d] of [[22, 26, 74, 26], [48, 18, 48, 44], [24, 44, 72, 44], [24, 58, 72, 58], [24, 58, 24, 76], [72, 58, 72, 76], [24, 76, 72, 76], [48, 76, 48, 88], [22, 90, 74, 90], [28, 102, 68, 102], [28, 102, 28, 114], [68, 102, 68, 114], [28, 114, 68, 114]]) g.beginPath(), g.moveTo(a, b), g.lineTo(c, d), g.stroke(); });
  p.put('so_meander', 256, 32, (g, w, h) => { fill(g, '#4a4541', 0, 0, w, h), (g.strokeStyle = '#b3a78d'), (g.lineWidth = 4); for (let i = 0; i < 8; i++) { const x = i * 32; g.beginPath(), g.moveTo(x, 28), g.lineTo(x + 4, 28), g.lineTo(x + 4, 4), g.lineTo(x + 28, 4), g.lineTo(x + 28, 22), g.lineTo(x + 14, 22), g.lineTo(x + 14, 13), g.stroke(); } });
  // ---- the big stores: what hangs on their walls (drawn for the game, no picture of anybody)
  const sheen = (g: G, w: number, h: number, a: string, b: string) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, a), q.addColorStop(1, b), (g.fillStyle = q), g.fillRect(0, 0, w, h); };
  p.put('so_led', 1024, 440, (g, w, h) => {
    sheen(g, w, h, '#2b1c38', '#8c5468'); const r = rng(81);
    for (let j = 0; j < 7; j++) { (g.fillStyle = `rgba(${200 + j * 6},${140 + j * 12},${150 + j * 4},${0.16 + j * 0.03})`), g.beginPath(), g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.25 + j * 0.1) + 46 * Math.sin(x * 0.006 + j * 1.1) + 18 * Math.sin(x * 0.017 + j)); g.lineTo(w, h), g.fill(); }
    for (let i = 0; i < 90; i++) { (g.fillStyle = `rgba(255,236,214,${0.15 + 0.5 * r()})`), g.beginPath(), g.arc(r() * w, r() * h * 0.7, 1 + r() * 3, 0, 7), g.fill(); }
    text(g, 'LATTE', w / 2, h * 0.42, 130, '#f2e6da', 300), text(g, '지금, 소공동에서', w / 2, h * 0.72, 46, '#eadbd0', 500);
  });
  p.put('so_ad1', 360, 420, (g, w, h) => { sheen(g, w, h, '#a65a3a', '#6d2f26'), (g.fillStyle = '#3a1712'), g.beginPath(), g.ellipse(w / 2, h * 0.66, 92, 70, 0, 0, 7), g.fill(), (g.strokeStyle = '#d9b27a'), (g.lineWidth = 9), g.beginPath(), g.arc(w / 2, h * 0.5, 56, Math.PI, 0), g.stroke(), fill(g, '#d9b27a', w / 2 - 16, h * 0.6, 32, 18), text(g, 'MAISON HARU', w / 2, h * 0.14, 36, '#f0dcc2', 300); });
  p.put('so_ad2', 420, 420, (g, w, h) => {
    const q = g.createLinearGradient(0, 74, 0, h); q.addColorStop(0, '#6f8796'), q.addColorStop(0.5, '#b9a894'), q.addColorStop(1, '#5d5348'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    for (const [c, a, b] of [['#8d8378', 0.56, 30], ['#6c645c', 0.66, 44], ['#4a443e', 0.78, 26]] as const) { (g.fillStyle = c), g.beginPath(), g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * a + b * Math.sin(x * 0.014 + a * 9) * Math.sin(x * 0.006 + 1)); g.lineTo(w, h), g.fill(); }
    (g.fillStyle = '#7d3a30'), g.beginPath(), g.roundRect(w * 0.6, h * 0.5, 96, 138, 12), g.fill(), (g.strokeStyle = '#3c2420'), (g.lineWidth = 5), g.strokeRect(w * 0.6 + 32, h * 0.5 - 44, 32, 44); for (let i = 1; i < 5; i++) fill(g, 'rgba(40,18,14,0.5)', w * 0.6 + i * 19, h * 0.5 + 8, 3, 122);
    fill(g, '#5e2424', 0, 0, w, 66), text(g, 'LATTE DUTY FREE', w / 2, 34, 36, '#dcd3c6', 700), text(g, '떠나기 전, 소공동', w * 0.32, h * 0.3, 30, '#ece4d8', 500); age(g, w, h, 500, 91, 0.06);
  });
  p.put('so_ad3', 300, 460, (g, w, h) => { sheen(g, w, h, '#b9a78f', '#6f6253'), (g.fillStyle = '#4d4238'), g.beginPath(), g.moveTo(w * 0.36, h * 0.95), g.lineTo(w * 0.4, h * 0.45), g.quadraticCurveTo(w * 0.5, h * 0.36, w * 0.6, h * 0.45), g.lineTo(w * 0.66, h * 0.95), g.fill(), (g.fillStyle = '#8c7a66'), g.beginPath(), g.moveTo(w * 0.44, h * 0.44), g.lineTo(w * 0.5, h * 0.62), g.lineTo(w * 0.56, h * 0.44), g.fill(), text(g, 'ATELIER N', w / 2, h * 0.16, 38, '#f1e9dd', 300); });
}
