// Procedural textures of the hillside pilot (render/hillside.ts): every one painted on a canvas the
// first time it is drawn (bmtex.ts lazyCanvasTexture), nothing downloaded. Colours were chosen by
// eye against street photographs of the hill lanes of 북아현동·충현동 (looked at only).
//   brick      red-brown brick of the low retaining walls and plinths, running bond, grey joints
//   rubble     막돌 쌓기: rounded grey-brown field stones in dark mortar (walls 1.5-3 m)
//   block      격자블록: a grid of cast concrete frames with soil and dead grass in them (taller walls)
//   plaster    whitewashed render with drips and stains, and an original mural painted on it
//              (hearts, dots, leaves and small houses in soft colours, laid out by a seed)
//   yard       a house's cement yard: grey, trowel marks, cracks, damp stains
//   tread      the stair walks' wooden decking: brown boards with a slight red cast, gaps, wear
//   setts      the steep lanes' stone blocks (회색 돌블록): grey-beige granite in running bond
//   hump       speed humps: yellow and black bands, worn
//   iron       the railings' black paint over rust
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

const rgb = (r: number, g: number, b: number) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;

/** Grain: n small dots of +-a around the current pixels. */
function grain(g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * 2 * a;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
}

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const t = lazyCanvasTexture(w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** 6 m x 3 m of ivy hanging over a wall from its top: thick at the coping, strands of uneven length
 * below, the wall bare between them (stone walls by a city road in Seoul, a photograph VSM sent). */
function ivy(g: CanvasRenderingContext2D) {
  const W = 1024, H = 512, r = rng(71);
  g.clearRect(0, 0, W, H);
  const far: number[] = [];
  let a = 0.4;
  for (let x = 0; x < 64; x++) far.push((a = Math.max(0.06, Math.min(1, a + (r() - 0.5) * 0.34))));
  for (let x = 58; x < 64; x++) far[x] += ((far[0] - far[x]) * (x - 57)) / 6;
  const leaf = (x: number, y: number, z: number) => {
    const k = r();
    g.fillStyle = k < 0.05 ? rgb(142, 70, 42) : k < 0.13 ? rgb(150, 118, 52) : k < 0.6 ? rgb(52 + r() * 18, 76 + r() * 22, 36) : rgb(34 + r() * 14, 54 + r() * 16, 28);
    g.save();
    g.translate(x, y);
    g.rotate(r() * 6.3);
    g.beginPath();
    g.moveTo(0, -z);
    g.lineTo(z * 0.9, -z * 0.2);
    g.lineTo(z * 0.5, z * 0.8);
    g.lineTo(-z * 0.5, z * 0.8);
    g.lineTo(-z * 0.9, -z * 0.2);
    g.fill();
    g.restore();
  };
  g.strokeStyle = 'rgb(58,46,32)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 120; i++) {
    let x = r() * W, y = 0;
    const end = far[Math.floor((x / W) * 64) % 64] * H * (0.6 + r() * 0.5);
    g.beginPath();
    g.moveTo(x, y);
    while (y < end) g.lineTo((x += (r() - 0.5) * 9), (y += 10));
    g.stroke();
    for (let q = 0; q < end; q += 5) leaf(x + (r() - 0.5) * 16, q, 3 + r() * 5);
  }
  for (let i = 0; i < 9000; i++) {
    const x = r() * W, f = far[Math.floor((x / W) * 64) % 64], y = Math.pow(r(), 1.6) * f * H;
    leaf(x, y, 3 + r() * 5.5);
  }
}

