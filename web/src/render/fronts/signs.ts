// The sign boards of the surveyed fronts: every board, banner and film of one group of buildings
// is set in type on its own rectangle of an array texture (1024 a layer, as many as needed).
// Words come from the survey file: made-up names and plain trade words (docs/brand-bible.md 3.18).
import * as THREE from 'three';
import { FONT, copyUp, release, rng } from './tex';

export interface SignSpec {
  t: string;
  t2?: string;
  /** Metres. */
  w: number;
  h: number;
  bg: string;
  ink: string;
  /** panel: a board; letters: the letters alone; up: letters one under another; disc; ad: a
   * poster; arrow: bulbs round a down arrow; film: window film. */
  k: 'panel' | 'letters' | 'up' | 'disc' | 'ad' | 'arrow' | 'film';
}
export interface SignRect {
  l: number;
  t: [number, number, number, number];
}
const S = 1024;
type G = CanvasRenderingContext2D;

export class SignSheet {
  private items: { s: SignSpec; l: number; x: number; y: number; w: number; h: number }[] = [];
  private known = new Map<string, SignRect>();
  private shelf = { l: 0, x: 0, y: 0, h: 0 };
  /** `N`: texture size of a layer (1024 or 512). */
  constructor(private N: number) {}

  get(s: SignSpec): SignRect {
    const key = JSON.stringify(s);
    const had = this.known.get(key);
    if (had) return had;
    const px = Math.min(150, 1000 / s.w, 700 / s.h);
    const w = Math.max(24, Math.round(s.w * px)), h = Math.max(24, Math.round(s.h * px)), q = this.shelf;
    if (q.x + w + 4 > S) (q.x = 0), (q.y += q.h + 4), (q.h = 0);
    if (q.y + h + 4 > S) (q.l++, (q.x = 0), (q.y = 0), (q.h = 0));
    this.items.push({ s, l: q.l, x: q.x + 2, y: q.y + 2, w, h });
    const r: SignRect = { l: q.l, t: [(q.x + 2.5) / S, 1 - (q.y + 1.5 + h) / S, (q.x + 1.5 + w) / S, 1 - (q.y + 2.5) / S] };
    q.x += w + 4;
    q.h = Math.max(q.h, h);
    this.known.set(key, r);
    return r;
  }

  *paint(): Generator<void, THREE.DataArrayTexture> {
    const N = this.N, layers = this.shelf.l + 1;
    const data = new Uint8Array(N * N * 4 * layers);
    const t = new THREE.DataArrayTexture(data, N, N, layers);
    t.format = THREE.RGBAFormat;
    t.type = THREE.UnsignedByteType;
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    const cv = Object.assign(document.createElement('canvas'), { width: N, height: N });
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    for (let l = 0; l < layers; l++) {
      g.setTransform(N / S, 0, 0, N / S, 0, 0);
      g.clearRect(0, 0, S, S);
      let n = 0;
      for (const i of this.items) {
        if (i.l !== l) continue;
        g.save();
        g.beginPath();
        g.rect(i.x - 1, i.y - 1, i.w + 2, i.h + 2);
        g.clip();
        g.translate(i.x, i.y);
        draw(g, i.s, i.w, i.h);
        g.restore();
        if (++n % 4 === 0) yield;
      }
      yield;
      g.setTransform(1, 0, 0, 1, 0, 0);
      copyUp(g, N, N, data, l * N * N * 4, 0.45);
      yield;
      // (the ink reaches under the cut edge, or letters far off get a dark rim)
      for (const i of this.items) {
        if (i.l !== l || (i.s.k !== 'letters' && i.s.k !== 'disc')) continue;
        const c = new THREE.Color(i.s.k === 'disc' ? i.s.bg : i.s.ink).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
        const f = N / S;
        for (let y = Math.floor(i.y * f); y < (i.y + i.h) * f; y++)
          for (let x = Math.floor(i.x * f); x < (i.x + i.w) * f; x++) {
            const o = (l * N * N + (N - 1 - y) * N + x) * 4;
            if (data[o + 3] === 0) (data[o] = c.r * 255), (data[o + 1] = c.g * 255), (data[o + 2] = c.b * 255);
          }
      }
      yield;
    }
    t.needsUpdate = true;
    release(t);
    return t;
  }
}

