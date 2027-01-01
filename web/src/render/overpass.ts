// Grade separation (kta_core::roadlevel): what stands along and under the roads that leave the
// ground. The core already lays each carriageway on its solved height profile and holds the
// edges as walls for whoever drives or walks there; this draws
//
//   decks     parapet (New Jersey section) on each edge, the deck's fascia below it, the slab's
//             underside and the piers with their cap beams where the deck is open underneath
//             (over 4.5 m); under that the ramp stands on an embankment between retaining walls
//   cuttings  the walls of an underpass's approach down to its road, a barrier along the top,
//             and the ground cut away over it (the street shader's cut mask, a moving window
//             around the camera); a street at grade crossing
//             over gets a slab under it
//   tunnels   the tunnel road, its walls and ceiling, and the portal headwall at each mouth; where
//             a tunnel is too shallow for a roof under the street it is a cutting like the others
//             (kta_core::roadlevel::open_cuts), with a barrier on its walls and the sky over it
//
// Heights, deck depth and pier spacing are estimates (docs/implementation-plan.md 2026-12-10
// (33)). Built after the first frames; every part has a procedural texture drawn here, so
// nothing is downloaded and the first screen compiles nothing new. 400 m cells (render/farcells.ts).
import * as THREE from 'three';
import { atOnce } from './slices';
import { farCell } from './farcells';
import { Geo, lineOf, sweep, along, JERSEY, type Line, barrierTexture, canvas, rng, tex, speckle } from './roadside';
import { brows, CutField, Halls, curtains, hull, risers, soffit, steps, tunnelEnd } from './trench';
import { setSky, SKY_FREE, SKY_SLAB, type SkyEdge } from './skydecks';
import { applyChannelMask, channelSource, setChannelHook, setCuttings } from './streetstyle';

type Game = {
  stream_heights(xz: Float32Array, stairs: boolean): Float32Array;
  stream_void(x: number, z: number): boolean;
  road_levels(): Float32Array;
  road_count(): number;
  level_walls(): Float32Array;
  tunnel_open(): Float32Array;
  tunnel_names(): string;
  foot_slabs(): Float32Array;
  level_piers(): Float32Array;
  river_decks(): Uint32Array;
  sky_ways(): Uint32Array;
  roofed(xz: Float32Array): Uint8Array;
  minimap_roads(): Float32Array;
  level_y(x: number, z: number, y: number, tol: number): number;
};

const CELL = 400;
const FAR = 900;
/** Deck slab depth under the road surface (m). */
const DECK_T = 1.4;
/** Over this the deck is open underneath (kta_core::roadlevel::OPEN_UNDER). */
const OPEN = 4.5;
/** Off the ground by more than this an edge has a wall (kta_core::roadlevel::EDGE). */
const EDGE = 1.0;
/** Wall line outside the carriageway's half width (kta_core::roadlevel::WALL_OUT). */
const WALL_OUT = 0.45;
/** The ground opens over a sinking road from here (m under the street): before its asphalt (3 to 8 cm
 *  over its profile: kta_core::mesh::road_y) is under the ground tiles, 8 cm down. In the hole the road's
 *  own material keeps what lies under the street (world.ts HOLE_DISCARD). */
const SINK = -0.1;
/** Embankments and closing walls go this far into the ground (m): the drawn ground is a mesh. */
const ROOT = 0.4;
/** Tunnel clear height (m), and how far under the street its ceiling stays whatever the depth. */
const TUNNEL_H = 5.2;
const LID = -0.42;
/** A footway's slab lies over a ramp from this depth on (kta_core::roadlevel FOOT_SLAB, 2.1 m). */
const SLAB_UNDER = -2.05;
/** Covered drives a landmark's own model builds (x, z, reach in metres): only the road is laid there,
 * no lining (its roof came up through the National Assembly's front platform). */
const OWN_COVER: [number, number, number][] = [[-952, 2869.8, 12]];
/** Cut mask window: texels a side and metres a texel. */
const MASK_N = 512;
const MASK_CELL = 1.0;
const FOOTWAY = 6, PEDESTRIAN = 7;

/** Weathered concrete of slab undersides and fascias: formwork panel joints, efflorescence
 *  and rust streaks from the drain outlets. */
function deckTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(311);
  g.fillStyle = '#9d9a92';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 3200, r, 120, 185, 0.32);
  g.strokeStyle = 'rgba(60,58,52,0.35)';
  g.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += 128) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * W, l = 30 + r() * 120;
    const gr = g.createLinearGradient(0, 0, 0, l);
    const rust = r() < 0.3;
    gr.addColorStop(0, rust ? 'rgba(120,72,40,0.35)' : 'rgba(225,222,210,0.35)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 2 + r() * 5, l);
  }
  return tex(c);
}

/** Metres of pier height one repeat of the pier texture covers (its dark foot shows once). */
const PIER_V = 16;

/** Pier concrete, 2 m wide by PIER_V high: vertical board marks, a joint at each 2 m lift, a darker
 *  splash zone and grime at the foot. */
function pierTexture() {
  const W = 128, H = 1024, M = H / PIER_V;
  const { c, g } = canvas(W, H);
  const r = rng(907);
  g.fillStyle = '#a6a299';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 7200, r, 125, 190, 0.3);
  for (let y = H; y > 0; y -= 2 * M) {
    for (let x = 0; x < W; x += 12) {
      g.fillStyle = `rgba(80,78,70,${0.06 + r() * 0.08})`;
      g.fillRect(x, y - 2 * M, 1, 2 * M);
    }
    g.fillStyle = `rgba(70,68,60,${0.12 + r() * 0.1})`;
    g.fillRect(0, y - 2 * M, W, 1);
  }
  const foot = g.createLinearGradient(0, H, 0, H - 0.9 * M);
  foot.addColorStop(0, 'rgba(48,45,40,0.6)');
  foot.addColorStop(1, 'rgba(48,45,40,0)');
  g.fillStyle = foot;
  g.fillRect(0, H - 0.9 * M, W, 0.9 * M);
  return tex(c);
}

/** Retaining wall of precast panels (3 m x 1.5 m) with drain weep holes and damp at the base. */
function retainTexture() {
  const W = 256, H = 128;
  const { c, g } = canvas(W, H);
  const r = rng(523);
  g.fillStyle = '#aaa59a';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 2400, r, 130, 195, 0.3);
  g.fillStyle = 'rgba(70,66,58,0.55)';
  for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 2, H);
  g.fillRect(0, 63, W, 2);
  for (let x = 64; x < W; x += 128) {
    g.fillStyle = '#3a3833';
    g.beginPath();
    g.arc(x, 100, 3, 0, Math.PI * 2);
    g.fill();
    const s = g.createLinearGradient(0, 100, 0, H);
    s.addColorStop(0, 'rgba(50,55,45,0.4)');
    s.addColorStop(1, 'rgba(50,55,45,0)');
    g.fillStyle = s;
    g.fillRect(x - 4, 100, 8, 28);
  }
  return tex(c);
}

/** Tunnel lining: cream tiles over a painted plinth, a lamp line along the top. */
function tunnelTexture() {
  const W = 256, H = 128;
  const { c, g } = canvas(W, H);
  const r = rng(77);
  g.fillStyle = '#d7d1bf';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(120,114,100,0.45)';
  for (let x = 0; x <= W; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += 16) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  // (a painted plinth 1.1 m high with a dark line over it; nearly black and higher, as it was, it read as
  // a gap at the foot of the wall)
  g.fillStyle = '#918e84';
  g.fillRect(0, H - 27, W, 27);
  g.fillStyle = '#5d5b54';
  g.fillRect(0, H - 29, W, 3);
  speckle(g, W, H, 900, r, 90, 140, 0.18);
  g.fillStyle = '#f4ead0';
  g.fillRect(0, 2, W, 5);
  return tex(c);
}

/** Black and yellow band along the lower edge of the beam over a mouth, worn at the edge the lorries touch. */
function hazardTexture() {
  const W = 256, H = 64;
  const { c, g } = canvas(W, H);
  const r = rng(41);
  g.fillStyle = '#d3a62b';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#23221f';
  for (let x = -H; x < W + H; x += 64) {
    g.beginPath();
    g.moveTo(x, H);
    g.lineTo(x + 32, H);
    g.lineTo(x + 32 + H, 0);
    g.lineTo(x + H, 0);
    g.fill();
  }
  speckle(g, W, H, 700, r, 70, 150, 0.25);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = 'rgba(150,146,136,0.5)';
    g.fillRect(r() * W, H - 3 - r() * 7, 6 + r() * 26, 2 + r() * 3);
  }
  return tex(c);
}

/** The names on the beams, one row each: raised letters on the concrete, as on Seoul's own. */
function plateTexture(names: string[]) {
  const W = 512, H = 64;
  const { c, g } = canvas(W, H * Math.max(1, names.length));
  g.fillStyle = '#bdb9ae';
  g.fillRect(0, 0, W, c.height);
  speckle(g, W, c.height, 500 * names.length, rng(97), 150, 200, 0.3);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  names.forEach((t, i) => {
    let px = 44;
    do g.font = `600 ${px}px Pretendard, sans-serif`;
    while (g.measureText(t).width > W - 40 && (px -= 2) > 12);
    g.fillStyle = 'rgba(255,255,250,0.6)';
    g.fillText(t, W / 2 - 1, (i + 0.5) * H - 1);
    g.fillStyle = '#34332f';
    g.fillText(t, W / 2 + 1, (i + 0.5) * H + 2);
  });
  return tex(c);
}

