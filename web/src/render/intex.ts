// Textures and materials of the shop interiors (render/interiors.ts), all drawn here on first use
// and shared by every shop that uses them: deco tile and epoxy floors, wallpaper, white kitchen
// tile, exposed brick and concrete, the mineral-fibre ceiling board, stainless tables with a grill
// well, drum tables, vinyl stools and sofas, menu boards in Korean with prices, monitors,
// karaoke screens, shelves of goods and medicines, racks of clothes, the estate agent's listings.
//
// Nothing here is a photograph: every pattern is drawn from the look of the reference photos
// (seen only, never used as an image). A texture is painted when the GPU first uploads it and its
// canvas let go after (render/bmtex.ts lazyCanvasTexture), so the first screen pays nothing.
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';

const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export type Draw = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void;

function speckle(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, col: string, a: number, s = 2) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r() * a;
    g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
  g.globalAlpha = 1;
}

function grid(g: CanvasRenderingContext2D, w: number, h: number, sx: number, sy: number, col: string, lw: number, stagger = false) {
  g.fillStyle = col;
  for (let y = 0; y < h; y += sy) {
    g.fillRect(0, y, w, lw);
    const o = stagger && (y / sy) % 2 ? sx / 2 : 0;
    for (let x = o; x < w + sx; x += sx) g.fillRect(x, y, lw, sy);
  }
}

