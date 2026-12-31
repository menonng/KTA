// The small things that fill a real station, by what its photographs show (당산 above all: an inventory
// line by line in the work notes): stickers and posters on the screen doors, cameras, loudspeakers,
// smoke heads and grilles under the ceilings, the big way signs wrapped round the columns, green
// escape lamps low on them, extinguishers at their feet, marks on the floor, and on platforms in the
// open the band with the station's name along the windows, cable trays, floodlights.
// Places are a rule, not a survey. Everything is drawn into the station's own meshes: one sheet more.
import * as THREE from 'three';
import type { Builder } from './station';
import { paintPartsOrQueue } from './paintlater';

type P2 = [number, number];
type G = CanvasRenderingContext2D;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
/** One sheet, 8 x 4 cells of 256: [u0, v0, u1, v1] and the size it is stuck on at, m. */
const cell = (x: number, y: number, w: number, h: number, W: number, H: number) => [x / 8, 1 - (y + h) / 4, (x + w) / 8, 1 - y / 4, W, H] as const;
export const CLUTTER = {
  gap: cell(0, 0, 2, 1, 0.66, 0.33),
  wheel: cell(2, 0, 1, 1, 0.5, 0.5),
  lean: cell(3, 0, 2, 1, 0.5, 0.25),
  doorNo: cell(5, 0, 1, 1, 0.16, 0.16),
  escape: cell(6, 0, 1, 1, 0.24, 0.24),
  phone: cell(7, 0, 1, 1, 0.22, 0.22),
  evac: cell(0, 1, 2, 2, 0.84, 0.84),
  notice: cell(2, 1, 1, 2, 0.42, 0.84),
  poem: cell(3, 1, 1, 2, 0.6, 1.2),
  step: cell(4, 1, 2, 1, 0.8, 0.4),
  arrow: cell(6, 1, 1, 1, 0.32, 0.32),
  queue: cell(7, 1, 1, 2, 0.42, 0.84),
  led: cell(4, 2, 2, 0.5, 1.0, 0.25),
  extinguisher: cell(6, 2, 1, 1, 0.26, 0.26),
  strip: cell(0, 3, 8, 0.25, 6.4, 0.2),
  keep: cell(4, 2.5, 2, 0.5, 0.72, 0.18),
} as const;
export type Sticker = keyof typeof CLUTTER;

