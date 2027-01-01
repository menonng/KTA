// What makes one person in the street differ from the next beyond the body and the clothes
// (2026-12-25): a hair style over the model's own short or tied hair (a bob, long straight hair, a
// perm, a boy's fringe), glasses, a mask, a backpack, a shoulder bag. Rigid things on the head or the
// back, fitted to each body's own head, one instanced mesh per thing over the whole crowd, one
// material and one small painted atlas (one program, nothing downloaded). Only on people near the
// camera (render/humans.ts `near`); who has what is seeded per person.
//
// Shares are estimates (what one sees along a Seoul shopping street), not counts.
import * as THREE from 'three';
import { ACT } from './acts';
import type { HumanKind, NearBy, People } from './humans';
import { DECADES } from '../sim/regions';

const A = 512;
const R = { hair: [0, 0, 256, 256], frame: [256, 0, 32, 32], mask: [320, 0, 128, 64], pack: [0, 256, 256, 256], tote: [256, 256, 256, 256], strap: [256, 64, 64, 64], shell: [320, 192, 192, 64], cap: [320, 64, 192, 128] } as const;
type Region = keyof typeof R;

function paint() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = A;
  const g = cv.getContext('2d')!;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.clearRect(0, 0, A, A);
  {
    // Strands from the crown (top) to the tips: a solid sheet of hair, ending in pointed locks of
    // uneven length (whole locks, not frayed pixels: those read as dirt on the brow).
    const [x, y, w, h] = R.hair;
    g.save();
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    for (let px = w; px > 0; ) {
      const wd = Math.min(px, 5 + rnd() * 8), tip = h * (0.9 + rnd() * 0.095), root = h * (0.74 + rnd() * 0.08), lean = (rnd() - 0.5) * wd * 0.8;
      g.lineTo(x + px, y + root);
      g.quadraticCurveTo(x + px - wd * 0.1 + lean * 0.4, y + (root + tip) / 2, x + px - wd / 2 + lean, y + tip);
      g.quadraticCurveTo(x + px - wd * 0.9 + lean * 0.4, y + (root + tip) / 2, x + px - wd, y + root);
      px -= wd;
    }
    g.closePath();
    g.clip();
    g.fillStyle = '#808080';
    g.fillRect(x, y, w, h);
    for (let k = 0; k < 1500; k++) {
      const v = 70 + rnd() * 165, px = x + rnd() * w, bend = (rnd() - 0.5) * 10;
      g.strokeStyle = `rgba(${v},${v},${v},${0.25 + rnd() * 0.45})`;
      g.lineWidth = 0.5 + rnd() * 1.4;
      g.beginPath();
      g.moveTo(px, y);
      g.quadraticCurveTo(px + bend, y + h * 0.5, px + bend * 0.4, y + h);
      g.stroke();
    }
    g.restore();
    // darker at the parting and under the top layer
    const s = g.createLinearGradient(0, y, 0, y + h);
    s.addColorStop(0, 'rgba(0,0,0,.35)');
    s.addColorStop(0.12, 'rgba(0,0,0,0)');
    s.addColorStop(0.3, 'rgba(255,255,255,.12)');
    s.addColorStop(0.5, 'rgba(0,0,0,0)');
    s.addColorStop(1, 'rgba(0,0,0,.3)');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = s;
    g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'source-over';
  }
  const flat = (r: Region, col: string, grain = 0.1) => {
    const [x, y, w, h] = R[r];
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let k = 0; k < (w * h) / 5; k++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * grain})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 1.4, 1.4);
    }
  };
  flat('frame', '#d6d6d6', 0.05);
  flat('strap', '#c2c2c2', 0.2);
  {
    // A cap: twill panels, the seams between them, an eyelet in each, rows of stitching on the peak.
    flat('cap', '#cfcfcf', 0.16);
    const [x, y, w, h] = R.cap;
    g.strokeStyle = 'rgba(0,0,0,.4)';
    for (let k = 0; k <= 6; k++) g.strokeRect(x + (k * w) / 6, y, 0.5, h * 0.7);
    g.fillStyle = 'rgba(0,0,0,.5)';
    for (let k = 0; k < 6; k++) g.fillRect(x + ((k + 0.5) * w) / 6 - 1, y + h * 0.3, 2.5, 2.5);
    g.strokeStyle = 'rgba(0,0,0,.22)';
    g.setLineDash([3, 2]);
    for (let k = 0; k < 5; k++) g.strokeRect(x, y + h * (0.76 + k * 0.05), w, 0.5);
    g.setLineDash([]);
  }
  {
    // A folded mask: the seam across the middle, welded edges.
    flat('mask', '#f3f3f1', 0.04);
    const [x, y, w, h] = R.mask;
    g.fillStyle = 'rgba(0,0,0,.16)';
    g.fillRect(x, y + h * 0.36, w, 1.5);
    g.fillRect(x, y + h * 0.7, w, 1.5);
    g.strokeStyle = 'rgba(0,0,0,.18)';
    g.setLineDash([3, 2]);
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.setLineDash([]);
  }
  {
    // Backpack: woven cloth, a zip round the top, a pocket with its own, a leather patch.
    flat('pack', '#bdbdbd', 0.22);
    const [x, y, w, h] = R.pack;
    g.strokeStyle = 'rgba(0,0,0,.55)';
    g.lineWidth = 3;
    g.strokeRect(x + 22, y + 26, w - 44, 60);
    g.strokeRect(x + 26, y + h * 0.5, w - 52, h * 0.4);
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 1;
    g.setLineDash([2, 2]);
    g.strokeRect(x + 22, y + 26, w - 44, 60);
    g.strokeRect(x + 26, y + h * 0.5, w - 52, h * 0.4);
    g.setLineDash([]);
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(x + w / 2 - 17, y + 98, 34, 20);
  }
  {
    // Cloth bag: canvas with a stitched hem and a small printed block.
    flat('tote', '#d4d2cc', 0.2);
    const [x, y, w, h] = R.tote;
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 1.5;
    g.setLineDash([4, 3]);
    g.strokeRect(x + 5, y + 14, w - 10, h - 20);
    g.setLineDash([]);
    g.fillStyle = 'rgba(30,30,34,.75)';
    g.fillRect(x + w * 0.3, y + h * 0.42, w * 0.4, h * 0.05);
    g.fillRect(x + w * 0.36, y + h * 0.52, w * 0.28, h * 0.035);
  }
  {
    // Suitcase: a hard shell with upright ribs, scuffed, a seam round the middle.
    flat('shell', '#cfcfcf', 0.05);
    const [x, y, w, h] = R.shell;
    for (let i = 0; i < 16; i++) {
      const u = x + 8 + (i * (w - 16)) / 16;
      g.fillStyle = 'rgba(0,0,0,.28)';
      g.fillRect(u, y + 4, 2, h - 8);
      g.fillStyle = 'rgba(255,255,255,.3)';
      g.fillRect(u + 2, y + 4, 2, h - 8);
    }
    g.fillStyle = 'rgba(0,0,0,.5)';
    g.fillRect(x, y, w, 2), g.fillRect(x, y + h - 2, w, 2);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const inRegion = (geo: THREE.BufferGeometry, r: Region) => {
  const [x, y, w, h] = R[r];
  const g = geo.index ? geo.toNonIndexed() : geo, uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / A, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / A);
  return g;
};
function merged(parts: THREE.BufferGeometry[]) {
  const out = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = parts.map((p) => p.getAttribute(k).array as Float32Array), all = new Float32Array(a.reduce((s, q) => s + q.length, 0));
    let o = 0;
    for (const q of a) all.set(q, o), (o += q.length);
    out.setAttribute(k, new THREE.BufferAttribute(all, n));
  }
  return out;
}

