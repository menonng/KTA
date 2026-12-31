// Finishes of the station boxes (sim/stationlooks.ts): wall and column claddings, floors and
// ceilings, as the photographs of the real halls show them. Bricks and setts are Poly Haven's
// photographs (CC0); tiles, panels, slabs and ceiling trays are laid piece by piece
// (render/stationtiles.ts).
//
// Walls and columns map u in 2.4 m and v in 3.2 m of height; floors map 2.4 m both ways in the
// frame of their space; ceilings map 2.4 m across the light lines and 2.4 m along them.

import * as THREE from 'three';
import { bmMaterial, type BmTexId } from './bmtex';
import { stationCeiling, stationSurface } from './stationlook';
import { pieceTex, type PieceSpec, type PieceTex } from './stationtiles';
import { CEILS, FLOORS, WALLS, type CeilKind, type CeilSpec, type Finish, type FloorKind } from '../sim/stationlooks';

/**
 * Red brick laid in a diagonal fret with paler bricks (the stair walls of 서울역 Line 4): the
 * brick photo with the fret drawn over it. The texture spans 4 m (the 2 m photo twice); the
 * fret's cell is 0.94 m, turned 45°, so three of its diagonals fit the texture and it repeats.
 */
function brickFretTex() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#7a3a2c';
  g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    const w = S / 2;
    const photo = () => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) g.drawImage(img, i * w, j * w, w, w); };
    photo();
    g.save();
    g.rotate(Math.PI / 4);
    const P = S / 3 / Math.SQRT2, u = P / 8;
    g.strokeStyle = 'rgba(216,172,122,0.85)';
    g.lineWidth = u * 0.66;
    for (let cy = -5; cy <= 5; cy++) for (let cx = -1; cx <= 9; cx++) {
      const ox = cx * P, oy = cy * P;
      // a squared spiral that hands on to the next cell
      const pts: [number, number][] = [[0, 0.5], [7, 0.5], [7, 6.5], [1.5, 6.5], [1.5, 2.5], [5, 2.5], [5, 4.5], [3.2, 4.5]];
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(ox + x * u, oy + y * u) : g.moveTo(ox + x * u, oy + y * u)));
      g.stroke();
      g.beginPath();
      g.moveTo(ox + 7 * u, oy + 0.5 * u);
      g.lineTo(ox + 8 * u, oy + 0.5 * u);
      g.stroke();
    }
    g.restore();
    // the brick joints back over the fret, so the pale bricks read as bricks
    g.globalAlpha = 0.3;
    photo();
    g.globalAlpha = 1;
    t.needsUpdate = true;
  };
  img.src = 'textures/bm/exterior_wall_cladding_02_d.webp';
  return t;
}