/** Each tile its own shade (a floor of deco tiles is never one colour). */
function tiles(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, sx: number, sy: number, base: [number, number, number], vary: number, joint: string) {
  for (let y = 0; y < h; y += sy)
    for (let x = 0; x < w; x += sx) {
      const k = (r() - 0.5) * vary;
      g.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k * 0.9})`;
      g.fillRect(x, y, sx, sy);
    }
  grid(g, w, h, sx, sy, joint, 2);
}

function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, weight = 700, align: CanvasTextAlign = 'left', maxW?: number) {
  g.font = `${weight} ${px}px ${FONT}`;
  g.fillStyle = col;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y, maxW);
}

const wonStr = (n: number) => n.toLocaleString('ko-KR');

/** A menu board: a title and lines of dish and price. */
function menuBoard(title: string, items: [string, number][], bg: string, fg: string, accent: string, frame: string): Draw {
  return (g, r, w, h) => {
    g.fillStyle = frame;
    g.fillRect(0, 0, w, h);
    g.fillStyle = bg;
    g.fillRect(8, 8, w - 16, h - 16);
    speckle(g, r, w, h, 400, '#000', 0.05);
    text(g, title, w / 2, 40, 34, accent, 900, 'center');
    g.fillStyle = accent;
    g.fillRect(30, 66, w - 60, 3);
    const rows = Math.ceil(items.length / 2);
    const lh = (h - 100) / Math.max(rows, 1);
    items.forEach(([n, p], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x0 = 26 + col * (w / 2), y = 94 + row * lh + lh / 2 - 8;
      text(g, n, x0, y, 22, fg, 700, 'left', w / 2 - 110);
      text(g, wonStr(p), x0 + w / 2 - 50, y, 22, accent, 800, 'right');
    });
  };
}

export const MENUS: Record<string, [string, [string, number][]]> = {
  snack: ['MENU', [['떡볶이', 4500], ['순대', 4500], ['모둠튀김', 5000], ['야채김밥', 3500], ['참치김밥', 4500], ['라볶이', 6000], ['어묵', 1000], ['쫄면', 7000], ['라면', 4500], ['치즈김밥', 4500]]],
  diner: ['오늘의 메뉴', [['김치찌개', 9000], ['된장찌개', 9000], ['제육볶음', 10000], ['순두부찌개', 9000], ['비빔밥', 9500], ['돼지국밥', 9500], ['공기밥', 1000], ['계란말이', 8000], ['육개장', 10000], ['소주·맥주', 5000]]],
  bbq: ['메뉴판', [['삼겹살 (150g)', 16000], ['목살 (150g)', 16000], ['갈매기살', 17000], ['껍데기', 9000], ['된장찌개', 3000], ['냉면', 6000], ['공기밥', 1000], ['계란찜', 4000], ['소주', 5000], ['맥주', 5000]]],
  cafe: ['COFFEE', [['아메리카노', 3500], ['카페라테', 4500], ['바닐라라테', 5000], ['콜드브루', 4500], ['녹차라테', 5000], ['자몽에이드', 5500], ['크루아상', 3800], ['치즈케이크', 6500], ['허니브레드', 7000], ['ICE +500', 500]]],
  pub: ['생맥주 · 안주', [['생맥주 500cc', 4500], ['생맥주 1700cc', 14000], ['소주', 5000], ['후라이드치킨', 18000], ['골뱅이무침', 17000], ['감자튀김', 9000], ['노가리', 8000], ['계란말이', 12000], ['오징어땅콩', 7000], ['과일화채', 19000]]],
  salon: ['PRICE', [['커트', 15000], ['남성 커트', 13000], ['펌', 60000], ['염색', 50000], ['클리닉', 30000], ['드라이', 15000], ['앞머리 커트', 5000], ['두피 스케일링', 25000]]],
  pc: ['요금 · 먹거리', [['1시간', 1500], ['3시간', 4000], ['5시간', 6000], ['라면', 4000], ['볶음밥', 5500], ['핫도그', 3000], ['음료', 2000], ['과자', 1500]]],
  karaoke: ['이용 요금', [['1시간 (평일)', 18000], ['1시간 (주말)', 22000], ['30분 추가', 9000], ['음료', 2000], ['코인 1곡', 500], ['코인 4곡', 2000]]],
  office: ['매물 안내', [['원룸 월세 500/55', 0], ['투룸 전세 2억', 0], ['오피스텔 월세 1000/70', 0], ['상가 임대 문의', 0], ['아파트 매매 상담', 0], ['신축 빌라 분양', 0]]],
};

// ------------------------------------------------------------------ the textures
interface TexDef {
  w: number;
  h: number;
  draw: Draw;
  /** Repeats (floors, walls) rather than one picture over the face. */
  rep?: boolean;
}

const T: Record<string, TexDef> = {
  // floors
  floorTile: { w: 256, h: 256, rep: true, draw: (g, r, w, h) => tiles(g, r, w, h, 64, 64, [214, 206, 190], 14, 'rgba(120,112,98,0.6)') },
  floorWood: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      for (let y = 0; y < h; y += 32) {
        let x = -r() * 120;
        while (x < w) {
          const l = 90 + r() * 120, v = 125 + r() * 35;
          g.fillStyle = `rgb(${v + 40},${v + 12},${v - 22})`;
          g.fillRect(x, y, l, 32);
          for (let k = 0; k < 6; k++) {
            g.strokeStyle = `rgba(80,50,26,${0.12 + r() * 0.15})`;
            g.beginPath();
            const yy = y + 4 + r() * 24;
            g.moveTo(x, yy);
            g.bezierCurveTo(x + l / 3, yy + r() * 3, x + (2 * l) / 3, yy - r() * 3, x + l, yy);
            g.stroke();
          }
          g.fillStyle = 'rgba(50,30,16,0.7)';
          g.fillRect(x, y, 2, 32);
          x += l;
        }
        g.fillStyle = 'rgba(50,30,16,0.6)';
        g.fillRect(0, y + 31, w, 1);
      }
    },
  },
  floorEpoxy: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#8f9690';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 4000, '#c9cec8', 0.35, 1.5);
      speckle(g, r, w, h, 3000, '#5c625d', 0.3, 1.5);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = `rgba(40,44,40,${0.04 + r() * 0.06})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 10 + r() * 40, 6 + r() * 20, r() * 3, 0, 7);
        g.fill();
      }
    },
  },
  floorDark: { w: 256, h: 256, rep: true, draw: (g, r, w, h) => tiles(g, r, w, h, 128, 64, [62, 56, 52], 10, 'rgba(20,18,16,0.8)') },
  floorCarpet: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#2b2d3a';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 6000, '#4a4c63', 0.5, 1);
      g.strokeStyle = 'rgba(120,96,150,0.35)';
      g.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(r() * w, r() * h, 20 + r() * 40, 0, 7);
        g.stroke();
      }
    },
  },
  floorWhite: { w: 256, h: 256, rep: true, draw: (g, r, w, h) => tiles(g, r, w, h, 128, 128, [226, 226, 222], 6, 'rgba(150,150,146,0.5)') },
  // walls
  wallPaper: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#e7e0cf';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 2000, '#cfc6b0', 0.3);
      g.strokeStyle = 'rgba(190,178,150,0.35)';
      for (let y = 0; y < h; y += 32)
        for (let x = 0; x < w; x += 32) {
          g.beginPath();
          g.arc(x + ((y / 32) % 2) * 16, y, 5, 0, 7);
          g.stroke();
        }
    },
  },
  wallTile: { w: 256, h: 256, rep: true, draw: (g, r, w, h) => tiles(g, r, w, h, 64, 32, [236, 236, 232], 5, 'rgba(160,160,156,0.8)') },
  wallWood: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      for (let x = 0; x < w; x += 32) {
        const v = 100 + r() * 30;
        g.fillStyle = `rgb(${v + 40},${v + 14},${v - 18})`;
        g.fillRect(x, 0, 32, h);
        for (let k = 0; k < 8; k++) {
          g.strokeStyle = `rgba(60,36,18,${0.1 + r() * 0.15})`;
          g.beginPath();
          const xx = x + 3 + r() * 26;
          g.moveTo(xx, 0);
          g.bezierCurveTo(xx + r() * 4 - 2, h / 3, xx + r() * 4 - 2, (2 * h) / 3, xx, h);
          g.stroke();
        }
        g.fillStyle = 'rgba(30,18,8,0.7)';
        g.fillRect(x, 0, 2, h);
      }
    },
  },
  wallBrick: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#6f6a62';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 21) {
        const o = (y / 21) % 2 ? 32 : 0;
        for (let x = -o; x < w; x += 64) {
          const v = r();
          g.fillStyle = `rgb(${120 + v * 40},${58 + v * 22},${44 + v * 14})`;
          g.fillRect(x + 2, y + 2, 60, 17);
        }
      }
      speckle(g, r, w, h, 2500, '#2a1a12', 0.3);
    },
  },
  wallConcrete: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#a9aaa6';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 5000, '#8a8b87', 0.3, 1.5);
      speckle(g, r, w, h, 3000, '#c4c5c1', 0.3, 1.5);
      g.fillStyle = 'rgba(80,80,78,0.5)';
      g.fillRect(0, 127, w, 1);
      g.fillRect(127, 0, 1, h);
      // form-tie holes
      for (const [x, y] of [[32, 32], [96, 32], [160, 32], [224, 32], [32, 96], [96, 96], [160, 96], [224, 96]])
        for (const oy of [0, 128]) {
          g.fillStyle = 'rgba(60,60,58,0.7)';
          g.beginPath();
          g.arc(x, y + oy, 4, 0, 7);
          g.fill();
        }
    },
  },
  wallDark: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#1d1e26';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 2000, '#3a3c4a', 0.4);
      // the LED strip at chair height
      const gr = g.createLinearGradient(0, 150, 0, 170);
      gr.addColorStop(0, 'rgba(70,140,200,0)');
      gr.addColorStop(0.5, 'rgba(110,180,230,0.8)');
      gr.addColorStop(1, 'rgba(70,140,200,0)');
      g.fillStyle = gr;
      g.fillRect(0, 150, w, 20);
    },
  },
  wallParty: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#2c1f38';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = ['#c9a3e0', '#7fd3e6', '#e0c77a', '#e08fb0'][Math.floor(r() * 4)];
        g.globalAlpha = 0.3 + r() * 0.5;
        g.beginPath();
        const x = r() * w, y = r() * h, s = 3 + r() * 9;
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2, rr = k % 2 ? s / 2.4 : s;
          g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        g.fill();
      }
      g.globalAlpha = 1;
    },
  },
  wallWhite: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#ecebe6';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 1500, '#d6d4cc', 0.3);
    },
  },
  ceiling: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#e9e7df';
      g.fillRect(0, 0, w, h);
      // 300 x 600 mineral-fibre boards with their pinholes
      speckle(g, r, w, h, 5000, '#a9a69c', 0.5, 1);
      grid(g, w, h, 128, 64, '#c9c6bc', 2);
    },
  },
  ceilingDark: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#25262a';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 2000, '#3c3d42', 0.5);
      g.fillStyle = '#4a4b50';
      for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 6, h);
    },
  },
  // furniture
  steel: {
    w: 128, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#b8bcbf';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 600; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(70,74,78,0.15)';
        g.fillRect(0, r() * h, w, 1);
      }
      speckle(g, r, w, h, 200, '#6a6e72', 0.3);
    },
  },
  grillTop: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      // a round stainless table top with the charcoal well and its grate in the middle
      g.fillStyle = '#8d9194';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.04 + r() * 0.1})`;
        g.beginPath();
        g.arc(128, 128, 30 + r() * 98, 0, 7);
        g.stroke();
      }
      g.fillStyle = '#1c1b1a';
      g.beginPath();
      g.arc(128, 128, 54, 0, 7);
      g.fill();
      g.strokeStyle = '#6a5a4a';
      g.lineWidth = 3;
      for (let x = 80; x <= 176; x += 9) {
        g.beginPath();
        g.moveTo(x, 128 - Math.sqrt(Math.max(0, 52 * 52 - (x - 128) ** 2)));
        g.lineTo(x, 128 + Math.sqrt(Math.max(0, 52 * 52 - (x - 128) ** 2)));
        g.stroke();
      }
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(${200 + r() * 55},${60 + r() * 60},20,${0.3 + r() * 0.5})`;
        g.beginPath();
        g.arc(128 + (r() - 0.5) * 80, 128 + (r() - 0.5) * 80, 2 + r() * 4, 0, 7);
        g.fill();
      }
      speckle(g, r, w, h, 300, '#3a3020', 0.25);
    },
  },
  drum: {
    w: 256, h: 128, rep: true,
    draw: (g, r, w, h) => {
      // an oil drum turned table: paint over steel, the rolling hoops, rust
      g.fillStyle = '#4c5a52';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 2000, '#2c3530', 0.4);
      for (const y of [h * 0.3, h * 0.66]) {
        g.fillStyle = '#323b36';
        g.fillRect(0, y - 4, w, 8);
        g.fillStyle = 'rgba(200,210,200,0.25)';
        g.fillRect(0, y - 5, w, 2);
      }
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(130,64,30,${0.2 + r() * 0.5})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 2 + r() * 10, 1 + r() * 5, 0, 0, 7);
        g.fill();
      }
    },
  },
  woodTop: {
    w: 256, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#9b6e45';
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(70,40,18,${0.1 + r() * 0.2})`;
        g.beginPath();
        const y = r() * h;
        g.moveTo(0, y);
        g.bezierCurveTo(w / 3, y + r() * 8 - 4, (2 * w) / 3, y + r() * 8 - 4, w, y);
        g.stroke();
      }
      speckle(g, r, w, h, 300, '#f0d8b0', 0.15);
    },
  },
  laminate: {
    w: 128, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#d8d2c2';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 1500, '#b9b2a0', 0.4, 1);
    },
  },
  vinylRed: {
    w: 128, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#8e2c2a';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 1500, '#5a1716', 0.4, 1);
      g.fillStyle = 'rgba(255,220,210,0.18)';
      for (let y = 8; y < h; y += 32) g.fillRect(0, y, w, 2);
    },
  },
  vinylBlack: {
    w: 128, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#25242a';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 1500, '#45434c', 0.4, 1);
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      for (let x = 0; x < w; x += 32) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
    },
  },
  fabric: {
    w: 128, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#6b6a5e';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        g.fillStyle = `rgba(255,255,240,${0.04 + r() * 0.05})`;
        g.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 2) {
        g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`;
        g.fillRect(x, 0, 1, h);
      }
    },
  },
  plastic: {
    w: 64, h: 64, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#d9dcd8';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 300, '#a9aca8', 0.3, 1);
    },
  },
  blackMetal: {
    w: 64, h: 64, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#2a2b2d';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 400, '#55575a', 0.35, 1);
    },
  },
  counterFront: {
    w: 256, h: 128, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#e4ddcc';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) {
        g.fillStyle = 'rgba(120,110,90,0.45)';
        g.fillRect(x, 0, 2, h);
      }
      g.fillStyle = '#6d5b45';
      g.fillRect(0, h - 10, w, 10);
      speckle(g, r, w, h, 600, '#a39985', 0.2);
    },
  },
  light: {
    w: 64, h: 64,
    draw: (g, _r, w, h) => {
      g.fillStyle = '#f7f6ee';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#c8c8c0';
      g.lineWidth = 3;
      g.strokeRect(1, 1, w - 2, h - 2);
    },
  },
  glassCase: {
    w: 128, h: 128,
    draw: (g, r, w, h) => {
      // a fryer's glass case: the fried things heaped on trays
      g.fillStyle = '#3a3330';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgb(${190 + r() * 50},${120 + r() * 50},${40 + r() * 30})`;
        g.beginPath();
        g.ellipse(r() * w, 30 + r() * (h - 40), 4 + r() * 9, 3 + r() * 5, r() * 3, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(0, 0, w, 12);
    },
  },
  sauce: {
    w: 128, h: 128,
    draw: (g, r, w, h) => {
      // the long pan of tteokbokki in its red sauce, fish cakes and eggs
      g.fillStyle = '#a3261b';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgb(${220 + r() * 30},${150 + r() * 40},${120 + r() * 30})`;
        g.save();
        g.translate(r() * w, r() * h);
        g.rotate(r() * 3);
        g.fillRect(-6, -2, 12, 4);
        g.restore();
      }
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#f2ecd8';
        g.beginPath();
        g.ellipse(r() * w, r() * h, 6, 4, 0, 0, 7);
        g.fill();
      }
      speckle(g, r, w, h, 400, '#5a0f0a', 0.35);
    },
  },
  fridge: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      // a drinks fridge: green soju bottles, brown beer, cans
      g.fillStyle = '#1b2224';
      g.fillRect(0, 0, w, h);
      for (let s = 0; s < 4; s++) {
        const y0 = 10 + s * 62;
        g.fillStyle = '#c9d2d4';
        g.fillRect(0, y0 + 56, w, 4);
        for (let x = 6; x < w - 10; x += 14) {
          const k = (s + Math.floor(x / 60)) % 3;
          g.fillStyle = k === 0 ? '#3f8a52' : k === 1 ? '#6a3b18' : '#c7ccd2';
          g.fillRect(x, y0 + 10, 10, 46);
          g.fillRect(x + 3, y0 + 2, 4, 10);
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.fillRect(x + 1, y0 + 30, 8, 9);
        }
      }
      g.fillStyle = 'rgba(200,230,255,0.1)';
      g.fillRect(0, 0, w, h);
    },
  },
  shelfGoods: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      g.fillStyle = '#e8e8e4';
      g.fillRect(0, 0, w, h);
      for (let s = 0; s < 5; s++) {
        const y0 = 4 + s * 50;
        g.fillStyle = '#b9bbbd';
        g.fillRect(0, y0 + 44, w, 6);
        let x = 2;
        while (x < w - 6) {
          const bw = 8 + r() * 18, bh = 18 + r() * 24;
          g.fillStyle = `hsl(${Math.floor(r() * 360)},${30 + r() * 40}%,${40 + r() * 30}%)`;
          g.fillRect(x, y0 + 44 - bh, bw - 1, bh);
          g.fillStyle = 'rgba(255,255,255,0.6)';
          g.fillRect(x + 2, y0 + 44 - bh * 0.7, bw - 5, 4);
          x += bw;
        }
      }
    },
  },
  meds: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      g.fillStyle = '#f2f2ef';
      g.fillRect(0, 0, w, h);
      for (let s = 0; s < 6; s++) {
        const y0 = 4 + s * 42;
        g.fillStyle = '#c8cacb';
        g.fillRect(0, y0 + 38, w, 4);
        let x = 2;
        while (x < w - 6) {
          const bw = 10 + r() * 14, bh = 16 + r() * 18;
          const hue = [205, 0, 140, 30, 260, 180][Math.floor(r() * 6)];
          g.fillStyle = '#fbfbf8';
          g.fillRect(x, y0 + 38 - bh, bw - 1, bh);
          g.fillStyle = `hsl(${hue},55%,45%)`;
          g.fillRect(x, y0 + 38 - bh, bw - 1, bh * 0.35);
          x += bw;
        }
      }
    },
  },
  clothesRack: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      // garments hanging side by side, seen from the front of the rail
      g.fillStyle = 'rgba(0,0,0,0)';
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#8a8d90';
      g.fillRect(0, 6, w, 5);
      let x = 0;
      const pal = ['#3b3f4a', '#d9d4c7', '#7a6a58', '#4e5d4a', '#a8485a', '#2f4e6a', '#c9b48e', '#5a4a6a', '#e7e3da', '#6a7a86'];
      while (x < w) {
        const cw = 8 + r() * 10;
        const len = 140 + r() * 100;
        g.fillStyle = pal[Math.floor(r() * pal.length)];
        g.fillRect(x, 12, cw - 1, len);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x + cw - 2, 12, 1, len);
        x += cw;
      }
    },
  },
  folded: {
    w: 128, h: 64,
    draw: (g, r, w, h) => {
      // folded tees stacked on a table
      let x = 0;
      while (x < w) {
        const c = `hsl(${Math.floor(r() * 360)},${15 + r() * 30}%,${30 + r() * 45}%)`;
        for (let y = h; y > 0; y -= 8) {
          g.fillStyle = c;
          g.fillRect(x, y - 7, 30, 7);
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x, y - 1, 30, 1);
        }
        x += 32;
      }
    },
  },
  monitor: {
    w: 256, h: 160,
    draw: (g, r, w, h) => {
      // a game on the screen: a lit field, a bar at the bottom
      g.fillStyle = '#111316';
      g.fillRect(0, 0, w, h);
      const gr = g.createLinearGradient(0, 8, 0, h - 8);
      gr.addColorStop(0, '#2a4a6a');
      gr.addColorStop(0.6, '#3a6a4a');
      gr.addColorStop(1, '#22301f');
      g.fillStyle = gr;
      g.fillRect(8, 8, w - 16, h - 22);
      for (let i = 0; i < 30; i++) {
        g.fillStyle = `rgba(${150 + r() * 100},${150 + r() * 100},${100 + r() * 80},0.6)`;
        g.fillRect(8 + r() * (w - 30), 30 + r() * (h - 60), 2 + r() * 14, 2 + r() * 10);
      }
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(8, h - 34, w - 16, 20);
      g.fillStyle = '#c7d64a';
      g.fillRect(14, h - 28, (w - 40) * (0.3 + r() * 0.6), 6);
    },
  },
  karaokeScreen: {
    w: 256, h: 160,
    draw: (g, r, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#2a3f6a');
      gr.addColorStop(1, '#6a3a5a');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) {
        g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 10 + r() * 30, 0, 7);
        g.fill();
      }
      text(g, '♪ 반주 중 ♪', w / 2, 30, 18, '#f2f0e6', 800, 'center');
      text(g, '바람이 불어오는 곳', w / 2, h - 52, 20, '#e8e4d0', 800, 'center');
      text(g, '그 길 끝에 서 있는 너', w / 2, h - 24, 20, '#9fd6e8', 800, 'center');
    },
  },
  tv: {
    w: 256, h: 160,
    draw: (g, r, w, h) => {
      // a ball game on the wall TV
      g.fillStyle = '#0d0e10';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3f7a3a';
      g.fillRect(6, 6, w - 12, h - 12);
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 2;
      g.strokeRect(30, 26, w - 60, h - 52);
      g.beginPath();
      g.moveTo(w / 2, 26);
      g.lineTo(w / 2, h - 26);
      g.stroke();
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 ? '#e8e4dc' : '#2a3a6a';
        g.fillRect(40 + r() * (w - 80), 36 + r() * (h - 72), 4, 8);
      }
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(10, 10, 80, 16);
      text(g, '2 : 1  후반 31\'', 50, 18, 11, '#ffffff', 700, 'center');
    },
  },
  mirror: {
    w: 128, h: 256,
    draw: (g, r, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#c9d3d6');
      gr.addColorStop(0.5, '#eef2f2');
      gr.addColorStop(1, '#aab6ba');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(50, 0);
      g.lineTo(10, 90);
      g.fill();
      g.strokeStyle = '#f6f2e0';
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
      speckle(g, r, w, h, 100, '#ffffff', 0.3);
    },
  },
  map: {
    w: 256, h: 192,
    draw: (g, r, w, h) => {
      // the district map on the agent's wall: blocks, roads, a few pins
      g.fillStyle = '#efe9d6';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f7f7f2';
      for (let i = 0; i < 14; i++) {
        g.lineWidth = 2 + r() * 6;
        g.beginPath();
        if (r() < 0.5) {
          const y = r() * h;
          g.moveTo(0, y);
          g.lineTo(w, y + (r() - 0.5) * 40);
        } else {
          const x = r() * w;
          g.moveTo(x, 0);
          g.lineTo(x + (r() - 0.5) * 40, h);
        }
        g.stroke();
      }
      speckle(g, r, w, h, 300, '#b9c7a6', 0.5, 6);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = '#b8402e';
        g.beginPath();
        g.arc(r() * w, r() * h, 4, 0, 7);
        g.fill();
      }
      g.strokeStyle = '#5a4a32';
      g.lineWidth = 6;
      g.strokeRect(0, 0, w, h);
    },
  },
  listings: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      // A4 listing sheets taped up in rows (전세 / 월세 / 매매 and the price)
      g.fillStyle = '#d9d6cc';
      g.fillRect(0, 0, w, h);
      const kinds = ['월세', '전세', '매매', '원룸', '투룸', '상가'];
      for (let y = 6; y < h - 50; y += 62)
        for (let x = 6; x < w - 40; x += 50) {
          g.fillStyle = '#fbfaf5';
          g.fillRect(x, y, 44, 56);
          text(g, kinds[Math.floor(r() * kinds.length)], x + 22, y + 13, 12, '#b0302a', 900, 'center');
          text(g, `${Math.floor(1 + r() * 9)}${r() < 0.5 ? '천' : '00'}/${Math.floor(30 + r() * 60)}`, x + 22, y + 32, 11, '#1d1d1d', 800, 'center');
          g.fillStyle = '#9a9a96';
          g.fillRect(x + 6, y + 44, 32, 2);
          g.fillRect(x + 6, y + 49, 24, 2);
        }
    },
  },
  poster: {
    w: 128, h: 192,
    draw: (g, r, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, `hsl(${Math.floor(r() * 360)},40%,55%)`);
      gr.addColorStop(1, `hsl(${Math.floor(r() * 360)},35%,30%)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.beginPath();
      g.arc(w / 2, h * 0.42, 34, 0, 7);
      g.fill();
      text(g, 'EVENT', w / 2, h * 0.78, 22, '#fffdf2', 900, 'center');
      text(g, '1+1', w / 2, h * 0.9, 16, '#fffdf2', 800, 'center');
    },
  },
  neon: {
    w: 256, h: 96,
    draw: (g, _r, w, h) => {
      g.fillStyle = '#0c0b10';
      g.fillRect(0, 0, w, h);
      g.shadowColor = '#f0b04a';
      g.shadowBlur = 16;
      text(g, '생맥주 BEER', w / 2, h / 2, 40, '#ffd896', 900, 'center');
      g.shadowBlur = 0;
    },
  },
  boxes: {
    w: 256, h: 256,
    draw: (g, r, w, h) => {
      // outdoor goods on the shelf: tent bags, boots, the canopy packs
      g.fillStyle = '#e2e0d8';
      g.fillRect(0, 0, w, h);
      for (let s = 0; s < 4; s++) {
        const y0 = 6 + s * 62;
        g.fillStyle = '#9da0a2';
        g.fillRect(0, y0 + 56, w, 5);
        let x = 4;
        while (x < w - 20) {
          const bw = 24 + r() * 30, bh = 26 + r() * 26;
          g.fillStyle = ['#4e6a4a', '#3a4a5e', '#7a5a3a', '#8a8e3a', '#5a5e62', '#b05a3a'][Math.floor(r() * 6)];
          g.beginPath();
          g.roundRect(x, y0 + 56 - bh, bw - 4, bh, 6);
          g.fill();
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x + 4, y0 + 56 - bh + 6, bw - 12, 3);
          x += bw;
        }
      }
    },
  },
  canopyCloth: {
    w: 256, h: 128, rep: true,
    draw: (g, r, w, h) => {
      // ripstop nylon in two colours, a cell rib every 32 px
      g.fillStyle = '#c85a2c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e9e2cf';
      for (let x = 0; x < w; x += 64) g.fillRect(x + 32, 0, 32, h);
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let y = 0; y < h; y += 6) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      for (let x = 0; x < w; x += 6) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
      speckle(g, r, w, h, 200, '#000', 0.1);
    },
  },
  lobbyStone: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      // polished granite slabs (the lobby floor and wall base)
      for (let y = 0; y < h; y += 128)
        for (let x = 0; x < w; x += 128) {
          const v = 150 + r() * 20;
          g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
          g.fillRect(x, y, 128, 128);
        }
      speckle(g, r, w, h, 7000, '#5c5650', 0.5, 2);
      speckle(g, r, w, h, 3000, '#e6e0d4', 0.4, 1.5);
      grid(g, w, h, 128, 128, 'rgba(60,56,50,0.7)', 2);
    },
  },
  elevator: {
    w: 128, h: 256, rep: true,
    draw: (g, r, w, h) => {
      // hairline stainless car walls, panels a metre wide
      g.fillStyle = '#a7abae';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,64,68,0.12)';
        g.fillRect(r() * w, 0, 1, h);
      }
      g.fillStyle = '#6a6e72';
      g.fillRect(w - 2, 0, 2, h);
    },
  },
  doorSteel: {
    w: 128, h: 256,
    draw: (g, r, w, h) => {
      g.fillStyle = '#9fa4a7';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(60,64,68,0.12)';
        g.fillRect(r() * w, 0, 1, h);
      }
      g.fillStyle = '#5a5e62';
      g.fillRect(w / 2 - 1, 0, 2, h);
    },
  },
  roofDeck: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      // green urethane waterproofing over the slab, scuffed and patched
      g.fillStyle = '#5f7e62';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 4000, '#486048', 0.35, 2);
      speckle(g, r, w, h, 2000, '#86a084', 0.3, 2);
      for (let i = 0; i < 10; i++) {
        g.fillStyle = `rgba(90,80,60,${0.05 + r() * 0.1})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7);
        g.fill();
      }
    },
  },
  heli: {
    w: 256, h: 256,
    draw: (g, _r, w, h) => {
      // the rooftop emergency landing mark: an H in a circle
      g.clearRect(0, 0, w, h);
      g.strokeStyle = '#efeee6';
      g.lineWidth = 14;
      g.beginPath();
      g.arc(w / 2, h / 2, 110, 0, 7);
      g.stroke();
      g.fillStyle = '#efeee6';
      g.fillRect(78, 60, 26, 136);
      g.fillRect(152, 60, 26, 136);
      g.fillRect(78, 116, 100, 24);
    },
  },
  acUnit: {
    w: 128, h: 128,
    draw: (g, r, w, h) => {
      // an outdoor AC unit's face: the round fan grille and the louvres
      g.fillStyle = '#d9d8d2';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7a7a76';
      g.lineWidth = 2;
      for (let k = 6; k < 50; k += 6) {
        g.beginPath();
        g.arc(52, 64, k, 0, 7);
        g.stroke();
      }
      for (let y = 10; y < h - 10; y += 6) {
        g.fillStyle = '#a9a8a2';
        g.fillRect(100, y, 22, 3);
      }
      speckle(g, r, w, h, 400, '#5a5850', 0.25);
    },
  },
  tankPanel: {
    w: 256, h: 256, rep: true,
    draw: (g, r, w, h) => {
      // a sectional FRP water tank: square panels a metre each, the bolted flanges between them
      g.fillStyle = '#d9d2bd';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 2500, '#a89f88', 0.3, 2);
      for (let y = 0; y < h; y += 128)
        for (let x = 0; x < w; x += 128) {
          g.fillStyle = 'rgba(255,255,255,0.12)';
          g.fillRect(x + 24, y + 24, 80, 80);
          g.fillStyle = 'rgba(80,70,50,0.18)';
          g.fillRect(x + 24, y + 102, 80, 3);
        }
      grid(g, w, h, 128, 128, '#8f8670', 5);
      g.fillStyle = '#6a6250';
      for (let y = 0; y < h; y += 128) for (let x = 6; x < w; x += 16) g.fillRect(x, y + 1, 3, 3);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = `rgba(90,80,60,${0.06 + r() * 0.08})`;
        g.fillRect(r() * w, r() * h * 0.3, 2 + r() * 3, h * (0.3 + r() * 0.5));
      }
    },
  },
  railing: {
    w: 64, h: 64, rep: true,
    draw: (g, r, w, h) => {
      g.fillStyle = '#c4c6c4';
      g.fillRect(0, 0, w, h);
      speckle(g, r, w, h, 300, '#8a8c8a', 0.4, 1);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = `rgba(130,70,40,${0.1 + r() * 0.3})`;
        g.fillRect(r() * w, r() * h, 2, 6 + r() * 10);
      }
    },
  },
};

