// 여의도: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
const F = 'Pretendard, "Noto Sans KR", sans-serif';
/** A screen in a hall: a ground that fades, soft waves over it, a name and a line under it. */
const screen = (p: SignPage, id: string, a: string, b: string, line: string, name: string, sub: string) =>
  p.put(id, 448, 252, (g, w, h) => {
    const f = g.createLinearGradient(0, 0, w, h);
    f.addColorStop(0, a), f.addColorStop(1, b), (g.fillStyle = f), g.fillRect(0, 0, w, h);
    g.strokeStyle = line, (g.lineWidth = 2);
    for (let i = 0; i < 16; i++) { g.globalAlpha = 0.15 + 0.04 * i; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.62 + i * 6 + Math.sin(x / 62 + i * 0.35) * (26 - i)); g.stroke(); }
    g.globalAlpha = 1, (g.fillStyle = '#e6e2d8'), (g.textBaseline = 'middle');
    g.font = `700 46px ${F}`, g.fillText(name, 30, 68), (g.font = `500 21px ${F}`), g.fillText(sub, 32, 112);
  });
/** The list of floors by the lifts or at a gate. */
const list = (p: SignPage, id: string, head: string, rows: [string, string][]) =>
  p.put(id, 240, 400, (g, w, h) => {
    g.fillStyle = '#1b1e22', g.fillRect(0, 0, w, h), (g.fillStyle = '#dcd8cc'), (g.textBaseline = 'middle'), (g.font = `700 30px ${F}`), g.fillText(head, 18, 36), g.fillRect(18, 62, w - 36, 2);
    rows.forEach(([n, t], i) => { const y = 92 + i * 40; (g.fillStyle = '#c8a36a'), (g.font = `700 23px ${F}`), g.fillText(n, 18, y), (g.fillStyle = '#d2d0c8'), (g.font = `500 18px ${F}`), g.fillText(t, 74, y); });
  });
export function drawSigns(p: SignPage) {
  screen(p, 'golden_screen', '#3a2a1c', '#a0713c', '#e2c48e', '두루생명', '오늘도 든든한 하루 되십시오');
  screen(p, 'yfc_screen', '#16262e', '#3d6c72', '#a8ccc6', 'YFC', '여의국제금융센터에 오신 것을 환영합니다');
  screen(p, 'maru_screen', '#30181a', '#7c3c34', '#d8a898', '여의도쌍둥이타워', '방문증은 안내 데스크에서 받으십시오');
  list(p, 'yfc_floors', 'YFC MALL', [['L1', '출입구·안내'], ['L2', '옷·잡화'], ['L3', '식당가·서점'], ['L3', '영화관'], ['B4', '주차장'], ['M', '여의도역 연결']]);
  list(p, 'golden_floors', '64빌딩', [['58', '하늘 식당'], ['54', '연회장'], ['10', '두루생명 본사'], ['2', '회의장'], ['1', '안내·은행'], ['B1', '식당가']]);
}
