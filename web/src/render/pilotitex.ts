// Textures of the villas' piloti car parks (render/piloti.ts), painted on canvases when the GPU
// first uploads them (render/bmtex.ts lazyCanvasTexture): nothing of it on the first screen.
//
// After the street photographs of the villa alleys (서교·연남·아현, docs/implementation-plan.md
// (63) and (83)): concrete block or green-grey epoxy floors with white bay lines, rubber wheel
// stops with yellow strips, light painted soffits on the formwork's panel lines with LED panels,
// square columns clad in light granite or small white tile with yellow-black foam guards on
// their corners, a tiled dado on the inner walls, and the stair hall's aluminium glass door with
// the keypad, the mailbox bank, the meter cabinet and an extinguisher beside it. Nothing here is
// a photograph.
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';
import { rng } from './intex';

type G = CanvasRenderingContext2D;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function speckle(g: G, r: () => number, x: number, y: number, w: number, h: number, n: number, col: string, a: number, s = 2) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r() * a;
    g.fillRect(x + r() * w, y + r() * h, 1 + r() * s, 1 + r() * s);
  }
  g.globalAlpha = 1;
}
function blot(g: G, r: () => number, x: number, y: number, rad: number, col: string, a: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, col);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = a;
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y, rad, rad * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
}
function rgb(c: [number, number, number], k = 0) {
  return `rgb(${Math.round(c[0] + k)},${Math.round(c[1] + k)},${Math.round(c[2] + k)})`;
}

// ---- tiling surfaces (metres per repeat in PIL_TILE) ----------------------------------------

/** Concrete block pavers, 200 x 200 mm, ten a side over 2 m. */
function floorBlock(g: G, w: number, h: number) {
  const r = rng(831);
  const n = 10, s = w / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (r() - 0.5) * 22;
      g.fillStyle = rgb([128, 126, 121], k);
      g.fillRect(i * s, j * s, s, s);
      speckle(g, r, i * s, j * s, s, s, 40, r() < 0.5 ? '#3a3936' : '#d8d6cf', 0.25, 1.5);
      // chamfer: a light top edge, a dark bottom edge
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(i * s + 2, j * s + 2, s - 4, 2);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(i * s + 2, j * s + s - 4, s - 4, 2);
    }
  g.fillStyle = '#4a4844';
  for (let i = 0; i <= n; i++) {
    g.fillRect(i * s - 1.5, 0, 3, h);
    g.fillRect(0, i * s - 1.5, w, 3);
  }
  for (let i = 0; i < 7; i++) blot(g, r, r() * w, r() * h, 30 + r() * 70, '#1c1a17', 0.18 + r() * 0.2);
  speckle(g, r, 0, 0, w, h, 900, '#000', 0.1, 3);
}

/** Green-grey epoxy paint on concrete, worn through where the wheels turn. */
function floorEpoxy(g: G, w: number, h: number) {
  const r = rng(847);
  g.fillStyle = '#7a7e72';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) blot(g, r, r() * w, r() * h, 40 + r() * 90, r() < 0.5 ? '#868a7d' : '#6a6f64', 0.25);
  // worn to the concrete
  for (let i = 0; i < 8; i++) blot(g, r, r() * w, r() * h, 20 + r() * 50, '#8b8780', 0.25 + r() * 0.15);
  // scuffs and tyre marks
  g.strokeStyle = 'rgba(25,25,22,0.18)';
  for (let i = 0; i < 18; i++) {
    g.lineWidth = 3 + r() * 10;
    g.beginPath();
    const x = r() * w, y = r() * h;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (r() - 0.5) * 200, y + (r() - 0.5) * 60, x + (r() - 0.5) * 300, y + (r() - 0.5) * 120);
    g.stroke();
  }
  // hairline cracks
  g.strokeStyle = 'rgba(30,34,31,0.5)';
  g.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    let x = r() * w, y = r() * h;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 8; k++) g.lineTo((x += (r() - 0.5) * 40), (y += (r() - 0.2) * 30));
    g.stroke();
  }
  for (let i = 0; i < 4; i++) blot(g, r, r() * w, r() * h, 30 + r() * 60, '#1d211e', 0.14);
  speckle(g, r, 0, 0, w, h, 1500, '#000', 0.08, 2);
  speckle(g, r, 0, 0, w, h, 600, '#fff', 0.06, 2);
}

