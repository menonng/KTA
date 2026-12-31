// Code-drawn textures of what stands before the shops (render/frontage.ts): one array texture laid
// out like the kitbash texture (render/kit/tex.ts), so the stands draw with the kit's own shader
// and program: RGB albedo (sRGB), A roughness, A under 0.04 cut out. Painted a layer at a time
// after the first frames; nothing is downloaded. The words are plain nouns, dishes and prices of
// no real shop (docs/brand-bible.md 3.17).

import * as THREE from 'three';

/** Layers. The 2 x 1 atlases hold two upright faces each (u 0..0.5 and 0.5..1). */
export const FL = {
  WOOD: 0, // stained pine: frames, crates' slats
  METAL: 1, // black powder coat, scuffed
  BOARD: 2, // 2..5: eight menu boards (chalk and print)
  LED: 6, // 6..8: six back-lit menu panels
  BANNER: 9, // 9..11: six cloth banners
  CLOTH: 12, // a rail of garments seen from the front (cut out under the hems), 1.2 m
  SLEEVE: 13, // the same rail seen end on
  GOODS: 14, // rows of small boxed goods
  SMALL: 15, // hooks of socks, scrunchies and caps
  FRUIT: 16, // 2 x 2 crates of produce from above
  LEAF: 17, // olive and box foliage (cut out)
  POT: 18, // cast concrete pot (tinted)
  AIR: 19, // 19..20: four air-filled standing signs (u runs round the tube, half a layer each)
  CRATE: 21, // plastic bottle crate, side
  SOIL: 22, // bark mulch
  SHELF: 23, // white enamelled shelf edge with price rail
  CARTON: 24, // corrugated cartons: a side with its tape and print (left half two, right half the top)
  REAM: 25, // printing paper in its wrappers, stacked on a pallet
  COUNT: 26,
} as const;

type G = CanvasRenderingContext2D;
type Painter = (g: G, rough: (v: number) => void) => void;
const U = 256; // painters' units a side, whatever the resolution

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

function text(g: G, s: string, x: number, y: number, px: number, col: string, bold = false, align: CanvasTextAlign = 'center', maxW?: number) {
  g.fillStyle = col;
  g.font = `${bold ? 'bold ' : ''}${px}px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y, maxW);
}

function grime(g: G, r: () => number, n: number, a: number, col = '60,54,44') {
  for (let i = 0; i < n; i++) {
    const x = r() * U, y = r() * U, rad = 8 + r() * 34;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a * (0.4 + r())})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

/** A dish from above: plate, food in the given colours, a highlight. */
function dish(g: G, r: () => number, x: number, y: number, rad: number, plate: string, food: readonly string[]) {
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.ellipse(x + 1, y + 2, rad, rad * 0.86, 0, 0, 7);
  g.fill();
  g.fillStyle = plate;
  g.beginPath();
  g.ellipse(x, y, rad, rad * 0.86, 0, 0, 7);
  g.fill();
  g.save();
  g.beginPath();
  g.ellipse(x, y, rad * 0.8, rad * 0.68, 0, 0, 7);
  g.clip();
  g.fillStyle = food[0];
  g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = pick(r, food);
    g.beginPath();
    g.ellipse(x + (r() - 0.5) * rad * 1.6, y + (r() - 0.5) * rad * 1.4, rad * (0.07 + r() * 0.13), rad * (0.04 + r() * 0.08), r() * 3, 0, 7);
    g.fill();
  }
  g.restore();
}

interface Card {
  bg: string;
  ink: string;
  accent: string;
  head: string;
  sub?: string;
  rows: readonly [string, string][];
  dish?: readonly string[];
}

/** A menu in a 128 x 256 upright at x0: heading, a dish or a rule, rows with prices. */
function menu(g: G, r: () => number, x0: number, c: Card, chalk: boolean) {
  g.save();
  g.beginPath();
  g.rect(x0, 0, U / 2, U);
  g.clip();
  g.fillStyle = c.bg;
  g.fillRect(x0, 0, U / 2, U);
  if (chalk) {
    // rubbed-out chalk
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(235,238,232,${0.015 + r() * 0.035})`;
      g.lineWidth = 5 + r() * 12;
      g.beginPath();
      const y = r() * U;
      g.moveTo(x0 + r() * 60, y);
      g.lineTo(x0 + 60 + r() * 70, y + (r() - 0.5) * 40);
      g.stroke();
    }
  }
  const cx = x0 + U / 4;
  text(g, c.head, cx, 28, 23, c.accent, true, 'center', 112);
  if (c.sub) text(g, c.sub, cx, 49, 10.5, c.ink, false, 'center', 112);
  g.fillStyle = c.accent;
  g.fillRect(x0 + 12, 60, U / 2 - 24, 1.4);
  let y = 78;
  if (c.dish) {
    dish(g, r, cx, 96, 34, chalk ? '#d9d5c8' : '#f4f2ec', c.dish);
    y = 146;
  }
  const step = Math.min(25, (U - 18 - y) / c.rows.length);
  for (const [a, b] of c.rows) {
    text(g, a, x0 + 11, y, Math.min(13, step * 0.62), c.ink, !chalk, 'left', 74);
    text(g, b, x0 + U / 2 - 11, y, Math.min(12.5, step * 0.6), c.accent, true, 'right', 40);
    y += step;
  }
  g.restore();
}

