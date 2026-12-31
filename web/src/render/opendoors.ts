// Platform doors of the railway's stations in the open air, by a photograph of 노량진 line 1 (looked at
// only): grey-white frames with a rail across at waist height, a dark rubber round every pane, a
// deep header raked back at its top with the line's stripe along its foot, warning blocks before the
// doors alone, and the yellow queue mark beside them. Depths and heights are read off that one
// picture (the header's foot 2.1 m over the floor, its top 2.85): estimates.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Builder } from './station';
import { face } from './stationsigns';
import { lit, speck, tex } from './surfacetex';

type P2 = [number, number];
const FONT = '"Pretendard", "Malgun Gothic", "Noto Sans KR", sans-serif';
/** Pixels to a metre of the doors' sheet; a leaf's and a fixed panel's width, their height, the middle of the rail. */
const PX = 400, LEAF = 0.84, WIDE = 1.54, HIGH = 2.04, RAIL = 1.02, Y0 = 0.05;

type G = CanvasRenderingContext2D;
const text = (g: G, s: string, x: number, y: number, px: number, col: string, w = 'bold') => {
  g.font = `${w} ${px}px ${FONT}`;
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
};
/** Rubber round the panes and the prints on them; the rest is cut away. Left to right: two leaves, a fixed panel. */
const sheetTex = () => face(1408, 832, (g) => {
  g.clearRect(0, 0, 1408, 832);
  const H = HIGH * PX, rail = H - RAIL * PX;
  const pane = (x: number, w: number, y0: number, y1: number) => {
    g.fillStyle = '#1b1d1f';
    g.fillRect(x + 26, y0, w - 52, y1 - y0);
    g.clearRect(x + 44, y0 + 18, w - 88, y1 - y0 - 36);
  };
  /** The yellow strip along the foot of a pane: a triangle, a red line and a black one. */
  const caution = (x: number, w: number, a: string, b: string) => {
    const y = H - 146;
    g.fillStyle = '#eebd22';
    g.fillRect(x + 44, y, w - 88, 72);
    g.fillStyle = '#1c1c1a';
    g.beginPath();
    g.moveTo(x + 76, y + 14); g.lineTo(x + 100, y + 56); g.lineTo(x + 52, y + 56);
    g.fill();
    text(g, '!', x + 76, y + 42, 30, '#eebd22');
    text(g, a, x + w / 2 + 28, y + 23, 27, '#b3261c');
    text(g, b, x + w / 2 + 28, y + 52, 16, '#24221c');
  };
  /** The railway's mark: a plain word and a ring (no real operator's). */
  const mark = (x: number) => {
    g.strokeStyle = '#2b57a4';
    g.lineWidth = 8;
    g.beginPath(); g.ellipse(x - 52, rail + 72, 20, 14, -0.4, 0, 7); g.stroke();
    text(g, '전철', x + 14, rail + 73, 40, '#2b57a4');
  };
  const leaf = LEAF * PX, wide = WIDE * PX;
  for (const [x, w] of [[0, leaf], [leaf, leaf], [leaf * 2, wide]]) { pane(x, w, 26, rail - 12); pane(x, w, rail + 12, H - 54); }
  mark(leaf / 2);
  mark(leaf * 1.5);
  // the wheelchair place, on the first leaf
  g.fillStyle = '#1d62a8';
  g.beginPath(); g.roundRect(leaf / 2 - 58, rail + 106, 116, 130, 14); g.fill();
  g.strokeStyle = g.fillStyle = '#f4f7f8';
  g.lineWidth = 9;
  g.beginPath(); g.arc(leaf / 2 - 12, rail + 130, 9, 0, 7); g.fill();
  g.beginPath(); g.moveTo(leaf / 2 - 12, rail + 142); g.lineTo(leaf / 2 - 8, rail + 180); g.lineTo(leaf / 2 + 22, rail + 180); g.lineTo(leaf / 2 + 34, rail + 210); g.stroke();
  g.beginPath(); g.arc(leaf / 2 - 6, rail + 188, 30, 0.35, 3.9); g.stroke();
  caution(0, leaf, '발빠짐 주의', '열차와 타는 곳 사이가 넓습니다');
  caution(leaf, leaf, '기대지 마세요', '문이 열릴 때 위험합니다');
  g.fillStyle = '#5b5f62';
  g.fillRect(56, rail - 74, 84, 40);
  text(g, '약냉방차', 98, rail - 54, 19, '#f1f2f0');
  // the way out in an emergency: a red band across the lower pane, a notice on the upper
  const x = leaf * 2;
  g.fillStyle = '#b23a35';
  g.fillRect(x + 44, rail + 44, wide - 88, 34);
  text(g, '비상문   EMERGENCY EXIT DOOR   非常門', x + wide / 2, rail + 62, 22, '#f6efec');
  g.fillStyle = '#f3efe4';
  g.fillRect(x + wide - 178, rail - 190, 118, 138);
  g.fillStyle = '#b23a35';
  g.fillRect(x + wide - 178, rail - 190, 118, 46);
  text(g, '비상문', x + wide - 119, rail - 167, 27, '#fff');
  for (let i = 0; i < 4; i++) { g.fillStyle = '#5a5750'; g.fillRect(x + wide - 166, rail - 130 + i * 18, 94 - (i % 2) * 22, 6); }
});
/** The queue mark on the floor, 1.9 x 0.95 m: a spine along the doors (up), three arms with arrows to them. */
const queueTex = () => face(1024, 512, (g) => {
  g.clearRect(0, 0, 1024, 512);
  g.fillStyle = '#c8b25c';
  g.fillRect(4, 4, 1016, 118);
  for (const x of [4, 452, 900]) g.fillRect(x, 4, 120, 504);
  text(g, '안전을 위해 두 줄로 대기해 주세요', 512, 66, 52, '#46433a');
  g.strokeStyle = '#a63a34';
  g.lineWidth = 13;
  for (const x of [64, 512, 960]) for (let y = 170; y < 500; y += 66) { g.beginPath(); g.moveTo(x - 26, y + 22); g.lineTo(x, y); g.lineTo(x + 26, y + 22); g.stroke(); }
  // trodden thin
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${(i % 5) / 9})`; g.fillRect((i * 397) % 1024, (i * 211) % 512, 2 + (i % 4), 1 + (i % 3)); }
});

/** What is stuck on and set into the doors, 1 x 1 m a sheet of 512: small pictures on a paper (left), a hatch's outline with its lock (right top), dark seam (right foot). */
const thingsTex = () => face(512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = '#efefea';
  g.fillRect(4, 4, 248, 400);
  for (let i = 0; i < 9; i++) {
    const x = 14 + (i % 3) * 78, y = 44 + Math.floor(i / 3) * 122;
    g.fillStyle = ['#56616a', '#8b7f70', '#46554d', '#6f6a76', '#93968f'][(i * 2) % 5];
    g.fillRect(x, y, 70, 66);
    g.fillStyle = 'rgba(236,230,214,0.6)';
    g.beginPath(); g.moveTo(x, y + 66); g.lineTo(x + 20 + (i * 13) % 30, y + 24); g.lineTo(x + 70, y + 66); g.fill();
    g.fillStyle = '#b53a30';
    if (i % 3 === 0) g.fillRect(x, y - 16, 30, 10);
    g.fillStyle = '#5c5e5c';
    g.fillRect(x, y + 74, 62 - (i * 11) % 24, 4); g.fillRect(x, y + 84, 40 + (i * 7) % 20, 4);
  }
  text(g, '승강장 안전문 이용 안내', 126, 20, 19, '#2b4c78');
  // the hatch
  g.strokeStyle = '#6d7173';
  g.lineWidth = 3;
  g.strokeRect(264, 8, 240, 88);
  g.fillStyle = '#4b4f51';
  for (const x of [280, 488]) { g.beginPath(); g.arc(x, 52, 6, 0, 7); g.fill(); }
  // handle: a dark groove in a bright plate
  g.fillStyle = '#d5d8d7'; g.fillRect(264, 120, 40, 200);
  g.fillStyle = '#35393b'; g.fillRect(276, 136, 16, 168);
  g.fillStyle = '#8f9495'; g.fillRect(320, 120, 60, 60);
  g.fillStyle = '#2c2f31'; g.beginPath(); g.arc(350, 146, 10, 0, 7); g.fill(); g.fillRect(346, 146, 8, 24);
  // seam; scuffed plate along the foot
  g.fillStyle = '#54585a'; g.fillRect(264, 420, 240, 20);
  g.fillStyle = '#c9cccb'; g.fillRect(4, 456, 500, 52);
  g.fillStyle = 'rgba(66,70,72,0.6)';
  for (let i = 0; i < 60; i++) g.fillRect(4 + (i * 83) % 460, 458 + (i * 29) % 46, 12 + (i * 7) % 30, 1 + (i % 2));
});
export const thingsSheet = () => cut(thingsTex(), 0.5);
/** The station's plate on the header: neighbours small on either side, the name with its number, an arrow the way of the run. */
export const railHead = (b: { name: string; en: string; color: string; no?: string; badge: string }, n: { to: string; toEn: string; from: string; fromEn: string }, right: boolean) => face(1536, 192, (g, w, h) => {
  g.fillStyle = '#a7abad';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(0, 0, w, 3);
  const ring = (x: number, r: number, s: string) => { g.fillStyle = b.color; g.beginPath(); g.arc(x, h / 2 - 8, r, 0, 7); g.fill(); text(g, s, x, h / 2 - 6, r * 0.95, '#f2f4f4'); };
  ring(w * 0.4, 42, String(b.no || b.badge));
  text(g, b.name, w * 0.53, h * 0.38, 82, '#26292b');
  text(g, b.en, w * 0.53, h * 0.78, 30, '#34383a', '500');
  const side = (x: number, s: string, en: string) => { if (!s) return; ring(x - 88, 20, ''); text(g, s, x, h * 0.42, 50, '#4a4e50'); text(g, en, x, h * 0.74, 22, '#55595b', '500'); };
  side(w * 0.2, right ? n.from : n.to, right ? n.fromEn : n.toEn);
  side(w * 0.78, right ? n.to : n.from, right ? n.toEn : n.fromEn);
  const x = right ? w * 0.92 : w * 0.06, e = right ? 1 : -1;
  g.strokeStyle = '#3a3e40'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(x - 32 * e, h * 0.42); g.lineTo(x + 30 * e, h * 0.42); g.moveTo(x + 6 * e, h * 0.26); g.lineTo(x + 30 * e, h * 0.42); g.lineTo(x + 6 * e, h * 0.58); g.stroke();
});

export interface OpenDoors {
  things: Builder;
  frame: Builder; sheet: Builder; queue: Builder; head: Builder; stripe: Builder; glass: Builder; tactile: Builder;
}
const cut = (t: THREE.Texture, rough: number) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.05, 0.05, 0.05), roughness: rough, alphaTest: 0.5 });
export const doorSheet = () => cut(sheetTex(), 0.35);
export const queueSheet = () => cut(queueTex(), 0.75);

/** The two sliding leaves as the trains move them (subwaytrain.ts `Trains.rail`): z along the platform, y about 1.07 m over the floor; groups frame, sheet. */
let made: { geo: [THREE.BufferGeometry, THREE.BufferGeometry]; mats: THREE.Material[] } | null = null;
export function leaves() {
  if (made) return made;
  const W = 0.9, one = (u0: number) => {
    const box = (z: number, y: number, w: number, h: number) => new THREE.BoxGeometry(0.05, h, w).translate(0, y - 1.07, z);
    const frame = [...[-1, 1].map((o) => box(o * (W / 2 - 0.035), Y0 + HIGH / 2, 0.07, HIGH)), ...[[0.115, 0.13], [Y0 + RAIL, 0.07], [HIGH + 0.02, 0.07]].map(([y, h]) => box(0, y, W - 0.13, h))];
    const l = (u0 * PX) / 1408, r = ((u0 + LEAF) * PX) / 1408, lo = 1 - (HIGH * PX) / 832;
    const print = [1, -1].map((e) => {
      const g = new THREE.PlaneGeometry(W, HIGH).rotateY((e * Math.PI) / 2).translate(e * 0.026, Y0 + HIGH / 2 - 1.07, 0), t = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < t.count; i++) t.setXY(i, l + (r - l) * t.getX(i), lo + (1 - lo) * t.getY(i));
      return g;
    });
    return mergeGeometries([mergeGeometries(frame)!, mergeGeometries(print)!], true)!;
  };
  const paint = tex(128, 128, 1311, (g, r) => { g.fillStyle = '#bfc2c1'; g.fillRect(0, 0, 128, 128); speck(g, r, 128, 128, 160, 'rgba(60,62,62,0.1)', 'rgba(255,255,255,0.16)'); });
  return (made = { geo: [one(0), one(LEAF)], mats: [lit(paint, 0.1, { roughness: 0.38, metalness: 0.1 }), doorSheet()] });
}

/** Where the header's face stands towards the platform, and the middle of its printed plate. */
export const HEAD_FACE = 0.176, HEAD_Y = 2.47;
/** Section of the header: metres towards the platform, height over the floor. */
const HEAD: P2[] = [[-0.14, 2.1], [0.12, 2.1], [0.17, 2.2], [0.17, 2.26], [0.17, 2.66], [0.02, 2.86], [-0.14, 2.86]];

/**
 * One module of the doors, 5 m: `m(s, d)` is the place `s` along it from its middle and `d` towards the
 * platform, `at(d, k)` the mitred corner of module k; `yaw` along it, `inYaw` facing the platform.
 */
export function openDoors(B: OpenDoors, k: number, y: number, m: (s: number, d?: number) => P2, at: (d: number, k: number) => P2, yaw: number, inYaw: number) {
  const box = (b: Builder, s: number, d: number, cy: number, w: number, h: number, t: number) => { const q = m(s, d); b.box(q[0], y + cy, q[1], yaw, t, h, w, 1); };
  const sheet = (s: number, w: number, u0: number, back: boolean) => {
    const d = back ? -0.024 : 0.024, e = back ? 1 : -1, a = m(s - (e * w) / 2, d), b = m(s + (e * w) / 2, d), l = (u0 * PX) / 1408, r = ((u0 + w) * PX) / 1408, lo = 1 - (HIGH * PX) / 832;
    // (from the reader's left to his right: on the platform's side the module runs from his right to his left)
    B.sheet.quad([a[0], y + Y0, a[1]], [b[0], y + Y0, b[1]], [b[0], y + Y0 + HIGH, b[1]], [a[0], y + Y0 + HIGH, a[1]], [l, lo], [r, lo], [r, 1], [l, 1]);
  };
  // (the leaves are the trains': `leaves` below; here only their panes, which can be broken)
  for (const e of [-1, 1]) box(B.glass, e * 0.44, 0, Y0 + HIGH / 2, LEAF, HIGH, 0.03);
  for (const [s, w, u] of [[-1.67, WIDE, LEAF * 2], [1.67, WIDE, LEAF * 2]]) {
    box(B.glass, s, 0, Y0 + HIGH / 2, w, HIGH, 0.03);
    for (const o of [-1, 1]) box(B.frame, s + o * (w / 2 - 0.035), 0, Y0 + HIGH / 2, 0.07, HIGH, 0.05);
    for (const [cy, h] of [[0.115, 0.13], [Y0 + RAIL, 0.07], [HIGH + 0.02, 0.07]]) box(B.frame, s, 0, cy, w - 0.13, h, 0.05);
    sheet(s, w, u, false);
    sheet(s, w, u, true);
  }
  for (const e of [-1, 1]) box(B.frame, e * 0.9, 0.02, 1.05, 0.06, 2.1, 0.13);
  { const q = at(0.02, k); B.frame.box(q[0], y + 1.05, q[1], yaw, 0.2, 2.1, 0.14, 1); }
  // the header, its pieces meeting in the mitre
  const L = Math.hypot(at(0, k + 1)[0] - at(0, k)[0], at(0, k + 1)[1] - at(0, k)[1]);
  for (let i = 0, v = 0; i < HEAD.length; i++) {
    const p = HEAD[i], q = HEAD[(i + 1) % HEAD.length], h = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [a, b, c, d] = [at(p[0], k + 1), at(p[0], k), at(q[0], k), at(q[0], k + 1)];
    (i === 2 ? B.stripe : B.head).quad([a[0], y + p[1], a[1]], [b[0], y + p[1], b[1]], [c[0], y + q[1], c[1]], [d[0], y + q[1], d[1]], [k * L + L, v], [k * L, v], [k * L, v + h], [k * L + L, v + h]);
    v += h;
  }
  // seams of the header, its hatches; plates, handles and locks on the doors; what is posted behind the glass
  const thing = (s: number, cy: number, d: number, w: number, h: number, u0: number, v0: number, u1: number, v1: number) => {
    const a = m(s + w / 2, d), b = m(s - w / 2, d), U = [u0 / 512, 1 - v1 / 512, u1 / 512, 1 - v0 / 512];
    B.things.quad([a[0], y + cy - h / 2, a[1]], [b[0], y + cy - h / 2, b[1]], [b[0], y + cy + h / 2, b[1]], [a[0], y + cy + h / 2, a[1]], [U[0], U[1]], [U[2], U[1]], [U[2], U[3]], [U[0], U[3]]);
  };
  for (const s of [-2.49, 0.02]) thing(s, 2.46, 0.173, 0.014, 0.4, 270, 422, 276, 438);
  if (k % 2 === 0) thing(-1.3, 2.47, 0.173, 1.3, 0.3, 262, 6, 506, 98);
  thing(1.35, 2.47, 0.173, 0.1, 0.1, 320, 120, 380, 180);
  for (const s of [-0.9, 0.9]) thing(s, 1.12, 0.088, 0.04, 0.3, 264, 120, 304, 320);
  for (const s of [-1.67, 1.67]) { thing(s, 0.115, 0.027, 1.5, 0.11, 4, 456, 504, 508); thing(s + 0.68, Y0 + RAIL, 0.027, 0.06, 0.06, 320, 120, 380, 180); }
  for (const s of [-0.45, 0.45]) thing(s, 0.012, 0.03, 0.86, 0.024, 270, 422, 500, 438);
  if (k % 3 === 1) thing(1.8, 1.56, 0.02, 0.44, 0.7, 4, 4, 252, 404);
  // blocks before the doors, the queue mark beside them (read by one who faces the doors)
  const flat = (b: Builder, s0: number, s1: number, d0: number, d1: number, h: number, u: number, v: number) => {
    const C = [m(s1, d1), m(s0, d1), m(s0, d0), m(s1, d0)].map((q) => [q[0], y + h, q[1]]);
    b.quad(C[0], C[1], C[2], C[3], [0, 0], [u, 0], [u, v], [0, v]);
  };
  flat(B.tactile, -0.9, 0.9, 0.36, 0.66, 0.009, 3, 0.5);
  flat(B.queue, 0.25, 2.15, 0.8, 1.75, 0.012, 1, 1);
}