/** Painted concrete soffit on the panel lines of the formwork (600 x 1200 mm), water stains. */
function soffit(g: G, w: number, h: number) {
  const r = rng(853);
  g.fillStyle = '#d4d2cb';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) blot(g, r, r() * w, r() * h, 60 + r() * 120, r() < 0.5 ? '#c8c6be' : '#dddbd4', 0.14);
  // panel joints: 2.4 m over the tile, panels 0.6 x 1.2 m
  const px = w / 4, py = h / 2;
  g.fillStyle = 'rgba(80,78,72,0.35)';
  for (let i = 0; i <= 4; i++) g.fillRect(i * px - 1, 0, 2, h);
  for (let j = 0; j <= 2; j++) g.fillRect(0, j * py - 1, w, 2);
  // form-tie holes
  g.fillStyle = 'rgba(70,68,62,0.5)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (const [a, b] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
    g.beginPath();
    g.arc(i * px + a * px, j * py + b * py, 3, 0, Math.PI * 2);
    g.fill();
  }
  // leaks: brownish tide marks along a joint
  for (let i = 0; i < 2; i++) blot(g, r, Math.floor(r() * 4) * px, r() * h, 25 + r() * 40, '#9a8a6a', 0.15);
  speckle(g, r, 0, 0, w, h, 700, '#555', 0.12, 2);
}

/** Inner wall: tiled dado to 1.05 m (200 x 200 mm beige tile), cream render over it, a black
 * skirting; v runs over the 2.45 m storey. */
function wall(g: G, w: number, h: number) {
  const r = rng(859);
  const mpp = 2.45 / h;
  const dado = h - 1.05 / mpp;
  g.fillStyle = '#cfc7b4';
  g.fillRect(0, 0, w, dado);
  for (let i = 0; i < 20; i++) blot(g, r, r() * w, r() * dado, 30 + r() * 60, r() < 0.5 ? '#bdb5a2' : '#d8d1bf', 0.35);
  // grime running down
  for (let i = 0; i < 10; i++) {
    const x = r() * w;
    const gr = g.createLinearGradient(0, 0, 0, dado);
    gr.addColorStop(0, 'rgba(90,82,66,0.0)');
    gr.addColorStop(1, 'rgba(90,82,66,0.25)');
    g.fillStyle = gr;
    g.fillRect(x, dado * (0.2 + r() * 0.5), 2 + r() * 6, dado);
  }
  const ts = 0.2 / mpp;
  for (let y = dado; y < h; y += ts)
    for (let x = 0; x < w; x += ts) {
      g.fillStyle = rgb([186, 176, 156], (r() - 0.5) * 14);
      g.fillRect(x, y, ts, ts);
    }
  g.fillStyle = '#7d766a';
  for (let y = dado; y < h; y += ts) g.fillRect(0, y - 1, w, 2);
  for (let x = 0; x < w; x += ts) g.fillRect(x - 1, dado, 2, h - dado);
  g.fillStyle = '#5a5248';
  g.fillRect(0, dado - 4, w, 6); // tile cap
  g.fillStyle = '#26241f';
  g.fillRect(0, h - 0.1 / mpp, w, 0.1 / mpp); // skirting
  speckle(g, r, 0, 0, w, h, 700, '#000', 0.08, 2);
}

/** Column cladding, two kinds side by side: light grey granite slabs (left half) and small white
 * mosaic tile (right half); v runs over the 2.45 m storey. */