const BOARDS: readonly Card[] = [
  { bg: '#20241f', ink: '#e9e6da', accent: '#e8c987', head: '오늘의 커피', sub: '원두 두 가지 중에 고르세요', rows: [['아메리카노', '3.5'], ['라떼', '4.5'], ['콜드브루', '4.8'], ['유자차', '5.0'], ['당근케이크', '6.5'], ['소금빵', '3.2'], ['테이크아웃', '-1.0']] },
  { bg: '#2a211c', ink: '#efe6d6', accent: '#d9a45f', head: 'BRUNCH', sub: '11:00 - 15:00', rows: [['에그 베네딕트', '14'], ['프렌치토스트', '13'], ['토마토 수프', '9'], ['버섯 파스타', '15']], dish: ['#d8a24a', '#f0dd9a', '#7c8f3e', '#b5472c'] },
  { bg: '#efe8d6', ink: '#2c2823', accent: '#94322a', head: '점심 특선', sub: '평일 11시 - 2시', rows: [['김치찌개', '8,000'], ['제육볶음', '9,000'], ['순두부', '8,500'], ['고등어구이', '10,000']], dish: ['#a63b20', '#d56a33', '#e6d7b8', '#4f6b2f'] },
  { bg: '#f3f0e8', ink: '#24272b', accent: '#2d5a4a', head: '오늘의 덮밥', sub: '밥·국 더 드립니다', rows: [['연어덮밥', '13,000'], ['규동', '9,500'], ['텐동', '12,000'], ['우동', '8,000']], dish: ['#dd7d52', '#f1c6a2', '#33412a', '#f3ead2'] },
  { bg: '#1c2226', ink: '#dfe4e6', accent: '#e0b84e', head: '생맥주', sub: '첫 잔은 차갑게', rows: [['생맥주 500', '4.5'], ['하이볼', '7.0'], ['먹태', '15'], ['닭날개', '14'], ['나쵸', '9.0'], ['골뱅이', '18'], ['오뎅탕', '16']] },
  { bg: '#e7dccb', ink: '#3b302a', accent: '#8a4a5c', head: '예약 받습니다', sub: '커트 · 펌 · 염색', rows: [['커트', '25,000'], ['뿌리염색', '60,000'], ['디지털펌', '120,000'], ['두피관리', '50,000'], ['학생 할인', '10%']] },
  { bg: '#f5f3ee', ink: '#22252c', accent: '#a83e2a', head: 'SALE', sub: '겨울 옷 정리합니다', rows: [['니트', '19,900'], ['맨투맨', '15,000'], ['코듀로이', '24,000'], ['머플러', '9,900'], ['교환은 7일', '']] },
  { bg: '#233038', ink: '#e4e6df', accent: '#cfa46c', head: '떡볶이', sub: '포장 됩니다', rows: [['떡볶이', '4,500'], ['순대', '5,000'], ['모둠튀김', '6,000'], ['김밥', '3,500']], dish: ['#b7311b', '#dc5a2a', '#e8c9a0', '#ecdcc0'] },
];

