// Cloth textures, drawn when a piece is first worn (render/garment/*): each piece of clothing in
// play/clothes.ts has its own, from its cloth (jersey wales, knit ribs and cables, flannel check,
// oxford basket weave, quilting and down baffles, denim twill with fading, wool felt ...), its
// colours and its details (side seams, ribbed hems and cuffs, a button placket, a zip, a pouch
// pocket, jeans' pockets and stitching, a track stripe, small chest print in an invented brand).
// Colour and height (for the bump map) come out together. The layout follows the shell's texture
// rows (shell.ts ROW): torso, limbs, small parts; the weave is drawn to the body's real sizes so
// it stays square on the cloth.
import * as THREE from 'three';
import type { Cloth } from '../../play/clothes';
import { ROW, type Metrics } from './shell';

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Integer hash noise.
function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
const band = (x: number, period: number, width: number) => {
  const f = ((x % period) + period) % period;
  return f < width ? 1 : 0;
};

type Region = 0 | 1 | 2;

/**
 * Paint one piece's cloth into RGBA buffers (colour and height) of w x h at (ox, oy) in a canvas
 * `stride` pixels wide. Returns nothing; vector details are drawn by `details` afterwards.
 */
export function paintCloth(c: Cloth, m: Metrics, col: Uint8ClampedArray, hgt: Uint8ClampedArray, stride: number, ox: number, oy: number, w: number, h: number) {
  const A = hex(c.col), B = hex(c.col2 ?? c.col);
  const s = c.shape, fab = c.fabric;
  const seed = c.id.length * 131 + c.id.charCodeAt(0);
  for (let py = 0; py < h; py++) {
    const v = 1 - (py + 0.5) / h;
    const reg: Region = v < ROW.torso[1] ? 0 : v < ROW.limb[1] ? 1 : 2;
    const r = reg === 0 ? ROW.torso : reg === 1 ? ROW.limb : ROW.part;
    const vr = (v - r[0]) / (r[1] - r[0]);
    const [Wm, Hm] = reg === 0 ? m.torso : reg === 1 ? m.limb : m.part;
    // Texels per mm on this row (u: around, v: along).
    const mmU = (Wm * 1000) / w, mmV = (Hm * 1000) / ((r[1] - r[0]) * h);
    for (let px = 0; px < w; px++) {
      const u = (px + 0.5) / w;
      const X = u * Wm * 1000, Y = vr * Hm * 1000; // mm
      let k = 1, mix2 = 0, ht = 0.5;
      const n1 = vnoise(px * 0.35, py * 0.35, seed), n2 = hash(px, py, seed);
      switch (fab) {
        case 'jersey':
          k = 0.96 + 0.06 * (px % 2) + 0.05 * (n1 - 0.5);
          ht = 0.45 + 0.1 * (px % 2);
          break;
        case 'sweat':
        case 'fleece':
          k = 0.93 + 0.12 * n1 + 0.06 * (n2 - 0.5);
          ht = 0.4 + 0.3 * n2;
          break;
        case 'knit': {
          const rib = Math.floor(X / 4.5) % 2;
          k = 0.86 + 0.12 * rib + 0.04 * (n2 - 0.5);
          ht = 0.3 + 0.4 * rib;
          // Cables down the front: twisted ropes either side of the middle.
          const dc = Math.min(Math.abs(u - 0.44), Math.abs(u - 0.56)) * Wm * 1000;
          if (reg === 0 && dc < 22) {
            const t = (Y / 38 + (dc / 22) * 0.5 * (u < 0.5 ? 1 : -1)) % 1;
            const rope = Math.abs(Math.sin(t * Math.PI * 2 + (dc / 22) * 3 * (u < 0.5 ? 1 : -1)));
            k = 0.8 + 0.25 * rope;
            ht = 0.2 + 0.7 * rope;
          }
          break;
        }
        case 'check': {
          const bx = band(X, 64, 24), by = band(Y, 64, 24);
          mix2 = 0.45 * bx + 0.45 * by;
          const thin = band(X + 40, 64, 2.5) || band(Y + 40, 64, 2.5);
          k = 0.95 + 0.06 * ((px + py) % 3 === 0 ? 1 : 0) + (thin ? 0.22 : 0);
          ht = 0.45 + 0.1 * ((px + py) % 2);
          break;
        }
        case 'silk': {
          // Satin with a woven medallion every 120 mm; on a skirt the gathers of the waist run down.
          const mx = (((X % 120) + 120) % 120) - 60, my = (((Y + (Math.floor(X / 120) % 2) * 60) % 120 + 120) % 120) - 60, rr = Math.hypot(mx, my);
          const petal = rr < 30 && Math.abs(Math.cos(Math.atan2(my, mx) * 3)) * 26 > rr - 3 ? 1 : 0;
          const fold = s.bell && reg === 0 && s.bell > 0.2 ? 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 22 + n1 * 1.5) : 0.6;
          k = 0.84 + 0.05 * petal + 0.14 * fold + 0.03 * (n2 - 0.5);
          ht = 0.25 + 0.5 * fold + 0.08 * petal;
          // Gold print round the hem of a chima: a band of flowers between two lines.
          if (s.skirt !== undefined && reg === 0 && s.skirt > 0.7) {
            const g = Y - 34;
            const line = Math.abs(g) < 3 || Math.abs(g - 78) < 3;
            const fx = (((X % 64) + 64) % 64) - 32, fy = g - 39, fr = Math.hypot(fx, fy);
            if (line || (fr < 24 && Math.abs(Math.cos(Math.atan2(fy, fx) * 2.5)) * 24 > fr && fr > 5)) {
              mix2 = 0.8;
              k = 1;
            }
          }
          break;
        }
        case 'oxford':
          k = 0.95 + 0.07 * ((Math.floor(px / 2) + Math.floor(py / 2)) % 2) + 0.03 * (n2 - 0.5);
          mix2 = 0.25 * (px % 2);
          ht = 0.4 + 0.2 * ((Math.floor(px / 2) + Math.floor(py / 2)) % 2);
          break;
        case 'quilt': {
          const per = 70, f = ((Y % per) + per) % per;
          const puff = Math.pow(Math.sin((Math.PI * f) / per), 0.6);
          const stitch = f < 2.2 * mmV ? 1 : 0;
          k = 0.8 + 0.22 * puff - 0.25 * stitch;
          ht = puff * 0.9;
          break;
        }
        case 'down': {
          const per = reg === 1 ? 75 : 105, f = ((Y % per) + per) % per;
          const puff = Math.pow(Math.sin((Math.PI * f) / per), 0.5);
          k = 0.72 + 0.32 * puff + 0.03 * (n1 - 0.5);
          if (f < 1.8 * mmV) k *= 0.7;
          ht = puff;
          break;
        }
        case 'denim': {
          const tw = (px + py) % 3 === 0 ? 1 : 0;
          k = 0.9 + 0.1 * tw + 0.08 * (n2 - 0.5) + 0.08 * (n1 - 0.5);
          // Worn lighter down the thigh fronts and at the knees.
          if (reg === 1) {
            const front = Math.max(0, 1 - Math.abs(u - 0.5) / 0.22);
            const fade = front * (Math.exp(-(((vr - 0.25) / 0.14) ** 2)) * 0.35 + Math.exp(-(((vr - 0.52) / 0.07) ** 2)) * 0.2);
            k += fade * (0.5 + 0.5 * n1);
          }
          ht = 0.4 + 0.25 * tw;
          break;
        }
        case 'twill':
        case 'canvas':
          k = 0.95 + 0.06 * ((px + (fab === 'twill' ? py : 0)) % 2) + 0.05 * (n2 - 0.5);
          ht = 0.45 + 0.1 * ((px + py) % 2);
          break;
        case 'wool':
          k = 0.92 + 0.12 * vnoise(px * 0.15, py * 0.15, seed + 3) + 0.05 * (n2 - 0.5);
          ht = 0.4 + 0.3 * n1;
          break;
        case 'flannel': {
          const st = band(X, 24, Math.max(2.4, mmU * 1.2));
          mix2 = st ? 0.85 : 0;
          k = 0.94 + 0.1 * n1;
          ht = 0.45 + 0.2 * n1;
          break;
        }
        case 'leather':
          k = 0.97 + 0.05 * vnoise(px * 0.6, py * 0.6, seed + 7);
          ht = 0.45 + 0.15 * n1;
          break;
        case 'rubber':
          k = 0.96 + 0.04 * n1;
          ht = 0.5;
          break;
        case 'cap':
          k = 0.94 + 0.07 * ((px + py) % 3 === 0 ? 1 : 0);
          ht = 0.45;
          break;
        case 'beanie': {
          const rib = Math.floor(px / 3) % 2;
          k = 0.84 + 0.18 * rib + 0.04 * (n2 - 0.5);
          ht = 0.25 + 0.5 * rib;
          break;
        }
      }
      // Ribbed hems, cuffs and neckband.
      if (s.rib || s.neck === 'crew') {
        const hemBand = reg === 0 && vr < 0.075 && s.rib;
        const cuffBand = reg === 1 && vr > 0.93 && s.rib;
        const neckBand = reg === 0 && vr > 0.955 && s.neck === 'crew';
        if (hemBand || cuffBand || neckBand) {
          const rib = Math.floor(X / 3) % 2;
          k = 0.86 + 0.16 * rib;
          ht = 0.3 + 0.5 * rib;
        }
      }
      // Side seams on the torso and the inside seam of sleeves and legs.
      if (fab !== 'knit' && fab !== 'beanie' && fab !== 'rubber') {
        const seamU = reg === 0 ? Math.min(Math.abs(u - 0.25), Math.abs(u - 0.75)) : reg === 1 ? Math.min(u, 1 - u) : 1;
        if (seamU * Wm * 1000 < Math.max(1.6, mmU * 0.9)) {
          k *= 0.82;
          ht = 0.15;
        }
      }
      // Front opening: zip or button placket (tops and coats), fly (trousers).
      if (reg === 0 && (s.zip || s.buttons)) {
        const dx = Math.abs(u - 0.5) * Wm * 1000;
        if (s.zip && dx < 5) {
          const tooth = Math.floor(Y / 2.2) % 2;
          k = dx < 2.6 ? (tooth ? 1.6 : 0.9) : 0.55;
          mix2 = 0;
          ht = dx < 2.6 ? 0.8 : 0.2;
        } else if (s.buttons && dx < 16 && s.hem !== undefined) {
          if (Math.abs(dx - 15) < 1.2) {
            k *= 0.75;
            ht = 0.2;
          }
        }
      }
      if (reg === 1 && fab === 'sweat' && s.leg !== undefined) {
        // Track trousers: one piping down the outside.
        if (Math.abs(u - 0.25) * Wm * 1000 < 5) {
          mix2 = 1;
          k = 1;
        }
      }
      const o = ((oy + py) * stride + ox + px) * 4;
      for (let ch = 0; ch < 3; ch++) col[o + ch] = (A[ch] * (1 - mix2) + B[ch] * mix2) * k;
      col[o + 3] = 255;
      const hv = Math.max(0, Math.min(255, ht * 255));
      hgt[o] = hgt[o + 1] = hgt[o + 2] = hv;
      hgt[o + 3] = 255;
    }
  }
}

