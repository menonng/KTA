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
}
