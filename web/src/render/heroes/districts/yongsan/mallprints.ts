// The printed page's part for the inside of 용산's mall: screens, the guide of the floors, film posters. All made up (docs/districts/yongsan.md 11).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

type G = CanvasRenderingContext2D;
const say = (g: G, t: string, x: number, y: number, px: number, c: string, al: CanvasTextAlign = 'center', w = 700) => { g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };

export function drawMallPrints(p: SignPage) {
  // the joyful station's wall of light: fluted blue running into orange
  p.put('yongsan_i_media', 512, 128, (g, w, h) => {
    for (let x = 0; x < w; x += 8) { const q = x / w, v = q < 0.55 ? q / 0.55 : 1, a = [34 + 20 * v, 92 + 50 * v, 196 + 10 * v], b = [204, 84, 48], m = Math.max(0, (q - 0.55) / 0.45), c = a.map((e, i) => e + (b[i] - e) * m), l = g.createLinearGradient(x, 0, x + 8, 0); l.addColorStop(0, `rgb(${c.map((e) => Math.round(e * 0.72)).join(',')})`), l.addColorStop(0.6, `rgb(${c.map((e) => Math.round(Math.min(232, e * 1.1))).join(',')})`), l.addColorStop(1, `rgb(${c.map((e) => Math.round(e * 0.7)).join(',')})`); g.fillStyle = l; g.fillRect(x, 0, 8, h); }
    say(g, '신나는 정거장', w / 2, 52, 46, '#14161c', 'center', 900), say(g, 'JOYFUL STATION', w / 2, 94, 24, '#14161c');
  });
  // a band of cakes and strawberries on red
  p.put('yongsan_i_cake', 512, 48, (g, w, h) => { g.fillStyle = '#a02238'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 28 + i * 57; g.fillStyle = '#e4dcd6'; g.beginPath(), g.ellipse(x, h / 2 + 4, 20, 15, 0, 0, 7), g.fill(); g.strokeStyle = '#c9bdb6'; g.lineWidth = 2; for (const r of [14, 9]) g.beginPath(), g.ellipse(x, h / 2 + 2, r, r * 0.7, 0.4, 0, 5), g.stroke(); g.fillStyle = '#b92c34'; g.beginPath(), g.moveTo(x - 7, h / 2 - 8), g.quadraticCurveTo(x, h / 2 - 18, x + 7, h / 2 - 8), g.quadraticCurveTo(x + 4, h / 2 + 6, x, h / 2 + 8), g.quadraticCurveTo(x - 5, h / 2 + 5, x - 7, h / 2 - 8), g.fill(); g.fillStyle = '#4c7a46'; g.fillRect(x - 5, h / 2 - 15, 10, 3); } });
  // what is on which floor
  p.put('yongsan_i_guide', 150, 200, (g, w, h) => {
    g.fillStyle = '#17191d'; g.fillRect(0, 0, w, h); say(g, '층별 안내', 10, 16, 15, '#e8e6e0', 'left'), say(g, 'RAILPARK', w - 8, 16, 9, '#b9a878', 'right');
    [['7F', '식당가 · 뿅뿅오락실'], ['6F', '장난감 · 모형 · 영화관'], ['5F', '운동복 · 가구 · 글숲서점'], ['4F', '옷 · 침대 · 옥상 정원'], ['3F', '맞이방 · 신나는 정거장'], ['2F', '무던사 · 유니포크'], ['1F', '홀름 · 사로 · 빵집'], ['B1', '온마트']].forEach(([a, b], i) => { const y = 42 + i * 20; if (a === '3F') g.fillStyle = '#7a3038', g.fillRect(4, y - 9, w - 8, 18); say(g, a, 10, y, 13, '#d8b968', 'left'), say(g, b, 36, y, 10, '#dfddd6', 'left', 600); });
  });
  // the cinema's wall: glass balls on blue, a ring of winter leaves
  p.put('yongsan_i_cine', 512, 150, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#2a5aa8'), l.addColorStop(0.5, '#8fa9cf'), l.addColorStop(1, '#31589a'); g.fillStyle = l; g.fillRect(0, 0, w, h); const r = rng(61);
    for (let i = 0; i < 120; i++) { const x = r() * w, y = h * (0.15 + 0.8 * r()), q = 4 + r() * 13, c = ['#c8742e', '#9c3440', '#d8cfc0', '#3a64a8', '#7a4a86', '#d0a64a'][Math.floor(r() * 6)], e = g.createRadialGradient(x - q * 0.3, y - q * 0.4, 1, x, y, q); e.addColorStop(0, '#eceae4'), e.addColorStop(0.35, c), e.addColorStop(1, '#20242e'); g.fillStyle = e; g.beginPath(), g.arc(x, y, q, 0, 7), g.fill(); }
  });
  p.put('yongsan_i_films', 400, 140, (g, w, h) => { const D: [string, string, string, string][] = [['#1c2a3c', '#4a6a84', '한밤의 급행', '12월 대개봉'], ['#4a2018', '#b06a38', '붉은 사막', '모래가 깨어난다'], ['#20352a', '#6a8f62', '숲의 아이', '온 가족이 함께'], ['#2c2038', '#8a5f94', '달빛 수사대', '이번엔 바다다']]; D.forEach(([a, b, t, s], i) => { const x = i * 100, l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a), l.addColorStop(0.7, b), l.addColorStop(1, a); g.fillStyle = l; g.fillRect(x, 0, 99, h); g.fillStyle = 'rgba(236,226,200,0.75)'; g.beginPath(), g.arc(x + 50, 46, 15 + i * 3, 0, 7), g.fill(); g.fillStyle = a; g.beginPath(), g.moveTo(x, 104), g.lineTo(x + 30, 62 + i * 4), g.lineTo(x + 52, 92), g.lineTo(x + 74, 66), g.lineTo(x + 99, 104), g.fill(); say(g, t, x + 50, 114, 17, '#ece8de'), say(g, s, x + 50, 130, 9, '#d8d0bc'); }); });
}
