// Textures of 애겸타워's mall inside (render/aqmall.ts): the floors, the ceilings with their mesh
// and light lines, the shopfronts' portals, the shelves and packs of each trade, the escalators,
// the hotel lobby. Drawn here on first use like render/intex.ts' own (which shares them out as
// materials); the reference photographs were looked at only, no picture is used.
import * as THREE from 'three';
import { defineTex, pen, type Draw } from './intex';

const { speckle, grid, tiles, text } = pen;
const rgb = (r: number, g: number, b: number) => `rgb(${r | 0},${g | 0},${b | 0})`;
type C3 = [number, number, number];
/** Muted pack colours (the shelves' and packs' inks). */
const INK: C3[] = [[196, 84, 70], [226, 150, 92], [236, 206, 132], [122, 156, 104], [92, 146, 150], [84, 108, 150], [128, 96, 142], [226, 176, 182], [238, 234, 224], [58, 60, 66], [168, 120, 84], [150, 190, 206]];

/** A shelf wall, 2 m wide and 2.4 m high: `n` boards, each bay filled by `item`. */
function shelf(back: C3, board: C3, n: number, item: (g: CanvasRenderingContext2D, r: () => number, x: number, base: number, room: number) => number): Draw {
  return (g, r, w, h) => {
    g.fillStyle = rgb(...back);
    g.fillRect(0, 0, w, h);
    const lh = h / n;
    for (let j = 0; j < n; j++) {
      const y0 = j * lh, base = y0 + lh - 7;
      const sh = g.createLinearGradient(0, y0, 0, y0 + lh * 0.5);
      sh.addColorStop(0, 'rgba(255,244,220,0.5)');
      sh.addColorStop(1, 'rgba(0,0,0,0.12)');
      g.fillStyle = sh;
      g.fillRect(0, y0, w, lh);
      for (let x = 4; x < w - 6; ) x += item(g, r, x, base, lh - 14) + 2 + r() * 3;
      g.fillStyle = rgb(...board);
      g.fillRect(0, base, w, 7);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (let x = 12; x < w - 20; x += 34 + r() * 20) g.fillRect(x, base + 1, 15, 5); // price tags
    }
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(w / 2 - 2, 0, 4, h);
    g.fillRect(0, 0, 2, h);
    g.fillRect(w - 2, 0, 2, h);
  };
}
const pick = <T>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];

/** Pixels of one cell of the pack atlas (8 x 8 designs). */
export const PACK_N = 8;

defineTex('aqTile', 512, 512, (g, r, w, h) => {
  tiles(g, r, w, h, 128, 256, [172, 169, 163], 12, 'rgba(84,82,78,0.95)');
  // the clouding of polished porcelain, a few wheel marks
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '120,116,110' : '214,210,202'},0.05)`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 20 + r() * 60, 8 + r() * 26, r() * 3, 0, 7);
    g.fill();
  }
  speckle(g, r, w, h, 2600, '#ffffff', 0.25, 2);
  speckle(g, r, w, h, 1600, '#8d8a86', 0.16, 2);
}, true, { rough: 0.22, metal: 0.04 });
defineTex('aqMarble', 512, 512, (g, r, w, h) => {
  g.fillStyle = '#e3e1dc';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(120,122,128,${0.06 + r() * 0.16})`;
    g.lineWidth = 0.8 + r() * 2.6;
    let x = r() * w, y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 7; k++) g.lineTo((x += 20 + r() * 50), (y += (r() - 0.35) * 60));
    g.stroke();
  }
  grid(g, w, h, 256, 256, 'rgba(140,140,140,0.5)', 2);
}, true, { rough: 0.15, metal: 0.04 });
defineTex('aqTile5', 512, 512, (g, r, w, h) => {
  tiles(g, r, w, h, 128, 64, [148, 140, 130], 44, 'rgba(70,66,60,0.7)');
  speckle(g, r, w, h, 2200, '#e9e2d6', 0.14, 2);
}, true, { rough: 0.4 });
defineTex('aqOak', 512, 256, (g, r, w, h) => {
  for (let y = 0; y < h; y += 32)
    for (let x = -r() * 160; x < w; ) {
      const l = 150 + r() * 120, k = r() * 26;
      g.fillStyle = rgb(186 + k, 158 + k, 122 + k);
      g.fillRect(x, y, l, 31);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `rgba(120,86,54,${0.08 + r() * 0.12})`;
        g.fillRect(x, y + r() * 30, l, 1);
      }
      g.fillStyle = 'rgba(80,56,34,0.6)';
      g.fillRect(x, y, 1.5, 32);
      x += l;
    }
}, true, { rough: 0.5 });
defineTex('aqGrass', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#66745a';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 7000, '#8b9a72', 0.5, 2);
  speckle(g, r, w, h, 6000, '#46543c', 0.5, 2);
}, true, { rough: 0.95 });
// the ceilings: white boards beside expanded metal mesh; the fifth floor's open black one
defineTex('aqCeil', 512, 512, (g, r, w, h) => {
  g.fillStyle = '#ecebe7';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#c9c9c6';
  g.fillRect(0, 0, w, h / 2);
  g.strokeStyle = 'rgba(96,98,100,0.75)';
  g.lineWidth = 1.4;
  for (let y = 0; y < h / 2; y += 12)
    for (let x = 0; x < w; x += 24) {
      g.beginPath();
      g.moveTo(x, y + 6);
      g.lineTo(x + 12, y);
      g.lineTo(x + 24, y + 6);
      g.lineTo(x + 12, y + 12);
      g.closePath();
      g.stroke();
    }
  g.fillStyle = 'rgba(90,92,94,0.8)';
  for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 3, h);
  g.fillRect(0, h / 2 - 3, w, 6);
  g.fillRect(0, 0, w, 3);
  speckle(g, r, w, h, 700, '#8a8a88', 0.12);
}, true);
defineTex('aqCeil5', 512, 512, (g, r, w, h) => {
  g.fillStyle = '#26282a';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 1800, '#55585a', 0.25);
  for (const [y, k] of [[60, 46], [250, 30], [390, 60]]) {
    const d = g.createLinearGradient(0, y, 0, y + k);
    d.addColorStop(0, '#5b5f62');
    d.addColorStop(0.4, '#85898c');
    d.addColorStop(1, '#34373a');
    g.fillStyle = d;
    g.fillRect(0, y, w, k);
    g.fillStyle = 'rgba(20,22,24,0.7)';
    for (let x = 20; x < w; x += 128) g.fillRect(x, y, 5, k);
  }
  g.fillStyle = '#8a3b30';
  g.fillRect(0, 200, w, 8);
  g.fillStyle = '#1a1c1e';
  for (let x = 100; x < w; x += 200) g.fillRect(x, 0, 12, h);
}, true);
defineTex('aqLine', 64, 16, (g, _r, w, h) => {
  g.fillStyle = '#fff8ea';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8ddc6';
  g.fillRect(0, 0, w, 1);
  g.fillRect(0, h - 1, w, 1);
}, true, { glow: 1.15 });
defineTex('aqWall', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#dcdad4';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 1400, '#a9a69f', 0.18);
  g.fillStyle = 'rgba(130,128,122,0.7)';
  g.fillRect(0, 0, 2, h);
  g.fillRect(0, h - 2, w, 2);
}, true);
defineTex('aqWood', 256, 512, (g, r, w, h) => {
  g.fillStyle = '#a57d54';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 240; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '92,60,34' : '210,170,120'},${0.05 + r() * 0.12})`;
    g.fillRect(r() * w, 0, 1 + r() * 3, h);
  }
  g.fillStyle = 'rgba(60,38,20,0.7)';
  for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
}, true, { rough: 0.55 });
defineTex('aqPortal', 128, 128, (g, r, w, h) => {
  const d = g.createLinearGradient(0, 0, w, 0);
  d.addColorStop(0, '#3a332d');
  d.addColorStop(0.5, '#574c42');
  d.addColorStop(1, '#3a332d');
  g.fillStyle = d;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(200,180,150,${r() * 0.08})`;
    g.fillRect(0, r() * h, w, 1);
  }
}, true, { rough: 0.35, metal: 0.6 });
defineTex('aqCream', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#cfc6b4';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 2600, '#9c927e', 0.3);
  speckle(g, r, w, h, 1600, '#f3ecdc', 0.3);
  g.fillStyle = 'rgba(110,100,84,0.6)';
  g.fillRect(0, 0, w, 2);
  g.fillRect(0, 0, 2, h);
}, true, { rough: 0.6 });