/** Claddings of the special kinds that are laid of pieces all the same. */
/** 불광 Line 3: printed tiles on a 20 cm grid, 2.4 m round: [across, up, straw]. */
const ROSETTES: readonly (readonly [number, number, number])[] = [[0, 9, 0], [1, 8, 0], [1, 9, 1], [4, 9, 0], [5, 9, 1], [6, 8, 1], [7, 7, 0], [8, 7, 1], [8, 6, 1], [9, 6, 0], [9, 5, 1], [10, 9, 1], [10, 4, 0], [11, 9, 0]];
/** Patterns that come round every so many metres. */
const ROUND: Partial<Record<Finish, number>> = { tileWave: 4.8, tileRosette: 2.4, tileChevron: 4, mosaicFrame: 4.8, tileTerrace: 4.8, tileBlocks: 4.8 };
const SPECIAL: Partial<Record<Finish, (band: string) => PieceSpec>> = {
  // two rows in shades of the line's colour at hand height, single tiles straying off them
  tileBand: (band) => {
    const c = new THREE.Color(band);
    const shade = (k: number, w: number) => `#${new THREE.Color(Math.min(1, c.r * k + w), Math.min(1, c.g * k + w), Math.min(1, c.b * k + w)).getHexString()}`;
    return {
      ...WALLS.tile20, tone: '#e4e2d8', paint: (i, j) => {
        const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1;
        if (j === 4) return h < 0.78 ? shade(0.55 + h * 0.3, 0) : null;
        if (j === 5) return shade(0.8 + h * 0.5, 0.05 + h * 0.12);
        if (j === 13) return shade(0.8 + h * 0.5, 0.12);
        return (j === 6 || j === 3) && h < 0.12 ? shade(1.1, 0.1) : null;
      },
    };
  },
  // a stepped wave of pale blue tiles climbs two courses every three and falls again
  tileWave: () => ({
    w: 0.1, h: 0.1, tone: '#e6e8e5', joint: '#5f666b', jw: 5, vary: 0.04, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.009,
    paint: (i, j) => {
      const lo = 5 + Math.floor((i < 24 ? i : 48 - i) / 3) * 2;
      return j >= lo && j < lo + 5 ? '#7fb6d2' : null;
    },
  }),
  // printed tiles going down in a stair from under the belt: a flower in a ring, rust and straw by turns
  tileRosette: () => ({
    ...WALLS.tile20, w: 0.1, h: 0.1, jw: 5, joint: '#54483c',
    paint: (i, j) => {
      const x = (i >> 1) % 12, y = j >> 1, k = ROSETTES.findIndex(([a, b]) => a === x && b === y);
      return k < 0 ? null : ROSETTES[k][2] ? '#d8bf7e' : '#b0693a';
    },
    decor: {
      ink: '#3a2516',
      draw: (u, v) => {
        const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x), line = (d: number, w: number) => Math.max(0, Math.min(1, (w - Math.abs(d)) * 90));
        const petal = 0.17 + 0.05 * Math.abs(Math.cos(a * 4)), rim = 0.36 + 0.035 * Math.abs(Math.cos(a * 6));
        return 0.85 * Math.max(line(r - petal, 0.013), line(r - rim, 0.013), line(r - 0.29, 0.009), line(r - 0.06, 0.02), r < 0.16 ? line(Math.sin(a * 8) * r, 0.007) : 0);
      },
    },
  }),
  // long tiles in rust and cream chevrons over tan ones
  tileChevron: () => ({
    w: 0.2, h: 0.065, tone: '#b79b74', joint: '#4b3b2a', jw: 7, bond: 0.5, vary: 0.09, grain: 'glaze', rough: 0.3, bevel: 4, tilt: 0.011,
    paint: (i, j) => {
      const q = (j + Math.round(Math.abs((i % 10) - 5) * 2.6)) % 18;
      return j > 30 ? '#d8cbb0' : q < 5 ? '#8c4933' : q < 8 ? '#ddd1b8' : null;
    },
  }),
  // red-brown mosaic let into pale stone, a dark line stepping in at its corners
  mosaicFrame: () => ({
    w: 0.1, h: 0.1, tone: '#c9c4b8', joint: '#8b8579', jw: 3, vary: 0.05, grain: 'granite', amount: 0.7, rough: 0.3, bevel: 2, tilt: 0.004,
    paint: (i, j) => {
      const x = Math.min(i, 47 - i) - 3, y = Math.min(j - 3, 22 - j);
      if (x < 0 || y < 0) return null;
      const step = (x === 2 && y >= 5) || (y === 5 && x >= 2 && x <= 4) || (x === 4 && y >= 2 && y <= 5) || (y === 2 && x >= 4);
      return step ? '#343b41' : (i * 7 + j * 5) % 11 < 4 ? '#7d4533' : '#8a4f3b';
    },
  }),
  // cream brick tiles with two drifts of colour across them, teal and green, salmon and brown
  tileTerrace: () => ({
    w: 0.2, h: 0.1, tone: '#d9c79a', joint: '#5b4c36', jw: 7, bond: 0.5, vary: 0.07, grain: 'glaze', rough: 0.24, bevel: 5, tilt: 0.01,
    paint: (i, j) => {
      const h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1, x = i + (j & 1) * 0.5;
      const a = Math.abs(x - 6 - (j - 13) * 0.5) + Math.abs(j - 14) * 0.45, b = Math.abs(x - 16 - (j - 10) * 0.8) * 0.8 + Math.abs(j - 11) * 0.42;
      if (j < 24 && a < 4.6 + h) return h < 0.42 ? '#3f86a8' : h < 0.72 ? '#5d9a72' : '#8a939c';
      if (j < 22 && b < 4.8 + h) return x > 17 + (j - 10) * 0.8 ? (h < 0.6 ? '#6e3b2c' : '#8f8b8c') : h < 0.6 ? '#d3805f' : '#c26a45';
      return null;
    },
  }),
  // white tiles with short runs of blue ones
  tileBlocks: () => ({ ...WALLS.tile20, h: 0.15, tone: '#e6e6df', joint: '#35393c', bond: 0.5, paint: (i, j) => (Math.abs(Math.sin(Math.floor(((i + j * 5) % 24) / 3) * 12.9898 + j * 78.233) * 43758.5453) % 1 < 0.24 ? '#6f9fc6' : null) }),
  steel: () => ({ w: 1.2, h: 1.2, tone: '#a9aeb2', joint: '#3f4448', jw: 7, vary: 0.02, grain: 'ribs', rough: 0.5, metal: 0.25, bevel: 3, tilt: 0.002 }),
};