/** 1 m x 0.5 m of brick (23 x 7.5 cm with 1 cm joints). */
function brick(g: CanvasRenderingContext2D) {
  const W = 256, H = 128, r = rng(11);
  g.fillStyle = '#8d8a84';
  g.fillRect(0, 0, W, H);
  const bw = 0.24 * W, bh = 0.085 * 2 * H;
  for (let row = 0; row * bh < H + 1; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < W + bw; x += bw) {
      const k = 0.75 + r() * 0.35;
      const burnt = r() < 0.12;
      const [cr, cg, cb] = burnt ? [78, 42, 34] : [138 * k, 66 * k, 48 * k];
      g.fillStyle = rgb(cr, cg, cb);
      g.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  grain(g, W, H, r, 2500, 0.08);
  // efflorescence low on the wall
  const lg = g.createLinearGradient(0, H, 0, H * 0.4);
  lg.addColorStop(0, 'rgba(225,220,205,0.22)');
  lg.addColorStop(1, 'rgba(225,220,205,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, W, H);
}

/** 1.5 m square of field stones. */
function rubble(g: CanvasRenderingContext2D) {
  const W = 256, r = rng(23);
  g.fillStyle = '#3e3b36';
  g.fillRect(0, 0, W, W);
  // stones on a jittered grid, drawn as rounded blobs that wrap at the edges
  const n = 7;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5 + (r() - 0.5) * 0.5) / n) * W, cy = ((j + 0.5 + (r() - 0.5) * 0.4) / n) * W;
      const rx = (W / n) * (0.42 + r() * 0.12), ry = (W / n) * (0.34 + r() * 0.12);
      const k = 0.8 + r() * 0.35, warm = r() * 18;
      for (const dx of [-W, 0, W])
        for (const dy of [-W, 0, W]) {
          g.fillStyle = rgb(118 * k + warm, 112 * k + warm * 0.5, 100 * k);
          g.beginPath();
          g.ellipse(cx + dx, cy + dy, rx, ry, r() * 0.6 - 0.3, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.08)';
          g.beginPath();
          g.ellipse(cx + dx - rx * 0.2, cy + dy - ry * 0.25, rx * 0.6, ry * 0.45, 0, 0, Math.PI * 2);
          g.fill();
        }
    }
  grain(g, W, W, r, 3000, 0.1);
}

/** 2 m square of grid block: 4 cells of concrete frame with soil and dry grass. */
function block(g: CanvasRenderingContext2D) {
  const W = 256, r = rng(37);
  g.fillStyle = '#a7a49c';
  g.fillRect(0, 0, W, W);
  const c = W / 2, f = 14;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      g.fillStyle = rgb(92 + r() * 12, 80 + r() * 10, 62);
      g.fillRect(i * c + f, j * c + f, c - 2 * f, c - 2 * f);
      for (let k = 0; k < 160; k++) {
        g.strokeStyle = rgb(150 + r() * 40, 135 + r() * 30, 80 + r() * 20);
        g.lineWidth = 1;
        const x = i * c + f + r() * (c - 2 * f), y = j * c + f + r() * (c - 2 * f);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 8, y - 4 - r() * 8);
        g.stroke();
      }
    }
  // stains running down the frames
  for (let k = 0; k < 30; k++) {
    g.fillStyle = `rgba(60,58,50,${0.05 + r() * 0.08})`;
    g.fillRect(r() * W, r() * W, 2 + r() * 4, 10 + r() * 40);
  }
  grain(g, W, W, r, 2500, 0.08);
}

/** Mural colours: soft, chalky (no saturated primaries). */
const MURAL = ['#d9707f', '#e6a0a8', '#7fb3a6', '#e3c07a', '#8fa8d0', '#b78fc0', '#f0d8c8', '#9cc48a'];

function heart(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath();
  g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.9, y - s * 0.25, x - s * 0.35, y - s * 0.95, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.35, y - s * 0.95, x + s * 0.9, y - s * 0.25, x, y + s * 0.35);
  g.fill();
}

