// 구로·문래·양평: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 384];
const F = 'Pretendard, "Noto Sans KR", sans-serif';
export function drawSigns(p: SignPage) {
  // the board of firms in a block's hall: floors down, names in two columns
  p.put('gu_board', 200, 360, (g, w, h) => {
    (g.fillStyle = '#a8622c'), g.fillRect(0, 0, w, h), (g.fillStyle = '#e4e2da'), g.fillRect(8, 34, w - 16, h - 46);
    (g.fillStyle = '#f0ece0'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `800 18px ${F}`), g.fillText('입주 기업 안내', w / 2, 18);
    for (let i = 0; i < 15; i++) { (g.fillStyle = i % 2 ? '#d3d3cc' : '#c6cbce'), g.fillRect(12, 40 + i * 20, w - 24, 18), (g.fillStyle = '#3c4650'), (g.font = `700 11px ${F}`), g.fillText(`${15 - i}F`, 26, 50 + i * 20); for (const x of [46, 120]) (g.fillStyle = '#6a7278'), g.fillRect(x, 46 + i * 20, 34 + ((i * 17 + x) % 26), 6); }
  });
  // notices of rooms to let, as they hang on the glass
  p.put('gu_let', 300, 90, (g, w, h) => {
    (g.fillStyle = '#9c3b34'), g.fillRect(0, 0, w, h), (g.fillStyle = '#f0e6c8'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `900 40px ${F}`), g.fillText('임대 · 매매', w / 2, h * 0.38), (g.font = `700 20px ${F}`), g.fillText('지식산업센터 사무실 문의', w / 2, h * 0.78);
  });
  // the wholesale store's opening hours
  p.put('gu_hours', 220, 150, (g, w, h) => {
    (g.fillStyle = '#d9d7d0'), g.fillRect(0, 0, w, h), (g.fillStyle = '#8f2f33'), g.fillRect(0, 0, w, 40), (g.fillStyle = '#ebe7dc'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `900 24px ${F}`), g.fillText('영업시간', w / 2, 21);
    (g.fillStyle = '#3a3f46'), (g.font = `800 26px ${F}`), g.fillText('10:00 - 22:00', w / 2, 74), (g.font = `600 16px ${F}`), g.fillText('둘째·넷째 일요일 쉼', w / 2, 112);
  });
}
