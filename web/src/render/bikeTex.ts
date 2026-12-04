// Texture atlas for the procedural two-wheelers (scooter, motorbike, bicycles) and the public-bike
// docks: 4×4 tiles of 256 px, each a material of its own (tyre tread, cast alloy, chrome, grained
// plastic, seat vinyl, grip rubber, finned engine casing, heat-tinted exhaust, delivery box, kiosk
// panel, lamp and tail lenses, number plate, the public bike's green plastic, basket mesh, painted
// steel). Geometry picks a tile by its old flat colour (TILE_OF), keeps its own UVs, and the shader
// wraps those UVs inside the tile (textureGrad keeps mip levels right across the wrap).
import * as THREE from 'three';

const N = 4;
const T = 256;

export const TILE = {
  tyre: 0, rim: 1, chrome: 2, plastic: 3, seat: 4, grip: 5, engine: 6, exhaust: 7,
  box: 8, kiosk: 9, lamp: 10, tail: 11, plate: 12, green: 13, basket: 14, steel: 15,
} as const;

/** Old flat colour → tile and UV repeats (u, v). */
export const TILE_OF: Record<number, [number, number, number]> = {
  0x141414: [TILE.tyre, 18, 1],
  0x9ea3a8: [TILE.rim, 6, 1],
  0xb9bdc2: [TILE.chrome, 1, 2],
  0x2a2c2f: [TILE.steel, 1, 1],
  0x4a4d52: [TILE.rim, 1, 1],
  0x7c8086: [TILE.chrome, 1, 1],
  0x1b1c1e: [TILE.plastic, 1, 1],
  0xa9adb2: [TILE.chrome, 1, 2],
  0x161616: [TILE.seat, 2, 2],
  0x222222: [TILE.grip, 2, 1],
  0x5a5d61: [TILE.exhaust, 1, 1],
  0xe9e9e4: [TILE.box, 1, 1],
  0xd9262e: [TILE.tail, 3, 1],
  0xf4f2ea: [TILE.lamp, 1, 1],
  0xd8141c: [TILE.tail, 1, 1],
  0xe9e4c8: [TILE.plate, 1, 1],
  0x2e3033: [TILE.engine, 2, 2],
  0xb8bcc1: [TILE.exhaust, 1, 1],
  0x26282b: [TILE.steel, 1, 1],
  0xd9ddd9: [TILE.chrome, 1, 2],
  0x3a3c40: [TILE.steel, 1, 1],
  0x5dbb4a: [TILE.green, 2, 1],
  0x2c2e31: [TILE.basket, 2, 2],
  0x8fd17f: [TILE.basket, 2, 2],
  0xb4b8bc: [TILE.chrome, 1, 1],
  // docks
  0x3d4a40: [TILE.steel, 2, 1],
  0xeef1ee: [TILE.kiosk, 1, 1],
  0x22262a: [TILE.lamp, 1, 1],
};

function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function grain(g: CanvasRenderingContext2D, n: number, a: number, light = true, r = rnd(7)) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = light ? `rgba(255,255,255,${r() * a})` : `rgba(0,0,0,${r() * a})`;
    g.fillRect(r() * T, r() * T, 1 + r() * 1.5, 1 + r() * 1.5);
  }
}