function column(g: G, w: number, h: number) {
  const r = rng(863);
  const hw = w / 2;
  const mpp = 2.45 / h;
  // granite
  g.fillStyle = '#b4b6b8';
  g.fillRect(0, 0, hw, h);
  speckle(g, r, 0, 0, hw, h, 9000, '#3e4044', 0.55, 1.5);
  speckle(g, r, 0, 0, hw, h, 5000, '#f2f2f0', 0.5, 1.5);
  speckle(g, r, 0, 0, hw, h, 600, '#7a6a5e', 0.35, 2.5);
  g.fillStyle = 'rgba(40,40,40,0.55)';
  for (let y = h; y > 0; y -= 0.6 / mpp) g.fillRect(0, y - 1.5, hw, 3);
  g.fillRect(hw / 2 - 1, 0, 2, h);
  // white mosaic 50 mm
  const ts = 0.05 / mpp;
  for (let y = 0; y < h; y += ts)
    for (let x = hw; x < w; x += ts) {
      g.fillStyle = rgb([226, 226, 220], (r() - 0.5) * 16);
      g.fillRect(x, y, ts, ts);
    }
  g.fillStyle = '#a3a39c';
  for (let y = 0; y < h; y += ts) g.fillRect(hw, y - 0.75, hw, 1.5);
  for (let x = hw; x < w; x += ts) g.fillRect(x - 0.75, 0, 1.5, h);
  // scuffs at bumper height and grime at the foot on both
  for (let i = 0; i < 6; i++) blot(g, r, r() * w, h - (0.35 + r() * 0.4) / mpp, 10 + r() * 30, '#3a3a38', 0.3);
  const gr = g.createLinearGradient(0, h - 0.3 / mpp, 0, h);
  gr.addColorStop(0, 'rgba(40,36,30,0)');
  gr.addColorStop(1, 'rgba(40,36,30,0.45)');
  g.fillStyle = gr;
  g.fillRect(0, h - 0.3 / mpp, w, 0.3 / mpp);
}

// ---- the atlas: lines, wheel stops, guards, pipe, the stair hall front, a sign -------------
/** Regions of the atlas (u0, v0, u1, v1; v from the top of the canvas). */
export const PIL_ATLAS = {
  LINE: [0, 0, 64, 512],
  STOP: [64, 0, 320, 64],
  GUARD: [64, 64, 192, 320],
  PIPE: [192, 64, 256, 320],
  CORE: [256, 0, 1024, 672],
  SIGN: [0, 704, 384, 864],
  YLINE: [0, 512, 64, 704],
} as const;
const AW = 1024;