/** 8 m x 2 m of whitewashed wall with a mural (u along the wall, v up from 0 at the foot). */
function plaster(g: CanvasRenderingContext2D) {
  const W = 1024, H = 256, r = rng(53);
  g.fillStyle = '#e9e7e0';
  g.fillRect(0, 0, W, H);
  grain(g, W, H, r, 9000, 0.05);
  // a band of grime at the foot, drips from the top
  const lg = g.createLinearGradient(0, H, 0, H * 0.7);
  lg.addColorStop(0, 'rgba(90,85,75,0.35)');
  lg.addColorStop(1, 'rgba(90,85,75,0)');
  g.fillStyle = lg;
  g.fillRect(0, 0, W, H);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = `rgba(110,105,95,${0.04 + r() * 0.08})`;
    g.fillRect(r() * W, 0, 1 + r() * 3, 8 + r() * 60);
  }
  // the mural: a band of motifs at chest height, laid out by the seed (no copy of a real one)
  g.globalAlpha = 0.92;
  let x = 30;
  while (x < W - 40) {
    const kind = r();
    const col = MURAL[Math.floor(r() * MURAL.length)];
    g.fillStyle = col;
    const y = H * (0.35 + r() * 0.3);
    if (kind < 0.42) {
      const s = 22 + r() * 40;
      heart(g, x, y, s);
      if (r() < 0.4) {
        g.fillStyle = MURAL[Math.floor(r() * MURAL.length)];
        heart(g, x + s * 0.9, y - s * 0.5, s * 0.45);
      }
      x += s * 1.6 + r() * 40;
    } else if (kind < 0.62) {
      // dots
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.arc(x + r() * 60, y + (r() - 0.5) * 70, 4 + r() * 9, 0, Math.PI * 2);
        g.fill();
      }
      x += 80;
    } else if (kind < 0.82) {
      // a stem with leaves
      g.strokeStyle = '#6f9a68';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, H * 0.85);
      g.quadraticCurveTo(x + 15, y + 20, x + 5, y - 30);
      g.stroke();
      g.fillStyle = '#86b07a';
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.ellipse(x + 5 + (k % 2 ? 12 : -12), y + k * 18 - 20, 11, 5, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = col;
      g.beginPath();
      g.arc(x + 5, y - 36, 12, 0, Math.PI * 2);
      g.fill();
      x += 70;
    } else {
      // a little house
      const s = 50 + r() * 25;
      g.fillRect(x, y - s * 0.2, s, s * 0.7);
      g.fillStyle = MURAL[Math.floor(r() * MURAL.length)];
      g.beginPath();
      g.moveTo(x - 6, y - s * 0.2);
      g.lineTo(x + s / 2, y - s * 0.75);
      g.lineTo(x + s + 6, y - s * 0.2);
      g.fill();
      g.fillStyle = '#f5f2ea';
      g.fillRect(x + s * 0.2, y, s * 0.22, s * 0.22);
      x += s + 50;
    }
  }
  g.globalAlpha = 1;
  // chalky wear over the paint
  grain(g, W, H, r, 5000, 0.07);
}

