// Procedural textures of the campus landmarks (render/campus.ts): each surface its own canvas,
// drawn when it first comes on screen (bmtex.ts lazyCanvasTexture) and let go once uploaded.
// Colours after the reference photographs (looked at only, never used as textures):
//   - 연희캠's stone halls: coursed rubble of grey-brown and buff stones with pale mortar, dressed
//     stone round the windows, white-framed sashes in three lights, dark grey slate roofs, ivy
//   - 이화캠's old hall: pale grey-buff granite ashlar, grey-green slate; the valley building:
//     dark green-grey glass behind close-set steel fins, roof gardens, light granite paving
//   - 서강캠: off-white board-marked concrete of the 1950s hall and the spire, red-brown brick
// Bays are drawn one bay wide and one floor high; the builder stretches its UVs to whole bays.
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const jit = (c: RGB, r: () => number, a: number): RGB => {
  const k = (r() - 0.5) * a;
  return [c[0] + k + (r() - 0.5) * a * 0.3, c[1] + k, c[2] + k - (r() - 0.5) * a * 0.2];
};

/** Speckle: n dots of +-amp grey over a rectangle. */
function grain(g: Ctx, x: number, y: number, w: number, h: number, amp: number, n: number, r: () => number, size = 2.5) {
  for (let k = 0; k < n; k++) {
    const v = (r() - 0.5) * 2;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v * amp})` : `rgba(0,0,0,${-v * amp})`;
    const s = 0.6 + r() * size;
    g.fillRect(x + r() * w, y + r() * h, s, s);
  }
}

/** Rain streaks down from the top (a wall's weathering). */
function streaks(g: Ctx, w: number, h: number, r: () => number, n: number, a: number) {
  for (let k = 0; k < n; k++) {
    const x = r() * w, len = h * (0.2 + r() * 0.7), y0 = r() * h * 0.3;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, `rgba(30,28,25,${a * (0.5 + r())})`);
    gr.addColorStop(1, 'rgba(30,28,25,0)');
    g.fillStyle = gr;
    g.fillRect(x, y0, 1 + r() * 3, len);
  }
}

function tex(w: number, h: number, draw: (g: Ctx) => void, repeat = true) {
  const t = lazyCanvasTexture(w, h, draw);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- stone, brick
export type Masonry = 'rubble' | 'granite' | 'brick';

const MORTAR: Record<Masonry, RGB> = { rubble: [176, 170, 156], granite: [150, 146, 138], brick: [168, 162, 152] };

/** Masonry over a rectangle (px per metre `k`). */
function masonry(g: Ctx, kind: Masonry, x0: number, y0: number, w: number, h: number, k: number, r: () => number) {
  g.fillStyle = css(MORTAR[kind]);
  g.fillRect(x0, y0, w, h);
  if (kind === 'brick') {
    // stretcher bond, 0.225 x 0.075 m with 1 cm joints; red-brown, a few dark headers
    const bw = 0.235 * k, bh = 0.085 * k;
    for (let row = 0, y = y0; y < y0 + h; row++, y += bh) {
      for (let x = x0 - (row % 2 ? bw / 2 : 0); x < x0 + w; x += bw) {
        const d = r();
        const base: RGB = d < 0.08 ? [96, 52, 42] : d < 0.2 ? [150, 78, 58] : [128, 62, 48];
        g.fillStyle = css(jit(base, r, 26));
        g.fillRect(x + 0.6, y + 0.6, bw - 1.6, bh - 1.6);
      }
    }
    grain(g, x0, y0, w, h, 0.12, (w * h) / 40, r, 1.5);
    return;
  }
  if (kind === 'granite') {
    // coursed ashlar: courses 0.3-0.45 m, blocks 0.6-1.1 m, pale grey-buff
    for (let y = y0; y < y0 + h; ) {
      const ch = (0.3 + r() * 0.15) * k;
      for (let x = x0 - r() * 0.6 * k; x < x0 + w; ) {
        const cw = (0.6 + r() * 0.5) * k;
        g.fillStyle = css(jit([186, 181, 170], r, 18));
        g.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        x += cw;
      }
      y += ch;
    }
    grain(g, x0, y0, w, h, 0.1, (w * h) / 30, r, 1.6);
    return;
  }
  // coursed rubble: irregular stones in rough courses, grey-brown with buff and dark ones
  for (let y = y0; y < y0 + h; ) {
    const ch = (0.18 + r() * 0.16) * k;
    for (let x = x0 - r() * 0.4 * k; x < x0 + w; ) {
      const cw = (0.25 + r() * 0.5) * k;
      const d = r();
      const base: RGB = d < 0.25 ? [150, 138, 118] : d < 0.45 ? [92, 86, 80] : d < 0.6 ? [128, 120, 104] : [112, 104, 94];
      g.fillStyle = css(jit(base, r, 30));
      const ins = 1.5 + r() * 2;
      g.beginPath();
      // a rounded, slightly skewed stone
      const sx = x + ins, sy = y + ins + (r() - 0.5) * 2, sw = cw - ins * 2, sh = ch - ins * 2 + (r() - 0.5) * 3;
      const rr = Math.min(sw, sh) * (0.15 + r() * 0.25);
      g.roundRect(sx, sy, sw, sh, rr);
      g.fill();
      // a lit top edge, a shaded bottom
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(sx + rr, sy, sw - rr * 2, 1.5);
      g.fillStyle = 'rgba(0,0,0,0.16)';
      g.fillRect(sx + rr, sy + sh - 1.5, sw - rr * 2, 1.5);
      x += cw;
    }
    y += ch;
  }
  grain(g, x0, y0, w, h, 0.14, (w * h) / 25, r, 2);
}

/** Dressed stone (window surrounds, quoins, string courses). */
function dressed(g: Ctx, x: number, y: number, w: number, h: number, kind: Masonry, r: () => number) {
  const c: RGB = kind === 'brick' ? [226, 222, 212] : kind === 'granite' ? [204, 199, 188] : [178, 170, 152];
  g.fillStyle = css(c);
  g.fillRect(x, y, w, h);
  grain(g, x, y, w, h, 0.1, (w * h) / 30, r, 1.5);
}

export interface WinOpts {
  /** Window width and height (m), sill height (m) in a bay `bay` m wide and `fh` m high. */
  w: number;
  h: number;
  sill: number;
  /** Lights across and the transom height (fraction from the top), 0: none. */
  lights: number;
  transom: number;
  /** Pointed head (a lancet). */
  arch?: boolean;
  /** Frame colour. */
  frame: RGB;
}

/** The glass of a window: dark with a sky reflection and the room behind faintly lit. */
function glazing(g: Ctx, x: number, y: number, w: number, h: number, r: () => number) {
  const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
  gr.addColorStop(0, '#6f7f8c');
  gr.addColorStop(0.45, '#34404a');
  gr.addColorStop(1, '#1f262c');
  g.fillStyle = gr;
  g.fillRect(x, y, w, h);
  // curtains or blinds in some
  if (r() < 0.5) {
    g.fillStyle = css([200 + r() * 30, 196 + r() * 26, 180 + r() * 20], 0.35);
    g.fillRect(x, y, w, h * (0.25 + r() * 0.4));
  }
}

function windowAt(g: Ctx, cx: number, top: number, wpx: number, hpx: number, o: WinOpts, k: number, r: () => number, lit: boolean) {
  const x = cx - wpx / 2;
  const pointed = (path: Ctx) => {
    path.beginPath();
    if (o.arch) {
      const ah = wpx * 0.75;
      path.moveTo(x, top + hpx);
      path.lineTo(x, top + ah);
      path.quadraticCurveTo(x, top, cx, top);
      path.quadraticCurveTo(x + wpx, top, x + wpx, top + ah);
      path.lineTo(x + wpx, top + hpx);
    } else path.rect(x, top, wpx, hpx);
    path.closePath();
  };
  if (lit) {
    g.save();
    pointed(g);
    g.clip();
    g.fillStyle = r() < 0.6 ? css([255, 214, 150]) : '#000';
    g.fillRect(x, top, wpx, hpx);
    g.restore();
    return;
  }
  g.save();
  pointed(g);
  g.clip();
  glazing(g, x, top, wpx, hpx, r);
  // frame and glazing bars
  g.fillStyle = css(o.frame);
  const fb = Math.max(2, 0.06 * k);
  g.fillRect(x, top, fb, hpx);
  g.fillRect(x + wpx - fb, top, fb, hpx);
  g.fillRect(x, top + hpx - fb, wpx, fb);
  if (!o.arch) g.fillRect(x, top, wpx, fb);
  for (let i = 1; i < o.lights; i++) g.fillRect(x + (wpx * i) / o.lights - fb / 2, top, fb, hpx);
  if (o.transom) g.fillRect(x, top + hpx * o.transom - fb / 2, wpx, fb);
  // small panes in the upper lights
  g.fillStyle = css(o.frame, 0.85);
  if (o.transom) for (let i = 0; i < o.lights * 2; i++) g.fillRect(x + (wpx * (i + 0.5)) / (o.lights * 2) - 1, top, 2, hpx * o.transom);
  g.restore();
  // reveal shadow along the head and one side
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(x, top, wpx, Math.max(2, 0.08 * k));
  g.fillRect(x, top, Math.max(2, 0.06 * k), hpx);
}

/**
 * One bay of a wall, `bay` m wide and `fh` m high: masonry with a window in the middle (or
 * none), its dressed surround and sill; for brick, the white concrete floor band at the foot.
 * `lit` draws the night mask instead (lit panes warm, the rest black).
 */
function bay(g: Ctx, W: number, H: number, kind: Masonry, bayM: number, fh: number, o: WinOpts | null, seed: number, lit = false) {
  const k = W / bayM;
  const r = rng(seed);
  if (lit) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
  } else {
    masonry(g, kind, 0, 0, W, H, k, r);
    if (kind === 'brick') {
      // the floor band (slab edge) in white concrete
      dressed(g, 0, H - 0.42 * k, W, 0.42 * k, kind, r);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(0, H - 0.42 * k, W, 2);
    }
  }
  if (!o) {
    if (!lit) streaks(g, W, H, r, 10, 0.06);
    return;
  }
  const wpx = o.w * k, hpx = o.h * k, top = H - (o.sill + o.h) * k;
  if (!lit) {
    // surround: dressed stone 0.22 m round, sill 0.12 m proud below
    const s = 0.22 * k;
    if (kind !== 'brick') dressed(g, W / 2 - wpx / 2 - s, top - s, wpx + s * 2, hpx + s * 2, kind, r);
    dressed(g, W / 2 - wpx / 2 - s * 1.3, top + hpx, wpx + s * 2.6, 0.14 * k, kind, r);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(W / 2 - wpx / 2 - s * 1.3, top + hpx + 0.14 * k, wpx + s * 2.6, 2);
  }
  windowAt(g, W / 2, top, wpx, hpx, o, k, r, lit);
  if (!lit) streaks(g, W, H, r, 8, 0.05);
}

const PX = 128; // texels per metre of the bays

export function bayTexture(kind: Masonry, bayM: number, fh: number, o: WinOpts | null, seed: number, lit = false) {
  const W = Math.round(bayM * PX), H = Math.round(fh * PX);
  return tex(W, H, (g) => bay(g, W, H, kind, bayM, fh, o, seed, lit));
}

/** Plain masonry 4 x 4 m (gable ends, the tower's sides, parapets). */
export function masonryTexture(kind: Masonry, seed: number) {
  return tex(512, 512, (g) => {
    const r = rng(seed);
    masonry(g, kind, 0, 0, 512, 512, 128, r);
    streaks(g, 512, 512, r, 14, 0.05);
  });
}

/** Dressed stone 2 x 2 m: string courses, copings, steps, quoins. */
export function dressedTexture(kind: Masonry, seed: number) {
  return tex(256, 256, (g) => {
    const r = rng(seed);
    dressed(g, 0, 0, 256, 256, kind, r);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < 256; x += 96 + r() * 40) g.fillRect(x, 0, 1.5, 256);
    g.fillRect(0, 128, 256, 1.5);
  });
}

/** The tower's door: a pointed arch in dressed stone, oak doors, 4 m wide x `fh` m. */
export function doorTexture(kind: Masonry, wM: number, fh: number, seed: number) {
  const W = Math.round(wM * PX), H = Math.round(fh * PX);
  return tex(W, H, (g) => {
    const r = rng(seed);
    const k = PX;
    masonry(g, kind, 0, 0, W, H, k, r);
    const dw = 2.0 * k, dh = Math.min(fh - 0.3, 3.4) * k, x = W / 2 - dw / 2, y = H - dh;
    // voussoirs
    dressed(g, x - 0.35 * k, y - 0.35 * k, dw + 0.7 * k, dh + 0.35 * k, kind, r);
    g.fillStyle = '#2b1d14';
    g.beginPath();
    g.moveTo(x, H);
    g.lineTo(x, y + dw * 0.6);
    g.quadraticCurveTo(x, y, W / 2, y);
    g.quadraticCurveTo(x + dw, y, x + dw, y + dw * 0.6);
    g.lineTo(x + dw, H);
    g.fill();
    // planks and the meeting stile
    g.fillStyle = '#4a3222';
    for (let px = x + 6; px < x + dw - 6; px += 14) g.fillRect(px, y + dw * 0.5, 8, dh - dw * 0.5);
    g.fillStyle = '#1a120c';
    g.fillRect(W / 2 - 2, y + dw * 0.2, 4, dh);
    g.fillStyle = '#b8a070';
    g.fillRect(W / 2 - 14, H - dh * 0.45, 6, 3);
    g.fillRect(W / 2 + 8, H - dh * 0.45, 6, 3);
  }, false);
}

/** Slates 4 x 4 m: staggered rows of small slates. */
export function slateTexture(base: RGB, seed: number) {
  return tex(512, 512, (g) => {
    const r = rng(seed);
    g.fillStyle = css([base[0] * 0.6, base[1] * 0.6, base[2] * 0.6]);
    g.fillRect(0, 0, 512, 512);
    const sw = 0.3 * 128, sh = 0.2 * 128;
    for (let row = 0, y = 0; y < 512; row++, y += sh) {
      for (let x = row % 2 ? -sw / 2 : 0; x < 512; x += sw) {
        g.fillStyle = css(jit(base, r, 22));
        g.fillRect(x + 1, y + 1, sw - 2, sh - 1);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(x + 1, y + sh - 3, sw - 2, 2);
      }
    }
    grain(g, 0, 0, 512, 512, 0.08, 4000, r, 1.5);
    // moss and lichen here and there
    for (let k = 0; k < 40; k++) {
      g.fillStyle = `rgba(${90 + r() * 30},${100 + r() * 30},${70 + r() * 20},${0.12 + r() * 0.15})`;
      g.beginPath();
      g.arc(r() * 512, r() * 512, 4 + r() * 16, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/**
 * One run of Boston ivy up a wall (stretched over the run): alpha cut, a ragged top and sides
 * thinning out, leaves in late-autumn reds and browns among the green, stems climbing.
 */
export function ivyTexture(seed: number) {
  return tex(256, 512, (g) => {
    const r = rng(seed);
    g.clearRect(0, 0, 256, 512);
    // the top edge of the run: a wavy line, higher in the middle
    const tops: number[] = [];
    let w = 0;
    for (let x = 0; x <= 256; x += 8) {
      w += (r() - 0.5) * 50;
      w *= 0.8;
      const mid = 1 - Math.abs(x - 128) / 128;
      tops.push(30 + (1 - mid) * 220 + w);
    }
    const topAt = (x: number) => tops[Math.max(0, Math.min(tops.length - 1, Math.round(x / 8)))];
    for (let k = 0; k < 9000; k++) {
      const x = r() * 256, y = r() * 512;
      const t = topAt(x);
      if (y < t) continue;
      // thinner near the top edge and the sides
      const edge = Math.min(1, (y - t) / 60) * Math.min(1, Math.min(x, 256 - x) / 30);
      if (r() > 0.15 + 0.85 * edge) continue;
      const sz = 3 + r() * 6;
      const d = r();
      g.fillStyle = d < 0.22 ? css(jit([150, 52, 34], r, 30)) : d < 0.38 ? css(jit([122, 80, 42], r, 24)) : d < 0.5 ? css([92, 98, 40]) : css(jit([50, 78, 36], r, 26));
      g.beginPath();
      g.ellipse(x, y, sz, sz * 0.7, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // stems
    g.strokeStyle = 'rgba(70,52,34,0.8)';
    g.lineWidth = 1.4;
    for (let k = 0; k < 16; k++) {
      let x = 20 + r() * 216, y = 512;
      const stop = topAt(x) + 20;
      g.beginPath();
      g.moveTo(x, y);
      while (y > stop) {
        x += (r() - 0.5) * 18;
        y -= 10 + r() * 14;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }, false);
}

/** Board-marked concrete, 4 x 4 m: horizontal boards 0.15 m, tie holes, weathering. */
export function concreteTexture(base: RGB, seed: number) {
  return tex(512, 512, (g) => {
    const r = rng(seed);
    g.fillStyle = css(base);
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 19.2) {
      g.fillStyle = css(jit(base, r, 10), 0.6);
      g.fillRect(0, y, 512, 19.2);
      g.fillStyle = 'rgba(0,0,0,0.07)';
      g.fillRect(0, y, 512, 1);
    }
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let x = 32; x < 512; x += 96) for (let y = 40; y < 512; y += 128) g.fillRect(x, y, 3, 3);
    grain(g, 0, 0, 512, 512, 0.08, 5000, r, 1.6);
    streaks(g, 512, 512, r, 24, 0.05);
  });
}

/** A floor of a 1950s glass wall behind the sun-breakers: 1.6 m x `fh` m. */
export function glassBandTexture(fh: number, seed: number, lit = false) {
  const W = 256, H = Math.round((256 * fh) / 1.6);
  return tex(W, H, (g) => {
    const r = rng(seed);
    const sill = H * 0.28;
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      g.fillStyle = r() < 0.6 ? css([255, 220, 165]) : '#000';
      g.fillRect(8, 0, W - 16, H - sill);
      return;
    }
    // spandrel: pale green-grey panel
    g.fillStyle = css([170, 178, 170]);
    g.fillRect(0, H - sill, W, sill);
    grain(g, 0, H - sill, W, sill, 0.08, 300, r);
    glazing(g, 0, 0, W, H - sill, r);
    g.fillStyle = '#3a3f44';
    g.fillRect(0, 0, 8, H);
    g.fillRect(W - 8, 0, 8, H);
    g.fillRect(0, (H - sill) * 0.62, W, 6);
    g.fillRect(0, H - sill - 5, W, 5);
  });
}

/** The valley's glass walls: storey-high panes 1.2 m wide, dark green-grey, the sky in them. */
export function valleyGlassTexture(seed: number, lit = false) {
  return tex(256, 640, (g) => {
    const r = rng(seed);
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 640);
      for (let f = 0; f < 2; f++) {
        g.fillStyle = r() < 0.75 ? css([255, 232, 190]) : css([120, 110, 90]);
        g.fillRect(6, f * 320 + 30, 244, 270);
      }
      return;
    }
    const gr = g.createLinearGradient(0, 0, 60, 640);
    gr.addColorStop(0, '#7d8f8e');
    gr.addColorStop(0.5, '#3d4a49');
    gr.addColorStop(1, '#26302f');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 640);
    // the floors behind: ceilings and lights, a figure or a shelf now and then
    for (let f = 0; f < 2; f++) {
      const y = f * 320;
      g.fillStyle = 'rgba(230,226,210,0.18)';
      g.fillRect(0, y + 22, 256, 10);
      g.fillStyle = 'rgba(20,24,24,0.35)';
      g.fillRect(0, y + 300, 256, 20);
      if (r() < 0.6) {
        g.fillStyle = `rgba(${150 + r() * 80},${140 + r() * 60},${120 + r() * 40},0.25)`;
        g.fillRect(r() * 200, y + 200 + r() * 40, 30 + r() * 40, 60 + r() * 30);
      }
    }
    g.fillStyle = '#20262a';
    g.fillRect(0, 0, 6, 640);
    g.fillRect(250, 0, 6, 640);
    g.fillRect(0, 316, 256, 8);
    g.fillRect(0, 0, 256, 4);
  });
}

/** Brushed stainless or painted steel, 1 x 4 m, vertical grain. */
export function steelTexture(base: RGB, seed: number) {
  return tex(128, 512, (g) => {
    const r = rng(seed);
    g.fillStyle = css(base);
    g.fillRect(0, 0, 128, 512);
    for (let k = 0; k < 220; k++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
      g.fillRect(r() * 128, 0, 1 + r() * 2, 512);
    }
    streaks(g, 128, 512, r, 6, 0.05);
  });
}

/** Granite paving 4.8 x 4.8 m: 1.2 x 0.6 m slabs, light grey, a darker slab here and there. */
export function pavingTexture(base: RGB, seed: number) {
  return tex(512, 512, (g) => {
    const r = rng(seed);
    g.fillStyle = css([base[0] * 0.7, base[1] * 0.7, base[2] * 0.7]);
    g.fillRect(0, 0, 512, 512);
    const sw = 128, sh = 64;
    for (let row = 0, y = 0; y < 512; row++, y += sh)
      for (let x = row % 2 ? -sw / 2 : 0; x < 512; x += sw) {
        g.fillStyle = css(jit(r() < 0.08 ? [base[0] * 0.82, base[1] * 0.82, base[2] * 0.82] : base, r, 14));
        g.fillRect(x + 1.5, y + 1.5, sw - 3, sh - 3);
      }
    grain(g, 0, 0, 512, 512, 0.12, 9000, r, 1.4);
    // grime in the joints and a few stains
    for (let k = 0; k < 12; k++) {
      g.fillStyle = `rgba(60,58,52,${0.05 + r() * 0.06})`;
      g.beginPath();
      g.arc(r() * 512, r() * 512, 10 + r() * 30, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Lawn 4 x 4 m, a late-autumn green; `beds` adds the low planting of a roof garden. */
export function lawnTexture(base: RGB, seed: number, beds = false) {
  return tex(512, 512, (g) => {
    const r = rng(seed);
    g.fillStyle = css(base);
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 14000; k++) {
      g.fillStyle = css(jit(base, r, 46), 0.55);
      g.fillRect(r() * 512, r() * 512, 1, 2 + r() * 4);
    }
    if (beds)
      for (let k = 0; k < 18; k++) {
        const x = r() * 512, y = r() * 512, w = 40 + r() * 120, h = 14 + r() * 30;
        const c: RGB = r() < 0.5 ? [70, 86, 50] : r() < 0.5 ? [128, 96, 70] : [150, 120, 80];
        for (let j = 0; j < 220; j++) {
          g.fillStyle = css(jit(c, r, 40), 0.8);
          g.beginPath();
          g.arc(x + r() * w, y + r() * h, 2 + r() * 4, 0, Math.PI * 2);
          g.fill();
        }
      }
  });
}

/** Clipped box hedge 2 x 1 m: small leaves, shade in the gaps. */
export function hedgeTexture(seed: number) {
  return tex(256, 128, (g) => {
    const r = rng(seed);
    g.fillStyle = '#26381f';
    g.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 3200; k++) {
      g.fillStyle = css(jit([58, 84, 42], r, 40));
      g.beginPath();
      g.ellipse(r() * 256, r() * 128, 2 + r() * 2.5, 1.5 + r() * 1.5, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Still water of a pool 2 x 2 m: dark, the sky in ripples. */
export function waterTexture(seed: number) {
  return tex(256, 256, (g) => {
    const r = rng(seed);
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, '#3f5a66');
    gr.addColorStop(1, '#22343c');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 160; k++) {
      g.strokeStyle = `rgba(200,220,230,${0.05 + r() * 0.12})`;
      g.lineWidth = 1;
      const x = r() * 256, y = r() * 256, w = 10 + r() * 40;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + w / 2, y - 2, x + w, y);
      g.stroke();
    }
  });
}

/** Patinated bronze 1 x 1 m. */
export function bronzeTexture(seed: number) {
  return tex(128, 128, (g) => {
    const r = rng(seed);
    g.fillStyle = '#6b5136';
    g.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 900; k++) {
      g.fillStyle = r() < 0.2 ? 'rgba(70,120,100,0.25)' : `rgba(${140 + r() * 60},${100 + r() * 40},${60 + r() * 30},0.2)`;
      g.fillRect(r() * 128, r() * 128, 2, 2 + r() * 6);
    }
  });
}

/**
 * The face of a name stone: polished dark granite with the name cut in and filled pale, the
 * campus under it. One texture per stone (a few on the map).
 */
export function stoneFaceTexture(text: string, sub: string, seed: number) {
  return tex(
    1024,
    512,
    (g) => {
      const r = rng(seed);
      g.fillStyle = '#3b3a38';
      g.fillRect(0, 0, 1024, 512);
      for (let k = 0; k < 9000; k++) {
        const d = r();
        g.fillStyle = d < 0.3 ? 'rgba(200,196,188,0.25)' : d < 0.6 ? 'rgba(0,0,0,0.25)' : 'rgba(120,110,100,0.25)';
        g.fillRect(r() * 1024, r() * 512, 1.5, 1.5);
      }
      const font = (px: number, w = 700) => `${w} ${px}px 'Noto Serif KR', 'Nanum Myeongjo', serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const cut = (t: string, y: number, px: number) => {
        let s = px;
        do {
          g.font = font(s);
          s -= 4;
        } while (g.measureText(t).width > 900 && s > 24);
        // the cut: a dark lip on the upper edge, the pale fill
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillText(t, 512, y - 2);
        g.fillStyle = '#dcd6c8';
        g.fillText(t, 512, y + 1);
      };
      cut(text, sub ? 200 : 256, sub ? 170 : 180);
      if (sub) cut(sub, 380, 96);
    },
    false,
  );
}