function atlas(g: G, w: number, h: number) {
  const r = rng(877);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, w, h);
  // white bay line, chipped edges and tyre grime
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.LINE;
    g.fillStyle = '#e9e8e1';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,0)';
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() < 0.5 ? '#77756f' : '#6c8277';
      g.globalAlpha = 0.5 + r() * 0.5;
      g.fillRect(x0 + (r() < 0.5 ? 0 : x1 - x0 - 6) + r() * 6 - 3, y0 + r() * (y1 - y0), 3 + r() * 6, 2 + r() * 6);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 10; i++) blot(g, r, x0 + 32, y0 + r() * (y1 - y0), 18 + r() * 30, '#3c3a36', 0.25);
  }
  // yellow line (the no-parking hatch at the door)
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.YLINE;
    g.fillStyle = '#d6a83a';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    speckle(g, r, x0, y0, x1 - x0, y1 - y0, 200, '#6d6a62', 0.6, 4);
  }
  // wheel stop: dark rubber with two yellow reflective strips, end caps
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.STOP;
    g.fillStyle = '#2b2b2c';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    speckle(g, r, x0, y0, x1 - x0, y1 - y0, 500, '#555', 0.4, 2);
    g.fillStyle = '#d9a62e';
    const sw = (x1 - x0) * 0.16;
    for (const f of [0.22, 0.62]) g.fillRect(x0 + (x1 - x0) * f, y0 + 4, sw, y1 - y0 - 8);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x0, y1 - 8, x1 - x0, 8);
  }
  // foam corner guard: yellow-black chevrons
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.GUARD;
    g.save();
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    g.fillStyle = '#1d1d1e';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#d9ab2c';
    for (let k = -8; k < 16; k++) {
      g.beginPath();
      const y = y0 + k * 32;
      g.moveTo(x0, y);
      g.lineTo(x1, y + 40);
      g.lineTo(x1, y + 56);
      g.lineTo(x0, y + 16);
      g.fill();
    }
    speckle(g, r, x0, y0, x1 - x0, y1 - y0, 300, '#000', 0.35, 3);
    g.restore();
  }
  // grey PVC pipe with a socket joint
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.PIPE;
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, '#7f8284');
    gr.addColorStop(0.45, '#b9bcbd');
    gr.addColorStop(1, '#6d7072');
    g.fillStyle = gr;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x0, y0 + 120, x1 - x0, 6);
    g.fillRect(x0, y0 + 150, x1 - x0, 3);
  }
  // the stair hall's front: 2.8 m x 2.45 m
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.CORE;
    const W = x1 - x0, H = y1 - y0, m = W / 2.8;
    const X = (u: number) => x0 + u * m, Y = (v: number) => y1 - v * m;
    // render over a granite dado
    g.fillStyle = '#d3ccba';
    g.fillRect(x0, y0, W, H);
    for (let i = 0; i < 20; i++) blot(g, r, X(r() * 2.8), Y(1.2 + r() * 1.2), 20 + r() * 40, '#c2baa6', 0.35);
    g.fillStyle = '#9c9ea0';
    g.fillRect(x0, Y(1.0), W, 1.0 * m);
    speckle(g, r, x0, Y(1.0), W, 1.0 * m, 4000, '#3e4044', 0.5, 1.5);
    speckle(g, r, x0, Y(1.0), W, 1.0 * m, 2500, '#eeeeec', 0.4, 1.5);
    g.fillStyle = 'rgba(40,40,40,0.5)';
    for (let u = 0; u < 2.8; u += 0.6) g.fillRect(X(u) - 1, Y(1.0), 2, 1.0 * m);
    g.fillRect(x0, Y(1.0) - 2, W, 3);
    // the door: an aluminium frame round the opening (the glass is the lit atlas'), 1.1 x 2.1 m
    g.fillStyle = '#a7abae';
    g.fillRect(X(0.35), Y(2.18), 1.26 * m, 2.18 * m);
    g.fillStyle = '#5d6164';
    g.fillRect(X(0.42), Y(2.1), 1.12 * m, 2.1 * m);
    // the keypad on the door's right
    g.fillStyle = '#2a2c30';
    g.fillRect(X(1.72), Y(1.42), 0.14 * m, 0.22 * m);
    g.fillStyle = '#8fd0e0';
    g.fillRect(X(1.745), Y(1.39), 0.09 * m, 0.05 * m);
    g.fillStyle = '#9da2a6';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(X(1.745 + j * 0.03), Y(1.31 - i * 0.03), 0.02 * m, 0.02 * m);
    // the mailbox bank: 4 x 3 silver boxes
    const mx = 1.95, my = 0.95, bw = 0.22, bh = 0.18;
    g.fillStyle = '#8d9194';
    g.fillRect(X(mx - 0.03), Y(my + 4 * bh + 0.03), (3 * bw + 0.06) * m, (4 * bh + 0.06) * m);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) {
        g.fillStyle = rgb([190, 194, 197], (r() - 0.5) * 10);
        g.fillRect(X(mx + i * bw) + 2, Y(my + (j + 1) * bh) + 2, bw * m - 4, bh * m - 4);
        g.fillStyle = '#3b3e40';
        g.fillRect(X(mx + i * bw + 0.04), Y(my + (j + 1) * bh - 0.03), 0.14 * m, 0.012 * m);
        g.fillStyle = '#f1f0ea';
        g.fillRect(X(mx + i * bw + 0.06), Y(my + (j + 1) * bh - 0.1), 0.08 * m, 0.03 * m);
      }
    // the meter cabinet under it
    g.fillStyle = '#7f8486';
    g.fillRect(X(2.0), Y(0.82), 0.6 * m, 0.62 * m);
    g.fillStyle = '#5f6466';
    g.fillRect(X(2.29), Y(0.8), 0.02 * m, 0.58 * m);
    g.fillStyle = '#2a2a2a';
    g.fillRect(X(2.22), Y(0.55), 0.04 * m, 0.08 * m);
    // the extinguisher on the left: red body, black hose, label
    g.fillStyle = '#a3221f';
    g.fillRect(X(0.1), Y(0.62), 0.16 * m, 0.5 * m);
    g.fillStyle = '#e8e2d2';
    g.fillRect(X(0.12), Y(0.45), 0.12 * m, 0.14 * m);
    g.fillStyle = '#151515';
    g.fillRect(X(0.13), Y(0.7), 0.1 * m, 0.08 * m);
    // notices: the CCTV sticker and the residents' notice
    g.fillStyle = '#f2c33c';
    g.fillRect(X(1.72), Y(1.95), 0.3 * m, 0.16 * m);
    g.fillStyle = '#1b1b1b';
    g.font = `800 ${Math.round(0.06 * m)}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('CCTV 녹화중', X(1.87), Y(1.87));
    g.fillStyle = '#f4f3ee';
    g.fillRect(X(2.1), Y(2.05), 0.42 * m, 0.32 * m);
    g.fillStyle = '#2a2a2a';
    g.font = `700 ${Math.round(0.035 * m)}px ${FONT}`;
    g.fillText('알 림', X(2.31), Y(2.0));
    g.fillRect(X(2.14), Y(1.94), 0.34 * m, 0.006 * m);
    for (let i = 0; i < 5; i++) g.fillRect(X(2.14), Y(1.9 - i * 0.035), (0.2 + r() * 0.14) * m, 0.01 * m);
    // the CCTV dome over the door
    g.fillStyle = '#e9e9e6';
    g.beginPath();
    g.arc(X(1.0), Y(2.34), 0.06 * m, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#222';
    g.beginPath();
    g.arc(X(1.0), Y(2.33), 0.025 * m, 0, Math.PI * 2);
    g.fill();
    speckle(g, r, x0, y0, W, H, 1500, '#000', 0.08, 2);
  }
  // a sign for the column by the entrance: '외부차량 주차금지'
  {
    const [x0, y0, x1, y1] = PIL_ATLAS.SIGN;
    g.fillStyle = '#f5f4ef';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#b3261e';
    g.fillRect(x0, y0, x1 - x0, 40);
    g.fillStyle = '#fff';
    g.font = `800 28px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('알 림', (x0 + x1) / 2, y0 + 21);
    g.fillStyle = '#1c1c1c';
    g.font = `800 34px ${FONT}`;
    g.fillText('외부차량 주차금지', (x0 + x1) / 2, y0 + 80);
    g.font = `600 20px ${FONT}`;
    g.fillText('입주민 전용 주차장입니다', (x0 + x1) / 2, y0 + 126);
    g.strokeStyle = '#999';
    g.lineWidth = 3;
    g.strokeRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
  }
}

