// 종로·인사동·익선동: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C2 = CanvasRenderingContext2D;
const type = (g: C2, t: string, x: number, y: number, px: number, fill: string, o: { w?: number; al?: CanvasTextAlign; max?: number } = {}) => {
  g.font = `${o.w ?? 700} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill;
  g.textAlign = o.al ?? 'left';
  g.textBaseline = 'middle';
  g.fillText(t, x, y, o.max);
};
export function drawSigns(p: SignPage) {
}
