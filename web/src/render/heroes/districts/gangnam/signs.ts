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
}