const LEDS: readonly Card[] = [
  { bg: '#fbf7ee', ink: '#2c2620', accent: '#8a4b1f', head: 'COFFEE', sub: '갓 볶은 원두', rows: [['아메리카노', '3,500'], ['바닐라라떼', '5,000'], ['딸기라떼', '5,800'], ['얼그레이', '4,500']], dish: ['#5b351e', '#8b5a35', '#d9b98d', '#3c2314'] },
  { bg: '#7d1f18', ink: '#fdf3df', accent: '#ffd98a', head: '숯불구이', sub: '국내산 생고기', rows: [['삼겹살', '15,000'], ['목살', '15,000'], ['돼지갈비', '16,000'], ['냉면', '8,000']], dish: ['#7a3020', '#b5573a', '#e2a98a', '#4a2015'] },
  { bg: '#15202b', ink: '#eef2f2', accent: '#ffcf6b', head: '호프 · 안주', sub: '새벽 3시까지', rows: [['생맥주', '4,500'], ['치킨', '18,000'], ['감자튀김', '9,000'], ['노가리', '12,000']], dish: ['#c9822f', '#e8b45c', '#8a4c19', '#f1d79a'] },
  { bg: '#f7f3e8', ink: '#22303a', accent: '#1f4a63', head: '초밥 · 사시미', sub: '점심 세트 있음', rows: [['모둠초밥', '16,000'], ['연어초밥', '15,000'], ['사시미', '32,000'], ['메밀소바', '9,000']], dish: ['#e58a5c', '#f6d8c0', '#f7f2e4', '#c33f2c'] },
  { bg: '#f4d36a', ink: '#3a241a', accent: '#a5281c', head: '국밥 · 칼국수', sub: '24시간', rows: [['순대국밥', '9,000'], ['칼국수', '8,000'], ['만두', '6,000'], ['수육', '25,000']], dish: ['#efe3c8', '#d8c096', '#5c7a34', '#c0522e'] },
  { bg: '#2b2130', ink: '#f6ecf2', accent: '#f2b8a0', head: 'WINE & PASTA', sub: '17:00 - 01:00', rows: [['봉골레', '17,000'], ['라구', '18,000'], ['하우스와인', '9,000'], ['치즈보드', '24,000']], dish: ['#e7c779', '#c65a32', '#f3e6bf', '#55702f'] },
];

const BANNERS: readonly [string, string, string, string, string, string][] = [
  // ground, second ground, ink, line 1, line 2, foot
  ['#c8452f', '#f1d9a6', '#fff6e2', '오늘', '개업', '떡 나눠 드려요'],
  ['#f1ece0', '#33604f', '#27352f', '점심', '특선', '8,000원부터'],
  ['#2a3a55', '#d9b45e', '#f4efe0', '3시간', '무제한', '1인 19,900원'],
  ['#e9c3b4', '#8a3f4c', '#5c2733', '네일', '패디', '첫 방문 30%'],
  ['#f0b93a', '#3a2a20', '#3a2a20', '커피', '한 잔', '2,000원'],
  ['#3d3a44', '#b9d0c4', '#f2f2ee', '즉석', '사진', '네 컷 4,000원'],
];

const AIRS: readonly [string, string, string][] = [
  ['#c23a26', '#fff3da', '곱창막창'],
  ['#e9b93a', '#3a2015', '호프치킨'],
  ['#f2ead8', '#a02c20', '포차안주'],
  ['#28506e', '#f7efda', '노래연습장'],
];

const GARB = ['#2f3338', '#6d6f6c', '#b9ad97', '#4a5a46', '#7c4b3b', '#d8d2c4', '#36455c', '#8b8f96', '#a77e55', '#5a3440', '#1f2226', '#c9b7a2'];