/** A board's own picture (menus, name boards) made on first use. */
const extra = new Map<string, TexDef>();
export function menuTex(kind: string) {
  const key = `menu:${kind}`;
  if (!extra.has(key)) {
    const m = MENUS[kind] ?? MENUS.diner;
    const style: Record<string, [string, string, string, string]> = {
      snack: ['#f3e3a0', '#2a2018', '#a8321f', '#7a5a2a'],
      diner: ['#f1ead8', '#2b2620', '#8a3a1f', '#5e4430'],
      bbq: ['#2a2420', '#efe6d4', '#e8b04a', '#4a3020'],
      cafe: ['#1f2422', '#e9e6dc', '#d8c39a', '#3a332c'],
      pub: ['#1a1714', '#f2e6cc', '#f0b04a', '#5a3a22'],
      salon: ['#f7f5ef', '#2a2a2a', '#7a6a5a', '#c9c2b2'],
      pc: ['#14161c', '#dfe6ee', '#7fc4e8', '#2a2e38'],
      karaoke: ['#24182e', '#efe6f2', '#e0c77a', '#4a2a5a'],
      office: ['#fbfaf5', '#1d1d1d', '#2a4a7a', '#8a8a86'],
    };
    const [bg, fg, ac, fr] = style[kind] ?? style.diner;
    extra.set(key, { w: 512, h: 320, draw: menuBoard(m[0], kind === 'office' ? m[1].map(([n]) => [n, 0] as [string, number]) : m[1], bg, fg, ac, fr) });
  }
  return key;
}

