// What fills 애겸타워's mall besides its shops' own fittings: the picture band over the shelves, the
// boards hung from a shop's ceiling, posters, price rails, the heaped tables across the front, the
// banners; down the concourse the lattice and the small things on the ceiling, guide signs, carts,
// screens, bins, lockers and lit posters on the bare walls; outside the hedge and its iron rail, the
// tower of names by the doors, bills on the glass, lamps, drains, stains and people.
//
// Counted off photographs of the building and of its shops (looked at only). Every picture and word
// here is our own (docs/brand-bible.md 3.18); places and numbers between the photographs are estimated.
import * as THREE from 'three';
import { Builder, type Room, type Spot } from './interiors';
import { defineTex, pen, rng, type Draw } from './intex';
import { COLUMNS, DRESS, GROUND, aqLocal, aqTrees, aqWorld } from './aqsite';
import { leaves, mannequin, pack, shown, type Goods } from './aqgoods';

const PI = Math.PI, { text, speckle } = pen;
type Uv = THREE.BufferAttribute;

// ------------------------------------------------------------------ pictures
const TONE = [['#8c4a3c', '#f3e2c4'], ['#355a58', '#eae3cc'], ['#a87a34', '#33261a'], ['#4a4668', '#ece2ee'], ['#5b6b3e', '#f0ead0'], ['#c7a99a', '#4a2f2c'], ['#2e3a46', '#d9c79a'], ['#b7b9ae', '#3b3a36']];
/** One design: hills, moons, fruit, stripes, dots, waves; ours, no one's sign. */
function design(g: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, i: number) {
  const [a, b] = TONE[i % TONE.length], [c] = TONE[(i + 3) % TONE.length];
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = a;
  g.fillRect(x, y, w, h);
  const m = Math.min(w, h);
  if (i % 4 === 0) {
    g.fillStyle = b;
    g.beginPath();
    g.arc(x + w * 0.62, y + h * 0.42, m * 0.24, 0, 7);
    g.fill();
    for (let k = 0; k < 3; k++) {
      g.fillStyle = k === 1 ? c : 'rgba(30,26,24,0.35)';
      g.beginPath();
      g.moveTo(x, y + h);
      for (let q = 0; q <= 12; q++) g.lineTo(x + (w * q) / 12, y + h * (0.62 + k * 0.1) + Math.sin(q * 0.9 + k * 2) * m * 0.06);
      g.lineTo(x + w, y + h);
      g.fill();
    }
  } else if (i % 4 === 1) {
    for (let k = 0; k < 26; k++) {
      g.fillStyle = k % 3 ? b : c;
      g.beginPath();
      g.arc(x + r() * w, y + r() * h, m * (0.03 + r() * 0.08), 0, 7);
      g.fill();
    }
  } else if (i % 4 === 2) {
    // a round face of a creature of ours
    const n = Math.max(1, Math.round(w / h));
    for (let k = 0; k < n; k++) {
      const cx = x + (w * (k + 0.5)) / n, cy = y + h * 0.55, R = Math.min(w / n, h) * 0.32;
      g.fillStyle = k % 2 ? c : b;
      for (const s of [-1, 1]) (g.beginPath(), g.arc(cx + s * R * 0.7, cy - R * 0.75, R * 0.34, 0, 7), g.fill());
      g.beginPath();
      g.arc(cx, cy, R, 0, 7);
      g.fill();
      g.fillStyle = '#2b2724';
      for (const s of [-1, 1]) (g.beginPath(), g.arc(cx + s * R * 0.36, cy - R * 0.05, R * 0.09, 0, 7), g.fill());
      g.fillRect(cx - R * 0.1, cy + R * 0.22, R * 0.2, R * 0.06);
    }
  } else {
    g.strokeStyle = b;
    g.lineWidth = m * 0.05;
    for (let k = -2; k < 12; k++) {
      g.beginPath();
      for (let q = 0; q <= 20; q++) g.lineTo(x + (w * q) / 20, y + (h * k) / 8 + Math.sin(q * 0.8) * m * 0.05 + q);
      g.stroke();
    }
    g.fillStyle = c;
    g.fillRect(x + w * 0.2, y + h * 0.3, w * 0.6, h * 0.34);
  }
  g.restore();
}
/** The band over the shelves: four rows, 8 : 1 each. */
const HEADS = ['이번 주 새로 들어온 것', '하나씩 모으는 재미', '천천히 고르세요', '오래 쓰는 물건'];
defineTex('aqHead', 1024, 512, (g, r, w, h) => {
  const H = h / 4;
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) design(g, r, (k * w) / 4, i * H, w / 4 + 1, H, i * 2 + k * (k % 2 ? 3 : 1));
    g.fillStyle = 'rgba(28,25,23,0.82)';
    g.fillRect(w * 0.28, i * H + H * 0.26, w * 0.44, H * 0.48);
    text(g, HEADS[i], w / 2, i * H + H * 0.51, 38, '#f4ead4', 900, 'center', w * 0.4);
  }
}, false, { glow: 0.3 });
const POSTERS = [['가을 나들이', '전 품목 구경만 해도 좋음'], ['신상', '금요일 입고'], ['뭉치의 하루', '4층 전시홀'], ['둘이 오면', '음료 하나 더'], ['오늘의 색', '열두 가지'], ['겨울 준비', '담요와 장갑'], ['손으로 만든', '작은 물건들'], ['주말 장터', '매주 토요일']];
defineTex('aqPoster', 1024, 768, (g, r, w, h) => {
  const W = w / 4, H = h / 2;
  POSTERS.forEach(([a, b], i) => {
    const x = (i % 4) * W, y = Math.floor(i / 4) * H;
    g.fillStyle = '#efe7d6';
    g.fillRect(x, y, W, H);
    design(g, r, x + 12, y + 12, W - 24, H * 0.68, i);
    text(g, a, x + W / 2, y + H * 0.8, 38, '#2f2a26', 900, 'center', W - 30);
    text(g, b, x + W / 2, y + H * 0.9, 20, '#6a5a4c', 700, 'center', W - 30);
  });
}, false, { glow: 0.35 });
const HANG = ['신상품', '베스트', '균일가', '1+1', '계산대', '추천', '인기', '한정', '선물', '할인', '단독', '가을', '모음전', '입구', '포장대', '재입고'];
defineTex('aqHang', 512, 256, (g, _r, w, h) => {
  HANG.forEach((s, i) => {
    const x = (i % 4) * (w / 4), y = Math.floor(i / 4) * (h / 4), red = i % 3 !== 2;
    g.fillStyle = red ? '#9a3b34' : '#ece4d0';
    g.fillRect(x, y, w / 4, h / 4);
    text(g, s, x + w / 8, y + h / 8 + 2, 34, red ? '#f8eeda' : '#3a302a', 900, 'center', w / 4 - 14);
  });
}, false, { glow: 0.3 });
const GUIDE = ['←  화장실 · 엘리베이터', '홍대입구역 4번 출구  →', '←  에스컬레이터  ↑', '애겸타워 사무동  →', '↑  경의선숲길', '비상구'];
defineTex('aqGuide', 512, 576, (g, r, w, h) => {
  const H = h / 6;
  GUIDE.forEach((s, i) => {
    g.fillStyle = i === 5 ? '#2c6a4c' : i % 2 ? '#e9e3d2' : '#2a2d30';
    g.fillRect(0, i * H, w, H);
    speckle(g, r, w, h, 20, '#000', 0.05);
    text(g, s, w / 2 + (i === 5 ? 40 : 0), i * H + H / 2 + 2, 42, i === 5 ? '#f2f5ea' : i % 2 ? '#33302c' : '#f0e6cc', 800, 'center', w - 30);
    if (i !== 5) return;
    // the running figure
    g.fillStyle = '#f2f5ea';
    g.beginPath();
    g.arc(96, i * H + 20, 8, 0, 7);
    g.fill();
    g.strokeStyle = '#f2f5ea';
    g.lineWidth = 9;
    g.lineCap = 'round';
    for (const l of [[[94, 34], [84, 56]], [[84, 56], [102, 66], [98, 84]], [[84, 56], [70, 74], [54, 74]], [[94, 36], [112, 46], [122, 38]], [[92, 36], [72, 40], [66, 52]]]) {
      g.beginPath();
      l.forEach(([a, b], k) => (k ? g.lineTo(a, i * H + b) : g.moveTo(a, i * H + b)));
      g.stroke();
    }
  });
}, false, { glow: 0.7 });
const BANNER = ['가을 모음전', '새 단장', '회원 가입', '포인트 두 배', '선물 포장', '한 주만'];
defineTex('aqBanner', 768, 384, (g, r, w, h) => {
  const W = w / 6;
  BANNER.forEach((s, i) => {
    const x = i * W;
    design(g, r, x, 0, W + 1, h * 0.55, i + 2);
    g.fillStyle = TONE[(i * 3 + 1) % 8][0];
    g.fillRect(x, h * 0.55, W + 1, h * 0.45);
    const f = TONE[(i * 3 + 1) % 8][1];
    text(g, s, x + W / 2, h * 0.65, 25, f, 900, 'center', W - 14);
    for (let k = 0; k < 4; k++) (g.fillStyle = f), (g.globalAlpha = 0.6), g.fillRect(x + 20, h * 0.73 + k * 13, W - 40 - (k % 2) * 22, 4), (g.globalAlpha = 1);
    g.fillStyle = '#f2ecdc';
    g.fillRect(x + W / 2 - 17, h * 0.87, 34, 34);
    g.fillStyle = '#2a2724';
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (r() < 0.5) g.fillRect(x + W / 2 - 15 + a * 4, h * 0.87 + 2 + b * 4, 3.6, 3.6);
  });
}, false, { glow: 0.3 });
/** Six dishes from above, as the pictures over a counter show them. */
const DISH = ['라멘', '돈까스', '카레', '솥밥', '냉면', '떡볶이'];
defineTex('aqDish', 768, 512, (g, r, w, h) => {
  const W = w / 3, H = h / 2;
  DISH.forEach((s, i) => {
    const x = (i % 3) * W, y = Math.floor(i / 3) * H, cx = x + W / 2, cy = y + H * 0.42, R = W * 0.34;
    const [bg, bowl, soup, a, b] = [['#3a2c26', '#1f2730', '#b98a4a', '#e6cf96', '#7a3a26'], ['#5a4634', '#d9d2c2', '#e4ddcc', '#b9772f', '#6f8a4a'], ['#453a30', '#e6dfd0', '#8f5a24', '#ece6d6', '#c07a30'], ['#2f3330', '#2a2624', '#e8e2d2', '#7a8c48', '#c8803a'], ['#6c7674', '#c9ccca', '#9a8a70', '#5a4a3c', '#d8d2b4'], ['#4a2a24', '#ddd6c8', '#a83a22', '#d9cdb4', '#c4562c']][i];
    g.fillStyle = bg;
    g.fillRect(x, y, W, H);
    const disc = (px: number, py: number, q: number, c: string) => (g.fillStyle = c, g.beginPath(), g.arc(px, py, q, 0, 7), g.fill());
    disc(cx + 4, cy + 7, R * 1.03, 'rgba(0,0,0,0.35)');
    disc(cx, cy, R, bowl);
    disc(cx, cy, R * 0.86, soup);
    for (let k = 0; k < 46; k++) {
      const d = Math.sqrt(r()) * R * 0.7, t = r() * 7;
      g.save();
      g.translate(cx + Math.cos(t) * d, cy + Math.sin(t) * d);
      g.rotate(r() * 7);
      g.fillStyle = k % 3 ? a : b;
      g.fillRect(-R * 0.16, -R * 0.03, R * (0.2 + r() * 0.2), R * (0.05 + r() * 0.09));
      g.restore();
    }
    disc(cx + R * 0.32, cy - R * 0.28, R * 0.2, '#efe8d6');
    disc(cx + R * 0.32, cy - R * 0.28, R * 0.1, '#d79a34');
    text(g, s, cx, y + H * 0.88, 30, '#f2e6cc', 900, 'center');
  });
}, false, { glow: 0.45 });
/** Small bills, 4 x 4: opening hours, no smoking, cameras watching, pets, a code. */
const BILL = ['영업시간', '금연', 'CCTV', '당기세요', '미세요', '반려견', '와이파이', '주의', '분실물', '채용', '안내', '무료배송', '적립', '소화기', '촬영금지', '휴무일'];
defineTex('aqBill', 512, 512, (g, r, w) => {
  const s = w / 4;
  BILL.forEach((t, i) => {
    const x = (i % 4) * s, y = Math.floor(i / 4) * s, [a, b] = i % 3 ? ['#f4efe2', '#38322c'] : TONE[i % 8];
    g.fillStyle = a;
    g.fillRect(x, y, s, s);
    g.strokeStyle = b;
    g.lineWidth = 3;
    g.strokeRect(x + 6, y + 6, s - 12, s - 12);
    text(g, t, x + s / 2, y + s * 0.3, 27, b, 900, 'center', s - 20);
    g.fillStyle = b;
    g.globalAlpha = 0.55;
    for (let k = 0; k < 4; k++) g.fillRect(x + 18, y + s * (0.5 + k * 0.1), (s - 36) * (0.6 + r() * 0.4), 4);
    g.globalAlpha = 1;
  });
}, false, { glow: 0.2 });
/** The standing screens: a floor's plan and what is on. */
defineTex('aqKiosk', 256, 512, (g, r, w, h) => {
  g.fillStyle = '#17191c';
  g.fillRect(0, 0, w, h);
  design(g, r, 12, 12, w - 24, h * 0.42, 6);
  text(g, 'AQ&홍대', w / 2, h * 0.49, 34, '#f0e2b8', 900, 'center');
  ['5F 만화 · 식당가', '4F 패션 · 전시', '3F 생활 · 취미', '2F 캐릭터', '1F 뷰티 · 카페'].forEach((s, i) => {
    g.fillStyle = i % 2 ? '#2a2f33' : '#343a3f';
    g.fillRect(12, h * (0.55 + i * 0.075), w - 24, h * 0.068);
    text(g, s, 24, h * (0.585 + i * 0.075), 20, '#e6e2d4', 700, 'left', w - 48);
  });
  text(g, '화면을 눌러 매장을 찾으세요', w / 2, h * 0.955, 15, '#b8b09a', 700, 'center');
}, false, { glow: 0.8 });
defineTex('aqCrate', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#8a3a30';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#6a2820';
  for (let y = 14; y < h - 20; y += 26) for (let x = 8; x < w; x += 24) g.fillRect(x, y, 15, 14);
  g.fillStyle = '#a34c40';
  g.fillRect(0, 0, w, 6);
  g.fillRect(0, h - 8, w, 8);
  speckle(g, r, w, h, 260, '#1a0f0c', 0.2);
}, true);
defineTex('aqHedge', 256, 128, (g, r, w, h) => {
  g.fillStyle = '#26331f';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const k = r();
    g.fillStyle = `rgb(${44 + k * 60},${62 + k * 62},${30 + k * 34})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 1.5 + r() * 2.5, 1 + r() * 1.4, r() * 3, 0, 7);
    g.fill();
  }
}, true, { rough: 0.95 });
/** The tower of names: a cube a floor, its number and what is there. */
const CUBE = ['7F 위크데이 인', '5F 만화세시반', '5F 라멘등대', '4F MWOSINSA', '4F 전시홀 사각', '3F 무늬없는살림', '2F 최애상점', '1F 스타덕스'];
defineTex('aqCube', 256, 1024, (g, r, w, h) => {
  const H = h / 8;
  CUBE.forEach((s, i) => {
    g.fillStyle = i ? '#eae7de' : '#33363a';
    g.fillRect(0, i * H, w, H);
    g.fillStyle = 'rgba(40,36,32,0.4)';
    g.fillRect(0, (i + 1) * H - 4, w, 4);
    const [f, ...n] = s.split(' ');
    text(g, f, w / 2, (i + 0.3) * H, 30, i ? '#8a3e32' : '#e8c878', 900, 'center');
    text(g, n.join(' '), w / 2, (i + 0.66) * H, 38, i ? '#2e2b28' : '#f0ead8', 900, 'center', w - 24);
  });
  speckle(g, r, w, h, 200, '#000', 0.05);
}, false, { glow: 0.25 });
defineTex('aqFire', 192, 256, (g, r, w, h) => {
  g.fillStyle = '#d8d4c8';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8a867c';
  g.lineWidth = 4;
  g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#a8322a';
  g.beginPath();
  g.arc(w / 2, 42, 17, 0, 7);
  g.fill();
  text(g, '소화전', w / 2, h * 0.5, 44, '#a8322a', 900, 'center');
  text(g, '호스를 풀고 밸브를 여세요', w / 2, h * 0.68, 13, '#4a443c', 700, 'center');
  speckle(g, r, w, h, 200, '#000', 0.06);
}, false, { glow: 0.15 });
defineTex('aqLocker', 256, 256, (g, r, w, h) => {
  g.fillStyle = '#c9b06a';
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 3; x++) {
      g.strokeStyle = '#6e5c2e';
      g.lineWidth = 3;
      g.strokeRect((x * w) / 3 + 3, (y * h) / 4 + 3, w / 3 - 6, h / 4 - 6);
      text(g, String(y * 3 + x + 1), (x * w) / 3 + 18, (y * h) / 4 + 18, 16, '#4a3c1c', 800, 'center');
      g.fillStyle = r() < 0.6 ? '#4f7a4c' : '#9a4438';
      g.fillRect((x * w) / 3 + 62, (y * h) / 4 + 14, 9, 9);
    }
}, false, { rough: 0.4 });
/** A wall-wide drawing: the streets round the tower in two colours. */
defineTex('aqMural', 1024, 384, (g, r, w, h) => {
  g.fillStyle = '#cfc4ae';
  g.fillRect(0, 0, w, h);
  for (let l = 0; l < 3; l++)
    for (let x = -20; x < w; ) {
      const bw = 26 + r() * 60, bh = h * (0.3 + r() * 0.42) * (1 - l * 0.22), y = h - bh;
      g.fillStyle = ['#b3a78f', '#8f8a7a', '#5f655f'][l];
      g.fillRect(x, y, bw, bh);
      g.fillStyle = ['#cdbf9f', '#d6c08a', '#d8a24a'][l];
      for (let a = x + 6; a < x + bw - 8; a += 11) for (let b = y + 9; b < h - 12; b += 15) if (r() < 0.62) g.fillRect(a, b, 6, 8);
      x += bw + 2 + r() * 10;
    }
  g.fillStyle = '#a5543e';
  g.beginPath();
  g.arc(w * 0.78, h * 0.24, 38, 0, 7);
  g.fill();
}, false, { glow: 0.2 });
defineTex('aqGlowTri', 64, 64, (g, _r, w, h) => {
  g.fillStyle = '#f4efe2';
  g.fillRect(0, 0, w, h);
}, false, { glow: 0.75 });
const clearTex = (key: string, w: number, h: number, d: Draw, o = {}) => defineTex(key, w, h, (g, r, a, b) => (g.clearRect(0, 0, a, b), d(g, r, a, b)), false, { alpha: true, ...o });
clearTex('aqDots', 512, 32, (g, _r, w) => {
  g.fillStyle = '#d6a832';
  for (let x = 16; x < w; x += 32) (g.beginPath(), g.arc(x, 16, 10, 0, 7), g.fill());
});
clearTex('aqArrow', 128, 256, (g, _r, w, h) => {
  g.fillStyle = '#c99a34';
  g.beginPath();
  g.moveTo(w / 2, 14);
  g.lineTo(w - 14, 84);
  g.lineTo(w * 0.64, 84);
  g.lineTo(w * 0.64, h * 0.6);
  g.lineTo(w * 0.36, h * 0.6);
  g.lineTo(w * 0.36, 84);
  g.lineTo(14, 84);
  g.fill();
  text(g, '걷거나 뛰지', w / 2, h * 0.74, 21, '#4a4034', 800, 'center');
  text(g, '마세요', w / 2, h * 0.86, 21, '#4a4034', 800, 'center');
});
/** What feet and rain leave on paving: gum, a spill, a run of scuffs. */
clearTex('aqStain', 256, 256, (g, r, w, h) => {
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(44,40,36,${0.2 + r() * 0.35})`;
    g.beginPath();
    g.ellipse(w * (0.1 + r() * 0.8), h * (0.1 + r() * 0.8), 2 + r() * 4, 2 + r() * 3, r() * 3, 0, 7);
    g.fill();
  }
  for (let k = 0; k < 3; k++) {
    const x = w * (0.25 + r() * 0.5), y = h * (0.25 + r() * 0.5), q = 24 + r() * 36, s = g.createRadialGradient(x, y, 2, x, y, q);
    s.addColorStop(0, 'rgba(60,52,44,0.3)');
    s.addColorStop(0.8, 'rgba(60,52,44,0.16)');
    s.addColorStop(1, 'rgba(60,52,44,0)');
    g.fillStyle = s;
    g.fillRect(x - q, y - q, q * 2, q * 2);
  }
});
clearTex('aqLitter', 256, 256, (g, r, w, h) => {
  for (let i = 0; i < 70; i++) {
    const d = Math.pow(r(), 0.7) * w * 0.46, a = r() * 7;
    g.save();
    g.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d);
    g.rotate(r() * 7);
    g.fillStyle = ['#a88a3a', '#8c6c34', '#6f5230', '#b89a4c'][i % 4];
    g.beginPath();
    g.moveTo(0, 5);
    g.arc(0, 0, 6, -2.7, -0.45);
    g.fill();
    g.restore();
  }
});

