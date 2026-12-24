// Fare gates in the station halls, drawn from the core's gate pieces (kta_core::subway::gate_pieces,
// Game.under_gate_pieces) so what is seen is what stops the player: stainless cabinets with sloped
// ends carrying the card readers, green arrow / red X indicators on the end faces, a line-colour
// band, black flap housings on the sides with two tinted flap leaves per lane that swing open
// (play/gates.ts drives them), and glass fence with a steel rail either side of the bank.
//
// Built per station box (into the box's hall group, so it hides with the hall) as instanced meshes,
// during the station's sliced build: nothing of it exists in the first frame, its programs compile
// with the station's (compileAsync) before the halls are shown. Every part has its own canvas-drawn
// texture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const GP_FENCE = 0, GP_CABINET = 1, GP_LANE = 2, GP_WIDE = 3;
/**
 * Korean flap gates stand open and shut on someone who has not tapped (the flap type closes on a
 * walker without a valid card). The player cannot pass without a tap either way (the core keeps an
 * untapped lane shut for him: play/gates.ts); false draws the flaps shut until a tap opens them.
 */
export const FLAPS_IDLE_OPEN = true;
/** subway.rs GATE_CAB_H, GATE_FENCE_H, GATE_FLAP_TOP. */
const CAB_H = 1.05, FENCE_H = 1.1, FLAP_TOP = 0.95, FLAP_LOW = 0.42;
/** Where the cabinet top starts sloping down to its ends, and how low the ends are. */
const SLOPE_V = 0.42, END_H = 0.88;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

export interface GatePiece {
  kind: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Width along the line, length across it. */
  w: number;
  l: number;
  /** Paid side along the line's local z (+1 / -1). */
  paid: number;
  /** Transfer gates: paid either side (a tap without a fare). */
  transfer: boolean;
  /** Core lane index (lanes), -1 otherwise. */
  lane: number;
  /** Gate line index; for lanes, the ordinary lane's place in its line and how many it has. */
  line: number;
  k: number;
  n: number;
}

/**
 * Ways a lane may be walked (1 in: unpaid to paid, 2 out, 3 both): most lanes run one way, a few in
 * the middle and the wide lane both ways (their arrows show it). Lane k of n ordinary lanes.
 */
export function laneDirs(kind: number, k: number, n: number): number {
  if (kind === GP_WIDE) return 3;
  const m = Math.floor(n * 0.35);
  return k < m ? 1 : k >= n - m ? 2 : 3;
}

export function readPieces(P: ArrayLike<number>): GatePiece[] {
  const out: GatePiece[] = [];
  for (let i = 0; i + 9 < P.length; i += 10) out.push({ kind: P[i], x: P[i + 1], y: P[i + 2], z: P[i + 3], yaw: P[i + 4], w: P[i + 5], l: P[i + 6], paid: Math.sign(P[i + 7]) || 1, transfer: Math.abs(P[i + 7]) > 1.5, lane: P[i + 8], line: P[i + 9], k: -1, n: 0 });
  // ordinary lanes counted along each line
  const count = new Map<number, number>();
  for (const p of out) {
    if (p.kind !== GP_LANE) continue;
    p.k = count.get(p.line) ?? 0;
    count.set(p.line, p.k + 1);
  }
  for (const p of out) p.n = count.get(p.line) ?? 0;
  // cabinets numbered along each line too (their number plates)
  const cabs = new Map<number, number>();
  for (const p of out) {
    if (p.kind !== GP_CABINET) continue;
    p.k = cabs.get(p.line) ?? 0;
    cabs.set(p.line, p.k + 1);
  }
  return out;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const brushed = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: number, seed: number) => {
  const r = rng(seed);
  g.fillStyle = `rgb(${base},${base + 4},${base + 8})`;
  g.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 60; i++) {
    const c = base - 30 + r() * 70;
    g.fillStyle = `rgba(${c},${c + 3},${c + 6},0.3)`;
    g.fillRect(x + r() * w * 0.3, y + r() * h, w * (0.3 + r() * 0.7), 1);
  }
};

/**
 * Cabinet texture (512 x 256): the side panel on the left 384 px (v across the cabinet's length,
 * height up), the strip round its ends and top on the right 128 px. Stainless, the black glass
 * flap housing, a line-colour band under the top edge, a lane number, vents and screws.
 */
