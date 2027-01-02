// 잠실: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 384];
export function drawSigns(p: SignPage) {
  // the tower's lobby board
  p.put('jamsil_lobby', 240, 100, (g, w, h) => { (g.fillStyle = '#20262c'), g.fillRect(0, 0, w, h), (g.fillStyle = '#d8dcde'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = '800 34px Pretendard, "Noto Sans KR", sans-serif'), g.fillText('LATTE WORLD TOWER', w / 2, h / 2, w - 20); });
}