// ------------------------------------------------------------------ helpers
/** One cell (counted from the top left) of an nx x ny atlas, upright, facing a. */
function cell(B: Builder, key: string, nx: number, ny: number, i: number, u: number, y: number, v: number, w: number, h: number, a: number, tilt = 0) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv') as Uv, c = i % nx, q = Math.floor(i / nx) % ny;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (c + uv.getX(k)) / nx, (ny - 1 - q + uv.getY(k)) / ny);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(tilt)).setPosition(u, y, v));
  B.add(key, g);
}
const onFloor = (B: Builder, key: string, u: number, y: number, v: number, w: number, d: number, a = 0) => cell(B, key, 1, 1, 0, u, y, v, w, d, a, -PI / 2);
/** A framed poster on a wall. */
export function poster(B: Builder, i: number, u: number, y: number, v: number, w: number, a: number) {
  const h = w * 1.5, s = Math.sin(a), c = Math.cos(a);
  B.box('blackMetal', u + s * 0.02, y - h / 2 - 0.04, v + c * 0.02, w + 0.08, h + 0.08, 0.035, a);
  cell(B, 'aqPoster', 4, 2, i, u + s * 0.042, y, v + c * 0.042, w, h, a);
}
/** A roll-up banner on its foot. */
function banner(B: Builder, i: number, u: number, v: number, a: number) {
  B.box('steel', u, 0, v, 0.78, 0.09, 0.22, a);
  cell(B, 'aqBanner', 6, 1, i, u, 1.08, v, 0.7, 1.94, a);
  B.box('laminate', u - Math.sin(a) * 0.01, 0.1, v - Math.cos(a) * 0.01, 0.7, 1.94, 0.006, a);
  B.solid(u, v, 0.36, 0.1, 1.9, false, a);
}
const bin = (B: Builder, u: number, v: number, a = 0) => {
  for (const s of [-0.26, 0.26]) {
    B.box(s < 0 ? 'steel' : 'aqPortal', u + s, 0, v, 0.46, 0.92, 0.42, a, 0.6);
    B.box('blackMetal', u + s, 0.92, v, 0.3, 0.02, 0.18, a);
  }
  cell(B, 'aqBill', 4, 4, 10, u - 0.26, 0.66, v + 0.215 * (Math.cos(a) < 0 ? -1 : 1), 0.24, 0.24, a);
  B.solid(u, v, 0.5, 0.22, 0.95, true);
};