// ---------------------------------------------------------------- the trades' shelves
const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: C3) => {
  g.fillStyle = rgb(...c);
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(x, y, w, Math.max(1.5, h * 0.1));
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x + w - 1.5, y, 1.5, h);
};
defineTex('aqFigures', 512, 512, shelf([52, 50, 58], [214, 210, 204], 5, (g, r, x, b, room) => {
  // a figure on its round base in a clear case
  const s = room * (0.7 + r() * 0.25), hair = pick(r, INK), cloth = pick(r, INK), w = s * 0.5, cx = x + w / 2;
  g.fillStyle = 'rgba(230,240,246,0.16)';
  g.fillRect(x, b - s, w, s);
  g.fillStyle = '#26262a';
  g.fillRect(cx - w * 0.36, b - 5, w * 0.72, 5);
  g.fillStyle = rgb(236, 200, 172);
  g.fillRect(cx - w * 0.1, b - s * 0.42, w * 0.2, s * 0.4);
  g.fillStyle = rgb(...cloth);
  g.beginPath();
  g.moveTo(cx, b - s * 0.7);
  g.lineTo(cx + w * 0.34, b - s * 0.26);
  g.lineTo(cx - w * 0.34, b - s * 0.26);
  g.fill();
  g.fillStyle = rgb(236, 200, 172);
  g.beginPath();
  g.arc(cx, b - s * 0.76, w * 0.19, 0, 7);
  g.fill();
  g.fillStyle = rgb(...hair);
  g.beginPath();
  g.arc(cx, b - s * 0.8, w * 0.23, Math.PI * 0.95, Math.PI * 2.05);
  g.fill();
  g.fillRect(cx - w * 0.24, b - s * 0.8, w * 0.09, s * (0.1 + r() * 0.25));
  g.fillRect(cx + w * 0.15, b - s * 0.8, w * 0.09, s * (0.1 + r() * 0.25));
  return w;
}), false, { glow: 0.42 });
defineTex('aqPlushWall', 512, 512, shelf([240, 226, 214], [226, 206, 186], 5, (g, r, x, b, room) => {
  const s = room * (0.55 + r() * 0.35), c = pick(r, [[232, 206, 170], [214, 168, 128], [240, 232, 222], [226, 178, 186], [156, 186, 200], [178, 196, 150], [120, 104, 96]] as C3[]), R = s * 0.3, cx = x + R * 1.1;
  g.fillStyle = rgb(...c);
  for (const [dx, y, q] of [[0, 0.3, 1.05], [0, 0.72, 0.95], [-0.7, 1.0, 0.36], [0.7, 1.0, 0.36]]) {
    g.beginPath();
    g.arc(cx + dx * R, b - s * y, R * q, 0, 7);
    g.fill();
  }
  g.fillStyle = '#2a2522';
  for (const q of [-0.32, 0.32]) {
    g.beginPath();
    g.arc(cx + q * R, b - s * 0.75, R * 0.1, 0, 7);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath();
  g.arc(cx, b - s * 0.64, R * 0.28, 0, 7);
  g.fill();
  return R * 2.2;
}), false, { glow: 0.3 });
defineTex('aqBooks', 512, 512, shelf([92, 72, 54], [150, 116, 82], 6, (g, r, x, b, room) => {
  const h = room * (0.72 + r() * 0.26), w = 5 + r() * 9, c = pick(r, INK);
  box(g, x, b - h, w, h, c);
  g.fillStyle = 'rgba(255,250,236,0.8)';
  g.fillRect(x + w * 0.3, b - h * 0.8, w * 0.35, h * 0.45);
  return w - 1.5;
}));
defineTex('aqCosme', 512, 512, shelf([246, 238, 236], [236, 226, 224], 6, (g, r, x, b, room) => {
  const h = room * (0.35 + r() * 0.5), w = 9 + r() * 12, c = pick(r, [[232, 188, 180], [214, 226, 220], [236, 214, 170], [186, 204, 216], [240, 236, 230], [196, 146, 132], [150, 176, 150]] as C3[]);
  box(g, x, b - h, w, h, c);
  g.fillStyle = r() < 0.5 ? '#c9a86a' : '#3a3634';
  g.fillRect(x + w * 0.22, b - h - room * 0.12, w * 0.56, room * 0.12);
  g.fillStyle = 'rgba(80,60,56,0.6)';
  g.fillRect(x + w * 0.2, b - h * 0.55, w * 0.6, 2);
  g.fillRect(x + w * 0.3, b - h * 0.42, w * 0.4, 1.5);
  return w;
}), false, { glow: 0.5 });
defineTex('aqKitchen', 512, 512, shelf([222, 210, 190], [176, 140, 102], 5, (g, r, x, b, room) => {
  const c = pick(r, [[236, 232, 222], [150, 170, 176], [196, 170, 140], [110, 126, 112], [70, 74, 80], [206, 150, 120]] as C3[]), t = r();
  g.fillStyle = rgb(...c);
  if (t < 0.4) {
    const w = room * 0.42;
    for (let k = 0; k < 4; k++) g.fillRect(x + k, b - 6 - k * 6, w - k * 2, 5); // stacked bowls
    return w;
  }
  if (t < 0.75) {
    const w = room * 0.28, h = room * 0.4;
    box(g, x, b - h, w, h, c);
    g.strokeStyle = rgb(...c);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x + w, b - h * 0.5, h * 0.24, -1.4, 1.4);
    g.stroke();
    return w + 8;
  }
  const w = room * 0.34, h = room * 0.8;
  g.beginPath();
  g.ellipse(x + w / 2, b - h * 0.36, w / 2, h * 0.36, 0, 0, 7);
  g.fill();
  g.fillRect(x + w * 0.36, b - h, w * 0.28, h * 0.5);
  return w;
}));
defineTex('aqStationery', 512, 512, shelf([236, 232, 222], [206, 192, 168], 7, (g, r, x, b, room) => {
  const c = pick(r, INK);
  if (r() < 0.5) {
    const w = 18 + r() * 14, h = room * (0.6 + r() * 0.3);
    box(g, x, b - h, w, h, c);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(x + 3, b - h * 0.8, w - 6, h * 0.22);
    return w;
  }
  const w = 22;
  g.fillStyle = 'rgba(120,120,120,0.5)';
  g.fillRect(x, b - room * 0.34, w, room * 0.34);
  for (let k = 0; k < 6; k++) {
    g.fillStyle = rgb(...pick(r, INK));
    g.fillRect(x + 2 + k * 3.3, b - room * (0.55 + r() * 0.3), 2.4, room * 0.6);
  }
  return w;
}));
defineTex('aqShoes', 512, 512, shelf([198, 194, 188], [240, 238, 234], 6, (g, r, x, b, room) => {
  const c = pick(r, INK), w = room * 0.95, h = room * 0.42;
  g.fillStyle = rgb(...c);
  g.beginPath();
  g.moveTo(x, b - 5);
  g.lineTo(x, b - h);
  g.quadraticCurveTo(x + w * 0.3, b - h * 0.95, x + w * 0.45, b - h * 0.55);
  g.quadraticCurveTo(x + w * 0.9, b - h * 0.5, x + w, b - 5);
  g.fill();
  g.fillStyle = '#f4f2ec';
  g.fillRect(x - 1, b - 6, w + 3, 6);
  g.fillRect(x + w * 0.35, b - h * 0.6, w * 0.16, 2);
  return w;
}), false, { glow: 0.3 });
defineTex('aqAlbums', 512, 512, shelf([34, 34, 40], [70, 70, 78], 6, (g, r, x, b, room) => {
  const w = room * 0.8, c = pick(r, INK), d = pick(r, INK);
  box(g, x, b - w, w, w, c);
  g.fillStyle = rgb(...d);
  g.beginPath();
  g.arc(x + w * (0.3 + r() * 0.4), b - w * (0.35 + r() * 0.3), w * (0.15 + r() * 0.2), 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.fillRect(x + w * 0.1, b - w * 0.18, w * 0.5, 2.5);
  return w;
}), false, { glow: 0.4 });
defineTex('aqGlasses', 512, 512, shelf([244, 240, 232], [222, 212, 196], 9, (g, r, x, b) => {
  g.strokeStyle = pick(r, ['#2a2624', '#7a5638', '#a88a4a', '#5a6a72', '#8a3a32']);
  g.lineWidth = 2.4;
  for (const q of [7, 24]) {
    g.beginPath();
    g.ellipse(x + q, b - 9, 7, 6, 0, 0, 7);
    g.stroke();
  }
  return 34;
}), false, { glow: 0.45 });
defineTex('aqWine', 512, 512, shelf([58, 42, 32], [110, 78, 50], 5, (g, r, x, b, room) => {
  const c = pick(r, [[40, 58, 40], [30, 26, 30], [86, 96, 60], [150, 130, 80]] as C3[]), w = 13, h = room * 0.92;
  g.fillStyle = rgb(...c);
  g.fillRect(x, b - h * 0.62, w, h * 0.62);
  g.fillRect(x + w * 0.32, b - h, w * 0.36, h * 0.45);
  g.fillStyle = pick(r, ['#efe6d0', '#e2d8c0', '#c9b98a']);
  g.fillRect(x + 1, b - h * 0.46, w - 2, h * 0.24);
  g.fillStyle = pick(r, ['#7a2a26', '#b08a3a', '#2a2a2e']);
  g.fillRect(x + w * 0.3, b - h, w * 0.4, h * 0.13);
  return w;
}));
defineTex('aqModels', 512, 512, shelf([206, 204, 198], [120, 122, 126], 6, (g, r, x, b, room) => {
  const w = room * (0.7 + r() * 0.7), h = room * (0.4 + r() * 0.45), c = pick(r, INK);
  box(g, x, b - h, w, h, c);
  g.fillStyle = '#f4f0e6';
  g.fillRect(x + w * 0.06, b - h * 0.94, w * 0.4, h * 0.2);
  g.fillStyle = rgb(...pick(r, INK));
  g.fillRect(x + w * 0.45, b - h * 0.7, w * 0.22, h * 0.5);
  g.fillRect(x + w * 0.36, b - h * 0.55, w * 0.4, h * 0.14);
  return w;
}));
defineTex('aqPhones', 512, 512, shelf([238, 240, 242], [206, 210, 214], 5, (g, r, x, b, room) => {
  const w = room * 0.42, h = room * 0.82;
  g.fillStyle = '#1c1e22';
  g.fillRect(x, b - h, w, h);
  const d = g.createLinearGradient(x, b - h, x + w, b);
  d.addColorStop(0, rgb(...pick(r, INK)));
  d.addColorStop(1, rgb(...pick(r, INK)));
  g.fillStyle = d;
  g.fillRect(x + 2, b - h + 3, w - 4, h - 6);
  return w + 10;
}), false, { glow: 0.55 });
defineTex('aqGreens', 512, 512, shelf([196, 176, 148], [140, 104, 70], 4, (g, r, x, b, room) => {
  const w = room * 0.5, c = pick(r, [[176, 104, 76], [220, 214, 202], [96, 100, 104]] as C3[]);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgb(${50 + r() * 60},${96 + r() * 70},${50 + r() * 40})`;
    g.beginPath();
    g.ellipse(x + w / 2 + (r() - 0.5) * w * 1.1, b - room * (0.3 + r() * 0.62), 6, 2.6, r() * 6, 0, 7);
    g.fill();
  }
  g.fillStyle = rgb(...c);
  g.beginPath();
  g.moveTo(x + w * 0.1, b - room * 0.32);
  g.lineTo(x + w * 0.9, b - room * 0.32);
  g.lineTo(x + w * 0.76, b);
  g.lineTo(x + w * 0.24, b);
  g.fill();
  return w;
}));
defineTex('aqScent', 512, 512, shelf([112, 92, 76], [186, 158, 124], 5, (g, r, x, b, room) => {
  const w = 18 + r() * 8, h = room * (0.35 + r() * 0.3), c = pick(r, [[206, 160, 96], [236, 226, 204], [150, 110, 80], [170, 184, 170]] as C3[]);
  box(g, x, b - h, w, h, c);
  g.fillStyle = '#efe8da';
  g.fillRect(x + 3, b - h * 0.7, w - 6, h * 0.35);
  g.strokeStyle = '#4a3828';
  g.lineWidth = 1.4;
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    g.moveTo(x + w / 2, b - h);
    g.lineTo(x + w / 2 + (k - 1) * 6, b - h - room * 0.28);
    g.stroke();
  }
  return w;
}), false, { glow: 0.3 });
defineTex('aqBread', 512, 256, shelf([88, 64, 44], [214, 184, 142], 3, (g, r, x, b, room) => {
  const w = room * (0.6 + r() * 0.4), h = room * (0.35 + r() * 0.2), k = r() * 40;
  g.fillStyle = rgb(186 + k, 124 + k, 62 + k * 0.7);
  g.beginPath();
  g.ellipse(x + w / 2, b - h * 0.5, w / 2, h * 0.52, 0, 0, 7);
  g.fill();
  g.strokeStyle = 'rgba(110,60,24,0.6)';
  g.lineWidth = 2;
  for (let q = 1; q < 4; q++) {
    g.beginPath();
    g.moveTo(x + (w * q) / 4 - 3, b - h * 0.85);
    g.lineTo(x + (w * q) / 4 + 4, b - h * 0.2);
    g.stroke();
  }
  return w;
}), false, { glow: 0.45 });

/** 8 x 8 pack fronts: each cell a design of its own (boxes on tables, plinths, gondolas). */
defineTex('aqPack', 512, 512, (g, r, w) => {
  const s = w / PACK_N;
  for (let j = 0; j < PACK_N; j++)
    for (let i = 0; i < PACK_N; i++) {
      const x = i * s, y = j * s, a = INK[(i * 5 + j * 3) % INK.length], b = INK[(i * 3 + j * 7 + 4) % INK.length];
      g.fillStyle = rgb(...a);
      g.fillRect(x, y, s, s);
      g.fillStyle = rgb(...b);
      const k = (i + j * 3) % 4;
      if (k === 0) g.fillRect(x, y + s * 0.6, s, s * 0.4);
      else if (k === 1) (g.beginPath(), g.arc(x + s / 2, y + s / 2, s * 0.3, 0, 7), g.fill());
      else if (k === 2) (g.beginPath(), g.moveTo(x, y + s), g.lineTo(x + s, y), g.lineTo(x + s, y + s), g.fill());
      else for (let q = 0; q < 4; q++) g.fillRect(x + q * s * 0.25, y, s * 0.1, s);
      g.fillStyle = 'rgba(255,252,244,0.85)';
      g.fillRect(x + s * 0.14, y + s * 0.14, s * 0.6, s * 0.14);
      g.fillStyle = 'rgba(40,36,34,0.7)';
      g.fillRect(x + s * 0.18, y + s * 0.18, s * (0.2 + r() * 0.3), s * 0.05);
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
});
defineTex('aqFur', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#dcc3a2';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '150,116,84' : '255,244,226'},0.25)`;
    g.fillRect(r() * w, r() * h, 1, 3 + r() * 3);
  }
}, true, { rough: 0.98 });
defineTex('aqCapsule', 256, 512, (g, r, w, h) => {
  // two capsule machines, one on the other: the clear drum of capsules, the crank, the chute
  for (let k = 0; k < 2; k++) {
    const y = (k * h) / 2, H = h / 2;
    g.fillStyle = k ? '#e9e4d8' : '#c65a48';
    g.fillRect(0, y, w, H);
    g.fillStyle = '#f6f3ea';
    g.fillRect(w * 0.08, y + H * 0.05, w * 0.84, H * 0.5);
    for (let i = 0; i < 46; i++) {
      g.fillStyle = rgb(...pick(r, INK));
      g.beginPath();
      g.arc(w * (0.14 + r() * 0.72), y + H * (0.12 + r() * 0.4), 10, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(w * 0.12, y + H * 0.06, w * 0.12, H * 0.48);
    g.fillStyle = '#d9d7d0';
    g.beginPath();
    g.arc(w * 0.36, y + H * 0.73, 24, 0, 7);
    g.fill();
    g.fillStyle = '#6b6b6b';
    g.fillRect(w * 0.36 - 22, y + H * 0.73 - 5, 44, 10);
    g.fillStyle = '#1d1d20';
    g.fillRect(w * 0.6, y + H * 0.64, w * 0.28, H * 0.26);
    g.fillStyle = '#2c2c30';
    g.fillRect(0, y + H - 6, w, 6);
  }
}, false, { glow: 0.3 });
defineTex('aqArt', 1024, 256, (g, r, w, h) => {
  // framed illustrations, four across
  g.fillStyle = '#f2f0ea';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = i * 256 + 26, y = 26, W = 204, H = 204, sky = pick(r, INK), hill = pick(r, INK), sun = pick(r, INK);
    g.fillStyle = '#2b2a28';
    g.fillRect(x - 6, y - 6, W + 12, H + 12);
    const d = g.createLinearGradient(0, y, 0, y + H);
    d.addColorStop(0, rgb(...sky));
    d.addColorStop(1, '#f4ead8');
    g.fillStyle = d;
    g.fillRect(x, y, W, H);
    g.fillStyle = rgb(...sun);
    g.beginPath();
    g.arc(x + 40 + r() * 120, y + 50 + r() * 30, 20 + r() * 16, 0, 7);
    g.fill();
    g.fillStyle = rgb(...hill);
    g.beginPath();
    g.moveTo(x, y + H);
    for (let k = 0; k <= 8; k++) g.lineTo(x + (W * k) / 8, y + H * (0.55 + r() * 0.25));
    g.lineTo(x + W, y + H);
    g.fill();
    g.fillStyle = '#2f2c2a';
    const cx = x + 60 + r() * 90;
    g.fillRect(cx - 7, y + H * 0.62, 14, 46);
    g.beginPath();
    g.arc(cx, y + H * 0.58, 12, 0, 7);
    g.fill();
  }
}, false, { glow: 0.35 });
defineTex('aqKnit', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#c9b59a';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(110,86,60,0.45)';
  g.lineWidth = 2;
  for (let y = 0; y < h; y += 10)
    for (let x = 0; x < w; x += 10) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 5, y + 7);
      g.lineTo(x + 10, y);
      g.stroke();
    }
  void r;
}, true);
defineTex('aqDenim', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#4e627c';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 9000, '#a9b8c8', 0.35, 1);
  speckle(g, r, w, h, 5000, '#26364a', 0.35, 1);
}, true);
defineTex('aqCheck', 256, 256, (g, _r, w, h) => {
  g.fillStyle = '#8c4a3e';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(30,34,40,0.45)';
  for (let k = 0; k < w; k += 64) (g.fillRect(k, 0, 28, h), g.fillRect(0, k, w, 28));
  g.fillStyle = 'rgba(236,220,180,0.6)';
  for (let k = 44; k < w; k += 64) (g.fillRect(k, 0, 3, h), g.fillRect(0, k, w, 3));
}, true);
defineTex('aqDoll', 64, 64, (g, r, w, h) => {
  g.fillStyle = '#d8d2c8';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 200, '#b8b0a4', 0.3);
}, true, { rough: 0.4 });
defineTex('aqKitchenPass', 1024, 256, (g, r, w, h) => {
  // an open kitchen seen over the counter: the hood, pans, ticket rail, tiled wall
  g.fillStyle = '#d9d6ce';
  g.fillRect(0, 0, w, h);
  grid(g, w, h, 32, 16, 'rgba(150,146,138,0.5)', 1, true);
  const d = g.createLinearGradient(0, 0, 0, 80);
  d.addColorStop(0, '#9da2a6');
  d.addColorStop(1, '#5e6366');
  g.fillStyle = d;
  g.fillRect(40, 0, w - 80, 70);
  g.fillStyle = '#fff3d8';
  for (let x = 120; x < w - 100; x += 180) g.fillRect(x, 60, 90, 8);
  for (let x = 70; x < w - 60; x += 46 + r() * 30) {
    g.fillStyle = pick(r, ['#2f3032', '#8a8f92', '#b87a4a']);
    g.beginPath();
    g.arc(x, 128, 13 + r() * 6, 0, 7);
    g.fill();
    g.fillRect(x - 2, 96, 4, 24);
  }
  g.fillStyle = '#7c8286';
  g.fillRect(0, 190, w, 66);
  for (let x = 30; x < w; x += 120) {
    g.fillStyle = '#44484a';
    g.fillRect(x, 168, 70, 24);
    g.fillStyle = 'rgba(240,240,240,0.7)';
    g.fillRect(x + 10, 150, 50, 18);
  }
}, false, { glow: 0.5 });
defineTex('aqStep', 128, 64, (g, _r, w, h) => {
  g.fillStyle = '#74787b';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#34373a';
  for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2.4, h);
  g.fillStyle = '#d6a83c';
  g.fillRect(0, h - 7, w, 7);
  g.fillRect(0, 0, 7, h);
  g.fillRect(w - 7, 0, 7, h);
}, true, { rough: 0.4, metal: 0.6 });
defineTex('aqEscSide', 256, 128, (g, r, w, h) => {
  const d = g.createLinearGradient(0, 0, 0, h);
  d.addColorStop(0, '#d9a93a');
  d.addColorStop(1, '#b98a28');
  g.fillStyle = d;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(90,64,16,0.6)';
  for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
  speckle(g, r, w, h, 300, '#fff0c0', 0.2);
}, true, { rough: 0.45, metal: 0.2 });
defineTex('aqSteelSide', 256, 128, (g, r, w, h) => {
  g.fillStyle = '#a4a8aa';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,64,68'},${r() * 0.12})`;
    g.fillRect(0, r() * h, w, 1);
  }
  g.fillStyle = 'rgba(50,54,58,0.7)';
  for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h);
}, true, { rough: 0.32, metal: 0.7 });
defineTex('aqToilet', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#4c5b60';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 300, '#ffffff', 0.05);
  g.fillStyle = '#f2efe6';
  for (const [x, skirt] of [[78, 0], [178, 1]] as const) {
    g.beginPath();
    g.arc(x, 62, 15, 0, 7);
    g.fill();
    g.beginPath();
    if (skirt) (g.moveTo(x, 80), g.lineTo(x + 32, 150), g.lineTo(x - 32, 150));
    else (g.moveTo(x - 22, 82), g.lineTo(x + 22, 82), g.lineTo(x + 18, 150), g.lineTo(x - 18, 150));
    g.fill();
    g.fillRect(x - 11, 146, 8, 42);
    g.fillRect(x + 3, 146, 8, 42);
  }
  text(g, '화장실', w / 2, 222, 30, '#f2efe6', 800, 'center');
}, false, { glow: 0.4 });
defineTex('aqCarLift', 256, 384, (g, r, w, h) => {
  // a parking tower's steel door: ribbed panels, the lane number, the warning band
  g.fillStyle = '#9ba3a6';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, y, w, 4);
    g.fillStyle = 'rgba(30,36,40,0.28)';
    g.fillRect(0, y + 12, w, 4);
  }
  speckle(g, r, w, h, 500, '#4a5054', 0.2);
  g.fillStyle = '#e0b23c';
  g.fillRect(0, h - 44, w, 44);
  g.fillStyle = '#26282a';
  for (let x = -40; x < w + 40; x += 44) (g.beginPath(), g.moveTo(x, h), g.lineTo(x + 22, h), g.lineTo(x + 48, h - 44), g.lineTo(x + 26, h - 44), g.fill());
  text(g, '입 고', w / 2, 74, 44, '#24323a', 900, 'center');
  text(g, '시동을 끄고 내리십시오', w / 2, 124, 19, '#24323a', 700, 'center');
}, false, { rough: 0.5, metal: 0.4, glow: 0.12 });
defineTex('aqNavy', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#2c3f58';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 5000, '#5b7593', 0.4, 1);
  g.strokeStyle = 'rgba(150,176,196,0.3)';
  g.lineWidth = 5;
  for (let k = -w; k < w * 2; k += 64) (g.beginPath(), g.moveTo(k, 0), g.lineTo(k + h, h), g.stroke());
}, true, { rough: 0.9 });
defineTex('aqLattice', 256, 256, (g, _r, w, h) => {
  g.fillStyle = '#e9dcc4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#9a7146';
  for (let k = 0; k < w; k += 64) (g.fillRect(k, 0, 12, h), g.fillRect(0, k, w, 12));
  g.fillStyle = 'rgba(60,38,18,0.35)';
  for (let k = 12; k < w; k += 64) (g.fillRect(k, 0, 4, h), g.fillRect(0, k, w, 4));
}, true, { glow: 0.3 });
defineTex('aqGate', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#b9bdbf';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 300, '#ffffff', 0.2);
  g.fillStyle = '#202428';
  g.fillRect(0, 0, w, 30);
  g.fillStyle = '#7fd0a0';
  g.fillRect(48, 8, 32, 12);
}, false, { rough: 0.35, metal: 0.5, glow: 0.2 });
defineTex('aqBooth', 256, 384, (g, r, w, h) => {
  // a photo booth's side: sample strips, the curtain
  g.fillStyle = '#e8c9c2';
  g.fillRect(0, 0, w, h);
  text(g, '네 컷 사진', w / 2, 36, 34, '#5a2f33', 900, 'center');
  for (let i = 0; i < 4; i++) {
    const x = 16 + i * 58;
    g.fillStyle = '#fbf8f0';
    g.fillRect(x, 68, 50, 190);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = rgb(...pick(r, INK));
      g.fillRect(x + 5, 74 + k * 44, 40, 38);
      g.fillStyle = '#edc7a6';
      g.beginPath();
      g.arc(x + 25, 94 + k * 44, 9, 0, 7);
      g.fill();
      g.fillStyle = '#33292a';
      g.beginPath();
      g.arc(x + 25, 90 + k * 44, 10, Math.PI, 0);
      g.fill();
    }
  }
  g.fillStyle = '#7c4a50';
  g.fillRect(0, 280, w, 104);
}, false, { glow: 0.35 });
defineTex('aqLounge', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#7d8b86';
  g.fillRect(0, 0, w, h);
  speckle(g, r, w, h, 2600, '#c4cec8', 0.35, 1);
  speckle(g, r, w, h, 2000, '#47524e', 0.35, 1);
}, true, { rough: 0.95 });
/** What the street sees of a shelf against the glass: a dark board with season posters. */
defineTex('aqBack', 256, 320, (g, r, w, h) => {
  g.fillStyle = '#4b463f';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,245,230' : '20,16,12'},${r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1);
  }
  const poster = (x: number, y: number, pw: number, ph: number, bg: string, a: string, b: string) => {
    g.fillStyle = bg;
    g.fillRect(x, y, pw, ph);
    // hills under a low sun
    g.fillStyle = a;
    g.beginPath();
    g.arc(x + pw * 0.62, y + ph * 0.4, pw * 0.2, 0, 7);
    g.fill();
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(x, y + ph * 0.72);
    for (let k = 0; k <= 8; k++) g.lineTo(x + (pw * k) / 8, y + ph * (0.62 + 0.09 * Math.sin(k * 1.3 + x)));
    g.lineTo(x + pw, y + ph);
    g.lineTo(x, y + ph);
    g.fill();
    g.fillStyle = 'rgba(250,244,232,0.9)';
    g.fillRect(x + pw * 0.1, y + ph * 0.84, pw * 0.55, ph * 0.035);
    g.fillRect(x + pw * 0.1, y + ph * 0.9, pw * 0.36, ph * 0.02);
  };
  poster(22, 40, 98, 150, '#a8a08c', '#c0843e', '#5a6a5c');
  poster(136, 40, 98, 150, '#6e7f88', '#e0d2ae', '#38505a');
  poster(22, 208, 212, 74, '#8c6250', '#dcc49a', '#523a38');
}, false, { rough: 0.7 });
defineTex('aqLeaf', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#33482b';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${44 + r() * 42},${66 + r() * 44},${34 + r() * 26},0.6)`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 8, 3, r() * 6.3, 0, 7);
    g.fill();
  }
}, true, { rough: 0.9 });

