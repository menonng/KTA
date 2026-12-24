import { noMast } from './surfacecols';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Geo, canvas, lineOf, rng, speckle, type Line } from './roadside';
import { terrainT } from './terrain';

/**
 * Surface and elevated railways (docs/implementation-plan.md 2026-12-10 (33)), from the core's
 * railway table (kta_core::railway): ballast beds with concrete sleepers and rails, one bed per
 * way with its tracks 4 m apart; masts, cantilevers and the contact and messenger wires on the
 * electrified lines; the viaducts' deck slabs, box girders and parapets on the core's piers;
 * short decks where a road is sunk under the track; at level crossings the bed comes down to the
 * road under a rubber crossing panel, and at the mapped crossings (railway=level_crossing)
 * barrier posts with their arms raised, warning lights and the crossbuck stand on the right of
 * each approach; and the fences the core keeps solid: mesh fences, noise walls by housing,
 * retaining walls up the ramps. Not the subway (render/station.ts, sim/metro.ts) and not the
 * river bridges (render/hanriver.ts).
 *
 * Every part has its own canvas texture, drawn when the first cell is built. Cells of 400 m are
 * built one a frame once the player is within 900 m and drop out past it (THREE.LOD).
 * Dimensions: standard gauge 1435 mm, sleepers 2.4 m at 0.6 m, track centres 4 m, contact wire
 * 5.2 m over the rail (the usual figures); bed height, mast spacing (50 m), deck and girder
 * depths, fence heights are estimates.
 */

const CELL = 400;
const FAR = 900;
const BED = 0.3;
const GAUGE = 1.435;
const SPACING = 4.0;
const LOW = 1.2;
const HIGH = 4.5;
const MAST_STEP = 50;
/** Time a frame may spend building cells (ms). */
const BUDGET_MS = 4;

type Piece = { pts: number[]; nb: number[]; s0: number; kind: number; n: number; width: number; flags: number; spans: number[] };
type Fence = { kind: number; side: number; pts: number[] };
type Cell = { pieces: Piece[]; fences: Fence[]; piers: number[]; xings: number[]; built: boolean };

const ELECTRIFIED = 8;

// ---------- textures ----------