const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** A hair style in the head's own measure: x 1 at the temples, y 0 at the brow and 1 at the crown, z 1 at the brow and -1 at the back. */
interface Style {
  /** How low the fringe comes at the middle of the brow and beside it, and the hair at the sides and back (y). */
  mid: number;
  fringe: number;
  side: number;
  back: number;
  /** Volume over the skull, and how it opens out below. */
  vol: number;
  flare: number;
  /** Waves: depth, and how many down the length. */
  wave?: number;
  waves?: number;
}
const STYLES: Record<string, Style> = {
  bob: { mid: 0.12, fringe: 0.06, side: -1.12, back: -1.2, vol: 1.1, flare: 0.05 },
  long: { mid: 0.62, fringe: 0.2, side: -2.0, back: -2.5, vol: 1.09, flare: 0.02 },
  longbang: { mid: 0.1, fringe: 0.04, side: -1.8, back: -2.4, vol: 1.09, flare: 0.03 },
  perm: { mid: 0.5, fringe: 0.12, side: -1.5, back: -1.7, vol: 1.17, flare: 0.16, wave: 0.07, waves: 7 },
  // men: the fringe down to the brow, sides over the tops of the ears, the nape short
  fringe: { mid: 0.1, fringe: 0.06, side: -0.12, back: -0.62, vol: 1.12, flare: -0.05 },
  curls: { mid: 0.16, fringe: 0.12, side: 0.0, back: -0.55, vol: 1.2, flare: -0.02, wave: 0.06, waves: 5 },
};