/** The mall's round yellow mark over its doors. */
defineTex('aqMark', 128, 128, (g, _r, w, h) => {
  g.fillStyle = '#e2b43e';
  g.fillRect(0, 0, w, h);
  text(g, 'AQ', w / 2, h / 2 + 3, 62, '#2c2620', 900, 'center');
}, false, { glow: 0.7 });
export const MALL_TEX = THREE.REVISION;

// ------------------------------------------------------------------ the trades' own things (render/aqgoods.ts)
/** Loaves' crust, darker on the ridges. */
defineTex('aqCrust', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#bd8142';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(${r() < 0.45 ? '118,66,26' : '232,184,112'},${0.1 + r() * 0.2})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 3 + r() * 9, 2 + r() * 3, r() * 3, 0, 7);
    g.fill();
  }
}, true, { rough: 0.75, glow: 0.2 });
defineTex('aqBasket', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#6b4a2b';
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 8; i++) {
      const k = 150 + r() * 40;
      g.fillStyle = rgb(k, k * 0.74, k * 0.46);
      g.fillRect(i * 16 + (j % 2 ? 8 : 0), j * 11 + 1, 14, 8);
    }
}, true, { rough: 0.95 });
defineTex('aqBarrel', 256, 128, (g, r, w, h) => {
  for (let i = 0; i < 16; i++) {
    const k = 96 + r() * 34;
    g.fillStyle = rgb(k, k * 0.66, k * 0.42);
    g.fillRect(i * 16, 0, 15, h);
    g.fillStyle = '#2f1f14';
    g.fillRect(i * 16 + 15, 0, 1, h);
  }
  for (const y of [0.1, 0.62]) {
    g.fillStyle = '#4b4d50';
    g.fillRect(0, h * y, w, h * 0.13);
  }
}, true, { rough: 0.7 });
/** Coloured glass and serum bottles, a label round the middle. */
defineTex('aqBottle', 128, 64, (g, r, w, h) => {
  const c = g.createLinearGradient(0, 0, w, 0);
  ['#3f5a48', '#7a4a2c', '#4a3a3e', '#8a9a8c', '#3f5a48'].forEach((k, i) => c.addColorStop(i / 4, k));
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#e9e1cf';
  g.fillRect(0, h * 0.42, w, h * 0.34);
  for (let x = 4; x < w; x += 18) {
    g.fillStyle = 'rgba(60,46,40,0.8)';
    g.fillRect(x, h * (0.5 + r() * 0.06), 11, 2);
    g.fillRect(x + 2, h * 0.64, 7, 1.5);
  }
}, true, { rough: 0.15, metal: 0.1 });
/** Comic covers, 8 x 8: a face or a scene, the title down one side. */
defineTex('aqComics', 512, 512, (g, r, w) => {
  const s = w / PACK_N;
  for (let j = 0; j < PACK_N; j++)
    for (let i = 0; i < PACK_N; i++) {
      const x = i * s, y = j * s, a = pick(r, INK), b = pick(r, INK), left = r() < 0.5;
      const sky = g.createLinearGradient(x, y, x, y + s);
      sky.addColorStop(0, rgb(...a));
      sky.addColorStop(1, '#f3ead6');
      g.fillStyle = sky;
      g.fillRect(x, y, s, s);
      g.save();
      g.beginPath();
      g.rect(x, y, s, s);
      g.clip();
      // hair, face, eyes, shoulders
      const cx = x + s * (left ? 0.58 : 0.42), cy = y + s * 0.5;
      g.fillStyle = rgb(...b);
      g.beginPath();
      g.arc(cx, cy, s * 0.27, 0, 7);
      g.fill();
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.moveTo(cx + s * (k - 2) * 0.12, cy - s * 0.12);
        g.lineTo(cx + s * (k - 2) * 0.17, cy - s * (0.32 + r() * 0.12));
        g.lineTo(cx + s * (k - 1.2) * 0.12, cy - s * 0.1);
        g.fill();
      }
      g.fillStyle = '#f0d3b6';
      g.beginPath();
      g.ellipse(cx, cy + s * 0.05, s * 0.17, s * 0.2, 0, 0, 7);
      g.fill();
      g.fillStyle = '#2c2624';
      for (const q of [-1, 1]) g.fillRect(cx + q * s * 0.08 - 2, cy + s * 0.03, 4, 6);
      g.fillStyle = rgb(...pick(r, INK));
      g.fillRect(cx - s * 0.26, cy + s * 0.3, s * 0.52, s * 0.3);
      g.restore();
      g.fillStyle = r() < 0.5 ? '#fbf4e2' : '#2a2628';
      const tx = left ? x + s * 0.05 : x + s * 0.8;
      for (let k = 0; k < 4; k++) g.fillRect(tx, y + s * (0.08 + k * 0.16), s * 0.13, s * 0.12);
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
});
/** Graphics cards, boards, coolers in their boxes. */
defineTex('aqParts', 512, 512, shelf([34, 36, 42], [74, 78, 86], 5, (g, r, x, b, room) => {
  const w = room * (0.6 + r() * 0.8), h = room * (0.55 + r() * 0.35), dark = r() < 0.65, c = pick(r, INK);
  g.fillStyle = dark ? '#1b1d22' : '#d9d9d6';
  g.fillRect(x, b - h, w, h);
  g.fillStyle = rgb(...c);
  g.fillRect(x, b - h, w, h * 0.12);
  // a fan or a chip on the front
  g.strokeStyle = rgb(...c);
  g.lineWidth = 2;
  for (let k = 0; k < (w > room ? 2 : 1); k++) {
    g.beginPath();
    g.arc(x + w * (w > room ? 0.3 + k * 0.4 : 0.5), b - h * 0.45, h * 0.22, 0, 7);
    g.stroke();
    g.beginPath();
    g.arc(x + w * (w > room ? 0.3 + k * 0.4 : 0.5), b - h * 0.45, h * 0.08, 0, 7);
    g.stroke();
  }
  g.fillStyle = dark ? '#e6e6e2' : '#2a2c30';
  g.fillRect(x + w * 0.1, b - h * 0.16, w * 0.5, h * 0.07);
  return w;
}), false, { glow: 0.25 });
defineTex('aqFan', 64, 64, (g, _r, w, h) => {
  g.fillStyle = '#0c0e12';
  g.fillRect(0, 0, w, h);
  const c = g.createLinearGradient(0, 0, w, h);
  c.addColorStop(0, '#6fd6d8');
  c.addColorStop(0.5, '#7d8ee0');
  c.addColorStop(1, '#d98ac0');
  g.strokeStyle = c;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.38, 0, 7);
  g.stroke();
  g.lineWidth = 4;
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    g.beginPath();
    g.moveTo(w / 2 + Math.cos(a) * 7, h / 2 + Math.sin(a) * 7);
    g.lineTo(w / 2 + Math.cos(a + 0.5) * 19, h / 2 + Math.sin(a + 0.5) * 19);
    g.stroke();
  }
}, false, { glow: 1 });
defineTex('aqKeys', 256, 88, (g, r, w, h) => {
  g.fillStyle = '#16181c';
  g.fillRect(0, 0, w, h);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `hsl(${180 + i * 9 + j * 6},42%,${54 + r() * 8}%)`;
      g.fillRect(4 + i * 15.6, 5 + j * 16, 13.6, 13.6);
      g.fillStyle = '#2a2d33';
      g.fillRect(5.5 + i * 15.6, 6 + j * 16, 10.6, 10.6);
    }
}, false, { glow: 0.8 });
/** A phone's or a game's picture, lit. */
defineTex('aqScreen', 128, 128, (g, r, w, h) => {
  const c = g.createLinearGradient(0, 0, w, h);
  c.addColorStop(0, '#3a4f7e');
  c.addColorStop(0.55, '#a87a94');
  c.addColorStop(1, '#e8c596');
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(24,26,44,0.75)';
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) g.lineTo(x, h * (0.62 + r() * 0.16));
  g.lineTo(w, h);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(w * 0.1, h * 0.1, w * 0.3, 7);
  g.fillRect(w * 0.1, h * 0.2, w * 0.18, 4);
}, false, { glow: 0.9 });
for (const [key, a, b] of [['aqClothA', [70, 88, 84], '40,52,50'], ['aqClothB', [214, 202, 178], '176,160,130'], ['aqClothC', [120, 126, 92], '84,90,62'], ['aqClothD', [156, 92, 78], '112,58,48']] as [string, C3, string][])
  defineTex(key, 128, 128, (g, r, w, h) => {
    g.fillStyle = rgb(...a);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? b : '255,250,240'},0.14)`;
      r() < 0.5 ? g.fillRect(r() * w, r() * h, 3, 1) : g.fillRect(r() * w, r() * h, 1, 3);
    }
    // folds
    for (let i = 0; i < 7; i++) {
      g.fillStyle = `rgba(${b},0.2)`;
      g.fillRect(r() * w, 0, 3 + r() * 6, h);
    }
  }, true, { rough: 0.95 });
for (const [key, a, b] of [['aqFurB', '#8f9aa0', '92,102,110'], ['aqFurC', '#e8dfd6', '196,178,164']])
  defineTex(key, 128, 128, (g, r, w, h) => {
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? b : '255,252,246'},0.25)`;
      g.fillRect(r() * w, r() * h, 1, 3 + r() * 3);
    }
  }, true, { rough: 0.98 });