// ---- the lit atlas: the LED panel and the stair hall's door glass ---------------------------
export const PIL_LIT = {
  LED: [0, 0, 256, 256],
  DOOR: [256, 0, 512, 256],
} as const;
function lit(g: G) {
  const r = rng(887);
  {
    const [x0, y0, x1, y1] = PIL_LIT.LED;
    g.fillStyle = '#9a9a96';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const gr = g.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 10, (x0 + x1) / 2, (y0 + y1) / 2, 150);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, '#e6eaee');
    g.fillStyle = gr;
    g.fillRect(x0 + 12, y0 + 12, x1 - x0 - 24, y1 - y0 - 24);
  }
  {
    // two glass leaves in the frame, the stair hall lit behind: a light floor, the first
    // flight of steps going up on the right, the hall's ceiling lamp
    const [x0, y0, x1, y1] = PIL_LIT.DOOR;
    const W = x1 - x0, H = y1 - y0;
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, '#d9d3c4');
    gr.addColorStop(0.55, '#c9c0ab');
    gr.addColorStop(1, '#a99f8a');
    g.fillStyle = gr;
    g.fillRect(x0, y0, W, H);
    g.fillStyle = '#8e8574';
    for (let i = 0; i < 6; i++) g.fillRect(x0 + W * 0.58 + i * 8, y0 + H * (0.55 - i * 0.06), W * 0.4, 5);
    g.fillStyle = '#fffbea';
    g.fillRect(x0 + W * 0.35, y0 + 6, W * 0.3, 6);
    // reflections across the glass
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.beginPath();
    g.moveTo(x0, y0 + H * 0.2);
    g.lineTo(x0 + W * 0.3, y0);
    g.lineTo(x0 + W * 0.45, y0);
    g.lineTo(x0, y0 + H * 0.4);
    g.fill();
    // the mullion between the leaves and the pull handles
    g.fillStyle = '#6a6e71';
    g.fillRect(x0 + W / 2 - 3, y0, 6, H);
    g.fillStyle = '#c8ccce';
    g.fillRect(x0 + W / 2 - 14, y0 + H * 0.4, 4, H * 0.22);
    g.fillRect(x0 + W / 2 + 10, y0 + H * 0.4, 4, H * 0.22);
    speckle(g, r, x0, y0, W, H, 200, '#000', 0.08, 2);
  }
}

