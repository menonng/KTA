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
  p.text('ilex', '양화시네마', 60, W);
  p.text('gigabox', 'GIGABOX', 72, W, { bg: '#4b3a86', pad: 22, track: 0.12 });
  p.text('game', '게임라운지 B1', 54, W, { bg: '#c23a34', pad: 20 });
  p.text('ledname', '홍대입구점', 40, W);
  p.text('cosme', '코스메홀', 84, '#efe7da', { weight: 500, track: 0.06 });
  p.text('sport', '운동화백화점', 76, W, { track: 0.05 });
  p.text('bank', '너희은행', 60, W, { bg: '#24427c', pad: 20 });
  p.text('dental', '바른미소치과', 54, W);
  p.text('skin', '고운피부과 6F', 54, W);
  p.text('hana', '너희은행 홍대역지점', 58, W, { bg: '#1e8a78', pad: 20 });
  p.text('eye', '밝은안과 5F', 54, W);
  p.text('oriental', '참한의원 4F', 54, W);
  p.text('cafe', '스타덕스 커피', 62, W);
  p.text('mc', '맥로날드', 62, '#f0b428', { bg: '#a32a24', pad: 16 });
  p.text('shoes', '신발창고', 64, '#2f7a4c');
  p.text('pc', 'PC방 3F', 48, W, { bg: '#2c3e8c', pad: 14 });
  p.text('song', '노래연습장', 48, W, { bg: '#7d2a52', pad: 14 });
  p.text('hof', '호프 2F', 48, K, { bg: '#e2b53c', pad: 14 });
  p.text('simsong', 'SIMSONG', 96, W, { track: 0.04 });
  p.text('olive', 'OLIVE OLD', 88, W, { track: 0.02 });
  p.text('hongdae', 'HONGDAE', 46, W, { track: 0.08 });
  p.text('latte', '라떼시네마', 84, '#b23330');
  p.text('merc', '심송 스토어 홍대', 56, W);
  p.text('lz', '한마루팰리스', 60, '#6b5d52');
  // 홍익로, 와우산로
  p.text('tien', '하늘면관  HANEUL', 72, W, { track: 0.06 });
  p.text('cure', 'Marcure 엠배서더', 60, '#cfd2d4');
  p.text('mwo', 'MWOSINSA BEAUTY', 84, W, { track: 0.01 });
  p.text('mwo_v', 'MWOSINSA BEAUTY', 40, W, { bg: '#c2674f', pad: 12, vertical: true });
  p.text('amanti', 'AMANDI', 92, W, { track: 0.08, weight: 600 });
  p.text('ninebrick', '구벽돌 HOTEL', 72, '#c8a56a', { track: 0.1, weight: 700 });
  p.text('steak', '스테이크하우스', 48, W);
  p.text('sound', '악기상가', 58, '#d98a3a');
  p.text('black', '블랙커피', 48, W);
  p.text('book1', '골목서점', 60, W);
  p.text('book2', '새 책 헌 책', 44, W);
  p.text('rent', '임대', 60, '#b8322c', { bg: '#f0e7b8', pad: 10 });
  p.text('univ', '홍문대학교', 60, '#3b3a38', { font: '"Noto Serif KR", "Nanum Myeongjo", Batang, serif', vertical: true });
  // pictures
  p.put('ad_drink', 384, 500, poster(5, '밤에는', '보리음료 한 잔', ['#17171b', '#3a2c22']));
  p.put('ad_tour', 260, 420, poster(12, '좋은 날', '새 드라마 매주 금토', ['#a9bcd4', '#dfe6ec'], '#27303c'));
  p.put('ad_phone', 300, 300, poster(23, '새로 접다', '심송 접는 전화', ['#b7ccc2', '#e6ece4'], '#23302c'));
  p.put('ad_face1', 200, 300, poster(31, 'GLOW', '봄 빛', ['#e4b0a4', '#f2ddd2']));
  p.put('ad_face2', 200, 300, poster(47, 'TINT', '새 색', ['#c78f9a', '#f0d5d2']));
  p.put('ad_face3', 200, 300, poster(58, 'CARE', '물빛 크림', ['#a8c4cc', '#e8f0ee'], '#2a3a40'));
  p.put('film1', 200, 280, film(3, '새벽 열차'));
  p.put('film2', 200, 280, film(9, '강 건너'));
}
