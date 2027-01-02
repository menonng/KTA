// 여의도: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';
import { COSMETICS, SHOPS } from './storenames';
import { drawBase } from './storeprints';
import { drawWares } from './storewares';

export const PAGE: [number, number] = [2048, 3264];
const F = 'Pretendard, "Noto Sans KR", sans-serif';
/** A screen in a hall: a ground that fades, soft waves over it, a name and a line under it. */
const screen = (p: SignPage, id: string, a: string, b: string, line: string, name: string, sub: string) =>
  p.put(id, 448, 252, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, a), f.addColorStop(1, b), (g.fillStyle = f), g.fillRect(0, 0, w, h);
    g.strokeStyle = line, (g.lineWidth = 2);
    for (let i = 0; i < 16; i++) { g.globalAlpha = 0.15 + 0.04 * i; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.62 + i * 6 + Math.sin(x / 62 + i * 0.35) * (26 - i)); g.stroke(); }
    g.globalAlpha = 1, (g.fillStyle = '#e6e2d8'), (g.textBaseline = 'middle');
    g.font = `700 46px ${F}`, g.fillText(name, 30, 68), (g.font = `500 21px ${F}`), g.fillText(sub, 32, 112);
  });
/** The list of floors by the lifts or at a gate. */
const list = (p: SignPage, id: string, head: string, rows: [string, string][]) =>
  p.put(id, 240, 400, (g, w, h) => {
    g.fillStyle = '#1b1e22', g.fillRect(0, 0, w, h), (g.fillStyle = '#dcd8cc'), (g.textBaseline = 'middle'), (g.font = `700 30px ${F}`), g.fillText(head, 18, 36), g.fillRect(18, 62, w - 36, 2);
    rows.forEach(([n, t], i) => { const y = 92 + i * 40; (g.fillStyle = '#c8a36a'), (g.font = `700 23px ${F}`), g.fillText(n, 18, y), (g.fillStyle = '#d2d0c8'), (g.font = `500 18px ${F}`), g.fillText(t, 74, y); });
  });