function hair(s: Style) {
  const NU = 30, NV = 13, parts: THREE.BufferGeometry[] = [];
  for (const layer of [0, 1]) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, f = (u - 0.5) * 2 * Math.PI, a = Math.abs(f); // 0 at the front, ±π at the back
      // The hem: fringe in front, the sides from the temple back.
      const front = lerp(s.mid, s.fringe, sstep(0.05, 0.75, a));
      const low = lerp(s.side, s.back, sstep(1.5, 2.6, a));
      const hem = lerp(front, low, sstep(0.86, 1.12, a)) + 0.035 * Math.sin(i * 2.3 + layer) * (a > 1 ? 1 : 0.4);
      for (let j = 0; j <= NV; j++) {
        const t = j / NV;
        // Down over the skull to the brow line, then hanging.
        const top = Math.PI / 2, y0 = 1.0, skull = Math.min(1, t / 0.55);
        const ang = top * (1 - skull * (hem > 0 ? 1 - hem * 0.62 : 1));
        let r = Math.cos(ang), y = Math.sin(ang) * y0;
        if (hem <= 0 && t > 0.55) (r = 1), (y = (hem * (t - 0.55)) / 0.45);
        else if (hem > 0) (r = Math.cos(top * (1 - t) + Math.asin(Math.min(1, hem)) * t)), (y = Math.sin(top * (1 - t) + Math.asin(Math.min(1, hem)) * t));
        const hang = Math.max(0, -y), wv = s.wave ? s.wave * Math.sin(t * Math.PI * 2 * (s.waves ?? 4) + i * 1.9) * sstep(0.1, 0.5, t) : 0;
        const vol = (layer ? s.vol - 0.045 : s.vol) + s.flare * Math.min(1, hang * 1.2) + wv;
        // (round the neck the lengths come in; on the crown a little height at the parting)
        const inward = 1 - 0.16 * sstep(0.8, 1.9, hang) * (a > 2 ? 0.4 : 1);
        const tw = f + (layer ? 0.06 : 0) + 0.03 * Math.sin(j * 1.7 + i);
        pos.push(Math.sin(tw) * r * vol * inward, y * (y > 0 ? 1 + (vol - 1) * 0.8 : 1), Math.cos(tw) * r * vol * inward);
        // (an open brow: the hair's edge is brushed back, no locks hang there)
        uv.push((u + layer * 0.37) % 1.0001, 1 - t * (s.mid > 0.4 ? lerp(0.72, 1, sstep(0.7, 1.3, a)) : 1));
      }
    }
    const W = NV + 1;
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) idx.push(i * W + j, i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j, i * W + j + 1, (i + 1) * W + j + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(inRegion(g, 'hair'));
  }
  return merged(parts);
}

