// Textures of the streams (render/streams.ts): one array texture for everything solid (a layer each:
// retaining wall, boulder pitching, vegetated blocks, the walks, the bed, columns, stair treads ...;
// the alpha channel is the surface's height, read as relief; painted by render/streampaint.ts) and
// one card atlas for the plants. Colours follow photographs (looked at only, docs/licenses.md).
import * as THREE from 'three';
import { LAYERS, streamBytes } from './streampaint';

/** The array texture; `yield true` = waiting for the worker (nothing to do this frame). */
export function* streamArray(size: number): Generator<boolean, THREE.DataArrayTexture> {
  let d: Uint8Array | null = null, failed = typeof Worker === 'undefined';
  if (!failed)
    try {
      const w = new Worker(new URL('./streampaint.ts', import.meta.url), { type: 'module' });
      w.onmessage = (e: MessageEvent<Uint8Array>) => {
        d = e.data;
        w.terminate();
      };
      w.onerror = () => {
        failed = true;
        w.terminate();
      };
      w.postMessage(size);
    } catch {
      failed = true;
    }
  while (!d && !failed) yield true;
  if (!d) {
    const g = streamBytes(size);
    for (let r = g.next(); ; r = g.next()) {
      if (r.done) {
        d = r.value;
        break;
      }
      yield false;
    }
  }
  const t = new THREE.DataArrayTexture(d, size, size, LAYERS);
  t.format = THREE.RGBAFormat;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => {
    // (the GPU has it: 20 MB of bytes let go)
    (t.image as { data: Uint8Array | null }).data = null;
  };
  return t;
}

/** A card texture painted a batch of strokes and read back a band of rows a step (colour `bg` under
 *  the clear parts, else the mips grow dark rims). */
