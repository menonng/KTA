// Finishes of the station boxes (sim/stationlooks.ts): wall and column claddings, floors and
// ceilings, as the photographs of the real halls show them. Photo textures are Poly Haven's (CC0);
// panels, small tiles with a line band and the ceilings are drawn.
//
// Walls and columns map u in 2.4 m and v in 3.2 m of height; floors map 2.4 m both ways in the
// frame of their space; ceilings map 2.4 m across the light lines and 2.4 m along them.

import * as THREE from 'three';
import { bmMaterial, type BmTexId } from './bmtex';
import { stationSurface } from './stationlook';
import { paintOrQueue, paintPartsOrQueue } from './paintlater';
import type { CeilKind, Finish, FloorKind } from '../sim/stationlooks';

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  // (in a hall build: drawn later, a slice at a time)
  paintOrQueue(t, draw);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ------------------------------------------------------------------ drawn wall finishes
/** Enamel wall panels (2.4 m x 3.2 m): pale panels, a darker dado with the line's band over it. */
function enamelTex(band: string | null, tone: [number, number, number] = [240, 241, 238]) {
  return canvasTex(512, 683, (g) => {
    const r = rng(7);
    const H = 683, dado = band ? H - (0.9 / 3.2) * H : H;
    for (let py = 0; py < 4; py++) for (let px = 0; px < 2; px++) {
      const k = 0.97 + r() * 0.05;
      g.fillStyle = band ? `rgb(${226 * k},${224 * k},${216 * k})` : `rgb(${tone[0] * k},${tone[1] * k},${tone[2] * k})`;
      g.fillRect(px * 256, (py * dado) / 4, 256, dado / 4);
    }
    if (band) {
      g.fillStyle = '#6f7275';
      g.fillRect(0, dado, 512, H - dado);
      g.fillStyle = band;
      g.fillRect(0, dado - 14, 512, 10);
    }
    g.strokeStyle = 'rgba(90,90,88,0.6)';
    g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256, dado); g.stroke(); }
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, (i * dado) / 4); g.lineTo(512, (i * dado) / 4); g.stroke(); }
  });
}

