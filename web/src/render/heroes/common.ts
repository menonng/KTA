// The pictures every district's page of signs has: goods on shelves, a menu board, a shrub (indoors.ts, trades.ts and kit.ts ask for
// them by name). A district may paint its own under the same name: the first one put on a page stays.
import { rng } from './kit';
import { SignPage } from './mats';

/** What they need below a district's own signs on a page 1024 px wide. */
const TALL = 640;
/** A district's page, laid out but not painted yet (`SignPage.done`). */
export function pageOf(p: { drawSigns(p: SignPage): void; PAGE?: [number, number]; whole?: boolean }): SignPage {
  const [w, h] = p.PAGE ?? [1024, 1024], page = new SignPage(w, h + (p.whole ? 0 : TALL));
  p.drawSigns(page);
  if (!p.whole) drawCommon(page);
  return page;
}

const type = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, fill: string, o: { w?: number; al?: CanvasTextAlign } = {}) => {
  g.font = `${o.w ?? 800} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill;
  g.textAlign = o.al ?? 'left';
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};

export function drawCommon(p: SignPage) {
  p.put('menu', 512, 100, (g, w, h) => {
    g.fillStyle = '#2a211c';
    g.fillRect(0, 0, w, h);
    const r = rng(7), item = ['아메리카노', '카페라떼', '바닐라라떼', '콜드브루', '자몽에이드', '녹차라떼', '치즈케이크', '크루아상', '베이글'];
    for (let c = 0; c < 4; c++) {
      g.fillStyle = c === 1 ? '#7a1f22' : '#3a2e27';
      g.fillRect(c * 128 + 4, 4, 120, h - 8);
      if (c % 2) {
        g.fillStyle = ['#c98f55', '#8a4a30'][c >> 1];
        g.beginPath();
        g.ellipse(c * 128 + 64, 40, 30, 24, 0, 0, 7);
        g.fill();
        type(g, item[6 + (c >> 1)], c * 128 + 64, 82, 14, '#f3e7d2', { al: 'center' });
      } else for (let i = 0; i < 6; i++) type(g, item[(i + c) % 9], c * 128 + 12, 16 + i * 14, 11, '#efe3cf', { w: 600 }), type(g, (4 + r() * 3).toFixed(1), c * 128 + 116, 16 + i * 14, 11, '#efc98a', { al: 'right', w: 600 });
    }
  });
  // goods on shelves, cut out: four rows of 2.4 m, stood on the row's foot
  const goods = (id: string, seed: number, one: (g: CanvasRenderingContext2D, r: () => number, x: number, y: number, h: number) => number) =>
    p.put(id, 506, 256, (g, w, h) => {
      const r = rng(seed);
      for (let v = 0; v < 4; v++) {
        const foot = ((v + 1) * h) / 4;
        for (let x = 2; x < w - 14; ) {
          // the same thing several times over, as shops stand them
          const n = 2 + Math.floor(r() * 5), k = Math.floor(r() * 1e6);
          for (let i = 0; i < n && x < w - 14; i++) x += one(g, rng(k), x, foot, 60) + 1;
          x += r() * 5;
        }
      }
    });
  const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, lab: string) => {
    g.fillStyle = c;
    g.fillRect(x, y - h, w, h);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(x + w - 2, y - h, 2, h);
    g.fillStyle = lab;
    g.fillRect(x + w * 0.18, y - h * 0.62, w * 0.64, h * 0.12);
    g.fillRect(x + w * 0.18, y - h * 0.42, w * 0.4, h * 0.06);
  };
  goods('g_beauty', 5, (g, r, x, y) => {
    const C = ['#f3f0ea', '#f7e3df', '#e7f0e6', '#dfe8f0', '#f6ecd2', '#d98f94', '#7fae8b', '#c9d7de', '#3b3f47', '#e9b7a4'];
    const c = C[Math.floor(r() * C.length)], q = r(), dark = c === '#3b3f47' ? '#d9d4c6' : '#6b6a6a';
    if (q < 0.42) {
      const w = 11 + r() * 9, h = 26 + r() * 24;
      box(g, x, y, w, h, c, dark);
      return w;
    }
    // a bottle with its cap
    const w = 8 + r() * 6, h = 24 + r() * 22;
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y - h * 0.76, w, h * 0.76, 3);
    g.fill();
    g.fillStyle = ['#f4f4f2', '#c9a15a', '#34363c', '#d8d8d6'][Math.floor(r() * 4)];
    g.fillRect(x + w * 0.24, y - h, w * 0.52, h * 0.26);
    g.fillStyle = dark;
    g.fillRect(x + w * 0.2, y - h * 0.46, w * 0.6, h * 0.08);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x + 1.5, y - h * 0.72, 1.5, h * 0.66);
    return w;
  });
  goods('g_game', 8, (g, r, x, y) => {
    const C = ['#c22b30', '#1f62a8', '#f0efe9', '#2c2e34', '#e2a43a', '#3f8f63', '#6a3f8e'], c = C[Math.floor(r() * C.length)], w = 16 + r() * 12, h = 30 + r() * 20;
    box(g, x, y, w, h, c, c === '#f0efe9' ? '#c22b30' : '#f0efe9');
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(x + w / 2, y - h * 0.8, w * 0.22, 0, 7);
    g.fill();
    return w;
  });
  goods('g_bakery', 13, (g, r, x, y) => {
    const w = 14 + r() * 14, h = 12 + r() * 18;
    g.fillStyle = ['#c98f4f', '#a8692f', '#e4c08a', '#6f4326', '#f2e6cf'][Math.floor(r() * 5)];
    g.beginPath();
    g.ellipse(x + w / 2, y - h / 2, w / 2, h / 2, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,240,210,0.35)';
    g.fillRect(x + w * 0.25, y - h * 0.8, w * 0.4, 2);
    return w;
  });
  // a shrub as seen from the side, cut out: leaves thick at the heart, twigs at the edge
  p.put('shrub', 256, 220, (g, w, h) => {
    const r = rng(37);
    // (a dozen boughs, each its own clump, so the outline is ragged and the sky shows through)
    const B = Array.from({ length: 17 }, (_, i) => (i < 6 ? [w * (0.17 + 0.132 * i), h * (0.83 + 0.03 * r()), w * 0.13] : [w * (0.24 + 0.52 * r()), h * (0.24 + 0.44 * r()), w * (0.09 + 0.09 * r())]));
    for (let i = 0; i < 4200; i++) {
      const [bx, by, br] = B[Math.floor(r() * B.length)], a = r() * 6.283, q = Math.pow(r(), 0.7);
      const x = bx + Math.cos(a) * q * br, y = by + Math.sin(a) * q * br * 0.8, lit = 1 - y / h, z = 2 + r() * 3.4;
      const c = r() < 0.08 ? [112, 104, 48] : [26 + 34 * lit + r() * 14, 44 + 42 * lit + r() * 16, 20 + 12 * lit];
      g.fillStyle = `rgb(${c.map((v) => Math.round(v)).join(',')})`;
      g.beginPath();
      g.ellipse(x, y, z, z * 0.5, r() * 3.14, 0, 7);
      g.fill();
    }
  });
  // a pad of a red pine's crown from the side: tufts of needles on twigs, flat below, the sky through it (Kit.pine)
  p.put('pine', 300, 130, (g, w, h) => {
    const r = rng(53), tip: [number, number][] = [];
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const u = (i + r()) / 46, x = w * (0.07 + 0.86 * u), top = h * (0.84 - 0.66 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)));
      for (let y = h * 0.84; y > top; y -= h * (0.13 + 0.1 * r())) tip.push([x + (r() - 0.5) * 12, y]);
    }
    g.strokeStyle = 'rgb(70,48,36)';
    for (const [x, y] of tip) if (r() < 0.4) (g.lineWidth = 1 + r()), g.beginPath(), g.moveTo(w / 2 + (x - w / 2) * 0.45, h * 0.86), g.quadraticCurveTo(x, h * 0.86, x, y), g.stroke();
    tip.sort((a, b) => b[1] - a[1]);
    for (const [x, y] of tip)
      for (let j = 0; j < 30; j++) {
        const a = -Math.PI * (0.02 + 0.96 * r()), l = 7 + r() * 8, lit = (1 - y / h) * 0.7 + 0.3 * r();
        g.strokeStyle = `rgb(${Math.round(24 + 42 * lit)},${Math.round(44 + 46 * lit)},${Math.round(28 + 16 * lit)})`;
        g.lineWidth = 0.9 + 0.7 * r();
        g.beginPath(), g.moveTo(x, y), g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.85), g.stroke();
      }
  });
}