function brushed(g: CanvasRenderingContext2D, base: string, a: number, r = rnd(3)) {
  g.fillStyle = base;
  g.fillRect(0, 0, T, T);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * a})`;
    g.fillRect(0, r() * T, T, 1);
  }
}

const DRAW: ((g: CanvasRenderingContext2D) => void)[] = [];
DRAW[TILE.tyre] = (g) => {
  // Tread blocks across the width, sidewall darker at the edges (v = around the tube).
  g.fillStyle = '#1a1a1a';
  g.fillRect(0, 0, T, T);
  g.fillStyle = '#0d0d0d';
  for (let x = 0; x < T; x += 32) {
    g.fillRect(x + 4, 70, 12, 50);
    g.fillRect(x + 20, 136, 12, 50);
    g.save();
    g.translate(x + 16, 128);
    g.rotate(0.5);
    g.fillRect(-2, -10, 4, 20);
    g.restore();
  }
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillRect(0, 0, T, 40);
  g.fillRect(0, T - 40, T, 40);
  grain(g, 900, 0.06);
};
DRAW[TILE.rim] = (g) => {
  brushed(g, '#9da2a7', 0.12);
  grain(g, 300, 0.1, false);
};
DRAW[TILE.chrome] = (g) => {
  const gr = g.createLinearGradient(0, 0, T, 0);
  for (const [o, c] of [[0, '#7d8186'], [0.25, '#e6e9ec'], [0.4, '#a7abb0'], [0.6, '#f2f4f6'], [0.8, '#8a8e93'], [1, '#7d8186']] as const) gr.addColorStop(o, c);
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
  grain(g, 200, 0.12, false);
};
DRAW[TILE.plastic] = (g) => {
  g.fillStyle = '#1d1e20';
  g.fillRect(0, 0, T, T);
  grain(g, 4000, 0.07);
  grain(g, 2000, 0.25, false, rnd(9));
  // scuffs
  const r = rnd(11);
  g.strokeStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 18; i++) {
    g.beginPath();
    const x = r() * T, y = r() * T;
    g.moveTo(x, y);
    g.lineTo(x + r() * 30 - 15, y + r() * 8);
    g.stroke();
  }
};
DRAW[TILE.seat] = (g) => {
  g.fillStyle = '#18181a';
  g.fillRect(0, 0, T, T);
  // Vinyl pebble grain, a welt seam and stitching.
  const r = rnd(5);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
    g.beginPath();
    g.arc(r() * T, r() * T, 1 + r() * 1.5, 0, 6.3);
    g.fill();
  }
  g.fillStyle = '#0c0c0d';
  g.fillRect(0, 124, T, 8);
  g.strokeStyle = 'rgba(160,160,160,0.35)';
  g.setLineDash([5, 4]);
  for (const y of [118, 138]) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(T, y);
    g.stroke();
  }
  g.setLineDash([]);
};
DRAW[TILE.grip] = (g) => {
  g.fillStyle = '#202022';
  g.fillRect(0, 0, T, T);
  g.fillStyle = '#121213';
  for (let x = 0; x < T; x += 12) g.fillRect(x, 0, 5, T);
  grain(g, 600, 0.06);
};
DRAW[TILE.engine] = (g) => {
  // Cast aluminium with cooling fins and bolt heads, oily grime at the bottom.
  g.fillStyle = '#5c6066';
  g.fillRect(0, 0, T, T);
  for (let y = 10; y < T; y += 22) {
    g.fillStyle = '#7b8087';
    g.fillRect(0, y, T, 8);
    g.fillStyle = '#34373b';
    g.fillRect(0, y + 8, T, 4);
  }
  grain(g, 2500, 0.12, false);
  grain(g, 1500, 0.08);
  const gr = g.createLinearGradient(0, T * 0.6, 0, T);
  gr.addColorStop(0, 'rgba(20,16,10,0)');
  gr.addColorStop(1, 'rgba(20,16,10,0.55)');
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
  g.fillStyle = '#9ea3a8';
  for (const [x, y] of [[30, 30], [226, 30], [30, 226], [226, 226]]) {
    g.beginPath();
    g.arc(x, y, 7, 0, 6.3);
    g.fill();
  }
};
DRAW[TILE.exhaust] = (g) => {
  // Steel blued and yellowed by heat towards the engine end (u), soot at the tip.
  const gr = g.createLinearGradient(0, 0, T, 0);
  for (const [o, c] of [[0, '#3c3a48'], [0.2, '#5b4f6a'], [0.4, '#a08a5a'], [0.6, '#b9b5ad'], [1, '#8f9296']] as const) gr.addColorStop(o, c);
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
    g.fillRect(0, Math.random() * T, T, 1);
  }
  g.fillStyle = 'rgba(10,10,10,0.6)';
  g.fillRect(T - 18, 0, 18, T);
};
DRAW[TILE.box] = (g) => {
  // Delivery top box: white ABS, red reflective band, a sticker and road grime.
  g.fillStyle = '#ecece7';
  g.fillRect(0, 0, T, T);
  grain(g, 1500, 0.05, false);
  g.fillStyle = '#c8202a';
  g.fillRect(0, 150, T, 34);
  g.fillStyle = '#fff';
  g.font = 'bold 30px sans-serif';
  g.textAlign = 'center';
  g.fillText('배달', T / 2, 177);
  g.fillStyle = '#2a2a2a';
  g.font = 'bold 18px sans-serif';
  g.fillText('빠른배달 1588', T / 2, 95);
  const gr = g.createLinearGradient(0, T * 0.7, 0, T);
  gr.addColorStop(0, 'rgba(60,50,40,0)');
  gr.addColorStop(1, 'rgba(60,50,40,0.35)');
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
};
DRAW[TILE.kiosk] = (g) => {
  // Public bike kiosk: white enamel panel, green band, card reader, operator sticker.
  g.fillStyle = '#eef1ee';
  g.fillRect(0, 0, T, T);
  grain(g, 1200, 0.05, false);
  g.fillStyle = '#4fae3e';
  g.fillRect(0, 20, T, 40);
  g.fillStyle = '#fff';
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  g.fillText('또롱이', T / 2, 50);
  g.fillStyle = '#26292c';
  g.fillRect(70, 90, 116, 70);
  g.fillStyle = '#3b6fb0';
  g.fillRect(78, 98, 100, 54);
  g.fillStyle = '#9aa0a6';
  g.fillRect(98, 180, 60, 24);
  g.fillStyle = '#333';
  g.font = '12px sans-serif';
  g.fillText('대여 · 반납 안내', T / 2, 228);
};
DRAW[TILE.lamp] = (g) => {
  // Clear lens over a faceted reflector.
  const gr = g.createRadialGradient(T / 2, T / 2, 10, T / 2, T / 2, T / 2);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.5, '#e8ebee');
  gr.addColorStop(1, '#a9adb3');
  g.fillStyle = gr;
  g.fillRect(0, 0, T, T);
  g.strokeStyle = 'rgba(120,130,140,0.35)';
  for (let x = 0; x < T; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, T);
    g.stroke();
  }
};
DRAW[TILE.tail] = (g) => {
  // Red prismatic lens: a grid of small pyramids.
  g.fillStyle = '#b8101a';
  g.fillRect(0, 0, T, T);
  for (let y = 0; y < T; y += 16)
    for (let x = 0; x < T; x += 16) {
      g.fillStyle = 'rgba(255,120,120,0.35)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 16, y);
      g.lineTo(x + 8, y + 8);
      g.fill();
      g.fillStyle = 'rgba(60,0,0,0.35)';
      g.beginPath();
      g.moveTo(x, y + 16);
      g.lineTo(x + 16, y + 16);
      g.lineTo(x + 8, y + 8);
      g.fill();
    }
};
DRAW[TILE.plate] = (g) => {
  // Korean two-wheeler plate: white, black lettering (district line over the number).
  g.fillStyle = '#f1f1ec';
  g.fillRect(0, 0, T, T);
  g.strokeStyle = '#222';
  g.lineWidth = 6;
  g.strokeRect(8, 40, T - 16, T - 80);
  g.fillStyle = '#1b1b1b';
  g.textAlign = 'center';
  g.font = 'bold 34px sans-serif';
  g.fillText('서울마포 가', T / 2, 100);
  g.font = 'bold 72px sans-serif';
  g.fillText('3271', T / 2, 186);
};
DRAW[TILE.green] = (g) => {
  g.fillStyle = '#56b545';
  g.fillRect(0, 0, T, T);
  grain(g, 2500, 0.06);
  grain(g, 1500, 0.08, false, rnd(13));
  g.strokeStyle = 'rgba(255,255,255,0.15)';
  const r = rnd(17);
  for (let i = 0; i < 25; i++) {
    g.beginPath();
    const x = r() * T, y = r() * T;
    g.moveTo(x, y);
    g.lineTo(x + r() * 24 - 12, y + r() * 6);
    g.stroke();
  }
};
DRAW[TILE.basket] = (g) => {
  // Wire mesh basket: light grid over the dark inside.
  g.fillStyle = '#232527';
  g.fillRect(0, 0, T, T);
  g.strokeStyle = '#86c977';
  g.lineWidth = 5;
  for (let x = 8; x < T; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, T);
    g.stroke();
    g.beginPath();
    g.moveTo(0, x);
    g.lineTo(T, x);
    g.stroke();
  }
};
DRAW[TILE.steel] = (g) => {
  g.fillStyle = '#2b2e31';
  g.fillRect(0, 0, T, T);
  grain(g, 2500, 0.06);
  // chips in the paint showing bare metal, rust bloom
  const r = rnd(21);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(170,175,180,0.5)' : 'rgba(120,60,30,0.35)';
    g.beginPath();
    g.arc(r() * T, r() * T, 1 + r() * 3, 0, 6.3);
    g.fill();
  }
};

let atlas: THREE.CanvasTexture | null = null;
export function bikeAtlas(): THREE.CanvasTexture {
  if (atlas) return atlas;
  const c = document.createElement('canvas');
  c.width = c.height = N * T;
  const g = c.getContext('2d')!;
  for (let i = 0; i < N * N; i++) {
    g.save();
    g.translate((i % N) * T, Math.floor(i / N) * T);
    g.beginPath();
    g.rect(0, 0, T, T);
    g.clip();
    DRAW[i]?.(g);
    g.restore();
  }
  atlas = new THREE.CanvasTexture(c);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  return atlas;
}

let paintTex: THREE.CanvasTexture | null = null;
/** Two-wheeler body paint (tinted per vehicle): metallic flake, orange peel, chips and wear. */
export function bikePaintTex(): THREE.CanvasTexture {
  if (paintTex) return paintTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 256, 256);
  const r = rnd(31);
  for (let i = 0; i < 5000; i++) {
    const v = 200 + r() * 55;
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(r() * 256, r() * 256, 1, 1);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = 'rgba(40,40,40,0.5)';
    g.beginPath();
    g.arc(r() * 256, r() * 256, 0.8 + r() * 1.6, 0, 6.3);
    g.fill();
  }
  // a pinstripe decal
  g.fillStyle = 'rgba(30,30,30,0.55)';
  g.fillRect(0, 120, 256, 3);
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.fillRect(0, 126, 256, 2);
  paintTex = new THREE.CanvasTexture(c);
  paintTex.colorSpace = THREE.SRGBColorSpace;
  paintTex.wrapS = paintTex.wrapT = THREE.RepeatWrapping;
  return paintTex;
}

/** Make `m` sample the atlas by the per-vertex tile (aTile: index, repeat u, repeat v). */
export function useAtlas<M extends THREE.MeshStandardMaterial>(m: M, key: string): M {
  m.map = bikeAtlas();
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aTile;\nvarying vec3 vTile;\nvarying vec2 vTUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = aTile; vTUv = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTile;\nvarying vec2 vTUv;')
      .replace(
        '#include <map_fragment>',
        `{
          vec2 suv = vTUv * vTile.yz;
          float ti = floor(vTile.x + 0.5);
          vec2 cell = vec2(mod(ti, 4.0), floor(ti / 4.0));
          // Canvas rows run down, UV v runs up: flip inside the tile, then for the whole atlas.
          vec2 f = fract(suv);
          f.y = 1.0 - f.y;
          vec2 tuv = (cell + 0.03 + f * 0.94) / 4.0;
          tuv.y = 1.0 - tuv.y;
          vec4 texelColor = textureGrad(map, tuv, dFdx(suv) * 0.235, dFdy(suv) * 0.235);
          diffuseColor *= texelColor;
        }`,
      );
  };
  m.customProgramCacheKey = () => `${prevKey?.() ?? ''}|atlas-${key}`;
  return m;
}
