// 보라매·대방동: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C = CanvasRenderingContext2D;
const F = 'Pretendard, "Noto Sans KR", sans-serif';
const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => { (g.font = `${w} ${px}px ${F}`), (g.fillStyle = fill), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y); };
const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // 살림: the way boards hung under the bridges, and the list of floors on the corner post
  p.put('boramae_way', 300, 84, (g, w, h) => { fill(g, '#8f9430', 0, 0, w, h), say(g, '← 배움터 · 아이돌봄   살림터 →', w / 2, 30, 17, '#efeeda'), say(g, 'Learning · Childcare      Workshops', w / 2, 58, 12, '#dfe0b8', 600); });
  p.put('boramae_list', 120, 250, (g, w, h) => {
    fill(g, '#3a3c40', 0, 0, w, h);
    [['옥상', '하늘마당 · 텃밭', '#6f7a3c'], ['3', '여럿이 쓰는 일터', '#4c6a80'], ['2', '배움방 · 책계단', '#a06a4a'], ['1', '가게 · 전시방', '#8a4c5c'], ['B2', '대방역 가는 길', '#4a5560']].forEach(([a, b, c], i) => { fill(g, c, 8, 8 + i * 48, w - 16, 42), say(g, a, 26, 29 + i * 48, 15, '#f0ece2'), say(g, b, 48, 29 + i * 48, 9.5, '#e8e4da', 600, 'left'); });
  });
  // 신대방동: the two boards over the company's tower (its own water, its own crisps), the diner's menus
  p.put('boramae_ad_water', 480, 248, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#7fb4bd'), q.addColorStop(1, '#5b94a6'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    (g.fillStyle = '#2f6f86'), g.beginPath(), g.ellipse(160, 128, 108, 92, 0, 0, 7), g.fill(), (g.fillStyle = '#4b8da2'), g.beginPath(), g.moveTo(62, 158), g.lineTo(118, 78), g.lineTo(150, 118), g.lineTo(184, 62), g.lineTo(262, 158), g.fill(), (g.fillStyle = '#dfeaec'), g.beginPath(), g.moveTo(184, 62), g.lineTo(206, 92), g.lineTo(190, 88), g.lineTo(178, 98), g.lineTo(166, 84), g.fill();
    say(g, '큰산샘물', 160, 186, 38, '#eef4f4', 900);
    for (const [x, s] of [[336, 1], [404, 0.78]]) { (g.fillStyle = '#cfe3e8'), g.beginPath(), g.roundRect(x - 24 * s, 120 - 40 * s, 48 * s, 150 * s, 10), g.fill(), g.fillRect(x - 10 * s, 120 - 72 * s, 20 * s, 36 * s), fill(g, '#2f6f86', x - 24 * s, 130, 48 * s, 44 * s), fill(g, '#e8f0f0', x - 11 * s, 120 - 84 * s, 22 * s, 14 * s); }
  });
  p.put('boramae_ad_chips', 480, 248, (g, w, h) => {
    fill(g, '#3b2c26', 0, 0, w, h), (g.fillStyle = '#a87a44'), g.beginPath(), g.moveTo(0, 0), g.lineTo(w, 0), g.lineTo(w, 96), g.quadraticCurveTo(w * 0.5, 20, 0, 70), g.fill();
    say(g, '밭에서 온 감자칩', 170, 128, 36, '#eadfc8', 900), say(g, '얇게, 바삭하게', 170, 176, 19, '#c8b48e', 600);
    for (let i = 0; i < 9; i++) { (g.fillStyle = i % 2 ? '#d8b25e' : '#c79a48'), g.beginPath(), g.ellipse(372 + (i % 3) * 34, 96 + Math.floor(i / 3) * 48, 32, 21, i * 0.8, 0, 7), g.fill(); }
  });
  for (const [i, c, t, r] of [[0, '#7c2f28', '면과 국물', ['매운라면 4,500', '사골곰탕면 5,000', '튀김우동 5,000', '김밥 3,500']], [1, '#2f4a3c', '오늘의 차', ['아메리카노 3,000', '카페라테 3,800', '보리차 2,500', '유자차 4,000']]] as [number, string, string, string[]][]) p.put(`boramae_menu${i}`, 130, 180, (g, w, h) => { fill(g, c, 0, 0, w, h), say(g, t, w / 2, 26, 20, '#f0e6d2', 900), fill(g, '#d8c6a0', 14, 42, w - 28, 2), r.forEach((s, j) => say(g, s, w / 2, 66 + j * 28, 12.5, '#ece4d4', 600)); });
  // 서울공고: the line on its porch, the round plate of registered heritage
  p.put('boramae_line', 600, 30, (g, w, h) => { fill(g, '#3a3c42', 0, 0, w, h), say(g, '빛나는 전통 속에 미래를 여는 학교', w / 2, h / 2 + 1, 22, '#e6e4dc', 900); });
  p.put('boramae_heritage', 90, 90, (g, w, h) => { fill(g, '#6a4438', 0, 0, w, h), (g.fillStyle = '#4c4a46'), g.beginPath(), g.arc(45, 45, 42, 0, 7), g.fill(), (g.strokeStyle = '#a8a294'), (g.lineWidth = 2), g.stroke(), say(g, '등록문화재', 45, 42, 14, '#d8d2c2', 900), say(g, '제13호', 45, 60, 9, '#c8c2b2', 600); });
  // 보라매역 corner: the school of English's banner
  p.put('boramae_ban', 360, 142, (g, w, h) => { fill(g, '#a33f3e', 0, 0, w, h), fill(g, '#dedad0', 8, 8, w - 16, h - 16), say(g, '또박또박 영어', w / 2, 32, 20, '#8f3434', 900), say(g, '새 학기 반 모집 · 초등 중등', w / 2, 70, 25, '#3c3836', 900), say(g, '소리 내어 읽고 제 손으로 씁니다', w / 2, 102, 14, '#5c5650', 600), fill(g, '#4a4644', w - 46, 92, 32, 32), fill(g, '#dedad0', w - 40, 98, 8, 8), fill(g, '#dedad0', w - 28, 106, 8, 10); });
}
