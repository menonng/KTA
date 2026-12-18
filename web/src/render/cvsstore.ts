// Convenience stores in the station halls, laid out as the photographs of real ones show
// (in-station branches and street stores of the big chains: Commons and news photos, viewed only).
//
// Two kinds, told apart by the size of the let:
// - Walk-in store (front 4.8 m or more, 3.3 m deep or more): glazed front with the door off to one
//   side; the counter just inside the door along the side wall, the clerk between it and the
//   cigarette wall; a wall of glass-door drink coolers across the back (soft drinks nearest the
//   counter, beer and soju at the far end); an open chilled case for triangle gimbap, lunch boxes,
//   sandwiches and milk along the far side wall; one row of gondola shelving (1.4 m, five tiers,
//   price rails) between the front and back aisles: ramyeon on the front face by the hot-water
//   corner, snacks beside them, daily goods and biscuits on the back face; an ice-cream chest at
//   the gondola's far end and a promotion end cap facing the door; the microwaves and the hot-
//   water dispenser against the window with a standing ledge (stools where there is room) to eat
//   at; a hanging category sign over the front aisle.
// - Kiosk (smaller lets): the old station stand. The customer stays in the hall: a counter
//   across the open front (gum and sweets on its front, the till, the hot-snack warmer), the
//   clerk behind it, the cigarette display over snack shelves on the back wall, a two-door
//   cooler on one side wall, ramyeon and daily goods on the other, wire racks and the ice-cream
//   chest out in the hall.
//
// Goods come from one canvas atlas of product rows with invented brands (docs/brand-bible.md),
// drawn the first time a store is built (the station is built after the boot).
//
// Bay frame (stationshops.ts): origin at the middle of the front, +v into the bay, +u to the left
// of someone facing in; heights from the hall floor.
import * as THREE from 'three';
import { dairyCase } from './cvsdairy';

type N = '-v' | '+v' | '-u' | '+u';
export interface CvsCtx {
  hw: number;
  d: number;
  /** The door's middle along the front (walk-in) and its width. */
  du: number;
  door: number;
  box(m: THREE.Material, u: number, v: number, y: number, su: number, sy: number, sv: number, uvScale?: number): void;
  face(m: THREE.Material, n: N, u: number, v: number, w: number, y0: number, y1: number, uv?: [number, number, number, number]): void;
  /** A quad from local corners [u, y, v] (counter-clockwise seen from the front), uv per corner. */
  quad(m: THREE.Material, a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[]): void;
  solid(u: number, v: number, su: number, sv: number, top: number): void;
  clerk(u: number, v: number, towards: '-v' | '-u' | '+u'): void;
  sell(u: number, v: number): void;
  M: { white: THREE.Material; steel: THREE.Material; dark: THREE.Material; glass: THREE.Material; stainless: THREE.Material; counterTop: THREE.Material; fascia: THREE.Material; pos: THREE.Material; shutter: THREE.Material; carton: THREE.Material };
  /** Stable per-store random. */
  R: () => number;
}

/** A kiosk (counter across the front) rather than a walk-in store. */
export const cvsKiosk = (w: number, d: number) => w < 4.8 || d < 3.3;

/** Where the door of a walk-in store goes: beside the counter, which takes the +u end. */
export function cvsDoor(hw: number, door: number) {
  return Math.max(-hw + door / 2 + 0.6, hw - 1.75 - door / 2);
}