const PAINT: Painter[] = [
  // WOOD
  (g, rough) => {
    const r = rng(11);
    g.fillStyle = '#6d4a30';
    g.fillRect(0, 0, U, U);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '44,26,14' : '150,108,70'},${0.05 + r() * 0.16})`;
      g.fillRect(r() * U, r() * U, 0.6 + r() * 1.6, 30 + r() * 160);
    }
    grime(g, r, 10, 0.2, '30,20,12');
    rough(0.62);
  },
  // METAL
  (g, rough) => {
    const r = rng(12);
    g.fillStyle = '#26282a';
    g.fillRect(0, 0, U, U);
    for (let i = 0; i < 900; i++) {
      const v = 30 + r() * 26;
      g.fillStyle = `rgba(${v},${v + 1},${v + 3},0.5)`;
      g.fillRect(r() * U, r() * U, 1, 1);
    }
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(150,146,140,${0.1 + r() * 0.3})`;
      g.fillRect(r() * U, r() * U, 1 + r() * 9, 0.6);
    }
    rough(0.45);
  },
  ...[0, 1, 2, 3].map((k): Painter => (g, rough) => {
    const r = rng(20 + k);
    menu(g, r, 0, BOARDS[k * 2], k !== 1 && k !== 3);
    menu(g, r, U / 2, BOARDS[k * 2 + 1], k === 0 || k === 3);
    grime(g, r, 9, 0.1);
    rough(0.7);
  }),
  ...[0, 1, 2].map((k): Painter => (g, rough) => {
    const r = rng(30 + k);
    for (const j of [0, 1]) {
      menu(g, r, (j * U) / 2, LEDS[k * 2 + j], false);
      // the film's edge under the snap frame, darker where the LED strips do not reach
      const x0 = (j * U) / 2;
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 5;
      g.strokeRect(x0 + 1, 1, U / 2 - 2, U - 2);
    }
    rough(0.25);
  }),
  ...[0, 1, 2].map((k): Painter => (g, rough) => {
    const r = rng(40 + k);
    for (const j of [0, 1]) {
      const [a, b, ink, l1, l2, foot] = BANNERS[k * 2 + j];
      const x0 = (j * U) / 2, cx = x0 + U / 4;
      g.fillStyle = a;
      g.fillRect(x0, 0, U / 2, U);
      g.fillStyle = b;
      g.beginPath();
      g.moveTo(x0, U * 0.74);
      g.lineTo(x0 + U / 2, U * 0.68);
      g.lineTo(x0 + U / 2, U);
      g.lineTo(x0, U);
      g.fill();
      // (the cloth is 0.6 x 1.6 m on a 1:2 half: letters drawn squat come out upright)
      g.save();
      g.translate(cx, 0);
      g.scale(1, 0.75);
      text(g, l1, 0, 74, 40, ink, true, 'center', 112);
      text(g, l2, 0, 128, 40, ink, true, 'center', 112);
      g.fillStyle = ink;
      g.fillRect(-34, 168, 68, 2);
      text(g, foot, 0, 288, 16, k === 1 && j === 0 ? '#2a2210' : a, true, 'center', 112);
      g.restore();
      // slack in the cloth
      for (let i = 0; i < 9; i++) {
        const x = x0 + r() * 128;
        const gr = g.createLinearGradient(x - 9, 0, x + 9, 0);
        gr.addColorStop(0, 'rgba(0,0,0,0)');
        gr.addColorStop(0.5, `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.07)`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(Math.max(x0, x - 9), 0, 18, U);
      }
    }
    rough(0.85);
  }),
  // CLOTH: garments edge to edge on hangers, hems at different heights
  (g, rough) => {
    const r = rng(50);
    let x = 4;
    while (x < U - 8) {
      const w = 9 + r() * 13, len = 150 + r() * 88, c = pick(r, GARB);
      g.fillStyle = '#8d8f90';
      g.fillRect(x + w / 2 - 0.7, 0, 1.4, 12);
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x + w / 2, 8);
      g.quadraticCurveTo(x + w + 1, 14, x + w + 1, 26);
      g.lineTo(x + w + 1.5 + r() * 2, len);
      g.quadraticCurveTo(x + w / 2, len + 5, x - 1 - r() * 2, len - 2);
      g.lineTo(x - 1, 26);
      g.quadraticCurveTo(x - 1, 14, x + w / 2, 8);
      g.fill();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = `rgba(${r() < 0.6 ? '0,0,0' : '255,255,255'},${0.08 + r() * 0.14})`;
        g.fillRect(x + r() * w, 26, 0.8 + r() * 2, len - 34);
      }
      if (r() < 0.25) {
        g.fillStyle = '#f0ece0';
        g.fillRect(x + w * 0.4, 40 + r() * 20, 5, 8);
      }
      x += w * (0.62 + r() * 0.4);
    }
    rough(0.92);
  },
  // SLEEVE: the first garment of the rail, end on
  (g, rough) => {
    const r = rng(51);
    g.fillStyle = '#5a6472';
    g.beginPath();
    g.moveTo(128, 10);
    g.quadraticCurveTo(230, 24, 236, 70);
    g.lineTo(244, 226);
    g.lineTo(12, 226);
    g.lineTo(20, 70);
    g.quadraticCurveTo(26, 24, 128, 10);
    g.fill();
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 34; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '10,12,16' : '220,224,230'},${0.05 + r() * 0.1})`;
      g.fillRect(r() * U, 20, 2 + r() * 9, 220);
    }
    g.fillStyle = 'rgba(20,24,30,0.5)';
    g.fillRect(52, 60, 3, 170);
    g.fillRect(200, 60, 3, 170);
    rough(0.92);
  },
  // GOODS: five shelves of small boxes, jars and tubes
  (g, rough) => {
    const r = rng(52);
    g.fillStyle = '#23211f';
    g.fillRect(0, 0, U, U);
    const C = ['#e8dfd0', '#c9d4cb', '#d7a48f', '#8fa7a0', '#efe9e0', '#b98f56', '#465a63', '#caa9b0', '#7d8a55', '#e2c987'];
    for (let s = 0; s < 4; s++) {
      let x = 2;
      const y1 = (s + 1) * 64 - 4;
      while (x < U - 4) {
        const c = pick(r, C), w = 11 + r() * 10, h = 26 + r() * 26, n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n && x < U - 4; k++) {
          g.fillStyle = c;
          g.fillRect(x, y1 - h, w - 1, h);
          g.fillStyle = 'rgba(0,0,0,0.22)';
          g.fillRect(x + w - 2.4, y1 - h, 1.4, h);
          g.fillStyle = 'rgba(255,255,255,0.7)';
          g.fillRect(x + 2, y1 - h * 0.62, w - 5, h * 0.24);
          g.fillStyle = 'rgba(40,40,40,0.6)';
          g.fillRect(x + 3, y1 - h * 0.55, w - 7, 1.2);
          g.fillRect(x + 3, y1 - h * 0.48, (w - 7) * 0.6, 1.2);
          x += w;
        }
        x += 2;
      }
    }
    rough(0.5);
  },
  // SMALL: a pegboard of socks, scrunchies and caps
  (g, rough) => {
    const r = rng(53);
    g.fillStyle = '#d9d4c8';
    g.fillRect(0, 0, U, U);
    for (let y = 6; y < U; y += 11) for (let x = 6; x < U; x += 11) {
      g.fillStyle = 'rgba(70,64,56,0.55)';
      g.fillRect(x, y, 1.6, 1.6);
    }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) {
      const x = 14 + i * 28, y = 8 + k * 62, c = pick(r, GARB.concat(['#d98a6a', '#e4cf8e', '#9fb7b4']));
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x - 7, y + 5, 18, 48);
      g.fillStyle = '#f3efe6';
      g.fillRect(x - 9, y, 18, 9);
      g.fillStyle = c;
      if (k % 2) {
        g.beginPath();
        g.ellipse(x, y + 24, 9, 12, 0, 0, 7);
        g.fill();
        g.fillStyle = '#d9d4c8';
        g.beginPath();
        g.ellipse(x, y + 24, 3, 5, 0, 0, 7);
        g.fill();
      } else {
        g.fillRect(x - 7, y + 7, 13, 32);
        g.fillRect(x - 7, y + 32, 18, 12);
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.fillRect(x - 7, y + 12, 13, 2.4);
        g.fillRect(x - 7, y + 17, 13, 1.4);
      }
    }
    rough(0.8);
  },
  // FRUIT: four crates from above: tangerines, apples, greens, potatoes
  (g, rough) => {
    const r = rng(54);
    const K: [string[], number][] = [[['#e08a1e', '#ea9c33', '#d97c14'], 9], [['#a92a22', '#c44534', '#d98a4a'], 11], [['#3f6a2c', '#5c8a3a', '#7aa550'], 13], [['#b08a5a', '#c29c6a', '#9a764a'], 10]];
    K.forEach(([cs, s], q) => {
      const x0 = (q % 2) * 128, y0 = Math.floor(q / 2) * 128;
      g.save();
      g.beginPath();
      g.rect(x0, y0, 128, 128);
      g.clip();
      g.fillStyle = '#2b2018';
      g.fillRect(x0, y0, 128, 128);
      for (let i = 0; i < 260; i++) {
        const x = x0 + r() * 128, y = y0 + r() * 128;
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.beginPath();
        g.ellipse(x + 1, y + 2, s, q === 2 ? s * 0.45 : s * 0.94, r() * 3, 0, 7);
        g.fill();
        g.fillStyle = pick(r, cs);
        g.beginPath();
        g.ellipse(x, y, s * 0.94, q === 2 ? s * 0.4 : s * 0.88, r() * 3, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,250,230,0.28)';
        g.beginPath();
        g.ellipse(x - s * 0.3, y - s * 0.3, s * 0.24, s * 0.16, 0.6, 0, 7);
        g.fill();
      }
      g.restore();
    });
    rough(0.55);
  },
  // LEAF
  (g, rough) => {
    const r = rng(55);
    g.strokeStyle = '#5a4a38';
    for (let i = 0; i < 9; i++) {
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      g.moveTo(128 + (r() - 0.5) * 20, U);
      g.quadraticCurveTo(128 + (r() - 0.5) * 60, 150, 128 + (r() - 0.5) * 190, 20 + r() * 90);
      g.stroke();
    }
    // sprays of leaves about a dozen twig ends: an uneven outline with sky showing through
    const tips = Array.from({ length: 15 }, () => {
      const a = r() * 6.28, d = Math.sqrt(r()) * 78;
      return [128 + Math.cos(a) * d, 100 + Math.sin(a) * d, 20 + r() * 26] as const;
    });
    for (let i = 0; i < 1500; i++) {
      const [tx, ty, tr] = pick(r, tips), a = r() * 6.28, d = Math.sqrt(r()) * tr;
      const x = tx + Math.cos(a) * d, y = ty + Math.sin(a) * d;
      const v = r();
      g.fillStyle = `rgb(${62 + v * 60 - (y / U) * 22},${78 + v * 60 - (y / U) * 26},${52 + v * 46 - (y / U) * 14})`;
      g.beginPath();
      g.ellipse(x, y, 5.2, 1.9, r() * 3.14, 0, 7);
      g.fill();
    }
    rough(0.72);
  },
  // POT
  (g, rough) => {
    const r = rng(56);
    g.fillStyle = '#b9b5ac';
    g.fillRect(0, 0, U, U);
    for (let i = 0; i < 1400; i++) {
      const v = 120 + r() * 110;
      g.fillStyle = `rgba(${v},${v - 3},${v - 9},0.35)`;
      g.fillRect(r() * U, r() * U, 1 + r() * 2.4, 1 + r() * 2.4);
    }
    grime(g, r, 14, 0.14);
    rough(0.88);
  },
  ...[0, 1].map((k): Painter => (g, rough) => {
    for (const j of [0, 1]) {
      const [bg, ink, word] = AIRS[k * 2 + j];
      const x0 = (j * U) / 2;
      g.fillStyle = bg;
      g.fillRect(x0, 0, U / 2, U);
      g.fillStyle = ink;
      g.fillRect(x0, 14, U / 2, 5);
      g.fillRect(x0, U - 30, U / 2, 5);
      // the word down the tube twice (front and back); the tube is 1.9 m round by 2.1 m
      const n = word.length, s = Math.min(48, 196 / n);
      for (const c of [0.25, 0.75]) for (let i = 0; i < n; i++) {
        g.save();
        g.translate(x0 + 64 * (c * 2), 40 + s * (i + 0.45));
        g.scale(0.62, 1);
        text(g, word[i], 0, 0, s * 0.98, ink, true);
        g.restore();
      }
      for (let i = 1; i < 6; i++) {
        g.fillStyle = 'rgba(0,0,0,0.13)';
        g.fillRect(x0, (i * U) / 6, U / 2, 1.2);
      }
    }
    rough(0.55);
  }),
  // CRATE: green bottle crate, 0.36 m, dark between the bars
  (g, rough) => {
    const r = rng(57);
    g.fillStyle = '#8f9893';
    g.fillRect(0, 0, U, U);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const x = 14 + i * 39, y = 34 + j * 72;
      g.fillStyle = '#15181a';
      g.fillRect(x, y, 30, 54);
      g.fillStyle = `rgba(${r() < 0.5 ? '60,96,58' : '92,58,30'},0.95)`;
      g.fillRect(x + 5, y + 8, 20, 46);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(x + 8, y + 10, 3, 42);
    }
    grime(g, r, 10, 0.25);
    rough(0.5);
  },
  // SOIL
  (g, rough) => {
    const r = rng(58);
    g.fillStyle = '#2c2119';
    g.fillRect(0, 0, U, U);
    for (let i = 0; i < 900; i++) {
      const v = r();
      g.fillStyle = `rgb(${52 + v * 60},${36 + v * 42},${24 + v * 28})`;
      g.save();
      g.translate(r() * U, r() * U);
      g.rotate(r() * 3);
      g.fillRect(0, 0, 5 + r() * 12, 2 + r() * 4);
      g.restore();
    }
    rough(0.95);
  },
  // SHELF
  (g, rough) => {
    const r = rng(59);
    g.fillStyle = '#e6e4de';
    g.fillRect(0, 0, U, U);
    for (let x = 6; x < U; x += 42) {
      g.fillStyle = r() < 0.3 ? '#e8c75a' : '#faf8f2';
      g.fillRect(x, 90, 26, 60);
      g.fillStyle = '#a3332a';
      g.fillRect(x + 4, 108, 18, 16);
    }
    grime(g, r, 8, 0.12);
    rough(0.4);
  },
  // CARTON: two sides (a brand line, arrows, tape) and the top with its tape across
  (g, rough) => {
    const r = rng(71);
    for (let q = 0; q < 4; q++) {
      const x0 = (q % 2) * 128, y0 = Math.floor(q / 2) * 128;
      g.fillStyle = ['#a47c50', '#b58d5f', '#ad8557', '#c3a27a'][q];
      g.fillRect(x0, y0, 128, 128);
      for (let i = 0; i < 32; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '70,46,24' : '214,180,136'},${0.03 + r() * 0.05})`;
        g.fillRect(x0 + i * 4, y0, 2, 128);
      }
      const gr = g.createLinearGradient(0, y0, 0, y0 + 128);
      gr.addColorStop(0, 'rgba(50,30,14,0.28)');
      gr.addColorStop(0.08, 'rgba(50,30,14,0)');
      gr.addColorStop(0.92, 'rgba(50,30,14,0)');
      gr.addColorStop(1, 'rgba(40,24,12,0.45)');
      g.fillStyle = gr;
      g.fillRect(x0, y0, 128, 128);
      g.fillStyle = 'rgba(226,206,166,0.75)';
      if (q > 1) g.fillRect(x0, y0 + 56, 128, 16);
      else {
        g.fillRect(x0 + 56, y0, 16, 30);
        text(g, ['A4 복사지', '볼트 M8'][q], x0 + 64, y0 + 62, 21, ['#23406a', '#7a2a1e'][q], true, 'center', 112);
        text(g, ['80g · 2,500매', '육각 · 500개'][q], x0 + 64, y0 + 84, 11, '#3a2a1c', false);
        for (const x of [16, 28]) {
          g.fillStyle = 'rgba(40,26,14,0.8)';
          g.fillRect(x0 + x, y0 + 100, 3, 14);
          g.beginPath();
          g.moveTo(x0 + x - 4, y0 + 102);
          g.lineTo(x0 + x + 1.5, y0 + 95);
          g.lineTo(x0 + x + 7, y0 + 102);
          g.fill();
        }
      }
    }
    grime(g, r, 12, 0.18);
    rough(0.92);
  },
  // REAM: wrapped packs of paper, one course above another, a label on every other end
  (g, rough) => {
    const r = rng(72);
    g.fillStyle = '#d8d3c6';
    g.fillRect(0, 0, U, U);
    for (let y = 0, k = 0; y < U; y += 32, k++)
      for (let x = (k & 1) * -32; x < U; x += 64) {
        const v = Math.floor(196 + r() * 40);
        g.fillStyle = r() < 0.18 ? '#9fb3bb' : r() < 0.12 ? '#c9b48c' : `rgb(${v},${v - 3},${v - 12})`;
        g.fillRect(x, y, 63, 31);
        g.fillStyle = 'rgba(40,36,30,0.35)';
        g.fillRect(x, y + 30, 64, 2);
        g.fillRect(x + 62.5, y, 1.5, 32);
        if (r() < 0.55) {
          g.fillStyle = 'rgba(250,248,240,0.95)';
          g.fillRect(x + 8, y + 7, 26, 16);
          g.fillStyle = pick(r, ['#2d4d74', '#7b2f26', '#33543f']);
          g.fillRect(x + 8, y + 7, 26, 4);
          g.fillStyle = 'rgba(50,50,50,0.7)';
          g.fillRect(x + 11, y + 14, 18, 1.4);
          g.fillRect(x + 11, y + 18, 12, 1.4);
        }
      }
    grime(g, r, 14, 0.14);
    rough(0.6);
  },
];