function ballastBase(g: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  g.fillStyle = '#6f6a62';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 6; i++) {
    const v = 70 + Math.round(90 * r());
    const t = r() * 14 - 7;
    g.fillStyle = `rgb(${v + t},${v},${v - t * 0.6})`;
    const s = 1.5 + r() * 3.5;
    g.fillRect(r() * w, r() * h, s, s * (0.6 + r() * 0.6));
  }
  // rust and oil dust
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${90 + r() * 30},${55 + r() * 15},${30},${0.06 + r() * 0.08})`;
    g.fillRect(r() * w, r() * h, 10 + r() * 40, 10 + r() * 40);
  }
}

/** Track bed, 2.4 m along (u) by 2.6 m across (v): ballast with four concrete sleepers. */
function sleeperTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(301);
  ballastBase(g, W, H, r);
  for (let k = 0; k < 4; k++) {
    const x = (k + 0.5) * (W / 4) - 13;
    g.fillStyle = '#a7a39a';
    g.fillRect(x, 10, 26, H - 20);
    for (let i = 0; i < 140; i++) {
      const v = 140 + Math.round(50 * r());
      g.fillStyle = `rgba(${v},${v},${v - 6},0.6)`;
      g.fillRect(x + r() * 26, 10 + r() * (H - 20), 1 + r() * 2, 1 + r() * 2);
    }
    // rail seats and clips (dark) under each rail
    g.fillStyle = '#3b3936';
    for (const v of [H * 0.5 - (GAUGE / 2.6) * H * 0.5 - 6, H * 0.5 + (GAUGE / 2.6) * H * 0.5 - 6]) g.fillRect(x - 2, v, 30, 12);
    g.fillStyle = 'rgba(60,45,30,0.35)';
    g.fillRect(x, H * 0.5 - 20, 26, 40);
  }
  return finish(c);
}

function ballastTexture() {
  const W = 256, H = 128;
  const { c, g } = canvas(W, H);
  ballastBase(g, W, H, rng(302));
  return finish(c);
}

function railSideTexture() {
  const W = 128, H = 32;
  const { c, g } = canvas(W, H);
  const r = rng(303);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, '#6d6a66');
  grd.addColorStop(0.25, '#5a3f2c');
  grd.addColorStop(1, '#4a3424');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 300, r, 50, 110, 0.4);
  return finish(c);
}

function railTopTexture() {
  const W = 128, H = 16;
  const { c, g } = canvas(W, H);
  g.fillStyle = '#b9bcbf';
  g.fillRect(0, 0, W, H);
  speckle(g, W, H, 200, rng(304), 150, 220, 0.5);
  g.fillStyle = 'rgba(80,60,45,0.5)';
  g.fillRect(0, 0, W, 3);
  g.fillRect(0, H - 3, W, 3);
  return finish(c);
}

/** Rubber crossing panels, 1.8 m modules with grooves. */
function crossingTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(305);
  g.fillStyle = '#2c2c2e';
  g.fillRect(0, 0, W, H);
  for (let y = 6; y < H; y += 12) {
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.fillRect(0, y, W, 3);
  }
  g.fillStyle = '#151516';
  g.fillRect(0, 0, 4, H);
  g.fillRect(W / 2 - 2, 0, 4, H);
  speckle(g, W, H, 700, r, 40, 90, 0.4);
  return finish(c);
}

/** Viaduct concrete: board-marked formwork, lift joints and rust streaks under the bearings. */
function deckTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(306);
  g.fillStyle = '#a19d95';
  g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 16) {
    g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.04})`;
    g.fillRect(0, y, W, 1);
  }
  g.fillStyle = 'rgba(60,58,55,0.35)';
  g.fillRect(0, 0, 2, H);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(${100 + r() * 30},${70 + r() * 20},50,${0.05 + r() * 0.1})`;
    g.fillRect(r() * W, r() * H * 0.4, 2 + r() * 6, 30 + r() * 120);
  }
  speckle(g, W, H, 900, r, 120, 190, 0.35);
  return finish(c);
}

/** Shafts standing in a stream: off-white paint, a tide mark and mud at the foot, streaks under
 *  the cap, a pier plate on two sides (photographs of 도림천 under line 2). */
function shaftTexture() {
  const W = 256, H = 512;
  const { c, g } = canvas(W, H);
  const r = rng(311);
  g.fillStyle = '#cdcac0';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${120 + r() * 40},${116 + r() * 36},${100 + r() * 30},${0.04 + r() * 0.08})`;
    g.fillRect(r() * W, r() * H * 0.5, 1 + r() * 5, 40 + r() * 260);
  }
  for (let y = 128; y < H; y += 128) {
    g.fillStyle = 'rgba(90,88,80,0.35)';
    g.fillRect(0, y, W, 1.5);
  }
  for (let i = 0; i < 26; i++) {
    // patches painted over
    g.fillStyle = `rgba(${196 + r() * 30},${193 + r() * 28},${184 + r() * 26},0.5)`;
    g.fillRect(r() * W, H * 0.3 + r() * H * 0.5, 20 + r() * 50, 12 + r() * 40);
  }
  const mud = g.createLinearGradient(0, H * 0.86, 0, H);
  mud.addColorStop(0, 'rgba(96,88,68,0)');
  mud.addColorStop(0.35, 'rgba(96,88,68,0.45)');
  mud.addColorStop(1, 'rgba(66,62,48,0.8)');
  g.fillStyle = mud;
  g.fillRect(0, H * 0.86, W, H * 0.14);
  for (const x of [52, 180]) {
    g.fillStyle = '#e9e9e4';
    g.fillRect(x, H * 0.56, 24, 15);
    g.fillStyle = '#26384f';
    g.fillRect(x + 2, H * 0.56 + 2, 20, 5);
    g.fillRect(x + 5, H * 0.56 + 9, 14, 3);
  }
  speckle(g, W, H, 1400, r, 150, 215, 0.3);
  return finish(c);
}

function retainTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(307);
  g.fillStyle = '#93918a';
  g.fillRect(0, 0, W, H);
  // precast panels 2 m x 1 m
  g.fillStyle = 'rgba(40,40,38,0.5)';
  for (let y = 0; y < H; y += 64) g.fillRect(0, y, W, 2);
  for (let x = 0; x < W; x += 128) g.fillRect(x, 0, 2, H);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(40,45,35,${0.05 + r() * 0.08})`;
    g.fillRect(r() * W, r() * H, 4 + r() * 10, 20 + r() * 80);
  }
  speckle(g, W, H, 800, r, 110, 170, 0.35);
  return finish(c);
}

/** Chain-link fence (alpha cut-out), 2 m along by 1.8 m up, with a top rail. */
function meshTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(150,156,150,1)';
  g.lineWidth = 2;
  const step = 16;
  for (let k = -H; k < W + H; k += step) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + H, H);
    g.stroke();
    g.beginPath();
    g.moveTo(k, H);
    g.lineTo(k + H, 0);
    g.stroke();
  }
  g.fillStyle = '#7d817c';
  g.fillRect(0, 0, W, 8);
  g.fillRect(0, H - 6, W, 6);
  const t = finish(c);
  return t;
}

/** Railway noise wall: absorbing metal panels between H posts, a clear band at the top. */
function noiseTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(308);
  g.fillStyle = '#7e8a82';
  g.fillRect(0, 0, W, H);
  for (let y = 60; y < H; y += 24) {
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(0, y, W, 10);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, y + 20, W, 2);
  }
  g.fillStyle = 'rgba(190,205,210,0.9)';
  g.fillRect(0, 0, W, 56);
  g.fillStyle = 'rgba(255,255,255,0.25)';
  g.fillRect(0, 10, W, 4);
  g.fillStyle = '#4e534f';
  g.fillRect(0, 0, 10, H);
  g.fillRect(W - 10, 0, 10, H);
  speckle(g, W, H, 400, r, 90, 150, 0.25);
  return finish(c);
}

function mastTexture() {
  const W = 64, H = 256;
  const { c, g } = canvas(W, H);
  const r = rng(309);
  g.fillStyle = '#8f9496';
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(W / 2 - 3, 0, 6, H);
  speckle(g, W, H, 300, r, 110, 180, 0.4);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(110,80,50,${0.1 + r() * 0.15})`;
    g.fillRect(r() * W, H - 40 + r() * 30, 6, 10);
  }
  return finish(c);
}