/** A ball cap in the head's own measure (as the hair): six panels down to the brow, the peak ahead. */
function ballCap() {
  const NU = 24, NV = 7, NB = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const quad = (o: number, w: number, i: number, j: number) => idx.push(o + i * w + j, o + i * w + j + 1, o + (i + 1) * w + j, o + (i + 1) * w + j, o + i * w + j + 1, o + (i + 1) * w + j + 1);
  for (let i = 0; i <= NU; i++)
    for (let j = 0; j <= NV; j++) {
      const f = (i / NU - 0.5) * 2 * Math.PI, t = j / NV, low = Math.abs(f) > 1.6 ? 0.12 : 0.3, a = lerp(Math.PI / 2, Math.asin(low), t);
      const r = Math.pow(Math.cos(a), 0.8) * 1.17;
      pos.push(Math.sin(f) * r, Math.sin(a) * 1.17 - 0.02, Math.cos(f) * r);
      uv.push(i / NU, 1 - t * 0.7);
    }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) quad(0, NV + 1, i, j);
  const o = pos.length / 3;
  for (let i = 0; i <= NB; i++)
    for (let j = 0; j <= 3; j++) {
      const s = (i / NB) * 2 - 1, f = s * 0.95, t = j / 3, reach = 0.72 * Math.sqrt(Math.max(0, 1 - s * s * 0.96));
      pos.push(Math.sin(f) * 1.13, 0.31 - 0.16 * t * reach - 0.14 * s * s * (0.3 + t), Math.cos(f) * 1.13 + reach * t);
      uv.push(i / NB, 0.26 * (1 - t));
    }
  for (let i = 0; i < NB; i++) for (let j = 0; j < 3; j++) quad(o, 4, i, j);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return inRegion(g, 'cap');
}

/** A gat (hanbok visitors): a tall crown of black horsehair and a wide thin brim, in metres about the crown of the head. */
function gat() {
  const crown = new THREE.CylinderGeometry(0.062, 0.078, 0.13, 20, 1, true).translate(0, 0.095, 0), top = new THREE.CircleGeometry(0.062, 20).rotateX(-Math.PI / 2).translate(0, 0.16, 0);
  const brim = new THREE.LatheGeometry([new THREE.Vector2(0.076, 0.032), new THREE.Vector2(0.15, 0.03), new THREE.Vector2(0.225, 0.012)], 28);
  return merged([crown, top, brim].map((g) => inRegion(g, 'strap')));
}

/** Glasses about the point between the eyes, on the face's surface (+z ahead). */
function glasses(round: boolean) {
  const parts: THREE.BufferGeometry[] = [], r = round ? 0.0235 : 0.022;
  for (const s of [1, -1]) {
    const ring = new THREE.TorusGeometry(r, 0.0021, 5, round ? 18 : 8);
    if (!round) ring.rotateZ(Math.PI / 8).scale(1.12, 0.84, 1);
    parts.push(inRegion(ring.rotateY(s * 0.12).translate(s * 0.032, -0.004, 0.009), 'frame'));
    // (the arm: from the rim's outer edge along the temple to the ear)
    parts.push(inRegion(new THREE.BoxGeometry(0.0022, 0.0036, 0.088).rotateY(-s * 0.17).translate(s * 0.0655, 0.004, -0.036), 'frame'));
  }
  parts.push(inRegion(new THREE.BoxGeometry(0.018, 0.0028, 0.003).translate(0, 0.0, 0.0115), 'frame'));
  return merged(parts);
}

/** A folded mask about the nose's tip: over the nose, round the cheeks, under the chin; loops to the ears. */
function mask() {
  const NU = 14, NV = 8, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++)
    for (let j = 0; j <= NV; j++) {
      const u = (i / NU) * 2 - 1, v = j / NV, w = lerp(0.036, 0.062, sstep(0, 0.45, v)) * (1 - 0.3 * sstep(0.6, 1, v));
      const x = u * w, y = 0.022 - 0.092 * v * (1 - 0.18 * u * u);
      const nose = 0.009 * (1 - Math.min(1, Math.abs(v - 0.36) / 0.64)) - 0.012 * sstep(0.25, 0, v) - 0.02 * sstep(0.6, 1, v);
      pos.push(x, y, nose - 0.062 * u * u * (w / 0.062));
      uv.push(i / NU, 1 - v);
    }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) idx.push(i * (NV + 1) + j, i * (NV + 1) + j + 1, (i + 1) * (NV + 1) + j, (i + 1) * (NV + 1) + j, i * (NV + 1) + j + 1, (i + 1) * (NV + 1) + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const parts = [inRegion(g, 'mask')];
  for (const s of [1, -1]) for (const [y0, y1] of [[0.0, 0.03], [-0.045, 0.0]]) {
    const a = new THREE.Vector3(s * 0.058, y0, -0.06), b = new THREE.Vector3(s * 0.078, y1, -0.108), d = b.clone().sub(a);
    parts.push(inRegion(new THREE.BoxGeometry(0.0022, 0.0022, d.length()).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), 'frame'));
  }
  return merged(parts);
}