/** Vector details over the painted cloth (buttons, pockets, prints, stitching), on a 2D context. */
export function details(c: Cloth, m: Metrics, g: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const s = c.shape;
  const A = c.col, B = c.col2 ?? '#e8e4da';
  // Region rectangle in canvas pixels, and (u, vr) -> pixels.
  const R = (r: readonly [number, number]) => ({ y0: oy + (1 - r[1]) * h, y1: oy + (1 - r[0]) * h });
  const at = (r: readonly [number, number], u: number, vr: number): [number, number] => {
    const q = R(r);
    return [ox + u * w, q.y1 - vr * (q.y1 - q.y0)];
  };
  const torsoMM = (mm: number) => (mm / (m.torso[0] * 1000)) * w;
  const torsoV = (mm: number) => mm / (m.torso[1] * 1000);
  const lum = parseInt(A.slice(1), 16);
  const light = ((lum >> 16) & 255) * 0.3 + ((lum >> 8) & 255) * 0.59 + (lum & 255) * 0.11 > 140;
  g.save();
  if (s.hem !== undefined && s.buttons) {
    // Buttons down the placket.
    const n = Math.max(4, Math.round((m.torso[1] * 1000) / 85));
    for (let i = 1; i < n; i++) {
      const [x, y] = at(ROW.torso, 0.5, i / n);
      g.fillStyle = light ? 'rgba(60,55,50,0.75)' : 'rgba(225,220,210,0.8)';
      g.beginPath();
      g.arc(x, y, Math.max(1.2, torsoMM(5)), 0, Math.PI * 2);
      g.fill();
    }
  }
  if (c.fabric === 'silk' && s.hem !== undefined && s.neck === 'v') {
    // Hanbok: the white band inside the neck, the collar round it, the front lap crossing to the
    // side, and the ribbon tied on the chest (a cord on a dopo).
    const vN = (mm: number) => 1 - torsoV(mm);
    for (const [mm, w0, col] of [[10, 18, '#f6f4ee'], [34, 26, B]] as const) {
      g.fillStyle = col;
      const [, y] = at(ROW.torso, 0, vN(mm - w0 / 2));
      g.fillRect(ox, y, w, Math.max(1.5, torsoV(w0) * (R(ROW.torso).y1 - R(ROW.torso).y0)));
    }
    const [x0, y0] = at(ROW.torso, 0.5, vN(40)), [x1, y1] = at(ROW.torso, 0.42, s.skirt ? 0.02 : 0);
    g.strokeStyle = s.sleeve ? 'rgba(0,0,0,.28)' : B;
    g.lineWidth = Math.max(1.2, torsoMM(s.sleeve ? 3 : 14));
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    if (s.sleeve) {
      const [rx, ry] = at(ROW.torso, 0.535, vN(s.skirt ? 190 : 120));
      g.fillStyle = B;
      const len = torsoV(s.skirt ? 420 : 300) * (R(ROW.torso).y1 - R(ROW.torso).y0), wd = torsoMM(s.skirt ? 14 : 34);
      g.fillRect(rx - wd * 1.2, ry, wd, len);
      g.fillRect(rx + wd * 0.2, ry, wd, len * 0.8);
      g.fillRect(rx - wd * 1.6, ry - wd * 0.7, wd * 3.4, wd);
      if (s.skirt) g.fillRect(ox, ry - wd * 0.7, w, wd * 0.8);
    }
  }
  if (s.pocket && s.hem !== undefined) {
    // Pouch pocket: a trapezoid low on the front, stitched.
    const [x0, yb] = at(ROW.torso, 0.5, torsoV(90));
    const [, yt] = at(ROW.torso, 0.5, torsoV(270));
    const hw = torsoMM(120), tw = torsoMM(85);
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = Math.max(1, torsoMM(2.5));
    g.beginPath();
    g.moveTo(x0 - hw, yb);
    g.lineTo(x0 - tw, yt);
    g.lineTo(x0 + tw, yt);
    g.lineTo(x0 + hw, yb);
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.08)';
    g.fill();
  }
  if (s.hood && c.fabric !== 'down') {
    // Drawstring holes and two flat cords at the neck.
    for (const sx of [-1, 1]) {
      const [x, y] = at(ROW.torso, 0.5 + (sx * 0.035 * 1) / m.torso[0], 0.93);
      g.fillStyle = 'rgba(30,30,30,0.6)';
      g.beginPath();
      g.arc(x, y, Math.max(1, torsoMM(3)), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#e9e6de';
      g.lineWidth = Math.max(1.2, torsoMM(6));
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + sx * torsoMM(4), y + (torsoV(170) * (R(ROW.torso).y1 - R(ROW.torso).y0)));
      g.stroke();
    }
  }
  if (c.print && s.hem !== undefined) {
    // Small print on the left chest (the wearer's left: towards +x, u above 0.5).
    const [x, y] = at(ROW.torso, 0.5 + 0.09 / m.torso[0], 0.8);
    g.fillStyle = B;
    g.font = `800 ${Math.max(6, torsoMM(18))}px "Pretendard", "Noto Sans KR", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.globalAlpha = 0.9;
    g.fillText(c.print, x, y);
    g.globalAlpha = 1;
  }
  if (c.fabric === 'denim') {
    // Jeans: back pockets, front pocket curves, the fly's J-stitch, belt loops, hem stitching (gold thread).
    const st = (pts: [number, number][]) => {
      g.strokeStyle = B;
      g.globalAlpha = 0.8;
      g.lineWidth = Math.max(1, torsoMM(1.6));
      g.setLineDash([Math.max(2, torsoMM(4)), Math.max(1.5, torsoMM(3))]);
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    };
    const top = 0.95;
    for (const uc of [0.07, 0.93]) {
      const pw = 0.065;
      st([at(ROW.torso, uc - pw, top - 0.15), at(ROW.torso, uc - pw, top - 0.55), at(ROW.torso, uc, top - 0.65), at(ROW.torso, uc + pw, top - 0.55), at(ROW.torso, uc + pw, top - 0.15), at(ROW.torso, uc - pw, top - 0.15)]);
    }
    for (const sx of [-1, 1]) st([at(ROW.torso, 0.5 + sx * 0.06, top - 0.05), at(ROW.torso, 0.5 + sx * 0.1, top - 0.32), at(ROW.torso, 0.5 + sx * 0.17, top - 0.38)]);
    st([at(ROW.torso, 0.5, top - 0.02), at(ROW.torso, 0.52, top - 0.02), at(ROW.torso, 0.52, top - 0.6), at(ROW.torso, 0.5, top - 0.7)]);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (const u of [0.1, 0.3, 0.42, 0.58, 0.7, 0.9]) {
      const [x, y] = at(ROW.torso, u, 1);
      g.fillRect(x - torsoMM(5), y, torsoMM(10), (R(ROW.torso).y1 - R(ROW.torso).y0) * torsoV(45));
    }
    const [, yh] = at(ROW.limb, 0, 0.97);
    g.fillStyle = B;
    g.globalAlpha = 0.5;
    g.fillRect(ox, yh, w, 1);
    g.globalAlpha = 1;
  }
  if (c.fabric === 'leather' && s.shoe) {
    // Sneaker: lacing over the instep, a toe cap line, a heel tab.
    g.strokeStyle = 'rgba(60,60,60,0.55)';
    g.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = at(ROW.limb, 0.44, 0.3 + i * 0.09), [x1, y1] = at(ROW.limb, 0.56, 0.34 + i * 0.09);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.moveTo(x1, y0);
      g.lineTo(x0, y1);
      g.stroke();
    }
    g.fillStyle = 'rgba(170,160,145,0.6)';
    const [, ys] = at(ROW.limb, 0, 0.12);
    g.fillRect(ox, ys, w, Math.max(2, h * 0.012));
  }
  if (s.shoe === 'slide') {
    // White ribbed sock tops on the limb row, the slide's strap a little lighter with an emboss.
    const [, y] = at(ROW.part, 0, 0.62);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(ox, y, w, Math.max(2, h * 0.01));
  }
  g.restore();
}

/** The piece's own textures: colour (sRGB) and height (bump). */
export function clothTextures(c: Cloth, m: Metrics, size: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const hv = document.createElement('canvas');
  hv.width = hv.height = size;
  const g = cv.getContext('2d')!, gh = hv.getContext('2d')!;
  const ci = g.createImageData(size, size), hi = gh.createImageData(size, size);
  if (c.shape.shoe === 'slide') {
    // Socks (limb row) in the second colour, slides (part row) in the first.
    paintCloth({ ...c, col: c.col2 ?? '#f2f1ec', fabric: 'jersey', shape: { ...c.shape, rib: true } }, m, ci.data, hi.data, size, 0, 0, size, size);
    const part = { ...c };
    const tmpC = new Uint8ClampedArray(size * size * 4), tmpH = new Uint8ClampedArray(size * size * 4);
    paintCloth(part, m, tmpC, tmpH, size, 0, 0, size, size);
    const y1 = Math.ceil((1 - ROW.part[0]) * size);
    ci.data.set(tmpC.subarray(0, y1 * size * 4));
    hi.data.set(tmpH.subarray(0, y1 * size * 4));
  } else paintCloth(c, m, ci.data, hi.data, size, 0, 0, size, size);
  g.putImageData(ci, 0, 0);
  gh.putImageData(hi, 0, 0);
  details(c, m, g, 0, 0, size, size);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(hv);
  bump.wrapS = THREE.RepeatWrapping;
  return { map, bump };
}