/** A shop's name board inside (over the counter). */
export function nameTex(name: string, bg: string, fg: string) {
  const key = `name:${name}:${bg}`;
  if (!extra.has(key))
    extra.set(key, {
      w: 512,
      h: 96,
      draw: (g, r, w, h) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        speckle(g, r, w, h, 300, '#000', 0.06);
        text(g, name, w / 2, h / 2, 46, fg, 900, 'center', w - 30);
      },
    });
  return key;
}

/** A building's directory board in its lobby: the name over the list of floors and tenants. */
export function directoryTex(name: string, rows: [string, string][]) {
  const key = `dir:${name}`;
  if (!extra.has(key))
    extra.set(key, {
      w: 256,
      h: 512,
      draw: (g, r, w, h) => {
        g.fillStyle = '#2b2d2f';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#16181a';
        g.fillRect(8, 8, w - 16, h - 16);
        speckle(g, r, w, h, 300, '#fff', 0.04);
        text(g, name, w / 2, 40, 26, '#e7dcc0', 900, 'center', w - 24);
        g.fillStyle = '#8a7a5a';
        g.fillRect(20, 64, w - 40, 2);
        const lh = Math.min(34, (h - 90) / Math.max(1, rows.length));
        rows.forEach(([f, t], i) => {
          const y = 86 + i * lh;
          text(g, f, 34, y, 18, '#e7dcc0', 800, 'center');
          text(g, t, 62, y, 16, '#d8d8d2', 600, 'left', w - 76);
        });
      },
    });
  return key;
}