export function* card(w: number, h: number, bg: [number, number, number], draw: (g: CanvasRenderingContext2D) => Generator<void>): Generator<void, THREE.DataTexture> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  yield* draw(g);
  const d = new Uint8Array(w * h * 4), B = 16;
  for (let y0 = 0; y0 < h; y0 += B) {
    const s = g.getImageData(0, y0, w, B).data;
    for (let y = 0; y < B; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, j = ((h - 1 - y0 - y) * w + x) * 4, a = s[i + 3] / 255; // (bottom row first)
        for (let k = 0; k < 3; k++) d[j + k] = s[i + k] * a + bg[k] * (1 - a);
        d[j + 3] = s[i + 3];
      }
    yield;
  }
  c.width = c.height = 0;
  const t = new THREE.DataTexture(d, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Plants, four cells across: common reed with plumes, silver grass, a shrub, low weeds. */
export function plantTexture(): Generator<void, THREE.DataTexture> {
  const C = 256;
  return card(C * 4, C, [126, 112, 72], function* (g) {
    let sd = 5;
    const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const blade = (x: number, y: number, h: number, lean: number, w: number, col: string, droop = 0) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + lean * 0.35, y - h * 0.65, x + lean, y - h + droop);
      g.stroke();
    };
    const straw = (k = 0) => {
      const l = 0.62 + r() * 0.42;
      return `rgb(${(186 - k * 60) * l | 0},${(164 - k * 28) * l | 0},${(106 - k * 40) * l | 0})`;
    };
    g.lineCap = 'round';
    // reed
    g.save();
    g.beginPath();
    g.rect(0, 0, C, C);
    g.clip();
    for (let i = 0; i < 74; i++) {
      const x = 26 + r() * (C - 52), h = 120 + r() * 112, lean = (r() - 0.5) * 50;
      blade(x, C, h, lean, 2 + r() * 1.2, straw(r() * 0.5));
      for (let k = 0; k < 4; k++) blade(x + lean * 0.3 * k * 0.4, C - h * (0.2 + 0.18 * k), 26 + r() * 30, (r() < 0.5 ? -1 : 1) * (16 + r() * 26), 2.2, straw(r() * 0.8), 14);
      if (r() < 0.62)
        for (let k = 0; k < 16; k++) {
          const l = 0.7 + r() * 0.4;
          g.strokeStyle = `rgb(${168 * l | 0},${148 * l | 0},${118 * l | 0})`;
          g.lineWidth = 1.8;
          const px = x + lean - lean * k * 0.004, py = C - h + k * 1.9;
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + (r() - 0.3) * 13, py + 6 + r() * 6);
          g.stroke();
        }
      if (i % 8 === 7) yield;
    }
    g.restore();
    // silver grass: a fountain of arching leaves, pale plumes
    g.save();
    g.beginPath();
    g.rect(C, 0, C, C);
    g.clip();
    for (let i = 0; i < 120; i++) {
      const a = (r() - 0.5) * 2;
      blade(C * 1.5 + a * 26, C, 90 + r() * 80 - Math.abs(a) * 20, a * 105, 2.2, straw(r()), Math.abs(a) * 46);
      if (i % 40 === 39) yield;
    }
    for (let i = 0; i < 15; i++) {
      const a = (r() - 0.5) * 2, h = 170 + r() * 60, x = C * 1.5 + a * 16, tx = x + a * 62;
      blade(x, C, h, a * 62, 1.8, straw(0.1));
      for (let k = 0; k < 22; k++) {
        const l = 0.82 + r() * 0.24;
        g.strokeStyle = `rgba(${190 * l | 0},${174 * l | 0},${146 * l | 0},0.95)`;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(tx, C - h + k);
        g.quadraticCurveTo(tx + a * 14, C - h + 4 + k, tx + a * 18 + (r() - 0.5) * 12, C - h + 20 + k * 1.2);
        g.stroke();
      }
      if (i % 5 === 4) yield;
    }
    g.restore();
    // shrub: bare twigs with some dull green leaves
    g.save();
    g.beginPath();
    g.rect(C * 2, 0, C, C);
    g.clip();
    const twig = (x: number, y: number, a: number, len: number, w: number) => {
      const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len;
      const l = 0.7 + r() * 0.5;
      g.strokeStyle = `rgb(${96 * l | 0},${80 * l | 0},${62 * l | 0})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (len > 11) for (let k = 0; k < 3; k++) twig(x + (x2 - x) * (0.5 + 0.25 * k), y + (y2 - y) * (0.5 + 0.25 * k), a + (r() - 0.5) * 1.5, len * (0.5 + r() * 0.24), Math.max(1.1, w * 0.62));
      else {
        g.fillStyle = r() < 0.55 ? `rgb(${88 * l | 0},${100 * l | 0},${52 * l | 0})` : `rgb(${134 * l | 0},${106 * l | 0},${62 * l | 0})`;
        g.beginPath();
        g.ellipse(x2, y2, 4.6, 2.8, r() * 3, 0, 7);
        g.fill();
      }
    };
    for (let i = 0; i < 9; i++) {
      twig(C * 2.5 + (r() - 0.5) * 60, C, (r() - 0.5) * 1.3, 60 + r() * 30, 3.6);
      yield;
    }
    g.restore();
    // low weeds
    g.save();
    g.beginPath();
    g.rect(C * 3, 0, C, C);
    g.clip();
    for (let i = 0; i < 240; i++) {
      const x = C * 3 + 14 + r() * (C - 28);
      blade(x, C, 40 + r() * 130 * (0.4 + 0.6 * r()), (r() - 0.5) * 90, 2.4, r() < 0.45 ? `rgb(${88 + r() * 34 | 0},${104 + r() * 34 | 0},${50 + r() * 16 | 0})` : straw(r() * 0.7), r() * 26);
      if (i % 40 === 39) yield;
    }
    g.restore();
  });
}

/** Balusters of the light steel railing, 1.2 m a tile (alpha cut). */
export function* balusterTexture(): Generator<void, THREE.DataTexture> {
  const t = yield* card(128, 64, [150, 165, 172], function* (g) {
    for (let i = 0; i < 10; i++) {
      const x = i * 12.8 + 4;
      const k = g.createLinearGradient(x, 0, x + 4.4, 0);
      k.addColorStop(0, 'rgb(176,192,199)');
      k.addColorStop(0.5, 'rgb(158,175,183)');
      k.addColorStop(1, 'rgb(104,118,126)');
      g.fillStyle = k;
      g.fillRect(x, 0, 4.4, 64);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