/** Crossing barrier arm: red and white bands (도로교통법 시행규칙 건널목 차단기). */
function armTexture() {
  const W = 256, H = 16;
  const { c, g } = canvas(W, H);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#f0eeea' : '#c5262c';
    g.fillRect(i * 32, 0, 32, H);
  }
  speckle(g, W, H, 120, rng(310), 100, 200, 0.2);
  return finish(c);
}

/** Crossbuck and the warning-light head: an X of yellow-and-black bands over a black panel
 *  with two red lenses (the lamps are dark: no trains run on the surface lines). */
function signTexture() {
  const W = 256, H = 256;
  const { c, g } = canvas(W, H);
  g.fillStyle = '#1d1d1f';
  g.fillRect(0, 0, W, H);
  // crossbuck in the upper half
  g.save();
  g.translate(W / 2, H * 0.3);
  for (const a of [Math.PI / 5, -Math.PI / 5]) {
    g.save();
    g.rotate(a);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#202020' : '#e3b52a';
      g.fillRect(-110 + i * 27.5, -11, 27.5, 22);
    }
    g.restore();
  }
  g.restore();
  // lenses
  for (const x of [W * 0.28, W * 0.72]) {
    g.fillStyle = '#5a0d0f';
    g.beginPath();
    g.arc(x, H * 0.76, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.arc(x - 10, H * 0.76 - 10, 10, 0, Math.PI * 2);
    g.fill();
  }
  return finish(c);
}

function finish(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---------- geometry ----------

/** A raised track's bed is level across, whatever way the land under it leans (the screen lifts
 *  each vertex by the land there): what to add at offset o. On the ground it lies as the land does. */
function level(L: Line, i: number, o: number) {
  const k = Math.min(1, L.y[i] / LOW);
  return k > 0.01 ? k * (terrainT(L.x[i], L.z[i]) - terrainT(L.x[i] + L.nx[i] * o, L.z[i] + L.nz[i] * o)) : 0;
}

/** A strip between two edges along a track, each edge an offset (left of the line) and an
 *  absolute height per point. */
function strip(G: Geo, L: Line, e0: (i: number) => [number, number], e1: (i: number) => [number, number], uLen: number, vLen: number, from = 0, to = L.x.length - 1, flat = true) {
  let prev = -1;
  for (let i = from; i <= to; i++) {
    const [o0, y0] = e0(i);
    const [o1, y1] = e1(i);
    const dl = Math.hypot(o1 - o0, y1 - y0) || 1;
    const no = (y1 - y0) / dl, ny = -(o1 - o0) / dl;
    const nx = L.nx[i], nz = L.nz[i];
    const a = G.vert(L.x[i] + nx * o0, y0 + (flat ? level(L, i, o0) : 0), L.z[i] + nz * o0, nx * no, ny, nz * no, L.s[i] / uLen, 0);
    G.vert(L.x[i] + nx * o1, y1 + (flat ? level(L, i, o1) : 0), L.z[i] + nz * o1, nx * no, ny, nz * no, L.s[i] / uLen, dl / vLen);
    if (prev >= 0) G.idx.push(prev, prev + 1, a, a, prev + 1, a + 1);
    prev = a;
  }
}

/** Points of a line resampled to at most `step` m apart (the core gives ~10 m), with the
 *  nearest original point of each. */
function resample(pts: number[], step: number): { pts: number[]; src: number[] } {
  const out: number[] = [pts[0], pts[1], pts[2]];
  const src = [0];
  for (let i = 3; i < pts.length; i += 3) {
    const [ax, ay, az] = [pts[i - 3], pts[i - 2], pts[i - 1]];
    const [bx, by, bz] = [pts[i], pts[i + 1], pts[i + 2]];
    const k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let j = 1; j <= k; j++) {
      const u = j / k;
      out.push(ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u);
      src.push(u < 0.5 ? i / 3 - 1 : i / 3);
    }
  }
  return { pts: out, src };
}