// ------------------------------------------------------------------ a shop
/** What a shop hangs, heaps and pastes up besides its fittings; `top`: its ceiling. */
export function* dress(B: Builder, R: Room, q: { kind: string; open?: boolean }, g: Goods | null, top: number, i: number): Generator<void> {
  const { hw, d } = R, side0 = 1.5, len = d - (q.open ? 0.9 : 0.5) - side0, band = Math.min(0.8, top - 2.56);
  const art = g?.mid === 'art';
  if (g && !art && band > 0.3) {
    // the picture band over the shelves, a trade's one or two rows of it
    const run = (w: number, put: (t: number, w: number, row: number) => void) => {
      const n = Math.max(1, Math.round(w / (band * 7)));
      for (let k = 0; k < n; k++) put(-w / 2 + (w * (k + 0.5)) / n, w / n, (i + k) % 4);
    };
    for (const s of [-1, 1]) run(len, (t, w, row) => cell(B, 'aqHead', 1, 4, row, s * (hw - 0.14), 2.5 + band / 2, side0 + len / 2 + t, w, band, (-s * PI) / 2)), B.box('laminate', s * (hw - 0.07), 2.48, side0 + len / 2, 0.1, band + 0.04, len);
    if (!q.open && g.mid !== 'rack') run(2 * hw - 0.9, (t, w, row) => cell(B, 'aqHead', 1, 4, row + 1, t, 2.5 + band / 2, d - 0.14, w, band, PI)), B.box('laminate', 0, 2.48, d - 0.07, 2 * hw - 0.9, band + 0.04, 0.1);
    // the price rails along the shelves' boards
    if (g.mid !== 'rack' && g.wall !== 'aqCapsule' && g.wall !== 'aqBooth')
      for (const s of [-1, 1])
        for (let j = 1; j < 5; j++) {
          const n = Math.max(1, Math.round(len / 2));
          for (let k = 0; k < n; k++) B.quad('aqPriceRail', s * (hw - 0.366), 0.47 * j + 0.015, side0 + (len * (k + 0.5)) / n, len / n, 0.045, (-s * PI) / 2);
        }
  }
  yield;
  // posters by the way in and on what wall is left
  for (const s of [-1, 1]) poster(B, i * 3 + (s > 0 ? 5 : 0), s * (hw - 0.02), 1.55, 0.92, 0.72, (-s * PI) / 2);
  if (g?.mid === 'rack') for (let u = -hw + 2.5; u < hw - 2.2; u += 1.5) poster(B, i + Math.round(u * 3 + 40), u, 1.7, d - 0.03, 0.9, PI);
  // boards hung from the ceiling, both ways
  const nu = hw > 4.6 ? 3 : 2;
  if (!art)
    for (let a = 0, n = i; a < nu; a++)
      for (let v = 1.9; v < d - 1.5; v += 3.1, n++) {
        const u = -hw + (2 * hw * (a + 0.5)) / nu + ((n % 3) - 1) * 0.3, y = Math.min(2.72, top - 0.32);
        for (const s of [-0.3, 0.3]) B.box('blackMetal', u + s, y + 0.17, v, 0.01, top - y - 0.17, 0.01);
        B.box('laminate', u, y - 0.18, v, 0.76, 0.36, 0.02);
        for (const f of [0, PI]) cell(B, 'aqHang', 4, 4, n * 5, u, y, v + (f ? -0.014 : 0.014), 0.74, 0.34, f);
      }
  yield;
  if (g && !art && g.mid !== 'booth') {
    // heaped tables across the front, crates under them, one at either side of the way in
    const wide = hw > 3.4;
    for (const s of wide ? [-1, 1] : [i % 2 ? 1 : -1]) {
      const u = s * hw * (wide ? 0.42 : 0.3), v = 1.12;
      for (const e of [-0.36, 0.36]) B.box(g.lamp === 'aqWarm' ? 'aqWood' : 'aqCrate', u + e, 0, v, 0.7, 0.62, 0.62, 0, 0.62);
      B.box('laminate', u, 0.62, v, 1.46, 0.03, 0.66);
      const small = g.mid === 'rack' ? 'shoe' : ['scent', 'living', 'phone', 'glasses', 'capsule', 'models', 'figure'].includes(g.mid) ? 'mart' : g.mid === 'plant' ? 'mart' : g.mid;
      for (let k = 0; k < 15; k++) {
        shown(B, small as Goods['mid'], u - 0.6 + (k % 6) * 0.24, 0.65, v - 0.2 + Math.floor(k / 6) * 0.2, false);
        if (k % 5 === 4) yield;
      }
      cell(B, 'aqHang', 4, 4, i * 7 + (s > 0 ? 2 : 9), u, 0.34, v - 0.316, 0.62, 0.31, PI);
      B.solid(u, v, 0.74, 0.34, 0.8);
      if (g.mid !== 'capsule') B.spot(B.browse, u + s * 0.3, 0.32, 0);
    }
    // more people along the shelves
    for (const s of [-1, 1]) for (let v = 2.3; v < d - 2.6; v += 2.3) B.spot(B.browse, s * (hw - 0.95), v + B.r() * 0.6, (s * PI) / 2 + (B.r() - 0.5) * 0.6);
  }
  yield;
  // the till: bags hung on it, the card reader, bills; a mat before it
  if (g) {
    const tu = hw - 2.2, tv = d - (q.open ? 2.3 : 2.2);
    for (let k = 0; k < 3; k++) cell(B, 'aqBill', 4, 4, i * 3 + k * 5, tu - 0.6 + k * 0.36, 0.62, tv - 0.012, 0.28, 0.28, PI);
    B.box('blackMetal', tu + 0.05, 1.0, tv + 0.12, 0.09, 0.05, 0.16, 0.3);
    for (let k = 0; k < 5; k++) pack(B, tu + 0.78, 1.0 + k * 0.045, tv + 0.3, 0.26, 0.04, 0.34, (B.r() - 0.5) * 0.2);
    B.box('vinylBlack', tu, 0.021, tv - 0.55, 1.4, 0.008, 0.6);
    B.spot(B.browse, tu, tv - 0.5, 0);
    B.spot(B.browse, tu + (i % 2 ? 0.2 : -0.2), tv - 1.25, 0);
  }
  if (!g) {
    // a place that serves: the running words over its front, the machine that takes orders, the
    // posts and belt of its queue, dishes in pictures along both walls, trays to give back
    if (top > 2.9) B.box('blackMetal', 0, 2.62, 0.3, Math.min(2.4, hw * 1.4), 0.24, 0.05), B.quad('aqTicker', 0, 2.74, 0.272, Math.min(2.3, hw * 1.36), 0.2, PI);
    for (const s of [-1, 1]) for (let v = 2.2, n = 0; v < d - 1.2; v += 1.7, n++) if (n % 3 !== 2) cell(B, 'aqDish', 3, 2, n + i + (s > 0 ? 2 : 0), s * (hw - 0.03), 1.95, v, 1.2, 1.2, (-s * PI) / 2); else poster(B, i * 2 + Math.round(v * 3) + (s > 0 ? 3 : 0), s * (hw - 0.02), 1.75, v, 0.62, (-s * PI) / 2);
    const s = i % 2 ? 1 : -1, u = s * (hw - 0.42);
    B.box('laminate', u, 0, 0.42, 0.5, 0.95, 0.3);
    B.box('blackMetal', u, 0.95, 0.42, 0.44, 0.72, 0.08);
    B.quad('aqKiosk', u, 1.32, 0.378, 0.38, 0.64, PI);
    B.solid(u, 0.42, 0.26, 0.16, 1.7);
    B.spot(B.browse, u - s * 0.05, -0.28, 0);
    B.spot(B.browse, u - s * 0.1, -0.95, 0);
  }
  // the front's bills, a banner opposite what is put out
  for (const s of [-1, 1]) cell(B, 'aqBill', 4, 4, i * 2 + (s > 0 ? 7 : 0), s * hw, 1.5, -0.112, 0.17, 0.17, PI);
  for (const s of [-1, 1]) cell(B, 'aqBill', 4, 4, i + (s > 0 ? 3 : 10), s * hw, 1.26, -0.112, 0.17, 0.17, PI);
  if (i % 3 !== 2) banner(B, i, (i % 2 ? 1 : -1) * (hw - 0.62), -0.3, PI);
}