export function drawSigns(p: SignPage) {
  drawWares(p), drawBase(p);
  screen(p, 'golden_screen', '#3a2a1c', '#a0713c', '#e2c48e', '두루생명', '오늘도 든든한 하루 되십시오');
  screen(p, 'yfc_screen', '#16262e', '#3d6c72', '#a8ccc6', 'YFC', '여의국제금융센터에 오신 것을 환영합니다');
  screen(p, 'maru_screen', '#30181a', '#7c3c34', '#d8a898', '여의도쌍둥이타워', '방문증은 안내 데스크에서 받으십시오');
  list(p, 'yfc_floors', 'YFC MALL', [['L1', '출입구·안내'], ['L2', '옷·잡화'], ['L3', '식당가·서점'], ['L3', '영화관'], ['B4', '주차장'], ['M', '여의도역 연결']]);
  list(p, 'golden_floors', '64빌딩', [['58', '하늘 식당'], ['54', '연회장'], ['10', '두루생명 본사'], ['2', '회의장'], ['1', '안내·은행'], ['B1', '식당가']]);
  // the store's: a hanging of hills and a moon in folded paper, a screen by the doors, the long cloths on the red posts
  p.put('store_banner', 480, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2c3a4c'), f.addColorStop(0.6, '#6d7f8c'), f.addColorStop(1, '#c4bca8'), (g.fillStyle = f), g.fillRect(0, 0, w, h);
    (g.fillStyle = '#e6dcc2'), g.beginPath(), g.arc(w * 0.7, h * 0.27, 30, 0, 6.3), g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#8a989c', '#687c80', '#4c6468', '#3a4e50', '#293a3c'][i]; g.beginPath(), g.moveTo(0, h); for (let x = 0; x <= w; x += 22) g.lineTo(x, h * (0.44 + i * 0.11) + Math.sin(x * 0.045 + i * 2) * 20 + ((x / 22) % 2) * 9); g.lineTo(w, h), g.fill(); }
    (g.fillStyle = '#ece6d6'), (g.textAlign = 'left'), (g.font = `700 30px ${F}`), g.fillText('THE HEUNDAE', 24, 46), (g.font = `500 17px ${F}`), g.fillText('겨울 숲으로', 25, 74);
  });
  p.put('store_post', 150, 240, (g, w, h) => {
    g.fillStyle = '#d8d0c0', g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = ['#a8674e', '#57706a', '#c7a266', '#2e3b4a', '#b98c80', '#7d8a70'][i]; g.beginPath(), g.arc(30 + (i % 3) * 46, 92 + Math.floor(i / 3) * 54, 25, i, i + 4.2), g.fill(); }
    (g.fillStyle = '#23262b'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `800 23px ${F}`), g.fillText('새 계절', w / 2, 28), (g.font = `600 14px ${F}`), g.fillText('더흔대 서울 · 전 층', w / 2, h - 26);
  });
  p.put('store_cloth', 72, 180, (g, w, h) => {
    g.fillStyle = '#39475a', g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = ['#8fa7b4', '#c9b98e', '#5f7f86', '#a2705c'][i % 4]; g.beginPath(), g.moveTo(0, 20 + i * 22), g.lineTo(w, 4 + i * 22), g.lineTo(w, 13 + i * 22), g.lineTo(0, 29 + i * 22), g.fill(); }
    (g.fillStyle = '#e8e2d4'), (g.textAlign = 'center'), (g.font = `800 15px ${F}`), g.fillText('더흔대', w / 2, h - 12);
  });
  // the exchange: the board of prices, the ribbon that runs round the hall, the plan of the grounds by the gate
  const num = (i: number) => (Math.sin(i * 91.7) * 43758.5) % 1;
  p.put('ysx_board', 300, 168, (g, w, h) => {
    (g.fillStyle = '#0c1420'), g.fillRect(0, 0, w, h), (g.textBaseline = 'middle'), (g.fillStyle = '#cfd6da'), (g.font = `700 19px ${F}`), (g.textAlign = 'left'), g.fillText('여의종합', 12, 18), (g.fillStyle = '#d0685a'), g.fillText('4,218.36 ▲ 21.07', 110, 18);
    g.strokeStyle = '#d0685a', (g.lineWidth = 2), g.beginPath(); for (let x = 0; x <= w - 24; x += 6) g.lineTo(12 + x, 92 - x * 0.13 + Math.sin(x * 0.05) * 11 + Math.sin(x * 0.21) * 5); g.stroke();
    (g.font = `600 13px ${F}`); for (let i = 0; i < 6; i++) { const u = Math.abs(num(i + 3)) > 0.45; (g.fillStyle = '#a9b4ba'), g.fillText(['바다전선', '새솔제약', '한빛조선', '가람화학', '누리해운', '온새통신'][i], 12 + (i % 2) * 146, 118 + (i >> 1) * 18), (g.fillStyle = u ? '#d0685a' : '#6e9ac8'), g.fillText(`${(Math.abs(num(i + 9)) * 90 + 8).toFixed(1)}00 ${u ? '▲' : '▼'}`, 74 + (i % 2) * 146, 118 + (i >> 1) * 18); }
  });
  p.put('ysx_ticker', 384, 32, (g, w, h) => {
    (g.fillStyle = '#131c4a'), g.fillRect(0, 0, w, h), (g.textBaseline = 'middle'), (g.font = `700 17px ${F}`); ['바다전선 177,800', '한빛조선 118,300', '가람화학 94,150'].forEach((t, i) => { (g.fillStyle = '#d8dce4'), g.fillText(t, 6 + i * 128, 11), (g.fillStyle = i % 2 ? '#7eb0e0' : '#e08a7a'), (g.font = `600 11px ${F}`), g.fillText(i % 2 ? '▼ 300  -0.25%' : '▲ 5,700  +3.31%', 6 + i * 128, 25), (g.font = `700 17px ${F}`); });
  });
  p.put('ysx_map', 224, 112, (g, w, h) => {
    (g.fillStyle = '#2c5c92'), g.fillRect(0, 0, w, h), (g.fillStyle = '#e4e6e2'), (g.textBaseline = 'middle'), (g.font = `700 15px ${F}`), g.fillText('여의거래소 안내', 10, 15), (g.font = `600 11px ${F}`); ['본관  시장마당·홍보관', '신관  사무동', '별관  교육장·식당', 'P  지하주차장'].forEach((t, i) => g.fillText('→  ' + t, 12, 40 + i * 19));
  });
  // shops by the garden
  const shop = (id: string, name: string, sub: string, ink: string) => p.put(id, 220, 44, (g, w, h) => { (g.fillStyle = '#2c2a29'), g.fillRect(0, 0, w, h), (g.fillStyle = ink), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `800 20px ${F}`), g.fillText(name, w / 2, 16), (g.font = `500 10px ${F}`), g.fillText(sub, w / 2, 34); });
  shop('bd_shop1', '고요다방', 'COFFEE & LEAF', '#dcd2bc'), shop('bd_shop2', '물푸레 식빵', 'BAKERY', '#d8b98c'), shop('bd_shop3', '버들옷방', 'DAILY WEAR', '#c8d0cc');
  // the broadcaster's: two posters by its doors, the screen in the new building; the bank's screen
  const poster = (id: string, a: string, b: string, name: string, sub: string) => p.put(id, 200, 104, (g, w, h) => { const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, a), f.addColorStop(1, b), (g.fillStyle = f), g.fillRect(0, 0, w, h); g.globalAlpha = 0.35, (g.fillStyle = '#e8dcc4'); for (let i = 0; i < 5; i++) g.beginPath(), g.arc(w * (0.55 + i * 0.1), h * 0.5, 12 + i * 9, 0, 6.3), g.fill(); (g.globalAlpha = 1), (g.fillStyle = '#ece6d8'), (g.textAlign = 'left'), (g.textBaseline = 'middle'), (g.font = `800 24px ${F}`), g.fillText(name, 12, h * 0.42), (g.font = `500 12px ${F}`), g.fillText(sub, 13, h * 0.7); });
  poster('tv_poster1', '#2e3a54', '#8a5a6c', '한여름 음악회', '여의도방송 · 매주 토요일 저녁 여섯 시'), poster('tv_poster2', '#3c4a34', '#a8925a', '강 건너 이웃', '새 연속극 · 월화 밤 열 시');
  screen(p, 'tv_screen', '#14283c', '#3c6484', '#a4c4d4', '여의도방송', '견학은 본관 견학홀에서 신청하십시오');
  screen(p, 'bank_screen', '#1a2a3c', '#56748c', '#bccdd6', '한강산업은행', '번호표를 뽑고 기다려 주십시오');
  // the department store inside: two tall screens, the board of floors, two posters of its gallery, what its televisions show, a board of cosmetics
  const led = (id: string, a: string, b: string, coat: string, skin: string, word: string) => p.put(id, 250, 262, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, a), f.addColorStop(1, b), (g.fillStyle = f), g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.25, (g.fillStyle = '#e8e2d6'); for (let i = 0; i < 5; i++) g.beginPath(), g.ellipse(w * 0.72, h * 0.4, 30 + i * 24, 44 + i * 26, 0.5, 0, 6.3), g.fill();
    g.globalAlpha = 1, (g.fillStyle = coat), g.beginPath(), g.moveTo(w * 0.1, h), g.quadraticCurveTo(w * 0.16, h * 0.56, w * 0.4, h * 0.5), g.quadraticCurveTo(w * 0.66, h * 0.55, w * 0.74, h), g.fill();
    (g.fillStyle = skin), g.fillRect(w * 0.36, h * 0.38, w * 0.1, h * 0.15), g.beginPath(), g.ellipse(w * 0.41, h * 0.3, w * 0.1, h * 0.13, 0.1, 0, 6.3), g.fill();
    (g.fillStyle = '#26211f'), g.beginPath(), g.ellipse(w * 0.38, h * 0.25, w * 0.125, h * 0.115, -0.3, 2.6, 6.5), g.fill(), g.fillRect(w * 0.27, h * 0.25, w * 0.05, h * 0.2);
    g.strokeStyle = '#00000044', (g.lineWidth = 2); for (let i = 0; i < 4; i++) g.beginPath(), g.moveTo(w * (0.3 + i * 0.09), h * 0.56), g.lineTo(w * (0.24 + i * 0.13), h), g.stroke();
    (g.fillStyle = '#ece6da'), (g.textAlign = 'right'), (g.textBaseline = 'middle'), (g.font = `700 21px ${F}`), g.fillText(word, w - 14, h - 24);
  });
  led('store_led1', '#56788e', '#b4c2c4', '#8fb0c4', '#c89c80', 'SEORIN'), led('store_led2', '#6e3a30', '#c08a5c', '#2e2c34', '#d0a488', 'HARUE');
  p.put('store_guide', 210, 170, (g, w, h) => {
    (g.fillStyle = '#e0dbd0'), g.fillRect(0, 0, w, h), (g.fillStyle = '#2b2b2c'), (g.textBaseline = 'middle'), (g.font = `800 15px ${F}`), g.fillText('THE HEUNDAE  층별 안내', 10, 16);
    [['6F', '식당가 · 전시 · 문화홀'], ['5F', '소리숲 · 아동 · 전자'], ['4F', '생활 · 스포츠'], ['3F', '패션 · 남성'], ['2F', '패션 · 구두'], ['1F', '명품 · 화장품 · 물소리 정원'], ['B1', '식품관']].forEach(([a, b], i) => { (g.fillStyle = i % 2 ? '#d2ccbe' : '#c8c1b0'), g.fillRect(8, 30 + i * 19, w - 16, 17), (g.fillStyle = '#5a3c2a'), (g.font = `800 13px ${F}`), g.fillText(a, 14, 39 + i * 19), (g.fillStyle = '#2b2b2c'), (g.font = `600 12px ${F}`), g.fillText(b, 46, 39 + i * 19); });
  });
  const art = (id: string, a: string, c: string[], t: string, u: string) => p.put(id, 150, 262, (g, w, h) => {
    (g.fillStyle = a), g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { (g.fillStyle = c[i % c.length]), (g.globalAlpha = 0.8), g.beginPath(), g.ellipse(w * (0.2 + ((i * 37) % 60) / 100), h * (0.16 + ((i * 53) % 52) / 100), 12 + (i * 11) % 34, 26 + (i * 17) % 30, i, 0, 6.3), g.fill(); }
    g.globalAlpha = 1, (g.fillStyle = '#ece8de'), (g.textBaseline = 'middle'), (g.font = `800 20px ${F}`), g.fillText(t, 10, h - 46), (g.font = `500 11px ${F}`), g.fillText(u, 10, h - 22);
  });
  art('store_art1', '#3c2f58', ['#b08cb8', '#d8c27a', '#6a90a8'], '여름의 빛', '전시장 하나 · 6층'), art('store_art2', '#2f4a44', ['#c8b478', '#a0584a', '#8ab09a'], '숲과 종이', '전시장 둘 · 6층');
  p.put('store_tv', 280, 158, (g, w, h) => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2f4f78'), f.addColorStop(0.55, '#c08a62'), f.addColorStop(1, '#2c3640'), (g.fillStyle = f), g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a34'; g.beginPath(), g.moveTo(0, h); for (let x = 0; x <= w; x += 14) g.lineTo(x, h * 0.62 - Math.abs(Math.sin(x * 0.035)) * 42); g.lineTo(w, h), g.fill(), (g.fillStyle = '#e8cf9a'), g.beginPath(), g.arc(w * 0.66, h * 0.42, 13, 0, 6.3), g.fill(); });
  p.put('store_cos', 200, 158, (g, w, h) => { const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#d8b8a8'), f.addColorStop(1, '#a86e62'), (g.fillStyle = f), g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = 26 + i * 44; (g.fillStyle = ['#e6dccb', '#46303a', '#c49a62', '#8c4a48'][i]), g.fillRect(x, 66 - i * 6, 26, 70 + i * 6), (g.fillStyle = '#d8c28c'), g.fillRect(x + 6, 48 - i * 6, 14, 18); } (g.fillStyle = '#3a2422'), (g.font = `700 15px ${F}`), g.fillText('살결에 스미는 빛', 14, 22); });
  // the names over its shops from the second floor up (the first floor's are cut letters), dark on pale boards, pale on the sixth floor's dark ones
  SHOPS.forEach((l, i) => i && l.forEach(([n], j) => { if (n) p.text(`store_n${i}_${j}`, n, 15, i === 5 ? '#e6d4ae' : i === 2 ? '#e4e4e0' : '#2e2b2a', { weight: 700, track: 0.06, pad: 2 }); }));
  COSMETICS.forEach((n, i) => p.text(`store_c${i}`, n, 18, '#b08a54', { weight: 700, track: 0.06, pad: 2 }));
}