/** The array, painted in `step` calls of about `ms` each; true once done. `N`: pixels a side. */
export function startFrontageTexture(N: number): { tex: THREE.DataArrayTexture; step(ms: number): boolean } {
  const data = new Uint8Array(N * N * 4 * FL.COUNT);
  const t = new THREE.DataArrayTexture(data, N, N, FL.COUNT);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  let li = 0;
  let cv: HTMLCanvasElement | null = null;
  return {
    tex: t,
    step(ms: number) {
      if (li >= PAINT.length) return true;
      const end = performance.now() + ms;
      cv ??= Object.assign(document.createElement('canvas'), { width: N, height: N });
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      do {
        g.save();
        g.clearRect(0, 0, N, N);
        g.scale(N / U, N / U);
        let rv = 0.8;
        PAINT[li](g, (v) => (rv = v));
        g.restore();
        const px = g.getImageData(0, 0, N, N).data;
        const o = li * N * N * 4;
        const r = rng(200 + li);
        // (rows bottom up, so that v = 1 is the picture's top)
        for (let y = 0; y < N; y++) {
          let a = y * N * 4, b = o + (N - 1 - y) * N * 4;
          for (let x = 0; x < N; x++, a += 4, b += 4) {
            data[b] = px[a];
            data[b + 1] = px[a + 1];
            data[b + 2] = px[a + 2];
            data[b + 3] = px[a + 3] < 110 ? 0 : Math.max(12, Math.min(255, (rv + (r() - 0.5) * 0.08) * 255));
          }
        }
        li++;
      } while (li < PAINT.length && performance.now() < end);
      if (li < PAINT.length) return false;
      cv = null;
      t.needsUpdate = true;
      // (nothing reads the pixels back once they are up)
      t.onUpdate = () => {
        t.onUpdate = null as unknown as () => void;
        (t.image as { data: Uint8Array | null }).data = null;
      };
      return true;
    },
  };
}
