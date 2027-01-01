// 상암: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C = CanvasRenderingContext2D;
const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => {
  g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // the big screen: a music programme's title over stage lights
  p.put('sangam_led', 620, 300, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h), R = rng(5);
    q.addColorStop(0, '#1b2346'), q.addColorStop(0.55, '#5a2f63'), q.addColorStop(1, '#16283f');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const x = R() * w, a = (R() - 0.5) * 260, l = g.createLinearGradient(x, 0, x + a, h);
      l.addColorStop(0, `rgba(${180 + R() * 60},${170 + R() * 60},230,0.5)`), l.addColorStop(1, 'rgba(120,120,220,0)');
      g.fillStyle = l;
      g.beginPath(), g.moveTo(x - 3, 0), g.lineTo(x + 3, 0), g.lineTo(x + a + 46, h), g.lineTo(x + a - 46, h), g.fill();
    }
    for (let i = 0; i < 90; i++) fill(g, '#0d1120', i * 7 - 3, h - 18 - R() * 22, 9, 60);
    say(g, '오늘의 무대', w / 2, h * 0.37, 78, '#f1ece0', 900), say(g, '매주 일요일 오후 3시 50분  |  새빛방송', w / 2, h * 0.64, 24, '#d8cfe0', 600);
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < w; x += 6) g.beginPath(), g.moveTo(x, 0), g.lineTo(x, h), g.stroke();
  });
  // the showroom hall: a cube of light lines
  p.put('sangam_expo', 300, 300, (g, w, h) => {
    fill(g, '#0f2730', 0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(120,${190 - i * 8},200,${0.9 - i * 0.08})`, (g.lineWidth = 3); const s = 30 + i * 13; g.save(), g.translate(w / 2, h * 0.43), g.rotate(i * 0.09), g.strokeRect(-s, -s, s * 2, s * 2), g.restore(); }
    say(g, '빛으로 만든 내일', w / 2, h * 0.87, 27, '#dfe9e6', 800);
  });
  // a metasequoia's whole cone, its boughs rising a little, and one spray of it
  const needles = (g: C, r: () => number, x0: number, y0: number, x1: number, y1: number, n: number, drop: number) => {
    g.strokeStyle = 'rgb(92,70,54)', g.lineWidth = 1.2;
    g.beginPath(), g.moveTo(x0, y0), g.lineTo(x1, y1), g.stroke();
    for (let j = 0; j < n; j++) { const t = 0.12 + 0.88 * r(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = 0.25 + 0.75 * r(), a = (r() - 0.5) * 1.9 + Math.PI / 2; g.strokeStyle = `rgb(${46 + 42 * l},${60 + 38 * l},${36 + 18 * l})`, (g.lineWidth = 1.5 + r()), g.beginPath(), g.moveTo(x, y), g.lineTo(x + Math.cos(a) * drop * (0.4 + r()), y + Math.sin(a) * drop * (0.3 + 0.8 * r())), g.stroke(); }
  };
  p.put('sangam_cone', 200, 440, (g, w, h) => {
    const r = rng(61);
    for (let i = 0; i < 74; i++) { const t = i / 74, y = h * (0.985 - t * 0.93), l = (w / 2 - 6) * (1 - t) ** 0.85 * (0.66 + 0.34 * r()) * (t < 0.06 ? 0.6 : 1) + 3, s = i % 2 ? 1 : -1; needles(g, r, w / 2, y, w / 2 + s * l, y - l * (0.28 + 0.25 * r()), Math.round(10 + l * 0.75), 9); }
    needles(g, r, w / 2, h * 0.1, w / 2, 3, 24, 7);
  });
  p.put('sangam_spray', 160, 150, (g, w, h) => {
    const r = rng(67);
    for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + 0.76 * ((i + 0.5) / 9)), l = h * (0.6 + 0.32 * r()); needles(g, r, w / 2, h - 2, w / 2 + Math.cos(a) * l * 0.62, h - 8 + Math.sin(a) * l * 0.9, 44, 11); }
  });
  // a drama's poster: two heads against a dusk sky, hills
  p.put('sangam_poster', 220, 320, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#2c3a58'), q.addColorStop(0.5, '#a8646a'), q.addColorStop(0.75, '#d2a06c'), q.addColorStop(1, '#2a2630');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (const [x, y, s, c] of [[76, 168, 1, '#262536'], [146, 178, 0.92, '#382a38']] as const) { g.fillStyle = c; g.beginPath(), g.ellipse(x, y - 46 * s, 24 * s, 30 * s, 0, 0, 7), g.fill(), g.beginPath(), g.ellipse(x, y + 50 * s, 52 * s, 66 * s, 0, 0, 7), g.fill(); }
    g.fillStyle = '#1f1e28', g.beginPath(), g.moveTo(0, h);
    for (let i = 0; i <= 11; i++) g.lineTo(i * 20, h - 84 - Math.sin(i * 1.3) * 14);
    g.lineTo(w, h), g.fill();
    say(g, '강을 건너온 편지', w / 2, h - 52, 24, '#efe6d6', 900), say(g, '토일 드라마 밤 9시 10분', w / 2, h - 24, 12, '#cfc2b4', 600), say(g, '새 주말극', w / 2, 24, 13, '#e6d8c8', 700);
  });
}