/** A soft box: a cube's faces pushed towards an ellipsoid. */
function soft(w: number, h: number, d: number, round: number) {
  const g = new THREE.BoxGeometry(2, 2, 2, 6, 7, 4), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], n = Math.pow(Math.abs(x) ** 5 + Math.abs(y) ** 5 + Math.abs(z) ** 5, 1 / 5), k = lerp(1, 1 / n, round);
    p.setXYZ(i, (x * k * w) / 2, (y * k * h) / 2, (z * k * d) / 2);
  }
  g.computeVertexNormals();
  return g;
}
/** Backpack about the middle of the back (+z ahead): the bag, its pocket, the straps over the shoulders. */
export function pack() {
  // (narrower and flatter towards the top, its front bellied)
  const shape = (g: THREE.BufferGeometry) => {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) + 0.24) / 0.42)), k = 1 - 0.24 * t * t, d = 1 - 0.42 * t * t; p.setX(i, p.getX(i) * k), p.setZ(i, (p.getZ(i) + 0.02) * d - 0.02); }
    g.computeVertexNormals();
    return g;
  };
  const parts = [inRegion(shape(soft(0.29, 0.42, 0.17, 1).rotateY(Math.PI).translate(0, -0.03, -0.09)), 'pack'), inRegion(shape(soft(0.22, 0.2, 0.07, 1).rotateY(Math.PI).translate(0, -0.13, -0.165)), 'pack')];
  parts.push(inRegion(new THREE.TorusGeometry(0.03, 0.005, 5, 10, Math.PI).translate(0, 0.17, -0.06), 'strap'));
  return merged(parts);
}
/** Suitcase on four wheels, upright, its drawn-out handle at y 1 (the hand's height once scaled). */
function suitcase() {
  const rod = (x: number) => inRegion(new THREE.BoxGeometry(0.012, 0.36, 0.01).translate(x, 0.82, -0.075), 'frame');
  const parts = [inRegion(soft(0.43, 0.6, 0.25, 0.62).translate(0, 0.37, 0), 'shell'), rod(0.075), rod(-0.075), inRegion(soft(0.19, 0.03, 0.035, 0.8).translate(0, 1, -0.075), 'strap'), inRegion(new THREE.TorusGeometry(0.05, 0.009, 5, 8, Math.PI).translate(0, 0.665, 0.03), 'strap')];
  for (const x of [0.16, -0.16]) for (const z of [0.085, -0.085]) parts.push(inRegion(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 9).rotateZ(Math.PI / 2).translate(x, 0.027, z), 'strap'));
  return merged(parts);
}
/** Cloth bag on the left shoulder, hanging by the hip from the strap at 0. */
function tote() {
  const parts = [inRegion(soft(0.055, 0.34, 0.3, 0.5).translate(0.03, -0.53, 0), 'tote')];
  for (const s of [1, -1]) {
    const a = new THREE.Vector3(0, 0.0, s * 0.02), b = new THREE.Vector3(0.03, -0.37, s * 0.08), d = b.clone().sub(a);
    parts.push(inRegion(new THREE.BoxGeometry(0.004, d.length(), 0.022).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), 'strap'));
  }
  return merged(parts);
}

/** Bodies whose own hair is short or tied close: another style goes over it. */
const COVERS: Record<string, string[]> = {
  f_jacket: [], f_hood: [], f_suit: [], f_mid: [], f_cardigan: [], f_young: [],
  f_knot: ['bob', 'long', 'longbang', 'perm'], f_tied: ['bob', 'longbang', 'perm'], f_bun: ['bob', 'long', 'longbang'],
  m_suit1: ['fringe'], m_shirt: ['fringe', 'curls'], m_hood1: ['fringe', 'curls'], m_casual: ['fringe', 'curls'], m_knit: ['fringe', 'curls'], m_tee: ['fringe', 'curls'], m_oxford: ['fringe'], m_young: ['fringe', 'curls'],
};