// ------------------------------------------------------------------ the concourse
const CARTS = ['mart', 'plush', 'bread', 'pens', 'cosme', 'books'] as const;
/** A little stall of its own in the walk: a heaped cart under a striped roof. */
function cart(B: Builder, u: number, i: number, v = 0) {
  const m = CARTS[i % CARTS.length];
  B.box('aqWood', u, 0.16, v, 1.6, 0.62, 0.74, 0, 0.9);
  for (const s of [-0.55, 0.55]) for (const q of [-0.36, 0.36]) B.cyl('blackMetal', u + s, 0, v + q, 0.1, 0.1, 0.16, 10);
  B.box('laminate', u, 0.78, v, 1.66, 0.03, 0.8);
  B.box('woodTop', u, 0.81, v, 1.5, 0.2, 0.26, 0, 0.8);
  for (const s of [-0.76, 0.76]) B.box('steel', u + s, 0.8, v, 0.03, 1.45, 0.03);
  for (const q of [-1, 1]) {
    const g = new THREE.BoxGeometry(1.8, 0.015, 0.5);
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(q * 0.35).setPosition(u, 2.22, v + q * 0.22));
    B.add('aqAwn', g);
    cell(B, 'aqHang', 4, 4, i * 3 + (q > 0 ? 1 : 8), u, 1.98, v + q * 0.43, 0.7, 0.2, q > 0 ? 0 : PI);
    for (let k = 0; k < 7; k++) shown(B, m, u - 0.66 + k * 0.22, 0.81, v + q * 0.26, false);
    B.spot(B.browse, u + q * 0.35, v + q * 0.74, q > 0 ? PI : 0);
  }
  for (let k = 0; k < 5; k++) shown(B, m, u - 0.56 + k * 0.28, 1.01, v, false);
  B.solid(u, v, 0.84, 0.4, 2.2);
  B.spot(B.staff, u + 1.15, v, -PI / 2);
}
defineTex('aqAwn', 128, 64, (g, r, w, h) => {
  for (let x = 0; x < w; x += 16) (g.fillStyle = (x / 16) % 2 ? '#e8dec8' : '#7a4a3a'), g.fillRect(x, 0, 16, h);
  speckle(g, r, w, h, 120, '#000', 0.08);
}, true);
/** A standing screen, lit on both faces. */
function screen(B: Builder, u: number) {
  B.box('blackMetal', u, 0, 0, 0.72, 0.05, 0.42);
  B.box('blackMetal', u, 0.05, 0, 0.66, 1.8, 0.09);
  for (const f of [0, PI]) B.quad('aqKiosk', u, 1.02, f ? -0.049 : 0.049, 0.6, 1.2, f);
  B.solid(u, 0, 0.35, 0.2, 1.85);
}