/** 3 m square of cement yard. */
function yard(g: CanvasRenderingContext2D) {
  const W = 256, r = rng(71);
  g.fillStyle = '#9c9a94';
  g.fillRect(0, 0, W, W);
  for (let k = 0; k < 18; k++) {
    const rg = g.createRadialGradient(r() * W, r() * W, 0, r() * W, r() * W, 20 + r() * 60);
    rg.addColorStop(0, `rgba(70,68,62,${0.08 + r() * 0.1})`);
    rg.addColorStop(1, 'rgba(70,68,62,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, W);
  }
  grain(g, W, W, r, 6000, 0.07);
  g.strokeStyle = 'rgba(50,48,44,0.55)';
  for (let k = 0; k < 5; k++) {
    g.lineWidth = 1;
    g.beginPath();
    let x = r() * W, y = r() * W;
    g.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (r() - 0.5) * 30;
      y += (r() - 0.3) * 20;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}

/** 1 m square of the stair walks' wooden decking: brown boards with a slight red cast (about 15 %
 *  red over a plain wood brown, per the user's look at the real walks), laid across the walk (grain
 *  along u), 14 cm boards with dark gaps, screw heads and foot wear down the middle. */
function tread(g: CanvasRenderingContext2D) {
  const W = 256, r = rng(89);
  g.fillStyle = '#2a1a14';
  g.fillRect(0, 0, W, W);
  const bh = W / 7;
  for (let b = 0; b < 7; b++) {
    const y0 = Math.round(b * bh), y1 = Math.round((b + 1) * bh) - 3;
    const k = 0.86 + r() * 0.22;
    g.fillStyle = rgb(122 * k, 82 * k, 62 * k);
    g.fillRect(0, y0, W, y1 - y0);
    // grain: long thin streaks along the board, a few knots
    for (let s = 0; s < 26; s++) {
      const y = y0 + r() * (y1 - y0), d = r() < 0.5;
      g.strokeStyle = d ? `rgba(58,32,22,${0.1 + r() * 0.18})` : `rgba(176,128,98,${0.06 + r() * 0.1})`;
      g.lineWidth = 0.6 + r() * 1.2;
      g.beginPath();
      let x = -10, yy = y;
      g.moveTo(x, yy);
      while (x < W + 10) {
        x += 12 + r() * 20;
        yy += (r() - 0.5) * 1.4;
        g.lineTo(x, Math.min(y1, Math.max(y0, yy)));
      }
      g.stroke();
    }
    if (r() < 0.5) {
      const kx = r() * W, ky = y0 + (y1 - y0) * (0.3 + r() * 0.4);
      g.fillStyle = 'rgba(52,28,18,0.55)';
      g.beginPath();
      g.ellipse(kx, ky, 3 + r() * 4, 1.5 + r() * 1.5, 0, 0, Math.PI * 2);
      g.fill();
    }
    // a lighter top edge and a shadowed lower edge on each board
    g.fillStyle = 'rgba(255,225,200,0.07)';
    g.fillRect(0, y0, W, 2);
    g.fillStyle = 'rgba(20,8,4,0.25)';
    g.fillRect(0, y1 - 2, W, 2);
    // two screw heads near each end of the board
    for (const sx of [14, W - 14]) {
      g.fillStyle = 'rgba(40,36,34,0.8)';
      g.beginPath();
      g.arc(sx + (r() - 0.5) * 3, (y0 + y1) / 2, 1.6, 0, Math.PI * 2);
      g.fill();
    }
  }
  // feet wear the middle of the walk paler and greyer
  for (let k = 0; k < 220; k++) {
    g.fillStyle = `rgba(150,132,118,${0.03 + r() * 0.07})`;
    g.fillRect(W * 0.3 + r() * W * 0.4, r() * W, 3 + r() * 8, 1 + r() * 2);
  }
  grain(g, W, W, r, 3000, 0.05);
}

/** 1.2 m square of granite setts (30 x 15 cm, running bond). */
function setts(g: CanvasRenderingContext2D) {
  const W = 256, r = rng(97);
  g.fillStyle = '#6f6b63';
  g.fillRect(0, 0, W, W);
  const bw = W / 4, bh = W / 8;
  for (let row = 0; row < 8; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let x = -bw; x < W + bw; x += bw) {
      const k = 0.85 + r() * 0.2;
      g.fillStyle = rgb(168 * k, 160 * k, 146 * k);
      g.fillRect(x + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  grain(g, W, W, r, 6000, 0.09);
  for (let k = 0; k < 10; k++) {
    g.fillStyle = `rgba(40,38,34,${0.05 + r() * 0.08})`;
    g.beginPath();
    g.ellipse(r() * W, r() * W, 10 + r() * 30, 5 + r() * 12, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
}

function hump(g: CanvasRenderingContext2D) {
  const W = 256, H = 64, r = rng(101);
  g.fillStyle = '#1d1d1b';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#d9ad2b';
  for (let x = -H; x < W + H; x += 64) {
    g.beginPath();
    g.moveTo(x, H);
    g.lineTo(x + 32, H);
    g.lineTo(x + 32 + H, 0);
    g.lineTo(x + H, 0);
    g.fill();
  }
  for (let k = 0; k < 900; k++) {
    g.fillStyle = `rgba(90,88,82,${0.2 + r() * 0.4})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 2);
  }
}

function iron(g: CanvasRenderingContext2D) {
  const W = 64, r = rng(113);
  g.fillStyle = '#1f1f1f';
  g.fillRect(0, 0, W, W);
  for (let k = 0; k < 120; k++) {
    g.fillStyle = `rgba(${110 + r() * 40},${55 + r() * 20},30,${0.2 + r() * 0.35})`;
    g.fillRect(r() * W, r() * W, 1 + r() * 3, 1 + r() * 2);
  }
}

let cache: Record<string, THREE.Texture> | null = null;

/** The pilot's textures (painted on first use). Metres per repeat: see `HILL_TEX_M`. */
export function hillTextures() {
  if (!cache)
    cache = {
      brick: tex(256, 128, brick),
      rubble: tex(256, 256, rubble),
      block: tex(256, 256, block),
      plaster: tex(1024, 256, plaster),
      yard: tex(256, 256, yard),
      tread: tex(256, 256, tread),
      setts: tex(256, 256, setts),
      hump: tex(256, 64, hump),
      iron: tex(64, 64, iron),
      ivy: tex(1024, 512, ivy),
    };
  return cache;
}

/** Size of one repeat (u, v metres) of each texture. */
export const HILL_TEX_M: Record<string, [number, number]> = {
  brick: [1, 0.5],
  rubble: [1.5, 1.5],
  block: [2, 2],
  plaster: [8, 2],
  yard: [3, 3],
  tread: [1, 1],
  setts: [1.2, 1.2],
  hump: [1.6, 0.4],
  iron: [1, 1],
  ivy: [6, 3],
};