const HAIR = ['#17140f', '#17140f', '#17140f', '#1d1712', '#2c1d13', '#3a281b', '#5b4230', '#8d6a49', '#3b1413', '#141722'];
const FRAMES = ['#141416', '#141416', '#3a2415', '#b08a3c', '#a9adb3', '#6d5647'];
const MASKS = ['#f4f4f2', '#f4f4f2', '#f4f4f2', '#1b1b1e', '#1b1b1e', '#c9b7a5', '#8d949b'];
const PACKS = ['#1c1d21', '#1c1d21', '#26304a', '#4b4f55', '#59604a', '#8a7a62', '#7d3036', '#d8d2c6'];
const CASES = ['#2b2f36', '#2b2f36', '#a9adb3', '#31425c', '#7c3b3f', '#c9b79c', '#4f6b62', '#8f6d86', '#d9d6ce'];
const CAPS = ['#1b1c20', '#1b1c20', '#1b1c20', '#26304a', '#4c5140', '#c8b894', '#e0ddd5', '#57595e'];
const TOTES = ['#ddd6c4', '#ddd6c4', '#24262b', '#6f7a63', '#8b6a4c', '#4b5a75'];

type Thing = 'bob' | 'long' | 'longbang' | 'perm' | 'fringe' | 'curls' | 'round' | 'square' | 'mask' | 'pack' | 'tote' | 'cap' | 'gat' | 'case';
interface Look {
  of: HumanKind;
  hair: Thing | null;
  glasses: Thing | null;
  mask: boolean;
  cap: boolean;
  pack: boolean;
  tote: boolean;
  c: [hair: number, glasses: number, mask: number, bag: number];
}
/** A body's head: brow height, crown over it, half width, front and back (z), the nose's tip, where the glasses sit. */
interface Head {
  brow: number;
  up: number;
  half: number;
  mid: number;
  deep: number;
  nose: [number, number];
  glass: number;
  back: number;
  shoulder: [number, number, number];
}

export interface ExtrasCtx {
  /** The street's felt temperature (°C), dust in the air 0..1, the hour. */
  temp(): number;
  dust(): number;
  hour(): number;
}

export class Extras {
  readonly group = new THREE.Group();
  private meshes = new Map<Thing, THREE.InstancedMesh>();
  private n = new Map<Thing, number>();
  private heads = new Map<HumanKind, Head>();
  private looks = new Map<number, Look>();
  private m = new THREE.Matrix4();
  private b = new THREE.Matrix4();
  private c = new THREE.Color();
  private dayKey = '';
  private g = new THREE.Vector3();
  private f = new THREE.Vector3();
  private q = new THREE.Vector3();

  constructor(private people: People, private ctx: ExtrasCtx, cap = 72) {
    const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.62, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
    const geos: Record<Thing, THREE.BufferGeometry> = {
      bob: hair(STYLES.bob), long: hair(STYLES.long), longbang: hair(STYLES.longbang), perm: hair(STYLES.perm), fringe: hair(STYLES.fringe), curls: hair(STYLES.curls),
      round: glasses(true), square: glasses(false), mask: mask(), cap: ballCap(), gat: gat(), pack: pack(), tote: tote(), case: suitcase(),
    };
    for (const [k, g] of Object.entries(geos) as [Thing, THREE.BufferGeometry][]) {
      const im = new THREE.InstancedMesh(g, mat, cap);
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.count = 0;
      im.visible = false;
      im.frustumCulled = false;
      im.receiveShadow = true;
      this.meshes.set(k, im);
      this.group.add(im);
    }
    this.group.name = 'people:extras';
  }