const pieces = new Map<string, { t: PieceTex; users: number }>();
/** Lets go of a piece material's maps: they leave the GPU with their last user. */
export function releaseMaps(m: THREE.MeshStandardMaterial) {
  const k = m.map?.userData.key as string | undefined, e = k ? pieces.get(k) : undefined;
  if (e && --e.users > 0) return;
  if (k) pieces.delete(k);
  m.map?.dispose();
  m.normalMap?.dispose();
}

/** A standard material over the two maps of a piece finish; u spans 2.4 m and v `vm` m of its geometry. */
function pieceMaterial(p: PieceSpec, spanU: number, spanV: number, vm: number, seed: number, band = '') {
  // (the same floor under two kinds of light is two materials and one pair of maps)
  const key = `${seed}|${band}|${JSON.stringify(p)}|${spanU}|${spanV}|${vm}`;
  let e = pieces.get(key);
  if (!e) {
    e = { t: pieceTex(p, spanU, spanV, seed), users: 0 };
    for (const q of [e.t.map, e.t.relief]) q.repeat.set(2.4 / e.t.pu, vm / e.t.pv);
    e.t.map.userData.key = key;
    pieces.set(key, e);
  }
  e.users++;
  const t = e.t;
  const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.relief, roughness: p.rough, metalness: Math.min(p.metal ?? 0, 0.3) });
  return { m, t };
}
const seedOf = (s: string) => {
  let h = 7;
  for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return (h >>> 0) % 9973;
};

// ------------------------------------------------------------------ walls and columns
interface PhotoFinish { id: BmTexId; size: number; tint: [number, number, number]; rough: number }
const PHOTO: Partial<Record<Finish, PhotoFinish>> = {
  brickRed: { id: 'exterior_wall_cladding_02', size: 2.0, tint: [1.55, 1.2, 1.05], rough: 0.72 },
  brickDark: { id: 'brick_wall_10', size: 1.9, tint: [1.7, 1.25, 1.1], rough: 0.8 },
};
/** Whether a finish carries the line's colour (its material is the line's own). */
export const lineBanded = (f: Finish) => f === 'tileBand';

