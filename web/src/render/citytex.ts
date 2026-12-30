// The pictures of render/cityface.ts, all on one sheet of 2048 px: the firms' names in letters (a
// sheet of their own), wide panels and tall cloths of made-up advertising, the landing deck, the stalls'
// hatches. Names from docs/brand-bible.md; no real brand, no person.
import * as THREE from 'three';

export const SHEET = 2048;
type Rect = readonly [number, number, number, number];

/** Letters on the towers: text, colour, a mark before it. */
const WORDS: [string, string, 'dot' | 'ring' | 'bars' | 'leaf' | 'none'][] = [
  ['누리은행', '#e8eef2', 'ring'],
  ['심송전자', '#f2f4f6', 'none'],
  ['LZ', '#e6e2de', 'dot'],
  ['SQ텔레콤', '#f0e9e2', 'leaf'],
  ['흔대모터스', '#eef0f0', 'ring'],
  ['QT', '#f4f1ee', 'dot'],
  ['신세기', '#f2e7d6', 'none'],
  ['대한하늘항공', '#dfeaf2', 'ring'],
  ['삼냥식품', '#f3ece2', 'leaf'],
  ['농담식품', '#efe4dc', 'dot'],
  ['키야모터스', '#eceef0', 'bars'],
  ['라떼백화점', '#f5eee2', 'leaf'],
];
export const NAME_SHEET = [2048, 288] as const;
/** On a sheet of their own, four to a row; `r` is where a word is (as wide as it came out). */
export const NAMES: { r: Rect }[] = WORDS.map((_, i) => ({ r: [(i % 4) * 512, Math.floor(i / 4) * 96, 512, 96] }));

const W = 512, H = 288;
export const ART = {
  wide: Array.from({ length: 12 }, (_, i) => [(i % 4) * W, 288 + Math.floor(i / 4) * H, W, H] as Rect),
  tall: Array.from({ length: 6 }, (_, i) => [i * 260, 1160, 250, 600] as Rect),
  deck: [1564, 1160, 480, 480] as Rect,
  news: [0, 1768, 512, 246] as Rect,
  shoes: [520, 1768, 512, 246] as Rect,
  back: [1040, 1768, 320, 252] as Rect,
};

const pause = () => new Promise<void>((r) => setTimeout(r));