/** Ivory glazed tiles, 10 cm (2.4 m x 3.2 m), a darker dado and two rows in the line's colour. */
function ivoryTileTex(band: string) {
  return canvasTex(512, 683, (g) => {
    const r = rng(31);
    const H = 683, n = 32, th = H / n, tw = 512 / 24;
    for (let j = 0; j < n; j++) for (let i = 0; i < 24; i++) {
      const fromFloor = n - 1 - j;
      const k = 0.94 + r() * 0.1;
      const banded = (fromFloor >= 9 && fromFloor < 11) || fromFloor === 24;
      if (fromFloor < 9) g.fillStyle = `rgb(${118 * k},${112 * k},${104 * k})`;
      else if (banded) g.fillStyle = band;
      else g.fillStyle = `rgb(${232 * k},${226 * k},${208 * k})`;
      g.fillRect(i * tw, j * th, tw, th);
      if (banded) {
        g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.1})`;
        g.fillRect(i * tw, j * th, tw, th);
      }
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(i * tw + 1, j * th + 1, tw - 2, 2);
    }
    g.strokeStyle = 'rgba(70,66,60,0.75)';
    g.lineWidth = 1.5;
    for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, H); g.stroke(); }
    for (let j = 0; j <= n; j++) { g.beginPath(); g.moveTo(0, j * th); g.lineTo(512, j * th); g.stroke(); }
  });
}

/** Small red-brown glazed tiles, 20 cm x 6.5 cm, stacked joint over joint (2.4 m x 3.2 m). */
function redTileTex() {
  return canvasTex(512, 686, (g) => {
    const r = rng(53);
    const cols = 12, rows = 49, tw = 512 / cols, th = 686 / rows;
    g.fillStyle = '#3a1c16';
    g.fillRect(0, 0, 512, 686);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = 0.82 + r() * 0.3, warm = r() * 14;
      g.fillStyle = `rgb(${(150 + warm) * k},${(60 + warm * 0.4) * k},${42 * k})`;
      g.fillRect(i * tw + 1, j * th + 1, tw - 2, th - 2);
      g.fillStyle = `rgba(255,220,200,${0.05 + r() * 0.1})`;
      g.fillRect(i * tw + 2, j * th + 2, tw - 4, 2);
      for (let q = 0; q < 5; q++) {
        g.fillStyle = `rgba(40,16,10,${r() * 0.22})`;
        g.fillRect(i * tw + r() * tw, j * th + r() * th, 2 + r() * 5, 1 + r() * 2);
      }
    }
  });
}

/** White tiles, 20 cm (2.4 m x 3.2 m), with two rows in shades of the line's colour at hand height. */
function bandTileTex(band: string) {
  return canvasTex(512, 683, (g) => {
    const r = rng(67);
    const cols = 12, rows = 16, tw = 512 / cols, th = 683 / rows;
    const c = new THREE.Color(band);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const up = rows - 1 - j;
      const k = 0.95 + r() * 0.07;
      if (up === 5 || up === 6) {
        // each tile a different shade of the colour, as glazes of several batches
        const sh = 0.7 + r() * 0.75, wh = r() * 0.25;
        g.fillStyle = `rgb(${Math.min(255, (c.r * sh + wh) * 255)},${Math.min(255, (c.g * sh + wh) * 255)},${Math.min(255, (c.b * sh + wh) * 255)})`;
      } else g.fillStyle = `rgb(${238 * k},${238 * k},${230 * k})`;
      g.fillRect(i * tw, j * th, tw, th);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(i * tw + 2, j * th + 2, tw - 4, 3);
    }
    g.strokeStyle = 'rgba(84,86,84,0.8)';
    g.lineWidth = 2;
    for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, 683); g.stroke(); }
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * th); g.lineTo(512, j * th); g.stroke(); }
  });
}

/** Ribbed stainless sheet (2.4 m x 3.2 m): upright ribs every 5 cm, a joint every 1.2 m of height. */
function ribTex() {
  return canvasTex(512, 512, (g) => {
    const r = rng(71);
    for (let i = 0; i < 48; i++) {
      const x = (i * 512) / 48, w = 512 / 48;
      const grd = g.createLinearGradient(x, 0, x + w, 0);
      const k = 0.92 + r() * 0.12;
      grd.addColorStop(0, `rgb(${120 * k},${124 * k},${128 * k})`);
      grd.addColorStop(0.45, `rgb(${222 * k},${226 * k},${230 * k})`);
      grd.addColorStop(1, `rgb(${132 * k},${136 * k},${140 * k})`);
      g.fillStyle = grd;
      g.fillRect(x, 0, w + 1, 512);
    }
    g.fillStyle = 'rgba(40,44,48,0.55)';
    for (let j = 0; j < 3; j++) g.fillRect(0, (j * 512) / 2.667, 512, 3);
  });
}

/** White glazed tiles, 10 cm, with a stepped wave of pale blue ones (4.8 m x 3.2 m). */
function waveTileTex() {
  return canvasTex(1024, 683, (g) => {
    const r = rng(61);
    const cols = 48, rows = 32, tw = 1024 / cols, th = 683 / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const up = rows - 1 - j;
      // the wave climbs two tiles every three, then falls again
      const tri = i < 24 ? i : 48 - i;
      const lo = 5 + Math.floor(tri / 3) * 2;
      const blue = up >= lo && up < lo + 5;
      const k = 0.95 + r() * 0.07;
      g.fillStyle = blue ? `rgb(${132 * k},${196 * k},${228 * k})` : `rgb(${240 * k},${241 * k},${238 * k})`;
      g.fillRect(i * tw, j * th, tw, th);
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.fillRect(i * tw + 1, j * th + 1, tw - 2, 2);
    }
    g.strokeStyle = 'rgba(96,100,104,0.7)';
    g.lineWidth = 1.4;
    for (let i = 0; i <= cols; i++) { g.beginPath(); g.moveTo(i * tw, 0); g.lineTo(i * tw, 683); g.stroke(); }
    for (let j = 0; j <= rows; j++) { g.beginPath(); g.moveTo(0, j * th); g.lineTo(1024, j * th); g.stroke(); }
  });
}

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

// ------------------------------------------------------------------ walls and columns
interface PhotoFinish { id: BmTexId; size: number; tint: [number, number, number]; rough: number }
const PHOTO: Partial<Record<Finish, PhotoFinish>> = {
  brickRed: { id: 'exterior_wall_cladding_02', size: 2.0, tint: [1.55, 1.2, 1.05], rough: 0.72 },
  brickDark: { id: 'brick_wall_10', size: 1.9, tint: [1.7, 1.25, 1.1], rough: 0.8 },
  tileWhite: { id: 'long_white_tiles', size: 1.9, tint: [1.02, 1.03, 1.02], rough: 0.25 },
  tileSmall: { id: 'long_white_tiles', size: 1.27, tint: [1.04, 1.05, 1.04], rough: 0.3 },
  granite: { id: 'granite_tile_03', size: 2.4, tint: [1.75, 1.8, 1.85], rough: 0.34 },
  stone: { id: 'floor_tiles_02', size: 3.2, tint: [1.12, 1.08, 1.0], rough: 0.3 },
  stoneBeige: { id: 'terrazzo_tiles', size: 2.0, tint: [1.62, 1.6, 1.42], rough: 0.3 },
};

/** Material of a wall or column cladding; `band` is the line's colour (panels and banded tiles). */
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
  if (kind === 'tileRed') return stationSurface(new THREE.MeshStandardMaterial({ map: redTileTex(), roughness: 0.4 }), 'wall', { rough: 0.38 });
  if (kind === 'tileWave') {
    const t = waveTileTex();
    t.repeat.set(0.5, 1);
    return stationSurface(new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 }), 'wall', { rough: 0.24 });
  }
  if (kind === 'tileBand') return stationSurface(new THREE.MeshStandardMaterial({ map: bandTileTex(band), roughness: 0.3 }), 'wall', { rough: 0.26 });
  if (kind === 'steel') return stationSurface(new THREE.MeshStandardMaterial({ map: ribTex(), roughness: 0.32, metalness: 0.8 }), 'wall', { rough: 0.3 });
  if (kind === 'enamelOrange') return stationSurface(new THREE.MeshStandardMaterial({ map: enamelTex(null, [222, 104, 48]), roughness: 0.3 }), 'wall');
  if (kind === 'tileIvory') return stationSurface(new THREE.MeshStandardMaterial({ map: ivoryTileTex(band), roughness: 0.3 }), 'wall');
  return stationSurface(new THREE.MeshStandardMaterial({ map: enamelTex(kind === 'enamelWhite' ? null : band), roughness: 0.3 }), 'wall');
}

// ------------------------------------------------------------------ floors
/** Polished stone slabs, n x n to the 2.4 m texture. */
function slabTex(base: [number, number, number], seed: number, n: number, joint: string) {
  // (fourteen thousand specks: drawn a slab at a time in a hall build, render/paintlater.ts)
  const t = canvasTex(512, 512, () => undefined);
  const r = rng(seed);
  const T = 512 / n;
  const parts: ((g: CanvasRenderingContext2D) => void)[] = [];
  for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
    parts.push((g) => {
      const k = 0.94 + r() * 0.1;
      g.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`;
      g.fillRect(tx * T, ty * T, T, T);
      for (let i = 0; i < 14400 / (n * n); i++) {
        const v = r();
        const c = v < 0.5 ? 0.6 + r() * 0.2 : 1.05 + r() * 0.15;
        g.fillStyle = `rgba(${base[0] * c},${base[1] * c},${base[2] * c},0.7)`;
        g.fillRect(tx * T + r() * T, ty * T + r() * T, 1 + r() * 2, 1 + r() * 2);
      }
    });
  }
  parts.push((g) => {
    g.strokeStyle = joint;
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * T); g.lineTo(512, i * T); g.stroke();
    }
  });
  paintPartsOrQueue(t, parts);
  return t;
}