/** Four cut-out characters of our own, 1 : 2 each. */
defineTex('aqStandee', 512, 256, (g, r, w, h) => {
  g.clearRect(0, 0, w, h);
  const s = w / 4;
  for (let i = 0; i < 4; i++) {
    const x = i * s + s / 2, hair = rgb(...INK[(i * 5 + 3) % INK.length]), coat = rgb(...INK[(i * 7 + 5) % INK.length]);
    const part = (c: string, o: number, f: () => void) => {
      g.lineJoin = 'round';
      g.fillStyle = g.strokeStyle = '#fbf7ee';
      g.lineWidth = o;
      g.beginPath();
      f();
      if (o) g.stroke();
      g.fillStyle = c;
      g.fill();
    };
    for (const o of [9, 0]) {
      part('#3a3438', o, () => (g.rect(x - 15, h * 0.68, 12, h * 0.29), g.rect(x + 3, h * 0.68, 12, h * 0.29)));
      part(coat, o, () => (g.moveTo(x - 17, h * 0.4), g.lineTo(x + 17, h * 0.4), g.lineTo(x + 27, h * 0.74), g.lineTo(x - 27, h * 0.74), g.closePath()));
      part('#f0cfb0', o, () => (g.rect(x - 32, h * 0.42, 15, 7), g.rect(x + 17, h * (0.42 - i * 0.03), 15, 7)));
      part(hair, o, () => g.ellipse(x, h * 0.24, 30, 35, 0, 0, 7));
      if (i % 2) part(hair, o, () => (g.ellipse(x - 31, h * 0.34, 9, 26, 0.2, 0, 7), g.ellipse(x + 31, h * 0.34, 9, 26, -0.2, 0, 7)));
    }
    part('#f3d6b9', 0, () => g.ellipse(x, h * 0.27, 21, 23, 0, 0, 7));
    g.fillStyle = hair;
    for (let k = -2; k <= 2; k++) (g.beginPath(), g.moveTo(x + k * 10 - 7, h * 0.16), g.lineTo(x + k * 10 + 7, h * 0.16), g.lineTo(x + k * 9, h * 0.25), g.fill());
    g.fillStyle = '#2d2a34';
    for (const q of [-1, 1]) (g.beginPath(), g.ellipse(x + q * 9, h * 0.285, 3.4, 5.4, 0, 0, 7), g.fill());
    g.fillStyle = '#c46a62';
    g.fillRect(x - 3, h * 0.33, 6, 2);
    g.fillStyle = 'rgba(255,250,236,0.85)';
    g.fillRect(x - 5, h * 0.4, 10, h * 0.32);
    void r;
  }
}, false, { alpha: true, side: THREE.DoubleSide, glow: 0.3 });
/** Stickers on the floor before a door, 2 x 2. */
defineTex('aqSticker', 256, 256, (g, r, w) => {
  g.clearRect(0, 0, w, w);
  const s = w / 2, words = [['신상품', '입고'], ['1+1', '행사'], ['포토존', '찍어요'], ['한정', '수량']], bg = ['#8c4a3c', '#355a58', '#4a4668', '#a07a36'];
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * s + s / 2, y = Math.floor(i / 2) * s + s / 2;
    g.fillStyle = bg[i];
    g.beginPath();
    g.arc(x, y, s * 0.46, 0, 7);
    g.fill();
    g.strokeStyle = '#f4ecd8';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, s * 0.4, 0, 7);
    g.stroke();
    text(g, words[i][0], x, y - 14, 28, '#f8f0dc', 900, 'center', s * 0.7);
    text(g, words[i][1], x, y + 18, 22, '#f8f0dc', 700, 'center', s * 0.7);
  }
  // scuffed by feet
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = 'rgba(226,220,206,0.16)';
    g.lineWidth = 1;
    const x = r() * w, y = r() * w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + r() * 16 - 8, y + r() * 16 - 8);
    g.stroke();
  }
}, false, { alpha: true, rough: 0.5 });
defineTex('aqPrice', 64, 45, (g, r, w, h) => {
  g.fillStyle = '#f7f2e4';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6a5a4a';
  g.fillRect(6, 7, 30 + r() * 14, 5);
  text(g, '3,900', w / 2, h * 0.64, 21, '#a03c30', 900, 'center', w - 8);
}, false, { glow: 0.25 });
defineTex('aqPriceRail', 512, 16, (g, r, w, h) => {
  g.fillStyle = '#e8e4da';
  g.fillRect(0, 0, w, h);
  for (let x = 6; x < w - 26; x += 30 + r() * 14) {
    g.fillStyle = r() < 0.25 ? '#e6c25a' : '#fffdf6';
    g.fillRect(x, 1, 24, h - 2);
    g.fillStyle = '#7a2f28';
    g.fillRect(x + 4, 6, 14, 4);
  }
});
defineTex('aqSale', 128, 80, (g, _r, w, h) => {
  g.fillStyle = '#a8402f';
  g.fillRect(0, 0, w, h);
  text(g, '균일가', w / 2, h * 0.28, 24, '#fbeed2', 700, 'center', w - 10);
  text(g, '5,000원', w / 2, h * 0.68, 32, '#fffaf0', 900, 'center', w - 10);
}, false, { glow: 0.3 });
defineTex('aqShutter', 64, 128, (g, r, w, h) => {
  for (let y = 0; y < h; y += 16) {
    const c = g.createLinearGradient(0, y, 0, y + 16);
    c.addColorStop(0, '#c4c6c4');
    c.addColorStop(0.7, '#8f9290');
    c.addColorStop(1, '#55585a');
    g.fillStyle = c;
    g.fillRect(0, y, w, 16);
  }
  speckle(g, r, w, h, 200, '#4a4a48', 0.12);
}, true, { rough: 0.5, metal: 0.35 });
/** A ceiling of timber slats, dark between. */
defineTex('aqSlat', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#1d1712';
  g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) {
    const k = 146 + r() * 26;
    g.fillStyle = rgb(k, k * 0.75, k * 0.53);
    g.fillRect(x + 4, 0, 22, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = 'rgba(80,50,26,0.2)';
      g.fillRect(x + 4 + r() * 21, 0, 1, h);
    }
  }
}, true, { rough: 0.8 });
/** Lamps: warm, rosy, cool. */
for (const [key, c] of [['aqWarm', '#ffd9a0'], ['aqRose', '#ffd6cc'], ['aqCool', '#cfe4f2']])
  defineTex(key, 32, 32, (g, _r, w, h) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(0, h * 0.4, w, h * 0.2);
  }, true, { glow: 1 });