/** The names (drawn at once: cityface.ts needs their widths before it plans). */
export function paintNames(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = NAME_SHEET[0];
  c.height = NAME_SHEET[1];
  const g = c.getContext('2d')!;
  for (const [i, [text, col, mark]] of WORDS.entries()) {
    const r = NAMES[i].r as [number, number, number, number];
    g.save();
    g.translate(r[0], r[1]);
    g.fillStyle = g.strokeStyle = col;
    g.font = '900 72px Pretendard, sans-serif';
    g.textBaseline = 'middle';
    let x = 6;
    if (mark !== 'none') {
      g.lineWidth = 10;
      if (mark === 'dot') g.beginPath(), g.arc(42, 48, 30, 0, 7), g.fill();
      if (mark === 'ring') g.beginPath(), g.arc(42, 48, 26, 0.6, 5.6), g.stroke();
      if (mark === 'bars') for (let q = 0; q < 3; q++) g.fillRect(12 + q * 21, 20 + q * 9, 14, 56 - q * 9);
      if (mark === 'leaf') g.beginPath(), g.moveTo(12, 78), g.quadraticCurveTo(10, 18, 72, 18), g.quadraticCurveTo(72, 76, 12, 78), g.fill();
      x = 86;
    }
    const w = Math.min(410, g.measureText(text).width);
    g.lineWidth = 3;
    g.strokeText(text, x, 51, 410);
    g.fillText(text, x, 51, 410);
    r[2] = Math.ceil(x + w + 6);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.premultiplyAlpha = true;
  return t;
}

export async function paintCity(px: number): Promise<THREE.Texture> {
  const c = document.createElement('canvas'), k = px / SHEET;
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  g.scale(k, k);
  let s = 23;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const font = (w: number, size: number) => (g.font = `${w} ${size}px Pretendard, sans-serif`);
  const tile = async (r: Rect, f: (w: number, h: number) => void) => {
    g.save();
    g.beginPath();
    g.rect(...r);
    g.clip();
    g.translate(r[0], r[1]);
    f(r[2], r[3]);
    g.restore();
    await pause();
  };
  // ---- wide panels
  const grad = (w: number, h: number, a: string, b: string, d = 1) => {
    const q = g.createLinearGradient(0, 0, w * d, h);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  };
  const line = (t: string, x: number, y: number, size: number, col: string, wgt = 800, max = 400) => {
    font(wgt, size);
    g.textBaseline = 'middle';
    g.fillStyle = col;
    g.fillText(t, x, y, max);
  };
  const disc = (x: number, y: number, r: number, f: string) => (g.beginPath(), g.arc(x, y, r, 0, 7), (g.fillStyle = f), g.fill());
  const wide: ((w: number, h: number) => void)[] = [
    (w, h) => {
      // a new phone, two slabs leaning
      grad(w, h, '#1c2a44', '#5a4a72');
      for (const [x, a, f] of [[330, 0.18, '#20242c'], [410, 0.28, '#c9c3cf']] as const) {
        g.save();
        g.translate(x, h / 2);
        g.rotate(a);
        g.fillStyle = f;
        g.beginPath();
        g.roundRect(-46, -100, 92, 200, 14);
        g.fill();
        g.fillStyle = f === '#20242c' ? '#7f9fc4' : '#b3adbb';
        g.beginPath();
        g.roundRect(-40, -94, 80, 188, 9);
        g.fill();
        g.restore();
      }
      line('접지 않아도 넓다', 34, 116, 40, '#f4f1ea', 800, 250);
      line('심송전자', 34, 168, 26, '#cfd6e6', 600);
    },
    (w, h) => {
      // fried chicken, a bucket
      grad(w, h, '#b04a2c', '#e0a24a');
      for (let i = 0; i < 26; i++) disc(350 + (rnd() - 0.5) * 190, 176 + (rnd() - 0.6) * 100, 18 + rnd() * 16, ['#c27a33', '#a8602a', '#d99a48'][i % 3]);
      g.fillStyle = '#f0e6d4';
      g.beginPath();
      g.moveTo(262, 190), g.lineTo(438, 190), g.lineTo(416, 288), g.lineTo(284, 288);
      g.fill();
      line('오늘 저녁은', 30, 100, 30, '#f8ecd8', 600);
      line('바삭하게', 30, 154, 62, '#fff6e4');
    },
    (w, h) => {
      // the sea, a flight
      grad(w, h, '#2f7fa8', '#bfe0de', 0);
      g.fillStyle = '#e8d6ac';
      g.beginPath(), g.moveTo(0, h), g.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.84), g.lineTo(w, h), g.fill();
      g.fillStyle = '#f5f6f4';
      g.beginPath(), g.moveTo(300, 90), g.lineTo(452, 64), g.lineTo(470, 72), g.lineTo(330, 112), g.fill();
      g.beginPath(), g.moveTo(370, 84), g.lineTo(340, 30), g.lineTo(356, 30), g.lineTo(410, 78), g.fill();
      line('제주 하루 스무 편', 30, 118, 46, '#ffffff', 800, 300);
      line('대한하늘항공', 30, 172, 26, '#eef6f6', 600);
    },
    (w, h) => {
      // a car in the dark
      grad(w, h, '#101318', '#39424c', 0);
      g.fillStyle = '#7d8a94';
      g.beginPath(), g.moveTo(110, 206), g.quadraticCurveTo(160, 164, 236, 158), g.quadraticCurveTo(300, 112, 380, 128), g.quadraticCurveTo(440, 158, 470, 176), g.lineTo(470, 214), g.lineTo(110, 214), g.fill();
      for (const x of [178, 404]) disc(x, 212, 28, '#0c0d10'), disc(x, 212, 15, '#8d969c');
      g.fillStyle = '#e9f1f4';
      g.fillRect(112, 186, 44, 5);
      line('조용한 힘', 30, 70, 48, '#eef1f2');
      line('흔대모터스', 30, 116, 24, '#aeb7bd', 600);
    },
    (w, h) => {
      // skin care
      grad(w, h, '#ead8cf', '#c9d6cd');
      for (const [x, t, f] of [[330, 130, '#f6f1ea'], [392, 96, '#8fae9f'], [444, 150, '#d9a99a']] as const) (g.fillStyle = f), g.beginPath(), g.roundRect(x - 24, 250 - t, 48, t, 8), g.fill(), (g.fillStyle = '#4c4a46'), g.fillRect(x - 12, 250 - t - 22, 24, 22);
      line('수분은', 34, 104, 44, '#4a4643', 700);
      line('밤새 남는다', 34, 160, 52, '#4a4643', 800, 270);
    },
    (w, h) => {
      // a film: a train in the snow
      grad(w, h, '#29364a', '#c3ccd2', 0);
      g.fillStyle = '#121820';
      g.fillRect(150, 150, 362, 58);
      for (let i = 0; i < 9; i++) (g.fillStyle = '#e9c77e'), g.fillRect(164 + i * 38, 162, 24, 18);
      for (let i = 0; i < 160; i++) disc(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 'rgba(255,255,255,0.8)');
      line('마지막 열차', 30, 74, 54, '#f2f0ea');
      line('1월 대개봉', 30, 124, 26, '#d8dde0', 600);
    },
    (w, h) => {
      // coffee
      grad(w, h, '#3c2a20', '#8a5e3e');
      disc(384, 150, 92, '#efe6da'), disc(384, 150, 74, '#5b3620'), disc(384, 150, 60, '#c69a6a');
      g.fillStyle = '#efdcc0';
      g.beginPath(), g.moveTo(384, 186), g.bezierCurveTo(330, 150, 352, 108, 384, 130), g.bezierCurveTo(416, 108, 438, 150, 384, 186), g.fill();
      line('겨울 한 잔', 32, 122, 54, '#f7ead6');
      line('기가커피', 32, 178, 28, '#e2c9a6', 600);
    },
    (w, h) => {
      // a bank
      grad(w, h, '#1f5a52', '#7fb09a');
      for (let i = 0; i < 6; i++) (g.fillStyle = `rgba(240,236,214,${0.25 + i * 0.12})`), g.fillRect(290 + i * 34, 230 - i * 28, 24, 30 + i * 28);
      line('첫 월급 통장', 30, 104, 50, '#f4f3e8', 800, 270);
      line('누리은행', 30, 160, 28, '#d9e6da', 600);
    },
    (w, h) => {
      // sports shoes
      grad(w, h, '#d6d9d4', '#a9b8bd');
      g.save();
      g.translate(370, 160);
      g.rotate(-0.2);
      g.fillStyle = '#c4553f';
      g.beginPath(), g.moveTo(-110, 20), g.quadraticCurveTo(-100, -50, -56, -52), g.quadraticCurveTo(-20, -10, 60, 0), g.quadraticCurveTo(112, 8, 112, 30), g.lineTo(-110, 34), g.fill();
      g.fillStyle = '#f3f1ea';
      g.beginPath(), g.roundRect(-114, 28, 230, 22, 10), g.fill();
      g.restore();
      line('달려라', 30, 96, 68, '#2c3338');
      line('겨울에도', 30, 158, 32, '#4a555b', 600);
    },
    (w, h) => {
      // a language school
      grad(w, h, '#e2b84e', '#d98f3e');
      for (let i = 0; i < 7; i++) (g.fillStyle = 'rgba(255,250,236,0.9)'), g.beginPath(), g.roundRect(300 + (i % 3) * 66 + (i % 2) * 8, 60 + Math.floor(i / 3) * 62, 56, 42, 10), g.fill(), line('가나다ABC한'[i], 316 + (i % 3) * 66 + (i % 2) * 8, 82 + Math.floor(i / 3) * 62, 26, '#5a4326');
      line('새해엔 영어', 28, 118, 50, '#3e2f1c', 800, 260);
      line('겨울방학 특강 모집', 28, 170, 24, '#5a4326', 600, 250);
    },
    (w, h) => {
      // noodles, very red
      grad(w, h, '#7c1f22', '#c4472e');
      disc(390, 170, 96, '#25201f'), disc(390, 164, 82, '#c65a2c');
      for (let i = 0; i < 40; i++) {
        g.strokeStyle = i % 2 ? '#e6b45e' : '#d99a48';
        g.lineWidth = 5;
        g.beginPath();
        const a = rnd() * 6.3;
        g.arc(390 + Math.cos(a) * 20, 164 + Math.sin(a) * 14, 14 + rnd() * 48, a, a + 1.6);
        g.stroke();
      }
      line('불탁볶음면', 28, 112, 54, '#fbe9cf', 800, 260);
      line('물 한 컵 준비', 28, 168, 28, '#f1c9a0', 600);
    },
    (w, h) => {
      // flats to let, a skyline
      grad(w, h, '#8fb0c4', '#e9dcc4', 0);
      for (let i = 0; i < 9; i++) {
        const x = 200 + i * 36, t = 90 + rnd() * 110;
        g.fillStyle = i % 2 ? '#dfe0da' : '#c4c9c6';
        g.fillRect(x, h - t, 32, t);
        g.fillStyle = '#7d8d98';
        for (let y = h - t + 8; y < h - 6; y += 11) g.fillRect(x + 4, y, 24, 5);
      }
      line('역까지 3분', 28, 92, 52, '#2d3a44', 800, 260);
      line('잔여 세대 분양 중', 28, 144, 26, '#44525c', 600);
    },
  ];
  for (const [i, f] of wide.entries())
    await tile(ART.wide[i], (w, h) => {
      f(w, h);
      // (the joints of the printed sheets)
      g.fillStyle = 'rgba(0,0,0,0.07)';
      for (let x = 128; x < w; x += 128) g.fillRect(x, 0, 1.5, h);
    });
  // ---- cloths
  const cloths: [string, string, string[], string][] = [
    ['#e8e2d2', '#7a3c32', ['겨', '울', '세', '일'], '12.26 - 1.11'],
    ['#2f4d5e', '#efe9da', ['임', '대', '문', '의'], '1층 상가 · 사무실'],
    ['#d8a13e', '#33291c', ['신', '입', '생', '모', '집'], '미술학원 3 · 4층'],
    ['#37574a', '#f0ead8', ['송', '년', '음', '악', '회'], '12월 31일 밤 10시'],
    ['#8a3b46', '#f3e6d6', ['그', '랜', '드', '오', '픈'], '지하 1층 - 5층'],
    ['#dfe3e0', '#2b4c6b', ['건', '강', '검', '진'], '예약 없이 오전 진료'],
  ];
  for (const [i, [bg, fg, word, sub]] of cloths.entries())
    await tile(ART.tall[i], (w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const n = word.length, st = (h - 150) / n;
      font(800, Math.min(118, st * 0.95));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = fg;
      word.forEach((q, j) => g.fillText(q, w / 2, 40 + st * (j + 0.5)));
      font(600, 25);
      g.fillText(sub, w / 2, h - 62, w - 30);
      g.textAlign = 'left';
      // folds and the wind's bellies, eyelets along the edge
      for (let y = 0; y < h; y += 60) {
        const q = g.createLinearGradient(0, y, 0, y + 60);
        q.addColorStop(0, 'rgba(0,0,0,0.08)');
        q.addColorStop(0.5, 'rgba(255,255,255,0.06)');
        q.addColorStop(1, 'rgba(0,0,0,0.08)');
        g.fillStyle = q;
        g.fillRect(0, y, w, 60);
      }
      g.fillStyle = 'rgba(40,40,40,0.8)';
      for (let y = 10; y < h; y += 58) g.fillRect(3, y, 5, 5), g.fillRect(w - 8, y, 5, 5);
    });
  // ---- the landing deck
  await tile(ART.deck, (w, h) => {
    g.fillStyle = '#5d6a62';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) (g.fillStyle = `rgba(${90 + rnd() * 50},${100 + rnd() * 50},${94 + rnd() * 50},0.25)`), g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 9, 2 + rnd() * 4);
    g.strokeStyle = '#d9b84a';
    g.lineWidth = 13;
    g.beginPath(), g.arc(w / 2, h / 2, w * 0.44, 0, 7), g.stroke();
    g.beginPath(), g.arc(w / 2, h / 2, w * 0.27, 0, 7), g.stroke();
    g.fillStyle = '#ecebe2';
    g.fillRect(w * 0.38, h * 0.34, w * 0.06, h * 0.32), g.fillRect(w * 0.56, h * 0.34, w * 0.06, h * 0.32), g.fillRect(w * 0.4, h * 0.47, w * 0.2, h * 0.06);
  });
  // ---- the stalls
  const shelves = (w: number, h: number, hues: string[]) => {
    grad(w, h, '#4a3c2c', '#2e261e', 0);
    g.fillStyle = 'rgba(255,226,170,0.5)';
    g.fillRect(0, 0, w, 14);
    for (let r = 0; r < 4; r++) {
      for (let x = 6; x < w - 14; ) {
        const q = 12 + rnd() * 18, t = 26 + rnd() * 18;
        g.fillStyle = hues[Math.floor(rnd() * hues.length)];
        g.fillRect(x, 64 + r * 56 - t, q, t);
        g.fillStyle = 'rgba(255,255,255,0.5)';
        g.fillRect(x + 2, 64 + r * 56 - t + 5, q - 4, 4);
        x += q + 2;
      }
      g.fillStyle = '#cfc8ba';
      g.fillRect(0, 64 + r * 56, w, 4);
    }
  };
  await tile(ART.news, (w, h) => shelves(w, h, ['#b5594c', '#d9b05c', '#6f9aa0', '#e6ddcc', '#7d5f7a', '#6d8f62', '#c98a4c']));
  await tile(ART.shoes, (w, h) => {
    grad(w, h, '#5a4834', '#33291f', 0);
    for (let r = 0; r < 3; r++) {
      for (let x = 16; x < w - 40; x += 54) {
        g.fillStyle = ['#1c1a19', '#5b3420', '#2c2320', '#7a4c2c'][Math.floor(rnd() * 4)];
        g.beginPath(), g.ellipse(x + 20, 62 + r * 62, 21, 8, 0, 0, 7), g.fill();
        g.fillRect(x + 2, 44 + r * 62, 17, 18);
      }
      g.fillStyle = '#b9a88e';
      g.fillRect(0, 71 + r * 62, w, 4);
    }
    g.fillStyle = '#e8e0cc';
    g.fillRect(150, 206, 212, 34);
    line('구두 수선 · 도장 · 열쇠', 158, 224, 20, '#3a3026', 700, 196);
  });
  await tile(ART.back, (w, h) => {
    grad(w, h, '#3d5a52', '#5f7f70');
    g.fillStyle = 'rgba(236,232,214,0.9)';
    g.beginPath(), g.moveTo(0, h), g.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.72), g.quadraticCurveTo(w * 0.8, h * 0.86, w, h * 0.6), g.lineTo(w, h), g.fill();
    line('걷기 좋은 서울', 20, 60, 36, '#f1eee0', 800, 280);
    line('도보로 만나는 우리 동네', 20, 102, 20, '#dfe6da', 600, 280);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