const word = (g: G, s: string, x: number, y: number, px: number, col: string, max?: number, align: CanvasTextAlign = 'center') => {
  g.font = `bold ${px}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(s, x, y, max);
};
const tri = (g: G, x: number, y: number, s: number, col: string, ink: string) => {
  g.fillStyle = col;
  g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); g.fill();
  word(g, '!', x, y + s * 0.2, s * 1.2, ink);
};
let sheet: THREE.CanvasTexture | null = null;
function clutterTex(): THREE.Texture {
  if (sheet) return sheet;
  const c = document.createElement('canvas'), t = (sheet = new THREE.CanvasTexture(c));
  c.width = 2048;
  c.height = 1024;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.shared = true;
  const at = (x: number, y: number, f: (g: G) => void) => (g: G) => { g.save(); g.translate(x * 256, y * 256); f(g); g.restore(); };
  paintPartsOrQueue(t, [
    at(0, 0, (g) => { g.fillStyle = '#26282b'; g.fillRect(0, 0, 512, 256); tri(g, 92, 128, 62, '#f2c21a', '#1b1c1d'); word(g, '발빠짐 주의!', 326, 96, 62, '#f2c21a', 330); word(g, '열차와 승강장 사이가 넓습니다', 326, 162, 25, '#fff', 330); word(g, 'Mind the gap', 326, 202, 28, '#d8d8d4', 330); }),
    at(2, 0, (g) => {
      g.fillStyle = '#1f6fb4'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 17; g.lineCap = 'round';
      g.beginPath(); g.arc(112, 44, 19, 0, 7); g.fill();
      g.beginPath(); g.moveTo(112, 74); g.lineTo(118, 142); g.lineTo(168, 142); g.lineTo(194, 206); g.stroke();
      g.beginPath(); g.moveTo(116, 104); g.lineTo(160, 104); g.stroke();
      g.beginPath(); g.arc(112, 166, 56, 0.35, 4.1); g.stroke();
    }),
    at(3, 0, (g) => { g.fillStyle = '#efc62b'; g.fillRect(0, 0, 512, 256); word(g, '기대지 마십시오', 256, 92, 68, '#1c1d1e', 470); word(g, 'Do not lean on the door', 256, 176, 36, '#1c1d1e', 470); }),
    at(5, 0, (g) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#34383b'; g.fillRect(0, 0, 256, 72); word(g, '비상문', 128, 38, 48, '#fff'); word(g, '밀어서', 128, 122, 56, '#34383b'); word(g, '여십시오', 128, 194, 56, '#34383b', 236); }),
    at(6, 0, (g) => {
      g.fillStyle = '#f4f7f4'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#0f8f57'; g.fillRect(14, 60, 228, 136);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(222, 128); g.lineTo(168, 82); g.lineTo(168, 110); g.lineTo(118, 110); g.lineTo(118, 146); g.lineTo(168, 146); g.lineTo(168, 174); g.fill();
      g.beginPath(); g.arc(76, 88, 12, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 13; g.beginPath(); g.moveTo(72, 106); g.lineTo(62, 140); g.lineTo(84, 154); g.lineTo(78, 182); g.moveTo(62, 140); g.lineTo(42, 170); g.moveTo(68, 114); g.lineTo(96, 126); g.stroke();
    }),
    at(7, 0, (g) => { g.fillStyle = '#c4322b'; g.fillRect(0, 0, 256, 256); word(g, '비상전화', 128, 60, 56, '#fff', 230); g.fillStyle = '#fff'; g.fillRect(52, 104, 152, 120); g.fillStyle = '#30343a'; g.fillRect(72, 122, 40, 84); for (let k = 0; k < 9; k++) g.fillRect(126 + (k % 3) * 22, 126 + Math.floor(k / 3) * 26, 15, 18); }),
    // the plan to get out by
    at(0, 1, (g) => {
      g.fillStyle = '#f5f5f0'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#0f7f4e'; g.fillRect(0, 0, 512, 72); word(g, '비상 대피 안내도', 256, 38, 44, '#fff');
      g.strokeStyle = '#565c60'; g.lineWidth = 5; g.fillStyle = '#e2e4dc';
      for (const [x, y, w, h] of [[40, 110, 432, 84], [80, 240, 352, 70]]) { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); }
      g.fillStyle = '#b9c4cc'; for (let k = 0; k < 6; k++) g.fillRect(62 + k * 68, 130, 34, 44);
      g.strokeStyle = '#d5402f'; g.lineWidth = 8; g.setLineDash([18, 10]); g.beginPath(); g.moveTo(250, 160); g.lineTo(250, 275); g.lineTo(120, 275); g.lineTo(120, 225); g.moveTo(250, 275); g.lineTo(400, 275); g.lineTo(400, 225); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#d5402f'; g.beginPath(); g.arc(250, 160, 13, 0, 7); g.fill();
      ['불이 나면 비상벨을 누르고 119에 알립니다', '젖은 천으로 코와 입을 막고 몸을 낮춥니다', '유도등을 따라 밖으로 나갑니다', '승강기를 타지 않습니다'].forEach((s, k) => word(g, `${k + 1}. ${s}`, 36, 350 + k * 40, 24, '#24282b', 446, 'left'));
    }),
    at(2, 1, (g) => {
      g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#b9322d'; g.fillRect(0, 0, 256, 92); word(g, '열차 이용 안내', 128, 48, 36, '#fff', 236);
      ['내리는 분이', '먼저입니다', '', '짐은 앞으로', '메어 주십시오', '', '통화는', '작은 소리로'].forEach((s, k) => word(g, s, 128, 136 + k * 36, 30, '#2a2d30', 230));
      g.fillStyle = '#e7ddc0'; g.fillRect(24, 430, 208, 58); word(g, '고객센터에 문의하십시오', 128, 460, 19, '#5b4a22', 200);
    }),
    // the framed verse beside a bench
    at(3, 1, (g) => {
      g.fillStyle = '#7a4a26'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#f0e8cf'; g.fillRect(18, 18, 220, 476);
      word(g, '승강장의 글', 128, 56, 24, '#b0432c'); word(g, '다음 열차', 128, 112, 32, '#33291c');
      ['강 건너 불빛이', '창에 하나씩 앉고', '', '늦은 사람들은', '제 이름의 역에', '내린다', '', '남은 자리에', '바람이 앉는다'].forEach((s, k) => word(g, s, 40, 164 + k * 27, 21, '#3f3528', 190, 'left'));
      g.fillStyle = '#b9c79a'; g.beginPath(); g.ellipse(170, 462, 62, 15, 0, 0, 7); g.fill(); g.fillStyle = '#7d9660'; g.beginPath(); g.arc(178, 436, 17, 0, 7); g.fill();
    }),
    at(4, 1, (g) => { g.fillStyle = '#efc62b'; g.fillRect(0, 0, 512, 256); tri(g, 86, 126, 58, '#1c1d1e', '#efc62b'); word(g, '발빠짐 주의', 322, 100, 66, '#1c1d1e', 340); word(g, 'WATCH YOUR STEP', 322, 176, 34, '#1c1d1e', 340); }),
    at(6, 1, (g) => { g.fillStyle = '#20282c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#59c08d'; g.beginPath(); g.moveTo(128, 34); g.lineTo(214, 128); g.lineTo(162, 128); g.lineTo(162, 220); g.lineTo(94, 220); g.lineTo(94, 128); g.lineTo(42, 128); g.fill(); }),
    // where to stand for the doors
    at(7, 1, (g) => {
      g.fillStyle = '#d9d8d2'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#2f8a5b';
      for (const [x, y] of [[84, 330], [172, 270]]) { g.beginPath(); g.ellipse(x, y, 27, 56, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + 86, 22, 26, 0, 0, 7); g.fill(); }
      g.beginPath(); g.moveTo(128, 26); g.lineTo(196, 106); g.lineTo(60, 106); g.fill(); word(g, '두 줄 서기', 128, 156, 46, '#2f8a5b', 230);
    }),
    at(4, 2, (g) => { g.fillStyle = '#101214'; g.fillRect(0, 0, 512, 128); word(g, '이번 열차', 24, 42, 34, '#ef7b2a', 200, 'left'); word(g, '전역 출발', 488, 42, 36, '#67d25f', 230, 'right'); word(g, '다음 열차', 24, 92, 34, '#ef7b2a', 200, 'left'); word(g, '4분 후 도착', 488, 92, 36, '#e9d44a', 230, 'right'); }),
    at(4, 2.5, (g) => { g.fillStyle = '#e9ebe8'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#b9322d'; g.fillRect(0, 0, 128, 128); word(g, 'CCTV', 64, 66, 40, '#fff', 116); word(g, '안전을 위해 촬영 중입니다', 320, 66, 31, '#2a2d30', 360); }),
    at(6, 2, (g) => { g.fillStyle = '#c4322b'; g.fillRect(0, 0, 256, 256); word(g, '소화기', 128, 200, 62, '#fff'); g.fillStyle = '#fff'; g.fillRect(100, 60, 56, 104); g.fillRect(116, 36, 26, 24); g.fillRect(84, 34, 62, 10); }),
    // the red line across the panes, its words small
    at(0, 3, (g) => { g.fillStyle = '#b3362c'; g.fillRect(0, 0, 2048, 64); for (let k = 0; k < 4; k++) word(g, k % 2 ? '문에 손이나 물건을 대지 마십시오' : 'KEEP CLEAR OF THE DOORS', 256 + k * 512, 34, 32, '#f3dfd6', 480); }),
  ]);
  return t;
}

export interface ClutterMats {
  dyn(key: string, make: () => THREE.Material): Builder;
  plane(b: Builder, w: number, h: number, x: number, y: number, z: number, yaw: number, uv?: readonly number[]): void;
  steel: Builder;
  dark: Builder;
  lamp: Builder;
  red: Builder;
}

export class Clutter {
  constructor(private m: ClutterMats) {}

  private get sheet() {
    return this.m.dyn('clutter', () => { const map = clutterTex(); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(0.2, 0.2, 0.2), roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); });
  }

  /** A sticker upright at a place, facing along yaw. */
  stick(k: Sticker, x: number, y: number, z: number, yaw: number, s = 1) {
    const [u0, v0, u1, v1, w, h] = CLUTTER[k];
    this.m.plane(this.sheet, w * s, h * s, x, y, z, yaw, [u0, v0, u1, v1]);
  }

  /** One laid on the floor, read by who looks along yaw. */
  floor(k: Sticker, x: number, y: number, z: number, yaw: number, s = 1) {
    const [u0, v0, u1, v1, w, h] = CLUTTER[k], fx = Math.sin(yaw), fz = Math.cos(yaw), W = (w * s) / 2, H = (h * s) / 2;
    // (his right hand is at -z of his way turned)
    const p = (r: number, f: number) => [x - fz * r + fx * f, y, z + fx * r + fz * f];
    this.sheet.quad(p(-W, -H), p(W, -H), p(W, H), p(-W, H), [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }

  /** A sheet bent round a column of radius r, `arc` wide (rad), its middle facing yaw; or a flat one before a square column. */
  wrap(b: Builder, x: number, y: number, z: number, r: number, h: number, arc: number, yaw: number, round: boolean) {
    if (!round) { this.m.plane(b, r * 1.8, h, x + Math.sin(yaw) * (r + 0.02), y, z + Math.cos(yaw) * (r + 0.02), yaw); return; }
    const n = 10, R = r + 0.02;
    for (let i = 0; i < n; i++) {
      const a = yaw - arc / 2 + (arc * i) / n, c = a + arc / n, q = (t: number, v: number) => [x + Math.sin(t) * R, y + v, z + Math.cos(t) * R];
      b.quad(q(a, -h / 2), q(c, -h / 2), q(c, h / 2), q(a, h / 2), [i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]);
    }
  }

  extinguisher(x: number, y: number, z: number, yaw: number) {
    const { red, dark } = this.m;
    red.extra.push(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 14).toNonIndexed().translate(x, y + 0.27, z), new THREE.SphereGeometry(0.075, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(x, y + 0.48, z));
    dark.box(x, y + 0.03, z, yaw, 0.24, 0.06, 0.24);
    dark.box(x, y + 0.6, z, yaw, 0.05, 0.1, 0.12);
  }

  /** A camera on an arm from a wall or a column at (x, y, z), out along yaw. */
  camera(x: number, y: number, z: number, yaw: number) {
    const { steel, dark } = this.m, s = Math.sin(yaw), c = Math.cos(yaw);
    steel.box(x + s * 0.1, y, z + c * 0.1, yaw, 0.04, 0.04, 0.24);
    steel.box(x + s * 0.24, y - 0.07, z + c * 0.24, yaw + 0.6, 0.09, 0.09, 0.26);
    dark.box(x + s * 0.24 + Math.sin(yaw + 0.6) * 0.135, y - 0.07, z + c * 0.24 + Math.cos(yaw + 0.6) * 0.135, yaw + 0.6, 0.06, 0.06, 0.02);
  }

  /** A dome camera on a pole from the ceiling at `top`. */
  dome(x: number, top: number, z: number, drop: number) {
    const { steel, dark } = this.m;
    if (drop > 0.05) steel.box(x, top - drop / 2, z, 0, 0.04, drop, 0.04);
    steel.extra.push(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 14).toNonIndexed().translate(x, top - drop - 0.03, z));
    dark.extra.push(new THREE.SphereGeometry(0.075, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).toNonIndexed().translate(x, top - drop - 0.06, z));
  }

  speaker(x: number, y: number, z: number, yaw: number) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    this.m.steel.box(x + s * 0.05, y, z + c * 0.05, yaw, 0.05, 0.05, 0.12);
    this.m.dark.box(x + s * 0.17, y, z + c * 0.17, yaw, 0.18, 0.28, 0.16);
  }

  /** One of the things set in a ceiling at height `top`: a smoke head, a loudspeaker, a sprinkler, an air grille, a dome camera. */
  over(i: number, x: number, top: number, z: number, yaw: number) {
    const { steel, dark } = this.m, disc = (b: Builder, r: number, h: number) => b.extra.push(new THREE.CylinderGeometry(r, r * 0.8, h, 16).toNonIndexed().translate(x, top - h / 2, z));
    switch (i % 6) {
      case 0: disc(steel, 0.06, 0.05); break;
      case 1: disc(steel, 0.12, 0.012); disc(dark, 0.09, 0.016); break;
      case 2: case 5: steel.box(x, top - 0.012, z, yaw, 0.6, 0.024, 0.6); for (let k = 0; k < 6; k++) dark.box(x + Math.cos(yaw) * (-0.225 + k * 0.09), top - 0.02, z - Math.sin(yaw) * (-0.225 + k * 0.09), yaw, 0.045, 0.02, 0.5); break;
      case 3: disc(steel, 0.035, 0.07); break;
      default: this.dome(x, top, z, 0);
    }
  }

  /** What is stuck on the fixed panes and the floor at module k of a platform's doors: `m(s, d)` is a place s along and d into the platform from its middle. */
  doors(k: number, y: number, inYaw: number, yaw: number, dark: boolean, sky: boolean, m: (s: number, d?: number) => P2) {
    const on = (s: Sticker, u: number, h: number, q = 1, d = 0.05) => { const [x, z] = m(u, d); this.stick(s, x, y + h, z, inYaw, q); };
    const [u0, v0, , v1] = CLUTTER.strip;
    // the line across the panes at the height of a hand
    for (const e of [-1, 1]) { const [x, z] = m(e * 1.67, 0.03); this.m.plane(this.sheet, 1.5, 0.05, x, y + 0.98, z, inYaw, [u0 + ((k + (e > 0 ? 1 : 0)) % 4) * 0.234, v0, u0 + ((k + (e > 0 ? 1 : 0)) % 4) * 0.234 + 0.234, v1]); }
    on('gap', -1.67, 1.5, dark ? 0.9 : 0.8);
    if (k % 2 === 0) on('gap', 1.67, 1.5, dark ? 0.9 : 0.8);
    if (k % 10 === 4) on('wheel', -1.5, 0.62);
    if (k % 4 === 1) on('evac', 1.67, 1.72 - 0.42);
    else if (k % 4 === 3) on('notice', 2.05, 1.32);
    if (k % 2) on('doorNo', -2.2, 1.34);
    if (k % 6 === 2) on('phone', 2.24, 1.38);
    // on the floor before the doors
    const [fx, fz] = m(0, 0.92);
    if (k % 2 === 0) this.floor('step', fx, y + 0.009, fz, inYaw + Math.PI, 0.7);
    if (k % 3 !== 2) for (const e of [-1, 1]) { const [qx, qz] = m(e * 1.15, 1.32); this.floor('queue', qx, y + 0.009, qz, inYaw + Math.PI); }
    if (!sky && k % 8 === 5) { const [x, z] = m(0, 0.1); this.camera(x, y + 3.05, z, inYaw); }
    void yaw;
  }
}