function cabinetTex(color: string) {
  return canvasTex(512, 256, (g) => {
    brushed(g, 0, 0, 512, 256, 178, 11);
    // the strip (ends, slopes, top): a darker satin finish with a seam where the top meets the slope
    brushed(g, 384, 0, 128, 256, 150, 12);
    g.fillStyle = 'rgba(40,44,48,0.5)';
    g.fillRect(384, 118, 128, 3);
    g.fillRect(384, 196, 128, 3);
    // side: line-colour band under the top edge
    g.fillStyle = color;
    g.fillRect(0, 24, 384, 14);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(0, 24, 384, 3);
    // the flap housing: black glass with a soft reflection, where the leaves come out
    const hx = 112, hw = 160, hy = 46, hh = 122;
    const gr = g.createLinearGradient(hx, hy, hx + hw, hy + hh);
    gr.addColorStop(0, '#1b1f23');
    gr.addColorStop(0.5, '#2c3238');
    gr.addColorStop(1, '#111417');
    g.fillStyle = gr;
    g.fillRect(hx, hy, hw, hh);
    g.strokeStyle = 'rgba(210,214,218,0.6)';
    g.lineWidth = 3;
    g.strokeRect(hx, hy, hw, hh);
    // sensor windows (the dark dots that see who walks through)
    g.fillStyle = '#0c0d0f';
    for (const sx of [40, 76, 308, 344]) {
      g.beginPath();
      g.arc(sx, 84, 7, 0, Math.PI * 2);
      g.fill();
    }
    // maintenance door seams, screws, a vent at the foot
    g.strokeStyle = 'rgba(60,64,68,0.55)';
    g.lineWidth = 2;
    g.strokeRect(20, 186, 344, 56);
    g.fillStyle = 'rgba(50,54,58,0.7)';
    for (let i = 0; i < 14; i++) g.fillRect(70 + i * 18, 222, 10, 4);
    for (const [sx, sy] of [[26, 192], [358, 192], [26, 236], [358, 236]]) {
      g.beginPath();
      g.arc(sx, sy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    // the station's safety sticker
    g.fillStyle = '#f2f2ee';
    g.fillRect(300, 136, 56, 30);
    g.fillStyle = '#c23b2a';
    g.fillRect(300, 136, 56, 6);
    g.fillStyle = '#333';
    g.font = `700 9px ${FONT}`;
    g.fillText('손대지 마세요', 304, 156);
    // grime at the foot
    const fg = g.createLinearGradient(0, 230, 0, 256);
    fg.addColorStop(0, 'rgba(40,36,30,0)');
    fg.addColorStop(1, 'rgba(40,36,30,0.35)');
    g.fillStyle = fg;
    g.fillRect(0, 230, 512, 26);
  });
}

/** Card reader plate (128 x 128): dark glass, the white target ring with the card mark, an LCD line. */
function readerTex() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#16191c';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#9aa2a8';
    g.lineWidth = 4;
    g.strokeRect(2, 2, 124, 124);
    // LCD strip
    g.fillStyle = '#0f2a22';
    g.fillRect(14, 10, 100, 26);
    g.fillStyle = '#7ff0b8';
    g.font = `700 13px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('카드를 대주세요', 64, 28);
    // target
    g.strokeStyle = '#e9f4f8';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 82, 30, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    for (const r of [10, 17, 24]) {
      g.beginPath();
      g.arc(52, 82, r, -0.7, 0.7);
      g.stroke();
    }
    g.fillStyle = '#e9f4f8';
    g.fillRect(68, 70, 18, 24);
  });
}
/** What glows on the reader: the LCD and the ring. */
function readerGlow() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#1d6a4a';
    g.fillRect(14, 10, 100, 26);
    g.strokeStyle = '#4fb6e8';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(64, 82, 30, 0, Math.PI * 2);
    g.stroke();
  });
}

/** End-face indicator (128 x 256): the green arrow (top half) and the red no-entry X (bottom half). */
function indicatorTex() {
  return canvasTex(128, 256, (g) => {
    for (const [y0, on] of [[0, true], [128, false]] as [number, boolean][]) {
      g.fillStyle = '#0b0c0d';
      g.fillRect(0, y0, 128, 128);
      g.strokeStyle = '#5b6066';
      g.lineWidth = 6;
      g.strokeRect(3, y0 + 3, 122, 122);
      if (on) {
        // a slanted arrow pointing in and down to the lane, as the real ones
        g.fillStyle = '#5ef06a';
        g.save();
        g.translate(64, y0 + 64);
        g.rotate(Math.PI * 0.75);
        g.beginPath();
        g.moveTo(0, -42);
        g.lineTo(30, -6);
        g.lineTo(11, -6);
        g.lineTo(11, 40);
        g.lineTo(-11, 40);
        g.lineTo(-11, -6);
        g.lineTo(-30, -6);
        g.closePath();
        g.fill();
        g.restore();
      } else {
        g.fillStyle = '#ff3b2e';
        g.beginPath();
        g.arc(64, y0 + 64, 44, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#0b0c0d';
        g.fillRect(28, y0 + 56, 72, 16);
      }
    }
  });
}

/** Flap leaf (128 x 64): smoked acrylic with a white edge band and a red stripe near the free edge. */
function flapTex() {
  return canvasTex(128, 64, (g) => {
    g.fillStyle = 'rgba(70,96,120,0.72)';
    g.fillRect(0, 0, 128, 64);
    const gr = g.createLinearGradient(0, 0, 128, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.22)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(255,255,255,0.12)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = 'rgba(235,240,244,0.95)';
    g.fillRect(0, 0, 128, 4);
    g.fillRect(122, 0, 6, 64);
    g.fillStyle = 'rgba(214,52,40,0.95)';
    g.fillRect(104, 6, 10, 52);
  });
}

/** Fence glass (256 x 128): clear panel with a frosted band (the station's motif) and a sticker. */
function fenceGlassTex() {
  return canvasTex(256, 128, (g) => {
    g.fillStyle = 'rgba(190,214,222,0.28)';
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(240,246,248,0.55)';
    g.fillRect(0, 54, 256, 16);
    g.fillStyle = 'rgba(240,246,248,0.35)';
    for (let x = 6; x < 256; x += 14) g.fillRect(x, 50, 6, 3);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, 0, 256, 3);
    g.fillRect(0, 125, 256, 3);
  });
}
/** Fence rail and posts (64 x 64): polished tube with highlights. */
function railTex() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, '#7d8388');
    gr.addColorStop(0.35, '#eef1f3');
    gr.addColorStop(0.6, '#a7adb2');
    gr.addColorStop(1, '#6a7075');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    const r = rng(5);
    for (let i = 0; i < 80; i++) {
      g.fillStyle = `rgba(255,255,255,${r() * 0.15})`;
      g.fillRect(r() * 64, r() * 64, 8 + r() * 30, 1);
    }
  });
}

/** Gate number plates (512 x 128): 00..39 in a 10 x 4 grid, black on a cream sticker. */
function numberTex() {
  return canvasTex(512, 128, (g) => {
    for (let n = 0; n < 40; n++) {
      const x = (n % 10) * 51.2, y = Math.floor(n / 10) * 32;
      g.fillStyle = '#efece2';
      g.fillRect(x + 2, y + 2, 47, 28);
      g.strokeStyle = '#6b6a64';
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, 47, 28);
      g.fillStyle = '#1d1d1b';
      g.font = `800 20px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(String(n).padStart(2, '0'), x + 25.6, y + 24);
    }
  });
}