/** Metres per repeat of the tiling textures (u, v). */
export const PIL_TILE = { floorB: [2, 2], floorE: [2, 2], soffit: [2.4, 2.4], wall: [2, 2.45], col: [0.9, 2.45] } as const;

export type PilMatKey = 'floorB' | 'floorE' | 'soffit' | 'wall' | 'col' | 'atlas' | 'lit';

let mats: Record<PilMatKey, THREE.MeshStandardMaterial> | null = null;

/**
 * The car park's materials: one plain textured MeshStandardMaterial each, lit a little by their
 * own texture (the same parameters as the shop interiors', render/intex.ts mat: one program for
 * all of them).
 */
export function pilotiMaterials() {
  if (mats) return mats;
  const repeat = (t: THREE.Texture) => ((t.wrapS = t.wrapT = THREE.RepeatWrapping), t);
  const mk = (map: THREE.Texture, rough: number, glow: number) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0.02, emissive: new THREE.Color(0xffffff), emissiveMap: map, emissiveIntensity: glow });
    return m;
  };
  mats = {
    floorB: mk(repeat(lazyCanvasTexture(512, 512, (g) => floorBlock(g, 512, 512))), 0.9, 0.1),
    floorE: mk(repeat(lazyCanvasTexture(512, 512, (g) => floorEpoxy(g, 512, 512))), 0.55, 0.1),
    soffit: mk(repeat(lazyCanvasTexture(512, 512, (g) => soffit(g, 512, 512))), 0.95, 0.1),
    wall: mk(repeat(lazyCanvasTexture(512, 640, (g) => wall(g, 512, 640))), 0.9, 0.1),
    col: mk(repeat(lazyCanvasTexture(512, 1024, (g) => column(g, 512, 1024))), 0.6, 0.1),
    atlas: mk(lazyCanvasTexture(AW, AW, (g) => atlas(g, AW, AW)), 0.7, 0.1),
    lit: mk(lazyCanvasTexture(512, 256, (g) => lit(g)), 0.3, 0.6),
  };
  // (the floor drawn over the ground under the building)
  for (const k of ['floorB', 'floorE', 'atlas'] as const) {
    mats[k].polygonOffset = true;
    mats[k].polygonOffsetFactor = -1;
    mats[k].polygonOffsetUnits = -2;
  }
  return mats;
}

/** Lamps and the room's own glow by the hour (0 day .. 1 night). */
export function setPilotiNight(night: number) {
  if (!mats) return;
  // (night: the panels light the room, but nothing lights the cars in it: kept low so the floor
  // does not outshine them, and the exposure of the dark street does not blow it out)
  const base = 0.07 + 0.11 * night;
  for (const k of ['floorB', 'floorE', 'soffit', 'wall', 'col', 'atlas'] as const) mats[k].emissiveIntensity = base;
  mats.lit.emissiveIntensity = 0.5 + 1.2 * night;
}

/** Atlas region to uv (u0, v0, u1, v1 with v up, three.js flipY). */
export function atlasUV(reg: readonly [number, number, number, number], size = AW, height = AW): [number, number, number, number] {
  return [reg[0] / size, 1 - reg[3] / height, reg[2] / size, 1 - reg[1] / height];
}
