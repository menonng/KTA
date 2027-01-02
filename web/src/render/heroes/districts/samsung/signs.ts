// 삼성역·테헤란로·봉은사: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C = CanvasRenderingContext2D;
const F = 'Pretendard, "Noto Sans KR", sans-serif';
export const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => { (g.font = `${w} ${px}px ${F}`), (g.fillStyle = fill), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y); };
export const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // the board of firms in a tower's hall
  p.put('ss_board', 200, 300, (g, w, h) => {
    fill(g, '#4a4c50', 0, 0, w, h), fill(g, '#d8d6ce', 8, 34, w - 16, h - 44), say(g, '입주사 안내', w / 2, 18, 17, '#e6e2d4');
    for (let i = 0; i < 12; i++) { fill(g, i % 2 ? '#cfcfc8' : '#c2c7ca', 12, 40 + i * 21, w - 24, 19), say(g, `${52 - i * 4}F`, 28, 50 + i * 21, 11, '#3c4650', 700); for (const x of [50, 122]) fill(g, '#6a7278', x, 46 + i * 21, 34 + ((i * 17 + x) % 26), 6); }
  });
  // the long screen of the hall of shows: our own picture (rings over a night sea), never a real advertisement
  p.put('ss_wall', 1000, 246, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0d1838'), s.addColorStop(0.55, '#243a7a'), s.addColorStop(1, '#0a1020'), (g.fillStyle = s), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${150 + i * 10},${190 - i * 6},${235 - i * 8},${0.55 - i * 0.04})`, (g.lineWidth = 3 + i), g.beginPath(), g.ellipse(250 + i * 6, 150, 40 + i * 26, 14 + i * 12, 0, 0, 6.3), g.stroke(); }
    for (let i = 0; i < 140; i++) fill(g, `rgba(230,236,255,${0.25 + ((i * 37) % 60) / 100})`, (i * 173) % w, (i * 59) % 110, 2, 2);
    say(g, 'SEOEX SQUARE', 730, 96, 58, '#e8ecf6', 900), say(g, '오늘 밤 8시 · 광장 무대', 730, 160, 30, '#b9c6ee', 700), fill(g, '#d9a646', 560, 196, 340, 5);
  });
  // banners of fairs in the drum's glass (made-up fairs)
  p.put('ss_fair1', 300, 250, (g, w, h) => { fill(g, '#1d5a6e', 0, 0, w, h); for (let i = 0; i < 7; i++) fill(g, i % 2 ? '#2f7d86' : '#d6b25a', 20 + i * 38, 150 - ((i * 53) % 60), 26, 100); say(g, 'SEOEX 도시정원 박람회', w / 2, 44, 24, '#eef0e6', 900), say(g, '2027. 3. 12 - 3. 15  Hall A', w / 2, 84, 15, '#cfe0dc', 600); });
  p.put('ss_fair2', 300, 250, (g, w, h) => { fill(g, '#7c2f3a', 0, 0, w, h), (g.fillStyle = '#e6d7b8'), g.beginPath(), g.arc(w / 2, 170, 62, 0, 6.3), g.fill(), fill(g, '#7c2f3a', w / 2 - 40, 150, 80, 12), say(g, '서울 책과 차 축제', w / 2, 46, 26, '#f1e6d0', 900), say(g, '2027. 4. 2 - 4. 5  Hall C', w / 2, 86, 15, '#e3c9b8', 600); });
}