/** Card machine front (256 x 512): line-colour header with its name, the touch screen, card tray, note and coin slots. */
function machineFrontTex(color: string) {
  return canvasTex(256, 512, (g) => {
    brushed(g, 0, 0, 256, 512, 176, 21);
    g.fillStyle = color;
    g.fillRect(0, 0, 256, 74);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, 70, 256, 4);
    g.fillStyle = '#ffffff';
    g.font = `800 25px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('교통카드 충전', 128, 34);
    g.font = `600 15px ${FONT}`;
    g.fillText('1회용 발매 · Card Reload', 128, 58);
    // screen bezel and screen
    g.fillStyle = '#1b1e21';
    g.fillRect(34, 100, 188, 150);
    const sc = g.createLinearGradient(0, 108, 0, 242);
    sc.addColorStop(0, '#2c6fb0');
    sc.addColorStop(1, '#1b4a7c');
    g.fillStyle = sc;
    g.fillRect(42, 108, 172, 134);
    g.fillStyle = '#eaf3fb';
    g.font = `700 15px ${FONT}`;
    g.fillText('원하시는 메뉴를', 128, 132);
    g.fillText('선택하세요', 128, 150);
    ['교통카드 충전', '1회용 발매', '보증금 환급'].forEach((t, i) => {
      g.fillStyle = i === 0 ? '#ffd166' : '#d9e6f2';
      g.fillRect(56, 162 + i * 25, 144, 20);
      g.fillStyle = '#16324f';
      g.font = `700 13px ${FONT}`;
      g.fillText(t, 128, 177 + i * 25);
    });
    // card tray (the card lies on it while it loads)
    g.fillStyle = '#25292d';
    g.fillRect(70, 272, 116, 52);
    g.strokeStyle = '#8fd0f0';
    g.lineWidth = 3;
    g.strokeRect(84, 280, 88, 36);
    g.fillStyle = '#d7dde2';
    g.font = `700 12px ${FONT}`;
    g.fillText('카드를 올려 주세요', 128, 340);
    // note slot with its green lamp, coin slot, receipt and change cup
    g.fillStyle = '#0f1113';
    g.fillRect(60, 362, 136, 12);
    g.fillStyle = '#4fd27a';
    g.fillRect(200, 362, 10, 12);
    g.fillStyle = '#e9ecef';
    g.font = `600 11px ${FONT}`;
    g.fillText('지폐 1,000 · 5,000 · 10,000 · 50,000', 128, 392);
    g.fillStyle = '#0f1113';
    g.fillRect(110, 406, 36, 8);
    g.fillRect(70, 440, 116, 34);
    g.fillStyle = '#3a3f44';
    g.fillRect(74, 444, 108, 26);
    // kick plate
    g.fillStyle = 'rgba(30,32,34,0.6)';
    g.fillRect(0, 490, 256, 22);
  });
}
/** What lights on the machine front: the screen, the card tray ring, the note slot lamp. */
function machineGlowTex() {
  return canvasTex(256, 512, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = '#3b6f9a';
    g.fillRect(42, 108, 172, 134);
    g.strokeStyle = '#4a98c0';
    g.lineWidth = 3;
    g.strokeRect(84, 280, 88, 36);
    g.fillStyle = '#2f9a52';
    g.fillRect(200, 362, 10, 12);
  });
}
/** Machine sides and top (128 x 256): brushed stainless with a seam and vents. */
function machineSideTex() {
  return canvasTex(128, 256, (g) => {
    brushed(g, 0, 0, 128, 256, 168, 31);
    g.fillStyle = 'rgba(50,54,58,0.55)';
    g.fillRect(0, 60, 128, 2);
    for (let i = 0; i < 8; i++) g.fillRect(30, 200 + i * 6, 68, 2);
  });
}

/**
 * Cabinet geometry for width `w` (along the line, x), 1.5 m long (z), CAB_H tall: flat top over the
 * middle, sloped down to END_H at both ends. UVs: the sides on the texture's left 3/4, the strip
 * round it on the right 1/4.
 */
function cabinetGeometry(w: number, L: number) {
  const h = L / 2;
  // profile in (z, y), counter-clockwise seen from +x
  const prof: [number, number][] = [[-h, 0], [h, 0], [h, END_H], [SLOPE_V, CAB_H], [-SLOPE_V, CAB_H], [-h, END_H]];
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [];
  const su = (z: number) => ((z + h) / L) * 0.75, sv = (y: number) => y / CAB_H;
  for (const sx of [-1, 1]) {
    const x = (sx * w) / 2;
    // fan from vertex 0
    for (let i = 1; i < prof.length - 1; i++) {
      // (the profile runs counter-clockwise in (z, y), which is clockwise seen from +x)
      const tri = sx > 0 ? [prof[0], prof[i + 1], prof[i]] : [prof[0], prof[i], prof[i + 1]];
      for (const [z, y] of tri) {
        pos.push(x, y, z);
        nrm.push(sx, 0, 0);
        // (the -x side mirrored so the housing reads the same from both lanes)
        uv.push(sx > 0 ? su(z) : 0.75 - su(z), sv(y));
      }
    }
  }
  // strip round the profile (skip the bottom edge)
  let per = 0;
  const lens = prof.map((p, i) => {
    const q = prof[(i + 1) % prof.length];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = lens.reduce((a, b) => a + b, 0) - lens[0];
  for (let i = 1; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    const ez = b[0] - a[0], ey = b[1] - a[1];
    const ln = Math.hypot(ez, ey);
    // outward normal of a CCW profile in (z, y): (ey, -ez)
    const nz = ey / ln, ny = -ez / ln;
    const v0 = per / total, v1 = (per + lens[i]) / total;
    per += lens[i];
    const quad: [number, number, number, number][] = [
      [-w / 2, a[1], a[0], v0], [w / 2, a[1], a[0], v0], [w / 2, b[1], b[0], v1],
      [-w / 2, a[1], a[0], v0], [w / 2, b[1], b[0], v1], [-w / 2, b[1], b[0], v1],
    ];
    for (const [x, y, z, v] of quad) {
      pos.push(x, y, z);
      nrm.push(0, ny, nz);
      uv.push(0.75 + ((x + w / 2) / w) * 0.25, 1 - v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A lane as the logic sees it, with what the view needs to swing its leaves. */
export interface LaneView {
  /** Core lane index. */
  lane: number;
  /** Instance indices of its two leaves, their hinge frames. */
  leaves: { mesh: THREE.InstancedMesh; i: number; hx: number; hz: number; y: number; yaw: number; len: number; side: number }[];
  /** End-face indicators of the cabinet on each walker's right (entering each way): arrow and X instances, and whether that way is allowed. */
  ind: { pair: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }[]; ok: boolean }[];
  /** Ways it may be walked (laneDirs). */
  dirs: number;
  open: number;
  shownOpen: number;
  x: boolean;
}

export interface FareGatesView {
  lanes: Map<number, LaneView>;
  /** Swing lane i's leaves to `open` (0 shut .. 1 open); show the red X on it or not. */
  set(lane: number, open: number, x: boolean): void;
}

/** A bank of card machines (F_MACHINES): centre, floor, yaw (its front faces local +z), how many. */
export interface MachineBank {
  x: number;
  y: number;
  z: number;
  yaw: number;
  n: number;
}

interface HallRef {
  group: THREE.Group;
  cx: number;
  cz: number;
  color: string;
}

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const compose = (x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, out = M4) => out.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(sx, sy, sz));
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** Light the green arrow (true) or the red X of an end face. */
function showInd(pair: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }[], arrow: boolean) {
  const [a, c] = pair;
  a.mesh.setMatrixAt(a.i, arrow ? a.m : ZERO);
  c.mesh.setMatrixAt(c.i, arrow ? ZERO : c.m);
  a.mesh.instanceMatrix.needsUpdate = c.mesh.instanceMatrix.needsUpdate = true;
}

/**
 * Build the gates of every hall (a generator for the station's sliced build: it yields when
 * `late()` says the slice is over). Pieces go to the hall whose platform is nearest.
 */
export function* buildFareGates(pieces: GatePiece[], machines: MachineBank[], halls: HallRef[], late: () => boolean, out: { view: FareGatesView | null }): Generator<void, void, void> {
  const view: FareGatesView = {
    lanes: new Map(),
    set(lane, open, x) {
      const L = this.lanes.get(lane);
      if (!L) return;
      if (Math.abs(L.shownOpen - open) > 0.002) {
        L.shownOpen = open;
        // ease in-out swing, 88 degrees open, towards the way through
        const a = (open * open * (3 - 2 * open)) * 1.54;
        for (const f of L.leaves) {
          compose(f.hx, f.y, f.hz, f.yaw + f.side * a, f.len, FLAP_TOP - FLAP_LOW, 1);
          f.mesh.setMatrixAt(f.i, M4);
          f.mesh.instanceMatrix.needsUpdate = true;
        }
      }
      if (L.x !== x) {
        L.x = x;
        for (const { pair, ok } of L.ind) showInd(pair, !x && ok);
      }
    },
  };
  out.view = view;
  if (!pieces.length || !halls.length) return;
  const hallOf = (x: number, z: number) => {
    let best = 0, bd = Infinity;
    halls.forEach((h, i) => {
      const d = Math.hypot(h.cx - x, h.cz - z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };
  const byHall = new Map<number, GatePiece[]>();
  for (const p of pieces) {
    const best = hallOf(p.x, p.z);
    const l = byHall.get(best);
    if (l) l.push(p);
    else byHall.set(best, [p]);
  }
  const machByHall = new Map<number, MachineBank[]>();
  for (const m of machines) {
    const h = hallOf(m.x, m.z);
    const l = machByHall.get(h);
    if (l) l.push(m);
    else machByHall.set(h, [m]);
  }
  // shared textures and materials (one cabinet material per line colour)
  const cabMats = new Map<string, THREE.MeshStandardMaterial>();
  const cabMat = (c: string) => {
    let m = cabMats.get(c);
    if (!m) cabMats.set(c, (m = new THREE.MeshStandardMaterial({ map: cabinetTex(c), roughness: 0.32, metalness: 0.7 })));
    return m;
  };
  if (late()) yield;
  const readerMat = new THREE.MeshStandardMaterial({ map: readerTex(), emissiveMap: readerGlow(), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1 });
  const indTex = indicatorTex();
  const arrowTex = indTex.clone();
  arrowTex.repeat.set(1, 0.5);
  arrowTex.offset.set(0, 0.5);
  arrowTex.needsUpdate = true;
  const xTex = indTex.clone();
  xTex.repeat.set(1, 0.5);
  xTex.offset.set(0, 0);
  xTex.needsUpdate = true;
  const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, toneMapped: false });
  const xMat = new THREE.MeshBasicMaterial({ map: xTex, toneMapped: false });
  const flapMat = new THREE.MeshStandardMaterial({ map: flapTex(), transparent: true, roughness: 0.15, metalness: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const glassMat = new THREE.MeshStandardMaterial({ map: fenceGlassTex(), transparent: true, roughness: 0.1, metalness: 0.0, side: THREE.DoubleSide, depthWrite: false });
  const railMat = new THREE.MeshStandardMaterial({ map: railTex(), roughness: 0.25, metalness: 0.8 });
  const numMat = new THREE.MeshStandardMaterial({ map: numberTex(), roughness: 0.5 });
  const machSide = new THREE.MeshStandardMaterial({ map: machineSideTex(), roughness: 0.35, metalness: 0.6 });
  const machFronts = new Map<string, THREE.MeshStandardMaterial>();
  const machFront = (c: string) => {
    let m = machFronts.get(c);
    if (!m) machFronts.set(c, (m = new THREE.MeshStandardMaterial({ map: machineFrontTex(c), emissiveMap: machineGlowTex(), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.3 })));
    return m;
  };
  const machG = new THREE.BoxGeometry(1, 1, 1);
  if (late()) yield;
  // unit geometries
  const plate = new THREE.BoxGeometry(1, 1, 1);
  const leafG = new THREE.BoxGeometry(1, 1, 0.016).translate(0.5, 0.5, 0);
  const faceG = new THREE.PlaneGeometry(1, 1);
  const cabGeoms = new Map<number, THREE.BufferGeometry>();
  const cabGeo = (w: number, L: number) => {
    const k = Math.round(w * 1000) * 10000 + Math.round(L * 1000);
    let g = cabGeoms.get(k);
    if (!g) cabGeoms.set(k, (g = cabinetGeometry(w, L)));
    return g;
  };

  for (const [hi, list] of byHall) {
    if (late()) yield;
    const hall = halls[hi];
    const cabs = list.filter((p) => p.kind === GP_CABINET);
    const lanes = list.filter((p) => p.kind === GP_LANE || p.kind === GP_WIDE);
    const fences = list.filter((p) => p.kind === GP_FENCE && p.w > 0.05);
    if (!cabs.length) continue;
    const L = cabs[0].l;
    // the readers sit on the slopes, tilted to face the walker coming in
    const halfL = L / 2;
    const slopeA = Math.atan2(CAB_H - END_H, halfL - SLOPE_V);
    // Cabinets
    const cab = new THREE.InstancedMesh(cabGeo(cabs[0].w, L), cabMat(hall.color), cabs.length);
    cabs.forEach((c, i) => cab.setMatrixAt(i, compose(c.x, c.y, c.z, c.yaw, 1, 1, 1)));
    // Readers: one on each sloped end of each cabinet
    const rd = new THREE.InstancedMesh(plate, readerMat, cabs.length * 2);
    // End-face indicators (arrow shown, X hidden)
    const ar = new THREE.InstancedMesh(faceG, arrowMat, cabs.length * 2);
    const xx = new THREE.InstancedMesh(faceG, xMat, cabs.length * 2);
    const plates: THREE.BufferGeometry[] = [];
    const indAt: { key: string; arrow: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }; cross: { mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 } }[] = [];
    cabs.forEach((c, i) => {
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
      for (const e of [-1, 1]) {
        const k = i * 2 + (e > 0 ? 1 : 0);
        // reader: centred on the slope, tilted
        const vz = e * (SLOPE_V + (halfL - SLOPE_V) * 0.5);
        const yy = c.y + (CAB_H + END_H) / 2 + 0.008;
        const m = new THREE.Matrix4().compose(
          V.set(c.x + sn * vz, yy, c.z + cs * vz),
          Q.setFromEuler(new THREE.Euler(e * slopeA, c.yaw, 0, 'YXZ')),
          S.set(c.w * 0.82, 0.012, 0.2),
        );
        rd.setMatrixAt(k, m);
        // indicator on the end face, facing out
        const fz = e * (halfL + 0.004);
        const fm = new THREE.Matrix4().compose(V.set(c.x + sn * fz, c.y + 0.62, c.z + cs * fz), Q.setFromAxisAngle(UP, c.yaw + (e > 0 ? 0 : Math.PI)), S.set(c.w * 0.7, 0.2, 1));
        // (dark until a lane claims this end: the bank's outer ends show nothing)
        ar.setMatrixAt(k, ZERO);
        xx.setMatrixAt(k, ZERO);
        // the gate's number plate under it (its place along the line)
        const pz = e * (halfL + 0.005);
        const nm = (c.k + 1) % 40;
        const u0 = (nm % 10) / 10, v0 = Math.floor(nm / 10) / 4;
        const g = new THREE.PlaneGeometry(0.11, 0.055);
        const uv = g.getAttribute('uv') as THREE.BufferAttribute;
        for (let q = 0; q < uv.count; q++) uv.setXY(q, u0 + uv.getX(q) * 0.1, 1 - v0 - 0.25 + uv.getY(q) * 0.25);
        g.rotateY(c.yaw + (e > 0 ? 0 : Math.PI)).translate(c.x + sn * pz - cs * e * 0.06, c.y + 0.3, c.z + cs * pz + sn * e * 0.06);
        plates.push(g);
        indAt.push({ key: `${i},${e}`, arrow: { mesh: ar, i: k, m: fm.clone() }, cross: { mesh: xx, i: k, m: fm.clone() } });
      }
    });
    // Flap leaves: two per lane, hinged at the cabinet faces
    const lf = new THREE.InstancedMesh(leafG, flapMat, lanes.length * 2);
    lf.renderOrder = 3;
    lanes.forEach((ln, j) => {
      const cs = Math.cos(ln.yaw), sn = Math.sin(ln.yaw);
      const ax = [cs, -sn];
      const leaves: LaneView['leaves'] = [];
      for (const s of [-1, 1]) {
        // hinge on the cabinet face at u = s * w/2; the leaf reaches to the middle (local +x of
        // the leaf points from the hinge to the lane's middle: yaw + (s > 0 ? PI : 0))
        const hx = ln.x + ax[0] * s * (ln.w / 2), hz = ln.z + ax[1] * s * (ln.w / 2);
        const yaw = ln.yaw + (s > 0 ? Math.PI : 0);
        const len = ln.w / 2 - 0.012;
        const f = { mesh: lf, i: j * 2 + (s > 0 ? 1 : 0), hx, hz, y: ln.y + FLAP_LOW, yaw, len, side: s * ln.paid };
        lf.setMatrixAt(f.i, compose(hx, f.y, hz, yaw + (FLAPS_IDLE_OPEN ? f.side * 1.54 : 0), len, FLAP_TOP - FLAP_LOW, 1));
        leaves.push(f);
      }
      // the indicator of the cabinet on the right of a walker going each way: entering along
      // +z (local) the right is -u; along -z, +u
      const ci = (u: number) => {
        let best = -1, bd = Infinity;
        cabs.forEach((c, i) => {
          const d = Math.hypot(c.x - (ln.x + ax[0] * u), c.z - (ln.z + ax[1] * u));
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        return best;
      };
      const off = ln.w / 2 + cabs[0].w / 2;
      const ind: LaneView['ind'] = [];
      const dirs = ln.transfer ? 3 : laneDirs(ln.kind, ln.k, ln.n);
      for (const dir of [1, -1]) {
        const i = ci(-dir * off);
        // the end facing a walker coming along dir is the -dir end; going towards the paid side is in
        const a = indAt.find((q) => q.key === `${i},${-dir}`);
        const ok = (dirs & (dir === ln.paid ? 1 : 2)) !== 0;
        if (a) {
          ind.push({ pair: [a.arrow, a.cross], ok });
          showInd([a.arrow, a.cross], ok);
        }
      }
      view.lanes.set(ln.lane, { lane: ln.lane, leaves, ind, dirs, open: FLAPS_IDLE_OPEN ? 1 : 0, shownOpen: FLAPS_IDLE_OPEN ? 1 : 0, x: false });
    });
    // Fence: glass panels, a top rail, posts every 1.2 m
    const gl = new THREE.InstancedMesh(plate, glassMat, Math.max(1, fences.length));
    gl.renderOrder = 3;
    const rl = new THREE.InstancedMesh(plate, railMat, Math.max(1, fences.length));
    let posts = 0;
    for (const f of fences) posts += Math.floor(f.w / 1.2) + 2;
    const ps = new THREE.InstancedMesh(plate, railMat, Math.max(1, posts));
    let pi = 0;
    fences.forEach((f, i) => {
      gl.setMatrixAt(i, compose(f.x, f.y + 0.12 + (FENCE_H - 0.2) / 2, f.z, f.yaw, f.w, FENCE_H - 0.2, 0.012));
      rl.setMatrixAt(i, compose(f.x, f.y + FENCE_H, f.z, f.yaw, f.w, 0.045, 0.045));
      const n = Math.floor(f.w / 1.2) + 2;
      const cs = Math.cos(f.yaw), sn = Math.sin(f.yaw);
      for (let k = 0; k < n; k++) {
        const u = -f.w / 2 + (f.w * k) / (n - 1);
        ps.setMatrixAt(pi++, compose(f.x + cs * u, f.y + FENCE_H / 2, f.z - sn * u, f.yaw, 0.045, FENCE_H, 0.045));
      }
    });
    if (!fences.length) {
      gl.count = 0;
      rl.count = 0;
      ps.count = 0;
    }
    for (const m of [cab, rd, ar, xx, lf, gl, rl, ps]) {
      m.computeBoundingSphere();
      m.name = 'fare gates';
      hall.group.add(m);
    }
    if (plates.length) {
      const pm = new THREE.Mesh(mergeGeometries(plates, false)!, numMat);
      pm.name = 'fare gate numbers';
      pm.matrixAutoUpdate = false;
      hall.group.add(pm);
    }
  }
  // Card machines (1회용 발매·교통카드 충전기): 1.8 m cabinets, 1.0 m wide, 1.1 m apart.
  for (const [hi, list] of machByHall) {
    if (late()) yield;
    const hall = halls[hi];
    const n = list.reduce((a, m) => a + m.n, 0);
    const front = machFront(hall.color);
    const mm = new THREE.InstancedMesh(machG, [machSide, machSide, machSide, machSide, front, machSide], n);
    let k = 0;
    for (const m of list) {
      const cs = Math.cos(m.yaw), sn = Math.sin(m.yaw);
      for (let j = 0; j < m.n; j++) {
        const u = (j - (m.n - 1) / 2) * 1.1;
        mm.setMatrixAt(k++, compose(m.x + cs * u, m.y + 0.9, m.z - sn * u, m.yaw, 1.0, 1.8, 0.7));
      }
    }
    mm.computeBoundingSphere();
    mm.name = 'card machines';
    hall.group.add(mm);
  }
}
