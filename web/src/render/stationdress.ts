// What stands and hangs along the walls of the stations beyond their adverts, by what photographs of
// the real halls show (을지로3가, 충정로, 종각, 연신내, 시청: route maps and maps of the quarter on the walls,
// drink machines, lockers, wooden benches, the blue cabinet of smoke hoods, the red box of torches,
// tall white air coolers, extinguishers on the floor). Where they stand is a rule, not a survey.
import * as THREE from 'three';
import { LINES, LINE_SEQ } from '../sim/stations';
import { paintPartsOrQueue } from './paintlater';

/** Their fronts on one sheet: [u0, v0, u1, v1, width m, height m]. */
export const DRESS = {
  route: [0, 0.5, 0.66, 1, 2.0, 1.15],
  quarter: [0.66, 0.5, 1, 1, 1.05, 1.15],
  hoods: [0, 0, 0.25, 0.5, 0.8, 1.6],
  cooler: [0.25, 0, 0.5, 0.5, 1.0, 1.85],
  torch: [0.5, 0.25, 0.625, 0.5, 0.42, 0.5],
} as const;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
type G = CanvasRenderingContext2D;
const word = (g: G, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = 'left', max?: number) => {
  g.font = `bold ${px}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(s, x, y, max);
};

let sheet: THREE.CanvasTexture | null = null;
export function dressTex(): THREE.Texture {
  if (sheet) return sheet;
  const c = document.createElement('canvas'), W = (c.width = 2048), H = (c.height = 2048), t = (sheet = new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.shared = true;
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const RW = W * 0.66, ROW = 72;
  const rows = [1, 2, 3, 4, 5, 6, 7, 8, 9, 31, 32, 33].filter((l) => LINES[l] && LINE_SEQ[l]?.length > 1);
  paintPartsOrQueue(t, [
    // every line with its stops, a row each
    (g) => {
      g.fillStyle = '#f4f5f2';
      g.fillRect(0, 0, RW, H / 2);
      g.fillStyle = '#1f3f66';
      g.fillRect(0, 0, RW, 84);
      word(g, '수도권 도시철도 노선도', 36, 44, 46, '#fff');
      word(g, 'Metropolitan Subway Lines', RW - 36, 46, 28, '#d5dfeb', 'right');
    },
    ...rows.map((l, k) => (g: G) => {
      const y = 150 + k * ROW, N = LINE_SEQ[l].slice(0, 18), x0 = 130, dx = (RW - x0 - 60) / Math.max(1, N.length - 1);
      g.strokeStyle = g.fillStyle = LINES[l].color;
      g.lineWidth = 11;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + dx * (N.length - 1), y); g.stroke();
      g.beginPath(); g.arc(58, y, 29, 0, 7); g.fill();
      word(g, LINES[l].badge, 58, y + 2, LINES[l].badge.length > 1 ? 22 : 36, '#fff', 'center', 50);
      N.forEach((n, i) => {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + dx * i, y, 9, 0, 7); g.fill();
        g.strokeStyle = '#33383d'; g.lineWidth = 3; g.stroke();
        word(g, n, x0 + dx * i, y + (i % 2 ? 26 : -25), 21, '#23282d', 'center', dx * 1.9);
      });
    }),
    // the quarter round a station: blocks between streets, a park, where one stands
    (g) => {
      const x0 = RW + 12, w = W - x0, h = H / 2;
      g.fillStyle = '#e9e6dc'; g.fillRect(x0, 0, w, h);
      for (let y = 100; y < h; y += 74) for (let x = x0 + 14; x < W; x += 66) {
        if (r() < 0.1) continue;
        g.fillStyle = r() < 0.12 ? '#b8d3a0' : ['#d3cbb8', '#cbc6bd', '#d9cdb4'][Math.floor(r() * 3)];
        g.fillRect(x, y, 34 + r() * 24, 38 + r() * 28);
      }
      g.strokeStyle = '#fff'; g.lineWidth = 34;
      for (const [a, b, d, e] of [[x0, 430, W, 520], [x0 + 260, 84, x0 + 340, h], [x0, 800, W, 760], [x0 + 560, 84, x0 + 520, h]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
      g.fillStyle = '#1f3f66'; g.fillRect(x0, 0, w, 84);
      word(g, '역 주변 안내도', x0 + 30, 44, 44, '#fff');
      for (let k = 1; k < 7; k++) { const x = x0 + 230 + ((k * 137) % 300), y = 400 + ((k * 89) % 170); g.fillStyle = '#e0b024'; g.fillRect(x, y, 34, 34); word(g, String(k), x + 17, y + 18, 26, '#1b1d1f', 'center'); }
      g.fillStyle = '#c8322c'; g.beginPath(); g.arc(x0 + 312, 476, 17, 0, 7); g.fill();
      word(g, '현 위치', x0 + 340, 478, 30, '#c8322c');
      g.fillStyle = '#23282d'; g.fillRect(x0 - 12, 0, 12, h);
    },
    // smoke hoods and water behind glass in a blue cabinet
    (g) => {
      const y0 = H / 2, w = W / 4, h = H / 2;
      g.fillStyle = '#23538f'; g.fillRect(0, y0, w, h);
      word(g, '화재 대피용 구호용품', w / 2, y0 + 62, 44, '#fff', 'center', w - 40);
      word(g, 'EMERGENCY SMOKE HOODS', w / 2, y0 + 112, 26, '#cfdcec', 'center', w - 60);
      for (let k = 0; k < 4; k++) {
        const y = y0 + 160 + k * 180;
        g.fillStyle = '#1b2733'; g.fillRect(34, y, w - 68, 160);
        for (let i = 0; i < 6; i++) { g.fillStyle = k % 2 ? '#d8dcdd' : '#c9502e'; g.fillRect(50 + i * 70, y + 50, 58, 104); g.fillStyle = k % 2 ? '#3a78b4' : '#f1ede2'; g.fillRect(56 + i * 70, y + 78, 46, 34); }
        g.fillStyle = 'rgba(210,230,240,0.13)'; g.beginPath(); g.moveTo(34, y + 160); g.lineTo(190, y); g.lineTo(290, y); g.lineTo(134, y + 160); g.fill();
      }
      word(g, '비상시 유리문을 열고 꺼내 쓰십시오', w / 2, y0 + h - 60, 28, '#fff', 'center', w - 40);
    },
    // an air cooler: grille above, plain doors below
    (g) => {
      const x0 = W / 4, y0 = H / 2, w = W / 4, h = H / 2;
      g.fillStyle = '#dcdedb'; g.fillRect(x0, y0, w, h);
      g.fillStyle = '#6f7577'; g.fillRect(x0 + 40, y0 + 50, w - 80, 250);
      g.fillStyle = '#e6e8e5'; for (let k = 0; k < 12; k++) g.fillRect(x0 + 40, y0 + 54 + k * 21, w - 80, 12);
      g.strokeStyle = '#9ba09f'; g.lineWidth = 4; g.strokeRect(x0 + 16, y0 + 16, w - 32, h - 32); g.strokeRect(x0 + 30, y0 + 340, w - 60, h - 380);
      g.fillStyle = '#25323a'; g.fillRect(x0 + w - 170, y0 + 372, 110, 56); word(g, '24', x0 + w - 115, y0 + 402, 42, '#7fe0c0', 'center');
      word(g, '냉방 운전 중', x0 + 60, y0 + 402, 34, '#3c5f86');
      g.fillStyle = '#6f7577'; for (let k = 0; k < 7; k++) g.fillRect(x0 + 70, y0 + h - 190 + k * 18, w - 140, 7);
    },
    // torches for a power cut, in red
    (g) => {
      const x0 = W / 2, y0 = H / 2, w = W / 8, h = H / 4;
      g.fillStyle = '#b62c26'; g.fillRect(x0, y0, w, h);
      word(g, '휴대용', x0 + w / 2, y0 + 48, 50, '#fff', 'center'); word(g, '비상조명등', x0 + w / 2, y0 + 104, 46, '#fff', 'center', w - 20);
      g.fillStyle = '#2b1210'; g.fillRect(x0 + 22, y0 + 150, w - 44, 270);
      for (let k = 0; k < 3; k++) { g.fillStyle = '#d9382f'; g.fillRect(x0 + 42 + k * 62, y0 + 190, 44, 200); g.fillStyle = '#f2d98a'; g.fillRect(x0 + 42 + k * 62, y0 + 176, 44, 26); }
      word(g, '정전 시 사용', x0 + w / 2, y0 + 466, 34, '#ffe9b0', 'center');
    },
  ]);
  return t;
}

/** The order along the walls of a hall, a platform and a passage. */
export type Fitting = 'ad' | 'fit' | 'route' | 'quarter' | 'vending' | 'locker' | 'bench' | 'hoods' | 'cooler' | 'torch';
export const ALONG: Record<'hall' | 'platform' | 'passage', Fitting[]> = {
  hall: ['ad', 'fit', 'route', 'ad', 'vending', 'quarter', 'bench', 'ad', 'fit', 'locker', 'ad', 'hoods'],
  platform: ['bench', 'ad', 'fit', 'vending', 'bench', 'route', 'hoods', 'bench', 'ad', 'cooler', 'torch'],
  passage: ['fit', 'torch', 'route', 'fit', 'quarter'],
};
/** At most so many on one floor (lockers: in one station). */
export const MOST: Partial<Record<Fitting, number>> = { vending: 2, locker: 3, hoods: 2, cooler: 3, route: 3, quarter: 2 };
/** What stands on the floor: length along the wall, depth, height. */
export const STANDS: Partial<Record<Fitting, [number, number, number]>> = { vending: [2.3, 0.8, 1.83], locker: [3.4, 0.6, 1.86], bench: [1.8, 0.42, 0.45], hoods: [0.8, 0.42, 1.75], cooler: [1.0, 0.5, 1.95] };