  private head(k: HumanKind): Head {
    let h = this.heads.get(k);
    if (h) return h;
    const g = k.lods[0], pos = g.getAttribute('position'), bn = g.getAttribute('aBones'), wt = g.getAttribute('aWeights'), ix = g.getIndex()!;
    const e = k.eye.p, pts: [number, number, number][] = [], seen = new Set<number>();
    for (let q = 0; q < ix.count; q++) {
      const v = ix.getX(q);
      if (seen.has(v)) continue;
      seen.add(v);
      let w = 0;
      for (let i = 0; i < 4; i++) if (bn.getComponent(v, i) === k.eye.bone) w += wt.getComponent(v, i);
      if (w > 0.6) pts.push([pos.getX(v), pos.getY(v), pos.getZ(v)]);
    }
    // (a few hair cards stick out: not the very last vertex)
    const most = (a: number[], share = 0.03) => a.sort((x, y) => y - x)[Math.floor(a.length * share)] ?? 0;
    const top = most(pts.map((p) => p[1]), 0.004);
    const front = most(pts.filter((p) => Math.abs(p[0]) < 0.045 && Math.abs(p[1] - e.y - 0.03) < 0.012).map((p) => p[2]), 0.05) || e.z;
    const back = -most(pts.filter((p) => Math.abs(p[1] - e.y - 0.03) < 0.03).map((p) => -p[2]));
    const half = most(pts.filter((p) => p[1] > e.y + 0.015 && p[1] < e.y + 0.06).map((p) => Math.abs(p[0])), 0.06) || 0.075;
    let nose: [number, number] = [e.y - 0.035, e.z + 0.02];
    for (const p of pts) if (Math.abs(p[0]) < 0.012 && p[1] > e.y - 0.06 && p[1] < e.y - 0.015 && p[2] > nose[1]) nose = [p[1], p[2]];
    const glass = most(pts.filter((p) => Math.abs(p[0]) < 0.012 && Math.abs(p[1] - e.y) < 0.01).map((p) => p[2]), 0.05) || e.z;
    // The back at the shoulder blades, for a backpack; the top of the left shoulder, for a bag.
    let bz = 0;
    const cy = k.pivot(3).y;
    for (let v = 0; v < pos.count; v++) if (Math.abs(pos.getX(v)) < 0.1 && Math.abs(pos.getY(v) - cy - 0.02) < 0.05 && pos.getZ(v) < bz && bn.getComponent(v, 0) < 4) bz = pos.getZ(v);
    const s = k.pivot(7), cl = k.pivot(6);
    h = { brow: e.y + 0.028, up: Math.max(0.09, top - e.y - 0.028), half: Math.min(0.095, half), mid: (front + back) / 2, deep: Math.min(0.125, (front - back) / 2), nose, glass, back: bz, shoulder: [(s.x * 2 + cl.x) / 3, s.y + 0.065, (s.z + cl.z) / 2] };
    this.heads.set(k, h);
    return h;
  }

  private look(i: number, kind: HumanKind): Look {
    const old = this.looks.get(i);
    if (old && old.of === kind) return old;
    const H = (k: number) => {
      let t = Math.imul(i + 1 + k * 7919, 0x9e3779b1);
      t = Math.imul(t ^ (t >>> 16), 0x85ebca6b);
      t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
      return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
    };
    const age = DECADES[this.people.ageOf[i]], f = kind.sex === 'f', young = age === '10s' || age === '20s', old60 = age === '60s' || age === '70up', kid = age === 'child';
    const styles = COVERS[kind.variant] ?? [];
    const cold = this.ctx.temp() < 5, dusty = this.ctx.dust() > 0.4, hour = this.ctx.hour();
    const student = (age === '10s' ? 0.75 : age === '20s' ? 0.3 : kid ? 0.4 : age === '30s' ? 0.16 : 0.07) * (hour > 21 ? 0.6 : 1);
    const pk = !old60 && H(5) < student && !/padding|coat|f_long|suit/.test(kind.variant);
    const l: Look = {
      of: kind,
      // (the model's own style now and then)
      hair: styles.length && !old60 && H(1) < 0.85 ? (styles[Math.floor(H(2) * styles.length)] as Thing) : null,
      glasses: kid ? null : H(3) < (old60 ? 0.35 : young ? 0.3 : 0.38) * (f ? 0.6 : 1) ? (H(4) < 0.55 ? 'round' : 'square') : null,
      mask: !kid && H(6) < (dusty ? 0.6 : cold ? 0.17 : 0.09),
      cap: !kid && H(8) < (old60 ? (f ? 0.05 : 0.3) : young ? (f ? 0.09 : 0.16) : f ? 0.04 : 0.12),
      pack: pk,
      tote: !pk && !kid && f && H(7) < 0.3,
      c: [H(10), H(11), H(12), H(13)],
    };
    this.looks.set(i, l);
    return l;
  }
  /** Debug: what person `i` has on. */
  of = (i: number) => this.looks.get(i);