/** Material of a wall or column cladding; `band` is the line's colour (banded tiles). */
export function finishMaterial(kind: Finish, band: string): THREE.MeshStandardMaterial {
  const p = PHOTO[kind];
  if (p) {
    const m = bmMaterial(p.id, 2.4 / p.size, 3.2 / p.size);
    m.color.setRGB(p.tint[0], p.tint[1], p.tint[2]);
    return stationSurface(m, 'wall', { vm: p.size, rough: p.rough });
  }
  if (kind === 'brickFret') {
    const m = bmMaterial('exterior_wall_cladding_02', 2.4 / 2.0, 3.2 / 2.0);
    const t = brickFretTex();
    t.repeat.set(2.4 / 4, 3.2 / 4);
    m.map = t;
    m.color.setRGB(1.5, 1.22, 1.08);
    return stationSurface(m, 'wall', { vm: 4, rough: 0.74 });
  }
  const s: PieceSpec = SPECIAL[kind]?.(band) ?? WALLS[kind as keyof typeof WALLS];
  // courses of their own colour stand once in the height of a hall; the wave runs 4.8 m
  const tall = !!(s.rows || s.paint);
  const { m, t } = pieceMaterial(s, ROUND[kind] ?? (s.mix || s.paint ? Math.max(2.4, 8 * s.w) : 1.2), tall ? 4.6 : 1.2, 3.2, seedOf(kind), band);
  return stationSurface(m, 'wall', { vm: t.pv, rough: s.rough, relief: true, slab: s.bond ? 0 : 1, cells: [t.nx, t.ny] });
}

// ------------------------------------------------------------------ floors
/** `sheen`: how much of the ceiling's light the floor mirrors (1 under continuous light lines). */
export function floorMaterial(kind: FloorKind, sheen = 1): THREE.MeshStandardMaterial {
  if (kind === 'setts') {
    // fan-pattern setts: the photo spans 2 m here (arcs a little over a metre wide)
    const m = bmMaterial('floor_pattern_02', 2.4 / 2.0);
    m.color.setRGB(1.25, 1.25, 1.22);
    return stationSurface(m, 'floor', { sheen: 0.12 * sheen, slab: 0, rough: 0.8 });
  }
  const s: PieceSpec & { sheen: number } = FLOORS[kind];
  const { m, t } = pieceMaterial(s, s.mix ? 2.4 : 1.2, s.mix ? 2.4 : 1.2, 2.4, seedOf(kind));
  return stationSurface(m, 'floor', { sheen: sheen * s.sheen, slab: s.bond ? 0 : 0.8, rough: s.rough, relief: true, cells: s.bond ? [1, 1] : [t.nx, t.ny] });
}

/** Black granite of the floor inlays and borders. */
export function inlayMaterial() {
  const { m, t } = pieceMaterial({ w: 0.6, h: 0.6, tone: '#2f2f31', joint: '#161617', jw: 3, vary: 0.05, grain: 'granite', rough: 0.14, bevel: 1, tilt: 0.002 }, 1.2, 1.2, 2.4, 17);
  return stationSurface(m, 'floor', { rough: 0.14, relief: true, cells: [t.nx, t.ny] });
}

// ------------------------------------------------------------------ ceilings
/** Ceilings map u = 0.5 + metres across the light lines / 2.4, v = metres along them / 2.4. */
export function ceilMaterial(kind: CeilKind): THREE.MeshStandardMaterial {
  const s: CeilSpec = CEILS[kind];
  const { m, t } = pieceMaterial(s, kind === 'vault' ? 2.4 : 1.2, kind === 'vault' ? 2.4 : 1.2, 2.4, seedOf(`c${kind}`));
  // the lamps shine down: the trays between them only get what the floor throws back
  m.color.setScalar(kind === 'open' ? 1 : 0.85);
  // (a ceiling with no lamps of its own is lit by those along its foot)
  if (!s.lamp && kind !== 'open' && !s.gloss) m.emissive.setRGB(0.3, 0.3, 0.3);
  return stationCeiling(m, { pu: t.pu, pv: t.pv, lamp: s.lamp, frame: s.frame, rough: s.rough, gloss: s.gloss });
}

/** Tubes of the hanging light lines under an open ceiling. */
export function lampMaterial() {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.26, 2.12) });
}
