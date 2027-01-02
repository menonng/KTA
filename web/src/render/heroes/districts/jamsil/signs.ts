// 잠실: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 384];
export function drawSigns(p: SignPage) {
  // the tower's lobby board
  p.put('jamsil_lobby', 240, 100, (g, w, h) => { (g.fillStyle = '#20262c'), g.fillRect(0, 0, w, h), (g.fillStyle = '#d8dcde'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = '800 34px Pretendard, "Noto Sans KR", sans-serif'), g.fillText('LATTE WORLD TOWER', w / 2, h / 2, w - 20); });
  // the board by the lobby's doors: what is on which floor
  p.put('jamsil_guide', 200, 200, (g, w, h) => {
    (g.fillStyle = '#262c34'), g.fillRect(0, 0, w, h), (g.textBaseline = 'middle'), (g.font = '700 17px Pretendard, "Noto Sans KR", sans-serif');
    [['117F', '전망대 LATTE SKY'], ['76-101F', '호텔'], ['42-71F', '레지던스'], ['14-38F', '오피스'], ['1-12F', '로비 · 금융 · 의료']].forEach(([a, b], i) => { (g.fillStyle = i ? '#aab4bc' : '#f0d8a0'), (g.textAlign = 'left'), g.fillText(a, 12, 24 + i * 38, 70), (g.fillStyle = '#e4e8ea'), g.fillText(b, 88, 24 + i * 38, w - 96), (g.fillStyle = '#48525c'), g.fillRect(10, 42 + i * 38, w - 20, 1); });
  });
  // the café's menu up there
  p.put('jamsil_menu', 360, 100, (g, w, h) => {
    (g.fillStyle = '#1e2024'), g.fillRect(0, 0, w, h), (g.textBaseline = 'middle'), (g.font = '800 20px Pretendard, "Noto Sans KR", sans-serif'), (g.fillStyle = '#f0d8a0'), (g.textAlign = 'left'), g.fillText('SKY CAFE', 12, 18);
    (g.font = '600 14px Pretendard, "Noto Sans KR", sans-serif');
    [['아메리카노', '6,500'], ['카페 라떼', '7,000'], ['구름 라떼', '8,500'], ['한강 에이드', '8,000'], ['타워 케이크', '9,500'], ['소프트 아이스크림', '6,000']].forEach(([a, b], i) => { const x = 12 + (i % 2) * 176, y = 46 + Math.floor(i / 2) * 20; (g.fillStyle = '#e4e8ea'), (g.textAlign = 'left'), g.fillText(a, x, y, 110), (g.fillStyle = '#aab4bc'), (g.textAlign = 'right'), g.fillText(b, x + 160, y); });
  });
  // what one sees from up there: the river with its bridges, the hills behind, names under them
  p.put('jamsil_view', 560, 130, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#5f7f9f'), sky.addColorStop(0.55, '#b8c8d2'), sky.addColorStop(1, '#8c9aa0'); (g.fillStyle = sky), g.fillRect(0, 0, w, h);
    (g.fillStyle = '#6c7c80'), g.beginPath(), g.moveTo(0, 62); for (let x = 0; x <= w; x += 8) g.lineTo(x, 58 - 16 * Math.abs(Math.sin(x * 0.011)) - 7 * Math.abs(Math.sin(x * 0.043 + 1))); g.lineTo(w, 70), g.lineTo(0, 70), g.fill();
    (g.fillStyle = '#7e8c8e'), g.fillRect(0, 62, w, 40); for (let i = 0; i < 150; i++) { const x = (i * 97) % w, b = 6 + ((i * 53) % 22); (g.fillStyle = ['#8e989a', '#a2aaaa', '#70787c'][i % 3]), g.fillRect(x, 84 - b, 5 + (i % 4) * 2, b); }
    (g.fillStyle = '#9cb4c4'), g.beginPath(), g.moveTo(0, 86), g.bezierCurveTo(w * 0.3, 74, w * 0.6, 100, w, 84), g.lineTo(w, 100), g.bezierCurveTo(w * 0.6, 114, w * 0.3, 90, 0, 102), g.fill();
    (g.strokeStyle = '#e8ecec'), (g.lineWidth = 2); for (const x of [90, 210, 330, 450]) g.beginPath(), g.moveTo(x, 80), g.lineTo(x + 14, 106), g.stroke();
    (g.fillStyle = '#20262c'), g.fillRect(0, 108, w, 22), (g.fillStyle = '#e4e8ea'), (g.font = '600 12px Pretendard, "Noto Sans KR", sans-serif'), (g.textBaseline = 'middle'), (g.textAlign = 'center');
    ['남산', '한강', '잠실대교', '올림픽공원', '남한산성', '석촌호수', '관악산'].forEach((t, i) => g.fillText(t, 44 + i * 78, 119));
  });
}