/** The floor indicator of a lift (number drawn into the canvas each time it changes). */
export function indicatorCanvas() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const set = (s: string, up: number) => {
    const g = c.getContext('2d')!;
    g.fillStyle = '#0b0c0d';
    g.fillRect(0, 0, 128, 64);
    text(g, up > 0 ? '▲' : up < 0 ? '▼' : '', 22, 32, 26, '#f0a03a', 900, 'center');
    text(g, s, 80, 34, 40, '#f0a03a', 900, 'center');
    t.needsUpdate = true;
  };
  set('1', 0);
  return { tex: t, set };
}

/** How a texture added by another module shines (LOOK's fields). */
export type Look = { rough?: number; metal?: number; glow?: number; alpha?: boolean; side?: THREE.Side; out?: boolean };
/** Another module's textures (render/malltex.ts), painted and shared like the ones above. */
export function defineTex(key: string, w: number, h: number, draw: Draw, rep = false, look?: Look) {
  T[key] = { w, h, draw, rep };
  if (look) LOOK[key] = look;
}
export const pen = { speckle, grid, tiles, text };

// ------------------------------------------------------------------ materials
const texCache = new Map<string, THREE.Texture>();
const matCache = new Map<string, THREE.Material>();

function tex(key: string) {
  let t = texCache.get(key);
  if (!t) {
    const d = T[key] ?? extra.get(key);
    if (!d) throw new Error(`no interior texture ${key}`);
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
    t = lazyCanvasTexture(d.w, d.h, (g) => d.draw(g, rng(h ^ 0x5bd1e995), d.w, d.h));
    if (d.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    texCache.set(key, t);
  }
  return t;
}

/** How each surface shines (roughness, metalness) and whether it gives light. */
const LOOK: Record<string, Look> = {
  steel: { rough: 0.3, metal: 0.8 },
  grillTop: { rough: 0.35, metal: 0.7 },
  elevator: { rough: 0.3, metal: 0.8 },
  doorSteel: { rough: 0.3, metal: 0.8 },
  railing: { rough: 0.4, metal: 0.6, out: true },
  drum: { rough: 0.6, metal: 0.4 },
  blackMetal: { rough: 0.5, metal: 0.5 },
  mirror: { rough: 0.05, metal: 0.6, glow: 0.25 },
  light: { glow: 1.0 },
  monitor: { glow: 0.9 },
  karaokeScreen: { glow: 0.9 },
  tv: { glow: 0.8 },
  neon: { glow: 1.0 },
  fridge: { glow: 0.45 },
  clothesRack: { alpha: true, side: THREE.DoubleSide },
  heli: { alpha: true, out: true },
  canopyCloth: { rough: 0.8, side: THREE.DoubleSide, out: true },
  roofDeck: { rough: 0.9, out: true },
  acUnit: { rough: 0.6, metal: 0.2, out: true },
  tankPanel: { rough: 0.7, out: true },
  lobbyStone: { rough: 0.25, metal: 0.05 },
};

/** The material for texture `key` (shared by every interior); `outdoor`: the same texture out of doors (no glow). */
export function mat(key: string, outdoor = false): THREE.Material {
  const ck = outdoor ? `${key}|out` : key;
  let m = matCache.get(ck);
  if (!m) {
    const k0 = key.startsWith('menu:') || key.startsWith('name:') || key.startsWith('dir:') ? { glow: 0.35 } : (LOOK[key] ?? {});
    const k = outdoor ? { ...k0, glow: 0, out: true } : k0;
    const map = tex(key);
    // (every interior surface glows a little with its own texture: the room's lights, whatever
    // the street's light is; one program for all of them)
    const p: THREE.MeshStandardMaterialParameters = {
      map,
      roughness: k.rough ?? 0.8,
      metalness: k.metal ?? 0.02,
      side: k.side ?? THREE.FrontSide,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: map,
      // (out of doors: lit by the sun and the street only)
      emissiveIntensity: k.out ? 0 : (k.glow ?? glowNow),
    };
    if (k.alpha) {
      p.alphaTest = 0.5;
      p.transparent = false;
    }
    m = new THREE.MeshStandardMaterial(p);
    matCache.set(ck, m);
  }
  return m;
}

let glassM: THREE.MeshStandardMaterial | null = null;
export function glassMat() {
  return (glassM ??= new THREE.MeshStandardMaterial({ color: 0xb4cbc8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false }));
}

/** Interior lights a little up at night (the rooms are lit, not the street's ambient). */
let glowNow = 0.12;
export function setInteriorGlow(night: number) {
  glowNow = 0.1 + 0.3 * night;
  for (const [k, m] of matCache) {
    if (LOOK[k]?.glow || LOOK[k]?.out || k.endsWith('|out') || k.startsWith('menu:') || k.startsWith('name:') || k.startsWith('dir:')) continue;
    (m as THREE.MeshStandardMaterial).emissiveIntensity = glowNow;
  }
}