// ------------------------------------------------------------------ atlas
// 2048 x 1280: eight product strips of 2048 x 128 (one shelf tier of about 4.2 m), then a row of
// 256 x 256 cells.
const AW = 2048, AH = 1280, STRIP_M = 4.2;
const S = { CUPS: 0, BAGS: 1, BOXES: 2, DAILY: 3, DRINKS: 4, ALCOHOL: 5, CHILLED: 6, CIGS: 7 } as const;
const C = { ICE: 0, HOTSNACK: 1, MICRO: 2, RAILS: 3, SIGNS_A: 4, SIGNS_B: 5, FRONT: 6, SWEETS: 7 } as const;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function drawAtlas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = AW;
  cv.height = AH;
  const g = cv.getContext('2d')!;
  const R = rng(4242);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const txt = (s: string, x: number, y: number, size: number, col: string, w = 0, bold = true) => {
    g.fillStyle = col;
    g.font = `${bold ? 800 : 500} ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (w) g.fillText(s, x, y, w);
    else g.fillText(s, x, y);
  };
  const strip = (k: number, bg: string) => {
    const y = k * 128;
    g.fillStyle = bg;
    g.fillRect(0, y, AW, 128);
    // shade under the shelf above, the back of the shelf
    const sh = g.createLinearGradient(0, y, 0, y + 50);
    sh.addColorStop(0, 'rgba(0,0,0,0.35)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh;
    g.fillRect(0, y, AW, 50);
    return y;
  };
  /** Facings of one product: n of the same, side by side, each drawn by f(x, w). */
  const facings = (x: number, w: number, n: number, f: (x: number) => void) => {
    for (let i = 0; i < n; i++) f(x + i * w);
    return x + n * w;
  };

  // --- ramyeon cups and bowls: round lids, the brand band
  {
    const y = strip(S.CUPS, '#d9d6cf');
    const kinds: [string, string, string][] = [['#c4161c', '#fff', '매운라면'], ['#e64312', '#111', '불탁볶음면'], ['#f2f0ea', '#c4161c', '사골곰탕면'], ['#1d1d1f', '#f5c400', '짜장큰컵'], ['#f4a51c', '#5a2a0a', '카레우동'], ['#2a6e3a', '#fff', '김치큰컵'], ['#e9e0c8', '#2d4f9a', '튀김우동'], ['#9b1b1f', '#ffd34a', '육개장']];
    let x = 4;
    while (x < AW - 90) {
      const [c, t, name] = pick(kinds), big = R() < 0.4, w = big ? 84 : 62, h = big ? 74 : 92;
      x = facings(x, w + 3, 2 + Math.floor(R() * 3), (xx) => {
        const top = y + 124 - h;
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(xx + 3, top + 8);
        g.lineTo(xx + w - 3, top + 8);
        g.lineTo(xx + w - 9, y + 124);
        g.lineTo(xx + 9, y + 124);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.fillRect(xx + 2, top, w - 4, 9);
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.fillRect(xx + 10, top + 12, 6, h - 20);
        txt(name.slice(0, big ? 4 : 3), xx + w / 2, top + h * 0.45, big ? 17 : 15, t, w - 10);
        txt(name.slice(big ? 4 : 3), xx + w / 2, top + h * 0.7, 13, t, w - 10);
      });
      x += 6;
    }
  }
  // --- bags: ramyeon multipacks and crisps, crinkled tops
  {
    const y = strip(S.BAGS, '#d6d3cc');
    const kinds: [string, string, string][] = [['#c4161c', '#fff', '매운라면 5입'], ['#f6c21c', '#b3121a', '감자칩'], ['#2f6fb0', '#fff', '새우깡깡'], ['#e85c1c', '#fff', '옥수수콘'], ['#3f8a3a', '#fff', '양파링고'], ['#7a3f92', '#fff', '꼬북꼬북'], ['#1d1d1f', '#e2b13c', '불탁 5입'], ['#e8e2d2', '#c4161c', '고래밥상']];
    let x = 4;
    while (x < AW - 110) {
      const [c, t, name] = pick(kinds), w = 70 + Math.floor(R() * 34), h = 84 + Math.floor(R() * 34);
      x = facings(x, w + 2, 1 + Math.floor(R() * 3), (xx) => {
        const top = y + 126 - h;
        g.fillStyle = c;
        g.fillRect(xx + 2, top + 6, w - 4, h - 6);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        for (let k = 0; k < w; k += 6) g.fillRect(xx + 2 + k, top, 3, 7);
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.beginPath();
        g.ellipse(xx + w / 2, top + h * 0.62, w * 0.3, h * 0.17, 0, 0, Math.PI * 2);
        g.fill();
        txt(name, xx + w / 2, top + h * 0.36, 15, t, w - 8);
      });
      x += 4;
    }
  }
  // --- boxes: biscuits, chocolate, sweets
  {
    const y = strip(S.BOXES, '#dcd9d2');
    const kinds: [string, string, string][] = [['#b3121a', '#fff', '초코파이'], ['#f2e3c4', '#7a3a12', '버터쿠키'], ['#3a2412', '#e8c37a', '다크초콜릿'], ['#f05a8c', '#fff', '딸기웨하스'], ['#e8b923', '#1d1d1f', '꿀스틱칩'], ['#2a5ea8', '#fff', '민트캔디'], ['#5a8a2a', '#fff', '녹차롤'], ['#f7f4ec', '#2f6fb0', '우유비스킷'], ['#f4f2ec', '#c4161c', '즉석밥'], ['#f1efe6', '#2d4f9a', '흰쌀밥']];
    let x = 4;
    while (x < AW - 80) {
      const [c, t, name] = pick(kinds), w = 44 + Math.floor(R() * 40), h = 48 + Math.floor(R() * 56);
      x = facings(x, w + 2, 2 + Math.floor(R() * 3), (xx) => {
        const top = y + 124 - h;
        g.fillStyle = c;
        g.fillRect(xx + 1, top, w - 2, h);
        g.fillStyle = 'rgba(0,0,0,0.2)';
        g.fillRect(xx + w - 5, top, 4, h);
        txt(name, xx + w / 2, top + h * 0.45, 12, t, w - 6);
      });
      x += 4;
    }
  }
  // --- daily goods: tissue, toothpaste, batteries, masks, razors, shampoo
  {
    const y = strip(S.DAILY, '#dedbd4');
    let x = 4;
    while (x < AW - 90) {
      const k = Math.floor(R() * 6);
      if (k === 0) x = facings(x, 96, 2, (xx) => {
        g.fillStyle = '#eef2f6';
        g.fillRect(xx + 2, y + 54, 92, 70);
        g.fillStyle = '#7fb0d9';
        g.fillRect(xx + 2, y + 54, 92, 18);
        txt('부드러운 화장지', xx + 48, y + 98, 12, '#2f5f8a', 86);
      });
      else if (k === 1) x = facings(x, 24, 5, (xx) => {
        g.fillStyle = pick(['#e9f1f7', '#f6e9e9']);
        g.fillRect(xx + 2, y + 40, 20, 84);
        g.fillStyle = pick(['#d9232a', '#2a6fb3']);
        g.fillRect(xx + 2, y + 52, 20, 26);
      });
      else if (k === 2) x = facings(x, 46, 3, (xx) => {
        g.fillStyle = '#1d1d1f';
        g.fillRect(xx + 2, y + 50, 42, 74);
        g.fillStyle = '#d8a21c';
        g.fillRect(xx + 6, y + 70, 34, 30);
        txt('AA', xx + 23, y + 85, 14, '#1d1d1f');
      });
      else if (k === 3) x = facings(x, 58, 3, (xx) => {
        g.fillStyle = '#f7f7f4';
        g.fillRect(xx + 2, y + 44, 54, 80);
        g.fillStyle = '#3a76b8';
        g.fillRect(xx + 2, y + 44, 54, 14);
        txt('KF94', xx + 29, y + 90, 14, '#3a76b8');
      });
      else if (k === 4) x = facings(x, 30, 4, (xx) => {
        g.fillStyle = pick(['#2f2f33', '#3c5a74']);
        g.fillRect(xx + 3, y + 34, 24, 90);
        g.fillStyle = '#e6e2da';
        g.fillRect(xx + 6, y + 44, 18, 20);
      });
      else x = facings(x, 36, 4, (xx) => {
        g.fillStyle = pick(['#f2e6f0', '#e4f0e6', '#f6f0dc']);
        g.fillRect(xx + 4, y + 30, 28, 94);
        g.fillRect(xx + 12, y + 18, 12, 14);
        g.fillStyle = pick(['#9a4a7a', '#3f8a5a', '#c08a1c']);
        g.fillRect(xx + 4, y + 60, 28, 30);
      });
      x += 6;
    }
  }
  // --- drinks: PET bottles, cans, cartons of banana milk
  const bottle = (xx: number, y: number, w: number, h: number, body: string, cap: string, label: string, lab: string) => {
    const top = y + 124 - h;
    g.fillStyle = body;
    g.fillRect(xx + 2, top + h * 0.3, w - 4, h * 0.7);
    g.beginPath();
    g.moveTo(xx + 2, top + h * 0.3);
    g.lineTo(xx + w * 0.34, top + h * 0.1);
    g.lineTo(xx + w * 0.66, top + h * 0.1);
    g.lineTo(xx + w - 2, top + h * 0.3);
    g.fill();
    g.fillStyle = cap;
    g.fillRect(xx + w * 0.34, top, w * 0.32, h * 0.1);
    g.fillStyle = label;
    g.fillRect(xx + 2, top + h * 0.48, w - 4, h * 0.24);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(xx + 5, top + h * 0.32, 3, h * 0.6);
    if (lab) txt(lab, xx + w / 2, top + h * 0.6, 10, '#111', w - 4);
  };
  const can = (xx: number, y: number, w: number, h: number, body: string, band: string) => {
    const top = y + 124 - h;
    g.fillStyle = body;
    g.fillRect(xx + 2, top, w - 4, h);
    g.fillStyle = band;
    g.fillRect(xx + 2, top + h * 0.35, w - 4, h * 0.3);
    g.fillStyle = 'rgba(220,220,220,0.95)';
    g.fillRect(xx + 2, top, w - 4, 4);
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.fillRect(xx + 5, top + 4, 3, h - 6);
  };
  {
    const y = strip(S.DRINKS, '#e9eef0');
    let x = 4;
    while (x < AW - 90) {
      const k = Math.floor(R() * 7);
      if (k === 0) x = facings(x, 30, 4, (xx) => bottle(xx, y, 30, 116, 'rgba(150,40,30,0.95)', '#c4161c', '#c4161c', '콜라'));
      else if (k === 1) x = facings(x, 30, 4, (xx) => bottle(xx, y, 30, 116, 'rgba(160,215,170,0.85)', '#2a8a3a', '#2a8a3a', '팔성'));
      else if (k === 2) x = facings(x, 28, 5, (xx) => bottle(xx, y, 28, 110, 'rgba(200,225,240,0.8)', '#2f6fb0', '#e9f3fa', '샘물'));
      else if (k === 3) x = facings(x, 24, 5, (xx) => can(xx, y, 24, 62, pick(['#6a3a1c', '#1d1d1f', '#f2efe6']), '#d8a21c'));
      else if (k === 4) x = facings(x, 34, 4, (xx) => {
        // banana milk: the squat jar
        g.fillStyle = '#f4dc6a';
        g.beginPath();
        g.ellipse(xx + 17, y + 98, 15, 26, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#2a8a3a';
        g.fillRect(xx + 9, y + 66, 16, 8);
        txt('빙글레', xx + 17, y + 98, 9, '#7a4a0a', 28);
      });
      else if (k === 5) x = facings(x, 30, 4, (xx) => bottle(xx, y, 30, 104, '#f08a1c', '#f6f0e0', '#fff', '오렌지'));
      else x = facings(x, 22, 6, (xx) => can(xx, y, 22, 70, pick(['#2a5ea8', '#e8e2d2', '#c4161c', '#1f7a4a']), '#f2f0ea'));
      x += 4;
    }
  }
  // --- alcohol: beer cans and bottles, green soju bottles, white makgeolli
  {
    const y = strip(S.ALCOHOL, '#e6ebed');
    let x = 4;
    while (x < AW - 90) {
      const k = Math.floor(R() * 4);
      if (k === 0) x = facings(x, 26, 6, (xx) => can(xx, y, 26, 78, pick(['#e8b923', '#1f4fa0', '#2a7a3a', '#f2f0ea']), pick(['#c4161c', '#fff', '#1d1d1f'])));
      else if (k === 1) x = facings(x, 26, 6, (xx) => bottle(xx, y, 26, 112, 'rgba(40,130,70,0.9)', '#2a8a3a', '#e9f3ea', R() < 0.5 ? '참아슬' : '다음처럼'));
      else if (k === 2) x = facings(x, 30, 4, (xx) => bottle(xx, y, 30, 116, 'rgba(240,240,232,0.95)', '#2a8a3a', '#2a8a3a', '막걸리'));
      else x = facings(x, 30, 4, (xx) => bottle(xx, y, 30, 120, 'rgba(110,60,20,0.95)', '#d8a21c', '#e8d8a0', '라거'));
      x += 4;
    }
  }
  // --- chilled: triangle gimbap standing in rows, lunch boxes, sandwiches, milk cartons
  {
    const y = strip(S.CHILLED, '#eef2f2');
    let x = 4;
    while (x < AW - 120) {
      const k = Math.floor(R() * 4);
      if (k === 0) x = facings(x, 46, 5, (xx) => {
        g.fillStyle = '#1d1d1f';
        g.beginPath();
        g.moveTo(xx + 23, y + 62);
        g.lineTo(xx + 45, y + 124);
        g.lineTo(xx + 1, y + 124);
        g.fill();
        g.fillStyle = 'rgba(240,240,236,0.92)';
        g.beginPath();
        g.moveTo(xx + 23, y + 72);
        g.lineTo(xx + 38, y + 116);
        g.lineTo(xx + 8, y + 116);
        g.fill();
        g.fillStyle = pick(['#c4161c', '#e6a11c', '#2a7a3a', '#2f6fb0']);
        g.fillRect(xx + 10, y + 100, 26, 10);
      });
      else if (k === 1) x = facings(x, 120, 2, (xx) => {
        // lunch box stack seen from the front: the clear lid, the dishes, the sleeve
        for (let q = 0; q < 2; q++) {
          const top = y + 124 - (q + 1) * 34;
          g.fillStyle = '#1d1d1f';
          g.fillRect(xx + 3, top + 18, 114, 16);
          g.fillStyle = 'rgba(230,230,225,0.8)';
          g.fillRect(xx + 3, top + 2, 114, 16);
          for (let i = 0; i < 4; i++) {
            g.fillStyle = pick(['#c8402f', '#e0a12a', '#3f9a5a', '#f2f0ea', '#7a4a2a']);
            g.fillRect(xx + 8 + i * 27, top + 6, 22, 10);
          }
          g.fillStyle = '#e8d07a';
          g.fillRect(xx + 40, top + 20, 40, 12);
        }
      });
      else if (k === 2) x = facings(x, 52, 4, (xx) => {
        g.fillStyle = '#f2ead6';
        g.beginPath();
        g.moveTo(xx + 2, y + 124);
        g.lineTo(xx + 50, y + 124);
        g.lineTo(xx + 26, y + 70);
        g.fill();
        g.fillStyle = '#e0a12a';
        g.fillRect(xx + 10, y + 108, 32, 8);
        g.fillStyle = '#3f9a5a';
        g.fillRect(xx + 12, y + 98, 28, 6);
      });
      else x = facings(x, 34, 5, (xx) => {
        g.fillStyle = '#f7f7f2';
        g.fillRect(xx + 3, y + 54, 28, 70);
        g.beginPath();
        g.moveTo(xx + 3, y + 54);
        g.lineTo(xx + 17, y + 42);
        g.lineTo(xx + 31, y + 54);
        g.fill();
        g.fillStyle = pick(['#2f6fb0', '#c4161c', '#e8b923', '#7a4a2a']);
        g.fillRect(xx + 3, y + 70, 28, 26);
        txt('우유', xx + 17, y + 83, 11, '#fff');
      });
      x += 6;
    }
  }
  // --- cigarettes: two rows of packs, each over its white price tag, on a black ground
  {
    const y = CIGS_Y();
    g.fillStyle = '#0d0e10';
    g.fillRect(0, y, AW, 128);
    for (let r = 0; r < 2; r++) {
      const ry = y + r * 64;
      let x = 6;
      while (x < AW - 30) {
        const c = pick(['#f4f4f0', '#1d1d1f', '#c4161c', '#2a5ea8', '#e8e2d2', '#d8a21c', '#3a7a4a', '#8a2a5a', '#b9c2c9']);
        g.fillStyle = c;
        g.fillRect(x, ry + 6, 22, 40);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x, ry + 20, 22, 4);
        g.fillStyle = '#f7f7f2';
        g.fillRect(x - 1, ry + 50, 24, 10);
        g.fillStyle = '#c4161c';
        g.fillRect(x + 3, ry + 53, 10, 4);
        x += 27;
      }
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(0, ry + 47, AW, 2);
    }
  }
  const cell = (k: number) => [k * 256, 1024] as const;
  // --- ice-cream chest seen from above: bins of bars and cones
  {
    const [x, y] = cell(C.ICE);
    g.fillStyle = '#dfe9ee';
    g.fillRect(x, y, 256, 256);
    for (let by = 0; by < 2; by++) for (let bx = 0; bx < 4; bx++) {
      const x0 = x + 6 + bx * 62, y0 = y + 6 + by * 124;
      g.fillStyle = '#c9d6dc';
      g.fillRect(x0, y0, 58, 120);
      const col = pick(['#c4161c', '#2f6fb0', '#f4dc6a', '#7a3f1c', '#f05a8c', '#3f9a5a', '#f2f0ea']);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = col;
        g.fillRect(x0 + 3 + (i % 3) * 18, y0 + 4 + Math.floor(i / 3) * 38, 16, 34);
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.fillRect(x0 + 5 + (i % 3) * 18, y0 + 8 + Math.floor(i / 3) * 38, 12, 6);
      }
    }
  }
  // --- hot-snack warmer contents: sausage bars, steamed buns, roasted eggs
  {
    const [x, y] = cell(C.HOTSNACK);
    g.fillStyle = '#4a2a14';
    g.fillRect(x, y, 256, 256);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = '#c86a2a';
      g.fillRect(x + 14 + i * 22, y + 30, 12, 100);
      g.fillStyle = '#e8d8b0';
      g.fillRect(x + 18 + i * 22, y + 130, 4, 30);
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#f4efe2';
      g.beginPath();
      g.ellipse(x + 40 + i * 52, y + 210, 24, 18, 0, 0, Math.PI * 2);
      g.fill();
    }
    txt('핫바 · 찐빵', x + 205, y + 80, 22, '#ffd34a', 90);
  }
  // --- microwave front (top half), hot-water dispenser front (bottom half)
  {
    const [x, y] = cell(C.MICRO);
    g.fillStyle = '#e9e8e3';
    g.fillRect(x, y, 256, 128);
    g.fillStyle = '#1d1f21';
    g.fillRect(x + 10, y + 12, 170, 104);
    g.fillStyle = 'rgba(120,140,150,0.35)';
    g.fillRect(x + 18, y + 20, 154, 88);
    g.fillStyle = '#2a2c2e';
    g.fillRect(x + 192, y + 12, 54, 104);
    g.fillStyle = '#7cf0a2';
    g.fillRect(x + 198, y + 20, 42, 14);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = '#5a5e62';
      g.fillRect(x + 200 + (i % 2) * 20, y + 44 + Math.floor(i / 2) * 22, 16, 16);
    }
    g.fillStyle = '#c9cccf';
    g.fillRect(x, y + 128, 256, 128);
    g.fillStyle = '#2a2c2e';
    g.fillRect(x + 70, y + 140, 116, 56);
    txt('온수', x + 128, y + 160, 22, '#ff8a6a');
    txt('뜨거워요 주의', x + 128, y + 184, 14, '#f2f0ea');
    g.fillStyle = '#1d1f21';
    g.fillRect(x + 108, y + 200, 40, 22);
    g.fillStyle = '#8a8f94';
    g.fillRect(x + 40, y + 228, 176, 22);
  }
  // --- price rails: four variants of 256 x 64 (white rail, yellow and white tags, red sale tags)
  {
    const [x, y] = cell(C.RAILS);
    for (let r = 0; r < 4; r++) {
      const ry = y + r * 64;
      g.fillStyle = '#f2f2ee';
      g.fillRect(x, ry, 256, 64);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x, ry + 60, 256, 4);
      let tx = x + 4;
      while (tx < x + 240) {
        const sale = R() < 0.25;
        g.fillStyle = sale ? '#e23a2c' : r % 2 ? '#f6d23a' : '#ffffff';
        g.fillRect(tx, ry + 8, 40, 46);
        g.strokeStyle = 'rgba(0,0,0,0.3)';
        g.strokeRect(tx, ry + 8, 40, 46);
        txt(sale ? '1+1' : `${(1 + Math.floor(R() * 4)) * 500 + 900}`, tx + 20, ry + 34, 13, sale ? '#fff' : '#111', 36);
        tx += 52 + Math.floor(R() * 20);
      }
    }
  }
  // --- signs: category boards (two cells, four boards of 256 x 64 each)
  const sign = (k: number, r: number, bg: string, fg: string, s: string) => {
    const [x, y] = cell(k);
    const ry = y + r * 64;
    g.fillStyle = bg;
    g.fillRect(x, ry, 256, 64);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(x, ry, 256, 6);
    txt(s, x + 128, ry + 34, 32, fg, 236);
  };
  sign(C.SIGNS_A, 0, '#2f4a8c', '#fff', '과자 · 라면');
  sign(C.SIGNS_A, 1, '#3f7a4a', '#fff', '생활용품');
  sign(C.SIGNS_A, 2, '#1f5f8a', '#fff', '음료 · 주류');
  sign(C.SIGNS_A, 3, '#7a4a1c', '#fff', '도시락 · 김밥');
  sign(C.SIGNS_B, 0, '#1f7ab0', '#fff', '아이스크림');
  sign(C.SIGNS_B, 1, '#d2322a', '#fff200', '1+1 행사');
  sign(C.SIGNS_B, 2, '#e8761c', '#fff', '2+1 행사');
  sign(C.SIGNS_B, 3, '#1d1d1f', '#f2f0ea', '담배 · 전자담배');
  // --- counter front panel: the chain's band, a lottery-style poster, the age notice
  {
    const [x, y] = cell(C.FRONT);
    g.fillStyle = '#f2f1ec';
    g.fillRect(x, y, 256, 256);
    g.fillStyle = '#2f4a8c';
    g.fillRect(x, y + 190, 256, 30);
    g.fillStyle = '#e8761c';
    g.fillRect(x, y + 220, 256, 10);
    g.fillStyle = '#1d1d1f';
    g.fillRect(x + 150, y + 40, 90, 120);
    txt('19', x + 195, y + 80, 40, '#e23a2c');
    txt('청소년 판매 금지', x + 195, y + 130, 11, '#fff', 84);
    g.fillStyle = '#ffd34a';
    g.fillRect(x + 16, y + 40, 116, 120);
    txt('티마니 충전', x + 74, y + 80, 18, '#1d1d1f', 108);
    txt('교통카드', x + 74, y + 116, 16, '#1d1d1f', 108);
  }
  // --- sweets on the counter front: gum, mints, small chocolate bars in trays
  {
    const [x, y] = cell(C.SWEETS);
    g.fillStyle = '#2a2c2e';
    g.fillRect(x, y, 256, 256);
    for (let r = 0; r < 4; r++) {
      let tx = x + 4;
      while (tx < x + 240) {
        g.fillStyle = pick(['#f2f0ea', '#2f9a5a', '#e23a2c', '#2a5ea8', '#f4dc6a', '#7a3f1c', '#f05a8c']);
        const w = 14 + Math.floor(R() * 12);
        g.fillRect(tx, y + r * 64 + 10, w, 46);
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.fillRect(tx + 2, y + r * 64 + 14, 3, 38);
        tx += w + 3;
      }
      g.fillStyle = '#f6d23a';
      g.fillRect(x, y + r * 64 + 56, 256, 6);
    }
  }
  return cv;
}
const CIGS_Y = () => S.CIGS * 128;

let MATS: { goods: THREE.MeshStandardMaterial; lit: THREE.MeshStandardMaterial } | null = null;
function mats() {
  if (MATS) return MATS;
  const t = new THREE.CanvasTexture(drawAtlas());
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  // (the same parameters as stationshops.ts' lit(): no shader program of its own)
  const mk = (glow: number) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(glow, glow, glow), roughness: 0.6, side: THREE.DoubleSide });
  MATS = { goods: mk(0.32), lit: mk(0.85) };
  // (kept for good: a station hall let go disposes only what it made itself)
  MATS.goods.userData.keep = MATS.lit.userData.keep = true;
  return MATS;
}

/** uv rectangle of a strip: `len` metres of it starting at a random place. */
const stripUV = (k: number, len: number, R: () => number, v0 = 0.02, v1 = 0.98): [number, number, number, number] => {
  const o = Math.floor(R() * 8) / 8;
  return [o, 1 - ((k + 1) * 128 - v0 * 128) / AH, o + len / STRIP_M, 1 - (k * 128 + (1 - v1) * 128) / AH];
};
/** uv rectangle of a part of a 256 cell (fractions inside the cell, y down). */
const cellUV = (k: number, x0 = 0, y0 = 0, x1 = 1, y1 = 1): [number, number, number, number] => {
  const e = 1 / AW;
  return [(k * 256) / AW + x0 * (256 / AW) + e, 1 - (1024 + y1 * 256) / AH + e, (k * 256) / AW + x1 * (256 / AW) - e, 1 - (1024 + y0 * 256) / AH - e];
};

// ------------------------------------------------------------------ fittings
export function buildCvs(c: CvsCtx) {
  const { M, hw, d, R } = c;
  const G = mats();
  const n2 = (n: N): [number, number] => (n === '-v' ? [0, -1] : n === '+v' ? [0, 1] : n === '-u' ? [-1, 0] : [1, 0]);

  /** One tier of goods: the row's front face, its top seen from above, the price rail under it. */
  const tier = (n: N, u: number, v: number, len: number, y: number, h: number, depth: number, strip: number, lit = false, rail = true) => {
    const m = lit ? G.lit : G.goods;
    c.face(m, n, u, v, len, y, y + h, stripUV(strip, len, R));
    // the tops of the goods: a strip of the same row, the far edge darker
    const [nu, nv] = n2(n);
    const bu = -nu * depth, bv = -nv * depth;
    const ta = n === '-v' || n === '+v' ? [u - len / 2, v] : [u, v - len / 2], tb = n === '-v' || n === '+v' ? [u + len / 2, v] : [u, v + len / 2];
    const uv = stripUV(strip, len, R, 0.15, 0.3);
    c.quad(m, [ta[0], y + h, ta[1]], [tb[0], y + h, tb[1]], [tb[0] + bu, y + h, tb[1] + bv], [ta[0] + bu, y + h, ta[1] + bv], [uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]);
    if (rail) c.face(G.goods, n, u + nu * 0.012, v + nv * 0.012, len, y - 0.045, y - 0.002, cellUV(C.RAILS, 0, (Math.floor(R() * 4) * 64 + 4) / 256, Math.min(1, len / 1.2), (Math.floor(R() * 4) * 64 + 60) / 256));
  };

  /**
   * Shelving with tiers facing n, its front at (u, v) (the middle of the run), `len` long, shelf
   * boards `depth` deep; tiers: [y of the board, height of the goods, strip].
   */
  const shelves = (n: N, u: number, v: number, len: number, depth: number, tiers: [number, number, number][], lit = false) => {
    const [nu, nv] = n2(n);
    const along = n === '-v' || n === '+v';
    for (const [y, h, k] of tiers) {
      c.box(M.white, u - nu * depth / 2, v - nv * depth / 2, y - 0.012, along ? len : depth, 0.024, along ? depth : len);
      tier(n, u - nu * 0.03, v - nv * 0.03, len - 0.04, y, h, depth - 0.06, k, lit);
    }
  };

  /** Gondola: double-sided run along u at v (front face -v, back face +v), 0.72 deep, 1.4 high. */
  const gondola = (u0: number, u1: number, v: number, front: number[], back: number[]) => {
    const len = u1 - u0, u = (u0 + u1) / 2, half = 0.36;
    c.box(M.white, u, v, 0.7, len, 1.4, 0.06); // the pegboard spine
    c.box(M.dark, u, v, 0.05, len, 0.1, 0.7); // kick plate
    for (const e of [-1, 1]) c.box(M.white, e > 0 ? u1 - 0.015 : u0 + 0.015, v, 0.7, 0.03, 1.4, 0.72); // end uprights
    const ys = [0.12, 0.4, 0.66, 0.92, 1.18];
    const hs = [0.25, 0.22, 0.22, 0.22, 0.2];
    // each face in two halves (two categories side by side)
    for (const [side, cats] of [[-1, front], [1, back]] as [number, number[]][]) {
      const n: N = side < 0 ? '-v' : '+v';
      cats.forEach((k, i) => {
        const a = u0 + (len * i) / cats.length, b = u0 + (len * (i + 1)) / cats.length;
        shelves(n, (a + b) / 2, v + side * half, b - a - 0.03, half - 0.03, ys.map((y, j) => [y, hs[j], j === 0 && (k === S.CUPS || k === S.BOXES) ? S.BAGS : k]));
      });
    }
    // top: a lip and the goods overflow on top
    c.box(M.white, u, v, 1.41, len, 0.02, 0.72);
    c.solid(u, v, len, 0.72, 1.42);
  };

  /** End cap: shelving facing n at the end of a gondola, with a promotion card on top. */
  const endCap = (n: N, u: number, v: number, promo: number) => {
    const [nu] = n2(n);
    c.box(M.white, u - nu * 0.2, v, 0.7, 0.4, 1.4, 0.72);
    shelves(n, u, v, 0.66, 0.36, [[0.12, 0.26, S.BAGS], [0.45, 0.22, S.BOXES], [0.75, 0.22, S.BOXES], [1.05, 0.24, S.DRINKS]]);
    c.face(G.goods, n, u + nu * 0.01, v, 0.7, 1.42, 1.6, cellUV(C.SIGNS_B, 0, promo * 0.25, 1, promo * 0.25 + 0.25));
    // a clip strip of small bags down the side
    c.face(G.goods, n, u + nu * 0.015, v + 0.39, 0.08, 0.6, 1.3, stripUV(S.BAGS, 0.08, R));
    c.solid(u - nu * 0.2, v, 0.4, 0.72, 1.6);
  };

  /** Ice-cream chest: white body, sliding glass lids, the bins seen through them. */
  const iceChest = (u: number, v: number, su: number, sv: number) => {
    c.box(M.white, u, v, 0.42, su, 0.84, sv);
    c.quad(G.lit, [u - su / 2 + 0.05, 0.72, v - sv / 2 + 0.05], [u + su / 2 - 0.05, 0.72, v - sv / 2 + 0.05], [u + su / 2 - 0.05, 0.72, v + sv / 2 - 0.05], [u - su / 2 + 0.05, 0.72, v + sv / 2 - 0.05], ...uvQuad(cellUV(C.ICE)));
    c.box(M.glass, u, v, 0.86, su - 0.04, 0.012, sv - 0.04);
    c.box(M.steel, u, v, 0.865, 0.03, 0.02, sv);
    c.solid(u, v, su, sv, 0.88);
  };

  /** Glass-door coolers: housing across `len` at the wall behind v (doors face -v), drinks then alcohol. */
  const coolers = (u0: number, u1: number, vWall: number, alcohol: number) => {
    const len = u1 - u0, depth = 0.78, vf = vWall - depth, nd = Math.max(1, Math.floor(len / 0.72)), dw = len / nd;
    c.box(M.fascia, (u0 + u1) / 2, vWall - depth / 2, 2.25, len, 0.3, depth);
    c.face(G.goods, '-v', (u0 + u1) / 2, vf - 0.005, Math.min(len - 0.2, 1.6), 2.13, 2.37, cellUV(C.SIGNS_A, 0, 0.5, 1, 0.75));
    for (let i = 0; i < nd; i++) {
      const u = u0 + (i + 0.5) * dw, k = i >= nd - alcohol ? S.ALCOHOL : S.DRINKS;
      // inside: five shelves of goods, lit, set back from the glass
      for (let j = 0; j < 5; j++) {
        const y = 0.12 + j * 0.39;
        c.box(M.steel, u, vf + 0.4, y - 0.01, dw - 0.06, 0.015, 0.62);
        tier('-v', u, vf + 0.14, dw - 0.08, y, 0.3, 0.5, k, true, false);
      }
      c.face(M.dark, '-v', u, vWall - 0.03, dw, 0, 2.1);
      // the door: frame, glass, handle
      c.box(M.steel, u - dw / 2 + 0.02, vf, 1.05, 0.04, 2.1, 0.06);
      c.box(M.glass, u, vf - 0.01, 1.05, dw - 0.06, 2.02, 0.012);
      c.box(M.stainless, u + dw / 2 - 0.1, vf - 0.05, 1.1, 0.025, 0.7, 0.025);
    }
    c.box(M.steel, u1 - 0.02, vf, 1.05, 0.04, 2.1, 0.06);
    c.box(M.steel, (u0 + u1) / 2, vf, 2.09, len, 0.04, 0.06);
    c.box(M.dark, (u0 + u1) / 2, vf + 0.05, 0.03, len, 0.06, 0.1);
    c.solid((u0 + u1) / 2, vWall - depth / 2, len, depth, 2.4);
  };

  /** Open chilled multideck against the wall at u (facing +u when e = -1), from v0 to v1. */
  const openCase = (e: number, v0: number, v1: number) => {
    const len = v1 - v0, v = (v0 + v1) / 2, uw = e * hw, n: N = e < 0 ? '+u' : '-u';
    const depth = 0.72;
    c.box(M.white, uw - e * depth / 2, v, 0.3, depth, 0.6, len); // base with the grille
    c.face(M.dark, n, uw - e * (depth + 0.002), v, len - 0.06, 0.06, 0.2);
    c.box(M.fascia, uw - e * 0.22, v, 2.05, 0.44, 0.3, len); // canopy
    c.face(G.goods, n, uw - e * 0.441, v, Math.min(len - 0.1, 1.5), 1.94, 2.16, cellUV(C.SIGNS_A, 0, 0.75, 1, 1));
    for (const vv of [v0, v1]) c.box(M.white, uw - e * depth / 2, vv, 1.1, depth, 2.2, 0.03);
    // stepped shelves, the top ones set further back
    const tiers: [number, number, number][] = [[0.62, 0.2, S.CHILLED], [0.92, 0.2, S.CHILLED], [1.22, 0.2, S.CHILLED], [1.52, 0.2, S.DRINKS]];
    tiers.forEach(([y, h, k], i) => {
      const dep = 0.62 - i * 0.08;
      c.box(M.steel, uw - e * dep / 2, v, y - 0.012, dep, 0.024, len - 0.06);
      tier(n, uw - e * (dep - 0.02), v, len - 0.1, y, h, dep - 0.06, k, true);
    });
    c.box(M.white, uw - e * 0.03, v, 1.1, 0.06, 2.2, len); // back panel
    c.solid(uw - e * depth / 2, v, depth, len, 2.2);
  };

  /** Cigarette display on the wall at u = e·hw (facing inwards), v0..v1: drawers under it. */
  const cigWall = (e: number, v0: number, v1: number) => {
    const len = v1 - v0, v = (v0 + v1) / 2, uw = e * hw, n: N = e > 0 ? '-u' : '+u';
    c.box(M.white, uw - e * 0.2, v, 0.5, 0.4, 1.0, len);
    c.box(M.fascia, uw - e * 0.12, v, 1.68, 0.24, 1.36, len);
    for (let j = 0; j < 4; j++) c.face(G.lit, n, uw - e * 0.245, v, len - 0.08, 1.06 + j * 0.3, 1.34 + j * 0.3, stripUV(S.CIGS, len, R));
    c.face(G.goods, n, uw - e * 0.25, v, Math.min(len - 0.1, 1.4), 2.28, 2.48, cellUV(C.SIGNS_B, 0, 0.75, 1, 1));
    c.solid(uw - e * 0.2, v, 0.4, len, 2.4);
  };

  /** Counter running along v at u (customer side -e·u... the clerk on the +e side), v0..v1. */
  const counterRun = (u: number, v0: number, v1: number, e: number) => {
    const len = v1 - v0, v = (v0 + v1) / 2, n: N = e > 0 ? '-u' : '+u';
    c.box(M.white, u, v, 0.47, 0.58, 0.94, len);
    c.box(M.counterTop, u, v, 0.955, 0.64, 0.03, len + 0.04);
    c.face(G.goods, n, u - e * 0.292, v + len * 0.15, Math.min(0.9, len * 0.5), 0.12, 0.9, cellUV(C.FRONT));
    // sweets in a tilted rack on the customer side
    c.face(G.goods, n, u - e * 0.3, v - len * 0.28, Math.min(0.7, len * 0.35), 0.55, 0.9, cellUV(C.SWEETS));
    // till and card reader facing the customer, the clerk's screen
    c.box(M.dark, u + e * 0.08, v + 0.15, 1.03, 0.3, 0.12, 0.32);
    c.face(M.pos, n, u - e * 0.075, v + 0.15, 0.26, 1.09, 1.31);
    c.box(M.dark, u + e * 0.1, v + 0.15, 1.2, 0.03, 0.2, 0.2);
    c.box(M.dark, u - e * 0.18, v - 0.2, 1.0, 0.1, 0.06, 0.14);
    // hot-snack warmer at the end nearest the customers
    const wv = v0 + 0.3;
    c.box(M.glass, u, wv, 1.18, 0.5, 0.42, 0.44);
    c.box(M.stainless, u, wv, 1.4, 0.52, 0.03, 0.46);
    c.face(G.lit, n, u - e * 0.18, wv, 0.42, 0.98, 1.36, cellUV(C.HOTSNACK));
    c.solid(u, v, 0.58, len, 1.0);
  };

  /** Microwaves and the hot-water dispenser on a cabinet against the glass (u0..u0+1.0). */
  const hotCorner = (u: number, v: number) => {
    c.box(M.white, u, v, 0.45, 1.0, 0.9, 0.5);
    for (const e of [-1, 1]) {
      c.box(M.white, u + e * 0.25, v + 0.02, 1.07, 0.46, 0.32, 0.4);
      c.face(G.goods, '+v', u + e * 0.25, v + 0.222, 0.44, 0.92, 1.22, cellUV(C.MICRO, 0, 0, 1, 0.5));
    }
    // dispenser on the end, waste bins under the cabinet
    c.box(M.stainless, u, v + 0.05, 1.42, 0.3, 0.36, 0.3);
    c.face(G.goods, '+v', u, v + 0.202, 0.3, 1.24, 1.6, cellUV(C.MICRO, 0, 0.5, 1, 1));
    c.face(M.dark, '+v', u, v + 0.252, 0.9, 0.08, 0.7);
    c.solid(u, v, 1.0, 0.5, 1.6);
  };

  /** Standing ledge against the glass from u0 to u1 (stools when `stools`). */
  const ledge = (u0: number, u1: number, stools: boolean) => {
    const u = (u0 + u1) / 2, len = u1 - u0;
    c.box(M.counterTop, u, 0.22, 1.04, len, 0.04, 0.34);
    for (const uu of [u0 + 0.05, u1 - 0.05]) c.box(M.steel, uu, 0.2, 0.52, 0.03, 1.02, 0.03);
    c.solid(u, 0.2, len, 0.34, 1.06);
    if (stools) for (let uu = u0 + 0.35; uu < u1 - 0.2; uu += 0.6) {
      c.box(M.steel, uu, 0.62, 0.36, 0.04, 0.72, 0.04);
      c.box(M.dark, uu, 0.62, 0.74, 0.34, 0.05, 0.34);
      c.box(M.steel, uu, 0.62, 0.02, 0.36, 0.03, 0.36);
    }
  };

  /** A double-sided sign hung from the ceiling over the aisle. */
  const hanging = (u: number, v: number, w: number, k: number, r: number) => {
    for (const e of [-1, 1]) c.box(M.dark, u + e * (w / 2 - 0.05), v, 2.45, 0.01, 0.3, 0.01);
    c.face(G.goods, '-v', u, v - 0.004, w, 2.08, 2.3, cellUV(k, 0, r * 0.25, 1, r * 0.25 + 0.25));
    c.face(G.goods, '+v', u, v + 0.004, w, 2.08, 2.3, cellUV(k, 0, r * 0.25, 1, r * 0.25 + 0.25));
  };

  if (!cvsKiosk(2 * hw, d)) {
    // ---------------- walk-in store
    const cu = hw - 1.35; // counter middle (u)
    const backV = d;
    cigWall(1, 0.3, backV - 0.75);
    // the staff door in the back corner behind the clerk
    c.face(M.steel, '-v', hw - 0.75, backV - 0.04, 0.8, 0, 2.05);
    counterRun(cu, 0.45, Math.min(2.25, backV - 1.1), 1);
    c.clerk(hw - 0.62, 1.25, '-u');
    c.sell(cu - 0.75, 1.2);
    // back wall coolers up to the counter's corner; the last two doors beer and soju
    const coolEnd = hw - 1.75;
    coolers(-hw + 0.04, coolEnd, backV - 0.02, 2);
    // open chilled case on the far side wall
    const caseV0 = 0.75, caseV1 = backV - 0.86;
    // (a long run: lunch boxes and gimbap by the door, the dairy multideck beyond them)
    const caseLen = caseV1 - caseV0;
    if (caseLen > 2.3) {
      const cut = caseV0 + Math.max(0.9, caseLen * 0.36);
      openCase(-1, caseV0, cut);
      dairyCase(c, -1, cut, caseV1);
    } else if (caseLen > 1.2) dairyCase(c, -1, caseV0, caseV1);
    else if (caseLen > 0.9) openCase(-1, caseV0, caseV1);
    // gondola between the aisles
    const gv = backV - 0.78 - 0.85 - 0.36;
    let g0 = -hw + 0.72 + 0.82, g1 = cu - 0.29 - 0.85;
    const hasChest = g1 - g0 >= 2.4;
    if (hasChest) {
      iceChest(g0 + 0.48, gv, 0.92, 0.7);
      g0 += 1.0;
    }
    if (g1 - g0 >= 0.9) {
      const half = g1 - g0 >= 1.8;
      gondola(g0, g1 - 0.42, gv, half ? [S.CUPS, S.BAGS] : [S.CUPS], half ? [S.DAILY, S.BOXES] : [S.BOXES]);
      endCap('+u', g1, gv, (R() * 2) | 0 ? 1 : 2);
      g1 -= 0.42;
    } else if (!hasChest) iceChest((g0 + g1) / 2, gv, Math.max(0.7, g1 - g0), 0.66);
    hanging((g0 + g1) / 2, gv - 0.85, 1.1, C.SIGNS_A, 0);
    // window side: microwaves and hot water left of the door, the ledge beyond them
    const doorL = c.du - c.door / 2;
    const hu = doorL - 0.62;
    if (hu - 0.5 > -hw + 0.1) {
      hotCorner(hu, 0.3);
      if (hu - 0.55 - (-hw + 0.15) > 0.8) ledge(-hw + 0.15, hu - 0.55, d >= 3.75);
    }
  } else {
    // ---------------- kiosk: counter across the open front
    const v0 = 0.25, v1 = 0.85;
    const cl = 2 * hw - 1.0;
    c.box(M.white, -0.4 + 0, (v0 + v1) / 2, 0.47, cl, 0.94, v1 - v0);
    c.box(M.counterTop, -0.4, (v0 + v1) / 2, 0.955, cl + 0.04, 0.03, v1 - v0 + 0.06);
    c.face(G.goods, '-v', -0.4 - cl * 0.25, v0 - 0.003, Math.min(1.2, cl * 0.45), 0.12, 0.9, cellUV(C.FRONT));
    c.face(G.goods, '-v', -0.4 + cl * 0.22, v0 - 0.003, Math.min(1.0, cl * 0.4), 0.5, 0.9, cellUV(C.SWEETS));
    c.solid(-0.4, (v0 + v1) / 2, cl, v1 - v0, 1.0);
    // on the counter: till, hot-snack warmer, a tray of gum
    c.box(M.dark, 0.2, 0.6, 1.03, 0.32, 0.12, 0.3);
    c.face(M.pos, '-v', 0.2, 0.44, 0.26, 1.09, 1.31);
    const wu = -hw + 0.8;
    c.box(M.glass, wu, 0.55, 1.18, 0.5, 0.42, 0.44);
    c.box(M.stainless, wu, 0.55, 1.4, 0.52, 0.03, 0.46);
    c.face(G.lit, '-v', wu, 0.36, 0.42, 0.98, 1.36, cellUV(C.HOTSNACK));
    c.quad(G.goods, [-0.5, 0.98, 0.3], [-0.1, 0.98, 0.3], [-0.1, 1.06, 0.55], [-0.5, 1.06, 0.55], ...uvQuad(cellUV(C.SWEETS, 0, 0, 1, 0.25)));
    // the lift-up flap at the +u end where the clerk gets in
    c.box(M.white, hw - 0.5, (v0 + v1) / 2, 0.47, 0.9, 0.94, 0.04);
    c.clerk(0.2, 1.35, '-v');
    c.sell(0.2, -0.45);
    // back wall: snack shelves low, cigarettes above
    shelves('-v', 0, d - 0.43, 2 * hw - 0.1, 0.4, [[0.1, 0.24, S.BAGS], [0.4, 0.22, S.BOXES], [0.68, 0.22, S.BOXES]]);
    c.box(M.fascia, 0, d - 0.12, 1.68, 2 * hw - 0.1, 1.36, 0.24);
    for (let j = 0; j < 4; j++) c.face(G.lit, '-v', 0, d - 0.245, 2 * hw - 0.2, 1.06 + j * 0.3, 1.34 + j * 0.3, stripUV(S.CIGS, 2 * hw - 0.2, R));
    c.solid(0, d - 0.2, 2 * hw - 0.1, 0.4, 2.4);
    // side walls: a two-door cooler on +u, ramyeon and daily goods on -u
    const sv0 = v1 + 0.15, sv1 = d - 0.45;
    if (sv1 - sv0 > 0.6) {
      const len = sv1 - sv0, sv = (sv0 + sv1) / 2;
      c.box(M.fascia, hw - 0.36, sv, 1.05, 0.72, 2.1, len);
      for (let j = 0; j < 5; j++) tier('-u', hw - 0.6, sv, len - 0.1, 0.12 + j * 0.39, 0.3, 0.4, j > 3 ? S.ALCOHOL : S.DRINKS, true, false);
      c.box(M.glass, hw - 0.73, sv, 1.05, 0.012, 2.0, len - 0.06);
      c.box(M.steel, hw - 0.73, sv, 1.05, 0.05, 2.1, 0.04);
      c.solid(hw - 0.36, sv, 0.72, len, 2.1);
      shelves('+u', -hw + 0.4, sv, len, 0.36, [[0.1, 0.25, S.BAGS], [0.42, 0.24, S.CUPS], [0.74, 0.24, S.CUPS], [1.06, 0.22, S.DAILY], [1.36, 0.22, S.DAILY]]);
      c.box(M.white, -hw + 0.02, sv, 0.85, 0.04, 1.7, len);
      c.solid(-hw + 0.2, sv, 0.4, len, 1.7);
    }
    // rolling shutter housing over the opening
    c.box(M.shutter, -0.4, 0.05, 2.45, cl + 0.6, 0.22, 0.12);
    // out in the hall: ice-cream chest and wire racks either side of the counter's front
    iceChest(-hw + 0.55, -0.45, 0.9, 0.62);
    for (const ru of [hw - 0.55]) {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) c.box(M.white, ru + a * 0.44, -0.36 + b * 0.19, 0.83, 0.024, 1.66, 0.024);
      ([[0.14, 0.26, S.BAGS], [0.5, 0.24, S.BAGS], [0.86, 0.22, S.BOXES], [1.2, 0.24, S.DRINKS]] as [number, number, number][]).forEach(([y, h, k]) => {
        c.box(M.white, ru, -0.36, y - 0.01, 0.9, 0.016, 0.4);
        tier('-v', ru, -0.55, 0.86, y, h, 0.36, k, false, false);
      });
      c.solid(ru, -0.36, 0.92, 0.42, 1.66);
    }
  }
}

const uvQuad = (r: [number, number, number, number]): [number[], number[], number[], number[]] => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
