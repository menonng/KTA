// Buildings surveyed one by one: data/<region>.facades.json gives, for a building found by a
// point inside its footprint (map metres or latitude / longitude), its facade type, colours,
// bay width, storey height, window size, podium and crown, as street photographs show it.
// No names: the table holds positions only (the brand rule, docs/brand-bible.md).
//
// The building facade shader (world.ts FACADE) finds a wall's row in a raster of row numbers
// over the map, looked up 0.7 m inside the wall, and reads the row's five texels of parameters.
// The raster is 1 m fine wherever there is a surveyed building: it is kept as 64 m pages, and the
// first rows of the same texture say which page (two bytes: 0 none) covers each 64 m of the map. Loaded after the first frame; until then (and away from the raster) every building
// keeps the type the core chose for it (kta_core::facade).

import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { BLD_HEAD } from './storey';
import { packed } from '../net';

const MAT: Record<string, number> = { render: 0, brick: 1, red_brick: 1, dark_brick: 2, buff_brick: 2, tile: 3, mosaic: 4, concrete: 5, metal: 6, granite: 7 };
const TINT: Record<string, number> = { blue_green: 0, grey: 1, silver: 2, bronze: 3, green: 4, dark_blue: 5, clear: 6, gold: 7 };
const FEN: Record<string, number> = { punch: 0, ribbon: 1, fins: 2, curtain: 3 };
const PODIUM: Record<string, number> = { none: 0, stone: 1, glass: 3 };
const CROWN: Record<string, number> = { none: 0, cornice: 1, coping: 2, band: 3 };

/** One row of the table as written in the JSON. */
export interface FacadeEntry {
  /** A point inside the footprint: map x, z (m) ... */
  at?: [number, number];
  /** ... or latitude, longitude. */
  ll?: [number, number];
  /** Cladding (render, red_brick, dark_brick, buff_brick, tile, mosaic, concrete, metal, granite). */
  mat?: string;
  /** Window layout: punch, ribbon, fins, curtain. */
  win?: string;
  /** Curtain-wall glass: blue_green, grey, silver, bronze, green, dark_blue, clear, gold. */
  tint?: string;
  /** Wall (or glass) colour, #rrggbb. */
  color?: string;
  /** Window frames, fins' spandrels, curtain-wall grid: #rrggbb. */
  accent?: string;
  /** Podium stone: #rrggbb. */
  base?: string;
  /** Curtain wall: vertical mullion caps standing proud; glass all the way (no spandrel band). */
  caps?: boolean;
  noSpandrel?: boolean;
  /** Bay (window or panel) width and storey height, m. */
  bay?: number;
  storey?: number;
  /** Window width and height as shares of the bay and the storey. */
  winW?: number;
  winH?: number;
  podium?: string;
  podiumStoreys?: number;
  crown?: string;
  /** Where the description comes from (photograph ids). */
  src?: string;
}

/** What the façade kit needs to know of a surveyed building (render/kit/facade.ts). */
export interface FacadeRow {
  mat: number;
  fen: number;
  bay: number;
  storey: number;
  winW: number;
  winH: number;
  podium: number;
  podiumStoreys: number;
  crown: number;
  /** Curtain wall: 1 proud caps, 2 no spandrel band (as the shader's parameter row). */
  flags: number;
}

/** Side of a page of the raster (cells of 1 m) and pages across its texture: world.ts has the same. */
const PAGE = 64, ACROSS = 16;

export const FACADE_TABLE = {
  uFacIdx: { value: new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat) as THREE.Texture },
  uFacPar: { value: new THREE.DataTexture(new Uint8Array(20), 5, 1, THREE.RGBAFormat) as THREE.Texture },
  /** x0, z0 of the raster, the texture row its pages start at, pages per side (0: no table). */
  uFacRect: { value: new THREE.Vector4(0, 0, 0, 0) },
};
FACADE_TABLE.uFacIdx.value.needsUpdate = true;
FACADE_TABLE.uFacPar.value.needsUpdate = true;

/** Surveyed rows by building index (the core's, as facade_cell lists it). */
export const FACADE_ROWS = new Map<number, FacadeRow>();

