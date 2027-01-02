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
}