/** The walk between the shops on floor k (0..4), its ceiling at HC, and the walls no shop stands on. */
export function* concourse(B: Builder, k: number, HC: number): Generator<void> {
  const ground = k === 0, r = B.r, well = (u: number) => u > -9.2 && u < 2.6;
  const u0 = -34, u1 = ground ? 52 : 48;
  // ---- the ceiling: a lattice of white tubes, lit triangles in it, what hangs from it
  const bar = (ua: number, va: number, ub: number, vb: number, key = 'laminate') => B.box(key, (ua + ub) / 2, HC - 0.16, (va + vb) / 2, Math.hypot(ub - ua, vb - va), 0.045, 0.045, -Math.atan2(vb - va, ub - ua));
  for (let u = u0, n = 0; u < u1 - 2; u += 3, n++) {
    if (k === 4) {
      // black and open: ducts, a tray of cables, hung lamps
      B.box('steel', u + 1.5, HC - 0.42, 1.75, 3.02, 0.34, 0.5, 0, 1);
      B.box('blackMetal', u + 1.5, HC - 0.2, -1.9, 3.02, 0.06, 0.34);
      for (const q of [-1.96, -1.88, -1.8]) B.box('aqClothC', u + 1.5, HC - 0.15, q, 3.02, 0.03, 0.03);
      if (n % 2) B.cyl('steel', u, HC - 0.56, 1.75, 0.16, 0.2, 0.14, 12);
    } else {
      bar(u, -2.9, u, 3.1);
      if (!well(u)) bar(u, -2.9, u + 3, 3.1), bar(u + 3, -2.9, u, 3.1);
      if (n % 3 === 1 && !well(u) && !well(u + 3)) {
        const y = HC - 0.05, g = new THREE.BufferGeometry(), z = n % 2 ? 1 : -1;
        const p = z > 0 ? [u + 0.15, 3.0, u + 1.5, 0.35, u + 2.85, 3.0] : [u + 2.85, -2.8, u + 1.5, -0.15, u + 0.15, -2.8];
        g.setAttribute('position', new THREE.Float32BufferAttribute([p[0], y, p[1], p[2], y, p[3], p[4], y, p[5]], 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute([0, -1, 0, 0, -1, 0, 0, -1, 0], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
        B.add('aqGlowTri', g);
      }
    }
    // sprinklers, detectors, speakers, camera domes, the round diffusers
    B.cyl('steel', u + 0.8, HC - 0.2, 1.2, 0.03, 0.012, 0.07, 6);
    B.cyl('laminate', u + 2.2, HC - 0.2, -1.1, 0.06, 0.05, 0.05, 10);
    if (n % 3 === 0) B.cyl('blackMetal', u, HC - 0.32, 0.5, 0.09, 0.05, 0.13, 12), B.cyl('laminate', u, HC - 0.2, 0.5, 0.11, 0.11, 0.04, 12);
    if (n % 2) B.cyl('laminate', u + 1.4, HC - 0.17, -2.2, 0.24, 0.3, 0.06, 16), B.cyl('blackMetal', u + 1.4, HC - 0.175, -2.2, 0.17, 0.17, 0.01, 16);
    if (n % 4 === 3) yield;
  }
  yield;
  // guide signs across the walk, the way out in green
  const hang = (u: number, i: number, w: number, h: number, y: number) => {
    for (const s of [-1, 1]) B.box('blackMetal', u, y + h / 2, s * w * 0.4, 0.015, HC - y - h / 2 - 0.1, 0.015);
    B.box('blackMetal', u, y - h / 2 - 0.02, 0, 0.09, h + 0.04, w + 0.04);
    for (const s of [-1, 1]) cell(B, 'aqGuide', 1, 6, i, u + s * 0.048, y, 0, w, h, (s * PI) / 2);
  };
  for (const [u, i] of [[-31.5, 2], [-13.5, 0], [6.5, 0], [17, 2], [30, k ? 3 : 4], [45, 1]]) hang(u, i, 2.1, 0.39, 2.75);
  for (const u of [-34.6, 47.2]) hang(u, 5, 0.9, 0.17, 2.55);
  // cloth banners along both sides, over what heads reach
  const y0 = ground ? 3.3 : 2.55, bh = ground ? 2.3 : 1.15;
  for (let u = -27.5, n = k; u < 44; u += 9, n++) {
    if (well(u)) continue;
    for (const v of [-1.55, 1.75]) {
      B.box('blackMetal', u, y0 + bh, v, 0.02, 0.02, bh * 0.5 + 0.1);
      B.box('blackMetal', u, y0 + bh, v, 0.01, HC - y0 - bh - 0.1, 0.01);
      for (const s of [-1, 1]) cell(B, 'aqBanner', 6, 1, n + (v > 0 ? 3 : 0), u + s * 0.006, y0 + bh / 2, v, bh * 0.42, bh, (s * PI) / 2);
    }
  }
  yield;
  // ---- on the floor: stalls, screens, bins
  for (const [i, u] of (ground ? [-13.5, 8.5, 32.3, 44.2] : [-23.2, 15, 27, 37]).entries()) cart(B, u, i + k * 2), yield;
  for (const u of ground ? [-24.4, 14.5, 29] : [-33.2, -12.6, 11.6, 45.6]) screen(B, u);
  for (const u of ground ? [-17.6, 21.8] : [-27.4, 24.6]) bin(B, u, 0);
  for (const u of ground ? [-20, 26, 38] : [-30, -16, 8, 22, 32, 42]) {
    // what those on the benches have with them; a second pot at the bench's other end
    pack(B, u + 0.55, 0, 0.42, 0.3, 0.36, 0.13, 0.2);
    B.cyl('aqCream', u, 0.44, 0.12, 0.035, 0.03, 0.1, 8);
    B.cyl('aqBarrel', u + 1.12, 0, 0, 0.22, 0.17, 0.4, 12);
    leaves(B, u + 1.12, 0.78, 0, 0.34, 0.66, 26);
    B.solid(u + 1.12, 0, 0.22, 0.22, 1);
  }
  // arrows at the foot of the lanes
  const fy = ground ? 0.066 : 0.014;
  for (const v of [4.95, 3.65]) onFloor(B, 'aqArrow', ground ? -12.6 : -9.1, fy, v, 0.55, 1.1, -PI / 2);
  yield;
  // ---- the wall of the lifts: lit posters, the hose cabinet, lockers, bills
  const W = -2.985;
  const lots: [number, string][] = ground ? [[5.2, 'p'], [6.7, 'p'], [8.2, 'p'], [9.9, 'f'], [16.7, 'p'], [27.4, 'b'], [28.6, 'p'], [30.4, 'l'], [32.2, 'l']] : [[10.2, 'p'], [16.55, 'f'], [23.4, 'p'], [24.4, 'b'], [45.9, 'p'], [47.3, 'p'], [48.4, 'f']];
  for (const [i, [u, w]] of lots.entries()) {
    if (w === 'p') poster(B, i + k * 3, u, 1.55, W, 1.0, 0);
    else if (w === 'f') {
      B.box('steel', u, 0.35, W + 0.06, 0.72, 0.96, 0.14);
      B.quad('aqFire', u, 0.83, W + 0.134, 0.7, 0.94, 0);
      B.cyl('aqRose', u, 1.9, W + 0.05, 0.07, 0.07, 0.1, 10);
      cell(B, 'aqBill', 4, 4, 13, u, 1.55, W + 0.01, 0.26, 0.26, 0);
      // the extinguishers by it
      for (const s of [0.5, 0.66]) B.cyl('aqCrate', u + s, 0, W + 0.14, 0.06, 0.07, 0.42, 9), B.cyl('blackMetal', u + s, 0.42, W + 0.14, 0.02, 0.05, 0.1, 6);
    } else if (w === 'l') {
      B.box('aqLocker', u, 0, W + 0.28, 1.7, 1.9, 0.54, 0, 1.7);
      B.solid(u, W + 0.28, 0.85, 0.28, 1.9);
    } else for (let q = 0; q < 6; q++) cell(B, 'aqBill', 4, 4, q * 3 + k, u - 0.3 + (q % 2) * 0.4, 1.95 - Math.floor(q / 2) * 0.4, W + 0.006, 0.34, 0.34, 0);
  }
  if (!ground) {
    // ---- the lounges' bare walls: a drawing across each, posters, the stair's doors
    const c = -42.4;
    if (k !== 2 && k !== 3) {
      B.quad('aqMural', c, 2.0, -10.57, 9.6, 2.9, 0);
      if (k !== 1) B.quad('aqMural', c, 2.0, 16.67, 9.6, 2.9, PI);
    }
    for (const [i, v] of [-13.6, -11.9, -5.2, -3.6].entries()) poster(B, i + k * 2, 57.92, 1.7, v, 1.0, -PI / 2);
    for (const [i, u] of [50.2, 51.9, 53.6, 55.3].entries()) poster(B, i + k * 2 + 1, u, 1.7, 16.67, 1.0, PI);
    B.quad('elevator', 57.93, 1.05, -8.9, 1.0, 2.1, -PI / 2);
    cell(B, 'aqGuide', 1, 6, 5, 57.93, 2.3, -8.9, 0.9, 0.17, -PI / 2);
    for (const v of [-10.6, 0.4]) bin(B, 50.4, v, 0);
    banner(B, k, 50.2, 13.2, PI / 2);
    banner(B, k + 2, 50.2, -12.6, PI / 2);
    // flags of the season over the window's floor, mannequins and pots before the glass
    if (k < 4)
      for (let v = 2.4, n = k; v < 13.4; v += 1.7, n++) {
        cell(B, 'aqBanner', 6, 1, n, 56.6, HC - 1.05, v, 0.62, 1.7, PI / 2);
        cell(B, 'aqBanner', 6, 1, n + 2, 56.59, HC - 1.05, v, 0.62, 1.7, -PI / 2);
        if (n % 2) {
          mannequin(B, 57.1, v);
          B.solid(57.1, v, 0.24, 0.24, 1.8);
        } else {
          B.cyl('aqCream', 57.2, 0, v, 0.26, 0.2, 0.42, 12);
          leaves(B, 57.2, 0.9, v, 0.45, 0.9, 30);
          B.solid(57.2, v, 0.26, 0.26, 1.2);
        }
      }
    for (const v of [-0.6, 0.9]) poster(B, k + Math.round(v * 4 + 9), 57.92, 1.7, v, 1.0, -PI / 2);
    screen(B, 51.6);
    for (const [n, v] of [5.6, -7.0].entries()) cart(B, 52.0, n * 3 + k + 1, v), onFloor(B, 'aqRug', 54.4, 0.013, v + 2.4, 3.4, 2.4);
    if (k === 1 || k === 4) {
      // the end wall of the offices' hall and of the food court: pictures, a ledge with trays and pots
      const a = -48.76;
      for (const [n, v] of [-8, -5.6, -3.2, 5.2, 12.6, 14.6].entries()) poster(B, n + k, a, 1.75, v, 1.1, PI / 2);
      if (k === 4) {
        B.box('aqWood', a + 0.26, 0, 9, 0.44, 0.95, 5.6, 0, 1.4);
        B.solid(a + 0.26, 9, 0.24, 2.8, 1);
        cell(B, 'aqHang', 4, 4, 14, a + 0.02, 2.05, 9, 1.6, 0.8, PI / 2);
        for (let q = 0; q < 6; q++) for (let t = 0; t < 5; t++) B.box('aqPortal', a + 0.26, 0.95 + t * 0.022, 6.7 + q * 0.62, 0.34, 0.018, 0.46);
        for (const v of [10.6, 11.4]) (B.cyl('aqCream', a + 0.26, 0.95, v, 0.14, 0.1, 0.2, 12), leaves(B, a + 0.26, 1.45, v, 0.28, 0.6, 24));
        for (const [u, v] of [[-37.4, -6.6], [-37.4, 13.8], [-47.2, -9.2], [-47.2, 14.9]]) (B.cyl('aqBarrel', u, 0, v, 0.34, 0.27, 0.55, 14), leaves(B, u, 1.35, v, 0.75, 1.5), B.solid(u, v, 0.34, 0.34, 1.6));
      }
    }
    // somewhere to sit and stand in the middle of the bigger floor
    for (const v of [-9.4, -4.2, 11.0]) (B.table(53.2, v, 1.2, 0.7, 'woodTop'), B.chair(53.2, v - 0.62, 0, 'woodTop'), B.chair(53.2, v + 0.62, PI, 'woodTop'));
  } else {
    // the mats inside the doors, the umbrella stand
    for (const [a, b, e, f] of [[-35.2, -33.2, -4.8, 2.8], [16.4, 19.6, 9.8, 11.4], [51.6, 53.2, -2.4, 1.6]]) B.flat('aqMat', a, b, e, f, 0.064, true, 1);
    for (const [u, v] of [[-34.6, 2.85], [53.2, 1.72]]) {
      B.box('steel', u, 0, v, 0.5, 0.62, 0.24);
      for (let q = 0; q < 6; q++) B.cyl(['aqDenim', 'aqClothB', 'vinylBlack'][q % 3], u - 0.18 + (q % 3) * 0.17, 0.2, v + (q < 3 ? -0.05 : 0.06), 0.03, 0.012, 0.66, 6);
      B.solid(u, v, 0.25, 0.12, 0.8);
    }
    yield;
    yield* outdoors(B);
  }
  for (let q = 0; q < 8; q++) {
    const u = -31 + q * 10.3 + r() * 3;
    if (!well(u)) onFloor(B, 'aqStain', u, fy - 0.004, -1.2 + r() * 2.6, 1.3, 1.3, r() * 6);
  }
}
defineTex('aqRug', 256, 192, (g, r, w, h) => {
  g.fillStyle = '#6d5a4c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) (g.strokeStyle = ['#c9b48e', '#8c4a3c', '#355a58', '#c9b48e'][i]), (g.lineWidth = 5), g.strokeRect(10 + i * 14, 10 + i * 14, w - 20 - i * 28, h - 20 - i * 28);
  speckle(g, r, w, h, 2400, '#1c1612', 0.16);
}, false, { rough: 0.98 });
defineTex('aqMat', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#33322f';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#45433e';
  for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 4, h);
  speckle(g, r, w, h, 500, '#9a9080', 0.18);
}, true, { rough: 0.98 });

// ------------------------------------------------------------------ outside, on the land
/** Round the ground floor: what the photographs of its four sides show on the paving and the glass. */
function* outdoors(B: Builder): Generator<void> {
  const r = rng(5517);
  // bills and posters on the shop glass, the yellow dots by the doors
  let n = 0;
  for (const [ua, va, ub, vb, kind] of GROUND) {
    if (kind !== 'glass') continue;
    const l = Math.hypot(ub - ua, vb - va), du = (ub - ua) / l, dv = (vb - va) / l, a = Math.atan2(-dv, du), m = Math.max(1, Math.round(l / 2.1)), w = l / m;
    for (let k = 0; k < m; k++, n++) {
      const s = (k + 0.5) * w, u = ua + du * s - dv * 0.03, v = va + dv * s + du * 0.03, q = (n * 7) % 10;
      if (q < 3) cell(B, 'aqPoster', 4, 2, n, u, 1.35, v, 0.86, 1.29, a);
      else if (q < 5) for (const e of [-0.45, 0.4]) cell(B, 'aqBill', 4, 4, n * 3 + (e > 0 ? 5 : 0), u + du * e, 1.45, v + dv * e, 0.3, 0.3, a);
      else if (q === 5) cell(B, 'aqBanner', 6, 1, n, u, 1.45, v, 0.7, 2.1, a);
      if (k < 2 || k >= m - 2) cell(B, 'aqDots', 1, 1, 0, u, 1.05, v, w - 0.14, 0.11, a);
    }
    yield;
  }
  // bills on the columns, cylinders of light and cameras under the soffit
  for (const [i, [u, v, R]] of COLUMNS.entries()) {
    const f = v > 0 ? 0 : PI, s = v > 0 ? 1 : -1;
    cell(B, 'aqBill', 4, 4, i * 5, u, 1.55, v + s * (R + 0.02), 0.3, 0.3, f);
    if (i % 2) cell(B, 'aqBill', 4, 4, i * 5 + 3, u, 1.2, v + s * (R + 0.02), 0.3, 0.3, f);
  }
  const lamp = (u: number, v: number) => (B.cyl('laminate', u, 5.85, v, 0.09, 0.09, 0.42, 12), B.cyl('aqLine', u, 5.84, v, 0.075, 0.075, 0.012, 12), B.box('blackMetal', u, 6.27, v, 0.02, 0.2, 0.02));
  for (let u = -30; u < 54; u += 5.6) lamp(u, 14.3);
  for (const v of [-11, -5, 0, 5, 10]) lamp(55.9, v);
  for (const [u, v] of [[-37.4, -5.6], [15.2, 13.4], [21, 13.4], [55, -9.4], [55, 2.6], [-46, 13.4]]) {
    B.box('laminate', u, 5.35, v, 0.12, 0.12, 0.3, 0.5);
    B.cyl('blackMetal', u, 5.47, v, 0.02, 0.02, 0.9, 6);
  }
  yield;
  // the hedge and its iron rail along the forest trail (where: DRESS in render/aqsite.ts)
  for (const [kind, u, v, hu, hv, h] of DRESS) {
    if (kind === 'hedge') B.box('aqHedge', u, 0, v, hu * 2, h, hv * 2, 0, 1), B.box('wallConcrete', u, 0, v, hu * 2 + 0.12, 0.14, hv * 2 + 0.12);
    else if (kind === 'rail') {
      const along = hu > hv, l = Math.max(hu, hv) * 2;
      for (const y of [0.16, h]) B.box('blackMetal', u, y, v, along ? l : 0.05, 0.05, along ? 0.05 : l);
      for (let t = -l / 2; t <= l / 2 + 0.01; t += 0.16) {
        const post = Math.abs(((t + l / 2) / 1.92) % 1) < 0.05;
        B.box('blackMetal', along ? u + t : u, 0, along ? v : v + t, post ? 0.05 : 0.016, h + (post ? 0.09 : 0), post ? 0.05 : 0.016);
      }
    } else if (kind === 'names') {
      for (let k = 0; k < 8; k++) {
        const a = (k % 3) * 0.09 - 0.09, y = 0.1 + (7 - k) * 0.24, g = new THREE.BoxGeometry(hu * 2, 0.232, hv * 2), uv = g.getAttribute('uv') as Uv;
        for (let q = 0; q < uv.count; q++) uv.setY(q, (7 - k + 0.02 + uv.getY(q) * 0.96) / 8);
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y + 0.116, v));
        B.add('aqCube', g);
      }
      B.box('blackMetal', u, 0, v, hu * 2 + 0.06, 0.1, hv * 2 + 0.06);
    } else if (kind === 'screen') {
      const a = hu < hv ? (u < 0 ? -PI / 2 : PI / 2) : v > 0 ? 0 : PI, s = Math.sin(a), c = Math.cos(a);
      B.box('steel', u, 0, v, hu < hv ? 0.3 : 0.5, 0.05, hu < hv ? 0.5 : 0.3);
      B.box('blackMetal', u, 0.05, v, hu < hv ? 0.08 : 0.62, 1.75, hu < hv ? 0.62 : 0.08);
      B.quad('aqKiosk', u + s * 0.045, 1.05, v + c * 0.045, 0.56, 1.12, a);
    } else if (kind === 'banner') {
      const a = hu < hv ? (u < 0 ? -PI / 2 : PI / 2) : v > 0 ? 0 : PI, s = Math.sin(a), c = Math.cos(a);
      B.box('steel', u, 0, v, 0.78, 0.09, 0.22, a);
      B.box('laminate', u, 0.1, v, 0.7, 1.94, 0.006, a);
      cell(B, 'aqBanner', 6, 1, Math.round(Math.abs(u) * 3), u + s * 0.01, 1.08, v + c * 0.01, 0.7, 1.94, a);
    } else if (kind === 'bin') {
      B.box('steel', u - 0.24, 0, v, 0.44, 0.95, 0.4);
      B.box('aqPortal', u + 0.24, 0, v, 0.44, 0.95, 0.4);
      for (const s of [-0.24, 0.24]) B.box('blackMetal', u + s, 0.95, v, 0.3, 0.02, 0.2);
      cell(B, 'aqBill', 4, 4, 7, u - 0.24, 0.6, v + (v > 0 ? 0.205 : -0.205), 0.24, 0.24, v > 0 ? 0 : PI);
    } else if (kind === 'bench') {
      const along = hu > hv, l = Math.max(hu, hv) * 2;
      for (const o of [-0.15, 0, 0.15]) B.box('woodTop', u + (along ? 0 : o), 0.41, v + (along ? o : 0), along ? l : 0.12, 0.05, along ? 0.12 : l, 0, 0.7);
      for (const o of [-l * 0.38, l * 0.38]) B.box('blackMetal', u + (along ? o : 0), 0, v + (along ? 0 : o), along ? 0.06 : 0.42, 0.41, along ? 0.42 : 0.06);
    } else if (kind === 'pot') {
      B.cyl(Math.round(u) % 2 ? 'aqPortal' : 'aqBarrel', u, 0, v, hu, hu * 0.8, 0.55, 14);
      leaves(B, u, 0.55 + (h - 0.55) / 2, v, hu * 1.5, h - 0.5, 34);
    } else if (kind === 'bikes') {
      for (let t = -hu + 0.3; t < hu; t += 0.62) {
        B.box('steel', u + t, 0, v, 0.04, 0.72, 0.04);
        const k = Math.round((t + 9) * 10) % 4;
        if (k === 1) continue;
        for (const e of [-0.52, 0.52]) {
          const w = new THREE.TorusGeometry(0.33, 0.022, 6, 18);
          w.applyMatrix4(new THREE.Matrix4().makeRotationY(PI / 2).setPosition(u + t + 0.12, 0.36, v + e));
          B.add('vinylBlack', w);
        }
        const f = ['aqDenim', 'aqCrate', 'aqClothB', 'steel'][k];
        for (const [a, y0, b, y1] of [[-0.52, 0.36, -0.1, 0.8], [-0.1, 0.8, 0.4, 0.78], [-0.05, 0.34, 0.4, 0.78], [0.52, 0.36, 0.38, 1.0], [-0.52, 0.36, -0.05, 0.34], [-0.05, 0.34, -0.14, 0.92]]) {
          const g = new THREE.BoxGeometry(0.035, 0.035, Math.hypot(b - a, y1 - y0));
          g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.atan2(y1 - y0, b - a)).setPosition(u + t + 0.12, (y0 + y1) / 2, v + (a + b) / 2));
          B.add(f, g);
        }
        B.box('vinylBlack', u + t + 0.12, 0.92, v - 0.14, 0.13, 0.05, 0.25);
        B.box('blackMetal', u + t + 0.12, 1.0, v + 0.38, 0.52, 0.03, 0.03);
      }
    } else if (kind === 'boxes') {
      // what the dock has taken in
      for (let y = 0, k = 0; y < h - 0.2; y += 0.34, k++) for (let q = -1; q <= 1; q++) if (k < 2 || q !== 1) pack(B, u + q * hu * 0.64, y, v, hu * 0.6, 0.33, hv * 1.8, (r() - 0.5) * 0.1, 'aqCarton');
    } else if (kind === 'cone') {
      const g = new THREE.ConeGeometry(0.15, 0.7, 12);
      g.translate(u, 0.36, v);
      B.add('aqCone', g);
      B.box('blackMetal', u, 0, v, 0.36, 0.04, 0.36);
    }
    if (kind === 'rail' || kind === 'boxes') yield;
  }
  // under the feet: covers, a slot drain down the arcade, stains, fallen leaves
  for (let u = -30; u < 50; u += 2) if (u < 15 || u > 20) B.box('aqDrain', u + 1, 0.036, 17.35, 1.98, 0.012, 0.2, 0, 0.5);
  for (const [u, v] of [[-57, 6.2], [-41, 9.6], [30, 14.6], [59, 4], [-20, -16.6]]) B.cyl('aqCover', u, 0.045, v, 0.34, 0.34, 0.012, 22);
  for (let k = 0; k < 44; k++) {
    const s = k % 3, u = s === 0 ? -64 + r() * 26 : s === 1 ? -34 + r() * 88 : 55.5 + r() * 5, v = s === 0 ? -12 + r() * 27 : s === 1 ? 13.2 + r() * 3.6 : -16 + r() * 34;
    if (s === 0 && u > -58 && u < -48 && v > 4) continue; // (exit 4's stair)
    onFloor(B, 'aqStain', u, 0.058 + (k % 5) * 0.001, v, 1.1 + r(), 1.1 + r(), r() * 6);
  }
  for (const t of aqTrees()) {
    const [u, v] = aqLocal(t.x, t.z);
    if (t.y > 0.05 || u < -70) continue;
    onFloor(B, 'aqLitter', u + r() - 0.5, 0.078, v + (r() - 0.5) * 0.6, 2.2, 2.2, r() * 6);
  }
  yield;
}
defineTex('aqCarton', 512, 512, (g, r, w) => {
  // (sixteen of them, as the packs' atlas is cut)
  const n = 8, s = w / n;
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) * s, y = Math.floor(i / n) * s, k = r() * 24;
    g.fillStyle = `rgb(${168 + k},${132 + k},${92 + k * 0.7})`;
    g.fillRect(x, y, s, s);
    g.fillStyle = 'rgba(226,206,160,0.8)';
    g.fillRect(x + s * 0.42, y, s * 0.16, s);
    g.fillStyle = '#f0ece0';
    g.fillRect(x + s * 0.62, y + s * 0.16, s * 0.28, s * 0.2);
    g.fillStyle = 'rgba(40,34,28,0.7)';
    for (let q = 0; q < 6; q++) g.fillRect(x + s * (0.64 + q * 0.04), y + s * 0.19, 1.4, s * 0.12);
  }
});
defineTex('aqCone', 64, 128, (g, _r, w, h) => {
  g.fillStyle = '#b8552a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ece6d6';
  g.fillRect(0, h * 0.36, w, h * 0.16);
  g.fillRect(0, h * 0.62, w, h * 0.12);
}, true);
defineTex('aqDrain', 128, 64, (g, r, w, h) => {
  g.fillStyle = '#8a8c8a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#1e1f1f';
  for (let x = 6; x < w; x += 12) g.fillRect(x, 10, 5, h - 20);
  speckle(g, r, w, h, 200, '#5a4a38', 0.4);
}, true, { rough: 0.5 });
defineTex('aqCover', 128, 128, (g, r, w, h) => {
  g.fillStyle = '#5d5e5c';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#7a7b78';
  for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < w; x += 16) g.fillRect(x + 2, y + 5, 11, 5);
  speckle(g, r, w, h, 300, '#3a3026', 0.4);
}, true, { rough: 0.55 });

