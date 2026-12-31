// Elevated stations in the open (docs/implementation-plan.md 2026-12-18 (64)): 2호선 당산 and 대림,
// whose platforms stand over the street (역사심도정보: -11.27 m, -18.55 m). The core builds them
// where they are (kta-core subway.rs F_ABOVE): the side platforms at their height over the
// viaduct, the concourse (맞이방) a storey under them over the road, the street exits climbing to
// covered bridges into it. station.ts lays their floors, stairs, screen doors, tracks, gates,
// signs and the concourse's inside as it does underground; this draws the shell round them, as
// the photographs of both stations show it (Wikimedia Commons, 2005-2026, looked at only):
//
// - the platform level: an outer wall each side of a tiled dado (당산: blue and white mosaic;
//   대림: white tiles with brown chevrons), a band of bronze-framed windows and a band of
//   louvres under the eaves; a steel roof over each platform falling outwards, and a ribbed
//   translucent skylight over the tracks between; steel columns along the walls and between the
//   tracks, rafters every 10 m, light strips, the contact wires;
// - the storey under it: the concourse's body, clad in grey panels with a ribbon of windows and
//   the line's band, with the station's name on both long sides; the deck and box girder of the
//   tracks past the platform ends (the viaduct's own piers are render/railway.ts');
// - the exits: glass balustrades up each flight with a translucent canopy over it, and the
//   covered bridges' slabs, roofs and glazed sides.
//
// Each station is built when the player comes within BUILD m and let go past DROP. Every part has
// its own canvas texture, painted when first uploaded (bmtex.ts lazyCanvasTexture). Storey
// heights, roof pitch, panel and window sizes are estimates read off the photographs.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { Builder, rng } from './station';
import { lazyCanvasTexture } from './bmtex';
import { glass as glazing } from './weathering';
import { dropTreeAfterUpload } from './lean';
import { markSurface } from './viewcull';
import { LINES, stationDef } from '../sim/stations';

const F_STATION = 0, F_ABOVE = 7;
const CONCOURSE = 0, CORRIDOR = 1, EXIT_STAIR = 2, PLATFORM = 3;
/** Must match kta-core subway.rs (ABOVE_CC_HX, ABOVE_CC_SHORT). */
const CC_HX = 10, CC_SHORT = 4;
const BUILD = 800, DROP = 1100;
/** Time a frame may spend building a station's shell (ms). */
const SLICE_MS = 4;
/** Platform wall: the dado, the windows' top, the louvres' top (m over the platform floor). */
const DADO = 1.1, WIN = 2.75;
export const WALL_H = 4.3;
/** Roof over a side platform: at the eave (outside the wall) and over the screen doors. */
const EAVE_Y = 4.45, INNER_Y = 5.5, RIDGE_Y = 6.1;
/** Contact wire over the rail head (5.2 m), the rail head under the platform floor (station.ts). */
const WIRE = 5.2 - 0.905;

interface Space { kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number; y0: number; y1: number; level: number }
interface Site {
  name: string;
  line: number;
  cx: number;
  cz: number;
  yaw: number;
  yp: number;
  yc: number;
  side: boolean;
  /** Platform half length and half width. */
  L: number;
  hx: number;
  group: THREE.Group | null;
}

/** How each station's platform walls are finished (from the photographs). */
type Dado = 'mosaic' | 'chevron' | 'glazed';
export const ABOVE_LOOKS: Record<string, { dado: Dado; steel: string }> = {
  당산: { dado: 'mosaic', steel: '#b9c6bb' },
  대림: { dado: 'chevron', steel: '#c4c8c6' },
};