const hex = (s: string | undefined): [number, number, number] | null => {
  const m = s && /^#?([0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

function inPoly(x: number, z: number, p: number[]) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function distPoly(x: number, z: number, p: number[]) {
  let d = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / Math.max(dx * dx + dz * dz, 1e-9)));
    d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return d;
}

/**
 * Fetch the table, find each row's building, build the raster and the parameter rows.
 * `toXZ` converts latitude / longitude to map metres. Returns the rows matched.
 */
export async function loadFacadeTable(game: Game, region: string, toXZ: (lat: number, lon: number) => [number, number], onReady?: () => void): Promise<number> {
  let list: FacadeEntry[];
  try {
    const r = await fetch(packed(`data/${region}.facades.json`));
    if (!r.ok) return 0;
    const j = await r.json();
    list = (Array.isArray(j) ? j : j.buildings) as FacadeEntry[];
  } catch {
    return 0;
  }
  const cs = game.ground_cell_size();
  const cellCache = new Map<string, { id: number; pts: number[] }[]>();
  const cellAt = (cx: number, cz: number) => {
    const k = `${cx},${cz}`;
    let v = cellCache.get(k);
    if (v) return v;
    v = [];
    const d = game.facade_cell(cx, cz);
    for (let o = 0; o < d.length; ) {
      const id = d[o], n = d[o + 1];
      o += BLD_HEAD;
      const pts: number[] = [];
      for (let i = 0; i < n; i++, o += 3) pts.push(d[o], d[o + 1]);
      v.push({ id, pts });
    }
    cellCache.set(k, v);
    return v;
  };
  type Hit = { row: number; pts: number[]; e: FacadeEntry };
  const hits: Hit[] = [];
  const used = new Set<number>();
  for (const e of list.slice(0, 255)) {
    const p = e.at ?? (e.ll ? toXZ(e.ll[0], e.ll[1]) : null);
    if (!p) continue;
    // Buildings are filed under the cell of their first corner: look in the neighbours too.
    const cx = Math.floor(p[0] / cs), cz = Math.floor(p[1] / cs);
    let best: { id: number; pts: number[] } | null = null;
    for (let i = cx - 1; i <= cx + 1 && !best; i++)
      for (let k = cz - 1; k <= cz + 1 && !best; k++)
        for (const b of cellAt(i, k)) if (inPoly(p[0], p[1], b.pts)) { best = b; break; }
    // A surveyed centre can fall just outside an L-shaped or concave footprint, or in a gap the
    // map draws between blocks: then the nearest footprint within 12 m.
    if (!best) {
      let bd = 12;
      for (let i = cx - 1; i <= cx + 1; i++)
        for (let k = cz - 1; k <= cz + 1; k++)
          for (const b of cellAt(i, k)) {
            const d = distPoly(p[0], p[1], b.pts);
            if (d < bd) { bd = d; best = b; }
          }
    }
    if (!best || used.has(best.id)) continue;
    used.add(best.id);
    hits.push({ row: hits.length + 1, pts: best.pts, e });
    const fen = FEN[e.win ?? 'punch'] ?? 0;
    FACADE_ROWS.set(best.id, {
      mat: fen === 3 ? TINT[e.tint ?? 'grey'] ?? 1 : MAT[e.mat ?? 'render'] ?? 0,
      fen,
      bay: e.bay ?? 0,
      storey: e.storey ?? 0,
      winW: e.winW ?? 0,
      winH: e.winH ?? 0,
      podium: PODIUM[e.podium ?? 'none'] ?? 0,
      podiumStoreys: e.podiumStoreys ?? 0,
      crown: CROWN[e.crown ?? 'none'] ?? 0,
      flags: (e.caps ? 1 : 0) | (e.noSpandrel ? 2 : 0),
    });
  }
  if (!hits.length) return 0;
  // Raster of row numbers: 1 m cells, each cell whose centre lies inside a footprint or within
  // 0.75 m of it, in pages of 64 m.
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const h of hits)
    for (let i = 0; i < h.pts.length; i += 2) {
      x0 = Math.min(x0, h.pts[i]); x1 = Math.max(x1, h.pts[i]);
      z0 = Math.min(z0, h.pts[i + 1]); z1 = Math.max(z1, h.pts[i + 1]);
    }
  x0 = Math.floor(x0 - 4); z0 = Math.floor(z0 - 4);
  const n = Math.ceil(Math.max(x1 + 4 - x0, z1 + 4 - z0) / PAGE), pages = new Map<number, Uint8Array>();
  const grow = 0.75;
  for (const h of hits) {
    let bx0 = Infinity, bz0 = Infinity, bx1 = -Infinity, bz1 = -Infinity;
    for (let i = 0; i < h.pts.length; i += 2) {
      bx0 = Math.min(bx0, h.pts[i]); bx1 = Math.max(bx1, h.pts[i]);
      bz0 = Math.min(bz0, h.pts[i + 1]); bz1 = Math.max(bz1, h.pts[i + 1]);
    }
    for (let k = Math.floor(bz0 - grow - z0); k <= Math.ceil(bz1 + grow - z0); k++)
      for (let i = Math.floor(bx0 - grow - x0); i <= Math.ceil(bx1 + grow - x0); i++) {
        const x = x0 + i + 0.5, z = z0 + k + 0.5;
        if (!inPoly(x, z, h.pts) && distPoly(x, z, h.pts) >= grow) continue;
        const key = Math.floor(k / PAGE) * n + Math.floor(i / PAGE);
        let pg = pages.get(key);
        if (!pg) pages.set(key, (pg = new Uint8Array(PAGE * PAGE)));
        pg[(k % PAGE) * PAGE + (i % PAGE)] = h.row;
      }
  }
  const TW = PAGE * ACROSS, top = Math.ceil((n * n * 2) / TW), high = top + PAGE * Math.ceil(pages.size / ACROSS);
  const idx = new Uint8Array(TW * high);
  let at = 0;
  for (const [key, pg] of pages) {
    const ox = (at % ACROSS) * PAGE, oy = top + Math.floor(at / ACROSS) * PAGE;
    for (let k = 0; k < PAGE; k++) idx.set(pg.subarray(k * PAGE, (k + 1) * PAGE), (oy + k) * TW + ox);
    at++;
    idx[key * 2] = at & 255;
    idx[key * 2 + 1] = at >> 8;
  }
  // Parameter rows (5 texels each): type, podium, crown, 1 | colour | bay, storey, window w, h |
  // accent, podium storeys | podium stone, flags (1 caps, 2 no spandrel).
  const W = 5;
  const par = new Uint8Array(W * 4 * 256);
  for (const h of hits) {
    const e = h.e;
    const fen = FEN[e.win ?? 'punch'] ?? 0;
    const mat = fen === 3 ? TINT[e.tint ?? 'grey'] ?? 1 : MAT[e.mat ?? 'render'] ?? 0;
    const o = h.row * W * 4;
    par.set([mat | (fen << 3), PODIUM[e.podium ?? 'none'] ?? 0, CROWN[e.crown ?? 'none'] ?? 0, 255], o);
    const c = hex(e.color);
    if (c) par.set([...c, 255], o + 4);
    const q = (v: number | undefined, k: number) => (v ? Math.max(1, Math.min(255, Math.round(v * k))) : 0);
    par.set([q(e.bay, 10), q(e.storey, 20), q(e.winW, 255), q(e.winH, 255)], o + 8);
    const a = hex(e.accent);
    par.set([...(a ?? [0, 0, 0]), e.podiumStoreys ? Math.min(4, e.podiumStoreys) : 0], o + 12);
    par.set([...(hex(e.base) ?? [0, 0, 0]), (e.caps ? 1 : 0) | (e.noSpandrel ? 2 : 0)], o + 16);
  }
  const ti = new THREE.DataTexture(idx, TW, high, THREE.RedFormat);
  ti.needsUpdate = true;
  const tp = new THREE.DataTexture(par, W, 256, THREE.RGBAFormat);
  tp.needsUpdate = true;
  FACADE_TABLE.uFacIdx.value.dispose();
  FACADE_TABLE.uFacPar.value.dispose();
  FACADE_TABLE.uFacIdx.value = ti;
  FACADE_TABLE.uFacPar.value = tp;
  FACADE_TABLE.uFacRect.value.set(x0, z0, top, n);
  onReady?.();
  console.info(`facade table: ${hits.length} of ${list.length} rows matched (${pages.size} pages, ${TW}x${high})`);
  return hits.length;
}
