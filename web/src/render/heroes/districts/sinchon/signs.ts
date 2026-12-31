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
}