/** `sheen`: how much of the ceiling's light the floor mirrors (1 under continuous light lines). */
export function floorMaterial(kind: FloorKind, platform: boolean, sheen = 1): THREE.MeshStandardMaterial {
  if (kind === 'setts') {
    // fan-pattern setts: the photo spans 2 m here (arcs a little over a metre wide)
    const m = bmMaterial('floor_pattern_02', 2.4 / 2.0);
    m.color.setRGB(1.25, 1.25, 1.22);
    return stationSurface(m, 'floor', { sheen: 0.12 * sheen, slab: 0, rough: 0.8 });
  }
  if (kind === 'tile') {
    return stationSurface(new THREE.MeshStandardMaterial({ map: slabTex([168, 168, 164], 9, 8, 'rgba(96,96,94,0.8)'), roughness: 0.6 }), 'floor', { sheen: 0.4 * sheen, slab: 0.3, rough: 0.5 });
  }
  if (kind === 'tileBeige') {
    return stationSurface(new THREE.MeshStandardMaterial({ map: slabTex([198, 190, 172], 13, 8, 'rgba(110,104,92,0.8)'), roughness: 0.6 }), 'floor', { sheen: 0.4 * sheen, slab: 0.3, rough: 0.5 });
  }
  if (kind === 'beige') {
    return stationSurface(new THREE.MeshStandardMaterial({ map: slabTex([202, 192, 172], 21, 3, 'rgba(92,84,70,0.5)'), roughness: 0.35 }), 'floor', { slab: 0.8, sheen });
  }
  if (kind === 'pink') {
    return stationSurface(new THREE.MeshStandardMaterial({ map: slabTex([214, 188, 178], 23, 4, 'rgba(96,78,72,0.45)'), roughness: 0.35 }), 'floor', { slab: 0.8, sheen });
  }
  const base: [number, number, number] = platform ? [182, 180, 176] : [196, 192, 184];
  return stationSurface(new THREE.MeshStandardMaterial({ map: slabTex(base, platform ? 5 : 3, 4, 'rgba(60,60,58,0.55)'), roughness: platform ? 0.4 : 0.35 }), 'floor', { sheen });
}

