// 강남역·신논현: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C = CanvasRenderingContext2D;
const F = 'Pretendard, "Noto Sans KR", sans-serif';
const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => { (g.font = `${w} ${px}px ${F}`), (g.fillStyle = fill), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y); };
const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // the list of firms by a tower's door
  p.put('gn_board', 160, 300, (g, w, h) => {
    fill(g, '#34383e', 0, 0, w, h), say(g, '층별 안내', w / 2, 18, 16, '#d8d6cc');
    for (let i = 0; i < 12; i++) { fill(g, i % 2 ? '#4a4f56' : '#41464c', 8, 36 + i * 21, w - 16, 19), say(g, `${34 - i * 3}F`, 24, 46 + i * 21, 11, '#c9c4b4', 700); fill(g, '#8c9096', 46, 42 + i * 21, 40 + ((i * 29) % 50), 6); }
  });
  // the media poles' screens (124 x 730 each as they stand: 1.24 m by 7.3 m), four programmes, and the small screen to touch
  const pole = (i: number, draw: (g: C, w: number, h: number) => void) => p.put(`gn_pole${i}`, 110, 648, draw);
  pole(0, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1d2a4a'), q.addColorStop(0.6, '#3b5f8c'), q.addColorStop(1, '#c98a5a'), (g.fillStyle = q), g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) fill(g, i % 2 ? '#22304e' : '#182238', 8 + i * 11, h - 150 - ((i * 37) % 90), 9, 150 + ((i * 37) % 90)); g.save(), g.translate(w / 2, 250), g.rotate(-Math.PI / 2), say(g, 'GANGNAM MEDIA STREET', 0, 0, 30, '#e8e4d8', 800), g.restore(); say(g, '강남대로', w / 2, 40, 22, '#e8e4d8', 900); });
  pole(1, (g, w, h) => { fill(g, '#16181c', 0, 0, w, h); (g.fillStyle = '#2c3038'), g.beginPath(), g.roundRect(22, 150, 66, 250, 12), g.fill(); const q = g.createLinearGradient(0, 160, 0, 390); q.addColorStop(0, '#6f8fb8'), q.addColorStop(1, '#b98aa6'), (g.fillStyle = q), g.fillRect(27, 160, 56, 230); say(g, 'SIMSONG', w / 2, 70, 17, '#dfe2e6', 800), say(g, '새 은하 S', w / 2, 100, 15, '#aab2bc', 600); g.save(), g.translate(w / 2, 520), g.rotate(-Math.PI / 2), say(g, '접어도 한 손에', 0, 0, 26, '#dfe2e6', 800), g.restore(); });
  pole(2, (g, w, h) => { fill(g, '#c9a545', 0, 0, w, h); (g.fillStyle = '#3f2c20'), g.beginPath(), g.moveTo(30, 330), g.lineTo(80, 330), g.lineTo(72, 450), g.lineTo(38, 450), g.fill(), fill(g, '#efe6d0', 28, 318, 54, 14); g.save(), g.translate(w / 2, 170), g.rotate(-Math.PI / 2), say(g, 'GIGA COFFEE', 0, 0, 30, '#3f2c20', 900), g.restore(); say(g, '큰 잔', w / 2, 520, 24, '#3f2c20', 900), say(g, '2,000원', w / 2, 556, 20, '#5a4030', 800); });
  pole(3, (g, w, h) => { fill(g, '#25343a', 0, 0, w, h); for (let i = 0; i < 7; i++) { (g.fillStyle = ['#d8c9a8', '#7fa7a0', '#c98f6a'][i % 3]), g.beginPath(), g.arc(w / 2 + ((i * 53) % 50) - 25, 110 + i * 62, 16 + ((i * 7) % 10), 0, 7), g.fill(); } say(g, '웅성', w / 2, 560, 30, '#efe8d8', 900), say(g, '동네 영상', w / 2, 596, 15, '#b9c4c0', 600), say(g, '지금 강남', w / 2, 40, 17, '#efe8d8', 800); });
  p.put('gn_touch', 96, 104, (g, w, h) => { fill(g, '#20262e', 0, 0, w, h); fill(g, '#3c5a78', 6, 6, w - 12, 30), say(g, '길 찾기', w / 2, 22, 14, '#e6e8ea', 800); for (let i = 0; i < 6; i++) fill(g, i % 2 ? '#56606c' : '#6a5c4e', 8 + (i % 3) * 28, 44 + Math.floor(i / 3) * 28, 24, 24); });
}