/** Tunnel asphalt with its dashed lane line. */
function tunnelRoadTexture() {
  const W = 128, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(13);
  g.fillStyle = '#3b3b3a';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 2600, r, 30, 95, 0.5);
  g.fillStyle = '#d8d6cc';
  g.fillRect(W / 2 - 2, 0, 4, H / 2);
  g.fillRect(2, 0, 3, H);
  g.fillRect(W - 5, 0, 3, H);
  return tex(c);
}

type Prof = { wi: number; half: number; x: number[]; y: number[]; z: number[] };

/** Quad strip between two polylines (a and b, each x, y, z arrays), normal given per point. */
function strip(G: Geo, ax: number[], ay: number[], az: number[], bx: number[], by: number[], bz: number[], n: (i: number) => [number, number, number], uLen: number, vLen: number, span?: [number, number]) {
  let s = 0, prev = -1;
  for (let i = 0; i < ax.length; i++) {
    if (i) s += Math.hypot(ax[i] - ax[i - 1], az[i] - az[i - 1]);
    const [nx, ny, nz] = n(i);
    // (upright: v is the height; level: the way across, or the picture would be one smeared row.
    // `span`: this part of the picture from a to b)
    const w = Math.abs(ny) > 0.7 ? Math.hypot(bx[i] - ax[i], bz[i] - az[i]) : 0;
    const a = G.vert(ax[i], ay[i], az[i], nx, ny, nz, s / uLen, span ? span[0] : w ? 0 : ay[i] / vLen);
    G.vert(bx[i], by[i], bz[i], nx, ny, nz, s / uLen, span ? span[1] : w ? w / vLen : by[i] / vLen);
    if (prev >= 0) G.quad(prev, prev + 1, a, a + 1);
    prev = a;
  }
}

/** The road of a tunnel or a cutting, `H` to each side of its line: in four across, so that it lies on the
 *  land it is drawn on (render/terrain.ts) where that bends under it. */
function paving(G: Geo, off: (k: number, o: number) => [number, number], H: number, y: number[]) {
  const N = 4, row: number[] = [];
  let s = 0, at: [number, number] | undefined;
  for (let k = 0; k < y.length; k++) {
    const p = off(k, 0);
    if (at) s += Math.hypot(p[0] - at[0], p[1] - at[1]);
    at = p;
    for (let j = 0; j <= N; j++) {
      const q = off(k, H * ((2 * j) / N - 1));
      row.push(G.vert(q[0], y[k], q[1], 0, 1, 0, j / N, s / 8));
    }
    const a = row.length - 2 * (N + 1);
    if (k) for (let j = 0; j < N; j++) G.quad(row[a + j], row[a + j + 1], row[a + N + 1 + j], row[a + N + 2 + j]);
  }
}

