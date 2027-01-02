// 용산·삼각지·남영: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';
import { drawMallPrints } from './mallprints';
import { drawPop } from './mallpopprints';
import { drawAds } from './ads';
import { drawPrints } from './prints';

export const PAGE: [number, number] = [1024, 2830];
type G = CanvasRenderingContext2D;
const say = (g: G, t: string, x: number, y: number, px: number, c: string, al: CanvasTextAlign = 'center', w = 700) => {
  g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = c;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
const fill = (g: G, w: number, h: number, a: string, b: string) => {
  const l = g.createLinearGradient(0, 0, 0, h);
  l.addColorStop(0, a);
  l.addColorStop(1, b);
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
};
const leaf = (g: G, x: number, y: number, r: number, a: number, c: string) => {
  g.fillStyle = c;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.ellipse(r, 0, r, r * 0.24, 0, 0, 7);
  g.fill();
  g.restore();
};

export function drawSigns(p: SignPage) {
  // the tall poster of the mall's front: a summer fair, leaves round it
  p.put('yongsan_fair', 200, 418, (g, w, h) => {
    fill(g, w, h, '#1d3a30', '#122620');
    for (let i = 0; i < 26; i++) leaf(g, (i * 71) % w, i % 2 ? (i * 13) % 110 : h - ((i * 17) % 110), 30 + (i % 4) * 9, i * 0.9, ['#2f6b4c', '#3f7f52', '#26543f', '#c0713a'][i % 4]);
    say(g, '여름', w / 2, 170, 66, '#e9ece4');
    say(g, '큰장터', w / 2, 236, 54, '#e9ece4');
    say(g, '레일파크몰 전 층', w / 2, 290, 19, '#d8c890', 'center', 600);
  });
  p.put('yongsan_screen', 360, 240, (g, w, h) => {
    fill(g, w, h, '#c9c3b6', '#b8b1a2');
    g.strokeStyle = '#a5423a';
    g.lineWidth = 5;
    g.strokeRect(12, 12, w - 24, h - 24);
    say(g, '새 단장', w / 2, 84, 50, '#a5423a');
    say(g, 'GRAND OPENING', w / 2, 134, 30, '#5c5850');
    for (let i = 0; i < 9; i++) leaf(g, 40 + i * 35, h - 34, 16, -1.57 + (i - 4) * 0.12, i % 2 ? '#b9564a' : '#7f8f6a');
  });
  p.put('yongsan_deck', 300, 210, (g, w, h) => {
    fill(g, w, h, '#46606a', '#2f444c');
    g.strokeStyle = '#8fb0b4';
    g.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(210, 100, 20 + i * 11, 44 + i * 9, 0.5 + i * 0.3, 0, 7);
      g.stroke();
    }
    say(g, '철길 옆', 24, 72, 34, '#dfe6e4', 'left');
    say(g, '여름 전시', 24, 112, 34, '#dfe6e4', 'left');
    say(g, '4F 옥상 마당', 24, 152, 17, '#dfe6e4', 'left', 600);
  });
  drawPrints(p);
  drawMallPrints(p);
  drawPop(p);
  drawAds(p);
}