/** Black granite of the floor inlays. */
export function inlayMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: slabTex([44, 44, 46], 17, 4, 'rgba(20,20,20,0.6)'), roughness: 0.3 });
  return stationSurface(m, 'floor');
}

// ------------------------------------------------------------------ ceilings
/**
 * Ceilings (colour + emissive, 2.4 m x 2.4 m): the lights sit in the middle of u, so a light
 * line or a row of troffers runs every 2.4 m across the space.
 */
function ceilTex(kind: CeilKind, emissive: boolean) {
  return canvasTex(256, 256, (g) => {
    const r = rng(41);
    if (emissive) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#fff';
      if (kind === 'slat') g.fillRect(118, 0, 20, 256);
      else if (kind === 'jade') g.fillRect(120, 0, 16, 256);
      else if (kind === 'panel' || kind === 'cream') g.fillRect(114, 64, 28, 128); // a 1.2 m troffer every 2.4 m
      else if (kind === 'orange') g.fillRect(120, 20, 16, 216); // strips with short breaks
      return;
    }
    if (kind === 'slat') {
      g.fillStyle = '#c9cbcc';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = 'rgba(110,112,114,0.6)';
      for (let i = 0; i < 16; i++) g.fillRect(0, i * 16, 256, 2);
      g.fillStyle = '#f4f6f6';
      g.fillRect(118, 0, 20, 256);
    } else if (kind === 'jade') {
      // jade-green metal trays, 60 cm wide, laid across
      for (let j = 0; j < 4; j++) {
        const k = 0.92 + r() * 0.14;
        const grd = g.createLinearGradient(0, j * 64, 0, j * 64 + 64);
        grd.addColorStop(0, `rgb(${62 * k},${118 * k},${104 * k})`);
        grd.addColorStop(1, `rgb(${44 * k},${92 * k},${82 * k})`);
        g.fillStyle = grd;
        g.fillRect(0, j * 64, 256, 64);
        g.fillStyle = 'rgba(14,34,30,0.7)';
        g.fillRect(0, j * 64, 256, 2);
      }
      g.fillStyle = '#dfe6e2';
      g.fillRect(114, 0, 28, 256);
      g.fillStyle = '#f8fbf8';
      g.fillRect(120, 0, 16, 256);
    } else if (kind === 'panel' || kind === 'cream') {
      // white mineral-fibre panels (or cream metal cassettes), 60 cm, on a grid of T-bars
      const cream = kind === 'cream';
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const k = 228 + r() * 10;
        g.fillStyle = cream ? `rgb(${k + 6},${k - 14},${k - 44})` : `rgb(${k},${k},${k - 3})`;
        g.fillRect(i * 64, j * 64, 64, 64);
      }
      g.fillStyle = cream ? 'rgba(128,104,70,0.55)' : 'rgba(120,122,124,0.55)';
      for (let i = 0; i <= 4; i++) { g.fillRect(i * 64 - 1, 0, 2, 256); g.fillRect(0, i * 64 - 1, 256, 2); }
      g.fillStyle = '#8f9396';
      g.fillRect(110, 60, 36, 136);
      g.fillStyle = '#f6f8f8';
      g.fillRect(114, 64, 28, 128);
    } else if (kind === 'orange') {
      // terracotta metal trays, 1.2 m x 0.6 m, with a soft sheen across each
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const k = 0.93 + r() * 0.12;
        const grd = g.createLinearGradient(0, j * 64, 0, j * 64 + 64);
        grd.addColorStop(0, `rgb(${214 * k},${98 * k},${44 * k})`);
        grd.addColorStop(0.5, `rgb(${196 * k},${82 * k},${36 * k})`);
        grd.addColorStop(1, `rgb(${178 * k},${70 * k},${30 * k})`);
        g.fillStyle = grd;
        g.fillRect(i * 128, j * 64, 128, 64);
      }
      g.fillStyle = 'rgba(70,26,10,0.7)';
      for (let i = 0; i <= 2; i++) g.fillRect(i * 128 - 1, 0, 2, 256);
      for (let j = 0; j <= 4; j++) g.fillRect(0, j * 64 - 1, 256, 2);
      g.fillStyle = '#e9e4da';
      g.fillRect(112, 0, 32, 256);
      g.fillStyle = '#fbfbf6';
      g.fillRect(120, 20, 16, 216);
    } else if (kind === 'vault') {
      // curved metal trays across the vault, white and grey-blue by turns (1.2 m each)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = j ? '#aab4c2' : '#e9ecee';
        g.fillRect(0, j * 128, 256, 128);
        g.fillStyle = 'rgba(70,78,90,0.5)';
        g.fillRect(0, j * 128, 256, 2);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        for (let i = 0; i < 4; i++) g.fillRect(i * 64, j * 128, 1, 128);
      }
    } else {
      // bare slab painted dark, form marks and stains
      g.fillStyle = '#34373a';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const c = 40 + r() * 34;
        g.fillStyle = `rgba(${c},${c + 2},${c + 4},0.5)`;
        g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
      }
      g.fillStyle = 'rgba(18,20,22,0.5)';
      for (let j = 0; j < 4; j++) g.fillRect(0, j * 64, 256, 2);
    }
  });
}

export function ceilMaterial(kind: CeilKind): THREE.MeshStandardMaterial {
  const map = ceilTex(kind, false);
  if (kind === 'open') return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
  if (kind === 'vault') return new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.3, emissive: new THREE.Color(0.2, 0.21, 0.22) });
  const emissiveMap = ceilTex(kind, true);
  // the lamps shine down: the ceiling between them only gets what the floor throws back
  return new THREE.MeshStandardMaterial({
    map, color: new THREE.Color(0.6, 0.6, 0.61), emissiveMap, emissive: new THREE.Color(1.0, 0.98, 0.94), emissiveIntensity: kind === 'panel' || kind === 'cream' ? 2.8 : 2.4,
    roughness: kind === 'orange' || kind === 'jade' ? 0.28 : kind === 'panel' ? 0.85 : 0.6, metalness: kind === 'orange' || kind === 'jade' ? 0.35 : kind === 'panel' ? 0 : 0.2,
  });
}

/** Tubes of the hanging light lines under an open ceiling. */
export function lampMaterial() {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 2.26, 2.12) });
}