export class Railway {
  readonly group = new THREE.Group();
  private cells = new Map<string, Cell>();
  private mats: Record<string, THREE.Material> | null = null;
  private box = new THREE.BoxGeometry(1, 1, 1);
  private oval = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, true);
  private bedAt: (x: number, z: number) => number = () => 0;
  private job: Generator<void, void, void> | null = null;
  stats = { tracks: 0, km: 0, fenceKm: 0, piers: 0, crossings: 0, cells: 0, built: 0, buildMs: 0 };

  build(game: Game, scene: THREE.Scene) {
    const q = new Float32Array(2);
    this.bedAt = (x, z) => {
      q[0] = x;
      q[1] = z;
      return game.stream_heights(q, false)[0] || 0; // (NaN: no stream)
    };
    const t = game.rail_tracks();
    const f = game.rail_fences();
    const p = game.rail_piers();
    const x = game.rail_crossings();
    // Elevated stations (kta-core subway.rs F_ABOVE = 7): their platform's length and the 30 m of
    // track bed station.ts lays past each end.
    const st: number[] = [];
    const F = game.under_features();
    for (let i = 0; i < F.length; i += 7) if (F[i] === 7) st.push(F[i + 1], F[i + 3], F[i + 4]);
    const inStation = (px: number, pz: number) => {
      for (let k = 0; k < st.length; k += 3) {
        const dx = px - st[k], dz = pz - st[k + 1], c = Math.cos(st[k + 2]), sn = Math.sin(st[k + 2]);
        if (Math.abs(dx * c - dz * sn) < 10 && Math.abs(dx * sn + dz * c) < 102 + 26) return true;
      }
      return false;
    };
    const cellOf = (px: number, pz: number) => {
      const k = `${Math.floor(px / CELL)},${Math.floor(pz / CELL)}`;
      let c = this.cells.get(k);
      if (!c) this.cells.set(k, (c = { pieces: [], fences: [], piers: [], xings: [], built: false }));
      return c;
    };
    for (let i = 0; i < t.length; ) {
      const [kind, n, width, flags, np, ns] = [t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4] | 0, t[i + 5] | 0];
      // points come as x, rail level, z, beside (bits: a track alongside left 1, right 2)
      const pts: number[] = [];
      const beside: number[] = [];
      for (let k = 0; k < np; k++) {
        const o = i + 6 + k * 4;
        pts.push(t[o], t[o + 1], t[o + 2]);
        beside.push(t[o + 3]);
      }
      const spans = Array.from(t.subarray(i + 6 + np * 4, i + 6 + np * 4 + ns * 3));
      i += 6 + np * 4 + ns * 3;
      this.stats.tracks++;
      // (where each track's middle line runs, every 1.5 m: no other track's mast stands on it)
      for (let k = 3; k < pts.length; k += 3) {
        const l = Math.hypot(pts[k] - pts[k - 3], pts[k + 2] - pts[k - 1]), m = Math.max(1, Math.ceil(l / 1.5));
        for (let q = 0; q <= m; q++) {
          const x = pts[k - 3] + ((pts[k] - pts[k - 3]) * q) / m, z = pts[k - 1] + ((pts[k + 2] - pts[k - 1]) * q) / m, c = `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
          const o = this.middles.get(c);
          if (o) o.push(x, z);
          else this.middles.set(c, [x, z]);
        }
      }
      // cut into pieces by cell (each piece keeps its distance along the whole track); left out
      // over an elevated station, whose track bed and rails are the station's (station.ts)
      let s = 0;
      let cur: number[] = [pts[0], pts[1], pts[2]];
      let nb: number[] = [beside[0]];
      let curS = 0;
      let key = '';
      const emit = () => {
        if (cur.length < 6) return;
        const mid = Math.floor(cur.length / 6) * 3;
        cellOf(cur[mid], cur[mid + 2]).pieces.push({ pts: cur, nb, s0: curS, kind, n, width, flags, spans });
      };
      for (let k = 1; k < np; k++) {
        const [ax, az, bx, by, bz] = [pts[k * 3 - 3], pts[k * 3 - 1], pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
        const ck = `${Math.floor((ax + bx) / 2 / CELL)},${Math.floor((az + bz) / 2 / CELL)}`;
        const gone = inStation(ax, az) || inStation(bx, bz);
        if (gone || (key && ck !== key && cur.length >= 6)) {
          emit();
          cur = [ax, pts[k * 3 - 2], az];
          nb = [beside[k - 1]];
          curS = s;
        }
        key = ck;
        s += Math.hypot(bx - ax, bz - az);
        if (gone) {
          cur = [bx, by, bz];
          nb = [beside[k]];
          curS = s;
          continue;
        }
        cur.push(bx, by, bz);
        nb.push(beside[k]);
      }
      this.stats.km += s / 1000;
      emit();
    }
    for (let i = 0; i < f.length; ) {
      const [kind, side, np] = [f[i], f[i + 1], f[i + 2] | 0];
      const pts = Array.from(f.subarray(i + 3, i + 3 + np * 3));
      i += 3 + np * 3;
      const mid = Math.floor(np / 2) * 3;
      cellOf(pts[mid], pts[mid + 2]).fences.push({ kind, side, pts });
      for (let k = 3; k < pts.length; k += 3) this.stats.fenceKm += Math.hypot(pts[k] - pts[k - 3], pts[k + 2] - pts[k - 1]) / 1000;
    }
    for (let i = 0; i < p.length; i += 6) {
      cellOf(p[i], p[i + 1]).piers.push(...Array.from(p.subarray(i, i + 6)));
      this.stats.piers++;
    }
    for (let i = 0; i < x.length; i += 9) {
      if (x[i + 2] === 3) continue; // footpath crossings: the fence gap only
      cellOf(x[i], x[i + 1]).xings.push(...Array.from(x.subarray(i, i + 9)));
      this.stats.crossings++;
    }
    this.stats.cells = this.cells.size;
    this.group.name = 'railway';
    scene.add(this.group);
  }

  /** Build the next cell within reach of the player (one a frame). */
  update(px: number, pz: number) {
    // a cell is built a few milliseconds a frame (a generator that yields after each piece)
    const t0 = performance.now();
    if (!this.job) {
      const r = FAR + CELL * 0.71;
      for (const [k, c] of this.cells) {
        if (c.built) continue;
        const [cx, cz] = k.split(',').map(Number);
        const dx = (cx + 0.5) * CELL - px, dz = (cz + 0.5) * CELL - pz;
        if (dx * dx + dz * dz > r * r) continue;
        c.built = true;
        this.job = this.buildCell(cx, cz, c);
        break;
      }
    }
    while (this.job && performance.now() - t0 < BUDGET_MS) {
      if (this.job.next().done) {
        this.job = null;
        this.stats.built++;
      }
    }
    this.stats.buildMs = Math.max(this.stats.buildMs, performance.now() - t0);
  }

  /** Build every cell in reach now (debug shots). */
  flush(px: number, pz: number) {
    for (let i = 0; i < 10000; i++) {
      this.update(px, pz);
      if (!this.job && ![...this.cells].some(([k, c]) => {
        const [cx, cz] = k.split(',').map(Number);
        return !c.built && Math.hypot((cx + 0.5) * CELL - px, (cz + 0.5) * CELL - pz) < FAR + CELL * 0.71;
      })) return;
    }
  }

  private materials() {
    if (this.mats) return this.mats;
    const std = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, ...o });
    this.mats = {
      bed: std(sleeperTexture()),
      ballast: std(ballastTexture(), { roughness: 1 }),
      railSide: std(railSideTexture(), { roughness: 0.6, metalness: 0.5 }),
      railTop: std(railTopTexture(), { roughness: 0.3, metalness: 0.85 }),
      cross: std(crossingTexture(), { roughness: 0.95 }),
      deck: std(deckTexture()),
      shaft: std(shaftTexture()),
      retain: std(retainTexture()),
      mesh: std(meshTexture(), { roughness: 0.5, metalness: 0.5, alphaTest: 0.5, side: THREE.DoubleSide }),
      noise: std(noiseTexture(), { roughness: 0.55, side: THREE.DoubleSide }),
      mast: std(mastTexture(), { roughness: 0.5, metalness: 0.6 }),
      arm: std(armTexture(), { roughness: 0.6 }),
      sign: std(signTexture(), { roughness: 0.5 }),
      wire: new THREE.LineBasicMaterial({ color: 0x2b2a28 }),
    };
    return this.mats;
  }

  private middles = new Map<string, number[]>();
  /** Is (x, z) between the rails of a track (within 1.4 m of its middle line)? */
  private onTrack(x: number, z: number): boolean {
    const a = Math.floor(x / 4), b = Math.floor(z / 4);
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
      const o = this.middles.get(`${a + i},${b + k}`);
      if (o) for (let q = 0; q < o.length; q += 2) if (Math.hypot(o[q] - x, o[q + 1] - z) < 1.4) return true;
    }
    return false;
  }

  private *buildCell(cx: number, cz: number, c: Cell): Generator<void, void, void> {
    const fresh = !this.mats;
    const M = this.materials();
    if (fresh) yield; // the textures were drawn just now
    const G: Record<string, Geo> = { bed: new Geo(), ballast: new Geo(), railSide: new Geo(), railTop: new Geo(), cross: new Geo(), deck: new Geo(), retain: new Geo(), mesh: new Geo(), noise: new Geo() };
    const masts: THREE.Matrix4[] = [], arms: THREE.Matrix4[] = [], posts: THREE.Matrix4[] = [], piers: THREE.Matrix4[] = [], shafts: THREE.Matrix4[] = [], signs: THREE.Matrix4[] = [], gate: THREE.Matrix4[] = [];
    const wires: number[] = [];
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    const put = (list: THREE.Matrix4[], x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, pitch = 0) => {
      e.set(pitch, yaw, 0, 'YXZ');
      q.setFromEuler(e);
      list.push(new THREE.Matrix4().compose(v.set(x, y, z), q, sc.set(sx, sy, sz)));
    };
    for (const P of c.pieces) {
      const rs = resample(P.pts, 4);
      const L = lineOf(rs.pts, 1);
      const n = L.x.length;
      const nbL = (i: number) => (P.nb[rs.src[i]] & 1) !== 0;
      const nbR = (i: number) => (P.nb[rs.src[i]] & 2) !== 0;
      const sAt = (i: number) => P.s0 + L.s[i];
      // bed lift: down to the road at level crossings (3 m ramps), BED elsewhere
      const lift = (i: number) => {
        let b = BED;
        for (let k = 0; k < P.spans.length; k += 3) {
          if (P.spans[k + 2] < 0.5) continue;
          const s = sAt(i);
          const d = Math.max(P.spans[k] - 1 - s, s - P.spans[k + 1] - 1, 0);
          b = Math.min(b, 0.03 + Math.min(1, d / 3) * (BED - 0.03));
        }
        return b;
      };
      const inSpan = (i: number, level: boolean, pad: number) => {
        const s = sAt(i);
        for (let k = 0; k < P.spans.length; k += 3) if ((P.spans[k + 2] > 0.5) === level && s > P.spans[k] - pad && s < P.spans[k + 1] + pad) return true;
        return false;
      };
      const top = L.y.map((y, i) => y + lift(i));
      const half = P.width * 0.5;
      const T = half; // ballast shoulder
      // ballast: top and the two slopes (narrow on structures). Edges run so the face normal
      // (d.y, -d.o) points out: tops from +o to -o.
      // (towards a track alongside the top runs on to meet its bed, with no slope)
      const tl = (i: number) => (nbL(i) ? T + 1.0 : T);
      const tr = (i: number) => (nbR(i) ? T + 1.0 : T);
      const toe = (i: number) => (L.y[i] >= LOW ? 0.15 : 0.8);
      strip(G.ballast, L, (i) => [tl(i), top[i]], (i) => [-tr(i), top[i]], 3, 3);
      strip(G.ballast, L, (i) => (nbL(i) ? [tl(i), top[i]] : [T + toe(i), L.y[i]]), (i) => [tl(i), top[i]], 3, 1);
      strip(G.ballast, L, (i) => [-tr(i), top[i]], (i) => (nbR(i) ? [-tr(i), top[i]] : [-T - toe(i), L.y[i]]), 3, 1);
      // tracks: sleepers and rails
      const nt = Math.max(1, P.n | 0);
      for (let k = 0; k < nt; k++) {
        const o = (k - (nt - 1) / 2) * SPACING;
        strip(G.bed, L, (i) => [o + 1.3, top[i] + 0.012], (i) => [o - 1.3, top[i] + 0.012], 2.4, 2.6);
        for (const r of [o - GAUGE / 2 - 0.035, o + GAUGE / 2 + 0.035]) {
          const h = 0.16;
          strip(G.railSide, L, (i) => [r + 0.035, top[i]], (i) => [r + 0.035, top[i] + h], 4, 0.16);
          strip(G.railSide, L, (i) => [r - 0.035, top[i] + h], (i) => [r - 0.035, top[i]], 4, 0.16);
          strip(G.railTop, L, (i) => [r + 0.035, top[i] + h], (i) => [r - 0.035, top[i] + h], 4, 0.07);
        }
      }
      // level crossing panels: the bed is down at the road, rubber panels across it
      for (let i0 = 0; i0 < n; i0++) {
        if (!inSpan(i0, true, 1)) continue;
        let i1 = i0;
        while (i1 + 1 < n && inSpan(i1 + 1, true, 1)) i1++;
        strip(G.cross, L, (i) => [T + 0.4, top[i] + 0.13], (i) => [-T - 0.4, top[i] + 0.13], 1.8, 1.8, Math.max(0, i0 - 1), Math.min(n - 1, i1 + 1));
        i0 = i1;
      }
      // structures: viaduct slab, girder and parapets; a short deck over a road sunk under the track
      for (let i0 = 0; i0 < n; i0++) {
        const up = (i: number) => L.y[i] >= HIGH || inSpan(i, false, 3);
        if (!up(i0)) continue;
        let i1 = i0;
        while (i1 + 1 < n && up(i1 + 1)) i1++;
        const a = Math.max(0, i0 - 1), b = Math.min(n - 1, i1 + 1);
        // the slab reaches over to a track alongside (its deck meets this one), with no parapet there
        const WL = (i: number) => (nbL(i) ? half + 1.1 : half + 0.6);
        const WR = (i: number) => (nbR(i) ? half + 1.1 : half + 0.6);
        const pl = (i: number) => (nbL(i) ? 0 : 1.1);
        const pr = (i: number) => (nbR(i) ? 0 : 1.1);
        const y = (i: number) => L.y[i];
        const gd = (i: number) => (L.y[i] >= HIGH ? 2.0 : 1.2);
        strip(G.deck, L, (i) => [WL(i), y(i) - 0.35], (i) => [WL(i), y(i) + pl(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [-WR(i), y(i) + pr(i)], (i) => [-WR(i), y(i) - 0.35], 4, 4, a, b);
        // parapet tops, inner faces, slab underside, then the box girder's sides and bottom
        strip(G.deck, L, (i) => [WL(i), y(i) + pl(i)], (i) => [WL(i) - 0.25, y(i) + pl(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [-WR(i) + 0.25, y(i) + pr(i)], (i) => [-WR(i), y(i) + pr(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [WL(i) - 0.25, y(i) + pl(i)], (i) => [WL(i) - 0.25, y(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [-WR(i) + 0.25, y(i)], (i) => [-WR(i) + 0.25, y(i) + pr(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [-WR(i), y(i) - 0.35], (i) => [WL(i), y(i) - 0.35], 4, 4, a, b);
        const gw = Math.max(1.2, half - 0.6);
        strip(G.deck, L, (i) => [gw, y(i) - gd(i)], (i) => [gw, y(i) - 0.35], 4, 4, a, b);
        strip(G.deck, L, (i) => [-gw, y(i) - 0.35], (i) => [-gw, y(i) - gd(i)], 4, 4, a, b);
        strip(G.deck, L, (i) => [-gw, y(i) - gd(i)], (i) => [gw, y(i) - gd(i)], 4, 4, a, b);
        i0 = i1;
      }
      // overhead line: masts every 50 m on the open side (the right, or the left where a track
      // runs alongside on the right; none between two), a cantilever over the tracks, two wires a track
      if (P.flags & ELECTRIFIED || P.kind === 0 || P.kind === 3) {
        const off = T + (L.y.some((y) => y >= HIGH) ? 0.6 : 1.0);
        let next = (MAST_STEP - (P.s0 % MAST_STEP)) % MAST_STEP;
        for (let i = 0; i < n; i++) {
          if (L.s[i] < next) continue;
          next += MAST_STEP;
          if (nbL(i) && nbR(i)) continue;
          let sd = nbR(i) ? 1 : -1;
          // (a mast that would stand in the next track goes to the other side, or is left out)
          if (this.onTrack(L.x[i] + L.nx[i] * sd * off, L.z[i] + L.nz[i] * sd * off)) sd = -sd;
          const mo = sd * off;
          const yaw = Math.atan2(L.nx[i], L.nz[i]);
          const bx = L.x[i] + L.nx[i] * mo, bz = L.z[i] + L.nz[i] * mo;
          // (a station at ground level: its own roof and columns carry the wires)
          if (noMast(bx, bz) || this.onTrack(bx, bz)) continue;
          const dy = level(L, i, mo);
          put(masts, bx, top[i] + 3.6 + dy, bz, yaw, 0.3, 7.2, 0.25);
          const span = off + (nt - 1) * SPACING * 0.5 + 1.0;
          const cx2 = L.x[i] + L.nx[i] * (mo - (sd * span) / 2), cz2 = L.z[i] + L.nz[i] * (mo - (sd * span) / 2);
          const dc = level(L, i, mo - (sd * span) / 2);
          put(arms, cx2, top[i] + 6.9 + dc, cz2, yaw, 0.12, 0.12, span);
          put(arms, cx2, top[i] + 5.9 + dc, cz2, yaw, 0.08, 0.08, span);
        }
        for (let k = 0; k < nt; k++) {
          const o = (k - (nt - 1) / 2) * SPACING;
          const w = top.map((y, i) => y + level(L, i, o));
          for (let i = 1; i < n; i++) {
            for (const h of [5.35, 6.6]) {
              wires.push(L.x[i - 1] + L.nx[i - 1] * o, w[i - 1] + h, L.z[i - 1] + L.nz[i - 1] * o, L.x[i] + L.nx[i] * o, w[i] + h, L.z[i] + L.nz[i] * o);
            }
          }
        }
      }
      yield;
    }
    // fences and walls
    for (const F of c.fences) {
      const L = lineOf(F.pts, F.side);
      const y = (i: number) => L.y[i];
      if (F.kind === 2) {
        // retaining wall from the ground to a parapet a metre over the rails, faced outwards
        const n = L.x.length - 1;
        strip(G.retain, L, (i) => [0.3, 0], (i) => [0.3, y(i) + 1.0], 2, 2, 0, n, false);
        strip(G.retain, L, (i) => [-0.3, y(i) + 1.0], (i) => [-0.3, y(i)], 2, 2, 0, n, false);
        strip(G.retain, L, (i) => [0.3, y(i) + 1.0], (i) => [-0.3, y(i) + 1.0], 2, 2, 0, n, false);
      } else if (F.kind === 1) {
        strip(G.noise, L, () => [0, 0], () => [0, 3.0], 2, 3.0);
      } else {
        strip(G.mesh, L, () => [0, 0], () => [0, 1.8], 2, 1.8);
        // a post at every fence point (the core samples them ~5 m apart)
        for (let i = 0; i < L.x.length; i++) put(posts, L.x[i], 0.9, L.z[i], 0, 0.06, 1.8, 0.06);
      }
      yield;
    }
    yield;
    // viaduct piers: a column and a cap beam under the girder
    for (let i = 0; i < c.piers.length; i += 6) {
      const [x, z, dx, dz, half, h] = c.piers.slice(i, i + 6);
      const yaw = Math.atan2(dx, dz);
      const colH = Math.max(1, h - 2.0 - 1.2);
      // (two columns 9 m apart under an elevated station: kta_core::railway STATION_COLS)
      for (const k of half > 7 ? [-4.5, 4.5] : [0]) {
        const px = x + dz * k, pz = z - dx * k, bed = this.bedAt(px, pz);
        // over a stream: a rounded off-white shaft standing in its bed (도림천, photographs)
        if (bed < -0.5) put(shafts, px, (colH + bed - 0.4) / 2, pz, yaw, 2.4, colH - bed + 0.4, 1.8);
        else put(piers, px, colH / 2, pz, yaw, 2.4, colH, 1.8);
      }
      put(piers, x, colH + 0.6, z, yaw, half * 2 + 0.4, 1.2, 2.2);
    }
    // level crossings: on the right of each approach a post with the light head and crossbuck,
    // and the barrier arm raised
    for (let i = 0; i < c.xings.length; i += 9) {
      const [x, z, kind, tx, tz, rx0, rz0, rh0, reach] = c.xings.slice(i, i + 9);
      let [rx, rz] = [rx0, rz0];
      if (!rx && !rz) [rx, rz] = [tz, -tx];
      const rh = rh0 || 3;
      // along the road, clear of the outermost track's bed by 3 m (further on a skew crossing)
      const D = (reach + 2.5 + 3) / Math.max(0.4, Math.abs(tx * rz - tz * rx));
      for (const a of [1, -1]) {
        const dx = rx * a, dz = rz * a; // travel towards the crossing
        const rtx = -dz, rtz = dx; // right of travel
        const px = x - dx * D + rtx * (rh + 0.6), pz = z - dz * D + rtz * (rh + 0.6);
        const yaw = Math.atan2(dx, dz);
        put(posts, px, 1.6, pz, yaw, 0.14, 3.2, 0.14);
        put(signs, px, 2.6, pz - 0, yaw + Math.PI, 1.1, 1.1, 0.06);
        // barrier box and the arm, raised to 80 degrees (no train is near)
        const bx = px - rtx * 0.5, bz = pz - rtz * 0.5;
        put(posts, bx, 0.55, bz, yaw, 0.4, 1.1, 0.4);
        const len = kind === 0 ? rh * 2 : rh;
        const ang = (80 * Math.PI) / 180;
        const ax = bx - rtx * Math.cos(ang) * len * 0.5, az = bz - rtz * Math.cos(ang) * len * 0.5;
        const armYaw = Math.atan2(-rtx, -rtz);
        put(gate, ax, 1.0 + Math.sin(ang) * len * 0.5, az, armYaw, 0.09, 0.09, len, -ang);
      }
    }
    const g = new THREE.Group();
    for (const [k, geo] of Object.entries(G)) if (geo.idx.length) g.add(new THREE.Mesh(geo.build(), M[k]));
    const inst = (list: THREE.Matrix4[], mat: THREE.Material, geo: THREE.BufferGeometry = this.box) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((m, j) => im.setMatrixAt(j, m));
      im.computeBoundingSphere();
      g.add(im);
    };
    inst(masts, M.mast);
    inst(arms, M.mast);
    inst(posts, M.mast);
    inst(piers, M.deck);
    inst(shafts, M.shaft, this.oval);
    inst(signs, M.sign);
    inst(gate, M.arm);
    if (wires.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
      wg.computeBoundingSphere();
      g.add(new THREE.LineSegments(wg, M.wire));
    }
    const lod = new THREE.LOD();
    lod.position.set((cx + 0.5) * CELL, 0, (cz + 0.5) * CELL);
    g.position.set(-lod.position.x, 0, -lod.position.z);
    lod.addLevel(g, 0);
    lod.addLevel(new THREE.Object3D(), FAR);
    lod.updateMatrixWorld(true);
    this.group.add(lod);
  }
}