function line(g: G, s: string, x: number, y: number, px: number, c: string, maxW: number, bold = true) {
  g.fillStyle = c;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${bold ? '900 ' : '500 '}${px}px ${FONT}`;
  const w = g.measureText(s).width;
  g.save();
  g.translate(x, y);
  if (w > maxW) g.scale(maxW / w, 1);
  g.fillText(s, 0, px * 0.04);
  g.restore();
}

function draw(g: G, s: SignSpec, w: number, h: number) {
  const r = rng([...s.t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) ^ Math.round(w));
  if (s.k === 'letters') {
    if (s.t2) {
      line(g, s.t, w / 2, h * 0.36, h * 0.6, s.ink, w * 0.98);
      line(g, s.t2, w / 2, h * 0.82, h * 0.24, s.ink, w * 0.9);
    } else line(g, s.t, w / 2, h / 2, h * 0.86, s.ink, w * 0.98);
    return;
  }
  if (s.k === 'disc') {
    g.fillStyle = s.bg;
    g.beginPath();
    g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7);
    g.fill();
    g.strokeStyle = s.ink;
    g.lineWidth = w * 0.03;
    g.beginPath();
    g.ellipse(w / 2, h / 2, w * 0.43, h * 0.43, 0, 0, 7);
    g.stroke();
    const p = s.t.split('\n');
    p.forEach((q, i) => line(g, q, w / 2, h * (0.5 + (i - (p.length - 1) / 2) * 0.27), h * (p.length > 1 ? 0.26 : 0.34), s.ink, w * 0.72));
    return;
  }
  g.fillStyle = s.bg;
  g.fillRect(-2, -2, w + 4, h + 4);
  if (s.k === 'panel') {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.14)');
    gr.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    if (s.t2) {
      if (w > h * 5) {
        line(g, s.t, w * 0.36, h / 2, h * 0.64, s.ink, w * 0.62);
        line(g, s.t2, w * 0.83, h / 2, h * 0.32, s.ink, w * 0.28);
      } else {
        line(g, s.t, w / 2, h * 0.4, h * 0.46, s.ink, w * 0.9);
        line(g, s.t2, w / 2, h * 0.78, h * 0.2, s.ink, w * 0.86);
      }
    } else {
      const p = s.t.split('\n');
      p.forEach((q, i) => line(g, q, w / 2, h * ((i + 0.5) / p.length), (h / p.length) * 0.68, s.ink, w * 0.9));
    }
  } else if (s.k === 'up') {
    const c = [...s.t.replace(/ /g, '')], n = c.length + (s.t2 ? 1 : 0), st = (h * 0.94) / n, px = Math.min(st * 0.92, w * 0.82);
    c.forEach((q, i) => line(g, q, w / 2, h * 0.03 + st * (i + 0.5), px, s.ink, w * 0.9));
    if (s.t2) line(g, s.t2, w / 2, h * 0.97 - st / 2, Math.min(st * 0.6, w * 0.4), s.ink, w * 0.86);
    g.strokeStyle = s.ink;
    g.lineWidth = Math.max(1.5, w * 0.025);
    g.strokeRect(w * 0.05, w * 0.05, w * 0.9, h - w * 0.1);
  } else if (s.k === 'film') {
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.07)';
      g.lineWidth = 2 + r() * 10;
      g.beginPath();
      g.arc(r() * w, r() * h, 10 + r() * h * 0.6, 0, 7);
      g.stroke();
    }
    const n = Math.max(1, Math.round(w / (h * 4)));
    for (let i = 0; i < n; i++) line(g, s.t, (w * (i + 0.5)) / n, h / 2, h * 0.5, s.ink, (w / n) * 0.8);
  } else if (s.k === 'arrow') {
    line(g, s.t, w / 2, h * 0.24, h * 0.22, s.ink, w * 0.8);
    g.strokeStyle = s.ink;
    g.fillStyle = s.ink;
    g.lineWidth = w * 0.05;
    g.beginPath();
    g.moveTo(w * 0.42, h * 0.44);
    g.lineTo(w * 0.42, h * 0.8);
    g.stroke();
    g.beginPath();
    g.moveTo(w * 0.28, h * 0.74);
    g.lineTo(w * 0.42, h * 0.92);
    g.lineTo(w * 0.56, h * 0.74);
    g.fill();
    line(g, s.t2 ?? 'B1', w * 0.78, h * 0.8, h * 0.2, s.ink, w * 0.3);
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832;
      g.fillStyle = '#fff1b8';
      g.beginPath();
      g.arc(w / 2 + Math.cos(a) * w * 0.46, h * 0.24 + Math.sin(a) * h * 0.2, Math.max(2, w * 0.016), 0, 7);
      g.fill();
    }
  } else {
    // a poster: a field of colour, two sweeps, a plain product, large words
    g.save();
    g.globalAlpha = 0.35;
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i % 2 ? '#ffffff' : s.ink;
      g.beginPath();
      g.ellipse(w * (0.2 + r() * 0.7), h * (0.5 + r() * 0.5), w * (0.2 + r() * 0.25), h * (0.3 + r() * 0.4), r() * 3, 0, 7);
      g.fill();
    }
    g.restore();
    const px = w > h * 1.4 ? w * 0.8 : w / 2, py = w > h * 1.4 ? h * 0.55 : h * 0.68, k = Math.min(w, h);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(px, py + k * 0.24, k * 0.2, k * 0.04, 0, 0, 7);
    g.fill();
    g.fillStyle = '#fbf7f0';
    g.beginPath();
    g.roundRect(px - k * 0.11, py - k * 0.14, k * 0.22, k * 0.38, k * 0.04);
    g.fill();
    g.fillStyle = s.ink;
    g.fillRect(px - k * 0.06, py - k * 0.23, k * 0.12, k * 0.09);
    g.fillRect(px - k * 0.07, py + k * 0.02, k * 0.14, k * 0.05);
    if (w > h * 1.4) {
      line(g, s.t, w * 0.36, h * 0.42, h * 0.24, s.ink, w * 0.58);
      if (s.t2) line(g, s.t2, w * 0.36, h * 0.68, h * 0.11, s.ink, w * 0.54, false);
    } else {
      line(g, s.t, w / 2, h * 0.17, Math.min(h * 0.14, w * 0.3), s.ink, w * 0.86);
      if (s.t2) line(g, s.t2, w / 2, h * 0.3, Math.min(h * 0.07, w * 0.14), s.ink, w * 0.84, false);
    }
  }
}