defineTex('aqTicker', 768, 64, (g, _r, w, h) => {
  g.fillStyle = '#0e0d0d';
  g.fillRect(0, 0, w, h);
  text(g, '주문은 기계에서 · 오늘 재료 소진 시 마감', w / 2, h / 2 + 2, 38, '#e0603a', 900, 'center', w - 20);
  g.fillStyle = 'rgba(14,13,13,0.75)';
  for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
}, false, { glow: 0.9 });

/** People standing about before the doors: in pairs, looking at a telephone, waiting (u, v, heading). */
export const OUTSIDE: [number, number, number][] = [
  [-39.6, 6.4, 1.2], [-38.9, 7.0, -2.0], [-41.2, -4.6, 0.6], [-40.5, -3.9, -2.5], [-46.4, 1.2, 1.8], [-52.5, 1.0, -1.4], [-51.7, 0.4, 1.7], [-58.4, -6.0, 0.4], [-57.8, -5.2, -2.7], [-60.5, 7.2, -1.6],
  [-55.0, -2.2, 0.8], [-54.3, -1.5, -2.3], [-59.2, 1.2, 2.2], [-61.4, 11.2, 1.4], [-60.7, 11.8, -2.0], [-56.8, 13.9, 0.3], [-47.0, -9.6, 1.0], [-46.3, -9.0, -2.1], [-43.0, 0.8, -1.5],
  [-44.2, 13.7, PI], [-37.8, 14.9, PI], [14.2, 13.7, 0.4], [22.2, 13.4, -0.6], [22.9, 13.9, -2.2], [-19.4, 15.3, PI], [-11.6, 15.3, PI], [28.4, 15.3, PI],
  [55.6, -4.0, 1.4], [56.6, 1.9, -1.0], [57.0, 1.2, 0.2], [56.0, -9.0, 1.9], [55.9, -11.0, 1.2], [59.3, 7.6, -1.6], [59.1, 8.4, -2.6],
];
export const outsideSpots = (): Spot[] =>
  OUTSIDE.map(([u, v, a]) => {
    const [x, z] = aqWorld(u, v), [ux, uz] = aqWorld(1, 0), [ox, oz] = aqWorld(0, 0), [vx, vz] = aqWorld(0, 1), s = Math.sin(a), c = Math.cos(a);
    return { x, z, yaw: Math.atan2((ux - ox) * s + (vx - ox) * c, (uz - oz) * s + (vz - oz) * c) };
  });
