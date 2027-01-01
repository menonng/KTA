// 신촌·이대·충정로·독립문: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
export function drawSigns(p: SignPage) {
  // a tall poster on the station mall: tickets and cards heaped up, no words
  p.put('sc_poster', 200, 520, (g, w, h) => {
    g.fillStyle = '#3a3330';
    g.fillRect(0, 0, w, h);
    const r = rng(12), C = ['#8a5a52', '#b09a70', '#5c6c7c', '#b8b2a6', '#6c4c58', '#566c64', '#3a4454', '#a08674'];
    for (let i = 0; i < 170; i++) {
      g.save();
      g.translate(r() * w, h * (0.22 + r() * 0.78));
      g.rotate((r() - 0.5) * 2.4);
      const a = 16 + r() * 30, b = a * (0.5 + r() * 0.3);
      g.fillStyle = C[Math.floor(r() * C.length)];
      g.fillRect(-a / 2, -b / 2, a, b);
      g.fillStyle = 'rgba(20,18,18,0.35)';
      g.fillRect(-a / 2, b / 2 - 2, a, 2);
      g.fillStyle = 'rgba(240,236,226,0.7)';
      g.fillRect(-a * 0.36, -b * 0.2, a * 0.5, 2);
      g.fillRect(-a * 0.36, b * 0.05, a * 0.3, 2);
      g.restore();
    }
    const s = g.createLinearGradient(0, 0, 0, h * 0.34);
    s.addColorStop(0, '#2c2724');
    s.addColorStop(1, 'rgba(44,39,36,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h * 0.34);
  });
  // the store's great winter picture: a figure of light under snow; and a narrow one of a coat
  for (const [id, w0, h0] of [['sc_winter', 220, 400], ['sc_winter2', 60, 400]] as const) p.put(id, w0, h0, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h), r = rng(41);
    s.addColorStop(0, '#20233c'), s.addColorStop(1, '#3c4666'), (g.fillStyle = s), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) (g.fillStyle = `rgba(224,232,246,${0.15 + r() * 0.6})`), g.beginPath(), g.arc(r() * w, r() * h, 0.5 + r() * 1.6, 0, 7), g.fill();
    (g.fillStyle = 'rgba(226,230,238,0.85)'), g.beginPath(), g.moveTo(w * 0.52, h * 0.3), g.quadraticCurveTo(w * 0.9, h * 0.66, w * 0.82, h * 0.86), g.lineTo(w * 0.2, h * 0.86), g.quadraticCurveTo(w * 0.34, h * 0.6, w * 0.48, h * 0.3), g.fill(), g.beginPath(), g.arc(w * 0.5, h * 0.27, w * 0.06, 0, 7), g.fill();
    (g.strokeStyle = 'rgba(226,230,238,0.85)'), (g.lineWidth = w * 0.03), g.beginPath(), g.moveTo(w * 0.52, h * 0.36), g.quadraticCurveTo(w * 0.7, h * 0.24, w * 0.66, h * 0.14), g.stroke();
  });
  // the poster on the white block: a bowl, a cat's tail over it, invented words
  p.put('cj_poster', 240, 384, (g, w, h) => {
    g.fillStyle = '#b4b2ac';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8a6f56';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(w * 0.34, h * 0.24);
    g.bezierCurveTo(w * 0.4, h * 0.02, w * 0.72, h * 0.04, w * 0.66, h * 0.2);
    g.stroke();
    g.fillStyle = '#a98c4e';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.36, w * 0.24, h * 0.05, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(w * 0.26, h * 0.36, w * 0.48, h * 0.08);
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.44, w * 0.24, h * 0.05, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#c9b27c';
    g.beginPath();
    g.ellipse(w * 0.5, h * 0.36, w * 0.19, h * 0.032, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#4c5866';
    g.textAlign = 'center';
    g.font = '700 32px "Noto Sans KR", sans-serif';
    g.fillText('오늘 저녁은', w / 2, h * 0.64);
    g.fillText('고등어 한 접시', w / 2, h * 0.75);
    g.font = '500 20px "Noto Sans KR", sans-serif';
    g.fillText('새물참치', w / 2, h * 0.88);
  });
  // the screen on the terracotta tower: a table of today's numbers
  p.put('cj_screen', 340, 256, (g, w, h) => {
    g.fillStyle = '#1f5550';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7f9c62';
    g.fillRect(0, 0, w, 40);
    g.fillStyle = '#d6dccb';
    g.font = '700 24px "Noto Sans KR", sans-serif';
    g.fillText('오늘의 건강 소식', 14, 29);
    const r = rng(8);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#2b6a60' : '#266059';
      g.fillRect(8, 48 + i * 33, w - 16, 29);
      g.fillStyle = i % 3 ? '#b9cdb0' : '#cdbf83';
      g.fillRect(18, 57 + i * 33, 60 + r() * 110, 10);
      g.fillRect(w - 110, 57 + i * 33, 34 + r() * 50, 10);
    }
  });
  // two posters on the annexe
  p.put('sc_bill1', 340, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, '#b7aca6');
    s.addColorStop(1, '#8d959c');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#8c6f68';
    g.fillRect(w * 0.14, h * 0.58, w * 0.42, h * 0.2);
    g.fillRect(w * 0.1, h * 0.46, w * 0.09, h * 0.32);
    g.fillRect(w * 0.51, h * 0.46, w * 0.09, h * 0.32);
    g.fillStyle = '#a58a80';
    g.fillRect(w * 0.17, h * 0.38, w * 0.36, h * 0.22);
    g.fillStyle = '#4d4a48';
    g.fillRect(w * 0.12, h * 0.78, 6, 18);
    g.fillRect(w * 0.56, h * 0.78, 6, 18);
    g.fillStyle = '#40464c';
    g.textAlign = 'right';
    g.font = '700 30px "Noto Sans KR", sans-serif';
    g.fillText('쉬는 날', w * 0.95, h * 0.3);
    g.font = '500 17px "Noto Sans KR", sans-serif';
    g.fillText('흔대백화점 생활관', w * 0.95, h * 0.42);
  });
  p.put('sc_bill2', 380, 200, (g, w, h) => {
    g.fillStyle = '#54606c';
    g.fillRect(0, 0, w, h);
    const r = rng(33), C = ['#b8a98c', '#93a4a0', '#a8857a', '#c2bdb0', '#7e8a9a'];
    for (let i = 0; i < 7; i++) {
      const x = 24 + i * 50, a = 60 + r() * 50;
      g.fillStyle = C[i % 5];
      g.beginPath();
      g.moveTo(x, h * 0.3);
      g.lineTo(x + 40, h * 0.3);
      g.lineTo(x + 46, h * 0.3 + a);
      g.lineTo(x - 6, h * 0.3 + a);
      g.fill();
      g.strokeStyle = '#d2cec4';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x + 20, h * 0.22, 8, Math.PI, Math.PI * 2.4);
      g.stroke();
    }
    g.fillStyle = '#d8d4ca';
    g.font = '700 26px "Noto Sans KR", sans-serif';
    g.fillText('가을 새 옷', 22, h * 0.93);
  });
  // the mall's list of floors, and the notice on its boarded bays
  const say = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, col: string, w = 700, a: CanvasTextAlign = 'center') => ((g.fillStyle = col), (g.font = `${w} ${px}px "Noto Sans KR", sans-serif`), (g.textAlign = a), (g.textBaseline = 'middle'), g.fillText(t, x, y));
  p.put('sc_floors', 112, 200, (g, w, h) => {
    (g.fillStyle = '#dcdcd6'), g.fillRect(0, 0, w, h), (g.fillStyle = '#3c4854'), g.fillRect(0, 0, w, 26), say(g, '층별 안내', w / 2, 14, 13, '#e4e4de', 800);
    [['7F', '하늘정원'], ['6F', '사무실'], ['5F', '세움홀'], ['4F', '세움홀 · 매표'], ['3F', '준비 중'], ['2F', '기차 타는 곳'], ['1F', '카페 · 책방'], ['B1', '주차장']].forEach(([a, b], i) => { const y = 38 + i * 20; (g.fillStyle = i % 2 ? '#dcdcd6' : '#ccccc4'), g.fillRect(4, y - 10, w - 8, 20), say(g, a, 18, y, 12, '#8a4038', 900), say(g, b, 36, y, 10.5, '#34383c', 700, 'left'); });
  });
  p.put('sc_notice', 84, 112, (g, w, h) => {
    (g.fillStyle = '#d4d3cc'), g.fillRect(0, 0, w, h), (g.fillStyle = '#4c5c6c'), g.fillRect(0, 0, w, 24), say(g, '안 내', w / 2, 13, 13, '#e0e0da', 800);
    say(g, '새 단장 중입니다', w / 2, 40, 9.5, '#34383c', 800), say(g, '입점 문의', w / 2, 92, 9, '#8a4038', 800); g.fillStyle = '#9a9a94'; for (let i = 0; i < 4; i++) g.fillRect(10, 54 + i * 8, w - 20 - (i % 2) * 16, 2);
  });
}