  private put(k: Thing, at: THREE.Matrix4, col: string) {
    const n = this.n.get(k) ?? 0, im = this.meshes.get(k)!;
    if (n >= im.instanceMatrix.count) return;
    im.setMatrixAt(n, at);
    im.setColorAt(n, this.c.set(col));
    this.n.set(k, n + 1);
  }

  /** Per frame, after the people are drawn. */
  update() {
    this.n.clear();
    const P = this.people, M = this.m, B = this.b, t = new THREE.Matrix4();
    // (masks come and go with the weather, out of sight or not: a new day's look)
    const day = `${this.ctx.temp() < 5}|${this.ctx.dust() > 0.4}`;
    if (day !== this.dayKey) (this.dayKey = day), this.looks.clear();
    for (const p of P.near as readonly NearBy[]) {
      const k = p.h.kind, l = this.look(p.i, k), h = this.head(k), pick = (a: string[], u: number) => a[Math.floor(u * a.length) % a.length];
      const hat = p.hat || p.costume;
      if (p.costume && k.sex === 'm' && l.c[3] < 0.45) this.put('gat', M.makeTranslation(0, h.brow + h.up, h.mid).premultiply(P.headOf(p, B)), '#121214');
      if ((l.hair || l.cap) && !hat || l.glasses || l.mask) {
        P.headOf(p, B);
        if (l.hair && !hat) {
          // (its colour as the shader dyes the model's own: by the same shade)
          M.makeScale(h.half * 1.06, h.up, h.deep * 1.05).setPosition(0, h.brow, h.mid);
          this.put(l.hair, M.premultiply(B), p.grey ? '#6d6a66' : pick(HAIR, l.c[0]));
        }
        if (l.cap && !hat) this.put('cap', M.makeScale(h.half * 1.1, h.up * 1.02, h.deep * 1.08).setPosition(0, h.brow, h.mid).premultiply(B), pick(CAPS, l.c[3]));
        if (l.glasses) this.put(l.glasses, M.makeTranslation(0, k.eye.p.y, h.glass).premultiply(B), pick(FRAMES, l.c[1]));
        if (l.mask) this.put('mask', M.makeTranslation(0, h.nose[0], h.nose[1] + 0.004).premultiply(B), pick(MASKS, l.c[2]));
      }
      const act = P.actOf[p.i];
      if (act === ACT.roll && !p.costume) {
        // Upright under the left hand, a little out from the leg, turned as he goes.
        P.holdHand(p.h, 0, this.g, this.f, this.q);
        const e = p.h.m.elements, sc = Math.hypot(e[8], e[10]) || 1, up = Math.max(0.7, this.g.y - e[13]);
        t.makeRotationY(Math.atan2(e[8] / sc, e[10] / sc) + (l.c[1] - 0.5) * 0.3).setPosition(this.g.x + (e[0] / sc) * 0.05, e[13], this.g.z + (e[2] / sc) * 0.05);
        const big = 0.86 + 0.24 * l.c[2];
        this.put('case', M.makeScale(big, up, big).premultiply(t), pick(CASES, l.c[3]));
      }
      if ((l.pack && act !== ACT.packs || l.tote) && !p.costume) {
        P.holdBone(p.h, 3, B);
        if (l.pack) this.put('pack', M.makeTranslation(0, k.pivot(3).y - 0.02, h.back - p.thick).premultiply(B), pick(PACKS, l.c[3]));
        else if (p.thick < 0.03) {
          // Hangs plumb from the shoulder, whatever the chest does.
          t.copy(p.h.m).setPosition(0, 0, 0);
          const q = new THREE.Vector3(h.shoulder[0], h.shoulder[1] + p.thick, h.shoulder[2]).applyMatrix4(B);
          this.put('tote', M.copy(t).setPosition(q), pick(TOTES, l.c[3]));
        }
      }
    }
    for (const [k, im] of this.meshes) {
      im.count = this.n.get(k) ?? 0;
      im.visible = im.count > 0;
      if (im.count) (im.instanceMatrix.needsUpdate = true), (im.instanceColor!.needsUpdate = true);
    }
  }
}