// ------------------------------------------------------------------ textures
const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number) => {
  const t = lazyCanvasTexture(w, h, (g) => draw(g, rng(seed)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/**
 * Platform wall, 3 m along by WALL_H up (v = 0 at the floor): the dado's tiles, a band of windows
 * in bronze aluminium frames (two lights to the 3 m bay, a transom), louvres under the eaves.
 */
export function wallTex(dado: Dado) {
  return tex(512, 736, (g, r) => {
    const W = 512, H = 736, px = H / WALL_H; // pixels per metre up
    const y = (m: number) => H - m * px;
    // dado
    if (dado === 'mosaic') {
      const s = 512 / 30; // 10 cm mosaic
      for (let i = 0; i < 30; i++) for (let j = 0; j < Math.ceil(DADO * 10); j++) {
        const blue = r() < 0.55;
        const l = 0.9 + r() * 0.1;
        g.fillStyle = blue ? `rgb(${Math.round(92 * l)},${Math.round(142 * l)},${Math.round(186 * l)})` : `rgb(${Math.round(226 * l)},${Math.round(232 * l)},${Math.round(236 * l)})`;
        g.fillRect(i * s, y((j + 1) * 0.1), s - 1.5, 0.1 * px - 1.5);
      }
    } else if (dado === 'glazed') {
      // long glazed tiles, pale blue and teal of several batches, 15 x 6 cm, a granite sill over them
      const s = 512 / 20, hues = [[141, 180, 194], [141, 180, 194], [108, 156, 198], [127, 177, 180], [167, 201, 207]];
      g.fillStyle = '#4d5c61';
      g.fillRect(0, y(DADO), W, DADO * px);
      for (let i = 0; i < 20; i++) for (let j = 0; j < 18; j++) {
        const l = 0.86 + r() * 0.2, c = hues[Math.floor(r() * 5)];
        g.fillStyle = `rgb(${c.map((v) => Math.min(255, Math.round(v * l))).join(',')})`;
        g.fillRect(i * s + 0.6, y((j + 1) * 0.06), s - 1.4, 0.06 * px - 1.6);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(i * s + 0.6, y((j + 1) * 0.06), s - 1.4, 1.6);
      }
    } else {
      const s = 512 / 12; // 25 x 10 cm white glazed tiles
      for (let i = 0; i < 12; i++) for (let j = 0; j < Math.ceil(DADO * 10); j++) {
        const l = 0.94 + r() * 0.06;
        g.fillStyle = `rgb(${Math.round(232 * l)},${Math.round(230 * l)},${Math.round(224 * l)})`;
        g.fillRect(i * s + (j % 2 ? s / 2 : 0) - s, y((j + 1) * 0.1), s - 2, 0.1 * px - 2);
        g.fillRect(i * s + (j % 2 ? s / 2 : 0) + 11 * s, y((j + 1) * 0.1), s - 2, 0.1 * px - 2);
      }
      // the brown chevron every bay
      g.strokeStyle = '#8a4a26';
      g.lineWidth = 22;
      g.beginPath();
      g.moveTo(330, y(1.0));
      g.lineTo(250, y(0.55));
      g.lineTo(330, y(0.1));
      g.stroke();
    }
    // dado cap
    g.fillStyle = '#6d6f6b';
    g.fillRect(0, y(DADO + 0.05), W, 0.05 * px);
    // windows: sky and the city in the glass, darker at the top
    const gy0 = y(WIN), gy1 = y(DADO + 0.05);
    const grd = g.createLinearGradient(0, gy0, 0, gy1);
    grd.addColorStop(0, '#5f6f78');
    grd.addColorStop(0.55, '#9aa8ae');
    grd.addColorStop(0.62, '#6e7672');
    grd.addColorStop(1, '#4c534f');
    g.fillStyle = grd;
    g.fillRect(0, gy0, W, gy1 - gy0);
    // far buildings reflected
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(${60 + r() * 40},${64 + r() * 40},${66 + r() * 40},0.5)`;
      const bw = 20 + r() * 60, bh = 20 + r() * 60;
      g.fillRect(r() * W, gy0 + (gy1 - gy0) * 0.62 - bh, bw, bh);
    }
    // frames: mullions every 1.5 m, a transom, the sill
    g.fillStyle = dado === 'glazed' ? '#31393b' : '#4a3a2e';
    for (const m of [0, 1.5, 3]) g.fillRect((m / 3) * W - 7, gy0, 14, gy1 - gy0);
    g.fillRect(0, y(DADO + 0.85) - 5, W, 10);
    g.fillRect(0, gy0 - 8, W, 12);
    g.fillRect(0, gy1 - 6, W, 10);
    // louvres
    const ly0 = y(WALL_H), ly1 = gy0 - 8;
    g.fillStyle = '#7b847f';
    g.fillRect(0, ly0, W, ly1 - ly0);
    for (let v = ly0 + 6; v < ly1 - 4; v += 15) {
      g.fillStyle = '#a8b1ab';
      g.fillRect(0, v, W, 8);
      g.fillStyle = '#4e5652';
      g.fillRect(0, v + 8, W, 3);
    }
    g.fillStyle = '#5d625e';
    for (const m of [0, 1.5, 3]) g.fillRect((m / 3) * W - 5, ly0, 10, ly1 - ly0);
    // grime streaks under the louvres
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(40,40,36,0.08)';
      g.fillRect(r() * W, gy0, 2 + r() * 5, 40 + r() * 120);
    }
  }, dado === 'mosaic' ? 641 : 643);
}

/**
 * The concourse storey outside, 3 m along by 6 m up (v = 0 at the slab's underside): grey
 * aluminium panels, a ribbon of windows at the concourse, the line's band under the platform.
 */
export function facadeTex(color: string) {
  return tex(512, 1024, (g, r) => {
    const W = 512, H = 1024, px = H / 6;
    const y = (m: number) => H - m * px;
    g.fillStyle = '#b9bcb8';
    g.fillRect(0, 0, W, H);
    // panels 1.5 x 1 m with joints and a little weathering
    for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) {
      const l = 0.95 + r() * 0.06;
      g.fillStyle = `rgb(${Math.round(186 * l)},${Math.round(190 * l)},${Math.round(186 * l)})`;
      g.fillRect(i * 256 + 2, y(j + 1) + 2, 252, px - 4);
    }
    g.fillStyle = 'rgba(60,62,60,0.8)';
    for (let j = 0; j <= 6; j++) g.fillRect(0, y(j) - 2, W, 4);
    g.fillRect(254, 0, 4, H);
    // windows at the concourse (the floor is 0.9 m over the underside)
    const w0 = y(3.2), w1 = y(1.8);
    const grd = g.createLinearGradient(0, w0, 0, w1);
    grd.addColorStop(0, '#56646a');
    grd.addColorStop(0.5, '#8d9a9e');
    grd.addColorStop(1, '#3f4746');
    g.fillStyle = grd;
    g.fillRect(0, w0, W, w1 - w0);
    g.fillStyle = '#2f3233';
    for (const x of [0, 128, 256, 384, 512]) g.fillRect(x - 5, w0, 10, w1 - w0);
    g.fillRect(0, w0 - 6, W, 10);
    g.fillRect(0, w1 - 4, W, 10);
    // the line's band and a white one under the platform level
    g.fillStyle = color;
    g.fillRect(0, y(5.0), W, 0.32 * px);
    g.fillStyle = '#eef0ee';
    g.fillRect(0, y(5.0) + 0.32 * px, W, 0.1 * px);
    // rain streaks
    for (let i = 0; i < 30; i++) {
      g.fillStyle = 'rgba(50,50,46,0.07)';
      g.fillRect(r() * W, y(5.6), 2 + r() * 4, 60 + r() * 260);
    }
  }, 647);
}

/** Bridge sides, 3 m along by 3.8 m up from the slab's underside: panels, a glass band, the parapet. */
export function bridgeTex() {
  return tex(512, 640, (g, r) => {
    const W = 512, H = 640, px = H / 3.8;
    const y = (m: number) => H - m * px;
    g.fillStyle = '#c2c5c1';
    g.fillRect(0, 0, W, H);
    const w0 = y(3.5), w1 = y(1.6);
    const grd = g.createLinearGradient(0, w0, 0, w1);
    grd.addColorStop(0, '#5a6a70');
    grd.addColorStop(0.6, '#93a2a6');
    grd.addColorStop(1, '#4a5452');
    g.fillStyle = grd;
    g.fillRect(0, w0, W, w1 - w0);
    g.fillStyle = '#3c4145';
    for (const x of [0, 170, 341, 512]) g.fillRect(x - 6, w0, 12, w1 - w0);
    g.fillRect(0, w0 - 8, W, 12);
    g.fillRect(0, w1 - 4, W, 12);
    g.fillStyle = '#2c58a0';
    g.fillRect(0, y(3.8), W, 0.3 * px);
    for (let i = 0; i < 2; i++) {
      g.fillStyle = 'rgba(60,62,60,0.7)';
      g.fillRect(i * 256, y(1.6), 3, 1.6 * px);
    }
    for (let i = 0; i < 20; i++) {
      g.fillStyle = 'rgba(50,50,46,0.08)';
      g.fillRect(r() * W, y(1.6), 2 + r() * 4, 40 + r() * 120);
    }
  }, 653);
}

/** Standing-seam steel roof (2 m square): grey sheet, seams every 0.5 m, rust at the laps. */
export function roofTopTex() {
  return tex(256, 256, (g, r) => {
    g.fillStyle = '#8f9693';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#a7aeab';
      g.fillRect(i * 64, 0, 6, 256);
      g.fillStyle = '#6c7270';
      g.fillRect(i * 64 + 6, 0, 3, 256);
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '90,70,50' : '200,205,200'},${0.05 + r() * 0.08})`;
      g.fillRect(r() * 256, r() * 256, 2 + r() * 14, 1 + r() * 3);
    }
  }, 659);
}

/** The roof seen from below (2 m square): ribbed white-grey deck between purlins. */
export function roofUnderTex() {
  return tex(256, 256, (g, r) => {
    g.fillStyle = '#d6d8d4';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? '#c3c6c2' : '#e2e4e0';
      g.fillRect(i * 16, 0, 8, 256);
    }
    g.fillStyle = '#7e8784';
    g.fillRect(0, 0, 256, 10);
    g.fillRect(0, 128, 256, 10);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = 'rgba(80,80,74,0.07)';
      g.fillRect(r() * 256, r() * 256, 10 + r() * 30, 2);
    }
  }, 661);
}