/** A box of size (sx, sy, sz) at centre c, turned `yaw` about y, into G (uv in metres / uv). */
function box(G: Geo, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, yaw: number, uv: number, uvY = uv, v0 = 0, lid = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (x: number, y: number, z: number): [number, number, number] => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
  const faces: [number[], [number, number, number], number, number][] = [
    [[1, 0, 0], [1, 0, 0], sz, sy],
    [[-1, 0, 0], [-1, 0, 0], sz, sy],
    [[0, 0, 1], [0, 0, 1], sx, sy],
    [[0, 0, -1], [0, 0, -1], sx, sy],
    [[0, -1, 0], [0, -1, 0], sx, sz],
  ];
  if (lid) faces.push([[0, 1, 0], [0, 1, 0], sx, sz]);
  for (const [d, nl, w, h] of faces) {
    const [dx, dy, dz] = d;
    // two axes spanning the face
    const ux = dy ? [1, 0, 0] : [dz, 0, -dx];
    const vy = dy ? [0, 0, 1] : [0, 1, 0];
    const nx = nl[0] * c + nl[2] * s, nz = -nl[0] * s + nl[2] * c;
    const base = G.pos.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = (dx * sx + a * ux[0] * sx + b * vy[0] * sx) / 2;
      const y = (dy * sy + a * ux[1] * sy + b * vy[1] * sy) / 2;
      const z = (dz * sz + a * ux[2] * sz + b * vy[2] * sz) / 2;
      const p = P(x, y, z);
      G.vert(p[0], p[1], p[2], nx, nl[1], nz, ((a + 1) / 2) * (w / uv), v0 + ((b + 1) / 2) * (h / uvY));
    }
    // wind so the face looks out along its normal
    const cross = (ux[1] * vy[2] - ux[2] * vy[1]) * dx + (ux[2] * vy[0] - ux[0] * vy[2]) * dy + (ux[0] * vy[1] - ux[1] * vy[0]) * dz;
    if (cross > 0) G.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else G.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

/** What keeps people out of a cutting, on top of its wall along `L`: a low straight kerb of concrete
 *  and a steel railing of two rails on it (as at the underpasses of Seoul and Incheon looked at). */
const KERB: [number, number][] = [[0.42, 0], [0.42, 0.32], [-0.02, 0.32], [-0.02, 0]];
const RAILS: [number, number][][] = [0.68, 1.04].map((h) => [[0.24, h - 0.035], [0.24, h + 0.035], [0.16, h + 0.035], [0.16, h - 0.035]]);
function railing(c: { parapet: Geo; rail: Geo }, L: Line) {
  sweep(c.parapet, L, KERB, false, 4, 0.81);
  for (const q of RAILS) sweep(c.rail, L, q, true, 4, 1);
  along(L, 2, (x, y, z, nx, nz) => box(c.rail, x + nx * 0.2, y + 0.68, z + nz * 0.2, 0.07, 0.76, 0.07, Math.atan2(nx, nz), 1));
}

export class Overpass {
  readonly group = new THREE.Group();
  private sky = new Set<number>();
  stats = { decks: 0, piers: 0, wallKm: 0, cutM2: 0, tunnels: 0, ends: 0, cells: 0, maskMs: 0, lids: 0 };
  /** Cut rectangles (centre x, z, unit along x, z, half length, half width). */
  private cuts: number[] = [];
  private maskAt: [number, number] | null = null;
  private maskData = new Uint8Array(MASK_N * MASK_N);
  /** The streams' openings (render/streams.ts): drawn into the mask, and into a far window. */
  private streams: { active: boolean; maskInto(d: Uint8Array, x0: number, z0: number, n: number, cell: number): void } | null = null;

  build(game: Game, scene: THREE.Scene) {
    atOnce(this.building(game, scene));
  }

  /** `build` in pieces (render/slices.ts): seconds of work over the whole map. */
  *building(game: Game, scene: THREE.Scene): Generator<void, void> {
    const lv = game.road_levels();
    if (!lv.length) return;
    const made: number[] = []; // (the cuts, handed over when all stands: a hole without its walls shows the sky)
    let turn = 0;
    const nr = game.road_count();
    const profs: Prof[] = [];
    const vkey = (x: number, z: number) => Math.round(x * 20) * 2097152 + Math.round(z * 20);
    for (let i = 0; i < lv.length; ) {
      const wi = lv[i], half = lv[i + 1], n = lv[i + 2];
      const p: Prof = { wi, half, x: [], y: [], z: [] };
      for (let k = 0; k < n; k++) {
        // (two points in one place have no direction between them, and no light on what stands there)
        const q = p.x.length - 1;
        if (q >= 0 && Math.hypot(lv[i + 3 + k * 3] - p.x[q], lv[i + 5 + k * 3] - p.z[q]) < 0.03) continue;
        p.x.push(lv[i + 3 + k * 3]);
        p.y.push(lv[i + 4 + k * 3]);
        p.z.push(lv[i + 5 + k * 3]);
      }
      i += 3 + n * 3;
      profs.push(p);
    }
    // (a tunnel that ends in a hook shorter than it is wide ends before it: its walls would fold over
    // each other in the corner)
    const met = new Map<number, number>();
    for (const p of profs) p.x.forEach((x, k) => met.set(vkey(x, p.z[k]), (met.get(vkey(x, p.z[k])) ?? 0) + 1));
    for (const p of profs) {
      if (++turn % 16 === 0) yield;
      if (p.wi < nr) continue;
      for (const last of [true, false]) {
        const at = (k: number) => (last ? p.x.length - 1 - k : k), d = (a: number, b: number) => [p.x[at(a)] - p.x[at(b)], p.z[at(a)] - p.z[at(b)]];
        if (p.x.length < 4 || (met.get(vkey(p.x[at(0)], p.z[at(0)])) ?? 0) > 1) continue;
        for (let k = 1, l = 0; k + 2 < p.x.length; k++) {
          const [ux, uz] = d(k - 1, k), [vx, vz] = d(k, k + 1), u = Math.hypot(ux, uz);
          if ((l += u) > p.half + 1.5) break;
          if ((ux * vx + uz * vz) / (u * Math.hypot(vx, vz)) > 0.7) continue;
          for (const q of [p.x, p.y, p.z]) last ? q.splice(q.length - k) : q.splice(0, k);
          break;
        }
      }
    }
    const profiled = new Set(profs.map((p) => p.wi));
    // (the bridges over the Han: drawn whole by render/hanriver.ts)
    const river = new Set(game.river_decks());
    // (the walks on decks of their own: their edges and floor are render/placeseoullo.ts's)
    const sky = (this.sky = new Set(game.sky_ways())), skyEdges: SkyEdge[] = [];
    // Every carriageway off the ground by cell, with its heights: what an edge runs beside.
    const RC = 24;
    const raised = new Map<number, number[]>();
    for (const p of profs) {
      if (++turn % 16 === 0) yield;
      if (p.wi >= nr) continue;
      for (let k = 0; k + 1 < p.x.length; k++) {
        const pad = p.half + 1;
        for (let gx = Math.floor((Math.min(p.x[k], p.x[k + 1]) - pad) / RC); gx <= Math.floor((Math.max(p.x[k], p.x[k + 1]) + pad) / RC); gx++)
          for (let gz = Math.floor((Math.min(p.z[k], p.z[k + 1]) - pad) / RC); gz <= Math.floor((Math.max(p.z[k], p.z[k + 1]) + pad) / RC); gz++) {
            const key = gx * 100003 + gz;
            let l = raised.get(key);
            if (!l) raised.set(key, (l = []));
            l.push(p.wi, p.x[k], p.z[k], p.x[k + 1], p.z[k + 1], p.half, p.y[k], p.y[k + 1]);
          }
      }
    }
    /** Another carriageway within `tol` m of height `y` at a point. */
    const beside = (wi: number, x: number, z: number, y: number, tol: number) => {
      const l = raised.get(Math.floor(x / RC) * 100003 + Math.floor(z / RC));
      if (!l) return false;
      for (let k = 0; k < l.length; k += 8) {
        if (l[k] === wi) continue;
        const dx = l[k + 3] - l[k + 1], dz = l[k + 4] - l[k + 2];
        const t = Math.max(0, Math.min(1, ((x - l[k + 1]) * dx + (z - l[k + 2]) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - l[k + 1] - dx * t, z - l[k + 2] - dz * t) < l[k + 5] && Math.abs(l[k + 6] + (l[k + 7] - l[k + 6]) * t - y) < tol) return true;
      }
      return false;
    };
    /** A road passing under a deck of height `y` across its direction (ux, uz) at a point. */
    const under = (wi: number, x: number, z: number, y: number, ux: number, uz: number) => {
      const across = (dx: number, dz: number) => Math.abs(dx * ux + dz * uz) < 0.8 * Math.hypot(dx, dz);
      const g = grade.get(gkey(x, z));
      if (g)
        for (let k = 0; k < g.length; k += 5) {
          const dx = g[k + 2] - g[k], dz = g[k + 3] - g[k + 1];
          const t = Math.max(0, Math.min(1, ((x - g[k]) * dx + (z - g[k + 1]) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - g[k] - dx * t, z - g[k + 1] - dz * t) < g[k + 4] + 0.5 && across(dx, dz)) return true;
        }
      const l = raised.get(Math.floor(x / RC) * 100003 + Math.floor(z / RC));
      if (l)
        for (let k = 0; k < l.length; k += 8) {
          if (l[k] === wi) continue;
          const dx = l[k + 3] - l[k + 1], dz = l[k + 4] - l[k + 2];
          const t = Math.max(0, Math.min(1, ((x - l[k + 1]) * dx + (z - l[k + 2]) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - l[k + 1] - dx * t, z - l[k + 2] - dz * t) < l[k + 5] + 0.5 && l[k + 6] + (l[k + 7] - l[k + 6]) * t < y - 2 && across(dx, dz)) return true;
        }
      return false;
    };

    // Carriageways at grade (for streets crossing over a cutting).
    const GC = 16;
    const grade = new Map<number, number[]>();
    const gkey = (x: number, z: number) => Math.floor(x / GC) * 100003 + Math.floor(z / GC);
    const roads = game.minimap_roads();
    // (the tiles keep 5 cm: kta_core::data::vkey)
    const uses = new Map<number, number>();
    const endsAt = new Map<number, number[]>();
    for (let i = 0, ri = 0; i < roads.length; ri++) {
      if (ri % 256 === 0) yield;
      const n = roads[i], kind = roads[i + 1] & 0x7f, width = roads[i + 2];
      const at = i + 3;
      i += 3 + n * 2;
      for (let k = 0; k < n; k++) {
        const key = vkey(roads[at + k * 2], roads[at + k * 2 + 1]);
        uses.set(key, (uses.get(key) ?? 0) + 1);
        if (k === 0 || k === n - 1) (endsAt.get(key) ?? endsAt.set(key, []).get(key)!).push(ri);
      }
      if (profiled.has(ri) || kind === FOOTWAY || kind === PEDESTRIAN) continue;
      for (let k = 0; k + 1 < n; k++) {
        const ax = roads[at + k * 2], az = roads[at + k * 2 + 1], bx = roads[at + k * 2 + 2], bz = roads[at + k * 2 + 3];
        const pad = width / 2 + 1;
        for (let gx = Math.floor((Math.min(ax, bx) - pad) / GC); gx <= Math.floor((Math.max(ax, bx) + pad) / GC); gx++)
          for (let gz = Math.floor((Math.min(az, bz) - pad) / GC); gz <= Math.floor((Math.max(az, bz) + pad) / GC); gz++) {
            const key = gx * 100003 + gz;
            let l = grade.get(key);
            if (!l) grade.set(key, (l = []));
            l.push(ax, az, bx, bz, width / 2, ri);
          }
      }
    }
    const atGrade = (x: number, z: number, but?: Set<number>) => {
      const l = grade.get(gkey(x, z));
      if (!l) return false;
      for (let k = 0; k < l.length; k += 6) {
        if (but?.has(l[k + 5])) continue;
        const dx = l[k + 2] - l[k], dz = l[k + 3] - l[k + 1];
        const t = Math.max(0, Math.min(1, ((x - l[k]) * dx + (z - l[k + 1]) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - l[k] - dx * t, z - l[k + 1] - dz * t) < l[k + 4]) return true;
      }
      return false;
    };

    // (the underpasses with a name of their own carry it over their mouths)
    const named = game.tunnel_names().split('\n').map((t) => (/(지하차도|굴다리|보차도|나들목)$/.test(t) ? t : ''));
    const plates = [...new Set(named.filter(Boolean))];
    const mats = {
      deck: new THREE.MeshStandardMaterial({ map: deckTexture(), roughness: 0.9 }),
      pier: new THREE.MeshStandardMaterial({ map: pierTexture(), roughness: 0.88 }),
      retain: new THREE.MeshStandardMaterial({ map: retainTexture(), roughness: 0.9 }),
      parapet: new THREE.MeshStandardMaterial({ map: barrierTexture(), roughness: 0.92 }),
      lining: new THREE.MeshStandardMaterial({ map: tunnelTexture(), roughness: 0.6, emissive: new THREE.Color(0x1a1812) }),
      troad: new THREE.MeshStandardMaterial({ map: tunnelRoadTexture(), roughness: 0.85 }),
      rail: new THREE.MeshStandardMaterial({ color: 0x8d9290, roughness: 0.45, metalness: 0.55 }),
      hazard: new THREE.MeshStandardMaterial({ map: hazardTexture(), roughness: 0.7 }),
      plate: new THREE.MeshStandardMaterial({ map: plateTexture(plates), roughness: 0.8 }),
    };
    mats.lining.shadowSide = THREE.DoubleSide;
    type Cell = Record<keyof typeof mats, Geo>;
    const cells = new Map<string, Cell>();
    const cellOf = (x: number, z: number) => {
      const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
      let c = cells.get(k);
      if (!c) cells.set(k, (c = { deck: new Geo(), pier: new Geo(), retain: new Geo(), parapet: new Geo(), lining: new Geo(), troad: new Geo(), rail: new Geo(), hazard: new Geo(), plate: new Geo() }));
      return c;
    };

    // Walls: parapets and fascias on decks and ramps, retaining walls of cuttings.
    const walls = game.level_walls();
    // the open stretches of the tunnels: way -> from, to (m along it)
    const openOf = new Map<number, [number, number][]>();
    const oc = game.tunnel_open();
    for (let i = 0; i < oc.length; i += 3) (openOf.get(oc[i]) ?? openOf.set(oc[i], []).get(oc[i])!).push([oc[i + 1], oc[i + 2]]);
    const profOf = new Map(profs.map((p) => [p.wi, p]));
    /** Is the tunnel `way` open at the point of it nearest (x, z)? */
    const isOpen = (way: number, x: number, z: number) => {
      const l = openOf.get(way), p = profOf.get(way);
      if (!l || !p) return false;
      let best = Infinity, at = 0, s = 0;
      for (let k = 0; k + 1 < p.x.length; k++) {
        const dx = p.x[k + 1] - p.x[k], dz = p.z[k + 1] - p.z[k], len = Math.hypot(dx, dz);
        const t = Math.max(0, Math.min(1, ((x - p.x[k]) * dx + (z - p.z[k]) * dz) / (len * len || 1))), d = Math.hypot(x - p.x[k] - dx * t, z - p.z[k] - dz * t);
        if (d < best) (best = d), (at = s + t * len);
        s += len;
      }
      return l.some(([a, b]) => at >= a - 0.05 && at <= b + 0.05);
    };
    // (which edges of the sunk roads have one, by cell: way, side, x, z)
    const walled = new Map<number, number[]>();
    const hasWall = (wi: number, side: number, x: number, z: number) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const l = walled.get(gkey(x + i * 2, z + j * 2));
          if (l) for (let k = 0; k < l.length; k += 4) if (l[k] === wi && l[k + 1] === side && Math.hypot(l[k + 2] - x, l[k + 3] - z) < 1.6) return true;
        }
      return false;
    };
    // the footways that go straight over a cutting: from, to, half width
    const fs = game.foot_slabs(), slabs: number[][] = [];
    for (let i = 0; i < fs.length; i += 5) slabs.push(Array.from(fs.subarray(i, i + 5)));
    const inSlab = ([ax, az, bx, bz, w]: number[], x: number, z: number, pad: number) => {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - ax - dx * t, z - az - dz * t) < w + pad;
    };
    // (two that meet at a bend are cut to one mitre: a wedge of sky stood between their outer corners. How far
    // a point `o` to the right of a slab's line goes past its end, or stops short of it)
    const mitre = (i: number, far: boolean) => {
      const q = slabs[i], [x, z, ox, oz] = far ? [q[2], q[3], q[0], q[1]] : [q[0], q[1], q[2], q[3]];
      for (let j = 0; j < slabs.length; j++) {
        if (j === i) continue;
        const r = slabs[j];
        for (const [ex, ez, fx, fz] of [[r[0], r[1], r[2], r[3]], [r[2], r[3], r[0], r[1]]]) {
          if (Math.hypot(ex - x, ez - z) > 0.3) continue;
          // (on along this one, on along the other: the turn between them)
          const ux = x - ox, uz = z - oz, vx = fx - ex, vz = fz - ez, turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
          if (Math.abs(turn) < 2) return (Math.tan(turn / 2) * (far ? 1 : -1)) as number;
        }
      }
      return 0;
    };
    for (const [i, [ax, az, bx, bz, w]] of slabs.entries()) {
      yield;
      const c = cellOf((ax + bx) / 2, (az + bz) / 2), len = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / len, uz = (bz - az) / len;
      const m0 = mitre(i, false), m1 = mitre(i, true), e0 = Math.abs(m0) * w, e1 = Math.abs(m1) * w;
      // (every other one a hair lower, or they would flicker where they lie on each other)
      box(c.deck, (ax + bx) / 2 + (ux * (e1 - e0)) / 2, -0.2 - (i % 2) * 0.006, (az + bz) / 2 + (uz * (e1 - e0)) / 2, 2 * w, 0.48, len + e0 + e1, Math.atan2(ux, uz), 4, 4, 0, true);
      for (const sd of [1, -1]) {
        const nx = uz * sd, nz = -ux * sd, o = w - 0.42, a = m0 * o * sd, b = m1 * o * sd;
        if (len + a + b < 0.3) continue;
        railing(c, { x: [ax + nx * o - ux * a, bx + nx * o + ux * b], y: [0.03, 0.03], z: [az + nz * o - uz * a, bz + nz * o + uz * b], s: [0, len + a + b], nx: [nx, nx], nz: [nz, nz] });
      }
    }
    const runs: [number, number, number[]][] = [];
    for (let i = 0; i < walls.length; ) {
      const way = walls[i], side = walls[i + 1], pts: number[] = [];
      // (two points in one place have no direction: the wall was drawn without its light, all white)
      for (let k = i + 3; k < i + 3 + walls[i + 2] * 3; k += 3) {
        const q = pts.length - 3;
        if (q < 0 || Math.hypot(walls[k] - pts[q], walls[k + 2] - pts[q + 2]) > 0.03) pts.push(walls[k], walls[k + 1], walls[k + 2]);
      }
      const n = pts.length / 3;
      i += 3 + walls[i + 2] * 3;
      if (n < 2 || river.has(way)) continue;
      if (sky.has(way)) {
        skyEdges.push({ side, pts });
        continue;
      }
      if (way < nr) {
        runs.push([way, side, pts]);
        continue;
      }
      // (a covered tunnel has its lining: nothing of it stands in the street above)
      let run: number[] = [];
      for (let k = 0; k <= n; k++) {
        if (k < n && isOpen(way, pts[k * 3], pts[k * 3 + 2])) run.push(pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]);
        else {
          if (run.length > 3) runs.push([way, side, run]);
          run = [];
        }
      }
    }
    setSky(profs.filter((p) => sky.has(p.wi)).map((p) => ({ half: p.half, x: p.x, y: p.y, z: p.z })), skyEdges);
    for (const [way, side, pts] of runs) {
      yield;
      const n = pts.length / 3;
      const L = lineOf(pts, side);
      const mid = Math.floor(n / 2);
      const c = cellOf(L.x[mid], L.z[mid]);
      this.stats.wallKm += L.s[n - 1] / 1000;
      const up = L.y[mid] > 0;
      if (!up)
        for (let k = 0; k < n; k++) {
          const key = gkey(pts[k * 3], pts[k * 3 + 2]);
          let l = walled.get(key);
          if (!l) walled.set(key, (l = []));
          l.push(way, side, pts[k * 3], pts[k * 3 + 2]);
        }
      if (up) {
        // the parapet on the deck edge (what is under the edge: `flanks` below)
        sweep(c.parapet, L, JERSEY, false, 4, 0.81);
      } else {
        // the cutting's wall face (towards the road), a barrier along its top at street level
        const ix = L.x.map((x, k) => x - L.nx[k] * 0.05), iz = L.z.map((z, k) => z - L.nz[k] * 0.05);
        const top = L.y.map(() => 0.02);
        strip(c.retain, ix, top, iz, ix, L.y, iz, (k) => [-L.nx[k], 0, -L.nz[k]], 3, 1.5);
        // (a post at each end: where the wall of another way takes over at an angle the two faces
        // leave a slit between them, and the light of the sky in it)
        for (const k of [0, n - 1]) {
          if (L.y[k] > -0.4) continue;
          const h = 0.3 - L.y[k];
          box(c.retain, L.x[k] + L.nx[k] * 0.12, 0.02 - h / 2, L.z[k] + L.nz[k] * 0.12, 0.36, h, 0.36, Math.atan2(L.nx[k], L.nz[k]), 3, 1.5);
        }
        // (open where a footway goes over the cutting)
        const over = L.x.map((x, k) => slabs.some((q) => inSlab(q, x, L.z[k], 0)));
        for (let a = 0; a < n; a++) {
          if (over[a]) continue;
          let b = a;
          while (b + 1 < n && !over[b + 1]) b++;
          const cut = (l: number[]) => l.slice(a, b + 1);
          if (b > a) railing(c, { x: cut(L.x), y: cut(top).map(() => 0), z: cut(L.z), s: cut(L.s), nx: cut(L.nx), nz: cut(L.nz) });
          a = b;
        }
      }
    }

    // Where tunnels run into each other they are one hall: no lining of one stands across the other
    // (the core has no wall there either). Their segments by 32 m cell.
    const bores = new Map<string, [Prof, number][]>();
    for (const p of profs) {
      if (++turn % 16 === 0) yield;
      if (p.wi < nr) continue;
      for (let k = 0; k + 1 < p.x.length; k++) {
        const r = p.half + 1, lo = (a: number, b: number) => Math.floor((Math.min(a, b) - r) / 32), hi = (a: number, b: number) => Math.floor((Math.max(a, b) + r) / 32);
        for (let i = lo(p.x[k], p.x[k + 1]); i <= hi(p.x[k], p.x[k + 1]); i++)
          for (let j = lo(p.z[k], p.z[k + 1]); j <= hi(p.z[k], p.z[k + 1]); j++) {
            const l = bores.get(`${i},${j}`);
            if (l) l.push([p, k]);
            else bores.set(`${i},${j}`, [[p, k]]);
          }
      }
    }
    // (each tunnel's place in the order of floors and roofs: one none of its neighbours has)
    const beds = new Map<number, Set<number>>(), plyOf = new Map<number, number>();
    for (const l of bores.values()) {
      const ids = new Set(l.map(([p]) => p.wi));
      for (const i of ids) {
        const b = beds.get(i) ?? new Set<number>();
        ids.forEach((j) => b.add(j));
        beds.set(i, b);
      }
    }
    for (const [i, near] of beds) {
      const used = new Set([...near].map((j) => plyOf.get(j)));
      let k = 0;
      while (used.has(k)) k++;
      plyOf.set(i, k);
    }
    const inBore = (p: Prof, x: number, z: number, y: number) => {
      for (const [o, k] of bores.get(`${Math.floor(x / 32)},${Math.floor(z / 32)}`) ?? []) {
        if (o === p) continue;
        const vx = o.x[k + 1] - o.x[k], vz = o.z[k + 1] - o.z[k], l2 = vx * vx + vz * vz;
        const t = ((x - o.x[k]) * vx + (z - o.z[k]) * vz) / (l2 || 1);
        if (l2 < 1e-4 || t < 0 || t > 1 || Math.abs(o.y[k] + (o.y[k + 1] - o.y[k]) * t - y) > 4) continue;
        if (Math.hypot(x - o.x[k] - vx * t, z - o.z[k] - vz * t) < o.half + 0.4) return true;
      }
      return false;
    };

    /** Up to where the side of a sunk road is to be closed at a point of its edge (null: open or walled). */
    const shut = (p: Prof, side: number, x: number, z: number, y: number): number | null => {
      if (hasWall(p.wi, side, x, z) || inBore(p, x, z, y)) return null;
      let top = -Infinity;
      const l = raised.get(Math.floor(x / RC) * 100003 + Math.floor(z / RC)) ?? [];
      for (let k = 0; k < l.length; k += 8) {
        if (l[k] === p.wi) continue;
        const dx = l[k + 3] - l[k + 1], dz = l[k + 4] - l[k + 2];
        const t = Math.max(0, Math.min(1, ((x - l[k + 1]) * dx + (z - l[k + 2]) * dz) / (dx * dx + dz * dz || 1))), h = l[k + 6] + (l[k + 7] - l[k + 6]) * t;
        if (Math.hypot(x - l[k + 1] - dx * t, z - l[k + 2] - dz * t) < l[k + 5] + 0.3 && h < 0.5) {
          if (h < y + 0.12) return null;
          top = Math.max(top, Math.min(0.02, h + 0.06));
        }
      }
      // (inside a bend the edge of one leg runs over the other)
      for (let k = 0; k + 1 < p.x.length; k++) {
        const dx = p.x[k + 1] - p.x[k], dz = p.z[k + 1] - p.z[k], t = Math.max(0, Math.min(1, ((x - p.x[k]) * dx + (z - p.z[k]) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - p.x[k] - dx * t, z - p.z[k] - dz * t) < p.half + WALL_OUT - 0.2) return null;
      }
      return top === -Infinity ? 0.02 : top;
    };

    // Slab undersides, cuttings and tunnels from the profiles.
    // (a tunnel goes in pieces: covered, open; `mouth`: at which of its ends it comes out)
    // (how many tunnels come to a point)
    const meet = new Map<number, number>();
    for (const p of profs) if (p.wi >= nr) p.x.forEach((x, k) => meet.set(vkey(x, p.z[k]), (meet.get(vkey(x, p.z[k])) ?? 0) + (k && k < p.x.length - 1 ? 2 : 1)));
    const tunnelEnds = new Set(profs.filter((p) => p.wi >= nr && p.x.length).flatMap((p) => [0, p.x.length - 1].map((k) => vkey(p.x[k], p.z[k]))));
    const halls = new Halls(profs, river), ends: ((f: CutField) => void)[] = [];
    const pieces: { p: Prof; kind: 'road' | 'bore' | 'cut'; mouth: [boolean, boolean] }[] = [];
    for (const p of profs) {
      if (++turn % 16 === 0) yield;
      if (p.x.length < 2 || river.has(p.wi)) continue;
      if (p.wi < nr) {
        pieces.push({ p, kind: 'road', mouth: [false, false] });
        continue;
      }
      const at = [0];
      for (let k = 1; k < p.x.length; k++) at.push(at[k - 1] + Math.hypot(p.x[k] - p.x[k - 1], p.z[k] - p.z[k - 1]));
      const end = at[at.length - 1], cuts = (openOf.get(p.wi) ?? []).map(([q, r]) => [Math.max(0, q), Math.min(end, r)]).sort((q, r) => q[0] - r[0]);
      const part = (s0: number, s1: number): Prof => {
        const o: Prof = { wi: p.wi, half: p.half, x: [], y: [], z: [] };
        const put = (v: number) => {
          let k = 1;
          while (k + 1 < at.length && at[k] < v) k++;
          const t = (v - at[k - 1]) / (at[k] - at[k - 1] || 1);
          for (const c of ['x', 'y', 'z'] as const) o[c].push(p[c][k - 1] + (p[c][k] - p[c][k - 1]) * t);
        };
        put(s0);
        // (close enough for the roof to follow a stream's bed over it)
        for (let k = 1; k < at.length; k++) {
          const m = Math.max(1, Math.ceil((at[k] - at[k - 1]) / 3));
          for (let q = 1; q <= m; q++) {
            const v = at[k - 1] + ((at[k] - at[k - 1]) * q) / m;
            if (v > s0 + 0.2 && v < s1 - 0.2) put(v);
          }
        }
        put(s1);
        return o;
      };
      // (its own ends are mouths where a road of the street's carries on)
      const out = [0, p.x.length - 1].map((k) => uses.has(vkey(p.x[k], p.z[k])));
      let s0 = 0;
      for (const [q, r] of [...cuts, [end, end]]) {
        if (q - s0 > 0.3) pieces.push({ p: part(s0, q), kind: 'bore', mouth: [s0 > 0 || out[0], q < end || out[1]] });
        if (r - q > 0.3) pieces.push({ p: part(q, r), kind: 'cut', mouth: [false, false] });
        s0 = r;
      }
    }
    for (const { p, kind, mouth } of pieces) {
      yield;
      const n = p.x.length;
      const tx: number[] = [], tz: number[] = [];
      for (let k = 0; k < n; k++) {
        const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
        const dx = p.x[b] - p.x[a], dz = p.z[b] - p.z[a], l = Math.hypot(dx, dz) || 1;
        tx.push(dx / l);
        tz.push(dz / l);
      }
      const off = (k: number, o: number): [number, number] => [p.x[k] + tz[k] * o, p.z[k] - tx[k] * o];
      const W = p.half + WALL_OUT + 0.3;
      if (kind === 'bore') {
        // (the core takes it down below the streams' beds.) Where it comes out over a channel it is a
        // bridge: a slab, with no walls and no roof
        const bed = game.stream_heights(new Float32Array(p.x.flatMap((x, k) => [x, p.z[k]])), false);
        const wet = p.x.map((_, k) => Number.isFinite(bed[k])), Y = p.y;
        const bridge = wet.map(() => false);
        for (let a = 0, b = 0; a < n; a = ++b) {
          while (b < n && wet[b]) b++;
          const mid = (a + b) >> 1;
          if (b > a && Y[mid] > bed[mid] + 0.5) bridge.fill(true, a, b);
        }
        this.stats.tunnels++;
        const c = cellOf(p.x[n >> 1], p.z[n >> 1]);
        const H = p.half + 0.6;
        const L = (o: number) => [Array.from({ length: n }, (_, k) => off(k, o)[0]), Array.from({ length: n }, (_, k) => off(k, o)[1])];
        const [lx, lz] = L(H), [rx, rz] = L(-H);
        // (floors and roofs that overlap lie a few millimetres apart, or they would flicker)
        const ply = (plyOf.get(p.wi) ?? 0) * 0.006;
        const floor = Y.map((y) => y + 0.07 + ply), roof = Y.map((y, k) => (wet[k] && !bridge[k] ? Math.min(y + TUNNEL_H, bed[k] - 0.3) : bridge[k] || y > SLAB_UNDER ? y + TUNNEL_H : Math.min(y + TUNNEL_H, LID)) - ply);
        // road (seen from above), walls and ceiling (seen from inside)
        paving(c.troad, off, H, floor);
        if (OWN_COVER.some(([x, z, r]) => p.x.some((q, k) => k > 0 && k < n - 1 && Math.hypot(q - x, p.z[k] - z) < r) || Math.hypot((p.x[0] + p.x[n - 1]) / 2 - x, (p.z[0] + p.z[n - 1]) / 2 - z) < r)) continue;
        // (where it runs into another one that lies lower the edge of its floor shows)
        for (const [wx, wz, sd] of [[lx, lz, 1], [rx, rz, -1]] as const) strip(c.deck, wx, floor.map((y) => y - 0.3), wz, wx, floor, wz, (k) => [sd * tz[k], 0, -sd * tx[k]], 4, 2);
        steps(p, tx, tz, H, floor, halls, cellOf);
        brows(p, tx, tz, H, roof, halls, cellOf);
        soffit(p, tx, tz, H, halls, cellOf);
        risers(p, tx, tz, H, halls, cellOf);
        for (const [wx, wz, sd] of [[lx, lz, -1], [rx, rz, 1]] as const) {
          // (the piece that crosses into the other stays, or a slit would open at the corner)
          const gone = wx.map((x, k) => bridge[k] || inBore(p, x, wz[k], Y[k]));
          for (let a = 0; a + 1 < n; a++) {
            let b = a;
            while (b + 1 < n && !(gone[b] && gone[b + 1])) b++;
            if (b === a) {
              // (both ends of this length are in the other one, all of it may not be)
              if (bridge[a] || bridge[a + 1]) continue;
              const m = Math.max(1, Math.ceil(Math.hypot(wx[a + 1] - wx[a], wz[a + 1] - wz[a]))), at = (l: number[], u: number) => l[a] + (l[a + 1] - l[a]) * u;
              for (let j = 0; j < m; j++) {
                const u = (j + 0.5) / m;
                if (halls.inside(at(wx, u), at(wz, u), at(Y, u), p.wi, 0.35)) continue;
                const e = [Math.max(0, (j - 0.1) / m), Math.min(1, (j + 1.1) / m)], pick = (l: number[]) => e.map((q) => at(l, q));
                strip(c.lining, pick(wx), pick(floor), pick(wz), pick(wx), pick(roof), pick(wz), () => [sd * tz[a], 0, -sd * tx[a]], 4, TUNNEL_H, [0, 1]);
              }
              continue;
            }
            const cut = (l: number[]) => l.slice(a, b + 1);
            // (a hand past its ends: two that meet at a corner leave no hairline between them)
            const long = (l: number[]) => {
              const o = cut(l), z = o.length - 1, q = 0.1 / (Math.hypot(wx[a + 1] - wx[a], wz[a + 1] - wz[a]) || 1), r = 0.1 / (Math.hypot(wx[b] - wx[b - 1], wz[b] - wz[b - 1]) || 1);
              const [e0, e1] = [o[0] - (o[1] - o[0]) * q, o[z] + (o[z] - o[z - 1]) * r];
              (o[0] = e0), (o[z] = e1);
              return o;
            };
            strip(c.lining, long(wx), cut(floor), long(wz), long(wx), cut(roof), long(wz), (k) => [sd * tz[a + k], 0, -sd * tx[a + k]], 4, TUNNEL_H, [0, 1]);
            a = b;
          }
        }
        for (let a = 0; a + 1 < n; a++) {
          const open = bridge[a] && bridge[a + 1];
          let b = a + 1;
          while (b + 1 < n && (bridge[b] && bridge[b + 1]) === open) b++;
          const cut = (l: number[]) => l.slice(a, b + 1);
          // (the tiles between the dado and the lamps)
          if (!open) strip(c.lining, cut(lx), cut(roof), cut(lz), cut(rx), cut(roof), cut(rz), () => [0, -1, 0], 4, 4, [0.3, 0.92]);
          else {
            const low = cut(floor).map((y) => y - 0.9), top = cut(floor).map((y) => y + 1);
            strip(c.deck, cut(lx), low, cut(lz), cut(rx), low, cut(rz), () => [0, -1, 0], 4, 4);
            for (const [wx, wz, sd] of [[lx, lz, -1], [rx, rz, 1]] as const) {
              strip(c.parapet, cut(wx), low, cut(wz), cut(wx), top, cut(wz), (k) => [-sd * tz[a + k], 0, sd * tx[a + k]], 4, 1.9);
              strip(c.parapet, cut(wx), cut(floor), cut(wz), cut(wx), top, cut(wz), (k) => [sd * tz[a + k], 0, -sd * tx[a + k]], 4, 1);
            }
          }
          a = b - 1;
        }
        // deep in the ground each end has jambs beside it: ways that meet there at an angle, or a
        // narrow one and a wide one, would leave a slit between their walls
        for (const [k, dir] of [[0, -1], [n - 1, 1]] as const) {
          if (Y[k] + TUNNEL_H > -0.3) continue;
          for (const sd of [1, -1]) {
            const [ax, az] = off(k, sd * (H - 0.05)), [bx, bz] = off(k, sd * (H + 1.3)), [mx, mz] = off(k, sd * (H + 0.65));
            if (inBore(p, mx - tx[k] * dir, mz - tz[k] * dir, Y[k])) continue;
            const v = (x: number, z: number, u: number, t: number) => c.lining.vert(x, t ? roof[k] : floor[k], z, tx[k] * dir, 0, tz[k] * dir, u, t);
            c.lining.quad(v(ax, az, 0, 0), v(ax, az, 0, 1), v(bx, bz, 0.34, 0), v(bx, bz, 0.34, 1));
          }
        }
        ends.push((f) => void hull(p, tx, tz, H + 0.4, roof, (k) => bridge[k], halls, f, cellOf));
        const whole = profOf.get(p.wi)!;
        for (const [k, dir] of [[0, -1], [n - 1, 1]] as const) {
          // (where the way itself ends, not where it only comes out into the open)
          const e = dir < 0 ? 0 : whole.x.length - 1;
          if (bridge[k] || Y[k] > -1 || Math.hypot(whole.x[e] - p.x[k], whole.z[e] - p.z[k]) > 0.05) continue;
          const at = vkey(p.x[k], p.z[k]);
          ends.push((f) => tunnelEnd(p, tx[k], tz[k], k, dir, floor[k], roof[k], H, !uses.has(at) && meet.get(at)! < 2, halls, f, cellOf));
        }
        // the beam over each mouth: as thick as what lies over the road there, up to a kerb's height
        // over the street, with its band of warning stripes and its name
        for (const [k, there, dir] of [[0, mouth[0], -1], [n - 1, mouth[1], 1]] as const) {
          if (wet[k] || !there || roof[k] > -0.3) continue;
          const street = atGrade(p.x[k], p.z[k]), top = street ? 0.02 : 0.34, low = roof[k] - (roof[k] - floor[k] > 3.9 ? 0.4 : 0.12);
          const ox = tx[k] * dir, oz = tz[k] * dir, w = 2 * H + 1.2, yaw = Math.atan2(tx[k], tz[k]);
          const at = (o: number, f: number): [number, number] => [p.x[k] + tz[k] * o + ox * f, p.z[k] - tx[k] * o + oz * f];
          box(c.deck, ...([at(0, -0.4)[0], (low + top) / 2, at(0, -0.4)[1]] as const), w, top - low, 1, yaw, 4, 4, 0, true);
          const face = (G: Geo, o0: number, o1: number, y0: number, y1: number, v0: number, v1: number, u: number) => {
            const [a, b] = [at(o0, 0.12), at(o1, 0.12)];
            const q = (e: [number, number], y: number, uu: number, v: number) => G.vert(e[0], y, e[1], ox, 0, oz, uu, v);
            // (read from outside: left to right)
            const l = dir > 0 ? 0 : u, r = dir > 0 ? u : 0;
            G.quad(q(a, y0, l, v0), q(a, y1, l, v1), q(b, y0, r, v0), q(b, y1, r, v1));
          };
          face(c.hazard, -H, H, low + 0.03, low + 0.36, 0, 1, H / 0.66);
          const name = named[p.wi - nr], row = plates.indexOf(name), tall = Math.min(0.6, top - low - 0.5);
          if (name && row >= 0 && tall > 0.3 && H > 2.5) face(c.plate, -tall * 4, tall * 4, top - tall - 0.06, top - 0.06, 1 - (row + 1) / plates.length, 1 - row / plates.length, 1);
          if (!street) {
            const [a, b] = [at(-w / 2, -0.3), at(w / 2, -0.3)];
            for (const q of [0.68, 1.04]) box(c.rail, (a[0] + b[0]) / 2, q, (a[1] + b[1]) / 2, w, 0.07, 0.08, yaw, 1, 1, 0, true);
            for (let m = 0, z = Math.ceil(w / 2); m <= z; m++) {
              const [x, y] = at(-w / 2 + 0.05 + ((w - 0.1) * m) / z, -0.3);
              box(c.rail, x, 0.68, y, 0.07, 0.76, 0.07, yaw, 1);
            }
          }
        }
        continue;
      }
      if (kind === 'cut') {
        // the road of an open stretch (its walls and the hole in the street are the cuttings')
        const c = cellOf(p.x[n >> 1], p.z[n >> 1]), H = p.half + 0.6, ply = (plyOf.get(p.wi) ?? 0) * 0.006;
        const side = (o: number) => [p.x.map((_, k) => off(k, o)[0]), p.x.map((_, k) => off(k, o)[1])];
        const [lx, lz] = side(H), [rx, rz] = side(-H), floor = p.y.map((y) => y + (kind === "cut" ? 0.11 : 0.03) + ply);
        paving(c.troad, off, H, floor);
        steps(p, tx, tz, H, floor, halls, cellOf);
        soffit(p, tx, tz, H, halls, cellOf);
        risers(p, tx, tz, H, halls, cellOf);
      } else {
        steps(p, tx, tz, p.half + 0.02, p.y.map((y) => y + 0.04), halls, cellOf);
        soffit(p, tx, tz, W, halls, cellOf);
      }
      ends.push((f) => void hull(p, tx, tz, p.half + WALL_OUT + 0.6, null, (k) => game.stream_void(p.x[k], p.z[k]), halls, f, cellOf));
      this.flanks(p, off, W, cellOf, (wi, x, z, y, tol) => beside(wi, x, z, y, tol) || (Math.abs(y) < tol && atGrade(x, z)), under, (x, z) => (uses.get(vkey(x, z)) ?? 0) < 2, (wi, x, z, y) => beside(wi, x, z, y, 0.6), (x, z) => game.stream_void(x, z), shut);
      // where ways of different widths meet, or fork, the ground between them is paved as well: a
      // disc round the end, as low as the road nearest to each point of it
      for (const [k, dir] of [[0, -1], [n - 1, 1]] as const) {
        if (p.y[k] > -0.6 || ((uses.get(vkey(p.x[k], p.z[k])) ?? 0) < 2 && !tunnelEnds.has(vkey(p.x[k], p.z[k])))) continue;
        const G = cellOf(p.x[k], p.z[k]).troad, R = p.half + WALL_OUT, a0 = Math.atan2(tx[k] * dir, tz[k] * dir), rings = Math.max(2, Math.ceil(R / 2)), S = 12;
        const low = (x: number, z: number) => {
          let y = p.y[k], best = Infinity;
          const l = raised.get(Math.floor(x / RC) * 100003 + Math.floor(z / RC)) ?? [];
          for (let q = 0; q < l.length; q += 8) {
            const dx = l[q + 3] - l[q + 1], dz = l[q + 4] - l[q + 2], t = Math.max(0, Math.min(1, ((x - l[q + 1]) * dx + (z - l[q + 2]) * dz) / (dx * dx + dz * dz || 1)));
            const h = l[q + 6] + (l[q + 7] - l[q + 6]) * t, d = Math.hypot(x - l[q + 1] - dx * t, z - l[q + 2] - dz * t) - l[q + 5];
            if (h < 0.2 && Math.abs(h - p.y[k]) < 3 && d < best) (best = d), (y = h);
          }
          return y - 0.05;
        };
        let prev: number[] = [];
        for (let i = 0; i <= S; i++) {
          const a = a0 - Math.PI / 2 + (Math.PI * i) / S, row: number[] = [];
          for (let j = 0; j <= rings; j++) {
            const x = p.x[k] + (Math.sin(a) * R * j) / rings, z = p.z[k] + (Math.cos(a) * R * j) / rings;
            // (the bare asphalt between the lines of the lane's picture)
            row.push(G.vert(x, low(x, z), z, 0, 1, 0, 0.08 + 0.36 * Math.abs((((x / 4) % 1) + 1) % 1 * 2 - 1), z / 8));
          }
          for (let j = 0; j < rings && i; j++) G.quad(prev[j], prev[j + 1], row[j], row[j + 1]);
          prev = row;
        }
      }
      // (a street that starts where the underpass does does not cross it: the cutting is there first)
      const whole = kind === 'cut' ? profOf.get(p.wi)! : null, forks = whole ? new Set([0, whole.x.length - 1].flatMap((k) => endsAt.get(vkey(whole.x[k], whole.z[k])) ?? [])) : undefined;
      // cuttings: the ground cut away over the open part, a slab under a street crossing over
      for (let k = 0; k + 1 < n; k++) {
        const L = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]);
        const steps = Math.max(1, Math.ceil(L / 2));
        for (let j = 0; j < steps; j++) {
          const u = (j + 0.5) / steps;
          const y = p.y[k] + (p.y[k + 1] - p.y[k]) * u;
          if (y > SINK) continue;
          const x = p.x[k] + (p.x[k + 1] - p.x[k]) * u, z = p.z[k] + (p.z[k + 1] - p.z[k]) * u;
          const ux = (p.x[k + 1] - p.x[k]) / (L || 1), uz = (p.z[k + 1] - p.z[k]) / (L || 1);
          if (atGrade(x, z, forks)) {
            const c = cellOf(x, z);
            // (into the next one, or a wedge of sky opens between the two where the road below bends; every other a
            // hair lower, or they would flicker)
            box(c.deck, x, -0.65 - ((k + j) % 2) * 0.006, z, 2 * W, 1.3, L / steps + 0.7, Math.atan2(ux, uz), 2);
          } else {
            // as far as the barrier on top of the wall covers; with no wall, to the kerb's face
            const reach = [1, -1].map((s) => (hasWall(p.wi, s, x + uz * s * (p.half + WALL_OUT), z - ux * s * (p.half + WALL_OUT)) ? W : p.half + WALL_OUT - 0.03));
            const hw = (reach[0] + reach[1]) / 2, o = (reach[0] - reach[1]) / 2;
            made.push(x + uz * o, z - ux * o, ux, uz, L / steps / 2 + 0.05, hw);
            this.stats.cutM2 += (L / steps) * 2 * hw;
          }
        }
      }
    }

    // behind all of it, so that no gap between them opens into nothing
    const t1 = performance.now(), field = new CutField();
    yield* field.fill(made);
    // (a ramp that goes in under a building: its ground floor is the ceiling there, or one looks up into the
    // empty shell. Seen from below only)
    const q = made, ends3 = [-0.8, 0, 0.8], roofed = game.roofed(new Float32Array(Array.from({ length: q.length / 6 }, (_, i) => ends3.flatMap((e) => [q[i * 6] - q[i * 6 + 3] * q[i * 6 + 5] * e, q[i * 6 + 1] + q[i * 6 + 2] * q[i * 6 + 5] * e])).flat()));
    for (let i = 0; i < q.length; i += 6) {
      if (i % 384 === 0) yield;
      if (!roofed.subarray(i / 2, i / 2 + 3).some(Boolean)) continue;
      const [x, z, ux, uz, hl, hw] = q.slice(i, i + 6), G = cellOf(x, z).deck;
      const v = (a: number, b: number) => G.vert(x + ux * hl * a - uz * hw * b, 0.03, z + uz * hl * a + ux * hw * b, 0, -1, 0, (a * hl) / 4, (b * hw) / 4);
      G.quad(v(-1, -1), v(-1, 1), v(1, -1), v(1, 1));
      this.stats.lids++;
    }
    for (const f of ends) f(field);
    const at = new Float32Array(2);
    const bed = (x: number, z: number) => (game.stream_void(x, z) ? ((at[0] = x), (at[1] = z), game.stream_heights(at, false)[0]) : NaN);
    Object.assign(this.stats, yield* curtains(field, halls, cellOf, bed), { skinMs: Math.round(performance.now() - t1) });

    // Piers with cap beams (one column under a narrow deck, two under a wide one).
    const pr = game.level_piers();
    for (let i = 0; i < pr.length; i += 6) {
      const [x, z, dx, dz, half, h] = Array.from(pr.subarray(i, i + 6));
      const c = cellOf(x, z);
      const top = h - DECK_T;
      if (top < 1) continue;
      const yaw = Math.atan2(dx, dz);
      const nx = dz, nz = -dx;
      const cols = half > 7 ? [-0.5, 0.5] : [0];
      for (const f of cols) box(c.pier, x + nx * half * f, top / 2, z + nz * half * f, 1.6, top, 1.6, yaw, 2, PIER_V);
      box(c.pier, x, top - 0.6, z, 2 * half * 0.9, 1.2, 1.8, yaw, 2, PIER_V, 0.25);
      this.stats.piers++;
    }

    for (const [k, c] of cells) {
      yield;
      const [cx, cz] = k.split(',').map(Number);
      const g = new THREE.Group();
      for (const key of Object.keys(mats) as (keyof typeof mats)[]) {
        if (!c[key].idx.length) continue;
        const m = new THREE.Mesh(c[key].build(), mats[key]);
        // (a tunnel's roof keeps the sun off its road, a deck shades the street under it)
        m.castShadow = key === 'deck' || key === 'pier' || key === 'parapet' || key === 'lining';
        m.receiveShadow = true;
        g.add(m);
      }
      g.position.set((cx + 0.5) * CELL, 0, (cz + 0.5) * CELL);
      for (const m of g.children) (m as THREE.Mesh).geometry.translate(-g.position.x, 0, -g.position.z);
      this.group.add(g);
      farCell(g, g.position.x, g.position.z, FAR);
      this.stats.cells++;
    }
    scene.add(this.group);
    this.cuts = made;
    this.maskAt = null; // (drawn again by the next `focus`)
  }

  /** What closes a road off the ground at its sides, underneath and at its ends, all along it:
   *  - open deck: the slab's fascia and soffit; an abutment where it lands on its embankment;
   *  - embankment (under `OPEN`, unless a road passes beneath): retaining faces down into the
   *    ground from the first centimetres up, and the shoulder strip on top out to them;
   *  - sinking road, the first metre down (deeper edges have the core's walls): its side faces;
   *  - an end the map does not carry on: a closing wall. */
  private flanks(
    p: Prof,
    off: (k: number, o: number) => [number, number],
    W: number,
    cellOf: (x: number, z: number) => Record<'deck' | 'retain' | 'parapet', Geo>,
    beside: (wi: number, x: number, z: number, y: number, tol: number) => boolean,
    under: (wi: number, x: number, z: number, y: number, ux: number, uz: number) => boolean,
    loose: (x: number, z: number) => boolean,
    sunk: (wi: number, x: number, z: number, y: number) => boolean,
    water: (x: number, z: number) => boolean,
    shut: (p: Prof, side: number, x: number, z: number, y: number) => number | null,
  ) {
    const n = p.x.length;
    // (over an open channel nothing is under a low ramp either: a slab there too, or it is a hollow
    // box, and whoever is down there sees the cars through it)
    const wet = p.x.map((_, k) => [0, W, -W].some((o) => water(...off(k, o))));
    // (a walk in the sky is a thin slab on steel girders: render/placeseoullo.ts hangs them under it)
    const SOFF = (k: number) => (this.sky.has(p.wi) && p.y[k] > SKY_FREE ? SKY_SLAB : wet[k] ? DECK_T : Math.min(DECK_T, p.y[k] - 0.5));
    // 0 at grade, 1 embankment, 2 open deck, -1 sunk
    const state: number[] = [];
    for (let k = 0; k + 1 < n; k++) {
      const y = (p.y[k] + p.y[k + 1]) / 2;
      let s = y >= OPEN ? 2 : y > 0.05 ? 1 : y < -0.03 ? -1 : 0;
      if (y > -1 && (wet[k] || wet[k + 1])) s = 2;
      if (s === 1 && y > 2.2) {
        const l = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]) || 1;
        const ux = (p.x[k + 1] - p.x[k]) / l, uz = (p.z[k + 1] - p.z[k]) / l;
        const mx = (p.x[k] + p.x[k + 1]) / 2, mz = (p.z[k] + p.z[k + 1]) / 2;
        if (under(p.wi, mx, mz, y, ux, uz)) s = 2;
      }
      state.push(s);
    }
    const across = (k: number, y0: number, y1: number, dir: number) => {
      // a wall right across the road at point k, seen from `dir` along it
      const [ax, az] = off(k, W), [bx, bz] = off(k, -W);
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
      const dx = p.x[b] - p.x[a], dz = p.z[b] - p.z[a], l = Math.hypot(dx, dz) || 1;
      const c = cellOf(p.x[k], p.z[k]);
      const nx = (dx / l) * dir, nz = (dz / l) * dir;
      const v = (x: number, y: number, z: number, u: number) => c.retain.vert(x, y, z, nx, 0, nz, u / 3, y / 1.5);
      const i0 = v(ax, y0, az, 0), i1 = v(bx, y0, bz, 2 * W), i2 = v(bx, y1, bz, 2 * W), i3 = v(ax, y1, az, 0);
      if (dir > 0) c.retain.idx.push(i0, i1, i2, i0, i2, i3);
      else c.retain.idx.push(i0, i2, i1, i0, i3, i2);
    };
    for (let k = 0; k + 1 < n; k++) {
      const s = state[k];
      if (!s) continue;
      const c = cellOf(p.x[k], p.z[k]);
      const h0 = p.y[k], h1 = p.y[k + 1];
      // (each way's slab ends square: where another carries on at an angle a wedge stayed open
      // between the two and the sky shone through. Its underside and sides reach on past such an end)
      const reach = (0.15 + 0.12 * W) / (Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]) || 1);
      const e0 = s === 2 && k === 0 && !loose(p.x[0], p.z[0]) ? reach : 0, e1 = s === 2 && k + 2 === n && !loose(p.x[n - 1], p.z[n - 1]) ? reach : 0;
      for (const side of [1, -1]) {
        // (left normal is (tz, -tx): `off` with a positive offset)
        const pair = (o: number): [number, number][] => {
          const [a, b] = [off(k, o * side), off(k + 1, o * side)], dx = b[0] - a[0], dz = b[1] - a[1];
          return [[a[0] - dx * e0, a[1] - dz * e0], [b[0] + dx * e1, b[1] + dz * e1]];
        };
        const nrm = (): [number, number, number] => {
          const [a, b] = [off(k, 0), off(k, side)];
          return [b[0] - a[0], 0, b[1] - a[1]];
        };
        const nl = nrm();
        const face = (G: Geo, o: number, t0: number, t1: number, b0: number, b1: number, out: number) => {
          const [a, b] = pair(o);
          // wind so that it is seen from the outside (out = 1) or from the road (-1)
          const fwd = side * out < 0;
          const A = fwd ? [a, b] : [b, a];
          const T = fwd ? [t0, t1] : [t1, t0], B = fwd ? [b0, b1] : [b1, b0];
          const s0 = p.x[k] + p.z[k]; // texture phase along the wall (any continuous measure does)
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const v = (q: number[], y: number, u: number) => G.vert(q[0], y, q[1], nl[0] * out, 0, nl[2] * out, u, y / 1.5);
          const u0 = (s0 * 0.7) / 3, u1 = u0 + len / 3;
          const i0 = v(A[0], T[0], u0), i1 = v(A[0], B[0], u0), i2 = v(A[1], B[1], u1), i3 = v(A[1], T[1], u1);
          G.idx.push(i0, i1, i2, i0, i2, i3);
        };
        const wall = (a: readonly [number, number, number], b: readonly [number, number, number], ta: number, tb: number) => {
          const q = (e: readonly [number, number, number], y: number, u: number) => c.retain.vert(e[0], y, e[1], -nl[0], 0, -nl[2], u, y / 1.5);
          const u0 = (a[0] + a[1]) * 0.23, u1 = u0 + Math.hypot(b[0] - a[0], b[1] - a[1]) / 3;
          c.retain.quad(q(a, a[2] - 0.1, u0), q(a, ta, u0), q(b, b[2] - 0.1, u1), q(b, tb, u1));
        };
        if (s > 0) {
          face(s === 2 ? c.deck : c.retain, W, h0 + 0.03, h1 + 0.03, s === 2 ? h0 - SOFF(k) : -ROOT, s === 2 ? h1 - SOFF(k + 1) : -ROOT, 1);
          // the shoulder out to the face, unless another carriageway carries on there
          const [m0, m1] = pair(p.half + 0.4);
          if (!beside(p.wi, (m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2, (h0 + h1) / 2, 0.6)) {
            const [a, b] = pair(p.half - 0.05), [e, f] = pair(W);
            const v = (q: number[], y: number, u: number, w: number) => c.deck.vert(q[0], y, q[1], 0, 1, 0, u, w);
            const i0 = v(a, h0 + 0.03, 0, 0), i1 = v(b, h1 + 0.03, 0.8, 0), i2 = v(f, h1 + 0.03, 0.8, 0.2), i3 = v(e, h0 + 0.03, 0, 0.2);
            if (side > 0) c.deck.idx.push(i0, i1, i2, i0, i2, i3);
            else c.deck.idx.push(i0, i2, i1, i0, i3, i2);
          }
        } else {
          // (only another road sunk as deep opens the side: a street staying up beside it does not)
          const [m0, m1] = pair(p.half + 0.4);
          if (sunk(p.wi, (m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2, (h0 + h1) / 2)) continue;
          const [a, b] = pair(p.half - 0.05), [e, f] = pair(p.half + WALL_OUT);
          const v = (q: number[], y: number, u: number, w: number) => c.deck.vert(q[0], y, q[1], 0, 1, 0, u, w);
          const i0 = v(a, h0 + 0.015, 0, 0), i1 = v(b, h1 + 0.015, 0.8, 0), i2 = v(f, h1 + 0.015, 0.8, 0.2), i3 = v(e, h0 + 0.015, 0, 0.2);
          if (side > 0) c.deck.idx.push(i0, i1, i2, i0, i2, i3);
          else c.deck.idx.push(i0, i2, i1, i0, i3, i2);
          if (Math.max(h0, h1) > -EDGE - 0.1) face(c.retain, p.half + WALL_OUT - 0.05, 0.02, 0.02, h0 - 0.1, h1 - 0.1, -1);
          else {
            // where the core has no wall (a slip road joins, two pieces of a different width meet)
            // the side is closed as far up as what lies beside it, or the sky shows under the street
            const [q0, q1] = pair(p.half + WALL_OUT - 0.05), len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), m = Math.max(1, Math.ceil(len / 1.5));
            for (let j = 0; j < m; j++) {
              const at = (u: number) => [q0[0] + (q1[0] - q0[0]) * u, q0[1] + (q1[1] - q0[1]) * u, h0 + (h1 - h0) * u] as const;
              const mid = at((j + 0.5) / m), top = shut(p, side, mid[0], mid[1], mid[2]);
              if (top === null) continue;
              const a = at(j / m), b = at((j + 1) / m), ta = shut(p, side, a[0], a[1], a[2]) ?? top, tb = shut(p, side, b[0], b[1], b[2]) ?? top;
              wall(a, b, ta, tb);
              // (and the strip of ground between it and the road up there)
              if (Math.min(ta, tb) < 0) {
                const ox = -nl[0] * 1.4, oz = -nl[2] * 1.4, q = (x: number, y: number, z: number, u: number, w: number) => c.deck.vert(x, y - 0.05, z, 0, 1, 0, u, w);
                c.deck.quad(q(a[0], ta, a[1], 0, 0), q(a[0] - ox, ta, a[1] - oz, 0, 0.35), q(b[0], tb, b[1], 0.4, 0), q(b[0] - ox, tb, b[1] - oz, 0.4, 0.35));
              }
            }
          }
        }
      }
      if (s === 2) {
        const [ax, az] = off(k, W), [bx, bz] = off(k, -W), [cx, cz] = off(k + 1, W), [dx, dz] = off(k + 1, -W);
        // (as the tunnels' roofs: neighbouring decks' slabs overlap)
        const ply = (p.wi % 5) * 0.006, y0 = h0 - SOFF(k) + ply, y1 = h1 - SOFF(k + 1) + ply;
        const X = (a: number, b: number) => [a - (b - a) * e0, b + (b - a) * e1];
        strip(c.deck, X(ax, cx), X(y0, y1), X(az, cz), X(bx, dx), X(y0, y1), X(bz, dz), () => [0, -1, 0], 4, 4);
        this.stats.decks++;
      }
      // the abutment where the open deck meets its embankment
      const nx = state[k + 1];
      if (s === 2 && nx === 1) across(k + 1, h1 - SOFF(k + 1), -ROOT, -1);
      else if (s === 1 && nx === 2) across(k + 1, h1 - SOFF(k + 1), -ROOT, 1);
    }
    // ends the map leaves loose
    for (const [k, dir] of [[0, -1], [n - 1, 1]] as const) {
      const y = p.y[k];
      if (y < 0.3 || !loose(p.x[k], p.z[k])) continue;
      const open = state[k ? n - 2 : 0] === 2;
      across(k, y + 0.03, open ? y - SOFF(k) : -ROOT, dir);
      this.stats.ends++;
    }
  }

  /** Let the streams cut the street too; returns the call that draws the mask again. */
  attach(s: NonNullable<Overpass['streams']>) {
    this.streams = s;
    return () => this.redrawMask();
  }

  /** Keep the cut-mask window around the camera (call each frame; cheap unless it moved 128 m). */
  focus(x: number, z: number) {
    if (!this.cuts.length && !this.streams) return;
    if (this.maskAt && Math.hypot(x - this.maskAt[0], z - this.maskAt[1]) < 128) return;
    this.maskAt = [x, z];
    this.redrawMask();
  }

  private redrawMask() {
    if (!this.maskAt) return;
    const t0 = performance.now();
    const N = MASK_N, C = MASK_CELL;
    const x0 = Math.round(this.maskAt[0] - (N * C) / 2), z0 = Math.round(this.maskAt[1] - (N * C) / 2);
    const d = this.maskData;
    d.fill(0);
    // the 청계천 channel where it overlaps the window
    const ch = channelSource;
    if (ch) {
      for (let j = 0; j < N; j++) {
        const cz = Math.floor((z0 + (j + 0.5) * C - ch.z0) / ch.cell);
        if (cz < 0 || cz >= ch.h) continue;
        for (let i = 0; i < N; i++) {
          const cx = Math.floor((x0 + (i + 0.5) * C - ch.x0) / ch.cell);
          if (cx >= 0 && cx < ch.w) d[j * N + i] = ch.data[cz * ch.w + cx];
        }
      }
    }
    const k = this.cuts, own = new Uint8Array(N * N);
    for (let q = 0; q < k.length; q += 6) {
      const [cx, cz, ux, uz, hl, hw] = [k[q], k[q + 1], k[q + 2], k[q + 3], k[q + 4], k[q + 5]];
      const r = Math.hypot(hl, hw) + 2;
      const i0 = Math.max(0, Math.floor((cx - r - x0) / C)), i1 = Math.min(N - 1, Math.ceil((cx + r - x0) / C));
      const j0 = Math.max(0, Math.floor((cz - r - z0) / C)), j1 = Math.min(N - 1, Math.ceil((cz + r - z0) / C));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = x0 + (i + 0.5) * C - cx, dz = z0 + (j + 0.5) * C - cz;
          // (how far inside, +-2 m in a byte: the edge comes out straight between the texels)
          const e = Math.min(hw - Math.abs(-dx * uz + dz * ux), hl + 0.75 * C - Math.abs(dx * ux + dz * uz));
          if (e <= -2) continue;
          const v = Math.min(255, 128 + e * 63.5);
          if (v > d[j * N + i]) d[j * N + i] = v;
          if (v > own[j * N + i]) own[j * N + i] = v;
        }
    }
    const s = this.streams;
    setCuttings(own, N, x0, z0, C);
    if (s?.active) {
      s.maskInto(d, x0, z0, N, C);
      const F = 4, far = { data: new Uint8Array(N * N), x0: Math.round(this.maskAt[0] - (N * F) / 2), z0: Math.round(this.maskAt[1] - (N * F) / 2), cell: F };
      s.maskInto(far.data, far.x0, far.z0, N, F);
      applyChannelMask(d, N, N, x0, z0, C, far);
    } else applyChannelMask(d.slice(), N, N, x0, z0, C);
    this.stats.maskMs = performance.now() - t0;
  }

  /** Cars on ramps and decks ride the profile (those at grade under a deck stay at grade). The
   * traffic knows the height of its own lanes if it was given them (render/lanenet.ts): those cars
   * are left alone. */
  liftCars(game: Game, cars: { x: number; z: number; y?: number; leveled?: boolean }[]) {
    for (const c of cars) {
      if (c.leveled) continue;
      const y = game.level_y(c.x, c.z, c.y ?? 0, 1.0);
      c.y = Number.isNaN(y) ? 0 : y;
    }
  }
}

