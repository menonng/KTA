// The signs, posters and screens of the hand-built buildings, drawn on one page. Names after
// docs/brand-bible.md: parody names for chains, kinds of trade for the rest.
import type { Draw, SignPage } from './mats';
import { rng } from './kit';

/** A poster: a figure before a ground of colour, a word across it. */
const poster = (seed: number, word: string, sub: string, ground: [string, string], ink = '#ffffff'): Draw => (g, w, h) => {
  const r = rng(seed);
  const gr = g.createLinearGradient(0, 0, w * 0.4, h);
  gr.addColorStop(0, ground[0]);
  gr.addColorStop(1, ground[1]);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  // soft light behind
  const rg = g.createRadialGradient(w * 0.6, h * 0.35, 0, w * 0.6, h * 0.35, h * 0.5);
  rg.addColorStop(0, 'rgba(255,255,255,0.4)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, w, h);
  // a person, shoulders up
  const cx = w * (0.52 + r() * 0.14), hy = h * 0.42, hr = Math.min(w, h) * 0.13;
  const skin = ['#d9b196', '#e6c3a8', '#c99c80'][Math.floor(r() * 3)], hair = ['#1d1916', '#3a2a20', '#59402c'][Math.floor(r() * 3)], coat = ['#e9e4da', '#30353c', '#8c5f4c', '#66788a'][Math.floor(r() * 4)];
  g.fillStyle = hair;
  g.beginPath();
  g.ellipse(cx, hy + hr * 0.25, hr * 1.18, hr * 1.55, 0, 0, 7);
  g.fill();
  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(cx - hr * 2.6, h);
  g.quadraticCurveTo(cx - hr * 2.4, hy + hr * 1.7, cx - hr * 0.55, hy + hr * 1.35);
  g.lineTo(cx + hr * 0.55, hy + hr * 1.35);
  g.quadraticCurveTo(cx + hr * 2.4, hy + hr * 1.7, cx + hr * 2.6, h);
  g.fill();
  g.fillStyle = skin;
  g.fillRect(cx - hr * 0.36, hy + hr * 0.7, hr * 0.72, hr * 0.9);
  g.beginPath();
  g.ellipse(cx, hy, hr * 0.82, hr * 1.08, 0, 0, 7);
  g.fill();
  g.fillStyle = hair;
  g.beginPath();
  g.ellipse(cx, hy - hr * 0.62, hr * 0.95, hr * 0.62, 0, Math.PI, 7);
  g.fill();
  g.fillStyle = 'rgba(40,24,20,0.8)';
  for (const s of [-1, 1]) g.fillRect(cx + s * hr * 0.34 - hr * 0.13, hy + hr * 0.02, hr * 0.26, hr * 0.09);
  g.fillStyle = 'rgba(170,70,66,0.9)';
  g.fillRect(cx - hr * 0.2, hy + hr * 0.56, hr * 0.4, hr * 0.1);
  g.fillStyle = ink;
  let px = h * 0.12;
  g.font = `900 ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  const k = Math.min(1, (w * 0.86) / g.measureText(word).width);
  px *= k;
  g.font = `900 ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.textBaseline = 'middle';
  g.fillText(word, w * 0.07, h * 0.12 + px * 0.2);
  g.font = `600 ${px * 0.45}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillText(sub, w * 0.07, h * 0.12 + px * 1.05);
};

/** A film sheet for a cinema's wall. */
const film = (seed: number, title: string): Draw => (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = '#151a22';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(${90 + r() * 120},${80 + r() * 70},${60 + r() * 60},${0.05 + r() * 0.12})`;
    g.beginPath();
    g.arc(r() * w, r() * h, h * (0.1 + r() * 0.35), 0, 7);
    g.fill();
  }
  for (const [x, s] of [[0.3, 1], [0.52, 1.12], [0.74, 0.96]] as const) {
    const y = h * 0.42, a = h * 0.1 * s;
    g.fillStyle = '#0a0c10';
    g.beginPath();
    g.ellipse(w * x, y, a * 0.72, a, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(w * x - a * 1.9, h * 0.82);
    g.quadraticCurveTo(w * x - a * 1.7, y + a * 1.2, w * x, y + a * 0.8);
    g.quadraticCurveTo(w * x + a * 1.7, y + a * 1.2, w * x + a * 1.9, h * 0.82);
    g.fill();
  }
  g.fillStyle = '#efe9da';
  g.textAlign = 'center';
  g.font = `900 ${h * 0.09}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillText(title, w / 2, h * 0.9);
};

export function drawSigns(p: SignPage) {
  const W = '#f4f3ef', K = '#22252a';
  // 양화로
  p.text('bank', '너희은행', 60, W, { bg: '#24427c', pad: 20 });
  p.text('mc', '맥로날드', 62, '#f0b428', { bg: '#a32a24', pad: 16 });
  p.text('pc', 'PC방 3F', 48, W, { bg: '#2c3e8c', pad: 14 });
  p.text('song', '노래연습장', 48, W, { bg: '#7d2a52', pad: 14 });
  p.text('hof', '호프 2F', 48, K, { bg: '#e2b53c', pad: 14 });
  // 홍익로, 와우산로
  p.text('mwo_v', 'MWOSINSA BEAUTY', 40, W, { bg: '#c2674f', pad: 12, vertical: true });
  p.text('book1', '골목서점', 60, W);
  p.text('book2', '새 책 헌 책', 44, W);
  p.text('rent', '임대', 60, '#b8322c', { bg: '#f0e7b8', pad: 10 });
  // pictures
  p.put('ad_drink', 384, 500, poster(5, '밤에는', '보리음료 한 잔', ['#17171b', '#3a2c22']));
  p.put('ad_tour', 260, 420, poster(12, '좋은 날', '새 드라마 매주 금토', ['#a9bcd4', '#dfe6ec'], '#27303c'));
  p.put('ad_phone', 300, 300, poster(23, '새로 접다', '심송 접는 전화', ['#b7ccc2', '#e6ece4'], '#23302c'));
  p.put('ad_face1', 200, 300, poster(31, 'GLOW', '봄 빛', ['#e4b0a4', '#f2ddd2']));
  p.put('ad_face2', 200, 300, poster(47, 'TINT', '새 색', ['#c78f9a', '#f0d5d2']));
  p.put('ad_face3', 200, 300, poster(58, 'CARE', '물빛 크림', ['#a8c4cc', '#e8f0ee'], '#2a3a40'));
  p.put('film1', 200, 280, film(3, '새벽 열차'));
  p.put('film2', 200, 280, film(9, '강 건너'));
  // what hangs and stands in the shops and on the piers (corner.ts)
  const type = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, fill: string, o: { w?: number; max?: number; al?: CanvasTextAlign; font?: string } = {}) => {
    g.font = `${o.w ?? 800} ${px}px ${o.font ?? 'Pretendard, "Noto Sans KR", sans-serif'}`;
    g.fillStyle = fill;
    g.textAlign = o.al ?? 'left';
    g.textBaseline = 'middle';
    g.fillText(t, x, y, o.max);
  };
  p.put('menu', 512, 100, (g, w, h) => {
    g.fillStyle = '#2a211c';
    g.fillRect(0, 0, w, h);
    const r = rng(7), item = ['아메리카노', '카페라떼', '바닐라라떼', '콜드브루', '자몽에이드', '녹차라떼', '치즈케이크', '크루아상', '베이글'];
    for (let c = 0; c < 4; c++) {
      g.fillStyle = c === 1 ? '#7a1f22' : '#3a2e27';
      g.fillRect(c * 128 + 4, 4, 120, h - 8);
      if (c % 2) {
        g.fillStyle = ['#c98f55', '#8a4a30'][c >> 1];
        g.beginPath();
        g.ellipse(c * 128 + 64, 40, 30, 24, 0, 0, 7);
        g.fill();
        type(g, item[6 + (c >> 1)], c * 128 + 64, 82, 14, '#f3e7d2', { al: 'center' });
      } else for (let i = 0; i < 6; i++) type(g, item[(i + c) % 9], c * 128 + 12, 16 + i * 14, 11, '#efe3cf', { w: 600 }), type(g, (4 + r() * 3).toFixed(1), c * 128 + 116, 16 + i * 14, 11, '#efc98a', { al: 'right', w: 600 });
    }
  });
  p.put('film_sea', 680, 592, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#0d1b33');
    s.addColorStop(0.55, '#24456e');
    s.addColorStop(0.72, '#5b86ad');
    s.addColorStop(1, '#12304f');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const r = rng(41);
    for (let i = 0; i < 260; i++) {
      const y = h * (0.7 + 0.3 * r()), l = 12 + (y / h - 0.65) * 220 * r();
      g.fillStyle = `rgba(${170 + r() * 80},${200 + r() * 50},230,${0.05 + r() * 0.16})`;
      g.fillRect(r() * w - l / 2, y, l, 1 + (y / h - 0.65) * 6);
    }
    g.fillStyle = '#0a1220';
    g.beginPath();
    g.moveTo(w * 0.56, h * 0.74);
    g.lineTo(w * 0.94, h * 0.74);
    g.lineTo(w * 0.88, h * 0.8);
    g.lineTo(w * 0.6, h * 0.8);
    g.fill();
    g.fillRect(w * 0.7, h * 0.62, w * 0.12, h * 0.12);
    g.fillRect(w * 0.755, h * 0.48, 4, h * 0.14);
    type(g, '겨울 항해', w * 0.08, h * 0.24, h * 0.17, '#f2f4f2', { w: 900 });
    type(g, 'THE WINTER CROSSING', w * 0.085, h * 0.365, h * 0.042, '#c9d6e2', { w: 600 });
    type(g, '1월 대개봉', w * 0.08, h * 0.92, h * 0.085, '#f2f4f2', { w: 900 });
  });
  p.put('plate_fin', 180, 60, (g, w, h) => {
    g.fillStyle = '#dbe2ea';
    g.fillRect(0, 0, w, h);
    type(g, '서교동 종합금융센터', w / 2, 20, 17, '#27303c', { al: 'center', w: 600 });
    type(g, '입구 (2F) →', w / 2, 44, 15, '#27303c', { al: 'center', w: 600 });
  });
  p.put('plate_hours', 180, 60, (g, w, h) => {
    g.fillStyle = '#dbe2ea';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#17181c';
    g.fillRect(12, 14, 62, 34);
    type(g, '9-6', 43, 32, 22, '#f0a63c', { al: 'center' });
    type(g, '영업시간', 126, 20, 15, '#27303c', { al: 'center', w: 600 });
    type(g, '9am - 6pm', 126, 42, 15, '#27303c', { al: 'center', w: 600 });
  });
  p.put('ticker', 640, 32, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, '#e0461e');
    s.addColorStop(0.5, '#f08a24');
    s.addColorStop(1, '#d92f3c');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    type(g, 'WELCOME / BASE CAMP / PC CAFE / CONSOLE / SNACK / GOODS / OPEN /', 8, h / 2 + 1, 19, '#fff6ea', { max: w - 16 });
  });
  p.put('camp_sub', 320, 20, (g, w, h) => {
    g.fillStyle = '#d2202a';
    g.fillRect(0, 0, w, h);
    type(g, 'E-SPORTS · GAMING · FOOD · SHOP  B1', w / 2, h / 2 + 1, 15, '#ffffff', { al: 'center', max: w - 12 });
  });
  p.put('town', 300, 48, (g, w, h) => {
    g.fillStyle = '#0d0f10';
    g.fillRect(0, 0, w, h);
    const r = rng(3);
    g.lineWidth = 1.5;
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(210,220,215,${0.25 + r() * 0.5})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 3 + r() * 9, r() * 6, r() * 6 + 4);
      g.stroke();
    }
    type(g, 'HONGDAE TOWN', w / 2, h / 2 + 1, 31, '#0d0f10', { al: 'center', w: 900, max: w - 30 });
    g.lineWidth = 3;
    g.strokeStyle = '#37d6a0';
    g.strokeText('HONGDAE TOWN', w / 2, h / 2 + 1, w - 30);
  });
  p.put('neon_town', 512, 92, (g, w, h) => {
    g.lineJoin = 'round';
    for (const [t, y, px] of [['MOON', h * 0.3, 40], ['HONGDAE TOWN', h * 0.68, 50]] as const) {
      g.font = `900 ${px}px Pretendard, sans-serif`;
      g.textBaseline = 'middle';
      g.lineWidth = 3;
      g.strokeStyle = '#f4fbff';
      g.strokeText(t, t === 'MOON' ? w * 0.14 : w * 0.06, y, w * 0.9);
    }
  });
  p.put('mural', 420, 300, (g, w, h) => {
    g.fillStyle = '#e8963c';
    g.fillRect(0, 0, w, h);
    const r = rng(29), C = ['#2f5b46', '#c9502c', '#f3c65a', '#20303a', '#f4e3c4', '#8aa04a'];
    for (let i = 0; i < 34; i++) {
      g.fillStyle = C[Math.floor(r() * C.length)];
      g.beginPath();
      const x = r() * w, y = r() * h * 0.8, a = 16 + r() * 46;
      if (i % 3) g.ellipse(x, y, a, a * (0.3 + r() * 0.5), r() * 3, 0, 7);
      else g.moveTo(x, y), g.quadraticCurveTo(x + a, y - a, x + a * 1.6, y + a * 0.4), g.quadraticCurveTo(x + a * 0.5, y + a, x, y);
      g.fill();
    }
    type(g, '마법 톤업', w * 0.1, h * 0.66, 52, '#fdf6e6', { w: 900 });
    type(g, '레시피 탐구', w * 0.1, h * 0.86, 44, '#20303a', { w: 900 });
  });
  // goods on shelves, cut out: four rows of 2.4 m, stood on the row's foot
  const goods = (id: string, seed: number, one: (g: CanvasRenderingContext2D, r: () => number, x: number, y: number, h: number) => number) =>
    p.put(id, 512, 256, (g, w, h) => {
      const r = rng(seed);
      for (let v = 0; v < 4; v++) {
        const foot = ((v + 1) * h) / 4;
        for (let x = 2; x < w - 14; ) {
          // the same thing several times over, as shops stand them
          const n = 2 + Math.floor(r() * 5), k = Math.floor(r() * 1e6);
          for (let i = 0; i < n && x < w - 14; i++) x += one(g, rng(k), x, foot, 60) + 1;
          x += r() * 5;
        }
      }
    });
  const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, lab: string) => {
    g.fillStyle = c;
    g.fillRect(x, y - h, w, h);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(x + w - 2, y - h, 2, h);
    g.fillStyle = lab;
    g.fillRect(x + w * 0.18, y - h * 0.62, w * 0.64, h * 0.12);
    g.fillRect(x + w * 0.18, y - h * 0.42, w * 0.4, h * 0.06);
  };
  goods('g_beauty', 5, (g, r, x, y) => {
    const C = ['#f3f0ea', '#f7e3df', '#e7f0e6', '#dfe8f0', '#f6ecd2', '#d98f94', '#7fae8b', '#c9d7de', '#3b3f47', '#e9b7a4'];
    const c = C[Math.floor(r() * C.length)], q = r(), dark = c === '#3b3f47' ? '#d9d4c6' : '#6b6a6a';
    if (q < 0.42) {
      const w = 11 + r() * 9, h = 26 + r() * 24;
      box(g, x, y, w, h, c, dark);
      return w;
    }
    // a bottle with its cap
    const w = 8 + r() * 6, h = 24 + r() * 22;
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y - h * 0.76, w, h * 0.76, 3);
    g.fill();
    g.fillStyle = ['#f4f4f2', '#c9a15a', '#34363c', '#d8d8d6'][Math.floor(r() * 4)];
    g.fillRect(x + w * 0.24, y - h, w * 0.52, h * 0.26);
    g.fillStyle = dark;
    g.fillRect(x + w * 0.2, y - h * 0.46, w * 0.6, h * 0.08);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x + 1.5, y - h * 0.72, 1.5, h * 0.66);
    return w;
  });
  goods('g_game', 8, (g, r, x, y) => {
    const C = ['#c22b30', '#1f62a8', '#f0efe9', '#2c2e34', '#e2a43a', '#3f8f63', '#6a3f8e'], c = C[Math.floor(r() * C.length)], w = 16 + r() * 12, h = 30 + r() * 20;
    box(g, x, y, w, h, c, c === '#f0efe9' ? '#c22b30' : '#f0efe9');
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(x + w / 2, y - h * 0.8, w * 0.22, 0, 7);
    g.fill();
    return w;
  });
  goods('g_bakery', 13, (g, r, x, y) => {
    const w = 14 + r() * 14, h = 12 + r() * 18;
    g.fillStyle = ['#c98f4f', '#a8692f', '#e4c08a', '#6f4326', '#f2e6cf'][Math.floor(r() * 5)];
    g.beginPath();
    g.ellipse(x + w / 2, y - h / 2, w / 2, h / 2, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,240,210,0.35)';
    g.fillRect(x + w * 0.25, y - h * 0.8, w * 0.4, 2);
    return w;
  });
  // what the phone shops show: our own drawings of a phone's back and of headphones
  p.put('dev_a', 300, 220, (g, w, h) => {
    g.fillStyle = '#f3f3f1';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1c1e';
    g.font = '700 26px Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillText('새 전화 열여섯', w / 2, 40);
    const q = g.createLinearGradient(100, 60, 200, 200);
    q.addColorStop(0, '#a9c9d2');
    q.addColorStop(1, '#6f98a8');
    g.fillStyle = q;
    g.beginPath();
    g.roundRect(104, 62, 92, 190, 20);
    g.fill();
    g.fillStyle = '#8fb3bf';
    g.beginPath();
    g.roundRect(114, 72, 44, 74, 16);
    g.fill();
    for (const y of [92, 126]) {
      g.fillStyle = '#23282c';
      g.beginPath();
      g.arc(136, y, 13, 0, 7);
      g.fill();
      g.fillStyle = '#4b6470';
      g.beginPath();
      g.arc(136, y, 6, 0, 7);
      g.fill();
    }
  });
  p.put('dev_b', 300, 220, (g, w, h) => {
    g.fillStyle = '#0e0f12';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 14;
    g.strokeStyle = '#c98fa6';
    g.beginPath();
    g.arc(w / 2, 120, 62, Math.PI, 0);
    g.stroke();
    for (const [x, c] of [[w / 2 - 62, '#c98fa6'], [w / 2 + 62, '#7fa6a0']] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x - 20, 106, 40, 66, 16);
      g.fill();
    }
    g.fillStyle = '#e9e6e2';
    g.font = '600 20px Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillText('소리만 남기다', w / 2, 34);
  });
  // a shrub as seen from the side, cut out: leaves thick at the heart, twigs at the edge
  p.put('shrub', 256, 220, (g, w, h) => {
    const r = rng(37);
    // (a dozen boughs, each its own clump, so the outline is ragged and the sky shows through)
    const B = Array.from({ length: 13 }, (_, i) => [w * (0.16 + 0.68 * r()), h * (i < 5 ? 0.72 : 0.2 + 0.5 * r()), w * (0.09 + 0.09 * r())]);
    for (let i = 0; i < 2600; i++) {
      const [bx, by, br] = B[Math.floor(r() * B.length)], a = r() * 6.283, q = Math.pow(r(), 0.7);
      const x = bx + Math.cos(a) * q * br, y = by + Math.sin(a) * q * br * 0.8, lit = 1 - y / h, z = 2 + r() * 3.4;
      const c = r() < 0.08 ? [112, 104, 48] : [26 + 34 * lit + r() * 14, 44 + 42 * lit + r() * 16, 20 + 12 * lit];
      g.fillStyle = `rgb(${c.map((v) => Math.round(v)).join(',')})`;
      g.beginPath();
      g.ellipse(x, y, z, z * 0.5, r() * 3.14, 0, 7);
      g.fill();
    }
  });
}