/** Ribbed polycarbonate (2 m square, translucent): pale with the ribs and a dirty film. */
export function skylightTex() {
  return tex(256, 256, (g, r) => {
    g.fillStyle = '#e9efe9';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 32; i++) {
      g.fillStyle = 'rgba(150,165,158,0.5)';
      g.fillRect(i * 8, 0, 2, 256);
    }
    g.fillStyle = '#5f6965';
    g.fillRect(0, 0, 256, 6);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(110,110,96,${0.05 + r() * 0.1})`;
      g.fillRect(r() * 256, r() * 256, 4 + r() * 20, 4 + r() * 20);
    }
  }, 673);
}

/** Viaduct concrete (4 m square): board-marked, pale grey, rain-stained. */
export function concreteTex() {
  return tex(256, 256, (g, r) => {
    g.fillStyle = '#a3a39d';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) {
      const v = 130 + r() * 50;
      g.fillStyle = `rgba(${v},${v},${v - 6},0.35)`;
      g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2);
    }
    g.fillStyle = 'rgba(80,80,74,0.25)';
    for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 2);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = 'rgba(60,60,54,0.1)';
      g.fillRect(r() * 256, 0, 3 + r() * 8, 80 + r() * 170);
    }
  }, 677);
}

/** Painted steel (1 m square): the colour with brush marks and chipped edges. */
export function steelTex(color: string) {
  return tex(128, 128, (g, r) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      g.fillRect(r() * 128, r() * 128, 1, 6 + r() * 20);
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = 'rgba(110,80,60,0.25)';
      g.fillRect(r() * 128, r() * 128, 2 + r() * 4, 2 + r() * 3);
    }
  }, 683);
}

/** Light strip (2 m): a white diffuser in an aluminium channel. */
export function lampTex() {
  return tex(64, 128, (g) => {
    g.fillStyle = '#9aa09c';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = '#fbfaf4';
    g.fillRect(10, 0, 44, 128);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(10, 62, 44, 4);
  }, 691);
}

/** The station's name on its long sides: the line's roundel, the name in Korean and English. */
export function nameTex(name: string, en: string, line: number, color: string) {
  const t = lazyCanvasTexture(1024, 160, (g) => {
    g.fillStyle = '#f3f4f1';
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#3c4144';
    g.fillRect(0, 0, 1024, 8);
    g.fillRect(0, 152, 1024, 8);
    g.fillStyle = color;
    g.beginPath();
    g.arc(110, 80, 56, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 72px "Pretendard", "Noto Sans KR", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(line), 110, 84);
    g.fillStyle = '#1e2224';
    g.textAlign = 'left';
    g.font = 'bold 92px "Pretendard", "Malgun Gothic", "Noto Sans KR", sans-serif';
    g.fillText(name + '역', 196, 72);
    const w = g.measureText(name + '역').width;
    g.font = '44px "Pretendard", "Noto Sans KR", sans-serif';
    g.fillStyle = '#4a5054';
    g.fillText(en + ' Station', 196 + w + 30, 92);
  });
  return t;
}

// ------------------------------------------------------------------ the layer
type MatKey = 'wall' | 'facade' | 'bridge' | 'roofTop' | 'roofUnder' | 'sky' | 'concrete' | 'steel' | 'lamp' | 'glass' | 'canopy' | 'wire';

export class AboveGround {
  readonly group = markSurface(new THREE.Group(), 'aboveground');
  readonly sites: Site[] = [];
  private spaces: Space[] = [];
  private walls: Float32Array = new Float32Array(0);
  private mats = new Map<string, THREE.Material>();
  private jobs = new Map<Site, Generator<void, THREE.Group, void>>();
  stats = { built: 0, dropped: 0, ms: 0 };

  static load(game: Game, scene: THREE.Scene, compile?: (o: THREE.Object3D) => Promise<unknown>) {
    const a = new AboveGround(game, compile);
    if (a.sites.length) scene.add(a.group);
    return a;
  }

  private constructor(private game: Game, private compile?: (o: THREE.Object3D) => Promise<unknown>) {
    const F = game.under_features();
    let last: { line: number; name: string } | null = null;
    for (let i = 0; i < F.length; i += 7) {
      if (F[i] === F_STATION) last = { line: F[i + 5], name: game.map_name(F[i + 6]) };
      if (F[i] !== F_ABOVE || !last) continue;
      const side = (F[i + 6] & 4) !== 0;
      this.sites.push({ name: last.name, line: last.line, cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], yp: F[i + 2], yc: F[i + 5], side, L: 102, hx: side ? 8.6 : 5, group: null });
    }
    if (!this.sites.length) return;
    const S = game.under_spaces();
    for (let i = 0; i < S.length; i += 11) {
      if (Math.max(S[i + 6], S[i + 7]) <= 0.3 || Math.min(S[i + 6], S[i + 7]) < -0.05) continue;
      this.spaces.push({ kind: S[i], cx: S[i + 1], cz: S[i + 2], yaw: S[i + 3], hx: S[i + 4], hz: S[i + 5], y0: S[i + 6], y1: S[i + 7], level: S[i + 9] });
    }
    for (const s of this.sites) {
      const p = this.spaces.find((q) => q.kind === PLATFORM && Math.hypot(q.cx - s.cx, q.cz - s.cz) < 1);
      if (p) s.L = p.hz;
    }
    // (only the walls over the street near the stations are kept: the whole map's are megabytes)
    const all = game.under_walls();
    const keep: number[] = [];
    for (let i = 0; i < all.length; i += 8) {
      if (Math.min(all[i + 4], all[i + 5]) < -0.05 || Math.max(all[i + 4], all[i + 5]) <= 0.3) continue;
      if (!this.sites.some((q) => Math.abs(all[i] - q.cx) < 450 && Math.abs(all[i + 1] - q.cz) < 450)) continue;
      for (let k = 0; k < 8; k++) keep.push(all[i + k]);
    }
    this.walls = Float32Array.from(keep);
  }

  /** Build or let go the stations near (x, z). */
  update(x: number, z: number, budget = SLICE_MS) {
    for (const s of this.sites) {
      const d = Math.hypot(s.cx - x, s.cz - z);
      if (!s.group && d < BUILD) {
        // (built a few milliseconds a frame: it is wanted long before it is near)
        const t = performance.now();
        const job = (this.jobs.get(s) ?? this.jobs.set(s, this.build(s)).get(s))!;
        let r = job.next();
        while (!r.done && performance.now() - t < budget) r = job.next();
        this.stats.ms = Math.max(this.stats.ms, performance.now() - t);
        if (!r.done) continue;
        this.jobs.delete(s);
        s.group = r.value;
        this.group.add(s.group);
        this.stats.built++;
      } else if (!s.group && d > DROP && this.jobs.has(s)) {
        this.jobs.delete(s);
      } else if (s.group && d > DROP) {
        s.group.removeFromParent();
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
        this.stats.dropped++;
      }
    }
  }

  /** Build every station within r now (debug shots). */
  ensure(x: number, z: number, r = BUILD) {
    for (const s of this.sites) if (!s.group && Math.hypot(s.cx - x, s.cz - z) < r) this.update(s.cx, s.cz, Infinity);
  }

  private mat(key: string, make: () => THREE.Material) {
    let m = this.mats.get(key);
    if (!m) this.mats.set(key, (m = make()));
    return m;
  }

  private *build(s: Site): Generator<void, THREE.Group, void> {
    const look = ABOVE_LOOKS[s.name] ?? ABOVE_LOOKS['당산'];
    const def = stationDef(s.name, s.line);
    const color = (LINES[s.line] ?? LINES[2]).color;
    const g = new THREE.Group();
    g.name = `above ${s.name}`;
    const B = {} as Record<MatKey, Builder>;
    const keys: MatKey[] = ['wall', 'facade', 'bridge', 'roofTop', 'roofUnder', 'sky', 'concrete', 'steel', 'lamp', 'glass', 'canopy', 'wire'];
    for (const k of keys) B[k] = new Builder();
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    // station frame: x across the viaduct, z along it
    const W = (lx: number, lz: number): [number, number] => [s.cx + c * lx + sn * lz, s.cz - sn * lx + c * lz];
    const P = (lx: number, y: number, lz: number) => {
      const [x, z] = W(lx, lz);
      return [x, y, z];
    };
    const box = (b: Builder, lx: number, y: number, lz: number, sx: number, sy: number, sz: number, uv = 1, yaw = 0) => {
      const [x, z] = W(lx, lz);
      b.box(x, y, z, s.yaw + yaw, sx, sy, sz, uv);
    };
    /** A quad in the frame, both faces when `two`; u along, v up in metres / (su, sv). */
    const quad = (b: Builder, a: number[], bb: number[], cc: number[], d: number[], u0: number, u1: number, v0: number, v1: number, two = false) => {
      const A = P(a[0], a[1], a[2]), Bq = P(bb[0], bb[1], bb[2]), C = P(cc[0], cc[1], cc[2]), D = P(d[0], d[1], d[2]);
      b.quad(A, Bq, C, D, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      if (two) b.quad(Bq, A, D, C, [u1, v0], [u0, v0], [u0, v1], [u1, v1]);
    };
    const { L, yp, yc, hx } = s;
    const CC = L - CC_SHORT;

    // --- platform level: outer walls (dado, windows, louvres) both faces, the eave's fascia
    for (const sx of [-1, 1]) {
      const xi = sx * (hx + 0.02), xo = sx * (hx + 0.2);
      const u = (z: number) => (z + L) / 3;
      // inner face looks in (towards -sx), outer face out
      const zA = sx > 0 ? -L : L, zB = -zA;
      quad(B.wall, [xi, yp, zA], [xi, yp, zB], [xi, yp + WALL_H, zB], [xi, yp + WALL_H, zA], u(zA), u(zB), 0, 1);
      quad(B.wall, [xo, yp - 0.3, zB], [xo, yp - 0.3, zA], [xo, yp + WALL_H, zA], [xo, yp + WALL_H, zB], u(zB), u(zA), -0.3 / WALL_H, 1);
      // wall top and the platform slab's edge
      quad(B.concrete, [xi, yp + WALL_H, zB], [xo, yp + WALL_H, zB], [xo, yp + WALL_H, zA], [xi, yp + WALL_H, zA], 0, 0.05, 0, 2 * L / 4);
    }
    // platform ends: the wall across each platform (not over the tracks)
    const edge = s.side ? 3.8 : hx;
    for (const ez of [-1, 1]) {
      const z = ez * (L + 0.1);
      for (const [a, b] of s.side ? [[-hx - 0.2, -edge], [edge, hx + 0.2]] : [[-hx - 0.2, hx + 0.2]]) {
        const [p, q] = ez > 0 ? [b, a] : [a, b];
        quad(B.wall, [p, yp, z], [q, yp, z], [q, yp + WALL_H, z], [p, yp + WALL_H, z], 0, Math.abs(q - p) / 3, 0, 1, true);
      }
    }

    yield;
    // --- roof: over each side platform falling outwards, a skylight over the tracks between
    const roofX = hx + 0.55;
    const halves = s.side ? [-1, 1] : [-1, 1];
    for (const sx of halves) {
      const xo = sx * roofX, xi = sx * (s.side ? edge - 0.2 : 0);
      const yo = yp + EAVE_Y, yi = yp + (s.side ? INNER_Y : RIDGE_Y);
      const z0 = -(L + 1), z1 = L + 1;
      const run = Math.hypot(xo - xi, yo - yi) / 2;
      // top (normal up and out) and underside
      const [ta, tb] = sx > 0 ? [z0, z1] : [z1, z0];
      quad(B.roofTop, [xi, yi + 0.12, ta], [xi, yi + 0.12, tb], [xo, yo + 0.12, tb], [xo, yo + 0.12, ta], ta / 2, tb / 2, 0, run);
      quad(B.roofUnder, [xi, yi, tb], [xi, yi, ta], [xo, yo, ta], [xo, yo, tb], tb / 2, ta / 2, 0, run);
      // fascia at the eave: the line's band
      box(B.steel, sx * (roofX + 0.05), yo - 0.05, 0, 0.1, 0.4, 2 * L + 2, 2);
      // rafters every 10 m, columns along the wall
      for (let z = -L + 1; z <= L - 1; z += 10) {
        const mx = (xo + xi) / 2, my = (yo + yi) / 2 - 0.15;
        const ang = Math.atan2(yi - yo, (xi - xo) * sx);
        const g = new THREE.BoxGeometry(Math.abs(xo - xi) + 0.3, 0.3, 0.16).toNonIndexed();
        g.rotateZ(sx > 0 ? -ang : ang);
        g.rotateY(s.yaw);
        const [wx, wz] = W(mx, z);
        g.translate(wx, my, wz);
        B.steel.extra.push(g);
        const cxp = sx * (hx - 0.25);
        // (not in a flight's opening by the wall)
        if (Math.abs(z) > 8) box(B.steel, cxp, yp + (EAVE_Y + 0.3) / 2, z, 0.22, EAVE_Y + 0.3, 0.22, 1);
      }
      // light strips under the roof over the platform
      if (s.side) {
        const lx = sx * ((hx + edge) / 2);
        const ly = yp + ((EAVE_Y + INNER_Y) / 2) - 0.45;
        for (let z = -L + 4; z < L - 4; z += 6) box(B.lamp, lx, ly, z, 0.18, 0.08, 4.6, 2);
      }
    }
    if (s.side) {
      // skylight: a low gable of ribbed sheet over the tracks
      const y0 = yp + INNER_Y + 0.12, y1 = yp + RIDGE_Y;
      for (const sx of [-1, 1]) {
        const xe = sx * (edge - 0.2);
        const [a, b] = sx > 0 ? [L + 1, -(L + 1)] : [-(L + 1), L + 1];
        quad(B.sky, [0, y1, a], [0, y1, b], [xe, y0, b], [xe, y0, a], a / 2, b / 2, 0, 1.9, true);
      }
      // the ridge beam and a column between the tracks every 20 m
      box(B.steel, 0, y1 - 0.12, 0, 0.2, 0.24, 2 * L + 2, 1);
      for (let z = -L + 10; z < L; z += 20) box(B.steel, 0, (yp - 1.2 + y1) / 2, z, 0.26, y1 - (yp - 1.2), 0.26, 1);
    }
    // contact wires over each track and their droppers off the rafters
    const tracks = s.side ? [-1.95, 1.95] : [-(hx + 1.85), hx + 1.85];
    for (const tx of tracks) {
      box(B.wire, tx, yp + WIRE, 0, 0.03, 0.03, 2 * L + 56, 1);
      box(B.wire, tx, yp + WIRE + 0.9, 0, 0.025, 0.025, 2 * L + 56, 1);
      for (let z = -L - 26; z <= L + 26; z += 10) box(B.wire, tx, yp + WIRE + 0.45, z, 0.015, 0.9, 0.015, 1);
    }

    yield;
    // --- the storey under the platform: the concourse's body, its slab, the platform ends
    box(B.concrete, 0, yc - 0.45, 0, 2 * CC_HX + 0.6, 0.9, 2 * CC + 0.6, 4);
    // ledge where the concourse's top meets the platform wall
    for (const sx of [-1, 1]) {
      const a = sx * (hx + 0.2), b = sx * (CC_HX + 0.32);
      const [p, q] = sx > 0 ? [a, b] : [b, a];
      quad(B.concrete, [p, yp - 0.12, -CC - 0.3], [p, yp - 0.12, CC + 0.3], [q, yp - 0.12, CC + 0.3], [q, yp - 0.12, -CC - 0.3], 0, 1, 0, 50);
    }
    // the concourse's own top past the platform's sides is roofed by that ledge; its ends:
    for (const ez of [-1, 1]) {
      const z = ez * (CC + 0.3);
      const [a, b] = ez > 0 ? [-CC_HX - 0.3, CC_HX + 0.3] : [CC_HX + 0.3, -CC_HX - 0.3];
      // (between the concourse's ceiling and the platform floor: a band of the facade)
      quad(B.facade, [a, yc + 3.4, z], [b, yc + 3.4, z], [b, yp - 0.12, z], [a, yp - 0.12, z], 0, Math.abs(b - a) / 3, (3.4 + 0.9) / 6, (yp - 0.12 - yc + 0.9) / 6);
    }
    // platform slab past the concourse's ends, under each platform
    for (const ez of [-1, 1]) {
      for (const [a, b] of s.side ? [[-hx - 0.2, -edge], [edge, hx + 0.2]] : [[-hx - 0.2, hx + 0.2]]) {
        box(B.concrete, (a + b) / 2, yp - 0.62, ez * (CC + L + 0.6) / 2, Math.abs(b - a), 1.2, L - CC + 0.6, 4);
      }
    }
    // the track deck and box girder (inside the body under the concourse's ceiling; deeper past it)
    box(B.concrete, 0, yp - 1.2 - 0.35, 0, 2 * edge + 0.4, 0.7, 2 * CC, 4);
    for (const ez of [-1, 1]) {
      const zc = ez * (CC + L + 28) / 2, len = L + 28 - CC;
      box(B.concrete, 0, yp - 1.2 - 0.3, zc, 2 * edge + 1.2, 0.6, len, 4);
      box(B.concrete, 0, yp - 1.2 - 1.6, zc, 2 * edge - 1.2, 2.0, len, 4);
      // parapets past the platform's ends
      for (const sx of [-1, 1]) box(B.concrete, sx * (edge + 0.45), yp - 0.75, ez * (L + 28 + L) / 2, 0.3, 0.9, 28, 4);
    }
    // the station's name on both long sides of the body
    {
      const nm = this.mat(`name|${s.name}`, () => {
        const t = nameTex(s.name, def.en || s.name, s.line, color);
        return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, emissiveMap: t, emissive: new THREE.Color(0.25, 0.25, 0.25) });
      });
      const geo = new THREE.PlaneGeometry(13, 2.03);
      for (const sx of [-1, 1]) {
        const m = new THREE.Mesh(geo, nm);
        const [x, z] = W(sx * (CC_HX + 0.45), 0);
        m.position.set(x, yc + 4.35, z);
        m.rotation.y = s.yaw + (sx > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.add(m);
      }
    }

    yield;
    // --- the shell round the core's walls over the street (station.ts left them out, or drew
    // only their inside): the concourse's and bridges' outsides, balustrades on flights and landings
    const near = this.spaces.filter((q) => Math.hypot(q.cx - s.cx, q.cz - s.cz) < 420);
    const inRect = (q: Space, x: number, z: number, m: number) => {
      const dx = x - q.cx, dz = z - q.cz, cq = Math.cos(q.yaw), sq = Math.sin(q.yaw);
      return Math.abs(dx * cq - dz * sq) <= q.hx + m && Math.abs(dx * sq + dz * cq) <= q.hz + m;
    };
    const floorAt = (q: Space, x: number, z: number) => {
      const dz = (x - q.cx) * Math.sin(q.yaw) + (z - q.cz) * Math.cos(q.yaw);
      return q.y0 + (q.y1 - q.y0) * Math.min(1, Math.max(0, (dz + q.hz) / (2 * q.hz)));
    };
    const Wl = this.walls;
    const R = 420;
    for (let i = 0; i < Wl.length; i += 8) {
      if ((i & 0x7ff) === 0) yield;
      const [x0, z0, x1, z1, f0, f1, clear, level] = [Wl[i], Wl[i + 1], Wl[i + 2], Wl[i + 3], Wl[i + 4], Wl[i + 5], Wl[i + 6], Wl[i + 7]];
      if (Math.min(f0, f1) < -0.05 || Math.max(f0, f1) <= 0.3) continue;
      if (Math.abs(x0 - s.cx) > R || Math.abs(z0 - s.cz) > R) continue;
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.05) continue;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, fm = (f0 + f1) / 2;
      const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      // which side is inside (a space with its floor at the wall's foot there)
      const inside = (sg: number) => near.some((q) => inRect(q, mx + nx * 0.3 * sg, mz + nz * 0.3 * sg, 0.02) && Math.abs(floorAt(q, mx + nx * 0.3 * sg, mz + nz * 0.3 * sg) - fm) < 0.5);
      const inA = inside(1), inB = inside(-1);
      const sloped = Math.abs(f1 - f0) > 0.01;
      const q0 = [x0, f0, z0], q1 = [x1, f1, z1];
      /**
       * The wall's face moved `o` along its normal n, from heights ya0..ya1 at its start to
       * yb0..yb1 at its end: looking along +n when o >= 0, along -n otherwise (both when `two`).
       */
      const wq = (b: Builder, o: number, ya0: number, ya1: number, yb0: number, yb1: number, v0: number, v1: number, su: number, two = false) => {
        const a = [q0[0] + nx * o, q0[2] + nz * o], e = [q1[0] + nx * o, q1[2] + nz * o];
        const a0 = [a[0], ya0, a[1]], a1 = [a[0], ya1, a[1]], b0 = [e[0], yb0, e[1]], b1 = [e[0], yb1, e[1]];
        const u1 = len / su;
        if (o >= 0 || two) b.quad(a0, b0, b1, a1, [0, v0], [u1, v0], [u1, v1], [0, v1]);
        if (o < 0 || two) b.quad(b0, a0, a1, b1, [u1, v0], [0, v0], [0, v1], [u1, v1]);
      };
      if (level === 1 && !sloped) continue; // the platform's walls: above
      if (sloped || fm < yc - 0.1) {
        // a flight's side or a landing's edge: glass balustrade on a steel top rail, a stringer
        wq(B.glass, 0, f0 + 0.1, f0 + 1.05, f1 + 0.1, f1 + 1.05, 0, 1, 1.2, true);
        wq(B.steel, 0.03, f0 + 1.05, f0 + 1.12, f1 + 1.05, f1 + 1.12, 0, 1, 1, true);
        wq(B.concrete, 0.04, f0 - 0.45, f0 + 0.1, f1 - 0.45, f1 + 0.1, 0, 0.2, 4, true);
        continue;
      }
      if (level !== 0 || Math.abs(fm - yc) > 0.1) continue;
      // concourse or bridge wall: the outside face (station.ts draws the inside)
      const out = inA && !inB ? -1 : !inA && inB ? 1 : 0;
      if (!out) continue;
      const lx = Math.abs((mx - s.cx) * c - (mz - s.cz) * sn);
      const lz = Math.abs((mx - s.cx) * sn + (mz - s.cz) * c);
      const body = lx < CC_HX + 0.2 && lz < CC + 0.2;
      if (body) wq(B.facade, out * 0.14, yc - 0.9, yp - 0.12, yc - 0.9, yp - 0.12, 0, (yp - 0.12 - yc + 0.9) / 6, 3);
      else wq(B.bridge, out * 0.14, yc - 0.5, yc + clear + 0.2, yc - 0.5, yc + clear + 0.2, 0, (clear + 0.7) / 3.8, 3);
    }
    // bridges and landings: slabs under, roofs over; climbing flights: a canopy over each
    yield;
    for (const q of near) {
      if (q.kind === CONCOURSE || q.kind === PLATFORM) continue;
      const [x, z] = [q.cx, q.cz];
      const lx = Math.abs((x - s.cx) * c - (z - s.cz) * sn), lz = Math.abs((x - s.cx) * sn + (z - s.cz) * c);
      if (lx < CC_HX && lz < CC) continue; // (inside the body)
      if (q.kind === CORRIDOR && q.y0 === q.y1) {
        B.concrete.box(x, q.y0 - 0.25, z, q.yaw, 2 * q.hx + 0.3, 0.5, 2 * q.hz, 4);
        if (Math.abs(q.y0 - yc) < 0.1) B.roofTop.box(x, q.y0 + 3.1 + 0.25, z, q.yaw, 2 * q.hx + 0.6, 0.3, 2 * q.hz + 0.3, 2);
        else B.canopy.box(x, q.y0 + 2.7, z, q.yaw, 2 * q.hx + 0.6, 0.06, 2 * q.hz + 0.3, 2);
      } else if (q.kind === EXIT_STAIR && q.y1 > q.y0) {
        // translucent canopy following the flight, on posts each side every 3 m
        const rise = q.y1 - q.y0, len = Math.hypot(2 * q.hz, rise);
        const g = new THREE.BoxGeometry(2 * q.hx + 0.8, 0.06, len + 0.6).toNonIndexed();
        g.rotateX(-Math.atan2(rise, 2 * q.hz));
        g.rotateY(q.yaw);
        g.translate(x, (q.y0 + q.y1) / 2 + 2.75, z);
        B.canopy.extra.push(g);
        // the flight's concrete soffit, seen from the pavement
        const sf = new THREE.BoxGeometry(2 * q.hx + 0.2, 0.3, len).toNonIndexed();
        sf.rotateX(-Math.atan2(rise, 2 * q.hz));
        sf.rotateY(q.yaw);
        sf.translate(x, (q.y0 + q.y1) / 2 - 0.35, z);
        B.concrete.extra.push(sf);
        const cq = Math.cos(q.yaw), sq = Math.sin(q.yaw);
        for (let t = -q.hz + 0.5; t <= q.hz; t += 3) {
          const f = q.y0 + (rise * (t + q.hz)) / (2 * q.hz);
          for (const e of [-1, 1]) {
            const ex = e * (q.hx + 0.3);
            B.steel.box(x + cq * ex + sq * t, f + 1.4, z - sq * ex + cq * t, q.yaw, 0.1, 2.8, 0.1, 1);
          }
        }
      }
    }

    yield;
    // --- meshes
    const make: Record<MatKey, () => THREE.Material> = {
      // (the platform's walls and roof catch the light the floor and the skylight throw back:
      // a little of their own colour as glow, as no light is placed under the roof)
      wall: () => {
        const t = wallTex(look.dado);
        return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.16, 0.16, 0.16), roughness: 0.55 });
      },
      facade: () => new THREE.MeshStandardMaterial({ map: facadeTex(color), roughness: 0.5, metalness: 0.25 }),
      bridge: () => new THREE.MeshStandardMaterial({ map: bridgeTex(), roughness: 0.5, metalness: 0.2 }),
      roofTop: () => new THREE.MeshStandardMaterial({ map: roofTopTex(), roughness: 0.45, metalness: 0.5 }),
      roofUnder: () => {
        const t = roofUnderTex();
        return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.2, 0.2, 0.2), roughness: 0.75 });
      },
      sky: () => new THREE.MeshStandardMaterial({ map: skylightTex(), roughness: 0.4, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
      // (its undersides see only the street's light thrown up: a little glow keeps them from black)
      concrete: () => {
        const t = concreteTex();
        return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.1, 0.1, 0.1), roughness: 0.92 });
      },
      steel: () => new THREE.MeshStandardMaterial({ map: steelTex(look.steel), roughness: 0.55, metalness: 0.4 }),
      lamp: () => new THREE.MeshStandardMaterial({ map: lampTex(), emissiveMap: lampTex(), emissive: new THREE.Color(0.9, 0.9, 0.85), roughness: 0.4 }),
      glass: () => glazing({ key: 'above-rail', tint: 0x5f6e6a, dirt: 0.5 }),
      canopy: () => new THREE.MeshStandardMaterial({ map: skylightTex(), roughness: 0.35, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
      wire: () => new THREE.MeshStandardMaterial({ map: steelTex('#4b3f36'), roughness: 0.5, metalness: 0.7 }),
    };
    for (const k of keys) {
      const geo = B[k].geometry();
      B[k].free();
      if (!geo) continue;
      const key = k === 'wall' ? `wall|${look.dado}` : k === 'steel' ? `steel|${look.steel}` : k === 'facade' ? `facade|${color}` : k;
      const m = new THREE.Mesh(geo, this.mat(key, make[k]));
      m.name = k;
      if (k === 'sky' || k === 'canopy') m.renderOrder = 2;
      m.castShadow = k !== 'sky' && k !== 'canopy' && k !== 'glass' && k !== 'wire' && k !== 'lamp';
      m.receiveShadow = true;
      g.add(m);
      yield;
    }
    dropTreeAfterUpload(g);
    void this.compile?.(g);
    return g;
  }
}
